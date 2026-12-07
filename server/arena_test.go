package main

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"
)

// ---------------- referee ----------------

type sink struct{ out []msg }

func (s *sink) emit(to int, m msg) { s.out = append(s.out, m) }
func (s *sink) last(t string) msg {
	for i := len(s.out) - 1; i >= 0; i-- {
		if s.out[i]["t"] == t {
			return s.out[i]
		}
	}
	return nil
}
func (s *sink) count(t string) int {
	n := 0
	for _, m := range s.out {
		if m["t"] == t {
			n++
		}
	}
	return n
}

// fight returns a referee in the fighting phase with both heroes standing at x0 and x1.
func fight(t *testing.T, x0, x1 float64) (*Referee, *sink) {
	t.Helper()
	sk := &sink{}
	r := NewReferee(4, [2]string{"sava", "ilya"}, 1, sk.emit)
	r.Start()
	r.Tick(arGoMS + 10)
	if r.phase != "fight" {
		t.Fatalf("phase %s", r.phase)
	}
	r.State(0, inMsg{X: x0, Y: arG, F: 1})
	r.State(1, inMsg{X: x1, Y: arG, F: -1})
	return r, sk
}

func TestRefereeHitAndKO(t *testing.T) {
	r, sk := fight(t, 6000, 6080)
	if !r.Hit(0, "atk") {
		t.Fatal("hit in range must count")
	}
	if r.hp[1] != arHP-arHit || r.sup[0] != 1 || r.sup[1] != 1 {
		t.Fatalf("hp %v sup %v", r.hp, r.sup)
	}
	if r.Hit(0, "atk") {
		t.Fatal("second hit in the same swing must be rejected")
	}
	// keep hitting (respecting cooldown and invulnerability) until KO
	for i := 0; i < 30 && r.phase == "fight"; i++ {
		r.Tick(arInvMS + 10)
		r.State(0, inMsg{X: 6000, Y: arG, F: 1})
		r.State(1, inMsg{X: 6080, Y: arG, F: -1})
		r.Hit(0, "atk")
	}
	if r.phase != "rend" || r.wins[0] != 1 {
		t.Fatalf("expected round end, phase %s wins %v", r.phase, r.wins)
	}
	if e := sk.last("rend"); e["why"] != "ko" || e["w"] != 0 {
		t.Fatalf("rend %v", e)
	}
	r.Tick(arRendMS + 10)
	if r.round != 2 || r.hp != [2]int{arHP, arHP} {
		t.Fatalf("round 2 expected, got %d %v", r.round, r.hp)
	}
}

func TestRefereeHitValidation(t *testing.T) {
	r, _ := fight(t, 6000, 6500)
	if r.Hit(0, "atk") {
		t.Fatal("far target must not be hit")
	}
	r2, _ := fight(t, 6000, 5920) // target behind the attacker (attacker faces right)
	if r2.Hit(0, "atk") {
		t.Fatal("target behind must not be hit")
	}
	r3, _ := fight(t, 6000, 6080)
	r3.State(1, inMsg{X: 6080, Y: arG, F: -1, L: 1}) // the target slides under the sword
	r3.hist[1] = r3.hist[1][len(r3.hist[1])-1:]
	if r3.Hit(0, "atk") {
		t.Fatal("a sliding target passes under a swing")
	}
	r4, _ := fight(t, 6000, 6080)
	if r4.Hit(0, "slide") {
		t.Fatal("slide hit without sliding must be rejected")
	}
	r4.Tick(50)
	r4.State(0, inMsg{X: 6010, Y: arG, F: 1, L: 1})
	if !r4.Hit(0, "slide") || r4.hp[1] != arHP-arSlide {
		t.Fatalf("slide hit expected, hp %v", r4.hp)
	}
	if r4.Hit(1, "bogus") {
		t.Fatal("unknown hit kind")
	}
}

func TestRefereeSpeedCheck(t *testing.T) {
	r, _ := fight(t, 6000, 6400)
	r.Tick(50)
	if r.State(0, inMsg{X: 6800, Y: arG, F: 1}) {
		t.Fatal("teleport must be rejected")
	}
	if !r.State(0, inMsg{X: 6015, Y: arG, F: 1}) {
		t.Fatal("normal move must be accepted")
	}
	if r.State(0, inMsg{X: 1, Y: arG}) {
		t.Fatal("out of the arena must be rejected")
	}
}

