package main

import (
	"math"
	"testing"
)

type sentMsg struct {
	to int
	m  msg
}

// newTestFootball: a match already in play, both heroes seen far from the ball
func newTestFootball(t *testing.T) (*football, *[]sentMsg) {
	t.Helper()
	var out []sentMsg
	g := newFootball(1, [2]string{"sava", "ilya"}, 1, func(to int, m msg) { out = append(out, sentMsg{to, m}) }).(*football)
	g.Start()
	g.Tick(fbGoMS)
	g.state(0, inMsg{X: 150, Y: fbG, F: 1})
	g.state(1, inMsg{X: 810, Y: fbG, F: -1})
	out = nil
	return g, &out
}

func lastOf(out []sentMsg, typ string) (msg, bool) {
	for i := len(out) - 1; i >= 0; i-- {
		if out[i].m["t"] == typ {
			return out[i].m, true
		}
	}
	return nil, false
}

func TestFootball_StartThenGo_OpensPlay(t *testing.T) {
	var out []sentMsg
	g := newFootball(1, [2]string{"sava", "ilya"}, 1, func(to int, m msg) { out = append(out, sentMsg{to, m}) }).(*football)
	g.Start()
	if _, ok := lastOf(out, "ko"); !ok || g.phase != "go" {
		t.Fatalf("Start: phase %q, msgs %v", g.phase, out)
	}
	g.Tick(fbGoMS)
	if _, ok := lastOf(out, "go"); !ok || g.phase != "play" {
		t.Fatalf("after %d ms: phase %q", fbGoMS, g.phase)
	}
}

func TestFootball_Kick(t *testing.T) {
	tests := []struct {
		name    string
		heroX   float64
		f       int
		wantVX  int // sign of the ball's speed after the kick, 0 = untouched
		wantSup int
	}{
		{name: "in_reach_right", heroX: fbW/2 - 40, f: 1, wantVX: 1, wantSup: 1},
		{name: "in_reach_left", heroX: fbW/2 + 40, f: -1, wantVX: -1, wantSup: 1},
		{name: "out_of_reach", heroX: fbW/2 - 200, f: 1, wantVX: 0, wantSup: 0},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			g, _ := newTestFootball(t)
			g.ball = fbBall{x: fbW / 2, y: fbG - fbR}
			g.state(0, inMsg{X: tt.heroX, Y: fbG, F: tt.f})
			g.kick(0, inMsg{T: "k", X: tt.heroX, F: tt.f})
			if got := sign(int(g.ball.vx)); got != tt.wantVX || g.sup[0] != tt.wantSup {
				t.Fatalf("kick from %v facing %d: ball vx %v, sup %d; want sign %d, sup %d", tt.heroX, tt.f, g.ball.vx, g.sup[0], tt.wantVX, tt.wantSup)
			}
		})
	}
}

func TestFootball_Kick_FarFromLastState_Ignored(t *testing.T) {
	g, _ := newTestFootball(t)
	g.ball = fbBall{x: 500, y: fbG - fbR}
	g.kick(0, inMsg{T: "k", X: 470, F: 1}) // the last state says x=150
	if g.ball.vx != 0 {
		t.Fatalf("a kick 320 px from the hero's state moved the ball: vx %v", g.ball.vx)
	}
}

func TestFootball_KickBurst_ChargesTheMeterOnce(t *testing.T) {
	g, _ := newTestFootball(t)
	g.ball = fbBall{x: 200, y: fbG - fbR}
	g.state(0, inMsg{X: 160, Y: fbG, F: 1})
	for range 5 {
		g.kick(0, inMsg{T: "k", X: 160, F: 1})
	}
	if g.sup[0] != 1 {
		t.Fatalf("5 kicks in one tick: sup %d, want 1", g.sup[0])
	}
	g.clock += fbKickGap
	g.ball = fbBall{x: 200, y: fbG - fbR}
	g.kick(0, inMsg{T: "k", X: 160, F: 1})
	if g.sup[0] != 2 {
		t.Fatalf("a kick after %d ms: sup %d, want 2", fbKickGap, g.sup[0])
	}
}

