package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	_ "time/tzdata" // the alpine image has no zoneinfo
)

// ---------- aggregation ----------

type Attempt struct {
	User     int64
	SID      string
	AID      int
	Level    int
	Hero     string
	Start    time.Time
	Result   string // win | quit | close
	MS       int64
	Progress int
	Deaths   int
	Mode     string // "" | coop
	ended    bool
}

type Session struct {
	User  int64
	SID   string
	Start time.Time
	MS    int64
	Tries []*Attempt
}

type LevelRow struct {
	Level                         int
	Attempts, Wins, Quits, Closes int
	Players, Winners              int
	WinRate                       int
	AvgWin, BestWin               int64
	AvgLeftProgress               int
	AvgDeaths                     string
	Stuck                         int // players whose last attempt was this level and who never won it
}

type PlayerRow struct {
	ID       int64
	Name     string
	Username string
	Sessions int
	TotalMS  int64
	Attempts int
	MaxWon   int
	LastSeen time.Time
	Plat     string
	Lang     string
}

type DayRow struct {
	Day                 string
	Players, NewPlayers int
	Sessions            int
	PlayMS              int64
}

type HeroRow struct {
	Hero     string
	Attempts int
	Wins     int
}

type StatsView struct {
	Now                  time.Time
	Players, Sessions    int
	Players7d, PlayersTd int
	TotalMS, AvgSession  int64
	Days                 []DayRow
	Levels               []LevelRow
	PlayerRows           []PlayerRow
	Heroes               []HeroRow
	Recent               []*Session
	Names                map[int64]string
	Loc                  *time.Location
}

func buildSessions(evs []Event) (map[string]*Session, []*Attempt) {
	sessions := map[string]*Session{}
	atts := map[string]*Attempt{}
	var order []*Attempt
	for _, e := range evs {
		sk := fmt.Sprintf("%d/%s", e.User, e.SID)
		s := sessions[sk]
		if s == nil {
			s = &Session{User: e.User, SID: e.SID, Start: e.At}
			sessions[sk] = s
		}
		if e.SMS > s.MS {
			s.MS = e.SMS
		}
		ak := fmt.Sprintf("%s#%d", sk, e.AID)
		switch e.Type {
		case "level_start":
			if atts[ak] == nil {
				a := &Attempt{User: e.User, SID: e.SID, AID: e.AID, Level: e.Level, Hero: e.Hero, Start: e.At, Result: "close", Mode: e.Mode}
				atts[ak] = a
				order = append(order, a)
				s.Tries = append(s.Tries, a)
			}
		case "snap":
			if a := atts[ak]; a != nil && !a.ended {
				a.MS, a.Progress, a.Deaths = max(a.MS, e.MS), max(a.Progress, e.Progress), max(a.Deaths, e.Deaths)
			}
		case "level_end":
			if a := atts[ak]; a != nil && !a.ended {
				a.ended, a.Result, a.MS, a.Deaths = true, e.Result, e.MS, e.Deaths
				a.Progress = e.Progress
				if e.Result == "win" {
					a.Progress = 100
				}
			}
		}
	}
	return sessions, order
}

