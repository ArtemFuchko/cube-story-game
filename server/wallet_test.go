package main

import (
	"encoding/json"
	"errors"
	"testing"
	"time"
)

var walletT0 = time.Date(2026, 12, 12, 10, 0, 0, 0, time.UTC)

func newWalletStore(t *testing.T) *Store {
	t.Helper()
	st, err := OpenStore("")
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	return st
}

func TestWallet_SeedOnceAndCapped(t *testing.T) {
	st := newWalletStore(t)
	if bal, seeded, err := st.SeedWallet(1, 4868, walletT0); err != nil || !seeded || bal != 4868 {
		t.Fatalf("first seed: bal %d seeded %v err %v, want 4868 true nil", bal, seeded, err)
	}
	if bal, seeded, err := st.SeedWallet(1, 99_999, walletT0); err != nil || seeded || bal != 4868 {
		t.Fatalf("second seed: bal %d seeded %v err %v, want 4868 false nil", bal, seeded, err)
	}
	if bal, _, _ := st.SeedWallet(2, walletSeedCap+1, walletT0); bal != walletSeedCap {
		t.Errorf("seed over the cap: %d, want %d", bal, walletSeedCap)
	}
	if bal, _, _ := st.SeedWallet(3, -5, walletT0); bal != 0 {
		t.Errorf("negative seed: %d, want 0", bal)
	}
}

func TestWallet_CreditLevel(t *testing.T) {
	st := newWalletStore(t)
	if _, err := st.CreditLevel(1, 10, 60_000, walletT0); !errors.Is(err, errNoWallet) {
		t.Fatalf("credit before seed: %v, want errNoWallet", err)
	}
	if _, _, err := st.SeedWallet(1, 100, walletT0); err != nil {
		t.Fatalf("seed: %v", err)
	}
	now := walletT0.Add(time.Minute)
	if bal, err := st.CreditLevel(1, 30, 60_000, now); err != nil || bal != 130 {
		t.Fatalf("a 60 s level a minute after seed: bal %d err %v, want 130", bal, err)
	}
	if bal, _ := st.CreditLevel(1, 30, 60_000, now.Add(59*time.Second)); bal != 130 {
		t.Errorf("a 60 s level 59 s after the last one: bal %d, want 130 (no credit)", bal)
	}
}

func TestWallet_CreditLevelDayCap(t *testing.T) {
	st := newWalletStore(t)
	if _, _, err := st.SeedWallet(1, 0, walletT0); err != nil {
		t.Fatalf("seed: %v", err)
	}
	now := walletT0
	for range levelDayCap/200 + 2 {
		now = now.Add(time.Minute)
		if _, err := st.CreditLevel(1, 200, 20_000, now); err != nil {
			t.Fatalf("credit: %v", err)
		}
	}
	if bal, _ := st.WalletBal(1); bal != levelDayCap {
		t.Fatalf("after a day of 200-diamond levels: %d, want the cap %d", bal, levelDayCap)
	}
	if bal, _ := st.CreditLevel(1, 200, 20_000, now.Add(24*time.Hour)); bal != levelDayCap+200 {
		t.Errorf("next day: %d, want %d", bal, levelDayCap+200)
	}
}

func TestWallet_MatchRewardCredited(t *testing.T) {
	st := newWalletStore(t)
	if _, _, err := st.ArenaResult(1, true, 10, walletT0); err != nil {
		t.Fatalf("arena before seed: %v", err)
	}
	if _, ok := st.WalletBal(1); ok {
		t.Fatal("a match reward opened a wallet before the seed")
	}
	if _, _, err := st.SeedWallet(1, 50, walletT0); err != nil {
		t.Fatalf("seed: %v", err)
	}
	if _, _, err := st.MiniResult("foot", 1, true, 7, walletT0); err != nil {
		t.Fatalf("mini: %v", err)
	}
	if bal, _ := st.WalletBal(1); bal != 57 {
		t.Errorf("after a 7-diamond football win: %d, want 57", bal)
	}
}

func TestHello_SeedsWalletAndDeviceSkins(t *testing.T) {
	e := newShopEnv(t, 0)
	wallet := func(body string) (int, bool) {
		w := e.api("POST", "/api/hello", sava, body)
		if w.Code != 200 {
			t.Fatalf("hello %s: %d %s", body, w.Code, w.Body)
		}
		var res struct{ Wallet *int }
		if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
			t.Fatalf("hello %s: %v", body, err)
		}
		if res.Wallet == nil {
			return 0, false
		}
		return *res.Wallet, true
	}
	if _, ok := wallet(`{}`); ok {
		t.Fatal("an older game's hello opened a wallet")
	}
	if bal, ok := wallet(`{"wallet":4868,"gems":["sava_night","dragon","sava_gold"]}`); !ok || bal != 4868 {
		t.Fatalf("first hello: %d %v, want 4868", bal, ok)
	}
	if bal, _ := wallet(`{"wallet":99999,"gems":["sava_winter"]}`); bal != 4868 {
		t.Fatalf("second hello: %d, want 4868", bal)
	}
	if !e.srv.shop.Owns(sava.ID, "sava_night") || e.srv.shop.Owns(sava.ID, "sava_winter") {
		t.Fatalf("owned after hello: %v, want sava_night only from the first hello", e.srv.shop.Owned(sava.ID))
	}
	if bal, _ := e.srv.store.WalletBal(sava.ID); bal != 4868 {
		t.Errorf("device skins were charged: %d, want 4868", bal)
	}
}

func TestScore_CreditsWallet(t *testing.T) {
	e := newShopEnv(t, 0)
	if _, _, err := e.srv.store.SeedWallet(sava.ID, 10, time.Now().Add(-time.Hour)); err != nil {
		t.Fatalf("seed: %v", err)
	}
	w := e.api("POST", "/api/score", sava, `{"level":1,"time_ms":60000,"diamonds":25,"stars":2}`)
	var res struct{ Wallet int }
	if err := json.Unmarshal(w.Body.Bytes(), &res); w.Code != 200 || err != nil || res.Wallet != 35 {
		t.Fatalf("score: %d %s, want wallet 35", w.Code, w.Body)
	}
	if w := e.api("POST", "/api/score", ilya, `{"level":1,"time_ms":60000,"diamonds":25,"stars":2}`); w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &map[string]any{}) != nil {
		t.Fatalf("score with no wallet: %d %s", w.Code, w.Body)
	}
}
