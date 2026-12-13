// World 1 of the map (levels 1-5): level layouts, LVL (level list with art), LOOK, solid edges.
'use strict';

// ---------------- level 1: Зомбі-село ----------------
function buildLevel1() {
  const W = 150, G = 9; // ground surface row
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents: any[] = [];
  const ground = (a: number, b: number, top = G) => { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) grid[y][x] = '#'; };
  const pool = (a: number, b: number, ch: string) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = ch; };
  const plat = (a: number, b: number, row: number, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type: string, x: number, row = G) => ents.push({ type, x, row });
  ground(0, 15); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('zombie', 13);
  ground(19, 35); plat(23, 26, 6); ent('d', 24, 5); ent('d', 25, 8); ent('chest', 25, 6); ent('jspider', 29); ent('zombie', 34);
  pool(36, 38, 'L');
  ground(39, 56); ent('check', 41); plat(47, 48, 8, 'S'); plat(48, 48, 7, 'S'); ent('d', 48, 5); ent('skeleton', 45); ent('zriser', 52);
  pool(57, 61, 'W'); plat(58, 60, 7);  ent('d', 59, 6);
  const roof = (a: number, b: number) => { plat(a, b, 6); for (const c of [a, b]) { grid[7][c] = 'S'; grid[8][c] = 'S'; } };
  ground(62, 81); ent('check', 63); ent('jspider', 66); ent('d', 70, 7); ent('d', 71, 7); ent('chest', 69); roof(73, 76); ent('archer', 75, 6); ent('mutant', 79);
  ground(85, 104); plat(87, 89, 7); plat(91, 93, 5); ent('d', 92, 4); ent('d', 93, 4); ent('d', 88, 6); ent('zombie', 90); ent('chest', 95); ent('zriser', 99);
  pool(105, 107, 'L');
  ground(108, 149); ent('check', 109); roof(112, 115); ent('archer', 114, 6); ent('skeleton', 118); ent('mutant', 121);
  ent('check', 125); ent('king', 141); ent('end', 147);
  return { W, grid, ents, name: tr('Зомбі-село'), arena: { x0: 127, x1: 145, trigger: 129 } };
}

const isSolid = (c: string) => c === '#' || c === '=' || c === 'S' || c === 'D' || c === 'H' || c === 'C' || c === 'K' || c === 'I' || c === 'R' || c === 'G';
// hooks for worlds 2-4 (levels2.js): extra entity spawners and level modes (swim, fly, ride, chase...)
type LvScene = Game & { [k: string]: any };
type LvEnt = (sc: LvScene, x: number, y: number, e: any, ei?: number) => void;
type LvInput = { left: boolean; right: boolean; jump: boolean; attack: boolean; sup: boolean; down: boolean };
type LvMode = { create?(sc: LvScene): void; update?(sc: LvScene, dt: number, time: number): void; move?(sc: LvScene, inp: LvInput, dt: number, time: number, onGround: boolean): any; anim?(sc: LvScene, want: string, onGround: boolean): any; attack?(sc: LvScene): any; respawn?(sc: LvScene, dead?: boolean): void; [k: string]: any };
const EXT_ENTS: { [k: string]: LvEnt } = {}, MODES: { [k: string]: LvMode } = {};

