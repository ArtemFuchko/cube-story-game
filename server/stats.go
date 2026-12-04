package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"fmt"
	"html/template"
	"log"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	_ "time/tzdata" // the alpine image has no zoneinfo
)

// ---------- aggregation ----------

type Attempt struct {
	User     int64
	SID      string
	AID      int
	Level    int
	Hero     string
	Start    time.Time
	Result   string // win | quit | close
	MS       int64
	Progress int
	Deaths   int
	ended    bool
}

type Session struct {
	User  int64
	SID   string
	Start time.Time
	MS    int64
	Tries []*Attempt
}

type LevelRow struct {
	Level                         int
	Attempts, Wins, Quits, Closes int
	Players, Winners              int
	WinRate                       int
	AvgWin, BestWin               int64
	AvgLeftProgress               int
	AvgDeaths                     string
}

type PlayerRow struct {
	ID       int64
	Name     string
	Username string
	Sessions int
	TotalMS  int64
	Attempts int
	MaxWon   int
	LastSeen time.Time
}

type DayRow struct {
	Day                 string
	Players, NewPlayers int
	Sessions            int
	PlayMS              int64
}

type HeroRow struct {
	Hero     string
	Attempts int
	Wins     int
}

type StatsView struct {
	Now                  time.Time
	Players, Sessions    int
	Players7d, PlayersTd int
	TotalMS, AvgSession  int64
	Days                 []DayRow
	Levels               []LevelRow
	PlayerRows           []PlayerRow
	Heroes               []HeroRow
	Recent               []*Session
	Names                map[int64]string
	Loc                  *time.Location
}

func buildSessions(evs []Event) (map[string]*Session, []*Attempt) {
	sessions := map[string]*Session{}
	atts := map[string]*Attempt{}
	var order []*Attempt
	for _, e := range evs {
		sk := fmt.Sprintf("%d/%s", e.User, e.SID)
		s := sessions[sk]
		if s == nil {
			s = &Session{User: e.User, SID: e.SID, Start: e.At}
			sessions[sk] = s
		}
		if e.SMS > s.MS {
			s.MS = e.SMS
		}
		ak := fmt.Sprintf("%s#%d", sk, e.AID)
		switch e.Type {
		case "level_start":
			if atts[ak] == nil {
				a := &Attempt{User: e.User, SID: e.SID, AID: e.AID, Level: e.Level, Hero: e.Hero, Start: e.At, Result: "close"}
				atts[ak] = a
				order = append(order, a)
				s.Tries = append(s.Tries, a)
			}
		case "snap":
			if a := atts[ak]; a != nil && !a.ended {
				a.MS, a.Progress, a.Deaths = max(a.MS, e.MS), max(a.Progress, e.Progress), max(a.Deaths, e.Deaths)
			}
		case "level_end":
			if a := atts[ak]; a != nil && !a.ended {
				a.ended, a.Result, a.MS, a.Deaths = true, e.Result, e.MS, e.Deaths
				a.Progress = e.Progress
				if e.Result == "win" {
					a.Progress = 100
				}
			}
		}
	}
	return sessions, order
}

