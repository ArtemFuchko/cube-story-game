// World 14 levels 66-70: layouts.
import { ROWS } from '../../engine/core';
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';
import { WS_CAB, WS_ROOF } from './mechanics';

export function buildLevel66() {
  const b = mk(184), G = b.G;
  const house = (a: number, e: number, top: number) => { b.ground(a, e, 'H', top); b.plat(a, e, top, 'D'); };
  const booth = (x: number, kind: string) => { b.ent('wsBooth', x, G, { kind, gate: 9 }); b.col(x + 9, 1, G - 1, 'G'); };
  b.ground(0, 183); b.ent('start', 3); b.gems(6, 9, 7); b.ent('wsBandit', 15);
  house(19, 22, 6); b.gems(19, 22, 5); b.ent('check', 26);
  booth(30, 'duel');
  b.ent('wsSnake', 45); b.plat(49, 52, 6, '='); b.gems(49, 52, 5); b.ent('wsVulture', 55, 3); b.ent('wsCactus', 60); b.ent('chest', 62); b.ent('check', 66);
  booth(70, 'bottles');
  b.ent('wsBandit', 92); house(95, 98, 6); b.ent('wsBandit', 97, 6); b.ent('wsSnake', 102); b.gems(85, 88, 7); b.ent('wsVulture', 105, 3); b.ent('check', 108);
  booth(112, 'lasso');
  b.ent('wsCactus', 128); b.ent('wsBandit', 134); b.plat(138, 141, 6, '='); b.ent('chest', 140, 6); b.ent('wsSnake', 146); b.ent('check', 150);
  house(154, 158, 7); b.gems(154, 158, 6); b.ent('wsBandit', 163); b.ent('wsVulture', 166, 3); b.ent('wsCactus', 170); b.gems(172, 175, 7); b.ent('end', 178);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Курне містечко') };
}
export function buildLevel67() {
  const b = mk(240), run = (a: number, e: number) => b.ground(a, e);
  // gaps grow 3, 4, 6, 7, 7 tiles: from 6 on only a pumped-up car clears them. A full-speed jump is ~11 tiles long,
  // so each cactus stands 12+ tiles before the next gap or beam; beams sit one row over a ducked hero
  run(0, 34); b.ent('start', 3); b.gems(8, 13, 7); b.ent('wsCact', 14); b.gems(35, 37, 6);
  run(38, 76); b.ent('check', 40); b.ceil(54, 57, 6); b.gems(54, 57, 8); b.ent('wsCact', 64); b.gems(77, 80, 6);
  run(81, 112); b.ent('check', 83); b.plat(88, 91, 5, '='); b.gems(88, 91, 4); b.ent('wsVulture', 92, 4); b.ent('wsCact', 99); b.gems(113, 118, 5);
  run(119, 152); b.ent('check', 121); b.ceil(132, 136, 6); b.gems(132, 136, 8); b.gems(153, 159, 4);
  run(160, 194); b.ent('check', 162); b.ent('wsVulture', 168, 4); b.plat(172, 175, 5, '='); b.ent('chest', 173, 5); b.ent('wsCact', 182); b.gems(195, 201, 4);
  run(202, 239); b.ent('check', 204); b.ceil(214, 218, 6); b.gems(214, 218, 8); b.ent('wsCact', 226); b.gems(229, 232, 7); b.ent('end', 236);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Дрезина') };
}
export function buildLevel68() {
  const b = mk(214);
  b.ground(0, 26); b.ent('start', 3); b.gems(6, 9, 7); b.ent('wsBandit', 14); b.ent('wsCrate', 20); b.gems(18, 22, 5);
  // a cliff 5 rows high: the hook on its edge pulls the hero up
  b.ground(27, 52, '#', 4); b.ent('wsHook', 27, 4, { tx: 29, ty: 4 }); b.ent('wsSnake', 36, 4); b.gems(33, 37, 2); b.ent('check', 40, 4); b.ent('wsBandit', 47, 4);
  b.ground(53, 76); b.ent('wsCactus', 60); b.ent('check', 66);
  // a wall 5 rows high with a crate on top: pull it down, climb it
  b.ground(77, 96, '#', 4); b.ent('wsCrate', 78, 4); b.ent('wsCrate', 80, 4); b.gems(84, 88, 3); b.ent('wsVulture', 90, 1);
  // a wide chasm: the hook on a post on the far side
  b.ground(103, 115, '#', 2); b.ent('wsHook', 103, 2, { tx: 105, ty: 2 }); b.gems(98, 102, 3); b.ent('check', 108, 2); b.ground(116, 132); b.gems(110, 114, 1);
  b.ent('wsBandit', 120); b.ent('wsBandit', 126); b.plat(124, 127, 6, '='); b.ent('chest', 125, 6); b.ent('wsSnake', 130);
  b.ground(133, 160, '#', 6); b.ent('wsCrate', 140, 6); b.ent('wsCactus', 146, 6); b.ent('check', 150, 6); b.gems(152, 158, 5);
  b.ground(161, 213); b.ent('wsVulture', 166, 3); b.ent('wsBandit', 172); b.ground(176, 190, '#', 4); b.ent('wsHook', 176, 4, { tx: 178, ty: 4 });
  b.ent('wsSnake', 184, 4); b.gems(180, 188, 3); b.ent('check', 194); b.ent('wsCactus', 198); b.gems(200, 204, 7); b.ent('end', 208);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ласо в каньйоні') };
}
// a wsWagon: roof row 5, floor row 9; the open space between is the inside. hatches: roof holes (absolute cols)
function wsWagon(b: LevelBuilder, a: number, e: number, hatches: number[] = []) {
  b.plat(a, e, WS_ROOF, 'D'); b.ground(a, e, '#');
  // a one-row step in the hatch: from the floor alone a jump barely clears the roof
  for (const h of hatches) { b.set(h, WS_ROOF, '.'); b.set(h + 1, WS_ROOF, '.'); b.col(h + 1, 8, 8, 'S'); }
  (b.insides = b.insides || []).push([a, e]);
}
const wsCoupler = (b: LevelBuilder, a: number) => b.plat(a, a + 1, 9, '=');
export function buildLevel69() {
  const b = mk(236);
  wsWagon(b, 0, 22, [17]); b.ent('start', 3, WS_ROOF); b.gems(6, 10, 3); b.ent('wsBandit', 12, WS_ROOF); b.ent('wsCrate', 8);
  wsCoupler(b, 23); wsWagon(b, 25, 46, [27, 42]); b.ceil(30, 38, 2, 'C'); b.ent('wsBandit', 34); b.gems(31, 37, 7); b.ent('check', 44, WS_ROOF);
  wsCoupler(b, 47); wsWagon(b, 49, 72, [60]); b.ent('wsVulture', 54, 1); b.ent('wsBandit', 57, WS_ROOF); b.gems(50, 54, 3); b.ent('wsBandit', 66); b.ent('chest', 70);
  wsCoupler(b, 73); wsWagon(b, 75, 98, [76, 93]); b.ceil(80, 90, 2, 'C'); b.ent('wsCactus', 84); b.ent('wsBandit', 89); b.gems(81, 87, 7); b.ent('check', 96, WS_ROOF);
  wsCoupler(b, 99); wsWagon(b, 101, 124, [112]); b.ent('wsVulture', 106, 1); b.ent('wsBandit', 110, WS_ROOF); b.ent('wsSnake', 118, WS_ROOF); b.gems(102, 108, 3);
  wsCoupler(b, 125); wsWagon(b, 127, 150, [128, 146]); b.ceil(132, 143, 2, 'C'); b.ent('wsBandit', 135); b.ent('wsBandit', 140); b.gems(133, 142, 7); b.ent('check', 149, WS_ROOF);
  wsCoupler(b, 151); wsWagon(b, 153, 176, [165]); b.ent('wsVulture', 158, 1); b.ent('wsVulture', 170, 1); b.ent('wsBandit', 162, WS_ROOF); b.plat(166, 168, 3, '='); b.ent('chest', 167, 3); b.ent('wsCactus', 172);
  wsCoupler(b, 177); wsWagon(b, 179, 206, [180, 200]); b.ceil(184, 197, 2, 'C'); b.ent('wsBandit', 188); b.ent('wsSnake', 194); b.gems(185, 196, 7); b.ent('check', 205, WS_ROOF);
  wsCoupler(b, 207); wsWagon(b, 209, 235); b.ent('wsBandit', 214, WS_ROOF); b.gems(216, 222, 3); b.ent('end', 228, WS_ROOF);
  return { W: b.W, grid: b.grid, ents: b.ents, insides: b.insides, name: tr('Дахами потяга') };
}

