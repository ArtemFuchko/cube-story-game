package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

// fakeTG records Bot API calls and answers them like Telegram would.
type fakeTG struct {
	mu        sync.Mutex
	calls     []fakeCall
	refundErr string
}

type fakeCall struct {
	Method string
	Params map[string]any
}

func (f *fakeTG) handler(t *testing.T) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !strings.HasPrefix(r.URL.Path, "/bot"+testToken+"/") {
			t.Errorf("bad path %s", r.URL.Path)
			w.WriteHeader(404)
			return
		}
		method := strings.TrimPrefix(r.URL.Path, "/bot"+testToken+"/")
		var p map[string]any
		_ = json.NewDecoder(r.Body).Decode(&p)
		f.mu.Lock()
		f.calls = append(f.calls, fakeCall{method, p})
		refundErr := f.refundErr
		f.mu.Unlock()
		switch method {
		case "createInvoiceLink":
			fmt.Fprint(w, `{"ok":true,"result":"https://t.me/$invoice-abc"}`)
		case "refundStarPayment":
			if refundErr != "" {
				fmt.Fprintf(w, `{"ok":false,"description":%q}`, refundErr)
				return
			}
			fmt.Fprint(w, `{"ok":true,"result":true}`)
		case "sendMessage":
			fmt.Fprint(w, `{"ok":true,"result":{"message_id":1}}`)
		default:
			fmt.Fprint(w, `{"ok":true,"result":true}`)
		}
	}
}

func (f *fakeTG) find(method string) []fakeCall {
	f.mu.Lock()
	defer f.mu.Unlock()
	var out []fakeCall
	for _, c := range f.calls {
		if c.Method == method {
			out = append(out, c)
		}
	}
	return out
}

func (f *fakeTG) reset() { f.mu.Lock(); f.calls = nil; f.mu.Unlock() }

type shopEnv struct {
	t   *testing.T
	srv *Server
	h   http.Handler
	tg  *fakeTG
}

