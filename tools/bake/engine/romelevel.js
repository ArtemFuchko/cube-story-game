// World 18 «Римляни» (levels 86-90): background layers, tiles, the aqueduct, foes and the boss.
// Same build as dinolevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
export const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
export const bev = (g, x, y, w, h, c, col, lw = 6) => { T.poly(g, bevPts(x, y, w, h, c)); T.ink(g, col, lw); };
export function oct(g, x, y, r, fillc, lw = 6, ry = r) { const k = 0.41; T.poly(g, [[x - r * k, y - ry], [x + r * k, y - ry], [x + r, y - ry * k], [x + r, y + ry * k], [x + r * k, y + ry], [x - r * k, y + ry], [x - r, y + ry * k], [x - r, y - ry * k]]); T.ink(g, fillc, lw); }
// an arch opening: straight sides and a stepped octagonal top (no round curves, like every other world)
export const archPts = (x, y, w, h) => { const c = w * 0.3, d = w * 0.12; return [[x, y + h], [x, y + c + d], [x + d, y + c], [x + c, y + d], [x + c + d, y], [x + w - c - d, y], [x + w - c, y + d], [x + w - d, y + c], [x + w, y + c + d], [x + w, y + h]]; };

// ---------- palette: warm travertine, terracotta roofs, cypress greens, a clear Mediterranean sky ----------
export const C = {
  trav: '#e8d6b0', travL: '#f8ecd0', travD: '#c4ab80', travDD: '#9c8460',
  brick: '#c4683e', brickL: '#e08a58', brickD: '#94482a',
  terra: '#d0603a', terraL: '#ee8a5a', terraD: '#9a3e26',
  marble: '#f4f0ea', marbleD: '#cfc8c0', vein: '#b8b0c8',
  water: '#4ec6e6', waterL: '#b6f0fa', waterD: '#2a8cb8',
  grass: '#7ab040', grassL: '#a2d05a', grassD: '#4e8030',
  cyp: '#3e6e3a', cypD: '#2a5030',
  red: '#c0302c', gold: '#f2c040', goldD: '#c08a20' };

// ---------- background layers ----------
// a soft golden haze over every far layer: platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(70,80,110,.26)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
export function romeSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#7ab4e0', '#9ccaea', '#cde0e6', '#f0dcb4']); g.fillRect(0, 0, 1920, h);
  glow(g, 380, 230, 240, '#fff4c8', 0.5); oct(g, 380, 230, 70, '#fff2c0', 0);
  // flat square cumulus drifting slowly
  for (const [x0, y, w] of [[700, 150, 380], [1380, 90, 280], [120, 330, 260], [1640, 300, 340]]) {
    const x = ((x0 + t * 12) % 2400) - 240;
    g.save(); g.globalAlpha = 0.85;
    bev(g, x, y, w, 56, 18, '#eef4f8', 0); bev(g, x + w * 0.15, y - 40, w * 0.44, 56, 16, '#f8fbfd', 0); bev(g, x + w * 0.5, y - 62, w * 0.3, 70, 18, '#ffffff', 0);
    fill(g, x + 18, y + 40, w - 36, 12, '#c8d8e6');
    g.restore();
  }
  // a flock of swallows: small Vs that flap and swing
  for (const [x0, y0, k] of [[1100, 300, 0], [1150, 270, 1.3], [1190, 320, 2.2], [500, 420, 3.4], [540, 395, 4.1]]) {
    const x = ((x0 + t * 70) % 2200) - 140, y = y0 + Math.sin(t * 1.8 + k) * 16, f = Math.sin(t * 9 + k) * 8;
    T.line(g, [[x - 22, y - f], [x - 6, y + 3], [x, y], [x + 6, y + 3], [x + 22, y - f]], 5, 'rgba(50,60,90,.55)');
  }
}
// tall flame cypress: a stack of narrowing blocks with a light edge; sways a little at the tip
function cypress(g, x, gy, h, t, seed, col = C.cyp, colD = C.cypD, lw = 0) {
  const sw = Math.sin(t * 1.2 + seed) * 6, n = 6;
  box(g, x - 6, gy - 30, 12, 30, '#6a4a30', lw);
  for (let i = 0; i < n; i++) {
    const k0 = i / n, k1 = (i + 1) / n, w0 = 26 + 26 * Math.sin(Math.PI * (0.25 + 0.75 * (1 - k0))), w1 = 26 + 26 * Math.sin(Math.PI * (0.25 + 0.75 * (1 - k1)));
    const y0 = gy - 20 - h * k0, y1 = gy - 20 - h * k1, s0 = sw * k0, s1 = sw * k1;
    T.poly(g, [[x - w0 / 2 + s0, y0], [x + w0 / 2 + s0, y0], [x + w1 / 2 * 0.9 + s1, y1], [x - w1 / 2 * 0.9 + s1, y1]]); T.ink(g, i % 2 ? col : colD, lw);
  }
  T.poly(g, [[x - 10 + sw, gy - 20 - h], [x + 10 + sw, gy - 20 - h], [x + sw, gy - 50 - h]]); T.ink(g, col, lw);
}
// umbrella pine: a thin bent trunk and a flat wide crown of stepped blocks
function stonePine(g, x, gy, s, col, colL, colD, t, seed, lw = 0) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  const sw = Math.sin(t * 1 + seed) * 4;
  T.line(g, [[0, 0], [10, -120], [-6, -200]], 16, '#6a4a30');
  bev(g, -150 + sw, -270, 300, 60, 18, colD, lw); bev(g, -120 + sw, -300, 240, 50, 16, col, lw); bev(g, -70 + sw, -320, 150, 34, 12, colL, lw);
  fill(g, -140 + sw, -224, 280, 10, 'rgba(0,0,0,.12)');
  g.restore();
}
// the far city on its hills: a temple with columns and a pediment, a round arena with arch tiers, red-roof blocks
function temple(g, x, gy, s, col, colD) {
  g.save(); g.translate(x, gy); g.scale(s, s); g.fillStyle = col;
  g.fillRect(-160, -30, 320, 30); g.fillRect(-140, -50, 280, 20);
  for (let i = 0; i < 6; i++) g.fillRect(-126 + i * 50, -200, 22, 150);
  g.fillRect(-150, -226, 300, 26); T.poly(g, [[-160, -226], [160, -226], [0, -300]]); g.fill();
  g.fillStyle = colD; T.poly(g, [[-110, -232], [110, -232], [0, -284]]); g.fill();
  g.restore();
}
export function arenaShape(g, x, gy, w, h, col, colD, lit, t = 0) {
  // the big round arena: three arch tiers and a solid attic band; the right part of the top tier is lower (a worn edge),
  // so the silhouette reads at once even small and hazy. The ends are cut in steps to look round.
  const rows = 4, rh = h / rows, e = w * 0.06;
  g.fillStyle = col;
  T.poly(g, [[x, gy], [x, gy - h * 0.86], [x + e, gy - h * 0.94], [x + e * 2.5, gy - h], [x + w * 0.6, gy - h], [x + w * 0.6, gy - h * 0.86], [x + w * 0.78, gy - h * 0.76],
    [x + w - e * 2.5, gy - h * 0.72], [x + w - e, gy - h * 0.66], [x + w, gy - h * 0.6], [x + w, gy]]); g.fill();
  const n = Math.round(w / 56);
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const ax = x + 16 + i * (w - 32) / n, aw = (w - 32) / n * 0.62, ay = gy - (r + 1) * rh + rh * 0.18;
    if (r === 2 && ax > x + w * 0.62) continue;
    if (r === 1 && ax > x + w * 0.9) continue;
    T.poly(g, archPts(ax, ay, aw, rh * 0.7)); g.fillStyle = (lit && (i * 7 + r * 3) % 6 === 1) ? lit : colD; g.fill();
  }
  for (let r = 1; r < 4; r++) { g.fillStyle = colD; g.fillRect(x, gy - r * rh - 5, r === 3 ? w * 0.6 : w, 5); }
  // small square windows in the attic and flag poles on top
  for (let i = 0; i < 8; i++) { g.fillStyle = colD; g.fillRect(x + 30 + i * w * 0.07, gy - h + rh * 0.4, 10, 10); }
  for (const fx of [x + e * 3, x + w * 0.3, x + w * 0.56]) { g.fillStyle = colD; g.fillRect(fx, gy - h - 40, 4, 40); const f = Math.sin(t * 4 + fx) * 4; T.poly(g, [[fx + 4, gy - h - 40], [fx + 30, gy - h - 34 + f], [fx + 4, gy - h - 26]]); g.fillStyle = 'rgba(190,90,80,.7)'; g.fill(); }
}
function house(g, x, gy, w, h, wall, roof, roofD) {
  g.fillStyle = wall; g.fillRect(x, gy - h, w, h);
  g.fillStyle = roof; T.poly(g, [[x - 14, gy - h], [x + w + 14, gy - h], [x + w * 0.5, gy - h - w * 0.28]]); g.fill();
  g.fillStyle = roofD; g.fillRect(x - 14, gy - h, w + 28, 6);
  for (let i = 0; i < Math.floor(w / 46); i++) { g.fillStyle = roofD; g.fillRect(x + 14 + i * 46, gy - h * 0.62, 16, 22); }
}
// the aqueduct far away: a long row of arches on a hill line, a glint of water running along the top
export function farAqueduct(g, x0, x1, top, gy, t, col, colD, lit = true) {
  const span = 92, n = Math.ceil((x1 - x0) / span);
  g.fillStyle = col; g.fillRect(x0, top, x1 - x0, 34);
  for (let i = 0; i <= n; i++) { const x = x0 + i * span; g.fillStyle = col; g.fillRect(x - 12, top, 24, gy - top); }
  for (let i = 0; i < n; i++) { const x = x0 + i * span + 12; g.fillStyle = col; T.poly(g, [[x, top + 34], [x + span - 24, top + 34], [x + span - 24, top + 70], [x + span - 44, top + 54], [x + 20, top + 54], [x, top + 70]]); g.fill(); }
  g.fillStyle = colD; g.fillRect(x0, top + 30, x1 - x0, 6);
  if (lit) for (let i = 0; i < 9; i++) { const p = (t * 0.18 + i / 9) % 1, x = x0 + p * (x1 - x0); g.fillStyle = 'rgba(200,245,255,.8)'; g.fillRect(x, top + 6, 30, 6); }
}
export function romeFar(g, t, base = 760) {
  // far hills, the city on them, then a second nearer hill line
  g.fillStyle = '#a8b8c4'; T.poly(g, [[0, base - 250], [260, base - 330], [560, base - 290], [900, base - 360], [1300, base - 300], [1640, base - 350], [1920, base - 280], [1920, base], [0, base]]); g.fill();
  const r = rnd(11);
  for (let x = 40; x < 1900; x += 70 + r() * 60) { const hh = 50 + r() * 40, w = 60 + r() * 40; house(g, x, base - 270 + r() * 40, w, hh, '#c6c0b4', '#b48a78', '#9a7466'); }
  temple(g, 1180, base - 300, 0.7, '#d2ccc0', '#bab2a4');
  arenaShape(g, 380, base - 250, 560, 250, '#cfc4b0', '#a89c8a', 'rgba(255,220,150,.6)', t);
  for (let i = 0; i < 3; i++) { const p = (t * 0.25 + i / 3) % 1; g.save(); g.globalAlpha = 0.35 * (1 - p); oct(g, 1560 + Math.sin(p * 5) * 14, base - 300 - p * 160, 18 + p * 30, '#f4f0ea', 0); g.restore(); }
  g.fillStyle = '#b4b48c'; T.poly(g, [[0, base - 190], [300, base - 230], [700, base - 200], [1100, base - 240], [1500, base - 205], [1920, base - 230], [1920, base], [0, base]]); g.fill();
  farAqueduct(g, -20, 1940, base - 300, base - 150, t, '#bca888', '#9c8a6c');
  // umbrella pines and cypress rows in haze at the foot of the hills
  const r2 = rnd(23);
  for (let x = -40; x < 2000; x += 130 + r2() * 120) {
    if (r2() < 0.5) stonePine(g, x, base - 130, 0.45 + r2() * 0.2, '#86986a', '#94a676', '#76885c', t, x);
    else cypress(g, x, base - 130, 120 + r2() * 80, t, x, '#748a62', '#68805a');
  }
  fill(g, 0, base - 140, 1920, 400, '#9a9c72');
  g.fillStyle = 'rgba(255,240,210,.22)'; g.fillRect(0, base - 380, 1920, 320);
}
// a waving banner on a pole: red cloth with a gold laurel square (no letters)
function banner(g, x, gy, h, t, seed) {
  box(g, x - 5, gy - h, 10, h, '#7a5a36', 3); box(g, x - 16, gy - h - 6, 32, 10, C.gold, 3);
  const pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6; pts.push([x + 6 + Math.sin(t * 4 + seed + k * 3) * 6 * k, gy - h + 4 + k * 110]); }
  const R = pts.map(([px, py], i) => [px + 70 + Math.sin(t * 4 + seed + i * 0.5) * 4, py]);
  T.poly(g, [...pts, ...R.reverse()]); T.ink(g, '#a84a3e', 3);
  oct(g, x + 42, gy - h + 50, 16, '#d8b060', 3);
}
export function romeMid(g, t, groundY) {
  romeFar(g, t, groundY);
  // villa walls with red tile roofs, a row of cypresses, a fountain splashing
  const r = rnd(41);
  for (let x = -20; x < 1960; x += 240 + r() * 160) {
    const w = 160 + r() * 80, h = 110 + r() * 50, wy = groundY - 30;
    house(g, x, wy, w, h, '#d6c4a2', '#b8684a', '#94503a');
    g.fillStyle = '#7a5a46'; g.fillRect(x + w * 0.4, wy - 56, 30, 56);
  }
  for (const [x, h, s] of [[160, 330, 1], [1000, 380, 2], [1060, 300, 3], [1760, 340, 4]]) cypress(g, x, groundY, h, t, s, '#4e7646', '#3c6038', 4);
  stonePine(g, 640, groundY, 0.9, '#5e8a4a', '#6e9a56', '#4a7440', t, 7, 4);
  // a fountain in the square: a basin and a jet with drops falling back
  const fx = 1420, fy = groundY - 10;
  box(g, fx - 90, fy - 40, 180, 40, '#cabca0', 4); fill(g, fx - 80, fy - 36, 160, 8, '#8ab8c8');
  box(g, fx - 14, fy - 110, 28, 70, '#cabca0', 4); bev(g, fx - 40, fy - 124, 80, 18, 6, '#cabca0', 4);
  for (let i = 0; i < 8; i++) { const p = (t * 1.4 + i / 8) % 1, s = i % 2 ? 1 : -1; g.fillStyle = 'rgba(200,240,250,.85)'; g.fillRect(fx + s * (10 + p * 60) - 4, fy - 150 - 50 * Math.sin(p * Math.PI) + p * 110, 8, 10); }
  banner(g, 840, groundY, 300, t, 1); banner(g, 1880, groundY, 280, t, 2);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
function tuft(g, x, y, t) {
  const sw = Math.sin(t * 2 + x) * 2;
  for (const [dx, h] of [[-6, 14], [0, 20], [6, 12]]) T.line(g, [[x + dx, y], [x + dx + sw, y - h]], 5, C.grass);
}
function flower(g, x, y, col) { box(g, x - 2, y - 12, 4, 12, C.grassD, 0); box(g, x - 6, y - 20, 12, 10, col, 2); fill(g, x - 2, y - 17, 4, 4, '#fff4a0'); }
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  // travertine ashlar: two courses of cut stone, pores, a dark left side
  const travertine = () => {
    box(g, 0, 0, S, S, C.trav, lw); fill(g, 3, 3, 8, S - 6, C.travD);
    fill(g, 3, 46, S - 6, 5, C.travDD); fill(g, 46, 3, 5, 43, C.travDD); fill(g, 22, 51, 5, 42, C.travDD); fill(g, 72, 51, 5, 42, C.travDD);
    for (const [a, b, w] of [[18, 18, 8], [62, 26, 6], [40, 70, 7], [84, 76, 6], [10, 82, 5]]) fill(g, a, b, w, 3, C.travD);
    fill(g, 54, 8, 30, 4, C.travL); fill(g, 30, 56, 34, 4, C.travL);
  };
  // roman brick: thin red bricks in many courses with pale mortar
  const bricks = () => {
    box(g, 0, 0, S, S, '#e2cfb0', lw);
    for (let r = 0; r < 6; r++) { const y0 = 4 + r * 15, off = r % 2 ? -24 : 0; for (let c = -1; c < 3; c++) { const bx = 4 + off + c * 48; const a = Math.max(4, bx), b = Math.min(S - 4, bx + 44); if (b - a > 6) { fill(g, a, y0, b - a, 11, r % 3 === 1 ? C.brickL : C.brick); fill(g, a, y0 + 8, b - a, 3, C.brickD); } } }
    fill(g, 3, 3, 6, S - 6, 'rgba(80,30,20,.25)');
  };
  if (kind === 'stoneTop') {
    travertine(); box(g, 0, 0, S, 20, C.grass, lw); fill(g, 3, 3, S - 6, 5, C.grassL);
    for (const [a, w] of [[8, 14], [46, 10], [70, 16]]) fill(g, a, 20, w, 6, C.grassD);
    tuft(g, 18, 2, t); tuft(g, 78, 2, t + 1); flower(g, 48, 4, '#e86a8a');
  } else if (kind === 'stone') travertine();
  else if (kind === 'brick') bricks();
  else if (kind === 'road') {
    // paved road: big polygon basalt stones on top of travertine
    travertine(); box(g, 0, 0, S, 24, '#6e7280', lw);
    for (const [a, w] of [[4, 30], [36, 26], [64, 28]]) { bev(g, a, 2, w, 18, 5, '#8a8e9c', 3); fill(g, a + 5, 5, w - 12, 3, '#a8acba'); }
  } else if (kind === 'roof') {
    // terracotta roof: rows of round-ridged tiles; a walkable top for the rooftop tier
    box(g, 0, 0, S, S, C.terra, lw);
    for (let c = 0; c < 4; c++) { const cx = 12 + c * 24; fill(g, cx - 6, 4, 12, S - 8, C.terraL); fill(g, cx + 4, 4, 4, S - 8, C.terraD); }
    for (const yy of [30, 62]) fill(g, 3, yy, S - 6, 5, C.terraD);
    fill(g, 3, 3, 6, S - 6, 'rgba(80,20,10,.25)');
  } else if (kind === 'roofTop') {
    tile(g, 'roof', 0, 0, 1, t);
    box(g, -2, 0, S + 4, 18, C.terraD, lw); for (let c = 0; c < 4; c++) bev(g, 4 + c * 24, 2, 18, 12, 4, C.terraL, 3);
  } else if (kind === 'marble') {
    // marble ledge: half a tile, white with veins and a key-pattern band, dark underside
    T.poly(g, [[0, 0], [S, 0], [S, 40], [0, 40]]); T.ink(g, C.marble, lw);
    fill(g, 3, 3, S - 6, 6, '#ffffff'); fill(g, 3, 30, S - 6, 8, C.marbleD);
    for (let i = 0; i < 4; i++) { const kx = 6 + i * 22; T.line(g, [[kx, 26], [kx, 14], [kx + 14, 14], [kx + 14, 22], [kx + 8, 22]], 3, C.goldD); }
    T.line(g, [[60, 6], [70, 12], [84, 10]], 2, C.vein);
  } else if (kind === 'column') {
    // a fluted column drum: stands under ledges and in the arena
    box(g, 14, 0, 68, S, C.marble, lw); fill(g, 17, 3, 10, S - 6, C.marbleD);
    for (const cx of [34, 48, 62]) fill(g, cx, 4, 5, S - 8, C.marbleD);
    fill(g, 72, 4, 6, S - 8, '#ffffff');
  } else if (kind === 'capital') {
    // column top: wide scroll block on a drum
    box(g, 14, 40, 68, 56, C.marble, lw); for (const cx of [34, 48, 62]) fill(g, cx, 44, 5, 48, C.marbleD);
    box(g, 2, 14, 92, 28, C.marble, lw); box(g, 0, 0, S, 16, C.marbleD, lw);
    for (const sx of [10, 70]) { oct(g, sx + 8, 28, 10, '#ffffff', 3); fill(g, sx + 5, 25, 6, 6, C.goldD); }
  } else if (kind === 'channelTop') {
    // aqueduct channel: a stone trough with running water; stripes move along the flow
    travertine(); box(g, 0, 0, S, 30, C.travD, lw); box(g, 6, 6, S - 12, 18, C.water, 3);
    g.save(); g.beginPath(); g.rect(8, 8, S - 16, 14); g.clip();
    for (let i = 0; i < 4; i++) { const sx = ((t * 120 + i * 30) % 120) - 20; fill(g, sx, 10, 16, 4, C.waterL); fill(g, sx + 8, 17, 10, 3, '#ffffff'); }
    g.restore();
  } else if (kind === 'channelDry') {
    travertine(); box(g, 0, 0, S, 30, C.travD, lw); box(g, 6, 6, S - 12, 18, '#8a7a5e', 3); fill(g, 10, 18, S - 20, 4, '#6e6048');
  } else if (kind === 'arch') {
    // aqueduct arch: the stone tile has a stepped opening; the sky shows through it
    T.poly(g, [[0, 0], [S, 0], [S, S], ...archPts(14, 30, 68, 66).reverse(), [0, S]]); T.ink(g, C.trav, lw);
    fill(g, 3, 3, 8, S - 6, C.travD); fill(g, 3, 22, S - 6, 5, C.travDD);
    T.poly(g, archPts(6, 22, 84, 74), false); g.lineWidth = 12; g.strokeStyle = C.travL; g.lineJoin = 'miter'; g.stroke();
    T.poly(g, archPts(0, 16, 96, 80), false); T.ink(g, null, 3); T.poly(g, archPts(14, 30, 68, 66), false); T.ink(g, null, 4);
    box(g, 40, 10, 16, 22, C.travL, 3);
  } else if (kind === 'mosaic') {
    // a mosaic floor: small square tesserae in a simple wave, travertine below
    travertine(); box(g, 0, 0, S, 26, '#f0e6d0', lw);
    for (let i = 0; i < 11; i++) { const mx = 4 + i * 8, my = 8 + Math.round(Math.sin(i * 0.9) * 4); fill(g, mx, my, 6, 6, i % 3 ? '#3a6aa8' : '#c0402c'); }
  }
  g.restore();
}

