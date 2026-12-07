// World 13 «Цукеркова країна» (levels 61-65): background layers, tiles, foes, props and the boss Lollipop Dragon.
// Same build as spacelevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#2a1420';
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

// ---------- palette ----------
export const C = {
  sponge: '#f0c27a', spongeL: '#fad89a', spongeD: '#c89450', jam: '#e0446a',
  cream: '#fff4ec', pink: '#ff8ab8', pinkD: '#d85a90', mint: '#7fe0c0', mintD: '#4ab090',
  choco: '#7a4428', chocoL: '#9a5c38', chocoD: '#54301c',
  wafer: '#e8b868', waferD: '#b88638', waferL: '#f8d898',
  jelly: '#5ad06a', jellyL: '#a8f0a0', jellyD: '#2e9a48',
  caramel: '#e08a2a', caramelL: '#ffc060', caramelD: '#a85a14',
  cane: '#f04050', lemon: '#ffe060', grape: '#a070e0' };
const SPRINKLES = ['#ff5a8a', '#5ad0ff', '#ffe060', '#7fe07f', '#b07aff', '#ffffff'];

// ---------- background layers ----------
// a soft lilac haze over every far layer: platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(70,40,90,.48)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
function cloud(g, x, y, w, col) { bev(g, x - w / 2, y - w * 0.16, w, w * 0.32, w * 0.08, col, 0); bev(g, x - w * 0.28, y - w * 0.3, w * 0.5, w * 0.26, w * 0.07, col, 0); }
export function candySky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#8a7ad0', '#c08ad8', '#f0a8c8', '#ffd0b8']); g.fillRect(0, 0, 1920, h);
  // a big square sun like a lemon drop
  glow(g, 1560, 190, 200, '#fff0a0', 0.35); oct(g, 1560, 190, 70, '#ffe890', 0); oct(g, 1560, 190, 44, '#fff6c8', 0);
  // cotton-candy clouds drift slowly
  for (const [x, y, w, col] of [[300, 160, 340, '#ffd4ec'], [900, 110, 280, '#e8d4ff'], [1240, 300, 240, '#ffe0f0'], [520, 380, 200, '#f0dcff']]) cloud(g, ((x + t * 14) % 2200) - 140, y, w, col);
}
// far layer: ice-cream mountains (scoops on waffle cones), a stepped cake castle and a chocolate waterfall that really pours
function scoopMountain(g, x, base, w, h, cols) {
  // a mountain of ice-cream scoops, widest at the bottom, each with a drippy rim, a cherry and a wafer stick on top
  let y = base + 40, sw = w;
  cols.forEach((c, i) => {
    const sh = h / cols.length;
    bev(g, x - sw / 2, y - sh, sw, sh + 10, sh * 0.3, c, 0);
    for (let k = 0; k < 7; k++) fill(g, x - sw / 2 + 12 + k * (sw - 40) / 6, y - 6, 18, 10 + (k % 3) * 12, c);
    fill(g, x - sw / 2 + sh * 0.3, y - sh + 8, sw * 0.28, 10, 'rgba(255,255,255,.3)');
    const r = rnd(i * 17 + (x | 0)); for (let k = 0; k < 10; k++) fill(g, x - sw * 0.4 + r() * sw * 0.8, y - sh * 0.85 + r() * sh * 0.6, 8, 4, 'rgba(255,255,255,.35)');
    y -= sh - 6; sw *= 0.74;
  });
  T.poly(g, [[x + 14, y + 10], [x + 30, y + 10], [x + 70, y - 70], [x + 54, y - 70]]); T.ink(g, '#c8a070', 0);
  oct(g, x - 10, y - 10, 20, '#c8405a', 0); fill(g, x - 12, y - 52, 5, 26, '#7a5a40');
}
function cakeCastle(g, cx, base, t) {
  const tiers = [[360, 120, '#c48aa8'], [270, 110, '#d498b6'], [180, 100, '#e2a8c4']];
  let y = base;
  for (const [w, h, col] of tiers) {
    box(g, cx - w / 2, y - h, w, h, col, 0); fill(g, cx - w / 2, y - h * 0.55, w, 12, '#b87098');
    fill(g, cx - w / 2, y - h, w, 14, '#f2d8e6'); for (let k = 0; k < w - 10; k += 30) fill(g, cx - w / 2 + k + 6, y - h + 14, 12, 10 + (k % 4) * 5, '#f2d8e6');
    for (let k = 1; k < 4; k++) { const wx = cx - w / 2 + k * w / 4 - 10; box(g, wx, y - h * 0.4, 20, 24, Math.sin(t * 1.5 + k + w) > 0 ? '#ffe0a0' : '#a86a90', 0); }
    y -= h;
  }
  // candle towers with flickering flames
  for (const dx of [-70, 0, 70]) { const ch = dx ? 60 : 90; box(g, cx + dx - 9, y - ch, 18, ch, '#f2d8e6', 0); for (let k = 8; k < ch; k += 20) fill(g, cx + dx - 9, y - ch + k, 18, 6, '#d07090'); const f = 1 + 0.15 * Math.sin(t * 9 + dx); glow(g, cx + dx, y - ch - 14, 34, '#ffc060', 0.4); T.poly(g, [[cx + dx, y - ch - 30 * f], [cx + dx + 8, y - ch - 8], [cx + dx - 8, y - ch - 8]]); T.ink(g, '#ffd070', 0); }
}
function chocoFall(g, x, top, bottom, w, t) {
  fill(g, x, top, w, bottom - top, '#7a4c48');
  for (let k = 0; k < 4; k++) { const off = ((t * 140 + k * 70) % 280); for (let y = top - 280 + off; y < bottom; y += 280) fill(g, x + 6 + k * (w - 12) / 4, Math.max(top, y), 8, Math.min(90, bottom - Math.max(top, y)), '#946460'); }
  fill(g, x - 8, top - 10, w + 16, 16, '#946460');
  // splash pool at the foot
  for (let k = 0; k < 5; k++) { const ph = (t * 2 + k * 0.2) % 1; oct(g, x + w / 2 + (k - 2) * 26, bottom - 6 - ph * 26, 10 * (1 - ph) + 3, '#946460', 0); }
  fill(g, x - 70, bottom - 6, w + 140, 18, '#7a4c48');
}
export function candyFar(g, t, base = 760) {
  scoopMountain(g, 260, base - 150, 420, 520, ['#c08060', '#f090b8', '#90e0c0']);
  scoopMountain(g, 1680, base - 160, 380, 470, ['#90e0c0', '#fff0c8', '#f090b8']);
  cakeCastle(g, 980, base - 170, t);
  chocoFall(g, 570, base - 470, base - 150, 70, t);
  // far rolling cake hills, two rows with cream caps
  const rows = [[base - 160, '#9a70a8', '#b48cc0', 13], [base - 70, '#ac78ac', '#c494c4', 29]];
  for (const [y, c, l, seed] of rows) {
    const r = rnd(seed), pts = [[-20, base + 200]]; let x = -20;
    while (x < 1960) { const hh = 20 + r() * 80, w = 160 + r() * 180; pts.push([x, y - hh], [x + w, y - hh]); x += w; }
    pts.push([1960, base + 200]); T.poly(g, pts); T.ink(g, c, 0);
    for (let i = 1; i < pts.length - 1; i += 2) { const [x0, y0] = pts[i], [x1] = pts[i + 1]; fill(g, x0, y0, x1 - x0, 12, l); for (let k = x0 + 10; k < x1 - 20; k += 50) fill(g, k, y0 + 12, 14, 10 + ((k | 0) % 3) * 8, l); }
  }
  // a row of tiny cupcake trees on the far hills
  const r = rnd(41); for (let i = 0; i < 18; i++) { const x = 40 + i * 108 + r() * 40, y = base - 70 - r() * 30; T.poly(g, [[x - 18, y], [x - 22, y - 26], [x + 22, y - 26], [x + 18, y]]); T.ink(g, '#b08098', 0); bev(g, x - 26, y - 50, 52, 28, 9, ['#c8a0c8', '#d0a8b8', '#b8b0d8'][i % 3], 0); }
}
// mid layer: big swirl lollipops (the swirl turns), gumdrop bushes, a candy-cane arch, a gingerbread house, wrapped-candy flowers that sway
function lolliTree(g, x, y, h, r, col, colL, t = 0) {
  box(g, x - 10, y - h, 20, h, '#f4e8e0', 4); for (let k = 0; k < h; k += 28) T.line(g, [[x - 8, y - h + k + 12], [x + 8, y - h + k]], 6, '#e88aa0');
  const cy = y - h - r * 0.7;
  oct(g, x, cy, r, col, 4);
  g.save(); oct(g, x, cy, r - 4, null, 0); g.clip(); g.translate(x, cy); g.rotate(t * 0.6);
  for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); T.poly(g, [[0, 0], [r, -r * 0.25], [r, r * 0.3]]); T.ink(g, colL, 0); }
  g.restore();
  oct(g, x, cy, r * 0.22, '#ffffff', 3);
}
function gumdrop(g, x, y, w, col, colL) {
  const h = w * 0.7;
  T.poly(g, [[x - w / 2, y], [x - w / 2, y - h * 0.5], [x - w * 0.3, y - h], [x + w * 0.3, y - h], [x + w / 2, y - h * 0.5], [x + w / 2, y]]); T.ink(g, col, 4);
  fill(g, x - w * 0.28, y - h + 10, w * 0.22, 10, colL);
  const r = rnd((x | 0) + 3); for (let i = 0; i < 8; i++) fill(g, x - w * 0.4 + r() * w * 0.8, y - h * 0.8 + r() * h * 0.7, 5, 5, 'rgba(255,255,255,.7)');
}
function caneArch(g, x, y, w, h) {
  const seg = (pts) => { T.line(g, pts, 26, INK); T.line(g, pts, 18, '#f8eeee'); };
  const L = [[x - w / 2, y], [x - w / 2, y - h], [x - w / 4, y - h - w * 0.22], [x + w / 4, y - h - w * 0.22], [x + w / 2, y - h], [x + w / 2, y]];
  seg(L);
  for (let k = 0; k < L.length - 1; k++) { const [a, b] = L[k], [c, d] = L[k + 1], n = Math.max(2, Math.hypot(c - a, d - b) / 30 | 0); for (let i = 0; i < n; i++) { const px = a + (c - a) * (i + 0.5) / n, py = b + (d - b) * (i + 0.5) / n; fill(g, px - 6, py - 6, 12, 12, '#e85868'); } }
}
function candyFlower(g, x, y, t, col) {
  const sw = Math.sin(t * 2 + x) * 0.12;
  g.save(); g.translate(x, y); g.rotate(sw);
  T.line(g, [[0, 0], [0, -70]], 6, '#5aa070'); bev(g, -14, -40, 16, 10, 3, '#6ab880', 2);
  // a wrapped candy as the bloom
  T.poly(g, [[-34, -84], [-18, -78], [-18, -66], [-34, -60]]); T.ink(g, col, 3); T.poly(g, [[34, -84], [18, -78], [18, -66], [34, -60]]); T.ink(g, col, 3);
  bev(g, -18, -84, 36, 24, 8, col, 3); fill(g, -10, -80, 10, 5, 'rgba(255,255,255,.7)');
  g.restore();
}
function gingerHouse(g, x, y, w, t) {
  const h = w * 0.62;
  shaded(g, [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], '#c07a40', [[x - w / 2, y - h, w * 0.1, h, '#a0602c']], 4);
  T.poly(g, [[x - w * 0.6, y - h], [x, y - h - w * 0.42], [x + w * 0.6, y - h]]); T.ink(g, '#f4ecf4', 4);
  for (let k = 0; k < 5; k++) fill(g, x - w * 0.55 + k * w * 0.24, y - h + 2, 14, 14 + (k % 2) * 10, '#f4ecf4');
  for (const [k, col] of [[0, '#ff6a8a'], [1, '#6ad0ff'], [2, '#ffe060']]) oct(g, x - w * 0.24 + k * w * 0.24, y - h - w * 0.1, 8, col, 3);
  for (const dx of [-0.24, 0.24]) { const lit = Math.sin(t * 1.2 + dx * 9) > -0.3; box(g, x + dx * w - 18, y - h * 0.7, 36, 30, lit ? '#ffe8a0' : '#b08860', 4); fill(g, x + dx * w - 2, y - h * 0.7, 4, 30, '#c07a40'); }
  box(g, x - 20, y - 60, 40, 60, '#7a4428', 4); oct(g, x + 10, y - 30, 4, '#ffe060', 0);
  // chimney with puffs of sugar smoke
  box(g, x + w * 0.22, y - h - w * 0.36, 26, 44, '#a0602c', 4);
  for (let k = 0; k < 3; k++) { const ph = (t * 0.5 + k / 3) % 1; g.save(); g.globalAlpha = 0.7 * (1 - ph); bev(g, x + w * 0.22 + 13 - 14 + ph * 30, y - h - w * 0.36 - 20 - ph * 110, 28 + ph * 20, 22 + ph * 14, 6, '#ffffff', 0); g.restore(); }
}
export function candyMid(g, t, groundY) {
  candyFar(g, t, groundY);
  g.save(); g.fillStyle = 'rgba(90,50,100,.22)'; g.fillRect(0, 0, 1920, 1080); g.restore();
  gumdrop(g, 80, groundY, 150, '#c878b0', '#e8a0d0'); gumdrop(g, 1320, groundY, 170, '#78b8a8', '#a0e0d0');
  lolliTree(g, 200, groundY + 6, 250, 84, '#ff8ab8', '#ffe0ee', t);
  gingerHouse(g, 520, groundY - 4, 230, t);
  caneArch(g, 1060, groundY, 220, 200);
  lolliTree(g, 860, groundY + 4, 170, 58, '#80d8f0', '#e0f8ff', t + 1);
  lolliTree(g, 1560, groundY + 6, 230, 74, '#ffd060', '#fff8d8', t + 2);
  gumdrop(g, 1760, groundY, 130, '#e0a060', '#f8c890');
  lolliTree(g, 1860, groundY, 150, 52, '#b88cf0', '#f0e4ff', t + 3);
  for (const [x, col] of [[330, '#ff6a8a'], [700, '#ffe060'], [1200, '#6ad0ff'], [1440, '#a070e0'], [1680, '#ff9a5a']]) candyFlower(g, x, groundY, t, col);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
const sprinkles = (g, seed, y0, y1) => { const r = rnd(seed); for (let i = 0; i < 7; i++) { const x = 12 + r() * 68, y = y0 + r() * (y1 - y0); g.save(); g.translate(x, y); g.rotate(r() < 0.5 ? 0.5 : -0.5); fill(g, -6, -2, 12, 5, SPRINKLES[i % SPRINKLES.length]); g.restore(); } };
export function tile(g, kind, x, y, s = 1, t = 0, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const sponge = () => {
    box(g, 0, 0, S, S, C.sponge, lw); fill(g, 3, 3, 8, S - 6, C.spongeD);
    fill(g, 3, 44, S - 6, 12, C.jam); fill(g, 3, 56, S - 6, 6, C.cream);
    for (const [a, b] of [[24, 20], [62, 28], [36, 76], [74, 80]]) fill(g, a, b, 8, 6, C.spongeD);
    for (const [a, b] of [[40, 14], [16, 70]]) fill(g, a, b, 6, 6, C.spongeL);
  };
  if (kind === 'cakeTop') {
    sponge();
    // pink icing with square drips over the sponge
    box(g, 0, 0, S, 24, C.pink, lw); fill(g, 3, 3, S - 6, 6, '#ffc4dc');
    for (const [a, w, h] of [[6, 14, 18], [30, 12, 10], [52, 16, 22], [78, 12, 12]]) { box(g, a, 20, w, h, C.pink, 3); }
    sprinkles(g, (x * 7 + 3) | 0, 4, 18);
  } else if (kind === 'cake') sponge();
  else if (kind === 'choco') {
    // chocolate bar: four raised squares, the light catches the top-left edges
    box(g, 0, 0, S, S, C.choco, lw); fill(g, 3, 3, 8, S - 6, C.chocoD);
    for (const [a, b] of [[10, 10], [52, 10], [10, 52], [52, 52]]) { box(g, a, b, 34, 34, C.chocoL, 3); fill(g, a + 3, b + 3, 28, 5, '#b87850'); fill(g, a + 3, b + 26, 28, 5, C.chocoD); }
  } else if (kind === 'chocoTop') {
    tile(g, 'choco', 0, 0); box(g, 0, 0, S, 18, '#fff0f4', lw);
    for (const [a, w, h] of [[10, 16, 14], [46, 12, 22], [72, 16, 10]]) box(g, a, 14, w, h, '#fff0f4', 3);
  } else if (kind === 'wafer') {
    // wafer: breaks under big Sava, so it shows a light cross-hatch and a thin crack
    box(g, 0, 0, S, S, C.wafer, lw); fill(g, 3, 3, 8, S - 6, C.waferD);
    for (let k = 20; k < S; k += 22) { fill(g, k - 3, 4, 6, S - 8, C.waferD); fill(g, 4, k - 3, S - 8, 6, C.waferD); }
    for (let a = 8; a < S; a += 22) for (let b = 8; b < S; b += 22) fill(g, a, b, 6, 4, C.waferL);
    box(g, 0, 0, S, 10, C.waferL, lw);
    if (o.crack) T.line(g, [[40, 0], [48, 26], [36, 48], [52, 70]], 4, INK);
  } else if (kind === 'jelly') {
    // jelly trampoline: see-through green block that squashes when Sava lands; o.squash 0..1
    const q = o.squash || 0, h = S * (1 - 0.3 * q), w = S * (1 + 0.08 * q), x0 = (S - w) / 2, y0 = S - h;
    g.save(); g.globalAlpha = 0.92;
    shaded(g, bevPts(x0, y0, w, h, 14), C.jelly, [[x0, y0 + h * 0.7, w, h * 0.3, C.jellyD], [x0, y0, w * 0.14, h, C.jellyD]], lw);
    g.restore();
    fill(g, x0 + 18, y0 + 12, w * 0.42, 9, C.jellyL); fill(g, x0 + 18, y0 + 24, 10, 16, C.jellyL);
    for (const [a, b] of [[60, 50], [34, 64]]) box(g, x0 + a * w / S, y0 + b * h / S, 10, 10, '#c8ffc0', 2);
    // springy arrows on top show it throws you up
    const k = (t * 1.6) % 1;
    g.save(); g.globalAlpha = 1 - k; T.poly(g, [[48, y0 - 30 - 20 * k], [66, y0 - 12 - 20 * k], [30, y0 - 12 - 20 * k]]); T.ink(g, C.jellyL, 3); g.restore();
  } else if (kind === 'caramel') {
    // sticky caramel wall: glossy amber with slow drips; Sava sticks to it and climbs
    box(g, 0, 0, S, S, C.caramel, lw); fill(g, 3, 3, 10, S - 6, C.caramelD);
    // a diagonal glossy streak and trapped air bubbles
    g.save(); T.poly(g, [[0, 0], [S, 0], [S, S], [0, S]]); g.clip();
    T.poly(g, [[30, 0], [52, 0], [14, S], [-8, S]]); T.ink(g, C.caramelL, 0); T.poly(g, [[60, 0], [68, 0], [30, S], [22, S]]); T.ink(g, '#ffd890', 0);
    g.restore();
    for (const [a, b, r] of [[66, 30, 7], [76, 62, 5], [58, 78, 4]]) oct(g, a, b, r, '#ffd890', 2);
    if (o.drip) { const d = (t * 0.4) % 1; for (const [a, ph] of [[40, 0], [74, 0.5]]) { const L = 8 + 26 * ((d + ph) % 1); box(g, a, S - 3, 12, L, C.caramel, 3); box(g, a - 2, S - 3 + L, 16, 10, C.caramel, 3); } }
  } else if (kind === 'caneBar') {
    // a thin candy-cane bar: half a tile high, so it reads as a light ledge
    shaded(g, [[0, 0], [S, 0], [S, 32], [0, 32]], '#f8f0f0', [[0, 24, S, 8, '#e0d0d8']], lw);
    for (let k = -16; k < S; k += 32) { T.poly(g, [[k, 32], [k + 16, 32], [k + 34, 0], [k + 18, 0]]); g.save(); T.poly(g, [[0, 0], [S, 0], [S, 32], [0, 32]]); g.clip(); T.poly(g, [[k, 32], [k + 16, 32], [k + 34, 0], [k + 18, 0]]); T.ink(g, C.cane, 0); g.restore(); }
    T.poly(g, [[0, 0], [S, 0], [S, 32], [0, 32]]); T.ink(g, null, lw); fill(g, 4, 5, S - 8, 5, 'rgba(255,255,255,.7)');
  } else if (kind === 'frozen') {
    // chocolate river frozen by an ice-cream scoop: pale blue frost over chocolate, melts back when o.melt reaches 1
    const m = o.melt || 0, h = 40 * (1 - 0.6 * m);
    shaded(g, [[0, 0], [S, 0], [S, h], [0, h]], '#b8a8c0', [[0, 0, S, 10, '#e8f4ff'], [0, h - 8, S, 8, C.chocoL]], lw);
    for (const [a, w] of [[10, 22], [50, 30]]) fill(g, a, 14, w, 6, '#ffffff');
    for (const [a, b] of [[30, 26], [72, 20]]) { T.line(g, [[a - 6, b], [a + 6, b]], 3, '#a8d8ff'); T.line(g, [[a, b - 6], [a, b + 6]], 3, '#a8d8ff'); }
    if (m > 0) for (const a of [20, 64]) box(g, a, h - 2, 12, 10 + 20 * m, C.choco, 3);
  } else if (kind === 'gift') {
    // checkpoint block: a candy box with a ribbon
    box(g, 0, 0, S, S, C.mint, lw); fill(g, 3, 3, 8, S - 6, C.mintD);
    box(g, 38, 0, 20, S, C.pink, 3); box(g, 0, 38, S, 20, C.pink, 3);
    T.poly(g, [[48, 30], [22, 10], [20, 34]]); T.ink(g, C.pinkD, 3); T.poly(g, [[48, 30], [74, 10], [76, 34]]); T.ink(g, C.pinkD, 3); box(g, 40, 22, 16, 16, C.pink, 3);
  }
  g.restore();
}
// chocolate river: a hazard pool, slow brown waves with a cream glint
export function chocoRiver(g, x0, x1, y, t, depth = 140) {
  fill(g, x0, y, x1 - x0, depth, C.chocoD);
  fill(g, x0, y, x1 - x0, 30, C.choco);
  for (let x = x0; x < x1; x += 64) { const k = Math.sin(t * 3 + x * 0.04) * 5; box(g, x + 6, y - 6 + k, 40, 14, C.chocoL, 3); fill(g, x + 12, y - 3 + k, 14, 4, '#c89070'); }
  T.line(g, [[x0, y], [x1, y]], 5, INK);
}

// ---------- shared foe parts ----------
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
function blockEye(g, x, y, w, h, iris, look = 0, angry = 0) {
  box(g, x, y, w, h, '#ffffff', 5);
  const iw = w * 0.5, ih = h * 0.74, ix = x + (w - iw) / 2 + look * w * 0.16, iy = y + h * 0.13;
  fill(g, ix, iy, iw, ih, angry ? '#ff4a3a' : iris); fill(g, ix + iw * 0.25, iy + ih * 0.2, iw * 0.5, ih * 0.6, INK); fill(g, ix + 2, iy + 2, iw * 0.3, iw * 0.3, '#ffffff');
}
function brow(g, x, y, w, dir) { T.poly(g, [[x, y - (dir > 0 ? 12 : 0)], [x + w, y - (dir > 0 ? 0 : 12)], [x + w, y + 8 - (dir > 0 ? 0 : 12)], [x, y + 8 - (dir > 0 ? 12 : 0)]]); T.ink(g, INK, 0); }
const shadow = (g, w) => { g.fillStyle = 'rgba(40,20,50,.25)'; g.fillRect(-w / 2, -6, w, 12); };
// see-through gummy: base fill at 0.9 alpha, a bright inner glint and a darker bottom band
function gummy(g, pts, col, colL, colD, bounds, lw = 6) {
  const [bx, by, bw, bh] = bounds;
  g.save(); g.globalAlpha = 0.93; shaded(g, pts, col, [[bx, by + bh * 0.72, bw, bh * 0.28, colD], [bx, by, bw * 0.12, bh, colD]], lw); g.restore();
  g.save(); T.poly(g, pts); g.clip(); fill(g, bx + bw * 0.2, by + bh * 0.12, bw * 0.28, 10, colL); fill(g, bx + bw * 0.2, by + bh * 0.12, 10, bh * 0.22, colL); g.restore();
}

// sugar crystals: small white squares with a soft shadow, scattered by seed
function sugar(g, x0, y0, w, h, seed, n = 8) { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, z = 3 + (r() * 3 | 0); fill(g, x + 1, y + 2, z, z, 'rgba(60,20,40,.2)'); fill(g, x, y, z, z, 'rgba(255,255,255,.8)'); } }
// trapped air bubbles inside see-through candy
function bubbles(g, list, col) { for (const [x, y, r] of list) { oct(g, x, y, r, alpha(col, 0.55), 2); fill(g, x - r * 0.4, y - r * 0.5, r * 0.5, r * 0.4, '#ffffff'); } }
function mouth(g, x, y, w, angry, teeth = true) {
  if (angry) { box(g, x - w / 2, y, w, 20, '#5a1020', 4); if (teeth) for (let k = 0; k < 3; k++) { T.poly(g, [[x - w / 2 + 6 + k * w / 3, y + 2], [x - w / 2 + 6 + k * w / 3 + w / 4, y + 2], [x - w / 2 + 6 + k * w / 3 + w / 8, y + 12]]); T.ink(g, '#ffffff', 2); } fill(g, x - 8, y + 12, 16, 6, '#e0607a'); }
  else { T.line(g, [[x - w / 2, y], [x - w / 4, y + 8], [x + w / 4, y + 8], [x + w / 2, y]], 5, INK); }
}

