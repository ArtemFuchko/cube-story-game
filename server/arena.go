package main

// Арена (PvP): rooms for two players, a matchmaking queue and the referee.
//
// Model: each client moves its own hero and sends its state 20 times a second; the server
// is the judge. It owns HP, the super meter, the round timer, rounds, hazards and rewards,
// confirms hits against the target's recent positions and resolves supers itself.
// One goroutine per room; connections only push events into the room's channel.
// The rules mirror ArenaRef in src/online/arena.ts (bot matches are judged locally by the same rules).

import (
	"crypto/rand"
	"encoding/json"
	"math"
	mrand "math/rand"
	"regexp"
	"strings"
)

const (
	arHP       = 100
	arHit      = 8
	arSlide    = 6
	arSup      = 25
	arHz       = 10
	arInvMS    = 600
	arRoundMS  = 60000
	arWins     = 2
	arHzFrom   = 20000
	arGoMS     = 1600
	arRendMS   = 3300
	arTile     = 48
	arG        = 9 * arTile // floor surface (all arenas)
	arSuperMax = 6

	rewardWin  = 10
	rewardLoss = 3
	rewardCap  = 100 // diamonds per user per day from online matches
)

// arena columns (level boss arenas, see buildLevelN().arena in src/levels/world1/maps.ts)
var arenaCols = map[int][2]int{1: {127, 145}, 2: {122, 142}, 3: {113, 133}, 4: {119, 143}, 5: {126, 148},
	10: {204, 232}, 15: {119, 143}, 20: {106, 150}, 25: {99, 129}, 30: {117, 155}, 35: {99, 129}, 40: {108, 132}, 45: {106, 134}}
var arenaHazard = map[int]string{1: "hands", 2: "barrel", 3: "stal", 4: "fire", 5: "wave",
	10: "bolt", 15: "icicle", 20: "dfire", 25: "swave", 30: "brick", 35: "boulder", 40: "laser", 45: "meteor"}

// hazards that roll in from a side of the arena; every other kind strikes one point
var arenaRollHazard = map[string]bool{"barrel": true, "wave": true, "swave": true, "boulder": true}
var heroIDs = map[string]bool{"marik": true, "sava": true, "ilya": true, "alisa": true, "sasha": true, "sonya": true, "ira": true, "kira": true, "matvii": true}

func validHero(h string) bool { return heroIDs[h] }

// validArena: a fight needs one of the arenas (levels 1-5 and the last level of every next world); a co-op room may be any level of the game
func validArena(a int, coop bool) bool {
	if coop {
		return a >= 1 && a <= maxLevel
	}
	return arenaCols[a] != [2]int{}
}

// ownsSkin: a shop skin the user bought, unlocked for diamonds or got as a boss gift; a secret skin also after the boss
// of world 1, where the secret chest drops (src/levels/world1/boss.ts killDK)
func (s *Server) ownsSkin(user int64, pre string) bool {
	it, ok := shopItem(pre)
	if !ok {
		return false
	}
	return s.shop.Owns(user, it.ID) || (it.Secret && s.store.HasScore(user, bossLevel(1)))
}

// inMsg is every message a client may send; unknown fields are ignored.
type inMsg struct {
	T     string          `json:"t"`
	Init  string          `json:"init,omitempty"`
	Room  string          `json:"room,omitempty"`
	Quick bool            `json:"quick,omitempty"`
	Arena int             `json:"arena,omitempty"`
	Hero  string          `json:"hero,omitempty"`
	Pre   string          `json:"pre,omitempty"`
	On    bool            `json:"on,omitempty"`
	X     float64         `json:"x"`
	Y     float64         `json:"y"`
	VX    float64         `json:"vx"`
	A     int             `json:"a"`
	F     int             `json:"f"`
	L     int             `json:"l"`
	N     int             `json:"n"`
	K     string          `json:"k,omitempty"`
	C     float64         `json:"c,omitempty"`
	Mode  string          `json:"mode,omitempty"` // "coop": play a campaign level together
	D     json.RawMessage `json:"d,omitempty"`    // co-op payload, relayed to the partner as is
}

type msg = map[string]any

type arState struct {
	X, Y, VX float64
	A, F, L  int
	T        int64
}

