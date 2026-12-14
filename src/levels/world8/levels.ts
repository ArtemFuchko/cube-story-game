// World 8 levels 36-40: layouts.
import { mk } from '../shared/builder';
import type { LevelBuilder } from '../shared/builder';

// a rooftop: glass block column a..e from row top down, glass roof on top
function cyRoof(b: LevelBuilder, a: number, e: number, top: number) { b.ground(a, e, 'S', top); b.plat(a, e, top, 'D'); }
// an upper-tier roof slab over the street (the street stays open below it)
function cyDeck(b: LevelBuilder, a: number, e: number, top: number) { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); }

// ---------- 36: Вулиці майбутнього (two tiers: street with robot dogs below, rooftops with diamonds and drones above) ----------
export function buildLevel36() {
  const b = mk(210);
  b.ground(0, 209); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('robodog', 18); b.ent('check', 26); b.plat(14, 16, 5, 'H'); b.ent('chest', 15, 5);
  // rooftops: climb by crates and ledges, walk along the glass roofs, drones over them
  b.plat(30, 31, 7, 'H'); b.plat(33, 36, 5); cyDeck(b, 38, 50, 4); b.gems(39, 49, 3); b.ent('cydrone', 46, 2);
  b.ent('robodog', 42); b.ent('robodog', 52); b.plat(52, 55, 5); cyDeck(b, 57, 66, 4); b.ent('chest', 63, 4);
  b.ent('check', 70); b.ent('robodog', 78); b.ent('robodog', 86);
  b.plat(74, 75, 7, 'H'); b.plat(77, 80, 5); cyDeck(b, 82, 98, 4); b.gems(83, 97, 3); b.ent('cydrone', 88, 2); b.ent('cydrone', 95, 2);
  b.ent('check', 104); b.ent('robodog', 110); b.ent('robodog', 116); b.gems(106, 109, 7);
  b.plat(112, 115, 5); cyDeck(b, 118, 128, 4); b.ent('chest', 124, 4); b.plat(130, 134, 5); cyDeck(b, 136, 150, 4); b.gems(137, 149, 3); b.ent('cydrone', 143, 2);
  b.ent('robodog', 132); b.ent('robodog', 146); b.ent('check', 156);
  b.plat(160, 161, 7, 'H'); b.plat(163, 167, 5); cyDeck(b, 169, 186, 4); b.gems(170, 185, 3); b.ent('cydrone', 175, 2); b.ent('cydrone', 182, 2);
  b.ent('robodog', 172); b.ent('robodog', 180); b.ent('chest', 190); b.gems(194, 198, 7);
  b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вулиці майбутнього') };
}

// ---------- 37: Летюча машина (fly between the towers in a stream of flying cars) ----------
export function buildLevel37() {
  const b = mk(240), G = b.G;
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7); b.ent('mycar', 10, G);
  for (const [x, r] of [[18, 5], [26, 3], [34, 7], [44, 4], [54, 6], [64, 2], [74, 7], [86, 4], [96, 6], [108, 3], [120, 7], [132, 5], [144, 2], [156, 6], [168, 4], [180, 7], [192, 3], [204, 5], [216, 6]]) b.gems(x, x + 2, r);
  const lanes: [number, number, string][] = [[24, 6, 'taxi'], [32, 3, 'pod'], [40, 8, 'taxi'], [50, 5, 'pod'], [58, 2, 'taxi'], [66, 7, 'pod'], [76, 4, 'taxi'], [84, 8, 'pod'], [92, 2, 'taxi'], [100, 6, 'pod'], [110, 4, 'taxi'], [118, 8, 'pod'],
    [126, 3, 'taxi'], [134, 6, 'pod'], [142, 8, 'taxi'], [150, 4, 'pod'], [158, 2, 'taxi'], [166, 7, 'pod'], [174, 5, 'taxi'], [182, 3, 'pod'], [190, 8, 'taxi'], [198, 5, 'pod'], [206, 2, 'taxi'], [214, 7, 'pod'], [222, 4, 'taxi']];
  for (const [x, r, k] of lanes) b.ent(k, x, r);
  for (const x of [80, 160]) b.ent('airck', x, 7);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Летюча машина') };
}

