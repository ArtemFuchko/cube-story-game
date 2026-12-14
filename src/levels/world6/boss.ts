// World 6 boss: the Rat King.
import { CS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import type { GameMob } from '../../engine/game';

// boss: Rat King. Walks at the hero; then one of: calls rats down through the ceiling manholes (steam first),
// a slime wave from the valve on his sceptre (raised sceptre = tell), and from half health he also throws a manhole lid.
// After every attack he rests for a moment (stars over the head): the best time to hit him. Frames: 0-1 calm, 2-3 angry.
EXT_ENTS.ratking = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w6_ratking', 0).setScale(CS).setDepth(8);
  const fh = sc.textures.get('w6_ratking').get(0).height; k.setOrigin(195 / 450, 512 / fh); k.body.setSize(200, 452).setOffset(95, 60); k.setFlipX(true);
  bossBase(sc, k, { kind: 'ratking', name: tr('КОРОЛЬ ЩУРІВ'), intro: tr('Король Щурів!'), hp: 30, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => ratKingUpdate(sc, k, dt, time);
  k.bossKill = () => { (k.stars || []).forEach((s: Phaser.GameObjects.Sprite) => s.destroy()); bossDown(sc, k, tr('Перемога над Королем Щурів!')); };
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.clearTint(); k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); (k.stars || []).forEach((s: Phaser.GameObjects.Sprite) => s.setVisible(false)); };
  k.stars = [0, 1, 2].map(() => txt(sc, x, y, '★', 22, '#ffe14a', 4).setDepth(14).setVisible(false));
};
function kingSteam(sc: LvScene, x: number) {
  for (let i = 0; i < 4; i++) { const r = sc.add.rectangle(x + Phaser.Math.Between(-20, 20), 2 * TILE, 26, 26, 0xe8f4ea, 0.7).setDepth(12);
    sc.tweens.add({ targets: r, y: r.y + 60 + i * 20, scale: 1.8, alpha: 0, delay: i * 140, duration: 700, onComplete: () => r.destroy() }); }
}
function ratKingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120, gy = 9 * TILE;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; k.setTint(0xffd0c8); sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; updateShots(sc, dt);
  const face = () => k.setFlipX(p.x < k.x), frame = (n: number) => k.setFrame((k.ph2 ? 2 : 0) + n);
  (k.stars as Phaser.GameObjects.Text[]).forEach((s, i: number) => { s.setVisible(k.state === 'rest'); const a = time / 300 + i * 2.1; s.setPosition(k.x + Math.cos(a) * 60, k.y - 300 + Math.sin(a) * 16); });
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 2200; k.next = 0; }
  if (k.state === 'walk') {
    face(); const v = k.ph2 ? 115 : 75;
    k.setVelocityX(Phaser.Math.Clamp(Math.sign(p.x - k.x) * v, (x0 - k.x) * 3, (x1 - k.x) * 3)); frame(Math.floor(time / 260) % 2);
    if (k.t <= 0) {
      const acts = k.ph2 ? ['summon', 'wave', 'lid'] : ['summon', 'wave']; k.act = acts[k.next++ % acts.length];
      k.state = 'tell'; k.t = k.act === 'summon' ? 900 : 700; k.setVelocityX(0); k.setFrame(2); SFX.play('ready');
      if (k.act === 'summon') { k.holes = [A.x0 * TILE + 300, A.x1 * TILE - 300]; k.holes.forEach((hx: number) => kingSteam(sc, hx)); }
    }
  } else if (k.state === 'tell') {
    k.setVelocityX(0); k.setFrame(Math.floor(time / 90) % 2 ? 2 : 3);
    if (k.t <= 0) {
      if (k.act === 'summon') { const alive = sc.mobs.getChildren().filter(m => m.alive && m.type === 'rat').length; for (const hx of k.holes) if (alive < 3) { const m = sc.spawnMob('rat', hx, 3 * TILE); if (m) { m.dir = Math.sign(p.x - hx) || 1; sc.graceMob && sc.graceMob(m, 500); } } }
      else if (k.act === 'wave') { sc.cameras.main.shake(220, 0.01); SFX.play('fall'); for (const d of [-1, 1]) shoot(sc, k.x + d * 80, gy - 18, d * (k.ph2 ? 360 : 290), 0, { r: 20, col: 0x8ae04a, hit: 24, life: 2400 }); }
      else { shoot(sc, k.x, k.y - 260, (p.x - k.x) * 0.95, -620, { key: 'w6_lid', scale: 0.7, g: 1100, hit: 30, life: 3000 }); SFX.tone(300, 150, 0.12, 'square', 0.06); }
      k.state = 'rest'; k.t = k.ph2 ? 1000 : 1500; frame(0);
    }
  } else if (k.state === 'rest') { k.setVelocityX(0); frame(0); if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 1700 : 2400; } }
}

declare module '../../engine/game' {
  interface GameMob {
    act: string;
    holes: number[];
    next: number;
  }
}
