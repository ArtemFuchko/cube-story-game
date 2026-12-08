package main

import (
	"strconv"
	"time"
)

// JSON shape of GET /api/stats. Times are ISO 8601 (UTC), durations are milliseconds.

type StatsJSON struct {
	Shop         *ShopSummary   `json:"shop,omitempty"` // purchases for Stars (shop.go), filled by handleStatsAPI
	Now          time.Time      `json:"now"`
	TZ           string         `json:"tz"`
	MaxLevel     int            `json:"maxLevel"`
	LevelNames   map[int]string `json:"levelNames"`
	Players      int            `json:"players"`
	PlayersToday int            `json:"playersToday"`
	Players7d    int            `json:"players7d"`
	Sessions     int            `json:"sessions"`
	TotalMS      int64          `json:"totalMs"`
	AvgSessionMS int64          `json:"avgSessionMs"`
	Days         []DayJSON      `json:"days"`
	Levels       []LevelJSON    `json:"levels"`
	PlayerRows   []PlayerJSON   `json:"playerRows"`
	Heroes       []HeroJSON     `json:"heroes"`
	Recent       []SessionJSON  `json:"recent"`

	Period      int             `json:"period"` // days in the filter, 0 = all time
	Plat        string          `json:"plat"`   // platform in the filter, "" = all
	PlatOptions []string        `json:"platOptions"`
	NewPlayers  int             `json:"newPlayers"` // first day inside the period
	PlayersAll  int             `json:"playersAll"` // all time, for shop ratios: the shop summary has no period
	DAU         int             `json:"dau"`        // DAU, WAU, MAU and retention ignore the period filter
	WAU         int             `json:"wau"`
	MAU         int             `json:"mau"`
	Retention   []RetentionJSON `json:"retention"`
	Platforms   []CountJSON     `json:"platforms"`
	Langs       []CountJSON     `json:"langs"`
	Controls    []CountJSON     `json:"controls"`
	Matches     []MatchJSON     `json:"matches"`
	Coop        CoopJSON        `json:"coop"`
}
type RetentionJSON struct {
	Day      int `json:"day"`
	Cohort   int `json:"cohort"`
	Returned int `json:"returned"`
}
type CountJSON struct {
	Key     string `json:"key"`
	Players int    `json:"players"`
}
type MatchJSON struct {
	Mode    string `json:"mode"`
	Matches int    `json:"matches"`
	Wins    int    `json:"wins"`
	Losses  int    `json:"losses"`
	Quits   int    `json:"quits"`
	Players int    `json:"players"`
}
type CoopJSON struct {
	Attempts int `json:"attempts"`
	Wins     int `json:"wins"`
	Players  int `json:"players"`
}

type DayJSON struct {
	Day        string `json:"day"` // YYYY-MM-DD in Europe/Rome
	Players    int    `json:"players"`
	NewPlayers int    `json:"newPlayers"`
	Sessions   int    `json:"sessions"`
	PlayMS     int64  `json:"playMs"`
}

type LevelJSON struct {
	Level           int      `json:"level"`
	Attempts        int      `json:"attempts"`
	Players         int      `json:"players"`
	Winners         int      `json:"winners"`
	Wins            int      `json:"wins"`
	Quits           int      `json:"quits"`
	Closes          int      `json:"closes"`
	WinRate         int      `json:"winRate"` // % of attempts
	AvgWinMS        int64    `json:"avgWinMs"`
	BestWinMS       int64    `json:"bestWinMs"`
	AvgLeftProgress int      `json:"avgLeftProgress"` // % reached by attempts that did not win
	AvgDeaths       *float64 `json:"avgDeaths"`       // null when there were no attempts
	Stuck           int      `json:"stuck"`
}

type PlayerJSON struct {
	ID       int64      `json:"id"`
	Name     string     `json:"name"`
	Username string     `json:"username,omitempty"`
	Sessions int        `json:"sessions"`
	TotalMS  int64      `json:"totalMs"`
	Attempts int        `json:"attempts"`
	MaxWon   int        `json:"maxWon"`
	LastSeen *time.Time `json:"lastSeen"`
	Plat     string     `json:"plat,omitempty"`
	Lang     string     `json:"lang,omitempty"`
}

type HeroJSON struct {
	Hero     string `json:"hero"`
	Attempts int    `json:"attempts"`
	Wins     int    `json:"wins"`
}

type SessionJSON struct {
	SID      string        `json:"sid"`
	User     int64         `json:"user"`
	Name     string        `json:"name"`
	Username string        `json:"username,omitempty"`
	Start    time.Time     `json:"start"`
	MS       int64         `json:"ms"`
	Tries    []AttemptJSON `json:"tries"`
}