// ---------------- level 3: Печера ----------------
function buildLevel3() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents: any[] = [];
  const ground = (a: number, b: number, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a: number, b: number) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'W'; };
  const plat = (a: number, b: number, row: number, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ceil = (a: number, b: number, to: number) => { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) grid[y][x] = 'C'; };   // low rock ceiling down to row `to`
  const ent = (type: string, x: number, row = G) => ents.push({ type, x, row });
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
  const ents: any[] = [];
  const ground = (a: number, b: number, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a: number, b: number) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'W'; };
  const plat = (a: number, b: number, row: number, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type: string, x: number, row = G) => ents.push({ type, x, row });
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
  const ents: any[] = [];
  const ground = (a: number, b: number, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a: number, b: number) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'L'; };
  const plat = (a: number, b: number, row: number, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type: string, x: number, row = G) => ents.push({ type, x, row });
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
  const ents: any[] = [];
  const ground = (a: number, b: number, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const spikes = (a: number, b: number) => { ground(a, b); for (let x = a; x <= b; x++) grid[G][x] = 'K'; };
  const plat = (a: number, b: number, row: number, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ceil = (a: number, b: number, to: number) => { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) grid[y][x] = 'C'; };
  const ent = (type: string, x: number, row = G) => ents.push({ type, x, row });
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
type LvLevel = { build(): any; bg: [string, number, number][]; tiles: { [k: string]: any }; [k: string]: any };
const LVL: { [k: number]: LvLevel } = {
  1: { build: buildLevel1, bg: [['l1_sky', 0, 0.05], ['l1_far', 0, 0.2], ['l1_near', -38, 0.45]], ambient: w1Chickens, tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
    water: ['tile_water', 'water'], music: 'music_level1', goal: 'chicken', winText: tr('Курочку врятовано!') },
  2: { build: buildLevel2, bg: [['l2_sky', 0, 0.03], ['l2_far', 0, 0.12], ['l2_near', -38, 0.4]], ambient: w1Crabs, tiles: { '#': ['i2_sandtop', 'i2_sand'], '=': 'i2_pier', S: 'i2_rock', D: 'tile_plank', H: 'i2_hull' },
    water: ['i2_water', 'water2'], music: 'music_level2', goal: 'raft', winText: tr('Острів пройдено!') },
  3: { build: buildLevel3, bg: [['l3_sky', 0, 0.05], ['l3_far', 0, 0.2], ['l3_near', -38, 0.45]], ambient: w1Bats, tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'c3_scaffold', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
    water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Печеру пройдено!') },
  4: { build: buildLevel4, bg: [['l4_sky', 0, 0.03], ['l4_far', 0, 0.12], ['l4_near', -38, 0.35]], ambient: w1LavaFx, tiles: { '#': ['n4_racktop', 'n4_rack'], '=': 'n4_basalt', S: 'n4_brick', D: 'n4_racktop', H: 'n4_rack' },
    lava: ['n4_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Портал додому відкрито!') },
  5: { build: buildLevel5, bg: [['l5_sky', 0, 0.03], ['l5_far', 0, 0.12], ['l5_near', -38, 0.4]], ambient: w1Torches, tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_balcony', S: 'k5_stone', D: 'k5_carpet', H: 'k5_stone', C: 'k5_stone', K: 'k5_spikes' },
    water: ['tile_water', 'water'], music: 'music_level5', goal: 'secret', winText: tr('Замок звільнено!') },
};
// readability: the backdrop is pushed back (tint per bg layer + a flat haze over it; levels 1-5 have it baked into the art) and solid tiles get a crisp outline
// and a light «lip» on every walkable top, so kids can tell at a glance what they can stand on or bump into
const LOOK: { [k: number]: { tint: number[]; haze: number[]; lip: number[] } } = {
  0: { tint: [0xffffff, 0xe4ecf4, 0xd4dce8], haze: [0xe8f4ff, 0.16], lip: [0xd8ff9a, 0.9] },   // default for levels without their own look
  1: { tint: [], haze: [0xe8f4ff, 0.06], lip: [0xd8ff9a, 0.9] },
  2: { tint: [], haze: [0xf0f8ff, 0.06], lip: [0xfff4c0, 0.9] },
  3: { tint: [], haze: [0x05060c, 0.16], lip: [0xb8f07a, 0.95] },
  4: { tint: [], haze: [0x2a0604, 0.14], lip: [0xffc070, 0.95] },
  5: { tint: [], haze: [0x0c1230, 0.14], lip: [0xe4ecff, 0.95] },
};
const EDGE_INK = 0x14101c;
// one static graphics per scene: dark outline on every exposed tile edge, a bright lip on exposed tops and a soft shadow under
// overhangs. solidAt(col,row) works in display columns and returns the grid char (falsy = empty); spikes get no lip; drawn once, no per-frame cost beyond one batched draw
function solidEdges(scene: Phaser.Scene, lvl: number, solidAt: (c: number, r: number) => any, c0: number, c1: number) {
  const lk = LOOK[lvl] || LOOK[0], g = scene.add.graphics().setDepth(0.5), T = TILE;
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

// ---------------- ambient things of levels 1-5: cosmetic and local, a coop partner does not need them ----------------
// A prop that lives on a parallax layer scrolls with it and repeats every layer width (960), like the layer does.
// Each prop gets one copy per screen width so wide screens show it too. layer = index in LVL[].bg; upd(p, sx, dt) moves a prop, sx = its screen x.
const W1_LAYER = 960;
function layerProps<T extends { x: number; y: number }>(sc: LvScene, layer: number, list: T[], tex: string, upd: (p: T & { dx: number; dy: number; sprites: Phaser.GameObjects.Sprite[] }, sx: number, dt: number) => void) {
  const par = sc.LV.bg[layer][2], n = Math.ceil(sc.scale.width / W1_LAYER) + 1, cam = sc.cameras.main;
  const props = list.map(o => ({ ...o, dx: 0, dy: 0, sprites: Array.from({ length: n }, () => sc.add.sprite(0, o.y, tex, 0).setScrollFactor(0)) }));
  return (dt: number) => props.forEach(p => {
    const sx = (((p.x - cam.scrollX * par) % W1_LAYER) + W1_LAYER) % W1_LAYER;
    upd(p, sx, dt);
    p.sprites.forEach((s, k) => s.setPosition(sx + p.dx + (k - 1) * W1_LAYER, p.y + p.dy));
  });
}
const heroSx = (sc: LvScene) => sc.player ? sc.player.x - sc.cameras.main.scrollX : -9999;
// level 1: chickens run to and fro along the village behind the fence, with short stops
function w1Chickens(sc: LvScene) {
  const list = [60, 210, 470, 700, 860].map((x, i) => ({ x, y: 393, sp: 34 + i * 7, dir: i % 2 ? -1 : 1, t: i * 0.4 }));
  return layerProps(sc, 2, list, 'l1_chicken', (p, sx, dt) => {
    p.t += dt / 1000;
    const run = p.t % 4 < 2.6;
    if (run) p.dx += p.dir * p.sp * dt / 1000;
    if (Math.abs(p.dx) > 70) { p.dx = Math.sign(p.dx) * 70; p.dir = -p.dir; }
    p.sprites.forEach(s => s.setOrigin(0.5, 0.95).setFlipX(p.dir < 0).setFrame(run && Math.floor(p.t * 8) % 2 ? 1 : 0));
  });
}
// level 2: small beach crabs on the sand run away from the hero, dig in, and come back once the hero is far away
function w1Crabs(sc: LvScene) {
  const L = sc.L, G = 9, solidAt = (c: number) => L.grid[G] && L.grid[G][c] === '#' && L.grid[G - 1][c] === '.';
  const crabs: { home: number; x: number; st: string; t: number; dir?: number; s: Phaser.GameObjects.Sprite }[] = [];
  for (let c = 12; c < L.W - 6; c += 17) if (solidAt(c) && solidAt(c - 1) && solidAt(c + 1)) {
    const home = c * TILE + TILE / 2;
    crabs.push({ home, x: home, st: 'idle', t: Math.random() * 3, s: sc.add.sprite(home, G * TILE, 'l2_crab', 0).setOrigin(0.5, 140 / 160).setDepth(1) });
  }
  return (dt: number) => {
    const hx = sc.player ? sc.player.x : -9999, k = dt / 1000;
    for (const cr of crabs) {
      cr.t += k;
      if (cr.st === 'idle') {
        cr.s.setFrame(Math.floor(cr.t * 2) % 4 === 0 ? 1 : 0);
        if (Math.abs(hx - cr.x) < 140) { cr.st = 'run'; cr.dir = cr.x >= hx ? 1 : -1; cr.t = 0; }
      } else if (cr.st === 'run') {
        const nx = cr.x + cr.dir! * 170 * k;
        if (cr.t > 0.8 || !solidAt(Math.floor((nx + cr.dir! * 20) / TILE))) { cr.st = 'dig'; cr.t = 0; } else cr.x = nx;
        cr.s.setFrame(Math.floor(cr.t * 12) % 2);
      } else if (cr.st === 'dig') {
        const f = 2 + Math.floor(cr.t / 0.12);
        if (f > 4) { cr.st = 'gone'; cr.s.setVisible(false); } else cr.s.setFrame(f);
      } else if (Math.abs(hx - cr.home) > 700) { cr.st = 'idle'; cr.x = cr.home; cr.s.setVisible(true).setFrame(0); }
      cr.s.setX(cr.x).setFlipX(cr.st === 'run' && cr.dir! < 0);
    }
  };
}
// level 3: bats hang under the stalactites of the crystal layer; when the hero runs under one it flies up and away,
// and hangs back a few seconds later
function w1Bats(sc: LvScene) {
  const list = [60, 230, 395, 560, 800].map((x, i) => ({ x, y: 112 + (i % 3) * 6, st: 'hang', t: 0, side: i % 2 ? 1 : -1 }));
  return layerProps(sc, 1, list, 'l3_bat', (p, sx, dt) => {
    const k = dt / 1000;
    if (p.st === 'hang') { if (Math.abs(heroSx(sc) - sx) < 80) { p.st = 'fly'; p.t = 0; } }
    else {
      p.t += k;
      if (p.st === 'fly') { p.dx += p.side * 120 * k; p.dy -= (60 + p.t * 120) * k; if (p.t > 1.6) p.st = 'away'; }
      if (p.t > 6) { p.st = 'hang'; p.dx = 0; p.dy = 0; }
    }
    const fly = p.st === 'fly';
    p.sprites.forEach(s => s.setVisible(p.st !== 'away').setFlipX(p.side < 0).setFrame(fly ? 1 + Math.floor(p.t * 14) % 3 : 0));
  });
}
// level 4: over the visible lava, bubbles swell and pop and sparks fly up and fade
function w1LavaFx(sc: LvScene) {
  const L = sc.L, tops: number[][] = [];
  for (let y = 1; y < ROWS; y++) for (let x = 0; x < L.W; x++) if (L.grid[y][x] === 'L' && L.grid[y - 1][x] !== 'L') tops.push([x * TILE, y * TILE]);
  if (!tops.length) return null;
  let wait = 0;
  return (dt: number) => {
    wait -= dt; if (wait > 0) return; wait = 180;
    const cam = sc.cameras.main, seen = tops.filter(([x]) => x > cam.scrollX - TILE && x < cam.scrollX + sc.scale.width);
    if (!seen.length) return;
    const [x, y] = seen[Math.floor(Math.random() * seen.length)], px = x + 8 + Math.random() * (TILE - 16);
    if (Math.random() < 0.45) {
      const b = sc.add.image(px, y + 16, 'l4_bubble').setOrigin(0.5, 0.75).setScale(0.3).setDepth(6);
      sc.tweens.add({ targets: b, scale: 0.6 + Math.random() * 0.4, duration: 600, onComplete: () => sc.tweens.add({ targets: b, alpha: 0, scale: b.scale * 1.4, duration: 120, onComplete: () => b.destroy() }) });
    } else {
      const s = sc.add.image(px, y + 8, 'l4_spark').setScale(0.5 + Math.random() * 0.6).setDepth(6);
      sc.tweens.add({ targets: s, y: y - 50 - Math.random() * 80, x: px + (Math.random() - 0.5) * 50, alpha: 0, duration: 1000 + Math.random() * 700, onComplete: () => s.destroy() });
    }
  };
}
// level 5: torch flames on the arcade columns flicker; the holders are in the l5_near layer art
function w1Torches(sc: LvScene) {
  const list = [0, 240, 480, 720].map(x => ({ x, y: 212, f: 0, next: 0 }));
  return layerProps(sc, 2, list, 'l5_torch', (p, sx, dt) => {
    p.next -= dt;
    if (p.next <= 0) { p.f = (p.f + 1 + Math.floor(Math.random() * 2)) % 3; p.next = 80 + Math.random() * 90; }
    p.sprites.forEach(s => s.setOrigin(0.5, 280 / 440).setFrame(p.f));
  });
}
