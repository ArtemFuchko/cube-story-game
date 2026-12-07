// World 15 «Зачарований ліс»: background layers, tiles, foes, potions, swap stones and the boss Dragon-Wizard.
// Same build as junglelevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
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
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
const shadow = (g, w) => { g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-w / 2, -6, w, 12); };
function blockEye(g, x, y, w, h, iris, look = 0, angry = 0) {
  box(g, x, y, w, h, '#ffffff', 5);
  const iw = w * 0.5, ih = h * 0.74, ix = x + (w - iw) / 2 + look * w * 0.16, iy = y + h * 0.13;
  fill(g, ix, iy, iw, ih, angry ? '#ff4a3a' : iris); fill(g, ix + iw * 0.25, iy + ih * 0.2, iw * 0.5, ih * 0.6, INK); fill(g, ix + 2, iy + 2, iw * 0.3, iw * 0.3, '#ffffff');
}
// angry brow: a slanted block over the eye, inner end low
const brow = (g, x0, x1, y, drop, col = INK) => { T.poly(g, [[x0, y], [x1, y + drop], [x1, y + drop + 12], [x0, y + 12]]); T.ink(g, col, 0); };

// ---------- texture helpers ----------
// wood fibres: thin wavy vertical strokes clipped to a shape
function grain(g, pts, x0, y0, w, h, col, seed = 1, step = 22) {
  const r = rnd(seed); g.save(); T.poly(g, pts); g.clip();
  for (let x = x0 + 8; x < x0 + w; x += step + r() * 10) { const a = (r() - 0.5) * 10; T.line(g, [[x, y0], [x + a, y0 + h * 0.3], [x - a, y0 + h * 0.6], [x + a * 0.5, y0 + h]], 3, col); }
  for (let i = 0; i < 2; i++) { const kx = x0 + w * (0.25 + r() * 0.5), ky = y0 + h * (0.2 + r() * 0.6); oct(g, kx, ky, 10, col, 3, 14); fill(g, kx - 3, ky - 4, 6, 8, alpha('#000000', 0.25)); }
  g.restore();
}
// scales: rows of small offset diamonds, dark under-edge and light top-edge
function scales(g, pts, x0, y0, w, h, dark, light, sz = 22) {
  g.save(); T.poly(g, pts); g.clip();
  for (let r = 0, y = y0; y < y0 + h; y += sz * 0.8, r++) for (let x = x0 + (r % 2 ? sz / 2 : 0); x < x0 + w; x += sz) {
    T.poly(g, [[x, y + sz * 0.5], [x + sz / 2, y + sz], [x + sz, y + sz * 0.5]], false); g.lineWidth = 3; g.strokeStyle = dark; g.stroke();
    fill(g, x + sz * 0.4, y + sz * 0.38, sz * 0.2, 3, light);
  }
  g.restore();
}
// stitched seam: short dashes along a polyline
function stitch(g, pts, col = '#ffd23f', w = 3) { g.save(); g.setLineDash([10, 8]); T.poly(g, pts, false); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'butt'; g.stroke(); g.restore(); }
const shine = (g, x, y, k = 1) => { fill(g, x, y, 8 * k, 8 * k, '#ffffff'); fill(g, x + 10 * k, y + 10 * k, 4 * k, 4 * k, '#ffffff'); };
const vein = (g, x0, y0, x1, y1, col) => { T.line(g, [[x0, y0], [x1, y1]], 3, col); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; T.line(g, [[mx, my], [mx - 10, my - 8]], 2, col); T.line(g, [[mx, my], [mx + 10, my - 8]], 2, col); };

// ---------- palette ----------
export const C = {
  moss: '#4fb04a', mossL: '#8ade5c', mossD: '#2f7a36', soil: '#5a3e2e', soilD: '#3e2a20', soilL: '#7a5640',
  bark: '#6e4a32', barkD: '#4e3222', barkL: '#8e6644', root: '#7a5236', rootD: '#553620', rootL: '#9a7048',
  stone: '#7e8494', stoneD: '#5a6072', stoneL: '#a4aab8', rune: '#b48cff', runeL: '#e4d4ff', runeD: '#7a52d8',
  cap: '#e04a5a', capD: '#a8303e', capL: '#ff8a8a', dot: '#fff4e0', stem: '#efe2c8', stemD: '#c8b896',
  leaf: '#3e9a54', leafL: '#6cc86a', leafD: '#2a6e3e', fly: '#fff07a', flyG: '#ffe24a' };

