package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func newLimitedServer(t *testing.T) (http.Handler, *time.Time) {
	t.Helper()
	st, err := OpenStore("")
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	clock := time.Date(2026, 12, 12, 10, 0, 0, 0, time.UTC)
	srv := NewServer(Config{BotToken: testToken, AllowedOrigin: "https://artemfuchko.github.io", MaxAge: time.Hour}, st)
	srv.now = func() time.Time { return clock }
	return srv.Routes(), &clock
}

func hit(h http.Handler, method, path, ip string) int {
	r := httptest.NewRequest(method, path, nil)
	r.RemoteAddr = ip + ":5000"
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w.Code
}

func TestRateLimit_BurstThenRefill(t *testing.T) {
	h, clock := newLimitedServer(t)
	for i := 0; i < int(limitBurst); i++ {
		if code := hit(h, "GET", "/api/leaderboard?level=1", "10.0.0.1"); code == http.StatusTooManyRequests {
			t.Fatalf("request %d of the burst: 429, want it served", i+1)
		}
	}
	if code := hit(h, "GET", "/api/leaderboard?level=1", "10.0.0.1"); code != http.StatusTooManyRequests {
		t.Fatalf("request over the burst: %d, want 429", code)
	}
	if code := hit(h, "GET", "/api/leaderboard?level=1", "10.0.0.2"); code == http.StatusTooManyRequests {
		t.Fatal("another IP got 429 from the first IP's limit")
	}
	*clock = clock.Add(time.Second)
	for i := 0; i < int(limitRate); i++ {
		if code := hit(h, "GET", "/api/leaderboard?level=1", "10.0.0.1"); code == http.StatusTooManyRequests {
			t.Fatalf("request %d after 1 s of refill: 429, want it served", i+1)
		}
	}
	if code := hit(h, "GET", "/api/leaderboard?level=1", "10.0.0.1"); code != http.StatusTooManyRequests {
		t.Fatalf("request over 1 s of refill: %d, want 429", code)
	}
}

func TestRateLimit_WebhookAndHealthNeverLimited(t *testing.T) {
	h, _ := newLimitedServer(t)
	for i := 0; i < int(limitBurst)+1; i++ {
		hit(h, "GET", "/api/leaderboard?level=1", "10.0.0.1")
	}
	if code := hit(h, "GET", "/api/health", "10.0.0.1"); code != http.StatusOK {
		t.Fatalf("health check of a limited IP: %d, want 200", code)
	}
	if code := hit(h, "POST", "/tg/webhook", "10.0.0.1"); code == http.StatusTooManyRequests {
		t.Fatal("Telegram webhook of a limited IP got 429")
	}
}

func TestRateLimit_OpenSockets(t *testing.T) {
	now := time.Date(2026, 12, 12, 10, 0, 0, 0, time.UTC)
	l := newRateLimiter(func() time.Time { return now })
	l.take("10.0.0.1")
	var closers []func()
	for i := 0; i < limitSockets; i++ {
		c, ok := l.openSocket("10.0.0.1")
		if !ok {
			t.Fatalf("socket %d of %d refused", i+1, limitSockets)
		}
		closers = append(closers, c)
	}
	if _, ok := l.openSocket("10.0.0.1"); ok {
		t.Fatalf("socket %d accepted, want at most %d", limitSockets+1, limitSockets)
	}
	closers[0]()
	if _, ok := l.openSocket("10.0.0.1"); !ok {
		t.Fatal("a socket after one closed was refused")
	}
}

func TestRateLimit_SweepKeepsOpenSockets(t *testing.T) {
	now := time.Date(2026, 12, 12, 10, 0, 0, 0, time.UTC)
	l := newRateLimiter(func() time.Time { return now })
	l.take("quiet")
	l.take("playing")
	if _, ok := l.openSocket("playing"); !ok {
		t.Fatal("open socket refused")
	}
	now = now.Add(limitIdle + time.Minute)
	l.take("other")
	if _, ok := l.ips["quiet"]; ok {
		t.Error("an IP quiet for longer than limitIdle was kept")
	}
	if _, ok := l.ips["playing"]; !ok {
		t.Error("an IP with an open socket was forgotten")
	}
}
