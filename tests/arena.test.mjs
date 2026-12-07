// Rules of the arena referee (ArenaRef in src/arena.js). The cases mirror server/arena_test.go: online the Go server
// judges, in a bot match ArenaRef does, and both must give the same result. Run: node --test tests/
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadGame } from './load-game.mjs';

const g = loadGame({ random: () => 0.99 });   // no early hazards, rolling ones go right to left
const { AR, ArenaRef, SUPER_MAX } = g;

// a referee on the level 4 arena in the fight phase, heroes standing at x0 and x1 (like fight() in arena_test.go)
function fight(x0, x1, heroes = ['sava', 'ilya']) {
  const out = [], r = new ArenaRef(4, heroes, m => out.push(m));
  r.start(); r.tick(AR.GO_MS + 10);
  assert.equal(r.phase, 'fight');
  r.input(0, { t: 's', x: x0, y: AR.G, f: 1 }); r.input(1, { t: 's', x: x1, y: AR.G, f: -1 });
  const last = t => [...out].reverse().find(m => m.t === t);
  return { r, out, last, count: t => out.filter(m => m.t === t).length };
}
// values from the vm have the vm's Array prototype: copy them before deepEqual
const js = v => JSON.parse(JSON.stringify(v));
const ticks = (r, n, dt = 50) => { for (let i = 0; i < n; i++) r.tick(dt); };
const superOf = (hero, x1, y1 = AR.G) => { const f = fight(6000, x1, [hero, 'ilya']); f.r.sup[0] = SUPER_MAX; f.r.input(0, { t: 'sup', x: 6000, y: AR.G, f: 1 }); f.r.input(1, { t: 's', x: x1, y: y1, f: -1 }); return f; };

test('a hit takes HP and fills both super meters, a KO ends the round, the next round starts full', () => {
  const { r, last } = fight(6000, 6080);
  r.input(0, { t: 'hit', k: 'atk' });
  assert.deepEqual(js(r.hp), [AR.HP, AR.HP - AR.HIT]); assert.deepEqual(js(r.sup), [1, 1]);
  r.input(0, { t: 'hit', k: 'atk' });
  assert.equal(r.hp[1], AR.HP - AR.HIT, 'no damage while the target is invulnerable');
  for (let i = 0; i < 30 && r.phase === 'fight'; i++) { r.tick(AR.INV + 10); r.input(0, { t: 'hit', k: 'atk' }); }
  assert.equal(r.phase, 'rend'); assert.deepEqual(js(r.wins), [1, 0]);
  assert.equal(last('rend').why, 'ko'); assert.equal(last('rend').w, 0);
  r.tick(AR.REND_MS + 10);
  assert.equal(r.round, 2); assert.deepEqual(js(r.hp), [AR.HP, AR.HP]);
});

test('a slide hit takes less than a sword hit', () => {
  const { r } = fight(6000, 6080);
  r.input(0, { t: 'hit', k: 'slide' });
  assert.equal(r.hp[1], AR.HP - AR.SLIDE);
});

test('two won rounds end the match', () => {
  const { r, last } = fight(6000, 6080);
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 30 && r.phase === 'fight'; i++) { r.tick(AR.INV + 10); r.input(1, { t: 'hit', k: 'atk' }); }
    r.tick(AR.REND_MS + 10); if (r.phase === 'go') r.tick(AR.GO_MS + 10);
  }
  assert.equal(r.phase, 'end'); assert.equal(last('end').w, 1); assert.deepEqual(js(last('end').wins), [0, 2]);
});

test('the super needs a full meter and makes the caster invulnerable', () => {
  const { r } = fight(6000, 6080);
  r.input(1, { t: 'sup', x: 6080, y: AR.G, f: -1 });
  assert.equal(r.sups.length, 0, 'no super without a full meter');
  r.sup[1] = SUPER_MAX; r.input(1, { t: 'sup', x: 6080, y: AR.G, f: -1 });
  assert.equal(r.sups.length, 1); assert.equal(r.sup[1], 0);
  r.input(0, { t: 'hit', k: 'atk' });
  assert.equal(r.hp[1], AR.HP, 'the caster is not hurt during the super');
});

test('Ilya: the lightning hits a target that stays, misses one that steps away', () => {
  const a = superOf('ilya', 6300); ticks(a.r, 12);
  assert.equal(a.r.hp[1], AR.HP - AR.SUP);
  const b = superOf('ilya', 6300); b.r.tick(200); b.r.input(1, { t: 's', x: 6450, y: AR.G, f: 1 }); b.r.tick(400);
  assert.equal(b.r.hp[1], AR.HP);
  const c = superOf('ilya', 6300); c.r.tick(200); c.r.input(1, { t: 's', x: 6340, y: AR.G, f: 1 }); ticks(c.r, 10);
  assert.equal(c.r.hp[1], AR.HP - AR.SUP, 'a 40 px step is still inside the 55 px strike');
});