// ---------- shared bits for foes, friends and props ----------
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
const shadow = (g, w) => { g.fillStyle = 'rgba(40,30,50,.25)'; g.fillRect(-w / 2, -6, w, 12); };
// a block eye: white, iris, pupil, a white glint; brow tilts in when angry
function eye(g, x, y, w, h, iris, o = {}) {
  const { look = 0, angry = 0, brow = true, lw = 4 } = o;
  box(g, x, y, w, h, '#ffffff', lw);
  const iw = w * 0.55, ih = h * 0.7, ix = x + (w - iw) / 2 + look * w * 0.18, iy = y + h - ih - 3;
  fill(g, ix, iy, iw, ih, iris); fill(g, ix + iw * 0.25, iy + ih * 0.25, iw * 0.5, ih * 0.55, INK); fill(g, ix + iw * 0.12, iy + 3, iw * 0.3, ih * 0.3, '#ffffff');
  if (brow) { const by = y - 12; T.poly(g, angry ? [[x - 4, by - 6 * angry], [x + w + 4, by + 6 * angry], [x + w + 4, by + 6 * angry + 8], [x - 4, by - 6 * angry + 8]] : [[x - 2, by], [x + w + 2, by], [x + w + 2, by + 7], [x - 2, by + 7]]); T.ink(g, INK, 0); }
}
// wood plank with grain lines and knots
function plank(g, x, y, w, h, col = '#a8743e', dark = '#7a4e28', lw = 5) {
  box(g, x, y, w, h, col, lw); fill(g, x + 3, y + h - 7, w - 6, 4, dark);
  for (let i = 1; i < 3; i++) T.line(g, [[x + 6, y + h * i / 3], [x + w * 0.4, y + h * i / 3 - 2], [x + w - 6, y + h * i / 3 + 1]], 2, dark);
  box(g, x + w * 0.62, y + h * 0.3, 8, 6, dark, 0);
}
const rivet = (g, x, y, c = '#e8e4dc') => { box(g, x - 4, y - 4, 8, 8, '#7a7c86', 2); fill(g, x - 2, y - 2, 3, 3, c); };

