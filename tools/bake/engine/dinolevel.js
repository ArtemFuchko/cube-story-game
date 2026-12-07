// World 10 «Динозаври» (levels 46-50): background layers, tiles, geysers, foes, the diplodocus and the boss T-Rex King.
// Same build as spacelevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
export const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
export const bev = (g, x, y, w, h, c, col, lw = 6) => { T.poly(g, bevPts(x, y, w, h, c)); T.ink(g, col, lw); };
export function shaded(g, pts, base, bands, lw = 6) {
  T.poly(g, pts); T.ink(g, base, lw);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
export function oct(g, x, y, r, fillc, lw = 6, ry = r) { const k = 0.41; T.poly(g, [[x - r * k, y - ry], [x + r * k, y - ry], [x + r, y - ry * k], [x + r, y + ry * k], [x + r * k, y + ry], [x - r * k, y + ry], [x - r, y + ry * k], [x - r, y - ry * k]]); T.ink(g, fillc, lw); }

// ---------- palette: warm sandstone canyon, hot-spring terraces, fern greens ----------
export const C = {
  sand: '#d89a52', sandL: '#f2c47e', sandD: '#b4753c', sandDD: '#8e5630',
  red: '#b85a3a', redD: '#8a3e2c',
  terr: '#e6e0cc', terrD: '#bdb49a', water: '#5ad0d8', waterL: '#b8f4f0', waterD: '#2a96a8',
  bone: '#f2ead2', boneD: '#c8bc98',
  fern: '#6aa83e', fernL: '#94cc5a', fernD: '#3e7a2a',
  bark: '#8a6440', barkD: '#64462c',
  steam: '#f6f2ea' };

// ---------- background layers ----------
// a warm dusty haze over every far layer: platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(96,58,40,.30)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
export function dinoSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#e89a6a', '#efb27a', '#f2c88e', '#f0d4a0']); g.fillRect(0, 0, 1920, h);
  // big low sun: an octagon with a soft halo
  glow(g, 1460, 260, 260, '#fff0b0', 0.45); oct(g, 1460, 260, 92, '#ffe6a0', 0);
  // stacked square cumulus: a light top, a warm shadow underneath; they drift slowly
  for (const [x0, y, w] of [[160, 170, 420], [820, 110, 300], [1560, 240, 380], [1180, 330, 220]]) {
    const x = ((x0 + t * 14) % 2400) - 240;
    g.save(); g.globalAlpha = 0.8;
    bev(g, x, y, w, 60, 18, '#f4cfa8', 0); bev(g, x + w * 0.12, y - 44, w * 0.46, 60, 16, '#fbe2c4', 0); bev(g, x + w * 0.45, y - 70, w * 0.36, 80, 18, '#fde8cc', 0);
    fill(g, x + 18, y + 42, w - 36, 14, '#e2a888'); fill(g, x + w * 0.2, y - 40, w * 0.2, 8, '#fff4e4');
    g.restore();
  }
  // pterodactyl silhouettes far away: a few flapping Vs
  for (const [x0, y0, k] of [[300, 330, 0], [420, 290, 1.7], [1150, 380, 3.1], [1260, 350, 4.2]]) {
    const x = ((x0 + t * 40) % 2100) - 90, y = y0 + Math.sin(t * 1.5 + k) * 12, f = Math.sin(t * 6 + k) * 10;
    T.line(g, [[x - 40, y - f], [x - 10, y + 4], [x, y], [x + 10, y + 4], [x + 40, y - f]], 7, 'rgba(110,60,50,.6)'); T.line(g, [[x + 4, y + 2], [x + 22, y + 6]], 5, 'rgba(110,60,50,.6)');
  }
}
// a long-neck silhouette for the far herd; walk phase moves the legs, the neck bobs a little
function farDiplo(g, dx, dy, k, t, col) {
  const step = Math.sin(t * 2 + k) * 6, bob = Math.sin(t * 1.2 + k) * 6;
  g.fillStyle = col;
  T.poly(g, [[dx - 90 * k, dy], [dx + 90 * k, dy], [dx + 110 * k, dy - 40 * k], [dx + 60 * k, dy - 70 * k], [dx - 60 * k, dy - 70 * k], [dx - 160 * k, dy - 40 * k], [dx - 240 * k, dy - 30 * k], [dx - 110 * k, dy - 30 * k]]); g.fill();
  T.poly(g, [[dx + 50 * k, dy - 60 * k], [dx + 130 * k, dy - (170 + bob) * k], [dx + 170 * k, dy - (180 + bob) * k], [dx + 175 * k, dy - (160 + bob) * k], [dx + 145 * k, dy - (150 + bob) * k], [dx + 80 * k, dy - 50 * k]]); g.fill();
  for (const [a, sg] of [[-70, 1], [-30, -1], [40, 1], [80, -1]]) g.fillRect(dx + (a + sg * step - 10) * k, dy - 4 * k, 22 * k, 54 * k);
}
// a far geyser plume: rises, holds, falls back on its own cycle
function farPlume(g, x, base, t, seed, hmax) {
  const p = (t * 0.22 + seed) % 1, k = p < 0.15 ? p / 0.15 : p < 0.45 ? 1 : p < 0.6 ? 1 - (p - 0.45) / 0.15 : 0;
  if (k > 0) { const h = hmax * k; g.save(); g.globalAlpha = 0.75; T.poly(g, [[x - 10, base - h], [x + 10, base - h], [x + 16, base], [x - 16, base]]); T.ink(g, '#d6f2f2', 0); bev(g, x - 28, base - h - 22, 56, 26, 8, '#ffffff', 0); g.restore(); }
  for (let i = 0; i < 3; i++) { const q = (t * 0.3 + i / 3 + seed) % 1; g.save(); g.globalAlpha = 0.35 * (1 - q); oct(g, x + Math.sin(q * 5 + seed * 9) * 24, base - 30 - q * (hmax * 0.6 + 120), 24 + q * 40, '#f6f2ea', 0); g.restore(); }
}
// a low cycad / fern-bush clump: a short trunk with a fan of stepped fronds, used in hazy rows and in front
function cycad(g, x, gy, s, col, colL, colD, t, seed) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  const sw = Math.sin(t * 1.4 + seed) * 0.05;
  box(g, -18, -60, 36, 60, colD, 0); for (let y = -54; y < -6; y += 16) fill(g, -18, y, 36, 5, col);
  for (const [a, len] of [[-2.7, 120], [-2.25, 140], [-1.8, 120], [-1.35, 120], [-0.9, 140], [-0.45, 120]]) {
    g.save(); g.translate(0, -60); g.rotate(a + Math.PI / 2 + sw);
    T.poly(g, [[-8, 0], [8, 0], [5, -len], [-5, -len]]); T.ink(g, colD, 0);
    for (let k = 14; k < len - 6; k += 16) { T.poly(g, [[-5, -k], [-26, -k - 12], [-22, -k - 20], [-4, -k - 10]]); T.ink(g, k % 32 ? col : colL, 0); T.poly(g, [[5, -k], [26, -k - 12], [22, -k - 20], [4, -k - 10]]); T.ink(g, k % 32 ? colL : col, 0); }
    g.restore();
  }
  g.restore();
}
// meganeura: a big square-winged dragonfly zipping over the valley (moves, but stays small and dim)
function dragonfly(g, x, y, t, seed) {
  const f = Math.sin(t * 40 + seed) > 0 ? 1 : 0.4;
  g.save(); g.globalAlpha = 0.75;
  for (const s of [-1, 1]) { T.poly(g, [[x - 4, y], [x - 30, y + s * 22 * f], [x - 18, y + s * 26 * f], [x + 4, y]]); T.ink(g, 'rgba(220,250,255,.7)', 2); T.poly(g, [[x + 2, y], [x - 16, y + s * 18 * f], [x - 4, y + s * 20 * f], [x + 10, y]]); T.ink(g, 'rgba(220,250,255,.7)', 2); }
  box(g, x - 46, y - 3, 56, 6, '#3a8a9a', 2); box(g, x + 6, y - 7, 14, 14, '#2a6a7a', 2);
  g.restore();
}
// far: flat-topped sandstone mesas in two rows with strata, erupting plumes between them, a long-neck herd walking
export function dinoFar(g, t, base = 760) {
  const r0 = rnd(5); let x0 = -40;
  while (x0 < 1960) { const w = 260 + r0() * 300, hh = 260 + r0() * 120, top = base - 300 - hh * 0.4; T.poly(g, [[x0, base], [x0 + 30, top + 20], [x0 + 60, top], [x0 + w - 60, top], [x0 + w - 30, top + 20], [x0 + w, base]]); T.ink(g, '#d49a7a', 0); for (let k = 1; k < 5; k++) fill(g, x0 + 34, top + k * 30, w - 68, 6, '#c88c6e'); x0 += w + 120 + r0() * 160; }
  const rows = [[base - 300, '#c88a68', '#b47a5c', 17], [base - 170, '#bc7a58', '#a66a4c', 41]];
  for (const [y, c, l, seed] of rows) {
    const r = rnd(seed); let x = -60;
    while (x < 1960) {
      const w = 180 + r() * 260, hh = 60 + r() * 160, top = y - hh;
      if (r() < 0.75) { T.poly(g, [[x, base + 200], [x + 20, top + 20], [x + 40, top], [x + w - 40, top], [x + w - 20, top + 20], [x + w, base + 200]]); T.ink(g, c, 0); for (let k = 1; k < 4; k++) fill(g, x + 24, top + k * 34, w - 48, 8, l); fill(g, x + 40, top, w - 80, 6, '#d8a080'); }
      x += w + r() * 80;
    }
  }
  for (const [px, sd, hm] of [[380, 0.25, 300], [1080, 0.62, 360], [1700, 0.95, 280]]) farPlume(g, px, base - 170, t, sd, hm);
  // the herd: a big one and two calves, walking slowly to the right
  const hx = ((t * 18 + 1500) % 2600) - 400;
  farDiplo(g, hx, base - 205, 1.1, t, 'rgba(112,64,50,.7)'); farDiplo(g, hx - 290, base - 205, 0.65, t + 1, 'rgba(112,64,50,.65)'); farDiplo(g, hx - 440, base - 205, 0.55, t + 2, 'rgba(112,64,50,.65)');
  // hazy band of cycad crowns at the foot of the mesas
  const r = rnd(29);
  for (let x = -40; x < 2000; x += 110 + r() * 80) cycad(g, x, base - 60, 0.8 + r() * 0.4, '#7a8a52', '#8a9a60', '#6a7646', t, x);
  fill(g, 0, base - 60, 1920, 400, '#7a7a4e');
  g.fillStyle = 'rgba(240,200,160,.25)'; g.fillRect(0, base - 320, 1920, 300);
}
// tree fern: a chunky trunk with diamond bark and a crown of square fronds that sway
function treeFern(g, x, gy, h, t, seed) {
  const sw = Math.sin(t * 1.3 + seed) * 0.05;
  box(g, x - 22, gy - h, 44, h, C.bark, 5); fill(g, x - 19, gy - h + 3, 10, h - 6, C.barkD);
  for (let y = gy - h + 20; y < gy - 10; y += 34) { T.poly(g, [[x, y - 12], [x + 12, y], [x, y + 12], [x - 12, y]]); T.ink(g, C.barkD, 0); }
  g.save(); g.translate(x, gy - h); g.rotate(sw);
  for (const [a, len] of [[-2.6, 170], [-2.1, 190], [-1.57, 140], [-1.0, 190], [-0.5, 170]]) {
    g.save(); g.rotate(a + Math.PI / 2);
    shaded(g, [[-14, 0], [14, 0], [10, -len], [-10, -len]], C.fernD, [[-14, -len, 10, len, '#2e5e22']], 4);
    for (let k = 24; k < len - 10; k += 26) { T.poly(g, [[-10, -k], [-42, -k - 18], [-36, -k - 30], [-8, -k - 16]]); T.ink(g, C.fernD, 3); T.poly(g, [[10, -k], [42, -k - 18], [36, -k - 30], [8, -k - 16]]); T.ink(g, C.fernD, 3); }
    g.restore();
  }
  g.restore();
}
// a hot spring far in the valley: a small terrace mound with a puffing steam column
function farSpring(g, x, gy, t, seed) {
  T.poly(g, [[x - 120, gy], [x - 90, gy - 40], [x - 50, gy - 60], [x + 50, gy - 60], [x + 90, gy - 40], [x + 120, gy]]); T.ink(g, '#d8cbb0', 0);
  fill(g, x - 50, gy - 60, 100, 10, '#9ad8d8');
  for (let k = 0; k < 4; k++) { const p = (t * 0.4 + k / 4 + seed) % 1, r = 26 + p * 60; g.save(); g.globalAlpha = 0.5 * (1 - p); oct(g, x + Math.sin(p * 6 + seed) * 20, gy - 70 - p * 300, r, C.steam, 0); g.restore(); }
}
export function dinoMid(g, t, groundY) {
  dinoFar(g, t, groundY);
  farSpring(g, 620, groundY - 30, t, 0.2); farSpring(g, 1640, groundY - 50, t, 0.7);
  treeFern(g, 220, groundY, 300, t, 1); treeFern(g, 1080, groundY, 360, t, 2); treeFern(g, 1820, groundY, 280, t, 3);
  // a big ribcage half buried in the sand: a reminder that fossils are everywhere here
  const r = rnd(73);
  for (let x = 40; x < 1960; x += 260 + r() * 200) cycad(g, x, groundY + 4, 0.55 + r() * 0.3, '#5a9a3a', '#7ab84e', '#3e6e2a', t, x + 3);
  dragonfly(g, ((t * 160) % 2200) - 140, groundY - 260 + Math.sin(t * 3) * 30, t, 1); dragonfly(g, 1900 - ((t * 120 + 700) % 2200), groundY - 420 + Math.sin(t * 2.4) * 40, t, 2);
  for (let k = 0; k < 5; k++) { const x = 1300 + k * 46, hh = 150 - Math.abs(k - 2) * 26; T.line(g, [[x, groundY], [x + 10, groundY - hh], [x + 40, groundY - hh - 14]], 16, '#e4d6b4'); }
  T.line(g, [[1290, groundY - 150], [1540, groundY - 120]], 18, '#e4d6b4');
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
// sandstone has red strata and pebbles; the top crust carries short horsetail sprouts (segmented green sticks)
function horsetail(g, x, y, h, t) {
  const sw = Math.sin(t * 2 + x) * 2;
  T.line(g, [[x, y], [x + sw, y - h]], 7, C.fern);
  for (let k = 8; k < h; k += 9) T.line(g, [[x - 4 + sw * k / h, y - k], [x + 4 + sw * k / h, y - k]], 3, C.fernD);
  box(g, x - 4 + sw, y - h - 10, 8, 12, C.fernL, 3);
}
function vertebra(g, x, y, s = 1) {
  box(g, x - 14 * s, y - 9 * s, 28 * s, 18 * s, C.bone, 3); box(g, x - 5 * s, y - 20 * s, 10 * s, 12 * s, C.bone, 3); fill(g, x - 10 * s, y - 2 * s, 20 * s, 4 * s, C.boneD);
}
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const sandstone = () => {
    box(g, 0, 0, S, S, C.sand, lw); fill(g, 3, 3, 8, S - 6, C.sandD);
    fill(g, 3, 34, S - 6, 8, C.red); fill(g, 3, 70, S - 6, 6, C.sandD);
    for (const [a, b, w] of [[22, 52, 10], [60, 56, 14], [40, 84, 8], [74, 20, 10]]) box(g, a, b, w, w * 0.7, C.sandL, 2);
  };
  const terrace = () => {
    box(g, 0, 0, S, S, C.terr, lw); fill(g, 3, 3, 8, S - 6, C.terrD);
    for (const yy of [30, 62]) { fill(g, 3, yy, S - 6, 6, C.terrD); fill(g, 16, yy + 6, 20, 5, '#d4ccb2'); fill(g, 56, yy + 6, 26, 5, '#d4ccb2'); }
  };
  if (kind === 'sandTop') {
    sandstone(); box(g, 0, 0, S, 22, C.sandL, lw); fill(g, 3, 3, S - 6, 5, '#ffe0a8');
    for (const [a, w] of [[6, 16], [44, 12], [72, 18]]) fill(g, a, 22, w, 6, C.sandD);
    horsetail(g, 20, 2, 26, t); horsetail(g, 30, 2, 18, t + 1); horsetail(g, 74, 2, 22, t + 2);
  } else if (kind === 'sand') sandstone();
  else if (kind === 'fossil') {
    sandstone(); vertebra(g, 22, 30, 0.9); vertebra(g, 49, 30, 0.9); vertebra(g, 76, 30, 0.9);
    T.line(g, [[14, 70], [50, 60], [84, 70]], 12, INK); T.line(g, [[14, 70], [50, 60], [84, 70]], 6, C.bone);
    box(g, 6, 64, 14, 14, C.bone, 3); box(g, 78, 64, 14, 14, C.bone, 3);
  } else if (kind === 'springTop') {
    // hot-spring terrace: white mineral crust with a thin turquoise pool on top
    terrace(); box(g, 0, 0, S, 24, C.terr, lw); box(g, 8, 4, S - 16, 12, C.water, 3); fill(g, 14, 6, 26, 4, C.waterL);
    for (const a of [10, 70]) { T.poly(g, [[a, 24], [a + 16, 24], [a + 12, 40], [a + 4, 40]]); T.ink(g, C.terrD, 3); }
  } else if (kind === 'spring') terrace();
  else if (kind === 'ledge') {
    // stone shelf: half a tile high with a dark underside, so it reads as a thin hanging step
    shaded(g, [[0, 0], [S, 0], [S, 40], [0, 40]], C.sand, [[0, 0, S, 10, C.sandL], [0, 30, S, 10, C.sandDD]], lw);
    fill(g, 3, 18, S - 6, 6, C.red); horsetail(g, 70, 2, 20, t);
    T.poly(g, [[14, 40], [34, 40], [26, 54]]); T.ink(g, C.sandD, 3); T.poly(g, [[58, 40], [78, 40], [70, 50]]); T.ink(g, C.sandD, 3);
  } else if (kind === 'bone') {
    // a giant rib laid flat as a bridge plank: knobby ends, cracks
    box(g, 0, 8, S, 26, C.bone, lw); fill(g, 3, 26, S - 6, 6, C.boneD); fill(g, 3, 11, S - 6, 4, '#ffffff');
    T.line(g, [[30, 14], [38, 24], [34, 30]], 3, C.boneD); T.line(g, [[70, 12], [64, 22]], 3, C.boneD);
  } else if (kind === 'vent') {
    // geyser mouth: a terrace tile with a dark hole and a mineral rim
    terrace(); box(g, 0, 0, S, 24, C.terr, lw); box(g, 26, 2, 44, 18, '#3a4a50', 4); fill(g, 30, 6, 36, 5, '#566a72');
    box(g, 18, 0, 10, 10, C.terrD, 3); box(g, 68, 0, 10, 10, C.terrD, 3);
  }
  g.restore();
}

