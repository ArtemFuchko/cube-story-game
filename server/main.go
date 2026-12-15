// Leaderboard server for the «Кубічні історії» Telegram Mini App.
package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

type Config struct {
	BotToken      string
	DBPath        string
	AvatarDir     string
	AllowedOrigin string
	Addr          string
	MaxAge        time.Duration
	EventsPath    string
	StatsPassword string
	StatsUser     string
	ShopPath      string // purchases, see shop.go
	PublicURL     string // https://<domain>: if set, the bot webhook is registered on start
	AdminID       int64  // Telegram id of the admin (support relay, /refund, /sales); 0 = off
}

func configFromEnv() Config {
	c := Config{
		BotToken:      os.Getenv("BOT_TOKEN"),
		DBPath:        envOr("DB_PATH", "/data/scores.json"),
		AvatarDir:     envOr("AVATAR_DIR", "/data/avatars"),
		AllowedOrigin: envOr("ALLOWED_ORIGIN", "https://artemfuchko.github.io"),
		Addr:          envOr("ADDR", ":8080"),
		MaxAge:        24 * time.Hour,
		EventsPath:    envOr("EVENTS_PATH", "/data/events.jsonl"),
		StatsPassword: os.Getenv("STATS_PASSWORD"),
		StatsUser:     os.Getenv("STATS_USER"),
		ShopPath:      envOr("SHOP_PATH", "/data/shop.json"),
		PublicURL:     os.Getenv("PUBLIC_URL"),
	}
	c.AdminID, _ = strconv.ParseInt(os.Getenv("ADMIN_ID"), 10, 64)
	if h, err := strconv.Atoi(os.Getenv("INITDATA_MAX_AGE_HOURS")); err == nil && h > 0 {
		c.MaxAge = time.Duration(h) * time.Hour
	}
	return c
}

func envOr(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

type Server struct {
	cfg        Config
	store      *Store
	events     *EventLog
	guard      *loginGuard
	now        func() time.Time
	tgAPI      string // https://api.telegram.org, overridable in tests
	http       *http.Client
	avMu       sync.Mutex
	shop       *ShopStore
	hub        *Hub      // arena rooms and quick match (arena_room.go)
	presence   *Presence // online friends and in-game invites (presence.go)
	codeGuard  codeGuard
	friendReqs friendReqs
	limiter    *rateLimiter
}

func NewServer(cfg Config, st *Store) *Server {
	s := &Server{cfg: cfg, store: st, events: &EventLog{path: cfg.EventsPath}, guard: &loginGuard{fail: map[string][]time.Time{}}, now: time.Now, tgAPI: "https://api.telegram.org", http: &http.Client{Timeout: 10 * time.Second}, shop: &ShopStore{db: newShopDB()}}
	s.hub = NewHub(st, func() time.Time { return s.now() }, s.ownsSkin)
	s.presence = NewPresence()
	s.limiter = newRateLimiter(func() time.Time { return s.now() })
	return s
}

func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]any{"ok": true}) })
	mux.HandleFunc("POST /api/hello", s.handleHello)
	mux.HandleFunc("POST /api/score", s.handleScore)
	mux.HandleFunc("GET /api/leaderboard", s.handleLeaderboard)
	mux.HandleFunc("GET /api/avatar/{id}", s.handleAvatar)
	mux.HandleFunc("POST /api/event", s.handleEvent)
	mux.HandleFunc("GET /api/shop/owned", s.handleShopOwned)
	mux.HandleFunc("POST /api/shop/invoice", s.handleShopInvoice)
	mux.HandleFunc("POST /api/shop/gems", s.handleShopGems)
	mux.HandleFunc("POST /api/shop/gift", s.handleShopGift)
	mux.HandleFunc("POST /api/arena/room", s.handleArenaRoom)
	mux.HandleFunc("POST /api/presence", s.handlePresence)
	mux.HandleFunc("GET /api/friends", s.handleFriends)
	mux.HandleFunc("POST /api/arena/invite", s.handleArenaInvite)
	mux.HandleFunc("POST /api/join", s.handleJoin)
	mux.HandleFunc("POST /api/friends/add", s.handleAddFriend)
	mux.HandleFunc("GET /api/players", s.handlePlayersOnline)
	mux.HandleFunc("POST /api/friends/request", s.handleFriendRequest)
	mux.HandleFunc("POST /api/friends/accept", s.handleFriendAccept)
	mux.HandleFunc("GET /api/arena/ws", s.handleArenaWS)
	mux.HandleFunc("POST /tg/webhook", s.handleWebhook)
	mux.HandleFunc("GET /privacy", s.handlePrivacy)
	mux.HandleFunc("GET /api/stats", s.handleStatsAPI)
	mux.HandleFunc("POST /api/stats/login", s.handleStatsLogin)
	mux.HandleFunc("POST /api/stats/logout", s.handleStatsLogout)
	mux.HandleFunc("GET /stats", s.handleStatsApp)
	mux.HandleFunc("GET /stats/{path...}", s.handleStatsApp)
	return s.cors(s.limit(mux))
}

