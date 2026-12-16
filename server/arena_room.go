package main

import (
	"log"
	"strings"
	"sync"
	"time"

	"github.com/coder/websocket"
)

const (
	lobbyTTL      = 10 * time.Minute // an unused invite room lives this long
	reconnectWait = 20 * time.Second // a dropped player may come back this long, then the other wins
	silentPause   = 3 * time.Second  // no packets for this long during a match = pause
	countdownMS   = 3000
	quickWaitMax  = 60 * time.Second
	maxRooms      = 1000
)

// ---------------- connections ----------------

type arClient struct {
	user  TgUser
	send  chan []byte
	conn  *websocket.Conn
	once  sync.Once
	mu    sync.Mutex
	dead  bool
	room  *Room
	slot  int
	quick struct {
		arena     int
		hero, pre string
		mode      string
	}
	// rate limit: token bucket, 40 msg/s, burst 80
	tokens float64
	last   time.Time
}

func (c *arClient) push(m msg) {
	b := mustJSON(m)
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.dead {
		return
	}
	select {
	case c.send <- b:
	default: // a stuck client: drop the message (state is resent 20 times a second anyway)
	}
}

func (c *arClient) kill() {
	c.once.Do(func() {
		c.mu.Lock()
		c.dead = true
		close(c.send)
		c.mu.Unlock()
	})
}

func (c *arClient) setRoom(r *Room, slot int) { c.mu.Lock(); c.room, c.slot = r, slot; c.mu.Unlock() }
func (c *arClient) getRoom() (*Room, int)     { c.mu.Lock(); defer c.mu.Unlock(); return c.room, c.slot }

func (c *arClient) allow(now time.Time) bool {
	if c.last.IsZero() {
		c.tokens, c.last = 80, now
	}
	c.tokens = math32(c.tokens+now.Sub(c.last).Seconds()*40, 80)
	c.last = now
	if c.tokens < 1 {
		return false
	}
	c.tokens--
	return true
}

func math32(v, hi float64) float64 {
	if v > hi {
		return hi
	}
	return v
}

// ---------------- room ----------------

type arPlayer struct {
	id       int64
	name     string // what the other player sees
	hero     string
	pre      string
	ready    bool
	c        *arClient
	bg       bool      // app in background (Telegram minimized)
	lastMsg  time.Time // last packet
	rematch  bool
	left     bool
	offSince time.Time
}

func (p *arPlayer) online(now time.Time, inMatch bool) bool {
	if p == nil || p.c == nil || p.bg || p.left {
		return false
	}
	return !inMatch || now.Sub(p.lastMsg) < silentPause
}

type roomEv struct {
	kind  int // 0 message, 1 attach, 2 detach, 3 join request, 4 quick room ready
	slot  int
	c     *arClient
	m     inMsg
	reply chan string
}

type Room struct {
	id      string
	arena   int
	quick   bool
	coop    bool   // co-op: a campaign level together, the server only relays
	mode    string // "" arena | coop | a mini-game (miniGames)
	owner   int64  // who created the room (friend invites)
	hub     *Hub
	in      chan roomEv
	p       [2]*arPlayer
	state   string // lobby | countdown | match | end | closed
	created time.Time
	ref     *Referee
	mini    miniGame
	cd      int64 // countdown ms
	cdSent  int64
	last    time.Time
	paused  bool
	waitS   int
	waitT   time.Time
	start   time.Time
	emptyAt time.Time
}

func (r *Room) send(slot int, m msg) {
	if p := r.p[slot]; p != nil && p.c != nil {
		p.c.push(m)
	}
}
func (r *Room) broadcast(m msg) { r.send(0, m); r.send(1, m) }

func (r *Room) info(now time.Time) {
	for s := 0; s < 2; s++ {
		ps := []any{}
		for i := 0; i < 2; i++ {
			p := r.p[i]
			if p == nil {
				ps = append(ps, nil)
				continue
			}
			ps = append(ps, msg{"id": p.id, "name": p.name, "hero": p.hero, "pre": p.pre, "ready": p.ready, "on": p.online(now, false)})
		}
		r.send(s, msg{"t": "room", "id": r.id, "arena": r.arena, "quick": r.quick, "coop": r.coop, "mode": r.mode, "state": r.state, "you": s, "players": ps})
	}
}

