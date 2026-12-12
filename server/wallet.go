package main

import (
	"errors"
	"strconv"
	"time"
)

// The diamond wallet lives on the server, so a changed game script cannot give itself diamonds.
// The game's own balance is taken once, when a player first meets this server: progress before it
// lived only on the device, and the server cannot recount it (replays of a level were never sent).
const (
	walletSeedCap = 100_000 // the most a device can bring in on the first visit
	levelDayCap   = 1_500   // diamonds per user per day from levels; an honest day of play is far below it
)

var (
	errNoWallet   = errors.New("no wallet")
	errNotEnough  = errors.New("not enough diamonds")
	errBossNotWon = errors.New("boss not beaten")
)

type Wallet struct {
	Bal      int       `json:"bal"`
	CreditAt time.Time `json:"credit_at"` // when the last credited level ended
	Day      string    `json:"day,omitempty"`
	DayDia   int       `json:"day_dia,omitempty"`
}

// SeedWallet opens the user's wallet with the device balance, once. Later calls only return the balance.
// seeded is true when this call opened the wallet.
func (s *Store) SeedWallet(user int64, deviceBal int, now time.Time) (bal int, seeded bool, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if w := s.db.Wallets[key(user)]; w != nil {
		return w.Bal, false, nil
	}
	if s.db.Wallets == nil {
		s.db.Wallets = map[string]*Wallet{}
	}
	w := &Wallet{Bal: min(max(0, deviceBal), walletSeedCap), CreditAt: now}
	s.db.Wallets[key(user)] = w
	return w.Bal, true, s.saveLocked()
}

// CreditLevel adds the diamonds of a won level. A level cannot end sooner after the previous one
// than it took to play, so faster results add nothing; a daily cap stops the rest.
func (s *Store) CreditLevel(user int64, dia int, playMS int64, now time.Time) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	w := s.db.Wallets[key(user)]
	if w == nil {
		return 0, errNoWallet
	}
	if now.Sub(w.CreditAt) < time.Duration(playMS)*time.Millisecond {
		return w.Bal, nil
	}
	day := now.UTC().Format("2006-01-02")
	if w.Day != day {
		w.Day, w.DayDia = day, 0
	}
	got := max(0, min(dia, levelDayCap-w.DayDia))
	w.Bal += got
	w.DayDia += got
	w.CreditAt = now
	return w.Bal, s.saveLocked()
}

// Spend takes n diamonds; a negative n gives them back (an unlock that could not be stored).
func (s *Store) Spend(user int64, n int) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	w := s.db.Wallets[key(user)]
	if w == nil {
		return 0, errNoWallet
	}
	if w.Bal < n {
		return w.Bal, errNotEnough
	}
	w.Bal -= n
	return w.Bal, s.saveLocked()
}

// WalletBal returns the balance; ok is false until the wallet is seeded.
func (s *Store) WalletBal(user int64) (int, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if w := s.db.Wallets[key(user)]; w != nil {
		return w.Bal, true
	}
	return 0, false
}

// HasScore reports whether the user has a result of the level on this server.
func (s *Store) HasScore(user int64, level int) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	_, ok := s.db.Scores[key(user)][strconv.Itoa(level)]
	return ok
}

// creditRewardLocked adds an online match reward to a seeded wallet; before seeding the device keeps it.
func (s *Store) creditRewardLocked(user int64, got int) {
	if w := s.db.Wallets[key(user)]; w != nil {
		w.Bal += got
	}
}
