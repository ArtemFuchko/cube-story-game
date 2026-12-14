// World 18 levels 86-90: layouts.
import { TILE } from '../../engine/core';
import { mk } from '../shared/builder';
import { RC_LANE } from './mechanics';

// ---------- 86: Акведук ----------
export function buildLevel86() {
  const b = mk(200), G = b.G;
  b.ground(0, 199);
  b.ent('start', 3); b.gems(6, 9, 7); b.ent('goose', 14);
  // 1: open the sluice, the water turns the wheel, the lift takes you up the wall
  b.plat(21, 27, 2, 'I'); b.ent('sluice', 20, G, { id: 'a', ch: [21, 27, 2] }); b.ent('afall', 27, G, { id: 'a', top: 3, cut: 140 }); b.ent('wheel', 27, G, { id: 'a' });
  b.ent('alift', 30, G, { id: 'a', h: 5 }); b.ground(32, 44, '#', 4); b.gems(34, 41, 3); b.ent('check', 35, 4); b.ent('dummy', 41, 4); b.ent('chest', 43, 4);
  // 2: a waterfall pushes you back; its sluice waits on the ledge
  b.plat(52, 66, 1, 'I'); b.plat(52, 55, 6, '='); b.ent('sluice', 54, 6, { id: 'b', open: true, ch: [52, 66, 1] });
  b.ent('afall', 60, G, { id: 'b', top: 2, push: -1 }); b.gems(59, 62, 8); b.ent('goose', 66); b.ent('check', 70);
  // 3: up the high wall with the lift, then close the waterfall on top
  b.plat(78, 86, 1, 'I'); b.ent('sluice', 80, G, { id: 'c', ch: [78, 85, 1] }); b.ent('afall', 85, G, { id: 'c', top: 2, cut: 140 }); b.ent('wheel', 85, G, { id: 'c' });
  b.ent('alift', 88, G, { id: 'c', h: 6 }); b.ground(90, 104, '#', 3); b.ent('check', 91, 3);
  b.ent('sluice', 94, 3, { id: 'd', open: true }); b.ent('afall', 99, 3, { id: 'd', top: 0, push: -1 });
  b.gems(98, 100, 2); b.ent('dummy', 102, 3);
  b.ent('goose', 110); b.ent('goose', 114); b.gems(108, 112, 7); b.ent('check', 118);
  // 4: a pool with stepping stones; a waterfall over the middle stone until its sluice is closed
  b.ground(124, 140, '.'); b.pool(124, 140, 'W', 10); b.plat(127, 128, 7, '='); b.plat(131, 133, 7, '='); b.plat(136, 137, 7, '=');
  b.plat(126, 138, 0, 'I'); b.ent('sluice', 121, G, { id: 'e', open: true, ch: [126, 138, 0] }); b.ent('afall', 132, 7, { id: 'e', top: 1, push: -1 }); b.gems(131, 133, 5);
  b.ent('check', 144); b.ent('dummy', 150); b.ent('goose', 156); b.plat(158, 161, 6, '='); b.ent('chest', 159, 6); b.gems(164, 170, 7);
  // 5: the last climb to the treasure
  b.plat(172, 178, 1, 'I'); b.ent('sluice', 172, G, { id: 'f', ch: [172, 178, 1] }); b.ent('afall', 178, G, { id: 'f', top: 2, cut: 140 }); b.ent('wheel', 178, G, { id: 'f' });
  b.ent('alift', 181, G, { id: 'f', h: 4 }); b.ground(183, 199, '#', 5); b.gems(185, 189, 4); b.ent('end', 193, 5);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Акведук') };
}

// ---------- 87: Стрій «Черепаха» ----------
// towers stand behind the road; low roofs over the ram lanes so the rams can't be jumped
export function buildLevel87() {
  const b = mk(210);
  b.ground(0, 209); b.ent('start', 4); b.gems(8, 12, 7);
  const tower = (x: number, top = 4) => b.ent('tower', x, top);
  const roof = (a: number, e: number) => b.ceil(a, e, 5, 'C');
  b.ent('dummy', 18); tower(30); b.gems(24, 34, 8); b.ent('check', 38);
  roof(44, 60); b.ent('ram', 62); b.gems(46, 58, 8); b.ent('check', 64);
  tower(78); tower(88, 3); b.gems(76, 90, 8); b.ent('dummy', 94); b.ent('check', 98);
  roof(104, 118); b.ent('ram', 120); b.ent('ram', 140); b.gems(106, 116, 8); b.ent('check', 124);
  tower(132); b.plat(134, 137, 6, '='); b.ent('chest', 135, 6); b.ent('check', 146);
  tower(156); roof(160, 172); tower(176, 3); b.ent('ram', 174); b.gems(150, 180, 8); b.ent('dummy', 166);
  b.ent('check', 188); b.ent('dummy', 194); b.gems(196, 200, 7); b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Стрій «Черепаха»') };
}