func TestRefereeSupers(t *testing.T) {
	// Ilya: lightning at the target's spot; staying there = hit
	r, _ := fight(t, 6000, 6300)
	r.heroes[0] = "ilya"
	r.sup[1] = arSuperMax
	if r.Super(0, inMsg{X: 6000, Y: arG, F: 1}) {
		t.Fatal("super without a full meter")
	}
	r.sup[0] = arSuperMax
	if !r.Super(0, inMsg{X: 6000, Y: arG, F: 1}) {
		t.Fatal("super with a full meter")
	}
	for i := 0; i < 12; i++ {
		r.Tick(50)
	}
	if r.hp[1] != arHP-arSup {
		t.Fatalf("ilya super must hit a target that stayed, hp %v", r.hp)
	}
	// Ilya again: the target steps away
	r2, _ := fight(t, 6000, 6300)
	r2.heroes[0] = "ilya"
	r2.sup[0] = arSuperMax
	r2.Super(0, inMsg{X: 6000, Y: arG, F: 1})
	r2.Tick(200)
	r2.State(1, inMsg{X: 6450, Y: arG, F: 1})
	r2.Tick(400)
	if r2.hp[1] != arHP {
		t.Fatalf("dodged lightning must miss, hp %v", r2.hp)
	}
	// Sava: ground wave; a jumping target is safe
	r3, _ := fight(t, 6000, 6200)
	r3.heroes[0] = "sava"
	r3.sup[0] = arSuperMax
	r3.Super(0, inMsg{X: 6000, Y: arG, F: 1})
	r3.State(1, inMsg{X: 6200, Y: arG - 150, F: -1})
	for i := 0; i < 40; i++ {
		r3.Tick(50)
	}
	if r3.hp[1] != arHP {
		t.Fatalf("jumping over the wave must be safe, hp %v", r3.hp)
	}
	// Marik: a ball rolling forward; standing in its way = hit, jumping over = safe
	r4, _ := fight(t, 6000, 6300)
	r4.heroes[0] = "marik"
	r4.sup[0] = arSuperMax
	r4.Super(0, inMsg{X: 6000, Y: arG, F: 1})
	for i := 0; i < 30; i++ {
		r4.Tick(50)
	}
	if r4.hp[1] != arHP-arSup {
		t.Fatalf("marik ball must hit a standing target, hp %v", r4.hp)
	}
	r5, _ := fight(t, 6000, 6300)
	r5.heroes[0] = "marik"
	r5.sup[0] = arSuperMax
	r5.Super(0, inMsg{X: 6000, Y: arG, F: 1})
	r5.State(1, inMsg{X: 6300, Y: arG - 150, F: -1})
	for i := 0; i < 30; i++ {
		r5.Tick(50)
	}
	if r5.hp[1] != arHP {
		t.Fatalf("jumping over the ball must be safe, hp %v", r5.hp)
	}
	// Sonya: neon rings along the ground both ways; standing = hit, jumping = safe, far away = safe
	for _, c := range []struct {
		name   string
		x, y   float64
		wantHP int
	}{{"standing in front", 6300, arG, arHP - arSup}, {"standing behind", 5700, arG, arHP - arSup}, {"jumping", 6300, arG - 150, arHP}, {"out of range", 6700, arG, arHP}} {
		r, _ := fight(t, 6000, c.x)
		r.heroes[0] = "sonya"
		r.sup[0] = arSuperMax
		r.Super(0, inMsg{X: 6000, Y: arG, F: 1})
		r.State(1, inMsg{X: c.x, Y: c.y, F: -1})
		for i := 0; i < 40; i++ {
			r.Tick(50)
		}
		if r.hp[1] != c.wantHP {
			t.Fatalf("sonya rings, %s: hp %v, want %d", c.name, r.hp, c.wantHP)
		}
	}
	// Ira: a burst of hearts around her; close = hit (either side), far = safe
	for _, c := range []struct {
		name   string
		x      float64
		wantHP int
	}{{"close in front", 6200, arHP - arSup}, {"close behind", 5820, arHP - arSup}, {"far", 6300, arHP}} {
		r, _ := fight(t, 6000, c.x)
		r.heroes[0] = "ira"
		r.sup[0] = arSuperMax
		r.Super(0, inMsg{X: 6000, Y: arG, F: 1})
		r.State(1, inMsg{X: c.x, Y: arG, F: -1})
		for i := 0; i < 30; i++ {
			r.Tick(50)
		}
		if r.hp[1] != c.wantHP {
			t.Fatalf("ira hearts, %s: hp %v, want %d", c.name, r.hp, c.wantHP)
		}
	}
}

