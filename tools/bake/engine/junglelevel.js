// World 7 «Джунглі й вулкан»: background layers, tiles, foes, props and the boss Stone Totem.
// Same build as citylevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
export function oct(g, x, y, r, fillc, lw = 6, ry = r) { const k = 0.41; T.poly(g, [[x - r * k, y - ry], [x + r * k, y - ry], [x + r, y - ry * k], [x + r, y + ry * k], [x + r * k, y + ry], [x - r * k, y + ry], [x - r, y + ry * k], [x - r, y - ry * k]]); T.ink(g, fillc, lw); }
const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
function shaded(g, pts, base, bands, lw = 7) {
  T.poly(g, pts); T.ink(g, base, lw);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
const bev = (g, x, y, w, h, c, col, lw = 6) => { T.poly(g, bevPts(x, y, w, h, c)); T.ink(g, col, lw); };

// ---------- palette ----------
export const C = {
  leaf: '#3f9a3a', leafD: '#2b7030', leafL: '#74c84e', leafY: '#a8d850',
  dirt: '#8a5a34', dirtD: '#6a4224', dirtL: '#a8744a',
  stone: '#8c917c', stoneD: '#6a6f5c', stoneL: '#aeb39a', moss: '#5aa83a', mossL: '#86cc52',
  wood: '#a8703a', woodD: '#7a4e26', woodL: '#c88f52', rope: '#d8b46a', ropeD: '#a8843e',
  mud: '#5e4a2a', mudL: '#7a6438', water: '#2f9aa0', waterL: '#7ad4d0', waterD: '#1e6e78',
  flower: '#ff5a7a', flowerY: '#ffd23f' };

// ---------- background layers ----------
// backgrounds sit behind a warm green haze, so platforms and foes stay the brightest, most contrasted thing on screen
export function dimBg(g, col = 'rgba(34,70,44,.30)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
// a leafy crown made of bevelled blocks: light tops, dark bottoms, so it reads as a bush of cubes, not a ball
function crown(g, cx, cy, w, h, col, colL, colD, seed, lw = 5) {
  const r = rnd(seed), n = 9 + Math.floor(r() * 4), parts = [];
  for (let i = 0; i < n; i++) { const pw = w * (0.24 + r() * 0.16), ph = h * (0.3 + r() * 0.16), k = i / (n - 1), ax = cx - w / 2 + k * (w - pw), lift = Math.sin(k * Math.PI) * h * 0.35; parts.push([ax + (r() - 0.5) * pw * 0.4, cy + h / 2 - ph - lift - r() * h * 0.25, pw, ph]); }
  parts.sort((a, b) => a[1] - b[1]);
  for (const [x, y, pw, ph] of parts) {
    shaded(g, bevPts(x, y, pw, ph, Math.min(pw, ph) * 0.22), col, [[x, y, pw, ph * 0.2, colL], [x, y + ph * 0.74, pw, ph * 0.26, colD]], lw);
    for (const f of [0.2, 0.55, 0.85]) if (r() < 0.6) { const lx = x + pw * f, ly = y + ph; T.poly(g, [[lx - 10, ly - 4], [lx + 10, ly - 4], [lx + 4, ly + 16], [lx - 4, ly + 16]]); T.ink(g, colD, lw ? 4 : 0); }
  }
}
export function jungleSky(g, t) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#7cc8c0', '#a8dcc4', '#d8ecc0', '#eef0c8']); g.fillRect(0, 0, 1920, 1080);
  T.sunGlow(g, 420, 160, 280, '#fff4c8', 0.7); oct(g, 420, 160, 64, '#fff6d4', 0);
  T.cumulus(g, 900 + (t * 10) % 60, 110, 220, 5, null, 0.8); T.cumulus(g, 1500, 70, 160, 9, null, 0.8);
}
// far: the volcano with a lazy smoke plume and two hazy rows of canopy
export function jungleFar(g, t, base = 760) {
  const vx = 1480;
  T.poly(g, [[vx - 420, base], [vx - 120, base - 380], [vx - 60, base - 400], [vx + 60, base - 400], [vx + 120, base - 380], [vx + 420, base]]); T.ink(g, '#8a8a90', 0);
  T.poly(g, [[vx - 420, base], [vx - 120, base - 380], [vx - 60, base - 400], [vx - 20, base - 400], [vx - 140, base]]); T.ink(g, '#9c9ca2', 0);
  T.poly(g, [[vx - 60, base - 400], [vx + 60, base - 400], [vx + 40, base - 360], [vx + 10, base - 380], [vx - 20, base - 350], [vx - 46, base - 372]]); T.ink(g, '#e8804a', 0);
  for (let i = 0; i < 6; i++) { const k = (t * 0.25 + i / 6) % 1, sz = 50 + k * 110; g.save(); g.globalAlpha = 0.55 * (1 - k); bev(g, vx - sz / 2 + k * 120, base - 420 - k * 340 - sz, sz, sz * 0.8, sz * 0.2, '#b4b0b0', 0); g.restore(); }
  const rows = [[base - 150, '#78a888', '#8cbc98', '#64947a', 11], [base - 60, '#5e9a6c', '#76b082', '#4c8458', 23]];
  for (const [y, c, l, d, seed] of rows) { const r = rnd(seed); for (let x = -80; x < 2000; x += 120 + r() * 60) crown(g, x, y, 200 + r() * 80, 150 + r() * 50, c, l, d, seed + x | 0, 0); fill(g, 0, y + 40, 1920, 400, c); }
  g.fillStyle = 'rgba(220,236,210,.3)'; g.fillRect(0, base - 260, 1920, 360);
}
// a hanging liana for the background: short slanted links with small leaves (decor only)
function bgVine(g, x, y0, len, t, seed) {
  const r = rnd(seed); let px = x, py = y0;
  for (let k = 0; k < len; k += 34) {
    const sw = Math.sin(t * 1.2 + seed) * k * 0.02, nx = x + sw, ny = y0 + k + 34;
    T.line(g, [[px, py], [nx, ny]], 8, '#4a6a2a'); T.line(g, [[px, py], [nx, ny]], 3, '#6a8a3a');
    if (r() < 0.6) { const sd = r() < 0.5 ? -1 : 1; T.poly(g, [[nx, ny - 10], [nx + sd * 26, ny - 22], [nx + sd * 34, ny - 10], [nx + sd * 20, ny]]); T.ink(g, '#5aa83a', 3); }
    px = nx; py = ny;
  }
}
// a big fern: stepped fronds fanning out of the ground
function fern(g, x, y, s, col, colL, flip = 1) {
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  for (const [a, L] of [[-1.15, 150], [-0.6, 190], [0, 170], [0.55, 185], [1.1, 140]]) {
    g.save(); g.rotate(a);
    T.poly(g, [[-8, 0], [8, 0], [8, -L * 0.3], [26, -L * 0.36], [8, -L * 0.5], [22, -L * 0.62], [6, -L * 0.74], [12, -L * 0.88], [0, -L], [-12, -L * 0.88], [-6, -L * 0.74], [-22, -L * 0.62], [-8, -L * 0.5], [-26, -L * 0.36], [-8, -L * 0.3]]);
    T.ink(g, col, 4); fill(g, -3, -L * 0.9, 6, L * 0.9, colL); g.restore();
  }
  g.restore();
}
// big tree: trunk with bark bands and buttress roots, a crown of leaf blocks on top
function bigTree(g, x, groundY, w, top, seed) {
  shaded(g, [[x - 40, groundY], [x, groundY - 90], [x, top], [x + w, top], [x + w, groundY - 90], [x + w + 40, groundY]], '#7a5a3a',
    [[x - 40, top, 34, groundY - top, '#5e4428'], [x + w - 16, top, 20, groundY - top, '#94704a']], 6);
  for (let y = top + 60; y < groundY - 40; y += 70) { fill(g, x + 12, y, w * 0.4, 6, '#5e4428'); fill(g, x + w * 0.5, y + 32, w * 0.35, 6, '#5e4428'); }
  crown(g, x + w / 2, top - 20, w * 4.2, 230, C.leaf, C.leafL, C.leafD, seed);
}
// a ruined temple step-pyramid half hidden in leaves
function ruin(g, x, groundY) {
  for (let k = 0; k < 4; k++) { const w = 420 - k * 90, h = 70; shaded(g, [[x - w / 2, groundY - k * h - h], [x + w / 2, groundY - k * h - h], [x + w / 2, groundY - k * h], [x - w / 2, groundY - k * h]], C.stone, [[x - w / 2, groundY - k * h - h, w, 10, C.stoneL], [x - w / 2, groundY - k * h - h, 24, h, C.stoneD]], 5); }
  box(g, x - 36, groundY - 340, 72, 60, '#3a3a30', 5); fill(g, x - 70, groundY - 290, 140, 14, C.moss);
  for (const [a, b] of [[-180, -60], [120, -130], [-60, -200]]) { fill(g, x + a, groundY + b, 60, 12, C.moss); fill(g, x + a + 10, groundY + b + 12, 10, 22, C.moss); }
}
export function jungleMid(g, t, groundY) {
  ruin(g, 1000, groundY);
  bigTree(g, 120, groundY, 120, 230, 31); bigTree(g, 1580, groundY, 140, 200, 47); bigTree(g, 660, groundY, 90, 300, 53);
  for (const [x, len, s] of [[340, 380, 3], [520, 300, 7], [880, 420, 11], [1300, 340, 13], [1460, 260, 17], [1820, 360, 19]]) bgVine(g, x, 120, len, t, s);
  const r = rnd(61);
  for (let x = -60; x < 1980; x += 220 + r() * 140) fern(g, x, groundY + 10, 0.6 + r() * 0.35, r() < 0.5 ? '#3a7e36' : '#45903a', '#62aa48', r() < 0.5 ? 1 : -1);
  for (const [x, y] of [[300, groundY - 60], [760, groundY - 90], [1240, groundY - 50], [1700, groundY - 80]]) { for (const [a, b] of [[-14, 0], [14, 0], [0, -14], [0, 14]]) box(g, x + a - 9, y + b - 9, 18, 18, C.flower, 3); box(g, x - 7, y - 7, 14, 14, C.flowerY, 3); }
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
// grass blades are stepped teeth, moss hangs in short drips, stone has a carved square spiral
function glyph(g, cx, cy, col) { T.line(g, [[cx - 18, cy + 18], [cx - 18, cy - 18], [cx + 18, cy - 18], [cx + 18, cy + 10], [cx - 8, cy + 10], [cx - 8, cy - 6], [cx + 6, cy - 6]], 5, col); }
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const dirt = () => { box(g, 0, 0, S, S, C.dirt, lw); for (const [a, b, w, h] of [[12, 30, 14, 10], [56, 44, 12, 8], [30, 70, 16, 10], [72, 78, 10, 8]]) { fill(g, a, b, w, h, C.dirtL); fill(g, a, b + h, w, 4, C.dirtD); } T.line(g, [[60, 20], [70, 34], [82, 36]], 4, C.dirtD); };
  const stone = () => { box(g, 0, 0, S, S, C.stone, lw); fill(g, 3, 3, S - 6, 8, C.stoneL); fill(g, 3, 3, 8, S - 6, C.stoneD); fill(g, 3, S - 12, S - 6, 9, C.stoneD); };
  if (kind === 'grassTop') {
    dirt(); box(g, 0, 0, S, 24, C.leaf, lw); fill(g, 3, 3, S - 6, 6, C.leafL);
    for (const [a, h] of [[4, 12], [26, 18], [48, 10], [70, 16]]) { T.poly(g, [[a, 22], [a + 18, 22], [a + 14, 22 + h], [a + 4, 22 + h]]); T.ink(g, C.leaf, 4); }
    for (const [a, h] of [[12, 14], [40, 10], [64, 12], [86, 12]]) { T.poly(g, [[a - 4, 0], [a, -h], [a + 4, 0]]); T.ink(g, C.leafL, 3); }
  } else if (kind === 'dirt') dirt();
  else if (kind === 'templeTop') {
    stone(); glyph(g, 48, 56, C.stoneD); box(g, 0, 0, S, 16, C.moss, lw); fill(g, 3, 3, S - 6, 5, C.mossL);
    for (const [a, h] of [[8, 18], [30, 10], [58, 22], [80, 12]]) { box(g, a, 14, 12, h, C.moss, 3); }
  } else if (kind === 'temple') { stone(); glyph(g, 48, 50, C.stoneD); fill(g, 0, 46, 6, 6, C.stoneD); }
  else if (kind === 'plank') {
    // crown bridge: planks on two ropes, half a tile high so it reads as thin and walkable
    T.line(g, [[0, -34], [S / 2, -26], [S, -34]], 5, C.rope); for (const k of [0, S / 2]) T.line(g, [[k + 2, k ? -26 : -34], [k + 2, 8]], 4, C.ropeD);
    T.line(g, [[0, 6], [S, 6]], 6, C.ropeD);
    for (let k = 0; k < 3; k++) { const bx = 2 + k * 32; shaded(g, [[bx, 8], [bx + 30, 8], [bx + 30, 34], [bx, 34]], C.wood, [[bx, 8, 30, 6, C.woodL], [bx, 28, 30, 6, C.woodD]], 4); fill(g, bx + 13, 18, 4, 4, C.woodD); }
    T.line(g, [[0, 30], [S, 30]], 5, C.rope);
  } else if (kind === 'branch') {
    shaded(g, [[0, 10], [S, 6], [S, 40], [0, 44]], C.wood, [[0, 6, S, 9, C.woodL], [0, 34, S, 10, C.woodD]], lw);
    T.line(g, [[18, 24], [44, 22]], 4, C.woodD); T.line(g, [[60, 28], [84, 26]], 4, C.woodD);
    for (const [a, sd] of [[10, -1], [52, 1], [78, -1]]) { T.poly(g, [[a, 10], [a + 20 * sd + 10, -8], [a + 30 * sd + 10, 2], [a + 14 * sd + 10, 12]]); T.ink(g, C.leafL, 3); }
  } else if (kind === 'mud') {
    box(g, 0, 0, S, S, C.mud, lw); box(g, 0, 0, S, 26, '#55602a', lw); fill(g, 3, 3, S - 6, 6, '#7e8a3e'); fill(g, 16, 14, 22, 4, '#9aa84e'); fill(g, 58, 18, 18, 4, '#9aa84e');
    const b = (t * 1.5) % 1; for (const [a, ph] of [[24, 0], [66, 0.5]]) { const k = (b + ph) % 1; g.save(); g.globalAlpha = 1 - k; bev(g, a - 8, 12 - k * 12, 16, 12, 4, '#8a9a4a', 3); g.restore(); }
    for (const [a, c] of [[14, 56], [52, 70], [76, 48]]) fill(g, a, c, 12, 8, '#4a3a20');
  } else if (kind === 'river' || kind === 'riverDeep') {
    // seamless river body for the raft level: no outline, so a row of these reads as one stream
    fill(g, 0, 0, S, S, kind === 'river' ? C.water : '#24808a');
    if (kind === 'river') { fill(g, 0, 0, S, 12, C.waterL); fill(g, 0, 12, S, 4, '#5ac0c0'); }
    for (const [a, c, w] of [[8, 34, 30], [52, 58, 34], [20, 80, 26]]) fill(g, a, c, w, 5, kind === 'river' ? 'rgba(160,230,226,.7)' : 'rgba(120,200,200,.4)');
  } else if (kind === 'water') {
    box(g, 0, 0, S, S, C.water, lw); fill(g, 3, 3, S - 6, 10, C.waterL);
    const w = Math.sin(t * 3) * 6; for (const [a, c] of [[14, 34], [54, 58], [24, 78]]) fill(g, a + w, c, 26, 5, C.waterL); fill(g, 3, S - 16, S - 6, 13, C.waterD);
  }
  g.restore();
}

// ---------- foes ----------
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
function blockEye(g, x, y, w, h, iris, look = 0, angry = 0) {
  box(g, x, y, w, h, '#ffffff', 5);
  const iw = w * 0.5, ih = h * 0.74, ix = x + (w - iw) / 2 + look * w * 0.16, iy = y + h * 0.13;
  fill(g, ix, iy, iw, ih, angry ? '#ff4a3a' : iris); fill(g, ix + iw * 0.25, iy + ih * 0.2, iw * 0.5, ih * 0.6, INK); fill(g, ix + 2, iy + 2, iw * 0.3, iw * 0.3, '#ffffff');
}
const shadow = (g, w) => { g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-w / 2, -6, w, 12); };

