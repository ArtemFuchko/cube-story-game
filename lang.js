// Translations. Code keeps Ukrainian text as keys: tr('Друзі') → 'Friends' from lang/en.json.
// Language: the player's choice (button in the menu) → Telegram language → device language → English.
// Loads lang/<code>.json first, then the game scripts in order.
(function () {
  const LANGS = ['uk', 'en', 'it'], LABEL = { uk: 'UA', en: 'EN', it: 'IT' };
  const ALIAS = { ru: 'uk', be: 'uk' };
  const V = (document.currentScript && document.currentScript.src.split('v=')[1]) || Date.now();
  const norm = c => { c = String(c || '').toLowerCase().slice(0, 2); c = ALIAS[c] || c; return LANGS.includes(c) ? c : null; };
  let saved = null; try { saved = localStorage.getItem('csg_lang'); } catch (e) {}
  let tgl = null; try { tgl = window.Telegram.WebApp.initDataUnsafe.user.language_code; } catch (e) {}
  // device: every language in the phone's list, in its order (navigator.language is only the first one)
  let dev = null; try { dev = [...(navigator.languages || []), navigator.language].map(norm).find(Boolean) || null; } catch (e) {}
  const code = norm(saved) || norm(tgl) || dev || 'en';
  let D = {};
  window.LANG = {
    code, label: LABEL[code],
    next() { const n = LANGS[(LANGS.indexOf(code) + 1) % LANGS.length]; try { localStorage.setItem('csg_lang', n); } catch (e) {} location.reload(); },
  };
  window.tr = function (s, ...a) {
    let r = D[s];
    if (r == null) r = /[<>]/.test(s) ? s.replace(/(^|>)([^<>]+)(?=<|$)/g, (m, p, x) => { const k = x.trim(), v = k && D[k]; return p + (v ? x.replace(k, v) : x); }) : s;
    return a.length ? r.replace(/\{(\d+)\}/g, (m, i) => (a[i] !== undefined ? a[i] : m)) : r;
  };
  document.documentElement.lang = code;
  const run = () => {
    const rot = document.querySelector('#rotate div:last-child'); if (rot) rot.textContent = tr('Поверни телефон горизонтально');
    ['engine/core', 'levels/shared/types', 'levels/shared/tiles', 'levels/shared/layers', 'levels/shared/art', 'levels/shared/builder', 'levels/shared/combat',
     'levels/world1/maps', 'levels/world1/ambient', 'levels/world1/index',
     'ui/ui', 'online/kit', 'online/net', 'online/coop', 'scenes/menu', 'engine/game', 'engine/game-mobs', 'engine/game-hero', 'engine/game-bosses', 'ui/screens', 'scenes/main',
     'levels/world2/index', 'levels/world3/index', 'levels/world4/index', 'levels/world5/index', 'levels/world6/index', 'levels/world7/index', 'levels/world8/index', 'levels/world9/index',
     'levels/world10/index', 'levels/world11/index', 'levels/world12/index', 'levels/world13/index', 'levels/world14/index', 'levels/world15/index',
     'levels/world16/index', 'levels/world17/index', 'levels/world18/index', 'levels/world19/index', 'levels/world20/index',
     'online/arena', 'scenes/minigames', 'online/football', 'online/tennis'].forEach(f => {
      // async = false: the browser downloads all scripts at once and runs them in this order
      const el = document.createElement('script'); el.src = 'src/' + f + '.js?v=' + V; el.async = false; document.body.appendChild(el);
    });
  };
  // offline play and fast repeat visits (sw.js); after the page has loaded, so it does not slow down the first start
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  if (code === 'uk') { run(); return; }
  // one retry: without the file the game would silently show Ukrainian
  const get = () => fetch('lang/' + code + '.json?v=' + V).then(r => { if (!r.ok) throw 0; return r.json(); });
  get().catch(() => new Promise(ok => setTimeout(ok, 800)).then(get)).then(j => { D = j; }).catch(() => {}).then(run);
})();
