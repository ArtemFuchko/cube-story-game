package main

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestGemsCatalog(t *testing.T) {
	// every skin has a diamond price in step with its Stars price: 5⭐ = 300◆ ... 20⭐ = 1200◆
	for _, it := range shopCatalog {
		if it.Gems != it.Price*60 || it.Gems < SkinGemPrice {
			t.Errorf("%s: gems %d price %d", it.ID, it.Gems, it.Price)
		}
	}
	if SkinGemPrice != 300 {
		t.Errorf("gem price %d", SkinGemPrice)
	}
}

func TestGemsUnlock(t *testing.T) {
	e := newShopEnv(t, 0)
	// not allowed: unknown item, bad json
	for _, body := range []string{`{"item":"dragon"}`, `nope`} {
		if w := e.api("POST", "/api/shop/gems", sava, body); w.Code != 400 {
			t.Fatalf("%s: %d", body, w.Code)
		}
	}
	if w := e.api("POST", "/api/shop/gems", sava, `{"item":"sava_night"}`); w.Code != 409 {
		t.Fatalf("gems with no server wallet: %d %s, want 409", w.Code, w.Body)
	}
	if _, _, err := e.srv.store.SeedWallet(sava.ID, 299, time.Now()); err != nil {
		t.Fatalf("seed wallet: %v", err)
	}
	if w := e.api("POST", "/api/shop/gems", sava, `{"item":"sava_night"}`); w.Code != 402 || !strings.Contains(w.Body.String(), `"wallet":299`) {
		t.Fatalf("gems with 299 of 300 diamonds: %d %s, want 402 and the balance", w.Code, w.Body)
	}
	if _, err := e.srv.store.Spend(sava.ID, -201); err != nil {
		t.Fatalf("top up: %v", err)
	}
	w := e.api("POST", "/api/shop/gems", sava, `{"item":"sava_night"}`)
	if w.Code != 200 {
		t.Fatalf("gems: %d %s", w.Code, w.Body)
	}
	if bal, _ := e.srv.store.WalletBal(sava.ID); bal != 200 {
		t.Fatalf("wallet after a 300 skin from 500: %d, want 200", bal)
	}
	var res struct {
		New   bool
		Owned []string
	}
	_ = json.Unmarshal(w.Body.Bytes(), &res)
	if !res.New || len(res.Owned) != 1 || res.Owned[0] != "sava_night" {
		t.Fatalf("res: %s", w.Body)
	}
	// idempotent
	w = e.api("POST", "/api/shop/gems", sava, `{"item":"sava_night"}`)
	_ = json.Unmarshal(w.Body.Bytes(), &res)
	if w.Code != 200 || res.New {
		t.Fatalf("repeat: %d %s", w.Code, w.Body)
	}
	if bal, _ := e.srv.store.WalletBal(sava.ID); bal != 200 {
		t.Fatalf("wallet after a repeat unlock: %d, want 200 (no second charge)", bal)
	}
	if o := e.owned(sava); len(o) != 1 || o[0] != "sava_night" {
		t.Fatalf("owned: %v", o)
	}
	if o := e.owned(ilya); len(o) != 0 {
		t.Fatalf("other user owned: %v", o)
	}
	// owned item cannot be invoiced for Stars
	if w := e.api("POST", "/api/shop/invoice", sava, `{"item":"sava_night"}`); w.Code != 409 {
		t.Fatalf("invoice of gem-owned: %d", w.Code)
	}
	// not a sale: no purchases, no Stars, counted separately
	if len(e.srv.shop.Purchases()) != 0 {
		t.Fatal("gem unlock must not be a purchase")
	}
	sum := e.srv.shop.Summary()
	if sum.Count != 0 || sum.Stars != 0 || sum.GemUnlocks != 1 || sum.GemPlayers != 1 || sum.GemsSpent != 300 {
		t.Fatalf("summary: %+v", sum)
	}
	if r := e.srv.salesReport(); !strings.Contains(r, "За діаманти:</b> 1") || !strings.Contains(r, "Покупки:</b> 0") {
		t.Fatalf("sales: %s", r)
	}
	// survives a restart (reinstall = same server record)
	sh, err := OpenShopStore(e.srv.shop.path)
	if err != nil || !sh.Owns(sava.ID, "sava_night") {
		t.Fatalf("reload: %v", err)
	}
	if u := sh.GemUnlocks(); len(u) != 1 || u[0].Source != "gems" || u[0].Gems != 300 {
		t.Fatalf("unlocks: %+v", u)
	}
	// no initData: 401
	r := httptest.NewRequest("POST", "/api/shop/gems", strings.NewReader(`{"item":"ilya_light"}`))
	rw := httptest.NewRecorder()
	e.h.ServeHTTP(rw, r)
	if rw.Code != 401 {
		t.Fatalf("no auth: %d", rw.Code)
	}
}