// ---------- foe: jelly bear (walks, stomp him: he squashes flat and wobbles back) ----------
// see-through gummy with a mould seam down the middle, a lighter tummy, bubbles inside, sugar crust and a bitten ear
export const JB = { body: '#ff5a5a', light: '#ffb0a0', dark: '#c02a3a', deep: '#8a1a2a' };
function bearHeadFront(g, col, angry, t) {
  for (const sx of [-1, 1]) { gummy(g, bevPts(sx * 52 - 24, -266, 48, 44, 12), col.body, col.light, col.dark, [sx * 52 - 24, -266, 48, 44], 5); bev(g, sx * 52 - 12, -254, 24, 20, 6, col.dark, 0); }
  // a little bite out of the left ear
  T.poly(g, [[-76, -266], [-58, -266], [-62, -258], [-70, -254], [-76, -256]]); T.ink(g, '#ffd8e0', 3);
  gummy(g, bevPts(-68, -248, 136, 108, 28), col.body, col.light, col.dark, [-68, -248, 136, 108]);
  fill(g, -2, -244, 4, 100, alpha(col.deep, 0.35));
  bubbles(g, [[-44, -176, 6], [46, -200, 5]], col.light);
  bev(g, -32, -186, 64, 40, 12, col.light, 4); fill(g, -20, -180, 40, 6, '#ffffff');
  bev(g, -14, -188, 28, 16, 5, col.deep, 3); fill(g, -8, -186, 8, 5, '#ffffff');
  blockEye(g, -48, -226, 34, 32, '#4a1a2a', 0, angry); blockEye(g, 14, -226, 34, 32, '#4a1a2a', 0, angry);
  if (angry) { brow(g, -52, -236, 40, 1); brow(g, 12, -236, 40, -1); } else { fill(g, -48, -238, 30, 6, col.deep); fill(g, 18, -238, 30, 6, col.deep); }
  for (const sx of [-1, 1]) fill(g, sx * 50 - 10, -176, 20, 8, alpha('#ff9ab0', 0.8));
  mouth(g, 0, -158, 30, angry);
  sugar(g, -60, -246, 120, 30, 3, 7);
}
export function bearFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0, squash = 0 } = o, col = { ...JB, ...o.col }, wob = Math.sin(t * 8) * 4 * (1 - squash);
  g.save(); g.translate(x, y); g.scale(s * (1 + 0.5 * squash), s * (1 - 0.6 * squash));
  shadow(g, 170);
  for (const sx of [-1, 1]) { gummy(g, bevPts(sx * 44 - 28, -52, 56, 52, 14), col.body, col.light, col.dark, [sx * 44 - 28, -52, 56, 52], 5); for (const k of [-12, 0, 12]) fill(g, sx * 44 + k - 4, -12, 8, 8, col.deep); fill(g, sx * 44 - 10, -30, 20, 12, col.dark); }
  gummy(g, bevPts(-72, -152, 144, 114, 30), col.body, col.light, col.dark, [-72, -152, 144, 114]);
  fill(g, -2, -150, 4, 110, alpha(col.deep, 0.35));
  bev(g, -42, -128, 84, 70, 18, alpha(col.light, 0.6), 0); fill(g, -30, -120, 30, 8, '#ffffff');
  bubbles(g, [[-30, -80, 7], [24, -100, 5], [40, -66, 4]], col.light);
  for (const sx of [-1, 1]) { const dy = sx > 0 ? wob : -wob; gummy(g, bevPts(sx * 84 - 22, -138 + dy, 44, 64, 14), col.body, col.light, col.dark, [sx * 84 - 22, -138, 44, 64], 5); for (const k of [-10, 0, 10]) fill(g, sx * 84 + k - 3, -82 + dy, 6, 6, col.deep); }
  sugar(g, -66, -150, 132, 100, 11, 5);
  bearHeadFront(g, col, angry, t);
  g.restore();
}
export function bearSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, angry = 0, squash = 0 } = o, col = { ...JB, ...o.col }, st = Math.sin(t * 8) * 12 * (1 - squash);
  g.save(); g.translate(x, y); g.scale(s * facing * (1 + 0.5 * squash), s * (1 - 0.6 * squash));
  shadow(g, 190);
  gummy(g, bevPts(-56 - st * 0.5, -52, 54, 52, 14), col.body, col.light, col.dark, [-56, -52, 54, 52], 5);
  gummy(g, bevPts(-100, -128, 34, 30, 10), col.body, col.light, col.dark, [-100, -128, 34, 30], 5);
  gummy(g, bevPts(-80, -154, 150, 116, 32), col.body, col.light, col.dark, [-80, -154, 150, 116]);
  bev(g, -10, -128, 70, 74, 18, alpha(col.light, 0.6), 0);
  bubbles(g, [[-40, -90, 7], [10, -120, 5]], col.light);
  gummy(g, bevPts(-2 + st * 0.5, -52, 54, 52, 14), col.body, col.light, col.dark, [-2, -52, 54, 52], 5); for (const k of [8, 22, 36]) fill(g, k + st * 0.5, -12, 7, 7, col.deep);
  gummy(g, bevPts(20, -138, 46, 62, 14), col.body, col.light, col.dark, [20, -138, 46, 62], 5); for (const k of [26, 38, 50]) fill(g, k, -84, 6, 6, col.deep);
  sugar(g, -70, -150, 130, 100, 17, 5);
  // head: ear, muzzle forward, nose, one eye
  gummy(g, bevPts(-34, -268, 48, 44, 12), col.body, col.light, col.dark, [-34, -268, 48, 44], 5); bev(g, -22, -256, 24, 20, 6, col.dark, 0);
  gummy(g, bevPts(-56, -250, 128, 108, 28), col.body, col.light, col.dark, [-56, -250, 128, 108]);
  bubbles(g, [[-30, -180, 6]], col.light);
  bev(g, 44, -200, 52, 44, 12, col.light, 4); fill(g, 52, -194, 26, 6, '#ffffff'); bev(g, 80, -204, 22, 18, 5, col.deep, 3); fill(g, 84, -202, 7, 5, '#ffffff');
  blockEye(g, 20, -228, 32, 32, '#4a1a2a', 1, angry);
  if (angry) brow(g, 16, -238, 40, 1); else fill(g, 20, -240, 30, 6, col.deep);
  fill(g, 6, -178, 20, 8, alpha('#ff9ab0', 0.8));
  if (angry) { box(g, 60, -160, 34, 16, '#5a1020', 4); T.poly(g, [[64, -158], [74, -158], [69, -150]]); T.ink(g, '#ffffff', 2); } else T.line(g, [[60, -162], [88, -164]], 5, INK);
  sugar(g, -50, -248, 110, 24, 21, 5);
  g.restore();
}

