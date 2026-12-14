// World 15 boss: the Dragon-Wizard.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvEntSpec, LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { frSetSize, frSmash } from './mechanics';

type FrOrb = { img: Phaser.GameObjects.Sprite; kind: string; life: number; vx: number; vy: number; g: number; hops?: number };

// ---------- 75: Дракон-Чарівник (boss) ----------
// He never flies: he stands, casts orbs (violet bounces and hurts, pink makes the hero small for a while, cyan freezes him),
// teleports through rune circles and raises a cracked wall to hide behind. Two ways to open him up:
// drink the grow potion and smash his wall (he gets dizzy), or stand in the glowing trap circle and tap him: you trade places
// and the vines of the trap hold him. Half health: angry face, faster orbs, one more orb per cast.
const WZ_K = CS * 0.85, WZ_F = { idle: 0, idle2: 1, bounce: 2, shrink: 3, freeze: 4, angry: 5, angryCast: 6, tele: 7 };
EXT_ENTS.frtrap = (sc, x, y) => {
  const im = sc.add.sprite(x, y + 4, 'w15_circle', 0).setOrigin(0.5, 400 / 380).setScale(0.32).setDepth(2).setAlpha(0.35);
  sc.frTrap = { x, y, im, on: false };
};
EXT_ENTS.wizard = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w15_wiz', 0).setScale(WZ_K).setDepth(8);
  k.setOrigin(0.5, 556 / 570); k.body.setSize(130, 340).setOffset(210, 216); k.anims.stop(); k.harmless = true; k.setFlipX(true);
  bossBase(sc, k, { kind: 'wizard', name: tr('ДРАКОН-ЧАРІВНИК'), intro: tr('Дракон-Чарівник!'), hp: 12, noPillars: false, anim: null });
  k.swappable = true;
  k.onSwap = () => { k.homeY = y - 4; const tr0 = sc.frTrap; if (tr0 && tr0.on && Math.abs(k.x - tr0.x) < 50) wzOpen(sc, k, 'trapped'); };
  k.bossUpdate = (dt: number, time: number) => wzUpdate(sc, k, dt, time);
  k.bossKill = () => { wzClear(sc); bossDown(sc, k, tr('Чарівника переможено!')); };
  k.bossReset = () => { wzClear(sc); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.setAlpha(1).setAngle(0).clearTint(); k.setPosition(k.homeX, y - 4); k.setVelocity(0, 0); k.setFrame(0); };
};
function wzClear(sc: LvScene) {
  for (const o of sc.frOrbs || []) o.img.destroy(); sc.frOrbs = [];
  for (const w of sc.fwalls || []) if (!w.broken && w.boss) { w.broken = true; w.tiles.forEach(t => t.destroy()); }
  if (sc.frTrap) { sc.frTrap.on = false; sc.frTrap.im.setAlpha(0.35); }
  for (const v of sc.wzVines || []) v.destroy(); sc.wzVines = [];
}
const wzFace = (sc: LvScene, k: GameMob) => k.setFlipX(sc.player.x < k.x);
const wzIdleF = (k: GameMob, time: number) => k.ph2 ? WZ_F.angry : (Math.floor(time / 450) % 2 ? WZ_F.idle2 : WZ_F.idle);
function wzOpen(sc: LvScene, k: GameMob, why: string) {
  k.state = why; k.t = why === 'trapped' ? 3200 : 2800; SFX.play('check'); sc.cameras.main.shake(200, 0.008);
  if (why === 'trapped') { if (sc.frTrap) { sc.frTrap.on = false; sc.frTrap.im.setAlpha(0.35); }
    sc.wzVines = [-1, 1].map(d => sc.add.sprite(k.x + d * 40, k.y + 4, 'w15_vine', 2).setOrigin(110 / 380, 350 / 360).setScale(CS).setFlipX(d > 0).setDepth(9)); }
}
function wzUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; k.setVelocityX(0);
  const open = k.state === 'dizzy' || k.state === 'trapped';
  if (!open) k.graceUntil = time + 60;
  wzOrbs(sc, dt);
  if (sc.frTrap) sc.frTrap.im.setFrame(Math.floor(time / 200) % 2).setAlpha(sc.frTrap.on ? 0.75 + 0.25 * Math.sin(time / 120) : 0.35);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 900; k.cyc = 0; }
  if (k.state === 'idle') {
    wzFace(sc, k); k.setFrame(wzIdleF(k, time));
    if (k.t <= 0) {
      const a = ['orb', 'tele', 'wall', 'orb', 'tele', 'trap'][k.cyc++ % 6];
      if (a === 'orb') { k.state = 'orb'; k.n = k.ph2 ? 3 : 2; k.t = 500; }
      else if (a === 'tele') wzTele(sc, k);
      else if (a === 'wall') wzWall(sc, k);
      else { k.state = 'trap'; k.t = 6500; k.castT = 1600; if (sc.frTrap) sc.frTrap.on = true; SFX.tone(400, 900, 0.3, 'sine', 0.05); }
    }
  } else if (k.state === 'orb') {
    wzFace(sc, k);
    if (k.t <= 0) { if (k.n-- > 0) { wzCast(sc, k, ['bounce', 'shrink', 'freeze'][(k.orbI = (k.orbI || 0) + 1) % 3]); k.t = k.ph2 ? 650 : 850; } else { k.state = 'idle'; k.t = k.ph2 ? 800 : 1200; } }
    else if (k.t < 350) k.setFrame(wzIdleF(k, time));
  } else if (k.state === 'wall' || k.state === 'trap') {
    // hiding behind the wall or waiting at the trap: slow bouncing orbs over the top
    wzFace(sc, k); k.castT -= dt;
    if (k.castT <= 0) { wzCast(sc, k, 'bounce', true); k.castT = k.ph2 ? 1300 : 1800; }
    else if (k.castT < 1200) k.setFrame(wzIdleF(k, time));
    if (k.t <= 0) { if (k.state === 'trap' && sc.frTrap) sc.frTrap.on = false; for (const w of sc.fwalls || []) if (w.boss && !w.broken) frSmash(sc, w); k.state = 'idle'; k.t = 900; }
  } else if (open) {
    k.setFrame(k.state === 'dizzy' ? WZ_F.idle : WZ_F.idle2); k.setAngle(k.state === 'dizzy' ? Math.sin(time / 90) * 6 : 0);
    if (Math.floor(time / 120) % 2) sc.sparkle(k.x + Phaser.Math.Between(-30, 30), k.y - 250 + Phaser.Math.Between(-10, 10));
    if (k.t <= 0) { k.setAngle(0); for (const v of sc.wzVines || []) v.destroy(); sc.wzVines = []; wzTele(sc, k); }
  }
  // the hint ring over the wizard shows only while the hero stands in the lit trap circle
  const tr0 = sc.frTrap; k.swappable = !!(tr0 && tr0.on && Math.abs(p.x - tr0.x) < 40) || k.state === 'idle' || k.state === 'orb';
}
function wzCast(sc: LvScene, k: GameMob, kind: string, lob?: boolean) {
  const p = sc.player, d = p.x < k.x ? -1 : 1, hx = k.x + d * 70, hy = k.y - 160;
  k.setFrame(k.ph2 ? WZ_F.angryCast : WZ_F[kind as keyof typeof WZ_F]); SFX.tone(600, 1200, 0.15, 'sine', 0.05);
  const key = { bounce: 'w15_orbb', shrink: 'w15_orbs', freeze: 'w15_orbf' }[kind as 'bounce' | 'shrink' | 'freeze'], img = sc.add.sprite(hx, hy, key, 0).setOrigin(90 / 140, 0.5).setScale(CS * 0.8).setDepth(15).setFlipX(d < 0);
  const sp = k.ph2 ? 340 : 270, dx = p.x - hx, dy = (p.y - 50) - hy, dd = Math.hypot(dx, dy) || 1;
  const o = kind === 'bounce' ? { vx: d * (lob ? 220 : 260), vy: lob ? -620 : -200, g: 1300, hops: 3 } : { vx: dx / dd * sp, vy: dy / dd * sp, g: 0 };
  (sc.frOrbs = sc.frOrbs || []).push({ img, kind, life: 4500, ...o });
}
function wzOrbs(sc: LvScene, dt: number) {
  const p = sc.player, gy = 9 * TILE;
  for (const o of sc.frOrbs || []) {
    o.life -= dt; o.vy += o.g * dt / 1000; o.img.x += o.vx * dt / 1000; o.img.y += o.vy * dt / 1000; o.img.setFrame(Math.floor(sc.time.now / 120) % 2);
    if (o.kind === 'bounce' && o.img.y > gy - 16 && o.vy > 0) { o.img.y = gy - 16; o.vy = -520; if (--o.hops! < 0) o.life = 0; SFX.tone(300, 500, 0.05, 'sine', 0.03); }
    for (const w of sc.fwalls || []) if (!w.broken && Math.abs(o.img.x - w.x) < 30 && o.img.y > w.top) { o.vx = -o.vx; o.img.x += o.vx * 0.05; }
    if (o.kind !== 'bounce' && o.img.y > gy - 10) o.life = 0;
    const hh = 190 * p.scaleY * 0.5;
    if (o.life > 0 && Math.abs(o.img.x - p.x) < 34 && Math.abs(o.img.y - (p.y - hh)) < hh + 16 && p.inv <= 0) {
      o.life = 0; sc.sparkle(o.img.x, o.img.y);
      if (o.kind === 'bounce') sc.hurt(o.vx > 0 ? 1 : -1);
      else if (o.kind === 'shrink') { if (frSetSize(sc, 'small')) sc.sizeT = 5000; p.inv = 600; }
      else { sc.frozenT = 1200; p.inv = 600; SFX.tone(1800, 1200, 0.2, 'sine', 0.05); }
    }
    if (o.life <= 0 || o.img.x < -100) o.img.destroy();
  }
  sc.frOrbs = (sc.frOrbs || []).filter(o => o.life > 0 && o.img.active);
}
// teleport: he fades into a rune circle and comes out of another one on the far side of the hero
function wzTele(sc: LvScene, k: GameMob) {
  const p = sc.player, A = sc.L.arena!, lo = A.x0 * TILE + 120, hi = A.x1 * TILE - 120;
  let nx = p.x < (lo + hi) / 2 ? Phaser.Math.Between(p.x + 300, hi) : Phaser.Math.Between(lo, p.x - 300);
  nx = Phaser.Math.Clamp(nx, lo, hi); if (sc.frTrap && Math.abs(nx - sc.frTrap.x) < 60) nx += nx < sc.frTrap.x ? -80 : 80;
  k.state = 'tele'; k.t = 1100; k.setFrame(WZ_F.tele); SFX.tone(300, 900, 0.2, 'sine', 0.05);
  const c0 = sc.add.sprite(k.x, k.y + 4, 'w15_circle', 0).setOrigin(0.5, 400 / 380).setScale(0.32).setDepth(7), c1 = sc.add.sprite(nx, k.y + 4, 'w15_circle', 1).setOrigin(0.5, 400 / 380).setScale(0.32).setDepth(7).setAlpha(0);
  sc.tweens.add({ targets: k, alpha: 0, duration: 350 }); sc.tweens.add({ targets: c1, alpha: 1, duration: 350 });
  sc.time.delayedCall(550, () => { if (!k.active || !k.alive) return; k.setPosition(nx, k.y); sc.tweens.add({ targets: k, alpha: 1, duration: 300 }); });
  sc.time.delayedCall(1000, () => { c0.destroy(); c1.destroy(); if (k.active && k.alive && k.state === 'tele') { k.state = 'idle'; k.t = k.ph2 ? 500 : 800; } });
}
// the wall: three cracked tiles rise between him and the hero; smashing it (big hero only) makes him dizzy
function wzWall(sc: LvScene, k: GameMob) {
  const p = sc.player, d = p.x < k.x ? -1 : 1, col = Math.floor((k.x + d * 110) / TILE), x = col * TILE + TILE / 2, gy = 9 * TILE;
  if (Math.abs(p.x - x) < 70) { k.state = 'orb'; k.n = 2; k.t = 300; return; }
  k.state = 'wall'; k.t = 7000; k.castT = 900; SFX.noise(0.3, 0.1, 300); sc.cameras.main.shake(200, 0.006);
  EXT_ENTS.fwall(sc, x, gy, { h: 3 } as LvEntSpec); const w = sc.fwalls[sc.fwalls.length - 1]; w.boss = true;
  w.tiles.forEach((t, i) => { t.setAlpha(0); sc.tweens.add({ targets: t, alpha: 1, delay: i * 90, duration: 200 }); });
  w.onBreak = () => { if (k.alive && k.state === 'wall') wzOpen(sc, k, 'dizzy'); };
}

declare module '../../engine/game' {
  interface Game {
    frOrbs: FrOrb[];
    frTrap: { x: number; y: number; im: Phaser.GameObjects.Sprite; on: boolean; };
    wzVines: Phaser.GameObjects.Sprite[];
  }
  interface GameMob {
    castT: number;
    n: number;
    onSwap?: (px: number, py: number) => void;
    orbI: number;
  }
}
