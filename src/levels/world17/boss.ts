// World 17 boss: Night Nightmare.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { setSwap, shotSprite, frameT, nmFx } from './mechanics';

const NM_SCALE = CS * 0.9, NM_F = { idle: 0, idle2: 1, throw: 2, sneeze: 3, sneezeL: 4 };
EXT_ENTS.nmare = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 10, 'w17_boss', 0).setScale(NM_SCALE).setOrigin(300 / 620, 540 / 560).setDepth(8);
  k.body.setAllowGravity(false); k.body.setSize(200, 230).setOffset(200, 290); k.anims.stop(); k.harmless = true; k.noCollide = true; k.setFlipX(true);
  bossBase(sc, k, { kind: 'nmare', name: tr('НІЧНИЙ КОШМАР'), intro: tr('Нічний Кошмар!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => nmUpdate(sc, k, dt, time);
  k.bossKill = () => { nmClear(sc); bossDown(sc, k, tr('Кошмар розвіявся!')); };
  k.bossReset = () => { nmClear(sc); k.state = 'sleep'; k.cyc = 0; k.setAlpha(1).setVisible(true); k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
};
function nmClear(sc: LvScene) {
  for (const o of sc.nmFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.nmFx = []; clearShots(sc);
  const cam = sc.cameras.main; sc.tweens.killTweensOf(cam); cam.setRotation(0); sc.nmSlide = 0;
  if (sc.swParts) setSwap(sc, 'd', true);
}
function nmThrow(sc: LvScene, k: GameMob, n: number, gap: number) {
  for (let i = 0; i < n; i++) sc.time.delayedCall(i * gap, () => {
    if (!k.alive || !sc.bossOn) return;
    const p = sc.player, T = 1.05, g = 900, x0 = k.x - 60 * (k.flipX ? 1 : -1), y0 = k.y - 230, tx = p.x + Phaser.Math.Between(-40, 40);
    shotSprite(sc, 'w17_alarm', x0, y0, (tx - x0) / T, ((p.y - 30 - y0) - 0.5 * g * T * T) / T, { scale: CS * 0.45, g, hit: 24, life: 2600 });
    SFX.tone(1600, 1200, 0.08, 'square', 0.03);
  });
}
function nmUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 90, x1 = A.x1 * TILE - 90, bob = Math.sin(time / 420) * 12, cam = sc.cameras.main;
  k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'float'; k.t = 1500; k.cyc = 0; }
  if (k.state !== 'sneeze') k.graceUntil = time + 60;
  if (sc.nmSlide) p.x = Phaser.Math.Clamp(p.x + sc.nmSlide * dt / 1000, A.x0 * TILE + 20, A.x1 * TILE - 20);
  if (sc.swParts) for (const q of sc.swParts) if (q.set !== sc.swState) q.img.setFrame(frameT(time, 300, 2, 1));
  const face = () => k.setFlipX(p.x < k.x);
  if (k.state === 'float') {
    const tx = Phaser.Math.Clamp(p.x + (p.x < k.x ? 230 : -230), x0, x1);
    k.setVelocity((tx - k.x) * 0.9, (k.homeY + bob - k.y) * 3); face(); k.setFrame(frameT(time, 420, 2));
    if (Math.abs(p.x - k.x) < 60 && p.y > k.y - 200) sc.hurt(p.x < k.x ? -1 : 1);
    const seen = k.x > cam.scrollX + 120 && k.x < cam.scrollX + sc.scale.width - 120;
    if (k.t <= 0 && seen) {
      k.setVelocity(0, 0); const a = k.cyc++ % 3;
      if (a === 0) { k.state = 'throw'; k.t = 1500; nmThrow(sc, k, 3, 330); }
      else if (a === 1) {
        k.state = 'tilt'; k.t = 3400; k.dir = p.x < (x0 + x1) / 2 ? -1 : 1;
        const ar = nmFx(sc, sc.add.sprite(k.x, k.y - 330, 'w17_turn', 0).setScale(CS * 1.2).setFlipX(k.dir < 0).setDepth(16));
        sc.tweens.add({ targets: ar, alpha: 0.4, yoyo: true, repeat: 4, duration: 110 });
        sc.time.delayedCall(1100, () => {
          if (!ar.active) return; ar.destroy(); if (k.state !== 'tilt') return;
          SFX.tone(220, 140, 0.5, 'sawtooth', 0.05); sc.nmSlide = k.dir * 170;
          sc.tweens.add({ targets: cam, rotation: k.dir * 0.13, duration: 400, ease: 'Sine.out', yoyo: true, hold: 1500, onComplete: () => { sc.nmSlide = 0; } });
          nmThrow(sc, k, 1, 0);
        });
      } else {
        k.state = 'hide'; k.t = 3600; SFX.tone(300, 120, 0.4, 'sine', 0.05);
        sc.tweens.add({ targets: k, alpha: 0, duration: 300 });
        const vx0 = Math.max(x0, cam.scrollX + 140), vx1 = Math.min(x1, cam.scrollX + sc.scale.width - 140), wx = p.x - vx0 < vx1 - p.x ? vx1 : vx0, pk = sc.nmPeek = nmFx(sc, sc.add.sprite(wx, 9 * TILE, 'w17_peek', 0).setOrigin(0.5, 980 / 1000).setScale(CS * 0.85).setDepth(4).setAlpha(0));
        sc.tweens.add({ targets: pk, alpha: 1, duration: 300 });
        sc.time.delayedCall(900, () => { if (k.state === 'hide' && sc.bossOn) { const b = sc.spawnMob('dblot', wx, 9 * TILE); sc.summoned.push(b); setSwap(sc, sc.swState === 'd' ? 'r' : 'd'); } });
        sc.time.delayedCall(2300, () => { if (k.state === 'hide' && sc.bossOn) setSwap(sc, sc.swState === 'd' ? 'r' : 'd'); });
      }
    }
  } else if (k.state === 'throw') {
    k.setVelocity(0, (k.homeY + bob - k.y) * 3); face(); k.setFrame(NM_F.throw);
    if (k.t <= 0) { k.state = 'float'; k.t = 1400; }
  } else if (k.state === 'tilt') {
    k.setVelocity(0, (k.homeY + bob - k.y) * 3); face(); k.setFrame(frameT(time, 300, 2));
    if (k.t <= 0) { k.state = 'float'; k.t = 1200; }
  } else if (k.state === 'hide') {
    k.setVelocity(0, 0); if (sc.nmPeek) sc.nmPeek.setFrame(frameT(time, 500, 2));
    if (k.t <= 0) {
      const pk = sc.nmPeek; sc.nmPeek = null; k.state = 'float'; k.t = 1600;
      if (pk) { k.setPosition(pk.x, k.homeY); sc.tweens.add({ targets: pk, alpha: 0, duration: 300, onComplete: () => pk.destroy() }); }
      sc.tweens.add({ targets: k, alpha: 1, duration: 300 }); sc.puff(k.x, k.y - 100);
    }
  } else if (k.state === 'sneeze') {
    // the facing-left sneeze is its own frame, so the «АПЧХИ!» in the art is never mirrored
    k.setVelocity(0, (k.homeY + 20 - k.y) * 3); k.setFlipX(false).setFrame(p.x < k.x ? NM_F.sneezeL : NM_F.sneeze);
    // one sneeze = one third of the bar, whatever hit him (a sword or a super move)
    if (k.hp < k.hpMark) {
      k.hp = Math.floor(k.hp / 3) * 3; if (k.hp >= k.hpMark) k.hp = k.hpMark - 3; sc.bossBar();
      if (k.hp <= 0) { sc.killBoss(k); return; }
      k.state = 'float'; k.t = 1300; k.graceUntil = time + 600;
    } else if (k.t <= 0) { k.state = 'float'; k.t = 1000; }
  }
}

declare module '../../engine/game' {
  interface Game {
    nmPeek: Phaser.GameObjects.Sprite | null;
    nmSlide: number;
  }
}
