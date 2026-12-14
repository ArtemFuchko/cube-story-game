// Solid cells added and removed while a level runs (bricks, open books, shut gates): worlds 12 and 16 use them.
import { ROWS, TILE } from '../../engine/core';
import type { LvScene } from './types';
import { isSolid } from './tiles';

export type ToySolid = Phaser.Types.Physics.Arcade.ImageWithStaticBody & { cell: number[] };
// a solid cell added while the level runs (brick, open book, shut gate); tex null = invisible
export function toySolid(sc: LvScene, c: number, r: number, tex: string | null): ToySolid | null {
  if (c < 0 || c >= sc.L.W || r < 0 || r >= ROWS || isSolid(sc.L.grid[r][c])) return null;
  sc.L.grid[r][c] = 'R';
  const t = sc.solids.create(c * TILE + TILE / 2, r * TILE + TILE / 2, tex || null!);   // Phaser takes a null texture as none
  t.setDisplaySize(TILE, TILE); if (tex) t.setDepth(2); else t.setVisible(false);   // display size, not body size: refreshBody fits the body to it
  t.refreshBody(); t.cell = [c, r]; if (r + 1 < ROWS && isSolid(sc.L.grid[r + 1][c])) t.body.checkCollision.down = false; return t;
}
// the hero jumps up along walls and brick stacks: the bottom of a block that has a block under it must not stop his head
export function innerEdges(sc: LvScene) {
  for (const t of sc.solids.getChildren()) { const c = Math.floor(t.x / TILE), r = Math.floor(t.y / TILE); if (t.body && r + 1 < ROWS && isSolid(sc.L.grid[r + 1][c])) t.body.checkCollision.down = false; }
}
// t stays any until world16 stops typing its cells as numbers; then ToySolid | null
export function dropSolid(sc: LvScene, t: ToySolid | null) { if (!t || !t.active) return; sc.L.grid[t.cell[1]][t.cell[0]] = '.'; t.destroy(); }
