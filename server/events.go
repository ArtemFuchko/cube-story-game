package main

import (
	"bufio"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sync"
	"time"
)

// Game analytics: the client sends small events, the server appends them (with the
// verified Telegram user id and server time) to a JSON-lines file. /stats reads it back.

type Event struct {
	At       time.Time `json:"at"`
	User     int64     `json:"user"`
	Type     string    `json:"type"`               // session_start | level_start | level_end | snap
	SID      string    `json:"sid"`                // random per app launch
	AID      int       `json:"aid,omitempty"`      // attempt number inside the session
	Level    int       `json:"level,omitempty"`    //
	Hero     string    `json:"hero,omitempty"`     //
	Result   string    `json:"result,omitempty"`   // level_end: win | quit
	MS       int64     `json:"ms,omitempty"`       // time spent in the current attempt
	Progress int       `json:"progress,omitempty"` // 0..100, how far through the level
	Deaths   int       `json:"deaths,omitempty"`   // lost all hearts
	SMS      int64     `json:"sms,omitempty"`      // active session time so far
	Mode     string    `json:"mode,omitempty"`     // match_*: bot | friend | quick; level_*: "" | coop
	Plat     string    `json:"plat,omitempty"`     // session_start: Telegram platform (ios, android, tdesktop, web, ...)
	Lang     string    `json:"lang,omitempty"`     // session_start: game language (uk, en, it)
	Rounds   int       `json:"rounds,omitempty"`   // match_end: rounds played
}

type EventLog struct {
	mu   sync.Mutex
	path string
}

func (l *EventLog) Append(evs []Event) error {
	if l.path == "" || len(evs) == 0 {
		return nil
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	if err := os.MkdirAll(filepath.Dir(l.path), 0o755); err != nil {
		return err
	}
	f, err := os.OpenFile(l.path, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer f.Close()
	w := bufio.NewWriter(f)
	enc := json.NewEncoder(w)
	for _, e := range evs {
		if err := enc.Encode(e); err != nil {
			return err
		}
	}
	return w.Flush()
}

func (l *EventLog) ReadAll() ([]Event, error) {
	l.mu.Lock()
	defer l.mu.Unlock()
	f, err := os.Open(l.path)
	if os.IsNotExist(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	var out []Event
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 64*1024), 1<<20)
	for sc.Scan() {
		var e Event
		if json.Unmarshal(sc.Bytes(), &e) == nil {
			out = append(out, e)
		}
	}
	return out, sc.Err()
}

var (
	sidRe  = regexp.MustCompile(`^[a-z0-9]{6,32}$`)
	heroRe = regexp.MustCompile(`^[a-z_]{0,16}$`)
	platRe = regexp.MustCompile(`^[a-z_]{0,16}$`)
	langRe = regexp.MustCompile(`^[a-z]{0,3}$`)
)

func (e Event) valid() error {
	switch e.Type {
	case "session_start", "level_start", "level_end", "snap":
	case "ctl": // controls switched in the pause menu: result = "buttons" | "stick"
		if e.Result != "buttons" && e.Result != "stick" {
			return errors.New("bad result")
		}
	case "match_start", "match_end": // arena (PvP) matches
		return e.validMatch()
	default:
		return errors.New("bad type")
	}
	switch {
	case !sidRe.MatchString(e.SID):
		return errors.New("bad sid")
	case e.AID < 0 || e.AID > 10000:
		return errors.New("bad aid")
	case e.Level < 0 || e.Level > maxLevel:
		return errors.New("bad level")
	case !heroRe.MatchString(e.Hero):
		return errors.New("bad hero")
	case e.MS < 0 || e.MS > 6*60*60*1000 || e.SMS < 0 || e.SMS > 24*60*60*1000:
		return errors.New("bad time")
	case e.Progress < 0 || e.Progress > 100:
		return errors.New("bad progress")
	case e.Deaths < 0 || e.Deaths > 999:
		return errors.New("bad deaths")
	}
	if e.Type == "level_end" && e.Result != "win" && e.Result != "quit" {
		return errors.New("bad result")
	}
	if e.Type != "level_end" && e.Type != "ctl" && e.Result != "" {
		return errors.New("bad result")
	}
	if (e.Type == "level_start" || e.Type == "level_end") && (e.Level == 0 || e.AID == 0) {
		return errors.New("level and aid required")
	}
	if e.Mode != "" && (e.Mode != "coop" || (e.Type != "level_start" && e.Type != "level_end")) {
		return errors.New("bad mode")
	}
	if (e.Plat != "" || e.Lang != "") && e.Type != "session_start" {
		return errors.New("plat and lang only in session_start")
	}
	if !platRe.MatchString(e.Plat) || !langRe.MatchString(e.Lang) {
		return errors.New("bad plat or lang")
	}
	return nil
}

type eventReq struct {
	Init   string  `json:"init"` // initData in the body: navigator.sendBeacon cannot set headers
	Events []Event `json:"events"`
}

// handleEvent accepts a batch of events. The body is JSON sent as text/plain so the
// browser needs no CORS preflight (sendBeacon cannot do one).
func (s *Server) handleEvent(w http.ResponseWriter, r *http.Request) {
	var q eventReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 16<<10)).Decode(&q); err != nil {
		writeJSON(w, 400, map[string]string{"error": "bad json"})
		return
	}
	if r.Header.Get("X-Init-Data") == "" && q.Init != "" {
		r.Header.Set("X-Init-Data", q.Init)
	}
	d, ok := s.auth(w, r)
	if !ok {
		return
	}
	if len(q.Events) == 0 || len(q.Events) > 30 {
		writeJSON(w, 400, map[string]string{"error": "bad batch"})
		return
	}
	now := s.now().UTC()
	evs := make([]Event, 0, len(q.Events))
	for _, e := range q.Events {
		if err := e.valid(); err != nil {
			continue // drop junk, keep the rest
		}
		e.At, e.User = now, d.User.ID
		evs = append(evs, e)
	}
	if err := s.events.Append(evs); err != nil {
		log.Printf("events append: %v", err)
		writeJSON(w, 500, map[string]string{"error": "store"})
		return
	}
	writeJSON(w, 200, map[string]any{"saved": len(evs)})
}

func (e Event) validMatch() error {
	switch {
	case !sidRe.MatchString(e.SID):
		return errors.New("bad sid")
	case e.AID <= 0 || e.AID > 10000:
		return errors.New("bad aid")
	case e.Level < 1 || e.Level > maxLevel:
		return errors.New("bad level")
	case !heroRe.MatchString(e.Hero):
		return errors.New("bad hero")
	case e.Mode != "bot" && e.Mode != "friend" && e.Mode != "quick":
		return errors.New("bad mode")
	case e.MS < 0 || e.MS > 6*60*60*1000 || e.SMS < 0 || e.SMS > 24*60*60*1000:
		return errors.New("bad time")
	case e.Rounds < 0 || e.Rounds > 9 || e.Progress != 0 || e.Deaths != 0 || e.Plat != "" || e.Lang != "":
		return errors.New("bad fields")
	}
	if e.Type == "match_end" && e.Result != "win" && e.Result != "loss" && e.Result != "quit" {
		return errors.New("bad result")
	}
	if e.Type == "match_start" && (e.Result != "" || e.Rounds != 0) {
		return errors.New("bad result")
	}
	return nil
}
