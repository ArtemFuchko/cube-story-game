package main

import (
	"crypto/sha256"
	"crypto/subtle"
	"fmt"
	"html/template"
	"log"
	"net/http"
	"sort"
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

func (s *Server) handleStats(w http.ResponseWriter, r *http.Request) {
	if s.cfg.StatsPassword == "" {
		http.NotFound(w, r)
		return
	}
	user, pass, ok := r.BasicAuth()
	same := func(x, y string) bool {
		a, b := sha256.Sum256([]byte(x)), sha256.Sum256([]byte(y))
		return subtle.ConstantTimeCompare(a[:], b[:]) == 1
	}
	userOK := s.cfg.StatsUser == "" || same(user, s.cfg.StatsUser)
	if !ok || !same(pass, s.cfg.StatsPassword) || !userOK {
		w.Header().Set("WWW-Authenticate", `Basic realm="stats", charset="UTF-8"`)
		http.Error(w, "unauthorized", http.StatusUnauthorized)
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
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Robots-Tag", "noindex")
	if err := statsTmpl.Execute(w, v); err != nil {
		log.Printf("stats tmpl: %v", err)
	}
}
