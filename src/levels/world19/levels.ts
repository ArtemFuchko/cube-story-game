// World 19 levels 91-95: layouts.
import { TILE } from '../../engine/core';
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';

// ---------- 91: Цукерка чи капость (a street of little houses: hit the doors to knock) ----------
export function buildLevel91() {
  const b = mk(190), G = b.G;
  const door = (x: number, v: number, trick?: number) => b.ent('hdoor', x, G, { v, trick });
  b.ground(0, 40); b.ent('start', 3); b.gems(6, 9, 7); door(12, 0);
  b.ent('scare', 20); b.plat(22, 25, 5); b.gems(22, 25, 4); door(30, 1, 1); b.ent('check', 35); b.ent('hbat', 38, 4);
  b.ground(44, 96); door(48, 2); b.plat(52, 53, 8, 'H'); b.plat(53, 53, 7, 'H'); b.ent('chest', 56); door(62, 0, 1); b.ent('scare', 68); b.ent('check', 72);
  b.plat(76, 79, 5); b.ent('hbat', 78, 3); door(84, 1); b.ent('hspid', 90, G, { topY: 2 * TILE }); door(94, 2, 1);
  b.ground(100, 150); b.ent('check', 102); door(106, 0); b.ent('scare', 112); b.plat(116, 119, 5); b.gems(116, 119, 4); b.ent('chest', 118, 5);
  door(124, 1, 1); b.ent('hbat', 130, 4); door(136, 2); b.ent('scare', 142); b.plat(146, 146, 8, 'H'); b.plat(147, 147, 8, 'H'); b.plat(147, 147, 7, 'H');
  b.ground(154, 189); b.ent('check', 156); door(160, 0); b.ent('hspid', 166, G, { topY: 2 * TILE }); door(172, 1); b.gems(176, 180, 7); b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Цукерка чи капость') };
}

// ---------- 92: Ліхтар-гарбуз (wide pits and tall walls: only lit ghosts make a way) ----------
export function buildLevel92() {
  const b = mk(200), G = b.G;
  const step = (x: number, row: number) => b.ent('gstep', x, row);
  b.ground(0, 18); b.ent('start', 3); b.gems(6, 9, 7);
  // pit 1: two steps at the same height, just aim ahead
  step(21, 8); step(25, 8); b.gems(21, 26, 7);
  b.ground(29, 50); b.ent('check', 31); b.ent('scare', 38);
  // a wall too tall to jump: a staircase of ghosts up, and down the other side
  b.col(46, 3, G - 1, 'S'); b.col(47, 3, G - 1, 'S'); step(41, 6); step(43, 3); b.gems(43, 44, 2);
  b.ent('hbat', 54, 4);
  // pit 2: three steps going up and down, the beam must move with the hero
  step(53, 7); step(57, 5); step(61, 7); b.gems(57, 58, 4);
  b.ground(65, 92); b.ent('check', 67); b.ent('chest', 72); b.plat(76, 79, 5); b.ent('hbat', 82, 4); b.ent('scare', 88);
  // a ledge high up with candies, only by the ghosts
  step(90, 6); b.plat(93, 97, 3); b.gems(93, 97, 2); b.ent('chest', 96, 3);
  b.ground(98, 99);
  // pit 3: long, four steps, a bat over it falls asleep in the beam
  step(102, 8); step(106, 7); step(110, 8); step(114, 7); b.ent('hbat', 110, 3);
  b.ground(118, 150); b.ent('check', 120); b.ent('scare', 128); b.col(136, 2, G - 1, 'S'); b.col(137, 2, G - 1, 'S'); step(130, 6); step(133, 3); b.gems(133, 134, 2);
  b.ent('hbat', 144, 4);
  step(153, 8); step(157, 6); step(161, 8); b.gems(157, 158, 5);
  b.ground(165, 199); b.ent('check', 167); b.ent('scare', 176); b.gems(182, 186, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ліхтар-гарбуз') };
}

// ---------- 93: Вийди з тіла (gates of bars: the ghost flies past and presses the blue button) ----------
// a gate: bars on rows G-3..G-1 with stone above them up to the top, so the body can't jump over
function gateAt(b: LevelBuilder, x: number, id: number) { b.col(x, 0, b.G - 4, 'S'); b.ent('hgate', x, b.G, { id }); }
export function buildLevel93() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  gateAt(b, 16, 1); b.ent('gbtn', 19, G, { id: 1 }); b.gems(18, 22, 7);
  b.ent('check', 26); b.ent('scare', 32);
  // the button sits in a stone room: only the ghost gets in; the room is 4 rows tall, so the body jumps over it
  gateAt(b, 40, 2); b.col(44, 5, G - 1, 'S'); b.col(48, 5, G - 1, 'S'); b.plat(45, 47, 5, 'S'); b.ent('gbtn', 46, G, { id: 2 });
  b.ent('check', 52); b.ent('skel', 58); b.ent('hbat', 62, 4);
  // the button is up on a high ledge
  gateAt(b, 68, 3); b.plat(71, 74, 3); b.ent('gbtn', 72, 3, { id: 3 }); b.gems(71, 74, 2);
  b.ent('check', 78); b.ent('scare', 84); b.ent('chest', 88);
  // two gates, one button far ahead: fly fast before the candle melts
  gateAt(b, 94, 4); gateAt(b, 98, 4); b.ent('gbtn', 106, G, { id: 4 }); b.ent('skel', 103);
  b.ent('check', 110); b.ent('hspid', 116, G, { topY: TILE });
  gateAt(b, 122, 5); b.col(124, 0, G - 4, 'S'); b.col(125, 0, G - 4, 'S'); b.ent('gbtn', 127, G, { id: 5 });
  // the second wall has its own gate: the button for it is behind the first one
  gateAt(b, 126, 6); b.ent('gbtn', 121, 4, { id: 6 }); b.plat(120, 121, 4, 'S');
  b.ent('check', 132); b.ent('scare', 138); b.ent('skel', 146); b.ent('chest', 150);
  gateAt(b, 156, 7); b.col(160, 0, G - 4, 'S'); gateAt(b, 161, 8); b.ent('gbtn', 158, G, { id: 7 }); b.ent('gbtn', 165, 5, { id: 8 }); b.plat(164, 166, 5);
  b.ent('check', 170); b.gems(176, 182, 7); b.ent('hbat', 180, 4); b.ent('end', 192);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вийди з тіла') };
}

