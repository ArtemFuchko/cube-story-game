package main

// Футбол: a mini-game for two on one screen. Each client moves its own hero and sends its state
// 20 times a second; the server owns the living ball, the build blocks, the score and the clock.
// Coordinates are canonical: slot 0 defends the left goal. The rules mirror FootRef in
// src/online/football.ts (bot matches are judged locally by the same rules).

import (
	"math"
	mrand "math/rand"
)

const (
	fbW        = 960.0 // the field is one game screen
	fbG        = float64(arG)
	fbR        = 22.0 // ball radius: one tile across
	fbGoalW    = 96.0 // goal depth (2 tiles)
	fbBarY     = fbG - 144
	fbBarH     = 8.0
	fbTile     = float64(arTile)
	fbCols     = 20
	fbMatchMS  = 120000
	fbGoMS     = 1600
	fbGoalMS   = 2400
	fbGrav     = 1300.0
	fbKickVX   = 620.0
	fbKickVY   = 380.0
	fbSuperVX  = 1100.0
	fbReach    = 80.0
	fbBlockMS  = 6000
	fbBlockMax = 3
	// after the 3rd block a hero waits fbReloadMS; blocks live less than that, so the field is clear for a while
	fbReloadMS = 8000
	// no blocks in the 3 columns in front of your own goal: a wall there with the hero behind it stopped every shot
	fbGoalCols = 3
	fbTrapFrom = 20000
	fbStepMS   = 10
	fbKickGap  = 150 // clients swing every 260 ms at most; a faster kick is a forged burst that charges the super
)

const (
	fbIdle = iota
	fbSquish
	fbRun
	fbDizzy
)

type fbBall struct {
	x, y, vx, vy float64
	mood         int
	moodT        int64
	glow         int // slot+1 of a super kick in flight, 0 = none
	touchT       int64
	fleeT        int64
}

type fbBlock struct {
	id, s, col, row, crack int
	born                   int64
}

type fbPlayer struct {
	x, y, vx float64
	f        int
	low      bool
	seen     bool
	bumpT    int64
	kickT    int64 // clock from which the hero may kick the ball again
}

type fbTrap struct {
	x  float64
	at int64
}

type football struct {
	emit     func(int, msg)
	rng      *mrand.Rand
	clock    int64
	phase    string // go | play | goal | end
	phaseT   int64
	left     int64
	tmT      int64
	gold     bool
	score    [2]int
	sup      [2]int
	ball     fbBall
	blocks   []*fbBlock
	blockID  int
	used     [2]int   // blocks built since the last reload
	reloadAt [2]int64 // clock when the reload ends
	p        [2]fbPlayer
	trapNext int64
	trap     *fbTrap
	played   int64
}

func newFootball(_ int, _ [2]string, seed int64, emit func(int, msg)) miniGame {
	return &football{emit: emit, rng: mrand.New(mrand.NewSource(seed)), left: fbMatchMS, phase: "idle"}
}

func (g *football) Start() { g.kickoff() }

func (g *football) kickoff() {
	g.phase, g.phaseT = "go", fbGoMS
	g.ball = fbBall{x: fbW / 2, y: fbG - 220}
	g.blocks, g.trap = nil, nil
	g.used, g.reloadAt = [2]int{}, [2]int64{}
	g.emit(-1, msg{"t": "ko", "sc": g.score, "sup": g.sup, "left": g.left, "gold": g.gold})
	g.sendBlocks()
}

func (g *football) Tick(dt int64) {
	g.clock += dt
	switch g.phase {
	case "go":
		g.phaseT -= dt
		if g.phaseT <= 0 {
			g.phase = "play"
			g.emit(-1, msg{"t": "go", "left": g.left})
		}
	case "goal":
		g.phaseT -= dt
		g.physics(dt)
		if g.phaseT > 0 {
			break
		}
		if g.gold {
			g.finish()
			return
		}
		g.kickoff()
	case "play":
		g.play(dt)
	}
	if g.phase != "end" {
		g.sendBall()
	}
}

func (g *football) play(dt int64) {
	g.played += dt
	if !g.gold {
		g.left -= dt
		g.tmT -= dt
		if g.tmT <= 0 {
			g.tmT = 1000
			g.emit(-1, msg{"t": "tm", "left": max(0, g.left)})
		}
		if g.left <= 0 {
			if g.score[0] != g.score[1] {
				g.finish()
				return
			}
			g.gold = true
			g.emit(-1, msg{"t": "gold"})
		}
	}
	g.traps()
	g.expireBlocks()
	g.physics(dt)
	if s := g.scorer(); s >= 0 {
		g.goal(s)
	}
}

func (g *football) finish() {
	g.phase = "end"
	w := 0
	if g.score[1] > g.score[0] {
		w = 1
	}
	g.emit(-1, msg{"t": "end", "w": w, "sc": g.score})
}