func TestRefereeTimeAndGold(t *testing.T) {
	r, sk := fight(t, 6000, 6500)
	for r.phase == "fight" && !r.gold {
		r.hzNext = 1 << 60 // no hazards: keep HP equal
		r.Tick(100)
	}
	if !r.gold || sk.count("gold") != 1 {
		t.Fatalf("equal HP at time-out must start the golden strike, phase %s", r.phase)
	}
	r.hz = nil
	r.State(0, inMsg{X: 6000, Y: arG, F: 1})
	r.State(1, inMsg{X: 6080, Y: arG, F: -1})
	r.Tick(arInvMS)
	r.State(0, inMsg{X: 6000, Y: arG, F: 1})
	r.State(1, inMsg{X: 6080, Y: arG, F: -1})
	r.Hit(1, "atk")
	if e := sk.last("rend"); e == nil || e["why"] != "gold" || e["w"] != 1 {
		t.Fatalf("first hit wins the golden strike: %v (hp %v)", e, r.hp)
	}
}

func TestRefereeForfeit(t *testing.T) {
	r, sk := fight(t, 6000, 6500)
	r.Forfeit(1)
	if e := sk.last("end"); e == nil || e["w"] != 0 || e["why"] != "left" {
		t.Fatalf("forfeit: %v", e)
	}
}

func TestRefereeHazards(t *testing.T) {
	r, sk := fight(t, 6000, 6400)
	for i := 0; i < 260 && sk.count("hz") == 0; i++ {
		r.Tick(100)
		r.State(0, inMsg{X: 6000, Y: arG, F: 1})
		r.State(1, inMsg{X: 6400, Y: arG, F: -1})
	}
	h := sk.last("hz")
	if h == nil || r.t < arHzFrom {
		t.Fatalf("hazard expected after %d ms, got %v at %d", arHzFrom, h, r.t)
	}
	if h["d"] != 1000 || h["k"] != "pt" {
		t.Fatalf("nether: a point hazard announced 1 s ahead, got %v", h)
	}
}

func TestArenaRewardCap(t *testing.T) {
	st, _ := OpenStore("")
	now := time.Date(2026, 12, 4, 10, 0, 0, 0, time.UTC)
	total := 0
	for i := 0; i < 15; i++ {
		got, _, _ := st.ArenaResult(7, true, rewardWin, now)
		total += got
	}
	if total != rewardCap {
		t.Fatalf("daily cap: got %d", total)
	}
	got, wins, _ := st.ArenaResult(7, true, rewardWin, now.Add(24*time.Hour))
	if got != rewardWin || wins != 16 {
		t.Fatalf("next day: got %d wins %d", got, wins)
	}
}

// ---------------- rooms over real WebSockets ----------------

type wsc struct {
	t    *testing.T
	c    *websocket.Conn
	msgs chan msg
}

func dialWS(t *testing.T, srv *httptest.Server, first msg) *wsc {
	t.Helper()
	url := "ws" + strings.TrimPrefix(srv.URL, "http") + "/api/arena/ws"
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	c, _, err := websocket.Dial(ctx, url, nil)
	if err != nil {
		t.Fatal(err)
	}
	w := &wsc{t: t, c: c, msgs: make(chan msg, 1000)}
	go func() {
		for {
			_, b, err := c.Read(context.Background())
			if err != nil {
				close(w.msgs)
				return
			}
			var m msg
			_ = json.Unmarshal(b, &m)
			w.msgs <- m
		}
	}()
	w.send(first)
	return w
}
func (w *wsc) send(m msg) { _ = w.c.Write(context.Background(), websocket.MessageText, mustJSON(m)) }
func (w *wsc) wait(typ string, d time.Duration) msg {
	w.t.Helper()
	to := time.After(d)
	for {
		select {
		case m, ok := <-w.msgs:
			if !ok {
				w.t.Fatalf("closed while waiting for %s", typ)
			}
			if m["t"] == typ {
				return m
			}
		case <-to:
			w.t.Fatalf("timeout waiting for %s", typ)
		}
	}
}

func arenaServer(t *testing.T) (*Server, *httptest.Server) {
	t.Helper()
	st, _ := OpenStore("")
	s := NewServer(Config{BotToken: testToken, MaxAge: 24 * time.Hour, AllowedOrigin: "*"}, st)
	hs := httptest.NewServer(s.Routes())
	t.Cleanup(hs.Close)
	return s, hs
}

