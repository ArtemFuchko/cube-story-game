package main

// In-game shop paid with Telegram Stars (currency XTR).
//
// Flow: the game asks POST /api/shop/invoice for an item, the server stores a pending
// order and returns an invoice link made with createInvoiceLink. Telegram then calls
// our webhook (/tg/webhook, see bot.go): pre_checkout_query is validated against the
// pending order, and message.successful_payment records the purchase. The game polls
// GET /api/shop/owned; the server is the only source of truth for what was bought.

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// ---------------- catalog: the one place with items and prices ----------------

const ShopCurrency = "XTR" // Telegram Stars

type ShopItem struct {
	ID          string `json:"id"`
	Title       string `json:"title"`          // invoice title, 1..32 chars
	Description string `json:"-"`              // invoice description, 1..255 chars
	Price       int    `json:"price"`          // in Stars
	Gems        int    `json:"gems,omitempty"` // >0: can also be unlocked for this many in-game diamonds (POST /api/shop/gems)
}

// SkinGemPrice is the diamond price of a 5 Star skin; every skin can be unlocked for diamonds, priced in step with Stars
// (5⭐ = 300◆, 10⭐ = 600◆, 15⭐ = 900◆, 20⭐ = 1200◆). src/core.js GEM_PRICE mirrors the base.
const SkinGemPrice = 300

func init() {
	for i := range shopCatalog {
		shopCatalog[i].Gems = shopCatalog[i].Price / 5 * SkinGemPrice
	}
}

