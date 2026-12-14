// World 20 levels 96-100: layouts.
import { ROWS } from '../../engine/core';
import type { LvEntSpec } from '../shared/types';
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';

// gems along a chute, where the hero's body passes
function aqRideGems(b: LevelBuilder, pts: number[][], every = 2) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / every));
    for (let k = 1; k <= n; k++) b.ents.push({ type: 'd', x: x0 + (x1 - x0) * k / n - 0.5, row: y0 + (y1 - y0) * k / n - 1.6 });
  }
}

// ---------- 96: Вежа гірок (two tiers: a deck tower floor on row 4 over the pool floor; slides bring you down) ----------
export function buildLevel96() {
  const b = mk(200);
  const tier = (a: number, e: number) => { b.plat(a, e, 4, 'D'); b.plat(a, e, 5, 'C'); };
  const slide = (x: number) => b.ent('ride', x, 4, { pts: [[x, 4], [x + 3, 4.8], [x + 7, 6.6], [x + 10, 8.2], [x + 12, 8.8]] });
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 11);
  b.ent('afrog', 18); b.gems(20, 24, 8);
  b.plat(25, 27, 7, '='); tier(30, 62); b.ent('check', 32); b.ent('aocto', 46, 4); b.gems(34, 38, 3); b.ent('chest', 56, 4);
  b.ent('afrog', 40); b.gems(46, 50, 8); b.ent('apel', 52, 2);
  slide(63); aqRideGems(b, [[63, 4], [66, 4.8], [70, 6.6], [73, 8.2]], 2);
  b.ent('check', 78); b.ent('apel', 84, 4); b.ent('shower', 88); b.ent('afrog', 94); b.gems(96, 99, 7);
  b.plat(100, 102, 7, '='); tier(105, 140); b.ent('check', 107); b.ent('aocto', 114, 4); b.ent('aocto', 132, 4); b.gems(120, 126, 3); b.ent('chest', 137, 4);
  b.ent('afrog', 118); b.ent('afrog', 128); b.ent('shower', 110);
  slide(141); aqRideGems(b, [[141, 4], [144, 4.8], [148, 6.6], [151, 8.2]], 2);
  b.ent('check', 156); b.ent('apel', 162, 3); b.ent('shower', 166); b.ent('afrog', 172); b.ent('aocto', 180); b.gems(184, 188, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вежа гірок') };
}

// ---------- 97: Гірка з кранами (towers, long chutes over a pit with forks; the tap picks the branch) ----------
export function buildLevel97() {
  const b = mk(220);
  const tower = (x: number) => { b.plat(x - 4, x - 3, 7, '='); for (let c = x; c <= x + 2; c++) { b.set(c, 4, 'D'); b.col(c, 5, 8, 'H'); } };
  const ride = (pts: number[][], forks: NonNullable<LvEntSpec['forks']>) => {
    b.ent('ride', pts[0][0], 4, { pts, forks });
    // gems show the good way: along the main chute right after each fork
    let k = 0; for (const f of forks) { aqRideGems(b, pts.slice(f.at, f.at + 3), 2.4); k++; }
    if (!k) aqRideGems(b, pts, 3);
  };
  const pit = (a: number, e: number) => (b.pools = b.pools || []).push({ x0: a, x1: e, base: 11.3, amp: 0, deadly: true });
  b.ground(0, 19); b.ent('start', 3); b.gems(6, 9, 7); b.ent('afrog', 12); tower(16);
  ride([[19, 4], [23, 5], [27, 6], [31, 6.5], [35, 5.5], [39, 5], [43, 5.5], [46, 6], [50, 7], [54, 7.6], [58, 8.2], [60, 8.7]],
    [{ at: 3, alt: [[34, 8], [37, 9.2]], good: false }, { at: 7, alt: [[49, 4.5], [52, 4]] }]);
  pit(20, 60);
  b.ground(61, 99); b.ent('check', 63); b.ent('shower', 67); b.ent('afrog', 72); b.ent('aocto', 82); b.gems(76, 79, 7); b.ent('chest', 86); tower(92);
  ride([[95, 4], [99, 5], [102, 5.5], [106, 4.6], [110, 4], [113, 4.2], [117, 6], [121, 7], [124, 7.2], [128, 6.2], [132, 6.6], [136, 8], [139, 8.7]],
    [{ at: 2, alt: [[105, 7.5], [108, 8.6]], good: false }, { at: 5, alt: [[116, 2.8], [119, 2.5]], good: false }, { at: 8, alt: [[127, 8.6], [130, 9.2]] }]);
  pit(96, 139);
  b.ground(140, 219); b.ent('check', 142); b.ent('apel', 150, 3); b.ent('afrog', 156); b.ent('shower', 160); b.ent('aocto', 166); tower(172);
  ride([[175, 4], [179, 5.2], [182, 5.6], [186, 6.6], [190, 7], [193, 7.2], [197, 6], [201, 5.6], [205, 7], [208, 8.7]],
    [{ at: 2, alt: [[185, 3.6], [188, 3.2]], good: false }, { at: 5, alt: [[196, 8.8], [199, 9.4]], good: false }]);
  for (let x = 176; x <= 208; x++) for (let y = 9; y < ROWS; y++) b.set(x, y, '.');
  pit(176, 208);
  b.ent('check', 211); b.gems(212, 214, 7); b.ent('end', 216);
  return { W: b.W, grid: b.grid, ents: b.ents, pools: b.pools, name: tr('Гірка з кранами') };
}

