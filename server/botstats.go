package main

import (
	"fmt"
	"html"
	"log"
	"sort"
	"strings"
	"time"
)

// Admin-only /stats in the bot: a short summary with buttons «За день / За тиждень / За місяць».

var statsPeriods = []struct{ Key, Label, Title string }{
	{"day", "За день", "сьогодні"},
	{"week", "За тиждень", "за 7 днів"},
	{"month", "За місяць", "за 30 днів"},
}

func statsKeyboard(active string) map[string]any {
	row := []map[string]string{}
	for _, p := range statsPeriods {
		t := p.Label
		if p.Key == active {
			t = "• " + t + " •"
		}
		row = append(row, map[string]string{"text": t, "callback_data": "stats:" + p.Key})
	}
	return map[string]any{"inline_keyboard": [][]map[string]string{row}}
}

func periodStart(key string, now time.Time, loc *time.Location) (time.Time, string) {
	n := now.In(loc)
	switch key {
	case "week":
		return now.Add(-7 * 24 * time.Hour), "за 7 днів"
	case "month":
		return now.Add(-30 * 24 * time.Hour), "за 30 днів"
	default:
		return time.Date(n.Year(), n.Month(), n.Day(), 0, 0, 0, 0, loc), "сьогодні"
	}
}

func (s *Server) botStatsReport(key string) string {
	loc, err := time.LoadLocation("Europe/Rome")
	if err != nil {
		loc = time.UTC
	}
	now := s.now()
	since, title := periodStart(key, now, loc)
	evs, err := s.events.ReadAll()
	if err != nil {
		log.Printf("bot stats: %v", err)
		return "Не вдалося прочитати статистику."
	}
	first := map[int64]time.Time{}
	active := map[int64]bool{}
	for _, e := range evs {
		if f, ok := first[e.User]; !ok || e.At.Before(f) {
			first[e.User] = e.At
		}
		if !e.At.Before(since) {
			active[e.User] = true
		}
	}
	// controls: how often players switch from the joystick back to buttons (and to the joystick again)
	var toButtons, toStick int
	btnUsers := map[int64]bool{}
	for _, e := range evs {
		if e.Type != "ctl" || e.At.Before(since) {
			continue
		}
		if e.Result == "buttons" {
			toButtons++
			btnUsers[e.User] = true
		} else {
			toStick++
		}
	}
	newPlayers := 0
	for _, f := range first {
		if !f.Before(since) {
			newPlayers++
		}
	}
	sessions, atts := buildSessions(evs)
	var nSess int
	var playMS int64
	for _, ss := range sessions {
		if !ss.Start.Before(since) {
			nSess++
			playMS += ss.MS
		}
	}
	type lv struct{ tries, wins, quits, closes int }
	levels := map[int]*lv{}
	var tries, wins int
	for _, a := range atts {
		if a.Start.Before(since) {
			continue
		}
		l := levels[a.Level]
		if l == nil {
			l = &lv{}
			levels[a.Level] = l
		}
		tries++
		l.tries++
		switch a.Result {
		case "win":
			wins++
			l.wins++
		case "quit":
			l.quits++
		default:
			l.closes++
		}
	}
	var buys, stars, gemSkins int
	if s.shop != nil {
		for _, u := range s.shop.GemUnlocks() {
			if !u.At.Before(since) {
				gemSkins++
			}
		}
		for _, p := range s.shop.Purchases() {
			if !p.At.Before(since) && !p.Refunded {
				buys++
				stars += p.Amount
			}
		}
	}
	var b strings.Builder
	fmt.Fprintf(&b, "📊 <b>Статистика %s</b>\n\n", html.EscapeString(title))
	fmt.Fprintf(&b, "👥 Гравців: <b>%d</b> (нових: %d)\n", len(active), newPlayers)
	fmt.Fprintf(&b, "🚀 Запусків: <b>%d</b>\n", nSess)
	avg := int64(0)
	if nSess > 0 {
		avg = playMS / int64(nSess)
	}
	fmt.Fprintf(&b, "⏱ Час у грі: <b>%s</b> (в середньому %s)\n", botDur(playMS), botDur(avg))
	fmt.Fprintf(&b, "🎮 Спроб рівнів: <b>%d</b>, пройдено: %d\n", tries, wins)
	fmt.Fprintf(&b, "⭐ Покупок: <b>%d</b> на %d ⭐\n", buys, stars)
	fmt.Fprintf(&b, "🕹 На кнопки: <b>%d</b> разів (гравців: %d), назад на джойстик: %d\n", toButtons, len(btnUsers), toStick)
	if gemSkins > 0 {
		fmt.Fprintf(&b, "◆ Скінів за діаманти: <b>%d</b>\n", gemSkins)
	}
	if len(levels) > 0 {
		keys := make([]int, 0, len(levels))
		for k := range levels {
			keys = append(keys, k)
		}
		sort.Ints(keys)
		b.WriteString("\n<b>Рівні</b> (спроб / пройшли / вийшли / закрили)\n")
		for _, k := range keys {
			l := levels[k]
			fmt.Fprintf(&b, "Рівень %d: %d / %d / %d / %d\n", k, l.tries, l.wins, l.quits, l.closes)
		}
	}
	if s.cfg.PublicURL != "" {
		fmt.Fprintf(&b, "\nДетально: %s/stats", strings.TrimRight(s.cfg.PublicURL, "/"))
	}
	return b.String()
}

type tgCallback struct {
	ID      string     `json:"id"`
	From    TgUser     `json:"from"`
	Data    string     `json:"data"`
	Message *tgMessage `json:"message"`
}

func (s *Server) onCallback(q tgCallback) {
	answer := map[string]any{"callback_query_id": q.ID}
	defer func() {
		if err := s.tgCall("answerCallbackQuery", answer, nil); err != nil {
			log.Printf("answerCallbackQuery: %v", err)
		}
	}()
	key, ok := strings.CutPrefix(q.Data, "stats:")
	if !ok || s.cfg.AdminID == 0 || q.From.ID != s.cfg.AdminID || q.Message == nil {
		return
	}
	err := s.tgCall("editMessageText", map[string]any{
		"chat_id": q.Message.Chat.ID, "message_id": q.Message.MessageID,
		"text": s.botStatsReport(key), "parse_mode": "HTML",
		"link_preview_options": map[string]bool{"is_disabled": true},
		"reply_markup":         statsKeyboard(key),
	}, nil)
	if err != nil && !strings.Contains(err.Error(), "not modified") {
		log.Printf("editMessageText: %v", err)
	}
}

func botDur(ms int64) string {
	s := ms / 1000
	switch {
	case s <= 0:
		return "0 хв"
	case s < 3600:
		return fmt.Sprintf("%d:%02d", s/60, s%60)
	default:
		return fmt.Sprintf("%d год %02d хв", s/3600, s/60%60)
	}
}
