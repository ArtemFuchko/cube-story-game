// World 14 boss: Black Hat on the steam engine.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvInput, LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { WS_CAB, WS_LOCO_S, WS_ROOF, wsCrates, wsRopeDraw, wsRopeUpdate, wsThrowLasso, wsTrainUpdate } from './mechanics';

// ---------- 70: Black Hat on the steam engine (boss) ----------
// He stands on the cab roof (swords bounce off) and throws barrels that roll along the roof; when angry he throws coal too.
// Lasso him (⚔ from the roof): he falls onto the roof, dizzy, and takes hits; then he jumps back to the cab.
const WS_BH_F = { stand: 0, throw: 1, dizzy: 2 };
EXT_ENTS.wsBoss = (sc, x, y) => {
  // cab of the engine: its left edge is WS_CAB; the sprite origin is the middle of the rails
  const lx = WS_CAB * TILE + 420 * WS_LOCO_S;
  sc.loco = sc.add.sprite(lx, (WS_ROOF - 1) * TILE + 292 * WS_LOCO_S, 'w14_loco', 0).setOrigin(0.5, 680 / 710).setScale(WS_LOCO_S).setDepth(1);
  const k = sc.mobs.create(x, y - 2, 'w14_boss', 0).setScale(CS * 0.85).setDepth(8);
  k.setOrigin(210 / 450, 430 / 460); k.body.setSize(100, 200).setOffset(160, 230); k.anims.stop(); k.setFlipX(true);
  bossBase(sc, k, { kind: 'blackhat', name: tr('ЧОРНИЙ КАПЕЛЮХ'), intro: tr('Чорний Капелюх!'), hp: 12, noPillars: true, anim: null });
  k.perchX = x; k.perchY = y - 2;
  k.bossUpdate = (dt: number, time: number) => wsBhUpdate(sc, k, dt, time);
  k.bossKill = () => { wsBhClear(sc); bossDown(sc, k, tr('Чорного Капелюха переможено!')); sc.time.delayedCall(1800, () => { if (!sc.won) sc.endX = sc.player.x; }); };
  k.bossReset = () => { wsBhClear(sc); clearShots(sc); sc.tweens.killTweensOf(k); k.state = 'sleep'; k.ph2 = false; k.harmless = false; k.body.setAllowGravity(true); k.setPosition(k.perchX, k.perchY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); k.setAngle(0); };
};
function wsBhClear(sc: LvScene) { for (const o of sc.kegs || []) o.im.destroy(); sc.kegs = []; for (const o of sc.bhFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.bhFx = []; }
// a barrel: flies out of his hand in an arc, lands on the roof and rolls toward the end of the wsWagon
function wsKeg(sc: LvScene, k: GameMob) {
  const im = sc.add.image(k.x - 30, k.y - 200, 'w14_keg').setScale(CS * 0.9).setDepth(9);
  (sc.kegs = sc.kegs || []).push({ im, vx: -(k.ph2 ? 330 : 260), vy: -300, roll: false });
}
function wsKegs(sc: LvScene, dt: number) {
  const p = sc.player, s = dt / 1000, top = WS_ROOF * TILE - 24, x0 = sc.L.arena!.x0 * TILE;
  for (const K of sc.kegs || []) {
    K.vy += 1400 * s; K.im.x += K.vx * s; K.im.y += K.vy * s; K.im.angle += K.vx * s * 2;
    if (K.im.y >= top) { K.im.y = top; K.vy = K.roll ? 0 : -160; if (!K.roll) SFX.noise(0.1, 0.06, 500); K.roll = true; }
    if (Math.abs(p.x - K.im.x) < 36 && p.body.bottom > K.im.y - 26 && p.body.y < K.im.y + 24) sc.hurt(K.vx > 0 ? 1 : -1);
    if (K.im.x < x0 - 40) { sc.puff(K.im.x, top + 24); K.im.destroy(); K.dead = true; }
  }
  sc.kegs = (sc.kegs || []).filter(K => !K.dead);
}
function wsBhUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  k.t -= dt;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'perch'; k.t = 1200; }
  if (k.state === 'perch') {
    k.graceUntil = time + 60; k.harmless = false; k.setVelocityX(0); k.setFlipX(true);
    if (k.t <= 0) { k.state = 'throw'; k.t = 320; k.setFrame(WS_BH_F.throw); }
    else k.setFrame(WS_BH_F.stand);
  } else if (k.state === 'throw') {
    k.graceUntil = time + 60;
    if (k.t <= 0) {
      wsKeg(sc, k); SFX.tone(400, 200, 0.12, 'square', 0.05);
      if (k.ph2) for (const vx of [-260, -380]) shoot(sc, k.x - 30, k.y - 200, vx, -420, { key: 'w14_coal', scale: CS * 0.8, g: 900, life: 3000, hit: 22 });
      k.state = 'perch'; k.t = k.ph2 ? 1500 : 1900;
    }
  } else if (k.state === 'dizzy') {
    k.setFrame(WS_BH_F.dizzy); k.setVelocityX(0);
    if (k.t <= 0) {   // jumps back to the cab
      k.state = 'back'; k.harmless = true; k.body.setAllowGravity(false); k.setVelocity(0, 0); k.setFrame(WS_BH_F.stand);
      sc.tweens.add({ targets: k, x: k.perchX, duration: 650, ease: 'Sine.inOut' });
      sc.tweens.add({ targets: k, y: k.perchY - 120, duration: 325, yoyo: true, ease: 'Quad.out', onComplete: () => { if (!k.alive) return; k.y = k.perchY; k.body.reset(k.x, k.y); k.body.setAllowGravity(true); k.harmless = false; k.state = 'perch'; k.t = 1400; } });
    }
  }
  wsKegs(sc, dt); updateShots(sc, dt);
}
// the lasso pulls him off the cab: he lands on the roof in front of it, dizzy
function wsBhYank(sc: LvScene, k: GameMob) {
  k.state = 'yank'; k.harmless = true; k.graceUntil = 0; k.body.setAllowGravity(false); k.setVelocity(0, 0); sc.tweens.killTweensOf(k);
  const tx = Math.min((WS_CAB - 1) * TILE, Math.max(sc.player.x + 90, k.x - 200)), ty = WS_ROOF * TILE - 2;
  sc.tweens.add({ targets: k, x: tx, duration: 420, ease: 'Quad.in' });
  sc.tweens.add({ targets: k, y: ty - 80, duration: 200, ease: 'Quad.out', yoyo: false, onComplete: () => sc.tweens.add({ targets: k, y: ty, duration: 220, ease: 'Quad.in', onComplete: () => {
    if (!k.alive) return; k.body.reset(k.x, k.y); k.body.setAllowGravity(true); sc.cameras.main.shake(200, 0.008); SFX.noise(0.2, 0.12, 400); sc.puff(k.x, ty);
    k.state = 'dizzy'; k.t = k.ph2 ? 2600 : 3200; k.harmless = true;
  } }) });
}
MODES.wsBossTrain = {
  create(sc) { MODES.wsTrain.create!(sc); },
  attack(sc) { return !!sc.rope; },
  move(sc, c) {
    const k = sc.king, p = sc.player;
    if (c.attack && !sc.attackHeld && p.attacking <= 0 && !sc.rope && sc.lassoCd <= 0 && k && k.alive && sc.bossOn && (k.state === 'perch' || k.state === 'throw') && Math.abs(k.x - p.x) < 900 && p.facing > 0) {
      wsThrowLasso(sc, { t: null, x: k.x, y: k.y - 120, kind: 'boss' }); sc.rope!.boss = k; return true;
    }
    return (MODES.wsLasso.move as (sc: LvScene, c: LvInput) => boolean)(sc, c);
  },
  update(sc, dt, time) {
    wsTrainUpdate(sc, dt, time); sc.lassoCd = Math.max(0, (sc.lassoCd || 0) - dt);
    const R = sc.rope, k = sc.king!;
    if (R && R.boss) { R.tgt.x = k.x; R.tgt.y = k.y - 120; if (R.t < 180) { R.t += dt; wsRopeDraw(sc, Math.min(1, R.t / 180)); if (R.t >= 180) { R.hold = 300; SFX.play('check'); if (k.alive && (k.state === 'perch' || k.state === 'throw')) wsBhYank(sc, k); } } else { R.hold -= dt; wsRopeDraw(sc, 1); if (R.hold <= 0) { R.g.destroy(); sc.rope = null; sc.lassoCd = 1200; } } }
    else wsRopeUpdate(sc, dt);
    wsCrates(sc, dt);
    if (!sc.bossOn) updateShots(sc, dt);
    if (sc.loco) sc.loco.setFrame(Math.floor(time / 140) % 2);
  },
  respawn(sc) { clearShots(sc); if (sc.rope) { sc.rope.g.destroy(); sc.rope = null; } wsBhClear(sc); },
};

declare module '../../engine/game' {
  interface Game {
    bhFx: Phaser.GameObjects.GameObject[];
    kegs: { im: Phaser.GameObjects.Image; vx: number; vy: number; roll: boolean; dead?: boolean }[];
    loco: Phaser.GameObjects.Sprite;
  }
}