func BuildStats(evs []Event, players map[string]*Player, now time.Time, loc *time.Location) StatsView {
	sessions, atts := buildSessions(evs)
	v := StatsView{Now: now.In(loc), Loc: loc, Names: map[int64]string{}}
	day := func(t time.Time) string { return t.In(loc).Format("2006-01-02") }
	today := day(now)

	pr := map[int64]*PlayerRow{}
	row := func(id int64) *PlayerRow {
		r := pr[id]
		if r == nil {
			r = &PlayerRow{ID: id, Name: fmt.Sprint(id)}
			if p := players[key(id)]; p != nil {
				r.Name, r.Username = displayName(p.TgUser), p.Username
			}
			pr[id] = r
			v.Names[id] = r.Name
		}
		return r
	}

	firstDay := map[int64]string{}
	days := map[string]*DayRow{}
	dayPlayers := map[string]map[int64]bool{}
	dayRow := func(d string) *DayRow {
		if days[d] == nil {
			days[d] = &DayRow{Day: d}
			dayPlayers[d] = map[int64]bool{}
		}
		return days[d]
	}
	weekAgo := now.Add(-7 * 24 * time.Hour)
	seen7, seenTd := map[int64]bool{}, map[int64]bool{}
	for _, e := range evs {
		d := day(e.At)
		if f, ok := firstDay[e.User]; !ok || d < f {
			firstDay[e.User] = d
		}
		dayPlayers[d] = dayPlayers[d]
		dayRow(d)
		dayPlayers[d][e.User] = true
		r := row(e.User)
		if e.At.After(r.LastSeen) {
			r.LastSeen = e.At
		}
		if e.At.After(weekAgo) {
			seen7[e.User] = true
		}
		if d == today {
			seenTd[e.User] = true
		}
	}
	for _, f := range firstDay {
		dayRow(f).NewPlayers++
	}
	var all []*Session
	for _, s := range sessions {
		all = append(all, s)
		r := row(s.User)
		r.Sessions++
		r.TotalMS += s.MS
		v.TotalMS += s.MS
		dr := dayRow(day(s.Start))
		dr.Sessions++
		dr.PlayMS += s.MS
	}
	v.Players, v.Sessions, v.Players7d, v.PlayersTd = len(pr), len(sessions), len(seen7), len(seenTd)
	if v.Sessions > 0 {
		v.AvgSession = v.TotalMS / int64(v.Sessions)
	}
	for d, dr := range days {
		dr.Players = len(dayPlayers[d])
		v.Days = append(v.Days, *dr)
	}
	sort.Slice(v.Days, func(i, j int) bool { return v.Days[i].Day > v.Days[j].Day })
	if len(v.Days) > 30 {
		v.Days = v.Days[:30]
	}

	// levels and heroes
	heroes := map[string]*HeroRow{}
	for lvl := 1; lvl <= maxLevel; lvl++ {
		lr := LevelRow{Level: lvl}
		started, won := map[int64]bool{}, map[int64]bool{}
		var winSum, leftProg, leftN, deaths int64
		for _, a := range atts {
			if a.Level != lvl {
				continue
			}
			lr.Attempts++
			started[a.User] = true
			deaths += int64(a.Deaths)
			switch a.Result {
			case "win":
				lr.Wins++
				won[a.User] = true
				winSum += a.MS
				if lr.BestWin == 0 || a.MS < lr.BestWin {
					lr.BestWin = a.MS
				}
			case "quit":
				lr.Quits++
			default:
				lr.Closes++
			}
			if a.Result != "win" {
				leftProg += int64(a.Progress)
				leftN++
			}
		}
		lr.Players, lr.Winners = len(started), len(won)
		if lr.Attempts > 0 {
			lr.WinRate = lr.Wins * 100 / lr.Attempts
			lr.AvgDeaths = fmt.Sprintf("%.1f", float64(deaths)/float64(lr.Attempts))
		} else {
			lr.AvgDeaths = "–"
		}
		if lr.Wins > 0 {
			lr.AvgWin = winSum / int64(lr.Wins)
		}
		if leftN > 0 {
			lr.AvgLeftProgress = int(leftProg / leftN)
		}
		v.Levels = append(v.Levels, lr)
	}
	for _, a := range atts {
		r := row(a.User)
		r.Attempts++
		if a.Result == "win" && a.Level > r.MaxWon {
			r.MaxWon = a.Level
		}
		h := a.Hero
		if h == "" {
			h = "?"
		}
		if heroes[h] == nil {
			heroes[h] = &HeroRow{Hero: h}
		}
		heroes[h].Attempts++
		if a.Result == "win" {
			heroes[h].Wins++
		}
	}
	for _, h := range heroes {
		v.Heroes = append(v.Heroes, *h)
	}
	sort.Slice(v.Heroes, func(i, j int) bool { return v.Heroes[i].Attempts > v.Heroes[j].Attempts })
	for _, r := range pr {
		v.PlayerRows = append(v.PlayerRows, *r)
	}
	sort.Slice(v.PlayerRows, func(i, j int) bool { return v.PlayerRows[i].LastSeen.After(v.PlayerRows[j].LastSeen) })
	sort.Slice(all, func(i, j int) bool { return all[i].Start.After(all[j].Start) })
	if len(all) > 40 {
		all = all[:40]
	}
	v.Recent = all
	return v
}