test('Sava: the ground wave misses a jumping target', () => {
  const { r } = superOf('sava', 6200, AR.G - 150); ticks(r, 40);
  assert.equal(r.hp[1], AR.HP);
});

test('Marik: the ball hits a standing target, a jump over it is safe', () => {
  const a = superOf('marik', 6300); ticks(a.r, 30);
  assert.equal(a.r.hp[1], AR.HP - AR.SUP);
  const b = superOf('marik', 6300, AR.G - 150); ticks(b.r, 30);
  assert.equal(b.r.hp[1], AR.HP);
});

for (const [name, x, y, hp] of [['standing in front', 6300, AR.G, AR.HP - AR.SUP], ['standing behind', 5700, AR.G, AR.HP - AR.SUP], ['jumping', 6300, AR.G - 150, AR.HP], ['out of range', 6700, AR.G, AR.HP]]) {
  test(`Sonya: the rings, target ${name}`, () => { const { r } = superOf('sonya', x, y); ticks(r, 40); assert.equal(r.hp[1], hp); });
}

for (const [name, x, hp] of [['close in front', 6200, AR.HP - AR.SUP], ['close behind', 5820, AR.HP - AR.SUP], ['far', 6300, AR.HP]]) {
  test(`Ira: the hearts, target ${name}`, () => { const { r } = superOf('ira', x); ticks(r, 30); assert.equal(r.hp[1], hp); });
}

test('Kira: the ribbon hits a rival within 300 px after 0.5 s', () => {
  const { r } = superOf('kira', 6200), sp = r.sups[0];
  assert.equal(r.superHit(sp, 300), null);
  assert.equal(r.superHit(sp, 600), true);
});

test('Matvii: the dash hits a standing rival, ends after 640 px, misses a jumping one', () => {
  const { r } = superOf('matvii', 6200), sp = r.sups[0];
  assert.equal(r.superHit(sp, 100), null);
  assert.equal(r.superHit(sp, 290), true);
  assert.equal(r.superHit(sp, 800), false);
  r.input(1, { t: 's', x: 6200, y: AR.G - 150, f: -1 });
  assert.equal(r.superHit(sp, 290), null);
});

test('time out with equal HP starts the golden strike, the first hit wins it', () => {
  const { r, last, count } = fight(6000, 6500);
  while (r.phase === 'fight' && !r.gold) { r.hzNext = Infinity; r.tick(100); }
  assert.ok(r.gold); assert.equal(count('gold'), 1);
  r.hz = []; r.tick(AR.INV); r.input(1, { t: 'hit', k: 'atk' });
  assert.equal(last('rend').why, 'gold'); assert.equal(last('rend').w, 1);
});

test('time out with different HP: more HP wins', () => {
  const { r, last } = fight(6000, 6080);
  r.input(0, { t: 'hit', k: 'atk' });
  while (r.phase === 'fight') { r.hzNext = Infinity; r.tick(100); }
  assert.equal(last('rend').why, 'time'); assert.equal(last('rend').w, 0);
});

test('hazards start at the 20th second and are announced 1 s ahead', () => {
  const { r, last, count } = fight(6000, 6400);
  for (let i = 0; i < 260 && count('hz') === 0; i++) r.tick(100);
  const h = last('hz');
  assert.ok(h && r.t >= AR.HZ_FROM, 'a hazard after 20 s');
  assert.equal(h.d, 1000); assert.equal(h.k, 'pt', 'the nether arena drops point hazards');
});

test('every arena has the same columns and hazard as server/arena.go', () => {
  const go = fs.readFileSync(new URL('../server/arena.go', import.meta.url), 'utf8');
  const block = name => { const i = go.indexOf(`var ${name} = `); assert.ok(i >= 0, name); return go.slice(i, go.indexOf('\n\n', i)); };
  const cols = Object.fromEntries([...block('arenaCols').matchAll(/(\d+):\s*\{(\d+),\s*(\d+)\}/g)].map(m => [m[1], [+m[2], +m[3]]]));
  const hz = Object.fromEntries([...block('arenaHazard').matchAll(/(\d+):\s*"(\w+)"/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(Object.keys(cols).map(Number).sort((a, b) => a - b), js(g.ARENAS.map(a => a.lvl)).sort((a, b) => a - b), 'same arena levels');
  for (const a of g.ARENAS) {
    const geo = g.arenaGeo(a.lvl);
    assert.deepEqual([geo.c0, geo.c1], cols[a.lvl], `level ${a.lvl} arena columns`);
    assert.equal(a.hz, hz[a.lvl], `level ${a.lvl} hazard`);
  }
});