// ---------- background layers ----------
// a cool violet haze over the whole backdrop keeps the moss tiles the brightest, most contrasted thing on screen
export function dimBg(g, col = 'rgba(40,34,70,.32)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
export function forestSky(g, t) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#5a6aa8', '#7a8cc0', '#a8b4cc', '#c8d4c4']); g.fillRect(0, 0, 1920, 1080);
  T.sunGlow(g, 1780, 150, 260, '#f4ecff', 0.55); oct(g, 1780, 150, 60, '#f6f0ff', 0); oct(g, 1760, 132, 15, '#dcd4f0', 0); oct(g, 1802, 172, 10, '#dcd4f0', 0);
  for (let i = 0; i < 26; i++) { const r = rnd(i * 7 + 3), x = r() * 1920, y = r() * 300, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); T.star4(g, x, y, 5 + tw * 5, 'rgba(255,255,240,.8)'); }
}
// stepped spruce: three widening blocks, so it reads as cube-built
function spruce(g, x, base, h, col, colL, lw = 0) {
  const w = h * 0.42;
  for (let k = 0; k < 4; k++) { const ww = w * (0.35 + k * 0.22), yy = base - h + k * h * 0.2; shaded(g, bevPts(x - ww / 2, yy, ww, h * 0.24, ww * 0.12), col, [[x - ww / 2, yy, ww, h * 0.05, colL]], lw); }
  fill(g, x - w * 0.07, base - h * 0.2, w * 0.14, h * 0.2, col);
}
// far: wizard tower on a hill with a lit window, two hazy rows of spruces, and a fog band that drifts
export function forestFar(g, t, base = 760) {
  const tx = 420;
  T.poly(g, [[tx - 380, base], [tx - 160, base - 230], [tx + 160, base - 230], [tx + 380, base]]); T.ink(g, '#6a74a0', 0);
  shaded(g, [[tx - 46, base - 230], [tx - 46, base - 520], [tx + 46, base - 520], [tx + 46, base - 230]], '#5e6690', [[tx - 46, base - 520, 22, 300, '#545a82']], 0);
  T.poly(g, [[tx - 70, base - 520], [tx, base - 650], [tx + 70, base - 520]]); T.ink(g, '#4e5482', 0);
  for (const [a, b] of [[0, -470], [0, -370]]) { fill(g, tx - 12 + a, base + b, 24, 34, '#ffe08a'); glow(g, tx, base + b + 17, 60, '#ffd060', 0.35 + 0.15 * Math.sin(t * 2 + b)); }
  for (let i = 0; i < 5; i++) { const k = (t * 0.2 + i / 5) % 1; g.save(); g.globalAlpha = 0.5 * (1 - k); T.star4(g, tx + Math.sin(k * 6 + i) * 30, base - 660 - k * 160, 8, '#e4d4ff'); g.restore(); }
  const rows = [[base - 120, '#7480a8', '#8a96bc', 11, 300], [base - 40, '#5e7490', '#7088a4', 23, 380]];
  for (const [y, c, l, seed, hh] of rows) { const r = rnd(seed); for (let x = -60; x < 2000; x += 70 + r() * 60) spruce(g, x, y + 60, hh * (0.7 + r() * 0.4), c, l); fill(g, 0, y + 50, 1920, 400, c); }
  // drifting fog band: two soft strips that slide in opposite directions
  for (const [y, sp, a] of [[base - 80, 18, 0.22], [base + 10, -12, 0.18]]) { g.save(); g.globalAlpha = a; for (let x = -400; x < 2300; x += 380) { const xx = x + ((t * sp) % 380); bev(g, xx, y, 300, 46, 18, '#e8ecf8', 0); } g.restore(); }
}
// big old oak: trunk with bark bands, a hollow that glows, roots, a crown of leaf blocks
function crown(g, cx, cy, w, h, col, colL, colD, seed, lw = 5) {
  const r = rnd(seed), n = 9 + Math.floor(r() * 4), parts = [];
  for (let i = 0; i < n; i++) { const pw = w * (0.24 + r() * 0.16), ph = h * (0.3 + r() * 0.16), k = i / (n - 1), ax = cx - w / 2 + k * (w - pw), lift = Math.sin(k * Math.PI) * h * 0.35; parts.push([ax + (r() - 0.5) * pw * 0.4, cy + h / 2 - ph - lift - r() * h * 0.25, pw, ph]); }
  parts.sort((a, b) => a[1] - b[1]);
  for (const [x, y, pw, ph] of parts) shaded(g, bevPts(x, y, pw, ph, Math.min(pw, ph) * 0.22), col, [[x, y, pw, ph * 0.2, colL], [x, y + ph * 0.74, pw, ph * 0.26, colD]], lw);
}
function oak(g, x, groundY, w, top, seed, t) {
  shaded(g, [[x - 50, groundY], [x, groundY - 100], [x, top], [x + w, top], [x + w, groundY - 100], [x + w + 50, groundY]], '#5e4a52',
    [[x - 50, top, 38, groundY - top, '#4a3a44'], [x + w - 18, top, 22, groundY - top, '#76606a']], 5);
  for (let y = top + 60; y < groundY - 60; y += 80) { fill(g, x + 12, y, w * 0.4, 6, '#4a3a44'); fill(g, x + w * 0.5, y + 36, w * 0.35, 6, '#4a3a44'); }
  // hollow with two glowing eyes that blink: the forest is alive
  const hy = top + (groundY - top) * 0.45; oct(g, x + w / 2, hy, w * 0.22, '#2a2030', 4, w * 0.3);
  const bl = Math.sin(t * 1.3 + seed) > 0.93 ? 0.2 : 1; for (const sx of [-1, 1]) { fill(g, x + w / 2 + sx * 12 - 5, hy - 6, 10, 12 * bl, '#ffe07a'); } glow(g, x + w / 2, hy, 50, '#ffd060', 0.2);
  crown(g, x + w / 2, top - 20, w * 4, 220, '#4a7a66', '#5e9278', '#3a6254', seed, 0);
}
// glowing mushroom for the background: a cap that pulses softly
function bgShroom(g, x, y, s, col, t, ph) {
  const p = 0.5 + 0.5 * Math.sin(t * 2 + ph);
  glow(g, x, y - 70 * s, 110 * s, col, 0.18 + 0.12 * p);
  box(g, x - 10 * s, y - 70 * s, 20 * s, 70 * s, '#cfc4b0', 3);
  shaded(g, [[x - 60 * s, y - 64 * s], [x - 44 * s, y - 100 * s], [x + 44 * s, y - 100 * s], [x + 60 * s, y - 64 * s]], col, [[x - 60 * s, y - 100 * s, 120 * s, 10 * s, alpha('#ffffff', 0.35)]], 3);
  for (const [a, b] of [[-28, -84], [6, -90], [32, -78]]) fill(g, x + a * s, y + b * s, 9 * s, 9 * s, 'rgba(255,255,255,.8)');
}
function fern(g, x, y, s, col, colL, flip = 1) {
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  for (const [a, L] of [[-1.1, 140], [-0.55, 180], [0, 160], [0.55, 175], [1.1, 130]]) {
    g.save(); g.rotate(a);
    T.poly(g, [[-8, 0], [8, 0], [8, -L * 0.3], [24, -L * 0.36], [8, -L * 0.5], [20, -L * 0.62], [6, -L * 0.74], [10, -L * 0.88], [0, -L], [-10, -L * 0.88], [-6, -L * 0.74], [-20, -L * 0.62], [-8, -L * 0.5], [-24, -L * 0.36], [-8, -L * 0.3]]);
    T.ink(g, col, 3); fill(g, -3, -L * 0.9, 6, L * 0.9, colL); g.restore();
  }
  g.restore();
}
// floating rune stones above the clearing: they bob, a hint that magic lives here
function floatRune(g, x, y, t, ph) {
  const b = Math.sin(t * 1.6 + ph) * 10; shaded(g, bevPts(x - 26, y - 26 + b, 52, 52, 10), '#6a7088', [[x - 26, y - 26 + b, 52, 8, '#8a90a8']], 3);
  runeGlyph(g, x, y + b, '#c8b0ff', 12); glow(g, x, y + b, 46, '#b48cff', 0.25);
}
// fireflies drift on slow loops; falling leaves spin down
export function fireflies(g, t, n = 24, seed = 5, area = [0, 120, 1920, 640]) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { const x0 = area[0] + r() * area[2], y0 = area[1] + r() * area[3], ph = r() * 6, x = x0 + Math.sin(t * 0.9 + ph) * 40, y = y0 + Math.cos(t * 0.7 + ph * 1.3) * 26, a = 0.5 + 0.5 * Math.sin(t * 4 + ph * 3);
    glow(g, x, y, 22, C.flyG, 0.55 * a); fill(g, x - 3, y - 3, 6, 6, '#fffbd0'); }
}
export function fallingLeaves(g, t, n = 10, seed = 9) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { const x0 = r() * 1920, sp = 40 + r() * 40, ph = r(), k = (t * sp / 900 + ph) % 1, x = x0 + Math.sin(k * 12 + i) * 50, y = -40 + k * 900;
    g.save(); g.translate(x, y); g.rotate(Math.sin(k * 10 + i) * 1.2); T.poly(g, [[-12, 0], [0, -8], [12, 0], [0, 8]]); T.ink(g, i % 3 ? '#9ab85a' : '#d8a040', 3); g.restore(); }
}
export function forestMid(g, t, groundY) {
  oak(g, 40, groundY, 130, 210, 31, t); oak(g, 1240, groundY, 150, 180, 47, t); oak(g, 720, groundY, 100, 300, 53, t);
  const r = rnd(61);
  for (const [x, s, c, ph] of [[420, 1.1, '#c060ff', 0], [560, 0.7, '#ff70b0', 1], [1050, 1.3, '#60d0ff', 2], [1580, 0.9, '#c060ff', 3], [1760, 1.2, '#ff70b0', 4]]) bgShroom(g, x, groundY + 4, s, c, t, ph);
  for (let x = -60; x < 1980; x += 230 + r() * 140) fern(g, x, groundY + 10, 0.5 + r() * 0.3, r() < 0.5 ? '#3a6e4e' : '#447a56', '#5e9a6a', r() < 0.5 ? 1 : -1);
  floatRune(g, 980, 300, t, 0); floatRune(g, 1700, 380, t, 2);
  dimBg(g);
  // movement over the haze: fireflies and leaves stay bright enough to notice, small enough not to look like targets
  fireflies(g, t, 22, 5); fallingLeaves(g, t, 8, 9);
}

// ---------- tiles (96 px at scale 1) ----------
// rune: a diamond with a dot and four short rays, no letter-like strokes
function runeGlyph(g, cx, cy, col, sz = 18) {
  T.poly(g, [[cx, cy - sz], [cx + sz * 0.8, cy], [cx, cy + sz], [cx - sz * 0.8, cy]]); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  fill(g, cx - 4, cy - 4, 8, 8, col);
  for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) T.line(g, [[cx + a * sz * 1.15, cy + b * sz * 1.15], [cx + a * sz * 1.45, cy + b * sz * 1.45]], 4, col);
}
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const soil = () => { box(g, 0, 0, S, S, C.soil, lw); for (const [a, b, w, h] of [[12, 34, 14, 10], [56, 48, 12, 8], [30, 72, 16, 10], [72, 80, 10, 8]]) { fill(g, a, b, w, h, C.soilL); fill(g, a, b + h, w, 4, C.soilD); } T.line(g, [[58, 22], [68, 36], [80, 38]], 4, C.soilD); };
  const stone = () => { box(g, 0, 0, S, S, C.stone, lw); fill(g, 3, 3, S - 6, 8, C.stoneL); fill(g, 3, 3, 8, S - 6, C.stoneD); fill(g, 3, S - 12, S - 6, 9, C.stoneD); };
  if (kind === 'mossTop') {
    soil(); box(g, 0, 0, S, 26, C.moss, lw); fill(g, 3, 3, S - 6, 6, C.mossL);
    for (const [a, h] of [[2, 14], [24, 20], [50, 10], [72, 18]]) { T.poly(g, [[a, 24], [a + 20, 24], [a + 16, 24 + h], [a + 4, 24 + h]]); T.ink(g, C.moss, 4); }
    for (const [a, c] of [[16, '#fff4e0'], [62, '#c8a0ff']]) { for (const [p, q] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) fill(g, a + p - 4, -6 + q - 4, 8, 8, c); fill(g, a - 3, -9, 6, 6, '#ffd23f'); }
  } else if (kind === 'soil') soil();
  else if (kind === 'root') {
    // thick root beam: the low ceiling the small hero runs under. Bark bands and a few hair roots hanging down
    shaded(g, [[0, 8], [S, 4], [S, 60], [0, 64]], C.root, [[0, 4, S, 10, C.rootL], [0, 50, S, 14, C.rootD]], lw);
    T.line(g, [[14, 26], [40, 22]], 4, C.rootD); T.line(g, [[56, 38], [84, 34]], 4, C.rootD);
    for (const [a, L] of [[18, 26], [50, 36], [80, 22]]) T.line(g, [[a, 62], [a + 4, 62 + L * 0.5], [a - 2, 62 + L]], 4, C.rootD);
  } else if (kind === 'crack') {
    // cracked wall: the grown-up hero smashes it. Bright crack lines so it reads as breakable
    stone(); T.line(g, [[48, 4], [40, 30], [56, 46], [34, 70], [44, 92]], 6, '#2a2232'); T.line(g, [[40, 30], [18, 40]], 5, '#2a2232'); T.line(g, [[56, 46], [80, 56]], 5, '#2a2232');
    T.line(g, [[50, 6], [42, 30], [58, 46], [36, 70]], 2, '#ffd890');
  } else if (kind === 'runeStone') {
    stone(); fill(g, 14, 14, S - 28, S - 28, C.stoneD); const p = 0.6 + 0.4 * Math.sin(t * 3); glow(g, 48, 48, 60, C.rune, 0.35 * p); runeGlyph(g, 48, 48, C.runeL);
  } else if (kind === 'stoneTop') {
    stone(); box(g, 0, 0, S, 14, C.moss, lw); fill(g, 3, 3, S - 6, 4, C.mossL); for (const [a, h] of [[10, 14], [60, 18]]) box(g, a, 12, 10, h, C.moss, 3);
    T.line(g, [[30, 40], [30, 70], [64, 70]], 4, C.stoneD);
  } else if (kind === 'mushCap') {
    // mushroom-cap ledge: half a tile, so it reads as thin and stand-on-able
    shaded(g, [[0, 12], [10, 0], [S - 10, 0], [S, 12], [S, 34], [0, 34]], C.cap, [[0, 0, S, 8, C.capL], [0, 26, S, 8, C.capD]], lw);
    for (const [a, b] of [[14, 10], [50, 6], [76, 14]]) box(g, a, b, 12, 10, C.dot, 3);
    fill(g, 0, 34, S, 8, C.stemD);
  } else if (kind === 'leafBranch') {
    shaded(g, [[0, 12], [S, 8], [S, 40], [0, 44]], C.bark, [[0, 8, S, 9, C.barkL], [0, 34, S, 10, C.barkD]], lw);
    T.line(g, [[18, 26], [44, 24]], 4, C.barkD);
    for (const [a, sd] of [[6, -1], [42, 1], [74, -1]]) { shaded(g, bevPts(a, -10, 30, 22, 6), C.leaf, [[a, -10, 30, 6, C.leafL]], 3); }
  } else if (kind === 'water') {
    box(g, 0, 0, S, S, '#3a6a9a', lw); fill(g, 3, 3, S - 6, 10, '#8ac0e8');
    const w = Math.sin(t * 3) * 6; for (const [a, c] of [[14, 34], [54, 58], [24, 78]]) fill(g, a + w, c, 26, 5, '#8ac0e8');
  }
  g.restore();
}

