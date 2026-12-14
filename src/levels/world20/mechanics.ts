// World 20 mechanics: the water gun, showers, slide rides with valves, the wave pool and the foam party.
import { CS, JUMP, RUN, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvInput, LvMap, LvScene } from '../shared/types';
import type { GameMob } from '../../engine/game';
import { isSolid } from '../shared/tiles';
import { clearShots, updateShots } from '../shared/combat';

MODE_KEYS.push('aqTank', 'aqRingFill', 'aqGun', 'aqJets', 'aqPushes', 'aqFxG', 'aqFired', 'aqShowers', 'aqRides', 'aqRide', 'aqChuteG', 'aqPools', 'aqWaterG',
  'aqRing', 'aqInRing', 'aqRingAir', 'aqFoams', 'aqFoamGrp', 'aqCannons', 'aqMachs');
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

// ---------- the wave pool ----------
// pools: { x0, x1 (tiles), base (row of calm water), amp, len (px), speed (waves a second), deadly }
export function aqSurf(P: AqPool, x: number, time: number) { return P.base - P.amp * Math.sin((x / P.len - time / 1000 * P.speed) * Math.PI * 2); }
export function aqPoolAt(sc: LvScene, x: number) { for (const P of sc.aqPools || []) if (!P.deadly && x > P.x0 + 6 && x < P.x1 - 6) return P; return null; }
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

type AqPt = { x: number; y: number };
type AqJet = { x: number; px: number; y: number; d: number; dist: number; top: number; bot: number; dead?: boolean };
type AqRideDef = { pts: AqPt[]; forks: AqFork[] };
type AqPool = { x0: number; x1: number; base: number; amp: number; amp0: number; len: number; speed: number; deadly?: boolean };
type AqFoam = { x: number; y: number; im: Phaser.GameObjects.Sprite; z: FoamZone; v: number; k: number; grow: number; blob: boolean };
// adding the zone to the static group gives it a static body
type FoamZone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.StaticBody; f: AqFoam };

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
}
