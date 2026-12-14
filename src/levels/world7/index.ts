// World 7 «Джунглі й вулкан» (levels 31-35). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// stompCheck, bossBase, bossDown, makeTreasure, darts/levers/gates) and adds: swinging lianas over the swamp (31),
// the raft on the river (32, the ride mode), the two-tier temple (33), lava rising under a climb with falling rocks (34)
// and the boss Stone Totem (35). Art is baked in the studio (2d-video engine/junglelevel.js → assets/w7_*).
import { GRAV, MOBS, ROWS, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, LVL, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/index';
import { updateDarts, updateLevers } from '../world4/index';

WORLDS.push({ name: tr('Джунглі й вулкан') });
const W7 = ['w7_jungle', 'w7_volcano', 'w7_grasstop', 'w7_dirt', 'w7_templetop', 'w7_temple', 'w7_branch', 'w7_plank', 'w7_water', 'w7_river', 'w7_riverdeep', 'w7_mud',
  'w7_basalttop', 'w7_basalt', 'w7_ledge', 'w7_crust', 'w7_lava', 'w7_monkey', 'w7_coconut', 'w7_frog', 'w7_snake', 'w7_parrot', 'w7_lizard',
  'w7_fireball', 'w7_croc', 'w7_log', 'w7_raft', 'w7_vine', 'w7_rock', 'w7_leaf', 'w7_totem'];
MODE_KEYS.push('vines', 'held', 'grabCd', 'lavaY', 'lavaImg', 'lavaEdge', 'zones', 'rockfalls', 'leaves', 'crocs', 'raftLand', 'raftX', 'raftY', 'raftShore');
const JUNGLE = { '#': ['w7_grasstop', 'w7_dirt'], '=': 'w7_branch', S: 'w7_temple', D: 'w7_templetop', H: 'w7_plank', C: 'w7_dirt', G: 'w7_temple', K: 'k5_spikes' };
const JUNGLE_LOOK = { tint: [0xffffff], haze: [0x1e3a24, 0.16], lip: [0x9be86a, 0.9] };
const w7Anims = (sc: LvScene) => {
  for (const [key, tex, rate] of [['w7_mud_a', 'w7_mud', 3], ['w7_lava_a', 'w7_lava', 4]] as [string, string, number][]) if (sc.textures.exists(tex) && !sc.anims.exists(key)) sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(tex, {}), frameRate: rate, repeat: -1 });
};
// the grid row of the first solid block at or below row r in column c (for shadows and landing spots)
const floorRow = (sc: LvScene, c: number, r = 0) => { for (let y = Math.max(0, r); y < ROWS; y++) if (isSolid((sc.L.grid[y] || [])[c])) return y; return ROWS; };

// ---------- mobs (art faces +x) ----------
const hold = (m: GameMob, dt: number) => { if (m.stun > 0) { m.stun -= dt; return true; } return false; };
// monkey: sits on a branch, lobs coconuts at Sava in an arc
MOBS.monkey = { tex: 'w7_monkey', body: [95, 100, 110, 150], hp: 2, speed: 0, rate: 5,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.throwT = 900 + Math.random() * 900; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = p.x - m.x; m.setVelocityX(0); m.setFlipX(d < 0);
    m.throwT -= dt; const near = Math.abs(d) < 560 && Math.abs(p.y - m.y) < 360;
    m.setFrame(near && m.throwT < 450 ? 2 : Math.floor((sc.time.now + m.homeX) / 400) % 2);
    // the same arc as before, flown 20% faster: speeds x1.2, gravity x1.44
    if (m.throwT <= 0) { m.throwT = 1600; if (near && Math.abs(d) > 30) { shoot(sc, m.x + Math.sign(d) * 20, m.y - 95, Phaser.Math.Clamp(d / 0.95, -430, 430) * 1.2, (-430 + (p.y - m.y) * 0.5) * 1.2, { key: 'w7_coconut', scale: 0.62, g: 900 * 1.44, hit: 22, life: 3000 }); SFX.tone(500, 260, 0.08, 'triangle', 0.04); } }
  } };
// frog: sits, then hops at Sava
MOBS.frog = { tex: 'w7_frog', body: [110, 110, 130, 100], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.hopT = 700 + Math.random() * 900; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = p.x - m.x, onG = m.body.blocked.down;
    if (!onG) { m.setFrame(1); return; }
    m.setFrame(0); m.setVelocityX(0); m.hopT -= dt;
    if (m.hopT <= 0) { m.hopT = 1300; if (Math.abs(d) < 520) { m.setFlipX(d < 0); m.setVelocity(Math.sign(d) * 210, -640); SFX.tone(260, 520, 0.08, 'square', 0.03); } }
  } };