func (r *Room) run() {
	tick := time.NewTicker(50 * time.Millisecond)
	defer tick.Stop()
	r.last = r.hub.now()
	for r.state != "closed" {
		select {
		case ev := <-r.in:
			r.handle(ev, r.hub.now())
		case <-tick.C:
			r.step(r.hub.now())
		}
	}
	for _, p := range r.p {
		if p != nil && p.c != nil {
			p.c.kill()
		}
	}
	r.hub.remove(r)
}

func (r *Room) handle(ev roomEv, now time.Time) {
	switch ev.kind {
	case 3: // join: the same Telegram user gets their slot back, a newcomer takes the free slot 1
		u, slot := ev.c.user, -1
		for s := 0; s < 2; s++ {
			if r.p[s] != nil && r.p[s].id == u.ID {
				slot = s
			}
		}
		if slot < 0 {
			if r.quick || r.p[1] != nil || r.state != "lobby" {
				ev.reply <- "full"
				return
			}
			slot = 1
			hero := ev.m.Hero
			if !validHero(hero) {
				hero = "sava"
			}
			r.p[1] = &arPlayer{id: u.ID, name: displayName(u), hero: hero, pre: r.hub.skin(u.ID, hero, ev.m.Pre)}
			if r.hub.store != nil {
				r.hub.store.Link(r.p[0].id, u.ID) // played together via an invite: friends on the leaderboard
			}
		} else if r.p[slot].left && r.state != "lobby" {
			ev.reply <- "full"
			return
		}
		ev.c.setRoom(r, slot)
		ev.reply <- ""
		r.handle(roomEv{kind: 1, slot: slot, c: ev.c}, now)
	case 4: // a quick-match room with both players already in
		r.info(now)
		r.maybeCountdown(now)
	case 1: // attach (join or reconnect)
		p := r.p[ev.slot]
		if p.c != nil && p.c != ev.c {
			p.c.kill() // an older connection of the same player
		}
		p.c, p.bg, p.lastMsg, p.left = ev.c, false, now, false
		r.info(now)
		if r.state == "match" && r.paused && r.waitS == ev.slot {
			r.resume()
		}
		if r.state == "match" && r.mini != nil {
			r.send(ev.slot, msg{"t": "start", "arena": r.arena, "you": ev.slot, "mode": r.mode, "resume": true})
			r.mini.Resume(ev.slot)
		} else if r.state == "match" && r.coop {
			r.send(ev.slot, msg{"t": "start", "arena": r.arena, "you": ev.slot, "coop": true, "resume": true})
		} else if r.state == "match" { // tell the returning player where things stand
			r.send(ev.slot, msg{"t": "start", "arena": r.arena, "you": ev.slot, "resume": true})
			r.send(ev.slot, msg{"t": "round", "n": r.ref.round, "wins": r.ref.wins, "hp": r.ref.hp, "sup": r.ref.sup})
			if r.ref.phase == "fight" {
				r.send(ev.slot, msg{"t": "go", "left": r.ref.left})
			}
		}
		r.maybeCountdown(now)
	case 2: // detach
		p := r.p[ev.slot]
		if p != nil && p.c == ev.c {
			p.c = nil
			p.offSince = now
			if r.state == "lobby" || r.state == "countdown" {
				if r.state == "countdown" {
					r.state = "lobby"
				}
				r.info(now)
			}
		}
	case 0:
		r.onMsg(ev.slot, ev.m, now)
	}
}