// ---------- walking tree: its flat crown is a moving platform; root legs step, a sleepy face smiles ----------
const WT = { bark: '#7a5236', barkD: '#553620', barkL: '#9a7048', leaf: '#4fb04a', leafL: '#8ade5c', leafD: '#2f7a36' };
// step: 0..1 walk phase; crown is the flat top the hero stands on, its top edge at y - H
export const WALK_TREE_H = 470;
// leaf blocks pressed into the slab so the crown reads as foliage, not a green sofa
function leafSlab(g, cy) {
  for (const [a, b, w, h] of [[-190, 26, 70, 40], [-110, 40, 80, 44], [-20, 24, 70, 42], [60, 44, 80, 40], [140, 26, 56, 44]]) shaded(g, bevPts(a, cy + b, w, h, 10), '#46a046', [[a, cy + b, w, 8, WT.leafL], [a, cy + b + h - 8, w, 8, WT.leafD]], 3);
  for (const [a, b] of [[-170, 10], [-60, 14], [40, 8], [130, 12]]) vein(g, a, cy + b + 20, a + 40, cy + b, WT.leafD);
  for (const [a, b] of [[-200, 4], [196, 6]]) { box(g, a, cy + b, 12, 60, '#3e8a3a', 3); fill(g, a + 2, cy + b + 10, 8, 4, WT.leafL); }
}
export function walkTreeFront(g, o) {
  const { x, y, s = 1, t = 0, step = t * 1.2 } = o, ph = step * Math.PI * 2, bob = Math.abs(Math.sin(ph)) * 10;
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 300);
  for (const sx of [-1, 1]) { const lift = Math.max(0, Math.sin(ph + (sx > 0 ? Math.PI : 0))) * 36; seg(g, [sx * 40, -150], [sx * 70, -40 - lift], 44, WT.barkD); shaded(g, bevPts(sx * 70 - 50, -46 - lift, 100, 46, 12), WT.bark, [[sx * 70 - 50, -46 - lift, 100, 10, WT.barkL]], 6); for (const k of [-30, 0, 30]) box(g, sx * 70 + k - 8, -10 - lift, 16, 14, WT.barkD, 4); }
  g.translate(0, -bob);
  const top = -WALK_TREE_H + 120;
  shaded(g, [[-80, -140], [-90, top + 60], [-70, top], [70, top], [90, top + 60], [80, -140]], WT.bark, [[-92, top, 30, 400, WT.barkD], [60, top, 22, 400, WT.barkL]], 6);
  grain(g, [[-80, -140], [-90, top + 60], [-70, top], [70, top], [90, top + 60], [80, -140]], -90, top, 180, 400, WT.barkD, 7);
  box(g, -84, top + 260, 50, 22, '#5aa83a', 4); fill(g, -80, top + 262, 40, 6, '#8ade5c'); for (const a of [-76, -56]) fill(g, a, top + 282, 8, 14, '#5aa83a');
  box(g, 70, top + 230, 10, 22, '#efe2c8', 3); shaded(g, [[56, top + 232], [62, top + 220], [92, top + 220], [98, top + 232]], C.cap, [[56, top + 220, 42, 4, C.capL]], 3); fill(g, 70, top + 224, 6, 5, C.dot);
  // sleepy friendly face: closed-eye arcs, small smile, so kids read it as a friend, not a foe
  for (const sx of [-1, 1]) { T.line(g, [[sx * 32 - 16, top + 140], [sx * 32, top + 150], [sx * 32 + 16, top + 140]], 7, INK); fill(g, sx * 40 - 14, top + 166, 28, 10, '#d87a6a'); }
  T.line(g, [[-24, top + 196], [0, top + 208], [24, top + 196]], 7, INK);
  for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) T.line(g, [[sx * 32 + k * 10, top + 150], [sx * 32 + k * 12, top + 158]], 3, INK);
  oct(g, 0, top + 176, 12, WT.barkL, 4, 9); fill(g, -4, top + 172, 5, 5, '#c8a070');
  for (const sx of [-1, 1]) { seg(g, [sx * 80, top + 160], [sx * 150, top + 110], 30, WT.bark); for (const k of [-1, 1]) shaded(g, bevPts(sx * 150 - 24 + k * 14, top + 70 + k * 10, 44, 36, 8), WT.leaf, [[sx * 150 - 30, top + 60, 80, 8, WT.leafL]], 4); }
  // flat crown platform: wide leaf slab, light top, dark bottom, a few leaf drips under it
  const cy = -WALK_TREE_H;
  shaded(g, bevPts(-210, cy, 420, 120, 20), WT.leaf, [[-210, cy, 420, 18, WT.leafL], [-210, cy + 92, 420, 28, WT.leafD], [-210, cy, 30, 120, WT.leafD]], 6);
  for (const a of [-170, -90, 10, 110, 170]) { T.poly(g, [[a - 12, cy + 118], [a + 12, cy + 118], [a + 6, cy + 140], [a - 6, cy + 140]]); T.ink(g, WT.leafD, 4); }
  leafSlab(g, cy);
  for (const [a, c] of [[-130, '#fff4e0'], [40, '#ffd23f'], [150, '#c8a0ff']]) box(g, a, cy - 10, 14, 12, c, 3);
  g.restore();
}
export function walkTreeSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, step = t * 1.2 } = o, ph = step * Math.PI * 2, bob = Math.abs(Math.sin(ph)) * 10;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 340);
  for (const [k, off] of [[0, 0], [1, Math.PI]]) { const sw = Math.sin(ph + off) * 60, lift = Math.max(0, Math.cos(ph + off)) * 30; seg(g, [k ? 20 : -20, -150], [sw, -40 - lift], 44, k ? WT.bark : WT.barkD); shaded(g, bevPts(sw - 50, -46 - lift, 110, 46, 12), k ? WT.bark : WT.barkD, [[sw - 50, -46 - lift, 110, 10, WT.barkL]], 6); }
  g.translate(0, -bob);
  const top = -WALK_TREE_H + 120;
  shaded(g, [[-70, -140], [-80, top + 60], [-60, top], [60, top], [80, top + 60], [70, -140]], WT.bark, [[-82, top, 26, 400, WT.barkD], [52, top, 20, 400, WT.barkL]], 6);
  grain(g, [[-70, -140], [-80, top + 60], [-60, top], [60, top], [80, top + 60], [70, -140]], -80, top, 160, 400, WT.barkD, 9);
  box(g, -74, top + 240, 44, 20, '#5aa83a', 4); fill(g, -70, top + 242, 36, 6, '#8ade5c');
  for (const k of [-1, 0, 1]) T.line(g, [[46 + k * 10, top + 150], [46 + k * 12, top + 158]], 3, INK);
  T.line(g, [[30, top + 140], [48, top + 150], [62, top + 140]], 7, INK); fill(g, 40, top + 168, 26, 10, '#d87a6a'); T.line(g, [[44, top + 200], [66, top + 206]], 7, INK);
  T.poly(g, [[78, top + 166], [104, top + 172], [104, top + 188], [78, top + 190]]); T.ink(g, WT.barkL, 5);
  seg(g, [-60, top + 170], [-140, top + 120], 30, WT.barkD); shaded(g, bevPts(-180, top + 80, 60, 40, 8), WT.leaf, [[-180, top + 80, 60, 8, WT.leafL]], 4);
  const cy = -WALK_TREE_H;
  shaded(g, bevPts(-210, cy, 420, 120, 20), WT.leaf, [[-210, cy, 420, 18, WT.leafL], [-210, cy + 92, 420, 28, WT.leafD], [-210, cy, 30, 120, WT.leafD]], 6);
  for (const a of [-160, -60, 40, 140]) { T.poly(g, [[a - 12, cy + 118], [a + 12, cy + 118], [a + 6, cy + 140], [a - 6, cy + 140]]); T.ink(g, WT.leafD, 4); }
  leafSlab(g, cy);
  g.restore();
}

