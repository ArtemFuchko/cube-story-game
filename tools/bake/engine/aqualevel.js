// World 20 «Аквапарк» (levels 96-100): background layers, tiles, foes, props and the boss Shark Bully.
// Same build as spacelevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad } from '/engine/core.js';
import * as T from '/engine/toon.js';
import { INK, box, bev, bevPts, shaded, oct, glow } from '/engine/spacelevel.js';
export { INK, box, bev, oct, glow };

const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };

// ---------- palette: sunny turquoise water, white-blue mosaic, warm deck wood, candy slide colours ----------
export const C = {
  water: '#3ac8e8', waterL: '#8ae8f8', waterD: '#1a8ab8', waterDD: '#13668e', foam: '#f2fcff',
  tile: '#e8f4fa', tileD: '#b4d2e2', tileB: '#4a9ad0', tileBD: '#2e72a8',
  deck: '#d89a5a', deckL: '#f0bc7a', deckD: '#a86a36', deckDD: '#7e4a24',
  red: '#ff5a5a', redD: '#c83a3a', yellow: '#ffd23f', yellowD: '#d8a420', green: '#5ad87a', greenD: '#34a858',
  orange: '#ff9a3a', violet: '#9a7aff', pink: '#ff8ac0', sun: '#fff0a0' };