func newShopEnv(t *testing.T, admin int64) *shopEnv {
	t.Helper()
	f := &fakeTG{}
	ts := httptest.NewServer(f.handler(t))
	t.Cleanup(ts.Close)
	st, _ := OpenStore("")
	srv := NewServer(Config{BotToken: testToken, AllowedOrigin: "https://artemfuchko.github.io", MaxAge: time.Hour, AdminID: admin, PublicURL: "https://game.example"}, st)
	srv.tgAPI = ts.URL
	sh, err := OpenShopStore(filepath.Join(t.TempDir(), "shop.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv.shop = sh
	return &shopEnv{t: t, srv: srv, h: srv.Routes(), tg: f}
}

func (e *shopEnv) api(method, path string, user TgUser, body string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, path, strings.NewReader(body))
	r.Header.Set("X-Init-Data", makeInitData(e.t, user, "", time.Now()))
	r.Header.Set("Origin", "https://artemfuchko.github.io")
	w := httptest.NewRecorder()
	e.h.ServeHTTP(w, r)
	return w
}

func (e *shopEnv) hook(update any, secret string) *httptest.ResponseRecorder {
	b, _ := json.Marshal(update)
	r := httptest.NewRequest("POST", "/tg/webhook", strings.NewReader(string(b)))
	if secret != "" {
		r.Header.Set("X-Telegram-Bot-Api-Secret-Token", secret)
	}
	w := httptest.NewRecorder()
	e.h.ServeHTTP(w, r)
	return w
}

// invoice creates an invoice through the API and returns the signed payload sent to Telegram.
func (e *shopEnv) invoice(user TgUser, item string) string {
	e.t.Helper()
	e.tg.reset()
	w := e.api("POST", "/api/shop/invoice", user, `{"item":"`+item+`"}`)
	if w.Code != 200 {
		e.t.Fatalf("invoice: %d %s", w.Code, w.Body)
	}
	calls := e.tg.find("createInvoiceLink")
	if len(calls) != 1 {
		e.t.Fatalf("createInvoiceLink calls: %d", len(calls))
	}
	return calls[0].Params["payload"].(string)
}

func preCheckout(id string, from TgUser, amount int, payload string) map[string]any {
	return map[string]any{"update_id": 1, "pre_checkout_query": map[string]any{
		"id": id, "from": from, "currency": "XTR", "total_amount": amount, "invoice_payload": payload}}
}

func paid(from TgUser, charge, payload string) map[string]any {
	return map[string]any{"update_id": 2, "message": map[string]any{
		"message_id": 10, "from": from, "chat": map[string]any{"id": from.ID, "type": "private"},
		"successful_payment": map[string]any{"currency": "XTR", "total_amount": 5, "invoice_payload": payload,
			"telegram_payment_charge_id": charge, "provider_payment_charge_id": ""}}}
}

func botMsg(from TgUser, text string) map[string]any {
	return map[string]any{"update_id": 3, "message": map[string]any{
		"message_id": 11, "from": from, "chat": map[string]any{"id": from.ID, "type": "private"}, "text": text}}
}

func (e *shopEnv) owned(user TgUser) []string {
	e.t.Helper()
	w := e.api("GET", "/api/shop/owned", user, "")
	if w.Code != 200 {
		e.t.Fatalf("owned: %d %s", w.Code, w.Body)
	}
	var res struct {
		Owned []string
		Items []ShopItem
	}
	_ = json.Unmarshal(w.Body.Bytes(), &res)
	if len(res.Items) != len(shopCatalog) || res.Items[0].ID != "sava_night" || res.Items[0].Price != 5 {
		e.t.Fatalf("catalog missing: %s", w.Body)
	}
	return res.Owned
}

var (
	sava = TgUser{ID: 101, FirstName: "Сава"}
	ilya = TgUser{ID: 202, FirstName: "Ілюша"}
)

func TestInvoiceCreation(t *testing.T) {
	e := newShopEnv(t, 0)
	payload := e.invoice(sava, "sava_night")
	c := e.tg.find("createInvoiceLink")[0].Params
	if c["currency"] != "XTR" || c["provider_token"] != "" || c["title"] != "Сава-Нічний вартовий" {
		t.Fatalf("invoice params: %v", c)
	}
	prices := c["prices"].([]any)
	if len(prices) != 1 || prices[0].(map[string]any)["amount"].(float64) != 5 {
		t.Fatalf("prices: %v", prices)
	}
	if len(payload) > 128 || !strings.HasPrefix(payload, "v1:101:sava_night:") {
		t.Fatalf("payload: %q", payload)
	}
	if p, err := e.srv.parsePayload(payload); err != nil || p.User != 101 || p.Item != "sava_night" {
		t.Fatalf("parse: %+v %v", p, err)
	}
	if _, err := e.srv.parsePayload(strings.Replace(payload, ":101:", ":102:", 1)); err == nil {
		t.Fatal("tampered payload must fail")
	}
	if w := e.api("POST", "/api/shop/invoice", sava, `{"item":"dragon"}`); w.Code != 400 {
		t.Fatalf("unknown item: %d", w.Code)
	}
	r := httptest.NewRequest("POST", "/api/shop/invoice", strings.NewReader(`{"item":"sava_night"}`))
	w := httptest.NewRecorder()
	e.h.ServeHTTP(w, r)
	if w.Code != 401 {
		t.Fatalf("no initData must be 401, got %d", w.Code)
	}
	for i := 0; i < maxPendingPerUser; i++ {
		e.api("POST", "/api/shop/invoice", ilya, `{"item":"ilya_light"}`)
	}
	if w := e.api("POST", "/api/shop/invoice", ilya, `{"item":"ilya_light"}`); w.Code != 429 {
		t.Fatalf("invoice spam must be limited, got %d", w.Code)
	}
}

func TestWebhookSecret(t *testing.T) {
	e := newShopEnv(t, 0)
	if w := e.hook(botMsg(sava, "/start"), ""); w.Code != 401 {
		t.Fatalf("missing secret: %d", w.Code)
	}
	if w := e.hook(botMsg(sava, "/start"), "wrong"); w.Code != 401 {
		t.Fatalf("wrong secret: %d", w.Code)
	}
	if len(e.tg.calls) != 0 {
		t.Fatal("rejected update must not reach the bot")
	}
	if w := e.hook(botMsg(sava, "/start"), e.srv.webhookSecret()); w.Code != 200 {
		t.Fatalf("good secret: %d", w.Code)
	}
	sm := e.tg.find("sendMessage")
	if len(sm) != 1 || !strings.Contains(fmt.Sprint(sm[0].Params["reply_markup"]), gameLink) {
		t.Fatalf("/start reply: %+v", sm)
	}
	if s := e.srv.webhookSecret(); len(s) != 32 || strings.Contains(s, testToken) {
		t.Fatalf("secret %q", s)
	}
}

func lastPreCheckout(t *testing.T, e *shopEnv) map[string]any {
	t.Helper()
	c := e.tg.find("answerPreCheckoutQuery")
	if len(c) == 0 {
		t.Fatal("no answerPreCheckoutQuery")
	}
	return c[len(c)-1].Params
}

func TestPreCheckout(t *testing.T) {
	e := newShopEnv(t, 0)
	sec := e.srv.webhookSecret()
	payload := e.invoice(sava, "sava_night")

	e.hook(preCheckout("q1", sava, 5, payload), sec)
	if a := lastPreCheckout(t, e); a["ok"] != true || a["pre_checkout_query_id"] != "q1" {
		t.Fatalf("valid must pass: %v", a)
	}
	cases := []struct {
		name    string
		from    TgUser
		amount  int
		payload string
	}{
		{"wrong amount", sava, 1, payload},
		{"other user", ilya, 5, payload},
		{"tampered", sava, 5, strings.Replace(payload, "sava_night", "ilya_light", 1)},
		{"garbage", sava, 5, "hello"},
		{"unknown order", sava, 5, e.srv.signPayload(Order{ID: "deadbeef", User: sava.ID, Item: "sava_night"})},
	}
	for _, c := range cases {
		e.hook(preCheckout("q-"+c.name, c.from, c.amount, c.payload), sec)
		a := lastPreCheckout(t, e)
		if a["ok"] != false || a["error_message"] == "" || a["pre_checkout_query_id"] != "q-"+c.name {
			t.Fatalf("%s must fail: %v", c.name, a)
		}
		if strings.Contains(a["error_message"].(string), "—") {
			t.Fatal("no em dashes in user texts")
		}
	}
	// currency check
	up := preCheckout("q-cur", sava, 5, payload)
	up["pre_checkout_query"].(map[string]any)["currency"] = "USD"
	e.hook(up, sec)
	if a := lastPreCheckout(t, e); a["ok"] != false {
		t.Fatalf("wrong currency must fail: %v", a)
	}
	// expired order
	e.srv.now = func() time.Time { return time.Now().Add(orderTTL + time.Hour) }
	e.hook(preCheckout("q-old", sava, 5, payload), sec)
	if a := lastPreCheckout(t, e); a["ok"] != false {
		t.Fatalf("expired order must fail: %v", a)
	}
	e.srv.now = time.Now
	// already owned: pay once, then a second fresh order is refused at invoice time and at pre-checkout
	payload2 := e.invoice(sava, "sava_night")
	e.hook(paid(sava, "ch-1", payload), sec)
	if w := e.api("POST", "/api/shop/invoice", sava, `{"item":"sava_night"}`); w.Code != 409 {
		t.Fatalf("owned item invoice: %d", w.Code)
	}
	e.hook(preCheckout("q-owned", sava, 5, payload2), sec)
	if a := lastPreCheckout(t, e); a["ok"] != false {
		t.Fatalf("already owned must fail: %v", a)
	}
	e.hook(preCheckout("q-paid", sava, 5, payload), sec)
	if a := lastPreCheckout(t, e); a["ok"] != false {
		t.Fatalf("paid order must not be paid again: %v", a)
	}
}

func TestSuccessfulPaymentIdempotentAndOwned(t *testing.T) {
	e := newShopEnv(t, 999)
	sec := e.srv.webhookSecret()
	if got := e.owned(sava); len(got) != 0 {
		t.Fatalf("nothing owned yet: %v", got)
	}
	payload := e.invoice(sava, "alisa_star")
	e.tg.reset()
	for i := 0; i < 3; i++ { // Telegram may redeliver the same update
		if w := e.hook(paid(sava, "ch-42", payload), sec); w.Code != 200 {
			t.Fatalf("payment hook: %d", w.Code)
		}
	}
	if got := e.owned(sava); len(got) != 1 || got[0] != "alisa_star" {
		t.Fatalf("owned: %v", got)
	}
	if got := e.owned(ilya); len(got) != 0 {
		t.Fatalf("other user owns nothing: %v", got)
	}
	if len(e.srv.shop.Purchases()) != 1 {
		t.Fatalf("duplicate purchase: %+v", e.srv.shop.Purchases())
	}
	sm := e.tg.find("sendMessage")
	if len(sm) != 2 { // thanks to the buyer + note to the admin, only once
		t.Fatalf("messages: %+v", sm)
	}
	if sum := e.srv.shop.Summary(); sum.Count != 1 || sum.Stars != 5 || sum.Buyers != 1 {
		t.Fatalf("summary %+v", sum)
	}
	// persisted across restarts
	sh2, err := OpenShopStore(e.srv.shop.path)
	if err != nil || !sh2.Owns(sava.ID, "alisa_star") {
		t.Fatalf("not persisted: %v", err)
	}
}

func TestRefundRevokes(t *testing.T) {
	const admin = 999
	e := newShopEnv(t, admin)
	sec := e.srv.webhookSecret()
	payload := e.invoice(sava, "sava_night")
	e.hook(paid(sava, "ch-7", payload), sec)

	// non-admin cannot refund
	e.tg.reset()
	e.hook(botMsg(ilya, "/refund ch-7"), sec)
	if len(e.tg.find("refundStarPayment")) != 0 || !e.srv.shop.Owns(sava.ID, "sava_night") {
		t.Fatal("non-admin refund must be ignored")
	}
	// Telegram error keeps the purchase
	e.tg.refundErr = "CHARGE_ALREADY_REFUNDED"
	e.hook(botMsg(TgUser{ID: admin, FirstName: "Артем"}, "/refund ch-7"), sec)
	if !e.srv.shop.Owns(sava.ID, "sava_night") {
		t.Fatal("failed refund must not revoke")
	}
	e.tg.refundErr = ""
	e.tg.reset()
	e.hook(botMsg(TgUser{ID: admin, FirstName: "Артем"}, "/refund ch-7"), sec)
	rf := e.tg.find("refundStarPayment")
	if len(rf) != 1 || rf[0].Params["user_id"].(float64) != float64(sava.ID) || rf[0].Params["telegram_payment_charge_id"] != "ch-7" {
		t.Fatalf("refund call: %+v", rf)
	}
	if got := e.owned(sava); len(got) != 0 {
		t.Fatalf("refunded item must be revoked: %v", got)
	}
	// second refund is a no-op, and the refunded_payment service message is idempotent
	e.tg.reset()
	e.hook(botMsg(TgUser{ID: admin, FirstName: "Артем"}, "/refund ch-7"), sec)
	if len(e.tg.find("refundStarPayment")) != 0 {
		t.Fatal("double refund")
	}
	up := paid(sava, "ch-7", payload)
	msg := up["message"].(map[string]any)
	msg["refunded_payment"], msg["successful_payment"] = msg["successful_payment"], nil
	if w := e.hook(up, sec); w.Code != 200 {
		t.Fatalf("refunded_payment: %d", w.Code)
	}
	// sales report for the admin
	e.tg.reset()
	e.hook(botMsg(TgUser{ID: admin, FirstName: "Артем"}, "/sales"), sec)
	sm := e.tg.find("sendMessage")
	if len(sm) != 1 || !strings.Contains(sm[0].Params["text"].(string), "повернень: 1") || !strings.Contains(sm[0].Params["text"].(string), "ch-7") {
		t.Fatalf("sales: %+v", sm)
	}
	// can buy again after a refund
	if w := e.api("POST", "/api/shop/invoice", sava, `{"item":"sava_night"}`); w.Code != 200 {
		t.Fatalf("rebuy after refund: %d", w.Code)
	}
}

func TestAdminCommandsDisabledWithoutAdmin(t *testing.T) {
	e := newShopEnv(t, 0)
	sec := e.srv.webhookSecret()
	payload := e.invoice(sava, "sava_night")
	e.hook(paid(sava, "ch-1", payload), sec)
	e.hook(botMsg(TgUser{ID: 0, FirstName: "x"}, "/refund ch-1"), sec)
	e.hook(botMsg(sava, "/refund ch-1"), sec)
	if len(e.tg.find("refundStarPayment")) != 0 {
		t.Fatal("admin commands must be off without ADMIN_ID")
	}
}

func TestSupportRelay(t *testing.T) {
	const admin = 999
	e := newShopEnv(t, admin)
	sec := e.srv.webhookSecret()
	e.tg.reset()
	e.hook(botMsg(sava, "/paysupport"), sec)
	sm := e.tg.find("sendMessage")
	if len(sm) != 2 || sm[1].Params["chat_id"].(float64) != admin {
		t.Fatalf("paysupport must answer the user and notify the admin: %+v", sm)
	}
	e.tg.reset()
	e.hook(botMsg(sava, "скін не з'явився"), sec)
	sm = e.tg.find("sendMessage")
	if len(sm) != 2 || !strings.Contains(sm[0].Params["text"].(string), "(id 101)") {
		t.Fatalf("relay to admin: %+v", sm)
	}
	// admin answers by replying to the relayed message
	e.tg.reset()
	up := botMsg(TgUser{ID: admin, FirstName: "Артем"}, "Вже дивлюсь!")
	up["message"].(map[string]any)["reply_to_message"] = map[string]any{"message_id": 5, "chat": map[string]any{"id": admin, "type": "private"}, "text": "Повідомлення від Сава (id 101):\nскін не з'явився"}
	e.hook(up, sec)
	sm = e.tg.find("sendMessage")
	if len(sm) != 2 || sm[0].Params["chat_id"].(float64) != 101 || !strings.Contains(sm[0].Params["text"].(string), "Вже дивлюсь!") {
		t.Fatalf("admin reply: %+v", sm)
	}
	e.tg.reset()
	e.hook(botMsg(sava, "/privacy"), sec)
	if sm := e.tg.find("sendMessage"); len(sm) != 1 || !strings.Contains(sm[0].Params["text"].(string), "https://game.example/privacy") {
		t.Fatalf("privacy: %+v", sm)
	}
}

func TestInlineQueryAnswersGameCard(t *testing.T) {
	e := newShopEnv(t, 0)
	if err := e.srv.handleUpdate(tgUpdate{InlineQuery: &tgInlineQuery{ID: "q1", From: TgUser{ID: 7, Lang: "en"}}}); err != nil {
		t.Fatal(err)
	}
	c := e.tg.find("answerInlineQuery")
	if len(c) != 1 || c[0].Params["inline_query_id"] != "q1" {
		t.Fatalf("answerInlineQuery calls: %v", c)
	}
	card := fmt.Sprint(c[0].Params["results"])
	for _, want := range []string{"type:photo", "promo/invite.jpg", "Play with me!", gameLink} {
		if !strings.Contains(card, want) {
			t.Errorf("card has no %q: %s", want, card)
		}
	}
}

func TestSetupBotRegistersWebhook(t *testing.T) {
	e := newShopEnv(t, 0)
	if err := e.srv.setupBot(); err != nil {
		t.Fatal(err)
	}
	c := e.tg.find("setWebhook")
	if len(c) != 1 {
		t.Fatalf("setWebhook calls: %d", len(c))
	}
	p := c[0].Params
	if p["url"] != "https://game.example/tg/webhook" || p["secret_token"] != e.srv.webhookSecret() {
		t.Fatalf("setWebhook params: %v", p)
	}
	if fmt.Sprint(p["allowed_updates"]) != "[message pre_checkout_query callback_query inline_query]" {
		t.Fatalf("allowed_updates: %v", p["allowed_updates"])
	}
	if len(e.tg.find("setMyCommands")) != 3 { // uk default + en + it
		t.Fatal("commands not published")
	}
	// without PUBLIC_URL nothing is called
	e.tg.reset()
	e.srv.cfg.PublicURL = ""
	if err := e.srv.setupBot(); err != nil || len(e.tg.calls) != 0 {
		t.Fatalf("no PUBLIC_URL must be a no-op: %v %d", err, len(e.tg.calls))
	}
}

func TestPrivacyPage(t *testing.T) {
	e := newShopEnv(t, 0)
	w := httptest.NewRecorder()
	e.h.ServeHTTP(w, httptest.NewRequest("GET", "/privacy", nil))
	body := w.Body.String()
	if w.Code != 200 || !strings.Contains(body, "Політика конфіденційності") || !strings.Contains(body, "Privacy policy") || strings.Contains(body, "—") {
		t.Fatalf("privacy: %d", w.Code)
	}
}

// The owner's pricing rule: four price groups. World skins cost by their world (2-7: 5, 10-17: 10,
// Кіберпанк, Космос, Хелоуін: 15, Римляни, Аквапарк: 20); the skins outside the worlds have fixed prices.
func TestCatalogPricing(t *testing.T) {
	worldPrice := func(w int) int {
		switch {
		case w <= 7:
			return 5
		case w == 18 || w == 20:
			return 20
		case w == 8 || w == 9 || w == 19:
			return 15
		default:
			return 10
		}
	}
	noWorld := map[string]int{
		"sava_gold": 20, "ilya_light": 20, "alisa_star": 20, "sava_home": 10, "ilya_techno": 10, "alisa_techno": 10,
		"sava_anime": 10, "ilya_anime": 10, "alisa_anime": 10, "sasha_anime": 10, "marik_anime": 10, "sonya_anime": 10, "ira_anime": 10,
	}
	heroes := []string{"sava", "ilya", "alisa", "sasha", "marik", "kira", "matvii", "sonya", "ira"}
	worlds := map[string]map[int]string{}
	for _, it := range shopCatalog {
		if it.Title == "" || len([]rune(it.Title)) > 32 || it.Description == "" || len([]rune(it.Description)) > 255 {
			t.Errorf("%s: bad title/description", it.ID)
		}
		if it.World == 0 {
			if want, ok := noWorld[it.ID]; !ok || it.Price != want {
				t.Errorf("%s: price %d, want %d", it.ID, it.Price, want)
			}
			continue
		}
		if want := worldPrice(it.World); it.Price != want {
			t.Errorf("%s (world %d): price %d, want %d", it.ID, it.World, it.Price, want)
		}
		h := strings.SplitN(it.ID, "_", 2)[0]
		if worlds[h] == nil {
			worlds[h] = map[int]string{}
		}
		if prev := worlds[h][it.World]; prev != "" {
			t.Errorf("%s and %s: two skins of world %d", prev, it.ID, it.World)
		}
		worlds[h][it.World] = it.ID
	}
	// every hero has a skin for each world 2..20: the gift for beating the boss of the world before
	for _, h := range heroes {
		if len(worlds[h]) != 19 || worlds[h][2] == "" || worlds[h][20] == "" {
			t.Errorf("%s: %d world skins, want 19 (worlds 2..20)", h, len(worlds[h]))
		}
	}
	if want := 19*len(heroes) + len(noWorld); len(shopCatalog) != want {
		t.Fatalf("catalog has %d items, want %d", len(shopCatalog), want)
	}
	// catalog order = wardrobe order: price never goes down within each hero
	last := map[string]int{}
	for _, it := range shopCatalog {
		h := strings.SplitN(it.ID, "_", 2)[0]
		if it.Price < last[h] {
			t.Errorf("%s is out of order", it.ID)
		}
		last[h] = it.Price
	}
}
