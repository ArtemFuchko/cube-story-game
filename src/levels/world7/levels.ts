// World 7 levels 31-35: layouts.
import { mk } from '../shared/builder';

// ---------- 31: Ліани над болотом (mode swing7) ----------

export function buildLevel31() {
  const b = mk(184);
  const swamp = (a: number, e: number, vines: number[]) => { b.pool(a, e, 'W'); for (const x of vines) b.ent('liana', x, 0, { len: 6 }); };
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 9, 7); b.ent('chest', 12);
  swamp(15, 23, [18]); b.gems(17, 20, 5);
  b.ground(24, 33); b.ent('check', 25); b.plat(28, 31, 5); b.ent('monkey', 30, 5); b.gems(27, 32, 7);
  swamp(34, 45, [36, 41]); b.gems(36, 43, 5);
  b.ground(46, 57); b.ent('frog', 52); b.ent('chest', 55); b.gems(48, 50, 7);
  swamp(58, 66, [61]); b.gems(60, 63, 5);
  b.ground(67, 77); b.ent('check', 68); b.ent('parrot', 72, 3); b.gems(69, 75, 7);
  swamp(78, 94, [80, 85, 90]); b.gems(80, 92, 5);
  b.ground(95, 107); b.ent('check', 96); b.plat(100, 104, 4); b.ent('snake', 102, 5, { dir: -1 }); b.ent('chest', 106); b.gems(98, 99, 7);
  swamp(108, 120, [110, 116]); b.gems(110, 118, 5);
  b.ground(121, 133); b.ent('check', 122); b.plat(126, 129, 5); b.ent('monkey', 128, 5); b.ent('frog', 131); b.gems(124, 130, 7);
  swamp(134, 150, [136, 141, 146]); b.gems(136, 148, 5);
  b.ground(151, 183); b.ent('check', 152); b.ent('frog', 160); b.ent('parrot', 166, 3); b.gems(156, 170, 7); b.ent('chest', 172);
  b.ent('end', 178);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ліани над болотом') };
}

// ---------- 32: Пліт по річці (mode ride: the raft floats on its own; jump over logs, crocodiles and rapids) ----------

export function buildLevel32() {
  const b = mk(240), G = b.G;
  const river = (a: number, e: number, top = G) => b.ground(a, e, '#', top);
  b.ground(0, 8, 'H'); b.ent('start', 3); river(9, 30); b.gems(12, 15, 7);
  b.ent('rlog', 20); b.gems(19, 21, 6); river(31, 33, G - 1); river(34, 50); b.gems(30, 33, 6);
  b.ent('check', 36); b.ent('croc', 44); b.gems(42, 45, 6); b.ent('rlog', 52); river(51, 70); b.gems(56, 60, 7);
  b.ent('croc', 64); river(71, 73, G - 1); river(74, 90); b.ent('rlog', 80); b.ent('check', 84); b.gems(88, 92, 6);
  b.ent('croc', 96); river(91, 110); b.ent('rlog', 104); b.ent('rlog', 108); b.gems(103, 109, 5);
  river(111, 113, G - 1); river(114, 140); b.ent('check', 116); b.ent('croc', 124); b.gems(122, 126, 6); b.ent('rlog', 132); b.ent('croc', 138);
  river(141, 143, G - 1); river(144, 145, G - 2); river(146, 170); b.gems(141, 146, 5); b.ent('check', 150); b.ent('rlog', 158); b.ent('croc', 164); b.gems(160, 168, 7);
  river(171, 200); b.ent('rlog', 176); b.ent('croc', 184); b.ent('rlog', 190); b.ent('croc', 197); b.gems(186, 189, 6);
  river(201, 203, G - 1); river(204, 220); b.ent('check', 206); b.ent('rlog', 212); b.gems(214, 218, 7);
  b.ground(221, 239, 'H'); b.ent('end', 230);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пліт по річці') };
}

// ---------- 33: Храм у джунглях (two tiers: crown bridges on top, temple halls with traps and levers below) ----------