// geyser: phase 0..1 of its cycle. 0-0.45 calm (a few bubbles), 0.45-0.65 warning (the pool boils, the rim shakes, small spurts),
// 0.65-1 blast (a tall water column that lifts Sava; top = y - height). Returns the column height so sheets can place Sava on top.
// The column is built from stepped water blocks: a bright core, a translucent outer sheath with a ragged edge, foam bands
// rising up, a fountain crown with arcs of drops falling back, and a mist cloud at the mouth.
const stepEdge = (x, y0, y1, w0, w1, n, jitter, t, side) => {
  const pts = []; for (let i = 0; i < n; i++) { const k = i / n, ya = y0 + (y1 - y0) * k, yb = y0 + (y1 - y0) * (i + 1) / n, w = w0 + (w1 - w0) * k, j = Math.round(Math.sin(t * 14 + i * 2.3 + side) * jitter); pts.push([x + side * (w / 2 + j), ya], [x + side * (w / 2 + j), yb]); } return pts;
};
function pool(g, x, y, t, boil) {
  bev(g, x - 46, y - 14, 92, 18, 6, C.waterD, 4); fill(g, x - 38, y - 12, 76, 6, C.water);
  for (let i = 0; i < 3; i++) { const k = (t * (boil ? 3 : 1) + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; T.poly(g, [[x - 20 - k * 30, y - 8], [x + 20 + k * 30, y - 8], [x + 20 + k * 30, y - 4], [x - 20 - k * 30, y - 4]]); T.ink(g, C.waterL, 0); g.restore(); }
}
function drop(g, x, y, r, col = C.waterL) { T.poly(g, [[x, y - r * 1.4], [x + r, y - r * 0.2], [x + r * 0.7, y + r], [x - r * 0.7, y + r], [x - r, y - r * 0.2]]); T.ink(g, col, 3); fill(g, x - r * 0.4, y - r * 0.3, r * 0.4, r * 0.4, '#ffffff'); }
export function geyser(g, x, y, phase, t = 0, maxH = 560) {
  const warn = phase >= 0.45 && phase < 0.65, blast = phase >= 0.65;
  const k = blast ? Math.min(1, (phase - 0.65) / 0.08) * (phase > 0.92 ? (1 - phase) / 0.08 : 1) : 0, H = maxH * k;
  if (!blast) {
    pool(g, x, y, t, warn);
    const n = warn ? 7 : 2;
    for (let i = 0; i < n; i++) { const p = (t * (warn ? 2.4 : 1) + i / n) % 1, bx = x - 24 + ((i * 37) % 48); g.save(); g.globalAlpha = 1 - p * 0.7; oct(g, bx, y - 10 - p * (warn ? 80 : 30), 5 + p * 7, C.waterL, 3); fill(g, bx - 3, y - 14 - p * (warn ? 80 : 30), 3, 3, '#ffffff'); g.restore(); }
    if (warn) {
      const j = Math.sin(t * 60) * 3;
      for (const [s, hh] of [[-1, 0.6], [0, 1], [1, 0.75]]) { const top = y - (40 + 40 * Math.abs(Math.sin(t * 9 + s))) * hh; T.poly(g, [[x + s * 16 + j - 8, y - 8], [x + s * 16 + j + 8, y - 8], [x + s * 24 + j + 5, top], [x + s * 24 + j - 5, top]]); T.ink(g, C.water, 4); drop(g, x + s * 30 + j, top - 14, 7); }
      for (const s of [-1, 1]) { g.save(); g.globalAlpha = 0.55; oct(g, x + s * 56, y - 30, 24, C.steam, 0); g.restore(); }
    }
    return 0;
  }
  glow(g, x, y - H / 2, H * 0.55, '#bff6ff', 0.22);
  // outer sheath: translucent, ragged stepped edges that wobble
  const n = Math.max(2, Math.round(H / 60)), L = stepEdge(x, y, y - H, 130, 76, n, 6, t, -1), Rr = stepEdge(x, y, y - H, 130, 76, n, 6, t + 0.7, 1);
  g.save(); g.globalAlpha = 0.5; T.poly(g, [...L, ...Rr.slice().reverse()]); T.ink(g, C.water, 0); g.restore();
  T.poly(g, L, false); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); T.poly(g, Rr, false); g.stroke();
  // core: one bright tapered body; darker left band, light right band, a white streak down the middle, no seams
  const CORE = [[x - 38, y - H], [x + 38, y - H], [x + 46, y], [x - 46, y]];
  shaded(g, CORE, C.water, [[x - 46, y - H, 16, H, C.waterD], [x + 22, y - H, 12, H, C.waterL], [x - 8, y - H, 8, H, '#9cf0f2'], [x + 4, y - H, 4, H, '#ffffff']], 5);
  // foam chevrons climbing the core and small bubbles inside it
  g.save(); T.poly(g, CORE); g.clip();
  for (let i = 0; i < 10; i++) {
    const fy = y - ((t * 420 + i * H / 10) % H);
    T.poly(g, [[x - 40, fy + 10], [x, fy - 8], [x + 40, fy + 10], [x + 40, fy + 20], [x, fy + 2], [x - 40, fy + 20]]); T.ink(g, '#ffffff', 0);
    fill(g, x - 26 + (i * 17) % 40, fy + 34, 8, 8, '#e8ffff'); fill(g, x + 10 - (i * 11) % 30, fy + 54, 6, 6, C.waterL);
  }
  g.restore();
  // drops arcing out of the column and falling back
  for (let i = 0; i < 14; i++) {
    const p = (t * 1.3 + i / 14) % 1, side = i % 2 ? 1 : -1, y0 = y - H * (0.2 + 0.75 * ((i * 0.37) % 1)), vx = 70 + (i % 3) * 30;
    const dx = side * (38 + vx * p), dy = -80 * p + 260 * p * p;
    g.save(); g.globalAlpha = 1 - p * 0.6; drop(g, x + dx, y0 + dy, 7 + (i % 3) * 2, i % 4 ? C.waterL : '#ffffff'); g.restore();
  }
  // fountain crown: a white foam cap and two arcs of drops spilling over
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const p = ((t * 1.8 + i / 5) % 1), dx = s * (20 + p * 110), dy = -50 * Math.sin(p * Math.PI) + p * 60; drop(g, x + dx, y - H - 10 + dy, 9 - i * 0.6, i % 2 ? '#ffffff' : C.waterL); }
  bev(g, x - 60, y - H - 30, 120, 40, 14, '#ffffff', 5); bev(g, x - 34, y - H - 52, 68, 30, 10, '#ffffff', 5);
  fill(g, x - 44, y - H - 2, 88, 6, C.waterL); fill(g, x - 50, y - H - 22, 30, 6, '#e8ffff');
  // mouth: splash wings and a mist cloud
  for (const s of [-1, 1]) { T.poly(g, [[x + s * 34, y], [x + s * 80, y - 40], [x + s * 100, y - 26], [x + s * 70, y - 6], [x + s * 60, y]]); T.ink(g, C.waterL, 4); }
  for (let i = 0; i < 4; i++) { const p = (t * 0.7 + i / 4) % 1; g.save(); g.globalAlpha = 0.6 * (1 - p); oct(g, x + (i - 1.5) * 46, y - 20 - p * 160, 34 + p * 34, C.steam, 0); g.restore(); }
  return H;
}