// Per hero the skins go up in price by 5 Stars: the secret skin 5 (also free after the finale), then Аніме, ТехноПанк, Космічне майбутнє, then the world skins.
// Сава-Єнот (sava_home) is outside the ladder: 5 Stars = 300 diamonds, right after the secret skin.
// Саша, Марік, Соня and Іра have no secret skin, so theirs start at 5. The game's wardrobe (src/core.js SKINS) shows them in this order.
var shopCatalog = []ShopItem{
	{ID: "sava_gold", Title: "Золотий Сава", Description: "Скін «Золотий лицар» для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "sava_home", Title: "Сава-Єнот", Description: "Скін «Сава-Єнот» (домашній халат з капюшоном-єнотом) для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "sava_anime", Title: "Сава-Самурай", Description: "Скін «Сава-Самурай» (Аніме) для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "sava_techno", Title: "Кібер-Сава", Description: "Скін «Кібер-Сава» (ТехноПанк) для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "sava_space", Title: "Сава-Астронавт", Description: "Скін «Сава-Астронавт» (Космічне майбутнє) для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 20},
	{ID: "sava_quiet", Title: "Сава-Сторож тиші", Description: "Скін «Сава-Сторож тиші» (світ «Тихе місто») для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 25},
	{ID: "sava_lava", Title: "Сава-Вождь вулкана", Description: "Скін «Сава-Вождь вулкана» (світ «Джунглі й вулкан») для Сави в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 30},
	{ID: "ilya_light", Title: "Світлий Ілюша", Description: "Скін «Світлий плащ» для Ілюші в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "ilya_anime", Title: "Ілюша-Шінобі", Description: "Скін «Ілюша-Шінобі» (Аніме) для Ілюші в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "ilya_techno", Title: "Кібер-Ілюша", Description: "Скін «Кібер-Ілюша» (ТехноПанк) для Ілюші в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "ilya_space", Title: "Ілюша-Комета", Description: "Скін «Ілюша-Комета» (Космічне майбутнє) для Ілюші в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 20},
	{ID: "ilya_quiet", Title: "Ілюша-Тінь глибин", Description: "Скін «Ілюша-Тінь глибин» (світ «Тихе місто») для Ілюші в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 25},
	{ID: "ilya_holo", Title: "Голо-Ілюша", Description: "Скін «Голо-Ілюша» (світ «Кіберпанк») для Ілюші в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 30},
	{ID: "alisa_star", Title: "Зоряна Аліса", Description: "Скін «Зоряна сцена» для Аліси в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "alisa_anime", Title: "Аліса-Чарівниця", Description: "Скін «Аліса-Чарівниця» (Аніме) для Аліси в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "alisa_techno", Title: "Неон-Аліса", Description: "Скін «Неон-Аліса» (ТехноПанк) для Аліси в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "alisa_space", Title: "Аліса-Астронавт", Description: "Скін «Аліса-Астронавт» (Космічне майбутнє) для Аліси в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 20},
	{ID: "alisa_holo", Title: "Голо-Аліса", Description: "Скін «Голо-Аліса» (світ «Кіберпанк») для Аліси в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 25},
	{ID: "sasha_anime", Title: "Аніме-Зоро", Description: "Скін «Аніме-Зоро» (Аніме) для Саші-Зоро в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "sasha_techno", Title: "Кібер-Зоро", Description: "Скін «Кібер-Зоро» (ТехноПанк) для Саші-Зоро в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "sasha_space", Title: "Космо-Ковбой Саша", Description: "Скін «Космо-Ковбой Саша» (Космічне майбутнє) для Саші-Зоро в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "marik_anime", Title: "Марік-Сьонен", Description: "Скін «Марік-Сьонен» (Аніме) для Маріка в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "marik_techno", Title: "Кібер-Марік", Description: "Скін «Кібер-Марік» (ТехноПанк) для Маріка в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "marik_space", Title: "Марік-Астронавт", Description: "Скін «Марік-Астронавт» (Космічне майбутнє) для Маріка в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "marik_skate", Title: "Марік-Скейтер", Description: "Скін «Марік-Скейтер» (світ «Мегаполіс») для Маріка в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 20},
	{ID: "sonya_anime", Title: "Соня-Айдол", Description: "Скін «Соня-Айдол» (Аніме) для Соні в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "sonya_techno", Title: "Неон-Соня", Description: "Скін «Неон-Соня» (ТехноПанк) для Соні в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "sonya_space", Title: "Соня-Комета", Description: "Скін «Соня-Комета» (Космічне майбутнє) для Соні в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "sonya_build", Title: "Соня-Будівельниця", Description: "Скін «Соня-Будівельниця» (світ «Мегаполіс») для Соні в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 20},
	{ID: "ira_anime", Title: "Іра-Сакура", Description: "Скін «Іра-Сакура» (Аніме) для Іри в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 5},
	{ID: "ira_techno", Title: "Кібер-Іра", Description: "Скін «Кібер-Іра» (ТехноПанк) для Іри в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 10},
	{ID: "ira_space", Title: "Іра-Астронавт", Description: "Скін «Іра-Астронавт» (Космічне майбутнє) для Іри в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 15},
	{ID: "ira_tropic", Title: "Іра-Тропічна", Description: "Скін «Іра-Тропічна» (світ «Джунглі й вулкан») для Іри в грі «Кубічні історії». Відкривається одразу після оплати.", Price: 20},
}

func shopItem(id string) (ShopItem, bool) {
	for _, it := range shopCatalog {
		if it.ID == id {
			return it, true
		}
	}
	return ShopItem{}, false
}

const (
	orderTTL           = 24 * time.Hour // a pending order can be paid within a day
	maxPendingPerUser  = 10             // anti-spam for invoice creation
	orderPruneAfter    = 7 * 24 * time.Hour
	payloadVersion     = "v1"
	payloadSigHexChars = 32
)

// ---------------- storage: /data/shop.json ----------------

type Order struct {
	ID      string    `json:"id"` // random nonce, part of the signed invoice payload
	User    int64     `json:"user"`
	Item    string    `json:"item"`
	Amount  int       `json:"amount"`
	Created time.Time `json:"created"`
	Paid    bool      `json:"paid,omitempty"`
}

type Purchase struct {
	ChargeID         string     `json:"charge_id"` // telegram_payment_charge_id, needed for refunds
	ProviderChargeID string     `json:"provider_charge_id,omitempty"`
	User             int64      `json:"user"`
	Name             string     `json:"name,omitempty"`
	Item             string     `json:"item"`
	Amount           int        `json:"amount"`
	Currency         string     `json:"currency"`
	Order            string     `json:"order,omitempty"`
	At               time.Time  `json:"at"`
	Refunded         bool       `json:"refunded,omitempty"`
	RefundedAt       *time.Time `json:"refunded_at,omitempty"`
}

// GemUnlock is a skin unlocked for in-game diamonds. Kept apart from Purchases so it never
// shows up in sales, Stars totals or refunds. The diamond wallet itself lives on the client.
type GemUnlock struct {
	User   int64     `json:"user"`
	Name   string    `json:"name,omitempty"`
	Item   string    `json:"item"`
	Gems   int       `json:"gems"`
	At     time.Time `json:"at"`
	Source string    `json:"source"` // always "gems"
}

type shopDB struct {
	Orders    map[string]*Order     `json:"orders"`
	Purchases map[string]*Purchase  `json:"purchases"`             // by charge id
	Unlocks   map[string]*GemUnlock `json:"gem_unlocks,omitempty"` // by "<user>:<item>"
}

type ShopStore struct {
	mu   sync.Mutex
	path string
	db   shopDB
}

func newShopDB() shopDB {
	return shopDB{Orders: map[string]*Order{}, Purchases: map[string]*Purchase{}, Unlocks: map[string]*GemUnlock{}}
}

// OpenShopStore loads the shop file; an empty path keeps everything in memory (tests).
func OpenShopStore(path string) (*ShopStore, error) {
	s := &ShopStore{path: path, db: newShopDB()}
	if path == "" {
		return s, nil
	}
	b, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return s, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(b, &s.db); err != nil {
		return nil, err
	}
	if s.db.Orders == nil {
		s.db.Orders = map[string]*Order{}
	}
	if s.db.Purchases == nil {
		s.db.Purchases = map[string]*Purchase{}
	}
	if s.db.Unlocks == nil {
		s.db.Unlocks = map[string]*GemUnlock{}
	}
	return s, nil
}

func (s *ShopStore) saveLocked() error {
	if s.path == "" {
		return nil
	}
	b, err := json.MarshalIndent(s.db, "", " ")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(s.path), 0o755); err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}

func randomHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}

var errTooManyOrders = errors.New("too many pending orders")

// NewOrder stores a pending order. Old unpaid orders are pruned on the way.
func (s *ShopStore) NewOrder(user int64, it ShopItem, now time.Time) (Order, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	pending := 0
	for id, o := range s.db.Orders {
		if !o.Paid && now.Sub(o.Created) > orderPruneAfter {
			delete(s.db.Orders, id)
			continue
		}
		if o.User == user && !o.Paid && now.Sub(o.Created) < time.Hour {
			pending++
		}
	}
	if pending >= maxPendingPerUser {
		return Order{}, errTooManyOrders
	}
	o := &Order{ID: randomHex(8), User: user, Item: it.ID, Amount: it.Price, Created: now}
	s.db.Orders[o.ID] = o
	return *o, s.saveLocked()
}

func (s *ShopStore) Order(id string) (Order, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	o, ok := s.db.Orders[id]
	if !ok {
		return Order{}, false
	}
	return *o, true
}

func gemKey(user int64, item string) string { return strconv.FormatInt(user, 10) + ":" + item }

func (s *ShopStore) ownsLocked(user int64, item string) bool {
	if s.db.Unlocks[gemKey(user, item)] != nil {
		return true
	}
	for _, p := range s.db.Purchases {
		if p.User == user && p.Item == item && !p.Refunded {
			return true
		}
	}
	return false
}

func (s *ShopStore) Owns(user int64, item string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.ownsLocked(user, item)
}

// RecordGemUnlock stores a diamond unlock once per user and item. Returns false if the user
// already owned the item (bought for Stars or unlocked before).
func (s *ShopStore) RecordGemUnlock(u GemUnlock) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.ownsLocked(u.User, u.Item) {
		return false, nil
	}
	cp := u
	cp.Source = "gems"
	s.db.Unlocks[gemKey(u.User, u.Item)] = &cp
	return true, s.saveLocked()
}

// GemUnlocks returns all diamond unlocks, newest first.
func (s *ShopStore) GemUnlocks() []GemUnlock {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]GemUnlock, 0, len(s.db.Unlocks))
	for _, u := range s.db.Unlocks {
		out = append(out, *u)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].At.After(out[j].At) })
	return out
}

// Owned lists the items a user has bought (not refunded) or unlocked for diamonds, in catalog order.
func (s *ShopStore) Owned(user int64) []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := []string{}
	for _, it := range shopCatalog {
		if s.ownsLocked(user, it.ID) {
			out = append(out, it.ID)
		}
	}
	return out
}

// RecordPayment stores a successful payment once per charge id (webhooks may be redelivered).
func (s *ShopStore) RecordPayment(p Purchase) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, dup := s.db.Purchases[p.ChargeID]; dup {
		return false, nil
	}
	cp := p
	s.db.Purchases[p.ChargeID] = &cp
	if o := s.db.Orders[p.Order]; o != nil {
		o.Paid = true
	}
	return true, s.saveLocked()
}

func (s *ShopStore) Purchase(chargeID string) (Purchase, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	p, ok := s.db.Purchases[chargeID]
	if !ok {
		return Purchase{}, false
	}
	return *p, true
}

// MarkRefunded revokes a purchase. Returns false if it was unknown or already refunded.
func (s *ShopStore) MarkRefunded(chargeID string, now time.Time) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	p, ok := s.db.Purchases[chargeID]
	if !ok || p.Refunded {
		return false, nil
	}
	p.Refunded, p.RefundedAt = true, &now
	return true, s.saveLocked()
}