// coconut: an octagon shell with fibre ticks and three «eyes» on the cap
export function coconut(g, x, y, r = 30, spin = 0) {
  g.save(); g.translate(x, y); g.rotate(spin);
  oct(g, 0, 0, r, '#7a4a26', 5); oct(g, -r * 0.18, -r * 0.2, r * 0.55, '#9a6234', 0);
  for (const [a, b] of [[-0.6, 0.5], [0.3, 0.7], [0.65, -0.1], [-0.2, -0.65]]) T.line(g, [[a * r, b * r], [a * r * 0.7, b * r * 0.7]], 3, '#4e2e14');
  for (const [a, b] of [[-0.22, -0.42], [0.18, -0.42], [0, -0.14]]) fill(g, a * r - 4, b * r - 4, 8, 8, '#3a200e');
  g.restore();
}

// ---------- monkey: cheeky, knuckle-walks, throws coconuts from branches ----------
const MK = { fur: '#7a4a2a', furD: '#5a341c', furL: '#9c6a40', face: '#f0c890', faceD: '#d0a06a', mouth: '#5a1e1e', eye: '#7ad04a' };
function monkeyTail(g, sw, dir = 1) {
  [[60, -70, 34, 28], [92, -90, 30, 28], [116, -118, 28, 28], [126, -152, 26, 30], [118, -186, 26, 26], [92, -200, 28, 24], [74, -182, 22, 22]]
    .forEach(([a, b, w, h], i) => { const xx = a + (i > 2 ? sw * (i - 2) * 0.25 : 0); box(g, dir > 0 ? xx : -xx - w, b, w, h, i % 2 ? MK.furD : MK.fur, 5); });
}
function monkeyHead(g, hx, hy, o) {
  const { side = 0, look = 0, grin = 1 } = o;
  if (!side) {
    for (const sx of [-1, 1]) { bev(g, hx + sx * 100 - 30, hy - 112, 60, 62, 12, MK.fur, 6); bev(g, hx + sx * 100 - 18, hy - 100, 36, 38, 8, MK.face, 4); }
    shaded(g, bevPts(hx - 96, hy - 176, 192, 176, 34), MK.fur, [[hx - 100, hy - 180, 200, 16, MK.furL], [hx - 100, hy - 180, 28, 180, MK.furD]]);
    // stepped hair tuft
    T.poly(g, [[hx - 34, hy - 176], [hx - 34, hy - 198], [hx - 12, hy - 198], [hx - 12, hy - 214], [hx + 12, hy - 214], [hx + 12, hy - 196], [hx + 30, hy - 196], [hx + 30, hy - 176]]); T.ink(g, MK.fur, 5);
    // face mask: two eye lobes joined over the muzzle
    T.poly(g, [[hx - 80, hy - 138], [hx - 64, hy - 150], [hx - 10, hy - 150], [hx, hy - 138], [hx + 10, hy - 150], [hx + 64, hy - 150], [hx + 80, hy - 138], [hx + 80, hy - 84], [hx + 62, hy - 10], [hx - 62, hy - 10], [hx - 80, hy - 84]]); T.ink(g, MK.face, 6);
    fill(g, hx - 60, hy - 30, 120, 14, MK.faceD);
    blockEye(g, hx - 66, hy - 134, 52, 46, MK.eye, look); blockEye(g, hx + 14, hy - 134, 52, 46, MK.eye, look);
    T.poly(g, [[hx - 70, hy - 148], [hx - 14, hy - 142], [hx - 14, hy - 132], [hx - 70, hy - 138]]); T.ink(g, MK.furD, 0);
    T.poly(g, [[hx + 70, hy - 152], [hx + 14, hy - 142], [hx + 14, hy - 132], [hx + 70, hy - 142]]); T.ink(g, MK.furD, 0);
    fill(g, hx - 14, hy - 80, 8, 8, MK.furD); fill(g, hx + 6, hy - 80, 8, 8, MK.furD);
    if (grin) { T.poly(g, [[hx - 44, hy - 62], [hx + 44, hy - 62], [hx + 34, hy - 36], [hx - 34, hy - 36]]); T.ink(g, MK.mouth, 5); fill(g, hx - 36, hy - 60, 72, 10, '#fff8e8'); fill(g, hx - 18, hy - 46, 36, 8, '#ff7a8a'); }
    else T.line(g, [[hx - 30, hy - 50], [hx + 30, hy - 50]], 6, INK);
  } else {
    // side: head faces +x, muzzle sticks out, one ear at the back
    bev(g, hx - 92, hy - 116, 56, 60, 12, MK.fur, 6); bev(g, hx - 82, hy - 106, 34, 38, 8, MK.face, 4);
    shaded(g, bevPts(hx - 70, hy - 176, 160, 176, 32), MK.fur, [[hx - 74, hy - 180, 170, 16, MK.furL], [hx - 74, hy - 180, 26, 180, MK.furD]]);
    T.poly(g, [[hx - 30, hy - 176], [hx - 30, hy - 198], [hx - 8, hy - 198], [hx - 8, hy - 212], [hx + 14, hy - 212], [hx + 14, hy - 194], [hx + 30, hy - 194], [hx + 30, hy - 176]]); T.ink(g, MK.fur, 5);
    T.poly(g, [[hx + 10, hy - 150], [hx + 80, hy - 150], [hx + 96, hy - 136], [hx + 96, hy - 92], [hx + 130, hy - 84], [hx + 136, hy - 40], [hx + 112, hy - 10], [hx + 6, hy - 10], [hx - 6, hy - 70], [hx + 10, hy - 92]]); T.ink(g, MK.face, 6);
    fill(g, hx + 10, hy - 30, 110, 14, MK.faceD);
    blockEye(g, hx + 30, hy - 134, 52, 46, MK.eye, 1);
    T.poly(g, [[hx + 22, hy - 150], [hx + 86, hy - 142], [hx + 86, hy - 132], [hx + 22, hy - 138]]); T.ink(g, MK.furD, 0);
    fill(g, hx + 118, hy - 76, 8, 8, MK.furD);
    if (grin) { T.poly(g, [[hx + 64, hy - 58], [hx + 134, hy - 52], [hx + 116, hy - 30], [hx + 70, hy - 34]]); T.ink(g, MK.mouth, 5); fill(g, hx + 70, hy - 54, 60, 9, '#fff8e8'); }
  }
}
function monkeyHand(g, x, y, col = MK.face) { bev(g, x - 26, y - 22, 52, 44, 10, col, 5); for (const k of [-12, 0, 12]) fill(g, x + k - 2, y - 22, 4, 12, MK.faceD); }
function monkeyFoot(g, x, dir) { bev(g, x - 34 + dir * 8, -26, 68, 26, 8, MK.face, 5); for (const k of [-10, 6]) fill(g, x + k * dir - 2, -16, 4, 14, MK.faceD); }