// ---------- foe: candy snake (a chain of hard candies in many colours; slithers low, then rears up and strikes) ----------
// every bead is a real sweet: round drops with a gloss spot, striped mints, and a wrapped candy every few beads
export const SN = { cols: [['#ff5a6a', '#ffb0b8', '#c02a48'], ['#ffa030', '#ffd890', '#c06a10'], ['#ffe040', '#fff4a8', '#c0a010'], ['#6ad860', '#c0f4a8', '#2e9a3a'], ['#40c0f0', '#b0ecff', '#1a80b8'], ['#a070f0', '#dcc8ff', '#6a3ab8'], ['#ff70c8', '#ffc8ec', '#c03a90']],
  head: '#f8f4f4', headD: '#d8c8d0', stripe: '#e83a50', eye: '#ffe040', tongue: '#3a1a40' };
function bead(g, x, y, r, i, t) {
  const [c, l, d] = SN.cols[i % SN.cols.length], kind = i % 4;
  if (kind === 3) {
    // wrapped candy: twisted wrapper ends stick out across the body
    for (const sx of [-1, 1]) { T.poly(g, [[x + sx * r * 0.7, y - r * 0.3], [x + sx * r * 1.25, y - r * 0.7], [x + sx * r * 1.25, y + r * 0.7], [x + sx * r * 0.7, y + r * 0.3]]); T.ink(g, l, 3); T.line(g, [[x + sx * r * 0.95, y - r * 0.45], [x + sx * r * 0.95, y + r * 0.45]], 3, d); }
    bev(g, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, r * 0.4, c, 4);
    for (const k of [-0.35, 0.05]) fill(g, x + k * r, y - r * 0.8, r * 0.18, r * 1.6, l);
  } else {
    oct(g, x, y, r, c, 4);
    if (kind === 1) { g.save(); oct(g, x, y, r - 3, null, 0); g.clip(); g.translate(x, y); g.rotate(t * 0.5 + i); for (let k = 0; k < 3; k++) { g.rotate(Math.PI * 2 / 3); T.poly(g, [[0, 0], [r, -r * 0.3], [r, r * 0.3]]); T.ink(g, '#ffffff', 0); } g.restore(); oct(g, x, y, r, null, 4); }
    else if (kind === 2) { g.save(); oct(g, x, y, r - 3, null, 0); g.clip(); for (let k = -r; k < r; k += r * 0.6) fill(g, x + k, y - r, r * 0.25, r * 2, l); g.restore(); oct(g, x, y, r, null, 4); }
    fill(g, x - r * 0.1, y + r * 0.35, r * 0.7, r * 0.3, d);
  }
  fill(g, x - r * 0.5, y - r * 0.55, r * 0.35, r * 0.22, '#ffffff'); fill(g, x - r * 0.5, y - r * 0.3, r * 0.14, r * 0.16, '#ffffff');
}
function fangs(g, x, y, n, w) { for (let k = 0; k < n; k++) { T.poly(g, [[x + k * w, y], [x + k * w + w * 0.6, y], [x + k * w + w * 0.3, y + w * 0.9]]); T.ink(g, '#ffffff', 2); } }
function forkTongue(g, x, y, dir, len, t) {
  const L = len * (0.6 + 0.4 * Math.abs(Math.sin(t * 7))), ex = x + dir * L;
  T.line(g, [[x, y], [ex, y]], 7, SN.tongue); T.line(g, [[ex, y], [ex + dir * 14, y - 10]], 6, SN.tongue); T.line(g, [[ex, y], [ex + dir * 14, y + 10]], 6, SN.tongue);
}
// the head is a big peppermint block with red swirl stripes, slit eyes, nostrils and two fangs
function snakeHeadSide(g, hx, hy, angry, t, open) {
  const pts = [[hx - 50, hy - 60], [hx + 40, hy - 70], [hx + 96, hy - 44], [hx + 100, hy - 10], [hx + 60, hy + 6], [hx - 50, hy + 4]];
  shaded(g, pts, SN.head, [[hx - 60, hy - 10, 170, 20, SN.headD]]);
  g.save(); T.poly(g, pts); g.clip(); for (let k = -80; k < 120; k += 40) T.line(g, [[hx + k, hy + 10], [hx + k + 40, hy - 80]], 12, SN.stripe); g.restore(); T.poly(g, pts); T.ink(g, null, 6);
  fill(g, hx - 30, hy - 58, 60, 8, '#ffffff');
  if (open) { T.poly(g, [[hx + 30, hy - 6], [hx + 100, hy - 10], [hx + 96, hy + 26], [hx + 30, hy + 10]]); T.ink(g, '#7a1a30', 4); fangs(g, hx + 60, hy - 8, 2, 16); forkTongue(g, hx + 90, hy + 6, 1, 50, t); }
  box(g, hx + 84, hy - 44, 10, 8, INK, 0);
  box(g, hx + 20, hy - 54, 34, 26, SN.eye, 4); fill(g, hx + 34, hy - 52, 7, 22, INK); fill(g, hx + 24, hy - 50, 6, 6, '#ffffff');
  if (angry) brow(g, hx + 14, hy - 64, 46, 1);
}
export function snakeSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, rear = 0, angry = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 300);
  const n = 12, pts = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), px = -200 + u * (rear ? 250 : 320), r = 24 + u * 20, wave = Math.sin(u * 5 - t * 6) * 14 * (1 - u * 0.5); let py = -r + wave * (rear ? 0.3 : 1); if (rear && u > 0.6) py -= (u - 0.6) / 0.4 * 140; pts.push([px, py, r]); }
  pts.forEach(([px, py, r], i) => bead(g, px, py, r, i, t));
  const [lx, ly] = pts[n - 1];
  snakeHeadSide(g, lx + 30, ly + 10, angry, t, rear);
  if (!rear) forkTongue(g, lx + 130, ly, 1, 30, t);
  g.restore();
}
export function snakeFront(g, o) {
  const { x, y, s = 1, t = 0, rear = 0, angry = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 220);
  // coiled body: three rings of beads, the top ring smaller
  let i = 0;
  for (const [ry, rw, r] of [[-26, 100, 26], [-70, 80, 24], [-110, 56, 22]]) { const m = Math.round(rw / 18); for (let k = 0; k <= m; k++) { const a = Math.PI * k / m; bead(g, -Math.cos(a) * rw, ry + Math.sin(a) * 8, r, i++, t); } }
  // neck rises from the coil; higher when rearing
  const top = -150 - rear * 70;
  const nk = 3 + rear * 3; for (let k = 0; k < nk; k++) { const u = (k + 1) / (nk + 1); bead(g, Math.sin(t * 4 + k) * 6, -120 + (top + 20 - -120) * u, 24, i++, t); }
  const hy = top;
  shaded(g, bevPts(-70, hy - 96, 140, 100, 26), SN.head, [[-74, hy - 18, 148, 22, SN.headD]]);
  g.save(); T.poly(g, bevPts(-70, hy - 96, 140, 100, 26)); g.clip(); for (let k = -100; k < 120; k += 44) T.line(g, [[k, hy + 10], [k + 50, hy - 110]], 12, SN.stripe); g.restore(); T.poly(g, bevPts(-70, hy - 96, 140, 100, 26)); T.ink(g, null, 6);
  fill(g, -44, hy - 90, 50, 8, '#ffffff');
  for (const sx of [-1, 1]) { box(g, sx * 34 - 16, hy - 74, 32, 26, SN.eye, 4); fill(g, sx * 34 - 3, hy - 72, 7, 22, INK); fill(g, sx * 34 - 12, hy - 70, 6, 6, '#ffffff'); }
  if (angry) { brow(g, -56, hy - 84, 44, 1); brow(g, 12, hy - 84, 44, -1); }
  for (const sx of [-1, 1]) box(g, sx * 14 - 4, hy - 34, 8, 8, INK, 0);
  if (rear) { box(g, -34, hy - 20, 68, 24, '#7a1a30', 4); fangs(g, -26, hy - 20, 2, 18); fangs(g, 12, hy - 20, 1, 18); T.line(g, [[0, hy], [0, hy + 36]], 7, SN.tongue); for (const sx of [-1, 1]) T.line(g, [[0, hy + 36], [sx * 10, hy + 50]], 6, SN.tongue); }
  else T.line(g, [[-22, hy - 12], [0, hy - 6], [22, hy - 12]], 5, INK);
  g.restore();
}