func TestArenaWSAuthRequired(t *testing.T) {
	_, hs := arenaServer(t)
	c := dialWS(t, hs, msg{"t": "auth", "init": "user=%7B%22id%22%3A1%7D&hash=deadbeef", "quick": true})
	if e := c.wait("err", 3*time.Second); e["e"] != "auth" {
		t.Fatalf("bad initData must be rejected: %v", e)
	}
}

func TestArenaRoomLifecycle(t *testing.T) {
	_, hs := arenaServer(t)
	now := time.Now()
	hostInit := makeInitData(t, TgUser{ID: 11, FirstName: "Марко", LastName: "Коваль"}, "", now)
	req, _ := http.NewRequest("POST", hs.URL+"/api/arena/room", strings.NewReader(`{"arena":4,"hero":"sava"}`))
	req.Header.Set("X-Init-Data", hostInit)
	resp, err := http.DefaultClient.Do(req)
	if err != nil || resp.StatusCode != 200 {
		t.Fatalf("create room: %v %v", err, resp)
	}
	var cr struct{ Room string }
	_ = json.NewDecoder(resp.Body).Decode(&cr)
	if !roomIDRe.MatchString(cr.Room) {
		t.Fatalf("room id %q", cr.Room)
	}
	host := dialWS(t, hs, msg{"t": "auth", "init": hostInit, "room": cr.Room})
	if m := host.wait("room", 3*time.Second); m["you"] != 0.0 {
		t.Fatalf("host slot: %v", m)
	}
	friend := dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: 22, FirstName: "Софійка"}, "arena_"+cr.Room, now), "room": cr.Room, "hero": "alisa"})
	fm := friend.wait("room", 3*time.Second)
	ps := fm["players"].([]any)
	if fm["you"] != 1.0 || ps[0].(map[string]any)["name"] != "Марко Коваль" {
		t.Fatalf("friend room info: %v", fm)
	}
	// a third player cannot get in
	third := dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: 33, FirstName: "Інший"}, "", now), "room": cr.Room})
	if e := third.wait("err", 3*time.Second); e["e"] != "full" {
		t.Fatalf("third: %v", e)
	}
	host.send(msg{"t": "ready", "on": true})
	friend.send(msg{"t": "ready", "on": true})
	host.wait("count", 3*time.Second)
	if s := host.wait("start", 5*time.Second); s["you"] != 0.0 {
		t.Fatalf("start: %v", s)
	}
	friend.wait("start", time.Second)
	host.wait("round", time.Second)
	host.wait("go", 3*time.Second)
	// state is relayed to the other player
	host.send(msg{"t": "s", "x": 6000, "y": arG, "f": 1})
	friend.send(msg{"t": "s", "x": 6080, "y": arG, "f": -1})
	if o := friend.wait("o", 2*time.Second); o["x"] != 6000.0 {
		t.Fatalf("relay: %v", o)
	}
	time.Sleep(100 * time.Millisecond)
	host.send(msg{"t": "hit", "k": "atk"})
	hp := friend.wait("hp", 2*time.Second)
	if hp["tgt"] != 1.0 || hp["hp"].([]any)[1] != float64(arHP-arHit) {
		t.Fatalf("hp: %v", hp)
	}
	// the friend leaves: the host wins and gets diamonds
	friend.send(msg{"t": "leave"})
	end := host.wait("end", 3*time.Second)
	rew := end["reward"].(map[string]any)
	if end["w"] != 0.0 || end["why"] != "left" || rew["dia"] != float64(rewardWin) {
		t.Fatalf("end: %v", end)
	}
}

func TestArenaQuickMatch(t *testing.T) {
	_, hs := arenaServer(t)
	now := time.Now()
	a := dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: 41, FirstName: "Аня", LastName: "Секретна", Username: "anya"}, "", now), "quick": true, "arena": 2, "hero": "ilya"})
	a.wait("queue", 3*time.Second)
	// the same account in a second tab is not paired with itself
	a2 := dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: 41, FirstName: "Аня"}, "", now), "quick": true, "arena": 2})
	a2.wait("queue", 3*time.Second)
	b := dialWS(t, hs, msg{"t": "auth", "init": makeInitData(t, TgUser{ID: 42, FirstName: "Богдан", LastName: "Таємний"}, "", now), "quick": true, "arena": 5, "hero": "sasha"})
	rb := b.wait("room", 3*time.Second)
	if rb["quick"] != true || rb["arena"] != 2.0 {
		t.Fatalf("quick room: %v", rb)
	}
	for _, p := range rb["players"].([]any) {
		n := p.(map[string]any)["name"].(string)
		if strings.Contains(n, "Секретна") || strings.Contains(n, "Таємний") || strings.Contains(n, "anya") {
			t.Fatalf("random opponents see only the first name, got %q", n)
		}
	}
	b.wait("count", 3*time.Second)
	b.wait("start", 5*time.Second)
}

