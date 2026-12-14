// Moving platforms (EXT_ENTS.mplat): worlds 4, 15, 16 and 18 use them.
import { TILE } from '../../engine/core';
import { EXT_ENTS } from './types';
import type { LvScene } from './types';
import { EDGE_INK, LOOK, isSolid } from './tiles';

// moving platforms (cloud blocks): ride along, kept in step with the hero standing on them
EXT_ENTS.mplat = (sc, x, y, e) => {
  if (!sc.mplatG) { sc.mplatG = sc.physics.add.group({ allowGravity: false, immovable: true }); sc.physics.add.collider(sc.mobs, sc.mplatG); }   // the hero's collider is added by the mode (the hero does not exist yet)
  const w = e.w || 3, row = e.row, tex = sc.LV.platTex || 'w4_cloud';
  const c = sc.add.tileSprite(x - TILE / 2 + w * TILE / 2, row * TILE + TILE / 2, w * TILE, TILE, tex).setTileScale(TILE / 96).setDepth(3) as Phaser.GameObjects.TileSprite & { body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco: Phaser.GameObjects.Graphics };
  sc.mplatG.add(c); c.body.setAllowGravity(false); c.body.setImmovable(true); c.body.pushable = false;
  c.x0 = c.x - (e.dx || 0) * TILE * 0.5; c.x1 = c.x + (e.dx || 0) * TILE * 0.5; c.y0 = c.y - (e.dy || 0) * TILE * 0.5; c.y1 = c.y + (e.dy || 0) * TILE * 0.5; c.spd = e.spd || 80;
  c.body.setVelocity(e.dx ? c.spd : 0, e.dy ? c.spd : 0); (sc.mplats = sc.mplats || []).push(c);
  // the same edges as the static tiles: dark outline, the level's coloured lip on top and a soft shadow; without them a
  // dark platform on a dark sky (or a white cloud on a light one) was hard to see, outdoors above all
  const lk = LOOK[sc.levelId] || LOOK[0], W = w * TILE, d = sc.add.graphics().setDepth(3.5);
  d.fillStyle(0x000000, 0.25); d.fillRect(-W / 2, TILE / 2 + 2, W, 10);
  d.lineStyle(4, EDGE_INK, 1); d.strokeRect(-W / 2 - 1, -TILE / 2 - 1, W + 2, TILE + 2);
  d.fillStyle(lk.lip[0], lk.lip[1]); d.fillRect(-W / 2 + 1, -TILE / 2 + 1, W - 2, 5); d.fillStyle(0xffffff, 0.25); d.fillRect(-W / 2 + 1, -TILE / 2 + 6, W - 2, 3);
  c.deco = d; d.setPosition(c.x, c.y);
  if (!sc.mplatSync) { sc.mplatSync = () => { for (const m of sc.mplats || []) if (m.deco) m.deco.setPosition(m.x, m.y); }; sc.events.on('postupdate', sc.mplatSync); sc.events.once('shutdown', () => { sc.events.off('postupdate', sc.mplatSync!); sc.mplatSync = null; }); }
};
export function updatePlats(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const c of sc.mplats || []) {
    const v = c.body.velocity;
    // a platform also turns back when its front edge meets a solid tile, so it never slides into the ground
    const wall = (d: number) => { const r = sc.L.grid[Math.floor(c.y / TILE)], x = d > 0 ? c.body.right + 1 : c.body.left - 1; return r && isSolid(r[Math.floor(x / TILE)]); };
    if (v.x > 0 && (c.x > c.x1 || wall(1))) c.body.setVelocityX(-c.spd); else if (v.x < 0 && (c.x < c.x0 || wall(-1))) c.body.setVelocityX(c.spd);
    if (v.y > 0 && c.y > c.y1) c.body.setVelocityY(-c.spd); else if (v.y < 0 && c.y < c.y0) c.body.setVelocityY(c.spd);
    if (Math.abs(p.body.bottom - c.body.top) < 6 && p.body.right > c.body.left && p.body.left < c.body.right && p.body.velocity.y >= 0) { p.x += c.body.velocity.x * dt / 1000; if (c.body.velocity.y > 0) p.y += c.body.velocity.y * dt / 1000; }
  }
}

declare module '../../engine/game' {
  interface Game {
    mplatG: Phaser.Physics.Arcade.Group;
    // any until world15 passes it to events.off with a ! (as here); then (() => void) | null
    mplatSync: (() => void) | null;
    // a moving platform: deco is the drawing that follows it
    mplats: { x: number; y: number; body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco?: { setPosition(x: number, y: number): unknown } }[];
  }
}
