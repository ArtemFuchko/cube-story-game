package main

import (
	"encoding/json"
	"testing"
)

type tnRecorder struct {
	sent []msg
	to   []int
}

func (r *tnRecorder) emit(to int, m msg) { r.sent, r.to = append(r.sent, m), append(r.to, to) }

func (r *tnRecorder) last(t string) msg {
	for i := len(r.sent) - 1; i >= 0; i-- {
		if r.sent[i]["t"] == t {
			return r.sent[i]
		}
	}
	return nil
}

func newTestTennis(t *testing.T) (*tennis, *tnRecorder) {
	t.Helper()
	rec := &tnRecorder{}
	g, ok := newTennis(1, [2]string{"sava", "ilya"}, 1, rec.emit).(*tennis)
	if !ok {
		t.Fatal("newTennis must build *tennis")
	}
	g.Start()
	g.Tick(tnFirstMs)
	if rec.last("serve") == nil {
		t.Fatal("no serve after the first delay")
	}
	return g, rec
}

func hitMsg(t *testing.T, h tnHit) inMsg {
	t.Helper()
	d, err := json.Marshal(h)
	if err != nil {
		t.Fatal(err)
	}
	return inMsg{T: "th", D: d}
}

func TestTennisBallBouncesTwiceOnItsSide(t *testing.T) {
	b := tnBall{x: 200, y: 300}
	for i := 0; i < tnStepHz*5 && b.bounces < 2; i++ {
		b.step()
	}
	if b.bounces < 2 || b.side != 0 {
		t.Fatalf("a dropped ball must bounce twice on its side: %+v", b)
	}
}

func TestTennisNetStopsLowBall(t *testing.T) {
	b := tnBall{x: tnNetX - 40, y: 30, vx: 400}
	for i := 0; i < tnStepHz; i++ {
		b.step()
	}
	if b.x >= tnNetX {
		t.Fatalf("a low ball must not pass the net: x=%v", b.x)
	}
}

func TestTennisMissedServeGivesPoint(t *testing.T) {
	g, rec := newTestTennis(t)
	for i := 0; i < 400 && rec.last("point") == nil; i++ {
		g.Tick(50)
	}
	p := rec.last("point")
	if p == nil || p["w"] != 1 || g.score != [2]int{0, 1} {
		t.Fatalf("server 0 let the ball bounce twice, point to 1: %v %v", p, g.score)
	}
	if p["s"] != 0 {
		t.Fatalf("the one who lost the point serves next: %v", p)
	}
}

func TestTennisHitChecks(t *testing.T) {
	g, rec := newTestTennis(t)
	g.Tick(200)
	x, y := g.ball.x, g.ball.y

	cases := []struct {
		name string
		slot int
		hit  tnHit
		ok   bool
	}{
		{"other_side", 1, tnHit{X: x, Y: y, VX: -500, VY: 500}, false},
		{"away_from_net", 0, tnHit{X: x, Y: y, VX: -500, VY: 500}, false},
		{"too_fast", 0, tnHit{X: x, Y: y, VX: 2000, VY: 500}, false},
		{"far_from_ball", 0, tnHit{X: x + 300, Y: y, VX: 500, VY: 500}, false},
		{"super_not_charged", 0, tnHit{X: x, Y: y, VX: 500, VY: 500, Sup: true}, false},
		{"good", 0, tnHit{X: x, Y: y, VX: 500, VY: 500}, true},
	}
	for _, c := range cases {
		n := len(rec.sent)
		g.OnMsg(c.slot, hitMsg(t, c.hit))
		if got := rec.sent[n]["t"] == "th"; got != c.ok {
			t.Fatalf("%s: accepted=%v, sent %v", c.name, got, rec.sent[n])
		}
	}
	if g.sup[0] != 1 || g.ball.vx != 500 {
		t.Fatalf("a good hit charges the super and moves the ball: sup=%v ball=%+v", g.sup, g.ball)
	}
}

func TestTennisHitBurstChargesTheMeterOnce(t *testing.T) {
	g, rec := newTestTennis(t)
	g.Tick(100)
	x, y := g.ball.x, g.ball.y
	for range 5 {
		g.OnMsg(0, hitMsg(t, tnHit{X: x, Y: y, VX: 500, VY: 500}))
	}
	if g.sup[0] != 1 || rec.last("tfix") == nil {
		t.Fatalf("5 hits in one tick: sup %d, want 1 and a tfix for the rest", g.sup[0])
	}
	g.Tick(tnHitGapMs)
	g.OnMsg(0, hitMsg(t, tnHit{X: g.ball.x, Y: g.ball.y, VX: 500, VY: 500}))
	if g.sup[0] != 2 {
		t.Fatalf("a hit after %d ms: sup %d, want 2", tnHitGapMs, g.sup[0])
	}
}

func TestTennisSuperShotSpendsTheMeter(t *testing.T) {
	g, rec := newTestTennis(t)
	g.sup[0] = tnSupFull
	g.Tick(100)
	g.OnMsg(0, hitMsg(t, tnHit{X: g.ball.x, Y: g.ball.y, VX: 800, VY: 300, Sup: true}))
	if th := rec.last("th"); th == nil || th["x"] != true || g.sup[0] != 0 {
		t.Fatalf("super: %v sup=%v", th, g.sup)
	}
}

func TestTennisMatchEndsAtWinScore(t *testing.T) {
	g, rec := newTestTennis(t)
	g.score = [2]int{0, tnWinScore - 1}
	for i := 0; i < 400 && rec.last("end") == nil; i++ {
		g.Tick(50)
	}
	if e := rec.last("end"); e == nil || e["w"] != 1 {
		t.Fatalf("match end: %v", e)
	}
	n := len(rec.sent)
	g.Tick(5000)
	if len(rec.sent) != n {
		t.Fatal("nothing happens after the end")
	}
}

func TestTennisForfeitAndResume(t *testing.T) {
	g, rec := newTestTennis(t)
	g.Resume(1)
	if st := rec.last("tstate"); st == nil || rec.to[len(rec.to)-1] != 1 {
		t.Fatalf("resume goes to the returning player only: %v", st)
	}
	g.Forfeit(0)
	if e := rec.last("end"); e == nil || e["w"] != 1 || e["why"] != "left" {
		t.Fatalf("forfeit: %v", e)
	}
}

func TestTennisRelaysPlayerState(t *testing.T) {
	g, rec := newTestTennis(t)
	if !g.OnMsg(1, inMsg{T: "tp", X: 700, F: -1, A: 2}) || rec.to[len(rec.to)-1] != 0 {
		t.Fatal("player state goes to the other player")
	}
	if g.OnMsg(0, inMsg{T: "hit", K: "x"}) {
		t.Fatal("arena messages are not the game's")
	}
}
