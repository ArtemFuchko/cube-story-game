// World 12 levels 56-60: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';

// ---------------- 56: the big book (mode books) ----------------
export const pit = (b: LevelBuilder, a: number, z: number) => { for (let x = a; x <= z; x++) for (let y = b.G; y < ROWS; y++) b.set(x, y, '.'); };
export function buildLevel56() {
  const b = mk(190), G = b.G;
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7);
  b.ent('tsoldier', 16); b.plat(20, 24, 5); b.gems(20, 24, 4); b.ent('tball', 28);
  pit(b, 33, 37); b.col(35, G + 1, ROWS - 1, 'S'); b.ent('tbook', 35); b.gems(33, 37, 7);
  b.ent('check', 41); b.ent('tjack', 47); b.plat(50, 53, 5, 'C'); b.ent('chest', 52, 5); b.plat(56, 59, 1, 'D'); b.gems(56, 59, 0);
  b.ent('tsoldier', 62); pit(b, 66, 68); b.gems(66, 68, 6); b.ent('tball', 73); b.plat(76, 80, 5); b.ent('ttop', 84);
  b.ent('check', 90); pit(b, 95, 99); b.col(97, G + 1, ROWS - 1, 'S'); b.ent('tbook', 97); b.gems(95, 99, 7);
  b.ent('tsoldier', 104); b.plat(108, 111, 5, 'C'); b.gems(108, 111, 4); b.ent('tjack', 115); b.ent('ttop', 122);
  b.ent('check', 128); b.plat(131, 134, 5); b.plat(137, 140, 1, 'D'); b.ent('chest', 139, 1); b.ent('tball', 136);
  pit(b, 145, 149); b.col(147, G + 1, ROWS - 1, 'S'); b.ent('tbook', 147); b.gems(145, 149, 7);
  b.ent('check', 153); b.ent('tsoldier', 160); b.ent('tsoldier', 166); b.gems(170, 174, 7); b.ent('ttop', 176);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Книжкова полиця') };
}

// ---------------- 57: bricks (mode bricks) ----------------
export const wallUp = (b: LevelBuilder, x: number, h: number, w = 1) => { for (let c = x; c < x + w; c++) b.col(c, b.G - h, b.G - 1, 'S'); };
export function buildLevel57() {
  const b = mk(190);
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('tbag', 10);
  wallUp(b, 16, 6, 2); b.gems(16, 17, 2); b.ent('tsoldier', 24);
  b.ent('tbag', 29); pit(b, 33, 40); b.gems(34, 39, 7); b.ent('check', 44);
  b.ent('tbag', 48); wallUp(b, 52, 6, 3); b.ent('chest', 53, 3); b.ent('tball', 60);
  b.ent('tbag', 64); wallUp(b, 68, 5); wallUp(b, 72, 7, 2); b.gems(72, 73, 1); b.ent('check', 78);
  b.ent('tsoldier', 84); b.ent('tbag', 90); pit(b, 94, 101); b.gems(95, 100, 6); b.ent('tjack', 106);
  b.ent('check', 111); b.ent('tbag', 114); wallUp(b, 118, 6, 2); b.ent('ttop', 126); b.ent('tbag', 131);
  pit(b, 135, 142); b.ent('check', 147); b.ent('tbag', 150); wallUp(b, 154, 7, 3); b.ent('chest', 155, 2);
  b.ent('tsoldier', 164); b.ent('tball', 170); b.gems(174, 178, 7);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Конструктор') };
}

// ---------------- 58: the RC car (mode rc) ----------------
export function buildLevel58() {
  const b = mk(190), G = b.G;
  const gate = (x: number, id: number) => { b.col(x, 0, G - 5, 'C'); b.ent('tgate', x, G, { id }); };
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('tsoldier', 15);
  b.ent('trc', 22, G, { id: 1 }); gate(28, 1); b.ent('tbutton', 32, G, { id: 1 }); b.gems(30, 34, 7);
  b.ent('check', 37); b.ent('tball', 44); b.plat(48, 51, 5); b.gems(48, 51, 4); b.ent('tjack', 55);
  b.ent('check', 60); b.ent('trc', 64, G, { id: 2 }); b.set(69, G - 1, 'S'); gate(73, 2); b.set(76, G - 1, 'S'); b.ent('tbutton', 79, G, { id: 2 });
  b.ent('ttop', 86); b.ent('check', 92); b.ent('tsoldier', 98); b.plat(102, 105, 5, 'C'); b.ent('chest', 104, 5);
  b.ent('trc', 110, G, { id: 3 }); pit(b, 114, 115); gate(119, 3); b.ent('tbutton', 124, G, { id: 3 }); b.gems(121, 126, 7);
  b.ent('check', 129); b.ent('tball', 136); b.ent('tsoldier', 144); b.ent('tjack', 152);
  b.ent('trc', 158, G, { id: 4 }); gate(164, 4); b.set(167, G - 1, 'S'); b.set(168, G - 1, 'S'); b.ent('tbutton', 171, G, { id: 4 });
  b.ent('ttop', 176); b.gems(178, 181, 7); b.ent('end', 185);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Машинка на пульті') };
}

// ---------------- 59: the pogo spring (mode pogo) ----------------
export function buildLevel59() {
  const b = mk(190);
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 10, 6);
  wallUp(b, 15, 2); b.ent('tball', 21); wallUp(b, 26, 5); b.gems(26, 26, 2); pit(b, 31, 35); b.gems(31, 35, 5);
  b.ent('check', 39); b.ent('ttop', 45); wallUp(b, 50, 2, 2); wallUp(b, 55, 5, 2); b.ent('chest', 56, 4);
  b.ent('tball', 62); pit(b, 66, 71); b.gems(66, 71, 4); b.ent('check', 75); b.ent('tsoldier', 81);
  wallUp(b, 86, 3); wallUp(b, 89, 5); pit(b, 92, 96); b.ent('tball', 101); b.ent('check', 106);
  b.gems(110, 113, 4); wallUp(b, 118, 5, 3); b.ent('ttop', 125); pit(b, 130, 135); b.gems(130, 135, 4);
  b.ent('check', 139); b.ent('tball', 144); b.ent('tsoldier', 150); wallUp(b, 155, 2); wallUp(b, 158, 5); b.ent('chest', 158, 4);
  pit(b, 163, 168); b.ent('tball', 172); b.gems(175, 179, 6); b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пружинка-стрибунець') };
}

// ---------------- 60: boss Plush Bear (mode bricks) ----------------
export function buildLevel60() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7); b.ent('tbag', 12);
  b.ent('tsoldier', 20); b.ent('tjack', 30); b.plat(34, 37, 5, 'C'); b.gems(34, 37, 4); b.ent('check', 42);
  b.ent('ttop', 50); b.ent('tball', 60); b.ent('tsoldier', 70); b.ent('check', 80); b.ent('tball', 90); b.ent('tsoldier', 98);
  b.ent('check', 104); b.ent('tbag', 108);
  // the arena floor is one row lower: the chest is 5 rows over it (one jump does not reach its top), the bear fits the screen
  for (let c = 110; c <= 139; c++) b.set(c, G, '.');
  for (let c = 131; c <= 136; c++) b.col(c, G - 4, G, 'H');
  b.ent('tbag', 116, G + 1); b.ent('tbag', 126, G + 1); b.ent('tbag', 138, G + 1); b.ent('tbear', 133.5, G - 4);
  b.ent('end', 145);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Плюшевий Ведмідь'), arena: { x0: 110, x1: 139, trigger: 113 } };
}