// snake: hangs on a liana from a branch (entity row = the branch), lunges when Sava walks under it. dir sets which way it lunges
MOBS.snake = { tex: 'w7_snake', body: [60, 150, 150, 110], hp: 1, speed: 0, rate: 2,
  init(sc, m) {
    const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.setFrame(0); m.sdir = e.dir || 1; m.strikeT = 0; m.cd = 0;
    m.setFlipX(m.sdir < 0); m.setOrigin(m.sdir < 0 ? 190 / 280 : 90 / 280, 0); m.y = e.row! * TILE; if (m.sdir < 0) m.body.setOffset(70, 150);
  },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = (p.x - m.x) * m.sdir; m.setVelocity(0, 0);
    m.strikeT = Math.max(0, m.strikeT - dt); m.cd = Math.max(0, m.cd - dt);
    if (!m.strikeT && !m.cd && d > -20 && d < 190 && p.y > m.y + 60) { m.strikeT = 700; m.cd = 1700; SFX.tone(900, 300, 0.1, 'sawtooth', 0.03); }
    m.setFrame(m.strikeT ? 1 : 0);
  } };
// parrot: circles above its spot, dives at Sava, flies back up
MOBS.parrot = { tex: 'w7_parrot', body: [140, 110, 130, 90], hp: 1, speed: 0, rate: 7,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.homeY = m.y; m.ps = 'fly'; m.cd = 1500; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, t = sc.time.now / 1000; m.cd -= dt;
    if (m.ps === 'fly') {
      m.anims.stop(); m.setFrame(Math.floor((sc.time.now + m.homeX) / 120) % 2);
      const tx = m.homeX + Math.sin(t * 0.9 + m.ph) * 130; m.setVelocity((tx - m.x) * 2.5, (m.homeY - m.y) * 2.5); m.setFlipX(m.body.velocity.x < 0);
      if (m.cd <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 80) { m.ps = 'dive'; m.tx = p.x; m.ty = p.y - 40; m.anims.stop(); m.setFrame(2); SFX.tone(1200, 700, 0.12, 'square', 0.03); }
    } else if (m.ps === 'dive') {
      const dx = m.tx - m.x, dy = m.ty - m.y, L = Math.hypot(dx, dy) || 1; m.setVelocity(dx / L * 430, dy / L * 430); m.setFlipX(dx < 0);
      if (L < 24 || m.y > WORLD_H - 2 * TILE) { m.ps = 'up'; }
    } else { m.setVelocity(0, -260); if (m.y <= m.homeY) { m.ps = 'fly'; m.second = !m.second; m.cd = m.second ? 0 : 2200; } }
  } };
// fire lizard: paces near its spot, stops and spits a fireball along the ground
MOBS.lizard = { tex: 'w7_lizard', body: [150, 80, 160, 70], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.spitT = 1500 + Math.random() * 1200; m.pdir = -1; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = p.x - m.x; m.spitT -= dt;
    if (m.spitT < 450 && Math.abs(d) < 520 && Math.abs(p.y - m.y) < 120) {
      m.setVelocityX(0); m.anims.stop(); m.setFrame(2); m.setFlipX(d < 0);
      if (m.spitT <= 0) {
        m.spitT = 3400; const dir = Math.sign(d) || 1;
        const spit = () => { shoot(sc, m.x + dir * 80, m.y - 30, dir * 330, 0, { key: 'w7_fireball', scale: 0.6, hit: 22, life: 2400 }); sc.shots[sc.shots.length - 1].img.setFlipX(dir > 0); SFX.noise(0.12, 0.08, 700); };
        spit(); sc.time.delayedCall(250, () => { if (m.active && m.alive) spit(); });
      }
      return;
    }
    if (m.spitT <= 0) m.spitT = 3400;
    m.anims.stop(); m.setFrame(Math.floor((sc.time.now + m.homeX) / 160) % 2);
    if (Math.abs(m.x - m.homeX) > 110) m.pdir = m.x > m.homeX ? -1 : 1;
    m.setVelocityX(m.pdir * 55); m.setFlipX(m.pdir < 0);
  } };

