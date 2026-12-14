// World 6 «Мегаполіс» (levels 26-30): a concrete city above and the sewer below. Uses the helpers of levels/shared
// (mk, defLevel, loadArt, shoot, updateShots, clearShots, stompCheck, bossBase, bossDown, bubbleAt) and adds:
// a two-tier bridge, oncoming traffic, manholes that drop into a flooded tunnel (swim zone with air pipes),
// crane hooks over the pits and the boss Rat King in his throne hall. No word hints: icons and animation only.
// Art is baked in the studio (2d-video engine/citylevel.js → assets/w6_*).
import { CS, MOBS, ROWS, RUN, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, LVL, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, splash, stompCheck, updateShots } from '../shared/combat';
import { topInset, txt } from '../../ui/ui';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/index';
import { updatePads } from '../world4/index';

WORLDS.push({ name: tr('Мегаполіс') });
const W6 = ['w6_street', 'w6_bridge', 'w6_sewerbg', 'w6_flood', 'w6_site', 'w6_throne', 'w6_kerb', 'w6_asphalt', 'w6_road', 'w6_concrete', 'w6_brick',
  'w6_beam', 'w6_sewer', 'w6_grate', 'w6_deck', 'w6_cobble', 'w6_rat', 'w6_bigrat', 'w6_sludge', 'w6_puddle', 'w6_pigeon', 'w6_nut', 'w6_bin',
  'w6_hydrant', 'w6_car', 'w6_carlit', 'w6_skate', 'w6_hook', 'w6_barrier', 'w6_cone', 'w6_manhole', 'w6_manhole_open', 'w6_exit', 'w6_airpipe',
  'w6_can', 'w6_bag', 'w6_lid', 'w6_ratking'];
MODE_KEYS.push('puddles', 'slipT', 'slipDir', 'cars', 'lanes', 'bounceT', 'hydrants', 'floods', 'junk', 'surfaces', 'inFlood', 'onHook', 'hookCd', 'hooks');
const CITY = { '#': ['w6_kerb', 'w6_asphalt'], '=': 'w6_concrete', S: 'w6_brick', D: 'w6_asphalt', H: 'w6_sewer', C: 'w6_sewer', K: 'k5_spikes' };
const CITY_BG: LvLevel['bg'] = [['w6_street', 0, 0.25]];
const CITY_LOOK = { tint: [0xffffff, 0xe8ecf0], haze: [0x9aaabc, 0.08], lip: [0xe8e8e0, 0.9] };
const hush6 = (sc: LvScene, fn: () => void) => { const b = sc.banner; sc.banner = () => {}; try { return fn(); } finally { sc.banner = b; } };
// a backdrop for one stretch of the level: drawn above the level backdrop but below the tiles (same depth 0, display order)
const zoneImage = (sc: LvScene, key: string, a: number, e: number) => { const im = sc.add.image(a * TILE, 0, key).setOrigin(0).setDisplaySize((e - a + 1) * TILE, WORLD_H).setDepth(0);
  sc.children.sendToBack(im); ([] as LvScene['bg']).concat(sc.bg || []).slice().reverse().forEach(l => l && l.active && sc.children.sendToBack(l)); return im; };

// ---------- mobs ----------
MOBS.rat = { tex: 'w6_rat', body: [40, 30, 100, 56], hp: 1, speed: 150, rate: 12 };
MOBS.bigrat = { tex: 'w6_bigrat', body: [60, 30, 180, 99], hp: 3, speed: 70, rate: 8 };
MOBS.sludge = { ...MOBS.iceslime, tex: 'w6_sludge', body: [20, 20, 180, 165], hp: 2, split: 'sludgeS', init(sc, m) { m.hopT = 600; m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) {
    m.hopT -= dt; const on = m.body.blocked.down, p = sc.player;
    if (!on) m.air = true;
    else if (m.air) { m.air = false; if (Math.abs(p.x - m.x) < 72 && Math.abs(p.body.bottom - m.body.bottom) < 48 && !sc.graced(m)) sc.hurt(Math.sign(p.x - m.x) || 1); }
    if (on && m.hopT <= 0) { m.hopT = 1400; m.dir = Math.sign(p.x - m.x) || m.dir; m.setVelocity(m.dir * 140, -460); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); }
    m.setFlipX(m.dir < 0);
  } };
MOBS.sludgeS = { ...MOBS.iceslimeS, tex: 'w6_sludge', body: [20, 20, 180, 165], init(sc, m) { m.hopT = 300; m.setScale(CS * 0.55); m.anims.stop(); m.setFrame(0); } };
// pigeon: flies to and fro over its home, drops a nut when it passes over the hero, then flies off to fetch another
MOBS.pigeon = { tex: 'w6_pigeon', body: [50, 40, 110, 125], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.homeY = m.y; m.ph = Math.random() * 6; m.dir = -1; m.nutT = 0; m.loaded = true; m.anims.stop(); },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now; m.nutT -= dt;
    if (Math.abs(m.x - m.homeX) > 260) m.dir = Math.sign(m.homeX - m.x);
    m.setVelocity(m.dir * 120, Math.sin(t / 300 + m.ph) * 30); m.setFlipX(m.dir < 0);
    if (m.loaded && m.nutT <= 0 && Math.abs(p.x - m.x) < 26 && p.y > m.y) {
      m.loaded = false; m.nutT = 2200; shoot(sc, m.x, m.y + 6, m.dir * 30, 60, { key: 'w6_nut', scale: 0.6, g: 900, hit: 22, life: 3000 }); SFX.tone(900, 500, 0.08, 'square', 0.04);
    }
    if (!m.loaded && m.nutT <= 1200) m.loaded = true;
    m.setFrame(m.loaded ? 2 : Math.floor(t / 110) % 2);
  } };