func (s *Server) cors(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if o := r.Header.Get("Origin"); o != "" && (o == s.cfg.AllowedOrigin || s.cfg.AllowedOrigin == "*") {
			w.Header().Set("Access-Control-Allow-Origin", o)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Init-Data")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			w.Header().Set("Access-Control-Max-Age", "86400")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		h.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

// auth validates X-Init-Data and records the player (and invite friendship).
func (s *Server) auth(w http.ResponseWriter, r *http.Request) (InitData, bool) {
	d, err := ValidateInitData(r.Header.Get("X-Init-Data"), s.cfg.BotToken, s.cfg.MaxAge, s.now())
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
		return d, false
	}
	if err := s.store.Touch(d, s.now()); err != nil {
		log.Printf("store touch: %v", err)
	}
	return d, true
}

func (s *Server) handleHello(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q struct {
		Wallet *int     `json:"wallet"` // the device balance: only the first call that has it opens the server wallet
		Gems   []string `json:"gems"`   // skins the device bought for diamonds before the wallet moved here
	}
	// an older game sends no body: it only gets no wallet
	if err := json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&q); err != nil {
		q.Wallet = nil
	}
	if q.Wallet != nil {
		s.seedWallet(d, *q.Wallet, q.Gems)
	}
	resp := map[string]any{"id": d.User.ID, "name": displayName(d.User)}
	if bal, ok := s.store.WalletBal(d.User.ID); ok {
		resp["wallet"] = bal
	}
	writeJSON(w, 200, resp)
}

// seedWallet opens the wallet with the device balance and records the device's diamond skins
// without a charge: the device balance is already what is left after them. The skins go first:
// an unlock retry that comes at the same time then finds no wallet or finds the skin owned.
func (s *Server) seedWallet(d InitData, bal int, gems []string) {
	if _, ok := s.store.WalletBal(d.User.ID); ok {
		return
	}
	name := strings.TrimSpace(d.User.FirstName + " " + d.User.LastName)
	for _, id := range gems {
		it, ok := shopItem(id)
		if !ok || it.Gems == 0 {
			continue
		}
		if _, err := s.shop.RecordGemUnlock(GemUnlock{User: d.User.ID, Name: name, Item: it.ID, Gems: it.Gems, At: s.now()}); err != nil {
			log.Printf("seed wallet: %v", err)
		}
	}
	if _, _, err := s.store.SeedWallet(d.User.ID, bal, s.now()); err != nil {
		log.Printf("seed wallet: %v", err)
	}
}

type scoreReq struct {
	Level    int   `json:"level"`
	TimeMS   int64 `json:"time_ms"`
	Diamonds int   `json:"diamonds"`
	Stars    int   `json:"stars"`
}

// plausible rejects obviously forged results (a level cannot be finished in seconds).
func (q scoreReq) plausible() error {
	switch {
	case q.Level < 1 || q.Level > maxLevel:
		return errors.New("bad level")
	case q.TimeMS < 20_000 || q.TimeMS > 2*60*60*1000:
		return errors.New("bad time")
	case q.Diamonds < 0 || q.Diamonds > 200:
		return errors.New("bad diamonds")
	case q.Stars < 0 || q.Stars > 3:
		return errors.New("bad stars")
	}
	return nil
}

func (s *Server) handleScore(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q scoreReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&q); err != nil {
		writeJSON(w, 400, map[string]string{"error": "bad json"})
		return
	}
	if err := q.plausible(); err != nil {
		writeJSON(w, 400, map[string]string{"error": err.Error()})
		return
	}
	best, err := s.store.Submit(d.User.ID, q.Level, Score{TimeMS: q.TimeMS, Diamonds: q.Diamonds, Stars: q.Stars, At: s.now()})
	if err != nil {
		writeJSON(w, 500, map[string]string{"error": "store"})
		return
	}
	resp := map[string]any{"best": best}
	bal, err := s.store.CreditLevel(d.User.ID, q.Diamonds, q.TimeMS, s.now())
	switch {
	case errors.Is(err, errNoWallet):
	case err != nil:
		log.Printf("credit level %d: %v", q.Level, err)
	default:
		resp["wallet"] = bal
	}
	writeJSON(w, 200, resp)
}