// ---------- 02 aqueduct: sluice gates, falling water, mill wheels that lift platforms ----------
// sluice: a wooden gate between two stone posts in the channel; a bronze hand wheel on top. open 0..1 lifts the board.
export function sluice(g, x, y, open = 0, t = 0, o = {}) {
  const S = 96, lift = open * 70;
  g.save(); g.translate(x, y);
  for (const px of [-14, S - 10]) { box(g, px, -150, 24, 156, C.trav, 5); fill(g, px + 3, -146, 6, 148, C.travD); fill(g, px + 3, -100, 18, 4, C.travDD); }
  box(g, -18, -164, S + 36, 20, C.travD, 5); fill(g, -14, -160, S + 28, 4, C.travL);
  // the board: three planks with two iron bands and rivets
  g.save(); g.beginPath(); g.rect(-4, -150, S + 8, 160); g.clip();
  const by = 4 - lift - 96;
  for (let k = 0; k < 3; k++) plank(g, 8, by + k * 32, S - 16, 32, k % 2 ? '#b07e46' : '#a0703c', '#6e4624', 4);
  for (const yy of [by + 20, by + 72]) { box(g, 6, yy, S - 12, 10, '#6a6e7a', 3); for (const rx of [18, 48, 78]) rivet(g, rx, yy + 5); }
  g.restore();
  // threaded rod and the hand wheel: 6 spokes, turning while it opens
  box(g, S / 2 - 5, -224, 10, 64 + 0, '#8a6a3a', 3);
  g.save(); g.translate(S / 2, -230); g.rotate(open * Math.PI * 2 + (o.turning ? t * 4 : 0));
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); box(g, -3, 0, 6, 40, C.goldD, 3); g.restore(); }
  oct(g, 0, 0, 44, null, 10); g.lineWidth = 10; g.strokeStyle = C.gold; g.stroke(); oct(g, 0, 0, 44, null, 3); oct(g, 0, 0, 34, null, 3);
  oct(g, 0, 0, 12, C.gold, 3); fill(g, -4, -8, 6, 6, '#fff4c0');
  for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 2.1); box(g, 36, -6, 20, 12, '#c84a3a', 3); g.restore(); }
  g.restore();
  g.restore();
}
// water pouring off a channel lip down to y1: a stepped sheet with foam bands and a splash at the bottom
export function pour(g, x, y0, y1, t, w = 56) {
  const H = y1 - y0;
  g.save(); g.globalAlpha = 0.88;
  T.poly(g, [[x, y0], [x + w, y0], [x + w + 10, y1], [x - 10, y1]]); T.ink(g, C.water, 4);
  g.beginPath(); g.rect(x - 12, y0, w + 24, H); g.clip();
  for (let i = 0; i < 8; i++) { const fy = y0 + ((t * 300 + i * H / 8) % H); fill(g, x + 4, fy, w - 8, 6, C.waterL); fill(g, x + 10 + (i * 13) % (w - 20), fy + 16, 8, 10, '#ffffff'); }
  fill(g, x + 2, y0, 8, H, C.waterD);
  g.restore();
  for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1, s = i % 2 ? 1 : -1; g.save(); g.globalAlpha = 1 - p; box(g, x + w / 2 + s * (20 + p * 70) - 6, y1 - 30 * Math.sin(p * Math.PI) - 6, 12, 12, C.waterL, 2); g.restore(); }
}
// mill wheel: 8 paddles on an octagonal rim; turns when wet. Returns nothing; the sheets wind a rope on its axle.
export function millWheel(g, x, y, r, t, spin = 1, post = true) {
  const a = t * 1.6 * spin;
  g.save(); g.translate(x, y);
  if (post) box(g, -16, 0, 32, r + 20, '#6e4a2a', 5);
  g.rotate(a);
  oct(g, 0, 0, r, null, 16); g.lineWidth = 16; g.strokeStyle = '#8a5e32'; g.stroke(); oct(g, 0, 0, r + 8, null, 4); oct(g, 0, 0, r - 8, null, 4);
  for (let i = 0; i < 8; i++) {
    g.save(); g.rotate(i * Math.PI / 4);
    box(g, -6, 10, 12, r - 14, '#9a6a3a', 4); fill(g, -3, 14, 3, r - 22, '#c08a50');
    plank(g, -24, r - 6, 48, 34, '#a8743e', '#6e4624', 4);
    g.restore();
  }
  oct(g, 0, 0, 22, '#6a6e7a', 5); oct(g, 0, 0, 9, '#b8bcc8', 3);
  g.restore();
}
// a wooden lift platform hanging on two ropes (rope top at ropeY)
export function liftPlat(g, x, y, ropeY, w = 192) {
  for (const rx of [x + 16, x + w - 16]) { T.line(g, [[rx, ropeY], [rx, y]], 7, '#c8a46a'); for (let yy = ropeY + 10; yy < y; yy += 18) T.line(g, [[rx - 3, yy], [rx + 3, yy + 8]], 2, '#8a6a3a'); }
  for (let k = 0; k < w / 48; k++) plank(g, x + k * 48, y, 48, 26, k % 2 ? '#b07e46' : '#a0703c', '#6e4624', 4);
  box(g, x - 4, y + 22, w + 8, 12, '#6a6e7a', 4); for (let rx = x + 14; rx < x + w; rx += 40) rivet(g, rx, y + 28);
}

// ---------- 03 legionary friends and the testudo ----------
const LEG = { skin: '#f2c49a', skinD: '#d89a72', skinL: '#ffdcb8', tunic: '#c8302c', tunicD: '#962220', tunicL: '#e85a4a',
  steel: '#c4cad4', steelD: '#8a92a0', steelL: '#eef2f8', leather: '#8a5a32', leatherD: '#5e3a1e', gold: C.gold, goldD: C.goldD, crest: '#d8302c', crestD: '#a01c1c' };
// scutum: a tall curved shield. side 0 = we see its face; side 1 = edge-on (thin, curved). Feet-free: (x,y) is its centre.
export function scutum(g, x, y, s = 1, rot = 0, side = 0, team = LEG) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (side) {
    T.poly(g, [[-6, -90], [10, -84], [16, 0], [10, 84], [-6, 90], [-14, 84], [-8, 0], [-14, -84]]); T.ink(g, team.tunic, 5);
    fill(g, 4, -80, 6, 160, team.gold); oct(g, 18, 0, 14, team.steel, 4); fill(g, 14, -6, 6, 6, '#ffffff');
  } else {
    box(g, -60, -90, 120, 180, team.tunic, 6); fill(g, -56, -86, 16, 172, team.tunicD); fill(g, 30, -86, 10, 172, team.tunicL);
    box(g, -60, -90, 120, 12, team.gold, 4); box(g, -60, 78, 120, 12, team.gold, 4); box(g, -60, -90, 12, 180, team.gold, 4); box(g, 48, -90, 12, 180, team.gold, 4);
    // gold wings + bolts pattern around a steel boss
    for (const sx of [-1, 1]) { T.poly(g, [[sx * 18, -8], [sx * 42, -52], [sx * 34, -60], [sx * 12, -24]]); T.ink(g, team.gold, 3); T.poly(g, [[sx * 18, 8], [sx * 42, 52], [sx * 34, 60], [sx * 12, 24]]); T.ink(g, team.gold, 3); }
    box(g, -8, -70, 16, 140, team.goldD, 3);
    oct(g, 0, 0, 26, team.steel, 5); oct(g, -4, -4, 12, team.steelL, 0); fill(g, -10, -12, 8, 8, '#ffffff');
    for (const [rx, ry] of [[-44, -74], [44, -74], [-44, 74], [44, 74]]) rivet(g, rx, ry);
  }
  g.restore();
}
// a friendly legionary (a kid of the legion): helmet with a red crest, segmented armour, tunic, sandals.
// o: { x, y, s, t, facing, walk, shield: 'front'|'up'|'none', front: true for the front view, team }
export function legionary(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, walk = 0, shield = 'front', team = LEG } = o, P = team, sw = walk ? Math.sin(t * 9 + (o.phase || 0)) : 0;
  g.save(); g.translate(x, y); g.scale(s * (o.front ? 1 : facing), s); shadow(g, 120);
  if (o.front) {
    for (const sx of [-1, 1]) {
      box(g, sx * 22 - 14, -78, 28, 76, P.skin, 5); fill(g, sx * 22 - 10, -74, 8, 70, P.skinD);
      for (const yy of [-56, -38, -20]) fill(g, sx * 22 - 14, yy, 28, 5, P.leather); box(g, sx * 22 - 18, -12, 36, 12, P.leatherD, 4);
    }
    box(g, -46, -110, 92, 40, P.tunic, 5); fill(g, -42, -106, 84, 6, P.tunicL); for (const xx of [-30, -10, 10, 30]) fill(g, xx, -100, 4, 26, P.tunicD);
    for (let i = 0; i < 6; i++) { box(g, -40 + i * 14, -96, 10, 30, P.leather, 3); fill(g, -38 + i * 14, -72, 6, 4, P.gold); }
    box(g, -48, -186, 96, 82, P.steel, 5); fill(g, -44, -182, 12, 74, P.steelD);
    for (let k = 0; k < 4; k++) { const yy = -176 + k * 18; fill(g, -44, yy + 12, 88, 4, P.steelD); fill(g, -30, yy + 2, 56, 4, P.steelL); }
    box(g, -6, -186, 12, 80, P.steelD, 3); for (const yy of [-176, -150, -124]) { rivet(g, -26, yy); rivet(g, 26, yy); }
    box(g, -50, -114, 100, 14, P.leatherD, 4); for (const xx of [-36, -16, 4, 24]) box(g, xx, -112, 10, 10, P.gold, 2);
    for (const sx of [-1, 1]) { box(g, sx * 50 - 18 + sx * 4, -190, 36, 30, P.steel, 5); fill(g, sx * 50 - 14 + sx * 4, -168, 28, 4, P.steelD); box(g, sx * 54 - 12, -160, 24, 60, P.skin, 4); }
    // head
    const hy = -192; box(g, -42, hy - 78, 84, 78, P.skin, 5); fill(g, -38, hy - 30, 12, 26, P.skinD); fill(g, 20, hy - 74, 18, 10, P.skinL);
    eye(g, -28, hy - 50, 20, 20, '#5a3a20'); eye(g, 8, hy - 50, 20, 20, '#5a3a20');
    box(g, -26, hy - 22, 12, 8, '#f4a0a0', 0); box(g, 14, hy - 22, 12, 8, '#f4a0a0', 0);
    T.poly(g, [[-12, hy - 18], [12, hy - 18], [8, hy - 10], [-8, hy - 10]]); T.ink(g, '#8a2a2a', 3);
    // helmet: bowl, brow ridge, cheek guards, crest
    box(g, -50, hy - 102, 100, 34, P.steel, 5); fill(g, -46, hy - 98, 92, 6, P.steelL); box(g, -54, hy - 72, 108, 10, P.goldD, 4);
    for (const sx of [-1, 1]) { box(g, sx * 46 - 10, hy - 66, 20, 48, P.steel, 4); rivet(g, sx * 46, hy - 50); }
    box(g, -14, hy - 140, 28, 40, P.crest, 4); for (let k = 0; k < 4; k++) fill(g, -10 + k * 6, hy - 136, 3, 32, P.crestD); box(g, -10, hy - 104, 20, 6, P.goldD, 2);
    if (shield === 'front') scutum(g, 0, -110, 0.78, 0, 0, team);
    if (shield === 'up') scutum(g, 0, hy - 150, 0.9, Math.PI / 2, 0, team);
    g.restore(); return;
  }
  // side view facing +x
  const leg = (dx, a, dark) => { g.save(); g.translate(dx, -78); g.rotate(a); box(g, -13, 0, 26, 74, dark ? P.skinD : P.skin, 5); for (const yy of [24, 42, 58]) fill(g, -13, yy, 26, 5, P.leather); box(g, -15, 66, 38, 12, P.leatherD, 4); g.restore(); };
  leg(-8, -sw * 0.45, 1);
  if (shield !== 'up') { g.save(); g.translate(-14, -176); g.rotate(0.3 - sw * 0.3); box(g, -11, 0, 22, 66, P.skinD, 4); g.restore(); }
  box(g, -38, -110, 76, 40, P.tunic, 5); fill(g, -34, -106, 14, 32, P.tunicD); for (let i = 0; i < 4; i++) { box(g, -26 + i * 16, -96, 12, 28, P.leather, 3); fill(g, -24 + i * 16, -72, 8, 4, P.gold); }
  box(g, -36, -186, 72, 82, P.steel, 5); fill(g, -32, -182, 14, 74, P.steelD);
  for (let k = 0; k < 4; k++) { const yy = -176 + k * 18; fill(g, -32, yy + 12, 64, 4, P.steelD); fill(g, -10, yy + 2, 36, 4, P.steelL); rivet(g, 20, yy + 6); }
  box(g, -38, -114, 76, 14, P.leatherD, 4); for (const xx of [-24, -4, 16]) box(g, xx, -112, 10, 10, P.gold, 2);
  leg(10, sw * 0.45, 0);
  if (shield === 'up') for (const ax of [-24, 22]) { g.save(); g.translate(ax, -180); box(g, -11, -110, 22, 112, ax < 0 ? P.skinD : P.skin, 4); fill(g, -11, -70, 22, 6, P.leather); g.restore(); }
  // head
  const hy = -192; box(g, -32, hy - 78, 70, 78, P.skin, 5); fill(g, -28, hy - 74, 12, 70, P.skinD); fill(g, 4, hy - 74, 24, 10, P.skinL);
  eye(g, 14, hy - 50, 18, 20, '#5a3a20', { look: 1 }); box(g, 18, hy - 22, 12, 8, '#f4a0a0', 0);
  T.poly(g, [[22, hy - 16], [36, hy - 16], [34, hy - 10], [24, hy - 10]]); T.ink(g, '#8a2a2a', 3); box(g, 34, hy - 42, 10, 16, P.skinD, 3);
  box(g, -40, hy - 102, 84, 34, P.steel, 5); fill(g, -36, hy - 98, 76, 6, P.steelL); box(g, -44, hy - 72, 92, 10, P.goldD, 4);
  box(g, -48, hy - 64, 22, 30, P.steel, 4); box(g, -6, hy - 66, 20, 44, P.steel, 4); rivet(g, 4, hy - 48);
  box(g, -34, hy - 132, 60, 32, P.crest, 4); for (let k = 0; k < 7; k++) fill(g, -30 + k * 8, hy - 128, 3, 26, P.crestD); box(g, -30, hy - 104, 52, 6, P.goldD, 2);
  // front arm + shield
  if (shield === 'front') { g.save(); g.translate(12, -176); g.rotate(-0.4); box(g, -11, 0, 22, 60, P.skin, 4); g.restore(); scutum(g, 46, -112, 0.82, 0, 1, team); }
  else if (shield === 'up') scutum(g, 0, hy - 150, 0.84, Math.PI / 2, 1, team);
  else { g.save(); g.translate(12, -176); g.rotate(-0.2 + sw * 0.3); box(g, -11, 0, 22, 66, P.skin, 4); g.restore(); }
  g.restore();
}
export const TEAMS = {
  red: LEG,
  blue: { ...LEG, tunic: '#2e62c0', tunicD: '#1e4290', tunicL: '#5a8ae8', crest: '#2e62c0', crestD: '#1e4290' },
  green: { ...LEG, tunic: '#3a9a3e', tunicD: '#26702a', tunicL: '#62c25a', crest: '#3a9a3e', crestD: '#26702a' },
  white: { ...LEG, tunic: '#e8e4dc', tunicD: '#b8b2a8', tunicL: '#ffffff', crest: '#e8e4dc', crestD: '#b8b2a8' } };
