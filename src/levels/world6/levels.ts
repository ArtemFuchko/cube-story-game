// World 6 levels 26-30: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';

function barrier(b: LevelBuilder, x: number) { b.plat(x, x + 1, 6, 'R'); b.ent('barrier', x); }

// ---------- 26: Під мостом (two tiers: the deck above, the embankment below; openings with one step each) ----------
// Rows: ground 10, steps 6, deck 2 — three free rows under every platform (the hero is 2.3 rows tall), every jump is 4 rows.
export function buildLevel26() {
  const b = mk(200, 10), G = 10;
  b.ground(0, 199, '#', G); b.ent('start', 3, G); b.gems(5, 7, 9);
  const opens = [24, 62, 100, 138, 176];
  let a = 30 - 22;
  for (const o of opens) { b.plat(a, o - 1, 2); a = o + 5; b.plat(o + 1, o + 2, 6); b.gems(o + 1, o + 2, 5); }
  b.plat(a, 199, 2);
  // the deck (top path): gems, chests, a few bins
  b.gems(10, 20, 1); b.ent('chest', 16, 2); b.gems(34, 44, 1); b.ent('bin', 50, 2); b.gems(70, 80, 1); b.ent('chest', 88, 2); b.ent('bin', 94, 2);
  b.gems(108, 118, 1); b.ent('bin', 126, 2); b.gems(146, 156, 1); b.ent('chest', 164, 2); b.gems(184, 192, 1);
  // the embankment (bottom path): rats, puddles, checkpoints
  b.ent('rat', 14, G); b.ent('puddle', 20, G); b.ent('check', 30, G); b.ent('rat', 40, G); b.ent('puddle', 46, G); b.ent('bigrat', 54, G);
  b.ent('check', 68, G); b.ent('rat', 78, G); b.ent('puddle', 84, G); b.ent('bin', 90, G); b.ent('check', 106, G); b.ent('rat', 114, G); b.ent('rat', 120, G);
  b.ent('puddle', 128, G); b.ent('bigrat', 132, G); b.ent('check', 144, G); b.ent('rat', 152, G); b.ent('bin', 160, G); b.ent('puddle', 168, G); b.ent('rat', 184, G);
  b.gems(30, 34, 9); b.gems(106, 110, 9); b.gems(186, 190, 9);
  b.ent('end', 196, G);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Під мостом') };
}

// ---------- 27: Зустрічна смуга (mode traffic) ----------
// cars come toward the hero inside a road segment and flash their lights first: jump over them or bounce off the roof.
export function buildLevel27() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 8, 7);
  const islands = [12, 48, 86, 124, 162];
  for (const x of islands) { b.ground(x, x + 3, '=', 8); b.ent('check', x + 2, 8); }
  for (let k = 0; k < islands.length; k++) { const a = islands[k] + 4, e = (islands[k + 1] || 196) - 1; b.ent('lane', a, G, { a, e, gap: [3000, 2500, 2200, 1900, 1700][k] }); }
  for (const [x, r] of [[22, 6], [34, 6], [60, 5], [72, 6], [98, 6], [110, 5], [136, 6], [148, 6], [174, 5], [186, 6]]) { b.plat(x, x + 3, r); b.gems(x, x + 3, r - 1); }
  b.ent('chest', 36, 6); b.ent('chest', 112, 5); b.ent('pigeon', 66, 3); b.ent('pigeon', 140, 3); b.ent('pigeon', 180, 2);
  b.ent('hydrant', 52, G, { dir: 1 }); b.ent('hydrant', 128, G, { dir: 1, delay: 900 });
  b.ent('end', 196);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Зустрічна смуга') };
}

// ---------- 28: Люки (street → sewer → flooded tunnel → sewer → street) ----------
// A manhole drops the hero into the next area at once (no loading). In the flooded tunnel he swims: air pipes on the
// floor refill the air bar, floating junk hurts on touch, a lit hole in the ceiling with rising chevrons leads out.
export function buildLevel28() {
  const b = mk(300), G = b.G;
  const sewer = (a: number, e: number) => { b.ent('zone', a, G, { a, e, key: 'w6_sewerbg' }); b.ceil(a, e, 1, 'C'); for (let x = a; x <= e; x++) for (let y = G; y < ROWS; y++) b.set(x, y, 'H'); b.col(a - 1, 0, ROWS - 1, 'S'); b.col(e + 1, 0, ROWS - 1, 'S'); };
  const flood = (a: number, e: number, exitX: number) => { b.ent('zone', a, G, { a, e, key: 'w6_flood' }); b.ent('flood', a, G, { a, e }); for (let x = a; x <= e; x++) { if (Math.abs(x - exitX) > 1) b.set(x, 0, 'C'); for (let y = 10; y < ROWS; y++) b.set(x, y, 'H'); }
    b.col(a - 1, 0, ROWS - 1, 'S'); b.col(e + 1, 0, ROWS - 1, 'S'); };
  // street
  b.ground(0, 30); b.ent('start', 3); b.gems(6, 8, 7); b.ent('rat', 14); b.plat(18, 21, 5); b.ent('chest', 20, 5); b.ent('bin', 24); b.ent('manhole', 28, G, { to: 'a' });
  // sewer 1
  sewer(34, 80); b.ent('manholex', 36, G, { id: 'a' }); b.ent('check', 38); b.ent('rat', 44); b.plat(48, 51, 5, 'H'); b.gems(48, 51, 4); b.ent('sludge', 56);
  b.ent('rat', 62); b.plat(66, 69, 5, 'H'); b.ent('chest', 68, 5); b.gems(70, 73, 7); b.ent('manhole', 77, G, { to: 'b' });
  // flooded tunnel (long): air pipes, floating junk, weave between pillars
  flood(84, 170, 167); b.ent('spot', 86, 3, { id: 'b' });
  b.ent('airpipe', 90, 10); b.ent('junk', 96, 6, { k: 'w6_can' }); b.gems(98, 101, 3); b.col(104, 1, 5); b.ent('junk', 108, 8, { k: 'w6_bag' });
  b.ent('airpipe', 112, 10); b.ent('airck', 114, 6); b.ent('junk', 118, 4, { k: 'w6_cone', rot: 1.2 }); b.col(122, 6, 9); b.gems(122, 122, 3);
  b.ent('junk', 127, 7, { k: 'w6_can', rot: 0.5 }); b.ent('airpipe', 131, 10); b.ent('chest', 134, 10); b.ent('junk', 138, 3, { k: 'w6_bag' }); b.col(142, 1, 4); b.col(142, 8, 9);
  b.gems(141, 143, 6); b.ent('airpipe', 147, 10); b.ent('airck', 150, 5); b.ent('junk', 154, 6, { k: 'w6_cone', rot: -0.6 }); b.ent('junk', 159, 3, { k: 'w6_can' });
  b.ent('airpipe', 162, 10); b.gems(164, 166, 5); b.ent('surface', 167, 1, { to: 'c' });
  // sewer 2
  sewer(176, 222); b.ent('spot', 178, G, { id: 'c' }); b.ent('check', 180); b.ent('sludge', 188); b.plat(192, 195, 5, 'H'); b.gems(192, 195, 4); b.ent('rat', 200); b.ent('rat', 206);
  b.ent('chest', 212); b.ent('exitpad', 219, G, { to: 'd' });
  // street again
  b.ground(226, 299); b.ent('manholex', 228, G, { id: 'd' }); b.ent('check', 230); b.ent('pigeon', 240, 3); b.ent('bin', 248); b.plat(254, 257, 5); b.gems(254, 257, 4);
  b.ent('rat', 262); b.ent('bigrat', 272); b.ent('chest', 280); b.gems(284, 288, 7); b.ent('end', 294);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Люки') };
}

