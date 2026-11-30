package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

const testToken = "123456:TEST-token-for-unit-tests"

func makeInitData(t *testing.T, user TgUser, start string, at time.Time) string {
	t.Helper()
	ub, _ := json.Marshal(user)
	v := url.Values{}
	v.Set("auth_date", strconv.FormatInt(at.Unix(), 10))
	v.Set("query_id", "AAH-test")
	v.Set("user", string(ub))
	if start != "" {
		v.Set("start_param", start)
	}
	v.Set("hash", Sign(v, testToken))
	return v.Encode()
}

// Known vector: computed independently with the documented algorithm
// (python: hmac.new(hmac.new(b"WebAppData", token, sha256).digest(), dcs, sha256).hexdigest()).
func TestSignKnownVector(t *testing.T) {
	v := url.Values{}
	v.Set("auth_date", "1700000000")
	v.Set("query_id", "AAHdF6IQAAAAAN0XohDhrOrc")
	v.Set("user", `{"id":279058397,"first_name":"Sava","username":"sava"}`)
	got := Sign(v, testToken)
	const want = "bf6becb475c6faeed509620f60f595667df3af3c5b8384f7f1372bb91382a2ec"
	if got != want {
		t.Fatalf("hash mismatch:\n got  %s\n want %s", got, want)
	}
}

func TestValidateInitData(t *testing.T) {
	now := time.Unix(1_800_000_000, 0)
	raw := makeInitData(t, TgUser{ID: 42, FirstName: "Сава"}, "ref_7", now.Add(-time.Minute))
	d, err := ValidateInitData(raw, testToken, 24*time.Hour, now)
	if err != nil {
		t.Fatal(err)
	}
	if d.User.ID != 42 || d.User.FirstName != "Сава" || d.StartParam != "ref_7" {
		t.Fatalf("unexpected %+v", d)
	}
	if _, err := ValidateInitData(raw, "999:other", 24*time.Hour, now); err != ErrBadHash {
		t.Fatalf("wrong token must fail, got %v", err)
	}
	tampered := strings.Replace(raw, "ref_7", "ref_8", 1)
	if _, err := ValidateInitData(tampered, testToken, 24*time.Hour, now); err != ErrBadHash {
		t.Fatalf("tampered must fail, got %v", err)
	}
	if _, err := ValidateInitData(raw, testToken, time.Second, now); err != ErrExpired {
		t.Fatalf("old data must expire, got %v", err)
	}
	if _, err := ValidateInitData("auth_date=1&user=%7B%7D", testToken, 0, now); err != ErrNoHash {
		t.Fatalf("missing hash, got %v", err)
	}
}

func TestBestScoreKept(t *testing.T) {
	st, _ := OpenStore(filepath.Join(t.TempDir(), "db.json"))
	if b, _ := st.Submit(1, 1, Score{TimeMS: 90_000, Diamonds: 10}); !b {
		t.Fatal("first score is best")
	}
	if b, _ := st.Submit(1, 1, Score{TimeMS: 95_000, Diamonds: 30}); b {
		t.Fatal("slower must not replace")
	}
	if b, _ := st.Submit(1, 1, Score{TimeMS: 90_000, Diamonds: 12}); !b {
		t.Fatal("same time, more diamonds is better")
	}
	if b, _ := st.Submit(1, 1, Score{TimeMS: 80_000, Diamonds: 1}); !b {
		t.Fatal("faster replaces")
	}
	// persisted
	st2, err := OpenStore(st.path)
	if err != nil || st2.db.Scores["1"]["1"].TimeMS != 80_000 {
		t.Fatalf("not persisted: %v %+v", err, st2.db.Scores)
	}
}

func TestFriendsAndLeaderboard(t *testing.T) {
	st, _ := OpenStore("")
	now := time.Now()
	st.Touch(InitData{User: TgUser{ID: 1, FirstName: "Сава"}}, now)
	st.Touch(InitData{User: TgUser{ID: 2, FirstName: "Ілюша"}, StartParam: "ref_1"}, now)
	st.Touch(InitData{User: TgUser{ID: 3, FirstName: "Чужий"}}, now)
	st.Touch(InitData{User: TgUser{ID: 4, FirstName: "Сам"}, StartParam: "ref_4"}, now) // self-invite ignored
	st.Submit(1, 1, Score{TimeMS: 100_000})
	st.Submit(2, 1, Score{TimeMS: 90_000})
	st.Submit(3, 1, Score{TimeMS: 50_000})
	fr := st.Leaderboard(1, 1, "friends", 20)
	if len(fr) != 2 || fr[0].ID != 2 || fr[1].ID != 1 || !fr[1].Me || fr[0].Rank != 1 {
		t.Fatalf("friends board wrong: %+v", fr)
	}
	all := st.Leaderboard(1, 1, "all", 20)
	if len(all) != 3 || all[0].ID != 3 {
		t.Fatalf("all board wrong: %+v", all)
	}
	if len(st.db.Friends["4"]) != 0 {
		t.Fatal("self invite must not create friendship")
	}
	top1 := st.Leaderboard(1, 1, "all", 1)
	if len(top1) != 2 || !top1[1].Me {
		t.Fatalf("viewer must stay visible outside the top: %+v", top1)
	}
}