// a practice arrow with a soft cork tip (no points: kids 5+). rot 0 = flying right.
export function arrow(g, x, y, rot, s = 1, stuckBounce = 0) {
  g.save(); g.translate(x, y); g.rotate(rot + stuckBounce); g.scale(s, s);
  box(g, -60, -4, 96, 8, '#b08a52', 3); fill(g, -58, -2, 92, 2, '#d8b478');
  for (const sy of [-1, 1]) { T.poly(g, [[-64, 0], [-46, 0], [-36, sy * 14], [-58, sy * 14]]); T.ink(g, '#e8e4dc', 3); }
  box(g, 34, -10, 22, 20, '#d8a060', 4); fill(g, 38, -6, 8, 4, '#f4c890'); fill(g, 48, 2, 4, 4, '#9a6a3a');
  g.restore();
}
// battering ram: a log with a bronze sheep head on a wheeled cart with a little roof; it rolls by itself
export function ram(g, o) {
  const { x, y, s = 1, t = 0, facing = -1, roll = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 340);
  for (const wx of [-110, 110]) { g.save(); g.translate(wx, -44); g.rotate(t * 3 * roll); oct(g, 0, 0, 40, '#8a5e32', 5); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 4); box(g, -4, -36, 8, 72, '#6e4624', 0); g.restore(); } oct(g, 0, 0, 12, '#6a6e7a', 4); g.restore(); }
  box(g, -160, -100, 320, 24, '#7a4e28', 5);
  for (const px of [-140, 120]) box(g, px, -240, 20, 140, '#8a5e32', 5);
  T.poly(g, [[-180, -230], [0, -290], [180, -230], [180, -214], [0, -272], [-180, -214]]); T.ink(g, C.terra, 5); for (let k = -160; k < 170; k += 32) fill(g, k, -236 + Math.abs(k) * 0.32 - 20, 10, 18, C.terraD);
  for (const cx of [-80, 80]) T.line(g, [[cx, -240], [cx, -168]], 6, '#c8a46a');
  // the log with bark rings and the bronze head at the front
  box(g, -200, -184, 330, 52, '#9a6a3a', 6); fill(g, -196, -180, 322, 10, '#c08a50'); for (let k = -170; k < 120; k += 46) { fill(g, k, -182, 6, 48, '#6e4624'); }
  box(g, 130, -196, 74, 76, '#c08a3a', 6); fill(g, 134, -192, 66, 12, '#f2c870'); fill(g, 134, -134, 66, 10, '#8a5a1e');
  for (const sy of [-1, 1]) { T.poly(g, [[150, -158 + sy * 34], [180, -158 + sy * 52], [204, -158 + sy * 40], [196, -158 + sy * 24]]); T.ink(g, '#a87230', 4); }
  eye(g, 168, -178, 18, 16, '#3a2a10', { angry: 1, lw: 3 }); box(g, 190, -150, 14, 10, '#8a5a1e', 3);
  g.restore();
}

// ---------- 04 chariot race: horses, chariots, the circus stands ----------
const HORSE = { white: { c: '#eeeae4', d: '#c4bcb4', l: '#ffffff', mane: '#8a8e9c', maneD: '#5e6270', spot: '#d8d2ca' },
  bay: { c: '#b06a3a', d: '#84482a', l: '#d08a54', mane: '#3a2418', maneD: '#24160e', spot: '#9a5a30' } };
// horse side view facing +x, hooves at y. gallop phase from t. harness in the team colour.
export function horse(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, coat = 'white', run = 1, team = LEG } = o, H = HORSE[coat], ph = t * 12;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 260);
  const legAt = (lx, k, dark) => { const a = Math.sin(ph + k) * 0.55 * run, b = Math.max(0, Math.sin(ph + k + 1)) * 0.9 * run;
    g.save(); g.translate(lx, -128); g.rotate(a); box(g, -12, 0, 24, 62, dark ? H.d : H.c, 5); g.translate(0, 58); g.rotate(-b); box(g, -10, 0, 20, 56, dark ? H.d : H.c, 4); fill(g, -10, 30, 20, 6, H.spot); box(g, -14, 50, 28, 18, '#3a3030', 4); fill(g, -10, 52, 20, 4, '#6a6060'); g.restore(); };
  legAt(-80, 2.2, 1); legAt(70, 0.6, 1);
  // tail: stepped blocks swinging
  const tw = Math.sin(ph * 0.5) * 10;
  for (const [a, b, w, h] of [[-128, -186, 30, 40], [-148, -160 + tw * 0.3, 28, 44], [-162, -126 + tw * 0.6, 24, 50], [-166, -86 + tw, 20, 40]]) box(g, a, b, w, h, H.mane, 4);
  // body with light back, dark belly and dapples
  box(g, -120, -200, 230, 84, H.c, 6); fill(g, -116, -196, 222, 12, H.l); fill(g, -116, -138, 222, 18, H.d);
  for (const [dx, dy] of [[-80, -170], [-30, -158], [20, -176], [60, -150], [-100, -146]]) box(g, dx, dy, 14, 12, H.spot, 0);
  // harness: a breast strap and a girth with gold studs
  box(g, -20, -204, 22, 92, team.tunic, 4); for (const yy of [-190, -164, -138]) box(g, -14, yy, 10, 10, C.gold, 2);
  T.line(g, [[2, -184], [108, -172]], 10, team.tunicD);
  legAt(-60, 0, 0); legAt(90, 3.3, 0);
  // neck and head
  T.poly(g, [[60, -200], [116, -296], [168, -300], [150, -246], [108, -160]]); T.ink(g, H.c, 6); fill(g, 84, -230, 30, 8, H.d);
  box(g, 128, -330, 64, 56, H.c, 6); box(g, 172, -310, 52, 40, H.c, 5); fill(g, 176, -284, 48, 10, H.d); fill(g, 200, -300, 8, 8, INK);
  fill(g, 132, -326, 40, 10, H.l);
  box(g, 136, -356, 18, 30, H.c, 4); fill(g, 140, -350, 8, 20, '#f4b0a8');
  eye(g, 150, -320, 18, 16, '#3a2418', { brow: false, lw: 3 });
  // mane: square tufts down the neck, bouncing
  for (let i = 0; i < 6; i++) { const mx = 120 - i * 12, my = -330 + i * 26, b = Math.sin(ph + i) * 4; box(g, mx - 30, my + b, 30, 30, i % 2 ? H.mane : H.maneD, 4); }
  // bridle, reins ring and a plume in the team colour
  T.line(g, [[176, -302], [224, -298]], 6, team.tunicD); T.line(g, [[150, -330], [176, -280]], 6, team.tunicD); box(g, 184, -294, 10, 10, C.gold, 2);
  box(g, 138, -400, 22, 44, team.crest, 4); fill(g, 142, -396, 4, 36, team.crestD); fill(g, 150, -396, 4, 36, team.crestD); box(g, 134, -362, 30, 8, C.gold, 3);
  g.restore();
}
// horse front view (coming at us), for the front sheets
export function horseFront(g, o) {
  const { x, y, s = 1, coat = 'white', team = LEG } = o, H = HORSE[coat];
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 160);
  for (const sx of [-1, 1]) { box(g, sx * 40 - 12, -128, 24, 112, H.d, 5); box(g, sx * 40 - 14, -20, 28, 20, '#3a3030', 4); }
  box(g, -64, -210, 128, 92, H.c, 6); fill(g, -60, -206, 120, 10, H.l); fill(g, -60, -140, 120, 18, H.d);
  box(g, -12, -214, 24, 100, team.tunic, 4); for (const yy of [-200, -170, -140]) box(g, -6, yy, 12, 10, C.gold, 2);
  box(g, -40, -250, 80, 50, H.c, 6); fill(g, -36, -246, 20, 42, H.d);
  box(g, -36, -350, 72, 120, H.c, 6); fill(g, -32, -346, 64, 10, H.l); fill(g, -32, -346, 12, 110, H.d); box(g, -30, -262, 60, 40, H.spot, 5); fill(g, -18, -250, 8, 12, INK); fill(g, 10, -250, 8, 12, INK); fill(g, -10, -230, 20, 4, H.d);
  for (const sx of [-1, 1]) { box(g, sx * 26 - 10, -378, 20, 32, H.c, 4); fill(g, sx * 26 - 6, -372, 12, 22, '#f4b0a8'); }
  eye(g, -46, -320, 18, 18, '#3a2418', { brow: false, lw: 3 }); eye(g, 28, -320, 18, 18, '#3a2418', { brow: false, lw: 3 });
  for (let i = 0; i < 3; i++) box(g, -14 + (i % 2) * 6, -356 + i * 18, 28, 22, i % 2 ? H.mane : H.maneD, 4);
  box(g, -11, -416, 22, 46, team.crest, 4); box(g, -16, -376, 32, 8, C.gold, 3);
  T.line(g, [[-36, -290], [36, -290]], 6, team.tunicD); T.line(g, [[-36, -240], [36, -240]], 6, team.tunicD);
  g.restore();
}
// chariot: a bronze-and-wood car on one big spoked wheel (side view facing +x), pole forward to the horses.
// driver(g, x, y) draws whoever stands inside, before the front panel covers the legs.
export function chariot(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, team = LEG, horses = 2, run = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  // horses ahead of the car: the far one a step behind and a bit darker
  if (horses) {
    T.tint(g, { tintCol: 'rgba(30,20,40,.28)' }, c => horse(c, { x: 230, y: -14, s: 0.62, t: t + 0.15, coat: o.coat2 || 'bay', run, team }));
  }
  box(g, 20, -70, 210, 10, '#7a4e28', 4);
  if (horses) horse(g, { x: 270, y: 0, s: 0.66, t, coat: o.coat || 'white', run, team });
  if (o.driver) o.driver(g, -6, -46);
  // car: curved front panel in the team colour with gold trim; back is open
  T.poly(g, [[-56, -150], [30, -150], [60, -130], [64, -40], [-56, -40]]); T.ink(g, team.tunic, 6);
  fill(g, -52, -146, 18, 102, team.tunicD); fill(g, 30, -140, 10, 96, team.tunicL);
  T.line(g, [[-56, -148], [30, -148], [60, -128]], 8, C.gold); T.poly(g, [[-56, -150], [30, -150], [60, -130], [64, -40], [-56, -40]]); T.ink(g, null, 6);
  oct(g, 4, -96, 18, C.gold, 4); fill(g, -2, -102, 6, 6, '#fff4c0');
  box(g, -60, -46, 128, 14, '#7a4e28', 5);
  // wheel: 8 spokes, an iron rim, a bronze hub
  g.save(); g.translate(-6, -46); g.rotate(t * 8 * run);
  oct(g, 0, 0, 46, null, 12); g.lineWidth = 12; g.strokeStyle = '#8a5e32'; g.stroke(); oct(g, 0, 0, 52, null, 4); oct(g, 0, 0, 40, null, 3);
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); box(g, -3, 6, 6, 36, '#a8743e', 2); g.restore(); }
  oct(g, 0, 0, 12, C.gold, 4);
  g.restore();
  if (run > 0.5) for (let i = 0; i < 4; i++) { const p = (t * 2 + i / 4) % 1; g.save(); g.globalAlpha = 0.5 * (1 - p); oct(g, -60 - p * 120, -10 - p * 30, 14 + p * 20, '#e8d4a8', 0); g.restore(); }
  g.restore();
}
// a chariot seen from the front: the panel, the wheel edges, two horse heads
export function chariotFront(g, o) {
  const { x, y, s = 1, team = LEG } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) horseFront(g, { x: sx * 96, y: 0, s: 0.62, coat: sx < 0 ? 'bay' : 'white', team });
  g.restore();
  g.save(); g.translate(x, y - 20 * s); g.scale(s, s);
  if (o.driver) o.driver(g, 0, -60);
  for (const sx of [-1, 1]) { box(g, sx * 80 - 8, -100, 16, 104, '#8a5e32', 5); fill(g, sx * 80 - 4, -96, 4, 96, '#c08a50'); }
  box(g, -70, -150, 140, 110, team.tunic, 6); fill(g, -66, -146, 20, 102, team.tunicD); T.line(g, [[-70, -146], [70, -146]], 8, C.gold);
  oct(g, 0, -96, 22, C.gold, 4); box(g, -76, -46, 152, 14, '#7a4e28', 5);
  g.restore();
}
// rows of cheering cube spectators: colourful tunics, a few arms up, bobbing in waves
export function crowd(g, t, y0, rows, dy, x0 = 0, x1 = 1920) {
  const cols = ['#d8584a', '#4a7ad8', '#e8c040', '#5ab05a', '#e88ab0', '#f2f0ea'], r = rnd(7);
  for (let row = 0; row < rows; row++) for (let hx0 = x0; hx0 < x1; hx0 += 42) {
    const i = Math.round(hx0 / 42), hx = hx0 + (row % 2) * 20 + r() * 6, hy = y0 + row * dy, jump = Math.max(0, Math.sin(t * 6 + i * 0.7 + row)) * 10;
    g.fillStyle = cols[(i * 7 + row * 3) % cols.length]; g.fillRect(hx, hy - jump + 24, 30, 30);
    g.fillStyle = '#e8c4a0'; g.fillRect(hx + 4, hy - jump, 22, 22); g.fillStyle = '#3a2a20'; g.fillRect(hx + 4, hy - jump, 22, 6);
    if ((i + row) % 5 === 0) { g.fillStyle = '#e8c4a0'; g.fillRect(hx + 22, hy - jump - 26, 8, 26); }
  }
}
// circus stands: two tiers of seats full of cheering cube heads, an awning, banners; dim and hazy
export function circusBg(g, t, GY) {
  romeSky(g, t, GY);
  const top = GY - 560;
  g.fillStyle = '#c4b498'; g.fillRect(0, top, 1920, GY - top);
  for (let r = 0; r < 5; r++) { const ry = top + 70 + r * 80; g.fillStyle = r % 2 ? '#b4a486' : '#bcac90'; g.fillRect(0, ry, 1920, 80); g.fillStyle = '#9a8a6e'; g.fillRect(0, ry + 70, 1920, 10); }
  crowd(g, t, top + 92, 5, 80);
  // awning: red and cream stripes sagging and fluttering
  for (let i = 0; i < 24; i++) { const ax = i * 80, f = Math.sin(t * 3 + i) * 4; g.fillStyle = i % 2 ? '#c85a4a' : '#eae0c8'; T.poly(g, [[ax, top - 60], [ax + 80, top - 60], [ax + 80, top - 4 + f], [ax, top + f]]); g.fill(); }
  g.fillStyle = '#8a7a5e'; g.fillRect(0, top - 64, 1920, 8);
  // the spina in the middle of the track: a low wall with an obelisk and the three turning cones
  const sy = GY - 120;
  g.fillStyle = '#d6c8aa'; g.fillRect(200, sy, 1520, 60); g.fillStyle = '#b4a486'; g.fillRect(200, sy + 48, 1520, 12);
  g.fillStyle = '#c8b090'; T.poly(g, [[930, sy], [990, sy], [976, sy - 300], [960, sy - 330], [944, sy - 300]]); g.fill();
  for (const bx of [280, 1640]) for (let k = 0; k < 3; k++) { g.fillStyle = '#d8b060'; T.poly(g, [[bx + k * 26 - 10, sy], [bx + k * 26 + 10, sy], [bx + k * 26, sy - 90]]); g.fill(); }
  // seven bronze dolphins counting laps
  for (let k = 0; k < 7; k++) { const dx = 560 + k * 46; g.fillStyle = '#b08a4a'; g.fillRect(dx, sy - 46, 26, 14); g.fillRect(dx + 18, sy - 56, 10, 14); }
  dimBg(g, 'rgba(70,80,110,.30)');
}
// turning cones at the end of the spina: the track bends here, drive wide or slow down
export function turnPost(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -90, -40, 180, 40, C.trav, 5); fill(g, -86, -36, 172, 6, C.travL);
  for (const k of [-1, 0, 1]) { T.poly(g, [[k * 56 - 20, -40], [k * 56 + 20, -40], [k * 56 + 6, -190], [k * 56 - 6, -190]]); T.ink(g, C.gold, 5); fill(g, k * 56 - 14, -60, 8, 18, C.goldD); oct(g, k * 56, -200, 12, '#fff0b0', 4); }
  g.restore();
}
// a sand track tile with wheel ruts, and a white start/finish line tile
export function trackTile(g, kind, x, y, t = 0) {
  g.save(); g.translate(x, y);
  box(g, 0, 0, 96, 96, '#e2c48a', 5); fill(g, 3, 3, 8, 90, '#c8a46a');
  fill(g, 3, 18, 90, 6, '#c8a46a'); fill(g, 3, 60, 90, 6, '#c8a46a'); for (const [a, b] of [[20, 40], [60, 80], [40, 84]]) box(g, a, b, 8, 6, '#f4dcaa', 0);
  box(g, 0, 0, 96, 14, '#f0d8a4', 5);
  if (kind === 'finish') for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) fill(g, 3 + i * 15, 3 + j * 15, 15, 15, '#ffffff');
  g.restore();
}
// a laurel wreath: the 1st-place sign (no numbers needed); k 0..1 grows it in
export function laurel(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -0.3 + i * 0.42, lx = sx * Math.sin(a) * 50, ly = Math.cos(a) * 50; g.save(); g.translate(lx, ly); g.rotate(sx * (a + 0.6)); T.poly(g, [[0, -14], [9, 0], [0, 14], [-9, 0]]); T.ink(g, i % 2 ? '#5aa03a' : '#7ac04a', 3); g.restore(); }
  box(g, -12, 44, 24, 14, '#c8302c', 3);
  g.restore();
}

