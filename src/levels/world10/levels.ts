// World 10 levels 46-50: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';

// ---------- 46: Долина гейзерів (two tiers; geysers throw the hero to the top one) ----------
export function buildLevel46() {
  const b = mk(200), G = b.G;
  const tier = (a: number, e: number) => { b.plat(a, e, 3, '#'); b.plat(a, e, 4, '#'); };
  const spring = (a: number, e: number) => { b.ground(a, e, 'D', G); for (let x = a; x <= e; x++) for (let y = G + 1; y < ROWS; y++) b.set(x, y, 'S'); };
  b.ground(0, 14); b.ent('start', 3); b.gems(5, 8, 7); b.ent('compy', 12);
  spring(15, 22); b.ent('gey', 18, G, { h: 4.5 }); b.gems(18, 18, 3); b.plat(21, 24, 5, '='); b.gems(21, 24, 4);
  b.ground(23, 40); b.ent('check', 26); b.ent('raptor', 33); b.plat(36, 38, 5, '='); b.ent('chest', 37, 5);
  spring(41, 48); b.ent('gey', 44, G, { h: 6.5 }); tier(46, 60); b.gems(48, 58, 2); b.ent('compy', 52, 3); b.ent('ptero', 56, 1);
  b.ground(49, 70); b.ent('compy', 55); b.ent('compy', 58); b.ent('check', 64); b.ent('chest', 59, 3);
  spring(71, 76); b.ent('gey', 73, G, { h: 6.5, ph: 0.4 }); b.ground(77, 96); tier(75, 86); b.gems(76, 85, 2); b.plat(88, 90, 5, 'H'); b.ent('raptor', 82, 3);
  b.ent('ptero', 92, 3); b.ent('check', 94); b.ent('raptor', 90);
  spring(97, 104); b.ent('gey', 99, G, { h: 4.5 }); b.ent('gey', 103, G, { h: 6.5, ph: 0.5 }); b.gems(99, 99, 4);
  b.ground(105, 140); tier(106, 120); b.ent('chest', 118, 3); b.gems(107, 116, 2); b.ent('compy', 110); b.ent('compy', 113); b.ent('raptor', 125); b.ent('check', 128);
  b.plat(132, 134, 5, '='); b.gems(132, 134, 4); b.ent('ptero', 137, 3);
  spring(141, 150); b.ent('gey', 144, G, { h: 6.5 }); b.ent('gey', 148, G, { h: 4.5, ph: 0.5 }); b.plat(152, 156, 3, 'H'); b.gems(152, 156, 2);
  b.ground(151, 199); b.ent('raptor', 160); b.ent('check', 165); b.ent('compy', 170); b.ent('compy', 173); b.gems(178, 182, 7); b.ent('end', 192);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Долина гейзерів') };
}

// ---------- 47: Шия диплодока (ride the diplodocus, raise and lower its neck) ----------
// rows: arches hang from row 0; ceil(a, e, 3) = keep the neck low, ceil(a, e, 1) = keep it in the middle
export function buildLevel47() {
  const b = mk(240);
  b.ground(0, 239); b.ent('start', 6);
  const arch = (a: number, e: number, to: number) => b.ceil(a, e, to, 'C');
  b.gems(14, 18, 5); b.gems(24, 28, 2); arch(34, 37, 3); b.gems(34, 37, 5);
  b.gems(44, 48, 1); b.ent('ptero', 54, 3); arch(60, 63, 1); b.gems(60, 63, 4); b.ent('check', 66);
  b.gems(70, 73, 2); arch(78, 80, 3); arch(86, 88, 3); b.gems(81, 85, 1); b.ent('ptero', 94, 2);
  b.gems(98, 102, 5); arch(106, 110, 2); b.ent('check', 112); b.gems(116, 120, 1); b.ent('ptero', 124, 4);
  arch(130, 132, 3); arch(136, 138, 1); arch(142, 144, 3); b.gems(130, 144, 6); b.ent('check', 150);
  b.gems(154, 158, 2); b.ent('ptero', 162, 2); b.ent('ptero', 168, 4); arch(174, 178, 3); b.gems(174, 178, 5);
  b.gems(184, 188, 1); arch(192, 195, 1); b.ent('check', 198); arch(204, 206, 3); arch(210, 212, 2); b.gems(214, 220, 2);
  b.ent('end', 232);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Шия диплодока') };
}

