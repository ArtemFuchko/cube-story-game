package main

import "net/http"

// handlePrivacy serves the privacy policy (its URL is set in BotFather, see README).
func (s *Server) handlePrivacy(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	_, _ = w.Write([]byte(privacyHTML))
}

const privacyHTML = `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Кубічні історії: політика конфіденційності</title>
<style>
  :root{--bg:#1e1420;--card:#2c2238;--ink:#f4eefa;--muted:#b9aecb;--gold:#ffd23f;--line:#4a3c5c}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
  main{max-width:760px;margin:0 auto;padding:28px 18px 60px}
  h1{color:var(--gold);font-size:28px;line-height:1.2;margin:0 0 4px}
  h2{font-size:19px;margin:26px 0 6px;color:var(--gold)}
  .sub{color:var(--muted);margin:0 0 18px}
  section{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:6px 22px 18px;margin:18px 0}
  ul{padding-left:20px;margin:6px 0}
  li{margin:4px 0}
  a{color:#9ff6ff}
  .lang{display:flex;gap:10px;margin:10px 0 0}
  .lang a{background:var(--card);border:2px solid var(--line);border-radius:999px;padding:4px 14px;text-decoration:none;color:var(--ink)}
  footer{color:var(--muted);font-size:14px;margin-top:24px}
</style>
</head>
<body>
<main>
<h1>Кубічні історії</h1>
<p class="sub">Політика конфіденційності · Privacy policy</p>
<nav class="lang"><a href="#uk">Українська</a><a href="#en">English</a></nav>

<section id="uk">
<h2>Хто ми</h2>
<p>«Кубічні історії» це невелика дитяча гра в Telegram (бот <a href="https://t.me/cube_story_game_bot">@cube_story_game_bot</a>). Її зробив Артем як сімейний проєкт. З будь-якими питаннями пиши боту, Артем відповідає там.</p>
<h2>Що ми зберігаємо</h2>
<ul>
<li>Дані Telegram-акаунту, які Telegram передає грі: id, ім'я, username.</li>
<li>Фото профілю: сервер бере його через Telegram і тримає копію до доби, щоб показати в таблиці рекордів.</li>
<li>Прогрес і рекорди: пройдені рівні, найкращий час, діаманти, зірки, список друзів, які прийшли за запрошенням.</li>
<li>Події гри: запуск, початок і кінець рівня, скільки часу граєш. Це потрібно, щоб бачити, де гра заскладна, і робити її кращою.</li>
<li>Покупки: який скін куплено, скільки зірок, коли, і номер платежу Telegram (він потрібен для повернення).</li>
</ul>
<p>Частина прогресу також зберігається на твоєму пристрої і в хмарному сховищі Telegram (CloudStorage).</p>
<h2>Навіщо</h2>
<p>Щоб працювали таблиця рекордів, гра з друзями, покупки й повернення, і щоб покращувати гру. Реклами немає, профілів для реклами ми не будуємо.</p>
<h2>Де і як довго</h2>
<p>Дані лежать на нашому сервері в Україні. Зберігаємо їх, поки працює гра, або доки ти не попросиш видалити. Записи про покупки зберігаємо, поки вони потрібні для повернень і обліку.</p>
<h2>Кому передаємо</h2>
<p>Нікому. Ми не продаємо і не передаємо дані третім особам. Оплату зірками (Telegram Stars) повністю проводить Telegram: ми не бачимо жодних платіжних даних, лише факт оплати і її номер.</p>
<h2>Видалення і зв'язок</h2>
<p>Щоб видалити свої дані або поставити питання, напиши боту <a href="https://t.me/cube_story_game_bot">@cube_story_game_bot</a>. Питання про оплату: команда /paysupport.</p>
<h2>Діти</h2>
<p>Гра для дітей, які грають разом з дорослими. Покупки робить власник Telegram-акаунту. Якщо дитина купила щось випадково, напиши /paysupport, і ми повернемо зірки.</p>
</section>

<section id="en" lang="en">
<h2>Who we are</h2>
<p>“Cube Stories” (Кубічні історії) is a small kids' game in Telegram (bot <a href="https://t.me/cube_story_game_bot">@cube_story_game_bot</a>), made by Artem as a family project. For any question, message the bot; Artem answers there.</p>
<h2>What we store</h2>
<ul>
<li>Telegram account data that Telegram passes to the game: id, name, username.</li>
<li>Profile photo: fetched via Telegram and cached for up to a day to show it on the leaderboard.</li>
<li>Progress and records: finished levels, best times, diamonds, stars, friends who joined via your invite.</li>
<li>Gameplay events: app launch, level start and end, play time. We use them to see where the game is too hard and improve it.</li>
<li>Purchases: which skin, how many Stars, when, and the Telegram payment id (needed for refunds).</li>
</ul>
<p>Some progress is also kept on your device and in Telegram CloudStorage.</p>
<h2>Why</h2>
<p>To run the leaderboard, playing with friends, purchases and refunds, and to improve the game. No ads and no ad profiling.</p>
<h2>Where and how long</h2>
<p>Data is stored on our server in Ukraine for as long as the game runs or until you ask us to delete it. Purchase records are kept as long as needed for refunds and bookkeeping.</p>
<h2>Sharing</h2>
<p>We do not sell or share data with third parties. Payments in Telegram Stars are processed entirely by Telegram; we never see payment details, only that a payment happened and its id.</p>
<h2>Deletion and contact</h2>
<p>To delete your data or ask anything, message <a href="https://t.me/cube_story_game_bot">@cube_story_game_bot</a>. For payment issues use /paysupport.</p>
<h2>Children</h2>
<p>The game is for children playing together with adults. Purchases are made by the owner of the Telegram account. If a child bought something by accident, write /paysupport and we will refund the Stars.</p>
</section>

<footer>Оновлено / Updated: 4.12.2026</footer>
</main>
</body>
</html>
`