// throw: 0 = holding the coconut at the chest, 1 = arm back over the head
export function monkeyFront(g, o) {
  const { x, y, s = 1, t = 0, coco = 1, throw: th = 0 } = o, br = Math.round(Math.sin(t * 4) * 4), sw = Math.sin(t * 3) * 10;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 260);
  monkeyTail(g, sw, 1);
  for (const sx of [-1, 1]) { seg(g, [sx * 46, -118], [sx * 70, -64], 44, MK.furD); seg(g, [sx * 70, -64], [sx * 58, -22], 40, MK.furD); monkeyFoot(g, sx * 60, sx); }
  const BODY = [[-60, -100], [-86, -140], [-90, -246], [-62, -280], [62, -280], [90, -246], [86, -140], [60, -100]];
  shaded(g, BODY, MK.fur, [[-100, -284, 200, 14, MK.furL], [-100, -284, 30, 190, MK.furD], [-100, -126, 200, 30, MK.furD]]);
  shaded(g, bevPts(-50, -250, 100, 130, 22), MK.face, [[-54, -134, 108, 16, MK.faceD]], 5);
  // left arm hangs long, knuckles near the ground
  seg(g, [-80, -262], [-120, -170], 40, MK.fur); seg(g, [-120, -170], [-124, -80], 36, MK.fur); monkeyHand(g, -124, -66);
  if (th) { seg(g, [80, -262], [126, -332], 40, MK.fur); seg(g, [126, -332], [104, -410], 36, MK.fur); monkeyHand(g, 104, -420); if (coco) coconut(g, 104, -462, 34, 0.3); }
  else { seg(g, [80, -262], [112, -196], 40, MK.fur); seg(g, [112, -196], [40, -176], 36, MK.fur); if (coco) coconut(g, 22, -196, 36, 0.2); monkeyHand(g, 40, -170); }
  monkeyHead(g, 0, -262 + br, { look: 0 });
  g.restore();
}
// pose: 'walk' knuckle-walk on all fours, 'throw' upright with the arm back, 'sit' on a branch, feet hanging
export function monkeySide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'walk', coco = 1 } = o, ph = t * 10, k1 = pose === 'walk' ? Math.sin(ph) * 12 : 0, k2 = -k1, sw = Math.sin(t * 3) * 10;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, pose === 'walk' ? 300 : 220);
  if (pose === 'walk') {
    monkeyTail(g, sw, -1);
    seg(g, [-60, -130], [-80 + k1, -70], 44, MK.furD); seg(g, [-80 + k1, -70], [-60 + k1, -22], 40, MK.furD); monkeyFoot(g, -54 + k1, 1);
    seg(g, [70, -190], [96 + k2, -100], 40, MK.furD); seg(g, [96 + k2, -100], [100 + k2, -26], 36, MK.furD); monkeyHand(g, 104 + k2, -20, MK.faceD);
    const BODY = [[-96, -110], [-110, -170], [-80, -214], [70, -246], [112, -210], [104, -150], [60, -120]];
    shaded(g, BODY, MK.fur, [[-120, -250, 240, 18, MK.furL], [-120, -250, 34, 150, MK.furD], [-120, -134, 240, 30, MK.furD]]);
    T.poly(g, [[-70, -128], [50, -136], [60, -120], [-80, -112]]); T.ink(g, MK.face, 4);
    seg(g, [-40, -132], [-48 + k2, -70], 44, MK.fur); seg(g, [-48 + k2, -70], [-30 + k2, -22], 40, MK.fur); monkeyFoot(g, -24 + k2, 1);
    seg(g, [80, -200], [112 + k1, -110], 40, MK.fur); seg(g, [112 + k1, -110], [124 + k1, -28], 36, MK.fur); monkeyHand(g, 128 + k1, -20);
    monkeyHead(g, 112, -196 + Math.abs(Math.sin(ph)) * 4, { side: 1 });
  } else if (pose === 'throw') {
    monkeyTail(g, sw, -1);
    seg(g, [-40, -118], [-70, -64], 44, MK.furD); seg(g, [-70, -64], [-56, -22], 40, MK.furD); monkeyFoot(g, -50, 1);
    if (coco) coconut(g, -150, -440, 34, 0.4);
    seg(g, [-30, -262], [-90, -340], 40, MK.furD); seg(g, [-90, -340], [-140, -400], 36, MK.furD); monkeyHand(g, -146, -408, MK.faceD);
    const BODY = [[-56, -100], [-80, -140], [-84, -246], [-50, -282], [56, -282], [84, -246], [80, -140], [56, -100]];
    shaded(g, BODY, MK.fur, [[-100, -286, 200, 14, MK.furL], [-100, -286, 30, 190, MK.furD], [-100, -126, 200, 30, MK.furD]]);
    T.poly(g, [[20, -250], [70, -240], [70, -130], [20, -120]]); T.ink(g, MK.face, 5);
    seg(g, [20, -118], [50, -64], 44, MK.fur); seg(g, [50, -64], [40, -22], 40, MK.fur); monkeyFoot(g, 46, 1);
    seg(g, [40, -260], [110, -220], 40, MK.fur); seg(g, [110, -220], [150, -168], 36, MK.fur); monkeyHand(g, 156, -160);
    monkeyHead(g, 10, -262, { side: 1 });
  }
  g.restore();
}

// ---------- frog: hops at Sava; sits low, springs high. Blue like a poison frog, so it pops off the green jungle ----------
const FR = { body: '#3aa8f0', dark: '#2a78c0', light: '#8ad4ff', belly: '#ffe27a', bellyD: '#e8bc4a', spot: '#1e3a7a', foot: '#ff9a3a', footD: '#d8701a', mouth: '#1e3a14', eye: '#ffb02a' };
function frogFoot(g, x, y, w, dir = 1) {
  bev(g, x - w / 2, y - 18, w, 18, 6, FR.foot, 5);
  for (const k of [-0.5, 0, 0.5]) { const tx = x + k * w * 0.8 + dir * w * 0.12; box(g, tx - 8, y - 12, 16, 12, FR.foot, 4); }
}
// inner: the side of the eye nearest the middle of the face; the heavy lid slopes down to it, so the frog scowls
function frogEye(g, cx, top, look, inner) {
  shaded(g, bevPts(cx - 38, top, 76, 70, 14), FR.body, [[cx - 40, top, 80, 12, FR.light]], 6);
  blockEye(g, cx - 28, top + 12, 56, 46, '#ff4a3a', look);
  const o = cx - inner * 32, n = cx + inner * 32;
  T.poly(g, [[o, top + 8], [n, top + 8], [n, top + 40], [o, top + 22]]); T.ink(g, FR.dark, 5);
  T.poly(g, [[o - inner * 6, top - 4], [n + inner * 4, top + 18], [n + inner * 4, top + 30], [o - inner * 6, top + 8]]); T.ink(g, INK, 0);
}
function grimace(g, pts, teeth) {
  T.poly(g, pts); T.ink(g, FR.mouth, 6);
  for (const [a, b] of teeth) { T.poly(g, [[a - 9, b], [a + 9, b], [a, b + 14]]); T.ink(g, '#fff8e8', 3); }
}
// jump: 0 sits, 1 mid-air with legs stretched
export function frogFront(g, o) {
  const { x, y, s = 1, t = 0, jump = 0 } = o, lift = jump ? 150 : 0, br = Math.round(Math.sin(t * 5) * 3);
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, jump ? 160 : 280);
  g.translate(0, -lift);
  if (jump) {
    for (const sx of [-1, 1]) { seg(g, [sx * 70, -60], [sx * 100, 20], 40, FR.dark); seg(g, [sx * 100, 20], [sx * 80, 90], 34, FR.dark); frogFoot(g, sx * 84, 112, 70, sx); }
    for (const sx of [-1, 1]) { seg(g, [sx * 80, -110], [sx * 140, -190], 30, FR.body); bev(g, sx * 140 - 22, -214, 44, 30, 8, FR.foot, 5); }
  } else {
    for (const sx of [-1, 1]) { shaded(g, bevPts(sx * 128 - 54, -110, 108, 96, 20), FR.body, [[sx * 128 - 56, -112, 112, 14, FR.light], [sx * 128 - 56, -36, 112, 24, FR.dark]], 6); frogFoot(g, sx * 150, 0, 86, sx); }
  }
  const BODY = [[-112, -14], [-130, -60], [-124, -150], [-90, -178], [90, -178], [124, -150], [130, -60], [112, -14]];
  shaded(g, BODY, FR.body, [[-140, -182, 280, 16, FR.light], [-140, -182, 30, 180, FR.dark]]);
  shaded(g, bevPts(-78, -98, 156, 84, 22), FR.belly, [[-80, -30, 160, 18, FR.bellyD]], 5);
  for (const [a, b, w] of [[-104, -140, 22], [86, -128, 18], [-96, -84, 16], [92, -76, 18]]) bev(g, a, b, w, w, 5, FR.spot, 0);
  if (!jump) for (const sx of [-1, 1]) { box(g, sx * 96 - 14, -54, 28, 42, FR.dark, 5); bev(g, sx * 96 - 26, -18, 52, 18, 6, FR.foot, 5); }
  // wide mouth: a long flat line that turns up at the ends, pink cheeks under the eyes
  grimace(g, [[-104, -110], [-88, -134], [88, -134], [104, -110], [70, -118], [-70, -118]], [[-56, -132], [-20, -132], [20, -132], [56, -132]]);
  frogEye(g, -62, -232 + br, 0, 1); frogEye(g, 62, -232 + br, 0, -1);
  g.restore();
}
export function frogSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, jump = 0 } = o, lift = jump ? (o.lift ?? 150) : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (lift || !jump) shadow(g, jump ? 200 : 300);
  g.translate(0, -lift); if (jump) g.rotate(-0.22);
  if (jump) {
    seg(g, [-90, -60], [-170, 0], 44, FR.dark); seg(g, [-170, 0], [-250, 50], 36, FR.dark); g.save(); g.translate(-262, 66); g.rotate(0.5); frogFoot(g, 0, 0, 80, -1); g.restore();
  } else {
    seg(g, [-60, -16], [10, -16], 30, FR.dark); frogFoot(g, 30, 0, 96, 1);
  }
  const BODY = [[-120, -24], [-138, -86], [-104, -146], [30, -176], [120, -158], [150, -110], [146, -50], [110, -20]];
  shaded(g, BODY, FR.body, [[-150, -180, 310, 16, FR.light], [-150, -180, 34, 170, FR.dark]]);
  T.poly(g, [[-110, -30], [-20, -60], [120, -64], [146, -54], [110, -20], [-120, -24]]); T.ink(g, FR.belly, 5);
  for (const [a, b, w] of [[-90, -120, 22], [-30, -146, 18], [-60, -86, 16], [20, -110, 14]]) bev(g, a, b, w, w, 5, FR.spot, 0);
  if (!jump) shaded(g, [[-140, -18], [-160, -64], [-136, -116], [-70, -124], [-24, -56], [-40, -18]], FR.body, [[-170, -128, 160, 14, FR.light], [-170, -42, 160, 24, FR.dark]], 6);
  grimace(g, [[148, -92], [40, -96], [24, -82], [70, -82], [146, -70]], [[60, -94], [96, -94], [128, -93]]);
  if (jump) { seg(g, [90, -40], [160, -10], 28, FR.body); bev(g, 150, -24, 40, 28, 8, FR.foot, 5); }
  else { box(g, 92, -56, 28, 46, FR.dark, 5); bev(g, 84, -18, 60, 18, 6, FR.foot, 5); }
  frogEye(g, 70, -232, 1, 1);
  g.restore();
}

