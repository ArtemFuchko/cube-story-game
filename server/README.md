# Сервер таблиці рекордів «Кубічні історії»

Невеликий сервер на Go, без зовнішніх залежностей: лише стандартна бібліотека. Він зберігає найкращі результати гравців і показує таблицю рекордів серед друзів.

## Що вміє
- `POST /api/score`: зберегти результат рівня (`level`, `time_ms`, `diamonds`, `stars`). Для кожного гравця й рівня лишається тільки найкращий: швидший, а при однаковому часі той, де більше діамантів.
- `GET /api/leaderboard?level=1&scope=friends|all`: таблиця рекордів рівня. `friends` означає тебе й друзів, `all` означає всіх гравців.
- `GET /api/avatar/<id>`: аватарка гравця з Telegram. Сервер сам бере її через Bot API (`getUserProfilePhotos`, потім `getFile`) і кешує на добу, тому токен нікуди не потрапляє.
- `POST /api/hello`: реєструє гравця, якщо він відкрив гру за посиланням-запрошенням.
- `GET /api/health`: перевірка, що сервер живий.

**Як сервер перевіряє гравця.** Кожен запит із гри має заголовок `X-Init-Data`, тобто `Telegram.WebApp.initData`. Сервер перевіряє його підпис за алгоритмом Telegram: HMAC-SHA256 із ключем `HMAC_SHA256("WebAppData", BOT_TOKEN)`. Ще він перевіряє, що дані свіжі, не старші за 24 години. Тому «намалювати» собі рекорд без Telegram неможливо. Крім того, сервер відкидає неправдоподібні результати, наприклад рівень, пройдений за 5 секунд.

**Як з'являються друзі.** Гравець натискає в грі «Запросити друга». Друг відкриває посилання `t.me/cube_story_game_bot/game?startapp=ref_<id>`, і сервер робить їх друзями в обидва боки.

**Де лежать дані.** Усе зберігається в іменованому томі Docker `game_data` (файли `scores.json`, `events.jsonl`, `avatars/`). Для гри з друзями цього достатньо, а якщо колись знадобиться SQLite чи Postgres, сховище легко замінити, бо весь код роботи з ним у `store.go`.

## Локально
```bash
cd server
go test ./...
BOT_TOKEN=123:abc DB_PATH=./data/scores.json AVATAR_DIR=./data/avatars ALLOWED_ORIGIN='*' go run .
```

## Деплой на VPS (Hetzner або будь-який інший)
1. **Створи сервер.** Візьми найменший Ubuntu 24.04 (CX22 чи подібний, приблизно 4 € на місяць) і додай свій SSH-ключ.
2. **Направ домен.** Потрібен піддомен, наприклад `api.твій-домен.com`. Додай для нього A-запис з IP сервера. Без домену Caddy не отримає HTTPS, а Telegram вимагає HTTPS.
3. **Встанови Docker:**
   ```bash
   ssh root@IP
   curl -fsSL https://get.docker.com | sh
   ```
4. **Забери код:**
   ```bash
   git clone https://github.com/ArtemFuchko/cube-story-game.git
   cd cube-story-game/server
   cp .env.example .env
   nano .env   # встав BOT_TOKEN від BotFather і DOMAIN=api.твій-домен.com
   ```
5. **Запусти:**
   ```bash
   docker compose up -d --build
   curl https://api.твій-домен.com/api/health   # має відповісти {"ok":true}
   ```
   Caddy сам отримає сертифікат Let's Encrypt.
6. **Увімкни таблицю в грі.** У `game.js` у рядку `const API_SERVER = ''` впиши `'https://api.твій-домен.com'`, закоміть і запуш. Після цього в грі з'являться кнопки «Рекорди» й «Запросити друга».
7. **Оновлення сервера:**
   ```bash
   git pull && docker compose up -d --build
   ```
   Резервна копія: `docker compose cp leaderboard:/data ./backup`.

**Безпека.** Токен бота зберігається тільки у файлі `.env` на сервері. Цей файл є в `.gitignore`, у репозиторій він не потрапляє. Якщо токен колись засвітився, отримай новий у BotFather командою `/revoke` і встав його в `.env`.

## Статистика

Гра надсилає події на `POST /api/event` (запуск, старт рівня, перемога або вихід, знімок стану при згортанні чи закритті Telegram). Сервер дописує їх у `/data/events.jsonl` разом з перевіреним Telegram id.

Сторінка `https://<домен>/stats` показує гравців, запуски, час у грі, воронку рівнів і де саме діти кидають рівень. Вхід за логіном `STATS_USER` і паролем `STATS_PASSWORD` з `.env` (сесія 30 днів у підписаному HttpOnly-cookie, 10 невдалих спроб = блок на 15 хв); без пароля статистика вимкнена.

### Фронтенд статистики

Сторінка статистики це невеликий застосунок на React + TypeScript + Ant Design (Vite), код у `server/web/`. Дані він бере з API:
- `POST /api/stats/login`: вхід, JSON `{"user","pass"}`, ставить cookie;
- `GET /api/stats`: уся статистика в JSON (час у форматі ISO, тривалості в мілісекундах), без cookie відповідає 401;
- `POST /api/stats/logout`: вихід.

Docker сам збирає фронтенд (етап `node:22-alpine`) і вбудовує його в Go-бінарник через `go:embed`, тож окремо нічого деплоїти не треба. У репозиторії лежить лише заглушка `web/dist/index.html`, щоб `go test` працював без Node.

Локально:
```bash
cd server/web && npm ci
npm run dev          # http://localhost:5173/stats/, API проксується на сервер з :8080
npm run build        # або зібрати й запустити разом із Go-сервером (go run .)
npm run typecheck
```
Зібраний `web/dist` не комітимо: після `npm run build` поверни заглушку командою `git checkout web/dist/index.html`.