// ---------- foes and allies ----------
// Every dinosaur is built from the same kit: a skin fill (base, a light band on top, a shadow band under the belly line,
// staggered scale tiles clipped to the shape, spots or stripes), tapered ribbons for necks, tails and limbs,
// and a face with a brow, a lit eye, a nostril and teeth. Shapes stay angular (polygons), the detail comes from layers.
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
const shadow = (g, w) => { g.fillStyle = 'rgba(60,30,20,.25)'; g.fillRect(-w / 2, -6, w, 12); };
const bbox = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
// a polyline with a width at every point -> a closed outline (left side forward, right side back)
function ribbon(pts, ws) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = ws[i] / 2;
    L.push([p[0] + nx * w, p[1] + ny * w]); R.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return [...L, ...R.reverse()];
}
// skin: P = palette { base, light, dark, deep, scale }; o: { lw, top (light band px), under (shadow band px), scales (tile px), belly: [y, col, colD], extra(g, box) }
function skin(g, pts, P, o = {}) {
  const lw = o.lw ?? 6, [x0, y0, x1, y1] = bbox(pts), h = y1 - y0;
  T.poly(g, pts); T.ink(g, P.base, 0);
  g.save(); T.poly(g, pts); g.clip();
  if (o.belly) { const [by, bc, bd] = o.belly; fill(g, x0, by, x1 - x0, y1 - by, bc); for (let y = by + 16; y < y1; y += 18) fill(g, x0, y, x1 - x0, 4, bd); }
  const sc = o.scales ?? 0;
  if (sc) { const r = rnd((x0 * 7 + y0) | 0); for (let y = y0 + 4, row = 0; y < (o.belly ? o.belly[0] : y1); y += sc * 0.72, row++) for (let x = x0 + (row % 2) * sc / 2; x < x1; x += sc) { g.globalAlpha = 0.35 + r() * 0.35; bev(g, x + 2, y + 2, sc - 5, sc * 0.62 - 4, sc * 0.18, P.scale, 0); } g.globalAlpha = 1; }
  if (o.extra) o.extra(g, [x0, y0, x1, y1]);
  fill(g, x0, y0, x1 - x0, o.top ?? Math.max(8, h * 0.12), P.light);
  fill(g, x0, y0 + (o.top ?? Math.max(8, h * 0.12)), x1 - x0, 4, alpha('#ffffff', 0.18));
  if (o.under !== 0) fill(g, x0, y1 - (o.under ?? Math.max(8, h * 0.14)), x1 - x0, o.under ?? Math.max(8, h * 0.14), P.dark);
  if (o.left) fill(g, x0, y0, o.left, h, P.dark);
  g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
// a leg: hip -> knee -> ankle -> foot, tapered, with a joint pad and toes ending in claws. dir = facing of the toes (+1 = +x)
function leg(g, pts, ws, P, o = {}) {
  skin(g, ribbon(pts, ws), P, { lw: 5, top: 6, under: 6, scales: o.scales ?? 0 });
  for (let i = 1; i < pts.length - 1; i++) { oct(g, pts[i][0], pts[i][1], ws[i] * 0.42, P.base, 0); T.line(g, [[pts[i][0] - ws[i] * 0.3, pts[i][1] - 4], [pts[i][0] + ws[i] * 0.2, pts[i][1] + 2]], 3, P.dark); }
  const [fx, fy] = pts[pts.length - 1], d = o.dir ?? 1, n = o.toes ?? 3, tw = o.toeW ?? 16;
  for (let k = 0; k < n; k++) {
    const tx = fx + d * (k * tw * 0.9 - tw * 0.3);
    T.poly(g, [[tx - tw / 2, fy - tw * 0.9], [tx + tw / 2, fy - tw * 0.9], [tx + tw / 2 + d * 4, fy], [tx - tw / 2, fy]]); T.ink(g, P.base, 4);
    T.poly(g, [[tx + d * tw / 2, fy - tw * 0.6], [tx + d * (tw / 2 + 12), fy - 4], [tx + d * tw / 2, fy]]); T.ink(g, o.claw || '#f4ecd8', 3);
  }
}
// eye: white block, iris, pupil slit, two glints, a heavy brow; mood: 'angry' | 'kind' | 'dizzy'
function dinoEye(g, x, y, w, iris, mood = 'angry', look = 0.3, browCol = INK) {
  if (mood === 'dizzy') { T.line(g, [[x, y], [x + w, y + w * 0.8]], 6, INK); T.line(g, [[x + w, y], [x, y + w * 0.8]], 6, INK); return; }
  const h = w * 0.82; bev(g, x, y, w, h, w * 0.16, '#fffaf0', 4);
  const iw = w * 0.58, ix = x + (w - iw) / 2 + look * w * 0.16;
  bev(g, ix, y + h * 0.1, iw, h * 0.8, iw * 0.2, iris, 0); if (mood === 'kind') bev(g, ix + iw * 0.22, y + h * 0.26, iw * 0.56, h * 0.5, 4, INK, 0); else fill(g, ix + iw * 0.5 - 3, y + h * 0.16, 7, h * 0.68, INK);
  fill(g, ix + 3, y + h * 0.16, iw * 0.28, iw * 0.28, '#ffffff'); fill(g, ix + iw * 0.6, y + h * 0.6, 5, 5, '#ffffff');
  if (mood === 'angry') { T.poly(g, [[x - 8, y - 14], [x + w + 8, y + 2], [x + w + 8, y + 12], [x - 8, y - 2]]); T.ink(g, browCol, 3); }
  else { T.poly(g, [[x - 2, y - 6], [x + w + 2, y - 10], [x + w + 2, y - 4], [x - 2, y]]); T.ink(g, browCol, 0); for (const k of [0, 1, 2]) T.line(g, [[x + w * (0.2 + k * 0.3), y - 2], [x + w * (0.12 + k * 0.3), y - 12]], 3, INK); }
}
const teethRow = (g, x0, x1, y, n, up = 1, col = '#fffbe8', h = 12) => { const w = (x1 - x0) / n; for (let k = 0; k < n; k++) { T.poly(g, [[x0 + k * w + 2, y], [x0 + (k + 1) * w - 2, y], [x0 + (k + 0.5) * w, y + up * h]]); T.ink(g, col, 2); } };
const tri = (g, a, b, c, col, lw = 4) => { T.poly(g, [a, b, c]); T.ink(g, col, lw); };

// ---------- diplodocus (ally, level 47): walks by itself, the player raises and lowers its neck. neck 0 = low, 1 = high.
// Sava stands on the flat top of its head: neckTip() gives that point so the game and sheets can place him.
export const DP = { base: '#7fa49a', light: '#a6c8b8', dark: '#5a7e76', deep: '#40605a', scale: '#6a9088', belly: '#e6dcb8', bellyD: '#c8ba8e', spot: '#4e7068', spotL: '#c8b46a', eye: '#8a5a24', blush: '#f0a08a' };
const NECK = { base: [150, -330], n: 7, len: 78 };
function neckPts(neck) {
  const a0 = -0.25 + neck * 1.55, pts = [NECK.base]; let [px, py] = NECK.base;
  for (let i = 1; i <= NECK.n; i++) { const a = a0 * (1 - (i / NECK.n) * 0.55); px += Math.cos(a) * NECK.len; py -= Math.sin(a) * NECK.len; pts.push([px, py]); }
  return pts;
}
export function neckTip(o) { const { x, y, s = 1, facing = 1, neck = 0.5 } = o, p = neckPts(neck), [hx, hy] = p[p.length - 1]; return [x + (hx + 46) * s * facing, y + (hy - 46) * s]; }
const diploSpots = (g, [x0, y0, x1, y1]) => { const r = rnd(11); for (let i = 0; i < 16; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0) * 0.55, w = 18 + r() * 30; bev(g, x, y, w, w * 0.6, 6, DP.spot, 0); bev(g, x + w * 0.2, y + w * 0.12, w * 0.4, w * 0.22, 3, DP.spotL, 0); } };
function diploLeg(g, x, k, ph, walk, P, far) {
  const lift = Math.max(0, Math.sin(ph + k)) * 26 * walk, sw = Math.cos(ph + k) * 18 * walk;
  const pts = [[x, -230], [x + sw * 0.3 + (far ? 4 : 0), -120 - lift * 0.4], [x + sw, -26 - lift]];
  skin(g, ribbon(pts, [96, 78, 84]), P, { lw: 6, top: 10, under: 0, scales: 0, left: 12 });
  for (const yy of [-150, -110]) T.line(g, [[x + sw * 0.5 - 26, yy - lift * 0.3], [x + sw * 0.5 + 10, yy + 6 - lift * 0.3]], 4, P.dark);
  bev(g, x + sw - 48, -34 - lift, 96, 34, 10, P.dark, 5); fill(g, x + sw - 40, -30 - lift, 80, 6, P.base);
  for (const d of [-28, 0, 28]) bev(g, x + sw + d - 10, -16 - lift, 20, 16, 4, DP.belly, 3);
}
export function diploSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, neck = 0.5, walk = 1, part = 'all' } = o, ph = t * 3.2 * walk, sway = Math.sin(t * 1.6) * 0.03;
  const far = { ...DP, base: DP.dark, light: DP.base, dark: DP.deep };
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (part !== 'neck') {
    shadow(g, 760);
    diploLeg(g, -130, 0, ph, walk, far, 1); diploLeg(g, 110, Math.PI, ph, walk, far, 1);
    // tail: one long tapering ribbon that swings slowly, a row of small scutes along its top
    const TP = []; for (let i = 0; i <= 8; i++) TP.push([-230 - i * 66, -250 + i * 22 + Math.sin(t * 2 - i * 0.5) * i * 2.4]);
    const TW = TP.map((_, i) => 96 - i * 10.5);
    skin(g, ribbon(TP, TW), DP, { scales: 22, top: 12, under: 14, extra: diploSpots });
    for (let i = 1; i < 8; i++) bev(g, TP[i][0] - 10, TP[i][1] - TW[i] / 2 - 10, 20, 14, 4, DP.light, 3);
    // body: a big rounded hump; pale belly, spots, scales, a row of back plates
    const BODY = [[-280, -200], [-268, -290], [-200, -360], [-110, -398], [40, -400], [150, -372], [228, -320], [256, -240], [230, -170], [150, -140], [-180, -136], [-250, -160]];
    skin(g, BODY, DP, { scales: 26, top: 22, under: 16, belly: [-205, DP.belly, DP.bellyD], extra: diploSpots });
    T.line(g, [[-240, -205], [-120, -212], [60, -212], [210, -220]], 4, DP.dark);
    for (let i = 0; i < 7; i++) { const bx = -220 + i * 62, by = -380 - Math.sin(i / 6 * Math.PI) * 22; bev(g, bx, by, 36, 26, 9, DP.light, 4); fill(g, bx + 6, by + 16, 24, 5, DP.base); }
    // skin folds at the shoulder and the hip
    for (const [a, b] of [[[150, -330], [180, -250]], [[-190, -320], [-210, -240]]]) { T.line(g, [a, b], 5, DP.dark); T.line(g, [[a[0] + 14, a[1] + 10], [b[0] + 14, b[1] - 10]], 3, DP.dark); }
    diploLeg(g, -70, Math.PI, ph, walk, DP, 0); diploLeg(g, 170, 0, ph, walk, DP, 0);
  }
  if (part !== 'body') {
    g.save(); g.rotate(sway);
    const P = neckPts(neck), W = P.map((_, i) => 118 - i * 9.5);
    skin(g, ribbon(P, W), DP, { scales: 22, top: 0, under: 0, lw: 6, extra: (gg, b) => { const R = ribbon(P.map(([a, c], i) => [a - Math.sin(0.4) * W[i] * 0.3, c + W[i] * 0.3]), W.map(w => w * 0.3)); T.poly(gg, R); T.ink(gg, DP.belly, 0); diploSpots(gg, b); } });
    for (let i = 1; i < P.length - 1; i++) { const [px, py] = P[i]; T.line(g, [[px - 6, py - W[i] * 0.4], [px + 8, py + W[i] * 0.4]], 3, DP.dark); }
    // head: a soft wedge with a flat top (Sava's platform), friendly eye with lashes, a blush, nostril bump, a small smile
    const [hx, hy] = P[P.length - 1];
    const HEAD = [[hx - 56, hy - 48], [hx + 80, hy - 48], [hx + 112, hy - 30], [hx + 126, hy - 4], [hx + 120, hy + 20], [hx + 90, hy + 36], [hx - 30, hy + 38], [hx - 60, hy + 10]];
    skin(g, HEAD, DP, { top: 14, under: 14, scales: 18, belly: [hy + 18, DP.belly, DP.bellyD] });
    bev(g, hx - 62, hy - 56, 160, 14, 5, DP.light, 4); for (const d of [-44, -4, 36, 76]) fill(g, hx + d, hy - 54, 16, 6, DP.spot);
    bev(g, hx + 96, hy - 26, 18, 12, 4, DP.dark, 3);
    dinoEye(g, hx + 22, hy - 30, 38, DP.eye, 'kind', 0.6);
    bev(g, hx + 18, hy + 8, 34, 12, 5, DP.blush, 0);
    T.line(g, [[hx + 66, hy + 18], [hx + 96, hy + 24], [hx + 116, hy + 12]], 5, INK);
    g.restore();
  }
  g.restore();
}
export function diploFront(g, o) {
  const { x, y, s = 1, t = 0, neck = 0.5, walk = 1 } = o, ph = t * 3.2 * walk;
  const far = { ...DP, base: DP.dark, light: DP.base, dark: DP.deep };
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 520);
  const legF = (lx, k, P, w) => { const lift = Math.max(0, Math.sin(ph + k)) * 20 * walk; skin(g, [[lx - w / 2, -230], [lx + w / 2, -230], [lx + w / 2 - 4, -26 - lift], [lx - w / 2 + 4, -26 - lift]], P, { lw: 6, top: 10, under: 0, left: 14 }); T.line(g, [[lx - w / 3, -120 - lift * 0.5], [lx + w / 4, -112 - lift * 0.5]], 4, P.dark); bev(g, lx - w / 2 - 8, -34 - lift, w + 16, 34, 10, P.dark, 5); for (const d of [-w / 3, 0, w / 3]) bev(g, lx + d - 10, -16 - lift, 20, 16, 4, DP.belly, 3); };
  legF(-150, 0, far, 84); legF(150, Math.PI, far, 84);
  const BODY = [[-200, -400], [200, -400], [244, -340], [250, -230], [210, -170], [-210, -170], [-250, -230], [-244, -340]];
  skin(g, BODY, DP, { scales: 26, top: 22, under: 18, extra: diploSpots });
  skin(g, [[-110, -330], [110, -330], [130, -260], [100, -190], [-100, -190], [-130, -260]], { ...DP, base: DP.belly, light: '#f4ecd0', dark: DP.bellyD, scale: DP.bellyD }, { lw: 4, top: 8, under: 10, extra: (gg, [x0, y0, x1, y1]) => { for (let yy = y0 + 20; yy < y1; yy += 22) fill(gg, x0, yy, x1 - x0, 4, DP.bellyD); } });
  legF(-96, Math.PI, DP, 96); legF(96, 0, DP, 96);
  // neck from the front: a tapering column (taller with a higher neck), head facing us on top
  const top = -400 - 120 - neck * 300;
  skin(g, [[-70, -370], [70, -370], [48, top + 60], [-48, top + 60]], DP, { scales: 20, top: 0, under: 0, left: 14, extra: (gg, [x0, y0, x1, y1]) => { gg.fillStyle = DP.belly; gg.fillRect(-20, y0, 40, y1 - y0); for (let yy = y0 + 14; yy < y1; yy += 22) fill(gg, -20, yy, 40, 4, DP.bellyD); } });
  const HEAD = [[-80, top - 44], [80, top - 44], [100, top - 10], [92, top + 50], [60, top + 74], [-60, top + 74], [-92, top + 50], [-100, top - 10]];
  skin(g, HEAD, DP, { top: 14, under: 12, scales: 18, belly: [top + 46, DP.belly, DP.bellyD] });
  bev(g, -104, top - 54, 208, 14, 5, DP.light, 4);
  for (const sx of [-1, 1]) { dinoEye(g, sx * 52 - 18, top - 16, 36, DP.eye, 'kind', -sx * 0.3); bev(g, sx * 52 - 16, top + 26, 32, 10, 4, DP.blush, 0); bev(g, sx * 14 - 6, top + 40, 12, 8, 3, DP.dark, 0); }
  T.line(g, [[-36, top + 56], [0, top + 64], [36, top + 56]], 5, INK);
  g.restore();
}

