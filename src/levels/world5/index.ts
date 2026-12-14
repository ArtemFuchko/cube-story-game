// World 5 «Тихе місто» (levels 21-25): a dark underground city that listens. Uses the helpers of levels/shared
// (mk, defLevel, loadArt, clearShots, bossBase, bossDown) and adds one mechanic, sound:
// steps on stone send out waves, moss and rugs are silent, holding ▼ sneaks without a sound, a landing is loud.
// Listeners hear a wave (ear sign), a second wave in time sends the hero back; a shrieker sends him back at once.
// Art is baked in the studio (2d-video engine/quietcity.js → assets/w5_*).
import { CS, MOBS, ROWS, RUN, SFX, TILE, WORLDS } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvInput, LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';
import { bossBase, bossDown, clearShots, heroSpin } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/index';

WORLDS.push({ name: tr('Тихе місто') });
const W5 = ['w5_sky', 'w5_city', 'w5_lake', 'w5_kelp', 'w5_slatetop', 'w5_slate', 'w5_mosstop', 'w5_rugtop', 'w5_ledge', 'w5_brick', 'w5_shelf',
  'w5_silt', 'w5_ruin', 'w5_listener', 'w5_shrieker', 'w5_jelly', 'w5_ear', 'w5_vent', 'w5_guardian'];
MODE_KEYS.push('waves', 'waveG', 'stepT', 'airVy', 'quietCaught', 'ears', 'roarG');
// C is the plain slate under moss/rug columns, so the moss top does not get a second «top» tile under it
const QUIET = { '#': ['w5_slatetop', 'w5_slate'], '=': 'w5_ledge', S: 'w5_brick', D: 'w5_mosstop', H: 'w5_rugtop', C: 'w5_slate' };
const QUIET_BG: LvLevel['bg'] = [['w5_sky', 0, 0.03], ['w5_city', 0, 0.3]];
const QUIET_LOOK = { tint: [0xffffff, 0xe0eef0], haze: [0x1d4048, 0.38], lip: [0x3ff0ff, 0.9] };
const SILENT: { [k: string]: number } = { D: 1, H: 1 };
const WAVE = { step: 330, land: 430, v: 620, every: 380 };

// floor strip a..e at the ground row: ch on top (D moss, H rug), plain slate below
function quietFloor(b: LevelBuilder, a: number, e: number, ch: string, top = b.G) { for (let x = a; x <= e; x++) { b.set(x, top, ch); for (let y = top + 1; y < ROWS; y++) b.set(x, y, 'C'); } }
// a tall bookshelf behind the hero (decor)
EXT_ENTS.shelf = (sc, x, y, e) => { for (let r = 1; r <= (e.h || 3); r++) sc.add.image(x, y - r * TILE + TILE / 2, 'w5_shelf').setDisplaySize(TILE * 1.4, TILE).setDepth(1).setTint(0xc8d4dc); };

// ---------- mobs ----------
const calmFrame = (m: GameMob, time: number, alarm: boolean) => m.setFrame((alarm ? 2 : 0) + (Math.floor((time + m.ph) / 420) % 2));
MOBS.listener = { tex: 'w5_listener', body: [118, 134, 124, 106], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.harmless = true; m.anims.stop(); m.ph = Math.random() * 800; m.warnT = 0; m.ear = sc.add.image(m.x, m.y - 175, 'w5_ear').setScale(0.55).setDepth(60).setVisible(false); (sc.ears = sc.ears || []).push(m); },
  upd(sc, m, dt) { m.setVelocityX(0); const t = sc.time.now; m.warnT = Math.max(0, m.warnT - dt); calmFrame(m, t, m.warnT > 0);
    m.ear.setVisible(m.alive && m.warnT > 0).setPosition(m.x, m.y - 175 - Math.abs(Math.sin(t / 90)) * 8); if (!m.alive) m.ear.setVisible(false); } };