// ---------- liana: a thick hanging vine of slanted links with leaves; origin at the top anchor, grows down ----------
const LI = { vine: '#5a7a2a', vineD: '#3e5a1a', vineL: '#8aaa44', leaf: '#5aa83a', leafL: '#86cc52' };
export function liana(g, x, top, len, t = 0, sway = 0) {
  const pts = []; for (let k = 0; k <= len; k += 40) pts.push([x + Math.sin(k / len * Math.PI * 0.5) * sway, top + k]);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    seg(g, a, b, 22, i % 2 ? LI.vine : LI.vineD, 5); fill(g, a[0] - 3, a[1] + 4, 4, 30, LI.vineL);
    if (i % 2) { const sd = i % 4 === 1 ? 1 : -1; T.poly(g, [[b[0], b[1] - 12], [b[0] + sd * 38, b[1] - 30], [b[0] + sd * 48, b[1] - 12], [b[0] + sd * 26, b[1]]]); T.ink(g, LI.leaf, 4); T.line(g, [[b[0] + sd * 6, b[1] - 12], [b[0] + sd * 36, b[1] - 18]], 3, LI.leafL); }
  }
  return pts[pts.length - 1];
}

// ---------- snake on a liana: coils round the vine, hangs down, lunges at Sava ----------
const SN = { body: '#e8502a', dark: '#b8361a', light: '#ff8a5a', band: '#ffd23f', belly: '#ffe8a0', tongue: '#ff2a5a', eye: '#ffd23f' };
// body: a chain of chunky links, every third one a yellow band; octagon joints keep it from looking like a broken stick
function snakeChain(g, pts, w) {
  for (let i = 1; i < pts.length; i++) {
    const ww = w * (0.55 + 0.45 * Math.min(1, i / 4)), col = i % 3 === 0 ? SN.band : SN.body;
    seg(g, pts[i - 1], pts[i], ww, col, 5); oct(g, pts[i][0], pts[i][1], ww * 0.5, col, 5);
    const [a, b] = [pts[i - 1], pts[i]]; fill(g, (a[0] + b[0]) / 2 - ww * 0.15, (a[1] + b[1]) / 2 - ww * 0.15, ww * 0.3, ww * 0.3, i % 3 === 0 ? '#e8a820' : SN.dark);
  }
}
function slitEye(g, x, y, w, h) { box(g, x, y, w, h, SN.eye, 5); fill(g, x + w / 2 - 4, y + 4, 8, h - 8, INK); fill(g, x + 4, y + 4, 8, 8, '#fff8d0'); }
function tongue(g, x, y, dir, len, flick) { const L = len * flick; if (L < 6) return; T.line(g, [[x, y], [x + dir[0] * L, y + dir[1] * L]], 6, SN.tongue); const ex = x + dir[0] * L, ey = y + dir[1] * L; T.line(g, [[ex, ey], [ex + dir[0] * 16 - dir[1] * 12, ey + dir[1] * 16 + dir[0] * 12]], 5, SN.tongue); T.line(g, [[ex, ey], [ex + dir[0] * 16 + dir[1] * 12, ey + dir[1] * 16 - dir[0] * 12]], 5, SN.tongue); }
function coil(g, vx, y0, turns, w) {
  // front half of each turn wraps over the vine, so the snake reads as wound round it
  for (let k = 0; k < turns; k++) { const y = y0 + k * 56; seg(g, [vx - 40, y], [vx + 40, y + 28], w, k % 2 ? SN.band : SN.body, 5); fill(g, vx - 30, y - 4, 50, 6, SN.light); }
}
// strike: 0 hangs and watches, 1 lunges down at the player
export function snakeFront(g, o) {
  const { x, y, s = 1, t = 0, strike = 0, len = 340 } = o, sw = Math.sin(t * 2) * 14;
  g.save(); g.translate(x, y); g.scale(s, s);
  const end = liana(g, 0, 0, len, t, 0);
  coil(g, 0, len - 136, 3, 34);
  const drop = strike ? 300 : 170, pts = [[0, len - 10]];
  for (let k = 1; k <= 6; k++) pts.push([Math.sin(k * 1.2) * (strike ? 20 : 46) + sw * k / 6, len - 10 + k / 6 * drop]);
  snakeChain(g, pts, 48);
  const [hx, hy] = pts[pts.length - 1];
  // head from the front: wide flat block, slit eyes on top corners, mouth line, tongue flicks down
  shaded(g, bevPts(hx - 62, hy - 10, 124, 92, 24), SN.body, [[hx - 64, hy - 12, 128, 14, SN.light], [hx - 64, hy + 58, 128, 24, SN.dark]], 6);
  slitEye(g, hx - 56, hy + 6, 34, 30); slitEye(g, hx + 22, hy + 6, 34, 30);
  for (const sx of [-1, 1]) { T.poly(g, [[hx + sx * 60, hy + 2], [hx + sx * 18, hy + 10], [hx + sx * 18, hy + 20], [hx + sx * 60, hy + 14]]); T.ink(g, INK, 0); }
  fill(g, hx - 14, hy + 46, 8, 8, SN.dark); fill(g, hx + 6, hy + 46, 8, 8, SN.dark);
  if (strike) { T.poly(g, [[hx - 50, hy + 66], [hx + 50, hy + 66], [hx + 36, hy + 112], [hx - 36, hy + 112]]); T.ink(g, '#5a1020', 5); for (const sx of [-1, 1]) { T.poly(g, [[hx + sx * 34, hy + 68], [hx + sx * 22, hy + 68], [hx + sx * 28, hy + 92]]); T.ink(g, '#ffffff', 3); } tongue(g, hx, hy + 104, [0, 1], 44, 1); }
  else { T.line(g, [[hx - 44, hy + 70], [hx + 44, hy + 70]], 6, INK); tongue(g, hx, hy + 74, [0, 1], 40, Math.max(0, Math.sin(t * 6))); }
  g.restore();
}
export function snakeSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, strike = 0, len = 340 } = o, sw = Math.sin(t * 2) * 10;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  liana(g, 0, 0, len, t, 0);
  coil(g, 0, len - 136, 3, 34);
  const pts = [[0, len - 10]];
  if (strike) for (let k = 1; k <= 6; k++) pts.push([k * 38, len - 10 + k * 44 - Math.sin(k * 1.1) * 18]);
  else for (let k = 1; k <= 6; k++) pts.push([Math.sin(k * 1.2) * 40 + sw * k / 6 + k * 6, len - 10 + k * 28]);
  snakeChain(g, pts, 48);
  const [hx, hy] = pts[pts.length - 1], ang = strike ? 0.5 : 0.2;
  g.save(); g.translate(hx, hy); g.rotate(ang);
  // head in profile, snout to +x; jaw drops open on the strike
  if (strike) { T.poly(g, [[-20, 18], [96, 30], [92, 50], [-20, 44]]); T.ink(g, SN.dark, 5); for (const k of [20, 50]) { T.poly(g, [[k, 30], [k + 12, 31], [k + 6, 18]]); T.ink(g, '#ffffff', 3); } }
  shaded(g, [[-34, -36], [60, -40], [112, -18], [116, 10], [60, 22], [-34, 24]], SN.body, [[-40, -44, 160, 14, SN.light], [-40, 10, 160, 20, SN.belly]], 6);
  slitEye(g, 34, -30, 34, 28); T.poly(g, [[26, -40], [76, -30], [76, -22], [26, -30]]); T.ink(g, INK, 0);
  fill(g, 98, -12, 8, 8, SN.dark);
  if (strike) { T.poly(g, [[60, 22], [112, 14], [96, 32]]); T.ink(g, '#ffffff', 3); tongue(g, 116, 6, [1, 0], 50, 1); }
  else { T.line(g, [[40, 8], [114, 2]], 5, INK); tongue(g, 116, 2, [1, 0], 44, Math.max(0, Math.sin(t * 6))); }
  g.restore();
  g.restore();
}