// ---------- raptor-jumper: runs at Sava, then leaps; on level 49 it snatches the egg if Sava carries it.
// pose: 'run' | 'leap' | 'egg' (runs away with the egg in its jaws)
export const RP = { base: '#d8863c', light: '#f4ae62', dark: '#a8602a', deep: '#7c4020', scale: '#c0702e', belly: '#f6e0b6', bellyD: '#dcc08c', stripe: '#5e2e16', feather: '#c8402a', featherL: '#ff7a3a', eye: '#ffd23a', claw: '#f6f0dc' };
const RPF = { ...RP, base: RP.dark, light: RP.base, dark: RP.deep, scale: RP.deep };
const raptorStripes = (g, [x0, y0, x1, y1]) => { for (let x = x0 + 30; x < x1 - 10; x += 34) T.poly(g, [[x, y0], [x + 16, y0], [x + 4, y0 + (y1 - y0) * 0.55], [x - 10, y0 + (y1 - y0) * 0.5]]), T.ink(g, RP.stripe, 0); };
function raptorLeg(g, k, ph, leap, P) {
  const sw = leap ? 0 : Math.sin(ph + k) * 28, up = leap ? 34 : Math.max(0, Math.cos(ph + k)) * 22;
  const knee = [18 + sw * 0.3, -96], ankle = [-14 + sw * 0.7, -46 - up * 0.6], foot = [12 + sw, -6 - up];
  // thigh: a big muscle block around the hip
  skin(g, [[-36, -168], [34, -170], [42, -120], [knee[0] + 18, knee[1] + 6], [knee[0] - 16, knee[1] + 10], [-40, -128]], P, { lw: 5, top: 10, under: 8, scales: 14 });
  leg(g, [knee, ankle, foot], [30, 22, 18], P, { dir: 1, toes: 2, toeW: 18, claw: RP.claw });
  // the sickle claw, held up off the ground
  T.poly(g, [[foot[0] - 6, foot[1] - 14], [foot[0] - 2, foot[1] - 44], [foot[0] + 14, foot[1] - 48], [foot[0] + 8, foot[1] - 14]]); T.ink(g, RP.claw, 4);
  T.line(g, [[foot[0] - 1, foot[1] - 30], [foot[0] + 8, foot[1] - 40]], 2, '#c8bca0');
}
export function raptorSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'run' } = o, leap = pose === 'leap', ph = t * 14;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (!leap) shadow(g, 300);
  g.translate(0, leap ? -90 : 0); if (leap) g.rotate(-0.16);
  const bob = leap ? 0 : Math.abs(Math.sin(ph)) * 6;
  raptorLeg(g, Math.PI, ph, leap, RPF);
  // tail: a stiff tapering ribbon, striped, with a feather fan at the tip
  const TP = []; for (let i = 0; i <= 6; i++) TP.push([-60 - i * 44, -160 - bob + i * 3 + Math.sin(t * 6 - i) * i * 1.5]);
  skin(g, ribbon(TP, TP.map((_, i) => 56 - i * 7)), RP, { scales: 12, top: 8, under: 8, extra: raptorStripes });
  const [tx, ty] = TP[6]; for (const [a, l] of [[-0.5, 40], [0, 50], [0.5, 40]]) { g.save(); g.translate(tx, ty); g.rotate(Math.PI + a); tri(g, [0, -8], [0, 8], [l, 0], RP.feather, 3); g.restore(); }
  // body: deep chest, slim waist; stripes over the back, pale belly
  const BODY = [[-80, -196], [-30, -222], [40, -218], [86, -196], [96, -156], [70, -122], [-10, -114], [-72, -132], [-96, -164]].map(([a, b]) => [a, b - bob]);
  skin(g, BODY, RP, { scales: 14, top: 12, under: 10, belly: [-150 - bob, RP.belly, RP.bellyD], extra: raptorStripes });
  for (let i = 0; i < 5; i++) tri(g, [-70 + i * 26, -206 - bob + i * -3], [-58 + i * 26, -224 - bob + i * -3], [-46 + i * 26, -208 - bob + i * -3], RP.feather, 3);
  raptorLeg(g, 0, ph, leap, RP);
  // arm: two segments with a feather fringe and three hooked claws
  const ax = 70, ay = -164 - bob;
  seg(g, [ax, ay], [ax + 26, ay + 26], 18, RP.base, 4); seg(g, [ax + 26, ay + 26], [ax + 48, ay + 14], 14, RP.base, 4);
  for (let k = 0; k < 3; k++) tri(g, [ax + 4 + k * 10, ay + 10 + k * 6], [ax - 8 + k * 10, ay + 34 + k * 6], [ax + 12 + k * 10, ay + 20 + k * 6], RP.feather, 3);
  for (const d of [0, 7, 14]) { T.poly(g, [[ax + 46 + d * 0.3, ay + 12 + d * 0.4], [ax + 58 + d * 0.3, ay + 18 + d * 0.4], [ax + 50 + d * 0.3, ay + 26 + d * 0.4]]); T.ink(g, RP.claw, 2); }
  // neck: an S-curve ribbon into the head
  const NP = [[60, -200 - bob], [86, -228 - bob], [104, -252 - bob], [122, -266 - bob]];
  skin(g, ribbon(NP, [52, 44, 38, 36]), RP, { scales: 10, top: 0, under: 0, extra: (gg, [x0, y0, x1, y1]) => { gg.fillStyle = RP.belly; gg.fillRect(x1 - 18, y0, 18, y1 - y0); } });
  // head: long skull, brow ridge, jaw (opens on the leap, holds the egg), crest feathers
  const hx = 110, hy = -272 - bob, open = leap ? 1 : 0, egg0 = pose === 'egg';
  for (const [a, b, l] of [[-24, -18, 40], [-10, -26, 48], [6, -24, 40], [20, -20, 30]]) { g.save(); g.translate(hx + a, hy + b); g.rotate(-2.3); tri(g, [0, -7], [0, 7], [l, 0], a % 20 ? RP.feather : RP.featherL, 3); g.restore(); }
  const JAW = open || egg0 ? [[hx - 4, hy + 10], [hx + 110, hy + 34], [hx + 100, hy + 52], [hx + 6, hy + 32]] : [[hx - 4, hy + 10], [hx + 118, hy + 14], [hx + 110, hy + 28], [hx + 6, hy + 30]];
  if (open || egg0) { T.poly(g, [[hx, hy + 8], [hx + 116, hy + 8], [hx + 110, hy + 36], [hx, hy + 30]]); T.ink(g, '#8a2a2a', 0); fill(g, hx + 20, hy + 22, 70, 8, '#d0525a'); }
  skin(g, JAW, RP, { lw: 5, top: 4, under: 0, belly: [hy + 22, RP.belly, RP.bellyD] });
  if (open || egg0) teethRow(g, hx + 16, hx + 104, hy + 30 + (open ? 6 : 6), 6, -1, '#fffbe8', 10);
  const SK = [[hx - 30, hy - 26], [hx + 30, hy - 34], [hx + 90, hy - 22], [hx + 128, hy - 4], [hx + 126, hy + 12], [hx - 6, hy + 14], [hx - 34, hy - 2]];
  skin(g, SK, RP, { scales: 10, top: 8, under: 6, extra: (gg, [x0, y0, x1, y1]) => { for (const xx of [x0 + 26, x0 + 54]) T.poly(gg, [[xx, y0], [xx + 12, y0], [xx + 4, y0 + 16], [xx - 8, y0 + 16]]), T.ink(gg, RP.stripe, 0); } });
  teethRow(g, hx + 14, hx + 120, hy + 12, 7, 1, '#fffbe8', 10);
  bev(g, hx + 108, hy - 10, 12, 8, 3, RP.deep, 0);
  dinoEye(g, hx + 10, hy - 24, 30, RP.eye, 'angry', 0.8, RP.deep);
  T.line(g, [[hx - 22, hy + 4], [hx - 6, hy + 10]], 3, RP.dark);
  if (egg0) egg(g, hx + 92, hy + 72, 0.72, t);
  g.restore();
}
export function raptorFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'run' } = o, leap = pose === 'leap', ph = t * 14;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (!leap) shadow(g, 200);
  g.translate(0, leap ? -90 : 0);
  // tail tip peeking behind the legs
  skin(g, [[-20, -150], [20, -150], [60, -110], [44, -96], [0, -130], [-44, -96], [-60, -110]], RPF, { lw: 4, top: 4, under: 0 });
  for (const sx of [-1, 1]) {
    const up = leap ? 28 : Math.max(0, Math.sin(ph + (sx > 0 ? Math.PI : 0))) * 18, P = sx < 0 ? RPF : RP;
    skin(g, [[sx * 8, -176], [sx * 62, -170], [sx * 66, -116], [sx * 40, -96], [sx * 12, -118]].map(([a, b]) => [a, b]), P, { lw: 5, top: 8, under: 8, scales: 12 });
    leg(g, [[sx * 42, -100], [sx * 48, -54 - up * 0.6], [sx * 44, -6 - up]], [26, 20, 18], P, { dir: sx, toes: 2, toeW: 16 });
    T.poly(g, [[sx * 44 - 6, -20 - up], [sx * 46, -56 - up], [sx * 56, -52 - up], [sx * 52, -20 - up]]); T.ink(g, RP.claw, 4);
  }
  skin(g, [[-56, -230], [56, -230], [76, -196], [68, -140], [40, -112], [-40, -112], [-68, -140], [-76, -196]], RP, { scales: 14, top: 12, under: 10, extra: (gg, [x0, y0, x1, y1]) => { gg.fillStyle = RP.belly; T.poly(gg, [[-30, y0 + 10], [30, y0 + 10], [36, y1 - 10], [-36, y1 - 10]]); gg.fill(); for (let yy = y0 + 26; yy < y1 - 10; yy += 18) fill(gg, -32, yy, 64, 4, RP.bellyD); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) tri(gg, [sx * (44 + k * 8), y0 + 20 + k * 30], [sx * (60 + k * 6), y0 + 26 + k * 30], [sx * (44 + k * 8), y0 + 40 + k * 30], RP.stripe, 0); } });
  for (const sx of [-1, 1]) { seg(g, [sx * 58, -190], [sx * 88, -160], 18, RP.base, 4); seg(g, [sx * 88, -160], [sx * 80, -136], 14, RP.base, 4); for (let k = 0; k < 3; k++) tri(g, [sx * (80 + k * 4), -140], [sx * (74 + k * 8), -120], [sx * (86 + k * 4), -128], RP.claw, 2); tri(g, [sx * 66, -186], [sx * 96, -176], [sx * 72, -168], RP.feather, 3); }
  skin(g, [[-26, -256], [26, -256], [30, -222], [-30, -222]], RP, { lw: 5, top: 4, under: 0, extra: (gg, [x0, y0, x1, y1]) => fill(gg, -10, y0, 20, y1 - y0, RP.belly) });
  const hy = -282;
  for (const [a, h, c] of [[-34, 40, RP.feather], [-12, 56, RP.featherL], [12, 56, RP.feather], [34, 40, RP.featherL]]) tri(g, [a - 10, hy - 34], [a + 10, hy - 34], [a + Math.sign(a) * 10, hy - 34 - h], c, 3);
  skin(g, [[-64, hy - 40], [64, hy - 40], [76, hy - 4], [60, hy + 40], [-60, hy + 40], [-76, hy - 4]], RP, { scales: 12, top: 10, under: 0, belly: [hy + 18, RP.belly, RP.bellyD] });
  for (const sx of [-1, 1]) { dinoEye(g, sx * 38 - 16, hy - 26, 32, RP.eye, 'angry', -sx * 0.3, RP.deep); bev(g, sx * 12 - 5, hy + 4, 10, 8, 3, RP.deep, 0); }
  if (leap || pose === 'egg') { skin(g, [[-44, hy + 22], [44, hy + 22], [38, hy + 62], [-38, hy + 62]], { ...RP, base: '#8a2a2a', light: '#a83a3a', dark: '#6a1e1e' }, { lw: 5, top: 4, under: 6 }); teethRow(g, -40, 40, hy + 22, 6, 1); teethRow(g, -34, 34, hy + 62, 5, -1); }
  else { T.line(g, [[-48, hy + 26], [48, hy + 26]], 5, INK); teethRow(g, -44, 44, hy + 26, 7, 1, '#fffbe8', 9); }
  if (pose === 'egg') egg(g, 0, hy + 74, 0.72, t);
  g.restore();
}

