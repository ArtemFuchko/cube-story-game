// World 1 of the map (levels 1-5): level layouts, LVL (level list with art), LOOK, solid edges.
'use strict';

// ---------------- level 1: Зомбі-село ----------------
function buildLevel1() {
  const W = 150, G = 9; // ground surface row
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, top = G) => { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) grid[y][x] = '#'; };
  const pool = (a, b, ch) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = ch; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 15); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('zombie', 13);
  ground(19, 35); plat(23, 26, 6); ent('d', 24, 5); ent('d', 25, 8); ent('chest', 25, 6); ent('jspider', 29); ent('zombie', 34);
  pool(36, 38, 'L');
  ground(39, 56); ent('check', 41); plat(47, 48, 8, 'S'); plat(48, 48, 7, 'S'); ent('d', 48, 5); ent('skeleton', 45); ent('zriser', 52);
  pool(57, 61, 'W'); plat(58, 60, 7);  ent('d', 59, 6);
  const roof = (a, b) => { plat(a, b, 6); for (const c of [a, b]) { grid[7][c] = 'S'; grid[8][c] = 'S'; } };
  ground(62, 81); ent('check', 63); ent('jspider', 66); ent('d', 70, 7); ent('d', 71, 7); ent('chest', 69); roof(73, 76); ent('archer', 75, 6); ent('mutant', 79);
  ground(85, 104); plat(87, 89, 7); plat(91, 93, 5); ent('d', 92, 4); ent('d', 93, 4); ent('d', 88, 6); ent('zombie', 90); ent('chest', 95); ent('zriser', 99);
  pool(105, 107, 'L');
  ground(108, 149); ent('check', 109); roof(112, 115); ent('archer', 114, 6); ent('skeleton', 118); ent('mutant', 121);
  ent('check', 125); ent('king', 141); ent('end', 147);
  return { W, grid, ents, name: tr('Зомбі-село'), arena: { x0: 127, x1: 145, trigger: 129 } };
}

const isSolid = c => c === '#' || c === '=' || c === 'S' || c === 'D' || c === 'H' || c === 'C' || c === 'K' || c === 'I' || c === 'R' || c === 'G';
// hooks for worlds 2-4 (levels2.js): extra entity spawners and level modes (swim, fly, ride, chase...)
const EXT_ENTS = {}, MODES = {};

// ---------------- level 3: Печера ----------------
function buildLevel3() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a, b) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'W'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ceil = (a, b, to) => { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) grid[y][x] = 'C'; };   // low rock ceiling down to row `to`
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ceil(0, W - 1, 0);
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('bat', 12, 4);
  pool(15, 17);
  ground(18, 36); ent('slime', 21); ceil(24, 28, 6); ent('d', 25, 8); ent('d', 26, 8); ent('d', 27, 8); ent('chest', 31); ent('hspider', 34);
  pool(37, 39);
  ground(40, 58); ent('check', 41); plat(44, 46, 6); ent('d', 45, 5); ent('golem', 50); ent('bat', 53, 4); plat(55, 55, 8, 'S'); ent('hspider', 57);
  pool(59, 62); plat(60, 61, G);
  ground(63, 85); ent('check', 64); ceil(68, 74, 6); ceil(69, 73, 1); ent('d', 70, 8); ent('d', 71, 8); ent('d', 72, 8); ent('chest', 77); ent('slime', 79); ent('bat', 82, 3); ent('golem', 84);
  pool(86, 88);
  ground(89, 112); plat(92, 94, 7); plat(96, 98, 5); ent('d', 93, 6); ent('d', 97, 4); ent('hspider', 101); ent('slime', 103); ceil(105, 107, 6); ent('chest', 106); ent('bat', 109, 4); ent('check', 111);
  ground(113, 133);
  ent('queen', 123, 0);
  ground(134, 149); ent('end', 145);
  return { W, grid, ents, name: tr('Печера'), arena: { x0: 113, x1: 133, trigger: 115 } };
}

