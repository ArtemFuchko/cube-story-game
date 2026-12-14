// World 12 boss: the Plush Bear on his toy chest.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown } from '../shared/combat';
import type { GameMob } from '../../engine/game';

// he sits on a tall toy chest and throws pillows (a shadow grows where each lands). After a volley he gets tired and his
// belly seam opens: build a brick step, climb the chest and hit the seam. Stuffing flies out at each hit
const BE_F = { idle: 0, idle2: 1, throw: 2, ripped: 3 };
const BEAR_S = CS * 0.72;
EXT_ENTS.tbear = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w12_bear', 0).setScale(BEAR_S).setDepth(6).setOrigin(0.5, 630 / 650);
  k.body.setAllowGravity(false); k.body.setSize(90, 143).setOffset(230, 372); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'tbear', name: tr('ПЛЮШЕВИЙ ВЕДМІДЬ'), intro: tr('Плюшевий Ведмідь!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => bearUpdate(sc, k, dt, time);
  k.bossKill = () => { bearClear(sc); for (let i = 0; i < 8; i++) bearFluff(sc, k); bossDown(sc, k, tr('Ведмедя переможено!')); };
  k.bossReset = () => { bearClear(sc); k.state = 'sleep'; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setFrame(0); };
};
const beFx = <T extends Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image>(sc: LvScene, o: T) => { (sc.beFx = sc.beFx || []).push(o); return o; };
function bearClear(sc: LvScene) { for (const o of sc.beFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.beFx = []; }
const bearBase = (k: GameMob) => (k.hp > 6 ? 0 : k.hp > 3 ? 4 : 8);
function bearFluff(sc: LvScene, k: GameMob) {
  const f = sc.add.image(k.x, k.y - 40, 'w12_fluff', Phaser.Math.Between(0, 1)).setScale(CS * 0.35).setDepth(15);
  sc.tweens.add({ targets: f, x: f.x + Phaser.Math.Between(-160, 160), y: f.y - Phaser.Math.Between(40, 140), alpha: 0, angle: Phaser.Math.Between(-90, 90), duration: 900, onComplete: () => f.destroy() });
}
function bearUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const fast = k.hp <= 4 ? 0.75 : 1; k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1200; k.cyc = 0; }
  if (k.lastHp !== undefined && k.hp < k.lastHp) { for (let i = 0; i < 3; i++) bearFluff(sc, k); }
  k.lastHp = k.hp;
  const base = bearBase(k);
  if (k.state === 'idle') {
    k.setFrame(base + (Math.floor(time / 450) % 2 ? BE_F.idle2 : BE_F.idle));
    if (k.t <= 0) { k.state = 'throw'; k.t = 2000 * fast; k.setFrame(base + BE_F.throw); bearPillows(sc, k); k.cyc++; }
  } else if (k.state === 'throw') {
    k.setFrame(base + BE_F.throw);
    if (k.t <= 0) { if (k.cyc % 2 === 0) { k.state = 'tired'; k.t = 3200; SFX.play('check'); } else { k.state = 'idle'; k.t = 700 * fast; } }
  } else if (k.state === 'tired') {
    k.setFrame(base + BE_F.ripped);
    if (time % 400 < dt) bearFluff(sc, k);
    if (k.t <= 0) { k.state = 'idle'; k.t = 900 * fast; }
  }
  if (k.state !== 'tired') k.graceUntil = time + 60;
}
// pillows fall: the first one over the hero, the rest at random spots in the arena; a shadow grows first
function bearPillows(sc: LvScene, k: GameMob) {
  SFX.tone(260, 160, 0.3, 'sine', 0.06);
  const A = sc.L.arena!, n = k.hp <= 4 ? 4 : 3, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, (A.x1 - 9) * TILE));
  xs.forEach((x, i) => {
    const gy = sc.groundBelow(x, 0), sh = beFx(sc, sc.add.rectangle(x, gy - 6, 40, 12, 0x2a1a3a, 0.45).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.4, alpha: 0.85, duration: 950, delay: i * 200 });
    sc.time.delayedCall(950 + i * 200, () => {
      if (!sh.active) return;
      const pl = beFx(sc, sc.add.image(x, -60, 'w12_pillow').setScale(CS * 0.6).setDepth(13).setAngle(Phaser.Math.Between(-20, 20)));
      sc.tweens.add({ targets: pl, y: gy - 30, duration: 380, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.18, 0.08, 500); sc.puff(x, gy); sh.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 50 && p.body.bottom > gy - 130 && p.body.bottom < gy + 10) sc.hurt(p.x < x ? -1 : 1);
        sc.tweens.add({ targets: pl, alpha: 0, scaleY: CS * 0.4, duration: 300, onComplete: () => pl.destroy() });
      } });
    });
  });
}

declare module '../../engine/game' {
  interface Game {
    beFx: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image)[];
  }
}
