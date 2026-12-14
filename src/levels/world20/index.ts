// World 20 «Аквапарк» (levels 96-100), the last world. Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots,
// clearShots, bossBase, bossDown, makeTreasure) and adds:
//  - the water pistol: every hit also shoots a jet; the tank on the pistol shows the water left, a shower fills it;
//  - slides with taps: on a chute you ride by yourself, the attack button turns the tap of the next fork;
//  - the wave pool: in a ring you stay on the water, the waves lift you 2 rows and drop you again;
//  - foam: the jet eats foam blocks, near a foam cannon they grow back.
// No word hints: only colours, arrows and animation. Art is baked in the studio (2d-video engine/aqualevel.js → assets/w20_*).
import { CS, JUMP, MOBS, ROWS, RUN, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, LVL, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvInput, LvLevel, LvMap, LvScene } from '../shared/types';
import type { GameMob } from '../../engine/game';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import { makeTreasure } from '../world2/mechanics';
import type { LevelBuilder } from '../shared/builder';

WORLDS.push({ name: tr('Аквапарк') });
const W20 = ['w20_sky', 'w20_pooltop', 'w20_pool', 'w20_decktop', 'w20_deck', 'w20_ledge', 'w20_ladder', 'w20_water', 'w20_pistol', 'w20_ring',
  'w20_valve', 'w20_wmach', 'w20_foam', 'w20_cannon', 'w20_frog', 'w20_octo', 'w20_otter', 'w20_pel', 'w20_ball', 'w20_wball', 'w20_shark'];
MODE_KEYS.push('aqTank', 'aqRingFill', 'aqGun', 'aqJets', 'aqPushes', 'aqFxG', 'aqFired', 'aqShowers', 'aqRides', 'aqRide', 'aqChuteG', 'aqPools', 'aqWaterG',
  'aqRing', 'aqInRing', 'aqRingAir', 'aqFoams', 'aqFoamGrp', 'aqCannons', 'aqMachs');
const AQ_POOLT = { '#': ['w20_pooltop', 'w20_pool'], '=': 'w20_ledge', S: 'w20_pool', D: 'w20_decktop', H: 'w20_deck', C: 'w20_deck' };
const AQ_DECKT = { '#': ['w20_decktop', 'w20_deck'], '=': 'w20_ledge', S: 'w20_pool', D: 'w20_decktop', H: 'w20_deck', C: 'w20_deck' };
const AQ_LOOK = { tint: [0xffffff], haze: [0x2a6a8a, 0.1], lip: [0xffffff, 0.85] };
// studio pixels of tile-sized props → world: a studio tile is 96 px, a game tile 48
const AQS = TILE / 96;
const AQ_TANK = 10, AQ_JET_V = 950, AQ_JET_LEN = 400, AQ_SINK = 16;

// ---------- the water pistol ----------
function aqGunUpdate(sc: LvScene, dt: number) {
  const p = sc.player;
  if (!sc.aqGun) sc.aqGun = sc.add.sprite(0, 0, 'w20_pistol', 0).setOrigin(90 / 260, 120 / 200).setScale(0.42).setDepth(11);
  const d = p.flipX ? -1 : 1, t = sc.aqTank;
  sc.aqGun.setPosition(p.x + d * 30, p.y - 60).setFlipX(d < 0).setVisible(p.visible && !sc.aqRide).setFrame(t >= 5 ? 0 : t >= 1 ? 1 : 2);
  if (p.attacking > 0 && !sc.aqFired && !sc.aqRide) { sc.aqFired = true; aqFire(sc, d); }
  if (p.attacking <= 0) sc.aqFired = false;
  // floating in the ring fills the tank as fast as a shower
  if (sc.aqInRing && !sc.aqRingAir && sc.aqTank < AQ_TANK && (sc.aqRingFill = (sc.aqRingFill || 0) - dt) <= 0) {
    sc.aqRingFill = 110; sc.aqTank++; SFX.tone(500 + sc.aqTank * 60, 700 + sc.aqTank * 60, 0.05, 'sine', 0.03);
    if (sc.aqTank === AQ_TANK) sc.sparkle(p.x + d * 30, p.y - 80);
  }
  for (const s of sc.aqShowers || []) {
    if (Math.abs(p.x - s.x) > 28 || p.body.bottom < s.y - 12 || sc.aqTank >= AQ_TANK) continue;
    s.fill -= dt; if (s.fill > 0) continue;
    s.fill = 110; sc.aqTank++; SFX.tone(500 + sc.aqTank * 60, 700 + sc.aqTank * 60, 0.05, 'sine', 0.03);
    if (sc.aqTank === AQ_TANK) sc.sparkle(p.x + d * 30, p.y - 80);
  }
}
function aqFire(sc: LvScene, d: number) {
  const p = sc.player;
  if (sc.aqTank <= 0) { SFX.tone(220, 180, 0.05, 'square', 0.04); return; }
  sc.aqTank--; SFX.noise(0.14, 0.05, 2600);
  (sc.aqJets = sc.aqJets || []).push({ x: p.x + d * 62, px: p.x, y: p.y - 66, d, dist: 0, top: p.y - 135, bot: p.y + 2 });
}
// the jet stops at the first foam column, mob, enemy shot or solid tile it meets
function aqJetHit(sc: LvScene, j: AqJet) {
  const p = sc.player;
  // swept from the last position: a hero pressed to a wall spawns the jet past its first column
  const a = Math.min(j.px, j.x) - 26, b = Math.max(j.px, j.x) + 26;
  const wet = (sc.aqFoams || []).filter((f) => f.k > 0.05 && f.x > a && f.x < b && f.y > j.top && f.y < j.bot + 20);
  if (wet.length) {
    const near = wet.reduce((m, f) => (f.x * j.d < m * j.d ? f.x : m), wet[0].x);
    for (const f of wet) if (f.x === near) { f.k = Math.max(0, f.k - 0.5); f.grow = 3500; sc.puff(f.x, f.y + 20); }
    j.x = near - j.d * 20; SFX.noise(0.1, 0.04, 3500); return true;
  }
  for (const m of sc.mobs.getChildren()) {
    // the shark boss takes a jet only while she is stunned
    if (m.alive && m.isBoss && m.state === 'stun' && Math.abs(j.x - m.x) < 200 && j.y > m.y - 220 && j.y < m.y + 20) {
      m.graceUntil = 0; sc.damage(m, 1, j.d); m.graceUntil = sc.time.now + 60;
      if (m.alive) { m.state = 'hit'; m.t = 1100; }
      return true;
    }
    if (!m.alive || m.isBoss || !m.body || (p.hitSet && p.hitSet.has(m))) continue;
    const b = m.body; if (j.x > b.x - 8 && j.x < b.right + 8 && j.y > b.y - 8 && j.y < b.bottom + 8) { sc.hitMob(m, j.d); return true; }
  }
  for (const s of sc.shots || []) if (s.wet && Math.abs(s.img.x - j.x) < 30 && Math.abs(s.img.y - j.y) < 34) { s.life = 0; sc.puff(s.img.x, s.img.y); return true; }
  const r = Math.floor(j.y / TILE), c = Math.floor(j.x / TILE), row = sc.L.grid[r];
  return !!(row && isSolid(row[c]));
}
// one graphics layer draws the hero's jets and the octopus streams
function aqStreams(sc: LvScene, dt: number) {
  const g = sc.aqFxG || (sc.aqFxG = sc.add.graphics().setDepth(12)), p = sc.player; g.clear();
  const draw = (x: number, y: number, d: number, len: number, col: number) => {
    const xa = d > 0 ? x - len : x;
    g.fillStyle(0x1c1420, 0.9); g.fillRect(xa - 2, y - 8, len + 4, 16);
    g.fillStyle(col, 1); g.fillRect(xa, y - 6, len, 12);
    g.fillStyle(0xffffff, 0.9); g.fillRect(xa + len * 0.2, y - 4, len * 0.5, 3);
    for (let i = 0; i < 3; i++) { g.fillStyle(0xe8fbff, 1); g.fillRect(x + d * (6 + i * 9), y - 10 + i * 8, 6, 6); }
  };
  for (const j of sc.aqJets || []) {
    const step = AQ_JET_V * dt / 1000; j.dist += step; j.x += j.d * step;
    if (j.dist > AQ_JET_LEN || aqJetHit(sc, j)) { j.dead = true; continue; }
    j.px = j.x;
    draw(j.x, j.y, j.d, Math.min(j.dist, 150), 0x8ae8f8);
  }
  sc.aqJets = (sc.aqJets || []).filter((j) => !j.dead);
  for (const s of sc.aqPushes || []) {
    const step = 520 * dt / 1000; s.dist += step; s.x += s.d * step;
    const r = Math.floor(s.y / TILE), row = sc.L.grid[r];
    if (s.dist > 460 || (row && isSolid(row[Math.floor(s.x / TILE)]))) { s.dead = true; continue; }
    if (Math.abs(s.x - p.x) < 30 && s.y > p.y - 115 && s.y < p.y + 4 && p.inv <= 0 && !sc.aqRide) {
      // the stream doesn't hurt, it shoves: dangerous next to a pit
      s.dead = true; p.setVelocity(s.d * 560, -300); p.hurtT = 320; SFX.noise(0.2, 0.06, 1800); sc.puff(p.x, p.y - 50); continue;
    }
    draw(s.x, s.y, s.d, Math.min(s.dist, 120), 0x5ac8f0);
  }
  sc.aqPushes = (sc.aqPushes || []).filter((s) => !s.dead);
}
// a shower: water falls from a head on a pole; stand under it to fill the tank
EXT_ENTS.shower = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(3);
  g.fillStyle(0x1c1420, 1); g.fillRect(x + 14, y - 142, 12, 142); g.fillRect(x - 22, y - 146, 48, 12); g.fillRect(x - 24, y - 140, 36, 16);
  g.fillStyle(0xd0dce4, 1); g.fillRect(x + 17, y - 139, 6, 136); g.fillRect(x - 19, y - 143, 42, 6);
  g.fillStyle(0x4a9ad0, 1); g.fillRect(x - 21, y - 137, 30, 10);
  (sc.aqShowers = sc.aqShowers || []).push({ x: x - 6, y, fill: 0 });
};
function aqShowerFx(sc: LvScene, g: Phaser.GameObjects.Graphics, time: number) {
  for (const s of sc.aqShowers || []) for (let i = 0; i < 8; i++) {
    const k = ((time / 520 + i / 8) % 1), yy = s.y - 124 + k * 120;
    g.fillStyle(0x8ae8f8, 0.85); g.fillRect(s.x - 12 + (i % 4) * 8, yy, 3, 12);
  }
}