// ---------- parrot: circles above, then dives at Sava with folded wings ----------
const PR = { body: '#e8323a', dark: '#b4202a', light: '#ff6a6a', yel: '#ffd23f', blue: '#2a7ae8', blueD: '#1e54b0', face: '#f8f4ea', beak: '#f0e0b8', beakD: '#2a2226', eye: '#ffd23f', leg: '#8a8a94' };
// open wing along -y from the shoulder: red root, yellow band, blue stepped tip feathers
// flip puts the leading edge on the other side: spread wings seen from the front need it on top
function parrotWing(g, px, py, a, len = 1, flip = 1) {
  g.save(); g.translate(px, py); g.rotate(a); g.scale(flip, len);
  const W = [[30, 0], [36, -70], [28, -150], [12, -214], [-12, -222], [-14, -186], [-34, -186], [-34, -146], [-52, -146], [-52, -96], [-64, -96], [-60, 0]];
  shaded(g, W, PR.body, [[-70, -96, 120, 50, PR.yel], [-70, -230, 120, 134, PR.blue], [12, -230, 30, 230, 'rgba(255,255,255,.18)'], [-70, -160, 120, 8, PR.blueD]], 6);
  g.restore();
}
function parrotHead(g, hx, hy, side, angry) {
  shaded(g, bevPts(hx - 50, hy - 100, 100, 100, 20), PR.body, [[hx - 54, hy - 104, 108, 14, PR.light]], 6);
  if (side) {
    shaded(g, [[hx - 6, hy - 76], [hx + 40, hy - 76], [hx + 40, hy - 26], [hx - 6, hy - 30]], PR.face, [[hx, hy - 52, 34, 4, '#c8c0b0'], [hx, hy - 40, 34, 4, '#c8c0b0']], 4);
    box(g, hx + 6, hy - 70, 24, 24, PR.eye, 4); fill(g, hx + 14, hy - 64, 10, 14, INK); T.poly(g, [[hx - 2, hy - 80], [hx + 36, hy - 70 + (angry ? 8 : 0)], [hx + 36, hy - 62 + (angry ? 8 : 0)], [hx - 2, hy - 72]]); T.ink(g, INK, 0);
    // hooked beak: pale top that curls down over a dark lower jaw
    T.poly(g, [[hx + 40, hy - 80], [hx + 80, hy - 70], [hx + 92, hy - 40], [hx + 76, hy - 14], [hx + 72, hy - 40], [hx + 40, hy - 40]]); T.ink(g, PR.beak, 5);
    T.poly(g, [[hx + 40, hy - 40], [hx + 70, hy - 38], [hx + 64, hy - 20], [hx + 40, hy - 22]]); T.ink(g, PR.beakD, 5);
  } else {
    for (const sx of [-1, 1]) { shaded(g, bevPts(hx + sx * 26 - 22, hy - 80, 44, 50, 8), PR.face, [[hx + sx * 26 - 22, hy - 44, 44, 4, '#c8c0b0']], 4); box(g, hx + sx * 26 - 12, hy - 72, 24, 24, PR.eye, 4); fill(g, hx + sx * 26 - 5, hy - 66, 10, 14, INK); }
    for (const sx of [-1, 1]) { T.poly(g, [[hx + sx * 50, hy - 86], [hx + sx * 6, hy - 78 + (angry ? 8 : 0)], [hx + sx * 6, hy - 70 + (angry ? 8 : 0)], [hx + sx * 50, hy - 78]]); T.ink(g, INK, 0); }
    T.poly(g, [[hx - 20, hy - 46], [hx + 20, hy - 46], [hx + 14, hy - 4], [hx, hy + 10], [hx - 14, hy - 4]]); T.ink(g, PR.beak, 5); fill(g, hx - 10, hy - 20, 20, 6, '#c8b088');
  }
}
function parrotTail(g, x0, y0, a) {
  g.save(); g.translate(x0, y0); g.rotate(a);
  [[0, PR.blue, 150], [-22, PR.body, 180], [-44, PR.blue, 140]].forEach(([dy, c, L]) => { T.poly(g, [[0, dy], [-L, dy - 6], [-L - 16, dy + 8], [-L, dy + 20], [0, dy + 20]]); T.ink(g, c, 5); });
  g.restore();
}
// dive: 0 flies and flaps, 1 dives at the player
export function parrotSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, dive = 0 } = o, fl = Math.sin(t * 12);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (dive) g.rotate(0.6);
  if (dive) parrotWing(g, -40, -96, -1.9, 0.9); else parrotWing(g, -20, -110, -0.55 + fl * 0.3);
  parrotTail(g, -100, -70, dive ? -0.05 : 0.25);
  for (const k of [-14, 14]) { box(g, k - 6, -46, 12, 26, PR.leg, 4); box(g, k - 12, -24, 24, 10, PR.leg, 4); }
  const BODY = [[-110, -50], [-120, -90], [-90, -132], [40, -150], [86, -124], [92, -76], [60, -40], [-60, -36]];
  shaded(g, BODY, PR.body, [[-130, -154, 240, 14, PR.light], [-130, -154, 30, 130, PR.dark], [-130, -60, 240, 30, PR.dark]]);
  if (dive) parrotWing(g, -10, -110, -1.95, 0.85); else parrotWing(g, 10, -116, -0.3 + fl * 0.3, 0.85);
  parrotHead(g, 70, -120, 1, dive);
  g.restore();
}
export function parrotFront(g, o) {
  const { x, y, s = 1, t = 0, dive = 0 } = o, fl = Math.sin(t * 12);
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) {
    g.save(); g.scale(sx, 1);
    if (dive) parrotWing(g, 54, -100, 0.35, 0.7); else parrotWing(g, 60, -120, 1.2 - fl * 0.35, 1, -1);
    g.restore();
  }
  if (!dive) { T.poly(g, [[-30, -40], [30, -40], [24, 70], [0, 82], [-24, 70]]); T.ink(g, PR.blue, 5); fill(g, -6, -36, 12, 110, PR.body); }
  for (const k of [-24, 24]) { box(g, k - 6, -40, 12, 22, PR.leg, 4); for (const d of [-8, 0, 8]) box(g, k + d - 3, -20, 6, 12, PR.leg, 3); }
  const BODY = bevPts(-70, -170, 140, 136, 30);
  shaded(g, BODY, PR.body, [[-74, -174, 148, 14, PR.light], [-74, -174, 26, 140, PR.dark], [-74, -60, 148, 26, PR.dark]]);
  parrotHead(g, 0, -150, 0, dive);
  g.restore();
}

// ---------- fire lizard (near the volcano): dark rock skin with glowing cracks, a flame crest, spits fireballs ----------
const FL = { body: '#4a3a3a', dark: '#2e2426', light: '#6a5450', belly: '#ff8a2a', bellyD: '#e0601a', crack: '#ffb02a', fire: '#ff6a1a', fireL: '#ffd23f', eye: '#ffe066' };
function flame(g, x, y, h, t, i = 0) {
  const k = 1 + Math.sin(t * 9 + i * 1.7) * 0.15, H = h * k;
  T.poly(g, [[x - h * 0.4, y], [x - h * 0.42, y - H * 0.45], [x - h * 0.16, y - H * 0.62], [x - h * 0.1, y - H], [x + h * 0.12, y - H * 0.7], [x + h * 0.3, y - H * 0.8], [x + h * 0.42, y - H * 0.4], [x + h * 0.4, y]]); T.ink(g, FL.fire, 4);
  T.poly(g, [[x - h * 0.2, y], [x - h * 0.2, y - H * 0.4], [x, y - H * 0.6], [x + h * 0.2, y - H * 0.4], [x + h * 0.2, y]]); T.ink(g, FL.fireL, 0);
}
export function fireball(g, x, y, r = 34, t = 0) {
  glow(g, x, y, r * 2.4, '#ff8a2a', 0.5);
  for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; bev(g, x + r * 0.8 + k * r * 1.6 - 8, y - 8 + Math.sin(i * 2) * r * 0.4, 16, 16, 4, FL.fire, 0); g.restore(); }
  oct(g, x, y, r, FL.fire, 5); oct(g, x - r * 0.15, y - r * 0.15, r * 0.6, FL.fireL, 0); box(g, x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, '#fff4c8', 0);
}
function cracks(g, lines) { for (const l of lines) T.line(g, l, 5, FL.crack); }
// spit: 0 walks, 1 mouth open with a fireball leaving it
export function lizardSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, spit = 0 } = o, ph = spit ? 0 : t * 12, k1 = Math.sin(ph) * 14, k2 = -k1;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 420);
  // tail: tapering blocks going back, ends in a flame
  const TL = [[-120, -70, 60, 40], [-176, -60, 56, 34], [-226, -50, 50, 30], [-270, -42, 44, 26], [-306, -38, 36, 22]];
  TL.forEach(([a, b, w, h], i) => { box(g, a, b + Math.sin(t * 4 + i) * 3, w, h, i % 2 ? FL.dark : FL.body, 5); fill(g, a + 6, b + h - 8, w - 12, 5, FL.bellyD); });
  flame(g, -316, -34, 54, t, 9);
  for (const [lx, k] of [[-80, k2], [70, k1]]) { seg(g, [lx, -60], [lx - 20 + k, -14], 30, FL.dark); bev(g, lx - 44 + k, -18, 52, 18, 6, FL.dark, 5); for (const d of [-16, 0, 16]) fill(g, lx - 22 + k + d - 3, -6, 6, 6, FL.crack); }
  const BODY = [[-130, -40], [-140, -90], [-100, -120], [80, -126], [120, -100], [124, -50], [90, -36]];
  shaded(g, BODY, FL.body, [[-150, -130, 290, 14, FL.light], [-150, -130, 30, 100, FL.dark], [-150, -62, 290, 30, FL.belly]]);
  cracks(g, [[[-90, -104], [-70, -86], [-80, -70]], [[-20, -112], [-4, -92], [12, -96]], [[50, -110], [60, -88], [44, -76]]]);
  // flame crest along the back
  [[-100, 40], [-60, 54], [-20, 62], [20, 60], [60, 50]].forEach(([fx, h], i) => flame(g, fx, -118, h, t, i));
  for (const [lx, k] of [[-60, k1], [90, k2]]) { seg(g, [lx, -56], [lx + 16 + k, -14], 32, FL.body); bev(g, lx - 10 + k, -18, 56, 18, 6, FL.body, 5); for (const d of [-16, 0, 16]) fill(g, lx + 18 + k + d - 3, -6, 6, 6, FL.crack); }
  // head: flat wedge, snout forward; jaw opens on the spit
  const hy = -64;
  if (spit) { T.poly(g, [[110, hy + 6], [236, hy + 26], [230, hy + 46], [110, hy + 34]]); T.ink(g, FL.dark, 5); fill(g, 124, hy + 14, 100, 10, '#ff4a2a'); }
  shaded(g, [[100, hy - 70], [190, hy - 64], [240, hy - 34], [246, hy + (spit ? -2 : 14)], [110, hy + 18]], FL.body, [[90, hy - 74, 170, 12, FL.light], [90, hy + (spit ? -12 : 2), 170, 20, FL.belly]], 6);
  box(g, 150, hy - 54, 38, 30, FL.eye, 5); fill(g, 166, hy - 50, 10, 22, INK); T.poly(g, [[140, hy - 66], [196, hy - 54], [196, hy - 44], [140, hy - 56]]); T.ink(g, INK, 0);
  fill(g, 226, hy - 28, 8, 6, FL.dark);
  if (!spit) T.line(g, [[160, hy + 8], [244, hy + 4]], 5, INK);
  if (spit && !o.noBall) fireball(g, 300, hy + 20, 34, t);
  g.restore();
}
export function lizardFront(g, o) {
  const { x, y, s = 1, t = 0, spit = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 300);
  flame(g, 110, -60, 50, t, 4);
  for (const sx of [-1, 1]) { seg(g, [sx * 70, -70], [sx * 120, -34], 32, FL.dark); bev(g, sx * 120 - 30, -18, 60, 18, 6, FL.dark, 5); for (const d of [-16, 0, 16]) fill(g, sx * 120 + d - 3, -6, 6, 6, FL.crack); }
  [[-50, 50], [-16, 70], [18, 70], [52, 50]].forEach(([fx, h], i) => flame(g, fx, -190, h, t, i));
  const BODY = bevPts(-90, -146, 180, 116, 26);
  shaded(g, BODY, FL.body, [[-94, -150, 188, 14, FL.light], [-94, -150, 26, 120, FL.dark]]);
  shaded(g, bevPts(-50, -120, 100, 84, 16), FL.belly, [[-54, -54, 108, 18, FL.bellyD]], 5);
  for (const sx of [-1, 1]) { seg(g, [sx * 60, -50], [sx * 74, -14], 30, FL.body); bev(g, sx * 74 - 28, -18, 56, 18, 6, FL.body, 5); }
  // head: wide and flat, eyes on the top corners, wide mouth
  const hy = -126;
  shaded(g, bevPts(-96, hy - 70, 192, 96, 24), FL.body, [[-100, hy - 74, 200, 14, FL.light], [-100, hy - 74, 26, 100, FL.dark]], 6);
  for (const sx of [-1, 1]) { box(g, sx * 58 - 19, hy - 92, 38, 34, FL.eye, 5); fill(g, sx * 58 - 5, hy - 88, 10, 26, INK); T.poly(g, [[sx * 84, hy - 100], [sx * 30, hy - 90], [sx * 30, hy - 80], [sx * 84, hy - 90]]); T.ink(g, INK, 0); }
  cracks(g, [[[-60, hy - 40], [-40, hy - 30], [-50, hy - 14]], [[44, hy - 44], [60, hy - 26]]]);
  if (spit) { T.poly(g, [[-70, hy - 4], [70, hy - 4], [56, hy + 34], [-56, hy + 34]]); T.ink(g, FL.dark, 5); fill(g, -50, hy + 6, 100, 12, '#ff4a2a'); fireball(g, 0, hy + 70, 36, t); }
  else T.line(g, [[-76, hy + 4], [-60, hy + 12], [60, hy + 12], [76, hy + 4]], 6, INK);
  g.restore();
}

