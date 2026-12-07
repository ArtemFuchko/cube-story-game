// World 17 «Країна снів» (levels 81-85): background layers, tiles, foes, props and the boss Night Nightmare.
// Same build as spacelevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';
import { INK, box, bev, bevPts, shaded, oct, glow } from '/engine/spacelevel.js';
export { INK, box, bev, oct, glow };

const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };

// ---------- palette: night violet sky, lavender clouds, patchwork quilt, warm moon ----------
export const C = {
  cloud: '#e4defa', cloudL: '#f6f2ff', cloudD: '#b6aae4', cloudDD: '#8f82c8',
  moon: '#ffe9a0', moonD: '#e8c868', cap: '#5a6ad8', capD: '#3e4aa8',
  pink: '#ff9ac8', mint: '#8ee0c0', yellow: '#ffd87a', blue: '#8ab8ff', stitch: '#fff4dc',
  night: '#2a2460', star: '#fff4c8', wood: '#b07a4a', woodD: '#8a5a34', woodL: '#d09a62' };

// a cloud made of bevelled square puffs: soft, not round, not sharp
export function puffCloud(g, x, y, w, col = C.cloud, lw = 6, shadeCol = C.cloudD, hi = C.cloudL) {
  const h = w * 0.34, c = w * 0.06;
  const parts = [[x - w / 2, y - h * 0.55, w, h * 0.55], [x - w * 0.36, y - h * 0.92, w * 0.38, h * 0.5], [x - w * 0.04, y - h, w * 0.34, h * 0.6]];
  if (lw) for (const [a, b, ww, hh] of parts) { T.poly(g, bevPts(a, b, ww, hh, c)); T.ink(g, null, lw * 2); }
  for (const [a, b, ww, hh] of parts) { T.poly(g, bevPts(a, b, ww, hh, c)); T.ink(g, col, 0); }
  fill(g, x - w / 2 + c, y - h * 0.18, w - c * 2, h * 0.14, shadeCol);
  for (const [a, b, ww] of parts) fill(g, a + c, b + 6, ww * 0.4, 8, hi);
}
// a dim haze over every far layer: platforms and foes stay the brightest things on screen
export function dimBg(g, col = 'rgba(30,22,70,.40)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }

// ---------- background ----------
// the sleepy moon: a full moon face with closed eyes and a night cap; «Z» letters float up from it (moving)
export function sleepyMoon(g, x, y, r, t) {
  glow(g, x, y, r * 2.2, '#ffe9a0', 0.3);
  oct(g, x, y, r, C.moon, 6);
  g.save(); oct(g, x, y, r, null, 0); g.clip();
  fill(g, x - r, y + r * 0.45, r * 2, r, 'rgba(220,160,60,.3)'); fill(g, x - r * 0.95, y - r, r * 0.22, r * 2, 'rgba(220,160,60,.22)');
  for (const [a, b, w] of [[0.35, 0.3, 0.22], [-0.55, 0.5, 0.16], [0.5, -0.25, 0.12]]) { fill(g, x + a * r, y + b * r, w * r, w * r * 0.7, C.moonD); fill(g, x + a * r, y + b * r, w * r, 5, '#c8a04a'); }
  g.restore();
  // closed eyes, a sleepy smile, pink cheeks
  for (const sx of [-1, 1]) T.line(g, [[x + sx * r * 0.52, y - r * 0.08], [x + sx * r * 0.36, y + r * 0.04], [x + sx * r * 0.18, y - r * 0.06]], 6, INK);
  T.line(g, [[x - r * 0.16, y + r * 0.34], [x, y + r * 0.42], [x + r * 0.16, y + r * 0.34]], 5, INK);
  for (const sx of [-1, 1]) fill(g, x + sx * r * 0.5 - r * 0.1, y + r * 0.16, r * 0.2, r * 0.1, 'rgba(255,120,150,.6)');
  // night cap with a white rim and a pompom, flopping to the right
  T.poly(g, [[x - r * 0.95, y - r * 0.5], [x - r * 0.5, y - r * 1.25], [x + r * 0.3, y - r * 1.45], [x + r * 1.15, y - r * 1.05], [x + r * 1.3, y - r * 0.55], [x + r * 1.05, y - r * 0.8], [x + r * 0.85, y - r * 0.5]]); T.ink(g, C.cap, 6);
  for (const [a, b] of [[-0.3, -1.1], [0.35, -1.2], [0.9, -0.85]]) fill(g, x + a * r, y + b * r, r * 0.12, r * 0.12, '#8a96ff');
  T.poly(g, bevPts(x - r * 1.02, y - r * 0.64, r * 1.94, r * 0.24, r * 0.06)); T.ink(g, C.stitch, 5);
  oct(g, x + r * 1.3, y - r * 0.5, r * 0.17, C.stitch, 5);
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.35 + i / 3) % 1, zx = x - r * 1.1 - k * r * 0.9 + Math.sin(k * 6 + i) * 14, zy = y - r * 0.2 - k * r * 1.4, s = 0.6 + k * 0.7;
    g.save(); g.globalAlpha = Math.sin(k * Math.PI) * 0.9; T.ttext(g, 'Z', zx, zy, { size: 40 * s, fill: '#d8d0ff', stroke: 6 * s }); g.restore();
  }
}
// a far sheep that hops over a fence again and again (counting sheep); a dim silhouette, it moves in the game
export function farSheep(g, x, y, t, ph = 0, s = 1) {
  const k = (t * 0.5 + ph) % 1, hx = x - 90 * s + k * 180 * s, hy = y - Math.sin(k * Math.PI) * 70 * s;
  for (const a of [-40, 0, 40]) fill(g, x + a * s - 4 * s, y - 50 * s, 8 * s, 50 * s, '#5a4a92');
  fill(g, x - 52 * s, y - 40 * s, 104 * s, 8 * s, '#5a4a92'); fill(g, x - 52 * s, y - 22 * s, 104 * s, 8 * s, '#5a4a92');
  g.save(); g.translate(hx, hy); g.scale(s, s);
  T.poly(g, bevPts(-30, -40, 60, 34, 10)); T.ink(g, '#a89ade', 0);
  fill(g, 22, -44, 20, 18, '#4a3e7a'); fill(g, -20, -8, 7, 14, '#4a3e7a'); fill(g, 14, -8, 7, 14, '#4a3e7a');
  g.restore();
}
// a far island floating in the sky with a tiny house; its windows glow
function floatIsle(g, x, y, w, t, seed) {
  puffCloud(g, x, y + w * 0.1, w * 1.1, '#6a5aa8', 0, '#54468e', '#7a6ab8');
  const hx = x - w * 0.18, hw = w * 0.36, hh = w * 0.3;
  box(g, hx, y - hh, hw, hh, '#5a4a8a', 4);
  T.poly(g, [[hx - 12, y - hh], [hx + hw / 2, y - hh - w * 0.2], [hx + hw + 12, y - hh]]); T.ink(g, '#7a4a7a', 4);
  const on = Math.sin(t * 1.5 + seed) > -0.6;
  box(g, hx + hw * 0.3, y - hh * 0.7, hw * 0.4, hh * 0.36, on ? '#ffd87a' : '#4a3a6a', 3);
  if (on) glow(g, hx + hw / 2, y - hh * 0.52, hw * 0.7, '#ffd87a', 0.35);
}
export function dreamSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#141238', '#221c52', '#3a2a6a', '#5a3a7e', '#7a4a86']); g.fillRect(0, 0, 1920, h);
  // soft aurora ribbons made of steps
  for (const [y0, col, ph] of [[220, '#6a8aff', 0], [300, '#c87aff', 2]]) {
    g.save(); g.globalAlpha = 0.13; g.fillStyle = col;
    for (let x = 0; x < 1920; x += 120) { const yy = y0 + Math.sin(x / 300 + ph + t * 0.4) * 60; g.fillRect(x, yy, 120, 70); }
    g.restore();
  }
  const r = rnd(11);
  for (let i = 0; i < 130; i++) {
    const x = r() * 1920, y = r() * h * 0.7, big = r() < 0.12, tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    g.globalAlpha = 0.3 + 0.5 * tw;
    if (big) T.star4(g, x, y, 9 + 4 * tw, C.star); else fill(g, x, y, 4, 4, r() < 0.3 ? '#d8d0ff' : '#ffffff');
  }
  g.globalAlpha = 1;
  sleepyMoon(g, 1700, 250, 100, t);
  floatIsle(g, 330, 330, 170, t, 1); floatIsle(g, 980, 210, 120, t, 4);
}
// far: a sea of cloud hills in two bands; mid: big puffs, hanging stars that sway, drifting clouds
export function dreamFar(g, t, base = 760) {
  for (const [y, col, sh, seed] of [[base - 250, '#4a3e86', '#40367a', 5], [base - 130, '#5a4c96', '#4e428a', 17]]) {
    const q = rnd(seed); let x = -60;
    while (x < 1980) { const w = 220 + q() * 200; puffCloud(g, x + w / 2, y + 40 - q() * 50, w, col, 0, sh, col); fill(g, x, y + 30, w + 4, base + 300 - y, col); x += w * 0.8; }
  }
}
// a star hanging on a thread from the top; it swings slowly
export function hangStar(g, x, len, t, ph = 0, s = 1) {
  const a = Math.sin(t * 1.4 + ph) * 0.12, ex = x + Math.sin(a) * len, ey = Math.cos(a) * len;
  T.line(g, [[x, -10], [ex, ey]], 3, 'rgba(255,240,200,.55)');
  glow(g, ex, ey + 26 * s, 60 * s, '#ffe9a0', 0.4);
  g.save(); g.translate(ex, ey + 26 * s); g.rotate(a);
  const R = 28 * s, rI = 13 * s, pts = [];
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? rI : R, an = -Math.PI / 2 + i * Math.PI / 5; pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
  T.poly(g, pts); T.ink(g, C.yellow, 4); fill(g, -6 * s, -10 * s, 6 * s, 6 * s, '#fff8e0');
  g.restore();
}
// a small cloud that drifts across (in the game: its own sprite moving slowly)
export function driftCloud(g, x, y, w) { puffCloud(g, x, y, w, '#8a7cc0', 5, '#7466ac', '#a092d4'); }
export function firefly(g, x, y, t, ph = 0) { const k = 0.5 + 0.5 * Math.sin(t * 5 + ph); glow(g, x, y, 22, '#d8ff8a', 0.25 + 0.4 * k); fill(g, x - 3, y - 3, 6, 6, '#f0ffc0'); }
export function dreamMid(g, t, groundY) {
  dreamFar(g, t, groundY);
  for (const [x, y] of [[420, groundY - 250], [1360, groundY - 270]]) farSheep(g, x, y, t, x / 900, 1.25);
  for (const [x, w, dy] of [[150, 360, 10], [860, 300, 40], [1700, 380, 0]]) puffCloud(g, x, groundY - dy, w, '#6e60aa', 5, '#5e5098', '#8476c0');
  for (const [x, len, ph] of [[120, 160, 0], [560, 260, 1.3], [1180, 190, 2.1], [1780, 280, 0.6]]) hangStar(g, x, len, t, ph, 0.9);
  driftCloud(g, 700 + ((t * 30) % 300), 300, 200); driftCloud(g, 1260 - ((t * 20) % 200), 420, 150);
  for (let i = 0; i < 9; i++) firefly(g, 120 + i * 210 + Math.sin(t + i) * 30, groundY - 120 - (i * 53) % 220 + Math.cos(t * 1.3 + i) * 20, t, i);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const cloudBody = () => {
    box(g, 0, 0, S, S, C.cloud, lw); fill(g, 3, 3, 9, S - 6, C.cloudD); fill(g, 3, S - 12, S - 6, 9, C.cloudD);
    for (const [a, b, w] of [[22, 38, 30], [54, 66, 26], [60, 30, 16]]) { fill(g, a, b, w, 8, C.cloudL); fill(g, a + 6, b + 8, w - 6, 5, C.cloudD); }
  };
  const quiltBody = (top) => {
    const cols = [[C.pink, C.blue], [C.mint, C.yellow]];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(g, i * 48, j * 48, 48, 48, cols[j][(i + j) % 2], 0);
    g.save(); g.setLineDash([8, 7]); g.strokeStyle = C.stitch; g.lineWidth = 3;
    for (const [a, b, c2, d] of [[48, 4, 48, 92], [4, 48, 92, 48], [8, 8, 88, 8], [8, 88, 88, 88], [8, 8, 8, 88], [88, 8, 88, 88]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); }
    g.restore();
    fill(g, 20, 18, 10, 10, 'rgba(255,255,255,.5)'); fill(g, 66, 64, 10, 10, 'rgba(255,255,255,.5)');
    box(g, 0, 0, S, S, null, lw); fill(g, 3, 3, 7, S - 6, 'rgba(60,30,90,.25)');
    if (top) { shaded(g, bevPts(-2, -14, S + 4, 30, 10), C.cloudL, [[-2, 6, S + 4, 10, C.cloud]], lw); for (const a of [14, 46, 78]) fill(g, a, -4, 6, 6, C.cloudD); }
  };
  if (kind === 'cloudTop') {
    cloudBody();
    for (const [a, w, h] of [[-2, 44, 24], [36, 30, 16], [60, 38, 22]]) { T.poly(g, bevPts(a, -h + 6, w, h + 8, 8)); T.ink(g, C.cloudL, lw); }
    fill(g, 3, 6, S - 6, 10, C.cloudL); T.line(g, [[2, 14], [S - 2, 14]], 3, C.cloudD);
  } else if (kind === 'cloud') cloudBody();
  else if (kind === 'quiltTop') quiltBody(true);
  else if (kind === 'quilt') quiltBody(false);
  else if (kind === 'ledge') {
    // thin cloud slab, half a tile, so it reads as light and floating
    shaded(g, bevPts(0, 0, S, 36, 12), C.cloud, [[0, 0, S, 9, C.cloudL], [0, 26, S, 10, C.cloudD]], lw);
    for (const [a, w] of [[6, 30], [50, 34]]) { T.poly(g, bevPts(a, -12, w, 16, 6)); T.ink(g, C.cloudL, 4); }
    T.star4(g, 70, 20, 7 + Math.sin(t * 4) * 2, C.yellow);
  } else if (kind === 'bounce') {
    // trampoline cloud: pink and puffy, the top dips when it throws Sava up (t-squash in the game)
    const sq = 1 + Math.sin(t * 6) * 0.04;
    g.save(); g.translate(48, 60); g.scale(1 / sq, sq); g.translate(-48, -60);
    shaded(g, bevPts(-4, 4, S + 8, 56, 16), '#ffb8dc', [[-4, 4, S + 8, 12, '#ffe0f0'], [-4, 46, S + 8, 14, '#e488bc']], lw);
    for (const [a, w] of [[2, 40], [44, 46]]) { T.poly(g, bevPts(a, -12, w, 24, 8)); T.ink(g, '#ffd0e8', lw); }
    for (const a of [20, 48, 76]) T.line(g, [[a - 8, 34], [a, 26], [a + 8, 34]], 4, '#c0609a');
    g.restore();
  } else if (kind === 'starBlock') {
    // a box of night with a star: breakable, like the crates of other worlds
    box(g, 0, 0, S, S, '#3a3488', lw); fill(g, 3, 3, 9, S - 6, '#2a2468'); fill(g, 3, S - 12, S - 6, 9, '#2a2468');
    box(g, 6, 6, S - 12, 12, '#5a54b8', 3);
    glow(g, 48, 52, 40, '#ffe9a0', 0.4); T.star4(g, 48, 52, 24, C.yellow);
    for (const [a, b] of [[20, 30], [76, 76], [74, 30], [22, 78]]) fill(g, a, b, 5, 5, '#d8d0ff');
  }
  g.restore();
}