func TestFootball_SuperKick_NeedsFullMeter(t *testing.T) {
	g, _ := newTestFootball(t)
	g.ball = fbBall{x: 200, y: fbG - fbR}
	g.state(0, inMsg{X: 160, Y: fbG, F: 1})
	g.kick(0, inMsg{T: "k", X: 160, F: 1, K: "sup"})
	if g.ball.glow != 0 || g.ball.vx != fbKickVX {
		t.Fatalf("super with an empty meter: glow %d, vx %v; want a plain kick", g.ball.glow, g.ball.vx)
	}
	g.ball, g.sup[0], g.clock = fbBall{x: 200, y: fbG - fbR}, arSuperMax, g.clock+fbKickGap
	g.kick(0, inMsg{T: "k", X: 160, F: 1, K: "sup"})
	if g.ball.glow != 1 || g.ball.vx != fbSuperVX || g.sup[0] != 0 {
		t.Fatalf("super with a full meter: glow %d, vx %v, sup %d", g.ball.glow, g.ball.vx, g.sup[0])
	}
}

func TestFootball_BallInNet_ScoresForTheOtherSide(t *testing.T) {
	tests := []struct {
		name   string
		x      float64
		scorer int
	}{
		{name: "right_goal", x: fbW - 40, scorer: 0},
		{name: "left_goal", x: 40, scorer: 1},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			g, out := newTestFootball(t)
			g.ball = fbBall{x: tt.x, y: fbG - fbR}
			g.Tick(50)
			m, ok := lastOf(*out, "goal")
			if !ok || m["s"] != tt.scorer || g.score[tt.scorer] != 1 || g.phase != "goal" {
				t.Fatalf("ball at x=%v: goal msg %v, score %v, phase %q", tt.x, m, g.score, g.phase)
			}
			g.Tick(fbGoalMS)
			if _, ok := lastOf(*out, "ko"); !ok || g.ball.x != fbW/2 {
				t.Fatalf("after the goal pause: no kickoff, ball x %v", g.ball.x)
			}
		})
	}
}

func TestFootball_BallOnCrossbar_NoGoal(t *testing.T) {
	g, _ := newTestFootball(t)
	g.ball = fbBall{x: 40, y: fbBarY - fbR - 2}
	g.Tick(50)
	if g.score != [2]int{} {
		t.Fatalf("a ball on top of the crossbar scored: %v", g.score)
	}
}