// trash can: wakes when the hero comes close, hops at him and bites (lid opens), then falls over and rests
MOBS.bin = { tex: 'w6_bin', body: [60, 115, 150, 177], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.bstate = 'wait'; m.bT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, on = m.body.blocked.down; m.bT -= dt;
    if (m.bstate === 'wait') { m.setVelocityX(0); m.setFrame(Math.abs(dx) < 340 ? 1 : 0); if (Math.abs(dx) < 340 && Math.abs(p.y - m.y) < 120 && m.bT <= 0) { m.bstate = 'hop'; m.bT = 0; } }
    else if (m.bstate === 'hop') {
      if (on && m.bT <= 0) { m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0); m.setVelocity(m.dir * 160, -380); m.bT = 700; m.setFrame(2); SFX.tone(220, 160, 0.06, 'square', 0.04); }
      else if (on) { m.setVelocityX(0); m.setFrame(1); }
      if (on && Math.abs(dx) < 70 && m.bT > 0 && m.bT < 500) { m.bstate = 'rest'; m.bT = 1500; m.setFrame(3); m.setVelocityX(0); }
      if (Math.abs(dx) > 520) m.bstate = 'wait';
    } else if (m.bstate === 'rest') { m.setVelocityX(0); m.setFrame(3); m.harmless = true; if (m.bT <= 0) { m.harmless = false; m.bstate = 'wait'; m.bT = 600; } }
  } };

// ---------- props ----------
EXT_ENTS.cone = (sc, x, y) => { sc.add.image(x, y + 2, 'w6_cone').setOrigin(0.5, 0.98).setScale(CS).setDepth(4); (sc.obstacles = sc.obstacles || []).push({ x, top: y - 70, w: 26, hit: false }); };
// a parked car: its roof (the cab, x-70..x+50) holds the hero; a hero who got above the car passed it and is not hurt
EXT_ENTS.parked = (sc, x, y, e) => {
  sc.add.image(x, y + 2, 'w6_car', e.kind || 0).setOrigin(0.66, 0.97).setScale(CS).setDepth(4).setFlipX(true);
  const roof = sc.solids.create(x - 10, y - 97, null!).setDisplaySize(120, 16).setVisible(false).refreshBody();
  Object.assign(roof.body.checkCollision, { down: false, left: false, right: false });   // solid from above only: a hero who hit the car rides on
  (sc.obstacles = sc.obstacles || []).push({ x, top: y - 100, w: 120, hit: false, roof: true });
};
// puddle: stepping in it makes the hero slide forward a little with a splash, like a short patch of ice
EXT_ENTS.puddle = (sc, x, y) => { (sc.puddles = sc.puddles || []).push({ x, y, cool: 0 }); const g = sc.add.graphics().setDepth(3); g.fillStyle(0x1c1420, 1); g.fillRect(x - 58, y - 6, 116, 8); g.fillRect(x - 40, y - 10, 80, 6);
  g.fillStyle(0x3a7ab0, 1); g.fillRect(x - 55, y - 4, 110, 4); g.fillRect(x - 37, y - 8, 74, 6); g.fillStyle(0x8ac8f0, 1); g.fillRect(x - 24, y - 7, 30, 2); };
// barrier: the post and arm are one picture; the arm itself is a row of invisible solid tiles (R) from the builder
EXT_ENTS.barrier = (sc, x, y) => sc.add.image(x - 20, y + 2, 'w6_barrier', 0).setOrigin(0.33, 0.98).setScale(CS).setDepth(3);
function barrier(b: LevelBuilder, x: number) { b.plat(x, x + 1, 6, 'R'); b.ent('barrier', x); }
// hydrant: calm, then angry (a tell), then a water jet that pushes the hero back without hurting him
EXT_ENTS.hydrant = (sc, x, y, e) => {
  const im = sc.add.sprite(x, y + 2, 'w6_hydrant', 0).setOrigin(0.15, 0.98).setScale(CS).setDepth(4).setFlipX(e.dir! < 0);
  if (e.dir! < 0) im.setOrigin(0.85, 0.98);
  (sc.hydrants = sc.hydrants || []).push({ im, x, y, dir: e.dir || 1, t: e.delay || 0, st: 0 });
};
function updateHydrants(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const h of sc.hydrants || []) {
    h.t -= dt; if (h.t <= 0) { h.st = (h.st + 1) % 3; h.t = [1600, 700, 1400][h.st]; h.im.setFrame(h.st); if (h.st === 2) SFX.noise(0.3, 0.06, 2400); }
    if (h.st !== 2 || sc.respawning) continue;
    const near = h.dir > 0 ? p.x - h.x : h.x - p.x;
    if (near > 20 && near < 290 && p.body.bottom > h.y - 95 && p.body.y < h.y - 40) p.setVelocity(h.dir * 420, Math.min(p.body.velocity.y, -120));
  }
}
// manhole down (open, steam, a falling arrow icon) and the spot where it comes out; standing on it moves the hero there
EXT_ENTS.manhole = (sc, x, y, e) => {
  sc.add.sprite(x, y + 6, 'w6_manhole_open', 0).setOrigin(0.36, 0.87).setScale(CS).setDepth(3);
  (sc.pads = sc.pads || []).push({ x, y, to: e.to! });
  const a = sc.add.sprite(x, y - 70, 'w6_exit', 0).setScale(CS * 0.8).setDepth(3).setFlipY(true); sc.tweens.add({ targets: a, y: y - 56, yoyo: true, repeat: -1, duration: 420 });
};
EXT_ENTS.manholex = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; sc.add.image(x, y + 4, 'w6_manhole').setScale(CS).setDepth(3); };
// exit plate under a light shaft: chevrons rise, standing on it climbs out
EXT_ENTS.exitpad = (sc, x, y, e) => { sc.add.sprite(x, y + 4, 'w6_exit', 0).setOrigin(0.5, 0.97).setScale(CS).setDepth(3).play('w6_exit_up'); (sc.pads = sc.pads || []).push({ x, y, to: e.to! }); };

