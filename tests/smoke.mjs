// Smoke test in a real browser: opens every scene and plays every level for a moment, then fails on any
// page error, console error or a scene that did not stay up. It guards big moves (the TS port): the game must
// behave the same before and after. Run: npm run smoke (needs `npx playwright install chromium` once).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
/* global game, LEVELS, HEROES -- the game's globals, used only inside page.evaluate */

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const BASE = `http://localhost:${server.address().port}/index.html`;

const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
let errors = [];
page.on('pageerror', e => errors.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errors.push(m.text()); });
// no online server in the test: the game must cope with it being away, as it does without Telegram
await page.route(/sslip\.io|telegram\.org/, r => r.abort());
await page.goto(BASE);
// before scenes/main.js runs, `game` is the <div id="game">
await page.waitForFunction(() => typeof game !== 'undefined' && game.scene && (game.scene.isActive('home') || game.scene.isActive('menu')), null, { timeout: 60_000 });

const { levels, heroes } = await page.evaluate(() => ({ levels: LEVELS.map(l => l.id), heroes: HEROES.map(h => h.id) }));
const me = h => ({ name: 'Test', hero: h, pre: h, id: 1 });
const bot = h => ({ name: 'Bot', hero: h, pre: h, bot: true });
const cases = [
  ['home', {}], ['menu', {}], ['map', { hero: 'sava' }], ['records', { level: 1, hero: 'sava', from: 'map' }],
  ['finale', { hero: 'sava', world: 1 }], ['arenaMenu', {}], ['miniMenu', {}],
  ['arenaMatch', { mode: 'bot', lvl: 1, slot: 0, mir: false, me: me('sava'), opp: bot('ilya') }],
  ['footMatch', { mode: 'bot', lvl: 1, slot: 0, me: me('sava'), opp: bot('ilya') }],
  ['tennisMatch', { mode: 'bot', lvl: 1, slot: 0, me: me('sava'), opp: bot('ilya') }],
  ...levels.map(id => ['game', { hero: 'sava', level: id }]),
  ...heroes.map(h => ['game', { hero: h, level: 1 }]),
].filter(([k, d]) => !only || only.test(`${k} ${JSON.stringify(d)}`));

const failed = [];
for (const [key, data] of cases) {
  const name = `${key} ${JSON.stringify(data)}`;
  errors = [];
  // stop + start of the same key in one tick leaves no scene, so a running scene restarts instead
  await page.evaluate(([k, d]) => {
    game.scene.getScenes(true).forEach(s => { if (s.scene.key !== k) s.scene.stop(); });
    if (game.scene.isActive(k)) game.scene.getScene(k).scene.restart(d); else game.scene.start(k, d);
  }, [key, data]);
  await page.waitForTimeout(600);
  // a little play: run right, jump, use the super; enough to hit update() and the level's own objects
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700);
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('Space'); await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  const active = await page.evaluate(() => game.scene.getScenes(true).map(s => s.scene.key));
  if (!active.length) errors.push('no active scene (blue screen)');
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${name}${errors.length ? '\n     ' + errors.join('\n     ') : ''}`);
  if (errors.length) failed.push(name);
}
await browser.close(); server.close();
console.log(`\n${cases.length - failed.length}/${cases.length} passed`);
process.exit(failed.length ? 1 : 0);