// ---------- compy: a small green hopper that comes in a pack of three, chirps and nips. pose: 'hop' | 'nip'
export const CP = { base: '#76b246', light: '#a2d468', dark: '#4e8430', deep: '#36621e', scale: '#5e9a36', belly: '#eef2b8', bellyD: '#c8d088', stripe: '#3a6a22', eye: '#ffb02a' };
const CPF = { ...CP, base: CP.dark, light: CP.base, dark: CP.deep };
const compyStripes = (g, [x0, y0, x1, y1]) => { for (let x = x0 + 12; x < x1 - 6; x += 18) fill(g, x, y0, 8, (y1 - y0) * 0.45, CP.stripe); };
export function compySide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'hop' } = o, hop = pose === 'hop' ? Math.abs(Math.sin(t * 8)) * 30 : 0, nip = pose === 'nip';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 120 - hop); g.translate(0, -hop);
  const legC = (k, P) => { const sw = Math.sin(t * 8 + k) * 8; skin(g, [[-18, -72], [12, -72], [16, -52], [-2, -40], [-20, -52]], P, { lw: 4, top: 4, under: 4 }); leg(g, [[0, -44], [-8 + sw, -22], [6 + sw, -4]], [12, 10, 9], P, { dir: 1, toes: 2, toeW: 10 }); };
  legC(1.2, CPF);
  const TP = []; for (let i = 0; i <= 5; i++) TP.push([-40 - i * 22, -74 + i * 2 + Math.sin(t * 9 - i) * i]);
  skin(g, ribbon(TP, TP.map((_, i) => 26 - i * 4)), CP, { lw: 4, scales: 7, top: 4, under: 4, extra: compyStripes });
  const BODY = [[-50, -88], [-20, -104], [20, -100], [36, -84], [30, -58], [-10, -50], [-46, -60]];
  skin(g, BODY, CP, { lw: 5, scales: 8, top: 6, under: 6, belly: [-70, CP.belly, CP.bellyD], extra: compyStripes });
  legC(0, CP);
  seg(g, [24, -76], [40, -62], 9, CP.base, 3); for (const d of [0, 5]) tri(g, [40 + d, -64], [46 + d, -56], [38 + d, -56], '#f4ecd8', 2);
  const NP = [[20, -92], [32, -108], [42, -124]];
  skin(g, ribbon(NP, [24, 20, 20]), CP, { lw: 4, top: 0, under: 0 });
  const hx = 40, hy = -132;
  if (nip) { T.poly(g, [[hx, hy + 6], [hx + 54, hy + 18], [hx + 48, hy + 28], [hx + 2, hy + 20]]); T.ink(g, '#8a2a2a', 4); teethRow(g, hx + 8, hx + 48, hy + 10, 4, 1, '#fffbe8', 6); }
  skin(g, [[hx - 16, hy - 18], [hx + 26, hy - 20], [hx + 56, hy - 6], [hx + 58, hy + (nip ? 2 : 12)], [hx - 6, hy + 14], [hx - 20, hy]], CP, { lw: 5, scales: 7, top: 5, under: 0, belly: [hy + 6, CP.belly, CP.bellyD] });
  dinoEye(g, hx + 2, hy - 16, 22, CP.eye, nip ? 'angry' : 'kind', 0.6, CP.deep);
  bev(g, hx + 48, hy - 6, 6, 5, 2, CP.deep, 0);
  if (!nip) { T.line(g, [[hx + 22, hy + 8], [hx + 56, hy + 6]], 4, INK); teethRow(g, hx + 26, hx + 52, hy + 8, 3, 1, '#fffbe8', 5); }
  for (const [a, b, c] of [[-8, -22, CP.light], [4, -26, CP.base]]) tri(g, [hx + a, hy - 16], [hx + a + 6, hy - 16], [hx + a - 6, hy + b], c, 3);
  if (pose === 'hop' && Math.sin(t * 16) > 0) { T.line(g, [[hx + 70, hy - 26], [hx + 84, hy - 34]], 4, '#ffffff'); T.line(g, [[hx + 72, hy - 12], [hx + 90, hy - 12]], 4, '#ffffff'); }
  g.restore();
}
export function compyFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'hop' } = o, hop = pose === 'hop' ? Math.abs(Math.sin(t * 8)) * 30 : 0, nip = pose === 'nip';
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 90 - hop); g.translate(0, -hop);
  for (const sx of [-1, 1]) { const P = sx < 0 ? CPF : CP; skin(g, [[sx * 4, -78], [sx * 34, -74], [sx * 34, -48], [sx * 12, -44]], P, { lw: 4, top: 4, under: 4 }); leg(g, [[sx * 20, -48], [sx * 22, -26], [sx * 20, -4]], [12, 10, 9], P, { dir: sx, toes: 2, toeW: 10 }); }
  skin(g, [[-30, -104], [30, -104], [40, -84], [32, -54], [-32, -54], [-40, -84]], CP, { lw: 5, scales: 8, top: 6, under: 6, extra: (gg, [x0, y0, x1, y1]) => { gg.fillStyle = CP.belly; gg.fillRect(-14, y0 + 6, 28, y1 - y0 - 6); for (let yy = y0 + 16; yy < y1; yy += 10) fill(gg, -14, yy, 28, 3, CP.bellyD); } });
  for (const sx of [-1, 1]) { seg(g, [sx * 32, -88], [sx * 46, -70], 9, CP.base, 3); tri(g, [sx * 44, -72], [sx * 52, -62], [sx * 42, -62], '#f4ecd8', 2); }
  skin(g, [[-12, -118], [12, -118], [14, -100], [-14, -100]], CP, { lw: 4, top: 0, under: 0 });
  const hy = -142;
  for (const [a, c] of [[-10, CP.light], [6, CP.base]]) tri(g, [a, hy - 22], [a + 8, hy - 22], [a + 2, hy - 44], c, 3);
  skin(g, [[-36, hy - 24], [36, hy - 24], [44, hy - 2], [34, hy + 24], [-34, hy + 24], [-44, hy - 2]], CP, { lw: 5, scales: 7, top: 6, under: 0, belly: [hy + 10, CP.belly, CP.bellyD] });
  for (const sx of [-1, 1]) dinoEye(g, sx * 20 - 10, hy - 16, 20, CP.eye, nip ? 'angry' : 'kind', 0, CP.deep);
  if (nip) { box(g, -18, hy + 8, 36, 16, '#8a2a2a', 4); teethRow(g, -16, 16, hy + 8, 4, 1, '#fffbe8', 6); }
  else { T.line(g, [[-16, hy + 14], [16, hy + 14]], 4, INK); teethRow(g, -12, 12, hy + 14, 3, 1, '#fffbe8', 5); }
  g.restore();
}