// ---------- raft and river props: y is the water line, the bottom third sits under water ----------
function logEnd(g, x, y, r) { oct(g, x, y, r, C.woodL, 5); oct(g, x, y, r * 0.62, '#e0b070', 3); oct(g, x, y, r * 0.26, C.wood, 3); }
function ripple(g, x0, x1, y, t) { for (let x = x0; x < x1; x += 46) { const k = Math.sin(t * 4 + x * 0.05) * 4; fill(g, x, y + k, 30, 6, C.waterL); } }
// side: log ends in a row, rope across, a pole with a leaf flag; front: the front log lengthwise with rope wraps
export function raft(g, o) {
  const { x, y, s = 1, t = 0, side = 1, flag = 1 } = o, bob = Math.sin(t * 3) * 5, tilt = Math.sin(t * 2) * 0.02;
  g.save(); g.translate(x, y + bob); g.rotate(tilt); g.scale(s, s);
  if (flag) { const px = side ? -170 : 190; box(g, px, -280, 16, 270, C.woodD, 5); T.poly(g, [[px + 16, -276], [px + 106, -250 + Math.sin(t * 6) * 8], [px + 16, -214]]); T.ink(g, C.leaf, 5); T.line(g, [[px + 20, -246], [px + 80, -246]], 3, C.leafD); }
  if (side) {
    shaded(g, [[-230, -46], [230, -46], [230, -20], [-230, -20]], C.wood, [[-230, -46, 460, 6, C.woodL]], 5);
    for (let k = -2; k <= 2; k++) logEnd(g, k * 92, 0, 46);
    for (const k of [-138, 138]) { box(g, k - 8, -30, 16, 60, C.rope, 4); fill(g, k - 8, -10, 16, 5, C.ropeD); }
  } else {
    shaded(g, [[-240, -40], [240, -40], [254, -12], [254, 30], [240, 46], [-240, 46], [-254, 30], [-254, -12]], C.wood, [[-260, -44, 520, 14, C.woodL], [-260, 24, 520, 24, C.woodD]], 6);
    for (const k of [-170, 0, 170]) { box(g, k - 14, -44, 28, 92, C.rope, 4); for (const d of [-26, -2, 22]) fill(g, k - 14, d, 28, 4, C.ropeD); }
    for (const [a, b] of [[-110, -14], [80, 6], [-40, 20]]) T.line(g, [[a, b], [a + 50, b - 4]], 4, C.woodD);
  }
  g.restore();
  // water in front of the hull, so the raft sits in the river rather than on it
  g.save(); g.globalAlpha = 0.7; g.fillStyle = C.water; g.fillRect(x - 280 * s, y + 14 * s, 560 * s, 40 * s); g.restore(); ripple(g, x - 260 * s, x + 260 * s, y + 14 * s, t);
}
// floating log: obstacle that drifts down the river
export function driftLog(g, o) {
  const { x, y, s = 1, t = 0, side = 1 } = o, bob = Math.sin(t * 3 + 1) * 5;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  if (side) { logEnd(g, 0, 0, 56); T.poly(g, [[30, -50], [60, -84], [72, -76], [46, -44]]); T.ink(g, C.wood, 4); T.poly(g, [[60, -84], [86, -96], [90, -80]]); T.ink(g, C.leafL, 3); }
  else {
    shaded(g, [[-200, -50], [200, -50], [214, -20], [214, 20], [200, 50], [-200, 50], [-214, 20], [-214, -20]], C.wood, [[-220, -54, 440, 14, C.woodL], [-220, 28, 440, 24, C.woodD]], 6);
    for (const [a, b] of [[-140, -10], [40, 6], [120, -22]]) T.line(g, [[a, b], [a + 60, b - 4]], 4, C.woodD);
    logEnd(g, 214, 0, 50); T.poly(g, [[-60, -48], [-30, -100], [-16, -92], [-36, -46]]); T.ink(g, C.wood, 4); T.poly(g, [[-30, -100], [-4, -114], [0, -96]]); T.ink(g, C.leafL, 3);
  }
  g.restore();
  g.save(); g.globalAlpha = 0.7; g.fillStyle = C.water; g.fillRect(x - 230 * s, y + 18 * s, 460 * s, 40 * s); g.restore(); ripple(g, x - 220 * s, x + 220 * s, y + 18 * s, t);
}
export function riverScene(g, t, waterY) {
  jungleSky(g, t); jungleFar(g, t, waterY - 120); jungleMid(g, t, waterY - 40);
  // the river is one body of water, not a grid of tiles: depth bands, drifting current streaks
  g.fillStyle = linGrad(g, 0, waterY, 0, 1080, [C.water, '#24808a', C.waterD]); g.fillRect(0, waterY, 1920, 1080 - waterY);
  fill(g, 0, waterY, 1920, 14, C.waterL);
  const r = rnd(71); for (let i = 0; i < 26; i++) { const y = waterY + 40 + r() * (1040 - waterY), w = 40 + r() * 90, x = (r() * 2100 + t * 160 * (1 + (y - waterY) / 300)) % 2100 - 120; fill(g, x, y, w, 6, 'rgba(160,230,226,.55)'); }
  T.line(g, [[-10, waterY], [1930, waterY]], 6, INK);
}

// ---------- swinging liana: rotates round its anchor; a flower ring at the end shows where to grab ----------
function grabRing(g, x, y, t, lit) {
  if (lit) glow(g, x, y, 60, '#fff0a0', 0.35 + Math.sin(t * 6) * 0.15);
  oct(g, x, y, 26, null, 0); T.poly(g, bevPts(x - 26, y - 26, 52, 52, 14)); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = LI.vine; g.stroke();
  for (const [a, b] of [[-26, -8], [24, 6], [0, 26]]) { for (const [dx, dy] of [[-8, 0], [8, 0], [0, -8], [0, 8]]) box(g, x + a + dx - 6, y + b + dy - 6, 12, 12, C.flower, 3); box(g, x + a - 5, y + b - 5, 10, 10, C.flowerY, 2); }
}
export function swingLiana(g, o) {
  const { x, top, len = 360, ang = 0, t = 0, lit = 1 } = o;
  g.save(); g.translate(x, top); g.rotate(ang); const L = liana(g, 0, 0, len, t, 0)[1] + 30; grabRing(g, 0, L, t, lit); g.restore();
  return [x - Math.sin(ang) * L, top + Math.cos(ang) * L];
}
// a dotted arc under the anchor: the path the liana swings along
export function swingArc(g, x, top, r, a0, a1) {
  for (let a = a0; a <= a1; a += 0.09) { const px = x - Math.sin(a) * r, py = top + Math.cos(a) * r; box(g, px - 6, py - 6, 12, 12, 'rgba(255,255,255,.7)', 0); }
}

// ---------- crocodile in the river: y is the water line; lurks with eyes up, snaps with the jaw out of the water ----------
const CR = { body: '#6a8a2a', dark: '#4a6a1a', light: '#a8c048', belly: '#d0dc90', mouth: '#a8303a', eye: '#ffd23f' };
function teeth(g, x0, x1, y, dir) { for (let x = x0; x < x1; x += 26) { T.poly(g, [[x, y], [x + 16, y], [x + 8, y + dir * 18]]); T.ink(g, '#fff8e8', 3); } }
// small hooded eye with a vertical slit: a heavy lid keeps it from reading as a frog's round eye
function crocEye(g, x, y) { shaded(g, bevPts(x - 26, y - 30, 52, 34, 10), CR.body, [[x - 28, y - 32, 56, 8, CR.light]], 5); box(g, x - 14, y - 20, 28, 16, CR.eye, 4); fill(g, x - 3, y - 20, 6, 16, INK); T.poly(g, [[x - 28, y - 30], [x + 26, y - 30], [x + 26, y - 14], [x - 28, y - 20]]); T.ink(g, CR.dark, 4); }
function waterOver(g, x0, x1, y, t) { g.save(); g.globalAlpha = 0.75; g.fillStyle = C.water; g.fillRect(x0, y, x1 - x0, 26); g.restore(); ripple(g, x0 + 10, x1 - 10, y, t); }
// snap: 0 lurks (only the back, snout and eyes show), 1 jaw opens up out of the water
export function crocSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, snap = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (snap) {
    g.save(); g.translate(120, -10); g.rotate(-0.55);
    T.poly(g, [[0, -24], [240, -50], [262, -30], [250, 6], [0, 14]]); T.ink(g, CR.body, 6); fill(g, 20, -26, 220, 10, CR.light); T.poly(g, [[10, 4], [244, 0], [240, 8], [10, 14]]); T.ink(g, CR.mouth, 0);
    teeth(g, 30, 236, 6, 1); box(g, 236, -54, 24, 16, CR.dark, 4);
    g.restore();
    T.poly(g, [[110, -16], [350, -10], [360, 4], [110, 8]]); T.ink(g, CR.body, 6); T.poly(g, [[118, -14], [340, -10], [336, -4], [118, -4]]); T.ink(g, CR.mouth, 0);
    teeth(g, 140, 340, -12, -1);
  } else {
    T.poly(g, [[100, -26], [330, -30], [360, -16], [356, 6], [100, 10]]); T.ink(g, CR.body, 6); fill(g, 110, -24, 230, 8, CR.light); box(g, 324, -40, 22, 16, CR.dark, 4);
    T.line(g, [[140, 4], [340, 0]], 5, INK); teeth(g, 160, 330, -2, 1);
  }
  // back: a row of stepped ridge blocks just above the water
  const BACK = [[-320, 6], [-300, -20], [-200, -40], [0, -54], [110, -50], [130, 10]];
  shaded(g, BACK, CR.body, [[-330, -60, 470, 12, CR.light], [-330, -60, 40, 70, CR.dark]], 6);
  for (let k = -260; k < 90; k += 50) { T.poly(g, [[k, -40 + Math.abs(k) * 0.03], [k + 14, -70 + Math.abs(k) * 0.04], [k + 30, -70 + Math.abs(k) * 0.04], [k + 40, -40 + Math.abs(k) * 0.03]]); T.ink(g, CR.dark, 5); }
  crocEye(g, 100, -50);
  g.restore();
  waterOver(g, x - 340 * s, x + 380 * s, y + 4 * s, t);
}
export function crocFront(g, o) {
  const { x, y, s = 1, t = 0, snap = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (snap) {
    // upper jaw flips up: green rim, pink inside with teeth on both edges, nostrils at the tip, eyes on the corners
    T.poly(g, [[-120, 0], [120, 0], [86, -220], [-86, -220]]); T.ink(g, CR.body, 6); fill(g, -110, -8, 220, 8, CR.light);
    T.poly(g, [[-94, -10], [94, -10], [66, -196], [-66, -196]]); T.ink(g, CR.mouth, 5); fill(g, -30, -70, 60, 60, '#5a1020');
    for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) { const yy = -30 - k * 30, xx = sx * (90 - k * 4.4); T.poly(g, [[xx, yy], [xx, yy - 16], [xx - sx * 18, yy - 8]]); T.ink(g, '#fff8e8', 3); }
    for (const sx of [-1, 1]) box(g, sx * 30 - 10, -232, 20, 14, CR.dark, 3);
    for (const sx of [-1, 1]) crocEye(g, sx * 96, -200);
    shaded(g, [[-130, 14], [-124, -6], [124, -6], [130, 14]], CR.body, [], 6); teeth(g, -110, 106, -6, -1);
  } else {
    // wide head with ridge scutes behind, a narrow snout in front, crooked teeth poking out of both jaws
    shaded(g, [[-160, 10], [-150, -40], [-110, -62], [110, -62], [150, -40], [160, 10]], CR.body, [[-170, -66, 340, 12, CR.light], [-170, -66, 30, 80, CR.dark]], 6);
    for (const k of [-110, -40, 30, 100]) { T.poly(g, [[k - 14, -60], [k - 6, -80], [k + 6, -80], [k + 14, -60]]); T.ink(g, CR.dark, 4); }
    for (const sx of [-1, 1]) crocEye(g, sx * 96, -52);
    shaded(g, [[-66, 14], [-70, -26], [-50, -44], [50, -44], [70, -26], [66, 14]], CR.body, [[-74, -48, 148, 10, CR.light]], 6);
    shaded(g, bevPts(-36, -60, 72, 26, 8), CR.body, [[-38, -62, 76, 6, CR.light]], 5); fill(g, -22, -50, 10, 8, INK); fill(g, 12, -50, 10, 8, INK);
    T.line(g, [[-66, -2], [66, -2]], 5, INK);
    for (const [xx, d] of [[-70, 1], [-56, -1], [-40, 1], [40, -1], [56, 1], [70, -1]]) { T.poly(g, [[xx - 7, -2], [xx + 7, -2], [xx, -2 + d * 18]]); T.ink(g, '#fff8e8', 3); }
  }
  g.restore();
  waterOver(g, x - 160 * s, x + 160 * s, y + 4 * s, t);
}