// Purchases returns all purchases, newest first.
func (s *ShopStore) Purchases() []Purchase {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Purchase, 0, len(s.db.Purchases))
	for _, p := range s.db.Purchases {
		out = append(out, *p)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].At.After(out[j].At) })
	return out
}

// ShopSummary is what /stats can show: counts and Stars earned (refunds excluded from Stars).
type ShopSummary struct {
	Count    int `json:"count"`
	Stars    int `json:"stars"`
	Refunded int `json:"refunded"`
	Buyers   int `json:"buyers"`
	// skins unlocked for in-game diamonds: not sales, counted separately
	GemUnlocks int `json:"gem_unlocks"`
	GemPlayers int `json:"gem_players"`
	GemsSpent  int `json:"gems_spent"`
}

func (s *ShopStore) Summary() ShopSummary {
	var sum ShopSummary
	buyers := map[int64]bool{}
	for _, p := range s.Purchases() {
		if p.Refunded {
			sum.Refunded++
			continue
		}
		sum.Count++
		sum.Stars += p.Amount
		buyers[p.User] = true
	}
	sum.Buyers = len(buyers)
	gp := map[int64]bool{}
	for _, u := range s.GemUnlocks() {
		sum.GemUnlocks++
		sum.GemsSpent += u.Gems
		gp[u.User] = true
	}
	sum.GemPlayers = len(gp)
	return sum
}

