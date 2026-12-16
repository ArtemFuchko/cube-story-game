package main

import (
	"testing"
	"time"
)

func TestHubSkin_OnlyOwnedSkins(t *testing.T) {
	const (
		buyer    int64 = 1 // bought sava_home, then had sava_anime refunded
		unlocker int64 = 2 // sava_night for diamonds, sava_winter as a boss gift
		finisher int64 = 3 // beat level 5: the secret chest
		stranger int64 = 4 // owns nothing
	)
	e := newShopEnv(t, 0)
	at := time.Unix(1_700_000_000, 0)
	mustAdd := func(added bool, err error) {
		t.Helper()
		if err != nil || !added {
			t.Fatalf("setup: added=%v err=%v", added, err)
		}
	}
	mustAdd(e.srv.shop.RecordPayment(Purchase{ChargeID: "c1", User: buyer, Item: "sava_home", Amount: 10, Currency: ShopCurrency, At: at}))
	mustAdd(e.srv.shop.RecordPayment(Purchase{ChargeID: "c2", User: buyer, Item: "sava_anime", Amount: 10, Currency: ShopCurrency, At: at}))
	mustAdd(e.srv.shop.MarkRefunded("c2", at))
	mustAdd(e.srv.shop.RecordGemUnlock(GemUnlock{User: unlocker, Item: "sava_night", Gems: 300, At: at}))
	mustAdd(e.srv.shop.RecordGift(GemUnlock{User: unlocker, Item: "sava_winter", At: at}))
	mustAdd(e.srv.store.Submit(finisher, bossLevel(1), Score{TimeMS: 90_000, At: at}))

	tests := []struct {
		name string
		user int64
		hero string
		pre  string
		want string
	}{
		{"base_hero", stranger, "sava", "sava", "sava"},
		{"empty_skin", stranger, "sava", "", "sava"},
		{"bought_for_stars", buyer, "sava", "sava_home", "sava_home"},
		{"refunded", buyer, "sava", "sava_anime", "sava"},
		{"unlocked_for_diamonds", unlocker, "sava", "sava_night", "sava_night"},
		{"boss_gift", unlocker, "sava", "sava_winter", "sava_winter"},
		{"not_owned", stranger, "sava", "sava_night", "sava"},
		{"owned_by_another_user", buyer, "sava", "sava_night", "sava"},
		{"secret_after_level_5", finisher, "alisa", "alisa_star", "alisa_star"},
		{"secret_without_level_5", stranger, "alisa", "alisa_star", "alisa"},
		{"paid_skin_is_not_opened_by_level_5", finisher, "sava", "sava_night", "sava"},
		{"skin_of_another_hero", finisher, "sava", "alisa_star", "sava"},
		{"unknown_skin", stranger, "sava", "sava_hacked", "sava"},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := e.srv.hub.skin(tc.user, tc.hero, tc.pre); got != tc.want {
				t.Errorf("skin(%d, %q, %q) = %q, want %q", tc.user, tc.hero, tc.pre, got, tc.want)
			}
		})
	}
}

// the rooms take the skin through Hub.skin: a changed client that sends a skin it does not own shows the plain hero
func TestCreateRoom_DropsNotOwnedSkin(t *testing.T) {
	e := newShopEnv(t, 0)
	room := e.srv.hub.CreateRoom(TgUser{ID: 5, FirstName: "Чужий"}, 1, "sava", "sava_gold", "")
	if room == nil {
		t.Fatal("CreateRoom returned nil")
	}
	if got := room.p[0].pre; got != "sava" {
		t.Errorf("CreateRoom(user 5, sava, sava_gold): pre = %q, want %q", got, "sava")
	}
}