MOBS.shrieker = { tex: 'w5_shrieker', body: [98, 140, 124, 130], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.harmless = true; m.anims.stop(); m.ph = Math.random() * 800; m.shriekT = 0; },
  upd(sc, m, dt) { m.setVelocityX(0); m.shriekT = Math.max(0, m.shriekT - dt); calmFrame(m, sc.time.now, m.shriekT > 0); } };
// lake jelly: drifts around its home; when the hero swims close it wakes (red glow) and follows him a little way
MOBS.earjelly = { tex: 'w5_jelly', body: [60, 96, 110, 170], hp: 1, speed: 0, rate: 3,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setOrigin(0.5, 0.42); m.homeY = m.y - 40; m.ph = Math.random() * 6; m.anims.stop(); },
  upd(sc, m) { const p = sc.player, t = sc.time.now / 1000, near = Math.hypot(p.x - m.x, p.y - 60 - m.y) < 300;
    calmFrame(m, sc.time.now, near);
    const tx = near ? Phaser.Math.Clamp(p.x, m.homeX - 220, m.homeX + 220) : m.homeX + Math.sin(t * 0.6 + m.ph) * 30;
    const ty = near ? Phaser.Math.Clamp(p.y - 60, m.homeY - 160, m.homeY + 160) : m.homeY + Math.sin(t * 1.4 + m.ph) * 50;
    m.setVelocity((tx - m.x) * (near ? 0.9 : 2), (ty - m.y) * (near ? 0.9 : 2)); } };
EXT_ENTS.mossvent = (sc, x, y) => { sc.add.image(x, y + 2, 'w5_vent').setOrigin(0.5, 1).setScale(0.62).setDepth(2); (sc.vents = sc.vents || []).push({ x, y, t: 0 }); };