// ---------- page ----------

func fmtDur(ms int64) string {
	s := ms / 1000
	switch {
	case s <= 0:
		return "–"
	case s < 3600:
		return fmt.Sprintf("%d:%02d", s/60, s%60)
	default:
		return fmt.Sprintf("%d год %02d хв", s/3600, s/60%60)
	}
}

var resultUA = map[string]string{"win": "✅ пройшов", "quit": "🚪 вийшов", "close": "📴 закрив"}

var statsTmpl = template.Must(template.New("stats").Funcs(template.FuncMap{
	"dur":  fmtDur,
	"res":  func(r string) string { return resultUA[r] },
	"tm":   func(t time.Time, loc *time.Location) string { return t.In(loc).Format("02.01 15:04") },
	"name": func(m map[int64]string, id int64) string { return m[id] },
}).Parse(`<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Статистика · Кубічні історії</title><style>
body{font:15px/1.45 system-ui,-apple-system,sans-serif;background:#16131c;color:#eee;margin:0;padding:16px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px;color:#ffd23f}
.muted{color:#999;font-size:13px}.cards{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
.card{background:#231e2c;border-radius:10px;padding:10px 14px;min-width:120px}.card b{display:block;font-size:22px}
.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:520px}
th,td{padding:6px 8px;border-bottom:1px solid #2e2838;text-align:left;white-space:nowrap}th{color:#aaa;font-weight:500}
td.n{text-align:right}small{color:#999}</style></head><body>
<form method="post" action="/stats/logout" style="float:right"><button style="background:#2e2838;color:#ccc;border:0;border-radius:8px;padding:6px 12px;cursor:pointer">Вийти</button></form>
<h1>Статистика гри</h1><div class="muted">оновлено {{tm .Now .Loc}} · час за Європою/Римом</div>
<div class="cards">
<div class="card"><b>{{.Players}}</b>гравців усього</div>
<div class="card"><b>{{.PlayersTd}}</b>сьогодні</div>
<div class="card"><b>{{.Players7d}}</b>за 7 днів</div>
<div class="card"><b>{{.Sessions}}</b>запусків</div>
<div class="card"><b>{{dur .AvgSession}}</b>середній запуск</div>
<div class="card"><b>{{dur .TotalMS}}</b>загалом у грі</div></div>

<h2>Рівні</h2><div class="wrap"><table><tr><th>Рівень</th><th>Спроб</th><th>Гравців</th><th>Пройшли</th><th>% перемог</th><th>Вийшли</th><th>Закрили</th><th>Сер. час перемоги</th><th>Рекорд</th><th>Де кидають (сер. %)</th><th>Смертей на спробу</th></tr>
{{range .Levels}}<tr><td>{{.Level}}</td><td class="n">{{.Attempts}}</td><td class="n">{{.Players}}</td><td class="n">{{.Winners}}</td><td class="n">{{.WinRate}}%</td><td class="n">{{.Quits}}</td><td class="n">{{.Closes}}</td><td class="n">{{dur .AvgWin}}</td><td class="n">{{dur .BestWin}}</td><td class="n">{{.AvgLeftProgress}}%</td><td class="n">{{.AvgDeaths}}</td></tr>{{end}}</table></div>
<div class="muted">«Вийшли» = через меню паузи, «Закрили» = закрили Telegram посеред рівня. «Де кидають» = на скільки відсотків рівня в середньому дійшли ті, хто не пройшов.</div>

<h2>Гравці</h2><div class="wrap"><table><tr><th>Гравець</th><th>Запусків</th><th>Час у грі</th><th>Спроб</th><th>Пройдено до рівня</th><th>Останній раз</th></tr>
{{range .PlayerRows}}<tr><td>{{.Name}}{{if .Username}} <small>@{{.Username}}</small>{{end}}</td><td class="n">{{.Sessions}}</td><td class="n">{{dur .TotalMS}}</td><td class="n">{{.Attempts}}</td><td class="n">{{if .MaxWon}}{{.MaxWon}}{{else}}–{{end}}</td><td>{{tm .LastSeen $.Loc}}</td></tr>{{end}}</table></div>

<h2>По днях</h2><div class="wrap"><table><tr><th>День</th><th>Гравців</th><th>Нових</th><th>Запусків</th><th>Час у грі</th></tr>
{{range .Days}}<tr><td>{{.Day}}</td><td class="n">{{.Players}}</td><td class="n">{{.NewPlayers}}</td><td class="n">{{.Sessions}}</td><td class="n">{{dur .PlayMS}}</td></tr>{{end}}</table></div>

<h2>Герої</h2><div class="wrap"><table><tr><th>Герой</th><th>Спроб</th><th>Перемог</th></tr>
{{range .Heroes}}<tr><td>{{.Hero}}</td><td class="n">{{.Attempts}}</td><td class="n">{{.Wins}}</td></tr>{{end}}</table></div>

<h2>Останні запуски</h2><div class="wrap"><table><tr><th>Коли</th><th>Гравець</th><th>Тривалість</th><th>Спроби рівнів</th></tr>
{{range .Recent}}<tr><td>{{tm .Start $.Loc}}</td><td>{{name $.Names .User}}</td><td class="n">{{dur .MS}}</td><td>{{range .Tries}}<div>Рів. {{.Level}} · {{.Hero}} · {{res .Result}} · {{dur .MS}}{{if ne .Result "win"}} · {{.Progress}}%{{end}}{{if .Deaths}} · 💀{{.Deaths}}{{end}}</div>{{else}}<small>лише меню</small>{{end}}</td></tr>{{end}}</table></div>
</body></html>`))