// ---------- «ява» (levels 83-84): Sava's bedroom at night, seen from inside ----------
const ROOM = { wall: '#5a4a86', wallD: '#4c3e74', stripe: '#64549a', trim: '#8a6a9a' };
function windowNight(g, x, y, w, h, t) {
  box(g, x - 16, y - 16, w + 32, h + 32, C.woodD, 5);
  g.save(); box(g, x, y, w, h, '#1c1a48', 4); g.clip();
  g.fillStyle = linGrad(g, 0, y, 0, y + h, ['#1a1844', '#3a2c6a']); g.fillRect(x, y, w, h);
  const q = rnd(x | 0); for (let i = 0; i < 18; i++) fill(g, x + q() * w, y + q() * h * 0.7, 4, 4, '#fff4c8');
  glow(g, x + w * 0.7, y + h * 0.28, w * 0.3, '#ffe9a0', 0.4); oct(g, x + w * 0.7, y + h * 0.28, w * 0.13, '#ffe05a', 4); oct(g, x + w * 0.74, y + h * 0.25, w * 0.11, '#1c1a48', 0);
  for (let k = 0; k < 4; k++) fill(g, x + k * 60 - 20, y + h - 40 - (k % 2) * 30, 50, 70, '#241e4c');
  g.restore();
  T.line(g, [[x + w / 2, y], [x + w / 2, y + h]], 10, C.woodD); T.line(g, [[x, y + h / 2], [x + w, y + h / 2]], 10, C.woodD);
  // curtains sway a little (moving)
  for (const sx of [-1, 1]) {
    const sw = Math.sin(t * 1.2 + sx) * 10, cx = sx < 0 ? x - 30 : x + w + 30;
    T.poly(g, [[cx - 40, y - 30], [cx + 40, y - 30], [cx + 30 + sw, y + h + 40], [cx - 30 + sw, y + h + 40]]); T.ink(g, '#8a4a8a', 5);
    for (const a of [-14, 12]) fill(g, cx + a + sw * 0.5, y - 20, 6, h + 50, '#743c74');
  }
  box(g, x - 80, y - 46, w + 160, 18, C.wood, 4);
}
function wardrobe(g, x, y, w, h) {
  shaded(g, [[x, y - h], [x + w, y - h], [x + w, y], [x, y]], C.wood, [[x, y - h, 14, h, C.woodD], [x, y - h, w, 14, C.woodL]], 5);
  box(g, x + 14, y - h + 30, w / 2 - 20, h - 60, '#a06c40', 4); box(g, x + w / 2 + 6, y - h + 30, w / 2 - 20, h - 60, '#a06c40', 4);
  for (const k of [-1, 1]) box(g, x + w / 2 + k * 18 - 5, y - h / 2 - 14, 10, 28, '#ffd87a', 3);
  box(g, x - 10, y - h - 20, w + 20, 22, C.woodD, 4);
}
function bed(g, x, y, w) {
  box(g, x, y - 150, 30, 150, C.woodD, 5); box(g, x + w - 30, y - 110, 30, 110, C.woodD, 5);
  shaded(g, [[x + 20, y - 90], [x + w - 20, y - 90], [x + w - 20, y - 30], [x + 20, y - 30]], C.blue, [[x + 20, y - 90, w - 40, 12, '#b4d0ff']], 5);
  for (let i = 0; i < 4; i++) box(g, x + 40 + i * (w - 80) / 4, y - 84, (w - 80) / 4 - 6, 48, [C.pink, C.mint, C.yellow, C.blue][i], 3);
  T.poly(g, bevPts(x + 36, y - 130, 110, 46, 12)); T.ink(g, C.cloudL, 5);
}
function wallClock(g, x, y, t) {
  oct(g, x, y, 54, C.woodL, 5); oct(g, x, y, 42, '#fff4dc', 4);
  T.line(g, [[x, y], [x, y - 30]], 5, INK); T.line(g, [[x, y], [x + 22, y + 6]], 5, INK);
  const a = Math.sin(t * 3) * 0.35; T.line(g, [[x, y + 54], [x + Math.sin(a) * 70, y + 54 + Math.cos(a) * 70]], 5, C.woodD);
  oct(g, x + Math.sin(a) * 76, y + 54 + Math.cos(a) * 76, 14, '#ffd87a', 4);
}
function nightLamp(g, x, y, t) {
  const k = 0.85 + 0.15 * Math.sin(t * 2); glow(g, x, y - 70, 160 * k, '#ffd87a', 0.35);
  box(g, x - 10, y - 50, 20, 50, C.woodD, 4); T.poly(g, [[x - 44, y - 50], [x + 44, y - 50], [x + 30, y - 110], [x - 30, y - 110]]); T.ink(g, '#ffe0a0', 5);
}
export function bedroomBg(g, t, top = 0, bottom = 1080) {
  fill(g, 0, top, 1920, bottom - top, ROOM.wall);
  for (let x = 0; x < 1920; x += 120) fill(g, x, top, 40, bottom - top, ROOM.stripe);
  const q = rnd(3); for (let i = 0; i < 40; i++) T.star4(g, q() * 1920, top + q() * (bottom - top), 8, '#7a6aae');
  fill(g, 0, bottom - 150, 1920, 18, ROOM.trim);
  windowNight(g, 760, top + 150, 360, 300, t);
  wardrobe(g, 120, bottom - 150, 300, 520);
  bed(g, 1300, bottom - 150, 460);
  wallClock(g, 560, top + 260, t);
  nightLamp(g, 1210, bottom - 150, t);
  dimBg(g, 'rgba(30,22,70,.28)');
}

