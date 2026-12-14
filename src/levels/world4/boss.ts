// World 4 boss: the Shadow Dragon.
import { SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';

EXT_ENTS.dragon = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w4_dragon').setScale(0.62).setDepth(12).setOrigin(0.5, 0.6); if (k.preFX) k.preFX.addGlow(0xd080ff, 4, 0, false, 0.1, 12);
  k.body.setAllowGravity(false); k.noCollide = true; k.body.setSize(520, 200).setOffset(180, 200); k.play('w_dragon'); k.setFlipX(true);
  bossBase(sc, k, { kind: 'dragon', name: tr('ТІНЬОВИЙ ДРАКОН'), intro: tr('Тіньовий Дракон!'), hp: 34, noPillars: true, anim: 'w_dragon' });
  k.bossUpdate = (dt: number, time: number) => dragonUpdate(sc, k, dt, time);
  k.bossKill = () => bossDown(sc, k, tr('Перемога над Тіньовим Драконом!'));
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.harmless = false; k.setTexture('w4_dragon'); k.play('w_dragon'); };
};
function dragonUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120, ph2 = k.hp <= k.maxHp / 2, gy = 9 * TILE;
  if (ph2 && !k.ph2) { k.ph2 = true; sc.banner(tr('Дракон розлютився!'), 26); }
  k.t -= dt; updateShots(sc, dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'sweep'; k.t = 4200; k.vx = -1; k.dropT = 600; }
  if (k.state === 'sweep') {
    k.harmless = true;
    if (k.x < x0) k.vx = 1; if (k.x > x1) k.vx = -1;
    k.setVelocity(k.vx * (ph2 ? 260 : 200), (150 - k.y) * 2 + Math.sin(time / 260) * 30); k.setFlipX(k.vx < 0);
    k.dropT -= dt; if (k.dropT <= 0) { k.dropT = ph2 ? 600 : 850; shoot(sc, k.x, k.y + 40, 0, 120, { r: 16, col: 0xb040ff, g: 700, hit: 26, life: 3000 }); }
    if (k.t <= 0) { k.state = 'dive'; k.t = 900; k.tx = Phaser.Math.Clamp(p.x + (p.x < (x0 + x1) / 2 ? 260 : -260), x0, x1); SFX.play('ready'); }
  } else if (k.state === 'dive') {
    k.harmless = false; k.setVelocity((k.tx - k.x) * 3, (gy - 92 - k.y) * 3);
    if (k.t <= 0 || Math.abs(k.y - (gy - 92)) < 12) { k.state = 'land'; k.t = ph2 ? 2600 : 3200; k.setVelocity(0, 0); k.y = gy - 92; k.setTexture('w4_dragon_land', 0); sc.cameras.main.shake(250, 0.01); SFX.play('fall'); k.breath = 900; k.setFlipX(p.x < k.x); }
  } else if (k.state === 'land') {
    k.harmless = false; k.breath -= dt; k.setFlipX(p.x < k.x);
    if (k.breath <= 0) { k.breath = 1300; k.setFrame(1); const d = k.flipX ? -1 : 1; for (let i = 0; i < (ph2 ? 3 : 2); i++) sc.time.delayedCall(i * 180, () => k.active && k.alive && shoot(sc, k.x + d * 180, gy - 40, d * 380, 0, { r: 20, col: 0x9a30ff, hit: 30, life: 2000 })); sc.time.delayedCall(500, () => k.active && k.setFrame(0)); }
    if (k.t <= 0) { k.state = 'rise'; k.t = 900; k.setTexture('w4_dragon'); k.play('w_dragon'); }
  } else if (k.state === 'rise') { k.setVelocity(0, -260); if (k.t <= 0) { k.state = 'sweep'; k.t = ph2 ? 3400 : 4200; k.vx = p.x < k.x ? 1 : -1; } }
}

declare module '../../engine/game' {
  interface GameMob {
    breath: number;
    vx: number;
  }
}
