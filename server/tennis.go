package main

import (
	"encoding/json"
	"math"
)

// Tennis: the server simulates the ball with the same fixed-step physics as src/online/tennis.ts. A client hits the
// ball on its own screen and sends the new ball; the server checks that the ball was really there and on that
// player's side, and gives the point when the ball bounces twice on one side. The other client replays the hit.
const (
	tnW         = 960.0 // court width in world px, walls at both ends
	tnNetX      = 480.0
	tnNetH      = 56.0
	tnR         = 10.0
	tnG         = 1100.0
	tnStepHz    = 120
	tnBounce    = 0.7
	tnRoll      = 0.9
	tnWall      = 0.7
	tnDeadVY    = 150.0 // a bounce slower than this is a roll: the side has lost the point
	tnWinScore  = 5
	tnSupFull   = 5 // good hits that charge the super shot
	tnMaxVX     = 900.0
	tnMaxVY     = 900.0
	tnMaxHitY   = 420.0
	tnHitReach  = 90.0 // how far a claimed hit may be from where the server saw the ball (latency)
	tnHistMs    = 800
	tnGraceMs   = 400 // a late hit may still save a ball that bounced twice
	tnServeMs   = 1500
	tnFirstMs   = 1200
	tnServeX    = 150.0
	tnServeY    = 300.0
	tnHitGapMs  = 150 // clients swing every 260 ms at most; a faster hit is a forged burst that charges the super
	tnStepMs    = 1000.0 / tnStepHz
	tnHistSteps = tnHistMs * tnStepHz / 1000
)

func init() { miniGames["tennis"] = newTennis }

type tnBall struct {
	x, y, vx, vy float64 // y is the height above the court
	side         int     // the side of the last bounce
	bounces      int     // bounces on that side since the last hit
}

func sideOf(x float64) int {
	if x < tnNetX {
		return 0
	}
	return 1
}

// step moves the ball by one fixed step: gravity, the net, the end walls, the court.
func (b *tnBall) step() {
	h := 1.0 / tnStepHz
	b.vy -= tnG * h
	nx, ny := b.x+b.vx*h, b.y+b.vy*h
	if sideOf(b.x) != sideOf(nx) && ny < tnNetH {
		b.vx = -b.vx * 0.3
		nx = b.x
	}
	if nx < tnR {
		nx, b.vx = tnR, -b.vx*tnWall
	}
	if nx > tnW-tnR {
		nx, b.vx = tnW-tnR, -b.vx*tnWall
	}
	if ny < tnR {
		ny, b.vy, b.vx = tnR, -b.vy*tnBounce, b.vx*tnRoll
		if s := sideOf(nx); s != b.side {
			b.side, b.bounces = s, 0
		}
		b.bounces++
		if b.vy < tnDeadVY {
			b.bounces = 2
		}
	}
	b.x, b.y = nx, ny
}

func (b *tnBall) wire() []float64 {
	r := func(v float64) float64 { return math.Round(v*10) / 10 }
	return []float64{r(b.x), r(b.y), r(b.vx), r(b.vy)}
}

type tnHit struct {
	X   float64 `json:"x"`
	Y   float64 `json:"y"`
	VX  float64 `json:"vx"`
	VY  float64 `json:"vy"`
	Sup bool    `json:"sup"`
}

type tennis struct {
	emit    func(int, msg)
	ball    tnBall
	hist    [][2]float64 // recent ball positions, newest last
	live    bool
	over    bool
	clock   int64 // ms since Start
	acc     float64
	deadAt  int64 // clock when the ball bounced twice, -1 while it is in play
	serveAt int64 // clock of the next serve, -1 when none is due
	server  int
	score   [2]int
	sup     [2]int
	nextHit [2]int64 // clock from which each side may hit again
}

func newTennis(_ int, _ [2]string, _ int64, emit func(int, msg)) miniGame {
	return &tennis{emit: emit, deadAt: -1, serveAt: -1}
}

func (g *tennis) Start() {
	g.serveAt = tnFirstMs
	g.emit(-1, msg{"t": "tscore", "sc": g.score, "sup": g.sup})
}

