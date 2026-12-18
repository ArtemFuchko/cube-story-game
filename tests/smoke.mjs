// Smoke test in a real browser: opens every scene and plays every level for a moment, then fights every boss
// (start, reset, start again, win). It fails on any page error, console error or a scene that did not stay up. It guards big moves (the TS port): the game must
// behave the same before and after. Run: npm run smoke (needs `npx playwright install chromium` once).
// CSG_PLATFORM=crazygames npm run smoke: the same as the CrazyGames build. It also fails on any request to the game server
// or Telegram and on any text on screen that names Telegram.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
/* global window, game, LEVELS, HEROES -- the game's globals, used only inside page.evaluate */

// SMOKE_ROOT=_cg: test a built site (deploy/build-site.mjs) instead of the source tree
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', process.env.SMOKE_ROOT || '');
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
const CG = process.env.CSG_PLATFORM === 'crazygames';
if (CG) await page.addInitScript(() => { window.CSG_PLATFORM = 'crazygames'; });
await page.route(/sslip\.io|telegram\.org/, r => { if (CG) errors.push('request on CrazyGames: ' + r.request().url()); r.abort(); });
await page.goto(BASE);
// before scenes/main.ts runs, game is not set yet
await page.waitForFunction(() => typeof game !== 'undefined' && game.scene && ['home', 'menu', 'game'].some(k => game.scene.isActive(k)), null, { timeout: 60_000 });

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

const failed = [], bossLevels = [];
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
  if (CG) for (const t of await page.evaluate(() => { const all = l => l.flatMap(o => o.list ? all(o.list) : [o]); return game.scene.getScenes(true).flatMap(s => all(s.children.list).filter(o => o.type === 'Text' && o.visible && /telegram/i.test(o.text)).map(o => o.text)); })) errors.push('Telegram text on CrazyGames: ' + t);
  if (key === 'game' && data.hero === 'sava' && !bossLevels.includes(data.level) && await page.evaluate(() => !!game.scene.getScene('game').king)) bossLevels.push(data.level);
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${name}${errors.length ? '\n     ' + errors.join('\n     ') : ''}`);
  if (errors.length) failed.push(name);
}

// every boss through the real paths: startBoss, a respawn (resetArena), startBoss again, then damage() to zero (killBoss)
const fight = (sc, step) => {
  const k = sc.king;
  if (step === 'start') { sc.startBoss(); return sc.bossOn ? '' : 'boss did not start'; }
  if (step === 'reset') { sc.respawn(false); return sc.bossOn ? 'arena still on after a respawn' : ''; }
  // many bosses are immune (graceUntil = Infinity) until their own trick opens them up
  sc.player.inv = 1e9; k.graceUntil = 0; sc.damage(k, k.hp, 1);
  return k.alive ? 'boss still alive after damage to zero' : '';
};
for (const level of bossLevels) {
  const name = `boss {"level":${JSON.stringify(level)}}`;
  errors = [];
  await page.evaluate(d => {
    game.scene.getScenes(true).forEach(s => { if (s.scene.key !== 'game') s.scene.stop(); });
    if (game.scene.isActive('game')) game.scene.getScene('game').scene.restart(d); else game.scene.start('game', d);
  }, { hero: 'sava', level });
  await page.waitForTimeout(600);
  for (const [step, wait] of [['start', 2500], ['reset', 400], ['start', 1500], ['win', 2000]]) {
    const err = await page.evaluate(([f, st]) => (0, eval)(f)(game.scene.getScene('game'), st), [`(${fight})`, step]);
    if (err) errors.push(`${step}: ${err}`);
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(wait); await page.keyboard.up('ArrowRight');
  }
  if (await page.evaluate(() => game.scene.getScene('game').bossOn)) errors.push('arena still on after the win');
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${name}${errors.length ? '\n     ' + errors.join('\n     ') : ''}`);
  if (errors.length) failed.push(name);
}
const total = cases.length + bossLevels.length;
await browser.close(); server.close();
console.log(`\n${total - failed.length}/${total} passed`);
process.exit(failed.length ? 1 : 0);
