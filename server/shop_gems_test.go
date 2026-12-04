package main

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestGemsCatalog(t *testing.T) {
	want := map[string]bool{"sava_gold": true, "ilya_light": true, "alisa_star": true, "sasha_anime": true}
	for _, it := range shopCatalog {
		if want[it.ID] {
			if it.Gems != SkinGemPrice || it.Price != 5 {
				t.Errorf("%s: gems %d price %d", it.ID, it.Gems, it.Price)
			}
		} else if it.Gems != 0 {
			t.Errorf("%s must not be sold for gems", it.ID)
		}
	}
	if SkinGemPrice != 300 {
		t.Errorf("gem price %d", SkinGemPrice)
	}
}

func TestGemsUnlock(t *testing.T) {
	e := newShopEnv(t, 0)
	// not allowed: unknown, Stars-only item, bad json
	for _, body := range []string{`{"item":"dragon"}`, `{"item":"sava_anime"}`, `nope`} {
		if w := e.api("POST", "/api/shop/gems", sava, body); w.Code != 400 {
			t.Fatalf("%s: %d", body, w.Code)
		}
	}
	w := e.api("POST", "/api/shop/gems", sava, `{"item":"sava_gold"}`)
	if w.Code != 200 {
		t.Fatalf("gems: %d %s", w.Code, w.Body)
	}
	var res struct {
		New   bool
		Owned []string
	}
	_ = json.Unmarshal(w.Body.Bytes(), &res)
	if !res.New || len(res.Owned) != 1 || res.Owned[0] != "sava_gold" {
		t.Fatalf("res: %s", w.Body)
	}
	// idempotent
	w = e.api("POST", "/api/shop/gems", sava, `{"item":"sava_gold"}`)
	_ = json.Unmarshal(w.Body.Bytes(), &res)
	if w.Code != 200 || res.New {
		t.Fatalf("repeat: %d %s", w.Code, w.Body)
	}
	if o := e.owned(sava); len(o) != 1 || o[0] != "sava_gold" {
		t.Fatalf("owned: %v", o)
	}
	if o := e.owned(ilya); len(o) != 0 {
		t.Fatalf("other user owned: %v", o)
	}
	// owned item cannot be invoiced for Stars
	if w := e.api("POST", "/api/shop/invoice", sava, `{"item":"sava_gold"}`); w.Code != 409 {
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
	if err != nil || !sh.Owns(sava.ID, "sava_gold") {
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