// ---------- pterodactyl: glides across the sky, then dives at Sava. pose: 'glide' | 'dive'
export const PT = { base: '#9a6a9a', light: '#c08ac0', dark: '#6e4a70', deep: '#4e3252', scale: '#8a5a8a', wing: '#d49ab0', wingL: '#ecc0d0', wingD: '#a46a86', vein: '#8a4a6a', crest: '#e8603a', crestL: '#ffa060', beak: '#f2d27a', beakD: '#c8a04a', eye: '#ffe14a' };
const fuzz = (g, [x0, y0, x1, y1]) => { for (let x = x0 + 6; x < x1; x += 10) for (let y = y0 + 6; y < y1; y += 12) T.line(g, [[x, y], [x + 3, y + 6]], 2, alpha(PT.deep, 0.5)); };
// membrane: a polygon with the finger bone along the front edge, veins fanning to the back edge and a lighter inner panel
function membrane(g, W, bone, P = PT) {
  T.poly(g, W); T.ink(g, P.wing, 0);
  g.save(); T.poly(g, W); g.clip();
  const [x0, y0, x1, y1] = bbox(W);
  fill(g, x0, y1 - (y1 - y0) * 0.3, x1 - x0, (y1 - y0) * 0.3, P.wingD);
  T.poly(g, W.map(([a, b]) => [a * 0.8 + bone[1][0] * 0.2, b * 0.8 + bone[1][1] * 0.2])); T.ink(g, P.wingL, 0);
  for (let i = 0; i < W.length; i++) T.line(g, [bone[Math.min(i, bone.length - 1)], W[i]], 3, P.vein);
  g.restore();
  T.poly(g, W); T.ink(g, null, 5);
  T.line(g, bone, 10, INK); T.line(g, bone, 6, P.dark);
  for (const p of bone.slice(1, -1)) bev(g, p[0] - 9, p[1] - 9, 18, 18, 5, P.dark, 4);
}
export function pteroSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'glide' } = o, dive = pose === 'dive', flap = dive ? 0 : Math.sin(t * 5) * 0.3;
  g.save(); g.translate(x, y); g.scale(s * facing, s); if (dive) g.rotate(0.5);
  const wing = (back) => {
    g.save(); g.translate(0, -14); g.rotate(back ? -flap * 0.7 - 0.15 : flap);
    const bone = dive ? [[10, 0], [-40, -40], [-210, -20]] : [[16, 0], [-10, -110], [-60, -150], [-230, -120]];
    const W = dive ? [[10, 0], [-40, -40], [-210, -20], [-120, 6], [-60, 16]] : [[16, 0], [-10, -110], [-60, -150], [-230, -120], [-180, -70], [-130, -30], [-70, 16]];
    if (back) { g.globalAlpha = 1; membrane(g, W, bone, { ...PT, wing: PT.wingD, wingL: PT.wing, wingD: PT.vein }); }
    else membrane(g, W, bone);
    g.restore();
  };
  wing(true);
  skin(g, [[-84, -36], [-40, -48], [40, -46], [64, -26], [56, 8], [-50, 14], [-88, -4]], PT, { lw: 5, top: 8, under: 8, extra: fuzz });
  for (const k of [0, 1]) leg(g, [[-50 + k * 18, 6], [-80 + k * 18, dive ? 16 : 30], [-104 + k * 18, dive ? 22 : 44]], [14, 11, 9], k ? PT : { ...PT, base: PT.dark, dark: PT.deep }, { dir: -1, toes: 3, toeW: 8, claw: PT.beak });
  tri(g, [-84, -24], [-124, -28], [-86, -6], PT.dark);
  wing(false);
  // head: long beak with a row of small teeth when diving, big swept crest, eye with a brow
  const hx = 74, hy = -40;
  skin(g, ribbon([[46, -24], [62, -34], [hx, hy]], [34, 30, 28]), PT, { lw: 5, top: 0, under: 0, extra: fuzz });
  T.poly(g, [[hx - 24, hy - 24], [hx - 130, hy - 70], [hx - 120, hy - 50], [hx - 60, hy - 24], [hx - 24, hy - 6]]); T.ink(g, PT.crest, 5);
  T.poly(g, [[hx - 40, hy - 22], [hx - 112, hy - 56], [hx - 108, hy - 50], [hx - 40, hy - 16]]); T.ink(g, PT.crestL, 0);
  skin(g, [[hx - 32, hy - 30], [hx + 30, hy - 32], [hx + 40, hy - 10], [hx + 30, hy + 16], [hx - 30, hy + 16]], PT, { lw: 5, top: 8, under: 6, extra: fuzz });
  T.poly(g, [[hx + 32, hy - 14], [hx + 160, hy + 2], [hx + 32, hy + 8]]); T.ink(g, PT.beak, 5); fill(g, hx + 40, hy - 8, 80, 4, '#fff0b0');
  if (dive) { T.poly(g, [[hx + 32, hy + 12], [hx + 138, hy + 34], [hx + 32, hy + 26]]); T.ink(g, PT.beakD, 5); teethRow(g, hx + 44, hx + 120, hy + 10, 6, 1, '#fffbe8', 7); }
  bev(g, hx + 44, hy - 6, 8, 6, 2, PT.beakD, 0);
  dinoEye(g, hx - 8, hy - 24, 26, PT.eye, 'angry', 0.7, PT.deep);
  g.restore();
}
export function pteroFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'glide' } = o, dive = pose === 'dive', flap = dive ? -0.6 : Math.sin(t * 5) * 0.3;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) {
    g.save(); g.scale(sx, 1); g.rotate(-flap);
    const bone = dive ? [[20, -20], [90, -110], [130, -90]] : [[24, -30], [130, -60], [250, -44]];
    const W = dive ? [[20, -20], [90, -110], [130, -90], [70, 10], [30, 24]] : [[24, -30], [130, -60], [250, -44], [200, -6], [130, 18], [40, 26]];
    membrane(g, W, bone);
    g.restore();
  }
  skin(g, [[-34, -54], [34, -54], [42, -20], [34, 50], [-34, 50], [-42, -20]], PT, { lw: 5, top: 8, under: 8, extra: (gg, b) => { fuzz(gg, b); gg.fillStyle = PT.light; gg.fillRect(-14, b[1] + 10, 28, 70); } });
  for (const sx of [-1, 1]) leg(g, [[sx * 16, 44], [sx * 20, 70], [sx * 22, 88]], [14, 11, 9], PT, { dir: sx, toes: 3, toeW: 8, claw: PT.beak });
  const hy = -92;
  T.poly(g, [[-10, hy - 28], [-4, hy - 110], [14, hy - 104], [14, hy - 28]]); T.ink(g, PT.crest, 5); fill(g, -2, hy - 96, 6, 60, PT.crestL);
  skin(g, [[-38, hy - 32], [38, hy - 32], [44, hy], [30, hy + 32], [-30, hy + 32], [-44, hy]], PT, { lw: 5, top: 8, under: 6, extra: fuzz });
  for (const sx of [-1, 1]) dinoEye(g, sx * 20 - 12, hy - 22, 24, PT.eye, 'angry', 0, PT.deep);
  T.poly(g, [[-18, hy + 8], [18, hy + 8], [0, hy + (dive ? 76 : 60)]]); T.ink(g, PT.beak, 5); fill(g, -6, hy + 12, 5, 30, '#fff0b0');
  if (dive) teethRow(g, -12, 12, hy + 14, 3, 1, '#fffbe8', 6);
  g.restore();
}

