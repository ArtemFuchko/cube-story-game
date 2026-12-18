// Translations. Code keeps Ukrainian text as keys: tr('Друзі') → 'Friends' from lang/en.json.
// Language: the player's choice (button in the menu) → Telegram language → device language → English.
// On CrazyGames (window.CSG_PLATFORM): the player's choice → the SDK locale → device language → English, and Russian
// goes to English there (the game page there is English); lang.js also starts the SDK before the game.
// Loads lang/<code>.json first, then the game (dist/game.js).
(function () {
  const LANGS = ['uk', 'en', 'it'], LABEL = { uk: 'UA', en: 'EN', it: 'IT' };
  const CG = window.CSG_PLATFORM === 'crazygames', SDK = CG && window.CrazyGames && window.CrazyGames.SDK;
  const ALIAS = CG ? {} : { ru: 'uk', be: 'uk' };
  const V = (document.currentScript && document.currentScript.src.split('v=')[1]) || Date.now();
  const start = locale => {
    const norm = c => { c = String(c || '').toLowerCase().slice(0, 2); c = ALIAS[c] || c; return LANGS.includes(c) ? c : null; };
    let saved = null; try { saved = localStorage.getItem('csg_lang'); } catch (e) {}
    let tgl = null; try { tgl = window.Telegram.WebApp.initDataUnsafe.user.language_code; } catch (e) {}
    // device: every language in the phone's list, in its order (navigator.language is only the first one)
    let dev = null; try { dev = [...(navigator.languages || []), navigator.language].map(norm).find(Boolean) || null; } catch (e) {}
    const code = norm(saved) || norm(tgl) || norm(locale) || dev || 'en';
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
      // the bundle runs the modules in their order (src/index.ts)
      const el = document.createElement('script'); el.src = 'dist/game.js?v=' + V; el.async = false; document.body.appendChild(el);
    };
    // offline play and fast repeat visits (sw.js); after the page has loaded, so it does not slow down the first start
    if (!CG && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    if (code === 'uk') { run(); return; }
    // one retry: without the file the game would silently show Ukrainian
    const get = () => fetch('lang/' + code + '.json?v=' + V).then(r => { if (!r.ok) throw 0; return r.json(); });
    get().catch(() => new Promise(ok => setTimeout(ok, 800)).then(get)).then(j => { D = j; }).catch(() => {}).then(run);
  };
  // CrazyGames: init answers at once on their site; elsewhere it waits up to 7 s, so the game does not wait that long
  if (!SDK) { start(null); return; }
  window.CG_SDK = Promise.race([SDK.init().then(() => SDK), new Promise(ok => setTimeout(ok, 3000, null))]).catch(() => null);
  window.CG_SDK.then(sdk => { let loc = null; try { loc = sdk && sdk.user.systemInfo.locale; } catch (e) {} start(loc); });
})();