// ---------- 05 rooftops and the tunnels under the city ----------
// tunnels: warm tufa walls, rows of niches with amphoras, arches deeper back, torches that flicker
export function tunnelBg(g, t, y0, y1) {
  g.save(); g.beginPath(); g.rect(0, y0, 1920, y1 - y0); g.clip();
  g.fillStyle = linGrad(g, 0, y0, 0, y1, ['#4a3a30', '#5a463a', '#3e3028']); g.fillRect(0, y0, 1920, y1 - y0);
  // far arches: darker openings to other halls
  for (let x = 60; x < 1920; x += 380) { T.poly(g, archPts(x, y0 + 60, 200, y1 - y0 - 60)); g.fillStyle = '#2a201c'; g.fill(); T.poly(g, archPts(x + 30, y0 + 110, 140, y1 - y0 - 110)); g.fillStyle = '#20181a'; g.fill(); }
  // tufa blocks and niches with amphoras on the wall between the arches
  const r = rnd(31);
  for (let x = 0; x < 1920; x += 380) for (let row = 0; row < 3; row++) {
    const nx = x + 270, ny = y0 + 60 + row * 110; if (ny + 80 > y1) continue;
    g.fillStyle = '#6a5446'; g.fillRect(nx - 6, ny - 6, 112, 82); g.fillStyle = '#30241e'; g.fillRect(nx, ny, 100, 70);
    for (let k = 0; k < 2; k++) { const ax = nx + 22 + k * 50, ay = ny + 70; g.fillStyle = r() < 0.5 ? '#8a5a3a' : '#9a6a44'; T.poly(g, [[ax - 8, ay], [ax + 8, ay], [ax + 16, ay - 30], [ax + 8, ay - 48], [ax + 4, ay - 58], [ax - 4, ay - 58], [ax - 8, ay - 48], [ax - 16, ay - 30]]); g.fill(); }
  }
  // torches: a glow that breathes
  for (let x = 220; x < 1920; x += 380) { const f = 0.8 + Math.sin(t * 9 + x) * 0.12; glow(g, x, y0 + 150, 180 * f, '#ffb050', 0.35); g.fillStyle = '#6a4a2a'; g.fillRect(x - 5, y0 + 150, 10, 50); g.fillStyle = '#ffc060'; T.poly(g, [[x - 10, y0 + 152], [x + 10, y0 + 152], [x + 4 + Math.sin(t * 12 + x) * 4, y0 + 110], [x - 2, y0 + 120]]); g.fill(); }
  // dust motes drifting in the torch light
  for (let i = 0; i < 24; i++) { const p = (t * 0.1 + i / 24) % 1; g.fillStyle = 'rgba(255,220,160,.45)'; g.fillRect((i * 173) % 1920, y1 - p * (y1 - y0), 4, 4); }
  g.fillStyle = 'rgba(20,10,20,.32)'; g.fillRect(0, y0, 1920, y1 - y0);
  g.restore();
}
export function tunnelTile(g, kind, x, y, t = 0) {
  g.save(); g.translate(x, y);
  const S = 96;
  const tufa = () => { box(g, 0, 0, S, S, '#a8805a', 5); fill(g, 3, 3, 8, S - 6, '#86603e'); fill(g, 3, 46, S - 6, 5, '#7a5636'); fill(g, 40, 3, 5, 43, '#7a5636'); fill(g, 66, 51, 5, 42, '#7a5636');
    for (const [a, b] of [[20, 20], [62, 30], [30, 70], [80, 78], [52, 12]]) box(g, a, b, 7, 5, '#c89a6a', 0); };
  if (kind === 'tufaTop') { tufa(); box(g, 0, 0, S, 18, '#c49a6a', 5); fill(g, 3, 3, S - 6, 4, '#e0b888'); for (const [a, w] of [[10, 12], [50, 18]]) fill(g, a, 18, w, 5, '#86603e'); }
  else if (kind === 'tufa') tufa();
  else if (kind === 'grate') {
    // an iron grate in the street: the way down to the tunnels (open = dark hole)
    tile(g, 'road', 0, 0, 1, t); box(g, 14, 2, 68, 20, '#4a4e5a', 4); for (let k = 0; k < 5; k++) fill(g, 20 + k * 13, 4, 5, 16, '#1c1420');
  }
  g.restore();
}
// amphora: breaks when hit and drops a coin. broken 0..1 shows the shards flying
export function amphora(g, x, y, s = 1, broken = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (broken) {
    for (const [dx, dy, r] of [[-40, -60, -0.5], [30, -80, 0.6], [-10, -110, 0.2], [44, -30, 1]]) { g.save(); g.translate(dx * broken, dy * broken); g.rotate(r * broken * 3); box(g, -14, -10, 28, 20, '#b8703e', 4); fill(g, -10, -6, 20, 4, '#d89058'); g.restore(); }
    oct(g, 0, -70 - 30 * broken, 20, C.gold, 4); fill(g, -6, -78 - 30 * broken, 8, 8, '#fff4c0');
    g.restore(); return;
  }
  shadow(g, 70);
  T.poly(g, [[-10, 0], [10, 0], [22, -24], [34, -60], [30, -90], [16, -104], [12, -128], [-12, -128], [-16, -104], [-30, -90], [-34, -60], [-22, -24]]); T.ink(g, '#b8703e', 5);
  g.save(); T.poly(g, [[-10, 0], [10, 0], [22, -24], [34, -60], [30, -90], [16, -104], [12, -128], [-12, -128], [-16, -104], [-30, -90], [-34, -60], [-22, -24]]); g.clip();
  fill(g, -40, -130, 18, 140, '#8a4e28'); fill(g, 14, -96, 10, 70, '#d89058'); fill(g, -40, -76, 80, 8, '#1c1420'); for (let k = -28; k < 30; k += 14) fill(g, k, -70, 8, 6, '#e8c08a');
  g.restore();
  for (const sx of [-1, 1]) T.line(g, [[sx * 12, -120], [sx * 30, -118], [sx * 28, -96]], 7, '#8a4e28');
  box(g, -16, -138, 32, 12, '#a8603a', 4);
  g.restore();
}
// a chimney with puffing smoke on the roofs (you can stand on it)
export function chimney(g, x, y, t) {
  box(g, x, y - 96, 72, 96, '#d6c4a2', 5); fill(g, x + 3, y - 92, 10, 88, '#b4a282'); fill(g, x + 3, y - 50, 66, 4, '#b4a282'); box(g, x - 8, y - 110, 88, 18, C.terraD, 5);
  for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; g.save(); g.globalAlpha = 0.5 * (1 - p); oct(g, x + 36 + Math.sin(p * 6) * 16, y - 130 - p * 140, 16 + p * 26, '#e8e4dc', 0); g.restore(); }
}

