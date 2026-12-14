// World 9 levels 41-45: layouts.
import { mk } from '../shared/builder';

// ---------- 41: Астероїдний пояс (fly the rocket through drifting asteroids) ----------
export function buildLevel41() {
  const b = mk(240), G = b.G;
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7); b.ent('rocket', 10, G);
  for (const [x, r] of [[18, 5], [26, 3], [34, 7], [44, 4], [54, 6], [64, 2], [74, 7], [86, 4], [96, 6], [108, 3], [120, 7], [132, 5], [144, 2], [156, 6], [168, 4], [180, 7], [192, 3], [204, 5], [216, 6]]) b.gems(x, x + 2, r);
  const rocks: [number, number, string?, number?][] = [[24, 6], [30, 2], [38, 8, 'aster2', 1.5], [48, 4], [56, 7, 'sjunk'], [62, 2, 'aster2'], [70, 5, 'aster', 1.6], [80, 8], [88, 3, 'sjunk'], [96, 6, 'aster2'], [104, 2], [112, 7, 'aster', 1.5],
    [120, 4, 'aster2'], [128, 8, 'sjunk'], [136, 3], [142, 6, 'aster2', 1.6], [150, 2, 'sjunk'], [158, 7], [166, 4, 'aster2'], [174, 8, 'aster', 1.5], [182, 3, 'sjunk'], [190, 6], [198, 2, 'aster2'], [206, 5, 'aster', 1.6], [214, 8, 'sjunk'], [222, 4]];
  for (const [x, r, k, big] of rocks) b.ent(k || 'aster', x, r, { big: big || 1, v: 90 + (x % 5) * 15 });
  for (const x of [80, 160]) b.ent('airck', x, 7);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Астероїдний пояс') };
}