// ---------- egg and nest (level 49) ----------
export function egg(g, x, y, s = 1, t = 0, crack = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(t * 5) * 0.05);
  T.poly(g, [[-22, -78], [22, -78], [40, -56], [46, -24], [36, 0], [-36, 0], [-46, -24], [-40, -56]]); T.ink(g, '#f4ecd2', 6);
  fill(g, -36, -14, 72, 10, '#d8cca8'); fill(g, -30, -70, 12, 30, '#ffffff');
  for (const [a, b, w] of [[-6, -60, 16], [14, -36, 20], [-28, -30, 14], [8, -16, 12]]) bev(g, a, b, w, w * 0.8, 4, '#5ab89a', 3);
  if (crack) T.line(g, [[-30, -44], [-14, -36], [-4, -48], [10, -38], [26, -46]], 5, INK);
  g.restore();
}
export function nest(g, x, y, s = 1, t = 0, eggs = 2) {
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 300);
  // twig bowl: crossed log blocks, a straw lining, eggs sitting in it
  for (let i = 0; i < 9; i++) { const a = -140 + i * 34, b = -10 - Math.abs(i - 4) * -2; box(g, a - 6, b - 26, 40, 22, i % 2 ? C.bark : '#a87a4a', 4); }
  bev(g, -130, -54, 260, 30, 10, '#e6c46a', 5); for (let k = 0; k < 10; k++) T.line(g, [[-120 + k * 26, -50], [-108 + k * 26, -30]], 3, '#b8922a');
  for (let i = 0; i < eggs; i++) egg(g, -50 + i * 60, -40, 0.8, t + i);
  for (let i = 0; i < 9; i++) { const a = -150 + i * 36; box(g, a, -24 - (i % 2) * 6, 44, 24, i % 2 ? '#a87a4a' : C.bark, 4); fill(g, a + 4, -6 - (i % 2) * 6, 36, 4, C.barkD); }
  g.restore();
}
// mother-bird glow over the nest when the egg is home: a ring of hearts, plays once
export function heart(g, x, y, s = 1, col = '#ff4a6a') { g.save(); g.translate(x, y); g.scale(s, s); T.poly(g, [[0, 18], [-26, -6], [-26, -18], [-16, -26], [-6, -26], [0, -18], [6, -26], [16, -26], [26, -18], [26, -6]]); T.ink(g, col, 4); fill(g, -18, -18, 8, 8, '#ffffff'); g.restore(); }

