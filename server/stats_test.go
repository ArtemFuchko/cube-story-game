package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestEventsAndStats(t *testing.T) {
	dir := t.TempDir()
	st, _ := OpenStore(filepath.Join(dir, "db.json"))
	srv := NewServer(Config{BotToken: testToken, AllowedOrigin: "*", MaxAge: time.Hour, EventsPath: filepath.Join(dir, "ev.jsonl"), StatsPassword: "pw", StatsUser: "Artem"}, st)
	ts := httptest.NewServer(srv.Routes())
	defer ts.Close()
	init := makeInitData(t, TgUser{ID: 7, FirstName: "Сава", Username: "sava"}, "", time.Now())
	post := func(events string) int {
		body := fmt.Sprintf(`{"init":%q,"events":[%s]}`, init, events)
		r, err := http.Post(ts.URL+"/api/event", "text/plain", strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		r.Body.Close()
		return r.StatusCode
	}
	if c := post(`{"type":"session_start","sid":"abc123"}`); c != 200 {
		t.Fatalf("status %d", c)
	}
	post(`{"type":"level_start","sid":"abc123","aid":1,"level":1,"hero":"sava"},{"type":"level_end","sid":"abc123","aid":1,"level":1,"hero":"sava","result":"win","ms":95000,"deaths":1}`)
	post(`{"type":"level_start","sid":"abc123","aid":2,"level":2,"hero":"alisa"},{"type":"snap","sid":"abc123","aid":2,"level":2,"ms":30000,"progress":41,"sms":140000},{"type":"bogus","sid":"abc123"}`)
	// bad initData is rejected
	r, _ := http.Post(ts.URL+"/api/event", "text/plain", strings.NewReader(`{"init":"x","events":[{"type":"session_start","sid":"abc123"}]}`))
	if r.StatusCode != 401 {
		t.Fatalf("want 401, got %d", r.StatusCode)
	}
	evs, _ := srv.events.ReadAll()
	if len(evs) != 5 {
		t.Fatalf("want 5 stored events, got %d", len(evs))
	}
	v := BuildStats(evs, st.db.Players, time.Now(), time.UTC)
	if v.Players != 1 || v.Sessions != 1 || v.TotalMS != 140000 {
		t.Fatalf("overview %+v", v)
	}
	l1, l2 := v.Levels[0], v.Levels[1]
	if l1.Wins != 1 || l1.AvgWin != 95000 || l1.AvgDeaths != "1.0" {
		t.Fatalf("level1 %+v", l1)
	}
	if l2.Closes != 1 || l2.AvgLeftProgress != 41 {
		t.Fatalf("level2 %+v", l2)
	}
	if v.PlayerRows[0].Name == "" || v.PlayerRows[0].MaxWon != 1 {
		t.Fatalf("player %+v", v.PlayerRows[0])
	}
	// the SPA shell is served without auth (it holds no data)
	resp, _ := http.Get(ts.URL + "/stats")
	b, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != 200 || !strings.Contains(resp.Header.Get("Content-Type"), "text/html") || !strings.Contains(string(b), "<html") {
		t.Fatalf("want SPA shell, got %d %s", resp.StatusCode, b)
	}
	if strings.Contains(string(b), "sava") {
		t.Fatal("shell must not contain data")
	}
	if resp, _ = http.Get(ts.URL + "/stats/assets/nope.js"); resp.StatusCode != 404 {
		t.Fatalf("missing asset: want 404, got %d", resp.StatusCode)
	}
	if resp, _ = http.Get(ts.URL + "/stats/some/route"); resp.StatusCode != 200 {
		t.Fatalf("SPA fallback: want 200, got %d", resp.StatusCode)
	}
	// no cookie: 401 JSON
	resp, _ = http.Get(ts.URL + "/api/stats")
	b, _ = io.ReadAll(resp.Body)
	if resp.StatusCode != 401 || !strings.Contains(resp.Header.Get("Content-Type"), "application/json") || strings.Contains(string(b), "sava") {
		t.Fatalf("no cookie: %d %s", resp.StatusCode, b)
	}
	login := func(user, pass string) *http.Response {
		body := fmt.Sprintf(`{"user":%q,"pass":%q}`, user, pass)
		r, err := http.Post(ts.URL+"/api/stats/login", "application/json", strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		r.Body.Close()
		return r
	}
	if r := login("someone", "pw"); r.StatusCode != 401 || len(r.Cookies()) != 0 {
		t.Fatalf("wrong user must fail, got %d", r.StatusCode)
	}
	if r := login("Artem", "nope"); r.StatusCode != 401 || len(r.Cookies()) != 0 {
		t.Fatalf("wrong password must fail, got %d", r.StatusCode)
	}
	// a cross-site HTML form (urlencoded) is refused
	resp, _ = http.PostForm(ts.URL+"/api/stats/login", url.Values{"user": {"Artem"}, "pass": {"pw"}})
	if resp.StatusCode != http.StatusUnsupportedMediaType {
		t.Fatalf("form login: want 415, got %d", resp.StatusCode)
	}
	resp = login("Artem", "pw")
	var auth *http.Cookie
	for _, c := range resp.Cookies() {
		if c.Name == statsCookie && c.Value != "" {
			auth = c
		}
	}
	if resp.StatusCode != 200 || auth == nil || !auth.HttpOnly || auth.SameSite != http.SameSiteStrictMode || auth.Path != "/" {
		t.Fatalf("login failed: %d %+v", resp.StatusCode, auth)
	}
	getStats := func(c *http.Cookie) (*http.Response, []byte) {
		req, _ := http.NewRequest("GET", ts.URL+"/api/stats", nil)
		req.AddCookie(c)
		r, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer r.Body.Close()
		b, _ := io.ReadAll(r.Body)
		return r, b
	}
	resp, b = getStats(auth)
	if resp.StatusCode != 200 {
		t.Fatalf("api/stats %d: %s", resp.StatusCode, b)
	}
	var js StatsJSON
	if err := json.Unmarshal(b, &js); err != nil {
		t.Fatal(err)
	}
	if js.Players != 1 || js.Sessions != 1 || js.TotalMS != 140000 || js.TZ != "Europe/Rome" || len(js.Levels) != maxLevel {
		t.Fatalf("api overview %+v", js)
	}
	if p := js.PlayerRows[0]; p.Name != "Сава" || p.Username != "sava" || p.MaxWon != 1 || p.LastSeen == nil {
		t.Fatalf("api player %+v", p)
	}
	if l := js.Levels[1]; l.Closes != 1 || l.AvgLeftProgress != 41 || l.AvgDeaths == nil {
		t.Fatalf("api level2 %+v", l)
	}
	if l := js.Levels[4]; l.AvgDeaths != nil {
		t.Fatalf("empty level must have null avgDeaths: %+v", l)
	}
	if len(js.Recent) != 1 || js.Recent[0].Username != "sava" || len(js.Recent[0].Tries) != 2 || js.Recent[0].Tries[0].Result != "win" || js.Recent[0].Tries[1].Progress != 41 {
		t.Fatalf("api recent %+v", js.Recent)
	}
	if !strings.Contains(string(b), `"avgWinMs":95000`) || !strings.Contains(string(b), `"now":"20`) {
		t.Fatalf("api json format: %s", b)
	}
	// forged and expired cookies are rejected
	for _, v := range []string{"9999999999.deadbeef", "1." + strings.Repeat("0", 64), srv.statsToken(time.Now().Add(-time.Minute).Unix())} {
		resp, b = getStats(&http.Cookie{Name: statsCookie, Value: v})
		if resp.StatusCode != 401 || strings.Contains(string(b), "sava") {
			t.Fatalf("bad cookie %q must not open stats: %d", v, resp.StatusCode)
		}
	}
	// logout clears the cookie
	resp, _ = http.Post(ts.URL+"/api/stats/logout", "application/json", nil)
	cleared := false
	for _, c := range resp.Cookies() {
		if c.Name == statsCookie && c.Path == "/" && c.MaxAge < 0 {
			cleared = true
		}
	}
	if !cleared {
		t.Fatal("logout must clear the cookie")
	}
}

func TestStatsLoginGuardAndDisabled(t *testing.T) {
	dir := t.TempDir()
	st, _ := OpenStore(filepath.Join(dir, "db.json"))
	srv := NewServer(Config{BotToken: testToken, EventsPath: filepath.Join(dir, "ev.jsonl"), StatsPassword: "pw", StatsUser: "Artem"}, st)
	now := time.Now()
	for i := 0; i < 10; i++ {
		srv.guard.failed("192.0.2.1", now)
	}
	req := httptest.NewRequest("POST", "/api/stats/login", strings.NewReader(`{"user":"Artem","pass":"pw"}`))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Forwarded-For", "192.0.2.1")
	w := httptest.NewRecorder()
	srv.Routes().ServeHTTP(w, req)
	if w.Code != http.StatusTooManyRequests || len(w.Result().Cookies()) != 0 {
		t.Fatalf("blocked IP: want 429, got %d", w.Code)
	}
	// without STATS_PASSWORD everything stats-related is off
	off := NewServer(Config{BotToken: testToken, EventsPath: filepath.Join(dir, "ev.jsonl")}, st)
	for _, p := range []string{"/stats", "/api/stats", "/stats/assets/x.js"} {
		w := httptest.NewRecorder()
		off.Routes().ServeHTTP(w, httptest.NewRequest("GET", p, nil))
		if w.Code != 404 {
			t.Fatalf("%s with stats disabled: want 404, got %d", p, w.Code)
		}
	}
}