// ---------- 94: Горище і підвал (two tiers inside the house: the attic floor on row 4, the cellar below) ----------
export function buildLevel94() {
  const b = mk(200), G = b.G, A = 4;
  // the attic floor (rows 4-5) is right above the cellar gates, so they need no stone over them
  const attic = (a: number, e: number) => { b.plat(a, e, A, 'D'); b.plat(a, e, A + 1, 'C'); };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  attic(10, 40); b.plat(6, 8, 7); b.ent('skel', 20); b.ent('hspid', 30, G, { topY: (A + 2) * TILE }); b.gems(22, 26, 7);
  b.ent('scare', 24, A); b.gems(14, 18, A - 1); b.ent('chest', 36, A);
  // attic gap: a lit ghost bridges it; the cellar below has a gate whose button is up in the attic
  b.ent('gstep', 41, A); b.ent('gstep', 43, A);
  attic(45, 80); b.ent('check', 47, A); b.ent('hbat', 56, 2); b.ent('hgate', 50, G, { id: 1 }); b.ent('gbtn', 60, A, { id: 1 });
  b.ent('skel', 66); b.ent('check', 70); b.gems(72, 76, 7);
  b.col(82, A + 2, G - 1, 'S'); b.col(83, A + 2, G - 1, 'S'); b.ent('gstep', 81, A); b.ent('gstep', 84, A - 1);
  attic(86, 120); b.ent('scare', 96, A); b.ent('chest', 104, A); b.ent('hbat', 110, 1);
  b.ent('hgate', 92, G, { id: 2 }); b.ent('gbtn', 99, G, { id: 2 }); b.ent('skel', 100); b.gems(94, 98, 7); b.ent('check', 106);
  b.ent('gstep', 121, A); b.ent('gstep', 124, A - 2); b.plat(127, 131, A - 2, '='); b.gems(127, 131, A - 3);
  attic(132, 170); b.ent('check', 134); b.ent('hspid', 140, G, { topY: (A + 2) * TILE }); b.ent('hgate', 146, G, { id: 3 }); b.ent('gbtn', 152, A, { id: 3 });
  b.ent('skel', 158); b.ent('scare', 160, A); b.ent('chest', 166, A); b.ent('check', 172);
  b.gems(176, 182, 7); b.ent('hbat', 184, 6); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Горище і підвал') };
}

// ---------- 95: Гарбузовий Король (boss) ----------
// The arena is dark: only the lantern beam and a small glow around the hero show the king. He rolls pumpkins,
// makes vines whip up from the floor (a sprout shows where first) and at half health calls bats.
// A blue candle burns on his crown: while it burns he can't be hurt. The ghost blows it out: the king is dizzy, hit him.
export function buildLevel95() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('scare', 18); b.ent('check', 26); b.plat(30, 33, 5); b.ent('chest', 31, 5); b.ent('hbat', 40, 4); b.ent('skel', 46);
  b.ent('check', 56); b.ent('gstep', 62, 6); b.plat(66, 69, 3); b.gems(66, 69, 2); b.ent('scare', 74); b.ent('chest', 82); b.ent('check', 90);
  b.ent('pking', 124);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Гарбузовий Король'), arena: { x0: 104, x1: 136, trigger: 106 } };
}