MODES.bridge6 = {
  update(sc, dt) {
    const p = sc.player, onGround = p.body.blocked.down || p.body.touching.down; sc.slipT = Math.max(0, (sc.slipT || 0) - dt);
    for (const d of sc.puddles || []) {
      d.cool = Math.max(0, d.cool - dt);
      if (d.cool > 0 || !onGround || Math.abs(p.x - d.x) > 50 || Math.abs(p.body.bottom - d.y) > 12) continue;
      d.cool = 900; sc.slipT = 500; sc.slipDir = Math.sign(p.body.velocity.x) || p.facing || 1; splash(sc, p.x, d.y);
    }
    if (sc.slipT > 0 && !sc.respawning) p.setVelocityX(sc.slipDir * RUN * 1.3);
  },
  respawn(sc) { sc.slipT = 0; },
};

// ---------- 26: Під мостом (two tiers: the deck above, the embankment below; openings with one step each) ----------
// Rows: ground 10, steps 6, deck 2 — three free rows under every platform (the hero is 2.3 rows tall), every jump is 4 rows.
function buildLevel26() {
  const b = mk(200, 10), G = 10;
  b.ground(0, 199, '#', G); b.ent('start', 3, G); b.gems(5, 7, 9);
  const opens = [24, 62, 100, 138, 176];
  let a = 30 - 22;
  for (const o of opens) { b.plat(a, o - 1, 2); a = o + 5; b.plat(o + 1, o + 2, 6); b.gems(o + 1, o + 2, 5); }
  b.plat(a, 199, 2);
  // the deck (top path): gems, chests, a few bins
  b.gems(10, 20, 1); b.ent('chest', 16, 2); b.gems(34, 44, 1); b.ent('bin', 50, 2); b.gems(70, 80, 1); b.ent('chest', 88, 2); b.ent('bin', 94, 2);
  b.gems(108, 118, 1); b.ent('bin', 126, 2); b.gems(146, 156, 1); b.ent('chest', 164, 2); b.gems(184, 192, 1);
  // the embankment (bottom path): rats, puddles, checkpoints
  b.ent('rat', 14, G); b.ent('puddle', 20, G); b.ent('check', 30, G); b.ent('rat', 40, G); b.ent('puddle', 46, G); b.ent('bigrat', 54, G);
  b.ent('check', 68, G); b.ent('rat', 78, G); b.ent('puddle', 84, G); b.ent('bin', 90, G); b.ent('check', 106, G); b.ent('rat', 114, G); b.ent('rat', 120, G);
  b.ent('puddle', 128, G); b.ent('bigrat', 132, G); b.ent('check', 144, G); b.ent('rat', 152, G); b.ent('bin', 160, G); b.ent('puddle', 168, G); b.ent('rat', 184, G);
  b.gems(30, 34, 9); b.gems(106, 110, 9); b.gems(186, 190, 9);
  b.ent('end', 196, G);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Під мостом') };
}