// ---------- foes ----------
// frog diver: sits, then jumps at the hero in a high arc; the landing splashes
MOBS.afrog = { tex: 'w20_frog', body: [140, 150, 150, 120], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.hopT = 700 + Math.random() * 900; m.air = false; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, onG = m.body.blocked.down || m.body.touching.down;
    if (m.air) { m.setFrame(2); if (onG && m.body.velocity.y >= 0) { m.air = false; m.setVelocityX(0); sc.puff(m.x, m.y); SFX.tone(160, 90, 0.1, 'sine', 0.05); } return; }
    m.setVelocityX(0); m.setFrame(Math.floor(sc.time.now / 400) % 2); m.hopT -= dt;
    if (m.hopT > 0 || !onG) return;
    const near = Math.abs(p.x - m.x) < 460 && Math.abs(p.y - m.y) < 200;
    m.dir = near ? Math.sign(p.x - m.x) || 1 : (m.x < m.homeX - 100 ? 1 : m.x > m.homeX + 100 ? -1 : -m.dir);
    m.setFlipX(m.dir < 0); m.setVelocity(m.dir * (near ? 230 : 150), near ? -620 : -480); m.air = true; m.hopT = near ? 1300 : 1900;
    SFX.tone(300, 600, 0.08, 'sine', 0.03);
  } };
// octopus with two pistols: turns to the hero and shoots a stream that shoves him back
MOBS.aocto = { tex: 'w20_octo', body: [125, 110, 100, 175], hp: 3, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.shootT = 1200 + Math.random() * 800; m.aim = 0; },
  upd(sc, m, dt) {
    const p = sc.player, d = Math.sign(p.x - m.x) || -1;
    m.setVelocityX(0); m.setFlipX(d < 0); m.shootT -= dt;
    if (m.aim > 0) { m.aim -= dt; m.setFrame(2); return; }
    m.setFrame(Math.floor(sc.time.now / 500) % 2);
    if (m.shootT > 0 || Math.abs(p.x - m.x) > 480 || Math.abs(p.y - m.y) > 150) return;
    m.shootT = 2400; m.aim = 450; SFX.noise(0.18, 0.05, 2200);
    (sc.aqPushes = sc.aqPushes || []).push({ x: m.x + d * 64, y: m.y - 46, d, dist: 0 });
  } };
// otter on a ring: floats with the waves and throws beach balls in an arc
MOBS.aotter = { tex: 'w20_otter', body: [80, 130, 120, 140], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.tossT = 1500 + Math.random() * 1000; m.toss = 0; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, P = aqPoolAt(sc, m.homeX);
    m.setVelocity(0, 0); m.x = m.homeX + Math.sin(t * 0.5 + m.ph) * 60;
    if (P) m.y = aqSurf(P, m.x, sc.time.now) + 12;
    m.tossT -= dt;
    if (m.toss > 0) { m.toss -= dt; m.setFrame(2); return; }
    m.setFrame(0);
    if (m.tossT > 0 || Math.abs(p.x - m.x) > 560) return;
    m.tossT = 2600; m.toss = 500;
    sc.time.delayedCall(250, () => {
      if (!m.alive) return;
      shoot(sc, m.x + 30, m.y - 130, Phaser.Math.Clamp((p.x - m.x) / 1.05, -380, 380), -480, { key: 'w20_ball', scale: 0.5, g: 900, life: 3000, hit: 22 });
      const s = sc.shots[sc.shots.length - 1]; s.spin = true; s.wet = true;
    });
  } };
