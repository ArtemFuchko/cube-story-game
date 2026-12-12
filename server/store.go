package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// A tiny JSON-file store: the game has a handful of players, so one file guarded by a
// mutex is plenty and keeps the server free of external dependencies.

type Score struct {
	TimeMS   int64     `json:"time_ms"`
	Diamonds int       `json:"diamonds"`
	Stars    int       `json:"stars"`
	At       time.Time `json:"at"`
}

type Player struct {
	TgUser
	SeenAt time.Time `json:"seen_at"`
}

type dbFile struct {
	Players map[string]*Player          `json:"players"`
	Scores  map[string]map[string]Score `json:"scores"`            // user -> level -> best
	Friends map[string]map[string]bool  `json:"friends"`           // user -> friend -> true
	Arena   map[string]*ArenaStat       `json:"arena,omitempty"`   // user -> online arena results
	Mini    map[string]*ArenaStat       `json:"mini,omitempty"`    // "mode:user" -> online mini-game results
	Wallets map[string]*Wallet          `json:"wallets,omitempty"` // user -> diamond wallet (wallet.go)
}

type Store struct {
	mu   sync.Mutex
	path string
	db   dbFile
}

func OpenStore(path string) (*Store, error) {
	s := &Store{path: path, db: dbFile{Players: map[string]*Player{}, Scores: map[string]map[string]Score{}, Friends: map[string]map[string]bool{}}}
	if path == "" {
		return s, nil
	}
	b, err := os.ReadFile(path)
	if err == nil {
		if err := json.Unmarshal(b, &s.db); err != nil {
			return nil, err
		}
		if s.db.Players == nil {
			s.db.Players = map[string]*Player{}
		}
		if s.db.Scores == nil {
			s.db.Scores = map[string]map[string]Score{}
		}
		if s.db.Friends == nil {
			s.db.Friends = map[string]map[string]bool{}
		}
	} else if !os.IsNotExist(err) {
		return nil, err
	}
	return s, nil
}

// saveLocked writes atomically (temp file + rename).
func (s *Store) saveLocked() error {
	if s.path == "" {
		return nil
	}
	b, err := json.Marshal(s.db)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(s.path), 0o755); err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}

func key(id int64) string { return strconv.FormatInt(id, 10) }

// Touch records/updates a player.
func (s *Store) Touch(d InitData, now time.Time) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	me := key(d.User.ID)
	p := s.db.Players[me]
	if p == nil {
		p = &Player{}
		s.db.Players[me] = p
	}
	p.TgUser = d.User
	p.SeenAt = now
	return s.saveLocked()
}

func (s *Store) linkLocked(a, b string) {
	if s.db.Friends[a] == nil {
		s.db.Friends[a] = map[string]bool{}
	}
	if s.db.Friends[b] == nil {
		s.db.Friends[b] = map[string]bool{}
	}
	s.db.Friends[a][b] = true
	s.db.Friends[b][a] = true
}

// Better reports whether n beats old: faster wins, then more diamonds, then more stars.
func Better(n, old Score) bool {
	if n.TimeMS != old.TimeMS {
		return n.TimeMS < old.TimeMS
	}
	if n.Diamonds != old.Diamonds {
		return n.Diamonds > old.Diamonds
	}
	return n.Stars > old.Stars
}

// Submit keeps the best score per user+level. Returns true if it is a new best.
func (s *Store) Submit(userID int64, level int, sc Score) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	u, l := key(userID), strconv.Itoa(level)
	if s.db.Scores[u] == nil {
		s.db.Scores[u] = map[string]Score{}
	}
	old, ok := s.db.Scores[u][l]
	if ok && !Better(sc, old) {
		return false, nil
	}
	s.db.Scores[u][l] = sc
	return true, s.saveLocked()
}

type Entry struct {
	Rank     int    `json:"rank"`
	ID       int64  `json:"id"`
	Name     string `json:"name"`
	Photo    string `json:"photo,omitempty"`  // photo_url from Telegram (may be blocked by CORS)
	Avatar   string `json:"avatar,omitempty"` // same-origin-safe proxy served by this server
	TimeMS   int64  `json:"time_ms"`
	Diamonds int    `json:"diamonds"`
	Stars    int    `json:"stars"`
	Me       bool   `json:"me,omitempty"`
}