// ---------- foe: cupcake hopper (sits, then jumps high and lands with a cream splat) ----------
// pleated wrapper with a dotted print and a folded rim, crumbly sponge, piped cream with ridges, sprinkles, a shiny cherry
export const CK = { wrap: '#60b8e8', wrapD: '#3a88c0', wrapL: '#a0dcff', dot: '#ffffff', cake: '#b0703a', cakeD: '#8a5028', cakeL: '#d09050', cream: '#fff0f6', creamD: '#f0c0d8', creamDD: '#d898b8', cherry: '#e0304a', cherryD: '#a01830' };
function cupcake(g, front, o) {
  const { t = 0, jump = 0, squash = 0, angry = 0 } = o;
  const sx = 1 + 0.3 * squash - 0.12 * jump, sy = 1 - 0.3 * squash + 0.2 * jump;
  g.save(); g.scale(sx, sy);
  const W = [[-60, 0], [-74, -96], [74, -96], [60, 0]];
  shaded(g, W, CK.wrap, [[-80, -96, 160, 12, CK.wrapL], [-80, -14, 160, 14, CK.wrapD]], 6);
  g.save(); T.poly(g, W); g.clip();
  for (let k = -60; k <= 60; k += 20) { fill(g, k - 3, -96, 6, 96, CK.wrapD); fill(g, k + 3, -96, 4, 96, CK.wrapL); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) fill(g, -66 + c * 20 + (r % 2) * 10, -86 + r * 22, 5, 5, alpha(CK.dot, 0.8));
  g.restore(); T.poly(g, W); T.ink(g, null, 6);
  // folded rim of the wrapper
  for (let k = -70; k < 70; k += 20) { T.poly(g, [[k, -96], [k + 10, -106], [k + 20, -96]]); T.ink(g, CK.wrapL, 3); }
  // crumbly sponge between wrapper and cream
  box(g, -76, -112, 152, 18, CK.cake, 4); for (let k = -66; k < 66; k += 18) { fill(g, k, -108, 8, 6, CK.cakeD); fill(g, k + 8, -104, 6, 4, CK.cakeL); }
  const wob = Math.sin(t * 10) * 4 * (jump || squash ? 1 : 0.3);
  for (const [w, h, y0] of [[172, 46, -110], [130, 40, -152], [82, 36, -190]]) {
    const ox = wob * (y0 < -140 ? 1 : 0.5);
    shaded(g, bevPts(-w / 2 + ox, y0 - h, w, h, 14), CK.cream, [[-w / 2 - 10 + ox, y0 - 12, w + 20, 12, CK.creamD], [-w / 2 + ox, y0 - h, w, 8, '#ffffff']], 5);
    for (let k = -w / 2 + 18; k < w / 2 - 10; k += 22) T.line(g, [[k + ox, y0 - h + 10], [k + ox + 8, y0 - 6]], 4, CK.creamDD);
  }
  const r = rnd(3); for (let k = 0; k < 14; k++) { const a = r(); g.save(); g.translate(-70 + r() * 140, -118 - r() * 104); g.rotate(a < 0.5 ? 0.5 : -0.5); fill(g, -6, -2, 12, 5, SPRINKLES[k % SPRINKLES.length]); g.restore(); }
  oct(g, wob, -240, 22, CK.cherry, 5); fill(g, wob - 2, -228, 20, 8, CK.cherryD); fill(g, wob - 10, -252, 10, 8, '#ffb0b8'); T.line(g, [[wob + 4, -260], [wob + 20, -288]], 5, '#5a8a3a'); bev(g, wob + 18, -296, 22, 12, 4, '#7ac05a', 3);
  if (front) {
    blockEye(g, -46, -82, 32, 32, '#4a2a1a', 0, angry); blockEye(g, 14, -82, 32, 32, '#4a2a1a', 0, angry);
    if (angry) { brow(g, -50, -92, 40, 1); brow(g, 10, -92, 40, -1); } else { fill(g, -46, -94, 28, 6, CK.wrapD); fill(g, 18, -94, 28, 6, CK.wrapD); }
    for (const k of [-1, 1]) fill(g, k * 46 - 9, -42, 18, 8, alpha('#ff7aa0', 0.7));
    mouth(g, 0, -40, 30, angry);
  } else {
    blockEye(g, 26, -82, 32, 32, '#4a2a1a', 1, angry); if (angry) brow(g, 22, -92, 40, 1); else fill(g, 28, -94, 28, 6, CK.wrapD);
    fill(g, 10, -44, 16, 8, alpha('#ff7aa0', 0.7));
    if (angry) { box(g, 38, -42, 28, 14, '#5a1020', 4); T.poly(g, [[42, -40], [50, -40], [46, -32]]); T.ink(g, '#ffffff', 2); } else T.line(g, [[38, -38], [62, -40]], 5, INK);
  }
  g.restore();
  // little shoes with a lace
  if (!jump) for (const k of front ? [-34, 34] : [-20, 26]) { bev(g, k - 20, -4, 40, 16, 5, '#e85868', 4); fill(g, k - 6, -2, 12, 4, '#ffffff'); }
}
export function cupFront(g, o) { const { x, y, s = 1, jump = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s); shadow(g, jump ? 90 : 160); g.translate(0, -jump * 160); cupcake(g, true, o); g.restore(); }
export function cupSide(g, o) { const { x, y, s = 1, jump = 0, facing = 1 } = o; g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, jump ? 90 : 160); g.translate(0, -jump * 160); if (jump) g.rotate(-0.15); cupcake(g, false, o); g.restore(); }
export function creamSplat(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); for (const [a, b, w] of [[-80, -12, 50], [-30, -18, 60], [30, -14, 50], [70, -8, 30]]) { bev(g, a - w / 2, b, w, 18, 6, CK.cream, 4); fill(g, a - w / 2 + 6, b + 3, w * 0.4, 4, '#ffffff'); } for (const [a, b] of [[-60, -40], [10, -50], [60, -34]]) bev(g, a - 8, b, 16, 14, 4, CK.cream, 3); const r = rnd(8); for (let k = 0; k < 6; k++) fill(g, -80 + r() * 160, -16 + r() * 10, 10, 4, SPRINKLES[k]); g.restore(); }