func (g *tennis) serve() {
	x := tnServeX
	if g.server == 1 {
		x = tnW - tnServeX
	}
	g.ball = tnBall{x: x, y: tnServeY, side: g.server}
	g.hist = g.hist[:0]
	g.live, g.deadAt, g.serveAt = true, -1, -1
	g.emit(-1, msg{"t": "serve", "s": g.server, "b": g.ball.wire()})
}

func (g *tennis) Tick(dt int64) {
	if g.over {
		return
	}
	g.clock += dt
	if !g.live {
		if g.serveAt >= 0 && g.clock >= g.serveAt {
			g.serve()
		}
		return
	}
	for g.acc += float64(dt); g.acc >= tnStepMs; g.acc -= tnStepMs {
		g.ball.step()
		g.hist = append(g.hist, [2]float64{g.ball.x, g.ball.y})
		if len(g.hist) > tnHistSteps {
			g.hist = g.hist[1:]
		}
		if g.ball.bounces >= 2 && g.deadAt < 0 {
			g.deadAt = g.clock
		}
	}
	if g.deadAt >= 0 && g.clock-g.deadAt >= tnGraceMs {
		g.point(1 - g.ball.side)
	}
}

func (g *tennis) point(w int) {
	g.score[w]++
	g.live = false
	if g.score[w] >= tnWinScore {
		g.over = true
		g.emit(-1, msg{"t": "point", "w": w, "sc": g.score})
		g.emit(-1, msg{"t": "end", "w": w, "sc": g.score})
		return
	}
	g.server = 1 - w // the one who lost the point gets the ball
	g.serveAt = g.clock + tnServeMs
	g.emit(-1, msg{"t": "point", "w": w, "sc": g.score, "s": g.server})
}

func (g *tennis) OnMsg(s int, m inMsg) bool {
	switch m.T {
	case "tp":
		if finite(m.X) && finite(m.Y) {
			g.emit(1-s, msg{"t": "tp", "x": clampF(m.X, 0, tnW), "y": clampF(m.Y, 0, 600), "f": sign(m.F), "a": clampInt(m.A, 0, 15)})
		}
		return true
	case "th":
		var h tnHit
		if err := json.Unmarshal(m.D, &h); err != nil || !g.hit(s, h) {
			g.emit(s, msg{"t": "tfix", "live": g.live, "b": g.ball.wire()})
		}
		return true
	}
	return false
}

// hit accepts a hit only on the hitter's own side, toward the net, near where the server saw the ball.
func (g *tennis) hit(s int, h tnHit) bool {
	if !g.live || g.over || !finite(h.X) || !finite(h.Y) || !finite(h.VX) || !finite(h.VY) || sideOf(h.X) != s || h.Y < 0 || h.Y > tnMaxHitY {
		return false
	}
	if (s == 0) != (h.VX > 0) || math.Abs(h.VX) > tnMaxVX || math.Abs(h.VY) > tnMaxVY {
		return false
	}
	if h.Sup && g.sup[s] < tnSupFull {
		return false
	}
	if g.clock < g.nextHit[s] || !g.sawBallNear(h.X, h.Y) {
		return false
	}
	g.nextHit[s] = g.clock + tnHitGapMs
	g.ball = tnBall{x: h.X, y: h.Y, vx: h.VX, vy: h.VY, side: s}
	g.hist = g.hist[:0]
	g.deadAt = -1
	if h.Sup {
		g.sup[s] = 0
	} else {
		g.sup[s] = min(tnSupFull, g.sup[s]+1)
	}
	g.emit(-1, msg{"t": "th", "s": s, "b": g.ball.wire(), "x": h.Sup, "sup": g.sup})
	return true
}

func (g *tennis) sawBallNear(x, y float64) bool {
	for _, p := range g.hist {
		if math.Hypot(p[0]-x, p[1]-y) <= tnHitReach {
			return true
		}
	}
	return len(g.hist) == 0 && math.Hypot(g.ball.x-x, g.ball.y-y) <= tnHitReach
}

func (g *tennis) Forfeit(s int) {
	if g.over {
		return
	}
	g.over = true
	g.emit(-1, msg{"t": "end", "w": 1 - s, "sc": g.score, "why": "left"})
}

func (g *tennis) Resume(s int) {
	g.emit(s, msg{"t": "tstate", "sc": g.score, "sup": g.sup, "srv": g.server, "live": g.live, "b": g.ball.wire()})
}