// a dim haze over every far layer: platforms and foes stay the brightest things on screen
export function dimBg(g, col = 'rgba(60,110,140,.30)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }

// ---------- background ----------
// three layers like the jungle sheet: far hills with the big slide mountain in haze; mid towers, tubes, palms; near plants.
// Everything is made of bevelled blocks with INK lines; a haze on top keeps the background softer than the platforms.
const lerpC = (a, b, k) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const HAZE = '#a8d4e4';
// a soft blocky cloud
function cloud(g, x, y, w, col = '#f4fbff', sh = '#d4e8f2') {
  const h = w * 0.3, c = w * 0.07;
  for (const [a, b, ww, hh] of [[x - w / 2, y - h * 0.5, w, h * 0.5], [x - w * 0.32, y - h * 0.95, w * 0.42, h * 0.55], [x + w * 0.04, y - h * 0.78, w * 0.32, h * 0.42]]) { T.poly(g, bevPts(a, b, ww, hh, c)); T.ink(g, col, 0); }
  fill(g, x - w / 2 + c, y - h * 0.16, w - c * 2, h * 0.14, sh);
  fill(g, x - w * 0.26, y - h * 0.84, w * 0.16, h * 0.08, '#ffffff');
}
// a palm of blocks: a ringed trunk that bends, a crown of stepped fronds, coconuts; k = haze (0 near .. 1 far)
export function palm(g, x, y, h, t, ph = 0, k = 0, lw = 5) {
  const tc = lerpC('#a8784a', HAZE, k), tcD = lerpC('#7e5434', HAZE, k), lc = lerpC('#3aa060', HAZE, k), lcL = lerpC('#6ad08a', HAZE, k), lcD = lerpC('#25774a', HAZE, k);
  const sw = Math.sin(t * 1.1 + ph) * 0.05, n = 9;
  let tx = x, ty = y;
  for (let i = 0; i < n; i++) {
    const u = i / n, w = 34 - u * 10, sh = h / n, dx = Math.sin(u * 1.5) * h * 0.022;
    tx += dx; box(g, tx - w / 2, ty - sh, w, sh + 2, tc, lw); fill(g, tx - w / 2 + 3, ty - sh + 3, 6, sh - 4, tcD); fill(g, tx - w / 2 + 3, ty - 8, w - 6, 4, tcD);
    ty -= sh;
  }
  // each frond: a tapering leaf polygon along a drooping spine, a darker mid rib, notched leaflets under it
  const fronds = [[-2.8, 1], [-2.25, 0.95], [-1.7, 0.7], [-1.0, 0.95], [-0.35, 1], [0.15, 0.8]];
  for (const [a0, l] of fronds) {
    const a = a0 + sw, sp = [];
    for (let j = 0; j <= 6; j++) { const r = l * h * 0.36 * j / 6; sp.push([tx + Math.cos(a) * r, ty + Math.sin(a) * r + (j * j) * h * 0.004]); }
    const top = [], bot = [];
    sp.forEach(([px, py], j) => { const w = (1 - j / 6) * h * 0.07 + 3; top.push([px, py - w]); bot.push([px, py + w * 0.8]); });
    T.poly(g, [...top, ...bot.reverse()]); T.ink(g, lc, lw);
    T.line(g, sp, 4, lcD);
    for (let j = 1; j < 6; j++) { const [px, py] = sp[j], w = (1 - j / 6) * h * 0.07; T.poly(g, [[px - 6, py + w * 0.6], [px + 6, py + w * 0.6], [px, py + w * 0.6 + 14]]); T.ink(g, lcD, 0); fill(g, px - 5, py - w * 0.7, 10, 4, lcL); }
  }
  for (const [a, b] of [[-14, 6], [4, 10], [-4, -6]]) box(g, tx + a, ty + b, 16, 16, lerpC('#6a4426', HAZE, k), lw * 0.7);
  box(g, tx - 16, ty - 14, 32, 22, lc, lw);
}
// a slide tube made of bolted segments along a path; water runs inside (moving glints)
function tubePath(g, pts, t, col, k, w = 40, lw = 5) {
  const c = lerpC(col, HAZE, k), cD = lerpC('#000000', c, 0.72), cL = lerpC('#ffffff', c, 0.55);
  T.line(g, pts, w + lw * 2, INK); T.line(g, pts, w, c); T.line(g, pts.map(([a, b]) => [a, b + w * 0.26]), w * 0.3, cD); T.line(g, pts.map(([a, b]) => [a, b - w * 0.26]), w * 0.18, cL);
  for (let i = 1; i < pts.length - 1; i += 2) { const [a, b] = pts[i]; box(g, a - 5, b - w / 2 - 4, 10, w + 8, lerpC('#e8eef2', HAZE, k), lw * 0.7); }
  const L = pts.length - 1;
  for (let d = 0; d < 3; d++) { const u = (t * 0.25 + d / 3) % 1, i = Math.floor(u * L), f = u * L - i, p = pts[i], q = pts[i + 1]; fill(g, p[0] + (q[0] - p[0]) * f - 7, p[1] + (q[1] - p[1]) * f - 7, 14, 10, '#ffffff'); }
}
// a slide tower: a frame of white poles, stair zigzag, a hut on top with a striped roof and a flag
function slideTower(g, x, base, h, t, k, lw = 5) {
  const pole = lerpC('#eef3f6', HAZE, k), poleD = lerpC('#b8c8d4', HAZE, k), roof = lerpC('#ff6a6a', HAZE, k), roofL = lerpC('#ffffff', HAZE, k), deck = lerpC('#4a9ad0', HAZE, k);
  for (const sx of [-1, 1]) { box(g, x + sx * 70 - 8, base - h, 16, h, pole, lw); fill(g, x + sx * 70 - 4, base - h + 4, 4, h - 8, '#ffffff'); }
  for (let y = base - 40; y > base - h; y -= 80) { T.line(g, [[x - 70, y], [x + 70, y - 80]], 6, poleD); box(g, x - 78, y - 6, 156, 12, poleD, lw * 0.6); }
  box(g, x - 96, base - h - 16, 192, 20, deck, lw); for (let i = 0; i < 8; i++) box(g, x - 92 + i * 24, base - h - 46, 6, 30, pole, lw * 0.5); T.line(g, [[x - 92, base - h - 46], [x + 92, base - h - 46]], 6, pole);
  for (let i = 0; i < 6; i++) { T.poly(g, [[x - 100 + i * 33.3, base - h - 70], [x, base - h - 150], [x - 100 + (i + 1) * 33.3, base - h - 70]]); T.ink(g, i % 2 ? roof : roofL, 0); }
  T.poly(g, [[x - 100, base - h - 70], [x, base - h - 150], [x + 100, base - h - 70]]); T.ink(g, null, lw);
  for (const sx of [-1, 1]) box(g, x + sx * 88 - 5, base - h - 70, 10, 54, pole, lw * 0.6);
  T.line(g, [[x, base - h - 150], [x, base - h - 210]], 4, INK);
  const fl = Math.sin(t * 6 + x) * 6; T.poly(g, [[x, base - h - 210], [x + 52, base - h - 202 + fl], [x + 48, base - h - 180 + fl], [x, base - h - 186]]); T.ink(g, lerpC('#ffd23f', HAZE, k), 4);
}
export function aquaSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#58b4e8', '#7cc6ee', '#a2d8f2', '#c4e6f2', '#d6eef0']); g.fillRect(0, 0, 1920, h);
  glow(g, 1600, 200, 340, '#fff6c8', 0.6);
  oct(g, 1600, 200, 74, '#fff3b0', 0);
  oct(g, 1600, 200, 54, '#fffbe0', 0);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.1; g.save(); g.globalAlpha = 0.3; T.poly(g, bevPts(1600 + Math.cos(a) * 110 - 10, 200 + Math.sin(a) * 110 - 10, 20, 20, 5)); T.ink(g, '#fff6c8', 0); g.restore(); }
  const W = 2400;
  for (const [x, y, w, v] of [[120, 190, 320, 12], [760, 120, 240, 8], [1200, 270, 280, 10], [1900, 150, 220, 6], [2200, 300, 180, 9]]) cloud(g, ((x + t * v) % W + W) % W - 240, y, w);
  // a few gulls far away (tiny, gliding)
  for (let i = 0; i < 3; i++) { const gx = ((300 + i * 520 + t * 25) % 2100) - 90, gy = 330 + Math.sin(t + i * 2) * 10; T.line(g, [[gx - 14, gy], [gx - 4, gy - 6], [gx, gy], [gx + 4, gy - 6], [gx + 14, gy]], 4, '#7a9ab0'); }
}
// far: stepped blue-green hills, the big slide mountain with tubes, a ferris-like spray, palms; all in haze
export function aquaFar(g, t, base = 760) {
  const q = rnd(5);
  // hills of blocks
  for (const [yy, col, step, seed] of [[base - 300, '#8cc4c4', 140, 3], [base - 220, '#7ab8b0', 110, 9]]) {
    const r = rnd(seed); let x = -40; g.fillStyle = col;
    while (x < 1960) { const w = step + r() * 80, hh = 40 + r() * 90; T.poly(g, bevPts(x, yy - hh, w, hh + 400, 16)); T.ink(g, col, 0); x += w * 0.8; }
  }
  // the big water mountain in the middle: a rock of blocks with three tubes spiralling down
  const mx = 1020, mt = base - 470;
  T.poly(g, [[mx - 300, base], [mx - 240, mt + 160], [mx - 150, mt + 80], [mx - 60, mt], [mx + 70, mt + 10], [mx + 170, mt + 100], [mx + 260, mt + 170], [mx + 320, base]]); T.ink(g, '#9ab8b8', 0);
  for (const [a, b, w] of [[-200, 220, 90], [-60, 120, 70], [80, 200, 110], [180, 300, 60], [-120, 330, 80]]) { T.poly(g, bevPts(mx + a, mt + b, w, 40, 10)); T.ink(g, '#88a8aa', 0); }
  // a waterfall from the top (moving bands)
  fill(g, mx - 30, mt + 10, 60, base - mt - 10, '#b4e2ee');
  for (let i = 0; i < 9; i++) { const yy = mt + 10 + ((i * 60 + t * 120) % (base - mt)); fill(g, mx - 26, yy, 52, 10, '#e8fbff'); }
  tubePath(g, [[mx - 50, mt + 30], [mx - 180, mt + 90], [mx - 250, mt + 180], [mx - 190, mt + 260], [mx - 60, mt + 300], [mx + 40, mt + 360], [mx - 40, mt + 420], [mx - 200, base - 20]], t, '#ff7a7a', 0.55, 30, 4);
  tubePath(g, [[mx + 60, mt + 40], [mx + 190, mt + 110], [mx + 240, mt + 210], [mx + 150, mt + 290], [mx + 210, mt + 370], [mx + 330, base - 30]], t, '#ffcc4a', 0.55, 30, 4);
  slideTower(g, 330, base - 30, 260, t, 0.55, 4);
  tubePath(g, [[420, base - 300], [520, base - 260], [560, base - 180], [470, base - 120], [520, base - 50], [640, base - 20]], t, '#7a9aff', 0.55, 30, 4);
  slideTower(g, 1640, base - 30, 320, t, 0.55, 4);
  tubePath(g, [[1550, base - 360], [1440, base - 300], [1400, base - 200], [1480, base - 130], [1420, base - 60], [1330, base - 20]], t, '#6ad88a', 0.55, 30, 4);
  for (let i = 0; i < 7; i++) palm(g, 70 + i * 300 + q() * 80, base - 10, 170 + q() * 50, t, i, 0.6, 4);
  // the far wave pool: a band of water with crests running
  fill(g, 0, base - 60, 1920, 60, '#86d0e4');
  for (let i = 0; i < 24; i++) { const x = ((i * 90 + t * 50) % 2000) - 40; fill(g, x, base - 54 + Math.sin(t * 2 + i) * 4, 44, 6, '#dcf6fc'); }
  fill(g, 0, base - 8, 1920, 8, '#d0e6ea');
}
// mid props: lifeguard tower, umbrellas with deck chairs, a mushroom fountain, a float stand, bunting
function lifeguard(g, x, y, t, k = 0.25) {
  const w = lerpC('#f2ece0', HAZE, k), wD = lerpC('#c8bca8', HAZE, k), red = lerpC('#ff5a5a', HAZE, k);
  for (const sx of [-1, 1]) { T.poly(g, [[x + sx * 54, y], [x + sx * 42, y], [x + sx * 22, y - 180], [x + sx * 32, y - 180]]); T.ink(g, w, 5); }
  for (const yy of [-50, -100, -150]) box(g, x - 46 + (yy + 150) * 0.06, y + yy, 92 - (yy + 150) * 0.12, 10, wD, 4);
  box(g, x - 56, y - 230, 112, 52, red, 5); fill(g, x - 50, y - 224, 100, 10, lerpC('#ff9a9a', HAZE, k)); fill(g, x - 50, y - 190, 100, 8, lerpC('#c83a3a', HAZE, k));
  box(g, x - 14, y - 220, 28, 28, w, 4); fill(g, x - 4, y - 216, 8, 20, red); fill(g, x - 10, y - 210, 20, 8, red);
  for (let i = 0; i < 5; i++) { T.poly(g, [[x - 70 + i * 28, y - 230], [x, y - 280], [x - 70 + (i + 1) * 28, y - 230]]); T.ink(g, i % 2 ? red : w, 0); }
  T.poly(g, [[x - 70, y - 230], [x, y - 280], [x + 70, y - 230]]); T.ink(g, null, 5);
  T.line(g, [[x + 50, y - 230], [x + 50, y - 330]], 5, INK);
  const fl = Math.sin(t * 6) * 7;
  T.poly(g, [[x + 50, y - 330], [x + 114, y - 322 + fl], [x + 110, y - 290 + fl], [x + 50, y - 296]]); T.ink(g, w, 4);
  fill(g, x + 72, y - 322 + fl / 2, 10, 24, red); fill(g, x + 65, y - 315 + fl / 2, 24, 10, red);
  // a ring hangs on the side
  oct(g, x - 64, y - 120, 22, lerpC('#ffd23f', HAZE, k), 4, 22); oct(g, x - 64, y - 120, 9, lerpC('#7a9ab0', HAZE, k), 3);
}
function umbrella(g, x, y, t, c1, k = 0.25) {
  const w = lerpC('#ffffff', HAZE, k), c = lerpC(c1, HAZE, k), pole = lerpC('#e0d6c4', HAZE, k);
  box(g, x - 5, y - 160, 10, 160, pole, 4);
  for (let i = 0; i < 6; i++) { T.poly(g, [[x - 120 + i * 40, y - 150], [x, y - 196], [x - 120 + (i + 1) * 40, y - 150], [x - 120 + (i + 0.5) * 40, y - 138]]); T.ink(g, i % 2 ? c : w, 0); }
  T.poly(g, [[x - 120, y - 150], [x, y - 196], [x + 120, y - 150]]); T.ink(g, null, 5);
  for (let i = 0; i <= 6; i++) fill(g, x - 124 + i * 40, y - 152, 8, 12, i % 2 ? w : c);
  box(g, x - 8, y - 208, 16, 14, c, 4);
  // a deck chair under it
  T.poly(g, [[x + 20, y], [x + 140, y - 40], [x + 150, y - 30], [x + 30, y + 0]], false); T.ink(g, null, 0);
  T.poly(g, [[x + 30, y - 30], [x + 130, y - 30], [x + 160, y - 90], [x + 150, y - 96], [x + 120, y - 44], [x + 30, y - 44]]); T.ink(g, c, 4);
  for (let i = 0; i < 4; i++) fill(g, x + 40 + i * 22, y - 42, 10, 10, w);
  for (const a of [40, 120]) box(g, x + a, y - 30, 8, 30, pole, 3);
  box(g, x + 60, y - 58, 34, 14, w, 3);
}
function fountain(g, x, y, t, k = 0.25) {
  const red = lerpC('#ff5a5a', HAZE, k), redD = lerpC('#c83a3a', HAZE, k), w = lerpC('#ffffff', HAZE, k), st = lerpC('#9ad0e8', HAZE, k);
  box(g, x - 12, y - 130, 24, 130, st, 4); fill(g, x - 6, y - 126, 6, 122, lerpC('#c8ecf8', HAZE, k));
  T.poly(g, [[x - 110, y - 120], [x - 90, y - 170], [x - 50, y - 196], [x + 50, y - 196], [x + 90, y - 170], [x + 110, y - 120]]); T.ink(g, red, 5);
  fill(g, x - 96, y - 132, 192, 10, redD);
  for (const [a, b, ww] of [[-60, -172, 22], [8, -186, 18], [50, -160, 24], [-20, -150, 16]]) bev(g, x + a, y + b, ww, ww * 0.7, 4, w, 0);
  g.save(); g.globalAlpha = 0.45; for (const sx of [-1, 1]) fill(g, x + sx * 104 - 6, y - 120, 12, 120, '#d8f6ff'); g.restore();
  for (let i = 0; i < 16; i++) { const kk = ((t * 1.6 + i / 16) % 1), sx = i % 2 ? 1 : -1; fill(g, x + sx * (104 + kk * 16) - 4, y - 120 + kk * 118 - 7, 8, 14, '#f0fcff'); }
  for (let i = 0; i < 5; i++) { const kk = (t * 2 + i / 5) % 1; g.save(); g.globalAlpha = 1 - kk; fill(g, x - 130 + i * 60, y - 8 - kk * 26, 10, 10, '#e8fbff'); g.restore(); }
}
// near: tropical leaves at the ground, a few flowers; they sway
function leaf(g, x, y, a, len, wid, col, colD, colL, lw = 4) {
  const sp = []; for (let j = 0; j <= 5; j++) { const r = len * j / 5; sp.push([x + Math.cos(a) * r, y + Math.sin(a) * r + j * j * len * 0.012]); }
  const top = [], bot = [];
  sp.forEach(([px, py], j) => { const w = Math.sin(Math.PI * Math.min(1, (j + 0.6) / 5.6)) * wid; top.push([px - Math.sin(a) * w, py + Math.cos(a) * -w]); bot.push([px + Math.sin(a) * w, py + Math.cos(a) * w]); });
  T.poly(g, [...top, ...bot.reverse()]); T.ink(g, col, lw);
  T.line(g, sp.slice(0, 5), 3, colD);
  for (let j = 1; j < 4; j++) { const [px, py] = sp[j]; T.line(g, [[px, py], [px + Math.cos(a - 0.9) * wid * 0.8, py + Math.sin(a - 0.9) * wid * 0.8]], 2.5, colD); }
  const [hx, hy] = sp[1]; fill(g, hx - 4, hy - wid * 0.6, 12, 4, colL);
}
function bushes(g, groundY, t) {
  const q = rnd(21);
  for (let i = 0; i < 8; i++) {
    const x = 120 + i * 250 + q() * 60, s = 0.8 + q() * 0.4;
    for (const [a, l] of [[-2.7, 0.8], [-2.2, 1], [-1.6, 1.1], [-1.0, 1], [-0.45, 0.8]]) {
      const an = a + Math.sin(t * 1.5 + i + a) * 0.04;
      leaf(g, x, groundY + 4, an, 110 * l * s, 20 * s, i % 2 ? '#4aa86a' : '#3e9a60', '#2a7a48', '#7ad09a');
    }
    if (i % 3 === 1) for (const [dx, dy] of [[-30, -80], [26, -96]]) { oct(g, x + dx, groundY + dy, 13, '#ff7aa8', 4); oct(g, x + dx, groundY + dy, 5, '#ffd23f', 0); }
  }
}
export function aquaMid(g, t, groundY) {
  aquaFar(g, t, groundY);
  // a soft haze between far and mid
  g.save(); g.fillStyle = 'rgba(190,226,236,.22)'; g.fillRect(0, 0, 1920, groundY); g.restore();
  // bunting on a rope across the top
  const rope = Array.from({ length: 17 }, (_, i) => [-20 + i * 122, 150 + Math.sin(i * 0.7) * 16]);
  T.line(g, rope, 3, '#4a5a6a');
  rope.slice(0, -1).forEach(([x, y], i) => { const fl = Math.sin(t * 5 + i) * 4; T.poly(g, [[x + 20, y], [x + 62, y + 2], [x + 41, y + 46 + fl]]); T.ink(g, [C.red, C.yellow, '#4a9ad0', C.green, '#ff9ac8'][i % 5], 3); fill(g, x + 30, y + 6, 22, 5, 'rgba(255,255,255,.45)'); });
  palm(g, 110, groundY, 380, t, 0.3, 0.15);
  lifeguard(g, 560, groundY, t);
  umbrella(g, 900, groundY, t, '#ff5a5a');
  fountain(g, 1260, groundY, t);
  umbrella(g, 1540, groundY, t, '#4a9ad0');
  palm(g, 1830, groundY, 420, t, 1.7, 0.15);
  bushes(g, groundY, t);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  // pool mosaic: 4x4 small squares, a blue stripe, grout lines and a shine
  const mosaic = (alt) => {
    box(g, 0, 0, S, S, C.tile, lw);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const blue = alt ? j === 2 : (i + j) % 4 === 0; fill(g, i * 24 + 3, j * 24 + 3, 19, 19, blue ? C.tileB : (i * 7 + j * 3) % 5 === 0 ? '#d6eaf4' : C.tile); }
    for (let k = 1; k < 4; k++) { fill(g, k * 24 - 1, 2, 3, S - 4, C.tileD); fill(g, 2, k * 24 - 1, S - 4, 3, C.tileD); }
    fill(g, 3, 3, 8, S - 6, 'rgba(40,90,130,.22)'); fill(g, 3, S - 10, S - 6, 7, 'rgba(40,90,130,.22)');
    fill(g, 30, 8, 12, 5, '#ffffff');
    box(g, 0, 0, S, S, null, lw);
  };
  const deckBody = () => {
    box(g, 0, 0, S, S, C.deck, lw);
    for (let k = 0; k < 4; k++) { fill(g, 3, k * 24 + 3, S - 6, 19, k % 2 ? C.deck : '#e0a666'); fill(g, 3, k * 24 + 20, S - 6, 4, C.deckD); fill(g, (k * 37) % 70 + 8, k * 24 + 8, 6, 6, C.deckDD); }
    fill(g, 3, 3, 8, S - 6, C.deckD); box(g, 0, 0, S, S, null, lw);
  };
  if (kind === 'poolTop') { mosaic(false); shaded(g, bevPts(-2, -12, S + 4, 26, 8), '#ffffff', [[-2, 6, S + 4, 8, C.tileD]], lw); fill(g, 10, -6, 30, 5, '#e8f8ff'); }
  else if (kind === 'pool') mosaic(true);
  else if (kind === 'deckTop') { deckBody(); shaded(g, bevPts(-2, -10, S + 4, 22, 6), C.deckL, [[-2, 6, S + 4, 6, C.deck]], lw); for (const a of [20, 70]) fill(g, a, -4, 6, 6, C.deckDD); }
  else if (kind === 'deck') deckBody();
  else if (kind === 'ledge') {
    // an inflatable mat: soft bevelled pillows in two colours, a valve, a shine
    for (let i = 0; i < 3; i++) shaded(g, bevPts(i * 32, 8, 32, 40, 10), i % 2 ? '#ffffff' : C.red, [[i * 32, 36, 32, 12, i % 2 ? '#c8dce8' : C.redD]], lw);
    fill(g, 8, 14, 14, 6, 'rgba(255,255,255,.7)'); fill(g, 72, 14, 14, 6, 'rgba(255,255,255,.7)');
    box(g, 84, 22, 10, 12, C.yellow, 3);
  }
  else if (kind === 'water') {
    // the pool water surface: a waving top, bands of light, foam; it moves
    g.save(); g.beginPath(); g.rect(0, -16, S, S + 16); g.clip();
    const top = x0 => 6 + Math.sin(x0 / 16 + t * 4) * 5;
    T.poly(g, [[0, top(0)], ...Array.from({ length: 13 }, (_, i) => [i * 8, top(i * 8)]), [S, S], [0, S]]); T.ink(g, C.water, 0);
    fill(g, 0, 40, S, 56, C.waterD); fill(g, 0, 70, S, 26, C.waterDD);
    for (const [a, b, w] of [[10, 30, 26], [52, 52, 30], [24, 78, 20]]) fill(g, (a + t * 30) % S, b, w, 5, 'rgba(200,244,255,.6)');
    T.line(g, Array.from({ length: 13 }, (_, i) => [i * 8, top(i * 8)]), 7, C.foam);
    g.restore();
  }
  else if (kind === 'ladder') {
    // pool ladder: two shiny rails and steps (a wall you climb out of the water with)
    for (const a of [14, 70]) { box(g, a, 0, 12, S, '#d0dce4', 4); fill(g, a + 3, 2, 4, S - 4, '#ffffff'); }
    for (const b of [16, 48, 80]) box(g, 26, b, 44, 10, '#a4b4c0', 4);
  }
  else if (kind === 'ring') {
    // an inflatable ring (the hero sits in it on the wave pool)
    oct(g, 48, 48, 46, C.yellow, lw, 24);
    g.save(); oct(g, 48, 48, 46, null, 0, 24); g.clip(); for (const a of [6, 40, 74]) fill(g, a, 0, 16, S, C.red); fill(g, 0, 56, S, 20, 'rgba(160,90,0,.25)'); g.restore();
    oct(g, 48, 48, 46, null, lw, 24); oct(g, 48, 44, 18, C.waterD, lw, 8);
    fill(g, 22, 30, 16, 6, 'rgba(255,255,255,.75)');
  }
  g.restore();
}

