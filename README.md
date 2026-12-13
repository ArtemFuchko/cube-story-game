# Кубічні історії: гра

Telegram Mini App: платформер про Саву, Ілюшу та Алісу.

- Гра: https://t.me/cube_story_game_bot/game
- Сайт: https://artemfuchko.github.io/cube-story-game/

## Як влаштовано
- `index.html`, `src/`: гра на Phaser 3 (`lib/phaser.min.js`), код у `src/*.ts`. `npm run build` (або `npm run dev` зі стеженням) пише `src/*.js`, а `lang.js` вантажить їх по черзі. Файли з `// @ts-nocheck` ще без типів.
  - `core.js`: константи, прогрес, API, магазин, звуки. `ui.js`, `menu.js`, `screens.js`: сцени меню. `main.js`: старт гри.
  - `game.js` і `game-*.js`: сцена рівня (моби, герой, боси). `levels1.js`...`levels7.js`: рівні світів. `arena.js`, `coop.js`: арена і гра разом.
- `assets/`: спрайти, намальовані тими самими ригами, що й кліпи «Кубічних історій» (студія 2d-video, `tools/bake`). `manifest.json` описує розміри кадрів.

## Керування
- Телефон: кнопки ◀ ▶, ⬆ стрибок, ⚔ удар, ★ супер-удар (заряджається ударами).
- Клавіатура: стрілки/A D, пробіл/W стрибок, J удар, K супер.

## Рівні
1. Зомбі-село.