// ---------- 27: Зустрічна смуга (mode traffic) ----------
// cars come toward the hero inside a road segment and flash their lights first: jump over them or bounce off the roof.
function buildLevel27() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 8, 7);
  const islands = [12, 48, 86, 124, 162];
  for (const x of islands) { b.ground(x, x + 3, '=', 8); b.ent('check', x + 2, 8); }
  for (let k = 0; k < islands.length; k++) { const a = islands[k] + 4, e = (islands[k + 1] || 196) - 1; b.ent('lane', a, G, { a, e, gap: [3000, 2500, 2200, 1900, 1700][k] }); }
  for (const [x, r] of [[22, 6], [34, 6], [60, 5], [72, 6], [98, 6], [110, 5], [136, 6], [148, 6], [174, 5], [186, 6]]) { b.plat(x, x + 3, r); b.gems(x, x + 3, r - 1); }
  b.ent('chest', 36, 6); b.ent('chest', 112, 5); b.ent('pigeon', 66, 3); b.ent('pigeon', 140, 3); b.ent('pigeon', 180, 2);
  b.ent('hydrant', 52, G, { dir: 1 }); b.ent('hydrant', 128, G, { dir: 1, delay: 900 });
  b.ent('end', 196);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Зустрічна смуга') };
}
EXT_ENTS.lane = (sc, x, y, e) => { (sc.lanes = sc.lanes || []).push({ a: e.a! * TILE, e: e.e! * TILE, y, gap: e.gap!, t: 600 }); };
const CAR = { half: 125, roof: 104, hood: 70 };
function spawnCar(sc: LvScene, L: LvScene['lanes'][number]) {
  const kind = Phaser.Math.Between(0, 2), im = sc.add.sprite(L.e + 160, L.y + 2, 'w6_carlit', kind).setScale(CS).setDepth(9).setFlipX(true);
  im.setOrigin(0.66, 0.97);
  sc.time.delayedCall(900, () => im.active && im.setTexture('w6_car', kind));
  sc.tweens.add({ targets: im, scaleY: CS * 0.97, yoyo: true, repeat: -1, duration: 160 });
  (sc.cars = sc.cars || []).push({ im, L, v: Phaser.Math.Between(240, 320) * (sc.catchK || 1) });
}
MODES.traffic6 = {
  create(sc) { sc.cars = []; },
  update(sc, dt) {
    const p = sc.player; sc.bounceT = Math.max(0, (sc.bounceT || 0) - dt);
    for (const L of sc.lanes || []) {
      if (p.x < L.a - 200 || p.x > L.e) continue;
      L.t -= dt; if (L.t <= 0) { L.t = L.gap + Phaser.Math.Between(0, 800); spawnCar(sc, L); }
    }
    for (const c of sc.cars) {
      c.im.x -= c.v * dt / 1000;
      if (c.im.x < c.L.a - 160) { c.im.destroy(); c.dead = true; continue; }
      if (Math.abs(p.x - c.im.x) > CAR.half + 18 || sc.respawning || sc.bounceT > 0) continue;
      const top = c.L.y - (Math.abs(p.x - c.im.x) < CAR.half * 0.5 ? CAR.roof : CAR.hood);
      if (p.body.bottom < top - 4) continue;
      if (p.body.velocity.y > 0 && p.body.bottom < top + 22) { p.setVelocityY(-760); p.y = top - 1; sc.bounceT = 300; SFX.play('jump'); sc.puff(p.x, top); }
      else if (p.inv <= 0) { sc.hurt(-1); p.setVelocity(-260, -420); }
    }
    sc.cars = sc.cars.filter(c => !c.dead);
    updateHydrants(sc, dt); updateShots(sc, dt); stompCheck(sc, dt);
  },
  respawn(sc) { (sc.cars || []).forEach(c => c.im.destroy()); sc.cars = []; (sc.lanes || []).forEach(L => L.t = 1200); clearShots(sc); },
};