// ---------- shared face parts ----------
// a block eye: white, dark pupil with a white shine; look moves the pupil, brow tilts by angry (-1 sad .. 1 angry)
export function eye(g, x, y, w, h, look = 0, angry = 0, side = 1) {
  box(g, x - w / 2, y - h / 2, w, h, '#ffffff', 4);
  const pw = w * 0.46, ph = h * 0.62, px = x - pw / 2 + look * w * 0.18, py = y - ph / 2 + h * 0.06;
  fill(g, px, py, pw, ph, INK); fill(g, px + pw * 0.15, py + ph * 0.12, pw * 0.36, ph * 0.3, '#ffffff');
  const by = y - h / 2 - 12, tilt = angry * 10 * side;
  T.poly(g, [[x - w / 2 - 4, by - tilt], [x + w / 2 + 4, by + tilt], [x + w / 2 + 4, by + tilt + 9], [x - w / 2 - 4, by - tilt + 9]]); T.ink(g, INK, 0);
}
const drop = (g, x, y, s = 1, col = '#e8fbff') => { T.poly(g, [[x, y - 9 * s], [x + 5 * s, y], [x + 4 * s, y + 5 * s], [x - 4 * s, y + 5 * s], [x - 5 * s, y]]); T.ink(g, col, 2.5 * s); };

// ---------- the water pistol (the hero's new tool) ----------
// a chunky toy blaster: orange body, a blue tank with water inside, green nozzle; drawn with the nozzle to +x
export function pistol(g, x, y, s = 1, facing = 1, level = 0.6) {
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  box(g, -14, 0, 26, 40, '#ff9a3a', 5); fill(g, -10, 4, 6, 32, '#ffbe6a'); for (const b of [12, 22, 32]) fill(g, -10, b, 18, 3, '#c86a1a');
  shaded(g, bevPts(-30, -26, 96, 30, 8), '#ff9a3a', [[-30, -26, 96, 7, '#ffbe6a'], [-30, -4, 96, 8, '#c86a1a']], 5);
  box(g, 66, -20, 22, 18, '#5ad87a', 5); fill(g, 70, -18, 14, 4, '#9af0b0'); box(g, 88, -16, 8, 10, '#34a858', 3);
  box(g, 0, 6, 14, 16, '#ffd23f', 4);
  // the tank on top: you can see how much water is left
  box(g, -18, -62, 56, 36, '#bfeaff', 5);
  fill(g, -15, -59 + 30 * (1 - level), 50, 30 * level, '#3ac8e8'); fill(g, -15, -59 + 30 * (1 - level), 50, 5, '#8ae8f8');
  fill(g, -12, -58, 6, 26, 'rgba(255,255,255,.7)'); box(g, 2, -72, 22, 12, '#4a9ad0', 4);
  g.restore();
}
// the pistol seen from the front: the round nozzle looks at you, the tank above
export function pistolFront(g, x, y, s = 1, level = 0.6) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -13, 0, 26, 40, '#ff9a3a', 5); fill(g, -9, 4, 6, 32, '#ffbe6a');
  shaded(g, bevPts(-34, -30, 68, 38, 10), '#ff9a3a', [[-34, -30, 68, 8, '#ffbe6a'], [-34, -2, 68, 10, '#c86a1a']], 5);
  oct(g, 0, -11, 15, '#5ad87a', 5); oct(g, 0, -11, 6, '#1a4a2a', 0);
  box(g, -28, -68, 56, 36, '#bfeaff', 5); fill(g, -25, -65 + 30 * (1 - level), 50, 30 * level, '#3ac8e8'); fill(g, -25, -65 + 30 * (1 - level), 50, 5, '#8ae8f8');
  fill(g, -22, -64, 6, 26, 'rgba(255,255,255,.7)'); box(g, -11, -78, 22, 12, '#4a9ad0', 4);
  g.restore();
}
// the water jet: a wobbling stream of blocks and drops from (x,y) along +x*facing, len px
export function jet(g, x, y, len, t, facing = 1, s = 1) {
  g.save(); g.translate(x, y); g.scale(facing, 1);
  const n = Math.max(3, Math.floor(len / 34));
  for (let i = 0; i < n; i++) { const k = i / n, xx = k * len, yy = Math.sin(i * 1.7 + t * 18) * 3 + k * k * 30 * s, w = 34 * s, h = (14 - k * 4) * s;
    T.poly(g, bevPts(xx, yy - h / 2, w, h, 4 * s)); T.ink(g, '#8ae8f8', 0); fill(g, xx + 4, yy - h / 2 + 2, w * 0.6, 3 * s, '#ffffff'); }
  for (let i = 0; i < 4; i++) drop(g, len + (i * 13 + t * 90) % 40, Math.sin(i * 3) * 18 + 30 * s, s);
  g.restore();
}