// ---------- 31: Ліани над болотом (mode swing7) ----------
// touch the flower ring at the end of a liana to grab it; swing with ◀ ▶, jump to let go. The swamp sends you back.
const SWING = { pump: 2.6, damp: 0.25, max: 1.25, boost: 1.2, lift: 260 };
EXT_ENTS.liana = (sc, x, y, e) => {
  const len = (e.len || 5) * TILE, ay = e.row * TILE, img = sc.add.image(x, ay, 'w7_vine').setOrigin(0.5, 0).setDepth(9);
  const k = len / 375; img.setScale(k);
  const ring = sc.add.circle(x, ay + len, 22, 0xfff07a, 0.3).setDepth(8); sc.tweens.add({ targets: ring, scale: 1.5, alpha: 0.05, yoyo: true, repeat: -1, duration: 600 });
  (sc.vines = sc.vines || []).push({ x, y: ay, len, img, ring, ang: 0, angV: 0 });
};
const ringPos = (v: LvScene['vines'][number]) => [v.x - Math.sin(v.ang) * v.len, v.y + Math.cos(v.ang) * v.len];
function grabVine(sc: LvScene, v: LvScene['vines'][number]) {
  const p = sc.player; sc.held = v; p.body.setAllowGravity(false);
  v.angV = Phaser.Math.Clamp(-p.body.velocity.x / v.len, -2.2, 2.2); SFX.tone(400, 700, 0.08, 'triangle', 0.05);
}
function letGo(sc: LvScene, jump: boolean) {
  const v = sc.held, p = sc.player; if (!v) return; sc.held = null; p.body.setAllowGravity(true); sc.grabCd = { v, t: 450 };
  if (jump) { const vx = -Math.cos(v.ang) * v.angV * v.len * SWING.boost, vy = -Math.sin(v.ang) * v.angV * v.len - SWING.lift; p.setVelocity(vx, vy); SFX.play('jump'); }
}
MODES.swing7 = {
  create(sc) { sc.held = null; sc.grabCd = null; },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, v = sc.held, s = dt / 1000;
    if (sc.grabCd) { sc.grabCd.t -= dt; if (sc.grabCd.t <= 0) sc.grabCd = null; }
    if (!v) {
      if (onGround || sc.respawning) return false;
      // the ring is caught anywhere from the head to the feet, so a jump through it never misses
      for (const w of sc.vines || []) { if (sc.grabCd && sc.grabCd.v === w) continue; const [rx, ry] = ringPos(w); if (Math.abs(p.x - rx) < 56 && ry > p.y - 170 && ry < p.y + 10) { grabVine(sc, w); return true; } }
      return false;
    }
    const inp = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    v.angV += (-(GRAV / v.len) * Math.sin(v.ang) - inp * SWING.pump - v.angV * SWING.damp) * s;
    v.ang = Phaser.Math.Clamp(v.ang + v.angV * s, -SWING.max, SWING.max); if (Math.abs(v.ang) >= SWING.max) v.angV *= 0.5;
    const [rx, ry] = ringPos(v); p.setVelocity(0, 0); p.setPosition(rx, ry + 100);
    const vx = -Math.cos(v.ang) * v.angV; if (Math.abs(vx) > 0.2) { p.facing = vx > 0 ? 1 : -1; p.setFlipX(vx < 0); }
    if (c.jump && !sc.jumpHeld) letGo(sc, true);
    sc.jumpHeld = c.jump;
    return true;
  },
  anim(sc) { if (sc.held) return sc.ak + '_up'; },
  update(sc, dt, time) {
    for (const v of sc.vines || []) { if (v !== sc.held) { v.ang *= 0.98; v.ang += Math.sin(time / 700 + v.x) * 0.002; } v.img.setRotation(v.ang); const [rx, ry] = ringPos(v); v.ring.setPosition(rx, ry); }
    updateShots(sc, dt);
  },
  respawn(sc) { letGo(sc, false); clearShots(sc); sc.grabCd = null; for (const v of sc.vines || []) { v.ang = 0; v.angV = 0; } },
};
function buildLevel31() {
  const b = mk(184), G = b.G;
  const swamp = (a: number, e: number, vines: number[]) => { b.pool(a, e, 'W'); for (const x of vines) b.ent('liana', x, 0, { len: 6 }); };
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 9, 7); b.ent('chest', 12);
  swamp(15, 23, [18]); b.gems(17, 20, 5);
  b.ground(24, 33); b.ent('check', 25); b.plat(28, 31, 5); b.ent('monkey', 30, 5); b.gems(27, 32, 7);
  swamp(34, 45, [36, 41]); b.gems(36, 43, 5);
  b.ground(46, 57); b.ent('frog', 52); b.ent('chest', 55); b.gems(48, 50, 7);
  swamp(58, 66, [61]); b.gems(60, 63, 5);
  b.ground(67, 77); b.ent('check', 68); b.ent('parrot', 72, 3); b.gems(69, 75, 7);
  swamp(78, 94, [80, 85, 90]); b.gems(80, 92, 5);
  b.ground(95, 107); b.ent('check', 96); b.plat(100, 104, 4); b.ent('snake', 102, 5, { dir: -1 }); b.ent('chest', 106); b.gems(98, 99, 7);
  swamp(108, 120, [110, 116]); b.gems(110, 118, 5);
  b.ground(121, 133); b.ent('check', 122); b.plat(126, 129, 5); b.ent('monkey', 128, 5); b.ent('frog', 131); b.gems(124, 130, 7);
  swamp(134, 150, [136, 141, 146]); b.gems(136, 148, 5);
  b.ground(151, 183); b.ent('check', 152); b.ent('frog', 160); b.ent('parrot', 166, 3); b.gems(156, 170, 7); b.ent('chest', 172);
  b.ent('end', 178);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ліани над болотом') };
}