// ---------- volcano (level «Вулкан прокидається»): climb up, lava rises from below, rocks fall with a warning shadow ----------
const VO = { rock: '#6a6470', rockD: '#4a4450', rockL: '#9a94a0', top: '#b0a8b4', lava: '#ff6a1a', lavaL: '#ffd23f', lavaD: '#d8401a', crust: '#3a2a2a' };
// magma vein in the rock: dark burnt edge, orange flow, yellow hot core, soft glow, so it reads as fire inside stone
// a stepped crack going up from (x, y): straight up, then a sideways step, like cracks between blocks
function crackPath(x, y, len, seed) { const r = rnd(seed), pts = [[x, y]]; let cx = x, cy = y, d = 1; while (y - cy < len) { cy -= 34 + r() * 30; pts.push([cx, cy]); cx += d * (20 + r() * 30); pts.push([cx, cy]); d = r() < 0.6 ? -d : d; } return pts; }
function magmaVein(g, pts) {
  for (const [x, y] of pts) glow(g, x, y, 90, '#ff5a1a', 0.3);
  for (const [w, c] of [[24, '#2a1418'], [14, '#ff6a1a'], [5, '#ffe066']]) { T.poly(g, pts, false); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'square'; g.lineJoin = 'miter'; g.stroke(); }
  // short side branches off every other bend
  pts.forEach(([x, y], i) => { if (i % 4 === 1 && i < pts.length - 1) { const d = i % 8 === 1 ? 50 : -50, b = [[x, y], [x + d, y], [x + d, y - 50]]; for (const [w, c] of [[14, '#2a1418'], [7, '#ff6a1a'], [2, '#ffe066']]) { T.poly(g, b, false); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'square'; g.lineJoin = 'miter'; g.stroke(); } } });
}
// lava fall: pours out of a cave mouth in the wall, stripes slide down, splashes into a pool at the bottom
function lavaFall(g, x, top, bottom, w, t) {
  shaded(g, bevPts(x - w * 0.9, top - 50, w * 1.8, 90, 20), '#1e1014', [[x - w, top - 54, w * 2, 12, '#3a2226']], 6);
  box(g, x - w * 1.1, top - 64, w * 2.2, 22, '#5a4044', 5);
  const L = [], R = [], n = 8; for (let i = 0; i <= n; i++) { const y = top + (bottom - top) * i / n, ww = w / 2 + i * 6 + (i % 2) * 8; L.push([x - ww, y]); R.unshift([x + ww, y]); }
  const shape = [...L, ...R];
  T.poly(g, shape); T.ink(g, '#e8501a', 6);
  g.save(); T.poly(g, shape); g.clip();
  fill(g, x - w * 0.36, top, w * 0.72, bottom - top, '#ff8a2a'); fill(g, x - w * 0.14, top, w * 0.28, bottom - top, '#ffd23f');
  for (let i = 0; i < 10; i++) { const k = (t * 0.9 + i / 10) % 1, bx = x + ((i * 37) % 5 - 2) * w * 0.18; bev(g, bx - 10, top + k * (bottom - top) - 30, 20, 40, 6, i % 2 ? '#fff0a0' : '#c8401a', 0); }
  g.restore(); T.poly(g, shape); T.ink(g, null, 6);
  glow(g, x, top + 40, w * 1.6, '#ff8a2a', 0.3); glow(g, x, bottom, w * 3, '#ff8a2a', 0.45);
  for (let i = 0; i < 5; i++) { const k = (t * 1.6 + i / 5) % 1, sx = (i - 2) * w * 0.7; g.save(); g.globalAlpha = 1 - k; bev(g, x + sx + sx * k - 9, bottom - 10 - Math.sin(k * Math.PI) * 70, 18, 18, 5, '#ffb03a', 3); g.restore(); }
}
export function volcanoBg(g, t) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#2a1620', '#4a2026', '#6a2a26']); g.fillRect(0, 0, 1920, 1080);
  // the back wall: rough rock slabs of uneven size with slanted tops, layered like cooled lava
  { const r = rnd(97); let y = 100;
    while (y < 1080) { const h = 70 + r() * 60; let x = -40 - r() * 80;
      while (x < 1960) { const w = 100 + r() * 170, j1 = (r() - 0.5) * 24, j2 = (r() - 0.5) * 24, col = ['#4a3236', '#563a3e', '#5e4246', '#4e383c'][Math.floor(r() * 4)];
        const pts = [[x + 10, y + j1], [x + w - 12, y + j2], [x + w, y + j2 + 14], [x + w - 4, y + h - 6], [x + w - 18, y + h], [x + 14, y + h], [x, y + h - 10], [x + 2, y + j1 + 12]];
        shaded(g, pts, col, [[x, y - 14, w, 14 + Math.max(j1, j2) + 10, '#6e5054'], [x, y + h - 16, w, 16, '#3a2629']], 4);
        if (r() < 0.3) T.line(g, [[x + w * 0.3, y + h * 0.3], [x + w * 0.45, y + h * 0.55], [x + w * 0.4, y + h * 0.8]], 4, '#3a2629');
        x += w + 4; }
      y += h + 4; } }
  // crater opening at the top: smoky sky and rolling smoke
  T.poly(g, [[0, 0], [1920, 0], [1920, 70], [1560, 120], [1200, 96], [760, 126], [380, 92], [0, 120]]); T.ink(g, '#8a3a2a', 0);
  for (let i = 0; i < 9; i++) { const x = (i * 230 + t * 30) % 2100 - 100, sz = 90 + (i % 3) * 40; bev(g, x, 10 + (i % 2) * 30 - sz * 0.3, sz, sz * 0.7, sz * 0.2, i % 2 ? '#5a4a4c' : '#6a5a5c', 0); }
  T.line(g, [[0, 120], [380, 92], [760, 126], [1200, 96], [1560, 120], [1920, 70]], 8, '#2a1418');
  // magma veins crawl up through cracks in the wall from the lava below
  for (const [x, y, len, seed] of [[150, 1080, 560, 5], [900, 1080, 300, 9], [1760, 1080, 520, 13], [660, 480, 200, 17], [1230, 470, 260, 21], [1100, 1080, 200, 25]]) magmaVein(g, crackPath(x, y, len, seed));
  lavaFall(g, 420, 260, 840, 70, t); lavaFall(g, 1480, 200, 840, 80, t + 0.4);
  // basalt columns in front of the wall, darker silhouettes
  for (const [x, top, w] of [[0, 420, 110], [110, 560, 90], [1740, 380, 120], [1640, 600, 90]]) { shaded(g, [[x, top + 20], [x + w * 0.2, top], [x + w * 0.8, top], [x + w, top + 20], [x + w, 1080], [x, 1080]], '#3a2a2e', [[x, top, w, 12, '#4e3a3e'], [x, top, 18, 1080, '#2a1e22']], 5); }
  const r = rnd(83); for (let i = 0; i < 36; i++) { const x = r() * 1920, sp = 0.5 + r(), y = ((r() * 1200 - t * 70 * sp) % 1200 + 1200) % 1200; box(g, x, y - 60, 7, 7, i % 3 ? 'rgba(80,60,60,.6)' : 'rgba(255,180,60,.85)', 0); }
  dimBg(g, 'rgba(40,16,20,.34)');
}
export function vtile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const rock = () => { box(g, 0, 0, S, S, VO.rock, lw); fill(g, 3, 3, 8, S - 6, VO.rockD); for (const [a, b, w, h] of [[18, 30, 22, 14], [56, 54, 18, 12], [28, 72, 14, 10]]) { fill(g, a, b, w, h, VO.rockL); fill(g, a, b + h, w, 4, VO.rockD); } };
  if (kind === 'basaltTop') { rock(); box(g, 0, 0, S, 18, VO.top, lw); fill(g, 3, 3, S - 6, 5, '#d8d0dc'); T.line(g, [[60, 26], [60, 38], [72, 38], [72, 52]], 4, '#ff8a2a'); }
  else if (kind === 'basalt') rock();
  else if (kind === 'ledge') { shaded(g, [[0, 0], [S, 0], [S, 30], [S - 12, 44], [12, 44], [0, 30]], VO.rock, [[0, 0, S, 14, VO.top], [0, 34, S, 10, VO.rockD]], lw); T.line(g, [[30, 16], [30, 24], [42, 24], [42, 30]], 4, '#ff8a2a'); }
  else if (kind === 'lava') {
    box(g, 0, 0, S, S, VO.lava, lw); fill(g, 3, 3, S - 6, 12, VO.lavaL);
    const k = Math.sin(t * 3); for (const [a, b] of [[14, 36], [58, 52], [30, 74]]) bev(g, a + k * 6, b, 26, 12, 4, VO.lavaD, 0);
    const b = (t * 1.2) % 1; g.save(); g.globalAlpha = 1 - b; oct(g, 70, 10 - b * 30, 8, VO.lavaL, 3); g.restore();
  } else if (kind === 'crust') {
    // cooled plates of uneven blocks; the hot lava glows in the straight gaps between them
    box(g, 0, 0, S, S, VO.lava, lw); fill(g, 3, 3, S - 6, S - 6, '#ffb03a');
    for (const [a, b, w, h] of [[4, 4, 44, 36], [52, 4, 40, 24], [52, 32, 40, 30], [4, 44, 30, 48], [38, 44, 10, 18], [38, 66, 54, 26]]) shaded(g, bevPts(a, b, w, h, 4), VO.crust, [[a, b, w, 6, '#5a4444'], [a, b + h - 6, w, 6, '#241818']], 3);
  }
  g.restore();
}
// rising lava: a glowing band with a wavy top across the screen
export function lavaRise(g, y, t) {
  glow(g, 960, y, 900, '#ff6a1a', 0.18);
  T.poly(g, [[-10, 1090], ...Array.from({ length: 21 }, (_, i) => [i * 96 - 10, y + (i % 2 ? 10 : -6) + Math.sin(t * 3 + i) * 6]), [1930, 1090]]); T.ink(g, VO.lava, 6);
  fill(g, 0, y + 20, 1920, 14, VO.lavaL); for (let i = 0; i < 12; i++) bev(g, (i * 170 + t * 40) % 1920, y + 60 + (i % 3) * 50, 60, 18, 6, VO.lavaD, 0);
}
// falling rock and its warning: a red pulsing square on the platform under it
export function fallingRock(g, x, y, r = 50, spin = 0) {
  g.save(); g.translate(x, y); g.rotate(spin); shaded(g, bevPts(-r, -r, r * 2, r * 2, r * 0.35), VO.rock, [[-r, -r, r * 2, r * 0.3, VO.rockL], [-r, r * 0.5, r * 2, r * 0.5, VO.rockD]], 6); T.line(g, [[-r * 0.3, -r * 0.4], [-r * 0.3, 0], [r * 0.3, 0], [r * 0.3, r * 0.3]], 5, '#ff8a2a'); g.restore();
  for (let k = 1; k <= 3; k++) fill(g, x - 4, y - r - k * 34, 8, 20, 'rgba(255,220,180,.5)');
}
export function rockWarn(g, x, y, w, t) { const a = 0.6 + Math.max(0, Math.sin(t * 8)) * 0.4; glow(g, x, y - 6, w * 0.7, '#ff3a2a', 0.35 * a); g.save(); g.globalAlpha = a; box(g, x - w / 2, y - 14, w, 14, '#ff3a2a', 4); g.restore(); g.fillStyle = 'rgba(20,10,10,.35)'; g.fillRect(x - w * 0.35, y - 8, w * 0.7, 8); }