// ---------- 28: Люки (street → sewer → flooded tunnel → sewer → street) ----------
// A manhole drops the hero into the next area at once (no loading). In the flooded tunnel he swims: air pipes on the
// floor refill the air bar, floating junk hurts on touch, a lit hole in the ceiling with rising chevrons leads out.
function buildLevel28() {
  const b = mk(300), G = b.G;
  const sewer = (a: number, e: number) => { b.ent('zone', a, G, { a, e, key: 'w6_sewerbg' }); b.ceil(a, e, 1, 'C'); for (let x = a; x <= e; x++) for (let y = G; y < ROWS; y++) b.set(x, y, 'H'); b.col(a - 1, 0, ROWS - 1, 'S'); b.col(e + 1, 0, ROWS - 1, 'S'); };
  const flood = (a: number, e: number, exitX: number) => { b.ent('zone', a, G, { a, e, key: 'w6_flood' }); b.ent('flood', a, G, { a, e }); for (let x = a; x <= e; x++) { if (Math.abs(x - exitX) > 1) b.set(x, 0, 'C'); for (let y = 10; y < ROWS; y++) b.set(x, y, 'H'); }
    b.col(a - 1, 0, ROWS - 1, 'S'); b.col(e + 1, 0, ROWS - 1, 'S'); };
  // street
  b.ground(0, 30); b.ent('start', 3); b.gems(6, 8, 7); b.ent('rat', 14); b.plat(18, 21, 5); b.ent('chest', 20, 5); b.ent('bin', 24); b.ent('manhole', 28, G, { to: 'a' });
  // sewer 1
  sewer(34, 80); b.ent('manholex', 36, G, { id: 'a' }); b.ent('check', 38); b.ent('rat', 44); b.plat(48, 51, 5, 'H'); b.gems(48, 51, 4); b.ent('sludge', 56);
  b.ent('rat', 62); b.plat(66, 69, 5, 'H'); b.ent('chest', 68, 5); b.gems(70, 73, 7); b.ent('manhole', 77, G, { to: 'b' });
  // flooded tunnel (long): air pipes, floating junk, weave between pillars
  flood(84, 170, 167); b.ent('spot', 86, 3, { id: 'b' });
  b.ent('airpipe', 90, 10); b.ent('junk', 96, 6, { k: 'w6_can' }); b.gems(98, 101, 3); b.col(104, 1, 5); b.ent('junk', 108, 8, { k: 'w6_bag' });
  b.ent('airpipe', 112, 10); b.ent('airck', 114, 6); b.ent('junk', 118, 4, { k: 'w6_cone', rot: 1.2 }); b.col(122, 6, 9); b.gems(122, 122, 3);
  b.ent('junk', 127, 7, { k: 'w6_can', rot: 0.5 }); b.ent('airpipe', 131, 10); b.ent('chest', 134, 10); b.ent('junk', 138, 3, { k: 'w6_bag' }); b.col(142, 1, 4); b.col(142, 8, 9);
  b.gems(141, 143, 6); b.ent('airpipe', 147, 10); b.ent('airck', 150, 5); b.ent('junk', 154, 6, { k: 'w6_cone', rot: -0.6 }); b.ent('junk', 159, 3, { k: 'w6_can' });
  b.ent('airpipe', 162, 10); b.gems(164, 166, 5); b.ent('surface', 167, 1, { to: 'c' });
  // sewer 2
  sewer(176, 222); b.ent('spot', 178, G, { id: 'c' }); b.ent('check', 180); b.ent('sludge', 188); b.plat(192, 195, 5, 'H'); b.gems(192, 195, 4); b.ent('rat', 200); b.ent('rat', 206);
  b.ent('chest', 212); b.ent('exitpad', 219, G, { to: 'd' });
  // street again
  b.ground(226, 299); b.ent('manholex', 228, G, { id: 'd' }); b.ent('check', 230); b.ent('pigeon', 240, 3); b.ent('bin', 248); b.plat(254, 257, 5); b.gems(254, 257, 4);
  b.ent('rat', 262); b.ent('bigrat', 272); b.ent('chest', 280); b.gems(284, 288, 7); b.ent('end', 294);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Люки') };
}
EXT_ENTS.zone = (sc, x, y, e) => zoneImage(sc, e.key!, e.a!, e.e!);
EXT_ENTS.spot = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; };
EXT_ENTS.flood = (sc, x, y, e) => { (sc.floods = sc.floods || []).push({ a: e.a! * TILE, e: (e.e! + 1) * TILE }); sc.add.rectangle(e.a! * TILE, 0, (e.e! - e.a! + 1) * TILE, WORLD_H, 0x2a8a90, 0.16).setOrigin(0).setDepth(48); };
EXT_ENTS.airpipe = (sc, x, y) => { sc.add.image(x, y + 2, 'w6_airpipe').setOrigin(0.5, 0.96).setScale(CS).setDepth(2); (sc.vents = sc.vents || []).push({ x, y: y - 50, t: 0 }); };
EXT_ENTS.junk = (sc, x, y, e) => {
  const yy = e.row * TILE + TILE / 2, im = sc.add.image(x, yy, e.k!).setScale(e.k === 'w6_cone' ? CS * 1.2 : CS * 0.7).setDepth(6).setRotation(e.rot || 0);
  (sc.junk = sc.junk || []).push({ im, x, y: yy, ph: Math.random() * 6, r: e.k === 'w6_bag' ? 44 : 34 });
};
EXT_ENTS.surface = (sc, x, y, e) => {
  (sc.surfaces = sc.surfaces || []).push({ x, to: e.to! });
  const g = sc.add.graphics().setDepth(2); g.fillStyle(0xfff6c8, 0.22); g.fillTriangle(x - 40, 0, x + 40, 0, x, 6 * TILE); g.fillStyle(0xfff6c8, 0.5); g.fillRect(x - 46, 0, 92, 10);
  const a = sc.add.sprite(x, 2.4 * TILE, 'w6_exit', 0).setScale(CS).setDepth(3).play('w6_exit_up'); sc.tweens.add({ targets: a, y: a.y - 12, yoyo: true, repeat: -1, duration: 500 });
};
const inFlood = (sc: LvScene, x: number) => (sc.floods || []).some((f) => x > f.a && x < f.e);
MODES.sewer = {
  create(sc) {
    sc.air = 100; sc.airHurtT = 0; sc.strokeT = 0; sc.inFlood = false;
    const top = topInset(); sc.airG = sc.add.graphics().setScrollFactor(0).setDepth(101); sc.airY = 58 + top;
    sc.airIcon = txt(sc, 26, sc.airY, '◯', 18, '#c8ffff', 4).setScrollFactor(0).setDepth(101).setVisible(false);
  },
  move(sc, c, dt, time, onGround) {
    const now = inFlood(sc, sc.player.x);
    if (now !== sc.inFlood) { sc.inFlood = now; sc.player.body.setAllowGravity(!now); if (now) sc.air = 100; sc.airIcon.setVisible(now); if (!now) sc.airG.clear(); }
    return now ? MODES.swim.move!(sc, c, dt, time, onGround) : false;
  },
  update(sc, dt, time) {
    const p = sc.player; updatePads(sc, dt); updateShots(sc, dt);
    const t = time / 1000;
    for (const j of sc.junk || []) {
      j.im.x = j.x + Math.sin(t * 0.5 + j.ph) * 40; j.im.y = j.y + Math.sin(t * 0.9 + j.ph) * 26; j.im.rotation += 0.0004 * dt;
      if (!sc.respawning && p.inv <= 0 && Math.abs(p.x - j.im.x) < j.r && Math.abs(p.y - 55 - j.im.y) < j.r + 24) sc.hurt(p.x < j.im.x ? -1 : 1);
    }
    for (const s of sc.surfaces || []) {
      if (sc.padCd > 0 || Math.abs(p.x - s.x) > 60 || p.y > 3.6 * TILE) continue;
      const to = sc.padTo && sc.padTo[s.to]; if (!to) continue;
      sc.padCd = 900; SFX.tone(400, 1200, 0.2, 'sine', 0.08); sc.cameras.main.flash(150, 220, 255, 240);
      p.setPosition(to.x, to.y - 10); p.setVelocity(0, -300); sc.cameras.main.centerOn(to.x, sc.cameras.main.midPoint.y);
    }
    if (!sc.inFlood || sc.won) return;
    hush6(sc, () => MODES.swim.update!(sc, dt, time));
  },
  respawn(sc) { sc.air = 100; clearShots(sc); },
};

