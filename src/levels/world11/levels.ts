// World 11 levels 51-55: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';

// The holds sit left of the deck, out of sight, so the finish line never touches them.
export function buildLevel51() {
  const O = 72, b = mk(O + 200), G = b.G, holes = [[40, 42], [96, 98], [152, 154]], rooms: { x0: number; exitX: number }[] = [];
  const ent = (t: string, x: number, row?: number, ex?: Phaser.GameObjects.Sprite) => b.ent(t, x + O, row, ex), gems = (a: number, e: number, row: number) => b.gems(a + O, e + O, row), plat = (a: number, e: number, row: number, ch?: string) => b.plat(a + O, e + O, row, ch);
  b.ground(0, O - 1, 'S', 0); b.ground(O, O + 199);
  holes.forEach(([a, e], i) => {
    for (let x = a + O; x <= e + O; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.');
    // the hold: a closed room in the hull; bubbles of air, two beams to swim around, the ladder up on the right
    const x0 = 2 + i * 22; rooms.push({ x0, exitX: e + O + 3 });
    for (let x = x0 + 1; x <= x0 + 18; x++) for (let y = 2; y <= 9; y++) b.set(x, y, '.');
    b.plat(x0 + 6, x0 + 7, 3, '='); b.plat(x0 + 6, x0 + 7, 4, '='); b.plat(x0 + 11, x0 + 12, 7, '='); b.plat(x0 + 11, x0 + 12, 8, '=');
    b.ent('pbub', x0 + 5, 7); b.ent('pbub', x0 + 10, 4); b.ent('pbub', x0 + 15, 7);
    b.ent('pladder', x0 + 17, 2, { room: i }); b.gems(x0 + 13, x0 + 14, 3);
  });
  ent('start', 3); gems(6, 9, 7);
  ent('pcrab', 18); plat(24, 27, 5, 'H'); gems(24, 27, 4); gems(39, 43, 6); ent('check', 48);
  ent('pfish', 58); ent('pgull', 66, 3); plat(72, 75, 5, 'H'); ent('chest', 74, 5); ent('pcrab', 82); gems(95, 99, 6);
  ent('check', 104); ent('pfish', 114); plat(120, 123, 5, 'H'); gems(120, 123, 4); ent('pgull', 128, 3); ent('pcrab', 136); ent('chest', 144);
  gems(151, 155, 6); ent('check', 160); ent('pfish', 170); ent('pcrab', 178); plat(182, 185, 5, 'H'); gems(182, 185, 4); ent('end', 196);
  return { W: b.W, grid: b.grid, ents: b.ents, holes: holes.map(([a, e], i) => ({ a: a + O, b: e + O, room: i })), rooms, deckX0: O, name: tr('Палуба в шторм') };
}

export function buildLevel52() {
  const b = mk(26);
  b.ground(0, 6); b.ent('start', 2);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Морський бій') };
}

export function buildLevel53() {
  const b = mk(210), G = b.G;
  const cliff = (a: number, e: number, top: number) => { b.plat(a, e, top, '='); for (let y = top + 1; y < ROWS; y++) b.plat(a, e, y, 'S'); };
  const cave = (a: number, e: number) => b.ceil(a, e, 4, 'C');
  b.ground(0, 209); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('pdig', 14, G, { loot: 'chest' }); b.ent('pcrab', 22); b.plat(26, 29, 5, '='); b.gems(26, 29, 4);
  b.pool(33, 36, 'W', G); b.gems(33, 36, 6); b.ent('check', 40);
  cliff(44, 56, 6); b.ent('pdig', 50, 6, { loot: 'crab' }); b.ent('pgull', 52, 2); b.gems(58, 62, 7);
  cave(64, 82); b.ent('pfish', 70); b.ent('pdig', 76, G, { loot: 'chest' }); b.ent('check', 86);
  b.pool(89, 92, 'W', G); b.plat(90, 91, 6, 'D'); b.ent('pcrab', 98); cliff(102, 108, 6); b.plat(111, 114, 3, '='); b.gems(111, 114, 2); b.ent('pdig', 112, 3, { loot: 'chest' });
  cliff(116, 120, 6); b.ent('pgull', 124, 2); b.ent('pdig', 128, G, { loot: 'crab' }); b.ent('check', 134);
  cave(138, 156); b.ent('pfish', 144); b.ent('pdig', 150, G, { loot: 'chest' }); b.ent('pcrab', 160);
  b.pool(164, 167, 'W', G); b.gems(164, 167, 6); b.ent('check', 172); cliff(176, 186, 6); b.ent('pdig', 182, 6, { loot: 'crab' }); b.ent('pfish', 192);
  b.ent('pdig', 198, G, { loot: 'chest' }); b.ent('end', 205);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Острів скарбів') };
}

export function buildLevel54() {
  const b = mk(200);
  const ships = [[0, 16, 9], [27, 36, 8], [47, 58, 9], [69, 78, 7], [90, 102, 9], [113, 121, 8], [133, 146, 9], [155, 166, 8], [178, 199, 9]];
  ships.forEach(([a, e, top], i) => {
    b.ground(a, e, '#', top);
    if (i < ships.length - 1) b.ent('pcannon', e - 1, top);
    if (i > 0) { b.ent('check', a + 1, top); b.ent('pring', a + 5, top); }
  });
  b.ent('start', 3); b.gems(5, 9, 7); b.ent('pcrab', 9);
  b.ent('pgull', 22, 2); b.gems(19, 24, 4); b.ent('pfish', 33, 8); b.ent('pcrab', 54, 9); b.gems(62, 66, 3); b.ent('pgull', 85, 2);
  b.ent('pfish', 97, 9); b.gems(106, 110, 4); b.ent('pcrab', 118, 8); b.ent('pgull', 128, 2); b.ent('pfish', 141, 9); b.gems(149, 155, 4);
  b.ent('pcrab', 163, 8); b.ent('pcrab', 186, 9); b.gems(184, 190, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Постріл з гармати') };
}

// ---------- 55: Капітан Восьминіг (boss) ----------
// Attacks in turn: four sabres (a red glow on the deck first), barrels thrown along the deck, an ink cloud over the screen,
// and the tilt (tentacles grab the rail, the deck tips, everything slides away). After each attack he gets dizzy:
// only then does he take hits. Half health: red face, faster, two barrels.
export function buildLevel55() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('pcrab', 18); b.plat(24, 27, 5, 'H'); b.gems(24, 27, 4); b.ent('check', 32); b.ent('pfish', 42); b.ent('pgull', 50, 3);
  b.ent('chest', 58); b.ent('check', 66); b.ent('pcrab', 74); b.ent('pfish', 86); b.plat(92, 95, 5, 'H'); b.gems(92, 95, 4); b.ent('check', 102);
  b.ent('octo', 133);
  b.ent('end', 146);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Капітан Восьминіг'), arena: { x0: 110, x1: 140, trigger: 113 } };
}
