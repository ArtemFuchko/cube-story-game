// World 17 levels 81-85: layouts.
import { ROWS, TILE } from '../../engine/core';
import { mk } from '../shared/builder';

// ---------- 81-84 layouts ----------
export function buildLevel81() {
  const b = mk(200), G = b.G;
  const pit = (a: number, e: number) => { for (let x = a; x <= e; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.'); };
  const tier = (a: number, e: number, top: number) => { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); };
  // gems over a pit sit on the rider's path: the same arc as the sheep hop (140 px up), centred on Sava riding it
  const arcGems = (a: number, e: number) => { const h0 = a * TILE - 130, h1 = (e + 1) * TILE + 90; for (let c = a + 1; c < e; c++) b.gems(c, c, Math.round((296 - 140 * Math.sin(Math.PI * (c * TILE + TILE / 2 - h0) / (h1 - h0)) - TILE / 2) / TILE)); };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('sleepw', 15); tier(18, 23, 5); b.gems(18, 23, 4); b.ent('chest', 22, 5);
  b.ent('sheep', 29, G, { to: 50, pits: [[37, 44]] }); pit(37, 44); arcGems(37, 44);
  b.ent('check', 53); b.ent('nbat', 59, 5); b.ent('alarmc', 64); tier(68, 78, 5); b.gems(69, 77, 4); b.plat(72, 75, 2, '='); b.gems(72, 75, 1); b.ent('chest', 76, 5);
  b.ent('dblot', 82); b.ent('sheep', 87, G, { to: 112, pits: [[95, 103]] }); pit(95, 103); arcGems(95, 103);
  b.ent('check', 115); b.ent('sleepw', 120); b.ent('nbat', 126, 4); tier(130, 140, 6); b.plat(133, 137, 3, 'H'); b.gems(133, 137, 2); b.ent('alarmc', 136, 6);
  b.ent('sheep', 146, G, { to: 182, pits: [[154, 161], [170, 177]] }); pit(154, 161); pit(170, 177); arcGems(154, 161); arcGems(170, 177);
  b.ent('check', 185); b.ent('dblot', 189); b.gems(190, 193, 7); b.ent('end', 196);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Рахуємо овечок') };
}
export function buildLevel82() {
  const b = mk(24);
  b.ent('start', 12, 4);
  const fall: { k: string; x: number; d: number }[] = [], depth = 9200;
  for (let d = 700; d < depth - 500; d += 560) {
    const i = d / 560 | 0, side = (i * 7) % 5;
    fall.push({ k: 'th', x: 3 + side * 4, d });
    if (i % 3 === 1) fall.push({ k: 'pl', x: 21 - side * 3, d: d + 260 });
    for (let g = 0; g < 3; g++) fall.push({ k: 'gem', x: (5 + side * 4 + 8) % 22 + 1, d: d + 180 + g * 70 });
  }
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Падіння крізь сон'), fall, depth };
}
export function buildLevel83() {
  const b = mk(200), G = b.G;
  const pit = (a: number, e: number) => { for (let x = a; x <= e; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.'); };
  const dp = (x: number, row: number, w: number) => b.ent('swp', x, row, { set: 'd', w }), rp = (x: number, row: number, w: number) => b.ent('swp', x, row, { set: 'r', w });
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  // a pit with a dream bridge
  pit(16, 23); dp(16, 8, 8); b.gems(17, 22, 7); rp(18, 5, 3); b.gems(18, 20, 4);
  // a wall: only the waking shelves lead over it; the moon button stands before the stairs, another one after the wall
  b.ent('moonb', 28, 7); rp(30, 7, 2); rp(32, 5, 2); b.col(36, 3, 8, 'S'); b.gems(34, 37, 2); b.ent('chest', 34, 5);
  b.ent('moonb', 40, 7); b.ent('check', 42); b.ent('sleepw', 46);
  // a long pit: dream, button in the air (jump through it), waking, button, dream
  pit(52, 70); dp(52, 7, 3); b.ent('moonb', 56, 3); rp(57, 7, 3); b.ent('moonb', 61, 3); dp(62, 7, 3); b.ent('moonb', 66, 3); rp(67, 7, 4);
  b.gems(52, 54, 6); b.gems(57, 59, 6); b.gems(62, 64, 6); b.ent('moonb', 73, 7);
  b.ent('check', 76); b.ent('nbat', 80, 4); b.ent('alarmc', 84); b.plat(88, 92, 5, 'D'); b.plat(88, 92, 6, 'S'); b.ent('chest', 90, 5);
  // up the waking shelves to a high ledge, across on dream clouds
  b.ent('moonb', 96, 7); rp(98, 7, 2); rp(100, 5, 2); rp(102, 3, 3); b.gems(102, 104, 2); dp(106, 3, 3); b.ent('moonb', 105, 1);
  pit(108, 120); dp(109, 5, 3); dp(114, 6, 3); dp(119, 7, 2); b.gems(109, 111, 4); b.gems(114, 116, 5);
  b.ent('check', 124); b.ent('dblot', 128); b.ent('sleepw', 134);
  pit(140, 156); b.ent('moonb', 138, 7); rp(140, 8, 3); b.ent('moonb', 145, 4); dp(146, 8, 3); b.ent('moonb', 151, 4); rp(152, 8, 4); b.gems(146, 148, 7);
  b.ent('moonb', 159, 7); b.ent('check', 162); b.ent('nbat', 168, 4); b.ent('dblot', 174); b.ent('alarmc', 180);
  b.gems(184, 188, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сон і ява') };
}
export function buildLevel84() {
  const b = mk(190);
  // the shell: walls of drawers, a low door on the left, a high door on the right (it needs the turned shelf)
  const room = (xl: number, cells: number[][]) => {
    const n = 7, xr = xl + n + 1;
    for (let x = xl; x <= xr; x++) b.set(x, 1, 'S');
    b.col(xl, 1, 5, 'S'); b.col(xr, 1, 2, 'S'); b.col(xr, 6, 8, 'S');
    b.ent('troom', xl, 2, { n, cells });
  };
  const col = (c: number, r0 = 0, r1 = 6) => { const out: number[][] = []; for (let r = r0; r <= r1; r++) out.push([c, r]); return out; };
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 9, 7); b.ent('sleepw', 14);
  room(20, col(4)); b.gems(30, 32, 7);
  b.ent('check', 34); b.ent('alarmc', 40); b.plat(44, 48, 5, '='); b.gems(44, 48, 4); b.ent('nbat', 52, 4); b.ent('chest', 55);
  room(60, [...col(4), [1, 6], [2, 6]]); b.gems(70, 72, 7);
  b.ent('check', 75); b.ent('dblot', 80); b.ent('sleepw', 88); b.plat(92, 96, 5, '='); b.ent('chest', 94, 5); b.gems(98, 101, 7);
  room(104, [...col(4, 1), [1, 3]]); b.gems(114, 116, 7);
  b.ent('check', 119); b.ent('nbat', 124, 4); b.ent('alarmc', 130); b.ent('dblot', 136);
  room(142, [...col(4), [5, 6], [6, 6]]); b.gems(152, 154, 7);
  b.ent('check', 157); b.ent('sleepw', 164); b.plat(168, 172, 5, '='); b.gems(168, 172, 4); b.ent('chest', 176);
  b.gems(180, 183, 7); b.ent('end', 186);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Кімната-обертайка') };
}

// ---------- 85: Нічний Кошмар (boss) ----------
// A blanket ghost in a night cap. In turn: throws alarm clocks, tilts the room (everything slides), hides in the
// wardrobe and swaps sleep and wake. Hitting a pillow sends feathers at him: he sneezes and only then can be hit.
// Three sneezes (three thirds of the bar) beat him.
export function buildLevel85() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('sleepw', 18); b.ent('check', 26); b.plat(30, 34, 5, '='); b.ent('chest', 32, 5); b.ent('nbat', 40, 4); b.ent('alarmc', 46);
  b.ent('check', 56); b.ent('dblot', 64); b.gems(60, 64, 7); b.ent('chest', 74); b.ent('check', 90);
  b.ent('dpillow', 112); b.ent('dpillow', 131);
  b.ent('swp', 115, 6, { set: 'd', w: 3 }); b.ent('swp', 127, 6, { set: 'r', w: 3 }); b.ent('swp', 121, 4, { set: 'd', w: 2 });
  b.ent('nmare', 126);
  b.ent('end', 142);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Нічний Кошмар'), arena: { x0: 108, x1: 135, trigger: 110 } };
}