func TestFootball_Build_InFrontThenOnTop(t *testing.T) {
	g, _ := newTestFootball(t)
	g.state(0, inMsg{X: 300, Y: fbG, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	want := [][3]int{{7, 0, 0}, {7, 1, 0}, {8, 0, 0}} // col, row, owner
	got := make([][3]int, 0, len(g.blocks))
	for _, k := range g.blocks {
		got = append(got, [3]int{k.col, k.row, k.s})
	}
	if len(got) != len(want) || got[0] != want[0] || got[1] != want[1] || got[2] != want[2] {
		t.Fatalf("three taps at x=300 facing right: blocks %v, want %v", got, want)
	}
}

func TestFootball_Build_ThirdBlockStartsReload(t *testing.T) {
	g, _ := newTestFootball(t)
	for _, x := range []float64{300, 400, 500, 600} {
		g.state(0, inMsg{X: x, Y: fbG, F: 1})
		g.build(0, inMsg{T: "bld", X: x, F: 1})
	}
	if len(g.blocks) != fbBlockMax {
		t.Fatalf("four taps in a row: %d blocks, want %d (the 4th waits for the reload)", len(g.blocks), fbBlockMax)
	}
	g.Tick(fbReloadMS - 50)
	g.build(0, inMsg{T: "bld", X: 600, F: 1})
	if len(g.blocks) != 0 {
		t.Fatalf("a tap before the reload ends: %d blocks, want 0", len(g.blocks))
	}
	g.Tick(50)
	g.build(0, inMsg{T: "bld", X: 600, F: 1})
	if len(g.blocks) != 1 {
		t.Fatalf("a tap after the reload: %d blocks, want 1", len(g.blocks))
	}
}

func TestFootball_Build_NearOwnGoal_Refused(t *testing.T) {
	tests := []struct {
		name string
		s    int
		x    float64
		f    int
		want int
	}{
		{name: "left_side_own_goal", s: 0, x: 150, f: 1, want: 0},
		{name: "left_side_last_free_col", s: 0, x: 4*fbTile + 10, f: 1, want: 1},
		{name: "right_side_own_goal", s: 1, x: fbW - 150, f: -1, want: 0},
		{name: "right_side_last_free_col", s: 1, x: 15*fbTile + 10, f: -1, want: 1},
		{name: "other_side_goal", s: 1, x: 150, f: -1, want: 1},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			g, _ := newTestFootball(t)
			g.state(tt.s, inMsg{X: tt.x, Y: fbG, F: tt.f})
			g.build(tt.s, inMsg{T: "bld", X: tt.x, F: tt.f})
			if len(g.blocks) != tt.want {
				t.Fatalf("slot %d builds at x=%v facing %d: %+v, want %d blocks", tt.s, tt.x, tt.f, g.blocks, tt.want)
			}
		})
	}
}

func TestFootball_Build_InsideGoal_ClampedToField(t *testing.T) {
	g, _ := newTestFootball(t)
	g.state(1, inMsg{X: 30, Y: fbG, F: -1})
	g.build(1, inMsg{T: "bld", X: 30, F: -1})
	if len(g.blocks) != 1 || g.blocks[0].col != 2 {
		t.Fatalf("a block asked inside the goal: %+v, want col 2", g.blocks)
	}
}

