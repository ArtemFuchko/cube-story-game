// World 16 levels 76-80: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';
import { pit, wallUp } from '../world12/levels';
import type { LevelBuilder } from '../shared/builder';

// ---------------- 76: snowball puzzles (mode snowball) ----------------
export function buildLevel76() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 8, 7);
  // 1. roll the ball on snow until it is big, use it as a step up a 5-row ledge
  b.ent('aball', 10); for (let c = 30; c <= 36; c++) b.col(c, G - 5, G - 1, 'S'); b.plat(30, 36, G - 5, 'C'); b.gems(31, 35, G - 6);
  b.ent('aseal', 40);
  // 2. ice: the ball keeps its size; a plate opens the gate (bring the big ball)
  b.ent('check', 43); b.ent('aball', 45, G, { r: 26 });
  for (let c = 50; c <= 58; c++) { b.set(c, G, 'I'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'H'); }
  b.ent('aplate', 64, G, { id: 1 }); b.col(68, 0, G - 4, 'S'); b.ent('agate', 68, G, { id: 1 }); b.gems(70, 73, 7);
  b.ent('afox', 77); b.ent('check', 81);
  // 3. icicle bridge: a wide pit under an ice ceiling, knock the icicle down with a snowball
  pit(b, 87, 90); for (let c = 84; c <= 93; c++) b.col(c, 3, 5, 'S'); b.ent('aicicle', 88.5, G, { top: 6, pit: [87, 90] }); b.gems(87, 90, 6);
  b.ent('aowl', 98, 4); b.ent('check', 104);
  // 4. seesaw: a big ball on its left end lifts the right end, climb it to the high ledge with a chest
  b.ent('aball', 106, G, { r: 26 }); b.ent('asaw', 118, G); b.plat(122, 127, 4, 'C'); b.ent('chest', 125, 4); b.gems(122, 124, 3);
  b.ent('aseal', 132); b.ent('check', 136);
  // 5. snowman: push a ball into the two-ball snowman, he wakes up and holds the gate
  b.ent('aball', 139, G, { max: 30 }); b.ent('asnowman', 146, G, { id: 2 }); b.col(150, 0, G - 4, 'S'); b.ent('agate', 150, G, { id: 2 });
  b.ent('achick', 155); b.ent('afox', 162); b.ent('check', 166);
  // 6. last climb: a big ball to the ledge, the chick in ice on top
  b.ent('aball', 169, G, { r: 26 }); for (let c = 182; c <= 187; c++) b.col(c, G - 5, G - 1, 'S'); b.plat(182, 187, G - 5, 'C'); b.ent('achick', 185, G - 5);
  b.ent('aowl', 176, 3); b.gems(189, 192, 7);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сніжна куля') };
}

// ---------------- 77: ice maze (mode icemaze) ----------------
// a strip of ice floor
const iceFloor = (b: LevelBuilder, a: number, z: number) => { for (let c = a; c <= z; c++) { b.set(c, b.G, 'I'); for (let r = b.G + 1; r < ROWS; r++) b.set(c, r, 'H'); } };
const icePlat = (b: LevelBuilder, a: number, z: number, row: number) => { for (let c = a; c <= z; c++) b.set(c, row, 'I'); };
export function buildLevel77() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(5, 7, 7);
  // 1. a long ice run into a block: the hero stops only at the block, then hops over it
  iceFloor(b, 9, 26); b.col(27, G - 1, G - 1, 'S'); b.gems(12, 24, 8); iceFloor(b, 28, 40); wallUp(b, 41, 2);
  // 2. upper ice tier with one snow tile: stop on the snow to get the chest
  b.ent('check', 44); iceFloor(b, 45, 70); icePlat(b, 52, 64, 5); b.set(59, 5, '#'); b.ent('chest', 59, 5); b.gems(53, 57, 4);
  b.set(70, G - 1, 'S'); b.ent('aseal', 64);
  // 3. water in the middle of the ice: jump while sliding
  iceFloor(b, 71, 98); for (let c = 78; c <= 81; c++) { b.set(c, G, '.'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'W'); } b.gems(78, 81, 6);
  for (let c = 89; c <= 92; c++) { b.set(c, G, '.'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'W'); } b.gems(89, 92, 6); wallUp(b, 99, 2);
  // 4. a pocket: slide in, stop at the block, jump up to the ledge from there
  b.ent('check', 102); iceFloor(b, 103, 124); b.set(116, G - 1, 'S'); icePlat(b, 113, 118, 5); b.gems(113, 118, 4); wallUp(b, 125, 3);
  b.ent('aowl', 120, 3);
  // 5. zig-zag of blocks on ice, snow islands to rest
  b.ent('check', 128); iceFloor(b, 129, 170); for (const c of [138, 150, 162]) b.set(c, G - 1, 'S'); for (const c of [143, 144, 155, 156]) b.set(c, G, '#');
  icePlat(b, 145, 154, 5); b.gems(146, 153, 4); b.ent('aseal', 148); b.ent('afox', 166);
  b.ent('check', 174); iceFloor(b, 175, 188); b.set(189, G - 1, 'S'); b.gems(178, 186, 8);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижаний лабіринт') };
}