func TestGiftUnlock(t *testing.T) {
	e := newShopEnv(t, 0)
	// only world skins are gifts: not a secret skin, not an unknown item, not bad json
	for _, body := range []string{`{"item":"sava_gold"}`, `{"item":"sava_anime"}`, `{"item":"dragon"}`, `nope`} {
		if w := e.api("POST", "/api/shop/gift", sava, body); w.Code != 400 {
			t.Fatalf("%s: %d", body, w.Code)
		}
	}
	var res struct {
		New   bool
		Owned []string
	}
	if w := e.api("POST", "/api/shop/gift", sava, `{"item":"sava_night"}`); w.Code != 409 {
		t.Fatalf("gift with no boss result: %d %s, want 409", w.Code, w.Body)
	}
	if _, err := e.srv.store.Submit(sava.ID, bossLevel(1), Score{TimeMS: 90_000, At: time.Now()}); err != nil {
		t.Fatalf("boss score: %v", err)
	}
	w := e.api("POST", "/api/shop/gift", sava, `{"item":"sava_night"}`)
	if err := json.Unmarshal(w.Body.Bytes(), &res); w.Code != 200 || err != nil || !res.New || len(res.Owned) != 1 || res.Owned[0] != "sava_night" {
		t.Fatalf("gift: %d %s", w.Code, w.Body)
	}
	// idempotent: a second gift of the same skin adds nothing
	w = e.api("POST", "/api/shop/gift", sava, `{"item":"sava_night"}`)
	if err := json.Unmarshal(w.Body.Bytes(), &res); w.Code != 200 || err != nil || res.New {
		t.Fatalf("repeat: %d %s", w.Code, w.Body)
	}
	if o := e.owned(ilya); len(o) != 0 {
		t.Fatalf("other user owned: %v", o)
	}
	// a gifted skin cannot be bought again, for Stars or for diamonds
	if w := e.api("POST", "/api/shop/invoice", sava, `{"item":"sava_night"}`); w.Code != 409 {
		t.Fatalf("invoice of gifted: %d", w.Code)
	}
	if w := e.api("POST", "/api/shop/gems", sava, `{"item":"sava_night"}`); w.Code != 200 || !strings.Contains(w.Body.String(), `"new":false`) {
		t.Fatalf("gems of gifted: %d %s", w.Code, w.Body)
	}
	// a gift is not a sale and spends no diamonds
	if sum := e.srv.shop.Summary(); sum.Count != 0 || sum.GemUnlocks != 0 || sum.GemsSpent != 0 {
		t.Fatalf("summary: %+v", sum)
	}
	sh, err := OpenShopStore(e.srv.shop.path)
	if err != nil {
		t.Fatalf("reload: %v", err)
	}
	if !sh.Owns(sava.ID, "sava_night") || len(sh.GemUnlocks()) != 0 {
		t.Fatalf("after reload: owns %v, diamond unlocks %+v", sh.Owns(sava.ID, "sava_night"), sh.GemUnlocks())
	}
}