// ---------- foes ----------
// guard goose: white with grey wing feathers, orange beak and feet; honk = beak open + sound squares.
// o: { x, y, s, t, facing, mode: 'walk'|'honk'|'run' }
const GO = { w: '#f6f4ee', wD: '#d4d0c8', wDD: '#a8a49c', beak: '#f2902a', beakD: '#c06414', foot: '#f2902a' };
export function gooseSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, mode = 'walk' } = o, sp = mode === 'run' ? 16 : 8, ph = t * sp, honk = mode === 'honk';
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 120);
  for (const [lx, k] of [[-10, 0], [12, Math.PI]]) { const a = Math.sin(ph + k) * 0.5; g.save(); g.translate(lx, -40); g.rotate(a); box(g, -5, 0, 10, 34, GO.foot, 3); box(g, -6, 30, 26, 10, GO.beakD, 3); fill(g, 4, 32, 4, 6, GO.beak); g.restore(); }
  // body: a tilted block with layered tail feathers and a folded wing
  T.poly(g, [[-70, -66], [-46, -96], [40, -96], [56, -74], [50, -40], [-40, -38], [-66, -48]]); T.ink(g, GO.w, 5);
  fill(g, -40, -52, 84, 10, GO.wD);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const fx = 0 + i * 12 - r * 6, fy = -88 + r * 14; T.poly(g, [[fx, fy], [fx + 10, fy], [fx + 5, fy + 8]]); T.ink(g, GO.wD, 0); }
  for (let i = 0; i < 5; i++) fill(g, -56 + i * 10, -62, 6, 4, GO.wDD);
  for (let i = 0; i < 3; i++) { T.poly(g, [[-66 - i * 6, -70 + i * 10], [-90 - i * 4, -86 + i * 12], [-82, -62 + i * 10]]); T.ink(g, i % 2 ? GO.wD : GO.w, 3); }
  const flap = mode === 'run' ? Math.sin(ph * 1.5) * 0.5 : 0;
  g.save(); g.translate(-30, -84); g.rotate(-0.1 - flap);
  for (let i = 0; i < 4; i++) { box(g, i * 14, 0, 46 - i * 6, 18 + i * 2, i % 2 ? GO.wD : '#e6e2da', 3); fill(g, i * 14 + 4, 12 + i * 2, 30 - i * 6, 3, GO.wDD); }
  g.restore();
  // neck and head; when honking the neck stretches forward
  const nx = honk ? 26 : 10, ny = honk ? -10 : 0;
  T.poly(g, [[22, -90], [42, -94], [52 + nx, -150 + ny], [32 + nx, -150 + ny]]); T.ink(g, GO.w, 5); fill(g, 26 + nx * 0.5, -130 + ny * 0.5, 8, 30, GO.wD);
  box(g, 26 + nx, -186 + ny, 46, 40, GO.w, 5); fill(g, 30 + nx, -182 + ny, 38, 6, '#ffffff'); fill(g, 30 + nx, -156 + ny, 38, 6, GO.wD);
  eye(g, 46 + nx, -176 + ny, 14, 14, '#2a5aa0', { angry: 1, lw: 3 }); fill(g, 40 + nx, -158 + ny, 12, 6, '#f4b0b0'); fill(g, 34 + nx, -140 + ny, 30, 4, GO.wD);
  const open = honk ? 12 + Math.abs(Math.sin(t * 20)) * 6 : 2;
  box(g, 70 + nx, -172 + ny, 34, 12, GO.beak, 4); fill(g, 74 + nx, -170 + ny, 6, 4, GO.beakD); box(g, 72 + nx, -160 + ny + open, 28, 8, GO.beakD, 3);
  if (honk) { fill(g, 74 + nx, -160 + ny, 22, open, '#8a2a2a'); for (let k = 0; k < 3; k++) { const p = (t * 2 + k / 3) % 1; g.save(); g.globalAlpha = 1 - p; box(g, 112 + nx + p * 80, -186 + ny - p * 20, 12 + p * 14, 12 + p * 14, null, 4); g.restore(); } }
  g.restore();
}
export function gooseFront(g, o) {
  const { x, y, s = 1, t = 0, mode = 'walk' } = o, honk = mode === 'honk';
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 110);
  for (const sx of [-1, 1]) { box(g, sx * 16 - 5, -40, 10, 34, GO.foot, 3); T.poly(g, [[sx * 16 - 16, -6], [sx * 16 + 16, -6], [sx * 16 + 20, 2], [sx * 16 - 20, 2]]); T.ink(g, GO.beakD, 3); }
  box(g, -54, -100, 108, 64, GO.w, 5); fill(g, -50, -54, 100, 12, GO.wD);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const fx = -40 + i * 18 + (r % 2) * 9, fy = -92 + r * 14; T.poly(g, [[fx, fy], [fx + 14, fy], [fx + 7, fy + 10]]); T.ink(g, GO.wD, 0); }
  for (const sx of [-1, 1]) { box(g, sx * 54 - (sx > 0 ? 0 : 20), -96, 20, 52, GO.wD, 4); for (let k = 0; k < 3; k++) fill(g, sx * 54 - (sx > 0 ? -3 : 17), -88 + k * 14, 14, 3, GO.wDD); }
  box(g, -14, -150, 28, 54, GO.w, 5);
  box(g, -30, -196, 60, 50, GO.w, 5); fill(g, -26, -192, 52, 6, '#ffffff');
  eye(g, -24, -182, 14, 14, '#2a5aa0', { angry: 1, lw: 3 }); eye(g, 10, -182, 14, 14, '#2a5aa0', { angry: 1, lw: 3 });
  box(g, -14, -164, 28, 16, GO.beak, 4); fill(g, -6, -160, 4, 4, GO.beakD); fill(g, 2, -160, 4, 4, GO.beakD);
  if (honk) { box(g, -12, -150, 24, 14, '#8a2a2a', 3); box(g, -12, -140, 24, 6, GO.beakD, 3); }
  g.restore();
}
// training dummy: a straw sack body on a pole, stitched seams, patches, rope belt, a bucket helmet, a wooden sword.
// It hops on its pole. o: { x, y, s, t, facing, swing 0..1, hop }
const DM = { sack: '#d8b878', sackD: '#b08a4e', sackL: '#f0d498', straw: '#f2d060', rope: '#c8a46a', patch: '#8aa0c0', bucket: '#9a9ca8', bucketD: '#6a6c78' };
export function dummySide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, swing = 0 } = o, hop = o.hop === undefined ? Math.abs(Math.sin(t * 6)) * 24 : o.hop;
  g.save(); g.translate(x, y); g.scale(s * facing, s); g.fillStyle = 'rgba(40,30,50,.25)'; g.fillRect(-50 + hop * 0.3, -6, 100 - hop * 0.6, 12);
  g.translate(0, -hop);
  box(g, -8, -70, 16, 70, '#8a5e32', 4); fill(g, -5, -66, 4, 62, '#b08a50'); box(g, -24, -10, 48, 12, '#6e4624', 4);
  // sack body with seams, a blue patch and straw poking out
  box(g, -44, -190, 88, 124, DM.sack, 6); fill(g, -40, -186, 16, 116, DM.sackD); fill(g, 14, -186, 12, 116, DM.sackL);
  for (let yy = -180; yy < -74; yy += 14) T.line(g, [[2, yy], [8, yy + 8]], 3, '#8a6a3a');
  box(g, 14, -150, 26, 24, DM.patch, 3); for (const [a, b] of [[16, -152], [36, -152], [16, -128], [36, -128]]) T.line(g, [[a, b], [a + 4, b + 4]], 2, INK);
  for (const [a, b, r] of [[-44, -100, -2.6], [44, -110, -0.4], [-30, -66, 2]]) { g.save(); g.translate(a, b); g.rotate(r); for (let k = 0; k < 3; k++) box(g, k * 6 - 6, 0, 4, 18, DM.straw, 2); g.restore(); }
  box(g, -46, -110, 92, 12, DM.rope, 4); for (let k = -40; k < 40; k += 12) T.line(g, [[k, -108], [k + 8, -100]], 3, '#8a6a3a');
  // head: a smaller sack with stitched eyes and a cross-stitch grin, a dented bucket helmet with a straw plume
  box(g, -34, -260, 68, 70, DM.sack, 5); fill(g, -30, -256, 12, 62, DM.sackD);
  eye(g, 4, -238, 16, 16, '#3a2a20', { angry: 1, lw: 3 }); T.line(g, [[0, -208], [30, -212]], 4, INK); for (let k = 0; k < 4; k++) T.line(g, [[4 + k * 7, -214], [8 + k * 7, -206]], 3, INK);
  box(g, -40, -286, 80, 34, DM.bucket, 5); fill(g, -36, -282, 12, 26, DM.bucketD); fill(g, 10, -282, 20, 6, '#d8dae2'); T.line(g, [[-14, -270], [-4, -262], [6, -270]], 3, DM.bucketD);
  for (let k = 0; k < 5; k++) box(g, -10 + k * 5, -316, 4, 32, DM.straw, 2);
  // arm with the wooden sword: swing 0 = up and back, 1 = down and forward
  const a = -2.4 + swing * 2.2;
  g.save(); g.translate(30, -170); g.rotate(a); box(g, -10, 0, 20, 56, DM.sack, 4); fill(g, -10, 18, 20, 5, DM.rope);
  g.translate(0, 56); g.rotate(-0.4); box(g, -12, -6, 24, 10, '#6e4624', 3); plank(g, -7, -90, 14, 86, '#c89a60', '#8a5e32', 3);
  g.restore();
  g.restore();
}
export function dummyFront(g, o) {
  const { x, y, s = 1, t = 0 } = o, hop = o.hop === undefined ? Math.abs(Math.sin(t * 6)) * 24 : o.hop;
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 90); g.translate(0, -hop);
  box(g, -8, -70, 16, 70, '#8a5e32', 4); box(g, -28, -10, 56, 12, '#6e4624', 4);
  box(g, -56, -190, 112, 124, DM.sack, 6); fill(g, -52, -186, 18, 116, DM.sackD); fill(g, 28, -186, 14, 116, DM.sackL);
  T.line(g, [[0, -186], [0, -72]], 3, '#8a6a3a'); for (let yy = -180; yy < -74; yy += 14) T.line(g, [[-4, yy], [4, yy + 6]], 3, '#8a6a3a');
  box(g, -44, -160, 26, 24, DM.patch, 3); box(g, -58, -110, 116, 12, DM.rope, 4);
  for (const sx of [-1, 1]) { box(g, sx * 56 - 10, -184, 20, 76, DM.sack, 4); fill(g, sx * 56 - 10, -150, 20, 5, DM.rope); }
  plank(g, 52, -276, 14, 94, '#c89a60', '#8a5e32', 3); box(g, 44, -184, 30, 10, '#6e4624', 3);
  box(g, -40, -262, 80, 72, DM.sack, 5);
  eye(g, -28, -240, 18, 16, '#3a2a20', { angry: 1, lw: 3 }); eye(g, 10, -240, 18, 16, '#3a2a20', { angry: 1, lw: 3 });
  T.line(g, [[-18, -208], [18, -208]], 4, INK); for (let k = 0; k < 5; k++) T.line(g, [[-16 + k * 8, -212], [-12 + k * 8, -204]], 3, INK);
  box(g, -46, -288, 92, 34, DM.bucket, 5); fill(g, -42, -284, 14, 26, DM.bucketD); fill(g, 14, -284, 20, 6, '#d8dae2');
  for (let k = 0; k < 5; k++) box(g, -10 + k * 5, -318, 4, 32, DM.straw, 2);
  g.restore();
}
// mini catapult: a small wooden siege toy that walks on its wheels and lobs melons; a face carved on the front beam.
// o: { x, y, s, t, facing, arm 0..1 (0 = cocked back, 1 = thrown) }
export function catapultSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, arm = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 200);
  for (const wx of [-60, 60]) { g.save(); g.translate(wx, -30); g.rotate(t * 2); oct(g, 0, 0, 30, '#8a5e32', 5); box(g, -3, -26, 6, 52, '#6e4624', 0); box(g, -26, -3, 52, 6, '#6e4624', 0); oct(g, 0, 0, 8, '#6a6e7a', 3); g.restore(); }
  plank(g, -96, -76, 192, 26, '#a8743e', '#6e4624', 5);
  for (const [a, b] of [[-70, -64], [70, -64]]) rivet(g, a, b);
  // A-frame and the cross bar the arm hits
  seg(g, [-40, -70], [0, -170], 18, '#9a6a3a', 5); seg(g, [40, -70], [0, -170], 18, '#9a6a3a', 5); box(g, -20, -184, 40, 20, '#7a4e28', 4);
  // rope coil at the pivot
  box(g, -64, -100, 40, 28, '#c8a46a', 4); for (let k = 0; k < 4; k++) fill(g, -60 + k * 9, -98, 3, 24, '#8a6a3a');
  // arm + bucket with a melon in it when cocked
  const a = -0.35 - arm * 1.5;
  g.save(); g.translate(-44, -86); g.rotate(a);
  plank(g, -10, -14, 160, 20, '#b07e46', '#6e4624', 4);
  T.poly(g, [[140, -40], [190, -40], [184, 0], [146, 0]]); T.ink(g, '#8a5e32', 4); fill(g, 146, -34, 38, 6, '#c08a50');
  if (arm < 0.4) melon(g, 165, -44, 0.7, 0);
  g.restore();
  // the face on the front beam
  eye(g, 40, -72, 16, 14, '#3a2a20', { angry: 1, lw: 3 }); eye(g, 64, -72, 16, 14, '#3a2a20', { angry: 1, lw: 3 }); box(g, 46, -56, 30, 6, INK, 0);
  g.restore();
}
export function catapultFront(g, o) {
  const { x, y, s = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 180);
  for (const sx of [-1, 1]) { box(g, sx * 84 - 10, -62, 20, 62, '#8a5e32', 5); fill(g, sx * 84 - 6, -58, 4, 54, '#c08a50'); }
  plank(g, -96, -84, 192, 34, '#a8743e', '#6e4624', 5);
  seg(g, [-60, -84], [-10, -190], 18, '#9a6a3a', 5); seg(g, [60, -84], [10, -190], 18, '#9a6a3a', 5); box(g, -50, -204, 100, 20, '#7a4e28', 4);
  plank(g, -12, -170, 24, 90, '#b07e46', '#6e4624', 4); T.poly(g, [[-30, -196], [30, -196], [24, -170], [-24, -170]]); T.ink(g, '#8a5e32', 4);
  melon(g, 0, -200, 0.7, 0);
  eye(g, -46, -78, 22, 18, '#3a2a20', { angry: 1, lw: 3 }); eye(g, 24, -78, 22, 18, '#3a2a20', { angry: 1, lw: 3 }); box(g, -20, -58, 40, 8, INK, 0);
  for (const [a, b] of [[-80, -70], [80, -70]]) rivet(g, a, b);
  g.restore();
}
// a melon: green stripes; splat 0..1 = it burst into a juicy puddle (slows Sava a moment, no harm shown)
export function melon(g, x, y, s = 1, splat = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (splat) {
    T.poly(g, [[-70 * splat, 0], [-50 * splat, -14], [50 * splat, -14], [70 * splat, 0]]); T.ink(g, '#e85a6a', 4);
    for (const [dx, r] of [[-40, -0.6], [36, 0.5]]) { g.save(); g.translate(dx * splat, -20 * splat); g.rotate(r); box(g, -20, -10, 40, 14, '#4a9a3a', 3); fill(g, -16, -2, 32, 4, '#f2f0c8'); g.restore(); }
    for (let k = 0; k < 4; k++) fill(g, -30 + k * 18, -10, 5, 7, INK);
    g.restore(); return;
  }
  oct(g, 0, 0, 34, '#4a9a3a', 5, 30);
  g.save(); oct(g, 0, 0, 34, null, 0, 30); g.clip(); for (const dx of [-22, -6, 10, 26]) fill(g, dx - 4, -34, 7, 68, '#2e6e2a'); fill(g, -30, -28, 18, 10, '#8ad06a'); g.restore();
  box(g, -3, -40, 6, 10, '#6e4624', 3);
  g.restore();
}
// stone lion cub from a fountain: travertine with cracks and moss, a square mane, painted eyes; spit = a water jet
// that pushes Sava back. o: { x, y, s, t, facing, mode: 'idle'|'spit' }
const LI = { st: '#e2d2b2', stD: '#bca886', stDD: '#94805e', stL: '#f6ead0', mane: '#d2bc92', moss: '#7a9a4a' };
export function lionSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, mode = 'idle' } = o, spit = mode === 'spit';
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 170);
  box(g, -86, -24, 172, 24, LI.stD, 5); fill(g, -82, -20, 164, 4, LI.stL); fill(g, -40, -24, 30, 6, LI.moss);
  for (const lx of [-56, 40]) { box(g, lx, -76, 30, 54, LI.stD, 5); box(g, lx - 2, -32, 38, 10, LI.st, 3); for (const k of [6, 16, 26]) fill(g, lx + k, -26, 3, 6, LI.stDD); }
  box(g, -76, -126, 128, 60, LI.st, 6); fill(g, -72, -122, 120, 8, LI.stL); fill(g, -72, -80, 120, 10, LI.stD);
  T.line(g, [[-40, -120], [-30, -100], [-36, -86]], 3, LI.stDD);
  // tail: blocks curling up with a tuft
  for (const [a, b] of [[-96, -118], [-110, -136], [-116, -156]]) box(g, a, b, 22, 22, LI.st, 4); box(g, -124, -184, 30, 30, LI.mane, 4);
  // mane: two rings of square tufts around the head
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.42, mx = 52 + Math.cos(a) * 66, my = -168 + Math.sin(a) * 66; box(g, mx - 24, my - 24, 48, 48, i % 2 ? LI.mane : LI.stD, 4); }
  box(g, 18, -214, 92, 90, LI.st, 6); fill(g, 22, -210, 84, 10, LI.stL); fill(g, 22, -140, 84, 12, LI.stD); fill(g, 22, -210, 14, 80, LI.stD);
  T.line(g, [[90, -212], [80, -190], [88, -176]], 3, LI.stDD); fill(g, 30, -214, 26, 8, LI.moss);
  eye(g, 64, -192, 20, 18, '#d8a020', { angry: spit ? 1 : 0.4, lw: 3 });
  box(g, 92, -170, 30, 26, LI.stL, 5); box(g, 104, -172, 16, 10, '#8a6a5a', 3);
  if (spit) {
    box(g, 96, -146, 26, 20, '#5a3a3a', 4);
    const L = 300 + Math.sin(t * 20) * 14;
    T.poly(g, [[120, -146], [120 + L, -156], [120 + L, -122], [120, -130]]); T.ink(g, C.water, 4); fill(g, 124, -142, L - 8, 6, C.waterL);
    for (let i = 0; i < 6; i++) { const p = (t * 3 + i / 6) % 1; fill(g, 130 + p * L, -150 + (i % 3) * 8, 16, 6, '#ffffff'); }
    for (let i = 0; i < 5; i++) { const p = (t * 2 + i / 5) % 1; g.save(); g.globalAlpha = 1 - p; box(g, 120 + L + p * 40, -150 + p * 60 - 30 * Math.sin(p * Math.PI), 12, 12, C.waterL, 2); g.restore(); }
  } else { box(g, 98, -146, 22, 12, LI.stDD, 3); fill(g, 104, -150, 8, 3, C.water); }
  g.restore();
}
export function lionFront(g, o) {
  const { x, y, s = 1, t = 0, mode = 'idle' } = o, spit = mode === 'spit';
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 160);
  box(g, -80, -24, 160, 24, LI.stD, 5); fill(g, -76, -20, 152, 4, LI.stL); fill(g, 20, -24, 34, 6, LI.moss);
  for (const sx of [-1, 1]) { box(g, sx * 34 - 16, -90, 32, 68, LI.stD, 5); box(g, sx * 34 - 20, -34, 40, 12, LI.st, 3); }
  box(g, -56, -120, 112, 40, LI.st, 5);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, mx = Math.cos(a) * 74, my = -186 + Math.sin(a) * 70; box(g, mx - 26, my - 26, 52, 52, i % 2 ? LI.mane : LI.stD, 4); }
  box(g, -56, -240, 112, 104, LI.st, 6); fill(g, -52, -236, 104, 10, LI.stL); fill(g, -52, -150, 104, 12, LI.stD);
  fill(g, -50, -240, 30, 8, LI.moss); T.line(g, [[30, -236], [20, -214], [30, -200]], 3, LI.stDD);
  eye(g, -40, -216, 22, 20, '#d8a020', { angry: spit ? 1 : 0.4, lw: 3 }); eye(g, 18, -216, 22, 20, '#d8a020', { angry: spit ? 1 : 0.4, lw: 3 });
  box(g, -22, -186, 44, 30, LI.stL, 5); box(g, -12, -186, 24, 12, '#8a6a5a', 3);
  if (spit) { oct(g, 0, -142, 18, '#5a3a3a', 4); oct(g, 0, -142, 30 + Math.sin(t * 20) * 4, null, 0); glow(g, 0, -142, 70, C.waterL, 0.5); oct(g, 0, -142, 22, C.water, 4); fill(g, -8, -150, 8, 8, '#ffffff'); }
  else box(g, -14, -148, 28, 12, LI.stDD, 3);
  g.restore();
}

