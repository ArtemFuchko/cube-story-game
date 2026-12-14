// World 13 boss: the Cake Fortress.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, shoot } from '../shared/combat';
import type { GameMob } from '../../engine/game';

// boss effects: the cream waves roll by vx
type CakeFx = (Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite) & { vx?: number };
// baked art is drawn at cell scale 1.6 for sheet scale 0.8, so one studio unit is CAKE_SC * 0.8 px
const CAKE_SC = 0.58, CU = CAKE_SC * 0.8;
// tiers as [x0, x1, y0, y1] in studio units from the cake's bottom centre; candles as [x, y] of the candle foot
const CAKE_TIERS = [[-310, 310, -230, 0], [-225, 225, -400, -230], [-150, 150, -540, -400]];
const CAKE_CANDLES = [[-210, -404], [-110, -548], [110, -548], [210, -404]];
EXT_ENTS.cakeboss = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w13_fort', 0).setScale(CAKE_SC).setOrigin(0.5, 1100 / 1140).setDepth(6);
  k.body.setAllowGravity(false); k.body.setSize(20, 20).setOffset(365, 300); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'cake', name: tr('ТОРТ-ФОРТЕЦЯ'), intro: tr('Торт-фортеця!'), hp: 12, noPillars: true, anim: null });
  k.graceUntil = Infinity;   // the sword does nothing to the cake itself: only candle hits count
  sc.stickRects = []; sc.cakeZones = [];
  for (const [x0, x1, y0, y1] of CAKE_TIERS) {
    const r = { x: x + x0 * CU, y: y + y0 * CU, w: (x1 - x0) * CU, h: (y1 - y0) * CU };
    const z = sc.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h); sc.physics.add.existing(z, true); sc.solids.add(z);
    sc.cakeZones.push(z); sc.stickRects.push(r);
  }
  sc.candles = CAKE_CANDLES.map(([cx, cy], i) => ({ i, x: x + cx * CU, y: y + cy * CU, hp: 3, im: sc.add.sprite(x + cx * CU, y + cy * CU, 'w13_candle', 0).setOrigin(0.5, 380 / 420).setScale(CAKE_SC).setDepth(6.5) }));
  k.fireT = 1500; k.atkT = 3000; k.cyc = 0; k.hurtT = 0;
  k.bossUpdate = (dt: number, time: number) => cakeUpdate(sc, k, dt, time);
  k.bossKill = () => {
    cakeClear(sc); for (const c of sc.candles) sc.tweens.add({ targets: c.im, alpha: 0, y: c.im.y + 60, duration: 900 });
    for (const z of sc.cakeZones) sc.solids.remove(z, true, true); sc.cakeZones = []; sc.stickRects = [];
    k.setFrame(2); bossDown(sc, k, tr('Торт переможено!'));
  };
  k.bossReset = () => { cakeClear(sc); clearShots(sc); k.state = 'sleep'; k.setFrame(0); k.fireT = 1500; k.atkT = 3000; };
};
function cakeClear(sc: LvScene) { for (const o of sc.cakeFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.cakeFx = []; }
const cakeFx = <T extends CakeFx>(sc: LvScene, o: T & { vx?: number }) => { (sc.cakeFx = sc.cakeFx || []).push(o); return o; };
function cakeUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, lit = sc.candles.filter((c) => c.hp > 0), gy = 9 * TILE;
  if (k.state === 'sleep' || k.state === 'intro') k.state = 'fight';
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  // candle hits: the same reach box as the sword swing
  if (p.attacking > 0 && p.hitSet && !p.hitSet.has(k)) {
    const f = p.facing || 1, r = new Phaser.Geom.Rectangle(f > 0 ? p.x - 10 : p.x - 100, p.y - 130, 110, 130);
    for (const c of lit) {
      if (!Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(c.x - 20, c.y - 110, 40, 110))) continue;
      p.hitSet.add(k); c.hp--; k.candleHit = true; k.graceUntil = 0; sc.damage(k, 1, f); k.graceUntil = Infinity; sc.sparkle(c.x, c.y - 60);
      if (c.hp <= 0) { k.hurtT = 400; SFX.tone(800, 200, 0.4, 'sine', 0.06); sc.puff(c.x, c.y - 50); }
      if (!k.alive) return;
      break;   // one candle per swing (the cake itself marks the swing as used)
    }
  }
  k.hurtT -= dt; k.fireT -= dt; k.atkT -= dt;
  // testers did not see that the candles are the target: an arrow bobs over the nearest lit one until the first hit
  if (!k.candleHit && lit.length) {
    if (!sc.cakeArrow || !sc.cakeArrow.active) { const g = sc.cakeArrow = cakeFx(sc, sc.add.graphics().setDepth(14)); g.fillStyle(0xffe040).lineStyle(4, 0x3a1a2a).fillTriangle(-22, -32, 22, -32, 0, 0).strokeTriangle(-22, -32, 22, -32, 0, 0); }
    const c = lit.reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
    sc.cakeArrow.setPosition(c.x, c.y - 72 - Math.abs(Math.sin(time / 180)) * 18);
  } else if (sc.cakeArrow && sc.cakeArrow.active) sc.cakeArrow.destroy();
  // fireballs from a lit candle (it flares up first)
  if (k.fireT <= 0 && lit.length) {
    const c = lit[Math.floor(Math.random() * lit.length)]; c.flare = 450; k.fireT = k.ph2 ? 1500 : 2300;
    sc.time.delayedCall(450, () => {
      if (!k.alive || !sc.bossOn || c.hp <= 0) return;
      const sx = c.x, sy = c.y - 70, d = Math.hypot(p.x - sx, p.y - 60 - sy) || 1, v = k.ph2 ? 330 : 260;
      shoot(sc, sx, sy, (p.x - sx) / d * v, (p.y - 60 - sy) / d * v, { key: 'w13_fire', scale: CS, hit: 22, life: 4000 });
      const s = sc.shots[sc.shots.length - 1]; s.img.setFlipX(p.x > sx); s.img.setRotation(Math.atan2(p.y - 60 - sy, p.x - sx) + (p.x > sx ? 0 : Math.PI));
      SFX.tone(500, 200, 0.2, 'sawtooth', 0.04);
    });
  }
  if (k.atkT <= 0) { k.atkT = k.ph2 ? 3800 : 5000; if (k.cyc++ % 2 === 0) cakeWave(sc, k); else cakeCherries(sc, k); }
  k.setFrame(k.hurtT > 0 ? 2 : k.mouthT > time ? 1 : 0);
  for (const c of sc.candles) {
    if (c.flare! > 0) c.flare! -= dt;
    c.im.setFrame(c.hp <= 0 ? 3 + (Math.floor(time / 300) % 2) : c.flare! > 0 ? 2 : Math.floor(time / 160 + c.i) % 2);
  }
  // cream waves roll along the floor to the arena walls
  const A = sc.L.arena!;
  for (const w of sc.cakeFx || []) {
    if (!w.vx || !w.active) continue;
    w.x += w.vx * dt / 1000;
    if (w.x < A.x0 * TILE || w.x > A.x1 * TILE) { w.vx = 0; sc.tweens.add({ targets: w, alpha: 0, duration: 200 }); continue; }
    if (Math.abs(p.x - w.x) < 40 && p.body.bottom > gy - 40) sc.hurt(Math.sign(w.vx));
  }
}
// the gate mouth opens, then a wave of cream rolls out to each side
function cakeWave(sc: LvScene, k: GameMob) {
  k.mouthT = sc.time.now + 900; SFX.tone(200, 120, 0.5, 'sine', 0.06);
  sc.time.delayedCall(700, () => {
    if (!k.alive || !sc.bossOn) return;
    for (const d of [-1, 1]) {
      const w = cakeFx(sc, sc.add.image(k.x + d * 330 * CU, 9 * TILE + 4, 'w13_wave').setOrigin(160 / 460, 300 / 320).setScale(CS).setDepth(12).setFlipX(d > 0));
      w.vx = d * (k.ph2 ? 300 : 240);
    }
    sc.cameras.main.shake(150, 0.005);
  });
}
// cherries fall from the sky; a dark shadow grows on the floor first where each one lands
function cakeCherries(sc: LvScene, k: GameMob) {
  SFX.play('ready');
  const A = sc.L.arena!, gy = 9 * TILE, n = k.ph2 ? 5 : 3, xs = [Phaser.Math.Clamp(sc.player.x, A.x0 * TILE + 40, A.x1 * TILE - 40)];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, A.x1 * TILE - 60));
  xs.forEach((x, i) => {
    const sh = cakeFx(sc, sc.add.rectangle(x, gy - 6, 40, 12, 0x3a1030, 0.5).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.2, alpha: 0.9, duration: 1000, delay: i * 200 });
    sc.time.delayedCall(1000 + i * 200, () => {
      if (!sh.active) return;
      const c = cakeFx(sc, sc.add.sprite(x, -40, 'w13_cherry', 0).setOrigin(0.5, 160 / 260).setScale(CS).setDepth(13));
      sc.tweens.add({ targets: c, y: gy - 14, duration: 380, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.15, 0.1, 900); sc.puff(x, gy); sh.destroy(); c.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 44 && p.body.bottom > gy - 110) sc.hurt(p.x < x ? -1 : 1);
      } });
    });
  });
}

declare module '../../engine/game' {
  interface Game {
    cakeArrow: Phaser.GameObjects.Graphics;
    cakeFx: CakeFx[];
    cakeZones: Phaser.GameObjects.Zone[];
    candles: { i: number; x: number; y: number; hp: number; im: Phaser.GameObjects.Sprite; flare?: number }[];
    stickRects: ({ x: number; y: number; w: number; h: number; })[];
  }
  interface GameMob {
    candleHit: boolean;
    fireT: number;
    hurtT: number;
    mouthT: number;
  }
}