// ---------- Морозиво-міст: an ice-cream cone pickup, the thrown scoop and the freeze splash ----------
export const IC = { cone: '#e0a860', coneD: '#b07a3a', scoop: '#a8e8ff', scoopD: '#68b8e0', scoopL: '#e8faff' };
export function coneItem(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y - Math.sin(t * 3) * 6); g.scale(s, s);
  glow(g, 0, -60, 70, '#a8e8ff', 0.4);
  T.poly(g, [[-26, -60], [26, -60], [0, 0]]); T.ink(g, IC.cone, 5);
  g.save(); T.poly(g, [[-26, -60], [26, -60], [0, 0]]); g.clip(); for (let k = -40; k < 40; k += 14) { T.line(g, [[k, -60], [k + 40, 0]], 3, IC.coneD); T.line(g, [[k, -60], [k - 40, 0]], 3, IC.coneD); } g.restore();
  bev(g, -32, -104, 64, 50, 16, IC.scoop, 5); fill(g, -18, -96, 18, 8, IC.scoopL);
  for (const k of [-20, 0, 18]) box(g, k, -58, 10, 12, IC.scoop, 3);
  for (const [a, b] of [[16, -90], [-6, -80]]) { T.line(g, [[a - 5, b], [a + 5, b]], 3, '#ffffff'); T.line(g, [[a, b - 5], [a, b + 5]], 3, '#ffffff'); }
  g.restore();
}
export function scoopShot(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(t * 6);
  bev(g, -22, -22, 44, 44, 12, IC.scoop, 5); fill(g, -12, -14, 12, 6, IC.scoopL);
  g.restore();
  for (let k = 1; k <= 3; k++) { g.save(); g.globalAlpha = 0.5 - k * 0.12; box(g, x - k * 26 * s - 6, y - 6 + Math.sin(k) * 6, 12, 12, IC.scoopL, 0); g.restore(); }
}
export function freezeBurst(g, x, y, k = 0.5) {
  g.save(); g.globalAlpha = 1 - k;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 30 + 70 * k; g.save(); g.translate(x + Math.cos(a) * r, y - Math.abs(Math.sin(a)) * r * 0.7); g.rotate(a); T.line(g, [[-10, 0], [10, 0]], 5, '#e8faff'); T.line(g, [[0, -10], [0, 10]], 5, '#e8faff'); g.restore(); }
  g.restore();
}

