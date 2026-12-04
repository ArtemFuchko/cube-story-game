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
	room := e.srv.hub.CreateRoom(a, 1, "sava", "sava", false)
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
	// offline friend: bot message
	e.tg.reset()
	e.srv.presence.seen[22] = time.Now().Add(-time.Minute)
	if w := e.api("POST", "/api/arena/invite", a, `{"to":22,"room":"`+room.id+`"}`); !strings.Contains(w.Body.String(), "bot") || len(e.tg.find("sendMessage")) != 1 {
		t.Fatalf("offline invite %s", w.Body.String())
	}
	_ = httptest.NewRecorder
}