// ---------- login (form + signed cookie) ----------

const statsCookie = "csg_stats"

var loginTmpl = template.Must(template.New("login").Parse(`<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Вхід · Кубічні історії</title><meta name="robots" content="noindex"><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font:16px/1.4 system-ui,-apple-system,sans-serif;background:radial-gradient(circle at 30% 20%,#2c2340,#16131c 70%);color:#eee;padding:16px}
form{background:#231e2c;border-radius:18px;padding:28px 26px;width:100%;max-width:340px;box-shadow:0 12px 40px #0008}
.logo{font-size:40px;text-align:center}h1{font-size:20px;text-align:center;margin:6px 0 2px}p.sub{text-align:center;color:#999;font-size:14px;margin:0 0 20px}
label{display:block;font-size:13px;color:#aaa;margin:12px 0 5px}input{width:100%;padding:11px 12px;border-radius:10px;border:1px solid #3a3346;background:#17131d;color:#fff;font-size:16px}
input:focus{outline:none;border-color:#ffd23f}button{margin-top:20px;width:100%;padding:12px;border:0;border-radius:10px;background:#ffd23f;color:#231e2c;font-weight:700;font-size:16px;cursor:pointer}
.err{background:#4a1f26;color:#ffb3bd;border-radius:8px;padding:8px 10px;font-size:14px;margin-bottom:6px;text-align:center}</style></head><body>
<form method="post" action="/stats/login"><div class="logo">🧊</div><h1>Кубічні історії</h1><p class="sub">Статистика гри</p>
{{if .}}<div class="err">{{.}}</div>{{end}}
<label for="u">Логін</label><input id="u" name="user" autocomplete="username" autocapitalize="off" required autofocus>
<label for="p">Пароль</label><input id="p" name="pass" type="password" autocomplete="current-password" required>
<button type="submit">Увійти</button></form></body></html>`))

func (s *Server) statsKey() []byte {
	k := sha256.Sum256([]byte("stats|" + s.cfg.BotToken + "|" + s.cfg.StatsUser + "|" + s.cfg.StatsPassword))
	return k[:]
}

func (s *Server) statsToken(exp int64) string {
	m := hmac.New(sha256.New, s.statsKey())
	fmt.Fprintf(m, "%d", exp)
	return fmt.Sprintf("%d.%s", exp, hex.EncodeToString(m.Sum(nil)))
}

