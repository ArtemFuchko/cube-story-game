// World 4 levels 16-20: layouts.
import { mk } from '../shared/builder';

// ---------- 16: Острови в небі (mode lowgrav) ----------
export function buildLevel16() {
  const b = mk(200);
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7);
  b.ground(17, 24, '#', 8); b.gems(19, 22, 4); b.ent('ender', 22, 8);
  b.ent('mplat', 27, 7, { w: 3, dx: 6, spd: 90 }); b.ground(36, 46, '#', 7); b.ent('check', 37, 7); b.ent('chest', 44, 7);
  b.ground(52, 58, '#', 5); b.gems(53, 57, 3); b.ground(54, 60, '#', 10); b.ent('ender', 57, 10);
  b.ent('mplat', 64, 8, { w: 2, dy: 6, spd: 70 }); b.ground(69, 80, '#', 6); b.ent('phant', 74, 3); b.gems(71, 78, 4); b.ent('check', 70, 6);
  b.ent('mplat', 84, 6, { w: 3, dx: 8, spd: 110 }); b.ground(95, 104, '#', 8); b.ent('ender', 100, 8); b.ent('chest', 103, 8);
  b.ground(108, 112, '#', 6); b.ground(116, 120, '#', 4); b.gems(116, 120, 2); b.ground(116, 128, '#', 9); b.ent('check', 118, 9); b.ent('ender', 125, 9);
  b.ent('mplat', 131, 9, { w: 2, dx: 6, spd: 100 }); b.ent('mplat', 140, 6, { w: 2, dy: 5, spd: 80 }); b.ground(145, 160, '#', 7); b.ent('phant', 150, 3); b.ent('ender', 156, 7); b.gems(147, 150, 5);
  b.ground(165, 172, '#', 8); b.ent('check', 166, 8); b.ent('mplat', 176, 8, { w: 3, dx: 5, spd: 90 }); b.ground(184, 199, '#', 8); b.gems(186, 190, 6); b.ent('end', 195, 8);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Острови в небі') };
}

// ---------- 17: Піраміда (mode lowgrav with normal gravity: traps, levers, gates) ----------
export function buildLevel17() {
  const b = mk(190), G = b.G;
  b.ceil(0, 189, 1, 'S');
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('scorp', 14);
  b.ent('dart', 22, 7, { dir: -1, at: 30 }); b.ent('mummy', 26); b.gems(24, 26, 8);
  b.ground(31, 33, 'K', G); b.ent('lever', 37); b.col(41, 2, 8, 'G'); b.ent('gate', 41, G, { id: 1 });
  b.ent('check', 44); b.plat(48, 51, 6, 'S'); b.ent('chest', 50, 6); b.ent('scorp', 54); b.ground(57, 59, 'K', G); b.ent('mummy', 64);
  b.ent('dart', 70, 6, { dir: -1, at: 78 }); b.ent('dart', 70, 8, { dir: -1, at: 78, delay: 900 }); b.gems(72, 76, 7);
  b.ent('lever', 80, 6); b.plat(79, 81, 6, 'S'); b.col(84, 2, 8, 'G'); b.ent('gate', 84, G, { id: 2 });
  b.ent('check', 87); b.ground(91, 94, 'K', G); b.plat(91, 94, 6, 'S'); b.gems(91, 94, 5); b.ent('mummy', 99); b.ent('scorp', 104);
  b.ceil(108, 116, 6, 'S'); b.gems(109, 115, 8); b.ent('dart', 118, 7, { dir: -1, at: 128 }); b.ent('mummy', 122);
  b.ent('check', 130); b.ground(134, 137, 'K', G); b.ent('lever', 140); b.col(145, 2, 8, 'G'); b.ent('gate', 145, G, { id: 3 }); b.ent('scorp', 150); b.ent('mummy', 156);
  b.ground(160, 162, 'K', G); b.plat(160, 162, 6, 'S'); b.ent('chest', 168); b.gems(172, 176, 7); b.ent('mummy', 178);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Піраміда') };
}