type arHazardT struct {
	id    int
	roll  bool
	dir   int
	x0, x float64
	at    int64
	web   bool
	hit   [2]bool
	done  bool
}

type arSuperT struct {
	s    int
	h    string
	x, y float64
	f    float64
	tx   float64
	at   int64
	done bool
}

// Referee judges one match (best of 3). All times are the room's game clock in ms
// (it stops while the match is paused for a reconnect).
type Referee struct {
	arena         int
	x0, x1, m     float64
	heroes        [2]string
	emit          func(to int, m msg)
	rng           *mrand.Rand
	clock         int64
	wins, sup, hp [2]int
	inv           [2]int64
	round         int
	phase         string // go | fight | rend | end
	phaseT, t     int64
	left, tmT     int64
	gold          bool
	hzNext        int64
	hzID          int
	hz            []*arHazardT
	sups          []*arSuperT
	hist          [2][]arState
	lastHit       [2]int64
	lastSlideHit  [2]int64
	bad           [2]int // rejected states (speed/teleport)
}

func NewReferee(arena int, heroes [2]string, seed int64, emit func(int, msg)) *Referee {
	c := arenaCols[arena]
	return &Referee{arena: arena, x0: float64(c[0] * arTile), x1: float64(c[1] * arTile), m: float64((c[0] + c[1]) * arTile),
		heroes: heroes, emit: emit, rng: mrand.New(mrand.NewSource(seed)), phase: "idle", lastHit: [2]int64{-1e9, -1e9}, lastSlideHit: [2]int64{-1e9, -1e9}}
}

func (r *Referee) Start() { r.nextRound() }

func (r *Referee) nextRound() {
	r.round++
	r.hp = [2]int{arHP, arHP}
	r.inv = [2]int64{}
	r.phase, r.phaseT, r.t, r.left = "go", arGoMS, 0, arRoundMS
	r.gold, r.hz, r.sups, r.hzNext, r.tmT = false, nil, nil, arHzFrom, 0
	r.hist = [2][]arState{}
	r.emit(-1, msg{"t": "round", "n": r.round, "wins": r.wins, "hp": r.hp, "sup": r.sup})
}

func (r *Referee) latest(s int) (arState, bool) {
	h := r.hist[s]
	if len(h) == 0 {
		return arState{}, false
	}
	return h[len(h)-1], true
}

// State accepts a client's own hero state after a plausibility check (speed, bounds).
// It returns false when the state was rejected (it is then not relayed either).
func (r *Referee) State(s int, m inMsg) bool {
	if math.IsNaN(m.X) || math.IsNaN(m.Y) || math.IsInf(m.X, 0) || math.IsInf(m.Y, 0) {
		return false
	}
	if m.X < r.x0-60 || m.X > r.x1+60 || m.Y < -400 || m.Y > arG+200 {
		r.bad[s]++
		return false
	}
	st := arState{X: m.X, Y: m.Y, VX: m.VX, A: clampInt(m.A, 0, 7), F: sign(m.F), L: clampInt(m.L, 0, 1), T: r.clock}
	if p, ok := r.latest(s); ok && r.phase == "fight" {
		dt := float64(r.clock-p.T) / 1000
		if math.Abs(st.X-p.X) > 1400*dt+90 { // faster than any move (Sasha's dash is 1250 px/s)
			r.bad[s]++
			return false
		}
	}
	h := append(r.hist[s], st)
	// keep ~1 s of history
	for len(h) > 1 && r.clock-h[0].T > 1000 {
		h = h[1:]
	}
	if len(h) > 40 {
		h = h[len(h)-40:]
	}
	r.hist[s] = h
	return true
}

