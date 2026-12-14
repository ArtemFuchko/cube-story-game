// World 9 «Космос» (levels 41-45), the last world. Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots,
// clearShots, bossBase, bossDown, mountUp, MODES.fly) and adds two mechanics: a jetpack (hold jump to fly, the fuel
// icon empties, green orbs refill it) and gravity pads on the station (step on the arrow and you walk on the ceiling).
// Also baby saucers, little meteors, moon crabs, star rays, Sava's rocket and the boss Star Kraken.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/spacelevel.js → assets/w9_*).
import { CS, GRAV, JUMP, MOBS, RUN, SFX, TILE, WORLDS } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, mountUp, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/index';

WORLDS.push({ name: tr('Космос') });
const W9 = ['w9_moon', 'w9_space', 'w9_station', 'w9_moontop', 'w9_moonrock', 'w9_basetop', 'w9_base', 'w9_ledge', 'w9_crate', 'w9_floor', 'w9_hull', 'w9_beam', 'w9_ceil',
  'w9_grav', 'w9_ufo', 'w9_lball', 'w9_meteor', 'w9_crab', 'w9_ray', 'w9_rocket', 'w9_aster', 'w9_aster2', 'w9_junk', 'w9_jet', 'w9_fuel', 'w9_orb',
  'w9_kraken', 'w9_arm', 'w9_neb', 'w9_srock'];
MODE_KEYS.push('gpads', 'flipG', 'flipCd', 'fuel', 'fuelIcon', 'jetImg', 'jetOn', 'fuelOrbs', 'krG', 'krFx');
const MOON = { '#': ['w9_moontop', 'w9_moonrock'], '=': 'w9_ledge', S: 'w9_base', D: 'w9_basetop', H: 'w9_crate', C: 'w9_moonrock' };
const SPACE = { '#': ['w9_basetop', 'w9_base'], '=': 'w9_ledge', S: 'w9_base', D: 'w9_basetop', H: 'w9_crate' };
// station: D = the ceiling deck (the floor tile upside down), C = hull above it, H = the beam in the middle
const STATION = { '#': ['w9_floor', 'w9_hull'], C: 'w9_hull', D: 'w9_ceil', H: 'w9_beam', S: 'w9_hull', '=': 'w9_beam' };
const SPACE_LOOK = { tint: [0xffffff, 0xeef0ff], haze: [0x1a1840, 0.25], lip: [0x9fe6ff, 0.9] };
const SP_PINK = 0xff6fb0;
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
const spOff = (d: number) => d * 0.5 * CS;

// ---------- mobs ----------
// baby saucer: hovers around its home; when the hero is below, the eye turns red and it drops a pink light ball
MOBS.ufo = { tex: 'w9_ufo', body: [110, 60, 230, 120], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.cd = 900; m.alertT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, under = Math.abs(p.x - m.x) < 288 && Math.abs(p.y - m.y) > 60;
    m.cd -= dt;
    if (under && m.alertT <= 0 && m.cd <= 0) { m.alertT = 600; SFX.tone(700, 1300, 0.1, 'sine', 0.04); }
    if (m.alertT > 0) { m.alertT -= dt; if (m.alertT <= 0) { m.cd = 2400; for (const vx of [-70, 70]) shoot(sc, m.x, m.y + 30, vx, sc.flipG ? -60 : 60, { key: 'w9_lball', scale: CS * 0.8, g: sc.flipG ? -700 : 700, hit: 22, life: 2500 }); } }
    const tx = m.alertT > 0 ? Phaser.Math.Clamp(p.x, m.homeX - 260, m.homeX + 260) : m.homeX + Math.sin(t * 0.9 + m.ph) * 150;
    m.setVelocity((tx - m.x) * 1.6, (m.homeY + Math.sin(t * 2.6 + m.ph) * 18 - m.y) * 3);
    m.setFlipX(tx < m.x);
    m.setFrame(m.alertT > 0 ? 2 + (Math.floor(sc.time.now / 90) % 2) : Math.floor(sc.time.now / 200) % 2);
  } };
