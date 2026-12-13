// Bundles the game modules (without scenes/main.ts: it starts Phaser) and runs them in a Node vm with small browser and
// Phaser stubs, so tests can call the game's pure logic: level builders, arenaGeo, ArenaRef.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { buildSync } from 'esbuild';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'src');
// the modules in the order of src/index.ts, with tests/set-game-stub.mjs in place of scenes/main.ts
const order = [...fs.readFileSync(path.join(SRC, 'index.ts'), 'utf8').matchAll(/^import '(\.\/[\w/-]+)';$/gm)].map(m => m[1]).filter(f => f !== './scenes/main');
const entry = order.map(f => `import '${f}';` + (f === './engine/core' ? "\nimport '../tests/set-game-stub.mjs';" : '')).join('\n') + `
export { AR, ARENAS, arenaGeo } from './online/kit';
export { ArenaRef } from './online/arena';
export { LEVELS, SUPER_MAX, TILE, HEROES } from './engine/core';
export { LVL } from './levels/shared/types';
`;
let code = null;
const bundle = () => code || (code = buildSync({
  stdin: { contents: entry, resolveDir: SRC, loader: 'ts', sourcefile: 'test-entry.ts' },
  bundle: true, format: 'iife', globalName: '__game', target: 'es2022', write: false, logLevel: 'error',
}).outputFiles[0].text);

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
  ctx.gameStub = { scene: { add: noop, getScene: () => null, getScenes: () => [] }, events: { once: noop, on: noop } };
  vm.createContext(ctx);
  vm.runInContext(bundle() + '\n;globalThis.__out = __game;', ctx, { filename: 'game-bundle.js' });
  return ctx.__out;
}