// ---------- 48: Тупіт Ті-Рекса (the T-Rex chases; jump over the waves from its steps) ----------
export function buildLevel48() {
  const b = mk(230);
  b.ground(0, 30); b.ent('start', 6); b.gems(10, 13, 7); b.plat(18, 20, 6, '='); b.gems(18, 20, 5); b.ent('compy', 26);
  b.ground(33, 60); b.plat(38, 41, 6, '='); b.ent('compy', 44); b.ent('compy', 46); b.gems(50, 53, 7); b.ent('check', 56);
  b.ground(64, 92); b.plat(68, 70, 6, 'H'); b.plat(74, 76, 4, 'H'); b.gems(74, 76, 3); b.ent('ptero', 82, 4); b.ent('raptor', 88);
  b.ground(95, 98); b.ground(102, 128); b.ent('check', 104); b.plat(110, 113, 6, '='); b.ent('chest', 111, 6); b.ent('compy', 118); b.gems(122, 125, 7);
  b.ground(132, 160); b.plat(136, 138, 6, 'H'); b.plat(144, 147, 5, '='); b.gems(144, 147, 4); b.ent('ptero', 150, 3); b.ent('check', 154);
  b.ground(164, 229); b.ent('raptor', 170); b.plat(176, 178, 6, '='); b.ent('compy', 184); b.ent('compy', 186); b.gems(190, 196, 7); b.ent('check', 200); b.ent('end', 222);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тупіт Ті-Рекса') };
}

// ---------- 49: Яйце додому (carry the egg to the nest) ----------
export function buildLevel49() {
  const b = mk(200);
  b.ground(0, 199); b.ent('start', 3); b.ent('egg', 6);
  b.gems(10, 13, 7); b.ent('compy', 18); b.plat(22, 25, 6, '='); b.gems(22, 25, 5); b.ent('raptor', 32); b.ent('check', 38);
  b.ground(42, 44, '.'); b.plat(46, 49, 6, 'H'); b.ent('ptero', 52, 3); b.ent('compy', 56); b.ent('compy', 59); b.ent('raptor', 66); b.ent('check', 72);
  b.plat(76, 80, 6, '='); b.ent('chest', 78, 6); b.ent('raptor', 86); b.gems(90, 94, 7); b.ent('ptero', 96, 3); b.ent('check', 104);
  b.ground(108, 110, '.'); b.ent('compy', 114); b.ent('raptor', 120); b.ent('raptor', 128); b.plat(124, 126, 6, '='); b.ent('check', 136);
  b.ent('ptero', 142, 3); b.ent('compy', 148); b.ent('compy', 150); b.ent('raptor', 158); b.ent('check', 166); b.gems(170, 175, 7); b.ent('raptor', 178);
  b.ent('end', 190);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Яйце додому') };
}

// ---------- 50: Логово Ті-Рекса (boss T-Rex King) ----------
// He walks at the hero and stomps (waves both ways), roars and drops rocks (shadows show where).
// Swords bounce off him, until a geyser blasts under his feet: then he is dizzy for a while and takes hits.
export function buildLevel50() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('compy', 16); b.ent('compy', 18); b.ent('check', 24); b.plat(28, 31, 6, '='); b.ent('chest', 29, 6); b.ent('raptor', 38);
  b.ent('ptero', 46, 3); b.ent('check', 54); b.ent('raptor', 62); b.gems(66, 70, 7); b.ent('raptor', 76); b.ent('check', 88);
  for (const x of [108, 118, 128]) b.ent('gey', x, G, { h: 3, ph: (x - 108) / 30 });
  b.ent('trex', 126);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Логово Ті-Рекса'), arena: { x0: 100, x1: 136, trigger: 102 } };
}