// ---------- 42: Місячна база (low gravity, three tiers: moon dust, rock shelves, the base on top) ----------
export function buildLevel42() {
  const b = mk(200);
  const base = (a: number, e: number, top: number) => { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('mcrab', 16); b.plat(20, 24, 5, '#'); b.gems(20, 24, 4); b.ent('check', 28);
  base(30, 40, 3); b.ent('chest', 38, 3); b.gems(31, 37, 2); b.ent('meteor', 34); b.ent('ufo', 46, 3);
  b.ent('mcrab', 50); b.plat(54, 57, 5, 'H'); base(60, 72, 3); b.gems(61, 71, 2); b.ent('check', 62);
  b.ent('meteor', 66); b.ent('mcrab', 78); b.plat(82, 86, 5, '#'); b.ent('chest', 84, 5); b.ent('ufo', 90, 3);
  b.ent('check', 96); b.plat(100, 103, 5, '='); base(106, 120, 3); b.gems(107, 119, 2); b.ent('meteor', 112); b.ent('mcrab', 116);
  b.ent('mcrab', 126); b.plat(130, 134, 5, '#'); b.ent('check', 136); b.ent('ufo', 142, 3); b.ent('meteor', 146);
  base(150, 164, 3); b.ent('chest', 160, 3); b.gems(151, 163, 2); b.ent('mcrab', 156); b.plat(168, 172, 5, '='); b.ent('meteor', 176);
  b.ent('mcrab', 184); b.gems(186, 190, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Місячна база') };
}

// ---------- 43: Відкритий космос (islands over the void, fly between them on the jetpack) ----------
export function buildLevel43() {
  const b = mk(210), G = b.G;
  const isle = (a: number, e: number, top = G) => { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); };
  isle(0, 10); b.ent('start', 3); b.gems(5, 8, 7);
  b.gems(13, 16, 6); isle(19, 24, 8); b.ent('orb', 22, 8); b.gems(27, 30, 5);
  isle(33, 38, 7); b.ent('check', 35, 7); b.ent('ray', 44, 4); b.gems(41, 46, 5); b.ent('orb', 48, 5);
  isle(52, 55, 9); b.plat(58, 61, 6, '='); b.gems(58, 61, 5); isle(66, 72, 8); b.ent('chest', 70, 8); b.ent('check', 68, 8);
  b.ent('ufo', 78, 3); b.ent('orb', 80, 6); b.gems(76, 84, 5); isle(88, 92, 6); b.ent('ray', 96, 3); b.ent('orb', 99, 7);
  isle(104, 110, 9); b.ent('check', 106, 9); b.plat(114, 116, 7, '='); b.gems(114, 116, 6); b.ent('orb', 120, 4); isle(124, 129, 7); b.ent('chest', 127, 7);
  b.ent('ray', 134, 4); b.ent('orb', 137, 6); isle(141, 146, 8); b.ent('check', 143, 8); b.gems(149, 154, 6); b.ent('ufo', 152, 3);
  b.ent('orb', 156, 6); isle(160, 164, 6); b.plat(168, 170, 8, '='); b.ent('ray', 174, 4); b.ent('orb', 177, 5); isle(181, 186, 7); b.ent('chest', 184, 7);
  b.gems(189, 194, 6); isle(197, 209, 8); b.ent('end', 204, 8);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Відкритий космос') };
}

// ---------- 44: Орбітальна станція (holes in the floor and in the ceiling: flip gravity to pass) ----------
// rows: 0 hull, 1 ceiling deck, 2..8 the corridor (7 rows), 9 floor. The beam sits on row 5: 3 free rows on both sides.
export function buildLevel44() {
  const b = mk(200), G = b.G;
  const deck = (a: number, e: number) => b.ground(a, e), roof = (a: number, e: number) => { b.ceil(a, e, 0, 'C'); b.plat(a, e, 1, 'D'); };
  const up = (x: number) => b.ent('gpad', x, G), down = (x: number) => b.ent('gpad', x, 2, { ceil: 1 });
  roof(0, 199);
  deck(0, 22); b.ent('start', 3); b.gems(6, 9, 7); up(16); b.gems(18, 30, 3);
  deck(31, 52); down(34); b.ent('check', 37); b.plat(40, 43, 5, 'H'); b.gems(40, 43, 4); b.ent('ufo', 47, 4); up(50); b.gems(53, 61, 3);
  deck(62, 86); down(64); b.ent('check', 67); b.ent('chest', 70); b.ent('meteor', 75); b.plat(78, 81, 5, 'H'); up(84); b.gems(87, 97, 3);
  // a hole in the ceiling (walk on the floor under it), then a pit (walk on the ceiling over it)
  deck(98, 117); down(100); b.ent('check', 102); b.ent('ufo', 106, 4); b.ent('chest', 104);
  for (let x = 109; x <= 112; x++) { b.set(x, 0, '.'); b.set(x, 1, '.'); }
  b.gems(109, 112, 7); up(115); b.gems(118, 124, 3);
  deck(125, 170); down(127); b.ent('check', 130); b.plat(150, 154, 5, 'H'); b.gems(150, 154, 4); b.ent('meteor', 158); b.ent('ufo', 163, 4);
  up(168); b.gems(171, 178, 3);
  deck(179, 199); down(181); b.gems(184, 188, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Орбітальна станція') };
}

// ---------- 45: Зоряний Кракен (boss) ----------
// Attacks in turn: a tentacle slam (a pink glow on the floor first), a nebula cloud that drifts over the screen,
// a star shower (dark shadows show where the stones fall). After each attack the third eye on its forehead opens:
// only then does it take hits. Half health: red brows, faster and more stones.
export function buildLevel45() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('mcrab', 18); b.ent('check', 26); b.plat(30, 33, 5, 'H'); b.ent('chest', 31, 5); b.ent('ufo', 40, 4); b.ent('meteor', 46);
  b.ent('check', 56); b.ent('mcrab', 64); b.gems(60, 64, 7); b.ent('meteor', 74); b.ent('chest', 82); b.ent('check', 90);
  b.ent('kraken', 124);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Зоряний Кракен'), arena: { x0: 106, x1: 134, trigger: 108 } };
}
