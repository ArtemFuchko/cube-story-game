// World 19 boss: the Pumpkin King.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, shoot } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { ghostIn } from './mechanics';

const PK_S = CS * 0.85;
EXT_ENTS.pking = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w19_king', 0).setScale(PK_S).setOrigin(0.5, 710 / 730).setDepth(8);
  k.body.setSize(300, 300).setOffset(200, 405); k.anims.stop(); k.harmless = true;
  bossBase(sc, k, { kind: 'pking', name: tr('ГАРБУЗОВИЙ КОРОЛЬ'), intro: tr('Гарбузовий Король!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => pkingUpdate(sc, k, dt, time);
  k.bossKill = () => { pkingClear(sc); bossDown(sc, k, tr('Короля переможено!')); };
  k.bossReset = () => { pkingClear(sc); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.dizzy = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
};
function pkingClear(sc: LvScene) { for (const o of sc.hwFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.hwFx = []; }
function hwFx(sc: LvScene, o: Phaser.GameObjects.Sprite) { (sc.hwFx = sc.hwFx || []).push(o); return o; }
function pkingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, gy = 9 * TILE;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1600; k.cyc = 0; }
  // the candle: the ghost's head close to it blows it out
  const cx = k.x, cy = k.y - 360 * PK_S;
  if (!k.dizzy && sc.ghostOn && Math.abs(p.x - cx) < 70 && Math.abs(p.y - 60 - cy) < 90) {
    k.dizzy = 3600; k.dizzyHp = k.hp; k.state = 'dizzy'; k.setVelocity(0, 0); SFX.tone(800, 200, 0.4, 'sine', 0.06); sc.sparkle(cx, cy); ghostIn(sc);
  }
  if (k.dizzy > 0) {
    // three hits per blown candle, then he wakes up
    k.dizzy -= dt; if (k.hp <= k.dizzyHp - 3) k.dizzy = 0; k.setVelocityX(0); k.setFrame(3); k.x += Math.sin(time / 90) * 0.6;
    if (k.dizzy <= 0) { k.dizzy = 0; k.graceUntil = sc.time.now + 60; k.state = 'walk'; k.t = 1200; SFX.tone(300, 600, 0.3, 'sine', 0.05); }
    return;
  }
  k.graceUntil = sc.time.now + 60;
  const face = Math.sign(p.x - k.x) || -1;
  if (k.state === 'walk') {
    const tx = Phaser.Math.Clamp(p.x - face * 220, A.x0 * TILE + 140, A.x1 * TILE - 140);
    k.setVelocityX(Phaser.Math.Clamp((tx - k.x) * 1.2, -70, 70)); k.setFlipX(face > 0);
    k.setFrame(Math.floor(time / 450) % 2);
    if (k.t <= 0) {
      k.setVelocityX(0); const a = k.cyc++ % 3;
      if (a === 0 || a === 2) { k.state = 'throw'; k.t = 900; k.thrown = false; }
      else { k.state = 'vine'; k.t = k.ph2 ? 1700 : 1500; pkingVine(sc, k, p.x); if (k.ph2) pkingVine(sc, k, Phaser.Math.Clamp(p.x + face * 160, A.x0 * TILE + 40, A.x1 * TILE - 40), 300); }
      if (k.ph2 && a === 2 && sc.summoned.filter((m) => m.active && m.alive).length < 2) for (const d of [-1, 1]) { const m = sc.spawnMob('hbat', k.x + d * 120, gy - 5 * TILE); sc.summoned.push(m); }
    }
  } else if (k.state === 'throw') {
    k.setFrame(2); k.setVelocityX(0);
    if (!k.thrown && k.t < 500) {
      k.thrown = true; SFX.noise(0.15, 0.08, 500);
      const n = k.ph2 ? 2 : 1;
      for (let i = 0; i < n; i++) sc.time.delayedCall(i * 450, () => { if (!k.alive) return; shoot(sc, k.x + face * 90, gy - 22, face * (k.ph2 ? 240 : 200), 0, { key: 'w19_rollp', scale: CS * 0.8, life: 4000, hit: 24 }); sc.shots[sc.shots.length - 1].spin = true; });
    }
    if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 1300 : 1700; }
  } else if (k.state === 'vine') {
    k.setVelocityX(0); k.setFrame(Math.floor(time / 300) % 2);
    if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 1200 : 1600; }
  }
  // pumpkins stop at the arena walls
  for (const s of sc.shots || []) if (s.img.x < A.x0 * TILE + 10 || s.img.x > A.x1 * TILE - 10) s.life = 0;
}
// a sprout warns, then a vine whips up out of the floor
function pkingVine(sc: LvScene, k: GameMob, x: number, delay = 0) {
  const gy = 9 * TILE;
  sc.time.delayedCall(delay, () => {
    if (!k.alive) return;
    const w = hwFx(sc, sc.add.sprite(x, gy, 'w19_vwarn', 0).setOrigin(0.5, 180 / 200 * 1).setScale(CS).setDepth(7));
    sc.tweens.add({ targets: w, scaleY: CS * 1.2, yoyo: true, repeat: 3, duration: 110, onRepeat: () => w.setFrame(1) });
    sc.time.delayedCall(k.ph2 ? 700 : 900, () => {
      if (!w.active) return; w.destroy();
      const v = hwFx(sc, sc.add.sprite(x, gy + 200, 'w19_vine', 0).setOrigin(40 / 110, 350 / 360).setScale(CS).setDepth(13));
      SFX.noise(0.2, 0.1, 900); sc.cameras.main.shake(120, 0.004);
      sc.tweens.add({ targets: v, y: gy + 6, duration: 140, ease: 'Quad.out', onComplete: () => {
        const p = sc.player; if (Math.abs(p.x - x) < 40 && p.body.bottom > gy - 190) sc.hurt(p.x < x ? -1 : 1);
        v.setFrame(1); sc.tweens.add({ targets: v, y: gy + 220, delay: 450, duration: 260, onComplete: () => v.destroy() });
      } });
    });
  });
}

declare module '../../engine/game' {
  interface Game {
    hwFx: Phaser.GameObjects.Sprite[];
  }
  interface GameMob {
    dizzy: number;
    dizzyHp: number;
    thrown: boolean;
  }
}
