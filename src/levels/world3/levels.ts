// World 3 levels 11-15: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';

// ---------- 11: Санчата з гори (mode ride) ----------
export function buildLevel11() {
  const b = mk(230);
  b.ground(0, 30); b.ent('start', 3); b.gems(8, 10, 7);
  b.ent('tree', 24); b.gems(23, 25, 5);
  b.ground(34, 60); b.ent('tree', 40); b.ent('stray', 47); b.ground(52, 55, '#', 8); b.gems(52, 55, 6); b.ent('snowroll', 58);
  b.ground(64, 90); b.ent('check', 65); b.ent('tree', 72); b.ent('tree', 80); b.gems(70, 74, 6); b.ent('iceslime', 86);
  b.ground(95, 98); b.ground(102, 130); b.ent('tree', 110); b.ent('snowroll', 124); b.ent('stray', 118); b.gems(104, 106, 6);
  b.ground(134, 160); b.ent('check', 135); b.ground(140, 146, '#', 8); b.ent('tree', 152); b.gems(141, 145, 5); b.ent('snowroll', 158);
  b.ground(164, 167); b.ground(171, 229); b.ent('tree', 178); b.ent('stray', 186); b.ent('tree', 194); b.gems(198, 202, 7); b.ent('snowroll', 206); b.ent('iceslime', 212);
  b.ent('end', 224);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сноуборд з гори') };
}

// ---------- 12: Крижане озеро (mode ice) ----------
export function buildLevel12() {
  const b = mk(180), G = b.G;
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 8, 7); b.ent('stray', 12);
  b.pool(15, 40, 'W', G + 1); b.plat(15, 40, G, 'I'); b.gems(20, 22, 7); b.ent('iceslime', 26); b.gems(33, 35, 7);
  b.ground(41, 52); b.ent('check', 42); b.ent('stray', 48); b.ent('chest', 51);
  b.pool(53, 80, 'W', G + 1); b.plat(53, 58, G, 'I'); b.plat(61, 63, 7, 'I'); b.plat(66, 69, 5, 'I'); b.gems(66, 69, 4); b.plat(72, 74, 7, 'I'); b.plat(77, 80, G, 'I'); b.ent('iceslime', 78, G);
  b.ground(81, 96); b.ent('check', 82); b.ent('stray', 88); b.plat(90, 93, 6, '#'); b.ent('chest', 92, 6); b.ent('iceslime', 95);
  b.pool(97, 130, 'W', G + 1); for (const [a, c, r] of [[97, 100, G], [103, 105, 8], [108, 110, 7], [113, 116, 8], [119, 121, 7], [124, 126, 8], [128, 130, G]]) b.plat(a, c, r, 'I');
  b.gems(108, 110, 6); b.gems(119, 121, 6); b.ent('stray', 114, 8);
  b.ground(131, 179); b.ent('check', 132); b.ent('iceslime', 138); b.ent('stray', 144); b.ent('chest', 150); b.ent('iceslime', 156); b.gems(160, 164, 7); b.ent('stray', 166);
  b.ent('end', 174);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижане озеро') };
}

// ---------- 13: Вагонетка в шахті (mode ride) ----------
export function buildLevel13() {
  const b = mk(240), G = b.G;
  b.ceil(0, 239, 0);
  b.ground(0, 30, '='); b.ground(0, 30, '#', G + 1); b.ent('start', 3); b.gems(8, 12, 7); b.ceil(20, 23, 6); b.gems(20, 23, 8);
  b.ground(34, 52, '='); b.ground(34, 52, '#', G + 1); b.ent('bat', 42, 4); b.gems(44, 46, 6);
  b.ground(55, 62, '#', 7); b.plat(55, 62, 7, '='); b.gems(56, 61, 5); b.ground(63, 80, '='); b.ground(63, 80, '#', G + 1); b.ent('check', 66); b.ceil(72, 76, 6); b.gems(72, 76, 8);
  b.ground(84, 100, '='); b.ground(84, 100, '#', G + 1); b.ent('spider', 92); b.ent('bat', 97, 3);
  b.ground(103, 110, '#', 6); b.plat(103, 110, 6, '='); b.gems(104, 109, 4); b.ground(111, 130, '='); b.ground(111, 130, '#', G + 1); b.ent('check', 114); b.ceil(120, 125, 6); b.ent('slime', 128);
  b.ground(134, 140, '='); b.ground(134, 140, '#', G + 1); b.ground(144, 150, '='); b.ground(144, 150, '#', G + 1); b.ground(154, 175, '='); b.ground(154, 175, '#', G + 1); b.ent('check', 156); b.ent('golem', 166); b.ceil(170, 173, 6);
  b.ground(179, 239, '='); b.ground(179, 239, '#', G + 1); b.ent('bat', 186, 4); b.gems(190, 196, 7); b.ceil(200, 205, 6); b.gems(200, 205, 8); b.ent('spider', 212);
  b.ent('end', 232);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вагонетка в шахті') };
}