// ---------------- signed invoice payload ----------------
// "v1:<user>:<item>:<order>:<sig>", sig = first 32 hex chars of HMAC-SHA256 with a key
// derived from the bot token. Fits Telegram's 128 byte payload limit.

func (s *Server) derivedKey(purpose string) []byte {
	m := hmac.New(sha256.New, []byte(s.cfg.BotToken))
	m.Write([]byte(purpose))
	return m.Sum(nil)
}

func (s *Server) payloadSig(body string) string {
	m := hmac.New(sha256.New, s.derivedKey("shop-payload"))
	m.Write([]byte(body))
	return hex.EncodeToString(m.Sum(nil))[:payloadSigHexChars]
}

func (s *Server) signPayload(o Order) string {
	body := fmt.Sprintf("%s:%d:%s:%s", payloadVersion, o.User, o.Item, o.ID)
	return body + ":" + s.payloadSig(body)
}

type payloadData struct {
	User  int64
	Item  string
	Order string
}

var errBadPayload = errors.New("bad payload")

func (s *Server) parsePayload(p string) (payloadData, error) {
	parts := strings.Split(p, ":")
	if len(parts) != 5 || parts[0] != payloadVersion {
		return payloadData{}, errBadPayload
	}
	body := strings.Join(parts[:4], ":")
	if !hmac.Equal([]byte(parts[4]), []byte(s.payloadSig(body))) {
		return payloadData{}, errBadPayload
	}
	uid, err := strconv.ParseInt(parts[1], 10, 64)
	if err != nil {
		return payloadData{}, errBadPayload
	}
	return payloadData{User: uid, Item: parts[2], Order: parts[3]}, nil
}