// ---------- 70: Black Hat on the steam engine (boss) ----------
export function buildLevel70() {
  const b = mk(140);
  wsWagon(b, 0, 22, [18]); b.ent('start', 3, WS_ROOF); b.gems(6, 10, 3); b.ent('wsBandit', 13, WS_ROOF); b.ent('wsCrate', 9);
  wsCoupler(b, 23); wsWagon(b, 25, 48, [26, 44]); b.ceil(30, 40, 2, 'C'); b.ent('wsBandit', 33); b.ent('wsCactus', 38); b.gems(31, 39, 7); b.ent('check', 47, WS_ROOF);
  wsCoupler(b, 49); wsWagon(b, 51, 74, [62]); b.ent('wsVulture', 56, 1); b.ent('wsBandit', 60, WS_ROOF); b.ent('chest', 70); b.gems(52, 56, 3); b.ent('check', 72, WS_ROOF);
  wsCoupler(b, 75); wsWagon(b, 77, 96); b.ent('wsBandit', 84, WS_ROOF); b.ent('wsSnake', 90, WS_ROOF); b.ent('check', 95, WS_ROOF);
  // the last wsWagon is the arena: a solid wsWagon with its roof; the cab of the engine is a solid block one row higher
  b.ground(98, WS_CAB - 1, 'H', WS_ROOF + 1); b.plat(98, WS_CAB - 1, WS_ROOF, 'D');
  for (let x = WS_CAB; x < WS_CAB + 5; x++) for (let r = WS_ROOF - 1; r < ROWS; r++) b.set(x, r, 'R');
  b.ent('wsBoss', WS_CAB + 2, WS_ROOF - 1);
  return { W: b.W, grid: b.grid, ents: b.ents, insides: b.insides, name: tr('Бандит на паровозі'), arena: { x0: WS_CAB - 14, x1: WS_CAB + 5, trigger: WS_CAB - 12 } };
}