// ---------- level 97: slide with taps ----------
// an open slide trough along a polyline: candy outside, water inside running along (moving bars)
export function chute(g, pts, t, col = C.yellow, colD = C.yellowD, w = 54) {
  T.line(g, pts, w + 12, INK); T.line(g, pts, w, col); T.line(g, pts.map(([a, b]) => [a, b + w * 0.22]), w * 0.4, colD);
  T.line(g, pts.map(([a, b]) => [a, b - w * 0.18]), w * 0.42, '#3ac8e8');
  T.line(g, pts.map(([a, b]) => [a, b - w * 0.36]), 6, '#ffffff');
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([L, d, pts[i - 1], pts[i]]); L += d; }
  for (let u = (t * 220) % 70; u < L; u += 70) { const sg = seg.find(([a, d]) => u >= a && u <= a + d); if (!sg) continue; const k = (u - sg[0]) / sg[1], px = sg[2][0] + (sg[3][0] - sg[2][0]) * k, py = sg[2][1] + (sg[3][1] - sg[2][1]) * k; fill(g, px - 12, py - w * 0.26, 24, 5, '#c8f6ff'); }
}
// a support leg under the slide: a white pole with a dark joint
export function slidePole(g, x, yTop, yBot) { box(g, x - 9, yTop, 18, yBot - yTop, '#e8eef2', 4); fill(g, x - 5, yTop + 4, 5, yBot - yTop - 8, '#ffffff'); box(g, x - 15, yTop - 6, 30, 14, '#8a9aa8', 4); }
// the tap at a fork: a pipe post with a big red wheel and an arrow plate (up or down). dir: -1 up, 1 down
export function valve(g, x, y, dir, t, spin = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -12, -150, 24, 150, '#a4b4c0', 5); fill(g, -7, -146, 6, 142, '#d0dce4');
  box(g, -40, -20, 80, 20, '#6a7a88', 5);
  // arrow plate
  box(g, -44, -260, 88, 80, '#ffffff', 5); fill(g, -38, -254, 76, 8, '#e0ecf2');
  const col = dir < 0 ? C.green : C.orange; g.save(); g.translate(0, -220); g.scale(1, dir < 0 ? 1 : -1);
  T.poly(g, [[-26, 6], [0, -28], [26, 6], [10, 6], [10, 28], [-10, 28], [-10, 6]]); T.ink(g, col, 4); g.restore();
  // the wheel: 4 spokes, turns when tapped
  g.save(); g.translate(0, -150); g.rotate(spin + t * 0);
  oct(g, 0, 0, 50, null, 0); g.lineWidth = 24; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; T.line(g, [[0, 0], [Math.cos(a) * 48, Math.sin(a) * 48]], 16, INK); T.line(g, [[0, 0], [Math.cos(a) * 46, Math.sin(a) * 46]], 8, C.red); }
  oct(g, 0, 0, 50, null, 0); g.lineWidth = 13; g.strokeStyle = C.red; g.stroke(); oct(g, 0, 0, 50, null, 0); g.lineWidth = 4; g.strokeStyle = '#ff9a9a'; g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; fill(g, Math.cos(a) * 46 - 3, Math.sin(a) * 46 - 3, 6, 6, '#ff9a9a'); }
  oct(g, 0, 0, 14, C.redD, 4); fill(g, -4, -8, 6, 4, '#ff9a9a');
  g.restore();
  g.restore();
}
// the gate inside the fork: a flap that closes one way (drawn as a thick plate turning on a pin)
export function flap(g, x, y, dir) {
  const a = dir < 0 ? 0.55 : -0.55;
  g.save(); g.translate(x, y); g.rotate(a); box(g, -6, -60, 12, 70, '#ffffff', 4); fill(g, -2, -56, 3, 62, '#d0dce4'); g.restore(); oct(g, x, y, 9, '#6a7a88', 4);
}
// Sava sitting in a ring, the way he rides a slide; draws the ring over his legs
export function ringFront(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  oct(g, 0, -22, 82, C.yellow, 6, 30);
  g.save(); oct(g, 0, -22, 82, null, 0, 30); g.clip(); for (const a of [-64, -14, 36]) fill(g, a, -60, 26, 80, C.red); fill(g, -90, -12, 180, 24, 'rgba(160,90,0,.25)'); g.restore();
  oct(g, 0, -22, 82, null, 6, 30);
  fill(g, -54, -38, 26, 7, 'rgba(255,255,255,.8)'); box(g, 66, -32, 12, 14, C.redD, 3);
  g.restore();
}

// ---------- level 98: the wave pool ----------
// y of the water at x: waves run from left to right (crest = high water, trough = low)
export const waveY = (x, base, amp, len, t, speed = 1) => base - amp * Math.sin((x / len - t * speed * 0.4) * Math.PI * 2);
export function wavePool(g, x0, x1, base, amp, len, t, bottom = 1080) {
  const top = []; for (let x = x0; x <= x1; x += 16) top.push([x, waveY(x, base, amp, len, t)]);
  T.poly(g, [...top, [x1, bottom], [x0, bottom]]); T.ink(g, C.water, 0);
  g.save(); T.poly(g, [...top, [x1, bottom], [x0, bottom]]); g.clip();
  fill(g, x0, base + amp + 40, x1 - x0, bottom, C.waterD); fill(g, x0, base + amp + 160, x1 - x0, bottom, C.waterDD);
  for (let i = 0; i < 30; i++) { const xx = x0 + ((i * 137 + t * 40) % (x1 - x0)), yy = base + 40 + (i * 53) % 200; fill(g, xx, yy, 30, 5, 'rgba(200,244,255,.45)'); }
  g.restore();
  T.line(g, top, 10, C.foam); T.line(g, top.map(([a, b]) => [a, b + 12]), 4, 'rgba(255,255,255,.5)');
  // foam caps on the crests
  for (let x = x0; x <= x1; x += 16) { const y = waveY(x, base, amp, len, t), yN = waveY(x + 16, base, amp, len, t); if (y < base - amp * 0.85 && yN > y) { fill(g, x - 6, y - 12, 14, 10, '#ffffff'); fill(g, x + 6, y - 20, 9, 8, '#ffffff'); } }
}
// the wave machine on the back wall: a grate that pumps; a light shows the next wave coming
export function waveMachine(g, x, y, t, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -110, -200, 220, 200, '#8aa4b8', 6); fill(g, -104, -194, 208, 12, '#b4c8d6'); fill(g, -104, -194, 14, 188, '#6e889c');
  for (let i = 0; i < 5; i++) box(g, -84 + i * 36, -150, 24, 120, '#4e6478', 4);
  for (const [a, b] of [[-96, -186], [86, -186], [-96, -16], [86, -16]]) oct(g, a, b, 6, '#d0dce4', 3);
  const on = Math.sin(t * 3) > 0; box(g, -24, -238, 48, 36, on ? '#5ad8ff' : '#2a6a8a', 5); if (on) glow(g, 0, -220, 70, '#5ad8ff', 0.5);
  g.restore();
}
// a high side of the pool (бортик): a wall of mosaic with a gap at the bottom you pass only when the water is low
export function poolWall(g, x, top, bottom, gap, t) {
  for (let y = top; y < bottom - gap; y += 96) tile(g, 'pool', x, y, 1, t);
  box(g, x, bottom - gap, 96, gap, 'rgba(20,60,90,.55)', 5);
  for (let i = 0; i < 3; i++) fill(g, x + 10 + i * 28, bottom - gap + 8, 14, gap - 16, 'rgba(10,30,50,.6)');
}

// ---------- level 99: foam party ----------
// a foam block: a clump of bevelled bubbles; k = how much is left (1 full, 0 gone); it grows back
export function foam(g, x, y, size, k = 1, t = 0, seed = 1) {
  if (k <= 0.02) return;
  const q = rnd(seed * 31 + 7), n = 7, cx = x + size / 2, cy = y + size / 2;
  const parts = []; for (let i = 0; i < n; i++) parts.push([cx + (q() - 0.5) * size * 0.7, cy + (q() - 0.5) * size * 0.7, size * (0.28 + q() * 0.16)]);
  for (const [a, b, r] of parts) { const rr = r * k; T.poly(g, bevPts(a - rr, b - rr, rr * 2, rr * 2, rr * 0.45)); T.ink(g, null, 8); }
  for (const [a, b, r] of parts) { const rr = r * k, wob = Math.sin(t * 3 + a) * 2; T.poly(g, bevPts(a - rr, b - rr + wob, rr * 2, rr * 2, rr * 0.45)); T.ink(g, '#fbfcff', 0); fill(g, a - rr * 0.7, b + rr * 0.35 + wob, rr * 1.4, rr * 0.4, '#d8e2f4'); fill(g, a - rr * 0.6, b - rr * 0.7 + wob, rr * 0.5, rr * 0.22, '#ffffff'); }
  for (let i = 0; i < 3; i++) { const a = cx + (q() - 0.5) * size * 0.6, b = cy + (q() - 0.5) * size * 0.6, r = 5 + q() * 6; oct(g, a, b, r * k, null, 2); fill(g, a - r * 0.4, b - r * 0.5, r * 0.4, r * 0.3, '#c8f0ff'); }
  // a faint rainbow shine on the biggest bubble
  const [a, b, r] = parts[0]; g.save(); g.globalAlpha = 0.35; fill(g, a - r * k * 0.5, b - r * k * 0.2, r * k, 4, '#ff9ac8'); fill(g, a - r * k * 0.5, b - r * k * 0.2 + 4, r * k, 4, '#8ae8f8'); g.restore();
}
// the foam cannon on the wall: a fat pipe that puffs foam back into the room every few seconds
export function foamCannon(g, x, y, t, facing = 1, s = 1) {
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  box(g, -40, -60, 50, 120, '#8a9aa8', 5); for (const b of [-50, 40]) box(g, -46, b, 62, 12, '#6a7a88', 4);
  shaded(g, bevPts(10, -40, 90, 80, 12), C.pink, [[10, -40, 90, 14, '#ffb4d8'], [10, 22, 90, 18, '#d0609a']], 5);
  box(g, 96, -34, 22, 68, '#d0609a', 5); fill(g, 100, -28, 14, 56, '#4a2a3a');
  for (const [a, b] of [[30, -26], [70, -26]]) oct(g, a, b, 6, '#ffe0f0', 3);
  g.restore();
}

