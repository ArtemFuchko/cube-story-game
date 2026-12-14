// World 13 levels 61-65: layouts.
import { mk } from '../shared/builder';

// ---------- 61: Желейні батути (cake towers and wide pits: only a jelly bounce gets over) ----------
export function buildLevel61() {
  const b = mk(200), G = b.G, jelly = (x: number, row = G - 1) => b.ent('tramp', x, row);
  b.ground(0, 40); b.ent('start', 3); b.gems(6, 9, 7);
  jelly(12); b.plat(14, 20, 4, '='); b.gems(14, 20, 3); b.ent('jbear', 18, 4); b.ent('jbear', 24);
  jelly(27); b.ground(30, 32, '#', 3); b.gems(30, 32, 2); b.ent('check', 36); b.ent('cupcake', 39);
  // a pit with one jelly pillar in it
  b.ground(44, 44, '#', G); jelly(44); b.gems(46, 50, 4);
  b.ground(52, 90); b.ent('jbear', 58); jelly(62); b.plat(64, 70, 4, '='); b.ent('chest', 68, 4); b.gems(64, 67, 3);
  jelly(71); b.ground(74, 76, '#', 3); b.ent('check', 80); b.ent('cupcake', 84); b.ent('jbear', 88);
  // two jelly pillars in a row
  b.ground(94, 94, '#', G); jelly(94); b.ground(100, 100, '#', G); jelly(100); b.gems(95, 99, 3);
  b.ground(105, 150); b.ent('check', 108); jelly(113); b.plat(115, 121, 4, '='); b.gems(115, 121, 3); b.ent('cupcake', 118, 4);
  jelly(122); b.ground(124, 127, '#', 3); b.gems(124, 127, 2); b.ent('jbear', 132); b.ent('cupcake', 137);
  jelly(142); b.plat(144, 149, 4, '='); b.ent('chest', 147, 4);
  b.ground(150, 199); b.ent('check', 155); b.ent('jbear', 160); jelly(166); b.ground(169, 171, '#', 3); b.ent('cupcake', 176);
  b.gems(180, 186, 7); b.ent('end', 195);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Желейні батути') };
}

// ---------- 62: Морозиво-міст (chocolate rivers too wide to jump: freeze them with ice cream) ----------
export function buildLevel62() {
  const b = mk(210), G = b.G, river = (a: number, e: number) => b.pool(a, e, 'W', G + 1);
  b.ground(0, 24); b.ent('start', 3); b.gems(6, 9, 7); b.ent('icecone', 20); river(25, 34); b.gems(27, 32, 7);
  b.ground(35, 60); b.ent('check', 38); b.ent('csnake', 44); b.ent('jbear', 52); b.ent('icecone', 57); river(61, 72);
  b.ground(73, 110); b.ent('check', 76); b.ent('jbear', 80); b.plat(84, 89, 5, '='); b.gems(84, 89, 4); b.ent('cupcake', 96); b.ent('csnake', 102); b.ent('icecone', 107);
  river(111, 121); b.gems(112, 120, 7);
  b.ground(122, 150); b.ent('check', 125); b.ent('csnake', 130); b.ent('chest', 140); b.ent('cupcake', 144); b.ent('icecone', 147); river(151, 163);
  b.ground(164, 209); b.ent('check', 167); b.ent('csnake', 172); b.ent('cupcake', 178); b.ent('jbear', 184); b.gems(188, 193, 7); b.ent('end', 204);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Морозиво-міст') };
}