// ---------------- level 2: Острів ----------------
function buildLevel2() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a, b) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'W'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('crab', 11);
  pool(15, 17);
  ground(18, 34); plat(22, 25, 6); ent('chest', 24, 6); ent('d', 23, 5); ent('d', 25, 5); ent('gull', 28, 3); ent('pirate', 31);
  pool(35, 44); plat(35, 37, G); plat(40, 44, G); ent('d', 41, 7); ent('drowned', 43);
  ground(45, 62); ent('check', 46); ent('crab', 49); plat(52, 53, 8, 'S'); plat(53, 53, 7, 'S'); ent('d', 53, 5); ent('gull', 56, 3); ent('pirate', 59);
  pool(63, 66);
  ground(67, 88); ent('check', 68); ent('chest', 70); plat(72, 74, 7); plat(76, 78, 5); ent('d', 73, 6); ent('d', 77, 4); ent('gull', 80, 2); ent('drowned', 83); ent('pirate', 86);
  pool(89, 100); plat(89, 91, G); plat(94, 96, G); plat(99, 100, G); ent('d', 95, 7); ent('drowned', 95);
  ground(101, 121); ent('check', 102); ent('crab', 106); ent('gull', 109, 3); ent('chest', 111); ent('d', 113, 7); ent('d', 114, 7); ent('pirate', 116); ent('check', 119);
  ground(122, 142, 'D'); for (let x = 122; x <= 142; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'H';
  ent('mast', 126); ent('mast', 139); ent('captain', 134);
  ground(143, 149); ent('end', 147);
  return { W, grid, ents, name: tr('Острів'), arena: { x0: 122, x1: 142, trigger: 124 } };
}
// ---------------- level 4: Незер ----------------
function buildLevel4() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a, b) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'L'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('pigw', 12);
  pool(15, 18); plat(16, 17, 7); ent('d', 16, 6); ent('fireb', 18);
  ground(19, 36); ent('chest', 22); ent('pigw', 26); plat(29, 33, 6, 'S'); ent('d', 30, 8); ent('d', 32, 8); ent('ifrit', 35, 5);
  pool(37, 40); plat(38, 39, 7); ent('fireb', 37); ent('d', 39, 6);
  ground(41, 58); ent('check', 42); ent('d', 46, 7); ent('d', 47, 7); ent('brute', 50); plat(53, 55, 6); ent('chest', 54, 6); ent('d', 55, 5);
  pool(59, 70); plat(59, 63, 8, 'S'); plat(66, 70, 8, 'S'); ent('fireb', 64); ent('d', 61, 6); ent('pigw', 69, 8);
  ground(71, 90); ent('check', 72); ent('ifrit', 76, 5); plat(79, 82, 6, 'S'); ent('d', 80, 8); ent('d', 81, 8); ent('brute', 85); ent('chest', 88);
  pool(91, 94); plat(92, 93, 7); ent('fireb', 91); ent('d', 93, 6);
  ground(95, 118); ent('pigw', 99); ent('d', 101, 7); ent('d', 102, 7); ent('ifrit', 105, 5); ent('pigw', 110); ent('brute', 113); ent('check', 116);
  ground(119, 143, 'D'); for (let x = 119; x <= 143; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'H';
  plat(123, 124, 7); plat(129, 131, 7); plat(137, 138, 7); plat(126, 127, 5); plat(134, 135, 5); plat(130, 131, 3);   // islands in 3 tiers
  ent('lavagolem', 134);
  ground(144, 149); ent('end', 147);
  return { W, grid, ents, name: tr('Незер'), arena: { x0: 119, x1: 143, trigger: 121 } };
}