func BuildStats(evs []Event, players map[string]*Player, now time.Time, loc *time.Location) StatsView {
	sessions, atts := buildSessions(evs)
	v := StatsView{Now: now.In(loc), Loc: loc, Names: map[int64]string{}}
	day := func(t time.Time) string { return t.In(loc).Format("2006-01-02") }
	today := day(now)

	pr := map[int64]*PlayerRow{}
	row := func(id int64) *PlayerRow {
		r := pr[id]
		if r == nil {
			r = &PlayerRow{ID: id, Name: fmt.Sprint(id)}
			if p := players[key(id)]; p != nil {
				r.Name, r.Username = displayName(p.TgUser), p.Username
			}
			pr[id] = r
			v.Names[id] = r.Name
		}
		return r
	}

	firstDay := map[int64]string{}
	days := map[string]*DayRow{}
	dayPlayers := map[string]map[int64]bool{}
	dayRow := func(d string) *DayRow {
		if days[d] == nil {
			days[d] = &DayRow{Day: d}
			dayPlayers[d] = map[int64]bool{}
		}
		return days[d]
	}
	weekAgo := now.Add(-7 * 24 * time.Hour)
	seen7, seenTd := map[int64]bool{}, map[int64]bool{}
	for _, e := range evs {
		d := day(e.At)
		if f, ok := firstDay[e.User]; !ok || d < f {
			firstDay[e.User] = d
		}
		dayPlayers[d] = dayPlayers[d]
		dayRow(d)
		dayPlayers[d][e.User] = true
		r := row(e.User)
		if e.At.After(r.LastSeen) {
			r.LastSeen = e.At
		}
		if e.At.After(weekAgo) {
			seen7[e.User] = true
		}
		if d == today {
			seenTd[e.User] = true
		}
	}
	for _, f := range firstDay {
		dayRow(f).NewPlayers++
	}
	var all []*Session
	for _, s := range sessions {
		all = append(all, s)
		r := row(s.User)
		r.Sessions++
		r.TotalMS += s.MS
		v.TotalMS += s.MS
		dr := dayRow(day(s.Start))
		dr.Sessions++
		dr.PlayMS += s.MS
	}
	v.Players, v.Sessions, v.Players7d, v.PlayersTd = len(pr), len(sessions), len(seen7), len(seenTd)
	if v.Sessions > 0 {
		v.AvgSession = v.TotalMS / int64(v.Sessions)
	}
	for d, dr := range days {
		dr.Players = len(dayPlayers[d])
		v.Days = append(v.Days, *dr)
	}
	sort.Slice(v.Days, func(i, j int) bool { return v.Days[i].Day > v.Days[j].Day })
	if len(v.Days) > 30 {
		v.Days = v.Days[:30]
	}

	// levels and heroes
	heroes := map[string]*HeroRow{}
	for lvl := 1; lvl <= maxLevel; lvl++ {
		lr := LevelRow{Level: lvl}
		started, won := map[int64]bool{}, map[int64]bool{}
		var winSum, leftProg, leftN, deaths int64
		for _, a := range atts {
			if a.Level != lvl {
				continue
			}
			lr.Attempts++
			started[a.User] = true
			deaths += int64(a.Deaths)
			switch a.Result {
			case "win":
				lr.Wins++
				won[a.User] = true
				winSum += a.MS
				if lr.BestWin == 0 || a.MS < lr.BestWin {
					lr.BestWin = a.MS
				}
			case "quit":
				lr.Quits++
			default:
				lr.Closes++
			}
			if a.Result != "win" {
				leftProg += int64(a.Progress)
				leftN++
			}
		}
		lr.Players, lr.Winners = len(started), len(won)
		if lr.Attempts > 0 {
			lr.WinRate = lr.Wins * 100 / lr.Attempts
			lr.AvgDeaths = fmt.Sprintf("%.1f", float64(deaths)/float64(lr.Attempts))
		} else {
			lr.AvgDeaths = "–"
		}
		if lr.Wins > 0 {
			lr.AvgWin = winSum / int64(lr.Wins)
		}
		if leftN > 0 {
			lr.AvgLeftProgress = int(leftProg / leftN)
		}
		v.Levels = append(v.Levels, lr)
	}
	for _, a := range atts {
		r := row(a.User)
		r.Attempts++
		if a.Result == "win" && a.Level > r.MaxWon {
			r.MaxWon = a.Level
		}
		h := a.Hero
		if h == "" {
			h = "?"
		}
		if heroes[h] == nil {
			heroes[h] = &HeroRow{Hero: h}
		}
		heroes[h].Attempts++
		if a.Result == "win" {
			heroes[h].Wins++
		}
	}
	for _, h := range heroes {
		v.Heroes = append(v.Heroes, *h)
	}
	sort.Slice(v.Heroes, func(i, j int) bool { return v.Heroes[i].Attempts > v.Heroes[j].Attempts })
	stuck := stuckLevels(atts)
	for i := range v.Levels {
		v.Levels[i].Stuck = stuck[v.Levels[i].Level]
	}
	last := latestSessions(evs)
	for _, r := range pr {
		r.Plat, r.Lang = last[r.ID].Plat, last[r.ID].Lang
		v.PlayerRows = append(v.PlayerRows, *r)
	}
	sort.Slice(v.PlayerRows, func(i, j int) bool { return v.PlayerRows[i].LastSeen.After(v.PlayerRows[j].LastSeen) })
	sort.Slice(all, func(i, j int) bool { return all[i].Start.After(all[j].Start) })
	if len(all) > 40 {
		all = all[:40]
	}
	v.Recent = all
	return v
}