// ---------- tiles of the bedroom: wooden floor, chest-of-drawers blocks, a book shelf ledge ----------
export function roomTile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const wood = () => { box(g, 0, 0, S, S, C.wood, lw); fill(g, 3, 3, 9, S - 6, C.woodD); for (const b of [32, 64]) T.line(g, [[4, b], [S - 4, b]], 4, C.woodD); for (const [a, b] of [[40, 8], [70, 40], [24, 72]]) fill(g, a, b, 14, 5, C.woodL); };
  if (kind === 'floorTop') { wood(); box(g, 0, 0, S, 20, C.woodL, lw); fill(g, 4, 4, S - 8, 5, '#f0c890'); box(g, 10, 28, 76, 10, C.pink, 0); }
  else if (kind === 'floor') wood();
  else if (kind === 'drawer') {
    // the walls of the turning room: drawers look right whichever way the room stands
    box(g, 0, 0, S, S, C.woodL, lw); fill(g, 3, 3, 9, S - 6, C.wood);
    box(g, 12, 12, S - 24, S - 24, C.wood, 4); box(g, 38, 38, 20, 20, '#ffd87a', 3);
  } else if (kind === 'shelf') {
    shaded(g, [[0, 0], [S, 0], [S, 26], [0, 26]], C.woodL, [[0, 0, S, 6, '#f0c890'], [0, 18, S, 8, C.woodD]], lw);
    for (const [a, h, c] of [[8, 40, C.pink], [24, 50, C.blue], [42, 36, C.mint], [60, 46, C.yellow]]) box(g, a, -h, 16, h, c, 3);
  }
  g.restore();
}

// ---------- sleep and wake (level 83): two sets of platforms, the moon button swaps them ----------
// dream platform: a violet glowing cloud; ghost = it exists only in the other world (dashed outline, see-through)
export function dreamPlat(g, x, y, w, on = true, t = 0) {
  if (on) { glow(g, x + w / 2, y + 20, w * 0.6, '#c88aff', 0.35); shaded(g, bevPts(x, y, w, 40, 12), '#c8a0ff', [[x, y, w, 10, '#ecdcff'], [x, y + 30, w, 10, '#9a6ae0']], 5); for (let a = x + 20; a < x + w - 10; a += 60) T.star4(g, a, y + 22, 7, '#fff4c8'); }
  else ghost(g, bevPts(x, y, w, 40, 12), '#c8a0ff', t);
}
// real platform: a wooden shelf; ghost the same way
export function realPlat(g, x, y, w, on = true, t = 0) {
  if (on) { shaded(g, [[x, y], [x + w, y], [x + w, y + 34], [x, y + 34]], C.woodL, [[x, y, w, 8, '#f0c890'], [x, y + 24, w, 10, C.woodD]], 5); for (let a = x + 30; a < x + w - 20; a += 96) { box(g, a, y + 34, 12, 26, C.woodD, 4); } }
  else ghost(g, [[x, y], [x + w, y], [x + w, y + 34], [x, y + 34]], '#ffd0a0', t);
}
function ghost(g, pts, col, t) {
  g.save(); g.globalAlpha = 0.22 + 0.08 * Math.sin(t * 4); T.poly(g, pts); T.ink(g, col, 0); g.restore();
  g.save(); g.setLineDash([14, 10]); g.lineDashOffset = -t * 20; T.poly(g, pts); g.strokeStyle = alpha(col, 0.8); g.lineWidth = 4; g.stroke(); g.restore();
}
// the moon button in the corner: «sleep» = moon with closed eyes on violet, «awake» = open eyes on warm yellow
export function moonButton(g, x, y, mode = 'sleep', s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const sleep = mode === 'sleep';
  glow(g, 0, 0, 110, sleep ? '#c88aff' : '#ffd87a', 0.45);
  oct(g, 0, 0, 70, sleep ? '#4a3a9a' : '#ffcf6a', 6);
  oct(g, 0, 0, 46, C.moon, 5);
  if (sleep) { for (const sx of [-1, 1]) T.line(g, [[sx * 26, -4], [sx * 16, 4], [sx * 6, -4]], 5, INK); T.ttext(g, 'Z', 50, -52, { size: 34, fill: '#d8d0ff', stroke: 6 }); }
  else for (const sx of [-1, 1]) { box(g, sx * 16 - 8, -14, 16, 20, '#ffffff', 4); fill(g, sx * 16 - 3, -8, 8, 10, INK); }
  T.line(g, [[-12, 18], [0, 24], [12, 18]], 4, INK);
  g.restore();
}

// ---------- the turning room (level 84): a curved arrow warns, then the whole room turns 90° ----------
export function turnWarn(g, x, y, dir = 1, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  const p = 0.6 + 0.4 * Math.sin(t * 10);
  glow(g, 0, 0, 120, '#ffd87a', 0.4 * p);
  const pts = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI * 0.95 + i * Math.PI * 0.75 / 10; pts.push([Math.cos(a) * 70, Math.sin(a) * 70]); }
  T.line(g, pts, 26, INK); T.line(g, pts, 16, '#ffd87a');
  const [ex, ey] = pts[pts.length - 1];
  T.poly(g, [[ex - 6, ey - 34], [ex + 40, ey + 6], [ex - 14, ey + 30]]); T.ink(g, '#ffd87a', 5);
  oct(g, 0, 10, 26, C.moon, 4); for (const sx of [-1, 1]) box(g, sx * 9 - 5, 2, 10, 12, INK, 0);
  g.restore();
}

// ---------- shared face bits ----------
const sleepEyes = (g, x, y, gap, w = 14) => { for (const sx of [-1, 1]) T.line(g, [[x + sx * gap - w / 2, y], [x + sx * gap, y + w * 0.4], [x + sx * gap + w / 2, y]], 5, INK); };
const openEyes = (g, x, y, gap, r = 11, angry = 0) => {
  for (const sx of [-1, 1]) { box(g, x + sx * gap - r, y - r, r * 2, r * 2, '#ffffff', 4); fill(g, x + sx * gap - r, y + r * 0.5, r * 2, r * 0.4, '#d8d4ec'); fill(g, x + sx * gap - r * 0.3, y - r * 0.4, r * 0.9, r * 1.1, angry ? '#c82a3a' : INK); fill(g, x + sx * gap - r * 0.1, y - r * 0.3, r * 0.34, r * 0.34, '#ffffff'); }
  if (angry) for (const sx of [-1, 1]) T.line(g, [[x + sx * (gap + r + 4), y - r - 12], [x + sx * (gap - r), y - r - 2]], 6, INK);
};
// texture: small squares in 2-3 tones scattered over a shape (call inside a clip)
function speckle(g, x, y, w, h, cols, seed, n = 40, sz = 8) { const q = rnd(seed); for (let i = 0; i < n; i++) { const k = sz * (0.6 + q() * 0.8); fill(g, x + q() * w, y + q() * h, k, k * 0.7, cols[i % cols.length]); } }
// wool curls: rows of little bevelled tufts, each with a light top and a dark underside
function curls(g, x, y, w, h, col, colD, colL, seed) {
  const q = rnd(seed);
  for (let r = 0, yy = y + 6; yy < y + h; r++, yy += 22) for (let xx = x - (r % 2) * 14; xx < x + w; xx += 28) {
    const ox = q() * 6; T.poly(g, bevPts(xx + ox, yy, 24, 18, 6)); T.ink(g, q() < 0.25 ? colL : col, 0);
    fill(g, xx + ox + 4, yy + 3, 10, 4, colL); fill(g, xx + ox + 3, yy + 13, 18, 5, colD); fill(g, xx + ox + 6, yy + 17, 14, 3, 'rgba(40,20,80,.22)');
  }
}
const cheeks = (g, x, y, gap, w = 16) => { for (const sx of [-1, 1]) fill(g, x + sx * gap - w / 2, y, w, w * 0.5, 'rgba(255,110,150,.55)'); };
const glint = (g, x, y, w, h) => { g.save(); g.globalAlpha = 0.55; fill(g, x, y, w, h, '#ffffff'); g.restore(); };
function zzz(g, x, y, t, s = 1) { for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i / 2) % 1; g.save(); g.globalAlpha = Math.sin(k * Math.PI); T.ttext(g, 'z', x + k * 30 * s, y - k * 60 * s, { size: (22 + k * 14) * s, fill: '#d8d0ff', stroke: 5 }); g.restore(); } }
function wool(g, x, y, w, h, col, colD, colL, lw = 6) {
  // wool: a bevelled body with square curls along the top and the sides
  const c = Math.min(w, h) * 0.22;
  for (let i = 0; i < 5; i++) { const a = x + i * w / 5; T.poly(g, bevPts(a - 4, y - 14, w / 5 + 8, 30, 8)); T.ink(g, colL, lw); }
  const pts = bevPts(x, y, w, h, c);
  T.poly(g, pts); T.ink(g, col, lw);
  g.save(); T.poly(g, pts); g.clip();
  curls(g, x, y, w, h, col, colD, colL, (x * 7 + w) | 0);
  fill(g, x, y + h - 18, w, 18, alpha(colD, 0.7)); fill(g, x, y, w * 0.12, h, alpha(colD, 0.6)); fill(g, x + w * 0.2, y + 6, w * 0.4, 8, alpha(colL, 0.8));
  g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}

