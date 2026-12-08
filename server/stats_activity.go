package main

import (
	"sort"
	"time"
)

// Activity is computed over all time (the period filter does not apply):
// DAU, WAU and MAU need the last 30 days, retention needs each player's first day.
type Activity struct {
	DAU, WAU, MAU int
	Retention     []RetentionRow
}

// RetentionRow: of the Cohort players whose first day is at least Day days ago,
// Returned played again exactly Day days after their first day.
type RetentionRow struct {
	Day      int
	Cohort   int
	Returned int
}

func BuildActivity(evs []Event, now time.Time, loc *time.Location) Activity {
	day := func(t time.Time) string { return t.In(loc).Format("2006-01-02") }
	first := map[int64]time.Time{}
	active := map[int64]map[string]bool{}
	dau, wau, mau := map[int64]bool{}, map[int64]bool{}, map[int64]bool{}
	today := day(now)
	for _, e := range evs {
		if f, ok := first[e.User]; !ok || e.At.Before(f) {
			first[e.User] = e.At
		}
		if active[e.User] == nil {
			active[e.User] = map[string]bool{}
		}
		active[e.User][day(e.At)] = true
		age := now.Sub(e.At)
		if day(e.At) == today {
			dau[e.User] = true
		}
		if age < 7*24*time.Hour {
			wau[e.User] = true
		}
		if age < 30*24*time.Hour {
			mau[e.User] = true
		}
	}
	a := Activity{DAU: len(dau), WAU: len(wau), MAU: len(mau)}
	for _, n := range []int{1, 7, 30} {
		r := RetentionRow{Day: n}
		for u, f := range first {
			back := f.In(loc).AddDate(0, 0, n).Format("2006-01-02")
			if back > today {
				continue
			}
			r.Cohort++
			if active[u][back] {
				r.Returned++
			}
		}
		a.Retention = append(a.Retention, r)
	}
	return a
}

// newPlayersByDay counts players by the day of their first event.
func newPlayersByDay(evs []Event, loc *time.Location) map[string]int {
	first := map[int64]string{}
	for _, e := range evs {
		d := e.At.In(loc).Format("2006-01-02")
		if f, ok := first[e.User]; !ok || d < f {
			first[e.User] = d
		}
	}
	out := map[string]int{}
	for _, d := range first {
		out[d]++
	}
	return out
}

// LatestSession is the platform and language of a player's last launch.
type LatestSession struct{ Plat, Lang string }

func latestSessions(evs []Event) map[int64]LatestSession {
	out := map[int64]LatestSession{}
	for _, e := range evs {
		if e.Type == "session_start" && (e.Plat != "" || e.Lang != "") {
			out[e.User] = LatestSession{Plat: e.Plat, Lang: e.Lang}
		}
	}
	return out
}

// filterEvents keeps the events at or after from (zero: all time) of the players
// whose last launch was on plat (empty: every platform).
func filterEvents(evs []Event, from time.Time, plat string) []Event {
	if from.IsZero() && plat == "" {
		return evs
	}
	last := latestSessions(evs)
	out := make([]Event, 0, len(evs))
	for _, e := range evs {
		if e.At.Before(from) || (plat != "" && last[e.User].Plat != plat) {
			continue
		}
		out = append(out, e)
	}
	return out
}

// CountRow is a value (platform, language, controls) and how many players have it.
type CountRow struct {
	Key     string
	Players int
}

func countBy(byUser map[int64]string) []CountRow {
	n := map[string]int{}
	for _, k := range byUser {
		if k == "" {
			k = "?"
		}
		n[k]++
	}
	out := make([]CountRow, 0, len(n))
	for k, c := range n {
		out = append(out, CountRow{Key: k, Players: c})
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Players != out[j].Players {
			return out[i].Players > out[j].Players
		}
		return out[i].Key < out[j].Key
	})
	return out
}

type MatchRow struct {
	Mode                         string
	Matches, Wins, Losses, Quits int
	Players                      int
}

type CoopRow struct {
	Attempts, Wins, Players int
}

// Modes is what players do besides solo levels: arena matches, co-op levels, and the controls they chose.
type Modes struct {
	Platforms, Langs, Controls []CountRow
	Matches                    []MatchRow
	Coop                       CoopRow
}

func BuildModes(evs []Event) Modes {
	m := Modes{Matches: countMatches(evs)}
	plat, lang, ctl := map[int64]string{}, map[int64]string{}, map[int64]string{}
	for u, s := range latestSessions(evs) {
		plat[u], lang[u] = s.Plat, s.Lang
	}
	coopPlayers := map[int64]bool{}
	for _, e := range evs {
		switch {
		case e.Type == "ctl":
			ctl[e.User] = e.Result
		case e.Type == "level_start" && e.Mode == "coop":
			m.Coop.Attempts++
			coopPlayers[e.User] = true
		case e.Type == "level_end" && e.Mode == "coop" && e.Result == "win":
			m.Coop.Wins++
		}
	}
	m.Coop.Players = len(coopPlayers)
	m.Platforms, m.Langs, m.Controls = countBy(plat), countBy(lang), countBy(ctl)
	return m
}

// countMatches sums arena matches by mode (bot, friend, quick), most played first.
func countMatches(evs []Event) []MatchRow {
	rows := map[string]*MatchRow{}
	players := map[string]map[int64]bool{}
	for _, e := range evs {
		if e.Type != "match_end" {
			continue
		}
		r := rows[e.Mode]
		if r == nil {
			r = &MatchRow{Mode: e.Mode}
			rows[e.Mode], players[e.Mode] = r, map[int64]bool{}
		}
		r.Matches++
		players[e.Mode][e.User] = true
		switch e.Result {
		case "win":
			r.Wins++
		case "loss":
			r.Losses++
		default:
			r.Quits++
		}
	}
	out := make([]MatchRow, 0, len(rows))
	for mode, r := range rows {
		r.Players = len(players[mode])
		out = append(out, *r)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Matches > out[j].Matches })
	return out
}
