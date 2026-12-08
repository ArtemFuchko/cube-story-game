package main

import (
	"reflect"
	"testing"
	"time"
)

func TestBuildActivity(t *testing.T) {
	now := time.Date(2026, 12, 8, 12, 0, 0, 0, time.UTC)
	day := func(n int) time.Time { return now.AddDate(0, 0, -n) }
	evs := []Event{
		{User: 1, At: day(40), Type: "session_start"}, // first day 40 days ago, back on day 1 and day 30
		{User: 1, At: day(39), Type: "session_start"},
		{User: 1, At: day(10), Type: "session_start"},
		{User: 2, At: day(8), Type: "session_start"}, // back on day 7 only
		{User: 2, At: day(1), Type: "session_start"},
		{User: 3, At: day(0), Type: "session_start"}, // new today: in no cohort yet
	}
	got := BuildActivity(evs, now, time.UTC)
	want := Activity{DAU: 1, WAU: 2, MAU: 3, Retention: []RetentionRow{
		{Day: 1, Cohort: 2, Returned: 1},
		{Day: 7, Cohort: 2, Returned: 1},
		{Day: 30, Cohort: 1, Returned: 1},
	}}
	if !reflect.DeepEqual(want, got) {
		t.Fatalf("BuildActivity:\nwant %+v\ngot  %+v", want, got)
	}
}

func TestNewPlayersByDay(t *testing.T) {
	d := func(day int) time.Time { return time.Date(2026, 12, day, 12, 0, 0, 0, time.UTC) }
	evs := []Event{
		{User: 1, At: d(1)},
		{User: 1, At: d(5)}, // a later visit does not make the player new again
		{User: 2, At: d(5)},
		{User: 3, At: d(5)},
	}
	if got, want := newPlayersByDay(evs, time.UTC), map[string]int{"2026-12-01": 1, "2026-12-05": 2}; !reflect.DeepEqual(want, got) {
		t.Fatalf("newPlayersByDay: want %v, got %v", want, got)
	}
}

func TestFilterEvents(t *testing.T) {
	now := time.Date(2026, 12, 8, 12, 0, 0, 0, time.UTC)
	evs := []Event{
		{User: 1, At: now.AddDate(0, 0, -20), Type: "session_start", Plat: "android"},
		{User: 1, At: now.AddDate(0, 0, -2), Type: "session_start", Plat: "ios"}, // the last launch decides
		{User: 2, At: now.AddDate(0, 0, -1), Type: "session_start", Plat: "android"},
	}
	tests := []struct {
		name  string
		from  time.Time
		plat  string
		users []int64
	}{
		{"all", time.Time{}, "", []int64{1, 1, 2}},
		{"last_7_days", now.AddDate(0, 0, -7), "", []int64{1, 2}},
		{"ios_players", time.Time{}, "ios", []int64{1, 1}},
		{"android_last_7_days", now.AddDate(0, 0, -7), "android", []int64{2}},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			var users []int64
			for _, e := range filterEvents(evs, tc.from, tc.plat) {
				users = append(users, e.User)
			}
			if !reflect.DeepEqual(tc.users, users) {
				t.Fatalf("filterEvents(from=%v, plat=%q) users: want %v, got %v", tc.from, tc.plat, tc.users, users)
			}
		})
	}
}

func TestBuildModes(t *testing.T) {
	evs := []Event{
		{User: 1, Type: "session_start", Plat: "ios", Lang: "uk"},
		{User: 2, Type: "session_start", Plat: "android", Lang: "en"},
		{User: 3, Type: "session_start"},
		{User: 1, Type: "ctl", Result: "buttons"},
		{User: 1, Type: "ctl", Result: "stick"},
		{User: 1, Type: "match_end", Mode: "bot", Result: "win"},
		{User: 1, Type: "match_end", Mode: "bot", Result: "loss"},
		{User: 2, Type: "match_end", Mode: "bot", Result: "quit"},
		{User: 2, Type: "match_end", Mode: "quick", Result: "win"},
		{User: 1, Type: "level_start", Mode: "coop"},
		{User: 1, Type: "level_end", Mode: "coop", Result: "win"},
		{User: 2, Type: "level_start", Mode: "coop"},
		{User: 2, Type: "level_start"},
	}
	want := Modes{
		Platforms: []CountRow{{Key: "android", Players: 1}, {Key: "ios", Players: 1}},
		Langs:     []CountRow{{Key: "en", Players: 1}, {Key: "uk", Players: 1}},
		Controls:  []CountRow{{Key: "stick", Players: 1}},
		Matches: []MatchRow{
			{Mode: "bot", Matches: 3, Wins: 1, Losses: 1, Quits: 1, Players: 2},
			{Mode: "quick", Matches: 1, Wins: 1, Players: 1},
		},
		Coop: CoopRow{Attempts: 2, Wins: 1, Players: 2},
	}
	if got := BuildModes(evs); !reflect.DeepEqual(want, got) {
		t.Fatalf("BuildModes:\nwant %+v\ngot  %+v", want, got)
	}
}

func TestStuckLevels(t *testing.T) {
	atts := []*Attempt{
		{User: 1, Level: 1, Result: "win"},
		{User: 1, Level: 2, Result: "quit"}, // stuck on 2
		{User: 2, Level: 3, Result: "win"},
		{User: 2, Level: 3, Result: "close"}, // replays a won level: not stuck
		{User: 3, Level: 2, Result: "close"}, // stuck on 2
	}
	if got, want := stuckLevels(atts), map[int]int{2: 2}; !reflect.DeepEqual(want, got) {
		t.Fatalf("stuckLevels: want %v, got %v", want, got)
	}
}

func TestEventPlatLangMode(t *testing.T) {
	tests := []struct {
		name string
		e    Event
		ok   bool
	}{
		{"session_with_plat_and_lang", Event{Type: "session_start", SID: "abcdef12", Plat: "android", Lang: "uk"}, true},
		{"coop_level_start", Event{Type: "level_start", SID: "abcdef12", AID: 1, Level: 3, Mode: "coop"}, true},
		{"plat_on_level_event", Event{Type: "level_start", SID: "abcdef12", AID: 1, Level: 3, Plat: "ios"}, false},
		{"unknown_level_mode", Event{Type: "level_start", SID: "abcdef12", AID: 1, Level: 3, Mode: "solo"}, false},
		{"coop_on_snap", Event{Type: "snap", SID: "abcdef12", Mode: "coop"}, false},
		{"bad_plat", Event{Type: "session_start", SID: "abcdef12", Plat: "iOS 18"}, false},
		{"bad_lang", Event{Type: "session_start", SID: "abcdef12", Lang: "ukr-UA"}, false},
		{"plat_on_match", Event{Type: "match_start", SID: "abcdef12", AID: 1, Level: 1, Mode: "bot", Plat: "ios"}, false},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if err := tc.e.valid(); (err == nil) != tc.ok {
				t.Fatalf("valid(%+v) = %v, want ok=%v", tc.e, err, tc.ok)
			}
		})
	}
}
