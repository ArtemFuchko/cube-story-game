package main

import (
	"encoding/json"
	"io"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// In-game invites: the game polls POST /api/presence every few seconds (that marks the player online and
// delivers pending invites); the room owner lists friends (GET /api/friends) and invites one
// (POST /api/arena/invite). A friend who is not in the game gets a bot message with the room link instead.

const (
	onlineFor = 12 * time.Second
	inviteTTL = 90 * time.Second
)

type Invite struct {
	ID    int64  `json:"id"`
	From  int64  `json:"from"`
	Name  string `json:"name"`
	Room  string `json:"room"`
	Arena int    `json:"arena"`
	Coop  bool   `json:"coop,omitempty"`
	Mode  string `json:"mode,omitempty"` // a mini-game room: foot | tennis
	Type  string `json:"type,omitempty"` // "" arena/coop room invite | ask (wants to join your level) | call (come to my level) | go (accepted: join this room) | no (declined)
	Lvl   int    `json:"lvl,omitempty"`
	At    int64  `json:"at"`
}

type Presence struct {
	mu      sync.Mutex
	seen    map[int64]time.Time
	where   map[int64]Status
	invites map[int64][]Invite
	seq     int64
	asks    map[[2]int64][]time.Time // ask/call times per (from, to), for the anti-spam limit
}

// Status: what the player is doing now (sent with every ping)
type Status struct {
	W    string `json:"w"`    // menu | level | arena
	Lvl  int    `json:"lvl"`  // campaign level when W == level
	Busy bool   `json:"busy"` // already playing with someone
}

func NewPresence() *Presence {
	return &Presence{seen: map[int64]time.Time{}, where: map[int64]Status{}, invites: map[int64][]Invite{}, asks: map[[2]int64][]time.Time{}}
}

// AskAllowed: at most 3 asks/calls from one player to the same friend per 15 s (the game shows a pause after the 3rd)
func (p *Presence) AskAllowed(from, to int64, now time.Time) bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	k := [2]int64{from, to}
	l := p.asks[k][:0]
	for _, t := range p.asks[k] {
		if now.Sub(t) < 15*time.Second {
			l = append(l, t)
		}
	}
	if len(l) >= 3 {
		p.asks[k] = l
		return false
	}
	p.asks[k] = append(l, now)
	if len(p.asks) > 20000 {
		p.asks = map[[2]int64][]time.Time{}
	}
	return true
}

func (p *Presence) StatusOf(id int64) Status {
	p.mu.Lock()
	defer p.mu.Unlock()
	return p.where[id]
}

func (p *Presence) Online(id int64, now time.Time) bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	t, ok := p.seen[id]
	return ok && now.Sub(t) < onlineFor
}

// Ping marks the player online and returns (and clears) their fresh invites.
func (p *Presence) Ping(id int64, st Status, now time.Time) []Invite {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.seen[id] = now
	p.where[id] = st
	var out []Invite
	for _, iv := range p.invites[id] {
		if now.Sub(time.UnixMilli(iv.At)) < inviteTTL {
			out = append(out, iv)
		}
	}
	delete(p.invites, id)
	// housekeeping: forget players silent for a long time
	if len(p.seen) > 5000 {
		for k, t := range p.seen {
			if now.Sub(t) > time.Hour {
				delete(p.seen, k)
				delete(p.where, k)
			}
		}
	}
	return out
}

// Add queues an invite; one pending invite per sender is kept (a newer one replaces it).
func (p *Presence) Add(to int64, iv Invite) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.seq++
	iv.ID = p.seq
	l := p.invites[to][:0]
	for _, x := range p.invites[to] {
		if x.From != iv.From || x.Type != iv.Type {
			l = append(l, x)
		}
	}
	p.invites[to] = append(l, iv)
}

func (s *Server) handlePresence(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var st Status
	_ = json.NewDecoder(io.LimitReader(r.Body, 256)).Decode(&st)
	if st.W != "level" && st.W != "arena" {
		st.W = "menu"
	}
	if st.Lvl < 0 || st.Lvl > maxLevel {
		st.Lvl = 0
	}
	inv := s.presence.Ping(d.User.ID, st, s.now())
	if inv == nil {
		inv = []Invite{}
	}
	writeJSON(w, 200, map[string]any{"invites": inv})
}

type friendOut struct {
	ID     int64  `json:"id"`
	Name   string `json:"name"`
	Online bool   `json:"online"`
	W      string `json:"w,omitempty"`
	Lvl    int    `json:"lvl,omitempty"`
	Busy   bool   `json:"busy,omitempty"`
}