// little meteor: rolls toward the hero when he is near and hops now and then
MOBS.meteor = { tex: 'w9_meteor', body: [158, 170, 104, 100], hp: 2, speed: 0, rate: 10,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.hopT = 800 + Math.random() * 800; },
  upd(sc, m, dt) {
    const p = sc.player, near = Math.abs(p.x - m.x) < 420 && Math.abs(p.y - m.y) < 140, ground = m.body.blocked.down;
    if (near) m.dir = Math.sign(p.x - m.x) || m.dir;
    else if (m.x < m.homeX - 200) m.dir = 1; else if (m.x > m.homeX + 200) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.setVelocityX(m.dir * (near ? 150 : 60)); m.setFlipX(m.dir < 0);
    m.hopT -= dt; if (ground && m.hopT <= 0) { m.hopT = 1100 + Math.random() * 700; m.setVelocityY(-430); sc.puff(m.x, m.y); }
    m.setFrame(Math.floor(sc.time.now / (near ? 80 : 140)) % 4);
  } };
// moon crab: sits in its crater with only the eyes out (can't be hit); pops out when the hero comes close, runs at him sideways and snaps
MOBS.mcrab = { tex: 'w9_crab', body: [110, 168, 180, 102], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.hid = true; m.snapT = 0; m.harmless = true; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, close = Math.abs(dx) < 260 && Math.abs(p.y - m.y) < 120;
    if (m.hid) {
      m.setVelocityX(0); m.setFrame(0); m.graceUntil = sc.time.now + 100;
      if (close) { m.hid = false; m.harmless = false; m.setVelocityY(-260); SFX.tone(300, 700, 0.12, 'square', 0.04); }
      return;
    }
    if (Math.abs(dx) > 520 && Math.abs(m.x - m.homeX) < 60) { m.hid = true; m.harmless = true; return; }
    m.snapT = Math.max(0, m.snapT - dt);
    if (Math.abs(dx) < 110 && m.snapT <= 0) { m.snapT = 700; SFX.tone(900, 500, 0.06, 'square', 0.04); }
    const target = Math.abs(dx) > 520 ? m.homeX : p.x;
    m.setVelocityX(Phaser.Math.Clamp((target - m.x) * 2, -110, 110));
    m.setFrame(m.snapT > 350 ? 3 : 1 + (Math.floor(sc.time.now / 110) % 2));
  } };
// star ray: glides around its home; when the hero is near it flashes white, then dives at the spot where he was and glides back
MOBS.ray = { tex: 'w9_ray', body: [190, 110, 200, 60], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'glide'; m.t = 1000; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'glide') {
      m.setVelocity((m.homeX + Math.sin(t * 0.7 + m.ph) * 180 - m.x) * 1.4, (m.homeY + Math.sin(t * 1.9 + m.ph) * 26 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.7 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 260) % 2);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 340) { m.st = 'flash'; m.t = 700; m.tx = p.x; m.ty = p.y - 50; SFX.tone(1200, 1600, 0.08, 'sine', 0.04); }
    } else if (m.st === 'flash') {
      m.setVelocity(0, 0); m.setFrame(2); m.setTintFill(Math.floor(sc.time.now / 70) % 2 ? 0xffffff : 0xbfefff);
      if (m.t <= 0) { m.clearTint(); m.st = 'dive'; m.t = 900; const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1; m.setVelocity((m.tx - m.x) / d * 450, (m.ty - m.y) / d * 450); m.setFlipX(m.tx < m.x); }
    } else if (m.st === 'dive') { m.setFrame(2); if (m.t <= 0) { m.st = 'glide'; m.t = 2200; } }
  } };
// asteroids and junk (level 41): drift left and spin; touching one hurts, they can't be broken
const rockInit = (sc: LvScene, m: GameMob) => { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.hp = 999; m.ph = Math.random() * 6; m.spin = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 60); const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); if (e.big) m.setScale(CS * e.big); m.v = e.v || 120; };
const rockUpd = (sc: LvScene, m: GameMob, dt: number) => { const t = sc.time.now / 1000; m.setVelocity(-m.v, Math.sin(t * 1.5 + m.ph) * 24); m.angle += m.spin * dt / 1000; };
MOBS.aster = { tex: 'w9_aster', body: [24, 24, 92, 92], hp: 999, speed: 0, init: rockInit, upd: rockUpd };
MOBS.aster2 = { tex: 'w9_aster2', body: [24, 24, 92, 92], hp: 999, speed: 0, init: rockInit, upd: rockUpd };
MOBS.sjunk = { tex: 'w9_junk', body: [40, 20, 150, 80], hp: 999, speed: 0, init: rockInit, upd: rockUpd };