// ---------- sound waves ----------
function waveAt(sc: LvScene, x: number, y: number, big: boolean) {
  (sc.waves = sc.waves || []).push({ x, y, r: 10, max: big ? WAVE.land : WAVE.step, heard: new Set() });
  SFX.tone(big ? 140 : 220, big ? 90 : 160, big ? 0.12 : 0.05, 'triangle', big ? 0.07 : 0.03);
  const k = sc.king; if (k && k.hearAt && sc.bossOn) k.hearAt(x);
}
function caughtByNoise(sc: LvScene, who: GameMob) {
  if (sc.quietCaught || sc.respawning) return; sc.quietCaught = true;
  SFX.play('ready'); sc.cameras.main.flash(200, 120, 230, 255); sc.cameras.main.shake(260, 0.008);
  heroSpin(sc);
  sc.time.delayedCall(450, () => { sc.quietCaught = false; if (sc.player.active) sc.fallOut(false); });
}
function hearWave(sc: LvScene, m: GameMob, w: { x: number; y: number; r: number; max: number; heard: Set<unknown>; }) {
  if (!m.alive || w.heard.has(m)) return; w.heard.add(m);
  if (m.type === 'shrieker') { m.shriekT = 1400; shriekFx(sc, m); caughtByNoise(sc, m); return; }
  if (m.type === 'listener') { if (m.warnT > 0) { m.warnT = 1600; caughtByNoise(sc, m); } else { m.warnT = 1500; SFX.tone(900, 1300, 0.12, 'square', 0.05); } }
}
function shriekFx(sc: LvScene, m: GameMob) {
  SFX.noise(0.35, 0.18, 1600);
  for (let i = 0; i < 3; i++) { const r = sc.add.rectangle(m.x, m.y - 110, 60, 30).setStrokeStyle(8, 0xe8e2d0).setDepth(14);
    sc.tweens.add({ targets: r, scaleX: 6, scaleY: 5, y: m.y - 200, alpha: 0, delay: i * 160, duration: 700, onComplete: () => r.destroy() }); }
}
function quietWaves(sc: LvScene, dt: number, onGround: boolean) {   // not updateWaves: levels/world10 has a function with that name
  const p = sc.player, g = sc.waveG; if (!g) return;
  const row = sc.L.grid[Math.floor((p.body.bottom + 4) / TILE)] || [], under = row[Math.floor(p.x / TILE)];
  const silent = SILENT[under] || p.low === 'crawl' || sc.respawning;
  sc.stepT = Math.max(0, (sc.stepT || 0) - dt);
  if (onGround && !silent && Math.abs(p.body.velocity.x) > 40 && sc.stepT <= 0) { sc.stepT = WAVE.every; waveAt(sc, p.x, p.body.bottom, false); }
  if (onGround && (sc.airVy || 0) > 560 && !silent) waveAt(sc, p.x, p.body.bottom, true);
  sc.airVy = onGround ? 0 : Math.max(sc.airVy || 0, p.body.velocity.y);
  g.clear();
  for (const w of sc.waves || []) {
    w.r += WAVE.v * dt / 1000; const k = 1 - w.r / w.max, h = w.r * 0.55;
    g.lineStyle(10, 0x0c1418, 0.6 * k); g.beginPath(); g.moveTo(w.x - w.r, w.y); g.lineTo(w.x - w.r, w.y - h); g.lineTo(w.x - w.r * 0.5, w.y - h * 1.25); g.lineTo(w.x + w.r * 0.5, w.y - h * 1.25); g.lineTo(w.x + w.r, w.y - h); g.lineTo(w.x + w.r, w.y); g.strokePath();
    g.lineStyle(5, 0x3ff0ff, k); g.strokePath();
    for (const m of sc.mobs.getChildren()) if (m.alive && !m.isBoss && Math.hypot(m.x - w.x, (m.y - 40) - w.y) < w.r + 30) hearWave(sc, m, w);
  }
  sc.waves = (sc.waves || []).filter((w) => w.r < w.max);
}
// holding ▼ on the ground sneaks: crawling, slow and silent (no slide in this world, a slide would be loud)
function sneakMove(sc: LvScene, c: LvInput, onGround: boolean) {
  const p = sc.player; if (p.low === 'slide') return false;
  if (c.down && onGround) {
    if (!p.low) { sc.setLowBody(true); p.low = 'crawl'; }
    const vx = (c.right ? 1 : 0) - (c.left ? 1 : 0); p.setVelocityX(vx * RUN * 0.42); if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    return true;
  }
  if (p.low === 'crawl' && sc.headroomFree()) sc.setLowBody(false);
  return false;
}
MODES.quiet = {
  create(sc) { sc.waves = []; sc.waveG = sc.add.graphics().setDepth(13); sc.stepT = 0; sc.airVy = 0; sc.quietCaught = false; },
  move(sc, c, dt, time, onGround) { return sneakMove(sc, c, onGround); },
  update(sc, dt, time) { const p = sc.player; quietWaves(sc, dt, p.body.blocked.down || p.body.touching.down); for (const m of sc.ears || []) if (!m.active || !m.alive) m.ear.setVisible(false); },
  respawn(sc) { sc.waves = []; sc.quietCaught = false; clearShots(sc); for (const m of sc.mobs.getChildren()) { m.warnT = 0; m.shriekT = 0; } },
};
// the lake is the swim mode without its word banners
const muted = (sc: LvScene, fn: () => void) => { const b = sc.banner; sc.banner = () => {}; try { return fn(); } finally { sc.banner = b; } };
MODES.lake = {
  create(sc) { muted(sc, () => MODES.swim.create!(sc)); },
  move(sc, c, dt, time, onGround) { return MODES.swim.move!(sc, c, dt, time, onGround); },
  update(sc, dt, time) { muted(sc, () => MODES.swim.update!(sc, dt, time)); },
  respawn(sc) { MODES.swim.respawn!(sc); },
};