// pelican lifeguard: flies over its patch; when the hero is under its beak it pours the water from its pouch
MOBS.apel = { tex: 'w20_pel', body: [130, 80, 180, 100], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.homeY = m.y; m.ph = Math.random() * 6; m.dropT = 0; m.pour = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, d = m.flipX ? -1 : 1;
    m.dropT -= dt;
    m.setVelocity((m.homeX + Math.sin(t * 0.6 + m.ph) * 240 - m.x) * 1.5, (m.homeY + Math.sin(t * 1.7 + m.ph) * 14 - m.y) * 3);
    if (m.pour > 0) {
      const was = m.pour; m.pour -= dt; m.setFrame(2);
      if (Math.floor(was / 120) !== Math.floor(m.pour / 120)) { shoot(sc, m.x + d * 66, m.y + 6, 0, 140, { r: 8, col: 0x8ae8f8, g: 1400, life: 1500, hit: 18 }); sc.shots[sc.shots.length - 1].wet = true; }
      return;
    }
    m.setFlipX(Math.cos(t * 0.6 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 140) % 2);
    if (m.dropT <= 0 && Math.abs(p.x - (m.x + d * 66)) < 50 && p.y > m.y) { m.pour = 700; m.dropT = 2600; SFX.noise(0.3, 0.05, 1800); }
  } };

// ---------- slides with taps ----------
// A ride is a chute along points (tiles). At a fork the tap decides: the water (and you) go on the good branch or
// on the other one, which ends broken over the pool. ent: { pts: [[x, y], ...], forks: [{ at, alt: [[x, y], ...], good }] }
// goodUp, img and spin are set right after the fork is made
type AqFork = { at: number; alt: { x: number; y: number }[]; good: boolean; goodUp: boolean; img: Phaser.GameObjects.Sprite; spin: number };
EXT_ENTS.ride = (sc, x, y, e) => {
  const px = (q: number[]) => ({ x: q[0] * TILE, y: q[1] * TILE });
  const R = { pts: e.pts!.map(px), forks: (e.forks || []).map(f => ({ at: f.at, alt: f.alt.map(px), good: f.good !== false }) as AqFork) };
  for (const f of R.forks) {
    const F = R.pts[f.at];
    f.goodUp = R.pts[f.at + 1].y < f.alt[0].y;
    // the tap stands on the chute 3 tiles before the fork, big enough to read the arrow at speed
    const Q = R.pts[f.at - 1], k = Math.min(1, TILE * 3 / Math.max(1, F.x - Q.x));
    f.img = sc.add.sprite(F.x - (F.x - Q.x) * k, F.y - (F.y - Q.y) * k - 10, 'w20_valve', 0).setOrigin(0.5, 580 / 600).setScale(AQS * 1.3).setDepth(4);
    f.spin = 0; aqValveFrame(f);
  }
  (sc.aqRides = sc.aqRides || []).push(R);
};
function aqValveFrame(f: AqFork) { const up = f.good === f.goodUp; f.img.setFrame((up ? 0 : 2) + f.spin); }
function aqDrawChutes(sc: LvScene) {
  const g = sc.aqChuteG = sc.add.graphics().setDepth(5);
  const line = (pts: AqPt[], w: number, col: number, dy = 0) => { g.lineStyle(w, col, 1); g.beginPath(); g.moveTo(pts[0].x, pts[0].y + dy); for (const q of pts.slice(1)) g.lineTo(q.x, q.y + dy); g.strokePath(); };
  const chute = (pts: AqPt[]) => { line(pts, 30, 0x1c1420); line(pts, 22, 0xffd23f); line(pts, 6, 0xd8a420, 6); line(pts, 8, 0x3ac8e8, -3); line(pts, 2, 0xffffff, -8); };
  const poles = (pts: AqPt[]) => { for (let i = 0; i < pts.length - 1; i += 2) { const q = pts[i], gb = sc.groundBelow(q.x, q.y + 30), gy = gb === q.y + 30 ? WORLD_H : gb; g.fillStyle(0x1c1420, 1); g.fillRect(q.x - 6, q.y + 10, 12, Math.max(0, gy - q.y)); g.fillStyle(0xe8eef2, 1); g.fillRect(q.x - 3, q.y + 12, 6, Math.max(0, gy - q.y - 4)); } };
  for (const R of sc.aqRides || []) {
    poles(R.pts);
    for (const f of R.forks) {
      const alt = [R.pts[f.at], ...f.alt], E = alt[alt.length - 1];
      chute(alt);
      // the broken end: a jagged edge, water pours down from it
      g.fillStyle(0x1c1420, 1); g.fillTriangle(E.x, E.y - 14, E.x + 12, E.y, E.x, E.y + 14);
      g.fillStyle(0x8ae8f8, 0.55); g.fillRect(E.x + 2, E.y + 6, 14, WORLD_H - E.y);
    }
    chute(R.pts);
  }
}
function aqRideStart(sc: LvScene, R: AqRideDef) {
  const p = sc.player;
  sc.aqRide = { R, path: R.pts, ti: 1, main: true, v: 380 };
  p.body.setAllowGravity(false); p.body.checkCollision.none = true; p.setVelocity(0, 0);
  SFX.noise(0.3, 0.05, 1400); sc.puff(p.x, p.y);
}
function aqRideEnd(sc: LvScene, broken: boolean) {
  const p = sc.player, r = sc.aqRide!; sc.aqRide = null;
  p.body.setAllowGravity(true); p.body.checkCollision.none = false;
  const a = r.path[Math.max(0, r.ti - 2)], b = r.path[Math.min(r.path.length - 1, r.ti - 1)], d = Math.sign(b.x - a.x) || 1;
  p.setVelocity(d * (broken ? 260 : 200), broken ? -80 : -260);
  if (broken) { SFX.tone(500, 150, 0.4, 'sine', 0.06); sc.cameras.main.shake(150, 0.004); }
}
function aqRideMove(sc: LvScene, dt: number) {
  const p = sc.player, r = sc.aqRide!; dt = Math.min(dt, 40);
  let T = r.path[r.ti]; const dx = T.x - p.x, dy = T.y - 4 - p.y, dist = Math.hypot(dx, dy);
  r.v = Phaser.Math.Clamp(r.v + 900 * dt / 1000 * (dy / (dist || 1)), 380, 640);
  const step = r.v * dt / 1000;
  if (dist <= step) {
    p.setPosition(T.x, T.y - 4);
    const f = r.main && r.R.forks.find((q) => q.at === r.ti);
    if (f && !f.good) { r.path = [T, ...f.alt]; r.ti = 1; r.main = false; SFX.tone(400, 250, 0.15, 'square', 0.04); }
    else r.ti++;
    if (r.ti >= r.path.length) { aqRideEnd(sc, !r.main); return; }
    T = r.path[r.ti];
  }
  const ux = (T.x - p.x) / (Math.hypot(T.x - p.x, T.y - 4 - p.y) || 1), uy = (T.y - 4 - p.y) / (Math.hypot(T.x - p.x, T.y - 4 - p.y) || 1);
  p.setVelocity(ux * r.v, uy * r.v);
  if (ux) { p.facing = Math.sign(ux); p.setFlipX(ux < 0); }
  // the body doesn't collide on the chute: gems are picked up by hand
  for (const d of sc.dias.getChildren()) if (d.active && Math.abs(d.x - p.x) < 34 && Math.abs(d.y - (p.y - 50)) < 46) { d.destroy(); sc.gems += d.value || 1; sc.hud(); sc.sparkle(d.x, d.y); SFX.play('gem'); }
}
// the attack button on a slide turns the tap of the next fork
function aqTap(sc: LvScene) {
  const r = sc.aqRide; if (!r || !r.main) return;
  const f = r.R.forks.find((q) => q.at >= r.ti); if (!f) return;
  f.good = !f.good; f.spin = 1 - f.spin; aqValveFrame(f);
  sc.tweens.add({ targets: f.img, scaleX: AQS * 1.5, scaleY: AQS * 1.5, yoyo: true, duration: 110 });
  SFX.tone(700, 1000, 0.08, 'square', 0.04); sc.sparkle(f.img.x, f.img.y - 75);
}
// gems along a chute, where the hero's body passes
function aqRideGems(b: LevelBuilder, pts: number[][], every = 2) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / every));
    for (let k = 1; k <= n; k++) b.ents.push({ type: 'd', x: x0 + (x1 - x0) * k / n - 0.5, row: y0 + (y1 - y0) * k / n - 1.6 });
  }
}

