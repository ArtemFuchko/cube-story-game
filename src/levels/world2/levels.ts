// World 2 levels 6-10: layouts.
import { mk } from '../shared/builder';

// ---------- 6: Нічне зомбі-село (mode night) ----------
export function buildLevel6() {
  const b = mk(170);
  b.ground(0, 16); b.ent('start', 3); b.gems(6, 8, 7); b.ent('lamp', 10, 7); b.ent('zombie', 14);
  b.ground(20, 38); b.ent('torch', 21); b.ent('house', 26); b.ent('zdoor', 27); b.plat(31, 34, 6); b.gems(32, 33, 5); b.ent('chest', 33, 6); b.ent('skeleton', 36);
  b.pool(39, 41, 'L');
  b.ground(42, 62); b.ent('torch', 43); b.ent('house', 48); b.ent('zdoor', 49); b.ent('zriser', 53); b.ent('jspider', 57); b.gems(59, 60, 7); b.ent('archer', 61, 6); b.plat(60, 62, 6);
  b.pool(63, 66, 'W'); b.plat(64, 65, 7); b.ent('d', 64, 6);
  b.ground(67, 90); b.ent('torch', 68); b.ent('lamp', 72, 6); b.ent('mutant', 76); b.ent('house', 80); b.ent('zdoor', 81); b.ent('chest', 85); b.ent('zriser', 88);
  b.ground(94, 118); b.plat(96, 98, 7); b.plat(100, 102, 5); b.gems(101, 102, 4); b.ent('torch', 95); b.ent('zombie', 99); b.ent('skeleton', 105); b.ent('house', 108); b.ent('zdoor', 109); b.ent('zriser', 113); b.ent('chest', 116);
  b.pool(119, 121, 'L');
  b.ground(122, 169); b.ent('torch', 123); b.ent('house', 128); b.ent('zdoor', 129); b.ent('mutant', 133); b.ent('zombie', 137); b.ent('archer', 141, 6); b.plat(140, 142, 6); b.ent('torch', 146);
  b.ent('zriser', 150); b.ent('zriser', 154); b.ent('skeleton', 157); b.gems(159, 161, 7); b.ent('end', 165);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Нічне село') };
}

// ---------- 7: Підводний острів (mode swim) ----------
export function buildLevel7() {
  const b = mk(180, 10);
  b.ground(0, 179, '#', 10);
  b.ent('start', 3, 10); b.gems(6, 9, 6); b.ent('vent', 12, 10); b.ent('crab', 16, 10);
  b.col(20, 0, 4); b.col(20, 8, 9); b.gems(20, 20, 6); b.ent('jelly', 24, 5); b.ent('chest', 27, 10);
  b.ceil(30, 40, 3, 'S'); b.ground(30, 40, '#', 8); b.gems(32, 38, 6); b.ent('drowned', 44, 10); b.ent('vent', 47, 10);
  b.col(52, 0, 6); b.ent('jelly', 56, 7); b.ent('jelly', 60, 3); b.gems(58, 58, 8); b.ent('airck', 63, 6);
  b.ground(66, 72, '#', 7); b.ent('crab', 69, 7); b.ent('chest', 71, 7); b.ent('vent', 76, 10); b.col(80, 4, 9); b.gems(80, 80, 2);
  b.ent('jelly', 84, 4); b.ent('jelly', 88, 8); b.ent('drowned', 90, 10); b.ceil(93, 104, 5, 'S'); b.gems(95, 102, 8); b.ent('vent', 99, 10);
  b.ent('airck', 108, 4); b.col(112, 0, 3); b.col(112, 7, 9); b.ent('jelly', 116, 5); b.ent('crab', 118, 10); b.ent('jelly', 122, 3); b.ent('chest', 124, 10); b.ent('vent', 127, 10);
  b.col(131, 0, 5); b.col(136, 5, 9); b.gems(133, 134, 8); b.ent('drowned', 140, 10); b.ent('jelly', 144, 6); b.ent('jelly', 148, 2); b.ent('vent', 151, 10);
  b.ent('airck', 155, 5); b.ceil(158, 168, 4, 'S'); b.ground(158, 168, '#', 8); b.gems(159, 167, 6); b.ent('jelly', 172, 5); b.ent('end', 176, 10);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Підводний острів') };
}