// ---------- Grumpy Stump: walks on root feet, charges with a frown ----------
const ST = { bark: '#8a5a38', barkD: '#5e3a22', barkL: '#b07a4e', ring: '#e8c890', ringD: '#c89a5e', moss: '#4fb04a', mossL: '#8ade5c' };
function stumpBody(g, w, h, side, angry, t) {
  const top = -h - 40;
  shaded(g, [[-w / 2 - 16, -40], [-w / 2, top + 30], [-w / 2 + 10, top], [w / 2 - 10, top], [w / 2, top + 30], [w / 2 + 16, -40]], ST.bark,
    [[-w / 2 - 20, top, 34, h + 20, ST.barkD], [w / 2 - 20, top, 22, h, ST.barkL]], 6);
  grain(g, [[-w / 2 - 16, -40], [-w / 2, top + 30], [-w / 2 + 10, top], [w / 2 - 10, top], [w / 2, top + 30], [w / 2 + 16, -40]], -w / 2 - 16, top, w + 32, h + 20, ST.barkD, 3, 20);
  T.line(g, [[-w * 0.36, top + h * 0.7], [-w * 0.3, top + h * 0.78], [-w * 0.36, top + h * 0.86]], 4, '#3a2012');
  box(g, w * 0.18, top + h * 0.74, 34, 22, '#a8743e', 3); stitch(g, [[w * 0.18 + 4, top + h * 0.74 + 11], [w * 0.18 + 30, top + h * 0.74 + 11]], '#5e3a22', 2);
  // cut top: rings, moss cap and a little red mushroom
  shaded(g, [[-w / 2 + 10, top], [-w / 2 + 24, top - 26], [w / 2 - 24, top - 26], [w / 2 - 10, top]], ST.ring, [[-w / 2, top - 26, w, 6, '#fff0c8']], 5);
  for (const k of [0.36, 0.24, 0.12]) { T.poly(g, [[-w * k, top - 13], [-w * k * 0.66, top - 20], [w * k * 0.66, top - 20], [w * k, top - 13], [w * k * 0.66, top - 5], [-w * k * 0.66, top - 5]]); g.lineWidth = 3; g.strokeStyle = ST.ringD; g.stroke(); }
  T.line(g, [[w * 0.05, top - 13], [w * 0.3, top - 18]], 3, '#8a5a30');
  box(g, -w / 2 + 4, top - 8, w * 0.36, 18, ST.moss, 4); fill(g, -w / 2 + 7, top - 5, w * 0.3, 5, ST.mossL); for (const a of [8, 30, 50]) { box(g, -w / 2 + a, top + 8, 10, 14, ST.moss, 3); fill(g, -w / 2 + a + 2, top - 14, 4, 8, ST.mossL); }
  const mx = w * 0.22; box(g, mx - 4, top - 54, 10, 30, '#efe2c8', 3); shaded(g, [[mx - 26, top - 52], [mx - 16, top - 70], [mx + 22, top - 70], [mx + 32, top - 52]], C.cap, [[mx - 26, top - 70, 58, 6, C.capL]], 4); fill(g, mx - 6, top - 64, 7, 7, C.dot);
  return top;
}
export function stumpFront(g, o) {
  const { x, y, s = 1, t = 0, charge = 0 } = o, ph = t * (charge ? 12 : 6), w = 190, h = 200;
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 260);
  for (const sx of [-1, 1]) { const lift = Math.max(0, Math.sin(ph + (sx > 0 ? Math.PI : 0))) * 16; seg(g, [sx * 50, -50], [sx * 62, -14 - lift], 34, ST.barkD); bev(g, sx * 62 - 34, -26 - lift, 68, 26, 8, ST.bark, 5); }
  const top = stumpBody(g, w, h, 0, charge, t);
  // face: square eyes under heavy slanted brows, frown; charge adds red eyes and steam puffs
  for (const sx of [-1, 1]) { blockEye(g, sx * 40 - 22, top + 70, 44, 40, '#5aa83a', 0, charge); brow(g, sx * 72 + (sx > 0 ? -50 : 0), sx * 72 + (sx > 0 ? 0 : 50) - (sx > 0 ? 50 : 0) * 0, top + 54, 0); }
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 74, top + 48], [sx * 14, top + 62 + (charge ? 8 : 0)], [sx * 14, top + 74 + (charge ? 8 : 0)], [sx * 74, top + 60]]); T.ink(g, ST.barkD, 4); }
  T.poly(g, [[-42, top + 150], [-26, top + 136], [26, top + 136], [42, top + 150], [30, top + 156], [-30, top + 156]]); T.ink(g, '#3a1e10', 5);
  for (const a of [-18, 6]) box(g, a, top + 137, 12, 10, '#f4ead0', 2);
  for (const sx of [-1, 1]) fill(g, sx * 40 - 6, top + 118, 14, 8, '#d0705a');
  for (const sx of [-1, 1]) { seg(g, [sx * 92, top + 110], [sx * 140, top + (charge ? 60 : 150)], 26, ST.barkD); for (const k of [-1, 0, 1]) T.line(g, [[sx * 140, top + (charge ? 60 : 150)], [sx * 140 + sx * 18 + k * 8, top + (charge ? 40 : 166) + k * 10]], 6, ST.barkD); }
  if (charge) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const k = (t * 1.5 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; bev(g, sx * (60 + k * 50) - 14, top - 30 - k * 70, 28, 22, 6, '#e8e8f0', 3); g.restore(); }
  g.restore();
}
export function stumpSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, charge = 0 } = o, ph = t * (charge ? 12 : 6), w = 170, h = 200;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 260);
  if (charge) g.rotate(0.12);
  for (const [k, off] of [[0, 0], [1, Math.PI]]) { const sw = Math.sin(ph + off) * 30; seg(g, [k ? 26 : -26, -50], [sw + (k ? 20 : -20), -14], 34, k ? ST.bark : ST.barkD); bev(g, sw + (k ? 20 : -20) - 30, -26, 76, 26, 8, ST.bark, 5); }
  const top = stumpBody(g, w, h, 1, charge, t);
  blockEye(g, 34, top + 70, 44, 40, '#5aa83a', 1, charge); box(g, 62, top + 137, 12, 10, '#f4ead0', 2);
  T.poly(g, [[90, top + 50], [20, top + 62 + (charge ? 10 : 0)], [20, top + 74 + (charge ? 10 : 0)], [90, top + 62]]); T.ink(g, ST.barkD, 4);
  T.poly(g, [[86, top + 104], [118, top + 110], [118, top + 132], [86, top + 134]]); T.ink(g, ST.barkL, 5);
  T.poly(g, [[40, top + 156], [56, top + 144], [90, top + 146], [90, top + 160]]); T.ink(g, '#3a1e10', 5);
  seg(g, [30, top + 170], [charge ? 130 : 100, top + (charge ? 150 : 200)], 26, ST.barkD); for (const k of [-1, 0, 1]) T.line(g, [[charge ? 130 : 100, top + (charge ? 150 : 200)], [(charge ? 150 : 116), top + (charge ? 150 : 200) + k * 12]], 6, ST.barkD);
  if (charge) for (let i = 0; i < 3; i++) { const k = (t * 1.5 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; bev(g, -100 - k * 80, -30 - i * 20, 34, 26, 6, '#c8b89a', 3); g.restore(); }
  g.restore();
}