// ---------- the wave pool ----------
// pools: { x0, x1 (tiles), base (row of calm water), amp, len (px), speed (waves a second), deadly }
function aqSurf(P: AqPool, x: number, time: number) { return P.base - P.amp * Math.sin((x / P.len - time / 1000 * P.speed) * Math.PI * 2); }
function aqPoolAt(sc: LvScene, x: number) { for (const P of sc.aqPools || []) if (!P.deadly && x > P.x0 + 6 && x < P.x1 - 6) return P; return null; }
function aqRingOn(sc: LvScene) {
  const p = sc.player; sc.aqInRing = true; sc.aqRingAir = false; p.body.setAllowGravity(false); p.setVelocityY(0);
  SFX.noise(0.25, 0.06, 900); for (let i = 0; i < 6; i++) { const c = sc.add.circle(p.x + (i - 2.5) * 12, p.y - 6, 6, 0xe8fbff, 0.9).setDepth(12); sc.tweens.add({ targets: c, y: c.y - 30 - (i % 3) * 12, alpha: 0, duration: 420, onComplete: () => c.destroy() }); }
}
function aqRingOff(sc: LvScene) { sc.aqInRing = false; sc.aqRingAir = false; sc.player.body.setAllowGravity(true); }
function aqPoolMove(sc: LvScene, c: LvInput, time: number) {
  const p = sc.player, P = aqPoolAt(sc, p.x);
  if (!P) { if (sc.aqInRing) aqRingOff(sc); return false; }
  if (!sc.aqInRing) { if (p.body.velocity.y >= 0 && p.y >= aqSurf(P, p.x, time) + AQ_SINK - 4) aqRingOn(sc); else return false; }
  const vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
  p.setVelocityX(vx * RUN * 0.8); if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
  if (c.jump && !sc.jumpHeld && !sc.aqRingAir) {
    // the rising water adds to the jump: from a crest you jump higher
    const lift = (aqSurf(P, p.x, time) - aqSurf(P, p.x, time + 60)) / 0.06;
    sc.aqRingAir = true; p.body.setAllowGravity(true); p.setVelocityY(-JUMP * 0.95 - Math.max(0, lift) * 0.6); SFX.play('jump');
  }
  if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
  return true;
}
function aqPoolUpdate(sc: LvScene, time: number) {
  const p = sc.player;
  if (!sc.aqRing) sc.aqRing = sc.add.sprite(0, 0, 'w20_ring').setOrigin(0.5, 0.69).setScale(CS).setDepth(11).setVisible(false);
  if (!sc.aqInRing && !sc.aqRide) { const P = aqPoolAt(sc, p.x); if (P && p.body.velocity.y >= 0 && p.y >= aqSurf(P, p.x, time) + AQ_SINK - 4) aqRingOn(sc); }
  if (sc.aqInRing) {
    const P = aqPoolAt(sc, p.x);
    if (!P) aqRingOff(sc);
    else {
      const sy = aqSurf(P, p.x, time) + AQ_SINK;
      if (sc.aqRingAir) { if (p.body.blocked.down) aqRingOff(sc); else if (p.body.velocity.y >= 0 && p.y >= sy) { sc.aqRingAir = false; p.body.setAllowGravity(false); SFX.noise(0.12, 0.04, 900); } }
      if (sc.aqInRing && !sc.aqRingAir) {
        p.y = sy; p.setVelocityY(0);
        // a bridge over the water: at a crest the head hits it
        const r = Math.floor((p.y - 112) / TILE), row = sc.L.grid[r];
        if (row && isSolid(row[Math.floor(p.x / TILE)]) && p.inv <= 0) { sc.hurt(-(p.facing || 1)); p.setVelocityY(0); }
      }
    }
  }
  sc.aqRing.setVisible(!!sc.aqInRing && p.visible);
  if (sc.aqInRing) { const P = aqPoolAt(sc, p.x); sc.aqRing.setPosition(p.x, (sc.aqRingAir || !P ? p.y : aqSurf(P, p.x, time)) - (sc.aqRingAir ? 26 : 2)); }
  // deadly water under the broken slides: a splash and back to the flag
  for (const P of sc.aqPools || []) if (P.deadly && p.x > P.x0 && p.x < P.x1 && p.y > P.base + 20 && !sc.respawning) { sc.puff(p.x, P.base); SFX.noise(0.3, 0.08, 700); sc.fallOut(false); }
  for (const m of sc.aqMachs || []) { const P = aqPoolAt(sc, m.x + 60); if (P) m.setFrame(aqSurf(P, P.x0 + 20, time) < P.base - P.amp * 0.6 ? 0 : 1); }
}
function aqDrawWater(sc: LvScene, time: number) {
  const g = sc.aqWaterG || (sc.aqWaterG = sc.add.graphics().setDepth(10.5)), cam = sc.cameras.main, w = sc.scale.width; g.clear();
  for (const P of sc.aqPools || []) {
    const a = Math.max(P.x0, cam.scrollX - 20), b = Math.min(P.x1, cam.scrollX + w + 20); if (a >= b) continue;
    const top: { x: number; y: number }[] = []; for (let x = a; x <= b + 15; x += 16) { const xx = Math.min(x, b); top.push({ x: xx, y: P.deadly ? P.base : aqSurf(P, xx, time) }); }
    g.fillStyle(0x3ac8e8, 0.9); g.beginPath(); g.moveTo(a, WORLD_H + 40); for (const q of top) g.lineTo(q.x, q.y); g.lineTo(b, WORLD_H + 40); g.closePath(); g.fillPath();
    g.fillStyle(0x1a8ab8, 0.9); g.fillRect(a, P.base + P.amp + 40, b - a, WORLD_H);
    g.lineStyle(6, 0xf2fcff, 1); g.beginPath(); g.moveTo(top[0].x, top[0].y); for (const q of top) g.lineTo(q.x, q.y); g.strokePath();
    for (let i = 0; i < 10; i++) { const xx = a + ((i * 173 + time * 0.03) % Math.max(1, b - a)); g.fillStyle(0xc8f4ff, 0.5); g.fillRect(xx, P.base + P.amp + 20 + (i * 37) % 60, 24, 4); }
  }
}
// the wave machine on the pool's wall: its light shows a crest leaving it
EXT_ENTS.wmach = (sc, x, y) => { (sc.aqMachs = sc.aqMachs || []).push(sc.add.sprite(x, y, 'w20_wmach', 0).setOrigin(0.5, 560 / 600).setScale(AQS).setDepth(2)); };