func (r *Room) onMsg(s int, m inMsg, now time.Time) {
	p := r.p[s]
	if p == nil {
		return
	}
	p.lastMsg = now
	if r.mini != nil && r.state == "match" && !r.paused && r.mini.OnMsg(s, m) {
		return
	}
	switch m.T {
	case "c":
		if r.coop && r.state == "match" && len(m.D) > 0 && len(m.D) < 3000 {
			r.send(1-s, msg{"t": "c", "d": m.D})
		}
	case "s":
		if r.ref != nil && r.state == "match" && !r.paused && r.ref.State(s, m) {
			r.send(1-s, msg{"t": "o", "x": round1(m.X), "y": round1(m.Y), "vx": round1(m.VX), "a": clampInt(m.A, 0, 7), "f": sign(m.F), "l": clampInt(m.L, 0, 1), "n": clampInt(m.N, 0, 99)})
		}
	case "hit":
		if r.ref != nil && r.state == "match" && !r.paused {
			r.ref.Hit(s, m.K)
		}
	case "sup":
		if r.ref != nil && r.state == "match" && !r.paused {
			r.ref.Super(s, m)
		}
	case "bg":
		p.bg = true
	case "fg":
		p.bg = false
	case "hero":
		if r.state == "lobby" && !p.ready && validHero(m.Hero) {
			p.hero, p.pre = m.Hero, r.hub.skin(p.id, m.Hero, m.Pre)
			r.info(now)
		}
	case "ready":
		if r.state == "lobby" || (r.state == "countdown" && !m.On) {
			p.ready = m.On
			if !m.On && r.state == "countdown" {
				r.state = "lobby"
			}
			r.info(now)
			r.maybeCountdown(now)
		}
	case "rematch":
		if r.state == "end" && !p.rematch {
			p.rematch = true
			r.broadcast(msg{"t": "rematch", "s": s})
			o := r.p[1-s]
			if o != nil && o.rematch && o.c != nil && !o.left {
				r.p[0].rematch, r.p[1].rematch = false, false
				r.p[0].ready, r.p[1].ready = true, true
				r.state = "lobby"
				r.maybeCountdown(now)
			}
		}
	case "leave":
		r.leave(s, now)
	}
}

func (r *Room) leave(s int, now time.Time) {
	p := r.p[s]
	if p == nil || p.left {
		return
	}
	switch r.state {
	case "match":
		p.left = true
		if r.coop {
			r.send(1-s, msg{"t": "gone", "s": s})
			r.state, r.start = "end", now
			return
		}
		r.forfeit(s)
	case "lobby", "countdown":
		if s == 1 && !r.quick { // a friend leaves: the host keeps the room
			if p.c != nil {
				p.c.setRoom(nil, 0)
			}
			r.p[1] = nil
			r.state = "lobby"
			r.info(now)
			return
		}
		p.left = true
		r.send(1-s, msg{"t": "gone", "s": s})
		r.state = "closed"
	default:
		p.left = true
		r.send(1-s, msg{"t": "gone", "s": s})
	}
}

func (r *Room) maybeCountdown(now time.Time) {
	if r.state != "lobby" || r.p[0] == nil || r.p[1] == nil {
		return
	}
	for _, p := range r.p {
		if !p.ready || !p.online(now, false) {
			return
		}
	}
	r.state, r.cd, r.cdSent = "countdown", countdownMS, 4
	r.info(now)
}

func (r *Room) startMatch(now time.Time) {
	r.state, r.paused, r.start = "match", false, now
	for _, p := range r.p {
		p.lastMsg, p.rematch = now, false
	}
	if r.coop {
		for s := 0; s < 2; s++ {
			r.send(s, msg{"t": "start", "arena": r.arena, "you": s, "coop": true})
		}
		return
	}
	if ctor := r.hub.games[r.mode]; ctor != nil {
		r.mini = ctor(r.arena, [2]string{r.p[0].hero, r.p[1].hero}, now.UnixNano(), r.emitRef)
		for s := 0; s < 2; s++ {
			r.send(s, msg{"t": "start", "arena": r.arena, "you": s, "mode": r.mode})
		}
		r.mini.Start()
		return
	}
	r.ref = NewReferee(r.arena, [2]string{r.p[0].hero, r.p[1].hero}, now.UnixNano(), r.emitRef)
	for s := 0; s < 2; s++ {
		r.send(s, msg{"t": "start", "arena": r.arena, "you": s})
	}
	r.ref.Start()
}

func (r *Room) emitRef(to int, m msg) {
	if m["t"] == "end" {
		r.onEnd(m)
		return
	}
	if to < 0 {
		r.broadcast(m)
	} else {
		r.send(to, m)
	}
}

func (r *Room) onEnd(m msg) {
	r.state = "end"
	r.paused = false
	w, _ := m["w"].(int)
	now := r.hub.now()
	for s := 0; s < 2; s++ {
		p := r.p[s]
		win := s == w
		rew := msg{"dia": 0, "capped": false}
		if !p.left && r.hub.store != nil && r.p[0].id != r.p[1].id {
			want := rewardLoss
			if win {
				want = rewardWin
			}
			got, wins, err := r.result(p.id, win, want, now)
			if err != nil {
				log.Printf("arena reward: %v", err)
			}
			rew = msg{"dia": got, "capped": got < want, "wins": wins}
		}
		out := msg{}
		for k, v := range m {
			out[k] = v
		}
		out["reward"] = rew
		r.send(s, out)
	}
}