func (s *Server) statsAuthed(r *http.Request) bool {
	c, err := r.Cookie(statsCookie)
	if err != nil {
		return false
	}
	exp, _, found := strings.Cut(c.Value, ".")
	n, err := strconv.ParseInt(exp, 10, 64)
	if !found || err != nil || s.now().Unix() > n {
		return false
	}
	return hmac.Equal([]byte(c.Value), []byte(s.statsToken(n)))
}

// failed logins per client IP (behind Caddy, the client is the first X-Forwarded-For hop)
type loginGuard struct {
	mu   sync.Mutex
	fail map[string][]time.Time
}

func clientIP(r *http.Request) string {
	if f := r.Header.Get("X-Forwarded-For"); f != "" {
		ip, _, _ := strings.Cut(f, ",")
		return strings.TrimSpace(ip)
	}
	ip, _, _ := strings.Cut(r.RemoteAddr, ":")
	return ip
}

func (g *loginGuard) blocked(ip string, now time.Time) bool {
	g.mu.Lock()
	defer g.mu.Unlock()
	var keep []time.Time
	for _, t := range g.fail[ip] {
		if now.Sub(t) < 15*time.Minute {
			keep = append(keep, t)
		}
	}
	g.fail[ip] = keep
	return len(keep) >= 10
}

func (g *loginGuard) failed(ip string, now time.Time) {
	g.mu.Lock()
	defer g.mu.Unlock()
	g.fail[ip] = append(g.fail[ip], now)
}

func (s *Server) handleStatsLogin(w http.ResponseWriter, r *http.Request) {
	if s.cfg.StatsPassword == "" {
		http.NotFound(w, r)
		return
	}
	ip, now := clientIP(r), s.now()
	if s.guard.blocked(ip, now) {
		w.WriteHeader(http.StatusTooManyRequests)
		_ = loginTmpl.Execute(w, "Забагато спроб. Спробуй через 15 хвилин.")
		return
	}
	_ = r.ParseForm()
	same := func(x, y string) bool {
		a, b := sha256.Sum256([]byte(x)), sha256.Sum256([]byte(y))
		return subtle.ConstantTimeCompare(a[:], b[:]) == 1
	}
	userOK := s.cfg.StatsUser == "" || same(r.PostForm.Get("user"), s.cfg.StatsUser)
	if !same(r.PostForm.Get("pass"), s.cfg.StatsPassword) || !userOK {
		s.guard.failed(ip, now)
		time.Sleep(700 * time.Millisecond)
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.WriteHeader(http.StatusUnauthorized)
		_ = loginTmpl.Execute(w, "Невірний логін або пароль")
		return
	}
	exp := now.Add(30 * 24 * time.Hour).Unix()
	http.SetCookie(w, &http.Cookie{Name: statsCookie, Value: s.statsToken(exp), Path: "/stats", MaxAge: 30 * 24 * 3600,
		HttpOnly: true, Secure: r.Header.Get("X-Forwarded-Proto") == "https" || r.TLS != nil, SameSite: http.SameSiteStrictMode})
	http.Redirect(w, r, "/stats", http.StatusSeeOther)
}

func (s *Server) handleStatsLogout(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{Name: statsCookie, Value: "", Path: "/stats", MaxAge: -1, HttpOnly: true, SameSite: http.SameSiteStrictMode})
	http.Redirect(w, r, "/stats", http.StatusSeeOther)
}

func (s *Server) handleStats(w http.ResponseWriter, r *http.Request) {
	if s.cfg.StatsPassword == "" {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Robots-Tag", "noindex")
	if !s.statsAuthed(r) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_ = loginTmpl.Execute(w, "")
		return
	}
	evs, err := s.events.ReadAll()
	if err != nil {
		log.Printf("events read: %v", err)
		http.Error(w, "read error", 500)
		return
	}
	s.store.mu.Lock()
	players := make(map[string]*Player, len(s.store.db.Players))
	for k, p := range s.store.db.Players {
		cp := *p
		players[k] = &cp
	}
	s.store.mu.Unlock()
	loc, err := time.LoadLocation("Europe/Rome")
	if err != nil {
		loc = time.UTC
	}
	v := BuildStats(evs, players, s.now(), loc)
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	if err := statsTmpl.Execute(w, v); err != nil {
		log.Printf("stats tmpl: %v", err)
	}
}