// ---------- Spore Mushroom: sits, then puffs a slow green spore cloud ----------
const MS = { cap: '#8a4ad8', capD: '#5e2ea8', capL: '#b07aff', dot: '#e8ff8a', stem: '#efe2c8', stemD: '#c8b896', spore: '#a8e85a' };
export function sporeCloud(g, x, y, r, t) {
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + t * 0.6, d = r * 0.5; g.save(); g.globalAlpha = 0.75; oct(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, r * 0.42, alpha(MS.spore, 0.8), 4); g.restore(); }
  oct(g, x, y, r * 0.5, MS.spore, 4); for (const [a, b] of [[-0.2, -0.1], [0.2, 0.15], [0, 0.25]]) fill(g, x + a * r - 5, y + b * r - 5, 10, 10, '#f0ffc0');
}
export function shroomFront(g, o) {
  const { x, y, s = 1, t = 0, puff = 0 } = o, sq = puff ? 0.86 : 1 + Math.sin(t * 3) * 0.02;
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 220);
  shaded(g, [[-60, 0], [-52, -150 * sq], [52, -150 * sq], [60, 0]], MS.stem, [[-62, -150, 24, 150, MS.stemD], [40, -150, 14, 150, '#fff8e8']], 6);
  for (const a of [-30, 30]) T.line(g, [[a, -20], [a + 4, -60]], 3, MS.stemD);
  shaded(g, [[-66, -40], [66, -40], [60, -22], [-60, -22]], '#e8d8f0', [[-66, -40, 132, 5, '#ffffff']], 4);
  for (const sx of [-1, 1]) fill(g, sx * 36 - 8, -76 * sq, 18, 8, '#ff9ab8');
  for (const sx of [-1, 1]) blockEye(g, sx * 26 - 18, -112 * sq, 36, 36, '#8a4ad8', 0, 0);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 50, -126 * sq], [sx * 10, -118 * sq], [sx * 10, -108 * sq], [sx * 50, -116 * sq]]); T.ink(g, MS.capD, 0); }
  if (puff) { oct(g, 0, -54, 20, '#3a1a3a', 5, 16); } else T.line(g, [[-20, -54], [0, -48], [20, -54]], 6, INK);
  const cy = -150 * sq;
  shaded(g, [[-140, cy + 10], [-120, cy - 70], [-60, cy - 112], [60, cy - 112], [120, cy - 70], [140, cy + 10]], MS.cap, [[-140, cy - 112, 280, 18, MS.capL], [-140, cy - 10, 280, 20, MS.capD], [-140, cy - 112, 34, 130, MS.capD]], 6);
  for (const [a, b, w] of [[-90, -54, 26], [-24, -92, 30], [52, -60, 24], [96, -30, 18], [-60, -20, 18]]) { box(g, a, cy + b, w, w * 0.8, MS.dot, 4); fill(g, a + 3, cy + b + 3, w * 0.35, 4, '#ffffff'); }
  for (let a = -120; a <= 120; a += 20) T.line(g, [[a, cy + 10], [a * 0.5, cy - 2]], 3, MS.capD);
  T.line(g, [[-100, cy - 80], [-60, cy - 100], [0, cy - 106]], 5, '#d4b0ff');
  if (puff) sporeCloud(g, 0, cy - 210, 90, t);
  g.restore();
}
export function shroomSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, puff = 0 } = o, sq = puff ? 0.86 : 1 + Math.sin(t * 3) * 0.02;
  g.save(); g.translate(x, y); g.scale(s * facing, s); shadow(g, 220);
  shaded(g, [[-50, 0], [-44, -150 * sq], [50, -150 * sq], [56, 0]], MS.stem, [[-52, -150, 22, 150, MS.stemD]], 6);
  shaded(g, [[-56, -40], [58, -40], [54, -22], [-54, -22]], '#e8d8f0', [[-56, -40, 114, 5, '#ffffff']], 4); fill(g, 26, -76 * sq, 18, 8, '#ff9ab8');
  blockEye(g, 14, -112 * sq, 36, 36, '#8a4ad8', 1, 0);
  T.poly(g, [[56, -128 * sq], [10, -118 * sq], [10, -108 * sq], [56, -118 * sq]]); T.ink(g, MS.capD, 0);
  if (puff) oct(g, 44, -56, 16, '#3a1a3a', 5, 14); else T.line(g, [[24, -54], [50, -50]], 6, INK);
  const cy = -150 * sq;
  g.save(); g.translate(0, cy); g.rotate(puff ? 0.2 : 0);
  shaded(g, [[-150, 10], [-120, -60], [-50, -100], [60, -100], [120, -60], [140, 14]], MS.cap, [[-150, -100, 290, 18, MS.capL], [-150, -8, 290, 22, MS.capD]], 6);
  for (const [a, b, w] of [[-100, -46, 26], [-30, -82, 28], [50, -56, 22], [96, -24, 16]]) { box(g, a, b, w, w * 0.8, MS.dot, 4); fill(g, a + 3, b + 3, w * 0.35, 4, '#ffffff'); }
  for (let a = -130; a <= 120; a += 22) T.line(g, [[a, 12], [a * 0.6, 0]], 3, MS.capD);
  g.restore();
  if (puff) sporeCloud(g, 180, cy - 40, 80, t);
  g.restore();
}

// ---------- Angry Firefly: buzzes with a glowing tail, dives at the hero ----------
const FF = { body: '#3a3a5a', bodyD: '#24243c', bodyL: '#5a5a82', tail: '#fff07a', tailD: '#e8c83a', wing: 'rgba(220,240,255,.75)' };
export function fireflyFront(g, o) {
  const { x, y, s = 1, t = 0, dive = 0 } = o, fl = Math.sin(t * 40) * 0.35;
  g.save(); g.translate(x, y); g.scale(s, s);
  glow(g, 0, 40, 130, FF.tail, dive ? 0.7 : 0.45);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 40, -40); g.rotate(sx * (0.5 + fl)); T.poly(g, [[0, 0], [sx * 90, -40], [sx * 110, -10], [sx * 40, 20]]); T.ink(g, FF.wing, 4); T.line(g, [[sx * 10, 0], [sx * 90, -24]], 3, 'rgba(140,170,210,.9)'); T.line(g, [[sx * 40, -12], [sx * 60, 10]], 2, 'rgba(140,170,210,.9)'); T.line(g, [[sx * 70, -26], [sx * 90, -4]], 2, 'rgba(140,170,210,.9)'); g.restore(); }
  shaded(g, bevPts(-50, -10, 100, 90, 18), FF.tail, [[-50, 60, 100, 20, FF.tailD], [-50, 14, 100, 6, FF.tailD], [-50, 38, 100, 6, FF.tailD], [-30, -6, 20, 70, '#fffbd0']], 6);
  shaded(g, bevPts(-56, -80, 112, 80, 18), FF.body, [[-56, -80, 112, 12, FF.bodyL], [-56, -80, 20, 80, FF.bodyD], [-56, -14, 112, 6, FF.bodyD]], 6);
  fill(g, 24, -72, 18, 6, '#8a8ab8'); fill(g, 36, -64, 6, 6, '#8a8ab8');
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 14, -14], [sx * 24, 2], [sx * 4, -6]]); T.ink(g, '#24243c', 3); }
  for (const sx of [-1, 1]) { blockEye(g, sx * 26 - 18, -66, 36, 32, '#ffb02a', 0, dive); T.poly(g, [[sx * 54, -80], [sx * 8, -70], [sx * 8, -60], [sx * 54, -70]]); T.ink(g, INK, 0); }
  T.line(g, [[-18, -18], [0, -26], [18, -18]], 6, INK);
  for (const sx of [-1, 1]) { T.line(g, [[sx * 20, -80], [sx * 40, -120]], 5, INK); fill(g, sx * 40 - 6, -128, 12, 12, FF.tail); }
  for (const sx of [-1, 1]) T.line(g, [[sx * 30, 0], [sx * 50, 24]], 5, INK);
  g.restore();
}
export function fireflySide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, dive = 0 } = o, fl = Math.sin(t * 40) * 0.4;
  g.save(); g.translate(x, y); g.scale(s * facing, s); if (dive) g.rotate(0.5);
  glow(g, -70, 10, 120, FF.tail, dive ? 0.7 : 0.45);
  g.save(); g.translate(-10, -50); g.rotate(-0.6 + fl); T.poly(g, [[0, 0], [-80, -70], [-30, -90], [20, -10]]); T.ink(g, FF.wing, 4); g.restore();
  shaded(g, bevPts(-130, -36, 90, 74, 18), FF.tail, [[-130, 22, 90, 16, FF.tailD], [-100, -36, 6, 74, FF.tailD], [-76, -36, 6, 74, FF.tailD], [-130, -30, 90, 10, '#fffbd0']], 6);
  shaded(g, bevPts(-50, -60, 120, 80, 18), FF.body, [[-50, -60, 120, 12, FF.bodyL], [-50, 6, 120, 14, FF.bodyD], [-10, -60, 6, 80, FF.bodyD]], 6);
  fill(g, 0, -52, 22, 6, '#8a8ab8'); T.poly(g, [[70, -10], [88, -2], [72, 4]]); T.ink(g, '#24243c', 3);
  blockEye(g, 22, -48, 36, 32, '#ffb02a', 1, dive); T.poly(g, [[70, -60], [20, -56], [20, -46], [70, -50]]); T.ink(g, INK, 0);
  T.line(g, [[40, -4], [66, -8]], 6, INK);
  T.line(g, [[40, -60], [70, -104]], 5, INK); fill(g, 64, -112, 12, 12, FF.tail);
  for (const a of [-20, 10, 40]) T.line(g, [[a, 20], [a + 10, 44]], 5, INK);
  g.save(); g.translate(-10, -50); g.rotate(-0.2 - fl); T.poly(g, [[0, 0], [-60, -80], [-10, -90], [30, -10]]); T.ink(g, FF.wing, 4); g.restore();
  if (dive) for (const k of [0, 1, 2]) T.line(g, [[-170 - k * 20, -60 + k * 30], [-230 - k * 20, -60 + k * 30]], 6, 'rgba(255,240,140,.9)');
  g.restore();
}

