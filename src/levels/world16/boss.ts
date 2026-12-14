// World 16 boss: the Walrus Giant.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { BALL_BIG, arcBallReset } from './mechanics';

type WaFx = Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;

// ---------------- 80: boss Walrus Giant (mode snowball) ----------------
// he sits at the far end of an ice field. He slams his tusks: a wave of ice spikes runs along the floor (jump it). Then
// icicles fall where shadows grow. After that he is dizzy: hit him with the sword or snowballs, or roll a big snowball
// from the snow patch into him (3 hits at once)
const WA_F = { idle: 0, idle2: 1, slam: 2, dizzy: 3, dive: 4 };
EXT_ENTS.awalrus = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w16_walrus', 0).setScale(CS).setDepth(6).setOrigin(0.5, 430 / 450);
  k.body.setAllowGravity(false); k.body.setSize(320, 210).setOffset(90, 220); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'awalrus', name: tr('МОРЖ-ВЕЛЕТЕНЬ'), intro: tr('Морж-Велетень!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => walrusUpdate(sc, k, dt, time);
  k.bossKill = () => { walrusClear(sc); bossDown(sc, k, tr('Моржа переможено!')); };
  k.bossReset = () => { walrusClear(sc); k.state = 'sleep'; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setFrame(0); };
};
const waFx = <T extends WaFx>(sc: LvScene, o: T) => { (sc.waFx = sc.waFx || []).push(o); return o; };
function walrusClear(sc: LvScene) { for (const o of sc.waFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.waFx = []; }
function walrusUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const fast = k.hp <= 4 ? 0.75 : 1; k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1400; k.cyc = 0; }
  if (k.state === 'idle') {
    k.setFrame(Math.floor(time / 500) % 2 ? WA_F.idle2 : WA_F.idle);
    if (k.t <= 0) { k.state = 'slam'; k.t = 1300 * fast; k.setFrame(WA_F.slam); k.cyc++; sc.time.delayedCall(350, () => k.active && k.alive && walrusWave(sc, k)); }
  } else if (k.state === 'slam') {
    if (k.t <= 0) {
      if (k.cyc % 2 === 0) { k.state = 'rain'; k.t = 2200; k.setFrame(WA_F.idle); walrusRain(sc, k); }
      else { k.state = 'idle'; k.t = 700 * fast; }
    }
  } else if (k.state === 'rain') {
    if (k.t <= 0) { k.state = 'dizzy'; k.t = 3600; k.setFrame(WA_F.dizzy); SFX.play('check'); }
  } else if (k.state === 'dizzy') {
    if (k.t <= 0) { k.state = 'idle'; k.t = 900 * fast; }
  }
  if (k.state !== 'dizzy') k.graceUntil = time + 60;
  // a big snowball rolled into him while he is dizzy: three hits; at other times it bounces back
  for (const ball of sc.arBalls || []) {
    if (!ball.body.enable || ball.x < k.x - 170 || ball.x > k.x || Math.abs(ball.body.bottom - k.y) > 30) continue;
    if (k.state === 'dizzy' && ball.r >= BALL_BIG) { ball.body.enable = false; ball.setVisible(false); sc.damage(k, 3, 1); sc.cameras.main.shake(250, 0.01); sc.time.delayedCall(900, () => ball.active && arcBallReset(sc, ball)); }
    else { ball.setVelocityX(-260); ball.pushT = 0; }
  }
}
// tusk slam: ice spikes pop up one after another along the floor toward the hero
function walrusWave(sc: LvScene, k: GameMob) {
  SFX.noise(0.3, 0.12, 400); sc.cameras.main.shake(300, 0.008);
  const A = sc.L.arena!, x0 = k.x - 150;
  for (let i = 0; x0 - i * TILE > A.x0 * TILE; i++) {
    const x = x0 - i * TILE;
    sc.time.delayedCall(i * 70, () => {
      if (!k.alive || !sc.bossOn) return;
      const gy = sc.groundBelow(x, 0), sp = waFx(sc, sc.add.image(x, gy + 4, 'w16_spike').setOrigin(0.5, 0.95).setScale(CS, 0.1).setDepth(7));
      sc.tweens.add({ targets: sp, scaleY: CS, duration: 90, yoyo: true, hold: 160, onComplete: () => sp.destroy() });
      const p = sc.player; if (Math.abs(p.x - x) < 30 && p.body.bottom > gy - 30) sc.hurt(-1);
    });
  }
}
// icicles fall from above: the first over the hero, the rest at random spots; a shadow grows first
function walrusRain(sc: LvScene, k: GameMob) {
  const A = sc.L.arena!, n = k.hp <= 4 ? 4 : 3, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 80, (A.x1 - 8) * TILE));
  xs.forEach((x, i) => {
    const gy = sc.groundBelow(x, 0), sh = waFx(sc, sc.add.rectangle(x, gy - 6, 36, 12, 0x1a2a4a, 0.45).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.2, alpha: 0.85, duration: 950, delay: i * 220 });
    sc.time.delayedCall(950 + i * 220, () => {
      if (!sh.active) return;
      const ic = waFx(sc, sc.add.image(x, -80, 'w16_icicle', 1).setOrigin(0.5, 0.1).setScale(CS * 0.7).setAngle(-10).setDepth(13));
      sc.tweens.add({ targets: ic, y: gy - 150, duration: 360, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.15, 0.08, 2600); sc.puff(x, gy); sh.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 46 && p.body.bottom > gy - 130 && p.body.bottom < gy + 10) sc.hurt(p.x < x ? -1 : 1);
        sc.tweens.add({ targets: ic, alpha: 0, duration: 260, onComplete: () => ic.destroy() });
      } });
    });
  });
}

declare module '../../engine/game' {
  interface Game {
    waFx: WaFx[];
  }
}