// ---------- 8: Павуча втеча (mode chase) ----------
export function buildLevel8() {
  const b = mk(210);
  b.ceil(0, 209, 0);
  b.ground(0, 16); b.ent('start', 5); b.gems(9, 11, 7);
  b.ground(19, 34); b.ent('slime', 26); b.gems(22, 23, 7); b.ceil(29, 32, 6); b.gems(30, 31, 8);
  b.ground(37, 52); b.ent('jspider', 42); b.plat(46, 47, 7, 'S'); b.ent('d', 47, 6); b.ent('check', 50);
  b.ground(55, 59); b.ground(62, 80); b.ent('spider', 66); b.ent('hspider', 70); b.ceil(73, 77, 6); b.gems(74, 76, 8); b.ent('slime', 79);
  b.ground(84, 100); b.plat(87, 88, 7, 'S'); b.plat(90, 91, 5, 'S'); b.gems(90, 91, 4); b.ent('jspider', 95); b.ent('check', 99);
  b.ground(103, 106); b.ground(109, 112); b.ground(115, 132); b.ent('spider', 119); b.ent('spider', 123); b.ceil(126, 130, 6); b.ent('d', 128, 8);
  b.ground(136, 150); b.ent('golem', 141); b.plat(144, 146, 6, 'S'); b.gems(144, 146, 5); b.ent('check', 149);
  b.ground(153, 158); b.ground(161, 178); b.ent('hspider', 165); b.ent('jspider', 170); b.ceil(173, 176, 6); b.ent('slime', 177);
  b.ground(181, 209); b.gems(184, 187, 7); b.ent('end', 203);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Павуча втеча') };
}

// ---------- 9: Лавовий серфінг (mode surf) ----------
export function buildLevel9() {
  const b = mk(170), G = b.G;
  b.ground(0, 13); b.ent('start', 3); b.gems(5, 7, 7); b.ent('surfrock', 11);
  b.pool(14, 155, 'L', G + 1);
  const pil = [24, 37, 52, 69, 83, 101, 118, 134, 146];
  for (const x of pil) b.ent('pillar', x, G, { h: x % 3 ? 2 : 1 });
  for (const [x, r] of [[20, 7], [30, 5], [44, 6], [58, 5], [75, 7], [91, 5], [108, 6], [125, 5], [140, 6]]) b.gems(x, x + 1, r);
  for (const x of [33, 62, 95, 128]) b.ent('strider', x, G);
  for (const x of [47, 79, 113, 150]) b.ent('mgolem', x, G);
  for (const x of [41, 88, 121]) b.ent('fireb', x, G);
  for (const x of [56, 104]) b.ent('airck', x, G - 2);
  b.ground(156, 169); b.ent('end', 165);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Лавовий серфінг') };
}

// ---------- 10: Політ на Фантомі + Грозовий Король (mode fly) ----------
export function buildLevel10() {
  const b = mk(240), G = b.G;
  b.ground(0, 12, '#'); b.ent('start', 3); b.gems(5, 7, 7); b.ent('phantom', 10, G);
  for (const [x, r] of [[20, 4], [28, 7], [36, 3], [46, 6], [58, 2], [66, 8], [80, 5], [92, 3], [104, 7], [118, 4], [130, 6], [146, 3], [160, 7], [172, 5], [186, 4]]) b.gems(x, x + 2, r);
  for (const [x, r] of [[25, 5], [40, 3], [54, 7], [70, 4], [86, 6], [99, 2], [112, 5], [124, 8], [138, 4], [152, 6], [166, 3], [180, 7]]) b.ent('phant', x, r);
  for (const [x, r] of [[33, 2], [61, 8], [76, 1], [95, 7], [109, 3], [134, 8], [157, 2], [176, 8]]) b.ent('tcloud', x, r);
  for (const x of [64, 128]) b.ent('airck', x, 7);
  b.ent('stormking', 225, 5);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Політ на Фантомі'), arena: { x0: 204, x1: 232, trigger: 208 } };
}