// ---------- 41: Sava's rocket (the fly mode without lightning; the rocket can't shoot) ----------
EXT_ENTS.rocket = (sc, x, y) => {
  const s = sc.add.sprite(x, y - 60, 'w9_rocket', 0).setScale(CS).setOrigin(860 / 1400, 260 / 560).setDepth(9); sc.mount = s;
  sc.tweens.add({ targets: s, y: s.y - 10, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
};
// the hero's feet sit at (94, 92) of the rocket's studio drawing; the hull and the wing hide his legs, the clear cockpit shows his head
// len: the rocket is drawn 18% shorter than baked; its origin is mirrored with the flip so the seat stays under the hero
const ROCKET_SEAT = { c: 0.72, dx: -spOff(188), dy: -spOff(184), len: 0.82 };
MODES.rocket = {
  create(sc) { MODES.fly.create!(sc); },
  move(sc, c, dt, time, onGround) { return MODES.fly.move!(sc, c, dt, time, onGround); },
  anim(sc, want) { if (sc.flying && /_(run|idle|up|down|crawl|slide|attack)$/.test(want)) return sc.ak + '_idle'; },
  attack(sc) { return !!sc.flying; },
  update(sc, dt, time) {
    const p = sc.player;
    if (!sc.flying && sc.mount && Math.abs(p.x - sc.mount.x) < 120 && Math.abs(p.y - sc.mount.y) < 130) mountUp(sc, true);
    sc.flourishT = 1e9;
    MODES.fly.update!(sc, dt, time);
    if (sc.flying) {
      const fr = p.frame, d = p.flipX ? -1 : 1; p.setCrop(0, 0, fr.width, fr.height * ROCKET_SEAT.c);
      const S = ROCKET_SEAT, ox = 860 / 1400;
      sc.mount.setScale(CS * S.len, CS).setOrigin(d < 0 ? 1 - ox : ox, 260 / 560).setPosition(p.x + S.dx * S.len * d, p.y + S.dy).setFlipX(p.flipX).setDepth(11).setFrame(Math.floor(time / 80) % 2);
    }
  },
  respawn(sc) { MODES.fly.respawn!(sc); },
};

// ---------- 42: the moon (low gravity, no banner) ----------
MODES.moon = {
  create(sc) { sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.62); },
  update(sc, dt) { if (!sc.bossOn) updateShots(sc, dt); },
  respawn(sc) { clearShots(sc); },
};

// ---------- 43: jetpack (new mechanic) ----------
// hold jump in the air: the pack lifts the hero while there is fuel; the icon top-left shows 4 bars;
// standing on a platform refills it slowly, a green orb fills it at once (and comes back later)
const FUEL_MAX = 100, FUEL_USE = 30, FUEL_REFILL = 70, JET_PUSH = 1900, JET_MAXUP = 300;
EXT_ENTS.orb = (sc, x, y) => {
  const im = sc.add.sprite(x, y - TILE / 2, 'w9_orb', 0).setScale(CS * 0.7).setDepth(6);
  sc.tweens.add({ targets: im, y: im.y - 8, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
  (sc.fuelOrbs = sc.fuelOrbs || []).push({ im, back: 0 });
};
function jetUi(sc: LvScene) {
  if (!sc.jetImg) sc.jetImg = sc.add.sprite(0, 0, 'w9_jet', 0).setOrigin(80 / 160, 130 / 360).setScale(CS).setDepth(9);
  if (!sc.fuelIcon) sc.fuelIcon = sc.add.sprite(36, 150, 'w9_fuel', 4).setScrollFactor(0).setScale(0.62).setDepth(60);
}
MODES.jet = {
  create(sc) { sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.55); sc.fuel = FUEL_MAX; jetUi(sc); },
  move(sc, c, dt, time, onGround) {
    const p = sc.player; sc.jetOn = false;
    if (onGround) { sc.fuel = Math.min(FUEL_MAX, sc.fuel + FUEL_REFILL * dt / 1000); return false; }
    // the first press is a normal jump (handled by the game); holding it after that lights the pack
    if (c.jump && sc.fuel > 0) {
      sc.jetOn = true; sc.fuel = Math.max(0, sc.fuel - FUEL_USE * dt / 1000);
      p.setVelocityY(Math.max(-JET_MAXUP, p.body.velocity.y - JET_PUSH * dt / 1000));
      if (p.y < 150) p.setVelocityY(Math.max(0, p.body.velocity.y));   // the head stays below the HUD
      if (time - (sc.jetSnd || 0) > 160) { sc.jetSnd = time; SFX.noise(0.08, 0.03, 900); }
    }
    return false;
  },
  update(sc, dt, time) {
    const p = sc.player; jetUi(sc); if (!sc.bossOn) updateShots(sc, dt);
    const d = p.flipX ? -1 : 1;
    sc.jetImg.setPosition(p.x - d * spOff(60), p.y - spOff(240)).setFlipX(p.flipX).setFrame(sc.jetOn ? 1 + (Math.floor(time / 60) % 2) : 0).setVisible(p.visible);
    const bars = Math.ceil(sc.fuel / (FUEL_MAX / 4) - 0.01);
    sc.fuelIcon.setFrame(Phaser.Math.Clamp(bars, 0, 4)).setAlpha(bars <= 1 && Math.floor(time / 150) % 2 ? 0.45 : 1);
    for (const o of sc.fuelOrbs || []) {
      if (o.back > 0) { o.back -= dt; if (o.back <= 0) { o.im.setVisible(true).setAlpha(0.2); sc.tweens.add({ targets: o.im, alpha: 1, duration: 300 }); } continue; }
      o.im.setFrame(Math.floor(time / 200) % 2);
      if (Math.abs(p.x - o.im.x) < 46 && Math.abs(p.y - 50 - o.im.y) < 60) { sc.fuel = FUEL_MAX; o.back = 5000; o.im.setVisible(false); SFX.play('check'); sc.sparkle(o.im.x, o.im.y); }
    }
  },
  respawn(sc) { clearShots(sc); sc.fuel = FUEL_MAX; },
};

// ---------- 44: gravity pads on the station (new mechanic) ----------
// a floor pad (arrow up) sends the hero to the ceiling, a ceiling pad (arrow down) brings him back.
// Upside down: the sprite turns 180° around the feet, the body box moves below the feet, gravity points up.
EXT_ENTS.gpad = (sc, x, y, e) => {
  const up = !e.ceil, py = up ? y : (e.row) * TILE;
  const im = sc.add.sprite(x, py, 'w9_grav', 0).setScale(CS).setOrigin(0.5, up ? 1 : 0).setFlipY(!up).setDepth(3);
  (sc.gpads = sc.gpads || []).push({ x, y: py, up, im });
};
const P_OFF = [175, 140], P_FLIP_OFF = [175, 335];
function setFlip(sc: LvScene, on: boolean) {
  const p = sc.player; sc.flipG = on; sc.flipCd = 600;
  p.body.setGravityY(on ? -2 * sc.physics.world.gravity.y : 0);
  p.setAngle(on ? 180 : 0); p.body.setOffset(...(on ? P_FLIP_OFF : P_OFF) as [number, number]);
  p.setFlipX(on ? (p.facing || 1) > 0 : (p.facing || 1) < 0);
  p.y += on ? -p.body.height : p.body.height; p.setVelocityY(on ? -120 : 120);
}
MODES.station = {
  create(sc) { sc.flipG = false; sc.flipCd = 0; },
  move(sc, c, dt, time) {
    if (!sc.flipG) return false;
    const p = sc.player, onCeil = p.body.blocked.up || p.body.touching.up, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    p.setVelocityX(vx * RUN);
    if (vx) { p.facing = vx; p.setFlipX(vx > 0); }
    if (c.jump && onCeil && !sc.jumpHeld) { p.setVelocityY(JUMP); sc.jumpHeld = true; SFX.play('jump'); }
    if (!c.jump && p.body.velocity.y > 200) p.setVelocityY(p.body.velocity.y * 0.85);
    return true;
  },
  // upside down the sword would swing at the empty corridor below the feet, so there is no swing
  attack(sc) { return !!sc.flipG; },
  anim(sc, want) {
    if (!sc.flipG || /_hurt$/.test(want)) return;
    const p = sc.player, onCeil = p.body.blocked.up || p.body.touching.up;
    if (!onCeil) return p.body.velocity.y > 0 ? sc.ak + '_up' : sc.ak + '_down';
    return Math.abs(p.body.velocity.x) > 10 ? sc.ak + '_run' : sc.ak + '_idle';
  },
  update(sc, dt, time) {
    const p = sc.player; if (!sc.bossOn) updateShots(sc, dt);
    sc.flipCd = Math.max(0, (sc.flipCd || 0) - dt);
    for (const g of sc.gpads || []) g.im.setFrame(Math.floor(time / 300) % 2);
    if (sc.flipCd <= 0 && !sc.respawning) for (const g of sc.gpads || []) {
      if (Math.abs(p.x - g.x) > 34) continue;
      if (g.up && !sc.flipG && (p.body.blocked.down || p.body.touching.down) && Math.abs(p.body.bottom - g.y) < 12) { setFlip(sc, true); SFX.tone(400, 1100, 0.25, 'sine', 0.06); sc.cameras.main.flash(150, 169, 140, 255); break; }
      if (!g.up && sc.flipG && (p.body.blocked.up || p.body.touching.up) && Math.abs(p.body.top - g.y) < 12) { setFlip(sc, false); SFX.tone(1100, 400, 0.25, 'sine', 0.06); sc.cameras.main.flash(150, 169, 140, 255); break; }
    }
    // falling up out of a hole in the ceiling is the same as falling into a pit
    if (sc.flipG && p.y < -80 && !sc.respawning) sc.fallOut(false);
  },
  respawn(sc) { clearShots(sc); if (sc.flipG) { setFlip(sc, false); sc.player.setPosition(sc.spawn.x, sc.spawn.y - 20); sc.player.setVelocity(0, 0); } },
};

// ---------- 41: Астероїдний пояс (fly the rocket through drifting asteroids) ----------
function buildLevel41() {
  const b = mk(240), G = b.G;
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7); b.ent('rocket', 10, G);
  for (const [x, r] of [[18, 5], [26, 3], [34, 7], [44, 4], [54, 6], [64, 2], [74, 7], [86, 4], [96, 6], [108, 3], [120, 7], [132, 5], [144, 2], [156, 6], [168, 4], [180, 7], [192, 3], [204, 5], [216, 6]]) b.gems(x, x + 2, r);
  const rocks: [number, number, string?, number?][] = [[24, 6], [30, 2], [38, 8, 'aster2', 1.5], [48, 4], [56, 7, 'sjunk'], [62, 2, 'aster2'], [70, 5, 'aster', 1.6], [80, 8], [88, 3, 'sjunk'], [96, 6, 'aster2'], [104, 2], [112, 7, 'aster', 1.5],
    [120, 4, 'aster2'], [128, 8, 'sjunk'], [136, 3], [142, 6, 'aster2', 1.6], [150, 2, 'sjunk'], [158, 7], [166, 4, 'aster2'], [174, 8, 'aster', 1.5], [182, 3, 'sjunk'], [190, 6], [198, 2, 'aster2'], [206, 5, 'aster', 1.6], [214, 8, 'sjunk'], [222, 4]];
  for (const [x, r, k, big] of rocks) b.ent(k || 'aster', x, r, { big: big || 1, v: 90 + (x % 5) * 15 });
  for (const x of [80, 160]) b.ent('airck', x, 7);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Астероїдний пояс') };
}

// ---------- 42: Місячна база (low gravity, three tiers: moon dust, rock shelves, the base on top) ----------
function buildLevel42() {
  const b = mk(200), G = b.G;
  const base = (a: number, e: number, top: number) => { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('mcrab', 16); b.plat(20, 24, 5, '#'); b.gems(20, 24, 4); b.ent('check', 28);
  base(30, 40, 3); b.ent('chest', 38, 3); b.gems(31, 37, 2); b.ent('meteor', 34); b.ent('ufo', 46, 3);
  b.ent('mcrab', 50); b.plat(54, 57, 5, 'H'); base(60, 72, 3); b.gems(61, 71, 2); b.ent('check', 62);
  b.ent('meteor', 66); b.ent('mcrab', 78); b.plat(82, 86, 5, '#'); b.ent('chest', 84, 5); b.ent('ufo', 90, 3);
  b.ent('check', 96); b.plat(100, 103, 5, '='); base(106, 120, 3); b.gems(107, 119, 2); b.ent('meteor', 112); b.ent('mcrab', 116);
  b.ent('mcrab', 126); b.plat(130, 134, 5, '#'); b.ent('check', 136); b.ent('ufo', 142, 3); b.ent('meteor', 146);
  base(150, 164, 3); b.ent('chest', 160, 3); b.gems(151, 163, 2); b.ent('mcrab', 156); b.plat(168, 172, 5, '='); b.ent('meteor', 176);
  b.ent('mcrab', 184); b.gems(186, 190, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Місячна база') };
}

// ---------- 43: Відкритий космос (islands over the void, fly between them on the jetpack) ----------
function buildLevel43() {
  const b = mk(210), G = b.G;
  const isle = (a: number, e: number, top = G) => { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); };
  isle(0, 10); b.ent('start', 3); b.gems(5, 8, 7);
  b.gems(13, 16, 6); isle(19, 24, 8); b.ent('orb', 22, 8); b.gems(27, 30, 5);
  isle(33, 38, 7); b.ent('check', 35, 7); b.ent('ray', 44, 4); b.gems(41, 46, 5); b.ent('orb', 48, 5);
  isle(52, 55, 9); b.plat(58, 61, 6, '='); b.gems(58, 61, 5); isle(66, 72, 8); b.ent('chest', 70, 8); b.ent('check', 68, 8);
  b.ent('ufo', 78, 3); b.ent('orb', 80, 6); b.gems(76, 84, 5); isle(88, 92, 6); b.ent('ray', 96, 3); b.ent('orb', 99, 7);
  isle(104, 110, 9); b.ent('check', 106, 9); b.plat(114, 116, 7, '='); b.gems(114, 116, 6); b.ent('orb', 120, 4); isle(124, 129, 7); b.ent('chest', 127, 7);
  b.ent('ray', 134, 4); b.ent('orb', 137, 6); isle(141, 146, 8); b.ent('check', 143, 8); b.gems(149, 154, 6); b.ent('ufo', 152, 3);
  b.ent('orb', 156, 6); isle(160, 164, 6); b.plat(168, 170, 8, '='); b.ent('ray', 174, 4); b.ent('orb', 177, 5); isle(181, 186, 7); b.ent('chest', 184, 7);
  b.gems(189, 194, 6); isle(197, 209, 8); b.ent('end', 204, 8);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Відкритий космос') };
}

// ---------- 44: Орбітальна станція (holes in the floor and in the ceiling: flip gravity to pass) ----------
// rows: 0 hull, 1 ceiling deck, 2..8 the corridor (7 rows), 9 floor. The beam sits on row 5: 3 free rows on both sides.
function buildLevel44() {
  const b = mk(200), G = b.G;
  const deck = (a: number, e: number) => b.ground(a, e), roof = (a: number, e: number) => { b.ceil(a, e, 0, 'C'); b.plat(a, e, 1, 'D'); };
  const up = (x: number) => b.ent('gpad', x, G), down = (x: number) => b.ent('gpad', x, 2, { ceil: 1 });
  roof(0, 199);
  deck(0, 22); b.ent('start', 3); b.gems(6, 9, 7); up(16); b.gems(18, 30, 3);
  deck(31, 52); down(34); b.ent('check', 37); b.plat(40, 43, 5, 'H'); b.gems(40, 43, 4); b.ent('ufo', 47, 4); up(50); b.gems(53, 61, 3);
  deck(62, 86); down(64); b.ent('check', 67); b.ent('chest', 70); b.ent('meteor', 75); b.plat(78, 81, 5, 'H'); up(84); b.gems(87, 97, 3);
  // a hole in the ceiling (walk on the floor under it), then a pit (walk on the ceiling over it)
  deck(98, 117); down(100); b.ent('check', 102); b.ent('ufo', 106, 4); b.ent('chest', 104);
  for (let x = 109; x <= 112; x++) { b.set(x, 0, '.'); b.set(x, 1, '.'); }
  b.gems(109, 112, 7); up(115); b.gems(118, 124, 3);
  deck(125, 170); down(127); b.ent('check', 130); b.plat(150, 154, 5, 'H'); b.gems(150, 154, 4); b.ent('meteor', 158); b.ent('ufo', 163, 4);
  up(168); b.gems(171, 178, 3);
  deck(179, 199); down(181); b.gems(184, 188, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Орбітальна станція') };
}

// ---------- 45: Зоряний Кракен (boss) ----------
// Attacks in turn: a tentacle slam (a pink glow on the floor first), a nebula cloud that drifts over the screen,
// a star shower (dark shadows show where the stones fall). After each attack the third eye on its forehead opens:
// only then does it take hits. Half health: red brows, faster and more stones.
function buildLevel45() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('mcrab', 18); b.ent('check', 26); b.plat(30, 33, 5, 'H'); b.ent('chest', 31, 5); b.ent('ufo', 40, 4); b.ent('meteor', 46);
  b.ent('check', 56); b.ent('mcrab', 64); b.gems(60, 64, 7); b.ent('meteor', 74); b.ent('chest', 82); b.ent('check', 90);
  b.ent('kraken', 124);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Зоряний Кракен'), arena: { x0: 106, x1: 134, trigger: 108 } };
}
const KR_F = { idle: 0, idle2: 1, slam: 2, stars: 3, open: 4 };
EXT_ENTS.kraken = (sc, x, y) => {
  const k = sc.mobs.create(x, y - spOff(300), 'w9_kraken', 0).setScale(CS).setDepth(8);
  k.setOrigin(0.5, 900 / 1200); k.body.setAllowGravity(false); k.body.setSize(260, 280).setOffset(220, 300); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'kraken', name: tr('ЗОРЯНИЙ КРАКЕН'), intro: tr('Зоряний Кракен!'), hp: 18, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => krakenUpdate(sc, k, dt, time);
  k.bossKill = () => { krakenClear(sc); bossDown(sc, k, tr('Кракена переможено!')); };
  k.bossReset = () => { krakenClear(sc); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
};
function krakenClear(sc: LvScene) { if (sc.krG) sc.krG.clear(); for (const o of sc.krFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.krFx = []; }
const krFrame = (k: GameMob, f: number) => k.setFrame(k.ph2 && f !== KR_F.open ? ({ 0: 5, 1: 5, 2: 6, 3: 7 } as Record<number, number>)[f] : f);
function krFx<T extends Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite>(sc: LvScene, o: T) { (sc.krFx = sc.krFx || []).push(o); return o; }
function krakenUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120, gy = 9 * TILE;
  if (!sc.krG) sc.krG = sc.add.graphics().setDepth(7);
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; const g = sc.krG;
  if (k.state !== 'open') k.graceUntil = time + 60;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'float'; k.t = 1400; k.cyc = 0; }
  const bob = Math.sin(time / 500) * 10;
  if (k.state === 'float') {
    const tx = Phaser.Math.Clamp(p.x + (p.x < k.x ? 260 : -260), x0, x1);
    k.setVelocity((tx - k.x) * (k.ph2 ? 1.2 : 0.8), (k.homeY + bob - k.y) * 3);
    krFrame(k, Math.floor(time / 400) % 2 ? KR_F.idle2 : KR_F.idle);
    const cm = sc.cameras.main, seen = k.x > cm.scrollX + 120 && k.x < cm.scrollX + sc.scale.width - 120;
    if (k.t <= 0 && seen) {
      k.setVelocity(0, 0); const a = k.cyc++ % 3;
      if (a === 0) { k.state = 'slam'; k.t = 1800; k.tx = Phaser.Math.Clamp(p.x, A.x0 * TILE + 40, A.x1 * TILE - 40); k.hit = false; SFX.tone(300, 600, 0.4, 'sine', 0.05); }
      else if (a === 1) krakenCloud(sc, k);
      else krakenStars(sc, k);
    }
  } else if (k.state === 'slam') {
    // 0..900 ms: pink glow where the arm will hit; then the arm drops from the sky, stays a moment, goes back up
    k.setVelocity(0, 0); krFrame(k, KR_F.slam); g.clear(); const el = (k.ph2 ? 1500 : 1800) - k.t, warn = k.ph2 ? 600 : 900;
    if (el < warn) { g.fillStyle(SP_PINK, 0.3 + 0.3 * Math.sin(time / 50)); g.fillRect(k.tx - 50, gy - 12, 100, 12); g.fillStyle(SP_PINK, 0.15); g.fillRect(k.tx - 70, gy - 60, 140, 60); }
    else if (!k.arm) {
      const arm = k.arm = krFx(sc, sc.add.image(k.tx, -40, 'w9_arm').setOrigin(0.5, 1).setScale(CS).setDepth(13));
      sc.tweens.add({ targets: arm, y: gy + 6, duration: 170, ease: 'Quad.in', onComplete: () => {
        sc.cameras.main.shake(180, 0.008); SFX.noise(0.25, 0.14, 700); sc.puff(k.tx, gy);
        if (Math.abs(p.x - k.tx) < 46 && p.body.bottom > gy - 200) sc.hurt(p.x < k.tx ? -1 : 1);
        sc.tweens.add({ targets: arm, y: -60, delay: 450, duration: 350, ease: 'Quad.out' });
      } });
    }
    if (k.t <= 0) { g.clear(); if (k.arm) { k.arm.destroy(); k.arm = null; } krakenAfter(sc, k, 'slam'); }
  } else if (k.state === 'cloud' || k.state === 'stars') {
    k.setVelocity(0, 0); krFrame(k, k.state === 'stars' ? KR_F.stars : KR_F.idle);
    if (k.t <= 0) { g.clear(); krakenAfter(sc, k, k.state); }
  } else if (k.state === 'open') {
    k.setVelocity(0, ((k.homeY + spOff(160)) - k.y) * 3); k.setFrame(KR_F.open);
    if (k.t <= 0) { k.state = 'float'; k.t = k.ph2 ? 900 : 1300; }
  }
  if (k.state !== 'open') k.graceUntil = time + 60;
}
// phase 2: the slam comes twice in a row before the eye opens
function krakenAfter(sc: LvScene, k: GameMob, what: string) {
  if (k.ph2 && what === 'slam' && !k.pair) { k.pair = 1; k.state = 'slam'; k.t = 1500; k.tx = Phaser.Math.Clamp(sc.player.x, sc.L.arena!.x0 * TILE + 40, sc.L.arena!.x1 * TILE - 40); return; }
  k.pair = 0; k.state = 'open'; k.t = k.ph2 ? 1800 : 2400; SFX.play('check');
}
// a big nebula drifts across the arena over the hero: it hides the view for a moment, it does not hurt
function krakenCloud(sc: LvScene, k: GameMob) {
  k.state = 'cloud'; k.t = 1600; SFX.tone(200, 120, 0.6, 'sine', 0.05);
  const A = sc.L.arena!, toLeft = sc.player.x < k.x, sx = toLeft ? A.x1 * TILE : A.x0 * TILE, ex = toLeft ? A.x0 * TILE - 300 : A.x1 * TILE + 300;
  for (const [dy, dl] of [[170, 0], [300, 500]].slice(0, k.ph2 ? 2 : 1)) {
    const c = krFx(sc, sc.add.image(sx, dy, 'w9_neb').setScale(CS * 1.3).setDepth(16).setAlpha(0));
    sc.tweens.add({ targets: c, alpha: 0.92, duration: 400, delay: dl });
    sc.tweens.add({ targets: c, x: ex, duration: 4200, delay: dl, onComplete: () => c.destroy() });
  }
}
// stones fall from the sky; a dark shadow on the floor grows first where each one lands
function krakenStars(sc: LvScene, k: GameMob) {
  k.state = 'stars'; k.t = 2200; SFX.play('ready');
  const A = sc.L.arena!, gy = 9 * TILE, n = k.ph2 ? 6 : 4, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, A.x1 * TILE - 60));
  xs.forEach((x, i) => {
    const sh = krFx(sc, sc.add.rectangle(x, gy - 7, 44, 14, 0x1a1030, 0.55).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.6, alpha: 0.95, duration: 1000, delay: i * 180 });
    sc.time.delayedCall(1000 + i * 180, () => {
      if (!sh.active) return;
      const r = krFx(sc, sc.add.sprite(x, -60, 'w9_srock', 0).setOrigin(0.5, 360 / 420).setScale(CS * 0.8).setDepth(13));
      sc.tweens.add({ targets: r, y: gy, duration: 350, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.2, 0.1, 1200); sc.puff(x, gy); sh.destroy(); r.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 44 && p.body.bottom > gy - 120) sc.hurt(p.x < x ? -1 : 1);
      } });
    });
  });
}