// ---------- boss: Cake Fortress (three tiers with wafer battlements, caramel ladders on the sides, candle cannons on top) ----------
// Sava climbs the caramel ladders and puts the candles out one by one; o.out = [bool x4] for spent candles
export const CF = { spongeA: '#f2a0c0', spongeAD: '#c8708f', spongeB: '#8a4a2a', spongeBD: '#5e3018', spongeC: '#f8d890', spongeCD: '#c8a050',
  cream: '#fff6f8', creamD: '#f0cede', jam: '#e0304a', wafer: '#e8b868', waferD: '#b88638', berry: '#ff4060', berryD: '#c01838', leaf: '#5ab050', candle: '#80d8f0', candleD: '#3a98c0' };
function tierCream(g, x0, w, y, seed, maxDrip = 30) {
  box(g, x0 - 6, y - 4, w + 12, 26, CF.cream, 5); fill(g, x0, y, w, 6, '#ffffff');
  const r = rnd(seed); for (let x = x0 + 8; x < x0 + w - 20; x += 34 + r() * 20) { const h = 8 + r() * maxDrip; box(g, x, y + 18, 18, h, CF.cream, 4); box(g, x - 2, y + 14 + h, 22, 10, CF.cream, 4); fill(g, x + 4, y + 22, 5, h - 8, '#ffffff'); }
}
function battlements(g, x0, w, y, n) { const mw = w / (n * 2 - 1); for (let i = 0; i < n; i++) { const x = x0 + i * mw * 2; box(g, x, y - 34, mw, 36, CF.wafer, 4); for (let k = 6; k < mw - 4; k += 12) fill(g, x + k, y - 30, 4, 28, CF.waferD); fill(g, x + 3, y - 31, mw - 6, 5, '#f8d898'); } }
function caramelLadder(g, x, y, h) {
  box(g, x, y, 34, h, C.caramel, 4); fill(g, x + 3, y + 3, 8, h - 6, C.caramelL);
  for (let k = 14; k < h - 6; k += 28) { fill(g, x + 3, y + k, 28, 6, C.caramelD); }
  box(g, x + 6, y + h - 4, 10, 16, C.caramel, 3);
}
function strawberry(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); T.poly(g, [[-16, -14], [16, -14], [12, 8], [0, 20], [-12, 8]]); T.ink(g, CF.berry, 4); fill(g, -10, -10, 8, 6, '#ff9aa8'); for (const [a, b] of [[-6, 0], [6, -4], [0, 10], [8, 6]]) fill(g, a, b, 3, 4, '#ffe060'); for (const k of [-10, 0, 10]) { T.poly(g, [[k - 6, -14], [k + 6, -14], [k, -24]]); T.ink(g, CF.leaf, 3); } g.restore(); }
export function candle(g, x, y, h, t, out, big, i) {
  box(g, x - 14, y - h, 28, h, CF.candle, 4); fill(g, x - 11, y - h + 3, 7, h - 6, '#d0f4ff');
  for (let k = 10; k < h; k += 24) T.line(g, [[x - 12, y - h + k + 10], [x + 12, y - h + k]], 6, '#ffffff');
  box(g, x + 4, y - h, 10, 22, CF.cream, 3);
  T.line(g, [[x, y - h], [x, y - h - 14]], 4, INK);
  if (out) { for (let k = 0; k < 3; k++) { const ph = (t * 0.6 + k / 3 + i * 0.2) % 1; g.save(); g.globalAlpha = 0.7 * (1 - ph); bev(g, x - 8 + Math.sin(ph * 6) * 8, y - h - 30 - ph * 70, 16 + ph * 14, 14 + ph * 10, 5, '#d0c8d8', 2); g.restore(); } return; }
  const f = (big ? 1.8 : 1) * (1 + 0.15 * Math.sin(t * 12 + i));
  glow(g, x, y - h - 30 * f, 50 * f, '#ffb040', 0.6);
  T.poly(g, [[x, y - h - 50 * f], [x + 14 * f, y - h - 20], [x + 8, y - h - 8], [x - 8, y - h - 8], [x - 14 * f, y - h - 20]]); T.ink(g, '#ff8a2a', 4);
  T.poly(g, [[x, y - h - 34 * f], [x + 7 * f, y - h - 16], [x - 7 * f, y - h - 16]]); T.ink(g, '#ffe060', 0);
}
function cakeFace(g, cx, y, w, o) {
  const { angry = 1, hurt = 0, open = 0 } = o;
  for (const sx of [-1, 1]) {
    const ex = cx + sx * w * 0.2;
    // gumdrop eyes set in cream rings
    bev(g, ex - 36, y - 34, 72, 56, 14, CF.cream, 5);
    if (hurt) { T.line(g, [[ex - 20, y - 22], [ex + 20, y + 10]], 7, INK); T.line(g, [[ex + 20, y - 22], [ex - 20, y + 10]], 7, INK); }
    else { box(g, ex - 18, y - 22, 36, 34, '#3a1a2a', 4); fill(g, ex - 10, y - 18, 10, 10, '#ffffff'); fill(g, ex + 4, y + 2, 5, 5, '#ffffff'); }
    if (angry) brow(g, ex - 40, y - 52, 80, sx > 0 ? -1 : 1);
  }
  // the gate is the mouth: a dark arch with gingerbread teeth like a portcullis
  const mw = w * 0.42, mh = 70 + open * 40, my = y + 44;
  T.poly(g, [[cx - mw / 2, my + mh], [cx - mw / 2, my + 20], [cx - mw / 2 + 20, my], [cx + mw / 2 - 20, my], [cx + mw / 2, my + 20], [cx + mw / 2, my + mh]]); T.ink(g, '#4a1020', 5);
  for (let k = 0; k < 5; k++) { const tx = cx - mw / 2 + 8 + k * (mw - 16) / 5; T.poly(g, [[tx, my + 4], [tx + (mw - 16) / 5 - 4, my + 4], [tx + (mw - 16) / 10 - 2, my + 30 - open * 6]]); T.ink(g, '#c8844a', 3); }
  fill(g, cx - mw / 2 + 10, my + mh - 18, mw - 20, 12, '#e0607a');
}
function cakeTier(g, cx, y, w, h, col, colD, seed, o, ladders, maxDrip) {
  const x0 = cx - w / 2;
  shaded(g, [[x0, y], [x0 + w, y], [x0 + w, y + h], [x0, y + h]], col, [[x0, y, w * 0.08, h, colD], [x0, y + h - 18, w, 18, colD]]);
  // sponge crumbs and a jam layer
  const r = rnd(seed + 3); for (let i = 0; i < 18; i++) fill(g, x0 + 20 + r() * (w - 40), y + 30 + r() * (h - 60), 8, 6, colD);
  fill(g, x0 + 4, y + h * 0.62, w - 8, 12, CF.jam); fill(g, x0 + 4, y + h * 0.62 + 12, w - 8, 5, CF.cream);
  tierCream(g, x0, w, y, seed, maxDrip);
  if (ladders) for (const lx of [x0 - 26, x0 + w - 8]) caramelLadder(g, lx, y + 20, h - 26);
}
export function cakeFront(g, o) {
  const { x, y, s = 1, t = 0, out = [], shoot = -1 } = o, sh = Math.sin(t * 3) * 3;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 640);
  // base tier with the face, middle tier with arrow slits, top tier with candles
  cakeTier(g, 0, -230, 600, 230, CF.spongeB, CF.spongeBD, 1, o, true, 6);
  cakeFace(g, 0, -150, 600, o);
  for (const k of [-250, -190, 190, 250]) strawberry(g, k, -40, 0.9);
  battlements(g, -230, 460, -230, 5);
  g.translate(0, -40);
  cakeTier(g, 0, -360 + sh, 440, 150, CF.spongeA, CF.spongeAD, 2, o, true);
  for (const k of [-140, -60, 20, 100]) { box(g, k, -290 + sh, 26, 50, '#4a1020', 4); fill(g, k + 4, -286 + sh, 6, 42, '#7a2a40'); }
  for (const k of [-180, 180]) strawberry(g, k, -238 + sh, 0.8);
  battlements(g, -170, 340, -360 + sh, 4);
  cakeTier(g, 0, -500 + sh * 1.5, 300, 120, CF.spongeC, CF.spongeCD, 3, o, false);
  battlements(g, -120, 240, -500 + sh * 1.5, 3);
  // cherry crown in the middle, four candle cannons around it
  oct(g, 0, -560 + sh * 1.5, 30, CF.berry, 5); fill(g, -12, -576 + sh * 1.5, 12, 10, '#ffb0b8'); T.line(g, [[6, -588 + sh * 1.5], [26, -630 + sh * 1.5]], 6, '#5a8a3a');
  if (!o.noCandles) [[-210, -360], [-110, -500], [110, -500], [210, -360]].forEach(([cx, cy], i) => candle(g, cx, cy + sh * (cy < -400 ? 1.5 : 1) - 34, 90, t, out[i], shoot === i, i));
  g.restore();
}
export function cakeSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, out = [], shoot = -1, hurt = 0, angry = 1 } = o, sh = Math.sin(t * 3) * 3;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 420);
  cakeTier(g, 0, -230, 400, 230, CF.spongeB, CF.spongeBD, 4, o, true, 6);
  // profile face on the front edge: one eye and the gate mouth at the right
  bev(g, 70, -170, 70, 56, 14, CF.cream, 5);
  if (hurt) { T.line(g, [[86, -158], [124, -128]], 7, INK); T.line(g, [[124, -158], [86, -128]], 7, INK); } else { box(g, 96, -158, 34, 34, '#3a1a2a', 4); fill(g, 112, -154, 10, 10, '#ffffff'); }
  if (angry) brow(g, 60, -188, 86, 1);
  T.poly(g, [[110, -10], [110, -60], [190, -70], [200, -10]]); T.ink(g, '#4a1020', 5);
  for (let k = 0; k < 3; k++) { T.poly(g, [[118 + k * 26, -60], [138 + k * 26, -62], [128 + k * 26, -36]]); T.ink(g, '#c8844a', 3); }
  strawberry(g, -120, -40, 0.9);
  battlements(g, -160, 320, -230, 4);
  g.translate(0, -40);
  cakeTier(g, 0, -360 + sh, 290, 150, CF.spongeA, CF.spongeAD, 5, o, true);
  for (const k of [-60, 30]) { box(g, k, -300 + sh, 26, 50, '#4a1020', 4); fill(g, k + 4, -296 + sh, 6, 42, '#7a2a40'); }
  battlements(g, -110, 220, -360 + sh, 3);
  cakeTier(g, 0, -500 + sh * 1.5, 200, 120, CF.spongeC, CF.spongeCD, 6, o, false);
  battlements(g, -80, 160, -500 + sh * 1.5, 2);
  oct(g, 0, -560 + sh * 1.5, 30, CF.berry, 5); fill(g, -12, -576 + sh * 1.5, 12, 10, '#ffb0b8'); T.line(g, [[6, -588 + sh * 1.5], [26, -630 + sh * 1.5]], 6, '#5a8a3a');
  [[-130, -360], [-60, -500], [60, -500], [130, -360]].forEach(([cx, cy], i) => candle(g, cx, cy + sh * (cy < -400 ? 1.5 : 1) - 34, 90, t, out[i], shoot === i, i));
  g.restore();
}
// attacks: a candle fireball (sugar flame), a cream wave rolling on the floor, a cherry bomb with its shadow first
export function fireball(g, x, y, r = 30, t = 0) {
  glow(g, x, y, r * 2.4, '#ffb040', 0.6);
  oct(g, x, y, r, '#ff8a2a', 5); oct(g, x - r * 0.1, y - r * 0.1, r * 0.6, '#ffe060', 0); fill(g, x - r * 0.4, y - r * 0.5, r * 0.3, r * 0.2, '#ffffff');
  for (let k = 1; k <= 3; k++) { g.save(); g.globalAlpha = 0.6 - k * 0.15; oct(g, x + k * r * 0.9, y + Math.sin(t * 9 + k) * 6, r * (0.7 - k * 0.15), '#ff8a2a', 0); g.restore(); }
}
export function creamWave(g, x, y, h = 80, dir = -1) {
  g.save(); g.translate(x, y); g.scale(dir, 1);
  T.poly(g, [[-120, 0], [-100, -h * 0.4], [-60, -h * 0.8], [-10, -h], [30, -h * 0.9], [40, -h * 0.5], [20, -h * 0.3], [60, 0]]); T.ink(g, CF.cream, 5);
  fill(g, -70, -h * 0.7, 50, 8, '#ffffff'); fill(g, -100, -14, 140, 10, CF.creamD);
  for (const [a, b] of [[60, -h * 0.7], [80, -h * 0.4]]) bev(g, a, b, 16, 14, 4, CF.cream, 3);
  g.restore();
}
export function cherryBomb(g, x, y, s = 1, t = 0) { g.save(); g.translate(x, y); g.scale(s, s); oct(g, 0, 0, 26, CF.berry, 5); fill(g, -14, -14, 12, 9, '#ffb0b8'); fill(g, 0, 10, 16, 8, CF.berryD); T.line(g, [[4, -24], [18, -54]], 5, '#5a8a3a'); if (Math.sin(t * 14) > 0) glow(g, 18, -56, 22, '#ffe060', 0.8); g.restore(); }
export function fallShadow(g, x, y, k = 0.5) { g.save(); g.globalAlpha = 0.45 + 0.35 * k; g.fillStyle = '#3a1030'; const w = 60 + 80 * k; g.fillRect(x - w / 2, y - 10, w, 20); g.restore(); }
// the game's boss bar, drawn the same way: dark frame, dark red track, pink fill that turns orange under half
export function bossBar(g, cx, y, k, name) {
  const bw = 520, x = cx - bw / 2;
  T.ttext(g, name, cx, y - 18, { size: 22, fill: '#ffffff', stroke: 6 });
  g.fillStyle = '#1c1420'; g.beginPath(); g.roundRect(x - 5, y - 5, bw + 10, 28, 10); g.fill();
  g.fillStyle = '#5a1e2a'; g.beginPath(); g.roundRect(x, y, bw, 18, 7); g.fill();
  g.fillStyle = k < 0.5 ? '#ff7a2a' : '#ff3d5a'; g.beginPath(); g.roundRect(x, y, Math.max(14, bw * k), 18, 7); g.fill();
}