// ---------- foes ----------
// Foes are characters, not shapes: limbs, a bit of costume, spots, shine, a face with a mood. Side views look to +x.
// a shape filled with base, light top band, dark lower band, dark left side; then one ink pass
function body(g, pts, base, light, dark, side, lw = 6) {
  T.poly(g, pts); T.ink(g, base, 0);
  g.save(); T.poly(g, pts); g.clip();
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), H = y1 - y0, W = x1 - x0;
  fill(g, x0, y0, W, H * 0.16, light); fill(g, x0, y1 - H * 0.22, W, H * 0.22, dark); if (side) fill(g, x0, y0, W * 0.14, H, side);
  g.restore(); T.poly(g, pts); T.ink(g, null, lw);
}
const spot = (g, x, y, w, col, ring) => { T.poly(g, bevPts(x - w / 2, y - w * 0.4, w, w * 0.8, w * 0.22)); T.ink(g, col, 0); if (ring) fill(g, x - w * 0.3, y - w * 0.3, w * 0.28, w * 0.14, ring); };
const shine = (g, x, y, w, h = 7) => { T.poly(g, bevPts(x, y, w, h, h * 0.4)); T.ink(g, 'rgba(255,255,255,.75)', 0); };

// ===== Frog diver: a green frog in a diving mask with a snorkel and flippers; jumps in arcs and slaps down =====
const FR = { b: '#6cc35a', bL: '#a6e88a', bD: '#3e8f3a', bDD: '#2a6a2a', belly: '#f2eaa8', bellyD: '#d4c878', spot: '#4a9a40', mask: '#ff8a2a', maskD: '#c86018', glass: '#bfeeff', fin: '#ffd23f', finD: '#d0a020', tube: '#ffffff', tubeS: '#ff5a5a' };
function flipper(g, x, y, a, s = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  T.poly(g, [[-8, -10], [70, -22], [86, -8], [82, 12], [70, 20], [-8, 10]]); T.ink(g, FR.fin, 5);
  for (const k of [22, 42, 62]) T.line(g, [[k, -14 + k * 0.05], [k + 4, 14 - k * 0.04]], 4, FR.finD);
  fill(g, 6, -6, 30, 5, '#fff0a0');
  g.restore();
}
export function frogSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, jump = 0 } = o, br = Math.sin(t * 6) * 3;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (!jump) { g.fillStyle = 'rgba(20,60,90,.25)'; g.fillRect(-110, -6, 230, 12); }
  g.save(); if (jump) g.rotate(-0.25);
  // back leg: thigh, shin, flipper (folded when sitting, long when jumping)
  if (jump) { body(g, [[-70, -70], [-20, -90], [-10, -60], [-90, -36]], FR.b, FR.bL, FR.bD, null, 6); T.line(g, [[-84, -46], [-170, -10]], 30, INK); T.line(g, [[-84, -46], [-168, -10]], 20, FR.b); flipper(g, -170, -10, 2.9, 1); }
  else { body(g, [[-96, -12], [-100, -70], [-40, -88], [-10, -40], [-30, -8]], FR.b, FR.bL, FR.bD, null, 6); spot(g, -60, -56, 22, FR.spot, FR.bL); flipper(g, -30, -8, 0.05, 1); }
  // body
  const B = [[-80, -40], [-90, -110], [-50, -150], [40, -164], [104, -140], [118, -96], [108, -40], [70, -14], [-40, -14]];
  body(g, B, FR.b, FR.bL, FR.bD, FR.bD);
  g.save(); T.poly(g, B); g.clip(); T.poly(g, [[20, -100], [130, -100], [130, 0], [0, 0]]); T.ink(g, FR.belly, 0); for (const k of [-80, -60, -40]) fill(g, 30, k, 90, 4, FR.bellyD); g.restore(); T.poly(g, B); T.ink(g, null, 6);
  for (const [a, b, w] of [[-40, -120, 30], [-4, -136, 20], [-60, -80, 18], [10, -110, 14]]) spot(g, a, b, w, FR.spot, FR.bL);
  shine(g, -30, -146, 40);
  // mouth line and cheek
  T.line(g, [[60, -72 + br * 0.3], [118, -80]], 5, INK); fill(g, 40, -70, 18, 10, 'rgba(255,120,120,.45)');
  // eye bumps with the mask on top, strap round the head
  T.line(g, [[-60, -146], [10, -168]], 12, INK); T.line(g, [[-60, -146], [10, -168]], 6, FR.maskD);
  box(g, 14, -214, 100, 76, FR.mask, 6); fill(g, 18, -150, 92, 8, FR.maskD);
  box(g, 26, -204, 76, 54, FR.glass, 4); eye(g, 66, -176, 36, 34, 0.6, jump ? 1 : 0.4);
  T.poly(g, [[30, -160], [48, -200], [58, -200], [38, -156]]); T.ink(g, 'rgba(255,255,255,.6)', 0);
  // snorkel: clipped to the strap, straight up behind the head, striped
  const sn = [[-6, -160], [-12, -250]];
  T.line(g, sn, 20, INK); T.line(g, sn, 12, FR.tube); for (const b of [-186, -212, -238]) fill(g, -15, b, 12, 8, FR.tubeS);
  box(g, -22, -264, 22, 14, FR.tubeS, 4);
  // front arm
  if (jump) { T.line(g, [[60, -50], [130, -60]], 22, INK); T.line(g, [[60, -50], [128, -60]], 14, FR.b); box(g, 124, -72, 22, 22, FR.bL, 4); }
  else { T.line(g, [[70, -40], [86, -6]], 22, INK); T.line(g, [[70, -40], [86, -8]], 14, FR.b); box(g, 74, -10, 34, 12, FR.bL, 4); }
  g.restore();
  if (jump) for (let i = 0; i < 4; i++) drop(g, -120 + i * 30, 20 + (i % 2) * 14, 1.2);
  g.restore();
}
export function frogFront(g, o) {
  const { x, y, s = 1, t = 0, jump = 0 } = o, sq = jump ? 1.12 : 1;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(20,60,90,.25)'; g.fillRect(-130, -6, 260, 12);
  // flippers splayed out, knees out to the sides
  for (const sx of [-1, 1]) { g.save(); g.scale(sx, 1); flipper(g, 70, -8, 0.15, 1); body(g, [[44, -10], [70, -76], [120, -70], [118, -24]], FR.b, FR.bL, FR.bD, null, 6); spot(g, 92, -54, 18, FR.spot, FR.bL); g.restore(); }
  g.save(); g.scale(1 / sq, sq);
  const B = [[-96, -14], [-110, -80], [-90, -150], [90, -150], [110, -80], [96, -14]];
  body(g, B, FR.b, FR.bL, FR.bD, FR.bD);
  T.poly(g, bevPts(-60, -96, 120, 82, 18)); T.ink(g, FR.belly, 5); for (const k of [-70, -50, -30]) fill(g, -50, k, 100, 4, FR.bellyD);
  for (const [a, b, w] of [[-80, -120, 22], [70, -128, 26], [-70, -60, 14]]) spot(g, a, b, w, FR.spot, FR.bL);
  // arms
  for (const sx of [-1, 1]) { T.line(g, [[sx * 92, -80], [sx * 70, -18]], 24, INK); T.line(g, [[sx * 92, -80], [sx * 70, -20]], 16, FR.b); box(g, sx * 70 - 18, -22, 36, 14, FR.bL, 4); }
  // head: wide mouth, a mask over both eyes, snorkel on one side
  T.line(g, [[-70, -112], [-30, -104], [30, -104], [70, -112]], 6, INK);
  if (jump) { box(g, -30, -112, 60, 20, '#c8505a', 5); fill(g, -20, -106, 40, 6, '#ff8a9a'); }
  for (const sx of [-1, 1]) fill(g, sx * 74 - 10, -126, 20, 10, 'rgba(255,120,120,.45)');
  T.line(g, [[-110, -186], [110, -186]], 12, INK); T.line(g, [[-110, -186], [110, -186]], 6, FR.maskD);
  box(g, -94, -232, 188, 78, FR.mask, 6); fill(g, -90, -166, 180, 8, FR.maskD);
  for (const sx of [-1, 1]) { box(g, sx * 44 - 36, -222, 72, 54, FR.glass, 4); eye(g, sx * 44, -196, 34, 32, 0, jump ? 1 : 0.4, sx); T.poly(g, [[sx * 44 - 30, -190], [sx * 44 - 14, -216], [sx * 44 - 4, -216], [sx * 44 - 22, -186]]); T.ink(g, 'rgba(255,255,255,.6)', 0); }
  box(g, -10, -200, 20, 30, FR.mask, 4);
  const sn = [[96, -120], [112, -160], [110, -250]];
  T.line(g, sn, 20, INK); T.line(g, sn, 12, FR.tube); for (const b of [-170, -205, -238]) fill(g, 104, b, 12, 8, FR.tubeS); box(g, 98, -262, 24, 14, FR.tubeS, 4);
  shine(g, -70, -146, 34);
  g.restore();
  if (jump) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) drop(g, sx * (150 + i * 24), -10 - i * 16, 1.3);
  g.restore();
}