func (s *Server) handleFriends(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	now := s.now()
	s.store.mu.Lock()
	var out []friendOut
	for f := range s.store.db.Friends[key(d.User.ID)] {
		id, _ := strconv.ParseInt(f, 10, 64)
		name := "Друг"
		if p := s.store.db.Players[f]; p != nil {
			name = displayName(p.TgUser)
		}
		out = append(out, friendOut{ID: id, Name: name})
	}
	s.store.mu.Unlock()
	for i := range out {
		out[i].Online = s.presence.Online(out[i].ID, now)
		if out[i].Online {
			st := s.presence.StatusOf(out[i].ID)
			out[i].W, out[i].Lvl, out[i].Busy = st.W, st.Lvl, st.Busy
		}
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Online != out[j].Online {
			return out[i].Online
		}
		return out[i].Name < out[j].Name
	})
	if out == nil {
		out = []friendOut{}
	}
	writeJSON(w, 200, map[string]any{"friends": out, "code": friendCode(d.User.ID)})
}

type inviteReq struct {
	To   int64  `json:"to"`
	Room string `json:"room"`
}

func (s *Server) handleArenaInvite(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q inviteReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 512)).Decode(&q); err != nil || q.To == 0 || q.Room == "" {
		writeJSON(w, 400, map[string]string{"error": "bad request"})
		return
	}
	s.store.mu.Lock()
	friend := s.store.db.Friends[key(d.User.ID)][key(q.To)]
	s.store.mu.Unlock()
	if !friend {
		writeJSON(w, 403, map[string]string{"error": "not friends"})
		return
	}
	arena, owner, mode := s.hub.RoomInfo(q.Room)
	if owner != d.User.ID {
		writeJSON(w, 404, map[string]string{"error": "no room"})
		return
	}
	now := s.now()
	name := displayName(d.User)
	if !s.presence.Online(q.To, now) {
		writeJSON(w, 409, map[string]string{"error": "offline"})
		return
	}
	s.presence.Add(q.To, Invite{From: d.User.ID, Name: name, Room: q.Room, Arena: arena, Coop: mode == "coop", Mode: mode, At: now.UnixMilli()})
	writeJSON(w, 200, map[string]any{"sent": "game"})
}

// ---------------- joining a friend's level (drop-in co-op) and friend codes ----------------

type joinReq struct {
	To   int64  `json:"to"`
	Type string `json:"type"` // ask | call | go | no
	Room string `json:"room"`
	Lvl  int    `json:"lvl"`
}

// POST /api/join: ask: «can I join your level?»; call: «come to my level» (room already made by the caller);
// go: the answer to ask with the room to join; no: declined. Friends only, both in the game.
func (s *Server) handleJoin(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q joinReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 512)).Decode(&q); err != nil || q.To == 0 || q.To == d.User.ID {
		writeJSON(w, 400, map[string]string{"error": "bad request"})
		return
	}
	switch q.Type {
	case "ask", "no":
	case "call", "go":
		arena, owner, mode := s.hub.RoomInfo(q.Room)
		if owner != d.User.ID || mode != "coop" {
			writeJSON(w, 404, map[string]string{"error": "no room"})
			return
		}
		q.Lvl = arena
	default:
		writeJSON(w, 400, map[string]string{"error": "bad type"})
		return
	}
	s.store.mu.Lock()
	friend := s.store.db.Friends[key(d.User.ID)][key(q.To)]
	s.store.mu.Unlock()
	if !friend {
		writeJSON(w, 403, map[string]string{"error": "not friends"})
		return
	}
	now := s.now()
	if !s.presence.Online(q.To, now) {
		writeJSON(w, 409, map[string]string{"error": "offline"})
		return
	}
	if q.Type == "ask" {
		st := s.presence.StatusOf(q.To)
		if st.W != "level" || st.Busy {
			writeJSON(w, 409, map[string]string{"error": "busy"})
			return
		}
		q.Lvl = st.Lvl
	}
	if (q.Type == "ask" || q.Type == "call") && !s.presence.AskAllowed(d.User.ID, q.To, now) {
		writeJSON(w, 429, map[string]string{"error": "too many"})
		return
	}
	if q.Lvl < 0 || q.Lvl > maxLevel {
		q.Lvl = 0
	}
	s.presence.Add(q.To, Invite{From: d.User.ID, Name: displayName(d.User), Type: q.Type, Room: q.Room, Lvl: q.Lvl, Coop: true, At: now.UnixMilli()})
	// at: server time of this request, so the asker can tell a late «no» to an older ask from the answer to this one
	writeJSON(w, 200, map[string]any{"ok": true, "at": now.UnixMilli()})
}

// friendCode: a short code a kid can tell a classmate («мій код K7M2QX»); stable per player
func friendCode(id int64) string {
	const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
	x := uint64(id)*2654435761 + 0x9E3779B97F4A7C15
	b := make([]byte, 6)
	for i := range b {
		b[i] = abc[x%uint64(len(abc))]
		x /= uint64(len(abc))
	}
	return string(b)
}

type addFriendReq struct {
	Code string `json:"code"`
}