// ---------- level 64: gingerbread castle inside (two paths: an icing gallery above, a cookie cellar below) ----------
export function castleBg(g, t, top = 0, bottom = 1080) {
  fill(g, 0, top, 1920, bottom - top, '#8a5a3a');
  // gingerbread bricks with icing seams
  fill(g, 0, top, 1920, bottom - top, '#7a4e34');
  for (let y = top; y < bottom; y += 72) for (let x = ((y / 72) % 2) * 80 - 80; x < 1920; x += 160) { fill(g, x + 3, y + 3, 154, 66, '#84563a'); fill(g, x + 8, y + 8, 40, 6, '#90603f'); }
  // tall arched windows (stepped tops) with a candy-glass glow
  for (const wx of [260, 960, 1660]) {
    const pts = [[wx - 90, 700], [wx - 90, 380], [wx - 60, 330], [wx - 30, 310], [wx + 30, 310], [wx + 60, 330], [wx + 90, 380], [wx + 90, 700]];
    T.poly(g, pts); T.ink(g, '#f4ecf4', 10);
    g.save(); T.poly(g, pts); g.clip(); fill(g, wx - 90, 300, 180, 400, '#5a3a7a');
    const cols = ['#ff8ab8', '#ffe060', '#7fe0c0', '#a8a0ff']; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const on = Math.sin(t * 1.5 + i + j * 0.7 + wx) > -0.2; fill(g, wx - 86 + i * 44, 316 + j * 64, 40, 60, alpha(cols[(i + j) % 4], on ? 0.75 : 0.45)); }
    fill(g, wx - 4, 300, 8, 400, '#f4ecf4'); fill(g, wx - 90, 500, 180, 8, '#f4ecf4');
    g.restore(); T.poly(g, pts); T.ink(g, null, 5);
    for (let k = 0; k < 6; k++) fill(g, wx - 84 + k * 30, 700, 16, 14 + (k % 2) * 12, '#f4ecf4');
  }
  // candle sconces between the windows, the flames flicker
  for (const cx of [610, 1310]) {
    box(g, cx - 40, 560, 80, 20, '#f4ecf4', 4); box(g, cx - 12, 480, 24, 80, '#ff8ab8', 4); fill(g, cx - 12, 500, 24, 8, '#ffd0e4');
    const f = 1 + 0.18 * Math.sin(t * 11 + cx); glow(g, cx, 456, 80, '#ffc060', 0.5); T.poly(g, [[cx, 480 - 40 * f], [cx + 12, 476], [cx - 12, 476]]); T.ink(g, '#ffd070', 3);
  }
  // hanging candy garland that sways
  for (let x = 0; x < 1920; x += 120) { const y = 120 + Math.sin(t * 1.5 + x * 0.01) * 6; T.line(g, [[x, y - 20], [x + 60, y + 20], [x + 120, y - 20]], 6, '#f4ecf4'); oct(g, x + 60, y + 30, 14, ['#ff6a8a', '#ffe060', '#6ad0ff'][(x / 120) % 3], 3); }
  dimBg(g, 'rgba(50,24,40,.42)');
}
export function castleTile(g, kind, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  if (kind === 'ginger' || kind === 'gingerTop') {
    box(g, 0, 0, S, S, '#c8844a', lw); fill(g, 3, 3, 8, S - 6, '#a0602c');
    for (const [a, b] of [[24, 30], [60, 56], [36, 74]]) oct(g, a, b, 5, '#a0602c', 0);
    if (kind === 'gingerTop') { box(g, 0, 0, S, 16, '#f4ecf4', lw); for (let k = 0; k < 4; k++) T.line(g, [[8 + k * 22, 16], [16 + k * 22, 26], [24 + k * 22, 16]], 5, '#f4ecf4'); }
    else { T.line(g, [[10, 12], [20, 20], [30, 12], [40, 20]], 4, '#f4ecf4'); }
  } else if (kind === 'icing') {
    // icing gallery ledge: half a tile, white with a pink trim and drops
    shaded(g, [[0, 0], [S, 0], [S, 30], [0, 30]], '#fff4f8', [[0, 22, S, 8, '#f0d0dc']], lw);
    box(g, 0, 8, S, 8, '#ff8ab8', 3); for (const a of [10, 44, 76]) box(g, a, 28, 10, 12, '#fff4f8', 3);
  }
  g.restore();
}