// ---------- 32: Пліт по річці (mode ride: the raft floats on its own; jump over logs, crocodiles and rapids) ----------
EXT_ENTS.rlog = (sc, x, y) => {
  const im = sc.add.image(x, y + 6, 'w7_log').setOrigin(0.5, 0.75).setScale(0.62).setDepth(9);
  sc.tweens.add({ targets: im, y: im.y - 4, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });
  (sc.obstacles = sc.obstacles || []).push({ x, top: y - 46, w: 34, hit: false });
};
EXT_ENTS.croc = (sc, x, y) => {
  const im = sc.add.sprite(x, y + 8, 'w7_croc', 0).setOrigin(0.5, 290 / 340).setScale(0.62).setFlipX(true).setDepth(9);
  (sc.obstacles = sc.obstacles || []).push({ x: x - 40, top: y - 56, w: 70, hit: false }); (sc.crocs = sc.crocs || []).push(im);
};
// the ride mode plus crocodiles that open their jaws as the raft comes close
// on the far bank (plank tiles under the hero) the raft stays at the shore and the hero runs on
MODES.raft7 = { ...MODES.ride,
  anim(sc, want, onGround) { return sc.raftLand ? want : MODES.ride.anim!(sc, want, onGround); },
  update(sc, dt, time) {
    MODES.ride.update!(sc, dt, time);
    const p = sc.player, row = sc.L.grid[Math.floor((p.body.bottom + 4) / TILE)];
    sc.raftLand = !!row && row[Math.floor(p.x / TILE)] === 'H' && p.x > 20 * TILE;
    if (sc.raftLand && sc.raftX != null) {
      if (!sc.raftShore) { sc.raftShore = true; sc.raftX = Math.min(sc.raftX, Math.floor(p.x / TILE) * TILE - sc.vehicle.displayWidth / 2 + 8); }
      sc.vehicle.setPosition(sc.raftX, sc.raftY);
    } else if (!sc.raftLand) { sc.raftShore = false; sc.raftX = sc.vehicle.x; sc.raftY = sc.vehicle.y; }
    for (const im of sc.crocs || []) { const d = im.x - sc.player.x; im.setFrame(d > -40 && d < 260 ? 1 : 0); }
  } };
function buildLevel32() {
  const b = mk(240), G = b.G;
  const river = (a: number, e: number, top = G) => b.ground(a, e, '#', top);
  b.ground(0, 8, 'H'); b.ent('start', 3); river(9, 30); b.gems(12, 15, 7);
  b.ent('rlog', 20); b.gems(19, 21, 6); river(31, 33, G - 1); river(34, 50); b.gems(30, 33, 6);
  b.ent('check', 36); b.ent('croc', 44); b.gems(42, 45, 6); b.ent('rlog', 52); river(51, 70); b.gems(56, 60, 7);
  b.ent('croc', 64); river(71, 73, G - 1); river(74, 90); b.ent('rlog', 80); b.ent('check', 84); b.gems(88, 92, 6);
  b.ent('croc', 96); river(91, 110); b.ent('rlog', 104); b.ent('rlog', 108); b.gems(103, 109, 5);
  river(111, 113, G - 1); river(114, 140); b.ent('check', 116); b.ent('croc', 124); b.gems(122, 126, 6); b.ent('rlog', 132); b.ent('croc', 138);
  river(141, 143, G - 1); river(144, 145, G - 2); river(146, 170); b.gems(141, 146, 5); b.ent('check', 150); b.ent('rlog', 158); b.ent('croc', 164); b.gems(160, 168, 7);
  river(171, 200); b.ent('rlog', 176); b.ent('croc', 184); b.ent('rlog', 190); b.ent('croc', 197); b.gems(186, 189, 6);
  river(201, 203, G - 1); river(204, 220); b.ent('check', 206); b.ent('rlog', 212); b.gems(214, 218, 7);
  b.ground(221, 239, 'H'); b.ent('end', 230);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пліт по річці') };
}