func (s *Server) handleLeaderboard(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	level, _ := strconv.Atoi(r.URL.Query().Get("level"))
	if level < 1 || level > maxLevel {
		writeJSON(w, 400, map[string]string{"error": "bad level"})
		return
	}
	scope := r.URL.Query().Get("scope")
	if scope != "all" {
		scope = "friends"
	}
	list := s.store.Leaderboard(level, d.User.ID, scope, 20)
	for i := range list {
		list[i].Avatar = fmt.Sprintf("/api/avatar/%d", list[i].ID)
	}
	writeJSON(w, 200, map[string]any{"level": level, "scope": scope, "entries": list})
}

var idRe = regexp.MustCompile(`^[0-9]{1,20}$`)

// handleAvatar proxies a user's profile photo through the Bot API (token never leaves the server)
// and caches it on disk for a day. Only players known to the server are served.
func (s *Server) handleAvatar(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if !idRe.MatchString(id) {
		http.NotFound(w, r)
		return
	}
	s.store.mu.Lock()
	_, known := s.store.db.Players[id]
	s.store.mu.Unlock()
	if !known {
		http.NotFound(w, r)
		return
	}
	path := filepath.Join(s.cfg.AvatarDir, id+".jpg")
	s.avMu.Lock()
	defer s.avMu.Unlock()
	if st, err := os.Stat(path); err == nil && s.now().Sub(st.ModTime()) < 24*time.Hour {
		if st.Size() == 0 {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=86400")
		http.ServeFile(w, r, path)
		return
	}
	b, err := s.fetchAvatar(id)
	_ = os.MkdirAll(s.cfg.AvatarDir, 0o755)
	if err != nil || len(b) == 0 {
		_ = os.WriteFile(path, nil, 0o644) // negative cache
		http.NotFound(w, r)
		return
	}
	_ = os.WriteFile(path, b, 0o644)
	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Cache-Control", "public, max-age=86400")
	_, _ = w.Write(b)
}

func (s *Server) fetchAvatar(id string) ([]byte, error) {
	var photos struct {
		OK     bool `json:"ok"`
		Result struct {
			Photos [][]struct {
				FileID string `json:"file_id"`
				Width  int    `json:"width"`
			} `json:"photos"`
		} `json:"result"`
	}
	if err := s.tgGet("getUserProfilePhotos", url.Values{"user_id": {id}, "limit": {"1"}}, &photos); err != nil {
		return nil, err
	}
	if !photos.OK || len(photos.Result.Photos) == 0 || len(photos.Result.Photos[0]) == 0 {
		return nil, errors.New("no photo")
	}
	sizes := photos.Result.Photos[0]
	pick := sizes[0]
	for _, p := range sizes { // smallest size that is at least 160px wide
		if p.Width >= 160 {
			pick = p
			break
		}
		pick = p
	}
	var file struct {
		OK     bool `json:"ok"`
		Result struct {
			FilePath string `json:"file_path"`
		} `json:"result"`
	}
	if err := s.tgGet("getFile", url.Values{"file_id": {pick.FileID}}, &file); err != nil || !file.OK {
		return nil, errors.New("getFile failed")
	}
	resp, err := s.http.Get(s.tgAPI + "/file/bot" + s.cfg.BotToken + "/" + file.Result.FilePath)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("file status %d", resp.StatusCode)
	}
	return io.ReadAll(io.LimitReader(resp.Body, 2<<20))
}

func (s *Server) tgGet(method string, q url.Values, out any) error {
	resp, err := s.http.Get(s.tgAPI + "/bot" + s.cfg.BotToken + "/" + method + "?" + q.Encode())
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	return json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(out)
}

func main() {
	cfg := configFromEnv()
	if cfg.BotToken == "" {
		log.Fatal("BOT_TOKEN is required")
	}
	st, err := OpenStore(cfg.DBPath)
	if err != nil {
		log.Fatalf("open store: %v", err)
	}
	srv := NewServer(cfg, st)
	if srv.shop, err = OpenShopStore(cfg.ShopPath); err != nil {
		log.Fatalf("open shop: %v", err)
	}
	go func() { // webhook for payments and bot commands; retried while Telegram is unreachable
		for i := 0; i < 5; i++ {
			err := srv.setupBot()
			if err == nil {
				if cfg.PublicURL != "" {
					log.Printf("bot webhook set to %s/tg/webhook", cfg.PublicURL)
				}
				return
			}
			log.Printf("bot setup: %v", err)
			time.Sleep(time.Duration(i+1) * 10 * time.Second)
		}
	}()
	log.Printf("leaderboard listening on %s (origin %s)", cfg.Addr, cfg.AllowedOrigin)
	hs := &http.Server{Addr: cfg.Addr, Handler: srv.Routes(), ReadHeaderTimeout: 10 * time.Second}
	log.Fatal(hs.ListenAndServe())
}
