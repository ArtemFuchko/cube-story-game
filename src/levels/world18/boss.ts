// World 18 boss: the Bronze Colossus and his arena hatches.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { rmClearFx, RM_GY, rmSpr } from './mechanics';

// ---------- 90: the Bronze Colossus ----------
// he walks at the hero, throws a bronze disc that rolls along the sand (jump it) and stomps (sand waves both ways).
// Arena hatches shake, then open. A hatch hurts the hero, but if the Colossus steps on an open one he gets stuck
// for a while: then one sword hit counts. Three hits win.
EXT_ENTS.hatch = (sc, x, y) => { const im = sc.add.image(x, y + TILE / 2, 'w18_hatch').setDisplaySize(TILE, TILE).setDepth(2.5); (sc.csHatch = sc.csHatch || []).push({ x, im, st: 'shut', t: 0 }); };
const CS_K = CS * 0.62;
EXT_ENTS.colossus = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w18_boss', 0).setScale(CS_K).setDepth(8);
  k.setOrigin(0.5, 900 / 920); k.body.setSize(260, 620).setOffset(170, 280); k.anims.stop(); k.body.setAllowGravity(false); k.body.moves = false;
  bossBase(sc, k, { kind: 'colossus', name: tr('БРОНЗОВИЙ КОЛОС'), intro: tr('Бронзовий Колос!'), hp: 3, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => csUpdate(sc, k, dt, time);
  k.bossKill = () => { csShut(sc); rmClearFx(sc); bossDown(sc, k, tr('Колоса переможено!')); };
  k.bossReset = () => { csShut(sc); rmClearFx(sc); k.state = 'sleep'; k.cyc = 0; k.harmless = false; k.setPosition(k.homeX, k.homeY); k.setFrame(0).setFlipX(false); k.hatchT = 2000; };
};
function csShut(sc: LvScene) { for (const h of sc.csHatch || []) { h.st = 'shut'; h.t = 0; h.im.setTexture('w18_hatch').setDisplaySize(TILE, TILE).setY(RM_GY + TILE / 2); } }
function csHatches(sc: LvScene, k: GameMob, dt: number, time: number) {
  const H = sc.csHatch || [], p = sc.player;
  k.hatchT = (k.hatchT == null ? 2000 : k.hatchT) - dt;
  if (k.hatchT <= 0 && !H.some((h) => h.st !== 'shut')) {
    // pick the hatch where the Colossus will be in about two seconds: he walks at the hero
    const dir = Math.sign(p.x - k.x) || 1, aim = k.x + dir * 150, ahead = H.filter((h) => (h.x - k.x) * dir > 60);
    const h = (ahead.length ? ahead : H).slice().sort((a, b) => Math.abs(a.x - aim) - Math.abs(b.x - aim))[0];
    if (h) { h.st = 'warn'; h.t = 1100; }
  }
  for (const h of H) {
    h.t -= dt;
    if (h.st === 'warn') { h.im.setY(RM_GY + TILE / 2 + Math.sin(time / 30) * 2); if (time - (h.puffT || 0) > 160) { h.puffT = time; sc.puff(h.x + Phaser.Math.Between(-16, 16), RM_GY); }
      if (h.t <= 0) { h.st = 'open'; h.t = 3400; h.im.setTexture('w18_hatchopen').setDisplaySize(TILE, TILE).setY(RM_GY + TILE / 2); SFX.tone(300, 120, 0.25, 'sawtooth', 0.05); } }
    else if (h.st === 'open') {
      if (Math.abs(p.x - h.x) < 20 && p.body.bottom > RM_GY - 6 && p.body.velocity.y >= 0 && p.inv <= 0) { sc.hurt(p.x < h.x ? -1 : 1); p.setVelocityY(-620); }
      if (h.t <= 0 && k.state !== 'stuck') { h.st = 'shut'; h.im.setTexture('w18_hatch').setDisplaySize(TILE, TILE); k.hatchT = k.hp <= 1 ? 1000 : 1600; }
    }
  }
}
function csUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 70, x1 = A.x1 * TILE - 70;
  k.t -= dt; csHatches(sc, k, dt, time);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1800; k.cyc = 0; }
  if (k.state === 'stuck') {
    k.setFrame(4); k.harmless = true;
    if (k.hp < k.stuckHp || k.t <= 0) {
      if (k.hp <= 0) return;
      k.state = 'rise'; k.t = 600; sc.cameras.main.shake(250, 0.01); SFX.tone(120, 300, 0.4, 'sawtooth', 0.06);
      for (const h of sc.csHatch) if (h.st === 'open') h.t = 0;
    } else k.graceUntil = k.hp < k.stuckHp ? time + 60 : 0;
    return;
  }
  k.graceUntil = time + 60;
  if (k.state === 'rise') { k.setFrame(0); if (k.t <= 0) { k.state = 'walk'; k.t = 1400; k.harmless = false; } return; }
  // an open hatch under his feet: he sinks to the waist
  if (k.state === 'walk') for (const h of sc.csHatch) if (h.st === 'open' && Math.abs(h.x - k.x) < 34) {
    k.state = 'stuck'; k.t = 3200; k.stuckHp = k.hp; k.x = h.x; k.harmless = true; sc.cameras.main.shake(300, 0.012); SFX.noise(0.4, 0.15, 400); sc.puff(k.x - 30, RM_GY); sc.puff(k.x + 30, RM_GY); return;
  }
  const face = Math.sign(p.x - k.x) || 1, fast = k.hp <= 1;
  if (k.state === 'walk') {
    k.setFlipX(face < 0); const v = fast ? 105 : 85, nx = k.x + face * v * dt / 1000;
    if (nx > x0 && nx < x1 && Math.abs(p.x - k.x) > 40) k.x = nx;
    k.setFrame(Math.floor(time / 300) % 2);
    if (time - (k.stepT || 0) > 600) { k.stepT = time; sc.cameras.main.shake(80, 0.003); }
    // he keeps walking while a hatch in front of him is about to open or is open
    const lure = sc.csHatch.some((h) => h.st !== 'shut' && (h.x - k.x) * face > 0 && Math.abs(h.x - k.x) < 300);
    if (k.t <= 0 && !lure) { k.state = k.cyc++ % 2 ? 'stomp' : 'throw'; k.t = 650; }
  } else if (k.state === 'throw') {
    k.setFrame(2);
    if (k.t <= 0) {
      const im = rmSpr(sc, k.x + face * 60, RM_GY, 'w18_disc', 0, 0.8).setDepth(12);
      (sc.rmFx = sc.rmFx || []).push({ kind: 'disc', im, vx: face * (fast ? 340 : 290), x0: A.x0 * TILE, x1: A.x1 * TILE, life: 6000 });
      SFX.tone(600, 200, 0.2, 'square', 0.04); k.state = 'walk'; k.t = fast ? 1400 : 2000;
    }
  } else if (k.state === 'stomp') {
    k.setFrame(3);
    if (k.t <= 0) {
      sc.cameras.main.shake(200, 0.01); SFX.noise(0.3, 0.15, 300); sc.puff(k.x, RM_GY);
      for (const d of [-1, 1]) { const im = rmSpr(sc, k.x + d * 60, RM_GY, 'w18_wave', 0, 2).setDepth(12).setFlipX(d < 0); sc.rmFx.push({ kind: 'wave', im, vx: d * 360, x0: A.x0 * TILE, x1: A.x1 * TILE, life: 4000 }); }
      k.state = 'walk'; k.t = fast ? 1400 : 2000;
    }
  }
}

declare module '../../engine/game' {
  interface Game {
    csHatch: { x: number; im: Phaser.GameObjects.Image; st: string; t: number; puffT?: number }[];
  }
  interface GameMob {
    hatchT: number;
    stepT: number;
    stuckHp: number;
  }
}
