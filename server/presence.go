package main

import (
	"encoding/json"
	"fmt"
	"html"
	"io"
	"net/http"
	"sort"
	"strconv"
	"sync"
	"time"
)

// In-game invites: the game polls POST /api/presence every few seconds (that marks the player online and
// delivers pending invites); the room owner lists friends (GET /api/friends) and invites one
// (POST /api/arena/invite). A friend who is not in the game gets a bot message with the room link instead.

const (
	onlineFor = 20 * time.Second
	inviteTTL = 90 * time.Second
)

type Invite struct {
	ID    int64  `json:"id"`
	From  int64  `json:"from"`
	Name  string `json:"name"`
	Room  string `json:"room"`
	Arena int    `json:"arena"`
	Coop  bool   `json:"coop,omitempty"`
	At    int64  `json:"at"`
}

type Presence struct {
	mu      sync.Mutex
	seen    map[int64]time.Time
	invites map[int64][]Invite
	seq     int64
}

func NewPresence() *Presence {
	return &Presence{seen: map[int64]time.Time{}, invites: map[int64][]Invite{}}
}

func (p *Presence) Online(id int64, now time.Time) bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	t, ok := p.seen[id]
	return ok && now.Sub(t) < onlineFor
}

// Ping marks the player online and returns (and clears) their fresh invites.
func (p *Presence) Ping(id int64, now time.Time) []Invite {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.seen[id] = now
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
		if x.From != iv.From {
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
	inv := s.presence.Ping(d.User.ID, s.now())
	if inv == nil {
		inv = []Invite{}
	}
	writeJSON(w, 200, map[string]any{"invites": inv})
}

type friendOut struct {
	ID     int64  `json:"id"`
	Name   string `json:"name"`
	Online bool   `json:"online"`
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
	writeJSON(w, 200, map[string]any{"friends": out})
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
	arena, owner, coop := s.hub.RoomInfo(q.Room)
	if owner != d.User.ID {
		writeJSON(w, 404, map[string]string{"error": "no room"})
		return
	}
	now := s.now()
	name := displayName(d.User)
	if s.presence.Online(q.To, now) {
		s.presence.Add(q.To, Invite{From: d.User.ID, Name: name, Room: q.Room, Arena: arena, Coop: coop, At: now.UnixMilli()})
		writeJSON(w, 200, map[string]any{"sent": "game"})
		return
	}
	// not in the game: a bot message with the room link (works if the friend has started the bot)
	link := fmt.Sprintf("%s?startapp=arena_%s", gameLink, q.Room)
	text := fmt.Sprintf("⚔️ <b>%s</b> кличе тебе на бій на Арені!", html.EscapeString(name))
	if coop {
		text = fmt.Sprintf("🤝 <b>%s</b> кличе тебе пройти рівень разом!", html.EscapeString(name))
	}
	s.send(q.To, text,
		map[string]any{"inline_keyboard": [][]map[string]string{{{"text": "Зайти в кімнату", "url": link}}}})
	writeJSON(w, 200, map[string]any{"sent": "bot"})
}