func TestFootball_Build_OnTheBall_ThrowsItUp(t *testing.T) {
	g, _ := newTestFootball(t)
	g.ball = fbBall{x: 7*fbTile + 24, y: fbG - fbR}
	g.state(0, inMsg{X: 300, Y: fbG, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	if g.ball.vy >= 0 || g.ball.y > fbG-fbTile-fbR+0.5 {
		t.Fatalf("ball in the new block's cell: y %v, vy %v; want on top and flying up", g.ball.y, g.ball.vy)
	}
}

func TestFootball_Blocks_ExpireAfterLife(t *testing.T) {
	g, _ := newTestFootball(t)
	g.state(0, inMsg{X: 300, Y: fbG, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	g.Tick(fbBlockMS - 50)
	if len(g.blocks) != 2 {
		t.Fatalf("blocks gone before their life ends: %d", len(g.blocks))
	}
	g.Tick(50)
	if len(g.blocks) != 0 {
		t.Fatalf("blocks after %d ms: %d, want 0", fbBlockMS, len(g.blocks))
	}
}

func TestFootball_TwoKicks_BreakTheOtherSideBlock(t *testing.T) {
	g, out := newTestFootball(t)
	g.state(1, inMsg{X: 524, Y: fbG, F: -1})
	g.build(1, inMsg{T: "bld", X: 524, F: -1}) // col 10
	g.state(0, inMsg{X: 10*fbTile - 30, Y: fbG, F: 1})
	g.kick(0, inMsg{T: "k", X: 10*fbTile - 30, F: 1})
	if len(g.blocks) != 1 || g.blocks[0].crack != 1 {
		t.Fatalf("one kick: blocks %+v, want one with a crack", g.blocks)
	}
	g.kick(0, inMsg{T: "k", X: 10*fbTile - 30, F: 1})
	if fx, ok := lastOf(*out, "fx"); len(g.blocks) != 0 || !ok || fx["k"] != "brk" {
		t.Fatalf("two kicks: blocks %+v, fx %v", g.blocks, fx)
	}
}

func TestFootball_OwnBlock_NotBrokenByOwnKick(t *testing.T) {
	g, _ := newTestFootball(t)
	g.state(0, inMsg{X: 300, Y: fbG, F: 1})
	g.build(0, inMsg{T: "bld", X: 300, F: 1})
	g.kick(0, inMsg{T: "k", X: 300, F: 1})
	if len(g.blocks) != 1 || g.blocks[0].crack != 0 {
		t.Fatalf("own kick cracked own block: %+v", g.blocks)
	}
}

func TestFootball_TimeUp(t *testing.T) {
	tests := []struct {
		name     string
		score    [2]int
		wantEnd  bool
		wantGold bool
	}{
		{name: "leader_wins", score: [2]int{0, 2}, wantEnd: true},
		{name: "tie_golden_goal", score: [2]int{1, 1}, wantGold: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			g, out := newTestFootball(t)
			g.score, g.left = tt.score, 50
			g.Tick(50)
			_, ended := lastOf(*out, "end")
			if ended != tt.wantEnd || g.gold != tt.wantGold {
				t.Fatalf("time up at %v: end %v, gold %v", tt.score, ended, g.gold)
			}
		})
	}
}

func TestFootball_GoldenGoal_EndsTheMatch(t *testing.T) {
	g, out := newTestFootball(t)
	g.gold = true
	g.ball = fbBall{x: fbW - 40, y: fbG - fbR}
	g.Tick(50)
	g.Tick(fbGoalMS)
	m, ok := lastOf(*out, "end")
	if !ok || m["w"] != 0 {
		t.Fatalf("golden goal by slot 0: end %v", m)
	}
}

func TestFootball_State(t *testing.T) {
	tests := []struct {
		name  string
		in    inMsg
		relay bool
	}{
		{name: "on_field", in: inMsg{T: "s", X: 300, Y: fbG, F: 1}, relay: true},
		{name: "nan", in: inMsg{T: "s", X: math.NaN(), Y: fbG}, relay: false},
		{name: "off_field", in: inMsg{T: "s", X: fbW + 300, Y: fbG}, relay: false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			g, out := newTestFootball(t)
			if !g.OnMsg(0, tt.in) {
				t.Fatal("a state message must belong to the game")
			}
			_, relayed := lastOf(*out, "o")
			if relayed != tt.relay {
				t.Fatalf("state %+v: relayed %v, want %v", tt.in, relayed, tt.relay)
			}
		})
	}
}

func TestFootball_ForeignMessage_NotTheGames(t *testing.T) {
	g, _ := newTestFootball(t)
	if g.OnMsg(0, inMsg{T: "bg"}) {
		t.Fatal("bg belongs to the room, not to the game")
	}
}

func TestFootball_Forfeit_OtherSideWinsOnce(t *testing.T) {
	g, out := newTestFootball(t)
	g.Forfeit(1)
	g.Forfeit(0)
	ends := 0
	for _, o := range *out {
		if o.m["t"] == "end" {
			ends++
		}
	}
	m, _ := lastOf(*out, "end")
	if ends != 1 || m["w"] != 0 || m["why"] != "left" {
		t.Fatalf("forfeit by slot 1 then 0: %d end msgs, last %v", ends, m)
	}
}

func TestFootball_LonelyBall_FleesFromNearestHero(t *testing.T) {
	g, _ := newTestFootball(t)
	g.ball = fbBall{x: 300, y: fbG - fbR}
	g.state(0, inMsg{X: 200, Y: fbG, F: 1})
	g.clock += 1000
	g.Tick(50)
	if g.ball.vx <= 0 || g.ball.mood != fbRun {
		t.Fatalf("hero at 200, ball at 300: ball vx %v, mood %d; want away and running", g.ball.vx, g.ball.mood)
	}
}