export function buildLevel33() {
  const b = mk(210), G = b.G;
  const roof = (a: number, e: number, ch = 'S') => { b.plat(a, e, 3, ch); if (ch === 'S') b.plat(a, e, 4, 'S'); };
  b.ground(0, 209); b.ent('start', 3); b.gems(6, 8, 7);
  // lower hall: spikes, darts, snakes from the roof, levers that open the gates
  b.ent('frog', 18); b.ground(24, 26, 'K', G); b.gems(24, 26, 6); b.ent('dart', 32, 7, { dir: -1, at: 40 }); b.ent('lever', 36);
  b.col(42, 5, 8, 'G'); b.ent('gate', 42, G, { id: 1 }); b.ent('check', 45);
  b.ent('snake', 52, 5, { dir: 1 }); b.ent('frog', 58); b.ground(62, 64, 'K', G); b.gems(62, 64, 6);
  b.ent('dart', 72, 8, { dir: -1, at: 80 }); b.ent('lever', 78);
  b.col(84, 5, 8, 'G'); b.ent('gate', 84, G, { id: 2 }); b.ent('check', 87);
  b.ent('monkey', 94); b.ent('snake', 100, 5, { dir: -1 }); b.ground(104, 106, 'K', G); b.ent('frog', 112);
  b.ent('dart', 118, 7, { dir: -1, at: 128 }); b.ent('lever', 126); b.col(132, 5, 8, 'G'); b.ent('gate', 132, G, { id: 3 }); b.ent('check', 135);
  b.ent('snake', 142, 5, { dir: 1 }); b.ground(148, 150, 'K', G); b.gems(148, 150, 6); b.ent('monkey', 156); b.ent('frog', 164);
  b.ent('dart', 170, 8, { dir: -1, at: 178 }); b.ent('lever', 176); b.col(182, 5, 8, 'G'); b.ent('gate', 182, G, { id: 4 }); b.ent('check', 185);
  // upper path on the roof: stone slabs, plank bridges over the gates, gems and chests, parrots and monkeys
  // the roof has a hole over every spike pit (a jump needs the full height) and a step at its right side to change tiers
  b.plat(9, 11, 6); for (const [a, e] of [[13, 21], [30, 40], [46, 59], [68, 80], [88, 101], [110, 128], [136, 145], [154, 178], [186, 196]]) roof(a, e);
  for (const x of [28, 66, 108, 152]) b.plat(x, x + 1, 5);
  for (const [a, e] of [[41, 45], [81, 87], [129, 135], [179, 185]]) roof(a, e, 'H');
  b.gems(16, 38, 2); b.ent('chest', 30, 3); b.ent('parrot', 60, 1); b.ent('monkey', 70, 3); b.gems(50, 78, 2); b.ent('chest', 96, 3);
  b.ent('parrot', 110, 1); b.gems(92, 126, 2); b.ent('monkey', 158, 3); b.ent('chest', 160, 3); b.gems(140, 176, 2); b.ent('parrot', 190, 1);
  b.plat(197, 199, 6); b.ent('chest', 202); b.gems(200, 203, 7);
  b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Храм у джунглях') };
}

// ---------- 34: Вулкан прокидається (mode volcano7: lava rises while you climb, drains at the top; rocks fall with a red warning) ----------

export function buildLevel34() {
  const b = mk(214), G = b.G;
  // one climb: ground at its start, lava pool under it, ledges stepping up to a top shelf with the checkpoint, then steps down
  const climb = (x0: number, fast: boolean) => {
    b.ent('lzone', x0, G, { to: x0 + 27, fast });
    b.pool(x0 + 1, x0 + 46, 'L', G + 1);
    const steps = [[x0 + 2, 8], [x0 + 7, 7], [x0 + 12, 6], [x0 + 17, 5], [x0 + 22, 4]];
    steps.forEach(([sx, r], i) => { b.plat(sx, sx + 2, r); if (i % 2) b.gems(sx, sx + 2, r - 1); });
    b.plat(x0 + 27, x0 + 37, 3, 'S'); b.ent('check', x0 + 30, 3); b.ent('chest', x0 + 36, 3);
    for (const [sx, r] of [[x0 + 39, 4], [x0 + 42, 6], [x0 + 45, 8]]) b.plat(sx, sx + 1, r);
    b.ent('rockfall', x0 + 13); b.ent('rockfall', x0 + 24);
  };
  b.ground(0, 13); b.ent('start', 3); b.gems(6, 9, 7); b.ent('lizard', 11);
  climb(14, false); b.ground(61, 70); b.ent('lizard', 66);
  climb(71, false); b.ground(118, 127); b.ent('lizard', 122); b.ent('chest', 126);
  climb(128, true); b.ground(175, 213); b.ent('check', 177); b.ent('lizard', 186); b.ent('rockfall', 192); b.gems(194, 200, 7);
  b.ent('end', 206);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вулкан прокидається') };
}

// ---------- 35: Кам’яний Тотем (boss) ----------

export function buildLevel35() {
  const b = mk(142), G = b.G;
  b.ground(0, 141); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('frog', 16); b.plat(20, 23, 6); b.ent('monkey', 22, 6); b.ent('check', 28); b.ground(32, 34, 'K', G); b.gems(32, 34, 6);
  b.ent('parrot', 42, 3); b.ent('frog', 48); b.plat(54, 57, 6); b.ent('chest', 56, 6); b.ent('snake', 62, 2, { dir: -1 }); b.plat(60, 64, 1);
  b.ent('check', 70); b.ent('monkey', 78); b.gems(80, 86, 7); b.ent('chest', 88); b.ent('check', 92);
  b.ent('totem', 122);
  b.ent('end', 136);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Кам’яний Тотем'), arena: { x0: 99, x1: 129, trigger: 101 } };
}
