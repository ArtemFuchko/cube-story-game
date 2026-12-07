package main

import (
	"testing"
	"time"
)

// fakeGame: "g" scores and ends the match for the sender, everything else is not the game's
type fakeGame struct {
	emit func(int, msg)
}

func (g *fakeGame) Start()        { g.emit(-1, msg{"t": "kick"}) }
func (g *fakeGame) Tick(int64)    {}
func (g *fakeGame) Resume(s int)  { g.emit(s, msg{"t": "kick"}) }
func (g *fakeGame) Forfeit(s int) { g.emit(-1, msg{"t": "end", "w": 1 - s}) }
func (g *fakeGame) OnMsg(s int, m inMsg) bool {
	if m.T != "g" {
		return false
	}
	g.emit(-1, msg{"t": "end", "w": s})
	return true
}

func TestMiniGameRoom(t *testing.T) {
	srv, hs := arenaServer(t)
	srv.hub.games = map[string]miniCtor{"test": func(_ int, _ [2]string, _ int64, emit func(int, msg)) miniGame { return &fakeGame{emit: emit} }}
	now := time.Now()
	auth := func(id int64, mode string) msg {
		return msg{"t": "auth", "init": makeInitData(t, TgUser{ID: id, FirstName: "Гравець"}, "", now), "quick": true, "arena": 1, "hero": "sava", "mode": mode}
	}

	bad := dialWS(t, hs, auth(50, "nope"))
	if e := bad.wait("err", 3*time.Second); e["e"] != "mode" {
		t.Fatalf("unknown mode: %v", e)
	}

	a := dialWS(t, hs, auth(51, "test"))
	a.wait("queue", 3*time.Second)
	fighter := dialWS(t, hs, auth(52, ""))
	fighter.wait("queue", 3*time.Second) // an arena player is not paired with a mini-game player
	b := dialWS(t, hs, auth(53, "test"))
	if r := b.wait("room", 3*time.Second); r["mode"] != "test" {
		t.Fatalf("room: %v", r)
	}
	if s := b.wait("start", 6*time.Second); s["mode"] != "test" {
		t.Fatalf("start: %v", s)
	}
	a.wait("kick", 2*time.Second)

	b.send(msg{"t": "g"})
	end := b.wait("end", 2*time.Second)
	rew, _ := end["reward"].(map[string]any)
	if end["w"] != 1.0 || rew["dia"] != float64(rewardWin) || rew["wins"] != 1.0 {
		t.Fatalf("end: %v", end)
	}
	if _, wins, _ := srv.store.ArenaResult(53, false, 0, now); wins != 0 {
		t.Fatalf("a mini-game win must not count as an arena win, got %d", wins)
	}
}