// ---------- 98: Хвильовий басейн (two long pools: low bridges you pass in a trough, mats you reach from a crest) ----------
export function buildLevel98() {
  const b = mk(200), pools: { x0: number; x1: number; base: number; amp: number }[] = [];
  const pool = (a: number, e: number) => { pools.push({ x0: a, x1: e, base: 9.6, amp: 48 }); b.ent('wmach', a - 1, 9); };
  const bridge = (a: number, e: number) => b.plat(a, e, 6, 'D');
  b.ground(0, 20); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 9); b.ent('afrog', 15);
  pool(21, 80);
  bridge(33, 38); b.gems(33, 38, 9); b.plat(45, 48, 5, '='); b.gems(45, 48, 4); b.ent('aotter', 52, 10);
  bridge(57, 62); b.plat(67, 70, 5, '='); b.ent('chest', 69, 5); b.ent('aotter', 75, 10);
  b.ground(81, 100); b.ent('check', 83); b.ent('afrog', 88); b.ent('apel', 92, 3); b.ent('aocto', 97);
  pool(101, 170);
  bridge(112, 117); b.gems(112, 117, 9); b.ent('aotter', 120, 10); b.plat(124, 127, 5, '='); b.plat(130, 133, 4, '='); b.gems(130, 133, 3);
  b.ent('apel', 136, 2); bridge(140, 146); b.ent('aotter', 150, 10); b.plat(155, 158, 5, '='); b.gems(155, 158, 4); b.ent('aotter', 162, 10);
  b.ground(171, 199); b.ent('check', 172); b.ent('shower', 176); b.ent('afrog', 182); b.gems(184, 188, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, pools, name: tr('Хвильовий басейн') };
}

// ---------- 99: Пінна вечірка (walls and rooms of foam: the jet eats a way, cannons blow the foam back) ----------
export function buildLevel99() {
  const b = mk(200), G = b.G;
  const foam = (a: number, e: number, r0: number, r1: number) => { for (let x = a; x <= e; x++) for (let r = r0; r <= r1; r++) b.ent('foam', x, r); };
  const cannon = (x: number, row: number, dir: number, x0: number, x1: number) => b.ent('fcannon', x, row, { dir, x0, x1 });
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 10);
  foam(16, 17, 4, 8); b.ent('afrog', 21); b.gems(22, 25, 8);
  // a room under a deck roof, full of foam: the cannon in the roof keeps filling it
  b.plat(29, 44, 2, 'H'); foam(30, 33, 3, 8); foam(34, 38, 3, 5); foam(39, 42, 3, 8); cannon(36, 2, 1, 30, 42); b.ent('shower', 35); b.ent('afrog', 37); b.gems(34, 37, 8);
  b.ent('check', 49); b.ent('shower', 52); b.ent('aocto', 58);
  // a pit with a foam floor: shoot the walls on it, never the floor
  for (let x = 62; x <= 75; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.');
  foam(62, 75, 9, 9); foam(66, 66, 5, 8); foam(71, 71, 5, 8); cannon(61, 4, 1, 62, 75); b.gems(67, 70, 7);
  b.ent('check', 78); b.ent('apel', 84, 3); b.ent('shower', 88);
  b.plat(95, 121, 2, 'H'); foam(96, 99, 3, 8); foam(100, 104, 3, 5); foam(105, 108, 3, 8); foam(109, 113, 3, 5); foam(114, 117, 3, 8); foam(118, 120, 3, 5); cannon(102, 2, 1, 96, 108); cannon(111, 2, 1, 109, 120); b.ent('shower', 101); b.ent('afrog', 103); b.ent('shower', 110); b.ent('aocto', 112); b.ent('chest', 119); b.gems(100, 103, 8);
  b.ent('check', 124); b.ent('shower', 127); b.ent('afrog', 130); foam(136, 137, 4, 8); cannon(134, 3, 1, 136, 137);
  // two ways: over the deck (a foam wall up there) or under it (another wall)
  b.plat(140, 141, 7, '='); b.ent('shower', 142); b.plat(144, 170, 4, 'D'); b.plat(144, 170, 5, 'C'); foam(152, 153, 0, 3); foam(158, 159, 6, 8); b.gems(155, 165, 3); b.ent('chest', 166, 4); b.ent('afrog', 164);
  b.ent('check', 174); b.ent('afrog', 180); b.gems(184, 188, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пінна вечірка') };
}

// ---------- 100: Акула-Задира (boss) ----------
// The arena is a wave pool. The shark swims, spits balls of water and slaps the water with her tail: a big wave
// lifts the hero high. A jump on her back (a blue arrow blinks over it) stuns her: stars spin over her head, and then a
// water jet hurts her. Three times, and she is beaten.
export function buildLevel100() {
  const b = mk(150), pools = [{ x0: 44, x1: 58, base: 9.6, amp: 40 }, { x0: 101, x1: 141, base: 9.6, amp: 40 }];
  b.ground(0, 43); b.ent('start', 3); b.gems(6, 9, 7); b.ent('shower', 9); b.ent('afrog', 16); b.ent('aocto', 26); b.ent('check', 30); b.ent('apel', 38, 3);
  b.ent('aotter', 51, 10); b.gems(47, 55, 6);
  b.ground(59, 100); b.ent('check', 61); b.ent('afrog', 70); b.ent('aocto', 80); b.ent('shower', 90); b.ent('check', 96);
  b.ent('ashark', 132, 10);
  b.ground(142, 149); b.ent('end', 145);
  return { W: b.W, grid: b.grid, ents: b.ents, pools, name: tr('Акула-Задира'), arena: { x0: 101, x1: 141, trigger: 104 } };
}