// ---------- friend: counting sheep (level 81). Sleepy, kind; Sava rides on the flat wool back; it hops over fences ----------
const SH = { wool: '#f4f0ff', woolD: '#c8c0e8', woolL: '#ffffff', face: '#5a5070', faceL: '#7a7090', leg: '#4a4060' };
export function fence(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const a of [-60, 0, 60]) { T.poly(g, [[a - 12, 0], [a - 12, -110], [a, -124], [a + 12, -110], [a + 12, 0]]); T.ink(g, C.woodL, 5); }
  for (const b of [-90, -44]) box(g, -84, b, 168, 18, C.wood, 5);
  g.restore();
}
export function sheepSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, hop = 0 } = o, step = hop ? 0 : Math.sin(t * 8) * 0.3;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (!hop) { g.fillStyle = 'rgba(20,10,50,.25)'; g.fillRect(-90, -6, 180, 12); }
  const legs = (a, back) => { g.save(); g.translate(a, -58); g.rotate(hop ? (back ? -0.9 : 0.9) : (back ? -step : step)); box(g, -9, 0, 18, 56, back ? SH.leg : SH.face, 4); fill(g, -6, 4, 5, 40, back ? SH.face : SH.faceL); box(g, -11, 46, 22, 12, '#2a2440', 4); fill(g, -6, 48, 8, 3, '#6a6080'); g.restore(); };
  legs(-50, 1); legs(40, 1);
  wool(g, -90, -130, 170, 84, SH.wool, SH.woolD, SH.woolL);
  legs(-36, 0); legs(54, 0);
  // head with droopy ears and half-shut eyes
  g.save(); g.translate(92, -110 + (hop ? -8 : Math.sin(t * 2) * 3));
  box(g, -20, -30, 30, 16, SH.faceL, 4);
  shaded(g, bevPts(-14, -40, 62, 64, 14), SH.face, [[-14, -40, 62, 10, SH.faceL]], 5);
  T.poly(g, bevPts(-22, -52, 50, 22, 8)); T.ink(g, SH.woolL, 5);
  fill(g, -10, -36, 8, 56, SH.faceL); glint(g, 30, -34, 12, 6);
  box(g, 4, -14, 22, 6, '#ffffff', 0); T.line(g, [[4, -10], [26, -10]], 5, INK); T.line(g, [[22, -10], [28, -18]], 3, INK);
  fill(g, 38, 6, 8, 6, '#2a2440'); fill(g, 26, 14, 12, 4, '#ff9ab8'); fill(g, 6, 2, 14, 7, 'rgba(255,110,150,.55)');
  g.restore();
  // red collar with a little gold bell
  T.poly(g, [[56, -126], [74, -128], [80, -64], [62, -62]]); T.ink(g, '#d83a4a', 4); fill(g, 60, -120, 5, 50, '#ff6a7a');
  oct(g, 76, -52, 13, '#ffd23f', 4); fill(g, 70, -58, 5, 5, '#fff8c0'); fill(g, 72, -46, 8, 4, '#b8860e');
  T.poly(g, bevPts(-104, -112, 26, 30, 8)); T.ink(g, SH.woolL, 5);
  if (o.rider) fill(g, -40, -150, 90, 6, 'rgba(127,255,176,.7)');
  g.restore();
}
export function sheepFront(g, o) {
  const { x, y, s = 1, t = 0, hop = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (!hop) { g.fillStyle = 'rgba(20,10,50,.25)'; g.fillRect(-80, -6, 160, 12); }
  for (const a of [-44, 26]) { box(g, a, hop ? -70 : -58, 18, 56, SH.face, 4); box(g, a - 2, hop ? -26 : -14, 22, 12, '#2a2440', 4); }
  wool(g, -80, -140, 160, 90, SH.wool, SH.woolD, SH.woolL);
  g.save(); g.translate(0, -112 + Math.sin(t * 2) * 3);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 40, -10); g.rotate(sx * 0.5); box(g, -14, -6, 28, 14, SH.faceL, 4); g.restore(); }
  shaded(g, bevPts(-34, -40, 68, 74, 16), SH.face, [[-34, -40, 68, 10, SH.faceL]], 5);
  T.poly(g, bevPts(-30, -54, 60, 24, 8)); T.ink(g, SH.woolL, 5);
  fill(g, -30, -36, 8, 66, SH.faceL); glint(g, 10, -34, 14, 6);
  for (const sx of [-1, 1]) { box(g, sx * 14 - 10, -10, 20, 6, '#ffffff', 0); T.line(g, [[sx * 14 - 10, -6], [sx * 14 + 10, -6]], 5, INK); T.line(g, [[sx * 24, -6], [sx * 30, -14]], 3, INK); }
  cheeks(g, 0, 4, 24, 14);
  fill(g, -10, 14, 20, 6, '#ff9ab8'); fill(g, -12, 6, 6, 6, '#2a2440'); fill(g, 6, 6, 6, 6, '#2a2440');
  g.restore();
  T.poly(g, [[-40, -64], [40, -64], [36, -50], [-36, -50]]); T.ink(g, '#d83a4a', 4); fill(g, -34, -62, 68, 4, '#ff6a7a');
  oct(g, 0, -40, 13, '#ffd23f', 4); fill(g, -6, -46, 5, 5, '#fff8c0'); fill(g, -4, -34, 8, 4, '#b8860e');
  g.restore();
}