// ---------- 21: Сходи вниз (stairs down into the dark city) ----------
function buildLevel21() {
  const b = mk(190), G = b.G;
  const step = (a: number, e: number, top: number) => b.ground(a, e, '#', top);
  step(0, 18, 5); b.ent('start', 3, 5); b.gems(6, 9, 4); b.ent('chest', 15, 5);
  step(19, 26, 6); step(27, 34, 7); step(35, 42, 8); b.gems(28, 33, 6);
  step(43, 70, 9); b.ent('check', 45); quietFloor(b, 50, 58, 'D'); b.ent('listener', 54); b.gems(51, 57, 7); b.plat(62, 65, 6); b.ent('chest', 64, 6);
  step(71, 78, 8); step(79, 86, 7); b.gems(80, 85, 6);
  step(87, 120, 9); b.ent('check', 89); quietFloor(b, 94, 98, 'H'); b.ent('listener', 98); b.plat(104, 107, 6); b.gems(104, 107, 5);
  quietFloor(b, 113, 118, 'D'); b.ent('listener', 113); b.ent('chest', 119);
  step(121, 128, 8); step(129, 136, 7); step(137, 189, 9); b.ent('check', 139);
  quietFloor(b, 144, 149, 'D'); b.ent('listener', 147); b.ent('listener', 152); b.gems(144, 152, 7);
  b.plat(156, 160, 6); b.ent('chest', 158, 6); quietFloor(b, 168, 173, 'H'); b.ent('listener', 168); b.gems(175, 179, 7);
  b.ent('end', 185);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сходи вниз') };
}

// ---------- 22: Сонні сенсори (listeners in a row, first shriekers) ----------
function buildLevel22() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  quietFloor(b, 14, 22, 'D'); b.ent('listener', 18); b.ent('check', 26);
  quietFloor(b, 30, 44, 'H'); b.ent('listener', 33); b.ent('listener', 40); b.plat(36, 38, 5); b.ent('chest', 37, 5);
  quietFloor(b, 50, 58, 'D'); b.ent('shrieker', 54); b.gems(50, 58, 7); b.ent('check', 62);
  b.ceil(66, 74, 6, 'S'); quietFloor(b, 66, 74, 'H'); b.ent('listener', 70); b.gems(66, 74, 8);
  b.ent('check', 80); quietFloor(b, 84, 100, 'D'); b.ent('listener', 87); b.ent('shrieker', 92); b.ent('listener', 97); b.plat(90, 94, 5); b.gems(90, 94, 4);
  b.ent('chest', 104); b.ent('check', 108); quietFloor(b, 112, 124, 'H'); b.ent('shrieker', 115); b.ent('listener', 121);
  b.pool(128, 131, 'W'); b.plat(129, 130, 7); b.ent('d', 129, 6);
  b.ent('check', 135); quietFloor(b, 140, 156, 'D'); b.ent('listener', 143); b.ent('shrieker', 148); b.ent('listener', 153); b.ceil(146, 150, 5, 'S');
  b.gems(160, 164, 7); b.ent('check', 166); quietFloor(b, 170, 186, 'H'); b.ent('shrieker', 174); b.ent('listener', 179); b.ent('shrieker', 184); b.ent('chest', 190);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сонні сенсори') };
}

// ---------- 23: Підземне озеро (mode lake: swim, air from moss vents, red jellies wake up when you swim close) ----------
function buildLevel23() {
  const b = mk(180, 10);
  b.ground(0, 179, '#', 10);
  b.ent('start', 3, 10); b.gems(6, 9, 9); b.ent('mossvent', 12, 10); b.ent('earjelly', 18, 6);
  b.col(22, 0, 4); b.col(22, 8, 9); b.gems(22, 22, 6); b.ent('earjelly', 27, 4); b.ent('chest', 30, 10);
  b.ceil(33, 42, 3, 'S'); b.ground(33, 42, '#', 8); b.gems(34, 41, 6); b.ent('mossvent', 46, 10); b.ent('earjelly', 50, 7);
  b.col(54, 0, 6); b.ent('earjelly', 58, 3); b.gems(60, 61, 8); b.ent('airck', 64, 6);
  b.ground(67, 73, '#', 7); b.ent('chest', 71, 7); b.ent('mossvent', 77, 10); b.col(81, 4, 9); b.gems(81, 81, 2);
  b.ent('earjelly', 86, 5); b.ent('earjelly', 91, 8); b.ceil(95, 106, 5, 'S'); b.gems(96, 104, 8); b.ent('mossvent', 101, 10);
  b.ent('airck', 110, 4); b.col(114, 0, 3); b.col(114, 7, 9); b.ent('earjelly', 118, 5); b.ent('earjelly', 124, 3); b.ent('chest', 126, 10); b.ent('mossvent', 129, 10);
  b.col(133, 0, 5); b.col(138, 5, 9); b.gems(135, 136, 8); b.ent('earjelly', 143, 6); b.ent('earjelly', 148, 2); b.ent('mossvent', 152, 10);
  b.ent('airck', 156, 5); b.ceil(159, 168, 4, 'S'); b.ground(159, 168, '#', 8); b.gems(160, 167, 6); b.ent('earjelly', 172, 5); b.ent('end', 176, 10);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Підземне озеро') };
}