// ---------- 29: Скейт містом (mode ride) ----------
function buildLevel29() {
  const b = mk(240), G = b.G;
  b.ground(0, 40); b.ent('start', 3); b.gems(8, 12, 7); b.ent('cone', 24); b.gems(23, 25, 6); barrier(b, 32); b.gems(31, 34, 8);
  b.ground(44, 74); b.ent('check', 46); b.ent('parked', 54, G, { kind: 1 }); b.gems(53, 55, 5); b.ent('cone', 64); barrier(b, 68); b.ent('rat', 72); b.ent('pigeon', 60, 2);
  b.ground(78, 110); b.ent('check', 80); b.ground(86, 92, '=', 8); b.gems(86, 92, 7); b.ent('cone', 98); b.ent('parked', 104, G, { kind: 2 }); b.gems(103, 105, 5);
  b.ground(114, 116); b.ground(120, 150); b.ent('check', 122); barrier(b, 128); b.gems(127, 130, 8); b.ent('cone', 136); b.ent('cone', 142); b.ent('rat', 147); b.ent('pigeon', 138, 2);
  b.ground(154, 186); b.ent('check', 156); b.ent('parked', 164, G, { kind: 0 }); barrier(b, 172); b.ground(178, 182, '=', 8); b.gems(178, 182, 7);
  b.ground(190, 239); b.ent('check', 192); b.ent('cone', 200); barrier(b, 208); b.ent('parked', 216, G, { kind: 1 }); b.gems(220, 226, 7); b.ent('rat', 228); b.ent('pigeon', 222, 2);
  b.ent('end', 234);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Скейт містом') };
}
MODES.ride6 = {
  create(sc) { hush6(sc, () => MODES.ride.create!(sc)); },
  move(sc, c, dt, time, onGround) { return MODES.ride.move!(sc, c, dt, time, onGround); },
  anim(sc, want, onGround) { return MODES.ride.anim!(sc, want, onGround); },
  update(sc, dt, time) { MODES.ride.update!(sc, dt, time); },
  respawn(sc) { MODES.ride.respawn!(sc); },
};

// ---------- 30: Будмайданчик (crane hooks over the pits, then down a manhole into the throne hall: boss Rat King) ----------
function buildLevel30() {
  const b = mk(170), G = b.G;
  b.ground(0, 16); b.ent('start', 3); b.gems(6, 8, 7); b.ent('rat', 12);
  b.ent('hook', 17, 5, { a: 17, e: 25 }); b.gems(20, 22, 4);
  b.ground(27, 44); b.ent('check', 28); b.ent('bin', 34); b.plat(37, 40, 5, '='); b.ent('chest', 39, 5); b.ent('bigrat', 42);
  b.ent('hook', 45, 4, { a: 45, e: 56 }); b.gems(49, 52, 3);
  b.ground(58, 72); b.ent('check', 59); b.ent('pigeon', 64, 2); b.plat(68, 70, 5, '='); b.gems(68, 70, 4);
  b.ent('hook', 73, 5, { a: 73, e: 80 }); b.ground(82, 84, '=', 7); b.ent('hook', 85, 4, { a: 85, e: 94 }); b.gems(88, 90, 3);
  b.ground(96, 112); b.ent('check', 98); b.ent('chest', 104); b.ent('rat', 107); b.ent('manhole', 110, G, { to: 'h' });
  // throne hall: closed on both sides, grate shelves on row 5 (three free rows under them), the king's manholes in the ceiling
  b.col(115, 0, ROWS - 1, 'S'); b.ent('zone', 116, G, { a: 116, e: 160, key: 'w6_throne' }); b.ceil(116, 160, 1, 'C');
  for (let x = 116; x <= 160; x++) for (let y = G; y < ROWS; y++) b.set(x, y, 'H');
  b.plat(117, 120, 5, 'G'); b.plat(151, 154, 5, 'G'); b.col(161, 0, ROWS - 1, 'S');
  b.ent('spot', 118, G, { id: 'h' }); b.ent('ratking', 148);
  b.ent('end', 158);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Будмайданчик'), arena: { x0: 117, x1: 155, trigger: 121 } };
}
const HOOK = { bar: 88, v: 130 };
EXT_ENTS.hook = (sc, x, y, e) => {
  const im = sc.add.image(x, e.row * TILE - HOOK.bar, 'w6_hook').setOrigin(0.5, 0).setScale(CS).setDepth(10);
  const cable = sc.add.graphics().setDepth(9);
  (sc.hooks = sc.hooks || []).push({ im, cable, a: e.a! * TILE + TILE / 2, e: e.e! * TILE + TILE / 2, dir: 1, wait: 0, y: e.row * TILE });
};
function updateHooks(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const h of (sc.hooks || []) as CraneHook[]) {
    const was = h.im.x;
    if (h.wait > 0) h.wait -= dt; else { h.im.x += h.dir * HOOK.v * dt / 1000; if ((h.dir > 0 && h.im.x >= h.e) || (h.dir < 0 && h.im.x <= h.a)) { h.im.x = Phaser.Math.Clamp(h.im.x, h.a, h.e); h.dir *= -1; h.wait = 700; } }
    h.cable.clear(); h.cable.lineStyle(8, 0x1c1420, 1); h.cable.lineBetween(h.im.x, 0, h.im.x, h.im.y + 4); h.cable.lineStyle(3, 0x8a8a96, 1); h.cable.lineBetween(h.im.x, 0, h.im.x, h.im.y + 4);
    if (sc.onHook === h) { p.setPosition(h.im.x, h.y + 110); p.setVelocity((h.im.x - was) * 1000 / Math.max(dt, 1), 0); continue; }
    if (!sc.onHook && (sc.hookCd || 0) <= 0 && !sc.respawning && Math.abs(p.x - h.im.x) < 46 && p.y - 150 < h.y + 20 && p.y - 150 > h.y - 70) { sc.onHook = h; p.body.setAllowGravity(false); SFX.play('check'); }
  }
  sc.hookCd = Math.max(0, (sc.hookCd || 0) - dt);
}
function dropHook(sc: LvScene, jump: boolean) { const p = sc.player; if (!sc.onHook) return; sc.onHook = null; sc.hookCd = 500; p.body.setAllowGravity(true); if (jump) { p.setVelocityY(-520); SFX.play('jump'); } }
MODES.crane6 = {
  create(sc) { sc.onHook = null; sc.hookCd = 0; },
  move(sc, c) { if (!sc.onHook) return false; if (c.jump && !sc.jumpHeld) dropHook(sc, true); sc.player.facing = 1; return true; },
  anim(sc) { if (sc.onHook) return sc.ak + '_idle'; },
  update(sc, dt) { updateHooks(sc, dt); updatePads(sc, dt); if (!sc.bossOn) updateShots(sc, dt); },
  respawn(sc) { dropHook(sc, false); clearShots(sc); },
};

