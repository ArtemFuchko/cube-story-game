// World 5 levels 21-25: layouts.
import { mk } from '../shared/builder';
import { quietFloor } from './mechanics';

// ---------- 21: Сходи вниз (stairs down into the dark city) ----------
export function buildLevel21() {
  const b = mk(190);
  const step = (a: number, e: number, top: number) => b.ground(a, e, '#', top);
  step(0, 18, 5); b.ent('start', 3, 5); b.gems(6, 9, 4); b.ent('chest', 15, 5);
  step(19, 26, 6); step(27, 34, 7); step(35, 42, 8); b.gems(28, 33, 6);
  step(43, 70, 9); b.ent('check', 45); quietFloor(b, 50, 58, 'D'); b.ent('listener', 54); b.gems(51, 57, 7); b.plat(62, 65, 6); b.ent('chest', 64, 6);
  step(71, 78, 8); step(79, 86, 7); b.gems(80, 85, 6);
  step(87, 120, 9); b.ent('check', 89); quietFloor(b, 94, 98, 'H'); b.ent('listener', 98); b.plat(104, 107, 6); b.gems(104, 107, 5);
  quietFloor(b, 113, 118, 'D'); b.ent('listener', 113); b.ent('chest', 119);
  step(121, 128, 8); step(129, 136, 7); step(137, 189, 9); b.ent('check', 139);
  quietFloor(b, 144, 149, 'D'); b.ent('listener', 147); b.ent('listener', 152); b.gems(144, 152, 7);
  b.plat(156, 160, 6); b.ent('chest', 158, 6); quietFloor(b, 168, 173, 'H'); b.ent('listener', 168); b.gems(175, 179, 7);
  b.ent('end', 185);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сходи вниз') };
}

// ---------- 22: Сонні сенсори (listeners in a row, first shriekers) ----------
export function buildLevel22() {
  const b = mk(200);
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  quietFloor(b, 14, 22, 'D'); b.ent('listener', 18); b.ent('check', 26);
  quietFloor(b, 30, 44, 'H'); b.ent('listener', 33); b.ent('listener', 40); b.plat(36, 38, 5); b.ent('chest', 37, 5);
  quietFloor(b, 50, 58, 'D'); b.ent('shrieker', 54); b.gems(50, 58, 7); b.ent('check', 62);
  b.ceil(66, 74, 6, 'S'); quietFloor(b, 66, 74, 'H'); b.ent('listener', 70); b.gems(66, 74, 8);
  b.ent('check', 80); quietFloor(b, 84, 100, 'D'); b.ent('listener', 87); b.ent('shrieker', 92); b.ent('listener', 97); b.plat(90, 94, 5); b.gems(90, 94, 4);
  b.ent('chest', 104); b.ent('check', 108); quietFloor(b, 112, 124, 'H'); b.ent('shrieker', 115); b.ent('listener', 121);
  b.pool(128, 131, 'W'); b.plat(129, 130, 7); b.ent('d', 129, 6);
  b.ent('check', 135); quietFloor(b, 140, 156, 'D'); b.ent('listener', 143); b.ent('shrieker', 148); b.ent('listener', 153); b.ceil(146, 150, 5, 'S');
  b.gems(160, 164, 7); b.ent('check', 166); quietFloor(b, 170, 186, 'H'); b.ent('shrieker', 174); b.ent('listener', 179); b.ent('shrieker', 184); b.ent('chest', 190);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сонні сенсори') };
}