// ---------- 24: Бібліотека тиші (two tiers: loud hall below, quiet shelves on top) ----------
function buildLevel24() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  for (const x of [12, 40, 70, 100, 130, 160, 188]) b.ent('shelf', x, G, { h: 4 });
  // lower hall: listeners and shriekers on stone, few silent spots
  b.ent('listener', 20); b.ent('shrieker', 30); b.ent('check', 36);
  b.ent('listener', 48); quietFloor(b, 52, 56, 'H'); b.ent('shrieker', 60); b.ent('listener', 68); b.ent('check', 76);
  b.ent('shrieker', 84); b.ent('listener', 92); b.ent('shrieker', 98); b.ent('check', 106);
  b.ent('listener', 114); b.ent('shrieker', 122); b.ent('listener', 128); quietFloor(b, 132, 136, 'D'); b.ent('check', 140);
  b.ent('shrieker', 148); b.ent('listener', 156); b.ent('shrieker', 164); b.ent('listener', 172); b.ent('check', 180);
  // upper tier: mossy ledges (silent landings), steps up from the hall, gems and chests up there
  const up = (a: number, e: number, r = 5) => { b.plat(a, e, r, 'D'); };
  b.plat(14, 15, 7); up(17, 27); up(30, 35, 4); b.gems(18, 26, 4); b.ent('chest', 33, 4);
  b.plat(42, 43, 7); up(45, 58); up(61, 72, 4); b.gems(46, 57, 4); b.ent('chest', 70, 4);
  b.plat(78, 79, 7); up(81, 92); up(95, 104, 4); b.gems(82, 91, 4); b.ent('chest', 102, 4);
  b.plat(108, 109, 7); up(111, 126); up(129, 138, 4); b.gems(112, 125, 4);
  b.plat(142, 143, 7); up(145, 160); up(163, 176, 4); b.gems(146, 159, 4); b.ent('chest', 174, 4);
  b.gems(184, 187, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Бібліотека тиші') };
}