// boss: Rat King. Walks at the hero; then one of: calls rats down through the ceiling manholes (steam first),
// a slime wave from the valve on his sceptre (raised sceptre = tell), and from half health he also throws a manhole lid.
// After every attack he rests for a moment (stars over the head): the best time to hit him. Frames: 0-1 calm, 2-3 angry.
EXT_ENTS.ratking = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w6_ratking', 0).setScale(CS).setDepth(8);
  const fh = sc.textures.get('w6_ratking').get(0).height; k.setOrigin(195 / 450, 512 / fh); k.body.setSize(200, 452).setOffset(95, 60); k.setFlipX(true);
  bossBase(sc, k, { kind: 'ratking', name: tr('КОРОЛЬ ЩУРІВ'), intro: tr('Король Щурів!'), hp: 30, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => ratKingUpdate(sc, k, dt, time);
  k.bossKill = () => { (k.stars || []).forEach((s: Phaser.GameObjects.Sprite) => s.destroy()); bossDown(sc, k, tr('Перемога над Королем Щурів!')); };
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.clearTint(); k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); (k.stars || []).forEach((s: Phaser.GameObjects.Sprite) => s.setVisible(false)); };
  k.stars = [0, 1, 2].map(() => txt(sc, x, y, '★', 22, '#ffe14a', 4).setDepth(14).setVisible(false));
};
function kingSteam(sc: LvScene, x: number) {
  for (let i = 0; i < 4; i++) { const r = sc.add.rectangle(x + Phaser.Math.Between(-20, 20), 2 * TILE, 26, 26, 0xe8f4ea, 0.7).setDepth(12);
    sc.tweens.add({ targets: r, y: r.y + 60 + i * 20, scale: 1.8, alpha: 0, delay: i * 140, duration: 700, onComplete: () => r.destroy() }); }
}
function ratKingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120, gy = 9 * TILE;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; k.setTint(0xffd0c8); sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; updateShots(sc, dt);
  const dir = k.flipX ? -1 : 1, face = () => k.setFlipX(p.x < k.x), frame = (n: number) => k.setFrame((k.ph2 ? 2 : 0) + n);
  (k.stars as Phaser.GameObjects.Text[]).forEach((s, i: number) => { s.setVisible(k.state === 'rest'); const a = time / 300 + i * 2.1; s.setPosition(k.x + Math.cos(a) * 60, k.y - 300 + Math.sin(a) * 16); });
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 2200; k.next = 0; }
  if (k.state === 'walk') {
    face(); const v = k.ph2 ? 115 : 75;
    k.setVelocityX(Phaser.Math.Clamp(Math.sign(p.x - k.x) * v, (x0 - k.x) * 3, (x1 - k.x) * 3)); frame(Math.floor(time / 260) % 2);
    if (k.t <= 0) {
      const acts = k.ph2 ? ['summon', 'wave', 'lid'] : ['summon', 'wave']; k.act = acts[k.next++ % acts.length];
      k.state = 'tell'; k.t = k.act === 'summon' ? 900 : 700; k.setVelocityX(0); k.setFrame(2); SFX.play('ready');
      if (k.act === 'summon') { k.holes = [A.x0 * TILE + 300, A.x1 * TILE - 300]; k.holes.forEach((hx: number) => kingSteam(sc, hx)); }
    }
  } else if (k.state === 'tell') {
    k.setVelocityX(0); k.setFrame(Math.floor(time / 90) % 2 ? 2 : 3);
    if (k.t <= 0) {
      if (k.act === 'summon') { const alive = sc.mobs.getChildren().filter(m => m.alive && m.type === 'rat').length; for (const hx of k.holes) if (alive < 3) { const m = sc.spawnMob('rat', hx, 3 * TILE); if (m) { m.dir = Math.sign(p.x - hx) || 1; sc.graceMob && sc.graceMob(m, 500); } } }
      else if (k.act === 'wave') { sc.cameras.main.shake(220, 0.01); SFX.play('fall'); for (const d of [-1, 1]) shoot(sc, k.x + d * 80, gy - 18, d * (k.ph2 ? 360 : 290), 0, { r: 20, col: 0x8ae04a, hit: 24, life: 2400 }); }
      else { shoot(sc, k.x, k.y - 260, (p.x - k.x) * 0.95, -620, { key: 'w6_lid', scale: 0.7, g: 1100, hit: 30, life: 3000 }); SFX.tone(300, 150, 0.12, 'square', 0.06); }
      k.state = 'rest'; k.t = k.ph2 ? 1000 : 1500; frame(0);
    }
  } else if (k.state === 'rest') { k.setVelocityX(0); frame(0); if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 1700 : 2400; } }
}

