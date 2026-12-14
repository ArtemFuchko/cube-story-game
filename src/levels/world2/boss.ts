// World 2 boss: the Storm King.
import { SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, lightning, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';

EXT_ENTS.stormking = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w2_stormking').setScale(0.62).setDepth(12).setOrigin(0.5, 0.65);
  k.body.setAllowGravity(false); k.noCollide = true; k.body.setSize(300, 140).setOffset(110, 150); k.play('w_stormking');
  bossBase(sc, k, { kind: 'storm', name: tr('ГРОЗОВИЙ КОРОЛЬ'), intro: tr('Грозовий Король!'), hp: 26, noPillars: true, anim: 'w_stormking' });
  k.bossUpdate = (dt: number, time: number) => stormKingUpdate(sc, k, dt, time);
  k.bossKill = () => { bossDown(sc, k, tr('Перемога над Грозовим Королем!')); };
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.clearTint(); k.setVisible(true).setAlpha(1); k.body.enable = true; };
};
function stormKingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, ph2 = k.hp <= k.maxHp / 2;
  if (ph2 && !k.ph2) { k.ph2 = true; sc.banner(tr('Король розлютився!'), 26); }
  k.t -= dt; updateShots(sc, dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'float'; k.t = 1600; k.cyc = 0; }
  if (k.state === 'float') {
    const cam = sc.cameras.main, tx = Math.min(A.x1 * TILE - 180, cam.scrollX + sc.scale.width - 170), ty = Phaser.Math.Clamp(p.y - 40, 110, WORLD_H - 140);   // hover at the right edge of the visible screen (phones are narrower than the arena)
    k.setVelocity((tx - k.x) * 1.5, (ty - k.y) * 1.2 + Math.sin(time / 300) * 40);
    if (k.t <= 0) {
      k.cyc++; const aim = Math.atan2(p.y - 60 - k.y, p.x - k.x);
      if (k.cyc % 3 === 0) { k.state = 'storm'; k.t = 1400; for (let i = -1; i <= 1; i++) lightning(sc, p.x + i * 130, 900 + Math.abs(i) * 200); sc.banner(tr('Блискавки!'), 22); }
      else if (ph2 && k.cyc % 3 === 1) { k.state = 'dive'; k.t = 900; k.tx = p.x; k.ty = p.y - 60; SFX.play('ready'); k.setTint(0xfff07a); }
      else { k.t = ph2 ? 1100 : 1500; for (const da of ph2 ? [-0.25, 0, 0.25] : [0]) shoot(sc, k.x - 60, k.y, Math.cos(aim + da) * 330, Math.sin(aim + da) * 330, { r: 16, col: 0xfff07a, hit: 22 }); SFX.play('swing'); }
    }
  } else if (k.state === 'storm') { k.setVelocity(0, Math.sin(time / 200) * 40); if (k.t <= 0) { k.state = 'float'; k.t = 1200; } }
  else if (k.state === 'dive') {
    if (k.t > 500) k.setVelocity(0, 0); else k.setVelocity((k.tx - k.x) * 4, (k.ty - k.y) * 4);
    if (k.t <= 0) { k.clearTint(); k.state = 'float'; k.t = 1400; }
  }
  k.setFlipX(p.x > k.x);
  // never leave the arena (stays on screen)
  const cm = sc.cameras.main; k.x = Phaser.Math.Clamp(k.x, Math.max(A.x0 * TILE + 120, cm.scrollX + 100), Math.min(A.x1 * TILE - 80, cm.scrollX + sc.scale.width - 90)); k.y = Phaser.Math.Clamp(k.y, 90, WORLD_H - 90);
}