// ===== Octopus with two water pistols and a flowery swim cap: stands on the edge and shoots jets that push =====
const OC = { b: '#b07ae0', bL: '#d6b0ff', bD: '#7e4ab8', bDD: '#5e3290', suck: '#f2d8ff', spot: '#9460cc', cap: '#ff6aa8', capD: '#d0447e', capL: '#ffb4d4', petal: '#ffffff', heart: '#ffd23f' };
// a tentacle: a chain of shrinking blocks along a curl, suckers on one side
function tentacle(g, x, y, a0, curl, n, t, ph, w0 = 30) {
  let px = x, py = y, a = a0; const seg = [];
  for (let i = 0; i < n; i++) { const w = w0 * (1 - i / (n + 2)); seg.push([px, py, w, a]); px += Math.cos(a) * w * 0.9; py += Math.sin(a) * w * 0.9; a += curl * (0.5 + i / n) + Math.sin(t * 3 + ph + i) * 0.06; }
  // one smooth tapering arm: ink pass, colour pass, a light stripe on top, suckers underneath
  const stroke = (extra, col, k = 1, dy = 0) => { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col;
    for (let i = 0; i < seg.length - 1; i++) { g.lineWidth = seg[i][2] * k + extra; g.beginPath(); g.moveTo(seg[i][0], seg[i][1] + dy); g.lineTo(seg[i + 1][0], seg[i + 1][1] + dy); g.stroke(); } g.restore(); };
  stroke(12, INK); stroke(0, OC.b); stroke(0, OC.bD, 0.45, 0); stroke(0, OC.b, 0.6, -4); stroke(0, OC.bL, 0.22, -8);
  seg.forEach(([sx, sy, w, an], i) => { if (i % 2 || i === 0) return; const nx = -Math.sin(an) * w * 0.32, ny = Math.cos(an) * w * 0.32; oct(g, sx + nx, sy + ny, w * 0.16, OC.suck, 2.5); });
  return seg[seg.length - 1];
}
function octoGun(g, x, y, a, s, shoot, t) {
  g.save(); g.translate(x, y); g.rotate(a); pistol(g, 0, 0, s, 1, 0.6); g.restore();
  if (shoot) { g.save(); g.translate(x, y); g.rotate(a); jet(g, 92 * s, -12 * s, 260, t, 1, 0.8); g.restore(); }
}
function swimCap(g, cx, top, w, h) {
  T.poly(g, [[cx - w / 2, top + h], [cx - w / 2, top + h * 0.4], [cx - w * 0.3, top], [cx + w * 0.3, top], [cx + w / 2, top + h * 0.4], [cx + w / 2, top + h]]); T.ink(g, OC.cap, 6);
  fill(g, cx - w / 2 + 4, top + h - 14, w - 8, 10, OC.capD); fill(g, cx - w * 0.24, top + 8, w * 0.3, 8, OC.capL);
  for (const [a, b] of [[-0.3, 0.45], [0.1, 0.3], [0.32, 0.6], [-0.1, 0.7]]) fill(g, cx + a * w, top + b * h, 8, 8, OC.capD);
  // a big flower on the side
  const fx = cx + w * 0.32, fy = top + h * 0.3;
  for (let i = 0; i < 5; i++) { const an = i * Math.PI * 2 / 5; oct(g, fx + Math.cos(an) * 16, fy + Math.sin(an) * 16, 11, OC.petal, 4); }
  oct(g, fx, fy, 9, OC.heart, 4);
}
export function octoFront(g, o) {
  const { x, y, s = 1, t = 0, shoot = 0 } = o, bob = Math.sin(t * 3) * 4;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(20,60,90,.25)'; g.fillRect(-130, -6, 260, 12);
  // legs on the floor, curling out
  for (const [sx, a, c] of [[-1, 0.2, -0.32], [1, 0.2, 0.32], [-1, -0.6, -0.4], [1, -0.6, 0.4]]) tentacle(g, sx * 30, -40, sx < 0 ? Math.PI - a : a, c * (sx < 0 ? -1 : 1) * -1, 5, t, sx + a, 44);
  g.save(); g.translate(0, bob);
  // mantle: a tall bevelled dome
  const M = [[-80, -40], [-96, -120], [-80, -210], [-40, -250], [40, -250], [80, -210], [96, -120], [80, -40]];
  body(g, M, OC.b, OC.bL, OC.bD, OC.bD);
  for (const [a, b, w] of [[-60, -150, 18], [54, -170, 22], [-30, -90, 14], [60, -100, 12]]) spot(g, a, b, w, OC.spot, OC.bL);
  shine(g, -56, -200, 30);
  swimCap(g, 0, -276, 196, 96);
  for (const sx of [-1, 1]) { eye(g, sx * 38, -142, 44, 44, 0, shoot ? 1 : 0.3, sx); fill(g, sx * 38 - 26, -118, 10, 6, INK); fill(g, sx * 38 + 18, -118, 8, 6, INK); fill(g, sx * 64 - 10, -100, 20, 10, 'rgba(255,120,170,.5)'); }
  if (shoot) { box(g, -16, -96, 32, 24, '#5e2a6a', 5); fill(g, -8, -90, 16, 6, '#ff8ab0'); } else { T.line(g, [[-16, -88], [0, -80], [18, -92]], 5, INK); }
  g.restore();
  // two arms up, each with a pistol
  for (const sx of [-1, 1]) {
    const end = tentacle(g, sx * 80, -110 + bob, sx < 0 ? Math.PI + 0.3 : -0.3, sx * -0.18, 5, t, sx * 2, 38);
    g.save(); g.translate(end[0], end[1] - 10); g.scale(sx, 1); octoGun(g, -10, 0, shoot ? -0.15 : 0.3, 0.62, shoot, t); g.restore();
  }
  g.restore();
}
export function octoSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, shoot = 0 } = o, bob = Math.sin(t * 3) * 4;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(20,60,90,.25)'; g.fillRect(-140, -6, 270, 12);
  for (const [a, c, dx] of [[Math.PI - 0.1, 0.35, -40], [Math.PI - 0.5, 0.4, -20], [0.1, -0.35, 30], [-0.2, -0.4, 50]]) tentacle(g, dx, -40, a, c, 5, t, dx, 44);
  g.save(); g.translate(0, bob);
  // mantle leans back
  const M = [[-60, -40], [-110, -130], [-120, -220], [-80, -260], [0, -250], [60, -200], [76, -120], [60, -40]];
  body(g, M, OC.b, OC.bL, OC.bD, OC.bD);
  for (const [a, b, w] of [[-80, -180, 20], [-40, -220, 16], [-70, -110, 14]]) spot(g, a, b, w, OC.spot, OC.bL);
  shine(g, -90, -232, 30);
  swimCap(g, -24, -296, 200, 96);
  eye(g, 34, -146, 44, 46, 0.6, shoot ? 1 : 0.3); fill(g, 54, -98, 20, 10, 'rgba(255,120,170,.5)');
  // a short funnel-mouth
  if (shoot) { box(g, 60, -92, 30, 22, '#5e2a6a', 5); } else { T.line(g, [[52, -84], [72, -80]], 5, INK); }
  g.restore();
  // the arm with a pistol forward, the back arm with the second pistol raised
  const back = tentacle(g, -40, -140 + bob, -Math.PI / 2 - 0.4, 0.2, 5, t, 1.5, 36);
  octoGun(g, back[0] - 10, back[1] - 6, -0.5, 0.55, 0, t);
  const end = tentacle(g, 50, -110 + bob, -0.2, 0.1, 5, t, 0.7, 38);
  octoGun(g, end[0] - 10, end[1] - 10, shoot ? 0 : 0.35, 0.65, shoot && o.fx !== false, t);
  g.restore();
}

// ===== Otter on a swim ring: floats on the waves, throws beach balls; the ring is a platform =====
const OT = { fur: '#a8724a', furL: '#d09a6a', furD: '#7a4e30', furDD: '#5a3820', face: '#f0d4b0', nose: '#3a2418', ring: '#ffd23f', ringS: '#ff5a5a', ringD: '#d0a020', glass: '#2a3a5a' };
export function beachBall(g, x, y, r = 26, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  oct(g, 0, 0, r, '#ffffff', 5);
  g.save(); oct(g, 0, 0, r, null, 0); g.clip();
  for (const [a, c] of [[-1, '#ff5a5a'], [0, '#4a9ad0'], [1, '#ffd23f']]) { T.poly(g, [[a * r * 0.66 - r * 0.2, -r], [a * r * 0.66 + r * 0.2, -r], [a * r * 0.5 + r * 0.14, r], [a * r * 0.5 - r * 0.14, r]]); T.ink(g, c, 0); }
  g.restore(); oct(g, 0, 0, r, null, 5); oct(g, 0, -r * 0.1, r * 0.18, '#ffffff', 3); fill(g, -r * 0.6, -r * 0.6, r * 0.36, r * 0.16, 'rgba(255,255,255,.8)');
  g.restore();
}
function ottRing(g, w, h, lw = 6) {
  oct(g, 0, 0, w, OT.ring, lw, h);
  g.save(); oct(g, 0, 0, w, null, 0, h); g.clip(); for (let i = -3; i <= 3; i++) if (i % 2 === 0) fill(g, i * w * 0.28 - w * 0.12, -h, w * 0.24, h * 2, OT.ringS); fill(g, -w, h * 0.3, w * 2, h, 'rgba(160,90,0,.25)'); g.restore();
  oct(g, 0, 0, w, null, lw, h); shine(g, -w * 0.6, -h * 0.6, w * 0.4, 8); box(g, w - 14, -10, 14, 16, OT.ringD, 3);
}
function otterHead(g, cx, cy, side, mood, t) {
  // fur head: block with cheeks, small ears, a light face mask, whiskers, sunglasses pushed up
  for (const sx of side ? [-1] : [-1, 1]) box(g, cx + sx * 46 - 12, cy - 66, 24, 20, OT.furD, 5);
  body(g, [[cx - 60, cy + 10], [cx - 64, cy - 40], [cx - 40, cy - 62], [cx + 40, cy - 62], [cx + 64, cy - 40], [cx + 60, cy + 10]], OT.fur, OT.furL, OT.furD, null);
  for (const [a, b] of [[-30, -54], [-6, -58], [20, -54]]) T.line(g, [[cx + a, cy + b], [cx + a + 6, cy + b + 10]], 3, OT.furD);
  T.poly(g, bevPts(cx - 44 + (side ? 22 : 0), cy - 30, side ? 70 : 88, 44, 12)); T.ink(g, OT.face, 0);
  const ex = side ? [cx + 26] : [cx - 22, cx + 22];
  ex.forEach((e, i) => eye(g, e, cy - 26, 20, 22, side ? 0.6 : 0, mood, i ? 1 : -1));
  const nx = side ? cx + 58 : cx; box(g, nx - 12, cy - 8, 24, 16, OT.nose, 4); fill(g, nx - 6, cy - 6, 6, 4, '#8a6a5a');
  T.line(g, [[nx - 8, cy + 14], [nx, cy + 18], [nx + 8, cy + 14]], 4, INK); box(g, nx - 7, cy + 16, 14, 10, '#ffffff', 3);
  for (const sx of side ? [1] : [-1, 1]) for (const d of [-4, 6]) T.line(g, [[nx + sx * 16, cy + d], [nx + sx * 54, cy + d - 6 + (d > 0 ? 10 : 0)]], 3, INK);
  // sunglasses up on the forehead
  T.line(g, [[cx - 54, cy - 46], [cx + 54, cy - 46]], 5, INK);
  for (const gx of side ? [cx + 24] : [cx - 26, cx + 26]) { box(g, gx - 20, cy - 60, 40, 24, OT.glass, 4); fill(g, gx - 14, cy - 56, 12, 5, '#8ab4ff'); }
}
export function otterFront(g, o) {
  const { x, y, s = 1, t = 0, toss = 0 } = o, bob = Math.sin(t * 3) * 5;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  // back half of the ring, otter, front half of the ring
  g.save(); g.beginPath(); g.rect(-200, -200, 400, 166); g.clip(); g.translate(0, -30); ottRing(g, 130, 46); g.restore();
  body(g, [[-56, -20], [-62, -110], [-40, -140], [40, -140], [62, -110], [56, -20]], OT.fur, OT.furL, OT.furD, OT.furD);
  T.poly(g, bevPts(-34, -122, 68, 92, 16)); T.ink(g, OT.face, 0); for (const k of [-100, -80, -60]) T.line(g, [[-20, k], [20, k]], 3, '#d8b890');
  otterHead(g, 0, -150, false, toss ? 1 : 0.2, t);
  // arms: one holds the ball high when it throws
  if (toss) { T.line(g, [[50, -120], [96, -200]], 26, INK); T.line(g, [[50, -120], [96, -198]], 18, OT.fur); beachBall(g, 104, -232, 30, t); T.line(g, [[-50, -110], [-80, -80]], 26, INK); T.line(g, [[-50, -110], [-80, -82]], 18, OT.fur); }
  else { for (const sx of [-1, 1]) { T.line(g, [[sx * 50, -110], [sx * 30, -62]], 26, INK); T.line(g, [[sx * 50, -110], [sx * 30, -64]], 18, OT.fur); } beachBall(g, 0, -60, 26, 0.3); }
  g.save(); g.beginPath(); g.rect(-200, -34, 400, 200); g.clip(); g.translate(0, -30); ottRing(g, 130, 46); g.restore();
  for (const sx of [-1, 1]) drop(g, sx * 150, -4 + Math.sin(t * 4 + sx) * 5, 1.2);
  g.restore();
}
export function otterSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, toss = 0 } = o, bob = Math.sin(t * 3) * 5;
  g.save(); g.translate(x, y + bob); g.scale(s * facing, s);
  g.save(); g.beginPath(); g.rect(-200, -200, 400, 172); g.clip(); g.translate(0, -24); ottRing(g, 140, 26); g.restore();
  // tail out behind, over the ring
  T.poly(g, [[-60, -60], [-150, -40], [-176, -24], [-150, -16], [-60, -36]]); T.ink(g, OT.furD, 5); for (const a of [-140, -110, -80]) fill(g, a, -42, 6, 14, OT.furDD);
  body(g, [[-60, -24], [-70, -110], [-40, -140], [40, -136], [56, -100], [50, -24]], OT.fur, OT.furL, OT.furD, OT.furD);
  T.poly(g, bevPts(6, -118, 44, 90, 12)); T.ink(g, OT.face, 0);
  for (const [a, b] of [[-46, -100], [-30, -80], [-50, -60]]) T.line(g, [[a, b], [a + 8, b + 12]], 3, OT.furDD);
  otterHead(g, 10, -150, true, toss ? 1 : 0.2, t);
  if (toss) { T.line(g, [[-10, -120], [-30, -210]], 26, INK); T.line(g, [[-10, -120], [-30, -208]], 18, OT.fur); beachBall(g, -34, -240, 30, t); }
  else { T.line(g, [[30, -110], [70, -70]], 26, INK); T.line(g, [[30, -110], [68, -72]], 18, OT.fur); beachBall(g, 84, -70, 24, 0.3); }
  g.save(); g.beginPath(); g.rect(-200, -28, 400, 200); g.clip(); g.translate(0, -24); ottRing(g, 140, 26); g.restore();
  for (const a of [-150, 150]) drop(g, a, -2 + Math.sin(t * 4 + a) * 5, 1.2);
  g.restore();
}