// ---------- 63: Карамельні стіни (cliffs with caramel faces, a canyon and pillars over pits) ----------
export function buildLevel63() {
  const b = mk(200), G = b.G;
  b.ground(0, 15); b.ent('start', 3); b.gems(6, 9, 7);
  b.ground(16, 27, '#', 3); b.col(16, 3, 8, 'H'); b.gems(19, 25, 2); b.ent('csnake', 23, 3);
  b.ground(28, 40); b.ent('check', 30); b.ent('jbear', 35);
  // a canyon: climb the left cliff, drop in, climb out on the other side
  b.ground(41, 46, '#', 3); b.col(41, 3, 8, 'H'); b.col(46, 3, 8, 'H'); b.ground(47, 49); b.gems(47, 49, 8);
  b.ground(50, 60, '#', 3); b.col(50, 3, 8, 'H'); b.ent('chest', 55, 3); b.ent('check', 58, 3);
  b.ground(61, 80); b.ent('cupcake', 66); b.ent('jbear', 74);
  // a pit with a caramel pillar
  b.ground(86, 86, 'H', 4); b.gems(83, 85, 6); b.gems(87, 89, 6);
  b.ground(93, 120); b.ent('check', 96); b.ent('csnake', 102);
  b.ground(108, 112, '#', 5); b.col(108, 5, 8, 'H'); b.ground(113, 118, '#', 3); b.col(113, 3, 4, 'H'); b.gems(114, 117, 2);
  b.ground(119, 140); b.ent('cupcake', 124); b.ent('check', 128); b.ent('jbear', 135);
  b.ground(145, 145, 'H', 5); b.ground(150, 150, 'H', 4); b.gems(146, 149, 5);
  b.ground(155, 199); b.ent('check', 158); b.ent('jbear', 162); b.ground(168, 172, '#', 3); b.col(168, 3, 8, 'H'); b.col(172, 3, 8, 'H'); b.ent('chest', 170, 3);
  b.ent('csnake', 178); b.ent('cupcake', 184); b.gems(186, 190, 7); b.ent('end', 195);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Карамельні стіни') };
}

// ---------- 64: Пряниковий замок (two paths: the icing gallery on top, gingerbread and chocolate below) ----------
// the gallery is on row 4, so the lower path keeps rows 5-8 free under it
export function buildLevel64() {
  const b = mk(220), G = b.G, river = (a: number, e: number) => b.pool(a, e, 'W', G + 1);
  b.ground(0, 30); b.ent('start', 3); b.gems(6, 9, 7);
  b.ground(14, 16, '#', 4); b.col(14, 4, 8, 'H');
  b.plat(17, 34, 4, '='); b.plat(38, 60, 4, '='); b.gems(18, 33, 3); b.ent('cupcake', 26, 4); b.ent('jbear', 45, 4); b.ent('chest', 56, 4);
  b.ent('chest', 22); b.gems(17, 26, 7); b.ent('icecone', 27); river(31, 40); b.ground(41, 75); b.ent('csnake', 48); b.ent('check', 62); b.ent('cupcake', 68);
  b.ent('tramp', 76, G - 1); b.ground(76, 100); b.plat(80, 97, 4, '='); b.plat(101, 130, 4, '='); b.gems(81, 96, 3); b.ent('jbear', 88, 4); b.ent('csnake', 110, 4); b.ent('chest', 125, 4);
  b.ent('jbear', 90); b.ent('icecone', 97); river(101, 112); b.ground(113, 160); b.ent('check', 116); b.ent('cupcake', 122); b.ent('csnake', 134);
  b.ent('check', 140); b.ground(150, 153, '#', 3); b.col(150, 3, 8, 'H'); b.gems(150, 153, 2);
  b.ent('icecone', 158); river(161, 172); b.gems(163, 170, 7);
  b.ground(173, 219); b.ent('check', 176); b.ent('csnake', 184); b.ent('jbear', 192); b.ent('cupcake', 200); b.gems(204, 209, 7); b.ent('end', 214);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Пряниковий замок') };
}

// ---------- 65: Торт-фортеця (boss) ----------
// The cake stands still in the arena. Climb its caramel sides tier by tier and hit the four candles on top
// (3 hits each puts one out). It shoots fireballs from the lit candles, opens its gate mouth to send cream waves
// along the floor (jump them) and drops cherries (a shadow shows where). Half health: it attacks faster.
export function buildLevel65() {
  const b = mk(130), G = b.G;
  b.ground(0, 129); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('jbear', 16); b.ent('tramp', 22, G - 1); b.plat(24, 29, 4, '='); b.gems(24, 29, 3); b.ent('cupcake', 34); b.ent('check', 40);
  b.ground(46, 48, '#', 5); b.col(46, 5, 8, 'H'); b.gems(46, 48, 4); b.ent('csnake', 56); b.ent('chest', 62); b.ent('check', 70);
  b.ent('cakeboss', 94);
  b.ent('end', 118);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Торт-фортеця'), arena: { x0: 80, x1: 108, trigger: 82 } };
}