// ---------- foe: sleepwalker sheep (levels 83-84). Blue wool, a night cap, eyes shut, front legs out; wakes up and butts ----------
const SW = { wool: '#9aa8f0', woolD: '#7080d0', woolL: '#bcc8ff', face: '#3a3a6a', faceL: '#5a5a8a' };
export function walkerSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, awake = 0 } = o, step = Math.sin(t * (awake ? 14 : 4)) * (awake ? 0.5 : 0.2);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(20,10,50,.25)'; g.fillRect(-80, -6, 160, 12);
  if (awake) g.rotate(0.12);
  for (const [a, k] of [[-40, 1], [20, -1]]) { g.save(); g.translate(a, -56); g.rotate(step * k); box(g, -9, 0, 18, 54, SW.face, 4); g.restore(); }
  wool(g, -80, -130, 150, 84, SW.wool, SW.woolD, SW.woolL);
  // front legs stretched forward like arms while asleep; down and running when awake
  g.save(); g.translate(52, -96); g.rotate(awake ? step : -1.45 + Math.sin(t * 2) * 0.08); box(g, -9, 0, 18, 58, SW.faceL, 4); box(g, -11, 46, 22, 12, '#2a2440', 4); g.restore();
  g.save(); g.translate(86, -112);
  shaded(g, bevPts(-10, -40, 60, 62, 14), SW.face, [[-10, -40, 60, 10, SW.faceL]], 5);
  if (awake) { openEyes(g, 26, -12, 0, 10, 1); fill(g, 24, 8, 22, 8, '#ff6a7a'); T.line(g, [[-6, -44], [10, -60], [22, -44]], 5, '#ffe0a0'); }
  else { T.line(g, [[14, -12], [26, -6], [38, -12]], 5, INK); fill(g, 30, 8, 12, 4, '#ff9ab8'); }
  // night cap flops back
  const capS = [[-14, -34], [50, -40], [30, -70], [-30, -64], [-56, -40]];
  T.poly(g, capS); T.ink(g, '#ff8ab8', 5);
  g.save(); T.poly(g, capS); g.clip(); for (let a = -60; a < 60; a += 22) { T.poly(g, [[a, -80], [a + 10, -80], [a - 4, -30], [a - 14, -30]]); T.ink(g, '#ffb4d4', 0); } g.restore(); T.poly(g, capS); T.ink(g, null, 5);
  T.poly(g, bevPts(-16, -44, 70, 16, 6)); T.ink(g, C.stitch, 4); fill(g, -10, -40, 58, 4, '#e8dcc0'); oct(g, -60, -40, 12, C.stitch, 4); fill(g, -66, -46, 5, 5, '#ffffff');
  fill(g, 0, -36, 8, 56, SW.faceL); glint(g, 30, -34, 12, 6); fill(g, 8, 0, 14, 7, 'rgba(255,110,150,.5)');
  g.restore();
  if (!awake) zzz(g, 140, -170, t); else for (const k of [0, 1]) T.line(g, [[-110 - k * 30, -90 + k * 20], [-150 - k * 30, -90 + k * 20]], 6, 'rgba(255,255,255,.7)');
  g.restore();
}
export function walkerFront(g, o) {
  const { x, y, s = 1, t = 0, awake = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(20,10,50,.25)'; g.fillRect(-80, -6, 160, 12);
  for (const a of [-40, 22]) box(g, a, -58, 18, 56, SW.face, 4);
  wool(g, -78, -140, 156, 90, SW.wool, SW.woolD, SW.woolL);
  if (awake) for (const sx of [-1, 1]) { g.save(); g.translate(sx * 66, -110); g.rotate(sx * 0.3); box(g, -10, 0, 20, 60, SW.faceL, 4); g.restore(); }
  g.save(); g.translate(0, -118);
  shaded(g, bevPts(-34, -40, 68, 72, 16), SW.face, [[-34, -40, 68, 10, SW.faceL]], 5);
  if (awake) { openEyes(g, 0, -6, 14, 9, 1); fill(g, -12, 16, 24, 8, '#ff6a7a'); } else { sleepEyes(g, 0, -6, 14); fill(g, -8, 16, 16, 5, '#ff9ab8'); }
  const capF = [[-40, -34], [40, -34], [20, -74], [-30, -90], [-46, -60]];
  T.poly(g, capF); T.ink(g, '#ff8ab8', 5);
  g.save(); T.poly(g, capF); g.clip(); for (let a = -60; a < 60; a += 22) { T.poly(g, [[a, -100], [a + 10, -100], [a - 4, -30], [a - 14, -30]]); T.ink(g, '#ffb4d4', 0); } g.restore(); T.poly(g, capF); T.ink(g, null, 5);
  T.poly(g, bevPts(-44, -44, 88, 16, 6)); T.ink(g, C.stitch, 4); fill(g, -40, -40, 80, 4, '#e8dcc0'); oct(g, -46, -88, 12, C.stitch, 4); fill(g, -52, -94, 5, 5, '#ffffff');
  fill(g, -30, -30, 8, 60, SW.faceL); glint(g, 10, -32, 14, 6); cheeks(g, 0, 8, 22, 12);
  g.restore();
  // asleep: the front legs point at us, so only the hooves show, held out in front of the chest
  if (!awake) { for (const sx of [-1, 1]) { box(g, sx * 30 - 18, -84, 36, 30, SW.faceL, 5); fill(g, sx * 30 - 14, -62, 28, 8, '#2a2440'); } zzz(g, 60, -220, t); }
  g.restore();
}

// ---------- foe: grumpy alarm clock (levels 81, 83, 85). Walks on two legs, grumbles, then rings: a sound wave knocks Sava back ----------
const AL = { body: '#e8505a', bodyL: '#ff7a82', bodyD: '#b8343e', bell: '#ffd23f', bellD: '#d8a010', face: '#fff4dc' };
export function soundWave(g, x, y, dir = 1, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1, r = 40 + k * 140; g.save(); g.globalAlpha = 1 - k; T.line(g, [[r * 0.6, -r * 0.8], [r, -r * 0.3], [r, r * 0.3], [r * 0.6, r * 0.8]], 10, '#ffe08a'); g.restore(); }
  g.restore();
}
function clockFace(g, r, t, ring, side = 0) {
  oct(g, side * r * 0.1, 0, r + 10, '#c8ccd8', 5); fill(g, side * r * 0.1 - r * 0.7, -r - 6, r * 0.5, 6, '#ffffff');
  oct(g, side * r * 0.1, 0, r, AL.face, 5);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; if (i % 3) fill(g, Math.cos(a) * r * 0.84 - 2, Math.sin(a) * r * 0.84 - 2, 4, 4, '#c8b8a0'); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; fill(g, Math.cos(a) * r * 0.8 - 4, Math.sin(a) * r * 0.8 - 4, 8, 8, AL.bodyD); }
  // grumpy eyes under thick brows; hands make the nose and moustache
  openEyes(g, side * r * 0.2, -r * 0.3, r * 0.3, r * 0.15, 0);
  for (const sx of [-1, 1]) T.line(g, [[side * r * 0.2 + sx * r * 0.55, -r * 0.62], [side * r * 0.2 + sx * r * 0.12, -r * 0.48]], 7, INK);
  T.line(g, [[side * r * 0.2 - r * 0.4, r * 0.25], [side * r * 0.2, r * 0.12], [side * r * 0.2 + r * 0.4, r * 0.25]], 7, INK);
  if (ring) { box(g, side * r * 0.2 - r * 0.24, r * 0.32, r * 0.48, r * 0.3, '#5a1a2a', 4); fill(g, side * r * 0.2 - r * 0.14, r * 0.32, r * 0.28, 6, '#ffffff'); fill(g, side * r * 0.2 - r * 0.1, r * 0.5, r * 0.2, 6, '#ff7a8a'); }
  else T.line(g, [[side * r * 0.2 - r * 0.2, r * 0.48], [side * r * 0.2 + r * 0.2, r * 0.44]], 5, INK);
  oct(g, side * r * 0.2, r * 0.12, 5, '#d83a4a', 0);
  // glass reflection across the face
  g.save(); g.globalAlpha = 0.35; T.poly(g, [[-r * 0.7, -r * 0.4], [-r * 0.4, -r * 0.7], [-r * 0.25, -r * 0.55], [-r * 0.55, -r * 0.25]]); T.ink(g, '#ffffff', 0); g.restore();
}
export function alarmFront(g, o) {
  const { x, y, s = 1, t = 0, ring = 0 } = o, sh = ring ? Math.sin(t * 60) * 0.08 : 0, step = ring ? 0 : Math.sin(t * 8) * 8;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(20,10,50,.25)'; g.fillRect(-70, -6, 140, 12);
  for (const sx of [-1, 1]) { const ly = -60 + (sx > 0 ? step : -step) * 0.5; box(g, sx * 34 - 8, ly, 16, 56, '#3a3050', 4); for (const b of [14, 30]) fill(g, sx * 34 - 6, ly + b, 12, 7, '#ffd23f'); box(g, sx * 34 - 18, -14, 36, 14, '#5a3a2a', 4); fill(g, sx * 34 - 14, -12, 12, 3, '#9a7050'); }
  g.save(); g.translate(0, -140); g.rotate(sh);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 56, -70); g.rotate(sx * 0.4 + (ring ? Math.sin(t * 70 + sx) * 0.3 : 0)); shaded(g, bevPts(-30, -26, 60, 36, 12), AL.bell, [[-30, -26, 60, 8, '#ffe88a'], [-30, 2, 60, 8, AL.bellD]], 5); glint(g, -20, -20, 8, 20); fill(g, -4, -22, 22, 4, '#fff8c0'); box(g, -6, 10, 12, 16, AL.bellD, 4); g.restore(); }
  T.line(g, [[0, -80], [0, -104]], 8, INK); box(g, -22, -112, 44, 14, AL.bellD, 4);
  box(g, 84, -30, 30, 14, '#c8ccd8', 4); for (const k of [-1, 1]) box(g, 108, -40 + k * 0, 16, 34, '#c8ccd8', 4);
  shaded(g, bevPts(-90, -84, 180, 168, 34), AL.body, [[-90, -84, 180, 16, AL.bodyL], [-90, 60, 180, 24, AL.bodyD], [-90, -84, 18, 168, AL.bodyD]], 6);
  glint(g, -70, -60, 12, 60); for (const [a, b] of [[-72, -70], [64, -70], [-72, 56], [64, 56]]) { oct(g, a + 4, b + 4, 6, '#e8e8f0', 3); fill(g, a + 2, b + 3, 5, 2, '#8a8aa0'); }
  T.line(g, [[50, 40], [66, 48]], 3, AL.bodyD); T.line(g, [[-60, 20], [-50, 34]], 3, AL.bodyD);
  clockFace(g, 62, t, ring);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 92, -10); g.rotate(sx * (ring ? -1.2 : -0.3)); box(g, -8, 0, 16, 46, '#3a3050', 4); oct(g, 0, 52, 12, '#ffffff', 4); g.restore(); }
  g.restore();
  if (ring) { soundWave(g, 110, -150, 1, t, 0.9); soundWave(g, -110, -150, -1, t, 0.9); }
  g.restore();
}
export function alarmSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, ring = 0 } = o, sh = ring ? Math.sin(t * 60) * 0.08 : 0, step = ring ? 0 : Math.sin(t * 8) * 0.4;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(20,10,50,.25)'; g.fillRect(-60, -6, 120, 12);
  for (const k of [1, -1]) { g.save(); g.translate(k * 14, -60); g.rotate(step * k); box(g, -8, 0, 16, 54, '#3a3050', 4); box(g, -8, 46, 32, 14, '#3a3050', 4); g.restore(); }
  g.save(); g.translate(0, -140); g.rotate(sh);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 30, -74); g.rotate(sx * 0.3); shaded(g, bevPts(-22, -26, 44, 36, 10), AL.bell, [[-22, -26, 44, 8, '#ffe88a']], 5); g.restore(); }
  g.save(); g.translate(-40, -10); g.rotate(ring ? 1.3 : 0.25); box(g, -8, 0, 16, 46, '#3a3050', 4); oct(g, 0, 52, 12, '#ffffff', 4); g.restore();
  shaded(g, bevPts(-60, -84, 120, 168, 26), AL.bodyD, [[-60, -84, 120, 16, AL.body]], 6);
  shaded(g, bevPts(-20, -84, 96, 168, 26), AL.body, [[-20, -84, 96, 16, AL.bodyL], [-20, 60, 96, 24, AL.bodyD]], 6);
  glint(g, -6, -60, 10, 54); for (const b of [-70, 56]) { oct(g, 70, b + 4, 6, '#e8e8f0', 3); }
  g.save(); g.translate(30, 0); g.scale(0.72, 1); clockFace(g, 60, t, ring, 1); g.restore();
  box(g, -76, -20, 18, 34, AL.bellD, 4);
  g.restore();
  if (ring) soundWave(g, 100, -150, 1, t, 1);
  g.restore();
}