// ===== Pelican lifeguard: flies over, its beak pouch full of water; drops it on you =====
const PE = { b: '#f4f2ec', bD: '#cfc8b8', bDD: '#a8a090', wing: '#e8e4da', tip: '#5a5e6a', beak: '#ffb43a', beakD: '#d08420', pouch: '#ffcf7a', water: '#5ac8f0', cap: '#ff4a4a', capD: '#c02a2a', leg: '#ff9a3a' };
function wing(g, x, y, a, len, s = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  T.poly(g, [[0, -18], [len * 0.6, -26], [len, -14], [len * 1.04, 6], [len * 0.6, 16], [0, 18]]); T.ink(g, PE.wing, 6);
  for (let i = 0; i < 5; i++) { const fx = len * (0.5 + i * 0.12); T.poly(g, [[fx, -12], [fx + 26, -10], [fx + 30, 22 + i * 3], [fx + 6, 20]]); T.ink(g, i > 2 ? PE.tip : PE.bD, 4); }
  for (let i = 0; i < 3; i++) T.line(g, [[20 + i * 40, -6], [40 + i * 40, 8]], 3, PE.bDD);
  g.restore();
}
function lifeguardCap(g, cx, cy, w, side) {
  T.poly(g, [[cx - w / 2, cy], [cx - w / 2 + 8, cy - 34], [cx + w / 2 - 8, cy - 34], [cx + w / 2, cy]]); T.ink(g, PE.cap, 5);
  fill(g, cx - w / 2 + 4, cy - 10, w - 8, 6, PE.capD);
  box(g, cx - 10, cy - 30, 20, 20, '#ffffff', 3); fill(g, cx - 3, cy - 28, 6, 16, PE.cap); fill(g, cx - 8, cy - 23, 16, 6, PE.cap);
  if (side) { T.poly(g, [[cx + w / 2 - 6, cy - 4], [cx + w / 2 + 40, cy + 2], [cx + w / 2 + 36, cy + 10], [cx + w / 2 - 6, cy + 6]]); T.ink(g, PE.capD, 4); }
}
export function pelicanSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, drop: dropping = 0 } = o, flap = Math.sin(t * 8) * 0.5;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  wing(g, -30, -30, -2.5 - flap, 150, 0.95);
  // legs tucked back
  for (const d of [0, 14]) { T.line(g, [[-50, 10], [-96 - d, 26]], 8, INK); T.line(g, [[-50, 10], [-94 - d, 26]], 4, PE.leg); }
  T.poly(g, [[-110, 18], [-90, 26], [-110, 36]]); T.ink(g, PE.leg, 3);
  body(g, [[-90, 10], [-120, -14], [-100, -46], [20, -60], [70, -40], [70, 10], [20, 26]], PE.b, '#ffffff', PE.bD, null);
  for (let i = 0; i < 4; i++) T.line(g, [[-80 + i * 26, -20], [-70 + i * 26, -4]], 3, PE.bDD);
  T.poly(g, [[-120, -14], [-160, -30], [-150, -6], [-160, 10], [-110, 6]]); T.ink(g, PE.bD, 5);
  // neck and head with the cap, whistle on a cord
  body(g, [[30, -40], [40, -120], [70, -150], [110, -146], [116, -108], [80, -90], [70, -30]], PE.b, '#ffffff', PE.bD, null);
  lifeguardCap(g, 88, -142, 70, true);
  eye(g, 96, -118, 22, 22, 0.6, 1);
  T.line(g, [[60, -96], [70, -60], [86, -54]], 3, PE.capD); box(g, 80, -60, 24, 14, '#ffd23f', 3);
  // the beak with a full water pouch underneath
  const open = dropping ? 0.35 : 0;
  g.save(); g.translate(112, -116);
  T.poly(g, [[0, -8], [140, 4], [150, 12], [0, 8]]); T.ink(g, PE.beak, 5); fill(g, 8, -4, 120, 4, '#ffd88a'); fill(g, 136, 4, 12, 8, PE.beakD);
  g.rotate(open);
  T.poly(g, [[0, 8], [146, 14], [120, 30], [70, 70], [20, 60]]); T.ink(g, PE.pouch, 5);
  g.save(); T.poly(g, [[0, 8], [146, 14], [120, 30], [70, 70], [20, 60]]); g.clip(); fill(g, 0, dropping ? 54 : 26, 160, 60, PE.water); fill(g, 0, dropping ? 54 : 26, 160, 5, '#b4ecff'); g.restore();
  T.poly(g, [[0, 8], [146, 14], [120, 30], [70, 70], [20, 60]]); T.ink(g, null, 5);
  g.restore();
  wing(g, -10, -40, -2.0 + flap, 160, 1);
  if (dropping && o.fx !== false) for (let i = 0; i < 7; i++) { const k = (t * 1.5 + i / 7) % 1; drop(g, 170 + Math.sin(i * 2) * 20, -60 + k * 260, 1.6, i % 2 ? '#8ae8f8' : '#e8fbff'); }
  g.restore();
}
export function pelicanFront(g, o) {
  const { x, y, s = 1, t = 0, drop: dropping = 0 } = o, flap = Math.sin(t * 8) * 0.35;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) { g.save(); g.scale(sx, 1); wing(g, 50, -40, -0.25 - flap, 150, 1); g.restore(); }
  body(g, bevPts(-62, -100, 124, 120, 26), PE.b, '#ffffff', PE.bD, null);
  for (let i = 0; i < 3; i++) T.line(g, [[-30 + i * 30, -30], [-24 + i * 30, -10]], 3, PE.bDD);
  for (const sx of [-1, 1]) { T.line(g, [[sx * 24, 18], [sx * 30, 50]], 8, INK); T.line(g, [[sx * 24, 18], [sx * 30, 48]], 4, PE.leg); T.poly(g, [[sx * 30 - 14, 50], [sx * 30 + 14, 50], [sx * 30, 60]]); T.ink(g, PE.leg, 3); }
  // head, cap, two eyes, the beak pointing down at you with the pouch
  body(g, bevPts(-46, -190, 92, 92, 20), PE.b, '#ffffff', PE.bD, null);
  lifeguardCap(g, 0, -176, 100, false);
  for (const sx of [-1, 1]) eye(g, sx * 22, -140, 22, 22, 0, 1, sx);
  T.poly(g, [[-20, -120], [20, -120], [12, -30], [-12, -30]]); T.ink(g, PE.beak, 5); fill(g, -14, -116, 8, 70, '#ffd88a');
  const ph = dropping ? 30 : 0;
  T.poly(g, bevPts(-30, -76 + ph * 0.3, 60, 54 + ph * 0.4, 16)); T.ink(g, PE.pouch, 5);
  g.save(); T.poly(g, bevPts(-30, -76 + ph * 0.3, 60, 54 + ph * 0.4, 16)); g.clip(); fill(g, -30, -56 + ph, 60, 60, PE.water); fill(g, -30, -56 + ph, 60, 5, '#b4ecff'); g.restore();
  T.poly(g, bevPts(-30, -76 + ph * 0.3, 60, 54 + ph * 0.4, 16)); T.ink(g, null, 5);
  T.line(g, [[-40, -104], [-52, -70]], 3, PE.capD); box(g, -64, -72, 24, 14, '#ffd23f', 3);
  if (dropping) for (let i = 0; i < 7; i++) { const k = (t * 1.5 + i / 7) % 1; drop(g, Math.sin(i * 2) * 30, 20 + k * 220, 1.6, i % 2 ? '#8ae8f8' : '#e8fbff'); }
  g.restore();
}

