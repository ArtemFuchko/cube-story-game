// Solid tiles and their drawing: what the hero stands on, the per-level look and the edge outline.
import { ROWS, TILE } from '../../engine/core';

export const isSolid = (c: string | undefined) => c === '#' || c === '=' || c === 'S' || c === 'D' || c === 'H' || c === 'C' || c === 'K' || c === 'I' || c === 'R' || c === 'G';

// readability: the backdrop is pushed back (tint per bg layer + a flat haze over it; levels 1-5 have it baked into the art) and solid tiles get a crisp outline
// and a light «lip» on every walkable top, so kids can tell at a glance what they can stand on or bump into
export const LOOK: { [k: number]: { tint: number[]; haze: number[]; lip: number[] } } = {
  0: { tint: [0xffffff, 0xe4ecf4, 0xd4dce8], haze: [0xe8f4ff, 0.16], lip: [0xd8ff9a, 0.9] },   // default for levels without their own look
  1: { tint: [], haze: [0xe8f4ff, 0.06], lip: [0xd8ff9a, 0.9] },
  2: { tint: [], haze: [0xf0f8ff, 0.06], lip: [0xfff4c0, 0.9] },
  3: { tint: [], haze: [0x05060c, 0.16], lip: [0xb8f07a, 0.95] },
  4: { tint: [], haze: [0x2a0604, 0.14], lip: [0xffc070, 0.95] },
  5: { tint: [], haze: [0x0c1230, 0.14], lip: [0xe4ecff, 0.95] },
};
export const EDGE_INK = 0x14101c;
// one static graphics per scene: dark outline on every exposed tile edge, a bright lip on exposed tops and a soft shadow under
// overhangs. solidAt(col,row) works in display columns and returns the grid char (falsy = empty); spikes get no lip; drawn once, no per-frame cost beyond one batched draw
export function solidEdges(scene: Phaser.Scene, lvl: number, solidAt: (c: number, r: number) => string | false | undefined, c0: number, c1: number) {
  const lk = LOOK[lvl] || LOOK[0], g = scene.add.graphics().setDepth(0.5), T = TILE;
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const ch = solidAt(c, r); if (!ch) continue;
    const x = c * T, y = r * T, up = r > 0 && solidAt(c, r - 1), dn = r < ROWS - 1 && solidAt(c, r + 1), lf = solidAt(c - 1, r), rt = solidAt(c + 1, r);
    if (!dn && r < ROWS - 1) { g.fillStyle(0x000000, 0.28); g.fillRect(x, y + T, T, 10); g.fillStyle(0x000000, 0.14); g.fillRect(x, y + T + 10, T, 8); }
    g.fillStyle(EDGE_INK, 1);
    if (!up && ch !== 'K') g.fillRect(x - (lf ? 0 : 3), y - 3, T + (lf ? 0 : 3) + (rt ? 0 : 3), 4);   // no ink line over spikes
    if (!dn) g.fillRect(x - (lf ? 0 : 3), y + T - 1, T + (lf ? 0 : 3) + (rt ? 0 : 3), 4);
    if (!lf) g.fillRect(x - 3, y, 4, T);
    if (!rt) g.fillRect(x + T - 1, y, 4, T);
    if (!up && ch !== 'K') { g.fillStyle(lk.lip[0], lk.lip[1]); g.fillRect(x + (lf ? 0 : 1), y + 1, T - (lf ? 0 : 1) - (rt ? 0 : 1), 4); g.fillStyle(0xffffff, 0.22); g.fillRect(x + (lf ? 0 : 1), y + 5, T - (lf ? 0 : 1) - (rt ? 0 : 1), 3); }
  }
  return g;
}