// ---------- T-Rex: chases on level 48 (no crown), boss on level 50 (crown and a red cape, 'king').
// pose: 'walk' | 'stomp' (a foot slams, the ground wave starts) | 'roar' | 'dizzy' (after a geyser hit: stars, crossed eyes)
export const RX = { base: '#6e8a3e', light: '#90ac56', dark: '#4e6a2c', deep: '#34481e', scale: '#5e7a34', belly: '#e2d096', bellyD: '#bca86a', stripe: '#3a4e22', bump: '#a8b860', eye: '#ffcc2a', gum: '#b83a3a', gumL: '#e0606a', tongue: '#e8707a', tooth: '#fffbe8', scar: '#c8b080', gold: '#ffc83a', goldD: '#c8902a', gem: '#e03a5a', cape: '#c8303a', capeL: '#e8505a', capeD: '#8a1e2a' };
const RXF = { ...RX, base: RX.dark, light: RX.base, dark: RX.deep, scale: RX.deep };
const rexStripes = (g, [x0, y0, x1, y1]) => { for (let x = x0 + 50; x < x1 - 30; x += 70) T.poly(g, [[x, y0], [x + 30, y0], [x + 8, y0 + (y1 - y0) * 0.42], [x - 18, y0 + (y1 - y0) * 0.36]]), T.ink(g, RX.stripe, 0); };
// osteoderm bumps along a polyline: little bevelled studs with a light top
const studs = (g, pts, w) => { for (const [x, y] of pts) { bev(g, x - w / 2, y - w * 0.5, w, w * 0.6, w * 0.2, RX.bump, 4); fill(g, x - w / 2 + 4, y - w * 0.46, w - 8, 4, '#d8e08a'); } };
function rexLeg(g, k, ph, pose, raise, P, bob) {
  const walk = pose === 'walk', sw = walk ? Math.sin(ph + k) * 40 : 0, up = raise ? 110 : walk ? Math.max(0, Math.cos(ph + k)) * 30 : 0;
  // a heavy drumstick thigh, then shin, ankle and a broad foot with three claws
  skin(g, [[-90, -380 + bob], [60, -390 + bob], [100, -320 + bob], [80, -220 + bob], [20, -190 - up * 0.3], [-60, -210], [-100, -290 + bob]], P, { scales: 22, top: 18, under: 18, extra: rexStripes });
  T.line(g, [[-60, -300 + bob], [-20, -260], [40, -250]], 5, P.dark);
  leg(g, [[20 + sw * 0.3, -220], [-10 + sw * 0.7, -100 - up * 0.6], [30 + sw, -10 - up]], [70, 50, 44], P, { dir: 1, toes: 3, toeW: 34, claw: RX.tooth, scales: 16 });
}
function rexHead(g, open, mood, P) {
  // lower jaw: rotates on the hinge; a red mouth with a tongue and a row of teeth
  g.save(); g.rotate(open * 0.5);
  if (open) { T.poly(g, [[0, 30], [250, 40], [240, 70], [10, 70]]); T.ink(g, RX.gum, 0); fill(g, 40, 44, 150, 18, RX.tongue); }
  skin(g, [[-20, 30], [250, 40], [262, 70], [230, 96], [10, 112], [-30, 80]], P, { scales: 16, top: 6, under: 14, belly: [76, RX.belly, RX.bellyD] });
  teethRow(g, 30, 236, 44, 6, -1, RX.tooth, 22);
  fill(g, 20, 40, 220, 6, RX.gumL);
  g.restore();
  if (open) { T.poly(g, [[-6, 30], [250, 40], [250 * Math.cos(open * 0.5) - 40 * Math.sin(open * 0.5), 40 + 250 * Math.sin(open * 0.5)], [0, 70]]); T.ink(g, '#6a1a22', 0); }
  // upper skull: long snout, a heavy brow, cheek muscle, a nose bump, scar over the eye
  const SK = [[-70, -90], [60, -112], [190, -100], [268, -60], [296, 4], [282, 40], [-20, 44], [-90, 0]];
  skin(g, SK, P, { scales: 18, top: 18, under: 0, belly: [26, RX.belly, RX.bellyD], extra: (gg, [x0, y0]) => { for (const [a, b] of [[110, -98], [160, -92], [210, -74]]) T.poly(gg, [[a, b], [a + 22, b + 2], [a + 6, b + 40], [a - 14, b + 36]]), T.ink(gg, RX.stripe, 0); } });
  skin(g, [[-70, -30], [20, -40], [40, 20], [-60, 30]], { ...P, base: P.dark, light: P.base }, { lw: 4, top: 6, under: 0 });
  T.line(g, [[-50, -10], [10, -24]], 4, P.deep); T.line(g, [[-40, 10], [16, -2]], 4, P.deep);
  teethRow(g, 20, 270, 38, 8, 1, RX.tooth, 24);
  bev(g, 240, -46, 30, 18, 6, P.light, 4); bev(g, 252, -26, 18, 12, 4, INK, 0);
  studs(g, [[-40, -100], [0, -114], [190, -104]], 30);
  if (mood === 'dizzy') { T.line(g, [[56, -64], [104, -20]], 8, INK); T.line(g, [[104, -64], [56, -20]], 8, INK); }
  else { dinoEye(g, 56, -66, 48, RX.eye, 'angry', 0.7, P.deep); }
  // brow ridge over the eye and a pale old scar
  T.poly(g, [[30, -92], [140, -84], [140, -66], [30, -72]]); T.ink(g, P.dark, 5); fill(g, 36, -88, 100, 6, P.light);
  T.line(g, [[120, -100], [150, -40]], 5, RX.scar); for (const yy of [-88, -70, -54]) T.line(g, [[124 + (yy + 100) * 0.4, yy], [146 + (yy + 100) * 0.4, yy - 4]], 3, RX.scar);
}
function cape(g, pts, t) {
  // a red royal cape that ripples: a gold-trimmed edge and darker folds
  T.poly(g, pts); T.ink(g, RX.cape, 0);
  g.save(); T.poly(g, pts); g.clip();
  const [x0, y0, x1, y1] = bbox(pts);
  for (let x = x0 + 30; x < x1; x += 60) T.poly(g, [[x, y0], [x + 20, y0], [x + 30 + Math.sin(t * 3 + x) * 10, y1], [x - 4 + Math.sin(t * 3 + x) * 10, y1]]), T.ink(g, RX.capeD, 0);
  fill(g, x0, y0, x1 - x0, 20, RX.capeL);
  g.restore();
  T.poly(g, pts); T.ink(g, null, 6);
  const n = pts.length; T.line(g, [pts[n - 2], pts[n - 1]], 14, INK); T.line(g, [pts[n - 2], pts[n - 1]], 8, RX.gold);
}
export function rexSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'walk', king = 0 } = o, ph = t * 4;
  const stomp = pose === 'stomp', roar = pose === 'roar', dizzy = pose === 'dizzy';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 640);
  const bob = pose === 'walk' ? Math.abs(Math.sin(ph)) * 10 : 0, wob = dizzy ? Math.sin(t * 5) * 0.04 : 0;
  g.rotate(wob);
  g.save(); g.translate(-40, 0); rexLeg(g, Math.PI, ph, pose, false, RXF, bob); g.restore();
  // tail: one thick tapering ribbon, studs along the top, stripes
  const TP = []; for (let i = 0; i <= 7; i++) TP.push([-220 - i * 64, -390 + bob + i * 22 + Math.sin(t * 2 - i * 0.6) * i * 3]);
  const TW = TP.map((_, i) => 150 - i * 18);
  skin(g, ribbon(TP, TW), RX, { scales: 22, top: 16, under: 18, extra: rexStripes });
  studs(g, TP.slice(1, 7).map(([a, b], i) => [a, b - TW[i + 1] / 2 + 4]), 24 - 0);
  if (king) cape(g, [[-60, -500 + bob], [120, -540 + bob], [60, -300 + bob], [-200, -260 + bob], [-300, -300 + bob], [-250, -470 + bob]].map(([a, b], i) => [a + (i > 2 ? Math.sin(t * 3 + i) * 10 : 0), b]), t);
  // body: a deep chest leaning forward, belly plates, studs along the spine, skin folds at the neck
  const BODY = [[-270, -330], [-230, -450], [-60, -520], [80, -540], [220, -500], [270, -400], [240, -300], [160, -240], [-180, -246], [-250, -280]].map(([a, b]) => [a, b + bob]);
  skin(g, BODY, RX, { scales: 26, top: 24, under: 18, belly: [-330 + bob, RX.belly, RX.bellyD], extra: rexStripes });
  studs(g, [[-200, -466], [-140, -496], [-70, -520], [10, -536], [90, -544]].map(([a, b]) => [a, b + bob]), 30);
  for (const d of [0, 22]) T.line(g, [[170 + d, -480 + bob], [200 + d, -400 + bob], [190 + d, -330 + bob]], 5, RX.dark);
  if (king) { T.line(g, [[120, -540 + bob], [240, -490 + bob]], 14, INK); T.line(g, [[120, -540 + bob], [240, -490 + bob]], 8, RX.gold); oct(g, 180, -514 + bob, 18, RX.gem, 4); }
  rexLeg(g, 0, ph, pose, stomp, RX, bob);
  // tiny arms: two segments, a muscle bump, two claws; they wave when roaring
  const aw = roar ? -0.6 : Math.sin(t * 6) * 0.2;
  g.save(); g.translate(200, -390 + bob); g.rotate(aw);
  skin(g, ribbon([[0, 0], [50, 30], [74, 6]], [36, 28, 22]), RX, { lw: 5, top: 6, under: 4 });
  for (const d of [-8, 8]) { T.poly(g, [[70 + d, 0], [80 + d, -4], [86 + d, -26], [74 + d, -14]]); T.ink(g, RX.tooth, 3); }
  g.restore();
  const hx = 210, hy = -560 + bob, open = roar ? 1 : stomp ? 0.45 : 0;
  g.save(); g.translate(hx, hy); rexHead(g, open, dizzy ? 'dizzy' : 'angry', RX); g.restore();
  if (roar) for (let k = 0; k < 3; k++) T.line(g, [[hx + 320 + k * 30, hy + 20 - k * 40], [hx + 370 + k * 30, hy + 10 - k * 50]], 7, '#ffffff');
  if (king) crown(g, hx + 70, hy - 110, 1.1, t);
  if (dizzy) for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(g, hx + 90 + Math.cos(a) * 90, hy - 170 + Math.sin(a) * 26, 1); }
  g.restore();
}
export function rexFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'walk', king = 0 } = o, ph = t * 4;
  const stomp = pose === 'stomp', roar = pose === 'roar', dizzy = pose === 'dizzy';
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 460);
  if (king) cape(g, [[-200, -520], [200, -520], [260, -200], [-260, -200]].map(([a, b], i) => [a + (i > 1 ? Math.sin(t * 3 + i) * 10 : 0), b]), t);
  for (const sx of [-1, 1]) {
    const up = stomp && sx > 0 ? 110 : pose === 'walk' ? Math.max(0, Math.sin(ph + (sx > 0 ? 0 : Math.PI))) * 24 : 0, P = sx < 0 ? RXF : RX;
    skin(g, [[sx * 40, -360], [sx * 190, -350], [sx * 210, -260], [sx * 170, -190], [sx * 70, -190], [sx * 40, -260]], P, { scales: 22, top: 16, under: 16, extra: rexStripes });
    leg(g, [[sx * 130, -200], [sx * 136, -100 - up * 0.6], [sx * 130, -10 - up]], [80, 60, 50], P, { dir: sx, toes: 3, toeW: 34, claw: RX.tooth, scales: 16 });
  }
  skin(g, bevPts(-210, -540, 420, 320, 80), RX, { scales: 26, top: 24, under: 18, extra: (gg, [x0, y0, x1, y1]) => { rexStripes(gg, [x0, y0, x0 + 110, y1]); rexStripes(gg, [x1 - 110, y0, x1, y1]); T.poly(gg, [[-100, y0 + 30], [100, y0 + 30], [120, y1], [-120, y1]]); T.ink(gg, RX.belly, 0); for (let yy = y0 + 60; yy < y1; yy += 40) fill(gg, -110, yy, 220, 6, RX.bellyD); } });
  if (king) { T.line(g, [[-160, -500], [160, -500]], 14, INK); T.line(g, [[-160, -500], [160, -500]], 8, RX.gold); oct(g, 0, -500, 20, RX.gem, 4); }
  const aw = roar ? -0.7 : 0;
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 110, -400); g.scale(sx, 1); g.rotate(aw); skin(g, ribbon([[0, 0], [40, 40], [54, 4]], [34, 26, 20]), RX, { lw: 5, top: 6, under: 4 }); for (const d of [-6, 8]) tri(g, [50 + d, 0], [58 + d, -2], [58 + d, -22], RX.tooth, 3); g.restore(); }
  const hy = -620, open = roar ? 80 : stomp ? 36 : 0;
  // jaw (drops when open), mouth with a tongue and teeth
  skin(g, bevPts(-150, hy - 30 + open * 0.2, 300, 110 + open * 0.6, 30), RX, { scales: 16, top: 0, under: 12, belly: [hy + 30 + open * 0.6, RX.belly, RX.bellyD] });
  if (open) { box(g, -124, hy + 20, 248, open, RX.gum, 5); fill(g, -70, hy + open - 6, 140, 20, RX.tongue); teethRow(g, -116, 116, hy + 20 + open, 6, -1, RX.tooth, 22); }
  // skull: wide, cheek blocks, brows, nostrils, studs
  skin(g, bevPts(-180, hy - 180, 360, 210, 46), RX, { scales: 18, top: 22, under: 0, belly: [hy, RX.belly, RX.bellyD], extra: (gg, [x0, y0, x1]) => { for (const sx of [-1, 1]) T.poly(gg, [[sx * 20, y0], [sx * 50, y0], [sx * 40, y0 + 60], [sx * 14, y0 + 54]]), T.ink(gg, RX.stripe, 0); } });
  for (const sx of [-1, 1]) skin(g, [[sx * 120, hy - 80], [sx * 186, hy - 70], [sx * 190, hy + 10], [sx * 130, hy + 20]], RXF, { lw: 4, top: 6, under: 0 });
  teethRow(g, -140, 140, hy + 26, 8, 1, RX.tooth, 24);
  studs(g, [[-90, hy - 184], [0, hy - 190], [90, hy - 184]], 30);
  for (const sx of [-1, 1]) {
    if (dizzy) { T.line(g, [[sx * 96 - 24, hy - 124], [sx * 96 + 24, hy - 78]], 8, INK); T.line(g, [[sx * 96 + 24, hy - 124], [sx * 96 - 24, hy - 78]], 8, INK); }
    else { dinoEye(g, sx * 96 - 26, hy - 126, 52, RX.eye, 'angry', -sx * 0.4, RX.deep); }
    bev(g, sx * 34 - 10, hy - 24, 20, 14, 4, INK, 0);
  }
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 40, hy - 150], [sx * 150, hy - 140], [sx * 150, hy - 124], [sx * 40, hy - 134]].map(([a, b]) => [a, b + (dizzy ? 0 : (sx > 0 ? 0 : 0))])); T.ink(g, RX.dark, 4); }
  T.line(g, [[60, hy - 160], [96, hy - 96]], 5, RX.scar);
  if (king) crown(g, 0, hy - 190, 1.3, t);
  if (dizzy) for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(g, Math.cos(a) * 130, hy - 240 + Math.sin(a) * 30, 1); }
  g.restore();
}
export function crown(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const C0 = [[-80, 0], [-80, -50], [-50, -26], [-26, -70], [0, -34], [26, -70], [50, -26], [80, -50], [80, 0]];
  T.poly(g, C0); T.ink(g, RX.gold, 6);
  g.save(); T.poly(g, C0); g.clip(); fill(g, -80, -80, 20, 80, RX.goldD); fill(g, -76, -16, 152, 16, RX.goldD); fill(g, -60, -40, 120, 4, '#fff0a0'); g.restore();
  T.poly(g, C0); T.ink(g, null, 6);
  for (const a of [-80, -26, 26, 80]) bev(g, a - 8, a % 52 ? -78 : -58, 16, 16, 5, '#fff0a0', 3);
  oct(g, 0, -20, 15, RX.gem, 4); fill(g, -7, -28, 6, 6, '#ffffff');
  for (const a of [-50, 50]) { bev(g, a - 9, -26, 18, 16, 4, '#5ad0ff', 3); fill(g, a - 5, -23, 4, 4, '#ffffff'); }
  if (Math.sin(t * 3) > 0.6) star(g, 60, -70, 0.4);
  g.restore();
}
export function star(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); T.poly(g, [[0, -24], [8, -8], [24, -8], [12, 4], [16, 22], [0, 12], [-16, 22], [-12, 4], [-24, -8], [-8, -8]]); T.ink(g, '#ffe14a', 4); g.restore(); }

// ---------- stomp wave and falling rocks (levels 48, 50) ----------
// the ground wave: a low ridge of dirt blocks rolling along the floor with dust above it; p 0..1 = how far it got
export function stompWave(g, x, y, dir = 1, t = 0, h = 1) {
  g.save(); g.translate(x, y); g.scale(dir, 1);
  for (let i = 0; i < 5; i++) { const hh = (60 - Math.abs(i - 3) * 16) * h, w = 40; box(g, -100 + i * 40, -hh, w, hh, i % 2 ? C.sand : C.sandL, 5); fill(g, -96 + i * 40, -hh + 4, 8, hh - 8, C.sandD); }
  for (let i = 0; i < 6; i++) { const p = (t * 2 + i / 6) % 1; g.save(); g.globalAlpha = 0.7 * (1 - p); oct(g, -80 + i * 34 - p * 40, -60 * h - p * 70, 18 + p * 20, '#e8c89a', 0); g.restore(); }
  for (let k = 0; k < 3; k++) T.line(g, [[110 + k * 26, -20 - k * 12], [140 + k * 26, -30 - k * 12]], 6, '#ffffff');
  g.restore();
}
export function shakeLines(g, x, y, w = 300) { for (let k = 0; k < 4; k++) { const yy = y - k * 20; T.line(g, [[x - w / 2 - 20 - k * 10, yy], [x - w / 2 - 50 - k * 10, yy - 10]], 6, '#ffffff'); T.line(g, [[x + w / 2 + 20 + k * 10, yy], [x + w / 2 + 50 + k * 10, yy - 10]], 6, '#ffffff'); } }
export function rock(g, x, y, s = 1, spin = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(spin);
  oct(g, 0, 0, 46, C.sandD, 6, 40); fill(g, -40, -10, 12, 30, C.sandDD); fill(g, -20, -34, 40, 10, C.sandL); fill(g, -10, 0, 30, 8, C.red);
  g.restore();
}
export function fallShadow(g, x, y, k = 1) { g.save(); g.globalAlpha = 0.35 + 0.4 * k; g.fillStyle = '#3a1a10'; g.fillRect(x - 50 * k - 10, y - 10, 100 * k + 20, 20); g.restore(); }