// ---------- foam ----------
EXT_ENTS.foam = (sc, x, y, e) => {
  if (!sc.aqFoamGrp) sc.aqFoamGrp = sc.physics.add.staticGroup();
  const cx = e.x * TILE + TILE / 2, cy = e.row * TILE + TILE / 2, v = (e.x * 7 + e.row * 3) % 2 ? 3 : 0;
  const im = sc.add.sprite(cx, cy, 'w20_foam', v).setDisplaySize(TILE * 1.25, TILE * 1.25).setDepth(6);
  const z = sc.add.zone(cx, cy, TILE, TILE) as FoamZone; sc.aqFoamGrp.add(z);
  const f = { x: cx, y: cy, im, z, v, k: 1, grow: 0, blob: false }; z.f = f;
  (sc.aqFoams = sc.aqFoams || []).push(f);
};
// a foam cannon refills the foam of the columns x0..x1 a few seconds after the jet ate it
EXT_ENTS.fcannon = (sc, x, y, e) => {
  const im = sc.add.sprite(e.x * TILE + (e.dir! < 0 ? TILE : 0), e.row * TILE + TILE / 2, 'w20_cannon').setOrigin(80 / 360, 0.5).setScale(AQS).setFlipX(e.dir! < 0).setDepth(7);
  (sc.aqCannons = sc.aqCannons || []).push({ im, x0: e.x0! * TILE, x1: (e.x1! + 1) * TILE, mx: im.x + (e.dir! < 0 ? -1 : 1) * 50, my: im.y });
};
function aqFoamUpdate(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const f of sc.aqFoams || []) {
    const cn = (sc.aqCannons || []).find((c) => f.x > c.x0 && f.x < c.x1);
    if (f.k < 1 && cn && f.grow > 0) {
      f.grow -= dt;
      if (f.grow <= 0 && Math.hypot(p.x - f.x, p.y - 55 - f.y) < 70) f.grow = 400;
      if (f.grow <= 0) {
        f.k = Math.max(f.k, 0.06);
        const blob = sc.add.circle(cn.mx, cn.my, 10, 0xfbfcff).setStrokeStyle(3, 0x1c1420).setDepth(7);
        sc.tweens.add({ targets: blob, x: f.x, y: f.y, duration: 380, onComplete: () => blob.destroy() });
        sc.tweens.add({ targets: cn.im, scaleX: AQS * 1.12, scaleY: AQS * 0.9, yoyo: true, duration: 120 });
        SFX.tone(300, 180, 0.1, 'sine', 0.03);
      }
    } else if (f.k > 0 && f.k < 1 && cn && (Math.abs(p.x - f.x) > 70 || Math.abs(p.y - 55 - f.y) > 90)) f.k = Math.min(1, f.k + dt / 900);
    f.im.setVisible(f.k > 0.05).setFrame(f.k > 0.8 ? f.v : f.k > 0.4 ? 1 : 2);
  }
}

// ---------- the world mode ----------
MODES.aqua = {
  create(sc) {
    sc.aqTank = AQ_TANK; sc.aqRide = null; sc.aqInRing = false;
    sc.aqPools = (sc.L.pools || []).map((P: NonNullable<LvMap['pools']>[number] & { len?: number; speed?: number; deadly?: boolean }) => ({ ...P, x0: P.x0 * TILE, x1: (P.x1 + 1) * TILE, base: P.base * TILE, amp0: P.amp, len: P.len || 560, speed: P.speed || 0.32 }));
    if (sc.aqRides) aqDrawChutes(sc);
    // the player is made after the entities, so its colliders with the foam are added here
    if (sc.aqFoamGrp) {
      sc.physics.add.collider(sc.player, sc.aqFoamGrp, null!, (pl, z) => (z as FoamZone).f.k > 0.35 && !sc.aqRide);
      sc.physics.add.collider(sc.mobs, sc.aqFoamGrp, null!, (m, z) => (z as FoamZone).f.k > 0.35 && !(m as GameMob).noCollide);
    }
  },
  move(sc, c, dt, time, onGround) {
    if (sc.aqRide) { aqRideMove(sc, dt); return true; }
    const p = sc.player;
    for (const R of sc.aqRides || []) { const S = R.pts[0]; if (Math.abs(p.x - S.x) < 26 && Math.abs(p.body.bottom - S.y) < 24 && !sc.respawning) { aqRideStart(sc, R); return true; } }
    return aqPoolMove(sc, c, time);
  },
  attack(sc) { if (sc.aqRide) { aqTap(sc); return true; } return false; },
  anim(sc, want) {
    if (sc.aqRide) return sc.ak + '_slide';
    if (sc.aqInRing && !sc.aqRingAir && /_run$/.test(want)) return sc.ak + '_idle';
  },
  update(sc, dt, time) {
    if (sc.aqRide) { const p = sc.player; p.inv = Math.max(p.inv, 120); p.superT = 0; p.hurtT = 0; }
    updateShots(sc, dt);
    for (const s of sc.shots || []) if (s.spin) s.img.angle += s.vx * dt / 60;
    aqGunUpdate(sc, dt);
    aqStreams(sc, dt);
    if (sc.aqShowers) aqShowerFx(sc, sc.aqFxG, time);
    aqPoolUpdate(sc, time);
    aqDrawWater(sc, time);
    if (sc.aqFoams) aqFoamUpdate(sc, dt);
  },
  respawn(sc) {
    clearShots(sc); sc.aqJets = []; sc.aqPushes = []; sc.aqTank = AQ_TANK;
    if (sc.aqRide) { sc.aqRide = null; sc.player.body.checkCollision.none = false; }
    aqRingOff(sc);
    for (const P of sc.aqPools || []) P.amp = P.amp0;
  },
};