// ---------- 10-11 boss: the Bronze Colossus in the arena ----------
// inside the arena: three tiers of arches full of spectators, the sunshade ropes, a marble podium wall
export function arenaBg(g, t, GY) {
  romeSky(g, t, GY);
  const top = GY - 660;
  g.fillStyle = '#cbbc9c'; g.fillRect(0, top, 1920, GY - top);
  for (let r = 0; r < 3; r++) {
    const ry = top + r * 170;
    g.fillStyle = '#b8a888'; g.fillRect(0, ry + 150, 1920, 20);
    for (let x = 10; x < 1920; x += 150) { T.poly(g, archPts(x, ry + 20, 110, 130)); g.fillStyle = '#8a7a60'; g.fill(); g.save(); T.poly(g, archPts(x, ry + 20, 110, 130)); g.clip(); crowd(g, t + r, ry + 70, 2, 46, x - 10, x + 110); g.restore(); }
    for (let x = 0; x < 1920; x += 150) { g.fillStyle = '#d8caa8'; g.fillRect(x - 8, ry + 10, 16, 150); }
  }
  // sunshade ropes radiating up out of the frame, a striped awning edge flapping
  for (let i = 0; i < 9; i++) T.line(g, [[i * 240, top], [960 + (i - 4) * 80, top - 400]], 4, 'rgba(120,100,70,.5)');
  for (let i = 0; i < 24; i++) { const ax = i * 80, f = Math.sin(t * 3 + i) * 5; g.fillStyle = i % 2 ? '#c85a4a' : '#eae0c8'; T.poly(g, [[ax, top - 40], [ax + 80, top - 40], [ax + 80, top + 10 + f], [ax, top + 14 + f]]); g.fill(); }
  // podium: a marble wall with a red band around the sand
  g.fillStyle = '#e8e2d6'; g.fillRect(0, GY - 150, 1920, 150); g.fillStyle = '#b83a30'; g.fillRect(0, GY - 150, 1920, 18); g.fillStyle = '#c8c0b2'; g.fillRect(0, GY - 30, 1920, 30);
  for (let x = 60; x < 1920; x += 240) { g.fillStyle = '#d8b060'; g.fillRect(x, GY - 120, 60, 60); g.fillStyle = '#e8e2d6'; g.fillRect(x + 10, GY - 110, 40, 40); }
  dimBg(g, 'rgba(70,80,110,.30)');
}
// arena floor: raked sand; a trapdoor hatch in it. state: 'closed' | 'open' (a dark pit) | 'lift' (a crate platform risen k rows)
export function arenaTile(g, kind, x, y, t = 0, k = 0) {
  g.save(); g.translate(x, y);
  const S = 96;
  const sand = () => { box(g, 0, 0, S, S, '#e8cc92', 5); fill(g, 3, 3, 8, S - 6, '#caa86e'); for (const yy of [30, 62]) fill(g, 3, yy, S - 6, 5, '#d2b27a'); for (const [a, b] of [[24, 44], [60, 18], [70, 76], [36, 84]]) box(g, a, b, 8, 6, '#f6e2b4', 0); };
  if (kind === 'sandTop') { sand(); box(g, 0, 0, S, 16, '#f2dcaa', 5); for (let i = 0; i < 5; i++) fill(g, 8 + i * 18, 6, 10, 3, '#d2b27a'); }
  else if (kind === 'sand') sand();
  else if (kind === 'hatch' || kind === 'hatchOpen') {
    sand();
    if (kind === 'hatch') { box(g, 6, 0, S - 12, 22, '#8a5e32', 5); for (let i = 1; i < 4; i++) fill(g, 6 + i * 21, 3, 4, 16, '#5e3e20'); for (const rx of [18, 78]) rivet(g, rx, 11); box(g, 40, 6, 16, 10, '#6a6e7a', 3); }
    else { box(g, 6, 0, S - 12, 60, '#1e1418', 5); fill(g, 10, 4, S - 20, 10, '#3a2a28'); for (const sx of [0, 1]) { g.save(); g.translate(sx ? S - 8 : 8, 0); g.rotate(sx ? 0.5 : -0.5); plank(g, sx ? -10 : -32, -60, 42, 60, '#8a5e32', '#5e3e20', 4); g.restore(); } }
  } else if (kind === 'lift') {
    // a lift: a wooden crate tower that came up through the hatch, k rows tall; Sava stands on top
    const H = k * S;
    box(g, 6, 0, S - 12, 22, '#1e1418', 5);
    for (let yy = -H; yy < 0; yy += S) { plank(g, 6, yy, S - 12, S, '#b07e46', '#6e4624', 5); T.line(g, [[10, yy + 6], [S - 10, yy + S - 6]], 8, '#8a5e32'); T.line(g, [[10, yy + 6], [S - 10, yy + S - 6]], 4, '#c08a50'); }
    box(g, 0, -H - 14, S, 18, '#7a4e28', 5); for (const rx of [14, 82]) rivet(g, rx, -H - 5);
  }
  g.restore();
}
// warning before a hatch opens: the planks shake and dust puffs come up
export function hatchWarn(g, x, y, t) { for (let i = 0; i < 3; i++) { const p = (t * 2 + i / 3) % 1; g.save(); g.globalAlpha = 0.6 * (1 - p); oct(g, x + 20 + i * 28, y - 10 - p * 50, 10 + p * 14, '#f2dcaa', 0); g.restore(); } }
// a bronze disc the boss throws: it rolls along the floor (jump over it)
export function disc(g, x, y, r = 44, t = 0) {
  g.save(); g.translate(x, y - r); g.rotate(t * 6);
  oct(g, 0, 0, r, '#c08a3a', 6); oct(g, 0, 0, r * 0.7, null, 3); oct(g, 0, 0, r * 0.32, '#f2c870', 4);
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); box(g, -4, r * 0.38, 8, r * 0.26, '#8a5a1e', 0); g.restore(); }
  box(g, -r * 0.5, -r * 0.6, r * 0.3, r * 0.16, '#fff0c0', 0);
  g.restore();
}
export function stompWave(g, x, y, k) {
  for (const sx of [-1, 1]) { const d = 60 + k * 420; g.save(); g.globalAlpha = 1 - k; T.poly(g, [[x + sx * d, y], [x + sx * (d + 40), y], [x + sx * (d + 20), y - 50 * (1 - k * 0.6)]]); T.ink(g, '#f2dcaa', 4); g.restore(); }
}
export function fallShadow(g, x, y, k = 1) { g.save(); g.globalAlpha = 0.35 + 0.4 * k; g.fillStyle = '#3a2a20'; g.fillRect(x - 50 * k - 10, y - 10, 100 * k + 20, 20); g.restore(); }
export function heart(g, x, y, s = 1, col = '#ff4a6a') { g.save(); g.translate(x, y); g.scale(s, s); T.poly(g, [[0, 18], [-26, -6], [-26, -18], [-16, -26], [-6, -26], [0, -18], [6, -26], [16, -26], [26, -18], [26, -6]]); T.ink(g, col, 4); fill(g, -18, -18, 8, 8, '#ffffff'); g.restore(); }

