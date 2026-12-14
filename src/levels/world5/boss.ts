// World 5 boss: the Blind Guardian.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown } from '../shared/combat';
import type { GameMob } from '../../engine/game';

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
  const A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120;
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

declare module '../../engine/game' {
  interface Game {
    roarG: Phaser.GameObjects.Graphics;
  }
}