// ---------- 96: Вежа гірок (two tiers: a deck tower floor on row 4 over the pool floor; slides bring you down) ----------
function buildLevel96() {
  const b = mk(200);
  const tier = (a: number, e: number) => { b.plat(a, e, 4, 'D'); b.plat(a, e, 5, 'C'); };
  const slide = (x: number) => b.ent('ride', x, 4, { pts: [[x, 4], [x + 3, 4.8], [x + 7, 6.6], [x + 10, 8.2], [x + 12, 8.8]] });
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 11);
  b.ent('afrog', 18); b.gems(20, 24, 8);
  b.plat(25, 27, 7, '='); tier(30, 62); b.ent('check', 32); b.ent('aocto', 46, 4); b.gems(34, 38, 3); b.ent('chest', 56, 4);
  b.ent('afrog', 40); b.gems(46, 50, 8); b.ent('apel', 52, 2);
  slide(63); aqRideGems(b, [[63, 4], [66, 4.8], [70, 6.6], [73, 8.2]], 2);
  b.ent('check', 78); b.ent('apel', 84, 4); b.ent('shower', 88); b.ent('afrog', 94); b.gems(96, 99, 7);
  b.plat(100, 102, 7, '='); tier(105, 140); b.ent('check', 107); b.ent('aocto', 114, 4); b.ent('aocto', 132, 4); b.gems(120, 126, 3); b.ent('chest', 137, 4);
  b.ent('afrog', 118); b.ent('afrog', 128); b.ent('shower', 110);
  slide(141); aqRideGems(b, [[141, 4], [144, 4.8], [148, 6.6], [151, 8.2]], 2);
  b.ent('check', 156); b.ent('apel', 162, 3); b.ent('shower', 166); b.ent('afrog', 172); b.ent('aocto', 180); b.gems(184, 188, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вежа гірок') };
}

// ---------- 97: Гірка з кранами (towers, long chutes over a pit with forks; the tap picks the branch) ----------
function buildLevel97() {
  const b = mk(220);
  const tower = (x: number) => { b.plat(x - 4, x - 3, 7, '='); for (let c = x; c <= x + 2; c++) { b.set(c, 4, 'D'); b.col(c, 5, 8, 'H'); } };
  const ride = (pts: number[][], forks: NonNullable<LvEntSpec['forks']>) => {
    b.ent('ride', pts[0][0], 4, { pts, forks });
    // gems show the good way: along the main chute right after each fork
    let k = 0; for (const f of forks) { aqRideGems(b, pts.slice(f.at, f.at + 3), 2.4); k++; }
    if (!k) aqRideGems(b, pts, 3);
  };
  const pit = (a: number, e: number) => (b.pools = b.pools || []).push({ x0: a, x1: e, base: 11.3, amp: 0, deadly: true });
  b.ground(0, 19); b.ent('start', 3); b.gems(6, 9, 7); b.ent('afrog', 12); tower(16);
  ride([[19, 4], [23, 5], [27, 6], [31, 6.5], [35, 5.5], [39, 5], [43, 5.5], [46, 6], [50, 7], [54, 7.6], [58, 8.2], [60, 8.7]],
    [{ at: 3, alt: [[34, 8], [37, 9.2]], good: false }, { at: 7, alt: [[49, 4.5], [52, 4]] }]);
  pit(20, 60);
  b.ground(61, 99); b.ent('check', 63); b.ent('shower', 67); b.ent('afrog', 72); b.ent('aocto', 82); b.gems(76, 79, 7); b.ent('chest', 86); tower(92);
  ride([[95, 4], [99, 5], [102, 5.5], [106, 4.6], [110, 4], [113, 4.2], [117, 6], [121, 7], [124, 7.2], [128, 6.2], [132, 6.6], [136, 8], [139, 8.7]],
    [{ at: 2, alt: [[105, 7.5], [108, 8.6]], good: false }, { at: 5, alt: [[116, 2.8], [119, 2.5]], good: false }, { at: 8, alt: [[127, 8.6], [130, 9.2]] }]);
  pit(96, 139);
  b.ground(140, 219); b.ent('check', 142); b.ent('apel', 150, 3); b.ent('afrog', 156); b.ent('shower', 160); b.ent('aocto', 166); tower(172);
  ride([[175, 4], [179, 5.2], [182, 5.6], [186, 6.6], [190, 7], [193, 7.2], [197, 6], [201, 5.6], [205, 7], [208, 8.7]],
    [{ at: 2, alt: [[185, 3.6], [188, 3.2]], good: false }, { at: 5, alt: [[196, 8.8], [199, 9.4]], good: false }]);
  for (let x = 176; x <= 208; x++) for (let y = 9; y < ROWS; y++) b.set(x, y, '.');
  pit(176, 208);
  b.ent('check', 211); b.gems(212, 214, 7); b.ent('end', 216);
  return { W: b.W, grid: b.grid, ents: b.ents, pools: b.pools, name: tr('Гірка з кранами') };
}

// ---------- 98: Хвильовий басейн (two long pools: low bridges you pass in a trough, mats you reach from a crest) ----------
function buildLevel98() {
  const b = mk(200), pools: { x0: number; x1: number; base: number; amp: number }[] = [];
  const pool = (a: number, e: number) => { pools.push({ x0: a, x1: e, base: 9.6, amp: 48 }); b.ent('wmach', a - 1, 9); };
  const bridge = (a: number, e: number) => b.plat(a, e, 6, 'D');
  b.ground(0, 20); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 9); b.ent('afrog', 15);
  pool(21, 80);
  bridge(33, 38); b.gems(33, 38, 9); b.plat(45, 48, 5, '='); b.gems(45, 48, 4); b.ent('aotter', 52, 10);
  bridge(57, 62); b.plat(67, 70, 5, '='); b.ent('chest', 69, 5); b.ent('aotter', 75, 10);
  b.ground(81, 100); b.ent('check', 83); b.ent('afrog', 88); b.ent('apel', 92, 3); b.ent('aocto', 97);
  pool(101, 170);
  bridge(112, 117); b.gems(112, 117, 9); b.ent('aotter', 120, 10); b.plat(124, 127, 5, '='); b.plat(130, 133, 4, '='); b.gems(130, 133, 3);
  b.ent('apel', 136, 2); bridge(140, 146); b.ent('aotter', 150, 10); b.plat(155, 158, 5, '='); b.gems(155, 158, 4); b.ent('aotter', 162, 10);
  b.ground(171, 199); b.ent('check', 172); b.ent('shower', 176); b.ent('afrog', 182); b.gems(184, 188, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, pools, name: tr('Хвильовий басейн') };
}