// ---------- 18: Вежа порталів (teleport pads + moving platforms) ----------
export function buildLevel18() {
  const b = mk(200), G = b.G;
  b.ceil(0, 199, 0, 'S');
  b.ground(0, 22); b.ent('start', 3); b.gems(6, 8, 7); b.ent('ghost', 14, 6); b.col(23, 1, 9); b.ent('pad', 20, G, { to: 'a' });
  b.ground(24, 44); b.ent('padx', 26, G, { id: 'a' }); b.ent('check', 28); b.ent('ender', 34); b.plat(37, 40, 6); b.gems(37, 40, 5); b.ent('sknight', 42);
  b.ground(45, 47); b.ent('mplat', 50, 8, { w: 2, dx: 5, spd: 90, row: 8 }); b.ground(56, 74); b.ent('ghost', 62, 6); b.ent('chest', 66); b.col(75, 1, 9); b.ent('pad', 72, G, { to: 'b' });
  b.ground(76, 100); b.ent('padx', 78, G, { id: 'b' }); b.ent('check', 80); b.ent('ender', 86); b.ent('sknight', 93); b.gems(88, 91, 7);
  b.ent('mplat', 103, 7, { w: 2, dy: 5, spd: 70 }); b.ground(108, 126, '#', 6); b.ground(108, 126, '#', 6); b.ent('ghost', 116, 3); b.gems(110, 114, 5); b.ent('pad', 124, 6, { to: 'c' });
  b.ground(128, 150); b.col(127, 1, 9); b.ent('padx', 130, G, { id: 'c' }); b.ent('check', 132); b.ent('ender', 138); b.plat(141, 144, 6); b.ent('chest', 143, 6); b.ent('sknight', 147);
  b.ent('mplat', 154, 8, { w: 3, dx: 7, spd: 110 }); b.ground(163, 199); b.ent('check', 164); b.ent('ghost', 172, 6); b.ent('ender', 178); b.gems(182, 186, 7);
  b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вежа порталів') };
}

// ---------- 19: Політ на крилах (fly mode, glide) ----------
export function buildLevel19() {
  const b = mk(230);
  b.ground(0, 10, '#'); b.ent('start', 3); b.gems(5, 7, 7); b.ent('wingsup', 8);
  const towers = [[22, 3], [32, 6], [42, 2], [52, 5], [62, 7], [72, 3], [84, 5], [94, 2], [104, 6], [114, 4], [126, 3], [136, 6], [146, 2], [158, 5], [168, 7], [178, 3], [190, 5], [200, 4]];
  for (const [x, gap] of towers) { b.ent('tower', x, Math.min(gap, 6), { gap: 4 }); b.gems(x, x, Math.min(gap, 6) + 1); }   // gap of 4 blocks
  for (const x of [57, 120, 174]) b.ent('airck', x, 8);
  b.ent('phant', 67, 4); b.ent('phant', 109, 6); b.ent('phant', 152, 3); b.ent('phant', 184, 5);
  b.ent('end', 222, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Політ на крилах') };
}

// ---------- 20: Тіньовий Дракон (boss) ----------
export function buildLevel20() {
  const b = mk(160);
  b.ground(0, 16, '#'); b.ent('start', 3); b.gems(6, 8, 7); b.ent('ender', 13);
  b.ground(20, 30, '#', 8); b.ent('ender', 26, 8); b.gems(22, 24, 6); b.ground(34, 44, '#', 7); b.ent('check', 35, 7); b.ent('chest', 42, 7);
  b.ent('mplat', 47, 7, { w: 2, dx: 5, spd: 90 }); b.ground(55, 70); b.ent('ender', 62); b.gems(58, 60, 7); b.ground(74, 90); b.ent('check', 75); b.ent('ender', 84); b.ent('chest', 88);
  b.ground(94, 104, '#', 8); b.gems(96, 100, 6); b.ent('check', 102, 8); b.ground(105, 159);
  for (const x of [114, 126, 138]) b.col(x, 6, 8, 'S');
  b.ent('dragon', 132, 4);
  b.ent('end', 156);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тіньовий Дракон'), arena: { x0: 106, x1: 150, trigger: 108 } };
}