// scorer: the slot whose goal the ball is in the other side's net (-1: no goal)
func (g *football) scorer() int {
	b := &g.ball
	if b.y < fbBarY+fbBarH+fbR*0.5 {
		return -1
	}
	if b.x < fbGoalW-fbR {
		return 1
	}
	if b.x > fbW-fbGoalW+fbR {
		return 0
	}
	return -1
}

func (g *football) goal(s int) {
	g.score[s]++
	g.phase, g.phaseT = "goal", fbGoalMS
	g.ball.mood, g.ball.moodT, g.ball.glow = fbDizzy, g.clock+fbGoalMS, 0
	g.ball.vx *= 0.3
	g.emit(-1, msg{"t": "goal", "s": s, "sc": g.score})
}

func (g *football) OnMsg(s int, m inMsg) bool {
	switch m.T {
	case "s":
		if g.state(s, m) {
			g.emit(1-s, msg{"t": "o", "x": round1(m.X), "y": round1(m.Y), "vx": round1(m.VX), "a": clampInt(m.A, 0, 7), "f": sign(m.F), "l": clampInt(m.L, 0, 1), "n": clampInt(m.N, 0, 99)})
		}
	case "k":
		g.kick(s, m)
	case "bld":
		g.build(s, m)
	default:
		return false
	}
	return true
}

// state accepts a hero state inside the field; it is not relayed otherwise
func (g *football) state(s int, m inMsg) bool {
	if !finite(m.X) || !finite(m.Y) || !finite(m.VX) || m.X < -60 || m.X > fbW+60 || m.Y < -400 || m.Y > fbG+200 {
		return false
	}
	g.p[s] = fbPlayer{x: m.X, y: m.Y, vx: clampF(m.VX, -1400, 1400), f: sign(m.F), low: m.L == 1, seen: true, bumpT: g.p[s].bumpT, kickT: g.p[s].kickT}
	return true
}

func finite(v float64) bool { return !math.IsNaN(v) && !math.IsInf(v, 0) }

// near: an action is judged from the hero's last state; a claim far from it is ignored
func (g *football) near(s int, m inMsg) (fbPlayer, bool) {
	p := g.p[s]
	if !p.seen || g.phase != "play" || !finite(m.X) || math.Abs(m.X-p.x) > 120 {
		return p, false
	}
	p.f = sign(m.F)
	if p.f == 0 {
		p.f = 1
	}
	return p, true
}

func (g *football) kick(s int, m inMsg) {
	p, ok := g.near(s, m)
	if !ok {
		return
	}
	g.breakBlocks(s, p)
	b := &g.ball
	fx, fy := p.x+float64(p.f)*28, p.y-40
	if g.clock < p.kickT || math.Hypot(b.x-fx, b.y-fy) > fbReach {
		return
	}
	g.p[s].kickT = g.clock + fbKickGap
	if m.K == "sup" && g.sup[s] >= arSuperMax {
		g.sup[s] = 0
		b.vx, b.vy, b.glow = float64(p.f)*fbSuperVX, -160, s+1
	} else {
		g.sup[s] = min(arSuperMax, g.sup[s]+1)
		up := fbKickVY
		if b.y < p.y-100 {
			up *= 0.5 // a ball at head height flies flatter
		}
		b.vx, b.vy, b.glow = float64(p.f)*fbKickVX+p.vx*0.3, -up, 0
	}
	g.touched(fbSquish, 300)
	g.emit(-1, msg{"t": "fx", "k": "kick", "s": s, "x": round1(b.x), "y": round1(b.y), "sup": g.sup})
}

func (g *football) touched(mood int, ms int64) {
	g.ball.mood, g.ball.moodT, g.ball.touchT = mood, g.clock+ms, g.clock
}

// breakBlocks: a kick cracks the other side's block in reach; the second crack breaks it
func (g *football) breakBlocks(s int, p fbPlayer) {
	x0, x1 := p.x, p.x+float64(p.f)*70
	if x1 < x0 {
		x0, x1 = x1, x0
	}
	changed := false
	for _, k := range g.blocks {
		bx0, by0, bx1, by1 := blockRect(k)
		if k.s == s || bx1 < x0 || bx0 > x1 || by1 < p.y-90 || by0 > p.y {
			continue
		}
		k.crack++
		changed = true
		if k.crack >= 2 {
			g.emit(-1, msg{"t": "fx", "k": "brk", "s": s, "x": round1((bx0 + bx1) / 2), "y": round1(by1)})
		}
	}
	if changed {
		g.dropBlocks(func(k *fbBlock) bool { return k.crack >= 2 })
	}
}

func blockRect(k *fbBlock) (x0, y0, x1, y1 float64) {
	x0 = float64(k.col) * fbTile
	y1 = fbG - float64(k.row)*fbTile
	return x0, y1 - fbTile, x0 + fbTile, y1
}

func (g *football) blockAt(col, row int) *fbBlock {
	for _, k := range g.blocks {
		if k.col == col && k.row == row {
			return k
		}
	}
	return nil
}