// ---------- 33: Храм у джунглях (two tiers: crown bridges on top, temple halls with traps and levers below) ----------
MODES.temple7 = { update(sc, dt) { updateShots(sc, dt); updateDarts(sc, dt); updateLevers(sc); } , respawn(sc) { clearShots(sc); } };
function buildLevel33() {
  const b = mk(210), G = b.G;
  const roof = (a: number, e: number, ch = 'S') => { b.plat(a, e, 3, ch); if (ch === 'S') b.plat(a, e, 4, 'S'); };
  b.ground(0, 209); b.ent('start', 3); b.gems(6, 8, 7);
  // lower hall: spikes, darts, snakes from the roof, levers that open the gates
  b.ent('frog', 18); b.ground(24, 26, 'K', G); b.gems(24, 26, 6); b.ent('dart', 32, 7, { dir: -1, at: 40 }); b.ent('lever', 36);
  b.col(42, 5, 8, 'G'); b.ent('gate', 42, G, { id: 1 }); b.ent('check', 45);
  b.ent('snake', 52, 5, { dir: 1 }); b.ent('frog', 58); b.ground(62, 64, 'K', G); b.gems(62, 64, 6);
  b.ent('dart', 72, 8, { dir: -1, at: 80 }); b.ent('lever', 78);
  b.col(84, 5, 8, 'G'); b.ent('gate', 84, G, { id: 2 }); b.ent('check', 87);
  b.ent('monkey', 94); b.ent('snake', 100, 5, { dir: -1 }); b.ground(104, 106, 'K', G); b.ent('frog', 112);
  b.ent('dart', 118, 7, { dir: -1, at: 128 }); b.ent('lever', 126); b.col(132, 5, 8, 'G'); b.ent('gate', 132, G, { id: 3 }); b.ent('check', 135);
  b.ent('snake', 142, 5, { dir: 1 }); b.ground(148, 150, 'K', G); b.gems(148, 150, 6); b.ent('monkey', 156); b.ent('frog', 164);
  b.ent('dart', 170, 8, { dir: -1, at: 178 }); b.ent('lever', 176); b.col(182, 5, 8, 'G'); b.ent('gate', 182, G, { id: 4 }); b.ent('check', 185);
  // upper path on the roof: stone slabs, plank bridges over the gates, gems and chests, parrots and monkeys
  // the roof has a hole over every spike pit (a jump needs the full height) and a step at its right side to change tiers
  b.plat(9, 11, 6); for (const [a, e] of [[13, 21], [30, 40], [46, 59], [68, 80], [88, 101], [110, 128], [136, 145], [154, 178], [186, 196]]) roof(a, e);
  for (const x of [28, 66, 108, 152]) b.plat(x, x + 1, 5);
  for (const [a, e] of [[41, 45], [81, 87], [129, 135], [179, 185]]) roof(a, e, 'H');
  b.gems(16, 38, 2); b.ent('chest', 30, 3); b.ent('parrot', 60, 1); b.ent('monkey', 70, 3); b.gems(50, 78, 2); b.ent('chest', 96, 3);
  b.ent('parrot', 110, 1); b.gems(92, 126, 2); b.ent('monkey', 158, 3); b.ent('chest', 160, 3); b.gems(140, 176, 2); b.ent('parrot', 190, 1);
  b.plat(197, 199, 6); b.ent('chest', 202); b.gems(200, 203, 7);
  b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Храм у джунглях') };
}