// ---------- foe: night-light bat (levels 81, 82, 85). A small bat with a lamp belly; dives with a beam of light ----------
const BT = { body: '#6a4ab8', bodyD: '#4a3090', wing: '#8a6ad8', wingD: '#5a40a8', lamp: '#ffe08a' };
function batWing(g, sx, flap) {
  g.save(); g.scale(sx, 1); g.rotate(-flap);
  const wp = [[20, -10], [70, -40], [120, -30], [150, 0], [120, 6], [100, 26], [70, 10], [46, 30], [22, 14]];
  T.poly(g, wp); T.ink(g, BT.wing, 5);
  g.save(); T.poly(g, wp); g.clip(); T.poly(g, [[46, 30], [70, 10], [100, 26], [120, 6], [150, 0], [150, 40], [40, 40]]); T.ink(g, BT.wingD, 0); fill(g, 60, -36, 50, 8, '#a88aec'); g.restore(); T.poly(g, wp); T.ink(g, null, 5);
  for (const a of [70, 110]) T.line(g, [[30, -6], [a, a === 70 ? 10 : 6]], 4, '#4a3090'); T.line(g, [[30, -6], [70, -40]], 4, '#4a3090');
  g.restore();
}
export function batFront(g, o) {
  const { x, y, s = 1, t = 0, dive = 0 } = o, flap = dive ? -0.5 : Math.sin(t * 12) * 0.35, hov = dive ? 0 : Math.sin(t * 4) * 8;
  g.save(); g.translate(x, y + hov); g.scale(s, s);
  if (dive) { g.save(); g.globalAlpha = 0.28; T.poly(g, [[-30, 40], [30, 40], [90, 240], [-90, 240]]); T.ink(g, BT.lamp, 0); g.restore(); }
  batWing(g, -1, flap); batWing(g, 1, flap);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 14, -50], [sx * 36, -86], [sx * 40, -44]]); T.ink(g, BT.body, 5); }
  const bp = bevPts(-42, -56, 84, 100, 22);
  shaded(g, bp, BT.body, [[-42, -56, 84, 12, BT.wing], [-42, -56, 12, 100, BT.bodyD]], 6);
  g.save(); T.poly(g, bp); g.clip(); speckle(g, -42, -56, 84, 100, [BT.bodyD, BT.wing, '#5a3aa0'], 5, 34, 7); g.restore(); T.poly(g, bp); T.ink(g, null, 6);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 18, -54], [sx * 32, -78], [sx * 34, -52]]); T.ink(g, '#ff9ac8', 0); }
  cheeks(g, 0, -8, 28, 12);
  glow(g, 0, 18, 50, BT.lamp, 0.6); oct(g, 0, 18, 22, '#c8a040', 4); oct(g, 0, 18, 16, BT.lamp, 3); T.line(g, [[-6, 24], [-2, 12], [2, 24], [6, 12]], 3, '#e88a20'); fill(g, -10, 6, 6, 6, '#ffffff');
  if (dive) openEyes(g, 0, -24, 16, 9, 1); else { openEyes(g, 0, -24, 16, 9, 0); }
  T.poly(g, [[-8, -6], [-4, 2], [0, -6]]); T.ink(g, '#ffffff', 2); T.poly(g, [[0, -6], [4, 2], [8, -6]]); T.ink(g, '#ffffff', 2);
  g.restore();
}
export function batSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, dive = 0 } = o, flap = dive ? -0.6 : Math.sin(t * 12) * 0.4, hov = dive ? 0 : Math.sin(t * 4) * 8;
  g.save(); g.translate(x, y + hov); g.scale(s * facing, s); g.rotate(dive ? 0.6 : 0);
  if (dive) { g.save(); g.globalAlpha = 0.28; T.poly(g, [[10, 30], [50, 30], [140, 220], [-10, 240]]); T.ink(g, BT.lamp, 0); g.restore(); }
  g.save(); g.translate(-10, -10); batWing(g, -0.6, flap); g.restore();
  T.poly(g, [[-6, -52], [6, -90], [22, -50]]); T.ink(g, BT.body, 5);
  const sp = bevPts(-36, -54, 80, 96, 22);
  shaded(g, sp, BT.body, [[-36, -54, 80, 12, BT.wing], [-36, -54, 14, 96, BT.bodyD]], 6);
  g.save(); T.poly(g, sp); g.clip(); speckle(g, -36, -54, 80, 96, [BT.bodyD, BT.wing, '#5a3aa0'], 9, 30, 7); g.restore(); T.poly(g, sp); T.ink(g, null, 6);
  T.poly(g, [[0, -54], [6, -78], [14, -52]]); T.ink(g, '#ff9ac8', 0);
  glow(g, 20, 20, 44, BT.lamp, 0.6); box(g, 6, 2, 34, 34, '#c8a040', 4); box(g, 11, 7, 24, 24, BT.lamp, 3); T.line(g, [[16, 24], [20, 12], [24, 24], [28, 12]], 3, '#e88a20'); fill(g, 12, 8, 6, 6, '#ffffff'); fill(g, 30, -6, 12, 6, 'rgba(255,110,150,.55)');
  box(g, 18, -36, 18, 18, '#ffffff', 4); fill(g, 28, -32, 8, 10, dive ? '#c82a3a' : INK);
  if (dive) T.line(g, [[12, -46], [38, -38]], 5, INK);
  T.poly(g, [[36, -10], [46, -14], [44, -2]]); T.ink(g, '#ffffff', 2);
  g.save(); g.translate(10, -12); batWing(g, 1, flap); g.restore();
  g.restore();
}

// ---------- foe: shadow blot (levels 83, 84). A puddle of night with big eyes; it stretches tall and hops at Sava ----------
const BL = { ink: '#2e2458', inkL: '#54449a', inkD: '#1a1238', glint: '#8a7ae0' };
// the blot is built from bevelled blocks: a wide puddle, a body and a top bump, with drips; stretch makes it tall and thin
function blotBody(g, w, h, t, drips = true) {
  const wob = Math.sin(t * 5) * 4;
  if (drips) for (const [a, ww, hh] of [[-w * 0.62, w * 0.3, 18], [w * 0.36, w * 0.32, 16]]) { T.poly(g, bevPts(a, -hh, ww, hh + 2, 7)); T.ink(g, BL.ink, 5); }
  T.poly(g, bevPts(-w / 2, -h, w, h, Math.min(w, h) * 0.3)); T.ink(g, BL.ink, 6);
  T.poly(g, bevPts(-w * 0.22, -h - 22 + wob, w * 0.4, 34, 10)); T.ink(g, BL.ink, 6);
  T.poly(g, bevPts(-w / 2 + 4, -h + 4, w - 8, h - 8, Math.min(w, h) * 0.28)); T.ink(g, BL.ink, 0);
  fill(g, -w * 0.32, -h + 10, w * 0.22, 9, BL.inkL); fill(g, -w * 0.4, -h + 26, 9, h * 0.3, BL.inkL); fill(g, w * 0.3, -h * 0.3, 12, 8, BL.glint);
  g.save(); T.poly(g, bevPts(-w / 2 + 4, -h + 4, w - 8, h - 8, Math.min(w, h) * 0.28)); g.clip();
  fill(g, -w / 2, -h * 0.25, w, h * 0.25, BL.inkD);
  for (const [a, b, r] of [[0.2, 0.75, 7], [0.32, 0.5, 5], [-0.28, 0.3, 6]]) { oct(g, w * a, -h * b, r, BL.inkL, 3); fill(g, w * a - r * 0.4, -h * b - r * 0.5, r * 0.5, r * 0.4, '#b8a8ff'); }
  for (const [a, b] of [[-0.15, 0.2], [0.38, 0.85], [-0.36, 0.7]]) T.star4(g, w * a, -h * b, 5, '#d8d0ff');
  g.restore();
}
function blotFace(g, x, y, r, look = 0, grin = 1) {
  for (const sx of [-1, 1]) { oct(g, x + sx * r * 1.25, y, r, '#ffffff', 5); fill(g, x + sx * r * 1.25 + look * r * 0.3 - r * 0.32, y - r * 0.2, r * 0.64, r * 0.78, INK); fill(g, x + sx * r * 1.25 + look * r * 0.3 - r * 0.24, y - r * 0.12, r * 0.24, r * 0.24, '#ffffff'); }
  if (grin) { T.poly(g, [[x - r * 0.9, y + r * 1.2], [x + r * 0.9, y + r * 1.2], [x + r * 0.6, y + r * 1.8], [x - r * 0.6, y + r * 1.8]]); T.ink(g, '#ff7aa8', 4); fill(g, x - r * 0.4, y + r * 1.2, r * 0.3, r * 0.26, '#ffffff'); fill(g, x + r * 0.1, y + r * 1.2, r * 0.3, r * 0.26, '#ffffff'); }
}
export function blotFront(g, o) {
  const { x, y, s = 1, t = 0, jump = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (jump) { g.save(); g.globalAlpha = 0.4; T.poly(g, bevPts(-60, -12, 120, 14, 6)); T.ink(g, BL.inkD, 0); g.restore(); g.translate(0, -70); }
  const w = jump ? 110 : 190, h = jump ? 190 : 90;
  blotBody(g, w, h, t, !jump);
  if (jump) for (const sx of [-1, 1]) { g.save(); g.translate(sx * w / 2, -h * 0.55); g.rotate(sx * -0.6); T.poly(g, bevPts(-10, -40, 22, 46, 8)); T.ink(g, BL.ink, 5); g.restore(); }
  blotFace(g, 0, -h * (jump ? 0.66 : 0.6), jump ? 16 : 18, 0);
  g.restore();
}
export function blotSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, jump = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (jump) { g.save(); g.globalAlpha = 0.4; T.poly(g, bevPts(-60, -12, 120, 14, 6)); T.ink(g, BL.inkD, 0); g.restore(); g.translate(0, -90); g.rotate(0.3); for (const k of [1, 2, 3]) { g.save(); g.globalAlpha = 0.5 / k; T.poly(g, bevPts(-70 - k * 34, -40 + k * 14, 26, 26, 7)); T.ink(g, BL.ink, 0); g.restore(); } }
  const w = jump ? 120 : 200, h = jump ? 170 : 84;
  blotBody(g, w, h, t, !jump);
  if (!jump) { T.poly(g, bevPts(-w / 2 - 50, -26, 70, 26, 8)); T.ink(g, BL.ink, 5); }
  for (const sx of [0.3]) { oct(g, w * sx, -h * 0.62, 17, '#ffffff', 5); fill(g, w * sx + 2, -h * 0.62 - 4, 11, 14, INK); fill(g, w * sx + 4, -h * 0.62 - 2, 4, 4, '#ffffff'); }
  T.poly(g, [[w * 0.12, -h * 0.3], [w * 0.42, -h * 0.3], [w * 0.36, -h * 0.3 + 14]]); T.ink(g, '#ff7aa8', 4);
  g.restore();
}

