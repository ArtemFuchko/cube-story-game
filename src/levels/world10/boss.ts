// World 10 boss: the T-Rex King.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { addWave, clearWaves, GROUND_Y } from './mechanics';

const KG_F = { walk0: 0, walk1: 1, stomp: 2, roar: 3, dizzy: 4 };
EXT_ENTS.trex = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w10_king', 0).setScale(CS).setDepth(8);
  k.setOrigin(880 / 1600, 970 / 1000); k.body.setSize(200, 270).setOffset(340, 215); k.anims.stop(); k.setFlipX(true);
  bossBase(sc, k, { kind: 'trex', name: tr('КОРОЛЬ ТІ-РЕКС'), intro: tr('Король Ті-Рекс!'), hp: 14, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => trexUpdate(sc, k, dt, time);
  k.bossKill = () => { trexClear(sc); bossDown(sc, k, tr('Короля переможено!')); };
  k.bossReset = () => { trexClear(sc); clearShots(sc); clearWaves(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.harmless = false; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); };
};
function trexClear(sc: LvScene) { for (const o of sc.kgFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.kgFx = []; }
function trexUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 80, x1 = A.x1 * TILE - 80;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; k.dizzyCd = Math.max(0, (k.dizzyCd || 0) - dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1600; k.cyc = 0; k.setFrame(KG_F.roar); }
  // a geyser under his feet: dizzy, loses two hearts and can be hit for a while
  if (k.state !== 'dizzy' && k.dizzyCd <= 0) for (const g of sc.geys || []) if (g.on && Math.abs(g.x - k.x) < 70) {
    k.state = 'dizzy'; k.t = k.ph2 ? 2400 : 3000; k.harmless = true; k.setVelocity(0, -380); k.hp -= 2; sc.bossBar(); SFX.play('hit'); sc.cameras.main.shake(200, 0.008);
    if (k.hp <= 0) { sc.killBoss(k); return; } break;
  }
  if (k.state === 'dizzy') {
    k.setVelocityX(0); k.setFrame(KG_F.dizzy);
    if (k.t <= 0) { k.state = 'walk'; k.t = 1200; k.harmless = false; k.dizzyCd = 1800; }
    return;
  }
  k.graceUntil = time + 60;
  const face = Math.sign(p.x - k.x) || 1;
  if (k.state === 'walk') {
    k.setFlipX(face < 0); const v = k.ph2 ? 95 : 70;
    k.setVelocityX(k.x < x0 && face < 0 || k.x > x1 && face > 0 ? 0 : face * v);
    k.setFrame(Math.floor(time / 260) % 2);
    if (k.t <= 0) { const a = k.cyc++ % 3; if (a < 2) { k.state = 'stomp'; k.t = 700; } else { k.state = 'roar'; k.t = 1400; trexRocks(sc, k); } k.setVelocityX(0); }
  } else if (k.state === 'stomp') {
    k.setVelocityX(0); k.setFrame(KG_F.stomp);
    if (k.t <= 0) { sc.cameras.main.shake(180, 0.009); SFX.noise(0.25, 0.14, 300); sc.puff(k.x, GROUND_Y); addWave(sc, k.x - 40, -1, 380); addWave(sc, k.x + 40, 1, 380); k.state = 'walk'; k.t = k.ph2 ? 1600 : 2200; }
  } else if (k.state === 'roar') {
    k.setVelocityX(0); k.setFrame(KG_F.roar);
    if (k.t <= 0) { k.state = 'walk'; k.t = 1800; }
  }
}
// rocks fall from the cave roof; a dark shadow on the floor grows first where each one lands
function trexRocks(sc: LvScene, k: GameMob) {
  SFX.tone(200, 90, 0.6, 'sawtooth', 0.06); sc.cameras.main.shake(400, 0.006);
  const A = sc.L.arena!, n = k.ph2 ? 6 : 4, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, A.x1 * TILE - 60));
  xs.forEach((x, i) => {
    const sh = sc.add.rectangle(x, GROUND_Y - 6, 40, 12, 0x3a1a10, 0.5).setDepth(7); (sc.kgFx = sc.kgFx || []).push(sh);
    sc.tweens.add({ targets: sh, scaleX: 2.4, alpha: 0.9, duration: 1000, delay: i * 200 });
    sc.time.delayedCall(1000 + i * 200, () => {
      if (!sh.active) return;
      const r = sc.add.image(x, -40, 'w10_rock').setScale(CS * 0.8).setDepth(13); sc.kgFx.push(r);
      sc.tweens.add({ targets: r, y: GROUND_Y - 26, angle: 200, duration: 380, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.2, 0.1, 900); sc.puff(x, GROUND_Y); sh.destroy(); r.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 42 && p.body.bottom > GROUND_Y - 110) sc.hurt(p.x < x ? -1 : 1);
      } });
    });
  });
}

declare module '../../engine/game' {
  interface Game {
    kgFx: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image)[];
  }
  interface GameMob {
    dizzyCd: number;
  }
}