// ---------------- HTTP: /api/shop/* ----------------

func (s *Server) handleShopOwned(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, 200, map[string]any{"owned": s.shop.Owned(d.User.ID), "items": shopCatalog, "currency": ShopCurrency})
}

func (s *Server) handleShopInvoice(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q struct {
		Item string `json:"item"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1024)).Decode(&q); err != nil {
		writeJSON(w, 400, map[string]string{"error": "bad json"})
		return
	}
	it, ok := shopItem(q.Item)
	if !ok {
		writeJSON(w, 400, map[string]string{"error": "unknown item"})
		return
	}
	if s.shop.Owns(d.User.ID, it.ID) {
		writeJSON(w, 409, map[string]string{"error": "already owned"})
		return
	}
	o, err := s.shop.NewOrder(d.User.ID, it, s.now())
	if errors.Is(err, errTooManyOrders) {
		writeJSON(w, 429, map[string]string{"error": "too many orders"})
		return
	}
	if err != nil {
		log.Printf("shop order: %v", err)
		writeJSON(w, 500, map[string]string{"error": "store"})
		return
	}
	var link string
	err = s.tgCall("createInvoiceLink", map[string]any{
		"title":          it.Title,
		"description":    it.Description,
		"payload":        s.signPayload(o),
		"provider_token": "", // empty for Telegram Stars
		"currency":       ShopCurrency,
		"prices":         []map[string]any{{"label": it.Title, "amount": it.Price}},
	}, &link)
	if err != nil || link == "" {
		log.Printf("createInvoiceLink: %v", err)
		writeJSON(w, 502, map[string]string{"error": "telegram"})
		return
	}
	writeJSON(w, 200, map[string]any{"link": link, "item": it.ID, "price": it.Price})
}

// POST /api/shop/gems {item}: the game spent diamonds (client-side wallet) on a skin; record the
// unlock so it survives reinstall and syncs to other devices via /api/shop/owned.
func (s *Server) handleShopGems(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q struct {
		Item string `json:"item"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1024)).Decode(&q); err != nil {
		writeJSON(w, 400, map[string]string{"error": "bad json"})
		return
	}
	it, ok := shopItem(q.Item)
	if !ok || it.Gems <= 0 {
		writeJSON(w, 400, map[string]string{"error": "not for gems"})
		return
	}
	name := strings.TrimSpace(d.User.FirstName + " " + d.User.LastName)
	added, err := s.shop.RecordGemUnlock(GemUnlock{User: d.User.ID, Name: name, Item: it.ID, Gems: it.Gems, At: s.now()})
	if err != nil {
		log.Printf("shop gems: %v", err)
		writeJSON(w, 500, map[string]string{"error": "store"})
		return
	}
	writeJSON(w, 200, map[string]any{"ok": true, "item": it.ID, "new": added, "owned": s.shop.Owned(d.User.ID)})
}