// ---------- 88: Перегони колісниць ----------
export function buildLevel88() {
  const b = mk(280);
  b.ground(0, 279); b.ent('start', 4);
  b.ent('rival', 16, 9, { team: 'b', lane: 0, v: 300 }); b.ent('rival', 28, 9, { team: 'g', lane: 1, v: 306 });
  // gems hang at the hero's chest in one lane (0 near, 1 middle, 2 far): the hero is taller than a lane, so higher or lower they are caught from the next lane too
  const lg = (a: number, e: number, l: number) => b.gems(a, e, (RC_LANE[l] - 70) / TILE - 0.5);
  lg(30, 40, 1); lg(50, 60, 2); b.ent('cones', 70, 9, { w: 10 }); lg(90, 100, 0); lg(110, 118, 2);
  b.ent('cones', 135, 9, { w: 10 }); lg(150, 160, 1); lg(165, 175, 0); b.ent('cones', 195, 9, { w: 12 }); lg(215, 225, 2); lg(232, 242, 1);
  b.ent('end', 262);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Перегони колісниць') };
}

// ---------- 89: Дахи й підземні ходи ----------
// street (road), houses (brick walls under a tiled roof: D, since K is the spike tile and hurts), tunnels (a vault overhead, a grate at the door: break it)
export function buildLevel89() {
  const b = mk(210), G = b.G;
  b.ground(0, 209);
  const house = (a: number, e: number, top: number) => { for (let x = a; x <= e; x++) { b.set(x, top, 'D'); for (let r = top + 1; r < G; r++) b.set(x, r, 'H'); } };
  const tunnel = (a: number, e: number) => b.ceil(a, e, 5, 'C');
  const grate = (x: number) => { for (let r = 6; r < G; r++) b.set(x, r, 'G'); };
  b.ent('start', 3); b.ent('amph', 8); b.gems(10, 13, 7); b.ent('goose', 16);
  house(20, 32, 5); b.ent('dummy', 27, 5); b.gems(22, 25, 4); b.ent('catapult', 31, 5);
  b.ent('goose', 36); b.plat(38, 39, 6, '='); house(41, 58, 3); b.gems(43, 47, 2); b.ent('dummy', 50, 3); b.ent('catapult', 56, 3); b.ent('check', 44, 3);
  tunnel(62, 88); grate(62); b.ent('amph', 66); b.ent('lion', 80, G, { dir: -1 }); b.gems(68, 76, 8); b.ent('amph', 84); b.ent('check', 91);
  b.ent('goose', 96); b.ent('goose', 99); house(102, 112, 5); b.ent('catapult', 110, 5); b.ent('amph', 105, 5); b.gems(114, 118, 7);
  tunnel(122, 160); grate(122); b.ent('check', 126); b.ent('lion', 136, G, { dir: -1 }); b.ent('amph', 130); grate(141); b.ent('dummy', 146); b.ent('lion', 156, G, { dir: -1 }); b.gems(143, 152, 8); b.ent('amph', 150);
  b.ent('check', 164); house(168, 176, 5); b.ent('catapult', 174, 5); house(180, 190, 4); b.ent('dummy', 185, 4); b.gems(181, 189, 3); b.ent('chest', 188, 4);
  b.ent('goose', 194); b.ent('amph', 198); b.ent('end', 203);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Дахи й підземні ходи') };
}

// ---------- 90: Бронзовий Колос ----------
export function buildLevel90() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('goose', 16); b.ent('amph', 22); b.ent('dummy', 30); b.ent('check', 36); b.plat(40, 43, 6, '='); b.ent('chest', 41, 6);
  b.ent('catapult', 52); b.ent('goose', 58); b.ent('amph', 64); b.ent('dummy', 72); b.gems(76, 80, 7); b.ent('check', 88);
  b.plat(103, 105, 6, '='); b.plat(131, 133, 6, '=');
  for (const x of [109, 115, 121, 127]) b.ent('hatch', x);
  b.ent('colossus', 126);
  b.ent('end', 142);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Бронзовий Колос'), arena: { x0: 100, x1: 136, trigger: 102 } };
}