// ---------- 99: Пінна вечірка (walls and rooms of foam: the jet eats a way, cannons blow the foam back) ----------
function buildLevel99() {
  const b = mk(200), G = b.G;
  const foam = (a: number, e: number, r0: number, r1: number) => { for (let x = a; x <= e; x++) for (let r = r0; r <= r1; r++) b.ent('foam', x, r); };
  const cannon = (x: number, row: number, dir: number, x0: number, x1: number) => b.ent('fcannon', x, row, { dir, x0, x1 });
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 10);
  foam(16, 17, 4, 8); b.ent('afrog', 21); b.gems(22, 25, 8);
  // a room under a deck roof, full of foam: the cannon in the roof keeps filling it
  b.plat(29, 44, 2, 'H'); foam(30, 33, 3, 8); foam(34, 38, 3, 5); foam(39, 42, 3, 8); cannon(36, 2, 1, 30, 42); b.ent('shower', 35); b.ent('afrog', 37); b.gems(34, 37, 8);
  b.ent('check', 49); b.ent('shower', 52); b.ent('aocto', 58);
  // a pit with a foam floor: shoot the walls on it, never the floor
  for (let x = 62; x <= 75; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.');
  foam(62, 75, 9, 9); foam(66, 66, 5, 8); foam(71, 71, 5, 8); cannon(61, 4, 1, 62, 75); b.gems(67, 70, 7);
  b.ent('check', 78); b.ent('apel', 84, 3); b.ent('shower', 88);
  b.plat(95, 121, 2, 'H'); foam(96, 99, 3, 8); foam(100, 104, 3, 5); foam(105, 108, 3, 8); foam(109, 113, 3, 5); foam(114, 117, 3, 8); foam(118, 120, 3, 5); cannon(102, 2, 1, 96, 108); cannon(111, 2, 1, 109, 120); b.ent('shower', 101); b.ent('afrog', 103); b.ent('shower', 110); b.ent('aocto', 112); b.ent('chest', 119); b.gems(100, 103, 8);
  b.ent('check', 124); b.ent('shower', 127); b.ent('afrog', 130); foam(136, 137, 4, 8); cannon(134, 3, 1, 136, 137);
  // two ways: over the deck (a foam wall up there) or under it (another wall)
  b.plat(140, 141, 7, '='); b.ent('shower', 142); b.plat(144, 170, 4, 'D'); b.plat(144, 170, 5, 'C'); foam(152, 153, 0, 3); foam(158, 159, 6, 8); b.gems(155, 165, 3); b.ent('chest', 166, 4); b.ent('afrog', 164);
  b.ent('check', 174); b.ent('afrog', 180); b.gems(184, 188, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пінна вечірка') };
}

// ---------- 100: Акула-Задира (boss) ----------
// The arena is a wave pool. The shark swims, spits balls of water and slaps the water with her tail: a big wave
// lifts the hero high. A jump on her back (a blue arrow blinks over it) stuns her: stars spin over her head, and then a
// water jet hurts her. Three times, and she is beaten.
function buildLevel100() {
  const b = mk(150), pools = [{ x0: 44, x1: 58, base: 9.6, amp: 40 }, { x0: 101, x1: 141, base: 9.6, amp: 40 }];
  b.ground(0, 43); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 9); b.ent('afrog', 16); b.ent('aocto', 26); b.ent('check', 30); b.ent('apel', 38, 3);
  b.ent('aotter', 51, 10); b.gems(47, 55, 6);
  b.ground(59, 100); b.ent('check', 61); b.ent('afrog', 70); b.ent('aocto', 80); b.ent('shower', 90); b.ent('check', 96);
  b.ent('ashark', 132, 10);
  b.ground(142, 149); b.ent('end', 145);
  return { W: b.W, grid: b.grid, ents: b.ents, pools, name: tr('Акула-Задира'), arena: { x0: 101, x1: 141, trigger: 104 } };
}
const AQ_SH_S = 0.5;
EXT_ENTS.ashark = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w20_shark', 0).setScale(AQ_SH_S).setOrigin(0.52, 0.9).setDepth(8);
  k.body.setAllowGravity(false); k.body.setSize(480, 150).setOffset(170, 250); k.noCollide = true; k.anims.stop(); k.harmless = true;
  bossBase(sc, k, { kind: 'ashark', name: tr('АКУЛА-ЗАДИРА'), intro: tr('Акула-Задира!'), hp: 3, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => asharkUpdate(sc, k, dt, time);
  k.bossKill = () => { if (k.plugArrow) k.plugArrow.clear(); if (k.stunStars) k.stunStars.clear(); const P = aqPoolAt(sc, k.x); if (P) P.amp = P.amp0; bossDown(sc, k, tr('Акулу переможено!')); };
  k.bossReset = () => { clearShots(sc); if (k.plugArrow) k.plugArrow.clear(); if (k.stunStars) k.stunStars.clear(); const P = aqPoolAt(sc, k.homeX); if (P) P.amp = P.amp0; k.state = 'swim'; k.cyc = 0; k.t = 0; k.x = k.homeX; k.tx = k.homeX; k.setFrame(0); k.setVelocity(0, 0); };
  k.state = 'swim'; k.cyc = 0; k.tx = x; k.face = -1;
};
function asharkUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, P = aqPoolAt(sc, k.homeX), lo = A.x0 * TILE + 140, hi = A.x1 * TILE - 140;
  k.t -= dt; k.setVelocity(0, 0); k.graceUntil = sc.time.now + 60;
  if (k.state === 'intro' || k.state === 'sleep') { if (k.t <= 0) { k.state = 'swim'; k.tx = k.x; } }
  if (P) {
    // the slap wave: big for a while, then calm again
    P.amp += Phaser.Math.Clamp((k.bigT > 0 ? 112 : P.amp0) - P.amp, -60 * dt / 1000, 140 * dt / 1000); k.bigT = (k.bigT || 0) - dt;
    k.y = aqSurf(P, k.x, time) + 46;
  }
  const plugX = k.x - k.face * 17, plugY = k.y - 128;
  // a blinking blue arrow over her back all the time: players did not see where to hit her
  const open = k.state === 'swim' || k.state === 'spit' || k.state === 'slap' || k.state === 'rest';
  const ag = k.plugArrow || (k.plugArrow = sc.add.graphics().setDepth(12)); ag.clear();
  if (open) { const ay = plugY - 70 - Math.abs(Math.sin(time / 180)) * 18; ag.setAlpha(0.45 + 0.3 * Math.sin(time / 130)); ag.fillStyle(0x6ec8ff, 1).lineStyle(4, 0x1c4a80, 1); ag.fillTriangle(plugX - 20, ay - 26, plugX + 20, ay - 26, plugX, ay); ag.strokeTriangle(plugX - 20, ay - 26, plugX + 20, ay - 26, plugX, ay); }
  // her back: land on it from above at any time, and she is stunned
  if (open && p.body.velocity.y > 40 && Math.abs(p.x - plugX) < 60 && p.body.bottom > plugY - 24 && p.body.bottom < plugY + 40) {
    p.setVelocityY(-640); p.body.setAllowGravity(true); if (sc.aqInRing) sc.aqRingAir = true;
    SFX.tone(900, 200, 0.5, 'sine', 0.08); sc.puff(plugX, plugY);
    k.state = 'stun'; k.t = 3500;
    return;
  }
  // stars spin over her head while she is stunned
  const sg = k.stunStars || (k.stunStars = sc.add.graphics().setDepth(12)); sg.clear();
  if (k.state === 'stun') {
    const hx = k.x + k.face * 110, hy = k.y - 150;
    for (let i = 0; i < 3; i++) {
      const a = time / 250 + i * 2.09, cx = hx + Math.cos(a) * 46, cy = hy + Math.sin(a) * 14, pts: { x: number; y: number }[] = [];
      for (let j = 0; j < 10; j++) { const r = j % 2 ? 6 : 14, b = j * Math.PI / 5 - Math.PI / 2; pts.push({ x: cx + Math.cos(b) * r, y: cy + Math.sin(b) * r }); }
      sg.fillStyle(0xffd23f, 1).lineStyle(3, 0x1c1420, 1).fillPoints(pts, true).strokePoints(pts, true);
    }
  }
  k.harmless = k.state === 'stun' || k.state === 'hit' || k.state === 'dive' || p.body.bottom < k.body.y + 14;
  if (k.state === 'swim') {
    const d = Math.sign(k.tx - k.x); k.x += d * Math.min(Math.abs(k.tx - k.x), 170 * dt / 1000);
    if (d) k.face = d; k.setFlipX(k.face < 0); k.setFrame(Math.floor(time / 380) % 2);
    if (Math.abs(k.tx - k.x) < 4) { k.face = Math.sign(p.x - k.x) || -1; k.setFlipX(k.face < 0); k.state = k.cyc++ % 2 ? 'slap' : 'spit'; k.t = k.state === 'slap' ? 800 : 1000; k.fired = false; }
  } else if (k.state === 'spit') {
    k.setFrame(2);
    if (!k.fired && k.t < 600) {
      k.fired = true; SFX.noise(0.2, 0.08, 900);
      const n = k.hp < 3 ? 3 : 2;
      for (let i = 0; i < n; i++) sc.time.delayedCall(i * 260, () => {
        if (!k.alive) return;
        shoot(sc, k.x + k.face * 150, k.y - 60, Phaser.Math.Clamp((p.x - k.x) / 1.1, -360, 360) * (1 - i * 0.18), -460, { key: 'w20_wball', scale: 0.45, g: 820, life: 3500, hit: 26 });
        sc.shots[sc.shots.length - 1].wet = true;
      });
    }
    if (k.t <= 0) { k.state = 'swim'; k.tx = k.x < (lo + hi) / 2 ? hi : lo; }
  } else if (k.state === 'slap') {
    k.setFrame(3);
    if (!k.fired && k.t < 450) { k.fired = true; k.bigT = 2600; sc.cameras.main.shake(260, 0.008); SFX.noise(0.4, 0.12, 600); }
    if (k.t <= 0) { k.state = 'rest'; k.t = 3600; }
  } else if (k.state === 'rest') {
    k.setFrame(Math.floor(time / 600) % 2);
    if (Math.floor(time / 200) % 2) sc.sparkle(plugX, plugY - 6);
    if (k.t <= 0) { k.state = 'swim'; k.tx = k.x < (lo + hi) / 2 ? hi : lo; }
  } else if (k.state === 'stun') {
    k.setFrame(4);
    if (k.t <= 0) { k.state = 'swim'; k.tx = k.x < (lo + hi) / 2 ? hi : lo; }
  } else if (k.state === 'hit') {
    k.setFrame(4);
    if (k.t <= 0) { k.state = 'dive'; k.tx = k.x < (lo + hi) / 2 ? hi : lo; }
  } else if (k.state === 'dive') {
    const d = Math.sign(k.tx - k.x); k.x += d * Math.min(Math.abs(k.tx - k.x), 300 * dt / 1000); k.setFrame(4); if (d) { k.face = d; k.setFlipX(d < 0); }
    if (Math.abs(k.tx - k.x) < 4) { k.state = 'swim'; k.tx = k.x; }
  }
  for (const s of sc.shots || []) if (s.img.x < A.x0 * TILE || s.img.x > A.x1 * TILE) s.life = 0;
}

