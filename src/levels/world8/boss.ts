// World 8 boss: the Mega-Robot.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { cyOff } from './mechanics';

const CY_RED = 0xff4a4a;

// Attacks in turn: a laser gaze that runs along the floor (jump over it), a rocket fist that flies in an arc and comes
// back, two or three drones. After each attack the battery on its back opens (yellow, bolt): only then does it take
// hits. Half health: red visor, the laser and the fist come in pairs.

const MEGA_F = { calm: 0, calm2: 1, laser: 2, fist: 3, open: 4 };
const MEGA_K = 0.8;   // drawn 20% smaller than baked: at full size his head was under the HUD
EXT_ENTS.mega = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w8_mega', 0).setScale(CS * MEGA_K).setDepth(8);
  k.setOrigin(195 / 350, 690 / 700); k.body.setSize(199, 655).setOffset(90, 35); k.anims.stop(); k.setFlipX(true);
  bossBase(sc, k, { kind: 'mega', name: tr('МЕГА-РОБОТ'), intro: tr('Мега-Робот!'), hp: 24, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => megaUpdate(sc, k, dt, time);
  k.bossKill = () => { megaClear(sc, k); bossDown(sc, k, tr('Мега-Робот вимкнувся!')); };
  k.bossReset = () => { megaClear(sc, k); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); };
};
function megaClear(sc: LvScene, k: GameMob) { if (sc.megaG) sc.megaG.clear(); if (k.fist) { sc.tweens.killTweensOf(k.fist); k.fist.destroy(); k.fist = null; } }
const megaFrame = (k: GameMob, f: number) => k.setFrame(k.ph2 && f !== MEGA_F.open ? ({ 0: 5, 1: 5, 2: 6, 3: 7 } as Record<number, number>)[f] : f);
function megaUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 140, x1 = A.x1 * TILE - 140, gy = 9 * TILE, face = k.flipX ? -1 : 1;
  if (!sc.megaG) sc.megaG = sc.add.graphics().setDepth(14);
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; updateShots(sc, dt);
  // the battery is shut: hits only clang (no damage) until it opens after an attack
  if (k.state !== 'open') k.graceUntil = time + 60;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1400; k.cyc = 0; k.pair = 0; }
  if (k.state === 'walk') {
    const d = p.x - k.x; if (Math.abs(d) > 30) k.setFlipX(d < 0);
    k.setVelocityX(Phaser.Math.Clamp(Math.sign(d) * (k.ph2 ? 110 : 75) * (Math.abs(d) > 260 || k.t <= 0 ? 1 : 0), (x0 - k.x) * 3, (x1 - k.x) * 3));
    megaFrame(k, Math.floor(time / 300) % 2 ? MEGA_F.calm2 : MEGA_F.calm);
    const cm = sc.cameras.main, seen = k.x > cm.scrollX + 120 && k.x < cm.scrollX + sc.scale.width - 120;   // attack only when on screen (phones are narrower than the arena)
    if (k.t <= 0 && seen) {
      k.setVelocityX(0); const a = k.cyc++ % 3;
      if (a === 0) { k.state = 'laser'; k.t = 2100; k.lx = null; SFX.tone(400, 1200, 0.5, 'sawtooth', 0.04); }
      else if (a === 1) megaFistGo(sc, k);
      else { k.state = 'call'; k.t = 1500; SFX.play('ready'); for (let i = 0; i < (k.ph2 ? 3 : 2); i++) { const m = sc.spawnMob('cydrone', k.x + (i - 1) * 140, 4 * TILE); sc.graceMob(m, 500); } }
    }
  } else if (k.state === 'laser') {
    // visor glows (0.5 s), then the beam hits the floor in front and runs along it away from the boss
    k.setVelocityX(0); megaFrame(k, MEGA_F.laser); const g = sc.megaG; g.clear();
    const vx = k.x + face * cyOff(110 * 1.1 * MEGA_K), vy = k.y + cyOff(-1103 * 1.1 * MEGA_K), el = 2100 - k.t;
    if (el > 500) {
      const run = (el - 500) / 1600, hx = k.x + face * (90 + run * 760);
      g.lineStyle(26, CY_RED, 0.3); g.beginPath(); g.moveTo(vx, vy); g.lineTo(hx, gy - 6); g.strokePath();
      g.lineStyle(12, CY_RED, 1); g.beginPath(); g.moveTo(vx, vy); g.lineTo(hx, gy - 6); g.strokePath();
      g.lineStyle(4, 0xffffff, 1); g.beginPath(); g.moveTo(vx, vy); g.lineTo(hx, gy - 6); g.strokePath();
      g.fillStyle(0xffb02a, 0.8); g.fillCircle(hx, gy - 6, 16 + Math.sin(time / 30) * 4);
      if (Math.abs(p.x - hx) < 28 && p.body.bottom > gy - 14) sc.hurt(face);
    } else { g.fillStyle(CY_RED, 0.25 + 0.2 * Math.sin(time / 40)); g.fillCircle(vx, vy, 26); }
    if (k.t <= 0) { g.clear(); megaAfter(sc, k, 'laser'); }
  } else if (k.state === 'fist') { k.setVelocityX(0); megaFrame(k, MEGA_F.fist);
    if (k.fist && Math.abs(p.x - k.fist.x) < 50 && Math.abs(p.y - 50 - k.fist.y) < 50) sc.hurt(p.x < k.fist.x ? -1 : 1);
    if (k.t <= 0) { megaClear(sc, k); megaAfter(sc, k, 'fist'); }
  } else if (k.state === 'call') { k.setVelocityX(0); megaFrame(k, MEGA_F.calm); if (k.t <= 0) megaAfter(sc, k, 'call'); }
  else if (k.state === 'open') { k.setVelocityX(0); k.setFrame(MEGA_F.open); if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 900 : 1300; } }
  if (k.state !== 'open') k.graceUntil = time + 60;
}
// phase 2: laser and fist come in pairs (the second one right after the first, then the battery opens)
function megaAfter(sc: LvScene, k: GameMob, what: string) {
  if (k.ph2 && what !== 'call' && !k.pair) { k.pair = 1; if (what === 'laser') megaFistGo(sc, k); else { k.state = 'laser'; k.t = 2100; } return; }
  k.pair = 0; k.state = 'open'; k.t = k.ph2 ? 1700 : 2300; SFX.play('check');
}
function megaFistGo(sc: LvScene, k: GameMob) {
  const p = sc.player, face = p.x < k.x ? -1 : 1; k.setFlipX(face < 0); k.state = 'fist'; k.t = 2000; SFX.play('swing');
  const sx = k.x + face * cyOff(176 * 1.1 * MEGA_K), sy = k.y + cyOff(-830 * 1.1 * MEGA_K), tx = Phaser.Math.Clamp(p.x, sc.L.arena!.x0 * TILE + 60, sc.L.arena!.x1 * TILE - 60), ty = 9 * TILE - 50;
  const f = k.fist = sc.add.sprite(sx, sy, 'w8_fist', 0).setOrigin(150 / 230, 0.5).setScale(CS).setDepth(13).setFlipX(face < 0);
  const o = { u: 0 }, arc = (u: number, ax: number, ay: number, bx: number, by: number) => [ax + (bx - ax) * u, ay + (by - ay) * u - Math.sin(u * Math.PI) * 170];
  sc.tweens.add({ targets: o, u: 1, duration: 900, ease: 'Sine.inOut', onUpdate: () => { const [x, y] = arc(o.u, sx, sy, tx, ty); f.setPosition(x, y).setFrame(Math.floor(sc.time.now / 60) % 2); },
    onComplete: () => { if (!f.active) return; f.setFlipX(face > 0); const o2 = { u: 0 }; sc.tweens.add({ targets: o2, u: 1, duration: 900, ease: 'Sine.inOut', onUpdate: () => { const [x, y] = arc(o2.u, tx, ty, k.x + face * cyOff(176 * 1.1 * MEGA_K), sy); f.setPosition(x, y); } }); } });
}

declare module '../../engine/game' {
  interface Game {
    megaG: Phaser.GameObjects.Graphics;
  }
  interface GameMob {
    lx: null;
  }
}
