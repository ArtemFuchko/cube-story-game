// Loads the game scripts (src/**/*.js, without the Phaser game itself) into a Node vm with small browser and Phaser stubs,
// so tests can call the game's pure logic: level builders, arenaGeo, ArenaRef.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// the scripts in the order of lang.js, without scenes/main.js (it starts Phaser) and online/coop.js (network, invites)
const LIST = fs.readFileSync(path.join(ROOT, 'lang.js'), 'utf8').match(/\[('engine\/core'[^\]]*)\]\.forEach/)[1];
const FILES = [...LIST.matchAll(/'([\w/-]+)'/g)].map(m => m[1]).filter(f => f !== 'scenes/main' && f !== 'online/coop');

export function loadGame({ random = Math.random } = {}) {
  const noop = () => {}, store = new Map();
  const el = () => ({ style: {}, addEventListener: noop, appendChild: noop, setAttribute: noop, textContent: '' });
  const Clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ctx = {
    console, setTimeout, clearTimeout, setInterval: noop, clearInterval: noop, Promise, URL,
    Math: Object.assign(Object.create(Math), { random }),
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    navigator: { language: 'uk', languages: ['uk'] },
    location: { protocol: 'http:', hostname: 'localhost', search: '', href: 'http://localhost/' },
    document: { addEventListener: noop, createElement: el, querySelector: () => null, body: el(), documentElement: el(), currentScript: null, hidden: false, fonts: null },
    fetch: () => Promise.reject(new Error('no network in tests')),
    tr: (s, ...a) => (a.length ? s.replace(/\{(\d+)\}/g, (m, i) => (a[i] !== undefined ? a[i] : m)) : s),
    Phaser: {
      Scene: class {}, Game: class {}, AUTO: 0, Scale: {}, Display: { Color: {} }, Geom: { Rectangle: class {}, Intersects: {} }, Utils: { Array: { GetRandom: a => a[0] } },
      Math: { Clamp, Between: a => a, FloatBetween: a => a, Linear: (a, b, t) => a + (b - a) * t, DegToRad: d => d * Math.PI / 180, Distance: { Between: (a, b, c, d) => Math.hypot(c - a, d - b) }, Vector2: class {}, RND: { pick: a => a[0], between: a => a } },
    },
  };
  ctx.window = ctx; ctx.self = ctx; ctx.addEventListener = noop;
  // scenes/main.js is not loaded: like it, the loader sets the game (a stub) right after engine/core, so scripts can register their scenes
  ctx.gameStub = { scene: { add: noop, getScene: () => null, getScenes: () => [] }, events: { once: noop, on: noop } };
  vm.createContext(ctx);
  // top-level const / class of one script are visible to the next ones: run them as one script, like the browser's shared global scope
  const code = FILES.map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8').replace(/^'use strict';/m, '') + (f === 'engine/core' ? '\n;setGame(gameStub);' : '')).join('\n;\n');
  vm.runInContext(`'use strict';\n${code}\n;globalThis.__game = { AR, ARENAS, ArenaRef, arenaGeo, LEVELS, LVL, SUPER_MAX, TILE, HEROES };`, ctx, { filename: 'game-scripts.js' });
  return ctx.__game;
}