// ================= registry: world 20 =================
function aqAnims(sc: LvScene) {
  if (sc.textures.exists('w20_water') && !sc.anims.exists('w20_water')) sc.anims.create({ key: 'w20_water', frames: sc.anims.generateFrameNumbers('w20_water', {}), frameRate: 6, repeat: -1 });
}
type AqLevelOpts = Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>;
const aqLevel = (o: AqLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W20, tiles: AQ_POOLT, bg: [['w20_sky', 0, 0.25]], water: ['w20_water', 'w20_water'], goal: 'custom', makeGoal: makeTreasure, look: AQ_LOOK, mode: 'aqua', ...o });
for (const [id, o] of [
  [96, { name: tr('Вежа гірок'), build: buildLevel96, tiles: AQ_DECKT, music: 'music_level1', winText: tr('Вежу пройдено!') }],
  [97, { name: tr('Гірка з кранами'), build: buildLevel97, tiles: AQ_DECKT, music: 'music_level2', winText: tr('Усі крани правильно!') }],
  [98, { name: tr('Хвильовий басейн'), build: buildLevel98, music: 'music_level3', winText: tr('Хвилю впіймано!') }],
  [99, { name: tr('Пінна вечірка'), build: buildLevel99, tiles: AQ_DECKT, music: 'music_level4', winText: tr('Піну розчищено!') }],
  [100, { name: tr('Акула-Задира'), build: buildLevel100, music: 'music_level5', medal: [150, 210, 290], winText: tr('Аквапарк врятовано!') }],
] as [number, AqLevelOpts][]) { defLevel(id, aqLevel(o)); const prep = LVL[id].prepare; LVL[id].prepare = (sc: LvScene) => { prep!(sc); aqAnims(sc); }; }

type AqPt = { x: number; y: number };
type AqJet = { x: number; px: number; y: number; d: number; dist: number; top: number; bot: number; dead?: boolean };
type AqRideDef = { pts: AqPt[]; forks: AqFork[] };
type AqPool = { x0: number; x1: number; base: number; amp: number; amp0: number; len: number; speed: number; deadly?: boolean };
type AqFoam = { x: number; y: number; im: Phaser.GameObjects.Sprite; z: FoamZone; v: number; k: number; grow: number; blob: boolean };
// adding the zone to the static group gives it a static body
type FoamZone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.StaticBody; f: AqFoam };

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    aqCannons: { im: Phaser.GameObjects.Sprite; x0: number; x1: number; mx: number; my: number; }[];
    aqChuteG: Phaser.GameObjects.Graphics;
    aqFoamGrp: Phaser.Physics.Arcade.StaticGroup;
    aqFoams: AqFoam[];
    aqFxG: Phaser.GameObjects.Graphics;
    aqGun: Phaser.GameObjects.Sprite;
    aqJets: AqJet[];
    aqMachs: Phaser.GameObjects.Sprite[];
    aqPools: AqPool[];
    aqPushes: { x: number; y: number; d: number; dist: number; dead?: boolean }[];
    aqRide: { R: AqRideDef; path: AqPt[]; ti: number; main: boolean; v: number } | null;
    aqRides: AqRideDef[];
    aqRing: Phaser.GameObjects.Sprite;
    aqShowers: { x: number; y: number; fill: number; }[];
    aqWaterG: Phaser.GameObjects.Graphics;
    aqFired: boolean;
    aqInRing: boolean;
    aqRingAir: boolean;
    aqRingFill: number;
    aqTank: number;
  }
  interface GameMob {
    aim: number;
    bigT: number;
    fired: boolean;
    plugArrow: Phaser.GameObjects.Graphics;
    stunStars: Phaser.GameObjects.Graphics;
    pour: number;
    toss: number;
    tossT: number;
  }
}