// ================= registry: world 6 =================
function cityAnims(sc: LvScene) { if (sc.textures.exists('w6_exit') && !sc.anims.exists('w6_exit_up')) sc.anims.create({ key: 'w6_exit_up', frames: sc.anims.generateFrameNumbers('w6_exit', { start: 0, end: 2 }), frameRate: 6, repeat: -1 }); }
const cityLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W6, bg: CITY_BG, tiles: CITY, water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: CITY_LOOK, ...o });
defLevel(26, cityLevel({ name: tr('Під мостом'), build: buildLevel26, mode: 'bridge6', music: 'music_level1', medal: [110, 160, 220], bg: [['w6_bridge', 0, 0.2]],
  tiles: { ...CITY, '#': ['w6_cobble', 'w6_cobble'], '=': 'w6_deck' }, winText: tr('Мости пройдено!') }));
defLevel(27, cityLevel({ name: tr('Зустрічна смуга'), build: buildLevel27, mode: 'traffic6', music: 'music_level2', tiles: { ...CITY, '#': ['w6_road', 'w6_asphalt'], '=': 'w6_kerb' }, winText: tr('Дорогу перейдено!') }));
defLevel(28, cityLevel({ name: tr('Люки'), build: buildLevel28, mode: 'sewer', music: 'music_level3', ckTile: 'w6_grate', tiles: { ...CITY, H: 'w6_sewer', C: 'w6_sewer' }, winText: tr('Каналізацію пройдено!') }));
defLevel(29, cityLevel({ name: tr('Скейт містом'), build: buildLevel29, mode: 'ride6', medal: [70, 90, 120], vehicle: 'w6_skate', vehicleScale: 0.3, vehicleDy: 4, rideSpeed: 310, music: 'music_level4', winText: tr('Оце так трюки!') }));
defLevel(30, cityLevel({ name: tr('Будмайданчик'), build: buildLevel30, mode: 'crane6', music: 'music_level5', medal: [150, 210, 290], goal: 'portal', bg: [['w6_site', 0, 0.1]],
  tiles: { '#': ['w6_concrete', 'w6_concrete'], '=': 'w6_beam', S: 'w6_brick', D: 'w6_concrete', H: 'w6_sewer', C: 'w6_sewer', G: 'w6_grate' }, winText: tr('Місто врятовано!'),
  look: { tint: [0xffffff, 0xf0f4f8], haze: [0xcfe4f2, 0.08], lip: [0xffe8a0, 0.9] } }));
for (const id of [26, 27, 28, 29, 30]) { const L = LVL[id], prep = L.prepare; L.prepare = (sc: LvScene) => { prep!(sc); cityAnims(sc); }; }

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
type CraneHook = { im: Phaser.GameObjects.Image; cable: Phaser.GameObjects.Graphics; a: number; e: number; dir: number; wait: number; y: number };
declare module '../../engine/game' {
  interface Game {
    cars: { im: Phaser.GameObjects.Sprite; L: Game['lanes'][number]; v: number; dead?: boolean }[];
    floods: { a: number; e: number; }[];
    // any: world14 keeps other objects under the same name (lasso hooks); one shape for both needs world14 typed first
    // world 6 crane hooks and world 14 lasso hooks share the field; each world reads only its own kind
    hooks: (CraneHook | { x: number; y: number; im: Phaser.GameObjects.Image; tx: number; ty: number })[];
    hydrants: { im: Phaser.GameObjects.Sprite; x: number; y: number; dir: number; t: number; st: number; }[];
    inFlood: boolean;
    junk: { im: Phaser.GameObjects.Image; x: number; y: number; ph: number; r: number; }[];
    lanes: { a: number; e: number; y: number; gap: number; t: number }[];
    obstacles: { x: number; top: number; w: number; hit: boolean; roof?: boolean }[];
    onHook: CraneHook | null;
    padTo: { [id: string]: { x: number; y: number } };
    pads: { x: number; y: number; to: string | number; im?: Phaser.GameObjects.Image }[];
    puddles: { x: number; y: number; cool: number; }[];
    slipDir: number;
    surfaces: { x: number; to: string | number }[];
    bounceT: number;
    hookCd: number;
    slipT: number;
  }
  interface GameMob {
    act: string;
    holes: number[];
    loaded: boolean;
    next: number;
    nutT: number;
  }
}