// ---------- 25: Сліпий Сторож (boss) ----------
// blind: he goes where he heard the last wave, listens (ears light up), then slams the floor (stone waves both ways).
// Sneaking (▼) or moss keeps him guessing; hit him from behind.
function buildLevel25() {
  const b = mk(142), G = b.G;
  b.ground(0, 141); b.ent('start', 3); b.gems(6, 9, 7);
  quietFloor(b, 14, 22, 'D'); b.ent('listener', 18); b.ent('check', 26); b.ent('shrieker', 32); quietFloor(b, 30, 34, 'H');
  b.plat(38, 41, 6); b.ent('chest', 40, 6); quietFloor(b, 46, 54, 'D'); b.ent('listener', 49); b.ent('listener', 53);
  b.ent('check', 60); b.gems(64, 70, 7); b.ent('shrieker', 74); quietFloor(b, 72, 76, 'D'); b.ent('chest', 82);
  b.ent('check', 88);
  quietFloor(b, 104, 107, 'D'); quietFloor(b, 117, 120, 'D');
  b.ent('guardian', 123);
  b.ent('end', 136);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сліпий Сторож'), arena: { x0: 99, x1: 129, trigger: 101 } };
}
EXT_ENTS.guardian = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w5_guardian', 0).setScale(CS * 0.8).setDepth(8);
  k.setOrigin(560 / 1200, 1660 / 1700); k.body.setSize(260, 680).setOffset(150, 150); k.setFlipX(true);
  bossBase(sc, k, { kind: 'guardian', name: tr('СЛІПИЙ СТОРОЖ'), intro: tr('Сліпий Сторож!'), hp: 24, noPillars: true, anim: null });
  k.hearAt = (wx: number) => { if (!sc.bossOn || !k.alive || ['prep', 'roar', 'rest'].includes(k.state)) return; k.target = wx; if (k.state !== 'listen') { k.state = 'listen'; k.t = k.ph2 ? 380 : 600; } };
  k.bossUpdate = (dt: number, time: number) => guardianUpdate(sc, k, dt, time);
  k.bossKill = () => { k.roar = null; sc.roarG.clear(); bossDown(sc, k, tr('Сторож заснув назавжди!')); };
  sc.roarG = sc.add.graphics().setDepth(14);
  k.bossReset = () => { k.roar = null; sc.roarG.clear(); k.state = 'sleep'; k.ph2 = false; k.target = null; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); };
};
// frames of w5_guardian: 0-1 walk, 2 listening, 3 angry, 4 jaw half open, 5 roar
const ROAR = { len: 760, v: 0.95, ms: 1200, mouthX: 111, mouthY: 245 };
function guardianUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; k.setTint(0xd8f8ff); sc.cameras.main.shake(300, 0.01); }
  k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'wander'; k.t = 1500; k.target = null; }
  if (k.state === 'wander' || k.state === 'go') {
    const goal = k.state === 'go' ? k.target! : k.homeX + Math.sin(time / 1400) * 260, d = goal - k.x;
    if (Math.abs(d) > 20) k.setFlipX(d < 0);
    const v = k.state === 'go' ? (k.ph2 ? 210 : 150) : 55;
    k.setVelocityX(Phaser.Math.Clamp(Math.sign(d) * v, (x0 - k.x) * 3, (x1 - k.x) * 3)); k.setFrame(k.ph2 ? 3 : Math.floor(time / 300) % 2);
    // close enough for the roar to reach the noise: stop and draw breath
    if (k.state === 'go' && Math.abs(d) < ROAR.len * 0.6) { k.setFlipX(d < 0); k.state = 'prep'; k.t = k.ph2 ? 750 : 1050; k.setVelocityX(0); SFX.tone(120, 320, (k.t) / 1000, 'sawtooth', 0.05); }
  } else if (k.state === 'listen') {
    k.setVelocityX(0); k.setFrame(2);
    if (k.t <= 0) k.state = 'go';
  } else if (k.state === 'prep') {
    k.setVelocityX(0); k.setFrame(k.t > 500 ? 2 : 4); k.x += Math.sin(time / 30) * 0.8;
    if (k.t <= 0) {
      const dir = k.flipX ? -1 : 1;
      k.state = 'roar'; k.t = ROAR.ms; k.setFrame(5); k.roar = { x: k.x + dir * ROAR.mouthX, y: k.y - ROAR.mouthY, dir, t: 0, hit: false };
      sc.cameras.main.shake(ROAR.ms * 0.8, 0.012); SFX.noise(0.9, 0.3, 500); SFX.tone(90, 60, 0.9, 'sawtooth', 0.08);
    }
  } else if (k.state === 'roar') {
    k.setVelocityX(0); k.setFrame(5); roarStep(sc, k, dt);
    if (k.t <= 0) { k.state = 'rest'; k.t = k.ph2 ? 600 : 900; k.roar = null; sc.roarG.clear(); }
  } else if (k.state === 'rest') { k.setVelocityX(0); k.setFrame(4); if (k.t <= 0) { k.state = 'wander'; k.target = null; } }
}
// the roar flies forward at head height: a crouching hero (▼) slips under it
function roarStep(sc: LvScene, k: GameMob, dt: number) {
  const R = k.roar!, p = sc.player, g = sc.roarG; R.t += dt;
  const front = Math.min(ROAR.len, R.t * ROAR.v), fade = Math.min(1, (ROAR.ms - R.t) / 300);
  g.clear();
  for (let i = 0; i < 6; i++) {
    const dx = front - i * 95; if (dx < 20) continue;
    const cx = R.x + R.dir * dx, q = dx / ROAR.len, h = 46 + q * 70, w = 18 + q * 22, a = fade * (1 - q * 0.55);
    const pts = [[cx - R.dir * w, R.y - h], [cx, R.y - h * 0.5], [cx + R.dir * w * 0.6, R.y], [cx, R.y + h * 0.5], [cx - R.dir * w, R.y + h]];
    const path = (lw: number, col: number, al: number) => { g.lineStyle(lw, col, al); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const pt of pts.slice(1)) g.lineTo(pt[0], pt[1]); g.strokePath(); };
    path(16, 0x0c1418, a * 0.8); path(10, i % 2 ? 0x3ff0ff : 0xe8f6ff, a); path(3, 0xffffff, a);
  }
  // shaking air and stone dust inside the roar
  for (let i = 0; i < 14; i++) { const r = ((i * 37 + Math.floor(R.t / 60) * 13) % 100) / 100, sx = R.x + R.dir * r * front, sy = R.y + (((i * 53) % 100) / 100 - 0.5) * 150;
    g.lineStyle(4, 0xbff8ff, fade * 0.7); g.lineBetween(sx, sy, sx + R.dir * 34, sy); g.fillStyle(0x2f5864, fade); g.fillRect(sx + R.dir * 12, sy + 18, 7, 7); }
  g.fillStyle(0x3ff0ff, 0.25 * fade); g.fillCircle(R.x, R.y, 60 + Math.sin(R.t / 40) * 8);
  const inReach = (p.x - R.x) * R.dir > -20 && (p.x - R.x) * R.dir < front, atHead = p.body.top < k.y - 90 && p.body.bottom > k.y - 340;
  if (!R.hit && inReach && atHead && !sc.respawning) { R.hit = true; sc.hurt(R.dir); p.setVelocity(R.dir * 420, -300); }
}