func TestHTTPFlow(t *testing.T) {
	st, _ := OpenStore("")
	srv := NewServer(Config{BotToken: testToken, AllowedOrigin: "https://artemfuchko.github.io", MaxAge: time.Hour}, st)
	h := srv.Routes()
	now := time.Now()
	sava := makeInitData(t, TgUser{ID: 1, FirstName: "Сава", PhotoURL: "https://t.me/i/userpic/320/x.svg"}, "", now)
	ilya := makeInitData(t, TgUser{ID: 2, FirstName: "Ілюша"}, "ref_1", now)

	do := func(method, path, init, body string) *httptest.ResponseRecorder {
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.Header.Set("X-Init-Data", init)
		r.Header.Set("Origin", "https://artemfuchko.github.io")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w
	}
	if w := do("POST", "/api/score", "", `{}`); w.Code != 401 {
		t.Fatalf("no auth: %d", w.Code)
	}
	if w := do("POST", "/api/score", sava, `{"level":1,"time_ms":5000,"diamonds":1,"stars":1}`); w.Code != 400 {
		t.Fatalf("implausible time must be rejected: %d", w.Code)
	}
	if w := do("POST", "/api/score", sava, `{"level":1,"time_ms":95000,"diamonds":20,"stars":3}`); w.Code != 200 {
		t.Fatalf("score: %d %s", w.Code, w.Body)
	}
	if w := do("POST", "/api/score", ilya, `{"level":1,"time_ms":85000,"diamonds":12,"stars":2}`); w.Code != 200 {
		t.Fatalf("score2: %d", w.Code)
	}
	w := do("GET", "/api/leaderboard?level=1&scope=friends", sava, "")
	if w.Code != 200 || w.Header().Get("Access-Control-Allow-Origin") != "https://artemfuchko.github.io" {
		t.Fatalf("lb: %d %v", w.Code, w.Header())
	}
	var res struct{ Entries []Entry }
	json.Unmarshal(w.Body.Bytes(), &res)
	if len(res.Entries) != 2 || res.Entries[0].Name != "Ілюша" || res.Entries[1].Photo == "" || res.Entries[0].Avatar != "/api/avatar/2" {
		t.Fatalf("entries: %+v", res.Entries)
	}
	pre := httptest.NewRequest("OPTIONS", "/api/score", nil)
	pre.Header.Set("Origin", "https://artemfuchko.github.io")
	pw := httptest.NewRecorder()
	h.ServeHTTP(pw, pre)
	if pw.Code != 204 || !strings.Contains(pw.Header().Get("Access-Control-Allow-Headers"), "X-Init-Data") {
		t.Fatalf("preflight: %d %v", pw.Code, pw.Header())
	}
}

func TestAvatarProxy(t *testing.T) {
	tgsrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case strings.HasSuffix(r.URL.Path, "/getUserProfilePhotos"):
			w.Write([]byte(`{"ok":true,"result":{"total_count":1,"photos":[[{"file_id":"small","width":160},{"file_id":"big","width":640}]]}}`))
		case strings.HasSuffix(r.URL.Path, "/getFile"):
			if r.URL.Query().Get("file_id") != "small" {
				t.Errorf("expected small size, got %s", r.URL.Query().Get("file_id"))
			}
			w.Write([]byte(`{"ok":true,"result":{"file_path":"photos/a.jpg"}}`))
		case strings.HasSuffix(r.URL.Path, "/photos/a.jpg"):
			w.Write([]byte("JPEGDATA"))
		default:
			w.WriteHeader(404)
		}
	}))
	defer tgsrv.Close()
	st, _ := OpenStore("")
	st.Touch(InitData{User: TgUser{ID: 5, FirstName: "Аліса"}}, time.Now())
	srv := NewServer(Config{BotToken: testToken, AvatarDir: t.TempDir(), AllowedOrigin: "*"}, st)
	srv.tgAPI = tgsrv.URL
	h := srv.Routes()
	for i := 0; i < 2; i++ { // second request comes from the disk cache
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", "/api/avatar/5", nil))
		if w.Code != 200 || w.Body.String() != "JPEGDATA" {
			t.Fatalf("avatar %d: %d %q", i, w.Code, w.Body.String())
		}
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("GET", "/api/avatar/999", nil))
	if w.Code != 404 {
		t.Fatalf("unknown user must 404, got %d", w.Code)
	}
}
