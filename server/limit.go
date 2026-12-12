package main

import (
	"net/http"
	"sync"
	"time"
)

// Per-IP limits. A leaderboard opens with a burst of avatar requests, and a family can play from
// one home IP, so the burst is wide; the steady rate still stops a script that floods the API.
const (
	limitRate    = 10.0 // requests per second, refilled
	limitBurst   = 120.0
	limitSockets = 8 // open arena WebSockets per IP
	limitIdle    = 10 * time.Minute
)

type bucket struct {
	tokens  float64
	at      time.Time
	sockets int
}

type rateLimiter struct {
	mu      sync.Mutex
	now     func() time.Time
	ips     map[string]*bucket
	sweptAt time.Time
}

func newRateLimiter(now func() time.Time) *rateLimiter {
	return &rateLimiter{now: now, ips: map[string]*bucket{}}
}

// take spends one token of ip; false when the bucket is empty.
func (l *rateLimiter) take(ip string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	l.sweepLocked(now)
	b := l.ips[ip]
	if b == nil {
		b = &bucket{tokens: limitBurst, at: now}
		l.ips[ip] = b
	}
	b.tokens = min(limitBurst, b.tokens+now.Sub(b.at).Seconds()*limitRate)
	b.at = now
	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}

// openSocket counts an arena WebSocket of ip; the returned func closes it. ok=false: too many open.
func (l *rateLimiter) openSocket(ip string) (func(), bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	b := l.ips[ip]
	if b == nil || b.sockets >= limitSockets {
		return nil, false
	}
	b.sockets++
	return func() {
		l.mu.Lock()
		defer l.mu.Unlock()
		b.sockets--
		b.at = l.now()
	}, true
}

// sweepLocked forgets IPs that were quiet for limitIdle, once a minute, so the map does not grow forever.
func (l *rateLimiter) sweepLocked(now time.Time) {
	if now.Sub(l.sweptAt) < time.Minute {
		return
	}
	l.sweptAt = now
	for ip, b := range l.ips {
		if b.sockets == 0 && now.Sub(b.at) > limitIdle {
			delete(l.ips, ip)
		}
	}
}

// limit answers 429 to an IP over its rate. Telegram's webhook and the health check are never limited:
// a missed payment update or a failed deploy check costs more than the load.
func (s *Server) limit(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/tg/webhook" || r.URL.Path == "/api/health" {
			h.ServeHTTP(w, r)
			return
		}
		ip := clientIP(r)
		if !s.limiter.take(ip) {
			writeJSON(w, http.StatusTooManyRequests, map[string]string{"error": "too many requests"})
			return
		}
		if r.URL.Path == "/api/arena/ws" {
			closeSocket, ok := s.limiter.openSocket(ip)
			if !ok {
				writeJSON(w, http.StatusTooManyRequests, map[string]string{"error": "too many connections"})
				return
			}
			defer closeSocket()
		}
		h.ServeHTTP(w, r)
	})
}