// ---------- boss: the Shark Bully ----------
// a big blue shark (a character, not a toy) with goggles on the forehead and a striped swim ring round her waist;
// the red plug of the ring is the weak point: open it three times and the ring goes flat, she sinks.
const SH = { b: '#4a7ec8', bL: '#7aaaf0', bD: '#30589a', bDD: '#203e72', belly: '#f2f6fa', bellyD: '#c8d4e0', gum: '#e86a7a', ring: '#ffd23f', ringS: '#ff5a5a', ringD: '#d0a020', goggle: '#5ad8ff', strap: '#2a2a3a' };
function sharkRing(g, w, h, deflate, lw = 7) {
  const hh = h * (1 - deflate * 0.45);
  oct(g, 0, 0, w, SH.ring, lw, hh);
  g.save(); oct(g, 0, 0, w, null, 0, hh); g.clip(); for (let i = -4; i <= 4; i++) if (i % 2 === 0) fill(g, i * w * 0.22 - w * 0.1, -hh, w * 0.2, hh * 2, SH.ringS); fill(g, -w, hh * 0.3, w * 2, hh, 'rgba(160,90,0,.25)');
  if (deflate) for (let i = -3; i <= 3; i++) T.line(g, [[i * w * 0.25, -hh], [i * w * 0.25 + 12, hh]], 4, 'rgba(120,60,0,.4)');
  g.restore(); oct(g, 0, 0, w, null, lw, hh); shine(g, -w * 0.6, -hh * 0.6, w * 0.35, 9);
}
function sharkPlug(g, x, y, open, t) {
  box(g, x - 22, y - 16, 44, 30, '#ff5a5a', 5); fill(g, x - 16, y - 12, 32, 6, '#ff9a9a');
  if (open) { box(g, x + 10, y - 50, 26, 22, '#c83a3a', 5); for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; g.save(); g.globalAlpha = 1 - k; T.line(g, [[x - 4 + k * 20, y - 24 - k * 80], [x + 8 + k * 30, y - 50 - k * 100]], 8, '#ffffff'); g.restore(); } }
  else box(g, x - 13, y - 36, 26, 22, '#c83a3a', 5);
}
function teeth(g, x0, x1, y, h, down = 1) { for (let x = x0; x < x1 - 4; x += 24) { T.poly(g, [[x, y], [x + 12, y + h * down], [x + 24, y]]); T.ink(g, '#ffffff', 4); } }
function jawTeeth(g, ax, ay, bx, by, h) {
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 24)), dx = (bx - ax) / n, dy = (by - ay) / n;
  for (let i = 0; i < n; i++) { const x = ax + dx * i, y = ay + dy * i; T.poly(g, [[x, y], [x + dx / 2, y + dy / 2 + h], [x + dx, y + dy]]); T.ink(g, '#ffffff', 4); }
}
export function sharkSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, mouth = 0, deflate = 0, slap = 0 } = o, bob = Math.sin(t * 2.4) * 6;
  g.save(); g.translate(x, y + bob + deflate * 40); g.scale(s * facing, s);
  // tail: up out of the water when she slaps
  g.save(); g.translate(-300, -150); g.rotate(slap ? -0.7 : Math.sin(t * 2) * 0.08);
  T.poly(g, [[10, -30], [-90, -170], [-60, -40], [-110, 70], [10, 30]]); T.ink(g, SH.b, 6); fill(g, -80, -140, 24, 60, SH.bL); fill(g, -60, 20, 30, 20, SH.bD);
  g.restore();
  const BODY = [[-310, -110], [-300, -200], [-160, -270], [80, -290], [250, -240], [340, -170], [350, -110], [250, -50], [-160, -40]];
  body(g, BODY, SH.b, SH.bL, SH.bD, SH.bD, 7);
  g.save(); T.poly(g, BODY); g.clip(); T.poly(g, [[-320, -120], [360, -140], [360, 0], [-320, 0]]); T.ink(g, SH.belly, 0); fill(g, -320, -70, 700, 20, SH.bellyD); g.restore(); T.poly(g, BODY); T.ink(g, null, 7);
  // skin: freckles on the snout, two old scratches, gills
  for (const [a, b] of [[280, -200], [300, -186], [266, -184], [310, -206]]) fill(g, a, b, 6, 6, SH.bDD);
  T.line(g, [[-40, -250], [-10, -210]], 5, SH.bL); T.line(g, [[-20, -250], [10, -214]], 5, SH.bL);
  for (const a of [150, 176, 202]) T.line(g, [[a, -210], [a - 12, -150]], 7, SH.bDD);
  // dorsal fin with a bite mark
  T.poly(g, [[-80, -272], [0, -420], [40, -416], [30, -380], [46, -366], [60, -284]]); T.ink(g, SH.b, 7); fill(g, -10, -400, 30, 14, SH.bL);
  // pectoral fin like an arm
  T.poly(g, [[60, -110], [180, -40], [150, 10], [40, -60]]); T.ink(g, SH.b, 6); fill(g, 70, -96, 60, 12, SH.bL);
  // the mouth: wide grin full of teeth, opens to spit
  const m = mouth ? 70 : 20;
  const JAW = [[190, -110], [350, -130], [356, -110 + m * 0.3], [200, -100 + m]];
  T.poly(g, JAW); T.ink(g, SH.gum, 6);
  // teeth follow the slanted jaw edges and stay inside the gum
  g.save(); T.poly(g, JAW); g.clip();
  if (mouth) { T.poly(g, [[214, -104], [336, -118], [340, -112 + m * 0.3], [218, -102 + m - 16]]); T.ink(g, '#7a2a3a', 0); }
  jawTeeth(g, 192, -108, 352, -128, 20); if (mouth) jawTeeth(g, 202, -102 + m, 354, -112 + m * 0.3, -18);
  g.restore(); T.poly(g, JAW); T.ink(g, null, 6);
  // eye with a sly brow, goggles pushed up on the forehead
  eye(g, 250, -196, 46, 42, 0.7, 1);
  T.line(g, [[60, -260], [300, -260]], 12, INK); T.line(g, [[60, -260], [300, -260]], 6, SH.strap);
  box(g, 200, -290, 60, 40, SH.goggle, 6); fill(g, 208, -284, 20, 8, '#e8fbff'); box(g, 260, -286, 30, 34, SH.goggle, 6);
  // the swim ring round her middle, with the plug on top
  g.save(); g.translate(-40, -150); sharkRing(g, 64, 150, deflate); g.restore();
  sharkPlug(g, -40, -300 + deflate * 70, deflate, t);
  g.restore();
}
export function sharkFront(g, o) {
  const { x, y, s = 1, t = 0, mouth = 0, deflate = 0 } = o, bob = Math.sin(t * 2.4) * 6;
  g.save(); g.translate(x, y + bob + deflate * 40); g.scale(s, s);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 140, -170], [sx * 260, -110], [sx * 230, -70], [sx * 130, -110]]); T.ink(g, SH.b, 6); fill(g, sx * 150 - (sx < 0 ? 60 : 0), -160, 60, 10, SH.bL); }
  const B = [[-150, -20], [-180, -200], [-140, -360], [-60, -420], [60, -420], [140, -360], [180, -200], [150, -20]];
  body(g, B, SH.b, SH.bL, SH.bD, SH.bD, 7);
  T.poly(g, [[-100, -20], [-120, -200], [-80, -270], [80, -270], [120, -200], [100, -20]]); T.ink(g, SH.belly, 5); fill(g, -110, -60, 220, 16, SH.bellyD);
  T.poly(g, [[-30, -410], [-8, -520], [22, -516], [40, -410]]); T.ink(g, SH.b, 7);
  for (const sx of [-1, 1]) for (const d of [0, 22, 44]) T.line(g, [[sx * (150 - d * 0.2), -300 + d], [sx * (128 - d * 0.2), -270 + d]], 6, SH.bDD);
  // face: goggles on the forehead, sly eyes, the grin
  T.line(g, [[-170, -370], [170, -370]], 12, INK); T.line(g, [[-170, -370], [170, -370]], 6, SH.strap);
  for (const sx of [-1, 1]) { box(g, sx * 60 - 40, -400, 80, 50, SH.goggle, 6); fill(g, sx * 60 - 32, -394, 26, 9, '#e8fbff'); eye(g, sx * 70, -310, 50, 46, 0, 1, sx); }
  box(g, -12, -390, 24, 20, SH.strap, 4);
  const m = mouth ? 90 : 34;
  box(g, -110, -250, 220, m, SH.gum, 6); if (mouth) fill(g, -96, -230, 192, m - 36, '#7a2a3a');
  teeth(g, -108, 110, -250, 22, 1); if (mouth) teeth(g, -96, 100, -250 + m, -20, 1);
  for (const [a, b] of [[-130, -270], [-118, -284], [124, -276]]) fill(g, a, b, 6, 6, SH.bDD);
  // the ring at the waist and its plug
  g.save(); g.translate(0, -120); sharkRing(g, 230, 70, deflate); g.restore();
  sharkPlug(g, 150, -190 + deflate * 30, deflate, t);
  g.restore();
}

// a ball of water the shark spits: it flies in an arc and breaks into a puddle
export function waterBall(g, x, y, r = 30, t = 0) { oct(g, x, y, r, '#5ac8f0', 5); fill(g, x - r * 0.6, y + r * 0.1, r * 1.2, r * 0.5, '#2a9ad0'); fill(g, x - r * 0.5, y - r * 0.6, r * 0.4, r * 0.25, '#ffffff'); for (let i = 0; i < 3; i++) drop(g, x - r - 10 - i * 18, y + Math.sin(t * 9 + i) * 8, 1); }