// ================= registry: world 9 =================
const spaceLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W9, tiles: MOON, bg: [['w9_moon', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: SPACE_LOOK, mode: 'moon', ...o });
defLevel(41, spaceLevel({ name: tr('Астероїдний пояс'), build: buildLevel41, mode: 'rocket', storm: false, flySpeed: 200, medal: [100, 140, 190], tiles: SPACE, bg: [['w9_space', 0, 0.1]], ckTile: 'w9_crate', music: 'music_level2', winText: tr('Долетіли!') }));
defLevel(42, spaceLevel({ name: tr('Місячна база'), build: buildLevel42, music: 'music_level1', winText: tr('Базу пройдено!') }));
defLevel(43, spaceLevel({ name: tr('Відкритий космос'), build: buildLevel43, mode: 'jet', tiles: SPACE, bg: [['w9_space', 0, 0.1]], music: 'music_level3', winText: tr('Долетіли!') }));
defLevel(44, spaceLevel({ name: tr('Орбітальна станція'), build: buildLevel44, mode: 'station', tiles: STATION, bg: [['w9_station', 0, 0.3]], music: 'music_level4', winText: tr('Станцію пройдено!') }));
defLevel(45, spaceLevel({ name: tr('Зоряний Кракен'), build: buildLevel45, tiles: SPACE, mode: 'moon', grav: 1, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Космос врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    fuelIcon: Phaser.GameObjects.Sprite;
    fuelOrbs: { im: Phaser.GameObjects.Sprite; back: number; }[];
    gpads: { x: number; y: number; up: boolean; im: Phaser.GameObjects.Sprite; }[];
    jetImg: Phaser.GameObjects.Sprite;
    krFx: (Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite)[];
    krG: Phaser.GameObjects.Graphics;
    flipCd: number;
    flipG: boolean;
    fuel: number;
    jetOn: boolean;
    jetSnd: number;
  }
  interface GameMob {
    hid: boolean;
    snapT: number;
    spin: number;
  }
}
