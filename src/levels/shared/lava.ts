// Lava spouts (EXT_ENTS.fireb): a bubble, then a fireball that flies up and falls back. Worlds 1 and 2 use them.
import { SFX, TILE } from '../../engine/core';
import { isSolid } from './tiles';
import { EXT_ENTS, MODE_KEYS } from './types';
import type { LvScene } from './types';

MODE_KEYS.push('fireSpawners');

EXT_ENTS.fireb = (sc, x, y, e) => {
  const L = sc.L;
  // the fireball must have open sky above it: move the spout to the nearest lava column with no block overhead
  const g = L.grid, lr = e.row + 1, clear = (c: number) => c >= 0 && c < L.W && g[lr] && g[lr][c] === 'L' && g.slice(0, lr).every((row: string[]) => !isSolid(row[c]));
  let fx = x; for (let d = 0; d <= 8; d++) { if (clear(e.x + d)) { fx = (e.x + d) * TILE + TILE / 2; break; } if (clear(e.x - d)) { fx = (e.x - d) * TILE + TILE / 2; break; } }
  (sc.fireSpawners = sc.fireSpawners || []).push({ x: fx, y: (e.row + 1) * TILE + 6, t: 1200 + Math.random() * 1200, state: 'idle' });
  sc.addTicker(tickFire);
};

function tickFire(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const a of sc.arrows.getChildren()) if (a.fire && a.active && a.body.velocity.y > 0 && a.y > a.lavaY!) { sc.tweens.killTweensOf(a); a.destroy(); }
  for (const sp of (sc.fireSpawners || [])) {
    if (Math.abs(p.x - sp.x) > 560) { if (sp.bubble) { sp.bubble.destroy(); sp.bubble = null; } sp.state = 'idle'; continue; }
    sp.t -= dt;
    if (sp.state === 'idle' && sp.t <= 0) { sp.state = 'tell'; sp.t = 800; sp.bubble = sc.add.sprite(sp.x, sp.y - 2, 'lava_bubble').setOrigin(0.5, 90 / 110).setScale(0.9).setDepth(6).play('bubble'); sc.tweens.add({ targets: sp.bubble, scale: 1.2, yoyo: true, repeat: 3, duration: 100 }); }
    else if (sp.state === 'tell' && sp.t <= 0) {
      sp.bubble && sp.bubble.destroy(); sp.bubble = null; sp.state = 'idle'; sp.t = 2300 + Math.random() * 900;
      const a = sc.arrows.create(sp.x, sp.y - 16, 'lava_fireball').setScale(0.5).setDepth(12).play('fireb'); a.body.setAllowGravity(true); a.body.setSize(70, 70);
      a.fire = true; a.lavaY = sp.y + 10; a.setVelocity(0, -820); SFX.play('swing');
      for (let i = 0; i < 6; i++) { const c = sc.add.circle(sp.x + Phaser.Math.Between(-20, 20), sp.y - 6, Phaser.Math.Between(4, 7), i % 2 ? 0xffd23f : 0xff7a1a).setDepth(9); sc.tweens.add({ targets: c, y: c.y - Phaser.Math.Between(30, 70), x: c.x + Phaser.Math.Between(-30, 30), alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
    }
  }
}

declare module '../../engine/game' {
  interface Game {
    fireSpawners: { x: number; y: number; t: number; state: string; bubble?: Phaser.GameObjects.Sprite | null }[];
  }
}