// ---------- 34: Вулкан прокидається (mode volcano7: lava rises while you climb, drains at the top; rocks fall with a red warning) ----------
const LAVA = { rest: 10.6 * TILE, rise: 9, rise2: 12, drain: 140 };
EXT_ENTS.lzone = (sc, x, y, e) => { (sc.zones = sc.zones || []).push({ x0: x, x1: ((e.to as number) + 0.5) * TILE, fast: !!e.fast }); };
EXT_ENTS.rockfall = (sc, x) => { (sc.rockfalls = sc.rockfalls || []).push({ x, t: 0, warn: null }); };
function dropRock(sc: LvScene, r: LvScene['rockfalls'][number]) {
  const c = Math.floor(r.x / TILE), gy = floorRow(sc, c, 2) * TILE;
  r.warn = sc.add.rectangle(r.x, gy - 6, 70, 12, 0xff3a2a, 0.8).setStrokeStyle(3, 0x1c1420).setDepth(7);
  sc.tweens.add({ targets: r.warn, alpha: 0.2, yoyo: true, repeat: 3, duration: 110 });
  sc.time.delayedCall(900, () => {
    if (r.warn) { r.warn.destroy(); r.warn = null; } if (!sc.scene.isActive() || sc.won) return;
    const rock = sc.add.image(r.x, -40, 'w7_rock').setScale(0.7).setDepth(14);
    sc.tweens.add({ targets: rock, y: gy - 22, angle: 160, duration: 480, ease: 'Quad.in', onComplete: () => {
      const p = sc.player; if (Math.abs(p.x - r.x) < 46 && Math.abs(p.body.bottom - gy) < 70) sc.hurt(p.x < r.x ? -1 : 1);
      sc.cameras.main.shake(120, 0.006); SFX.play('fall'); sc.puff(r.x, gy);
      sc.tweens.add({ targets: rock, alpha: 0, duration: 300, delay: 200, onComplete: () => rock.destroy() });
    } });
  });
}
MODES.volcano7 = {
  create(sc) {
    sc.lavaY = LAVA.rest; sc.lavaImg = sc.add.tileSprite(0, sc.lavaY, sc.L.W * TILE, WORLD_H, 'w7_lava', 0).setOrigin(0).setDepth(12).setTileScale(0.5);
    sc.lavaEdge = sc.add.rectangle(0, sc.lavaY, sc.L.W * TILE, 8, 0xffd23f).setOrigin(0, 0.5).setDepth(12);
  },
  update(sc, dt, time) {
    const p = sc.player, s = dt / 1000, z = (sc.zones || []).find((q) => p.x > q.x0 && p.x < q.x1);
    if (z && !sc.respawning) sc.lavaY -= (z.fast ? LAVA.rise2 : LAVA.rise) * s; else sc.lavaY = Math.min(LAVA.rest, sc.lavaY + LAVA.drain * s);
    sc.lavaImg.y = sc.lavaY + Math.sin(time / 300) * 3; sc.lavaImg.tilePositionX = time / 40; sc.lavaEdge.y = sc.lavaImg.y;
    if (p.body.bottom > sc.lavaY + 14 && !sc.respawning) sc.fallOut(true);
    for (const r of sc.rockfalls || []) { r.t -= dt; if (r.t <= 0 && Math.abs(p.x - r.x) < 240 && !r.warn) { r.t = 2600; dropRock(sc, r); } }
    updateShots(sc, dt);
  },
  respawn(sc) { sc.lavaY = LAVA.rest; clearShots(sc); },
};
function buildLevel34() {
  const b = mk(214), G = b.G;
  // one climb: ground at its start, lava pool under it, ledges stepping up to a top shelf with the checkpoint, then steps down
  const climb = (x0: number, fast: boolean) => {
    b.ent('lzone', x0, G, { to: x0 + 27, fast });
    b.pool(x0 + 1, x0 + 46, 'L', G + 1);
    const steps = [[x0 + 2, 8], [x0 + 7, 7], [x0 + 12, 6], [x0 + 17, 5], [x0 + 22, 4]];
    steps.forEach(([sx, r], i) => { b.plat(sx, sx + 2, r); if (i % 2) b.gems(sx, sx + 2, r - 1); });
    b.plat(x0 + 27, x0 + 37, 3, 'S'); b.ent('check', x0 + 30, 3); b.ent('chest', x0 + 36, 3);
    for (const [sx, r] of [[x0 + 39, 4], [x0 + 42, 6], [x0 + 45, 8]]) b.plat(sx, sx + 1, r);
    b.ent('rockfall', x0 + 13); b.ent('rockfall', x0 + 24);
  };
  b.ground(0, 13); b.ent('start', 3); b.gems(6, 9, 7); b.ent('lizard', 11);
  climb(14, false); b.ground(61, 70); b.ent('lizard', 66);
  climb(71, false); b.ground(118, 127); b.ent('lizard', 122); b.ent('chest', 126);
  climb(128, true); b.ground(175, 213); b.ent('check', 177); b.ent('lizard', 186); b.ent('rockfall', 192); b.gems(194, 200, 7);
  b.ent('end', 206);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вулкан прокидається') };
}