// ---------- 14: Тиха фортеця (mode stealth) ----------
export function buildLevel14() {
  const b = mk(190), G = b.G;
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7);
  b.ent('hide', 14); b.ent('sguard', 22, G, { range: 4 }); b.ent('hide', 30); b.gems(25, 27, 7);
  b.plat(34, 38, 6); b.ent('chest', 36, 6); b.ent('check', 42); b.ent('hide', 48); b.ent('sguard', 56, G, { range: 5 }); b.ent('hide', 63);
  b.plat(66, 70, 6); b.gems(66, 70, 5); b.ent('sguard', 74, G, { range: 3 }); b.ent('hide', 80); b.ent('check', 84);
  b.ent('hide', 90); b.ent('sguard', 98, G, { range: 5 }); b.ent('sguard', 104, G, { range: 3 }); b.ent('hide', 108); b.gems(110, 112, 7); b.ent('chest', 114);
  b.ent('check', 118); b.plat(122, 126, 6); b.ent('sguard', 124, 6, { range: 2 }); b.ent('hide', 130); b.ent('sguard', 138, G, { range: 5 }); b.ent('hide', 145);
  b.ent('check', 150); b.ent('sguard', 158, G, { range: 4 }); b.ent('hide', 165); b.ent('sguard', 172, G, { range: 4 }); b.ent('hide', 178); b.gems(180, 182, 7);
  b.ent('end', 186);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тиха фортеця') };
}

// ---------- 15: Крижаний Голем (boss) ----------
export function buildLevel15() {
  const b = mk(150), G = b.G;
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 8, 7); b.ent('stray', 12);
  b.pool(15, 18, 'W'); b.plat(16, 17, 7, 'I'); b.ent('d', 16, 6);
  b.ground(19, 36); b.ent('chest', 22); b.ent('iceslime', 26); b.plat(29, 33, 6, 'I'); b.gems(30, 32, 5); b.ent('stray', 35);
  b.pool(37, 40, 'W'); b.plat(38, 39, 7, 'I');
  b.ground(41, 58); b.ent('check', 42); b.gems(46, 47, 7); b.ent('stray', 50); b.plat(53, 55, 6); b.ent('chest', 54, 6);
  b.pool(59, 70, 'W'); b.plat(59, 62, 8, 'I'); b.plat(66, 70, 8, 'I'); b.ent('iceslime', 68, 8); b.gems(63, 64, 6);
  b.ground(71, 90); b.ent('check', 72); b.ent('stray', 78); b.plat(81, 84, 6, 'I'); b.gems(82, 83, 5); b.ent('iceslime', 86); b.ent('chest', 89);
  b.pool(91, 94, 'W'); b.plat(92, 93, 7, 'I');
  b.ground(95, 118); b.ent('stray', 100); b.gems(103, 104, 7); b.ent('iceslime', 108); b.ent('stray', 112); b.ent('check', 116);
  b.ground(119, 143, 'D'); for (let x = 119; x <= 143; x++) for (let y = G + 1; y < ROWS; y++) b.set(x, y, 'H');
  b.plat(123, 124, 7); b.plat(129, 131, 7); b.plat(137, 138, 7); b.plat(126, 127, 5); b.plat(134, 135, 5); b.plat(130, 131, 3);
  b.ent('icegolem', 134);
  b.ground(144, 149); b.ent('end', 147);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижаний Голем'), arena: { x0: 119, x1: 143, trigger: 121 } };
}