// Bronze Colossus: a giant bronze gladiator statue come alive. Polished bronze in three tones, green patina spots, rivets,
// cracks; a grille helmet with amber eyes glowing behind it and a blue crest gem (the weak spot: reachable only when he sinks
// into a hatch). o: { x, y, s, t, pose: 'idle'|'throw'|'stomp'|'stuck', hit, hp }
const BZ = { b: '#c48a3a', d: '#8a5a1e', dd: '#5e3a12', l: '#f2c870', w: '#fff2c8', pat: '#5ab0a0', patD: '#3a8a80', eye: '#ffb020', gem: '#40b8f0' };
function patina(g, spots) { for (const [a, b, w, h] of spots) { box(g, a, b, w, h, BZ.pat, 0); fill(g, a + 2, b + h - 4, w - 4, 4, BZ.patD); } }
function crack(g, pts) { T.line(g, pts, 4, BZ.dd); }
function bronzeBlock(g, x, y, w, h, lw = 6) { box(g, x, y, w, h, BZ.b, lw); fill(g, x + 3, y + 3, Math.min(18, w * 0.2), h - 6, BZ.d); fill(g, x + w - Math.min(16, w * 0.18) - 3, y + 3, Math.min(10, w * 0.12), h - 6, BZ.l); }
export function colossusFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'idle', hp = 3 } = o, stuck = pose === 'stuck', breathe = Math.sin(t * 2) * 4;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (!stuck) { shadow(g, 360);
    for (const sx of [-1, 1]) {
      const up = pose === 'stomp' && sx > 0 ? 80 : 0;
      bronzeBlock(g, sx * 70 - 34, -230 - up, 68, 220);
      box(g, sx * 70 - 40, -150 - up, 80, 110, BZ.l, 5); for (let k = 0; k < 4; k++) fill(g, sx * 70 - 36, -140 - up + k * 24, 72, 5, BZ.d); // greave
      box(g, sx * 70 - 46, -24 - up, 92, 24, BZ.dd, 5); for (const k of [-30, -10, 10, 30]) fill(g, sx * 70 + k - 3, -22 - up, 6, 20, BZ.d);
    }
    // bronze strip skirt
    for (let i = 0; i < 9; i++) { box(g, -110 + i * 24, -290, 22, 76, i % 2 ? BZ.b : BZ.d, 4); fill(g, -106 + i * 24, -226, 14, 6, BZ.l); }
  }
  const by = stuck ? 330 : 0;
  if (stuck) { g.save(); g.beginPath(); g.rect(-400, -1200, 800, 1170); g.clip(); }
  g.translate(0, by);
  // muscle cuirass: pecs and abs as stepped blocks, a belt with big studs
  bronzeBlock(g, -130, -520, 260, 240); fill(g, -126, -516, 252, 12, BZ.w);
  for (const sx of [-1, 1]) { box(g, sx * 56 - 50, -500, 100, 70, BZ.b, 5); fill(g, sx * 56 - 46, -496, 92, 10, BZ.l); }
  for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) box(g, sx * 32 - 28, -418 + r * 40, 56, 34, BZ.b, 4);
  box(g, -134, -304, 268, 30, BZ.dd, 5); for (let k = -110; k < 120; k += 40) { oct(g, k, -289, 10, BZ.l, 3); }
  patina(g, [[-110, -470, 30, 22], [80, -380, 26, 30], [-60, -330, 40, 16]]); crack(g, [[40, -510], [56, -480], [44, -456], [62, -430]]);
  for (const [rx, ry] of [[-116, -506], [116, -506], [-116, -300], [116, -300]]) rivet(g, rx, ry, BZ.w);
  // shield arm (left of screen) and disc arm (right)
  const throwing = pose === 'throw';
  box(g, -196, -530, 80, 60, BZ.d, 5); fill(g, -192, -526, 72, 10, BZ.l); // shoulder plate
  bronzeBlock(g, -184, -470, 54, 170);
  g.save(); g.translate(-170, -330);
  oct(g, 0, 0, 120, BZ.b, 7); oct(g, 0, 0, 92, null, 4); oct(g, 0, 0, 60, BZ.l, 5); oct(g, 0, 0, 26, BZ.d, 4);
  fill(g, -70, -90, 40, 14, BZ.w); patina(g, [[40, 30, 34, 26], [-90, 20, 22, 30]]); crack(g, [[60, -80], [40, -50], [52, -30]]);
  g.restore();
  box(g, 116, -530, 80, 60, BZ.d, 5); fill(g, 120, -526, 72, 10, BZ.l);
  g.save(); g.translate(150, -480); g.rotate(throwing ? -2.6 : 0.1);
  bronzeBlock(g, -27, 0, 54, 180); box(g, -32, 60, 64, 24, BZ.dd, 4); disc(g, 0, 250, 60, throwing ? t : 0);
  g.restore();
  // head: grille helmet, glowing eyes behind the bars, a fan crest with the blue gem
  const hy = -520 + breathe;
  bronzeBlock(g, -90, hy - 190, 180, 190); fill(g, -86, hy - 186, 172, 14, BZ.w);
  box(g, -70, hy - 150, 140, 100, BZ.dd, 5);
  for (const ex of [-46, 18]) { glow(g, ex + 14, hy - 104, 60, BZ.eye, 0.7); box(g, ex, hy - 118, 28, 26, BZ.eye, 3); fill(g, ex + 6, hy - 114, 10, 8, '#fff8d0'); }
  for (let k = -60; k <= 60; k += 20) box(g, k - 4, hy - 150, 8, 100, BZ.b, 3);
  for (const yy of [-136, -96]) box(g, -70, hy + yy, 140, 8, BZ.b, 3);
  T.poly(g, [[-74, hy - 162], [-6, hy - 140], [-6, hy - 126], [-74, hy - 148]]); T.ink(g, BZ.dd, 4); T.poly(g, [[74, hy - 162], [6, hy - 140], [6, hy - 126], [74, hy - 148]]); T.ink(g, BZ.dd, 4);
  box(g, -110, hy - 60, 220, 26, BZ.d, 5); // brim
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.28; seg(g, [0, hy - 190], [Math.cos(a) * 170, hy - 190 + Math.sin(a) * 150], 26, i % 2 ? BZ.b : BZ.d, 4); }
  const gemK = stuck ? 1 : 0.4; glow(g, 0, hy - 210, 90 * gemK, BZ.gem, 0.8 * gemK);
  T.poly(g, [[0, hy - 250], [26, hy - 216], [0, hy - 182], [-26, hy - 216]]); T.ink(g, BZ.gem, 5); fill(g, -8, hy - 230, 8, 10, '#ffffff');
  patina(g, [[-80, hy - 180, 24, 18], [50, hy - 40, 30, 14]]);
  g.translate(0, -by);
  if (stuck) g.restore();
  if (stuck) {
    // stuck to the waist in a hatch: splintered planks around him and dizzy stars
    box(g, -220, -30, 440, 30, '#1e1418', 5);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { g.save(); g.translate(sx * (150 + k * 30), -20); g.rotate(sx * (0.4 + k * 0.3)); plank(g, -10, -70, 20, 70, '#8a5e32', '#5e3e20', 3); g.restore(); }
    for (let i = 0; i < 4; i++) { const a = t * 3 + i * Math.PI / 2; T.poly(g, [[Math.cos(a) * 140, hy + by - 300 + Math.sin(a) * 30 - 14], [Math.cos(a) * 140 + 10, hy + by - 300 + Math.sin(a) * 30], [Math.cos(a) * 140, hy + by - 300 + Math.sin(a) * 30 + 14], [Math.cos(a) * 140 - 10, hy + by - 300 + Math.sin(a) * 30]]); T.ink(g, '#fff070', 3); }
  }
  if (o.hit) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; g.fillStyle = '#ffffff'; g.fillRect(-260, -800, 520, 820); g.restore(); }
  g.restore();
  if (o.showHp) for (let i = 0; i < 3; i++) heart(g, x - 70 + i * 70, y - (stuck ? 560 : 820) * s, 0.9, i < hp ? '#ff4a6a' : '#6a5a60');
}
export function colossusSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'idle' } = o, step = pose === 'walk' ? Math.sin(t * 3) : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 300);
  for (const [lx, a, dark] of [[-30, -step * 0.3, 1], [30, step * 0.3, 0]]) {
    g.save(); g.translate(lx, -290); g.rotate(a);
    box(g, -34, 0, 68, 270, dark ? BZ.d : BZ.b, 6); box(g, -26, 140, 64, 110, BZ.l, 5); for (let k = 0; k < 4; k++) fill(g, -22, 150 + k * 24, 56, 5, BZ.d);
    box(g, -40, 256, 104, 24, BZ.dd, 5); g.restore();
  }
  for (let i = 0; i < 6; i++) { box(g, -70 + i * 24, -290, 22, 76, i % 2 ? BZ.b : BZ.d, 4); fill(g, -66 + i * 24, -226, 14, 6, BZ.l); }
  bronzeBlock(g, -90, -520, 180, 240); fill(g, -86, -516, 172, 12, BZ.w);
  box(g, 40, -500, 60, 80, BZ.b, 5); fill(g, 44, -496, 52, 10, BZ.l); for (let r = 0; r < 3; r++) box(g, 50, -410 + r * 40, 44, 34, BZ.b, 4);
  box(g, -94, -304, 188, 30, BZ.dd, 5); patina(g, [[-60, -460, 30, 24], [0, -360, 26, 30]]); crack(g, [[-20, -510], [-6, -480], [-18, -450]]);
  // round shield on the far side shows as a thick edge behind him
  box(g, -150, -480, 40, 260, BZ.d, 6); fill(g, -146, -476, 10, 252, BZ.l);
  // head in profile
  const hy = -520;
  bronzeBlock(g, -70, hy - 190, 160, 190); box(g, 40, hy - 150, 60, 100, BZ.dd, 5);
  for (let k = 50; k <= 90; k += 20) box(g, k - 4, hy - 150, 8, 100, BZ.b, 3);
  glow(g, 72, hy - 104, 50, BZ.eye, 0.7); box(g, 60, hy - 118, 28, 26, BZ.eye, 3); fill(g, 66, hy - 114, 10, 8, '#fff8d0');
  box(g, -90, hy - 60, 210, 26, BZ.d, 5); box(g, -96, hy - 120, 40, 90, BZ.d, 5);
  for (let i = 0; i < 6; i++) { const a = -Math.PI + 0.3 + i * 0.36; seg(g, [0, hy - 190], [Math.cos(a) * 160, hy - 190 + Math.sin(a) * 140], 26, i % 2 ? BZ.b : BZ.d, 4); }
  glow(g, 0, hy - 210, 40, BZ.gem, 0.4); T.poly(g, [[0, hy - 250], [22, hy - 216], [0, hy - 182], [-22, hy - 216]]); T.ink(g, BZ.gem, 5);
  // disc arm in front
  g.save(); g.translate(20, -480); g.rotate(pose === 'throw' ? -2.4 : 0.15 - step * 0.2); bronzeBlock(g, -27, 0, 54, 180); disc(g, 0, 250, 60, 0); g.restore();
  g.restore();
}
