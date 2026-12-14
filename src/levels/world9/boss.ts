// World 9 boss: the Star Kraken.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { spOff } from './mechanics';

const SP_PINK = 0xff6fb0;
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

declare module '../../engine/game' {
  interface Game {
    krFx: (Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite)[];
    krG: Phaser.GameObjects.Graphics;
  }
}