// ---------- 35: Кам’яний Тотем (boss) ----------
// three heads: the top one attacks (fire spit, leaf boomerang or a stomp), then the totem crouches and the top head can be hit.
// Every 4 hits break a head; with fewer heads it is angrier and faster.
const TOTEM: { perHead: number; scale: number; bodyW: number; h: { [k: number]: number[] } } = { perHead: 4, scale: 0.5, bodyW: 240, h: { 3: [470, 390], 2: [342, 275], 1: [210, 160] } };
function buildLevel35() {
  const b = mk(142), G = b.G;
  b.ground(0, 141); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('frog', 16); b.plat(20, 23, 6); b.ent('monkey', 22, 6); b.ent('check', 28); b.ground(32, 34, 'K', G); b.gems(32, 34, 6);
  b.ent('parrot', 42, 3); b.ent('frog', 48); b.plat(54, 57, 6); b.ent('chest', 56, 6); b.ent('snake', 62, 2, { dir: -1 }); b.plat(60, 64, 1);
  b.ent('check', 70); b.ent('monkey', 78); b.gems(80, 86, 7); b.ent('chest', 88); b.ent('check', 92);
  b.ent('totem', 122);
  b.ent('end', 136);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Кам’яний Тотем'), arena: { x0: 99, x1: 129, trigger: 101 } };
}
EXT_ENTS.totem = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w7_totem', 0).setScale(TOTEM.scale).setDepth(8);
  k.setOrigin(0.5, 620 / 630); k.body.setAllowGravity(false); k.setImmovable(true);
  bossBase(sc, k, { kind: 'totem', name: tr('КАМ’ЯНИЙ ТОТЕМ'), intro: tr('Кам’яний Тотем!'), hp: TOTEM.perHead * 3, noPillars: true, anim: null });
  k.anims.stop(); k.setFrame(0); totemBody(k, 3, 0); k.graceUntil = Infinity; k.harmless = true; sc.leaves = [];
  k.bossUpdate = (dt: number, time: number) => totemUpdate(sc, k, dt, time);
  k.bossKill = () => { clearLeaves(sc); bossDown(sc, k, tr('Тотем розсипався!')); };
  k.bossReset = () => { clearShots(sc); clearLeaves(sc); k.hp = k.maxHp; k.state = 'sleep'; k.t = 0; k.setPosition(k.homeX, k.homeY); k.setFrame(0); totemBody(k, 3, 0); k.graceUntil = Infinity; };
};
const totemHeads = (k: GameMob) => Math.max(1, Math.ceil(k.hp / TOTEM.perHead));
function totemBody(k: GameMob, heads: number, crouch: number | boolean) { const h = TOTEM.h[heads][crouch ? 1 : 0]; k.body.setSize(TOTEM.bodyW, h).setOffset(100, 620 - h); }
function totemFrame(k: GameMob, heads: number, pose: number) { k.setFrame((3 - heads) * 3 + pose); totemBody(k, heads, pose === 1); }
function clearLeaves(sc: LvScene) { (sc.leaves || []).forEach(l => l.img.destroy()); sc.leaves = []; }
function totemUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, heads = totemHeads(k), angry = heads < 3, sp = angry ? (heads === 1 ? 1.6 : 1.3) : 1, gy = 9 * TILE, dir = p.x < k.x ? -1 : 1;
  k.t -= dt * sp; updateShots(sc, dt);
  // a broken head: stone chunks fly off, the stack drops
  if (k.lastHeads && heads < k.lastHeads) { sc.cameras.main.shake(380, 0.014); SFX.play('kill'); for (let i = 0; i < 8; i++) { const c = sc.add.image(k.x, k.y - TOTEM.h[heads][0] * TOTEM.scale - 40, 'w7_rock').setScale(0.4).setDepth(16); sc.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-220, 220), y: gy - 10, angle: 300, duration: 700, ease: 'Quad.in', onComplete: () => c.destroy() }); } k.state = 'idle'; k.t = 900; }
  k.lastHeads = heads;
  for (const l of sc.leaves) {
    l.vx += l.ax * dt / 1000; l.img.x += l.vx * dt / 1000; l.img.angle += dt * 0.9;
    if (Math.abs(l.img.x - p.x) < 40 && Math.abs(l.img.y - (p.y - 50)) < 50) sc.hurt(l.vx > 0 ? 1 : -1);
    if (Math.sign(l.vx) !== l.out && Math.abs(l.img.x - k.x) < 40) l.done = true;
  }
  sc.leaves = sc.leaves.filter(l => { if (l.done) l.img.destroy(); return !l.done; });
  const topKind = heads === 3 ? 'fire' : heads === 2 ? 'leaf' : 'stomp';
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1200; }
  if (k.state === 'idle') { totemFrame(k, heads, 0); k.graceUntil = Infinity; if (k.t <= 0) { k.state = 'attack'; k.t = 900; k.shotN = 0; } }
  else if (k.state === 'attack') {
    totemFrame(k, heads, topKind === 'stomp' ? 0 : 2);
    if (topKind === 'fire' && k.t < 700 - k.shotN * 220 && k.shotN < 3) { k.shotN++; const hy = k.y - TOTEM.h[3][0] * TOTEM.scale + 50, tx = p.x + (k.shotN - 2) * 70; shoot(sc, k.x, hy, (tx - k.x) / 1.1, -420, { key: 'w7_fireball', scale: 0.6, g: 760, hit: 24, life: 3000 }); SFX.noise(0.15, 0.12, 600); }
    if (topKind === 'leaf' && k.shotN === 0 && k.t < 600) { k.shotN = 1; const img = sc.add.image(k.x, k.y - TOTEM.h[2][0] * TOTEM.scale + 70, 'w7_leaf').setScale(0.7).setDepth(15); sc.leaves.push({ img, vx: dir * 560, ax: -dir * 520, out: dir }); SFX.tone(600, 900, 0.15, 'triangle', 0.05); }
    if (k.t <= 0) { k.state = 'crouch'; k.t = 1700; k.stomped = false; }
  } else if (k.state === 'crouch') {
    totemFrame(k, heads, 1); k.graceUntil = 0;
    if (!k.stomped) { k.stomped = true; sc.cameras.main.shake(260, 0.012); SFX.play('fall');
      for (const d of [-1, 1]) { const w = sc.add.image(k.x + d * 110, gy - 16, 'w7_rock').setScale(0.42).setDepth(15) as Phaser.GameObjects.Image & { vx: number }; w.vx = d * (topKind === 'stomp' ? 380 : 300); w.active = true; sc.shocks.push(w); } }
    if (k.t <= 0) { k.state = 'idle'; k.t = 1100; }
  }
}