// stuckLevels counts, for each level, the players whose last attempt was on it and who never won it.
func stuckLevels(atts []*Attempt) map[int]int {
	lastLevel := map[int64]int{}
	won := map[int64]map[int]bool{}
	for _, a := range atts {
		lastLevel[a.User] = a.Level
		if a.Result == "win" {
			if won[a.User] == nil {
				won[a.User] = map[int]bool{}
			}
			won[a.User][a.Level] = true
		}
	}
	out := map[int]int{}
	for u, l := range lastLevel {
		if !won[u][l] {
			out[l]++
		}
	}
	return out
}

// statsFilter reads ?days=7|30 (anything else: all time) and ?plat=<telegram platform>.
func statsFilter(r *http.Request) (days int, plat string) {
	q := r.URL.Query()
	if d, err := strconv.Atoi(q.Get("days")); err == nil && (d == 7 || d == 30) {
		days = d
	}
	if p := q.Get("plat"); platRe.MatchString(p) {
		plat = p
	}
	return days, plat
}

// platOptions lists every platform seen, for the filter menu (it ignores the filters).
func platOptions(evs []Event) []string {
	seen := map[string]bool{}
	for _, s := range latestSessions(evs) {
		if s.Plat != "" {
			seen[s.Plat] = true
		}
	}
	out := make([]string, 0, len(seen))
	for p := range seen {
		out = append(out, p)
	}
	sort.Strings(out)
	return out
}

// ---------- login (JSON + signed cookie) ----------

// The cookie is scoped to "/" because the SPA under /stats reads its data from /api/stats.
// It is HttpOnly + SameSite=Strict, and CORS never allows credentials, so other sites cannot use it.
const statsCookie = "csg_stats"

func (s *Server) statsKey() []byte {
	k := sha256.Sum256([]byte("stats|" + s.cfg.BotToken + "|" + s.cfg.StatsUser + "|" + s.cfg.StatsPassword))
	return k[:]
}

func (s *Server) statsToken(exp int64) string {
	m := hmac.New(sha256.New, s.statsKey())
	fmt.Fprintf(m, "%d", exp)
	return fmt.Sprintf("%d.%s", exp, hex.EncodeToString(m.Sum(nil)))
}

func (s *Server) statsAuthed(r *http.Request) bool {
	c, err := r.Cookie(statsCookie)
	if err != nil {
		return false
	}
	exp, _, found := strings.Cut(c.Value, ".")
	n, err := strconv.ParseInt(exp, 10, 64)
	if !found || err != nil || s.now().Unix() > n {
		return false
	}
	return hmac.Equal([]byte(c.Value), []byte(s.statsToken(n)))
}

// failed logins per client IP (behind Caddy, the client is the first X-Forwarded-For hop)
type loginGuard struct {
	mu   sync.Mutex
	fail map[string][]time.Time
}

func clientIP(r *http.Request) string {
	if f := r.Header.Get("X-Forwarded-For"); f != "" {
		ip, _, _ := strings.Cut(f, ",")
		return strings.TrimSpace(ip)
	}
	ip, _, _ := strings.Cut(r.RemoteAddr, ":")
	return ip
}

func (g *loginGuard) blocked(ip string, now time.Time) bool {
	g.mu.Lock()
	defer g.mu.Unlock()
	var keep []time.Time
	for _, t := range g.fail[ip] {
		if now.Sub(t) < 15*time.Minute {
			keep = append(keep, t)
		}
	}
	g.fail[ip] = keep
	return len(keep) >= 10
}

func (g *loginGuard) failed(ip string, now time.Time) {
	g.mu.Lock()
	defer g.mu.Unlock()
	g.fail[ip] = append(g.fail[ip], now)
}

type loginReq struct {
	User string `json:"user"`
	Pass string `json:"pass"`
}