// Hit validates a client's claim that its swing or slide touched the other hero.
func (r *Referee) Hit(s int, k string) bool {
	if r.phase != "fight" || (k != "atk" && k != "slide") {
		return false
	}
	o := 1 - s
	a, ok := r.latest(s)
	if !ok || len(r.hist[o]) == 0 {
		return false
	}
	if k == "atk" {
		if r.clock-r.lastHit[s] < 220 { // a swing lasts 260 ms, one hit per swing
			return false
		}
	} else if r.clock-r.lastSlideHit[s] < 500 {
		return false
	}
	ok = false
	for _, t := range r.hist[o] { // the attacker saw the target up to ~400 ms in the past
		if r.clock-t.T > 450 {
			continue
		}
		dx, dy := t.X-a.X, math.Abs(t.Y-a.Y)
		if k == "atk" {
			if math.Abs(dx) <= 150 && dx*float64(a.F) >= -50 && dy <= 150 && t.L == 0 {
				ok = true
			}
		} else if math.Abs(dx) <= 170 && dy <= 120 {
			ok = true
		}
	}
	if k == "slide" { // the attacker must actually be sliding
		low := false
		for _, p := range r.hist[s] {
			if r.clock-p.T <= 600 && p.L == 1 {
				low = true
			}
		}
		ok = ok && low
	}
	if !ok {
		return false
	}
	if k == "atk" {
		r.lastHit[s] = r.clock
		return r.damage(o, arHit, k, s)
	}
	r.lastSlideHit[s] = r.clock
	return r.damage(o, arSlide, k, s)
}

// Super: the meter must be full; the position must match the caster's latest state.
func (r *Referee) Super(s int, m inMsg) bool {
	if r.phase != "fight" || r.sup[s] < arSuperMax {
		return false
	}
	a, ok := r.latest(s)
	if !ok {
		return false
	}
	x, y := m.X, m.Y
	if math.Abs(x-a.X) > 140 || math.Abs(y-a.Y) > 160 {
		x, y = a.X, a.Y
	}
	f := float64(sign(m.F))
	if f == 0 {
		f = 1
	}
	r.sup[s] = 0
	r.inv[s] = max(r.inv[s], r.clock+arSuperInvMS) // the caster can't be hurt during the super (650 ms) + 350 ms grace, same as in levels
	sp := &arSuperT{s: s, h: r.heroes[s], x: x, y: y, f: f, at: r.clock}
	out := msg{"t": "sup", "s": s, "h": sp.h, "x": round1(x), "y": round1(y), "f": f, "sup": r.sup}
	if sp.h == "ilya" {
		sp.tx = x + f*200
		if t, ok := r.latest(1 - s); ok {
			sp.tx = t.X
		}
		out["tx"] = round1(sp.tx)
	}
	r.sups = append(r.sups, sp)
	r.emit(-1, out)
	return true
}

// superHit: nil = not yet, false = missed (finished), true = hit. Keep in sync with ArenaRef.superHit.
// arSuperInvMS: invulnerability of the caster after starting a super.
const arSuperInvMS = 1000

func (r *Referee) superHit(sp *arSuperT, el int64) *bool {
	t, ok := r.latest(1 - sp.s)
	if !ok {
		return nil
	}
	yes, no := true, false
	b := func(v bool) *bool {
		if v {
			return &yes
		}
		return &no
	}
	dx, dy := (t.X-sp.x)*sp.f, math.Abs(t.Y-sp.y)
	switch sp.h {
	case "sava": // a ground wave both ways at 0.42 px/ms: jump over it
		if el < 250 {
			return nil
		}
		d := float64(el-250) * 0.42
		if d > 520 {
			return &no
		}
		if t.Y >= arG-12 && math.Abs(math.Abs(t.X-sp.x)-d) < 40 {
			return &yes
		}
		return nil
	case "ilya": // lightning at the marked spot after 0.45 s: step away
		if el < 450 {
			return nil
		}
		return b(math.Abs(t.X-sp.tx) < 55)
	case "alisa": // a sound wave in front, 360 px
		if el < 250 {
			return nil
		}
		return b(dx > -20 && dx < 360 && dy < 160)
	case "marik": // «Гол!»: a blazing ball bouncing low along the ground, forward at 0.6 px/ms up to 600 px: jump over it
		if el < 250 {
			return nil
		}
		d := float64(el-250) * 0.6
		if d > 600 {
			return &no
		}
		if t.Y >= arG-12 && math.Abs(t.X-(sp.x+sp.f*d)) < 40 {
			return &yes
		}
		return nil
	case "matvii": // «Турбо-ривок»: he races forward along the ground at 1.2 px/ms up to 640 px: jump over him
		if el < 120 {
			return nil
		}
		d := float64(el-120) * 1.2
		if d > 640 {
			return &no
		}
		if t.Y >= arG-12 && math.Abs(t.X-(sp.x+sp.f*d)) < 50 {
			return &yes
		}
		return nil
	case "sonya": // «Денс-батл»: two neon rings 300 ms apart, both ways along the ground at 0.5 px/ms up to 560 px: jump over them
		live := false
		for k := int64(0); k < 2; k++ {
			e := el - 250 - k*300
			if e < 0 {
				live = true
				continue
			}
			d := float64(e) * 0.5
			if d > 560 {
				continue
			}
			live = true
			if t.Y >= arG-12 && math.Abs(math.Abs(t.X-sp.x)-d) < 40 {
				return &yes
			}
		}
		if live {
			return nil
		}
		return &no
	case "kira": // «Сальто»: she flips and lands, the ribbon spiral sweeps round her after 0.5 s, 300 px: keep away
		if el < 500 {
			return nil
		}
		return b(math.Abs(t.X-sp.x) < 300 && dy < 160)
	case "ira": // «Тисяча сердець»: a burst of hearts all around her after 0.35 s, 240 px: keep away
		if el < 350 {
			return nil
		}
		return b(math.Abs(t.X-sp.x) < 240 && dy < 180)
	default: // sasha: dash-slash forward, jump over it
		if el < 240 {
			return nil
		}
		return b(dx > -30 && dx < 310 && dy < 100)
	}
}