// ---------- 23: Підземне озеро (mode lake: swim, air from moss vents, red jellies wake up when you swim close) ----------
export function buildLevel23() {
  const b = mk(180, 10);
  b.ground(0, 179, '#', 10);
  b.ent('start', 3, 10); b.gems(6, 9, 9); b.ent('mossvent', 12, 10); b.ent('earjelly', 18, 6);
  b.col(22, 0, 4); b.col(22, 8, 9); b.gems(22, 22, 6); b.ent('earjelly', 27, 4); b.ent('chest', 30, 10);
  b.ceil(33, 42, 3, 'S'); b.ground(33, 42, '#', 8); b.gems(34, 41, 6); b.ent('mossvent', 46, 10); b.ent('earjelly', 50, 7);
  b.col(54, 0, 6); b.ent('earjelly', 58, 3); b.gems(60, 61, 8); b.ent('airck', 64, 6);
  b.ground(67, 73, '#', 7); b.ent('chest', 71, 7); b.ent('mossvent', 77, 10); b.col(81, 4, 9); b.gems(81, 81, 2);
  b.ent('earjelly', 86, 5); b.ent('earjelly', 91, 8); b.ceil(95, 106, 5, 'S'); b.gems(96, 104, 8); b.ent('mossvent', 101, 10);
  b.ent('airck', 110, 4); b.col(114, 0, 3); b.col(114, 7, 9); b.ent('earjelly', 118, 5); b.ent('earjelly', 124, 3); b.ent('chest', 126, 10); b.ent('mossvent', 129, 10);
  b.col(133, 0, 5); b.col(138, 5, 9); b.gems(135, 136, 8); b.ent('earjelly', 143, 6); b.ent('earjelly', 148, 2); b.ent('mossvent', 152, 10);
  b.ent('airck', 156, 5); b.ceil(159, 168, 4, 'S'); b.ground(159, 168, '#', 8); b.gems(160, 167, 6); b.ent('earjelly', 172, 5); b.ent('end', 176, 10);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Підземне озеро') };
}

// ---------- 24: Бібліотека тиші (two tiers: loud hall below, quiet shelves on top) ----------
export function buildLevel24() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  for (const x of [12, 40, 70, 100, 130, 160, 188]) b.ent('shelf', x, G, { h: 4 });
  // lower hall: listeners and shriekers on stone, few silent spots
  b.ent('listener', 20); b.ent('shrieker', 30); b.ent('check', 36);
  b.ent('listener', 48); quietFloor(b, 52, 56, 'H'); b.ent('shrieker', 60); b.ent('listener', 68); b.ent('check', 76);
  b.ent('shrieker', 84); b.ent('listener', 92); b.ent('shrieker', 98); b.ent('check', 106);
  b.ent('listener', 114); b.ent('shrieker', 122); b.ent('listener', 128); quietFloor(b, 132, 136, 'D'); b.ent('check', 140);
  b.ent('shrieker', 148); b.ent('listener', 156); b.ent('shrieker', 164); b.ent('listener', 172); b.ent('check', 180);
  // upper tier: mossy ledges (silent landings), steps up from the hall, gems and chests up there
  const up = (a: number, e: number, r = 5) => { b.plat(a, e, r, 'D'); };
  b.plat(14, 15, 7); up(17, 27); up(30, 35, 4); b.gems(18, 26, 4); b.ent('chest', 33, 4);
  b.plat(42, 43, 7); up(45, 58); up(61, 72, 4); b.gems(46, 57, 4); b.ent('chest', 70, 4);
  b.plat(78, 79, 7); up(81, 92); up(95, 104, 4); b.gems(82, 91, 4); b.ent('chest', 102, 4);
  b.plat(108, 109, 7); up(111, 126); up(129, 138, 4); b.gems(112, 125, 4);
  b.plat(142, 143, 7); up(145, 160); up(163, 176, 4); b.gems(146, 159, 4); b.ent('chest', 174, 4);
  b.gems(184, 187, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Бібліотека тиші') };
}

// ---------- 25: Сліпий Сторож (boss) ----------
// blind: he goes where he heard the last wave, listens (ears light up), then slams the floor (stone waves both ways).
// Sneaking (▼) or moss keeps him guessing; hit him from behind.
export function buildLevel25() {
  const b = mk(142);
  b.ground(0, 141); b.ent('start', 3); b.gems(6, 9, 7);
  quietFloor(b, 14, 22, 'D'); b.ent('listener', 18); b.ent('check', 26); b.ent('shrieker', 32); quietFloor(b, 30, 34, 'H');
  b.plat(38, 41, 6); b.ent('chest', 40, 6); quietFloor(b, 46, 54, 'D'); b.ent('listener', 49); b.ent('listener', 53);
  b.ent('check', 60); b.gems(64, 70, 7); b.ent('shrieker', 74); quietFloor(b, 72, 76, 'D'); b.ent('chest', 82);
  b.ent('check', 88);
  quietFloor(b, 104, 107, 'D'); quietFloor(b, 117, 120, 'D');
  b.ent('guardian', 123);
  b.ent('end', 136);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сліпий Сторож'), arena: { x0: 99, x1: 129, trigger: 101 } };
}
