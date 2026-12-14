// World 15 levels 71-75: layouts.
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';

// ---------- 71: Ходячі дерева (ride the crowns of walking trees over rivers and up the cliffs) ----------
export function buildLevel71() {
  const b = mk(210), G = b.G;
  const river = (a: number, e: number) => b.pool(a, e, 'W', G);
  b.ground(0, 14); b.ent('start', 3); b.gems(5, 8, 7); b.ent('stump', 11);
  river(15, 28); b.ent('wtree', 21, G, { dx: 10, spd: 70 }); b.gems(18, 25, 4);
  b.ground(29, 46); b.ent('check', 31); b.ent('shroom', 38); b.plat(40, 43, 6, '='); b.gems(40, 43, 5); b.ent('stump', 44);
  // a high cliff: only a tree crown is tall enough to step up from
  b.ground(47, 52); b.ent('wtree', 49, G, { dx: 3, spd: 45 }); b.ground(53, 64, '#', 4); b.ent('chest', 58, 4); b.gems(54, 63, 3); b.ent('ffly', 60, 3);
  river(65, 84); b.ent('wtree', 70, G, { dx: 8, spd: 80 }); b.ent('wtree', 80, G, { dx: 6, spd: 60 }); b.gems(67, 82, 4);
  b.ground(85, 104); b.ent('check', 87); b.ent('vine', 93); b.ent('ffly', 98, 4); b.ent('shroom', 102);
  river(105, 122); b.ent('wtree', 113, G, { dx: 12, spd: 90 }); b.gems(107, 120, 4); b.ent('ffly', 114, 3);
  b.ground(123, 128); b.ent('wtree', 125, G, { dx: 3, spd: 45 }); b.ground(129, 140, '#', 4); b.gems(130, 139, 3); b.ent('stump', 136, 4);
  b.ground(141, 160); b.ent('check', 143); b.ent('vine', 150); b.plat(153, 156, 6, '='); b.ent('chest', 154, 6); b.ent('stump', 158);
  river(161, 180); b.ent('wtree', 166, G, { dx: 8, spd: 80 }); b.ent('wtree', 176, G, { dx: 6, spd: 70 }); b.gems(163, 178, 4);
  b.ground(181, 209); b.ent('shroom', 188); b.ent('vine', 194); b.gems(197, 201, 7); b.ent('end', 205);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ходячі дерева') };
}

// ---------- 72: Зілля росту (grow to break cracked walls, shrink to run under the roots) ----------
// big hero is ~4 rows tall: where he walks the 4 rows above the floor stay free. A root tunnel is an earth mound
// too high to jump (its top is 5 rows up) with roots hanging under it and one free row below: only the small hero fits.
const frTunnel = (b: LevelBuilder, a: number, e: number) => { for (let r = b.G - 5; r <= b.G - 3; r++) b.plat(a, e, r, '#'); b.plat(a, e, b.G - 2, 'C'); };
export function buildLevel72() {
  const b = mk(200), G = b.G;
  const tunnel = (a: number, e: number) => frTunnel(b, a, e);
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('potion', 12, G, { kind: 'grow' }); b.ent('fwall', 18, G, { h: 5 }); b.gems(19, 22, 7); b.ent('stump', 24); b.ent('stump', 28);
  b.ent('check', 31); b.ent('potion', 33, G, { kind: 'shrink' }); tunnel(37, 46); b.gems(37, 46, 8); b.ent('shroom', 50);
  b.ent('potion', 54, G, { kind: 'grow' }); b.ent('fwall', 58, G, { h: 5 }); b.ent('stump', 62); b.ent('chest', 66);
  b.ent('check', 69); b.ent('potion', 72, G, { kind: 'shrink' }); tunnel(75, 82); b.gems(75, 82, 8); b.ent('vine', 86); tunnel(89, 96); b.gems(89, 96, 8);
  b.ent('check', 100); b.ent('potion', 102, G, { kind: 'shrink' }); tunnel(105, 110); b.gems(105, 110, 8); b.ent('chest', 112); b.ent('potion', 114, G, { kind: 'grow' });
  b.ent('fwall', 118, G, { h: 5 }); b.ent('stump', 121); b.ent('fwall', 125, G, { h: 5 }); b.ent('ffly', 128, 4); b.gems(126, 130, 7);
  b.ent('check', 133); b.ent('shroom', 138); b.ent('potion', 141, G, { kind: 'shrink' }); tunnel(144, 156); b.gems(144, 156, 8); b.ent('vine', 160);
  b.ent('potion', 163, G, { kind: 'grow' }); b.ent('fwall', 167, G, { h: 5 }); b.ent('stump', 171); b.ent('fwall', 176, G, { h: 5 }); b.gems(178, 184, 7); b.ent('end', 192);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Зілля росту') };
}