func (r *Room) result(user int64, win bool, want int, now time.Time) (int, int, error) {
	if r.mini != nil {
		return r.hub.store.MiniResult(r.mode, user, win, want, now)
	}
	return r.hub.store.ArenaResult(user, win, want, now)
}

func (r *Room) forfeit(s int) {
	if r.mini != nil {
		r.mini.Forfeit(s)
		return
	}
	r.ref.Forfeit(s)
}

func (r *Room) pause(s int, now time.Time) {
	r.paused, r.waitS, r.waitT = true, s, now
	r.send(1-s, msg{"t": "wait", "s": s, "left": int(reconnectWait.Seconds())})
}

func (r *Room) resume() {
	r.paused = false
	r.broadcast(msg{"t": "resume"})
}

func (r *Room) step(now time.Time) {
	dt := now.Sub(r.last).Milliseconds()
	if dt <= 0 {
		return
	}
	if dt > 200 {
		dt = 200
	}
	r.last = now
	switch r.state {
	case "lobby":
		if now.Sub(r.created) > lobbyTTL || (r.p[0] != nil && r.p[0].c == nil && !r.p[0].offSince.IsZero() && now.Sub(r.p[0].offSince) > 2*time.Minute) {
			r.broadcast(msg{"t": "gone", "s": 0})
			r.state = "closed"
		}
	case "countdown":
		r.cd -= dt
		if n := (r.cd + 999) / 1000; n < r.cdSent && n > 0 {
			r.cdSent = n
			r.broadcast(msg{"t": "count", "n": n})
		}
		if r.cd <= 0 {
			r.startMatch(now)
		}
	case "match":
		if r.paused {
			if r.p[r.waitS].online(now, true) {
				r.resume()
			} else if now.Sub(r.waitT) > reconnectWait {
				r.p[r.waitS].left = true
				if r.coop {
					r.send(1-r.waitS, msg{"t": "gone", "s": r.waitS})
					r.state = "end"
				} else {
					r.forfeit(r.waitS)
				}
			}
			return
		}
		for s := 0; s < 2; s++ {
			if !r.p[s].online(now, true) {
				r.pause(s, now)
				return
			}
		}
		if r.mini != nil {
			r.mini.Tick(dt)
		} else if r.ref != nil {
			r.ref.Tick(dt)
		}
	case "end":
		on := 0
		for _, p := range r.p {
			if p.c != nil && !p.left {
				on++
			}
		}
		if on == 0 {
			if r.emptyAt.IsZero() {
				r.emptyAt = now
			} else if now.Sub(r.emptyAt) > 30*time.Second {
				r.state = "closed"
			}
		} else {
			r.emptyAt = time.Time{}
		}
		if now.Sub(r.start) > 30*time.Minute {
			r.state = "closed"
		}
	}
}

// ---------------- hub: rooms and the quick-match queue ----------------

type quickReq struct {
	c     *arClient
	since time.Time
}

type Hub struct {
	mu    sync.Mutex
	rooms map[string]*Room
	queue []*quickReq
	store *Store
	now   func() time.Time
	games map[string]miniCtor
	owns  func(user int64, pre string) bool
}

func NewHub(st *Store, now func() time.Time, owns func(user int64, pre string) bool) *Hub {
	return &Hub{rooms: map[string]*Room{}, store: st, now: now, games: miniGames, owns: owns}
}

// skin is what the other player sees: the skin when it belongs to the hero and the user owns it, else the plain hero.
// The wardrobe locks skins only in the game, so a changed client can send any skin name.
func (h *Hub) skin(user int64, hero, pre string) string {
	if strings.HasPrefix(pre, hero+"_") && h.owns(user, pre) {
		return pre
	}
	return hero
}

func (h *Hub) remove(r *Room) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.rooms[r.id] == r {
		delete(h.rooms, r.id)
	}
}