// ================= registry: world 5 =================
const quietLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W5, bg: QUIET_BG, tiles: QUIET, water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: QUIET_LOOK, ...o });
defLevel(21, quietLevel({ name: tr('Сходи вниз'), build: buildLevel21, mode: 'quiet', music: 'music_level1', winText: tr('Спуск пройдено!') }));
defLevel(22, quietLevel({ name: tr('Сонні сенсори'), build: buildLevel22, mode: 'quiet', music: 'music_level2', winText: tr('Ніхто не прокинувся!') }));
defLevel(23, quietLevel({ name: tr('Підземне озеро'), build: buildLevel23, mode: 'lake', music: 'music_level3', medal: [120, 170, 230], ckTile: 'w5_ruin',
  bg: [['w5_lake', 0, 0.03], ['w5_kelp', 0, 0.3]], tiles: { ...QUIET, '#': ['w5_silt', 'w5_slate'], S: 'w5_ruin' }, winText: tr('Озеро перепливли!'),
  look: { tint: [0xffffff, 0xe8f8ff], haze: [0x1a4450, 0.32], lip: [0xc8d8c0, 0.9] } }));
defLevel(24, quietLevel({ name: tr('Бібліотека тиші'), build: buildLevel24, mode: 'quiet', music: 'music_level4', winText: tr('Тихо, як миша!') }));
defLevel(25, quietLevel({ name: tr('Сліпий Сторож'), build: buildLevel25, mode: 'quiet', music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Тихе місто врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    ears: GameMob[];
    roarG: Phaser.GameObjects.Graphics;
    waveG: Phaser.GameObjects.Graphics;
    waves: { x: number; y: number; r: number; max: number; heard: Set<unknown>; }[];
    airVy: number;
    quietCaught: boolean;
    stepT: number;
  }
  interface GameMob {
    shriekT: number;
  }
}
