package main

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestPresenceInvites(t *testing.T) {
	e := newShopEnv(t, 0)
	a, b, c := TgUser{ID: 11, FirstName: "Артем"}, TgUser{ID: 22, FirstName: "Сава"}, TgUser{ID: 33, FirstName: "Чужий"}
	e.srv.store.Link(11, 22)
	room := e.srv.hub.CreateRoom(a, 1, "sava", "sava", "")
	// b is online
	if w := e.api("POST", "/api/presence", b, "{}"); w.Code != 200 {
		t.Fatalf("presence %d", w.Code)
	}
	// friends list for a shows b online
	w := e.api("GET", "/api/friends", a, "")
	var fl struct{ Friends []friendOut }
	_ = json.Unmarshal(w.Body.Bytes(), &fl)
	if len(fl.Friends) != 1 || !fl.Friends[0].Online || fl.Friends[0].ID != 22 {
		t.Fatalf("friends %s", w.Body.String())
	}
	// invite a stranger: refused
	if w := e.api("POST", "/api/arena/invite", a, `{"to":33,"room":"`+room.id+`"}`); w.Code != 403 {
		t.Fatalf("stranger invite %d", w.Code)
	}
	// someone else's room: refused
	_ = c
	if w := e.api("POST", "/api/arena/invite", b, `{"to":11,"room":"`+room.id+`"}`); w.Code != 404 {
		t.Fatalf("foreign room %d", w.Code)
	}
	if w := e.api("POST", "/api/arena/invite", a, `{"to":22,"room":"`+room.id+`"}`); w.Code != 200 || !strings.Contains(w.Body.String(), "game") {
		t.Fatalf("invite %d %s", w.Code, w.Body.String())
	}
	w = e.api("POST", "/api/presence", b, "{}")
	if !strings.Contains(w.Body.String(), room.id) || !strings.Contains(w.Body.String(), "Артем") {
		t.Fatalf("invite not delivered: %s", w.Body.String())
	}
	if w := e.api("POST", "/api/presence", b, "{}"); strings.Contains(w.Body.String(), room.id) {
		t.Fatal("invite delivered twice")
	}
	// offline friend: no Telegram message any more, just «offline»
	e.tg.reset()
	e.srv.presence.seen[22] = time.Now().Add(-time.Minute)
	if w := e.api("POST", "/api/arena/invite", a, `{"to":22,"room":"`+room.id+`"}`); w.Code != 409 || len(e.tg.find("sendMessage")) != 0 {
		t.Fatalf("offline invite %d %s", w.Code, w.Body.String())
	}
	_ = httptest.NewRecorder
}

func TestMiniGameRoom_InviteCarriesMode(t *testing.T) {
	e := newShopEnv(t, 0)
	a, b := TgUser{ID: 11, FirstName: "Артем"}, TgUser{ID: 22, FirstName: "Сава"}
	e.srv.store.Link(11, 22)
	if w := e.api("POST", "/api/arena/room", a, `{"arena":1,"hero":"sava","mode":"golf"}`); w.Code != 400 {
		t.Fatalf("room for an unknown game: %d, want 400", w.Code)
	}
	w := e.api("POST", "/api/arena/room", a, `{"arena":1,"hero":"sava","mode":"tennis"}`)
	var room struct{ Room string }
	if err := json.Unmarshal(w.Body.Bytes(), &room); w.Code != 200 || err != nil || room.Room == "" {
		t.Fatalf("tennis room: %d %s", w.Code, w.Body.String())
	}
	e.api("POST", "/api/presence", b, "{}")
	if w := e.api("POST", "/api/arena/invite", a, `{"to":22,"room":"`+room.Room+`"}`); w.Code != 200 {
		t.Fatalf("invite to the tennis room: %d %s", w.Code, w.Body.String())
	}
	if w := e.api("POST", "/api/presence", b, "{}"); !strings.Contains(w.Body.String(), `"mode":"tennis"`) || strings.Contains(w.Body.String(), `"coop"`) {
		t.Fatalf("invite without the game mode: %s", w.Body.String())
	}
}

