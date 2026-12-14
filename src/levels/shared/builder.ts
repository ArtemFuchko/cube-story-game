// Level layout builder (mk) and level registration (defLevel) for worlds 2 and later.
import { LEVELS, ROWS } from '../../engine/core';
import { LVL } from './types';
import type { LvEntSpec, LvLevel, LvMap } from './types';
import { LOOK } from './tiles';
import { loadArt, worldAnims } from './art';

// ---------------- builder ----------------
export interface LevelBuilder {
  W: number; G: number; grid: string[][]; ents: LvEntSpec[]; set(x: number, y: number, ch: string): void;
  ground(a: number, b: number, ch?: string, top?: number): void; pool(a: number, b: number, ch?: string, top?: number): void; plat(a: number, b: number, row: number, ch?: string): void;
  ceil(a: number, b: number, to: number, ch?: string): void; col(x: number, y0: number, y1: number, ch?: string): void; ent(type: string, x: number, row?: number, extra?: Partial<LvEntSpec>): void; gems(a: number, b: number, row: number): void;
  insides?: number[][]; pools?: NonNullable<LvMap['pools']>;
}
export function mk(W: number, G = 9): LevelBuilder {
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.')), ents: LvEntSpec[] = [];
  const set = (x: number, y: number, ch: string) => { if (x >= 0 && x < W && y >= 0 && y < ROWS) grid[y][x] = ch; };
  return {
    W, G, grid, ents, set,
    ground(a, b, ch = '#', top = G) { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) set(x, y, ch); },
    pool(a, b, ch = 'L', top = G + 1) { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) set(x, y, ch); },
    plat(a, b, row, ch = '=') { for (let x = a; x <= b; x++) set(x, row, ch); },
    ceil(a, b, to, ch = 'C') { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) set(x, y, ch); },
    col(x, y0, y1, ch = 'S') { for (let y = y0; y <= y1; y++) set(x, y, ch); },
    ent(type, x, row = G, extra?) { ents.push({ type, x, row, ...(extra || {}) }); },
    gems(a, b, row) { for (let x = a; x <= b; x++) ents.push({ type: 'd', x, row }); },
  };
}

// ================= registry =================
const W2 = ['w2_bonfire', 'w2_nsky', 'w2_sea', 'w2_kelp', 'w2_storm', 'w2_clouds', 'w2_jelly', 'w2_phantom', 'w2_stormking', 'w2_strider', 'w2_surf', 'w2_mgolem'];
export function defLevel(id: number, o: LvLevel) {
  LEVELS.push({ id, name: o.name, ready: true, medalTimes: o.medal } as (typeof LEVELS)[number]);
  LVL[id] = { ...o, art: true, preload(sc: Phaser.Scene) { loadArt(sc, o.lazy || W2); }, prepare(sc: Phaser.Scene) { worldAnims(sc); } };
  if (o.look) LOOK[id] = o.look;
}
// a pit from column a to z, and a wall of h blocks (w wide) standing on the ground: worlds 12 and 16 use them
export const pit = (b: LevelBuilder, a: number, z: number) => { for (let x = a; x <= z; x++) for (let y = b.G; y < ROWS; y++) b.set(x, y, '.'); };
export const wallUp = (b: LevelBuilder, x: number, h: number, w = 1) => { for (let c = x; c < x + w; c++) b.col(c, b.G - h, b.G - 1, 'S'); };
