package main

import "strings"

// Bot replies to players in their Telegram language (uk is the source text; ru/be users get uk).
// Admin messages stay Ukrainian.

func langOf(code string) string {
	c := strings.ToLower(code)
	if len(c) > 2 {
		c = c[:2]
	}
	switch c {
	case "en", "it":
		return c
	case "uk", "ru", "be", "":
		return "uk"
	}
	return "en"
}

// L translates a Ukrainian bot text; unknown texts stay as they are.
func L(lang, uk string) string {
	if d, ok := botTexts[langOf(lang)]; ok {
		if s, ok := d[uk]; ok {
			return s
		}
	}
	return uk
}

const (
	txStart      = "Привіт! Це бот гри «Кубічні історії»: пригоди Сави, Ілюші, Аліси і друзів у кубічному світі.\n\nНатисни «Грати», щоб почати. Якщо є питання чи проблема з оплатою, напиши /paysupport."
	txPaySupport = "Допомога з оплатою.\n\nЯкщо скін не з'явився після оплати або ти купив його випадково, просто напиши тут, що сталося. Повідомлення отримає Артем, автор гри, і відповість у цьому чаті.\n\nЯкщо покупку зроблено випадково, ми повернемо зірки: вони прийдуть назад на твій рахунок у Telegram, а скін знову закриється."
	txPrivacy    = "Політика конфіденційності гри: "
	txTerms      = "Умови покупок.\n\nУ грі можна купити скіни героїв за Telegram Stars. Скін відкривається одразу після оплати і лишається назавжди. Ті самі скіни можна відкрити безкоштовно, якщо пройти гру до кінця. Оплату проводить Telegram, ми не бачимо даних картки. Повернення: /paysupport. Політика конфіденційності: "
	txCommands   = "Команди: /start, /paysupport, /privacy, /terms"
	txRelayed    = "Дякую! Передав Артему, він відповість тут."
	txPressPlay  = "Натисни «Грати», щоб почати гру."
	txPlay       = "Грати"
	txThanks     = "Дякую за покупку! Скін «%s» уже чекає в гардеробі гри."
	txRefunded   = "Повернули %d ⭐ за «%s». Скін у грі знову закрито."
	txReplyFrom  = "Відповідь від Артема:\n"
	txGeneric    = "Не вдалося оформити покупку. Відкрий гардероб у грі і спробуй ще раз."
	txOtherUser  = "Цей рахунок створено для іншого гравця. Відкрий гардероб у своїй грі."
	txPaid       = "Цей рахунок уже оплачено."
	txExpired    = "Рахунок застарів. Відкрий гардероб у грі і натисни «Купити» ще раз."
	txPrice      = "Ціна змінилась. Відкрий гардероб у грі ще раз."
	txOwned      = "Цей скін у тебе вже є, платити ще раз не треба."
)

var botTexts = map[string]map[string]string{
	"en": {
		txStart:      "Hi! This is the bot of «Cube Stories»: the adventures of Sava, Ilyusha, Alisa and friends in a cube world.\n\nTap «Play» to start. If you have a question or a payment problem, send /paysupport.",
		txPaySupport: "Payment help.\n\nIf a skin didn't appear after paying, or you bought it by accident, just write here what happened. Artem, the author of the game, will get the message and answer in this chat.\n\nIf the purchase was an accident, we'll refund the stars: they go back to your Telegram balance and the skin gets locked again.",
		txPrivacy:    "Game privacy policy: ",
		txTerms:      "Purchase terms.\n\nIn the game you can buy hero skins for Telegram Stars. A skin unlocks right after payment and stays forever. The same skins can be unlocked for free by finishing the game. Telegram handles the payment, we never see card data. Refunds: /paysupport. Privacy policy: ",
		txCommands:   "Commands: /start, /paysupport, /privacy, /terms",
		txRelayed:    "Thanks! I passed it to Artem, he'll answer here.",
		txPressPlay:  "Tap «Play» to start the game.",
		txPlay:       "Play",
		txThanks:     "Thanks for your purchase! The «%s» skin is waiting in the game wardrobe.",
		txRefunded:   "Refunded %d ⭐ for «%s». The skin is locked again in the game.",
		txReplyFrom:  "Reply from Artem:\n",
		txGeneric:    "Couldn't complete the purchase. Open the wardrobe in the game and try again.",
		txOtherUser:  "This invoice was made for another player. Open the wardrobe in your own game.",
		txPaid:       "This invoice is already paid.",
		txExpired:    "The invoice has expired. Open the wardrobe in the game and tap «Buy» again.",
		txPrice:      "The price has changed. Open the wardrobe in the game again.",
		txOwned:      "You already have this skin, no need to pay again.",
	},
	"it": {
		txStart:      "Ciao! Questo è il bot di «Storie di Cubi»: le avventure di Sava, Ilyusha, Alisa e amici in un mondo di cubi.\n\nTocca «Gioca» per iniziare. Se hai una domanda o un problema con il pagamento, scrivi /paysupport.",
		txPaySupport: "Aiuto con il pagamento.\n\nSe la skin non è apparsa dopo il pagamento o l'hai comprata per sbaglio, scrivi qui cosa è successo. Il messaggio arriverà ad Artem, l'autore del gioco, che risponderà in questa chat.\n\nSe l'acquisto è stato per sbaglio, rimborsiamo le stelle: tornano sul tuo saldo Telegram e la skin si blocca di nuovo.",
		txPrivacy:    "Informativa sulla privacy del gioco: ",
		txTerms:      "Condizioni di acquisto.\n\nNel gioco puoi comprare skin degli eroi con le Telegram Stars. La skin si sblocca subito dopo il pagamento e resta per sempre. Le stesse skin si possono sbloccare gratis finendo il gioco. Il pagamento è gestito da Telegram, non vediamo i dati della carta. Rimborsi: /paysupport. Privacy: ",
		txCommands:   "Comandi: /start, /paysupport, /privacy, /terms",
		txRelayed:    "Grazie! L'ho passato ad Artem, ti risponderà qui.",
		txPressPlay:  "Tocca «Gioca» per iniziare il gioco.",
		txPlay:       "Gioca",
		txThanks:     "Grazie per l'acquisto! La skin «%s» ti aspetta nel guardaroba del gioco.",
		txRefunded:   "Rimborsate %d ⭐ per «%s». La skin nel gioco è di nuovo bloccata.",
		txReplyFrom:  "Risposta da Artem:\n",
		txGeneric:    "Acquisto non riuscito. Apri il guardaroba nel gioco e riprova.",
		txOtherUser:  "Questa fattura è per un altro giocatore. Apri il guardaroba nel tuo gioco.",
		txPaid:       "Questa fattura è già pagata.",
		txExpired:    "La fattura è scaduta. Apri il guardaroba nel gioco e tocca di nuovo «Compra».",
		txPrice:      "Il prezzo è cambiato. Apri di nuovo il guardaroba nel gioco.",
		txOwned:      "Hai già questa skin, non serve pagare di nuovo.",
	},
}
