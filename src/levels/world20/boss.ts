// World 20 boss: the Bully Shark.
import { SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import type { GameMob } from '../../engine/game';
import { bossBase, bossDown, clearShots, shoot } from '../shared/combat';
import { aqPoolAt, aqSurf } from './mechanics';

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

declare module '../../engine/game' {
  interface GameMob {
    bigT: number;
    fired: boolean;
    plugArrow: Phaser.GameObjects.Graphics;
    stunStars: Phaser.GameObjects.Graphics;
  }
}