func (s *Server) setStatsCookie(w http.ResponseWriter, r *http.Request, value string, maxAge int) {
	secure := r.Header.Get("X-Forwarded-Proto") == "https" || r.TLS != nil
	http.SetCookie(w, &http.Cookie{Name: statsCookie, Value: value, Path: "/", MaxAge: maxAge,
		HttpOnly: true, Secure: secure, SameSite: http.SameSiteStrictMode})
	// drop the cookie of the old server-rendered page (it was scoped to /stats)
	http.SetCookie(w, &http.Cookie{Name: statsCookie, Value: "", Path: "/stats", MaxAge: -1, HttpOnly: true, Secure: secure, SameSite: http.SameSiteStrictMode})
}

// handleStatsLogin: POST /api/stats/login with JSON {"user","pass"}.
// Only application/json is accepted, so a plain cross-site form cannot post here.
func (s *Server) handleStatsLogin(w http.ResponseWriter, r *http.Request) {
	if s.cfg.StatsPassword == "" {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		writeJSON(w, http.StatusUnsupportedMediaType, map[string]string{"error": "Потрібен JSON"})
		return
	}
	ip, now := clientIP(r), s.now()
	if s.guard.blocked(ip, now) {
		writeJSON(w, http.StatusTooManyRequests, map[string]string{"error": "Забагато спроб. Спробуй через 15 хвилин."})
		return
	}
	var q loginReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&q); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Некоректний запит"})
		return
	}
	same := func(x, y string) bool {
		a, b := sha256.Sum256([]byte(x)), sha256.Sum256([]byte(y))
		return subtle.ConstantTimeCompare(a[:], b[:]) == 1
	}
	userOK := s.cfg.StatsUser == "" || same(q.User, s.cfg.StatsUser)
	if !same(q.Pass, s.cfg.StatsPassword) || !userOK {
		s.guard.failed(ip, now)
		time.Sleep(700 * time.Millisecond)
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Невірний логін або пароль"})
		return
	}
	exp := now.Add(30 * 24 * time.Hour).Unix()
	s.setStatsCookie(w, r, s.statsToken(exp), 30*24*3600)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleStatsLogout(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	s.setStatsCookie(w, r, "", -1)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

// handleStatsAPI: GET /api/stats, the dashboard data as JSON (cookie auth).
func (s *Server) handleStatsAPI(w http.ResponseWriter, r *http.Request) {
	if s.cfg.StatsPassword == "" {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Robots-Tag", "noindex")
	if !s.statsAuthed(r) {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	evs, err := s.events.ReadAll()
	if err != nil {
		log.Printf("events read: %v", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "read error"})
		return
	}
	s.store.mu.Lock()
	players := make(map[string]*Player, len(s.store.db.Players))
	for k, p := range s.store.db.Players {
		cp := *p
		players[k] = &cp
	}
	s.store.mu.Unlock()
	loc, err := time.LoadLocation("Europe/Rome")
	if err != nil {
		loc = time.UTC
	}
	now := s.now()
	days, plat := statsFilter(r)
	var from time.Time
	if days > 0 {
		from = now.Add(-time.Duration(days) * 24 * time.Hour)
	}
	byPlat := filterEvents(evs, time.Time{}, plat)
	inPeriod := filterEvents(byPlat, from, "")
	v := BuildStats(inPeriod, players, now, loc)
	out, shop := v.JSON(), s.shop.Summary()
	out.Shop = &shop
	out.Period, out.Plat = days, plat
	out.addActivity(BuildActivity(byPlat, now, loc))
	newByDay := newPlayersByDay(byPlat, loc) // a player's first day is over all time, not the first day inside the period
	for i := range out.Days {
		out.Days[i].NewPlayers = newByDay[out.Days[i].Day]
	}
	fromDay := from.In(loc).Format("2006-01-02")
	for d, n := range newByDay {
		out.PlayersAll += n
		if from.IsZero() || d >= fromDay {
			out.NewPlayers += n
		}
	}
	out.addModes(BuildModes(inPeriod))
	out.PlatOptions = platOptions(evs)
	writeJSON(w, http.StatusOK, out)
}
