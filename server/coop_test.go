package main

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"
)

func TestCoopRoomRelay(t *testing.T) {
	_, hs := arenaServer(t)
	now := time.Now()
	hostInit := makeInitData(t, TgUser{ID: 11, FirstName: "Артем"}, "", now)
	req, _ := http.NewRequest("POST", hs.URL+"/api/arena/room", strings.NewReader(`{"arena":2,"hero":"sava","mode":"coop"}`))
	req.Header.Set("X-Init-Data", hostInit)
	resp, err := http.DefaultClient.Do(req)
	if err != nil || resp.StatusCode != 200 {
		t.Fatalf("create room: %v %v", err, resp)
	}
	var cr struct{ Room string }
	_ = json.NewDecoder(resp.Body).Decode(&cr)
	host := dialWS(t, hs, msg{"t": "auth", "init": hostInit, "room": cr.Room})
	if m := host.wait("room", 3*time.Second); m["coop"] != true || m["arena"] != 2.0 {
		t.Fatalf("room info: %v", m)
	}
	friend := dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: 22, FirstName: "Сава"}, "", now), "room": cr.Room, "hero": "ilya"})
	friend.wait("room", 3*time.Second)
	host.send(msg{"t": "ready", "on": true})
	friend.send(msg{"t": "ready", "on": true})
	if s := host.wait("start", 6*time.Second); s["coop"] != true {
		t.Fatalf("start: %v", s)
	}
	friend.wait("start", time.Second)
	// arena-only messages are ignored (no referee), co-op payloads are relayed
	host.send(msg{"t": "s", "x": 100, "y": 200})
	host.send(msg{"t": "hit", "k": "atk"})
	host.send(msg{"t": "c", "d": msg{"k": "st", "x": 123.5}})
	c := friend.wait("c", 2*time.Second)
	if d, _ := c["d"].(map[string]any); d["x"] != 123.5 {
		t.Fatalf("relay: %v", c)
	}
	friend.send(msg{"t": "leave"})
	if g := host.wait("gone", 2*time.Second); g["s"] != 1.0 {
		t.Fatalf("gone: %v", g)
	}
}

func TestCoopQuickPairsOnlyOneLevel(t *testing.T) {
	_, hs := arenaServer(t)
	now := time.Now()
	quick := func(id int64, level int) *wsc {
		return dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: id, FirstName: "Гравець"}, "", now), "quick": true, "mode": "coop", "arena": level})
	}
	quick(61, 7).wait("queue", 3*time.Second)
	quick(62, 9).wait("queue", 3*time.Second)
	if r := quick(63, 9).wait("room", 3*time.Second); r["arena"] != 9.0 || r["coop"] != true {
		t.Fatalf("co-op room for level 9: %v", r)
	}
}

// co-op rooms work on every level (worlds 2-4 too), fights only on the 5 arenas
func TestCoopRoomAnyLevel(t *testing.T) {
	if !validArena(12, true) || !validArena(maxLevel, true) || validArena(maxLevel+1, true) || validArena(12, false) || !validArena(3, false) {
		t.Fatal("validArena")
	}
}