func (r *Referee) damage(tgt, n int, k string, src int) bool {
	if r.phase != "fight" || r.clock < r.inv[tgt] {
		return false
	}
	r.hp[tgt] = max(0, r.hp[tgt]-n)
	r.inv[tgt] = r.clock + arInvMS
	if src >= 0 {
		if k != "sup" {
			r.sup[src] = min(arSuperMax, r.sup[src]+1)
		}
		r.sup[tgt] = min(arSuperMax, r.sup[tgt]+1)
	}
	dir := 1
	b, okb := r.latest(tgt)
	if src >= 0 {
		if a, ok := r.latest(src); ok && okb && b.X < a.X {
			dir = -1
		}
	} else if okb && b.X > r.m/2 {
		dir = -1
	}
	r.emit(-1, msg{"t": "hp", "hp": r.hp, "sup": r.sup, "tgt": tgt, "k": k, "src": src, "dir": dir})
	if r.gold {
		r.endRound(1-tgt, "gold")
	} else if r.hp[tgt] <= 0 {
		r.endRound(1-tgt, "ko")
	}
	return true
}

func (r *Referee) endRound(w int, why string) {
	r.wins[w]++
	r.phase, r.phaseT, r.hz, r.sups = "rend", arRendMS, nil, nil
	r.emit(-1, msg{"t": "rend", "w": w, "why": why, "wins": r.wins, "n": r.round, "over": r.wins[w] >= arWins})
}

// Forfeit ends the match: the player in slot s left or did not come back in time.
func (r *Referee) Forfeit(s int) {
	if r.phase == "end" {
		return
	}
	r.wins[1-s] = arWins
	r.phase = "end"
	r.emit(-1, msg{"t": "end", "w": 1 - s, "wins": r.wins, "why": "left"})
}

func (r *Referee) Winner() int {
	switch {
	case r.wins[0] >= arWins:
		return 0
	case r.wins[1] >= arWins:
		return 1
	}
	return -1
}

func (r *Referee) spawnHazard() {
	r.hzID++
	kind := arenaHazard[r.arena]
	if arenaRollHazard[kind] {
		dir := 1
		if r.rng.Intn(2) == 0 {
			dir = -1
		}
		x0 := r.x0
		if dir < 0 {
			x0 = r.x1
		}
		r.hz = append(r.hz, &arHazardT{id: r.hzID, roll: true, dir: dir, x0: x0, at: r.clock + 1000})
		r.emit(-1, msg{"t": "hz", "id": r.hzID, "k": "roll", "dir": dir, "d": 1000})
		return
	}
	px := r.m / 2
	if p, ok := r.latest(r.rng.Intn(2)); ok {
		px = p.X
	}
	x := math.Round(clampF(px+float64(r.rng.Intn(121)-60), r.x0+40, r.x1-40))
	web := kind == "stal" && r.rng.Intn(100) < 35
	r.hz = append(r.hz, &arHazardT{id: r.hzID, x: x, web: web, at: r.clock + 1000})
	w := 0
	if web {
		w = 1
	}
	r.emit(-1, msg{"t": "hz", "id": r.hzID, "k": "pt", "x": x, "web": w, "d": 1000})
}

