package main

import (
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
	// without the cookie the login form is shown
	resp, _ := http.Get(ts.URL + "/stats")
	b, _ := io.ReadAll(resp.Body)
	if !strings.Contains(string(b), `action="/stats/login"`) {
		t.Fatalf("want login form, got %s", b)
	}
	noRedirect := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	resp, _ = noRedirect.PostForm(ts.URL+"/stats/login", url.Values{"user": {"someone"}, "pass": {"pw"}})
	if resp.StatusCode != 401 {
		t.Fatalf("wrong login must fail, got %d", resp.StatusCode)
	}
	resp, _ = noRedirect.PostForm(ts.URL+"/stats/login", url.Values{"user": {"Artem"}, "pass": {"pw"}})
	if resp.StatusCode != 303 || len(resp.Cookies()) == 0 {
		t.Fatalf("login failed: %d", resp.StatusCode)
	}
	req, _ := http.NewRequest("GET", ts.URL+"/stats", nil)
	req.AddCookie(resp.Cookies()[0])
	resp, _ = http.DefaultClient.Do(req)
	b, _ = io.ReadAll(resp.Body)
	if resp.StatusCode != 200 || !strings.Contains(string(b), "@sava") || !strings.Contains(string(b), "41%") {
		t.Fatalf("page %d: %s", resp.StatusCode, b)
	}
	forged := &http.Cookie{Name: statsCookie, Value: "9999999999.deadbeef"}
	req, _ = http.NewRequest("GET", ts.URL+"/stats", nil)
	req.AddCookie(forged)
	resp, _ = http.DefaultClient.Do(req)
	b, _ = io.ReadAll(resp.Body)
	if strings.Contains(string(b), "@sava") {
		t.Fatal("forged cookie must not open stats")
	}
}