// ---------- 38: Голо-мости (rooftops over the street far below, bridges of light that come and go) ----------
export function buildLevel38() {
  const b = mk(200), R = 6;
  const roof = (a: number, e: number) => cyRoof(b, a, e, R);
  const holo = (a: number, e: number, per: number, ph: number, row = R) => { b.plat(a, e, row, 'I'); b.ent('holo', a, row, { e, per, ph }); };
  roof(0, 10); b.ent('start', 3, R); b.gems(5, 8, R - 2);
  holo(12, 17, 3600, 0); roof(19, 26); b.ent('check', 22, R); b.gems(13, 16, R - 2);
  holo(28, 34, 3600, 1200); roof(36, 41); b.ent('chest', 39, R);
  holo(43, 46, 3000, 0); holo(48, 51, 3000, 1500); roof(53, 58); b.ent('check', 55, R); b.gems(43, 51, R - 2);
  holo(60, 66, 3400, 600, R - 1); b.ent('cydrone', 63, 2); roof(68, 74); b.ent('chest', 72, R);
  holo(76, 79, 2800, 0); holo(81, 84, 2800, 1400); holo(86, 89, 2800, 0); roof(91, 97); b.ent('check', 93, R); b.gems(76, 89, R - 2);
  holo(99, 104, 3200, 0, R - 2); roof(106, 110); b.ent('robodog', 108, R);
  holo(112, 118, 3000, 900); b.ent('cydrone', 115, 2); roof(120, 126); b.ent('check', 122, R); b.ent('chest', 125, R);
  holo(128, 131, 2600, 0); holo(133, 136, 2600, 1300); holo(138, 141, 2600, 0); holo(143, 146, 2600, 1300); roof(148, 154); b.ent('check', 150, R); b.gems(128, 146, R - 2);
  holo(156, 162, 3000, 0, R - 1); b.ent('cydrone', 159, 2); roof(164, 170); b.ent('chest', 168, R);
  holo(172, 178, 2800, 700); roof(180, 199); b.gems(182, 186, R - 2); b.ent('end', 194, R);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Голо-мости') };
}

// ---------- 39: Хакерська лабораторія (hit a terminal to open its door, laser barriers blink on and off, turrets) ----------
export function buildLevel39() {
  const b = mk(200), G = b.G;
  b.ceil(0, 199, 1, 'C'); b.ground(0, 199);
  const door = (x: number, id: number) => { b.col(x, 2, G - 5, 'C'); b.col(x, G - 4, G - 1, 'G'); b.ent('labdoor', x, G, { id }); };
  b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('robodog', 16); b.ent('terminal', 22, G, { id: 1 }); door(28, 1); b.ent('check', 31);
  b.ent('barrier', 36, G, { per: 3000 }); b.gems(38, 41, 7); b.ent('barrier', 44, G, { per: 3000, ph: 1500 }); b.plat(47, 50, 5, 'H'); b.ent('chest', 48, 5);
  b.ent('turret', 58, G); b.ent('robodog', 64); b.ent('terminal', 68, G, { id: 2 }); door(74, 2); b.ent('check', 77);
  b.ent('barrier', 82, G, { per: 2600 }); b.ent('barrier', 88, G, { per: 2600, ph: 1300 }); b.ent('barrier', 94, G, { per: 2600 }); b.gems(83, 93, 7);
  b.ent('check', 99); b.ent('turret', 108, G); b.plat(103, 106, 5, 'H'); b.gems(103, 106, 4); b.ent('robodog', 114); b.ent('turret', 122, G);
  b.ent('terminal', 126, G, { id: 3 }); b.plat(118, 120, 5, 'H'); b.ent('chest', 119, 5); door(132, 3); b.ent('check', 135);
  b.ent('barrier', 140, G, { per: 2400 }); b.ent('robodog', 146); b.ent('barrier', 152, G, { per: 2400, ph: 1200 }); b.ent('turret', 162, G);
  b.ent('cydrone', 168, 4); b.ent('terminal', 172, G, { id: 4 }); door(178, 4); b.ent('chest', 184); b.gems(186, 190, 7);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Хакерська лабораторія') };
}

// ---------- 40: Мега-Робот (boss) ----------

export function buildLevel40() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('robodog', 18); b.ent('check', 26); b.plat(30, 33, 5, 'H'); b.ent('chest', 31, 5); b.ent('cydrone', 40, 4); b.ent('robodog', 46);
  b.ent('check', 56); b.ent('turret', 66, G); b.gems(60, 64, 7); b.ent('robodog', 74); b.ent('chest', 82); b.ent('check', 90);
  b.ent('mega', 126);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Мега-Робот'), arena: { x0: 108, x1: 132, trigger: 110 } };
}