// ---------- boss: Stone Totem, three carved heads stacked on stubby legs ----------
// top head spits fire, middle throws a leaf boomerang, bottom stomps; it crouches to stomp, and that is when the top head is in reach
const TH = {
  top: { c: '#a86a5a', l: '#c88a78', d: '#7a463c', eye: '#ffb02a' },
  mid: { c: '#7a9a6a', l: '#9ab88a', d: '#566e4a', eye: '#b8ff5a' },
  bot: { c: '#8a8a90', l: '#aaaab0', d: '#64646c', eye: '#5ad8ff' } };
export function leafBoomerang(g, x, y, s = 1, spin = 0) {
  g.save(); g.translate(x, y); g.rotate(spin); g.scale(s, s);
  for (const sx of [-1, 1]) { T.poly(g, [[0, -8], [sx * 30, -30], [sx * 80, -40], [sx * 96, -26], [sx * 70, -12], [sx * 30, 4], [0, 12]]); T.ink(g, '#5aa83a', 5); T.line(g, [[0, 0], [sx * 84, -30]], 4, '#2b7030'); for (const k of [24, 48]) T.line(g, [[sx * k, -k * 0.36], [sx * (k + 12), -k * 0.36 - 14]], 3, '#2b7030'); }
  box(g, -10, -10, 20, 20, '#7a4e26', 4);
  g.restore();
}
// one carved head; by = its bottom edge. side: profile facing +x
function totemHead(g, cx, by, w, h, P, o) {
  const { side = 0, angry = 0, open = 0, kind } = o, x0 = cx - w / 2, top = by - h;
  shaded(g, bevPts(x0, top, w, h, 18), P.c, [[x0, top, w, 16, P.l], [x0, top, 30, h, P.d], [x0, by - 26, w, 26, P.d]], 7);
  for (let k = x0 + 40; k < x0 + w - 30; k += 70) fill(g, k, top + 16, 6, h - 42, P.d);
  if (!side) {
    // brow ledge, square glowing eyes, block nose, rectangular mouth with tooth blocks
    for (const sx of [-1, 1]) {
      const ex = cx + sx * w * 0.24; box(g, ex - 34, top + 52, 68, 50, '#2a2026', 5); fill(g, ex - 24, top + 60, 48, 34, P.eye); fill(g, ex - 20, top + 62, 14, 12, '#ffffff'); glow(g, ex, top + 77, 60, P.eye, 0.35);
      T.poly(g, [[cx + sx * (w * 0.5 - 10), top + 30 - (angry ? 0 : 6)], [cx + sx * 12, top + 40 + (angry ? 18 : 0)], [cx + sx * 12, top + 58 + (angry ? 18 : 0)], [cx + sx * (w * 0.5 - 10), top + 46 - (angry ? 0 : 6)]]); T.ink(g, P.d, 5);
    }
    shaded(g, bevPts(cx - 22, top + 70, 44, 54, 6), P.l, [[cx - 24, top + 112, 48, 12, P.d]], 5);
    const mh = open ? 62 : 30, my = by - 30 - mh;
    box(g, cx - w * 0.3, my, w * 0.6, mh, open ? '#5a1020' : '#2a2026', 5);
    for (let k = cx - w * 0.3 + 6; k < cx + w * 0.3 - 20; k += 30) { box(g, k, my, 22, 14, '#e8e0d0', 3); if (open) box(g, k, my + mh - 14, 22, 14, '#e8e0d0', 3); }
    if (open && kind === 'top') { glow(g, cx, my + mh / 2, 90, '#ff8a2a', 0.6); fill(g, cx - w * 0.22, my + 16, w * 0.44, mh - 32, '#ffb03a'); }
  } else {
    T.poly(g, [[x0 + w, top + 70], [x0 + w + 40, top + 80], [x0 + w + 40, top + 130], [x0 + w, top + 134]]); T.ink(g, P.l, 6);
    const ex = cx + w * 0.18; box(g, ex - 30, top + 52, 60, 50, '#2a2026', 5); fill(g, ex - 18, top + 60, 40, 34, P.eye); glow(g, ex, top + 77, 60, P.eye, 0.35);
    T.poly(g, [[cx - 20, top + 34], [x0 + w, top + 40 + (angry ? 18 : 0)], [x0 + w, top + 56 + (angry ? 18 : 0)], [cx - 20, top + 50]]); T.ink(g, P.d, 5);
    const mh = open ? 62 : 30; box(g, cx + w * 0.1, by - 30 - mh, w * 0.4, mh, open ? '#5a1020' : '#2a2026', 5);
    for (let k = cx + w * 0.1 + 6; k < cx + w * 0.5 - 18; k += 30) box(g, k, by - 30 - mh, 20, 14, '#e8e0d0', 3);
    if (open && kind === 'top') glow(g, x0 + w, by - 30 - mh / 2, 90, '#ff8a2a', 0.6);
    fill(g, x0 + 40, top + 70, 30, 60, P.d);
  }
  // per-head decor: fire crown on top, leaf fans and moss on the middle, nothing on the stomper but cracks
  if (kind === 'top') { for (const [k, fh] of [[-0.3, 60], [-0.1, 90], [0.1, 96], [0.3, 64]]) flame(g, cx + k * w, top + 4, fh, o.t || 0, k * 10); }
  if (kind === 'mid') {
    for (const sx of side ? [-1] : [-1, 1]) for (const [a, L] of [[-0.5, 120], [0, 140], [0.5, 110]]) { g.save(); g.translate(cx + sx * w / 2, top + h * 0.4); g.rotate(sx * (Math.PI / 2) + a * sx); T.poly(g, [[-16, 0], [16, 0], [22, -L * 0.5], [0, -L], [-22, -L * 0.5]]); T.ink(g, '#5aa83a', 5); T.line(g, [[0, -4], [0, -L * 0.85]], 4, '#2b7030'); g.restore(); }
    for (const [a, b] of [[-0.4, 0], [0.1, 0], [0.32, 0]]) { fill(g, cx + a * w, top, 50, 14, C.moss); fill(g, cx + a * w + 10, top + 14, 12, 26, C.moss); }
  }
  if (kind === 'bot') { T.line(g, [[x0 + w * 0.7, top + 20], [x0 + w * 0.7, top + 50], [x0 + w * 0.78, top + 50], [x0 + w * 0.78, top + 80]], 5, P.d); }
}
export function stompDust(g, x, y, t) {
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const k = (t * 1.5 + i * 0.12) % 1, d = 60 + i * 50 + k * 60; g.save(); g.globalAlpha = 1 - k * 0.7; bev(g, x + sx * d - 16, y - 20 - Math.sin(k * Math.PI) * 40 - (4 - i) * 6, 32, 28, 8, '#c8b89a', 4); g.restore(); }
  for (const sx of [-1, 1]) for (const k of [0, 1, 2]) T.line(g, [[x + sx * (170 + k * 30), y - 70 + k * 18], [x + sx * (200 + k * 30), y - 90 + k * 18]], 6, '#ffffff');
}
// heads: how many are left (3, 2, 1), counted from the bottom. crouch squashes the legs so the top head comes down
export function totemFront(g, o) { totem(g, { ...o, side: 0 }); }
export function totemSide(g, o) { totem(g, { ...o, side: 1 }); }
function totem(g, o) {
  const { x, y, s = 1, t = 0, side = 0, facing = 1, heads = 3, crouch = 0, open = 0 } = o, angry = heads < 3 ? 1 : 0;
  g.save(); g.translate(x, y); g.scale(s * (side ? facing : 1), s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-220, -8, 440, 16);
  const legH = crouch ? 20 : 80, lw = side ? 1 : 2;
  for (let i = 0; i < lw; i++) { const lx = side ? -40 : (i ? 70 : -150); shaded(g, [[lx, -legH], [lx + 80, -legH], [lx + 80, -24], [lx + 100, -24], [lx + 100, 0], [lx - 20, 0], [lx - 20, -24], [lx, -24]], TH.bot.d, [[lx - 20, -legH, 120, 10, TH.bot.c]], 6); }
  const order = [['bot', side ? 280 : 360, 210], ['mid', side ? 250 : 320, 190], ['top', side ? 230 : 290, 180]].slice(0, heads);
  // angry heads glow red-eyed and shake a little
  let by = -legH + 6; const sh = angry ? Math.sin(t * 30) * 3 : 0;
  // crouched, the heads sink into each other and the top one pulses: that is the moment to hit it
  order.forEach(([kind, w, h], i) => {
    const P = angry ? { ...TH[kind], eye: '#ff4a3a' } : TH[kind], last = i === order.length - 1;
    const a = 0.6 + Math.sin(t * 10) * 0.3;
    if (crouch && last) glow(g, 0, by - h / 2, w * 0.9, '#fff07a', a * 0.6);
    totemHead(g, sh * (i % 2 ? -1 : 1), by, w, h, P, { side, angry, open: open && last, kind, t });
    if (crouch && last) { g.save(); g.globalAlpha = a; T.poly(g, bevPts(-w / 2 - 10, by - h - 10, w + 20, h + 20, 24)); g.lineWidth = 12; g.strokeStyle = '#fff07a'; g.stroke(); g.restore(); }
    by -= h - (crouch ? 30 : 8);
  });
  g.restore();
}
