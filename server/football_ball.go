package main

import "math"

// physics moves the living ball in small steps: gravity, the walls and goals, the blocks and the heroes.
func (g *football) physics(dt int64) {
	for left := dt; left > 0; left -= fbStepMS {
		g.step(float64(min(left, fbStepMS)) / 1000)
	}
	b := &g.ball
	if b.mood != fbIdle && g.clock >= b.moodT {
		b.mood = fbIdle
	}
	if g.phase == "play" {
		g.flee()
	}
}

func (g *football) step(sec float64) {
	b := &g.ball
	grav := fbGrav
	if b.glow > 0 {
		grav *= 0.25 // a super kick flies flat until something stops it
	}
	b.vy += grav * sec
	b.x += b.vx * sec
	b.y += b.vy * sec
	if b.y+fbR > fbG {
		b.y = fbG - fbR
		b.vy = -b.vy * 0.55
		if math.Abs(b.vy) < 120 {
			b.vy = 0
		}
		b.vx *= 1 - math.Min(1, 1.6*sec)
	}
	if b.y-fbR < 0 {
		b.y, b.vy = fbR, math.Abs(b.vy)*0.5
	}
	if b.x-fbR < 0 || b.x+fbR > fbW {
		b.x = clampF(b.x, fbR, fbW-fbR)
		b.vx = -b.vx * 0.45
		b.glow = 0
	}
	hit := bounceRect(b, 0, fbBarY, fbGoalW, fbBarY+fbBarH, 0.5)
	hit = bounceRect(b, fbW-fbGoalW, fbBarY, fbW, fbBarY+fbBarH, 0.5) || hit
	for _, k := range g.blocks {
		x0, y0, x1, y1 := blockRect(k)
		hit = bounceRect(b, x0, y0, x1, y1, 0.5) || hit
	}
	if hit {
		b.glow = 0
	}
	for s := range g.p {
		g.bump(s)
	}
}

// bounceRect pushes the ball out of a box and reflects its speed along the contact normal.
func bounceRect(b *fbBall, x0, y0, x1, y1, bounce float64) bool {
	dx, dy := b.x-clampF(b.x, x0, x1), b.y-clampF(b.y, y0, y1)
	d := math.Hypot(dx, dy)
	if d >= fbR {
		return false
	}
	nx, ny := 0.0, -1.0 // the centre is inside the box: out through the top
	if d > 0 {
		nx, ny = dx/d, dy/d
	}
	b.x += nx * (fbR - d)
	b.y += ny * (fbR - d)
	if vn := b.vx*nx + b.vy*ny; vn < 0 {
		b.vx -= (1 + bounce) * vn * nx
		b.vy -= (1 + bounce) * vn * ny
	}
	return true
}

// bump: a hero running into the ball dribbles it; the ball dropping on his head bounces up (a header)
func (g *football) bump(s int) {
	p, b := &g.p[s], &g.ball
	if !p.seen || g.clock < p.bumpT {
		return
	}
	top := p.y - 110
	if p.low {
		top = p.y - 60
	}
	dx, dy := b.x-clampF(b.x, p.x-18, p.x+18), b.y-clampF(b.y, top, p.y)
	if dx*dx+dy*dy >= fbR*fbR {
		return
	}
	p.bumpT = g.clock + 120
	if b.glow > 0 && b.glow != s+1 {
		b.glow = 0
		b.vx *= -0.3
	}
	if b.y < top {
		b.y, b.vy = top-fbR, -560
		b.vx = b.vx*0.5 + float64(p.f)*120 + p.vx*0.3
		g.touched(fbSquish, 250)
		return
	}
	dir := 1.0
	if b.x < p.x {
		dir = -1
	}
	b.x = p.x + dir*(18+fbR)
	if p.vx*dir > 0 {
		b.vx = p.vx*1.15 + dir*60
	} else {
		b.vx = dir * math.Max(math.Abs(b.vx)*0.5, 120)
	}
	if b.y >= fbG-fbR-1 {
		b.vy = math.Min(b.vy, -140)
	}
	b.touchT = g.clock
}

// flee: a ball left alone hops away from the nearest hero
func (g *football) flee() {
	b := &g.ball
	if b.y < fbG-fbR-1 || math.Abs(b.vx) > 50 || g.clock-b.touchT < 700 || g.clock < b.fleeT {
		return
	}
	near := -1
	for s, p := range g.p {
		if p.seen && math.Abs(p.x-b.x) < 170 && (near < 0 || math.Abs(p.x-b.x) < math.Abs(g.p[near].x-b.x)) {
			near = s
		}
	}
	if near < 0 {
		return
	}
	dir := 1.0
	if b.x < g.p[near].x {
		dir = -1
	}
	b.vx, b.vy, b.fleeT = dir*190, -320, g.clock+1300
	b.mood, b.moodT = fbRun, g.clock+600
}

func (g *football) Forfeit(s int) {
	if g.phase == "end" {
		return
	}
	g.phase = "end"
	g.emit(-1, msg{"t": "end", "w": 1 - s, "sc": g.score, "why": "left"})
}

func (g *football) Resume(s int) {
	g.emit(s, msg{"t": "st", "sc": g.score, "sup": g.sup, "left": g.left, "gold": g.gold, "phase": g.phase})
	g.emit(s, msg{"t": "blk", "l": g.blockList()})
}