// POST /api/friends/add {code}: becomes friends with the player who has this code
func (s *Server) handleAddFriend(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q addFriendReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 256)).Decode(&q); err != nil {
		writeJSON(w, 400, map[string]string{"error": "bad request"})
		return
	}
	code := strings.ToUpper(strings.TrimSpace(q.Code))
	if !s.codeGuard.allow(d.User.ID, s.now()) {
		writeJSON(w, 429, map[string]string{"error": "slow down"})
		return
	}
	var found int64
	var name string
	s.store.mu.Lock()
	for k, p := range s.store.db.Players {
		id, _ := strconv.ParseInt(k, 10, 64)
		if id != d.User.ID && friendCode(id) == code {
			found, name = id, displayName(p.TgUser)
			break
		}
	}
	s.store.mu.Unlock()
	if found == 0 {
		writeJSON(w, 404, map[string]string{"error": "no such code"})
		return
	}
	s.store.Link(d.User.ID, found)
	writeJSON(w, 200, map[string]any{"ok": true, "name": name})
}

// codeGuard: at most 10 code tries per minute per player (codes must not be guessable by brute force)
type codeGuard struct {
	mu sync.Mutex
	t  map[int64][]time.Time
}

func (g *codeGuard) allow(id int64, now time.Time) bool {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.t == nil {
		g.t = map[int64][]time.Time{}
	}
	l := g.t[id][:0]
	for _, x := range g.t[id] {
		if now.Sub(x) < time.Minute {
			l = append(l, x)
		}
	}
	if len(l) >= 10 {
		g.t[id] = l
		return false
	}
	g.t[id] = append(l, now)
	return true
}

// ---------------- adding friends from the list of players online ----------------
// A friend request shows the other kid «Сава хоче дружити: Так / Ні»; only an accepted request links them.

func (p *Presence) OnlineIDs(now time.Time) []int64 {
	p.mu.Lock()
	defer p.mu.Unlock()
	var out []int64
	for id, t := range p.seen {
		if now.Sub(t) < onlineFor {
			out = append(out, id)
		}
	}
	return out
}

type friendReqs struct {
	mu sync.Mutex
	m  map[[2]int64]time.Time // {from, to} -> when
}

func (f *friendReqs) put(from, to int64, now time.Time) {
	f.mu.Lock()
	defer f.mu.Unlock()
	if f.m == nil {
		f.m = map[[2]int64]time.Time{}
	}
	f.m[[2]int64{from, to}] = now
}

// take: is there a fresh request from `from` to `to` (consumed)
func (f *friendReqs) take(from, to int64, now time.Time) bool {
	f.mu.Lock()
	defer f.mu.Unlock()
	k := [2]int64{from, to}
	t, ok := f.m[k]
	delete(f.m, k)
	return ok && now.Sub(t) < 5*time.Minute
}

// GET /api/players: players online now who are not my friends yet (first names only, max 30)
func (s *Server) handlePlayersOnline(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	now := s.now()
	ids := s.presence.OnlineIDs(now)
	sort.Slice(ids, func(i, j int) bool { return ids[i] < ids[j] })
	out := []friendOut{}
	s.store.mu.Lock()
	mine := s.store.db.Friends[key(d.User.ID)]
	for _, id := range ids {
		if id == d.User.ID || mine[key(id)] {
			continue
		}
		name := "Гравець"
		if p := s.store.db.Players[key(id)]; p != nil {
			name = firstName(p.TgUser)
		}
		out = append(out, friendOut{ID: id, Name: name, Online: true})
		if len(out) >= 30 {
			break
		}
	}
	s.store.mu.Unlock()
	for i := range out {
		st := s.presence.StatusOf(out[i].ID)
		out[i].W, out[i].Lvl, out[i].Busy = st.W, st.Lvl, st.Busy
	}
	writeJSON(w, 200, map[string]any{"players": out})
}

type toReq struct {
	To int64 `json:"to"`
}

// POST /api/friends/request {to}: «хоче з тобою дружити»
func (s *Server) handleFriendRequest(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q toReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 256)).Decode(&q); err != nil || q.To == 0 || q.To == d.User.ID {
		writeJSON(w, 400, map[string]string{"error": "bad request"})
		return
	}
	now := s.now()
	if !s.codeGuard.allow(d.User.ID, now) {
		writeJSON(w, 429, map[string]string{"error": "slow down"})
		return
	}
	if !s.presence.Online(q.To, now) {
		writeJSON(w, 409, map[string]string{"error": "offline"})
		return
	}
	s.friendReqs.put(d.User.ID, q.To, now)
	s.presence.Add(q.To, Invite{From: d.User.ID, Name: firstName(d.User), Type: "friend", At: now.UnixMilli()})
	writeJSON(w, 200, map[string]any{"ok": true})
}

// POST /api/friends/accept {to}: accept the request that `to` sent me
func (s *Server) handleFriendAccept(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q toReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 256)).Decode(&q); err != nil || q.To == 0 {
		writeJSON(w, 400, map[string]string{"error": "bad request"})
		return
	}
	now := s.now()
	if !s.friendReqs.take(q.To, d.User.ID, now) {
		writeJSON(w, 404, map[string]string{"error": "no request"})
		return
	}
	s.store.Link(d.User.ID, q.To)
	s.presence.Add(q.To, Invite{From: d.User.ID, Name: firstName(d.User), Type: "friendok", At: now.UnixMilli()})
	writeJSON(w, 200, map[string]any{"ok": true})
}