// ---------------- 78: iceberg climb (mode snowball, two tiers) ----------------
// lower way: drifting floes over the sea; upper way: a berg staircase, a ball to roll over the top to a high step
export function buildLevel78() {
  const b = mk(200), G = b.G;
  const sea = (a: number, z: number) => { for (let c = a; c <= z; c++) { b.set(c, G, '.'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'W'); } };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 8, 7); b.ent('aseal', 14);
  sea(20, 31); b.ent('mplat', 23, 8, { w: 3, dx: 6, spd: 70 }); b.gems(22, 29, 6);
  b.ent('check', 35); b.ent('afox', 40);
  // the berg: a snow top at row 4 over a low corridor (rows 6-8). Upper way: roll the ball on the snow onto the plate,
  // the gate opens to a chest. Lower way: floes at the waterline under the berg (no room to jump there)
  b.plat(45, 47, 6, 'C'); for (let c = 50; c <= 100; c++) { b.set(c, 4, '#'); b.set(c, 5, 'S'); }
  b.ent('aball', 53, 4, { r: 20 }); b.ent('aplate', 86, 4, { id: 1 }); b.col(92, 0, 0, 'S'); b.ent('agate', 92, 4, { id: 1 });
  b.gems(55, 62, 3); b.ent('chest', 96, 4); b.ent('aowl', 70, 1);
  sea(64, 77); b.ent('mplat', 69, 9, { w: 3, dx: 9, spd: 70 }); b.gems(66, 75, 8); b.ent('afox', 85);
  b.ent('check', 104); b.ent('aseal', 110);
  sea(116, 135); b.ent('mplat', 119, 8, { w: 3, dx: 5, spd: 60 }); b.ent('mplat', 129, 7, { w: 3, dx: 6, spd: 80 }); b.gems(118, 133, 5);
  b.ent('check', 139); b.plat(143, 147, 5, 'C'); b.gems(143, 147, 4); b.ent('afox', 152);
  sea(158, 177); b.ent('mplat', 161, 8, { w: 3, dx: 4, spd: 70 }); b.ent('mplat', 170, 7, { w: 3, dx: 4, spd: 90 }); b.ent('aowl', 167, 2); b.gems(160, 175, 6);
  b.ent('check', 181); b.gems(184, 188, 7);
  b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Айсберг угору') };
}

// ---------------- 79: belly slide (mode belly) ----------------
export function buildLevel79() {
  const b = mk(230), G = b.G;
  // pit under a low ice slab (rows 4..6): a jump hits the ceiling, the icicle bridge is the way
  const tunnel = (a: number, z: number) => { for (let c = a - 3; c <= z + 3; c++) b.col(c, 4, 6, 'S'); pit(b, a, z); b.ent('aicicle', (a + z) / 2, G, { top: 7, pit: [a, z] }); };
  b.ground(0, 229); b.ent('start', 3); b.gems(10, 14, 8);
  pit(b, 22, 24); b.gems(21, 25, 6); b.ent('aseal', 34, G, {}); b.gems(38, 42, 8);
  tunnel(52, 55); b.gems(49, 58, 8); b.ent('check', 62);
  b.ent('aowl', 72, 3); pit(b, 78, 80); b.gems(77, 81, 6); b.ent('aseal', 92);
  tunnel(104, 107); b.gems(100, 110, 8); b.ent('check', 114);
  b.set(122, G - 1, 'S'); b.gems(121, 123, 6); pit(b, 132, 134); b.ent('aowl', 140, 3); b.ent('aseal', 150);
  tunnel(160, 163); b.ent('check', 170); b.set(178, G - 1, 'S'); b.set(179, G - 1, 'S'); b.gems(177, 180, 6);
  pit(b, 188, 190); b.ent('aseal', 198); b.gems(204, 210, 8);
  b.ent('end', 222);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пузом з гірки') };
}

// ---------------- 80: boss Walrus Giant (mode snowball) ----------------
export function buildLevel80() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('aseal', 20); b.ent('afox', 30); b.plat(34, 37, 5, 'C'); b.gems(34, 37, 4); b.ent('check', 42);
  b.ent('aowl', 52, 3); b.ent('aseal', 62); b.ent('afox', 72); b.ent('check', 82); b.ent('aowl', 92, 3); b.ent('check', 104);
  iceFloor(b, 118, 139); b.ent('aball', 112, G, { r: 26 });
  b.ent('awalrus', 135, G);
  b.ent('end', 145);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Морж-Велетень'), arena: { x0: 108, x1: 140, trigger: 114 } };
}
