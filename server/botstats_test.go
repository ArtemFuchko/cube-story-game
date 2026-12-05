package main

import (
	"fmt"
	"strings"
	"testing"
)

func TestBotStatsButtons(t *testing.T) {
	e := newShopEnv(t, 99)
	sec := e.srv.webhookSecret()
	msg := func(from int64, text string) map[string]any {
		return map[string]any{"update_id": 1, "message": map[string]any{"message_id": 5, "from": map[string]any{"id": from, "first_name": "A"}, "chat": map[string]any{"id": from, "type": "private"}, "text": text}}
	}
	e.tg.reset()
	e.hook(msg(99, "/stats"), sec)
	c := e.tg.find("sendMessage")
	if len(c) != 1 || !strings.Contains(fmt.Sprint(c[0].Params["text"]), "Статистика сьогодні") || !strings.Contains(fmt.Sprint(c[0].Params["reply_markup"]), "stats:week") {
		t.Fatalf("admin /stats: %v", c)
	}
	e.tg.reset()
	e.hook(msg(7, "/stats"), sec)
	if c := e.tg.find("sendMessage"); len(c) != 1 || strings.Contains(fmt.Sprint(c[0].Params["text"]), "Статистика") {
		t.Fatalf("non-admin must not get stats: %v", c)
	}
	cb := func(from int64) map[string]any {
		return map[string]any{"update_id": 2, "callback_query": map[string]any{"id": "q1", "from": map[string]any{"id": from, "first_name": "A"}, "data": "stats:month",
			"message": map[string]any{"message_id": 5, "chat": map[string]any{"id": from, "type": "private"}}}}
	}
	e.tg.reset()
	e.hook(cb(99), sec)
	ed := e.tg.find("editMessageText")
	if len(ed) != 1 || !strings.Contains(fmt.Sprint(ed[0].Params["text"]), "за 30 днів") || len(e.tg.find("answerCallbackQuery")) != 1 {
		t.Fatalf("callback: %v / %v", ed, e.tg.calls)
	}
	e.tg.reset()
	e.hook(cb(7), sec)
	if len(e.tg.find("editMessageText")) != 0 || len(e.tg.find("answerCallbackQuery")) != 1 {
		t.Fatal("non-admin callback must be ignored but answered")
	}
}

func TestBotLang(t *testing.T) {
	if L("en-US", txPlay) != "Play" || L("it", txPlay) != "Gioca" || L("ru", txPlay) != txPlay || L("de", txPlay) != "Play" || L("", txPlay) != txPlay {
		t.Fatal("bot language mapping")
	}
}

func TestCtlEvent(t *testing.T) {
	for _, r := range []string{"buttons", "stick"} {
		e := Event{Type: "ctl", Result: r, SID: "abcdefgh12"}
		if err := e.valid(); err != nil {
			t.Fatalf("%s: %v", r, err)
		}
	}
	if (Event{Type: "ctl", Result: "x", SID: "abcdefgh12"}).valid() == nil {
		t.Fatal("bad ctl result accepted")
	}
}
