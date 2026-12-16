package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"net/url"
	"time"

	"github.com/coder/websocket"
)

type roomReq struct {
	Arena int    `json:"arena"`
	Hero  string `json:"hero"`
	Pre   string `json:"pre"`
	Mode  string `json:"mode"`
}

// POST /api/arena/room: an invite room; the owner invites online friends to it in the game (POST /api/arena/invite).
func (s *Server) handleArenaRoom(w http.ResponseWriter, r *http.Request) {
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	var q roomReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 1024)).Decode(&q); err != nil || !validMode(s.hub.games, q.Mode) || !validArena(q.Arena, q.Mode == "coop") || !validHero(q.Hero) {
		writeJSON(w, 400, map[string]string{"error": "bad request"})
		return
	}
	room := s.hub.CreateRoom(d.User, q.Arena, q.Hero, q.Pre, q.Mode)
	if room == nil {
		writeJSON(w, 503, map[string]string{"error": "busy"})
		return
	}
	writeJSON(w, 200, map[string]any{"room": room.id})
}

// GET /api/arena/ws: the match connection. The first message must be
// {"t":"auth","init":"<initData>", "room":"ABC123"} or {"t":"auth","init":..., "quick":true, "arena":1, "hero":"sava"}.
func (s *Server) handleArenaWS(w http.ResponseWriter, r *http.Request) {
	opts := &websocket.AcceptOptions{CompressionMode: websocket.CompressionDisabled}
	if s.cfg.AllowedOrigin == "*" {
		opts.InsecureSkipVerify = true
	} else if u, err := url.Parse(s.cfg.AllowedOrigin); err == nil && u.Host != "" {
		opts.OriginPatterns = []string{u.Host}
	}
	conn, err := websocket.Accept(w, r, opts)
	if err != nil {
		return
	}
	conn.SetReadLimit(4096)
	ctx, cancel := context.WithCancel(r.Context())
	defer cancel()

	// 1) auth: initData in the first message (never in the URL)
	actx, acancel := context.WithTimeout(ctx, 10*time.Second)
	_, b, err := conn.Read(actx)
	acancel()
	if err != nil {
		conn.Close(websocket.StatusPolicyViolation, "auth timeout")
		return
	}
	var first inMsg
	if json.Unmarshal(b, &first) != nil || first.T != "auth" {
		conn.Close(websocket.StatusPolicyViolation, "auth expected")
		return
	}
	d, err := ValidateInitData(first.Init, s.cfg.BotToken, s.cfg.MaxAge, s.now())
	if err != nil {
		_ = conn.Write(ctx, websocket.MessageText, mustJSON(msg{"t": "err", "e": "auth"}))
		conn.Close(websocket.StatusPolicyViolation, "bad initData")
		return
	}
	if err := s.store.Touch(d, s.now()); err != nil {
		log.Printf("store touch: %v", err)
	}
	if first.Quick && !validMode(s.hub.games, first.Mode) {
		_ = conn.Write(ctx, websocket.MessageText, mustJSON(msg{"t": "err", "e": "mode"})) // best-effort: the connection closes anyway
		conn.Close(websocket.StatusPolicyViolation, "bad mode")
		return
	}
	c := &arClient{user: d.User, send: make(chan []byte, 128), conn: conn}

	// 2) writer
	go func() {
		defer cancel()
		for b := range c.send {
			wctx, wc := context.WithTimeout(ctx, 5*time.Second)
			err := conn.Write(wctx, websocket.MessageText, b)
			wc()
			if err != nil {
				return
			}
		}
		conn.Close(websocket.StatusNormalClosure, "")
	}()
	defer c.kill()

	// 3) join a room or the quick-match queue
	hero := first.Hero
	if !validHero(hero) {
		hero = "sava"
	}
	if first.Quick {
		arena := first.Arena
		if !validArena(arena, first.Mode == "coop") {
			arena = 1
		}
		c.quick.arena, c.quick.hero, c.quick.pre, c.quick.mode = arena, hero, s.hub.skin(c.user.ID, hero, first.Pre), first.Mode
		s.hub.Enqueue(c)
		defer s.hub.Dequeue(c)
	} else {
		if !roomIDRe.MatchString(first.Room) {
			c.push(msg{"t": "err", "e": "nf"})
			return
		}
		if e, ok := s.hub.Join(first.Room, c, hero, first.Pre); !ok {
			c.push(msg{"t": "err", "e": e})
			time.Sleep(200 * time.Millisecond)
			return
		}
	}

	// 4) reader: rate-limited, validated, forwarded to the room goroutine
	strikes := 0
	for {
		_, b, err := conn.Read(ctx)
		if err != nil {
			break
		}
		now := s.now()
		if !c.allow(now) {
			if strikes++; strikes > 200 {
				break
			}
			continue
		}
		var m inMsg
		if json.Unmarshal(b, &m) != nil {
			continue
		}
		if m.T == "p" { // ping: answered right away
			c.push(msg{"t": "P", "c": m.C})
			continue
		}
		room, slot := c.getRoom()
		if room == nil {
			if m.T == "leave" {
				break
			}
			continue
		}
		select {
		case room.in <- roomEv{kind: 0, slot: slot, c: c, m: m}:
		case <-time.After(time.Second):
		}
		if m.T == "leave" {
			break
		}
	}
	if room, slot := c.getRoom(); room != nil {
		select {
		case room.in <- roomEv{kind: 2, slot: slot, c: c}:
		case <-time.After(time.Second):
		}
	}
	if err := ctx.Err(); err != nil && !errors.Is(err, context.Canceled) {
		log.Printf("arena ws: %v", err)
	}
}