// ---------- Thorn Vine: hides as a bump in the ground, then shoots up and lashes ----------
const TV = { vine: '#3e7a2e', vineD: '#2a5a20', vineL: '#6aaa44', thorn: '#e8e0b0', bud: '#d8305a', budD: '#a01e40' };
function thornChain(g, pts, w) {
  for (let i = 1; i < pts.length; i++) {
    const ww = w * (1 - i / pts.length * 0.45); seg(g, pts[i - 1], pts[i], ww, i % 2 ? TV.vine : TV.vineD, 5); oct(g, pts[i][0], pts[i][1], ww * 0.5, i % 2 ? TV.vine : TV.vineD, 5);
    const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, sd = i % 2 ? 1 : -1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    T.poly(g, [[mx + nx * sd * ww * 0.4 - dx / L * 8, my + ny * sd * ww * 0.4 - dy / L * 8], [mx + nx * sd * (ww * 0.5 + 26), my + ny * sd * (ww * 0.5 + 26)], [mx + nx * sd * ww * 0.4 + dx / L * 8, my + ny * sd * ww * 0.4 + dy / L * 8]]); T.ink(g, TV.thorn, 4);
    T.line(g, [[mx + nx * sd * ww * 0.45, my + ny * sd * ww * 0.45], [mx + nx * sd * (ww * 0.5 + 18), my + ny * sd * (ww * 0.5 + 18)]], 3, '#b8a878');
    T.line(g, [[a[0] - nx * ww * 0.25, a[1] - ny * ww * 0.25], [b[0] - nx * ww * 0.25, b[1] - ny * ww * 0.25]], 3, TV.vineL);
  }
}
function vineBud(g, x, y, r, angry) {
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55; T.poly(g, [[x + Math.cos(a) * r * 0.6 - 14, y + Math.sin(a) * r * 0.6], [x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35], [x + Math.cos(a) * r * 0.6 + 14, y + Math.sin(a) * r * 0.6]]); T.ink(g, TV.budD, 4); }
  oct(g, x, y, r, TV.bud, 6); fill(g, x - r * 0.6, y - r * 0.7, r * 1.2, r * 0.25, '#ff6a8a'); for (const k of [-0.5, 0.5]) T.line(g, [[x + k * r, y - r * 0.9], [x + k * r * 0.7, y - r * 0.4]], 3, TV.budD);
  for (const k of [-1, 1]) fill(g, x + k * r * 0.45 - 2, y - 18, 5, 5, '#ffffff');
  for (const sx of [-1, 1]) { box(g, x + sx * r * 0.4 - 10, y - 12, 20, 18, '#ffffff', 4); fill(g, x + sx * r * 0.4 - 4, y - 8, 8, 12, INK); T.poly(g, [[x + sx * r * 0.8, y - 26], [x + sx * 4, y - 16], [x + sx * 4, y - 8], [x + sx * r * 0.8, y - 18]]); T.ink(g, TV.budD, 0); }
  box(g, x - r * 0.4, y + 12, r * 0.8, angry ? 20 : 10, '#3a0a1a', 4);
  for (const k of [-1, 0, 1]) { T.poly(g, [[x + k * r * 0.25 - 6, y + 12], [x + k * r * 0.25 + 6, y + 12], [x + k * r * 0.25, y + 22]]); T.ink(g, '#fff8e8', 2); }
  for (const a of [0.4, 1.2, 2, 2.8, 3.6, 4.4, 5.2, 6]) { const px = x + Math.cos(a) * r * 1.1, py = y + Math.sin(a) * r * 1.1; T.poly(g, [[px - 6, py], [px + Math.cos(a) * 18, py + Math.sin(a) * 18], [px + 6, py]]); T.ink(g, TV.vineL, 3); }
}
// up: 0 hidden (only a bump and two thorns peek out), 1 standing, lash: swings at the hero
export function vineFront(g, o) {
  const { x, y, s = 1, t = 0, up = 1, lash = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, [[-90, 0], [-70, -30], [70, -30], [90, 0]], '#5a3e2e', [[-90, -30, 180, 8, '#7a5640']], 5);
  if (!up) { for (const sx of [-1, 1]) { T.poly(g, [[sx * 30 - 8, -28], [sx * 36, -64], [sx * 30 + 8, -28]]); T.ink(g, TV.thorn, 4); } for (const sx of [-1, 1]) fill(g, sx * 10 - 5, -46, 10, 12, '#ffffff'); g.restore(); return; }
  const sw = Math.sin(t * 2) * 14, pts = []; for (let k = 0; k <= 6; k++) pts.push([Math.sin(k * 0.7 + t * 2) * 16 * (k / 6) + (lash ? k * k * 3 : 0), -20 - k * 58]);
  thornChain(g, pts, 46); const [hx, hy] = pts[pts.length - 1]; vineBud(g, hx + sw * 0.3, hy - 20, 44, lash);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 10, -140); g.rotate(sx * 0.9); T.poly(g, [[0, 0], [sx * 50, -30], [sx * 70, 0], [sx * 30, 14]]); T.ink(g, TV.vineL, 4); vein(g, sx * 6, 2, sx * 62, -6, TV.vineD); g.restore(); }
  g.restore();
}
export function vineSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, up = 1, lash = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shaded(g, [[-90, 0], [-70, -30], [70, -30], [90, 0]], '#5a3e2e', [[-90, -30, 180, 8, '#7a5640']], 5);
  if (!up) { for (const a of [-20, 30]) { T.poly(g, [[a - 8, -28], [a + 6, -64], [a + 8, -28]]); T.ink(g, TV.thorn, 4); } g.restore(); return; }
  const pts = []; for (let k = 0; k <= 6; k++) { const bend = lash ? k * k * 7 : Math.sin(k * 0.6 + t * 2) * 14 * (k / 6); pts.push([bend, -20 - k * (lash ? 46 : 58)]); }
  thornChain(g, pts, 46); const [hx, hy] = pts[pts.length - 1]; vineBud(g, hx + 10, hy - 16, 44, lash);
  if (lash) for (const k of [0, 1, 2]) T.line(g, [[hx - 60 - k * 30, hy + 40 + k * 26], [hx - 30 - k * 30, hy + 70 + k * 26]], 6, '#ffffff');
  g.restore();
}

// ---------- potions: grow (orange, wide round flask) and shrink (blue, thin tall vial). Shape tells them apart without words ----------
export function potion(g, x, y, kind = 'grow', s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const grow = kind === 'grow', col = grow ? '#ff8a2a' : '#4ab8ff', colL = grow ? '#ffc070' : '#a8e4ff', colD = grow ? '#d0561a' : '#2a80d0';
  glow(g, 0, -50, 90, col, 0.35 + 0.15 * Math.sin(t * 4));
  if (grow) {
    oct(g, 0, -50, 52, col, 6); fill(g, -36, -40, 72, 10, colL); fill(g, -40, -16, 80, 12, colD);
    box(g, -16, -128, 32, 34, '#d8ecf4', 5); box(g, -22, -146, 44, 22, '#a8703a', 5);
    for (const [a, b, r] of [[-14, -66, 9], [16, -50, 6], [0, -30, 7]]) box(g, a - r, b - r, r * 2, r * 2, colL, 3);
    for (const k of [-1, 0, 1]) T.line(g, [[k * 18, -66], [k * 18 + (k ? k * 6 : 0), -86]], 5, colL);
  } else {
    shaded(g, bevPts(-20, -110, 40, 110, 10), col, [[-20, -110, 40, 10, colL], [-20, -24, 40, 24, colD]], 6);
    box(g, -11, -138, 22, 30, '#d8ecf4', 5); box(g, -16, -152, 32, 18, '#a8703a', 5);
    for (const [a, b] of [[-6, -84], [6, -56], [-4, -34]]) box(g, a - 4, b - 4, 8, 8, colL, 3);
  }
  g.restore();
}
// sparkle swirl that plays while the hero grows or shrinks
export function sizeSwirl(g, x, y, h, t, col) {
  for (let i = 0; i < 10; i++) { const k = (t * 0.8 + i / 10) % 1, a = k * Math.PI * 4 + i; T.star4(g, x + Math.cos(a) * 70, y - k * h, 12 * (1 - k * 0.5), col); }
}
export function rubble(g, x, y, t, s = 1) {
  for (let i = 0; i < 7; i++) { const r = rnd(i * 13 + 1), k = (t * 1.2 + i * 0.07) % 1, dx = (r() - 0.3) * 260 * k, dy = -Math.sin(k * Math.PI) * 140 * r(); g.save(); g.translate(x + dx * s, y + dy * s); g.rotate(k * 4 + i); bev(g, -14 * s, -14 * s, 28 * s, 28 * s, 6, i % 2 ? C.stone : C.stoneD, 4); g.restore(); }
}

// ---------- swap stone: a cube with a violet spiral rune; a tap swaps places with the hero ----------
export function swapStone(g, x, y, s = 1, t = 0, lit = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const p = 0.6 + 0.4 * Math.sin(t * 3);
  glow(g, 0, -60, 120, C.rune, (lit ? 0.6 : 0.3) * p); shadow(g, 140);
  shaded(g, bevPts(-60, -120, 120, 120, 16), '#8a90a6', [[-60, -120, 120, 14, '#b0b6c8'], [-60, -120, 22, 120, '#6a7088'], [-60, -16, 120, 16, '#6a7088']], 6);
  for (const [a, b] of [[-40, -40], [30, -100]]) { fill(g, a, b, 24, 8, '#5aa83a'); fill(g, a + 6, b + 8, 8, 14, '#5aa83a'); }
  runeGlyph(g, 0, -60, lit ? '#ffffff' : C.runeL, 26);
  g.restore();
}
// tap target ring that pulses on a swap stone (shown in the game where the finger should go)
export function tapRing(g, x, y, r, t) { const k = (t * 1.2) % 1; g.save(); g.globalAlpha = 1 - k; T.poly(g, bevPts(x - r * (0.7 + k * 0.5), y - r * (0.7 + k * 0.5), r * 2 * (0.7 + k * 0.5), r * 2 * (0.7 + k * 0.5), r * 0.4)); g.lineWidth = 8; g.strokeStyle = '#e4d4ff'; g.stroke(); g.restore(); }
// two linked swirls at both ends of a swap
export function swapFlash(g, x0, y0, x1, y1, t) {
  for (const [x, y] of [[x0, y0], [x1, y1]]) { glow(g, x, y, 130, C.rune, 0.6); for (let i = 0; i < 8; i++) { const a = t * 6 + i / 8 * Math.PI * 2; T.star4(g, x + Math.cos(a) * 70, y + Math.sin(a) * 90, 14, i % 2 ? '#ffffff' : C.runeL); } }
  g.save(); g.setLineDash([18, 16]); g.lineDashOffset = -t * 120; T.poly(g, [[x0, y0], [(x0 + x1) / 2, Math.min(y0, y1) - 160], [x1, y1]], false); g.lineWidth = 8; g.strokeStyle = 'rgba(228,212,255,.9)'; g.stroke(); g.restore();
}