func displayName(u TgUser) string {
	n := strings.TrimSpace(u.FirstName + " " + u.LastName)
	if n == "" {
		n = u.Username
	}
	if n == "" {
		n = "Гравець"
	}
	return n
}

// Leaderboard returns entries for a level. scope "friends" = viewer + friends, "all" = everyone.
func (s *Store) Leaderboard(level int, viewer int64, scope string, limit int) []Entry {
	s.mu.Lock()
	defer s.mu.Unlock()
	l := strconv.Itoa(level)
	me := key(viewer)
	allowed := func(u string) bool {
		if scope != "friends" {
			return true
		}
		return u == me || s.db.Friends[me][u]
	}
	var out []Entry
	for u, lv := range s.db.Scores {
		sc, ok := lv[l]
		if !ok || !allowed(u) {
			continue
		}
		p := s.db.Players[u]
		e := Entry{TimeMS: sc.TimeMS, Diamonds: sc.Diamonds, Stars: sc.Stars, Me: u == me}
		e.ID, _ = strconv.ParseInt(u, 10, 64)
		if p != nil {
			e.Name = displayName(p.TgUser)
			e.Photo = p.PhotoURL
		} else {
			e.Name = "Гравець"
		}
		out = append(out, e)
	}
	sort.Slice(out, func(i, j int) bool {
		a, b := out[i], out[j]
		if a.TimeMS != b.TimeMS {
			return a.TimeMS < b.TimeMS
		}
		if a.Diamonds != b.Diamonds {
			return a.Diamonds > b.Diamonds
		}
		return a.ID < b.ID
	})
	for i := range out {
		out[i].Rank = i + 1
	}
	if limit > 0 && len(out) > limit {
		// keep the viewer visible even when outside the top
		var mine *Entry
		for i := limit; i < len(out); i++ {
			if out[i].Me {
				m := out[i]
				mine = &m
			}
		}
		out = out[:limit]
		if mine != nil {
			out = append(out, *mine)
		}
	}
	return out
}

// Link makes two players friends (they played an arena match via an invite).
func (s *Store) Link(a, b int64) {
	if a == b || a == 0 || b == 0 {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.linkLocked(key(a), key(b))
	_ = s.saveLocked()
}

// ArenaStat: online arena results and today's diamonds (daily cap against farming).
type ArenaStat struct {
	Wins   int    `json:"wins"`
	Losses int    `json:"losses"`
	Day    string `json:"day"`
	DayDia int    `json:"day_dia"`
}

// ArenaResult records a finished online match and grants up to `want` diamonds within the
// daily cap. Returns the diamonds granted and the player's total online wins.
func (s *Store) ArenaResult(user int64, win bool, want int, now time.Time) (int, int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.db.Arena == nil {
		s.db.Arena = map[string]*ArenaStat{}
	}
	return s.resultLocked(s.db.Arena, key(user), user, win, want, now)
}

// MiniResult is ArenaResult for a mini-game: its own wins and its own daily cap per game.
func (s *Store) MiniResult(mode string, user int64, win bool, want int, now time.Time) (int, int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.db.Mini == nil {
		s.db.Mini = map[string]*ArenaStat{}
	}
	return s.resultLocked(s.db.Mini, mode+":"+key(user), user, win, want, now)
}

func (s *Store) resultLocked(stats map[string]*ArenaStat, k string, user int64, win bool, want int, now time.Time) (int, int, error) {
	st := stats[k]
	if st == nil {
		st = &ArenaStat{}
		stats[k] = st
	}
	day := now.UTC().Format("2006-01-02")
	if st.Day != day {
		st.Day, st.DayDia = day, 0
	}
	got := max(0, min(want, rewardCap-st.DayDia))
	st.DayDia += got
	s.creditRewardLocked(user, got)
	if win {
		st.Wins++
	} else {
		st.Losses++
	}
	return got, st.Wins, s.saveLocked()
}