// ---------- 29: Скейт містом (mode ride) ----------
export function buildLevel29() {
  const b = mk(240), G = b.G;
  b.ground(0, 40); b.ent('start', 3); b.gems(8, 12, 7); b.ent('cone', 24); b.gems(23, 25, 6); barrier(b, 32); b.gems(31, 34, 8);
  b.ground(44, 74); b.ent('check', 46); b.ent('parked', 54, G, { kind: 1 }); b.gems(53, 55, 5); b.ent('cone', 64); barrier(b, 68); b.ent('rat', 72); b.ent('pigeon', 60, 2);
  b.ground(78, 110); b.ent('check', 80); b.ground(86, 92, '=', 8); b.gems(86, 92, 7); b.ent('cone', 98); b.ent('parked', 104, G, { kind: 2 }); b.gems(103, 105, 5);
  b.ground(114, 116); b.ground(120, 150); b.ent('check', 122); barrier(b, 128); b.gems(127, 130, 8); b.ent('cone', 136); b.ent('cone', 142); b.ent('rat', 147); b.ent('pigeon', 138, 2);
  b.ground(154, 186); b.ent('check', 156); b.ent('parked', 164, G, { kind: 0 }); barrier(b, 172); b.ground(178, 182, '=', 8); b.gems(178, 182, 7);
  b.ground(190, 239); b.ent('check', 192); b.ent('cone', 200); barrier(b, 208); b.ent('parked', 216, G, { kind: 1 }); b.gems(220, 226, 7); b.ent('rat', 228); b.ent('pigeon', 222, 2);
  b.ent('end', 234);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Скейт містом') };
}

// ---------- 30: Будмайданчик (crane hooks over the pits, then down a manhole into the throne hall: boss Rat King) ----------
export function buildLevel30() {
  const b = mk(170), G = b.G;
  b.ground(0, 16); b.ent('start', 3); b.gems(6, 8, 7); b.ent('rat', 12);
  b.ent('hook', 17, 5, { a: 17, e: 25 }); b.gems(20, 22, 4);
  b.ground(27, 44); b.ent('check', 28); b.ent('bin', 34); b.plat(37, 40, 5, '='); b.ent('chest', 39, 5); b.ent('bigrat', 42);
  b.ent('hook', 45, 4, { a: 45, e: 56 }); b.gems(49, 52, 3);
  b.ground(58, 72); b.ent('check', 59); b.ent('pigeon', 64, 2); b.plat(68, 70, 5, '='); b.gems(68, 70, 4);
  b.ent('hook', 73, 5, { a: 73, e: 80 }); b.ground(82, 84, '=', 7); b.ent('hook', 85, 4, { a: 85, e: 94 }); b.gems(88, 90, 3);
  b.ground(96, 112); b.ent('check', 98); b.ent('chest', 104); b.ent('rat', 107); b.ent('manhole', 110, G, { to: 'h' });
  // throne hall: closed on both sides, grate shelves on row 5 (three free rows under them), the king's manholes in the ceiling
  b.col(115, 0, ROWS - 1, 'S'); b.ent('zone', 116, G, { a: 116, e: 160, key: 'w6_throne' }); b.ceil(116, 160, 1, 'C');
  for (let x = 116; x <= 160; x++) for (let y = G; y < ROWS; y++) b.set(x, y, 'H');
  b.plat(117, 120, 5, 'G'); b.plat(151, 154, 5, 'G'); b.col(161, 0, ROWS - 1, 'S');
  b.ent('spot', 118, G, { id: 'h' }); b.ent('ratking', 148);
  b.ent('end', 158);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Будмайданчик'), arena: { x0: 117, x1: 155, trigger: 121 } };
}
