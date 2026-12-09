package main

// Telegram bot side: webhook for payments (pre_checkout_query, successful_payment,
// refunded_payment), the commands Telegram requires for Stars (/paysupport, /terms),
// a tiny support relay to the admin and admin-only /refund and /sales.

import (
	"bytes"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"io"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// tgCall POSTs a Bot API method with a JSON body and decodes "result" into out (if not nil).
// Errors never contain the request URL, so the token cannot leak into logs.
func (s *Server) tgCall(method string, params any, out any) error {
	b, err := json.Marshal(params)
	if err != nil {
		return err
	}
	resp, err := s.http.Post(s.tgAPI+"/bot"+s.cfg.BotToken+"/"+method, "application/json", bytes.NewReader(b))
	if err != nil {
		var ue *url.Error
		if errors.As(err, &ue) {
			err = ue.Err
		}
		return fmt.Errorf("%s: %v", method, err)
	}
	defer resp.Body.Close()
	var r struct {
		OK          bool            `json:"ok"`
		Result      json.RawMessage `json:"result"`
		Description string          `json:"description"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&r); err != nil {
		return fmt.Errorf("%s: status %d: %v", method, resp.StatusCode, err)
	}
	if !r.OK {
		return fmt.Errorf("%s: %s", method, r.Description)
	}
	if out != nil {
		return json.Unmarshal(r.Result, out)
	}
	return nil
}

// webhookSecret is sent by Telegram in X-Telegram-Bot-Api-Secret-Token on every update.
func (s *Server) webhookSecret() string {
	return hex.EncodeToString(s.derivedKey("webhook"))[:32]
}

const gameLink = "https://t.me/cube_story_game_bot/game"

// setupBot points the bot's webhook at this server and publishes the command list.
func (s *Server) setupBot() error {
	if s.cfg.PublicURL == "" {
		return nil
	}
	if err := s.tgCall("setWebhook", map[string]any{
		"url":             strings.TrimRight(s.cfg.PublicURL, "/") + "/tg/webhook",
		"secret_token":    s.webhookSecret(),
		"allowed_updates": []string{"message", "pre_checkout_query", "callback_query", "inline_query"},
	}, nil); err != nil {
		return err
	}
	cmds := func(start, pay, priv, terms string) []map[string]string {
		return []map[string]string{{"command": "start", "description": start}, {"command": "paysupport", "description": pay},
			{"command": "privacy", "description": priv}, {"command": "terms", "description": terms}}
	}
	// default menu in Ukrainian, plus English and Italian for players with those Telegram languages
	for _, c := range []struct {
		lang string
		list []map[string]string
	}{
		{"", cmds("Почати гру", "Допомога з оплатою і повернення", "Політика конфіденційності", "Умови покупок")},
		{"en", cmds("Start the game", "Payment help and refunds", "Privacy policy", "Purchase terms")},
		{"it", cmds("Inizia il gioco", "Aiuto con pagamenti e rimborsi", "Informativa sulla privacy", "Condizioni di acquisto")},
	} {
		p := map[string]any{"commands": c.list}
		if c.lang != "" {
			p["language_code"] = c.lang
		}
		if err := s.tgCall("setMyCommands", p, nil); err != nil {
			return err
		}
	}
	return nil
}

// ---------------- update types (only the fields we use) ----------------

type tgChat struct {
	ID   int64  `json:"id"`
	Type string `json:"type"`
}

type tgMessage struct {
	MessageID         int64                `json:"message_id"`
	From              *TgUser              `json:"from"`
	Chat              tgChat               `json:"chat"`
	Text              string               `json:"text"`
	ReplyTo           *tgMessage           `json:"reply_to_message"`
	SuccessfulPayment *tgSuccessfulPayment `json:"successful_payment"`
	RefundedPayment   *tgSuccessfulPayment `json:"refunded_payment"`
}

type tgSuccessfulPayment struct {
	Currency                string `json:"currency"`
	TotalAmount             int    `json:"total_amount"`
	InvoicePayload          string `json:"invoice_payload"`
	TelegramPaymentChargeID string `json:"telegram_payment_charge_id"`
	ProviderPaymentChargeID string `json:"provider_payment_charge_id"`
}

type tgPreCheckout struct {
	ID             string `json:"id"`
	From           TgUser `json:"from"`
	Currency       string `json:"currency"`
	TotalAmount    int    `json:"total_amount"`
	InvoicePayload string `json:"invoice_payload"`
}

type tgUpdate struct {
	UpdateID         int64          `json:"update_id"`
	Message          *tgMessage     `json:"message"`
	PreCheckoutQuery *tgPreCheckout `json:"pre_checkout_query"`
	CallbackQuery    *tgCallback    `json:"callback_query"`
	InlineQuery      *tgInlineQuery `json:"inline_query"`
}

type tgInlineQuery struct {
	ID   string `json:"id"`
	From TgUser `json:"from"`
}

// ---------------- webhook ----------------

func (s *Server) handleWebhook(w http.ResponseWriter, r *http.Request) {
	got := r.Header.Get("X-Telegram-Bot-Api-Secret-Token")
	if s.cfg.BotToken == "" || subtle.ConstantTimeCompare([]byte(got), []byte(s.webhookSecret())) != 1 {
		http.Error(w, "forbidden", http.StatusUnauthorized)
		return
	}
	var u tgUpdate
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&u); err != nil {
		http.Error(w, "bad json", http.StatusBadRequest)
		return
	}
	// a non-nil error means "store failed": answer 500 so Telegram redelivers the update
	if err := s.handleUpdate(u); err != nil {
		log.Printf("webhook update %d: %v", u.UpdateID, err)
		http.Error(w, "retry", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusOK)
}

func (s *Server) handleUpdate(u tgUpdate) error {
	switch {
	case u.PreCheckoutQuery != nil:
		s.answerPreCheckout(*u.PreCheckoutQuery)
	case u.CallbackQuery != nil:
		s.onCallback(*u.CallbackQuery)
	case u.InlineQuery != nil:
		s.onInlineQuery(*u.InlineQuery)
	case u.Message != nil && u.Message.SuccessfulPayment != nil:
		return s.onSuccessfulPayment(*u.Message)
	case u.Message != nil && u.Message.RefundedPayment != nil:
		return s.onRefundedPayment(*u.Message)
	case u.Message != nil:
		s.onMessage(*u.Message)
	}
	return nil
}

// checkPreCheckout returns "" if the payment may go ahead, else a message for the buyer.
func (s *Server) checkPreCheckout(q tgPreCheckout) string {
	lang := q.From.Lang
	generic := L(lang, txGeneric)
	p, err := s.parsePayload(q.InvoicePayload)
	if err != nil {
		return generic
	}
	o, ok := s.shop.Order(p.Order)
	it, known := shopItem(p.Item)
	switch {
	case !ok || !known || o.User != p.User || o.Item != p.Item:
		return generic
	case q.From.ID != p.User:
		return L(lang, txOtherUser)
	case o.Paid:
		return L(lang, txPaid)
	case s.now().Sub(o.Created) > orderTTL:
		return L(lang, txExpired)
	case q.Currency != ShopCurrency || q.TotalAmount != it.Price || o.Amount != it.Price:
		return L(lang, txPrice)
	case s.shop.Owns(p.User, p.Item):
		return L(lang, txOwned)
	}
	return ""
}

func (s *Server) answerPreCheckout(q tgPreCheckout) {
	params := map[string]any{"pre_checkout_query_id": q.ID, "ok": true}
	if msg := s.checkPreCheckout(q); msg != "" {
		params = map[string]any{"pre_checkout_query_id": q.ID, "ok": false, "error_message": msg}
	}
	if err := s.tgCall("answerPreCheckoutQuery", params, nil); err != nil {
		log.Printf("answerPreCheckoutQuery: %v", err)
	}
}

func (s *Server) onSuccessfulPayment(m tgMessage) error {
	sp := *m.SuccessfulPayment
	if sp.TelegramPaymentChargeID == "" || m.From == nil {
		return nil
	}
	pur := Purchase{ChargeID: sp.TelegramPaymentChargeID, ProviderChargeID: sp.ProviderPaymentChargeID, User: m.From.ID, Name: displayName(*m.From),
		Amount: sp.TotalAmount, Currency: sp.Currency, At: s.now()}
	p, err := s.parsePayload(sp.InvoicePayload)
	if err == nil && p.User == m.From.ID {
		pur.Item, pur.Order = p.Item, p.Order
	} else {
		// money was taken but the payload is not ours: keep the record so it can be refunded
		pur.Item = "unknown"
	}
	created, err := s.shop.RecordPayment(pur)
	if err != nil || !created {
		return err
	}
	title := pur.Item
	if it, ok := shopItem(pur.Item); ok {
		title = it.Title
		s.send(m.Chat.ID, fmt.Sprintf(L(m.From.Lang, txThanks), it.Title), gameButton(m.From.Lang))
	}
	s.notifyAdmin(fmt.Sprintf("Нова покупка: %s, %d ⭐\nВід: %s (id %d)\nЧек: <code>%s</code>",
		html.EscapeString(title), pur.Amount, html.EscapeString(pur.Name), pur.User, html.EscapeString(pur.ChargeID)))
	return nil
}

func (s *Server) onRefundedPayment(m tgMessage) error {
	_, err := s.shop.MarkRefunded(m.RefundedPayment.TelegramPaymentChargeID, s.now())
	return err
}

// ---------------- commands and support relay ----------------

func gameButton(lang string) map[string]any {
	return map[string]any{"inline_keyboard": [][]map[string]string{{{"text": L(lang, txPlay), "url": gameLink}}}}
}

const promoURL = "https://artemfuchko.github.io/cube-story-game/promo/"

// onInlineQuery answers «@cube_story_game_bot» typed in any chat with one game card that opens the Mini App.
func (s *Server) onInlineQuery(q tgInlineQuery) {
	card := map[string]any{"type": "photo", "id": "invite", "photo_url": promoURL + "invite.jpg", "thumbnail_url": promoURL + "invite_thumb.jpg",
		"photo_width": 1280, "photo_height": 720, "caption": L(q.From.Lang, txInvite), "reply_markup": gameButton(q.From.Lang)}
	if err := s.tgCall("answerInlineQuery", map[string]any{"inline_query_id": q.ID, "results": []any{card}, "cache_time": 300, "is_personal": true}, nil); err != nil {
		log.Printf("answerInlineQuery: %v", err)
	}
}

func (s *Server) send(chat int64, text string, markup map[string]any) {
	p := map[string]any{"chat_id": chat, "text": text, "parse_mode": "HTML", "link_preview_options": map[string]bool{"is_disabled": true}}
	if markup != nil {
		p["reply_markup"] = markup
	}
	if err := s.tgCall("sendMessage", p, nil); err != nil {
		log.Printf("sendMessage: %v", err)
	}
}

func (s *Server) notifyAdmin(text string) {
	if s.cfg.AdminID != 0 {
		s.send(s.cfg.AdminID, text, nil)
	}
}

func (s *Server) privacyURL() string { return strings.TrimRight(s.cfg.PublicURL, "/") + "/privacy" }

var relayIDRe = regexp.MustCompile(`\(id (\d+)\)`)

func (s *Server) onMessage(m tgMessage) {
	if m.Chat.Type != "private" || m.From == nil {
		return
	}
	text := strings.TrimSpace(m.Text)
	cmd, arg, _ := strings.Cut(text, " ")
	cmd, _, _ = strings.Cut(strings.ToLower(cmd), "@") // "/start@cube_story_game_bot"
	arg = strings.TrimSpace(arg)
	admin := s.cfg.AdminID != 0 && m.From.ID == s.cfg.AdminID
	lang := m.From.Lang
	who := fmt.Sprintf("%s (id %d)", html.EscapeString(displayName(*m.From)), m.From.ID)
	if m.From.Username != "" {
		who = fmt.Sprintf("%s @%s (id %d)", html.EscapeString(displayName(*m.From)), html.EscapeString(m.From.Username), m.From.ID)
	}

	switch {
	case cmd == "/start":
		s.send(m.Chat.ID, L(lang, txStart), gameButton(lang))
	case cmd == "/paysupport":
		s.send(m.Chat.ID, L(lang, txPaySupport), nil)
		s.notifyAdmin("Запит /paysupport від " + who)
	case cmd == "/privacy":
		s.send(m.Chat.ID, L(lang, txPrivacy)+s.privacyURL(), nil)
	case cmd == "/terms":
		s.send(m.Chat.ID, L(lang, txTerms)+s.privacyURL(), nil)
	case admin && cmd == "/stats":
		s.send(m.Chat.ID, s.botStatsReport("day"), statsKeyboard("day"))
	case admin && cmd == "/sales":
		s.send(m.Chat.ID, s.salesReport(), nil)
	case admin && cmd == "/refund":
		s.send(m.Chat.ID, s.adminRefund(arg), nil)
	case admin && cmd == "/reply":
		id, msg, _ := strings.Cut(arg, " ")
		s.send(m.Chat.ID, s.adminReply(id, msg), nil)
	case admin && m.ReplyTo != nil && relayIDRe.MatchString(m.ReplyTo.Text):
		s.send(m.Chat.ID, s.adminReply(relayIDRe.FindStringSubmatch(m.ReplyTo.Text)[1], text), nil)
	case admin:
		s.send(m.Chat.ID, "Команди адміна:\n/stats: статистика за день, тиждень або місяць\n/sales: покупки\n/refund &lt;чек&gt;: повернути зірки і забрати скін\n/reply &lt;id&gt; &lt;текст&gt;: відповісти гравцю (або просто відповідай на переслане повідомлення)", nil)
	case text == "" || strings.HasPrefix(text, "/"):
		s.send(m.Chat.ID, L(lang, txCommands), nil)
	case s.cfg.AdminID != 0:
		s.notifyAdmin("Повідомлення від " + who + ":\n" + html.EscapeString(text) + "\n\n<i>Відповідь на це повідомлення піде гравцю.</i>")
		s.send(m.Chat.ID, L(lang, txRelayed), nil)
	default:
		s.send(m.Chat.ID, L(lang, txPressPlay), gameButton(lang))
	}
}

func (s *Server) adminReply(idStr, msg string) string {
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil || strings.TrimSpace(msg) == "" {
		return "Формат: /reply &lt;id&gt; &lt;текст&gt;"
	}
	if err := s.tgCall("sendMessage", map[string]any{"chat_id": id, "text": "Відповідь від Артема:\n" + msg}, nil); err != nil {
		return "Не вдалося надіслати: " + html.EscapeString(err.Error())
	}
	return "Надіслано."
}

func (s *Server) adminRefund(chargeID string) string {
	if chargeID == "" {
		return "Формат: /refund &lt;чек&gt;. Номер чека є в /sales."
	}
	p, ok := s.shop.Purchase(chargeID)
	if !ok {
		return "Не знайшов покупку з таким чеком."
	}
	if p.Refunded {
		return "Цю покупку вже повернено."
	}
	if err := s.tgCall("refundStarPayment", map[string]any{"user_id": p.User, "telegram_payment_charge_id": p.ChargeID}, nil); err != nil {
		return "Telegram відмовив: " + html.EscapeString(err.Error())
	}
	if _, err := s.shop.MarkRefunded(p.ChargeID, s.now()); err != nil {
		log.Printf("mark refunded: %v", err)
	}
	title := p.Item
	if it, ok := shopItem(p.Item); ok {
		title = it.Title
	}
	s.send(p.User, fmt.Sprintf("Повернули %d ⭐ за «%s». Скін у грі знову закрито.", p.Amount, html.EscapeString(title)), nil)
	return fmt.Sprintf("Готово: повернув %d ⭐ гравцю %s, скін «%s» забрано.", p.Amount, html.EscapeString(p.Name), html.EscapeString(title))
}

func (s *Server) salesReport() string {
	sum := s.shop.Summary()
	var b strings.Builder
	fmt.Fprintf(&b, "<b>Покупки:</b> %d на %d ⭐, покупців: %d, повернень: %d\n", sum.Count, sum.Stars, sum.Buyers, sum.Refunded)
	if sum.GemUnlocks > 0 {
		fmt.Fprintf(&b, "<b>За діаманти:</b> %d скінів, гравців: %d, витрачено %d ◆ (не продажі)\n", sum.GemUnlocks, sum.GemPlayers, sum.GemsSpent)
	}
	loc, err := time.LoadLocation("Europe/Rome")
	if err != nil {
		loc = time.UTC
	}
	for i, p := range s.shop.Purchases() {
		if i == 15 {
			b.WriteString("…\n")
			break
		}
		title := p.Item
		if it, ok := shopItem(p.Item); ok {
			title = it.Title
		}
		mark := ""
		if p.Refunded {
			mark = " (повернено)"
		}
		fmt.Fprintf(&b, "\n%s %s (id %d): %s, %d ⭐%s\n<code>%s</code>\n", p.At.In(loc).Format("02.01 15:04"),
			html.EscapeString(p.Name), p.User, html.EscapeString(title), p.Amount, mark, html.EscapeString(p.ChargeID))
	}
	return b.String()
}