func TestJoinFriendLevel(t *testing.T) {
	e := newShopEnv(t, 0)
	a, b := TgUser{ID: 11, FirstName: "Артем"}, TgUser{ID: 22, FirstName: "Сава"}
	e.srv.store.Link(11, 22)
	e.api("POST", "/api/presence", a, `{"w":"menu"}`)
	e.api("POST", "/api/presence", b, `{"w":"level","lvl":3}`)
	w := e.api("GET", "/api/friends", a, "")
	if !strings.Contains(w.Body.String(), `"w":"level"`) || !strings.Contains(w.Body.String(), `"lvl":3`) || !strings.Contains(w.Body.String(), `"code":"`) {
		t.Fatalf("friends status %s", w.Body.String())
	}
	if w := e.api("POST", "/api/join", a, `{"to":22,"type":"ask"}`); w.Code != 200 {
		t.Fatalf("ask %d %s", w.Code, w.Body.String())
	}
	w = e.api("POST", "/api/presence", b, `{"w":"level","lvl":3}`)
	if !strings.Contains(w.Body.String(), `"type":"ask"`) || !strings.Contains(w.Body.String(), `"lvl":3`) {
		t.Fatalf("ask not delivered %s", w.Body.String())
	}
	room := e.srv.hub.CreateRoom(b, 3, "ilya", "ilya", "coop")
	if w := e.api("POST", "/api/join", b, `{"to":11,"type":"go","room":"`+room.id+`"}`); w.Code != 200 {
		t.Fatalf("go %d", w.Code)
	}
	w = e.api("POST", "/api/presence", a, `{"w":"menu"}`)
	if !strings.Contains(w.Body.String(), `"type":"go"`) || !strings.Contains(w.Body.String(), room.id) {
		t.Fatalf("go not delivered %s", w.Body.String())
	}
	// busy friend cannot be asked
	e.api("POST", "/api/presence", b, `{"w":"level","lvl":3,"busy":true}`)
	if w := e.api("POST", "/api/join", a, `{"to":22,"type":"ask"}`); w.Code != 409 {
		t.Fatalf("busy ask %d", w.Code)
	}
	// friend codes
	c := TgUser{ID: 33, FirstName: "Новий"}
	e.api("POST", "/api/presence", c, `{}`)
	e.srv.store.mu.Lock()
	e.srv.store.db.Players[key(22)] = &Player{TgUser: b}
	e.srv.store.mu.Unlock()
	if w := e.api("POST", "/api/friends/add", c, `{"code":"`+friendCode(22)+`"}`); w.Code != 200 {
		t.Fatalf("add by code %d %s", w.Code, w.Body.String())
	}
	if w := e.api("POST", "/api/friends/add", c, `{"code":"ZZZZZZ"}`); w.Code != 404 {
		t.Fatalf("bad code %d", w.Code)
	}
}

func TestFriendRequestFromOnlineList(t *testing.T) {
	e := newShopEnv(t, 0)
	a, b := TgUser{ID: 11, FirstName: "Артем", LastName: "Фучко"}, TgUser{ID: 22, FirstName: "Сава"}
	e.api("POST", "/api/presence", a, `{"w":"menu"}`)
	e.api("POST", "/api/presence", b, `{"w":"menu"}`)
	w := e.api("GET", "/api/players", b, "")
	if !strings.Contains(w.Body.String(), `"id":11`) || strings.Contains(w.Body.String(), "Фучко") {
		t.Fatalf("players %s", w.Body.String())
	}
	// accepting without a request does nothing
	if w := e.api("POST", "/api/friends/accept", a, `{"to":22}`); w.Code != 404 {
		t.Fatalf("accept without request %d", w.Code)
	}
	if w := e.api("POST", "/api/friends/request", b, `{"to":11}`); w.Code != 200 {
		t.Fatalf("request %d", w.Code)
	}
	if w := e.api("POST", "/api/presence", a, `{}`); !strings.Contains(w.Body.String(), `"type":"friend"`) {
		t.Fatalf("request not delivered %s", w.Body.String())
	}
	if w := e.api("POST", "/api/friends/accept", a, `{"to":22}`); w.Code != 200 {
		t.Fatalf("accept %d", w.Code)
	}
	if w := e.api("POST", "/api/presence", b, `{}`); !strings.Contains(w.Body.String(), `"type":"friendok"`) {
		t.Fatalf("ok not delivered %s", w.Body.String())
	}
	if w := e.api("GET", "/api/players", b, ""); strings.Contains(w.Body.String(), `"id":11`) {
		t.Fatalf("friend still listed as stranger %s", w.Body.String())
	}
}

func TestAskLimit(t *testing.T) {
	p := NewPresence()
	now := time.Unix(1000, 0)
	for i := 0; i < 3; i++ {
		if !p.AskAllowed(1, 2, now.Add(time.Duration(i)*time.Second)) {
			t.Fatalf("ask %d blocked", i)
		}
	}
	if p.AskAllowed(1, 2, now.Add(3*time.Second)) {
		t.Fatal("4th ask within 15 s must wait")
	}
	if !p.AskAllowed(1, 3, now.Add(3*time.Second)) {
		t.Fatal("another friend is not limited")
	}
	if !p.AskAllowed(1, 2, now.Add(17*time.Second)) {
		t.Fatal("after the pause asks go again")
	}
}