func (h *Hub) newRoomLocked(arena int, quick bool) *Room {
	if len(h.rooms) >= maxRooms {
		return nil
	}
	id := newRoomID()
	for h.rooms[id] != nil {
		id = newRoomID()
	}
	r := &Room{id: id, arena: arena, quick: quick, hub: h, in: make(chan roomEv, 256), state: "lobby", created: h.now()}
	h.rooms[id] = r
	return r
}

// CreateRoom makes an invite room with the host in slot 0 (not connected yet).
func (h *Hub) CreateRoom(u TgUser, arena int, hero, pre, mode string) *Room {
	h.mu.Lock()
	r := h.newRoomLocked(arena, false)
	h.mu.Unlock()
	if r == nil {
		return nil
	}
	r.mode, r.coop = mode, mode == "coop"
	r.p[0] = &arPlayer{id: u.ID, name: displayName(u), hero: hero, pre: h.skin(u.ID, hero, pre)}
	r.owner = u.ID
	go r.run()
	return r
}

// RoomInfo: arena, owner and mode of a friend room still open (0, 0, "" if none)
func (h *Hub) RoomInfo(id string) (int, int64, string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	r := h.rooms[id]
	if r == nil || r.quick {
		return 0, 0, ""
	}
	return r.arena, r.owner, r.mode
}

func (h *Hub) Room(id string) *Room {
	h.mu.Lock()
	defer h.mu.Unlock()
	return h.rooms[id]
}

// Join attaches a connection to a room: the host or a returning player gets their own slot,
// a new player takes the free slot 1 of an invite room. ok=false: "nf" (no such room) or "full".
func (h *Hub) Join(id string, c *arClient, hero, pre string) (string, bool) {
	h.mu.Lock()
	r := h.rooms[id]
	h.mu.Unlock()
	if r == nil {
		return "nf", false
	}
	// the slot is decided inside the room goroutine to avoid races
	res := make(chan string, 1)
	select {
	case r.in <- roomEv{kind: 3, c: c, m: inMsg{Hero: hero, Pre: pre}, reply: res}:
	case <-time.After(2 * time.Second):
		return "busy", false
	}
	select {
	case e := <-res:
		return e, e == ""
	case <-time.After(2 * time.Second):
		return "busy", false
	}
}

// Enqueue puts a player into the quick-match queue or pairs them with the one waiting.
func (h *Hub) Enqueue(c *arClient) {
	h.mu.Lock()
	now := h.now()
	q := h.queue[:0]
	var mate *quickReq
	for _, w := range h.queue {
		if now.Sub(w.since) > quickWaitMax || w.c == c {
			continue
		}
		if mate == nil && w.c.user.ID != c.user.ID && sameQuickGame(w.c, c) {
			mate = w
			continue
		}
		q = append(q, w)
	}
	h.queue = q
	if mate == nil {
		h.queue = append(h.queue, &quickReq{c: c, since: now})
		h.mu.Unlock()
		c.push(msg{"t": "queue"})
		return
	}
	r := h.newRoomLocked(mate.c.quick.arena, true)
	h.mu.Unlock()
	if r == nil {
		c.push(msg{"t": "err", "e": "busy"})
		return
	}
	r.mode, r.coop = c.quick.mode, c.quick.mode == "coop"
	for s, cl := range []*arClient{mate.c, c} {
		r.p[s] = &arPlayer{id: cl.user.ID, name: firstName(cl.user), hero: cl.quick.hero, pre: cl.quick.pre, ready: true, c: cl, lastMsg: now}
		cl.setRoom(r, s)
	}
	if h.store != nil && mate.c.user.ID != c.user.ID {
		h.store.Link(mate.c.user.ID, c.user.ID) // fought together once: friends (in-game invites, friends leaderboard)
	}
	go r.run()
	r.in <- roomEv{kind: 4}
}

// sameQuickGame: a co-op pair plays one campaign level, so both must have picked it; fights and mini-games
// take the first player's arena as a backdrop and pair across arenas.
func sameQuickGame(a, b *arClient) bool {
	return a.quick.mode == b.quick.mode && (a.quick.mode != "coop" || a.quick.arena == b.quick.arena)
}

func (h *Hub) Dequeue(c *arClient) {
	h.mu.Lock()
	defer h.mu.Unlock()
	q := h.queue[:0]
	for _, w := range h.queue {
		if w.c != c {
			q = append(q, w)
		}
	}
	h.queue = q
}