// ---------- 73: Чари обміну (tap a rune stone or a foe to trade places with it) ----------
export function buildLevel73() {
  const b = mk(210), G = b.G;
  b.ground(0, 30); b.ent('start', 3); b.gems(6, 9, 7);
  // a wall too high to jump: the stone sits on top of it
  b.ground(14, 17, 'S', 3); b.ent('sstone', 16, 3); b.ent('check', 20); b.gems(19, 24, 7);
  // a pit too wide to jump: the stone waits on the far bank
  b.pool(31, 37, 'W', G + 1); b.ground(38, 60); b.ent('sstone', 38); b.ent('stump', 52); b.gems(32, 36, 6);
  // a high ledge: swap with the stone or with the stump on it
  b.ground(61, 66); b.ground(67, 80, '#', 4); b.ent('sstone', 69, 4); b.ent('stump', 74, 4); b.ent('check', 62); b.gems(70, 79, 3); b.ent('shroom', 79, 4);
  b.ground(81, 98); b.ent('vine', 86); b.ent('ffly', 92, 4); b.ent('chest', 96);
  // water with a firefly over the far bank: swap with it (the stone is there too)
  b.pool(99, 105, 'W', G + 1); b.ground(106, 126); b.ent('sstone', 107); b.ent('ffly', 108, 5); b.ent('check', 116); b.ent('stump', 121); b.gems(100, 104, 6);
  b.ground(127, 132); b.ground(133, 135, 'S', 2); b.ent('sstone', 134, 2); b.ground(136, 150); b.ent('shroom', 142); b.gems(137, 142, 7);
  // a long pit: first the stone on the island, then the stone on the far bank; fireflies get in the way
  b.pool(151, 164, 'W', G + 1); b.plat(158, 159, 7, 'H'); b.ent('sstone', 158, 7); b.ent('ffly', 155, 4); b.ent('ffly', 162, 4); b.ground(165, 209); b.ent('sstone', 166);
  b.ent('check', 172); b.ent('stump', 180); b.ent('vine', 186); b.ent('chest', 190); b.gems(194, 199, 7); b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Чари обміну') };
}

// ---------- 74: Корені й крони (two tiers: a root slab with a one-row tunnel under it, branches above it; potions and swap together) ----------
// branches sit on row 3: higher ones hide under the top bar of the screen
export function buildLevel74() {
  const b = mk(220), G = b.G;
  const tunnel = (a: number, e: number) => frTunnel(b, a, e), slab = (a: number, e: number) => b.plat(a, e, G - 2, 'C'), crown = (a: number, e: number, r = 3) => b.plat(a, e, r, '=');
  b.ground(0, 219); b.ent('start', 3); b.gems(6, 9, 7);
  // low road under the roots (small, gems) or high road over them (a stone up to the branches, a chest)
  b.ent('potion', 12, G, { kind: 'shrink' }); slab(16, 28); b.gems(16, 28, 8); crown(20, 26); b.ent('chest', 24, 3); b.ent('ffly', 22, 5);
  b.ent('check', 31); b.ent('potion', 34, G, { kind: 'grow' }); b.ent('fwall', 39, G, { h: 5 }); b.ent('stump', 43); b.ent('stump', 47);
  crown(50, 58); b.ent('sstone', 55, 3); b.ent('chest', 52, 3); b.gems(50, 58, 2); b.ent('shroom', 56);
  b.ent('check', 62); b.ent('potion', 64, G, { kind: 'shrink' }); tunnel(68, 80); b.gems(68, 80, 8); b.ent('vine', 84);
  b.ent('wtree', 90, G, { dx: 8, spd: 70 }); crown(96, 106, 4); b.ent('sstone', 104, 4); b.gems(96, 106, 3); b.ent('ffly', 100, 3);
  b.ent('check', 110); b.ent('potion', 112, G, { kind: 'grow' }); b.ent('fwall', 117, G, { h: 5 }); b.ent('shroom', 121); b.ent('fwall', 126, G, { h: 5 });
  b.ent('potion', 130, G, { kind: 'shrink' }); slab(133, 142); b.gems(133, 142, 8); crown(135, 140); b.ent('sstone', 137, 3); b.gems(135, 140, 2);
  b.ent('check', 146); b.pool(150, 164, 'W', G); b.ent('wtree', 157, G, { dx: 10, spd: 85 }); b.gems(151, 163, 4);
  b.ent('stump', 170); b.ent('potion', 174, G, { kind: 'grow' }); b.ent('fwall', 178, G, { h: 5 }); b.ent('vine', 183);
  b.ent('check', 187); b.ent('potion', 190, G, { kind: 'shrink' }); tunnel(193, 203); b.gems(193, 203, 8); b.ent('ffly', 206, 4); b.gems(206, 210, 7); b.ent('end', 214);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Корені й крони') };
}

// ---------- 75: Дракон-Чарівник (boss) ----------
export function buildLevel75() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('stump', 16); b.ent('check', 24); b.ent('shroom', 32); b.plat(40, 44, 5, 'H'); b.ent('chest', 42, 5);
  b.ent('ffly', 50, 4); b.ent('vine', 58); b.ent('check', 66); b.ent('stump', 74); b.gems(78, 84, 7); b.ent('check', 90);
  b.ent('potion', 104, G, { kind: 'grow' }); b.ent('frtrap', 116); b.ent('wizard', 124);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Дракон-Чарівник'), arena: { x0: 101, x1: 134, trigger: 106 } };
}