// ================= registry: world 7 =================
const jungleLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W7, bg: [['w7_jungle', 0, 0.1]], tiles: JUNGLE, water: ['w7_mud', 'w7_mud_a'], goal: 'custom', makeGoal: makeTreasure, look: JUNGLE_LOOK, ...o });
defLevel(31, jungleLevel({ name: tr('Ліани над болотом'), build: buildLevel31, mode: 'swing7', music: 'music_level1', winText: tr('Болото позаду!') }));
defLevel(32, jungleLevel({ name: tr('Пліт по річці'), build: buildLevel32, mode: 'raft7', music: 'music_level2', medal: [70, 90, 120], vehicle: 'w7_raft', vehicleScale: 0.5, vehicleDy: 2, rideSpeed: 280, rideText: '🌊',
  tiles: { ...JUNGLE, '#': ['w7_river', 'w7_riverdeep'], H: 'w7_grasstop' }, winText: tr('Річку подолано!') }));
defLevel(33, jungleLevel({ name: tr('Храм у джунглях'), build: buildLevel33, mode: 'temple7', music: 'music_level3', medal: [130, 180, 250],
  tiles: { ...JUNGLE, '#': ['w7_templetop', 'w7_temple'] }, winText: tr('Храм пройдено!') }));
defLevel(34, jungleLevel({ name: tr('Вулкан прокидається'), build: buildLevel34, mode: 'volcano7', music: 'music_level4', medal: [130, 180, 250], bg: [['w7_volcano', 0, 0.1]], ckTile: 'w7_basalt',
  tiles: { '#': ['w7_basalttop', 'w7_basalt'], '=': 'w7_ledge', S: 'w7_crust', D: 'w7_basalttop', H: 'w7_ledge', C: 'w7_basalt', G: 'w7_basalt', K: 'k5_spikes' }, lava: ['w7_lava', 'w7_lava_a'],
  winText: tr('Вулкан позаду!'), look: { tint: [0xffffff], haze: [0x2a0e10, 0.18], lip: [0xffa040, 0.9] } }));
defLevel(35, jungleLevel({ name: tr('Кам’яний Тотем'), build: buildLevel35, mode: 'temple7', music: 'music_level5', medal: [150, 210, 290], goal: 'portal',
  tiles: { ...JUNGLE, '#': ['w7_templetop', 'w7_temple'] }, winText: tr('Джунглі врятовано!') }));
for (let id = 31; id <= 35; id++) { const prep = LVL[id].prepare; LVL[id].prepare = (sc: LvScene) => { prep!(sc); w7Anims(sc); }; }

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    crocs: Phaser.GameObjects.Sprite[];
    grabCd: { v: Game['vines'][number]; t: number } | null;
    held: Game['vines'][number] | null;
    lavaEdge: Phaser.GameObjects.Rectangle;
    lavaImg: Phaser.GameObjects.TileSprite;
    leaves: { img: Phaser.GameObjects.Image; vx: number; ax: number; out: number; done?: boolean }[];
    raftX: number;
    raftY: number;
    rockfalls: { x: number; t: number; warn: Phaser.GameObjects.Rectangle | null; }[];
    vines: { x: number; y: number; len: number; img: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Arc; ang: number; angV: number; }[];
    zones: { x0: number; x1: number; fast: boolean; }[];
    lavaY: number;
    raftLand: boolean;
    raftShore: boolean;
  }
  interface GameMob {
    lastHeads: number;
    pdir: number;
    ps: string;
    second: boolean;
    shotN: number;
    spitT: number;
    stomped: boolean;
  }
}