func TestArenaReconnectPause(t *testing.T) {
	_, hs := arenaServer(t)
	now := time.Now()
	ai, bi := makeInitData(t, TgUser{ID: 51, FirstName: "А"}, "", now), makeInitData(t, TgUser{ID: 52, FirstName: "Б"}, "", now)
	a := dialWS(t, hs, msg{"t": "auth", "init": ai, "quick": true})
	a.wait("queue", 3*time.Second)
	b := dialWS(t, hs, msg{"t": "auth", "init": bi, "quick": true})
	room := b.wait("room", 3*time.Second)["id"].(string)
	b.wait("go", 8*time.Second)
	b.c.Close(websocket.StatusNormalClosure, "")
	if w := a.wait("wait", 5*time.Second); w["s"] != 1.0 {
		t.Fatalf("wait: %v", w)
	}
	b2 := dialWS(t, hs, msg{"t": "auth", "init": bi, "room": room})
	if s := b2.wait("start", 3*time.Second); s["resume"] != true {
		t.Fatalf("resume start: %v", s)
	}
	a.wait("resume", 3*time.Second)
}

func TestArenaEvents(t *testing.T) {
	ok := Event{Type: "match_end", SID: "abcdef12", AID: 3, Level: 4, Hero: "sava", Mode: "quick", Result: "win", Rounds: 3, MS: 90000}
	if err := ok.valid(); err != nil {
		t.Fatal(err)
	}
	bad := ok
	bad.Mode = "ranked"
	if bad.valid() == nil {
		t.Fatal("bad mode accepted")
	}
	bad = ok
	bad.Result = "draw"
	if bad.valid() == nil {
		t.Fatal("bad result accepted")
	}
	st := Event{Type: "match_start", SID: "abcdef12", AID: 3, Level: 1, Hero: "ilya", Mode: "bot"}
	if err := st.valid(); err != nil {
		t.Fatal(err)
	}
}

func TestRefereeSuperCasterInvulnerable(t *testing.T) {
	r, _ := fight(t, 6000, 6080)
	r.sup[1] = arSuperMax
	if !r.Super(1, inMsg{X: 6080, Y: arG, F: -1}) {
		t.Fatal("super must start")
	}
	if r.Hit(0, "atk") || r.hp[1] != arHP {
		t.Fatalf("caster must not be hurt during the super, hp %v", r.hp)
	}
}

// Кіра: the ribbon spiral hits a rival within 300 px after 0.5 s
func TestRefereeKiraSuper(t *testing.T) {
	r, _ := fight(t, 6000, 6200)
	r.heroes[0] = "kira"
	r.sup[0] = arSuperMax
	if !r.Super(0, inMsg{X: 6000, Y: arG, F: 1}) {
		t.Fatal("super must start")
	}
	sp := r.sups[len(r.sups)-1]
	if r.superHit(sp, 300) != nil {
		t.Fatal("too early")
	}
	if h := r.superHit(sp, 600); h == nil || !*h {
		t.Fatal("rival 200 px away must be hit")
	}
}

func TestRefereeMatviiSuper(t *testing.T) {
	r, _ := fight(t, 6000, 6200)
	r.heroes[0] = "matvii"
	r.sup[0] = arSuperMax
	if !r.Super(0, inMsg{X: 6000, Y: arG, F: 1}) {
		t.Fatal("super must start")
	}
	sp := r.sups[len(r.sups)-1]
	if r.superHit(sp, 100) != nil {
		t.Fatal("too early")
	}
	if h := r.superHit(sp, 290); h == nil || !*h {
		t.Fatal("standing rival 200 px away must be hit")
	}
	if h := r.superHit(sp, 800); h == nil || *h {
		t.Fatal("dash past 640 px must end")
	}
	r.State(1, inMsg{X: 6200, Y: arG - 150, F: -1})
	if r.superHit(sp, 290) != nil {
		t.Fatal("jumping rival must be safe")
	}
}