// ---------- boss: Dragon-Wizard ----------
// Chubby emerald dragon that stands on two legs and never flies: tiny folded wings, starry wizard hat,
// long white beard, violet cloak and a staff with a crystal. Fully unlike the flying purple Shadow Dragon of world 4.
const DW = { body: '#2fae6a', bodyD: '#1e7e4a', bodyL: '#6ad890', belly: '#f4e2a8', bellyD: '#d8bc78', hat: '#2a3a8a', hatD: '#1c2868', hatL: '#4a5ab0', star: '#ffd23f',
  cloak: '#6a3aa8', cloakD: '#4a2680', cloakL: '#8a5ac8', trim: '#ffd23f', beard: '#f4f4f8', beardD: '#c8c8d8', staff: '#8a5a30', staffD: '#5e3a1a', gem: '#5ae8ff', horn: '#f4e2a8' };
function wizHat(g, cx, by, w, h, t, tilt = 0, angry = 0) {
  g.save(); g.translate(cx, by); g.rotate(tilt);
  shaded(g, [[-w * 0.75, 0], [-w * 0.7, -22], [w * 0.7, -22], [w * 0.75, 0]], DW.hat, [[-w * 0.75, -22, w * 1.5, 6, DW.hatL]], 6);
  // the cone bends at the tip so the hat reads as soft and magical, not a traffic cone
  const pts = [[-w * 0.46, -18], [-w * 0.3, -h * 0.55], [-w * 0.12, -h * 0.9], [w * 0.28, -h * 1.02], [w * 0.2, -h * 0.84], [w * 0.14, -h * 0.55], [w * 0.46, -18]];
  shaded(g, pts, DW.hat, [[-w, -h * 1.1, w * 0.5, h * 1.1, DW.hatD]], 6);
  fill(g, -w * 0.46, -44, w * 0.92, 20, DW.cloakL); T.poly(g, [[-w * 0.46, -44], [w * 0.46, -44], [w * 0.46, -24], [-w * 0.46, -24]]); T.ink(g, null, 4);
  stitch(g, [[-w * 0.44, -34], [w * 0.44, -34]], DW.trim, 2);
  box(g, w * 0.02, -h * 0.5, w * 0.2, w * 0.18, '#3e4ea0', 3); stitch(g, [[w * 0.03, -h * 0.5 + 3], [w * 0.21, -h * 0.5 + 3]], '#a8b4ff', 2);
  T.line(g, [[-w * 0.2, -h * 0.3], [-w * 0.1, -h * 0.7]], 4, DW.hatL);
  for (const [a, b, r] of [[-0.18, 0.35, 14], [0.12, 0.6, 10], [-0.06, 0.8, 8], [0.2, 0.32, 8]]) T.star4(g, a * w, -b * h, r * 1.4, DW.star);
  const tw = 0.5 + 0.5 * Math.sin(t * 5); glow(g, w * 0.28, -h * 1.02, 40, angry ? '#ff5a5a' : DW.star, 0.5 * tw); T.star4(g, w * 0.28, -h * 1.02, 16, angry ? '#ff7a7a' : DW.star);
  g.restore();
}
function staff(g, x, y, len, t, cast = 0, col = DW.gem) {
  seg(g, [x, y], [x, y - len], 22, DW.staff, 5); fill(g, x - 4, y - len, 6, len, '#a8784a');
  for (let k = y - len + 40; k < y - 20; k += 50) T.line(g, [[x - 6, k], [x - 2, k + 26]], 2, DW.staffD);
  for (let k = 0; k < 4; k++) fill(g, x - 12, y - len * 0.45 + k * 10, 24, 5, k % 2 ? '#d8b46a' : '#a8843e');
  for (const k of [0.3, 0.6]) fill(g, x - 13, y - len * k, 26, 8, DW.staffD);
  // top: a forked holder with a crystal; casting makes it flare
  for (const sx of [-1, 1]) seg(g, [x, y - len], [x + sx * 26, y - len - 34], 14, DW.staff, 4);
  glow(g, x, y - len - 40, cast ? 150 : 70, col, cast ? 0.8 : 0.45);
  T.poly(g, [[x, y - len - 76], [x + 22, y - len - 44], [x, y - len - 14], [x - 22, y - len - 44]]); T.ink(g, col, 5); T.poly(g, [[x, y - len - 76], [x + 22, y - len - 44], [x, y - len - 44]]); T.ink(g, alpha('#ffffff', 0.35), 0); T.line(g, [[x - 22, y - len - 44], [x + 22, y - len - 44]], 3, alpha(INK, 0.4)); fill(g, x - 6, y - len - 60, 8, 20, '#ffffff');
}
// phase: 'idle' | 'cast' | 'teleport'. angry = second half of the fight (red eyes, hat star turns red)
export function wizardFront(g, o) {
  const { x, y, s = 1, t = 0, phase = 'idle', angry = 0, orb = DW.gem } = o, br = Math.sin(t * 3) * 4, cast = phase === 'cast';
  g.save(); g.translate(x, y); g.scale(s, s);
  if (phase === 'teleport') g.globalAlpha = 0.45;
  shadow(g, 360);
  // cloak behind
  shaded(g, [[-170, -10], [-150, -330], [150, -330], [170, -10], [100, -30], [0, -10], [-100, -30]], DW.cloak, [[-172, -330, 40, 330, DW.cloakD], [-172, -40, 344, 30, DW.cloakD]], 6);
  for (const a of [-150, 110]) T.star4(g, a + 20, -120, 12, DW.trim);
  // folded tiny wings peeking over the shoulders
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 110, -330], [sx * 180, -400], [sx * 196, -370], [sx * 170, -340], [sx * 186, -320], [sx * 140, -300]]); T.ink(g, DW.bodyD, 5); }
  // legs and feet with claws
  for (const sx of [-1, 1]) { shaded(g, bevPts(sx * 70 - 42, -90, 84, 90, 14), DW.body, [[sx * 70 - 42, -90, 84, 12, DW.bodyL]], 6); for (const k of [-24, 0, 24]) box(g, sx * 70 + k - 7, -12, 14, 14, DW.horn, 3); }
  // round body with belly plates
  shaded(g, bevPts(-130, -340, 260, 270, 70), DW.body, [[-130, -340, 260, 20, DW.bodyL], [-130, -340, 40, 270, DW.bodyD]], 6);
  scales(g, bevPts(-130, -340, 260, 270, 70), -130, -340, 260, 270, DW.bodyD, DW.bodyL);
  shaded(g, bevPts(-80, -290, 160, 210, 40), DW.belly, [[-80, -112, 160, 32, DW.bellyD], [-80, -290, 30, 210, DW.bellyD], [40, -280, 14, 160, '#fff6d8']], 5);
  for (const k of [-240, -190, -140]) T.line(g, [[-60, k], [60, k]], 5, DW.bellyD);
  // cloak front flaps and gold clasp
  for (const sx of [-1, 1]) { shaded(g, [[sx * 60, -330], [sx * 150, -330], [sx * 160, -60], [sx * 120, -60]], DW.cloak, [[sx > 0 ? 130 : -160, -330, 30, 280, DW.cloakL], [sx * 84 - 4, -330, 8, 270, DW.cloakD]], 6); fill(g, sx > 0 ? 116 : -162, -80, 46, 14, DW.trim); stitch(g, [[sx * 66, -320], [sx * 126, -76]]); T.star4(g, sx * 110, -230, 10, DW.trim); T.star4(g, sx * 124, -150, 7, DW.trim); }
  box(g, 92, -200, 40, 34, '#8a6ab8', 3); stitch(g, [[94, -198], [130, -198], [130, -168], [94, -168], [94, -198]], '#ffe9a0', 2);
  oct(g, 0, -330, 22, DW.trim, 5); T.star4(g, 0, -330, 12, '#fff8d0');
  // arms: left holds the staff, right waves (casting: both up)
  staff(g, -190, -30, 380, t, cast, orb);
  seg(g, [-120, -280], [-180, -200], 46, DW.body); oct(g, -188, -196, 30, DW.body, 6);
  if (cast) { seg(g, [120, -280], [190, -400], 46, DW.body); oct(g, 196, -410, 30, DW.body, 6); glow(g, 210, -450, 90, orb, 0.6); oct(g, 210, -460, 34, orb, 5); fill(g, 198, -474, 12, 12, '#ffffff'); }
  else { seg(g, [120, -280], [176, -190], 46, DW.body); oct(g, 182, -186, 30, DW.body, 6); }
  // head: blocky snout, nostrils, eyes with bushy white brows, beard in steps, small horns, hat on top
  const hy = -340 + br;
  shaded(g, bevPts(-120, hy - 190, 240, 190, 40), DW.body, [[-120, hy - 190, 240, 18, DW.bodyL], [-120, hy - 190, 34, 190, DW.bodyD]], 6);
  shaded(g, bevPts(-80, hy - 90, 160, 80, 22), DW.bodyL, [[-80, hy - 30, 160, 20, DW.body]], 5);
  for (const sx of [-1, 1]) box(g, sx * 30 - 9, hy - 70, 18, 14, DW.bodyD, 4);
  // beard: three stepped white blocks, widest at the top
  for (const [w, yy, h] of [[180, hy - 26, 50], [140, hy + 20, 46], [90, hy + 62, 44], [40, hy + 102, 34]]) { shaded(g, bevPts(-w / 2, yy, w, h, 10), DW.beard, [[-w / 2, yy + h - 10, w, 10, DW.beardD]], 5); for (let a = -w / 2 + 16; a < w / 2 - 8; a += 22) T.line(g, [[a, yy + 8], [a + 4, yy + h - 10]], 3, DW.beardD); }
  T.line(g, [[-40, hy - 14], [0, hy - 4], [40, hy - 14]], 6, INK);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 30 - 7, hy - 16], [sx * 30 + 7, hy - 16], [sx * 30, hy - 2]]); T.ink(g, '#fff8e8', 3); }
  scales(g, bevPts(-120, hy - 190, 240, 100, 40), -120, hy - 190, 240, 100, DW.bodyD, DW.bodyL, 26);
  for (const sx of [-1, 1]) shine(g, sx * 56 + 4, hy - 150, 1);
  for (const sx of [-1, 1]) {
    blockEye(g, sx * 56 - 26, hy - 160, 52, 48, '#ffb02a', 0, angry);
    T.poly(g, [[sx * 100, hy - 182], [sx * 20, hy - 176 + (angry ? 10 : 0)], [sx * 16, hy - 160 + (angry ? 10 : 0)], [sx * 100, hy - 166]]); T.ink(g, DW.beard, 4);
    T.poly(g, [[sx * 96, hy - 196], [sx * 130, hy - 240], [sx * 116, hy - 190]]); T.ink(g, DW.horn, 5);
  }
  wizHat(g, 0, hy - 186, 170, 260, t, 0.06, angry);
  if (phase === 'teleport') { g.globalAlpha = 1; for (let i = 0; i < 14; i++) { const r = rnd(i * 5 + 2), k = (t * 1.3 + r()) % 1; T.star4(g, (r() - 0.5) * 360, -k * 700, 16 * (1 - k), i % 2 ? C.runeL : '#ffffff'); } }
  g.restore();
}
export function wizardSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, phase = 'idle', angry = 0, orb = DW.gem } = o, br = Math.sin(t * 3) * 4, cast = phase === 'cast';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (phase === 'teleport') g.globalAlpha = 0.45;
  shadow(g, 400);
  // tail curls behind on the ground with a spade tip
  const tw = Math.sin(t * 2) * 10; seg(g, [-100, -80], [-200, -40], 60, DW.body); seg(g, [-200, -40], [-290, -30 + tw], 44, DW.body); seg(g, [-290, -30 + tw], [-340, -70 + tw], 30, DW.body);
  T.poly(g, [[-340, -70 + tw], [-380, -110 + tw], [-330, -116 + tw], [-316, -80 + tw]]); T.ink(g, DW.bodyD, 5);
  shaded(g, [[-150, -10], [-150, -330], [60, -330], [40, -10]], DW.cloak, [[-152, -330, 36, 330, DW.cloakD]], 6);
  T.poly(g, [[-60, -330], [-150, -420], [-170, -386], [-140, -350], [-160, -330], [-100, -300]]); T.ink(g, DW.bodyD, 5);
  for (const [k, off] of [[0, -40], [1, 30]]) { shaded(g, bevPts(off - 40, -90, 80, 90, 14), k ? DW.body : DW.bodyD, [[off - 40, -90, 80, 12, DW.bodyL]], 6); for (const c of [0, 20, 40]) box(g, off + c - 6, -12, 14, 14, DW.horn, 3); }
  shaded(g, bevPts(-120, -340, 240, 270, 70), DW.body, [[-120, -340, 240, 20, DW.bodyL], [-120, -340, 40, 270, DW.bodyD]], 6);
  scales(g, bevPts(-120, -340, 240, 270, 70), -120, -340, 240, 270, DW.bodyD, DW.bodyL);
  shaded(g, bevPts(20, -290, 100, 210, 30), DW.belly, [[20, -112, 100, 30, DW.bellyD], [96, -280, 12, 160, '#fff6d8']], 5);
  for (const k of [-240, -190, -140]) T.line(g, [[34, k], [110, k]], 5, DW.bellyD);
  shaded(g, [[-140, -330], [10, -330], [-10, -60], [-150, -60]], DW.cloak, [[-150, -330, 30, 270, DW.cloakL], [-70, -330, 8, 270, DW.cloakD]], 6); fill(g, -150, -80, 150, 14, DW.trim);
  stitch(g, [[0, -320], [-18, -76]]); for (const [a, b, r] of [[-110, -240, 10], [-40, -170, 8], [-100, -130, 7]]) T.star4(g, a, b, r, DW.trim);
  // staff in front, arm forward (casting: raised high, crystal flares)
  if (cast) { staff(g, 170, -120, 420, t, 1, orb); seg(g, [40, -270], [150, -340], 46, DW.body); oct(g, 160, -344, 30, DW.body, 6); }
  else { staff(g, 160, -10, 380, t, 0, orb); seg(g, [40, -270], [140, -200], 46, DW.body); oct(g, 150, -196, 30, DW.body, 6); }
  const hy = -340 + br;
  shaded(g, bevPts(-90, hy - 190, 200, 190, 40), DW.body, [[-90, hy - 190, 200, 18, DW.bodyL], [-90, hy - 190, 30, 190, DW.bodyD]], 6);
  // long snout forward with nostril and a grin line
  shaded(g, bevPts(60, hy - 110, 130, 90, 20), DW.body, [[60, hy - 110, 130, 14, DW.bodyL], [60, hy - 40, 130, 20, DW.bodyD]], 6);
  box(g, 164, hy - 96, 16, 14, DW.bodyD, 4); T.line(g, [[100, hy - 44], [176, hy - 50]], 6, INK);
  for (const [w, yy, h, dx] of [[110, hy - 30, 46, 70], [84, hy + 12, 42, 60], [54, hy + 50, 40, 50], [28, hy + 86, 30, 44]]) { shaded(g, bevPts(dx - w / 2 + 30, yy, w, h, 10), DW.beard, [[dx - w / 2 + 30, yy + h - 10, w, 10, DW.beardD]], 5); for (let a = dx - w / 2 + 44; a < dx + w / 2 + 22; a += 20) T.line(g, [[a, yy + 8], [a + 4, yy + h - 10]], 3, DW.beardD); }
  scales(g, bevPts(-90, hy - 190, 200, 100, 40), -90, hy - 190, 200, 100, DW.bodyD, DW.bodyL, 26);
  blockEye(g, 30, hy - 164, 52, 48, '#ffb02a', 1, angry); shine(g, 40, hy - 154, 1);
  T.poly(g, [[110, hy - 46], [122, hy - 46], [116, hy - 30]]); T.ink(g, '#fff8e8', 3);
  T.poly(g, [[0, hy - 186], [96, hy - 180 + (angry ? 12 : 0)], [96, hy - 164 + (angry ? 12 : 0)], [0, hy - 170]]); T.ink(g, DW.beard, 4);
  T.poly(g, [[-60, hy - 190], [-110, hy - 236], [-80, hy - 180]]); T.ink(g, DW.horn, 5);
  wizHat(g, 0, hy - 186, 160, 250, t, -0.12, angry);
  if (phase === 'teleport') { g.globalAlpha = 1; for (let i = 0; i < 14; i++) { const r = rnd(i * 5 + 2), k = (t * 1.3 + r()) % 1; T.star4(g, (r() - 0.5) * 360, -k * 700, 16 * (1 - k), i % 2 ? C.runeL : '#ffffff'); } }
  g.restore();
}
// rune circle on the floor: where the wizard will appear next (it glows a moment before he arrives)
export function runeCircle(g, x, y, w, t, col = C.rune) {
  const p = 0.6 + 0.4 * Math.sin(t * 6);
  glow(g, x, y - 20, w * 0.7, col, 0.45 * p);
  g.save(); g.translate(x, y); g.scale(1, 0.28);
  oct(g, 0, 0, w / 2, alpha(col, 0.35), 6); oct(g, 0, 0, w * 0.34, null, 5);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t; T.star4(g, Math.cos(a) * w * 0.42, Math.sin(a) * w * 0.42, 18, '#ffffff'); }
  g.restore();
}
// magic orbs: violet bounces, pink shrinks the hero, cyan freezes the floor tile under it
export const ORB = { bounce: '#b48cff', shrink: '#ff70b0', freeze: '#5ae8ff' };
export function magicOrb(g, x, y, r, kind = 'bounce', t = 0) {
  const col = ORB[kind]; glow(g, x, y, r * 2.6, col, 0.6);
  g.save(); g.translate(x, y); g.rotate(t * 3); oct(g, 0, 0, r, col, 5); fill(g, -r * 0.5, -r * 0.5, r * 0.4, r * 0.4, '#ffffff'); g.restore();
  for (let i = 0; i < 3; i++) { const k = (t * 2 + i / 3) % 1; T.star4(g, x - r - k * 60, y + Math.sin(k * 6 + i) * 16, 10 * (1 - k), col); }
}
// stone wall the wizard raises from the floor: the grown-up hero smashes it
export function magicWall(g, x, y, h, t, cracked = 0) {
  g.save(); g.translate(x, y);
  for (let k = 0; k < h; k++) { tile(g, cracked ? 'crack' : 'runeStone', -48, -96 * (k + 1), 1, t); }
  glow(g, 0, -48 * h, 70 * h, C.rune, 0.25);
  g.restore();
}