// ---------- level 82: falling through the dream. Grumpy thunder clouds zap, pillows push aside, stars to collect ----------
export function thunderCloud(g, x, y, s = 1, t = 0, zap = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (zap) {
    const bolt = [[-10, 10], [24, 10], [6, 70], [34, 70], [-14, 170], [2, 96], [-24, 96]];
    glow(g, 4, 90, 110, '#ffe05a', 0.5); T.poly(g, bolt); T.ink(g, '#ffe05a', 5);
  }
  puffCloud(g, 0, 20, 260, zap ? '#6a5a9a' : '#5a5088', 6, '#463c70', '#7a6aae');
  speckle(g, -110, -40, 220, 50, ['#4a4078', '#7a6aae'], 13, 18, 9); cheeks(g, 0, -10, 60, 14);
  const fy = -24;
  if (zap) openEyes(g, 0, fy, 34, 12, 1); else { sleepEyes(g, 0, fy, 34, 20); zzz(g, 110, fy - 40, t); }
  if (zap) { box(g, -24, fy + 22, 48, 16, '#3a1a3a', 4); fill(g, -16, fy + 22, 32, 5, '#ffffff'); } else T.line(g, [[-20, fy + 28], [0, fy + 22], [20, fy + 28]], 5, INK);
  g.restore();
}
export function pillow(g, x, y, s = 1, t = 0, squash = 0) {
  g.save(); g.translate(x, y); g.scale(s * (1 + squash * 0.15), s * (1 - squash * 0.2));
  const pts = [[-90, -40], [-60, -34], [60, -34], [90, -40], [80, 0], [90, 40], [60, 34], [-60, 34], [-90, 40], [-80, 0]];
  T.poly(g, pts); T.ink(g, '#fbe8f4', 6);
  fill(g, -70, 14, 140, 14, '#e8c4dc'); fill(g, -64, -24, 60, 10, '#ffffff');
  g.save(); g.setLineDash([8, 7]); g.strokeStyle = '#d8a8c8'; g.lineWidth = 3; T.poly(g, [[-70, -22], [70, -22], [70, 22], [-70, 22]]); g.stroke(); g.restore();
  g.restore();
}
export function feather(g, x, y, s = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  T.poly(g, [[0, -40], [14, -26], [16, 0], [10, 24], [0, 34], [-10, 24], [-16, 0], [-14, -26]]); T.ink(g, '#ffffff', 4);
  T.line(g, [[0, -34], [0, 44]], 4, '#c8b8e8'); for (const b of [-18, 0, 16]) { T.line(g, [[0, b], [10, b - 8]], 3, '#d8d0f0'); T.line(g, [[0, b], [-10, b - 8]], 3, '#d8d0f0'); }
  g.restore();
}
export function dreamStar(g, x, y, t = 0, s = 1) {
  const k = 1 + Math.sin(t * 6) * 0.08; glow(g, x, y, 50 * s, '#ffe05a', 0.5);
  g.save(); g.translate(x, y); g.scale(s * k, s * k);
  const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = -Math.PI / 2 + i * Math.PI / 5; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  T.poly(g, pts); T.ink(g, '#ffd23f', 5); fill(g, -8, -10, 7, 7, '#fff8d0');
  g.restore();
}
// the end of the fall: a big soft bed to land in
export function landingBed(g, x, y, w) {
  box(g, x, y - 200, 36, 200, C.woodD, 6); box(g, x + w - 36, y - 160, 36, 160, C.woodD, 6);
  shaded(g, [[x + 24, y - 120], [x + w - 24, y - 120], [x + w - 24, y - 40], [x + 24, y - 40]], C.blue, [[x + 24, y - 120, w - 48, 16, '#b4d0ff']], 6);
  for (let i = 0; i < 5; i++) box(g, x + 44 + i * (w - 88) / 5, y - 112, (w - 88) / 5 - 8, 64, [C.pink, C.mint, C.yellow, C.blue, C.pink][i], 4);
  pillow(g, x + 140, y - 140, 0.9);
  box(g, x + 30, y - 40, w - 60, 40, C.wood, 6);
}