// Tick advances the game clock by dt ms.
func (r *Referee) Tick(dt int64) {
	r.clock += dt
	switch r.phase {
	case "go":
		if r.phaseT -= dt; r.phaseT <= 0 {
			r.phase = "fight"
			r.emit(-1, msg{"t": "go", "left": r.left})
		}
		return
	case "rend":
		if r.phaseT -= dt; r.phaseT <= 0 {
			if w := r.Winner(); w >= 0 {
				r.phase = "end"
				r.emit(-1, msg{"t": "end", "w": w, "wins": r.wins, "why": "ko"})
			} else {
				r.nextRound()
			}
		}
		return
	case "fight":
	default:
		return
	}
	r.t += dt
	if !r.gold {
		r.left -= dt
		if r.tmT -= dt; r.tmT <= 0 {
			r.tmT = 1000
			r.emit(-1, msg{"t": "tm", "left": max(0, r.left)})
		}
		if r.left <= 0 {
			if r.hp[0] == r.hp[1] {
				r.gold = true
				r.emit(-1, msg{"t": "gold"})
			} else {
				w := 1
				if r.hp[0] > r.hp[1] {
					w = 0
				}
				r.endRound(w, "time")
				return
			}
		}
	}
	if r.t >= r.hzNext {
		r.spawnHazard()
		r.hzNext = r.t + 3500 + int64(r.rng.Intn(2000))
	}
	for _, h := range r.hz {
		if h.done || r.clock < h.at {
			continue
		}
		if h.roll {
			bx := h.x0 + float64(h.dir)*float64(r.clock-h.at)*0.33
			if bx < r.x0-20 || bx > r.x1+20 {
				h.done = true
				continue
			}
			for s := 0; s < 2; s++ {
				if p, ok := r.latest(s); ok && !h.hit[s] && math.Abs(p.X-bx) < 34 && p.Y >= arG-14 {
					h.hit[s] = true
					r.damage(s, arHz, "hz", -1)
					if r.phase != "fight" {
						return
					}
				}
			}
			continue
		}
		h.done = true
		for s := 0; s < 2; s++ {
			if p, ok := r.latest(s); ok && math.Abs(p.X-h.x) < 48 {
				if h.web {
					r.emit(-1, msg{"t": "slow", "tgt": s})
				} else {
					r.damage(s, arHz, "hz", -1)
					if r.phase != "fight" {
						return
					}
				}
			}
		}
	}
	hz := r.hz[:0]
	for _, h := range r.hz {
		if !h.done {
			hz = append(hz, h)
		}
	}
	r.hz = hz
	for _, sp := range r.sups {
		if sp.done {
			continue
		}
		res := r.superHit(sp, r.clock-sp.at)
		if res == nil {
			continue
		}
		sp.done = true
		if *res {
			r.damage(1-sp.s, arSup, "sup", sp.s)
			if r.phase != "fight" {
				return
			}
		}
	}
	sups := r.sups[:0]
	for _, sp := range r.sups {
		if !sp.done {
			sups = append(sups, sp)
		}
	}
	r.sups = sups
}

// ---------------- helpers ----------------

const roomAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

func newRoomID() string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	for i := range b {
		b[i] = roomAlphabet[int(b[i])%len(roomAlphabet)]
	}
	return string(b)
}

var roomIDRe = regexp.MustCompile(`^[A-Z2-9]{6}$`)

func sign(v int) int {
	switch {
	case v > 0:
		return 1
	case v < 0:
		return -1
	}
	return 0
}
func clampInt(v, a, b int) int { return max(a, min(b, v)) }
func clampF(v, a, b float64) float64 {
	return math.Max(a, math.Min(b, v))
}
func round1(v float64) float64 { return math.Round(v) }

func mustJSON(v any) []byte {
	b, _ := json.Marshal(v)
	return b
}

// firstName is all a random opponent gets to see (kids' safety: no username, no last name).
func firstName(u TgUser) string {
	n := strings.TrimSpace(u.FirstName)
	if n == "" {
		n = "Гравець"
	}
	if r := []rune(n); len(r) > 16 {
		n = string(r[:16])
	}
	return n
}