type AttemptJSON struct {
	AID      int       `json:"aid"`
	Level    int       `json:"level"`
	Hero     string    `json:"hero"`
	Start    time.Time `json:"start"`
	Result   string    `json:"result"` // win | quit | close
	MS       int64     `json:"ms"`
	Progress int       `json:"progress"`
	Deaths   int       `json:"deaths"`
}

// JSON converts the aggregated view to the API shape.
func (v StatsView) JSON() StatsJSON {
	out := StatsJSON{
		Now: v.Now.UTC(), TZ: "UTC", MaxLevel: maxLevel, LevelNames: levelNames(),
		Players: v.Players, PlayersToday: v.PlayersTd, Players7d: v.Players7d,
		Sessions: v.Sessions, TotalMS: v.TotalMS, AvgSessionMS: v.AvgSession,
		Days: []DayJSON{}, Levels: []LevelJSON{}, PlayerRows: []PlayerJSON{}, Heroes: []HeroJSON{}, Recent: []SessionJSON{},
	}
	if v.Loc != nil {
		out.TZ = v.Loc.String()
	}
	for _, d := range v.Days {
		out.Days = append(out.Days, DayJSON{Day: d.Day, Players: d.Players, NewPlayers: d.NewPlayers, Sessions: d.Sessions, PlayMS: d.PlayMS})
	}
	for _, l := range v.Levels {
		lj := LevelJSON{Level: l.Level, Attempts: l.Attempts, Players: l.Players, Winners: l.Winners, Wins: l.Wins, Quits: l.Quits,
			Closes: l.Closes, WinRate: l.WinRate, AvgWinMS: l.AvgWin, BestWinMS: l.BestWin, AvgLeftProgress: l.AvgLeftProgress, Stuck: l.Stuck}
		if f, err := strconv.ParseFloat(l.AvgDeaths, 64); err == nil {
			lj.AvgDeaths = &f
		}
		out.Levels = append(out.Levels, lj)
	}
	usernames := map[int64]string{}
	for _, p := range v.PlayerRows {
		pj := PlayerJSON{ID: p.ID, Name: p.Name, Username: p.Username, Sessions: p.Sessions, TotalMS: p.TotalMS, Attempts: p.Attempts, MaxWon: p.MaxWon, Plat: p.Plat, Lang: p.Lang}
		if !p.LastSeen.IsZero() {
			t := p.LastSeen.UTC()
			pj.LastSeen = &t
		}
		usernames[p.ID] = p.Username
		out.PlayerRows = append(out.PlayerRows, pj)
	}
	for _, h := range v.Heroes {
		out.Heroes = append(out.Heroes, HeroJSON{Hero: h.Hero, Attempts: h.Attempts, Wins: h.Wins})
	}
	for _, s := range v.Recent {
		sj := SessionJSON{SID: s.SID, User: s.User, Name: v.Names[s.User], Username: usernames[s.User], Start: s.Start.UTC(), MS: s.MS, Tries: []AttemptJSON{}}
		for _, a := range s.Tries {
			sj.Tries = append(sj.Tries, AttemptJSON{AID: a.AID, Level: a.Level, Hero: a.Hero, Start: a.Start.UTC(), Result: a.Result, MS: a.MS, Progress: a.Progress, Deaths: a.Deaths})
		}
		out.Recent = append(out.Recent, sj)
	}
	return out
}

func (out *StatsJSON) addActivity(a Activity) {
	out.DAU, out.WAU, out.MAU = a.DAU, a.WAU, a.MAU
	out.Retention = make([]RetentionJSON, 0, len(a.Retention))
	for _, r := range a.Retention {
		out.Retention = append(out.Retention, RetentionJSON{Day: r.Day, Cohort: r.Cohort, Returned: r.Returned})
	}
}

func (out *StatsJSON) addModes(m Modes) {
	counts := func(rows []CountRow) []CountJSON {
		js := make([]CountJSON, 0, len(rows))
		for _, r := range rows {
			js = append(js, CountJSON{Key: r.Key, Players: r.Players})
		}
		return js
	}
	out.Platforms, out.Langs, out.Controls = counts(m.Platforms), counts(m.Langs), counts(m.Controls)
	out.Matches = make([]MatchJSON, 0, len(m.Matches))
	for _, r := range m.Matches {
		out.Matches = append(out.Matches, MatchJSON{Mode: r.Mode, Matches: r.Matches, Wins: r.Wins, Losses: r.Losses, Quits: r.Quits, Players: r.Players})
	}
	out.Coop = CoopJSON{Attempts: m.Coop.Attempts, Wins: m.Coop.Wins, Players: m.Coop.Players}
}