// ---------- boss: Night Nightmare (level 85). A big blanket ghost in a night cap with huge brows: more silly than scary ----------
const NM = { cloth: '#5a3a9a', clothL: '#7a5ac0', clothD: '#3e2672', patch: ['#3a7a9a', '#9a3a7a', '#7a8a3a'], cap: '#2a9a8a', capL: '#5ad0b8', brow: '#2a2238', eye: '#ffd23f' };
// quilted blanket: a diamond grid of stitched seams with a puffy light spot in each cell
function quilt(g, x, y, w, h) {
  for (let i = -h; i < w + h; i += 70) { g.save(); g.setLineDash([8, 7]); g.strokeStyle = alpha(NM.clothD, 0.9); g.lineWidth = 4; g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i - h, y + h); g.moveTo(x + i - h, y); g.lineTo(x + i, y + h); g.stroke(); g.restore(); }
  for (let a = x + 35; a < x + w; a += 70) for (let b = y + 20; b < y + h; b += 70) fill(g, a - 6, b - 4, 12, 8, alpha(NM.clothL, 0.6));
}
function patches(g, list) { for (const [x, y, w, h, c] of list) { box(g, x, y, w, h, c, 4); g.save(); g.setLineDash([6, 6]); g.strokeStyle = C.stitch; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.restore(); } }
function nmCap(g, x, y, w, flop, t) {
  T.poly(g, [[x - w / 2, y], [x - w * 0.3, y - w * 0.5], [x + w * 0.15, y - w * 0.62], [x + w * 0.5 + flop * 30, y - w * 0.5], [x + w * 0.6 + flop * 60, y - w * 0.15], [x + w * 0.4, y - w * 0.3], [x + w / 2, y]]); T.ink(g, NM.cap, 6);
  for (const k of [0.2, 0.4]) fill(g, x - w * 0.4 + k * w, y - w * 0.5 + k * 40, w * 0.12, w * 0.4, NM.capL);
  for (const [a, b] of [[-0.3, -0.25], [0.05, -0.4], [0.3, -0.2]]) T.star4(g, x + a * w, y + b * w, 8, '#fff4c8');
  T.poly(g, bevPts(x - w / 2 - 10, y - 20, w + 20, 34, 10)); T.ink(g, C.stitch, 5);
  oct(g, x + w * 0.62 + flop * 60, y - w * 0.12 + Math.sin(t * 3) * 6, 22, C.stitch, 5);
}
function nmFace(g, x, y, mode, t) {
  if (mode === 'sneeze') {
    for (const sx of [-1, 1]) T.line(g, [[x + sx * 90, y - 10], [x + sx * 50, y + 6], [x + sx * 90, y + 20]], 9, INK);
    oct(g, x, y + 80, 34, '#2a1438', 5); fill(g, x - 16, y + 60, 12, 10, '#ffffff');
    for (const sx of [-1, 1]) fill(g, x + sx * 110 - 20, y + 40, 40, 16, 'rgba(255,120,150,.6)');
  } else {
    const look = mode === 'throw' ? 0.4 : 0;
    for (const sx of [-1, 1]) { oct(g, x + sx * 70, y, 42, NM.eye, 6); fill(g, x + sx * 70 - 34, y + 14, 68, 14, '#e0a820'); oct(g, x + sx * 70 + look * 20, y + 2, 18, '#ff8a2a', 0); fill(g, x + sx * 70 - 9 + look * 20, y - 10, 20, 26, INK); fill(g, x + sx * 70 - 4 + look * 20, y - 6, 9, 9, '#ffffff'); fill(g, x + sx * 70 + 6 + look * 20, y + 8, 4, 4, '#ffffff'); }
    for (const sx of [-1, 1]) fill(g, x + sx * 120 - 18, y + 40, 36, 14, 'rgba(255,120,170,.45)');
    T.poly(g, [[x - 80, y + 70], [x + 80, y + 70], [x + 60, y + 116], [x - 60, y + 116]]); T.ink(g, '#2a1438', 5);
    fill(g, x - 44, y + 70, 26, 20, '#ffffff'); fill(g, x + 18, y + 70, 26, 20, '#ffffff'); fill(g, x - 44, y + 86, 26, 4, '#d8d4ec'); fill(g, x + 18, y + 86, 26, 4, '#d8d4ec');
    T.poly(g, [[x - 34, y + 116], [x - 26, y + 98], [x + 26, y + 98], [x + 34, y + 116]]); T.ink(g, '#ff7aa8', 0); fill(g, x - 2, y + 102, 4, 12, '#d0507a');
  }
  // the famous brows: huge, bushy, very expressive
  const up = mode === 'sneeze' ? -20 : mode === 'throw' ? 10 : 0;
  for (const sx of [-1, 1]) { g.save(); g.translate(x + sx * 76, y - 64 + up); g.rotate(sx * (mode === 'throw' ? 0.35 : 0.15)); T.poly(g, bevPts(-62, -20, 124, 40, 12)); T.ink(g, NM.brow, 5); for (const a of [-44, -14, 16, 44]) fill(g, a - 6, -28, 12, 12, NM.brow); for (const a of [-50, -30, -10, 10, 30, 50]) T.line(g, [[a, -12], [a + 8, 8]], 3, '#4a4058'); fill(g, -50, -16, 40, 5, '#5a5070'); g.restore(); }
}
export function nightmareFront(g, o) {
  const { x, y, s = 1, t = 0, mode = 'idle' } = o, bob = Math.sin(t * 2.4) * 10;
  g.save(); g.translate(x, y - 40 + bob); g.scale(s, s);
  g.save(); g.globalAlpha = 0.3; fill(g, -200, 30 - bob, 400, 18, '#120a28'); g.restore();
  // hem: the blanket floats, its bottom edge is a row of square folds that ripple
  const hem = []; for (let i = 0; i <= 8; i++) hem.push([200 - i * 50, -10 + (i % 2 ? -26 : 0) + Math.sin(t * 4 + i) * 6]);
  const body = [[-150, -440], [150, -440], [200, -360], [230, -10], ...hem, [-230, -10], [-200, -360]];
  T.poly(g, body); T.ink(g, NM.cloth, 7);
  g.save(); T.poly(g, body); g.clip(); quilt(g, -240, -440, 480, 460); fill(g, -240, -440, 50, 460, NM.clothD); fill(g, -240, -440, 480, 26, NM.clothL);
  for (const a of [-110, 30, 150]) { fill(g, a, -360, 22, 380, alpha(NM.clothD, 0.55)); fill(g, a + 22, -360, 8, 380, alpha(NM.clothL, 0.5)); }
  patches(g, [[-170, -150, 90, 80, NM.patch[0]], [110, -220, 80, 90, NM.patch[1]], [40, -110, 70, 60, NM.patch[2]]]); g.restore();
  for (const [a, b] of [[-120, -24], [60, -30], [170, -12]]) T.line(g, [[a, b], [a + 6, b + 22], [a - 2, b + 34]], 3, '#8a6ad0');
  // arms are the blanket corners
  const arm = (sx, up) => { g.save(); g.translate(sx * 200, -250); g.rotate(sx * (up ? -2.3 : 0.5)); T.poly(g, [[-30, 0], [30, 0], [44, 130], [-20, 140]]); T.ink(g, NM.cloth, 6); fill(g, -24, 10, 12, 120, NM.clothD); T.poly(g, bevPts(-24, 120, 66, 54, 16)); T.ink(g, NM.clothL, 6); g.save(); g.setLineDash([6, 5]); g.strokeStyle = C.stitch; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 130); g.lineTo(32, 130); g.stroke(); g.restore(); box(g, 30, 132, 20, 26, NM.clothL, 4); g.restore(); };
  arm(-1, false); arm(1, mode === 'throw');
  if (mode === 'throw') { g.save(); g.translate(320, -520); alarmFront(g, { x: 0, y: 0, s: 0.5, t, ring: 1 }); g.restore(); }
  nmFace(g, 0, -300, mode, t);
  nmCap(g, -10, -430, 300, 0, t);
  if (mode === 'sneeze') {
    puffCloud(g, 200, -200, 240, '#f4f0ff', 6); T.ttext(g, 'АПЧХИ!', 200, -246, { size: 46, fill: '#ff7aa8', stroke: 9 });
    feather(g, -260, -380, 1, -0.6); feather(g, 280, -100, 0.9, 0.8); feather(g, -120, -520, 0.8, 0.3);
    T.star4(g, 0, -560, 34 + Math.sin(t * 8) * 6, '#ffd23f');
  }
  g.restore();
}
export function nightmareSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, mode = 'idle' } = o, bob = Math.sin(t * 2.4) * 10;
  g.save(); g.translate(x, y - 40 + bob); g.scale(s * facing, s);
  g.save(); g.globalAlpha = 0.3; fill(g, -150, 30 - bob, 300, 18, '#120a28'); g.restore();
  const hem = []; for (let i = 0; i <= 6; i++) hem.push([150 - i * 60, -10 + (i % 2 ? -24 : 0) + Math.sin(t * 4 + i) * 6]);
  // leans forward, the back trails like a cape
  const body = [[-80, -440], [110, -440], [170, -340], [160, -10], ...hem, [-260, -40], [-200, -200], [-150, -380]];
  T.poly(g, body); T.ink(g, NM.cloth, 7);
  g.save(); T.poly(g, body); g.clip(); quilt(g, -280, -440, 480, 460); fill(g, -280, -440, 90, 460, NM.clothD); fill(g, -280, -440, 480, 26, NM.clothL);
  for (const a of [-150, -20]) { fill(g, a, -360, 22, 380, alpha(NM.clothD, 0.55)); fill(g, a + 22, -360, 8, 380, alpha(NM.clothL, 0.5)); }
  patches(g, [[-190, -200, 80, 80, NM.patch[0]], [-60, -120, 70, 60, NM.patch[2]]]); g.restore();
  g.save(); g.translate(90, -250); g.rotate(mode === 'throw' ? -2.4 : 0.2); T.poly(g, [[-30, 0], [30, 0], [44, 130], [-20, 140]]); T.ink(g, NM.cloth, 6); T.poly(g, bevPts(-24, 120, 66, 54, 16)); T.ink(g, NM.clothL, 6); g.restore();
  if (mode === 'throw') { g.save(); g.translate(150, -560); alarmSide(g, { x: 0, y: 0, s: 0.5, t, ring: 1 }); g.restore(); }
  // profile face: one eye, a big brow, a nose bump, a grin
  const fy = -300;
  T.poly(g, bevPts(150, fy + 10, 46, 40, 12)); T.ink(g, NM.clothL, 5);
  if (mode === 'sneeze') { T.line(g, [[110, fy - 10], [70, fy + 6], [110, fy + 20]], 9, INK); oct(g, 130, fy + 86, 26, '#2a1438', 5); }
  else { oct(g, 90, fy, 40, NM.eye, 6); fill(g, 96, fy - 12, 24, 28, INK); fill(g, 102, fy - 8, 8, 8, '#ffffff'); T.poly(g, [[60, fy + 70], [160, fy + 70], [140, fy + 110], [70, fy + 110]]); T.ink(g, '#2a1438', 5); fill(g, 120, fy + 70, 22, 18, '#ffffff'); }
  g.save(); g.translate(90, fy - 66 + (mode === 'sneeze' ? -18 : 0)); g.rotate(mode === 'throw' ? 0.3 : 0.12); T.poly(g, bevPts(-66, -20, 132, 40, 12)); T.ink(g, NM.brow, 5); for (const a of [-44, -14, 16, 44]) fill(g, a - 6, -28, 12, 12, NM.brow); g.restore();
  g.save(); g.scale(-1, 1); nmCap(g, 0, -430, 260, 1, t); g.restore();
  if (mode === 'sneeze') { puffCloud(g, 300, -260, 220, '#f4f0ff', 6); g.save(); g.translate(300, -300); g.scale(facing, 1); T.ttext(g, 'АПЧХИ!', 0, 0, { size: 42, fill: '#ff7aa8', stroke: 9 }); g.restore(); feather(g, 260, -120, 0.9, 0.8); feather(g, 360, -420, 0.8, -0.4); }
  g.restore();
}
// hiding in the wardrobe: only the brows and eyes peek out of the dark gap
export function nightmarePeek(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  wardrobe(g, -170, 0, 340, 560);
  box(g, -20, -520, 40, 480, '#120a24', 4);
  g.save(); g.beginPath(); g.rect(-20, -520, 40, 480); g.clip(); g.restore();
  for (const sx of [-1, 1]) { oct(g, sx * 40, -330, 22, NM.eye, 5); fill(g, sx * 40 - 6, -336, 12, 14, INK); }
  g.save(); g.translate(0, -372); T.poly(g, bevPts(-90, -16, 180, 30, 10)); T.ink(g, NM.brow, 5); g.restore();
  g.restore();
}
export function heartIcon(g, x, y, r, full = 1) { T.poly(g, [[x - r, y - r * 0.5], [x - r * 0.5, y - r], [x, y - r * 0.6], [x + r * 0.5, y - r], [x + r, y - r * 0.5], [x + r, y], [x, y + r], [x - r, y]]); T.ink(g, full ? '#ff4a6a' : '#4a3a5a', 5); if (full) fill(g, x - r * 0.7, y - r * 0.6, r * 0.35, r * 0.3, '#ffb0c0'); }