// build: one tap puts a block right in front of the hero; a block there already gets one on top
// (2 high at most), a full stack moves the spot one cell on. The 3rd block starts the reload.
func (g *football) build(s int, m inMsg) {
	p, ok := g.near(s, m)
	if !ok || g.clock < g.reloadAt[s] {
		return
	}
	col := clampInt(int(math.Floor((p.x+float64(p.f)*44)/fbTile)), 2, fbCols-3)
	row := g.freeRow(col)
	if row < 0 {
		col = clampInt(col+p.f, 2, fbCols-3)
		if row = g.freeRow(col); row < 0 {
			return
		}
	}
	if nearOwnGoal(s, col) {
		return
	}
	if g.used[s]++; g.used[s] >= fbBlockMax {
		g.used[s], g.reloadAt[s] = 0, g.clock+fbReloadMS
	}
	g.blockID++
	k := &fbBlock{id: g.blockID, s: s, col: col, row: row, born: g.clock}
	g.blocks = append(g.blocks, k)
	g.sendBlocks()
	g.popOut(s, k)
}

func nearOwnGoal(s, col int) bool {
	if s == 0 {
		return col < 2+fbGoalCols
	}
	return col > fbCols-3-fbGoalCols
}

func (g *football) freeRow(col int) int {
	for row := 0; row < 2; row++ {
		if g.blockAt(col, row) == nil {
			return row
		}
	}
	return -1
}

// popOut: a block grows from the ground; the ball or the other hero in its cell is thrown up, never blocked
func (g *football) popOut(s int, k *fbBlock) {
	x0, y0, x1, y1 := blockRect(k)
	b := &g.ball
	if b.x+fbR > x0 && b.x-fbR < x1 && b.y+fbR > y0 && b.y-fbR < y1 {
		b.y, b.vy = y0-fbR, -650
		g.touched(fbSquish, 300)
	}
	o := g.p[1-s]
	if o.seen && o.x+18 > x0 && o.x-18 < x1 && o.y > y0 && o.y-110 < y1 {
		g.emit(1-s, msg{"t": "pop"})
	}
}

func (g *football) expireBlocks() {
	expired := func(k *fbBlock) bool { return g.clock-k.born >= fbBlockMS }
	for _, k := range g.blocks {
		if expired(k) {
			g.dropBlocks(expired)
			return
		}
	}
}

// dropBlocks removes the blocks that gone() picks; a block left without support falls to the ground
func (g *football) dropBlocks(gone func(*fbBlock) bool) {
	kept := g.blocks[:0]
	for _, k := range g.blocks {
		if !gone(k) {
			kept = append(kept, k)
		}
	}
	g.blocks = kept
	for _, k := range g.blocks {
		if k.row == 1 && g.blockAt(k.col, 0) == nil {
			k.row = 0
		}
	}
	g.sendBlocks()
}

func (g *football) sendBlocks() {
	var reload [2]int64
	for s := range reload {
		reload[s] = max(0, g.reloadAt[s]-g.clock)
	}
	g.emit(-1, msg{"t": "blk", "l": g.blockList(), "u": g.used, "r": reload})
}

// blockList: [id, slot, col, row, crack, ms left] for each block
func (g *football) blockList() [][6]int64 {
	l := make([][6]int64, 0, len(g.blocks))
	for _, k := range g.blocks {
		l = append(l, [6]int64{int64(k.id), int64(k.s), int64(k.col), int64(k.row), int64(k.crack), max(0, fbBlockMS-(g.clock-k.born))})
	}
	return l
}

func (g *football) sendBall() {
	b := &g.ball
	g.emit(-1, msg{"t": "b", "x": round1(b.x), "y": round1(b.y), "vx": round1(b.vx), "vy": round1(b.vy), "m": b.mood, "g": b.glow})
}

// traps: from the 20th second a world trap falls on the field, announced 1 s ahead
func (g *football) traps() {
	if g.trap != nil && g.clock >= g.trap.at {
		x := g.trap.x
		g.trap = nil
		if b := &g.ball; math.Abs(b.x-x) < 70 && b.y > fbG-260 {
			b.vy, b.vx = -650, 280*float64(1-2*g.rng.Intn(2))
			g.touched(fbSquish, 300)
		}
		for s, p := range g.p {
			if p.seen && math.Abs(p.x-x) < 44 {
				g.emit(-1, msg{"t": "stun", "tgt": s})
			}
		}
	}
	if g.trap == nil && g.played >= fbTrapFrom && g.played >= g.trapNext {
		x := 150 + g.rng.Float64()*(fbW-300)
		g.trap = &fbTrap{x: x, at: g.clock + 1000}
		g.trapNext = g.played + 8000 + g.rng.Int63n(3000)
		g.emit(-1, msg{"t": "hz", "x": round1(x), "d": 1000})
	}
}