// ---------------- level 5: Замок ----------------
function buildLevel5() {
  const W = 155, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const spikes = (a, b) => { ground(a, b); for (let x = a; x <= b; x++) grid[G][x] = 'K'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ceil = (a, b, to) => { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) grid[y][x] = 'C'; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('guard', 12);
  spikes(15, 17);
  ground(18, 34); plat(21, 24, 6); ent('chest', 22, 6); ent('d', 23, 5); ent('d', 24, 5); ent('sknight', 28); ent('slime', 32);
  ground(38, 56); ent('check', 39); ceil(44, 48, 6); ent('d', 45, 8); ent('d', 46, 8); ent('d', 47, 8); ent('larmor', 52); ent('ghost', 55, 6);
  spikes(57, 59);
  ground(60, 78); plat(63, 66, 6); ent('archer', 65, 6); ent('d', 63, 5); ent('guard', 70); ent('jspider', 74); ent('chest', 77);
  plat(80, 81, 8);  ent('d', 80, 7); ent('d', 81, 7);
  ground(83, 104); ent('check', 84); ceil(88, 104, 3); ent('ghost', 91, 6); ceil(94, 96, 6); ent('d', 94, 8); ent('d', 95, 8); ent('d', 96, 8); ent('larmor', 99); ent('sknight', 102);
  spikes(105, 107);
  ground(108, 125); ent('guard', 112); ent('ghost', 116, 6); ent('chest', 119); ent('d', 121, 7); ent('d', 122, 7); ent('check', 124);
  ground(126, 148, 'D'); for (let x = 126; x <= 148; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'H';
  plat(131, 133, 6); plat(141, 143, 6);
  ent('dknight', 142);
  ground(149, 154);
  return { W, grid, ents, name: tr('Замок'), arena: { x0: 126, x1: 148, trigger: 128 } };
}

// level registry: background layers [texture, y offset, parallax], tiles per grid char, music, goal
const LVL = {
  1: { build: buildLevel1, bg: [['bg_sky', 0, 0.05], ['bg_hills', 0, 0.2], ['bg_village', -70, 0.45]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
    water: ['tile_water', 'water'], music: 'music_level1', goal: 'chicken', winText: tr('Курочку врятовано!') },
  2: { build: buildLevel2, bg: [['i2_sky', 0, 0.03], ['i2_far', 0, 0.12], ['i2_palms', -60, 0.4]], tiles: { '#': ['i2_sandtop', 'i2_sand'], '=': 'i2_pier', S: 'i2_rock', D: 'tile_plank', H: 'i2_hull' },
    water: ['i2_water', 'water2'], music: 'music_level2', goal: 'raft', winText: tr('Острів пройдено!') },
  3: { build: buildLevel3, bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'c3_scaffold', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
    water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Печеру пройдено!') },
  4: { build: buildLevel4, bg: [['n4_sky', 0, 0.03], ['n4_far', 0, 0.12], ['n4_mid', 0, 0.35]], tiles: { '#': ['n4_racktop', 'n4_rack'], '=': 'n4_basalt', S: 'n4_brick', D: 'n4_racktop', H: 'n4_rack' },
    lava: ['n4_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Портал додому відкрито!') },
  5: { build: buildLevel5, bg: [['k5_sky', 0, 0.03], ['k5_hall', 0, 0.25]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_balcony', S: 'k5_stone', D: 'k5_carpet', H: 'k5_stone', C: 'k5_stone', K: 'k5_spikes' },
    water: ['tile_water', 'water'], music: 'music_level5', goal: 'secret', winText: tr('Замок звільнено!') },
};
// readability: the backdrop is pushed back (tint per bg layer + a flat haze over it) and solid tiles get a crisp outline
// and a light «lip» on every walkable top, so kids can tell at a glance what they can stand on or bump into
const LOOK = {
  1: { tint: [0xffffff, 0xe4ecf4, 0xd4dce8], haze: [0xe8f4ff, 0.16], lip: [0xd8ff9a, 0.9] },
  2: { tint: [0xffffff, 0xe8eef4, 0xd8e0e8], haze: [0xf0f8ff, 0.16], lip: [0xfff4c0, 0.9] },
  3: { tint: [0x8a8e9c, 0x6a6e80], haze: [0x05060c, 0.34], lip: [0xb8f07a, 0.95] },
  4: { tint: [0xb08a80, 0x9a6a60, 0x7a4a46], haze: [0x2a0604, 0.34], lip: [0xffc070, 0.95] },
  5: { tint: [0xa0a4c0, 0x7a80a0], haze: [0x0c1230, 0.32], lip: [0xe4ecff, 0.95] },
};
const EDGE_INK = 0x14101c;
// one static graphics per scene: dark outline on every exposed tile edge, a bright lip on exposed tops and a soft shadow under
// overhangs. solidAt(col,row) works in display columns and returns the grid char (falsy = empty); spikes get no lip; drawn once, no per-frame cost beyond one batched draw
function solidEdges(scene, lvl, solidAt, c0, c1) {
  const lk = LOOK[lvl] || LOOK[1], g = scene.add.graphics().setDepth(0.5), T = TILE;
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const ch = solidAt(c, r); if (!ch) continue;
    const x = c * T, y = r * T, up = r > 0 && solidAt(c, r - 1), dn = r < ROWS - 1 && solidAt(c, r + 1), lf = solidAt(c - 1, r), rt = solidAt(c + 1, r);
    if (!dn && r < ROWS - 1) { g.fillStyle(0x000000, 0.28); g.fillRect(x, y + T, T, 10); g.fillStyle(0x000000, 0.14); g.fillRect(x, y + T + 10, T, 8); }
    g.fillStyle(EDGE_INK, 1);
    if (!up && ch !== 'K') g.fillRect(x - (lf ? 0 : 3), y - 3, T + (lf ? 0 : 3) + (rt ? 0 : 3), 4);   // no ink line over spikes
    if (!dn) g.fillRect(x - (lf ? 0 : 3), y + T - 1, T + (lf ? 0 : 3) + (rt ? 0 : 3), 4);
    if (!lf) g.fillRect(x - 3, y, 4, T);
    if (!rt) g.fillRect(x + T - 1, y, 4, T);
    if (!up && ch !== 'K') { g.fillStyle(lk.lip[0], lk.lip[1]); g.fillRect(x + (lf ? 0 : 1), y + 1, T - (lf ? 0 : 1) - (rt ? 0 : 1), 4); g.fillStyle(0xffffff, 0.22); g.fillRect(x + (lf ? 0 : 1), y + 5, T - (lf ? 0 : 1) - (rt ? 0 : 1), 3); }
  }
  return g;
}
