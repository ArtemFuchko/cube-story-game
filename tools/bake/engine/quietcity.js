// World «Тихе місто»: a dark underground city that listens. Our own world: kids should feel the link to the deep-dark caves
// they know (near-black teal, glowing cyan spots, dark slate stone, blue lantern flames), but every mob is our own design.
// Feet at (x, y); side views face +x when facing = 1.
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';
import * as C from '/engine/cave.js';

export const INK = '#0c1418';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
export const Q = { slate: '#3a3e48', slateD: '#2a2d35', slateL: '#545a66', moss: '#0f2e36', mossD: '#0a1f26', cyan: '#3ff0ff', cyanD: '#1aa8c0', flame: '#7ad8ff', stone: '#1f3a42', stoneD: '#152a30', stoneL: '#2f5864' };

// glowing cyan specks on dark moss: the look kids recognise from the deep caves
function specks(g, x, y, w, h, seed, n, t = 0) { const r = rnd(seed); for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, sz = 6 + Math.floor(r() * 3) * 4, k = 0.6 + 0.4 * Math.sin(t * 3 + i); fill(g, px, py, sz, sz, alpha(Q.cyan, k)); } }

// ---------- background layers ----------
// lighter than a real deep cave: kids play outside on a phone, so the sky must stay clearly lighter than the dark slate platforms
export function quietSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#173840', '#21505a', '#2a6068', '#245460']); g.fillRect(0, 0, 1920, h);
  const r = rnd(5); g.fillStyle = '#10262e';
  g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= 1920; x += 64) { const d = 30 + r() * 50; g.lineTo(x, d); if (r() < 0.3) { g.lineTo(x + 16, d + 60 + r() * 60); g.lineTo(x + 32, d); } } g.lineTo(1920, 0); g.closePath(); g.fill();
  const a = rnd(13); for (let i = 0; i < 46; i++) { const x = (a() * 1920 + t * 14) % 1920, y = (a() * h - t * 22 + h) % h, sz = 4 + Math.floor(a() * 2) * 4, k = 0.35 + 0.35 * Math.sin(t * 2 + i); fill(g, x, y, sz, sz, alpha(Q.cyan, k)); }
}
function farTower(g, x, w, h, base, seed) {
  const r = rnd(seed), top = base - h, col = '#1a3c46';
  g.fillStyle = col; g.fillRect(x, top, w, h);
  g.fillRect(x + w * 0.2, top - 40, w * 0.6, 40); g.fillRect(x + w * 0.35, top - 70, w * 0.3, 30);
  for (let k = 0; k < w - 30; k += 46) { const wy = top + 40 + Math.floor(r() * 3) * 70; g.fillStyle = r() < 0.45 ? alpha(Q.cyan, 0.45) : '#12303a'; g.fillRect(x + 16 + k, wy, 20, 34); g.fillRect(x + 16 + k, wy - 8, 20, 8); }
}
export function quietFar(g, t, base = 700) {
  const r = rnd(7);
  for (let x = -60; x < 1960;) { const w = 150 + r() * 130, h = 260 + r() * 300; farTower(g, x, w, h, base, 30 + x); x += w + 50 + r() * 40; }
  // the great gate in the middle: an old arch, wide like the boss
  const gx = 960; g.fillStyle = '#163640';
  g.beginPath(); g.moveTo(gx - 260, base); g.lineTo(gx - 260, base - 380); g.lineTo(gx - 180, base - 470); g.lineTo(gx + 180, base - 470); g.lineTo(gx + 260, base - 380); g.lineTo(gx + 260, base); g.lineTo(gx + 160, base); g.lineTo(gx + 160, base - 320); g.lineTo(gx + 110, base - 370); g.lineTo(gx - 110, base - 370); g.lineTo(gx - 160, base - 320); g.lineTo(gx - 160, base); g.closePath(); g.fill();
  g.fillStyle = alpha(Q.cyan, 0.3); g.fillRect(gx - 60, base - 452, 120, 16);
  g.fillStyle = '#183842'; g.fillRect(0, base, 1920, 1080 - base);
}
export function lantern(g, x, y, t, chain = 0) {
  if (chain) T.line(g, [[x, y - chain], [x, y - 8]], 5, '#2a2d35');
  box(g, x - 22, y - 8, 44, 10, '#2a2d35', 5); box(g, x - 18, y, 36, 46, '#2a2d35', 5);
  const f = 0.85 + 0.15 * Math.sin(t * 7 + x);
  fill(g, x - 11, y + 8, 22, 30, Q.flame); fill(g, x - 5, y + 16 + (1 - f) * 6, 10, 18, '#e8fbff');
  box(g, x - 22, y + 44, 44, 10, '#2a2d35', 5); glow(g, x, y + 24, 110, Q.flame, 0.4 * f);
}
export function candle(g, x, y, t, h = 34) {
  box(g, x - 9, y - h, 18, h, '#cfd6dc', 4); T.line(g, [[x, y - h], [x, y - h - 8]], 3, INK);
  const f = Math.sin(t * 9 + x) * 2; T.poly(g, [[x - 7, y - h - 8], [x + f, y - h - 30], [x + 7, y - h - 8]]); T.ink(g, Q.flame, 3); glow(g, x, y - h - 18, 46, Q.flame, 0.5);
}
function slatePillar(g, x, groundY, h, w = 100) {
  for (let k = 0; k < h; k += 64) { const xx = x - w / 2; box(g, xx, groundY - k - 64, w, 64, k % 128 ? '#2c4650' : '#284049', 5); fill(g, xx + 10, groundY - k - 56, 14, 48, '#36565f'); }
  box(g, x - w / 2 - 14, groundY - h - 30, w + 28, 30, '#30505a', 5);
}
export function quietMid(g, t, groundY) {
  for (const [x, h] of [[120, 420], [880, 260], [1380, 380], [1820, 460]]) slatePillar(g, x, groundY, h);
  // moss creeping up the pillars, glowing specks on it
  for (const [x, h] of [[120, 140], [1380, 180], [1820, 120]]) { box(g, x - 50, groundY - h, 100, h, Q.moss, 0); specks(g, x - 44, groundY - h + 6, 80, h - 12, x, 5, t); }
  for (const [x, y, c] of [[340, 210, 210], [980, 170, 170], [1600, 230, 230]]) lantern(g, x, y, t, c);
}
export function groundStrip(g, groundY, x0 = -10, x1 = 1930) {
  for (let x = x0; x < x1; x += 96) tile(g, 'slateTop', x, groundY, 1);
  for (let x = x0; x < x1; x += 96) for (let y = groundY + 96; y < 1080; y += 96) tile(g, 'slate', x, y, 1);
  T.line(g, [[x0, groundY], [x1, groundY]], 6, INK);
}
export function quietCavern(g, t, h = 1080) { quietSky(g, t, h); quietFar(g, t, 760); quietMid(g, t, 960); }

// ---------- tiles (96 px at scale 1) ----------
// platforms are dark neutral slate with a bright cyan top: they must read against the teal sky at a glance
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); const S = 96, lw = 5;
  if (kind === 'slate' || kind === 'slateTop') {
    box(g, 0, 0, S, S, Q.slate, lw); for (let r = 0; r < 3; r++) fill(g, 3, 4 + r * 32, S - 6, 4, Q.slateD); for (const [a, b] of [[20, 12], [60, 44], [30, 76]]) fill(g, a, b, 18, 6, Q.slateL);
    if (kind === 'slateTop') { fill(g, 3, 3, S - 6, 16, '#1d6a78'); fill(g, 3, 3, S - 6, 5, Q.cyanD); for (const k of [8, 38, 68]) fill(g, k, 19, 16, 10, '#1d6a78'); specks(g, 6, 4, S - 20, 12, 5, 3, t); }
  } else if (kind === 'mossTop') {
    box(g, 0, 0, S, S, Q.slate, lw); for (const [a, b] of [[20, 70], [60, 84]]) fill(g, a, b, 18, 6, Q.slateL);
    const M = '#1f7484', ML = '#2a93a6';
    fill(g, 3, 3, S - 6, 46, M); for (const k of [4, 30, 58, 80]) fill(g, k, 49, 14, 10 + (k % 3) * 6, M);
    for (const k of [0, 24, 48, 72]) { T.poly(g, [[k + 2, 4], [k + 2, -12], [k + 10, -12], [k + 10, -20], [k + 20, -20], [k + 20, 4]]); T.ink(g, ML, 4); }
    fill(g, 3, 3, S - 6, 6, ML); specks(g, 6, 8, S - 20, 38, 17, 7, t);
  } else if (kind === 'rugTop') {
    box(g, 0, 0, S, S, Q.slate, lw); for (const [a, b] of [[20, 52], [60, 76]]) fill(g, a, b, 18, 6, Q.slateL);
    box(g, -2, -6, S + 4, 34, '#8a93a8', 5); fill(g, 4, 0, S - 8, 6, '#b4bccc'); fill(g, 4, 12, S - 8, 6, '#5a6a9a');
    for (let k = 8; k < S - 8; k += 24) { T.poly(g, [[k, 15], [k + 8, 9], [k + 16, 15], [k + 8, 21]]); T.ink(g, '#c8d0e0', 0); }
    for (let k = 4; k < S; k += 12) fill(g, k, 28, 5, 8, '#8a93a8');
  } else if (kind === 'ledge') {
    box(g, 0, 0, S, 40, Q.slate, lw); fill(g, 3, 3, S - 6, 10, '#1d6a78'); fill(g, 3, 3, S - 6, 4, Q.cyanD); fill(g, 14, 22, 20, 6, Q.slateL);
    for (const [k, h] of [[12, 22], [50, 34], [76, 16]]) { box(g, k, 40, 10, h, '#1a5866', 3); fill(g, k + 2, 40 + h - 8, 6, 6, alpha(Q.cyan, 0.8)); }
  } else if (kind === 'brick') {
    box(g, 0, 0, S, S, Q.slateD, lw); g.save(); g.beginPath(); g.rect(3, 3, S - 6, S - 6); g.clip();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = r % 2 ? 16 : 0; fill(g, c * 34 + off - 30 + 4, r * 24 + 4, 28, 16, r % 2 ? '#3a4250' : '#424a58'); }
    fill(g, 40, 30, 10, 10, alpha(Q.cyan, 0.7)); g.restore();
  } else if (kind === 'shelf') {
    box(g, 0, 0, S, S, '#3b2e2a', lw); fill(g, 3, 44, S - 6, 8, '#2a201d');
    const r = rnd(41); for (const by of [8, 54]) { let bx = 8; while (bx < S - 14) { const w = 8 + Math.floor(r() * 3) * 4, h = 26 + Math.floor(r() * 3) * 4; fill(g, bx, by + 34 - h, w, h, ['#3e5a8a', '#5a6a7a', '#2f7080', '#6a5a7a', '#8a9aa8'][Math.floor(r() * 5)]); fill(g, bx, by + 34 - h + 6, w, 3, '#c8d0d8'); bx += w + 2; } }
  } else if (kind === 'bridge') {
    box(g, 0, 0, S, 30, '#4a3a30', lw); for (const k of [24, 48, 72]) fill(g, k, 3, 4, 24, '#2e231d'); fill(g, 3, 3, S - 6, 5, '#6a5444');
    for (const k of [10, 82]) box(g, k - 4, 30, 8, 14, '#2a2d35', 3);
  } else if (kind === 'rug') { box(g, 0, 0, S, S * 0.3, '#7c8794', lw); fill(g, 6, 8, S - 12, 6, '#a6b0bc'); }
  g.restore();
}

// ---------- boss: Silent Guardian ----------
// old-stone giant, three times Sava's height: white eyes without pupils, shell-ears that glow when he hears,
// a lantern heart in a stone cage, cyan moss on the shoulders. listen: 0..1 (ears + heart flare), angry: faster pulse.
function stonePlate(g, pts, col, light) { T.poly(g, pts); T.ink(g, col, 7); if (light) { g.save(); T.poly(g, pts); g.clip(); const [x0, y0] = pts[0]; fill(g, x0, y0, 600, 14, light); g.restore(); } }
function whiteEye(g, x, y, w, h, t) { glow(g, x + w / 2, y + h / 2, w * 1.4, '#e8fbff', 0.5); T.poly(g, [[x, y + h * 0.3], [x + w * 0.25, y], [x + w, y], [x + w, y + h * 0.7], [x + w * 0.75, y + h], [x, y + h]]); T.ink(g, '#f4fdff', 5); }
function shellEar(g, x, y, s, dir, glowK) {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  T.poly(g, [[0, 0], [70, -40], [130, -130], [120, -200], [80, -150], [40, -90], [0, -60]]); T.ink(g, Q.stoneL, 6);
  T.poly(g, [[20, -20], [70, -60], [104, -130], [80, -120], [44, -80], [16, -50]]); T.ink(g, alpha(Q.cyan, 0.35 + 0.6 * glowK), 0);
  if (glowK > 0.05) glow(g, 70, -90, 120, Q.cyan, 0.5 * glowK);
  g.restore();
}
function lanternHeart(g, x, y, t, k) {
  const pulse = 0.6 + 0.4 * Math.sin(t * (4 + k * 6));
  glow(g, x, y, 150 + k * 60, Q.cyan, 0.45 * pulse + 0.2 * k);
  T.poly(g, [[x - 60, y - 70], [x + 60, y - 70], [x + 74, y], [x + 60, y + 70], [x - 60, y + 70], [x - 74, y]]); T.ink(g, '#0a2a30', 6);
  fill(g, x - 40, y - 46, 80, 92, alpha(Q.cyan, 0.5 + 0.4 * pulse)); fill(g, x - 18, y - 30, 36, 60, '#e8fdff');
  for (const dx of [-36, 0, 36]) box(g, x + dx - 8, y - 78, 16, 156, Q.stoneD, 5);
}
// roar: the jaw drops, the throat glows like the lantern heart, stone teeth top and bottom
const fang = (g, x, y, w, h) => { T.poly(g, [[x, y], [x + w, y], [x + w / 2, y + h]]); T.ink(g, '#d8e2e6', 4); };
function roarMouthFront(g, hy, r, t) {
  const drop = 40 + r * 70, pulse = 0.75 + 0.25 * Math.sin(t * 30);
  T.poly(g, [[-96, hy - 34], [96, hy - 34], [84, hy + drop], [-84, hy + drop]]); T.ink(g, '#06181c', 6);
  glow(g, 0, hy + drop * 0.4, 150, Q.cyan, 0.7 * pulse); fill(g, -50, hy - 10, 100, drop - 6, alpha(Q.cyan, 0.55 * pulse)); fill(g, -24, hy, 48, drop - 24, '#e8fdff');
  for (let i = 0; i < 5; i++) fang(g, -82 + i * 34, hy - 34, 28, 26);
  stonePlate(g, [[-92, hy + drop], [92, hy + drop], [82, hy + drop + 36], [-82, hy + drop + 36]], Q.stoneD);
  for (let i = 0; i < 4; i++) { const bx = -70 + i * 42; T.poly(g, [[bx, hy + drop + 2], [bx + 26, hy + drop + 2], [bx + 13, hy + drop - 22]]); T.ink(g, '#d8e2e6', 4); }
}
function roarMouthSide(g, hy, r, t) {
  const drop = 30 + r * 80, pulse = 0.75 + 0.25 * Math.sin(t * 30);
  T.poly(g, [[190, hy - 28], [334, hy - 30], [352, hy + drop], [204, hy + 24]]); T.ink(g, '#06181c', 6);
  glow(g, 300, hy + drop * 0.4, 140, Q.cyan, 0.7 * pulse); T.poly(g, [[230, hy - 12], [330, hy - 14], [340, hy + drop - 10], [236, hy + 18]]); T.ink(g, alpha(Q.cyan, 0.6 * pulse), 0);
  for (let i = 0; i < 4; i++) fang(g, 216 + i * 30, hy - 28, 24, 22);
  g.save(); g.translate(204, hy + 24); g.rotate(0.12 + r * 0.32);
  stonePlate(g, [[0, 0], [150, -10], [150, 30], [0, 34]], Q.stoneD);
  for (let i = 0; i < 4; i++) { const bx = 20 + i * 30; T.poly(g, [[bx, -4], [bx + 22, -6], [bx + 11, -26]]); T.ink(g, '#d8e2e6', 4); }
  g.restore();
}
// the forward roar: stone-shaking rings fly ahead of the mouth; k 0..1 = how far the front ring got.
// Rings sit at head height, so a hero who crouches (▼) slips under them.
export function roarWave(g, x, y, dir, k, len = 900) {
  for (let i = 0; i < 5; i++) {
    const p = Math.max(0, Math.min(1, k * 1.25 - i * 0.12)); if (p <= 0) continue;
    const cx = x + dir * p * len, h = 70 + p * 120, w = 26 + p * 30, a = 1 - p * 0.75;
    const pts = [[cx - dir * w, y - h], [cx, y - h * 0.55], [cx + dir * w * 0.6, y], [cx, y + h * 0.55], [cx - dir * w, y + h]];
    g.save(); g.globalAlpha = a; T.line(g, pts, 26, INK); T.line(g, pts, 16, i % 2 ? Q.cyan : '#e8f6ff'); T.line(g, pts, 5, '#ffffff'); g.restore();
  }
  // shaken air: short streaks and stone dust in the roar
  const r = rnd(77); for (let i = 0; i < 22; i++) { const p = r() * k, sx = x + dir * p * len, sy = y + (r() - 0.5) * 220 * p + 20;
    g.save(); g.globalAlpha = 0.8 * (1 - p); T.line(g, [[sx, sy], [sx + dir * (40 + r() * 60), sy]], 6, '#bff8ff'); fill(g, sx + dir * 20, sy + 30, 10, 10, Q.stoneL); g.restore(); }
  glow(g, x + dir * 40, y, 160, Q.cyan, 0.5 * (1 - k * 0.6));
}
// the roar seen from the front: square rings rush out of the mouth towards the viewer
export function roarFront(g, x, y, k) {
  for (let i = 0; i < 3; i++) { const p = (k + i / 3) % 1, w = 70 + p * 170, h = 40 + p * 110;
    g.save(); g.globalAlpha = 0.85 * (1 - p); g.lineWidth = 16; g.strokeStyle = INK; g.strokeRect(x - w, y - h, w * 2, h * 2); g.lineWidth = 8; g.strokeStyle = i % 2 ? Q.cyan : '#e8f6ff'; g.strokeRect(x - w, y - h, w * 2, h * 2); g.restore(); }
}

export function guardianFront(g, o) {
  const { x, y, s = 1, t = 0, listen = 0, angry = 0, roar = 0 } = o, br = Math.sin(t * 1.6) * 6, k = Math.max(listen, angry, roar);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-300, -10, 600, 20);
  // legs: short, heavy
  for (const sx of [-1, 1]) { stonePlate(g, [[sx * 40, -300], [sx * 140, -300], [sx * 150, -60], [sx * 30, -60]], Q.stone, Q.stoneL); stonePlate(g, [[sx * 18, -70], [sx * 170, -70], [sx * 180, 0], [sx * 8, 0]], Q.stoneD); }
  // torso: hunched stone chest, cyan moss on the shoulders
  const TORSO = [[-230, -300], [-270, -620 + br], [-190, -770 + br], [190, -770 + br], [270, -620 + br], [230, -300]];
  stonePlate(g, TORSO, Q.stone, Q.stoneL);
  g.save(); T.poly(g, TORSO); g.clip(); fill(g, -280, -780, 70, 500, Q.stoneD); fill(g, -200, -460, 400, 16, Q.stoneD); T.line(g, [[-160, -700], [-110, -620], [-140, -540]], 6, Q.stoneD); T.line(g, [[150, -380], [110, -330]], 6, Q.stoneD); g.restore();
  for (const sx of [-1, 1]) { box(g, sx * 200 - 70, -790 + br, 140, 60, Q.moss, 6); specks(g, sx * 200 - 60, -784 + br, 120, 46, 11 + sx, 6, t); }
  lanternHeart(g, 0, -560 + br, t, k);
  // arms hang down to the knees, big block fists
  for (const sx of [-1, 1]) {
    stonePlate(g, [[sx * 250, -740 + br], [sx * 340, -720 + br], [sx * 350, -470], [sx * 270, -470]], Q.stone, Q.stoneL);
    stonePlate(g, [[sx * 270, -480], [sx * 356, -480], [sx * 366, -230], [sx * 280, -230]], Q.stoneD);
    stonePlate(g, [[sx * 250, -240], [sx * 390, -240], [sx * 396, -110], [sx * 244, -110]], Q.stone, Q.stoneL);
    for (let i = 0; i < 3; i++) fill(g, sx * 262 + (sx > 0 ? i * 44 : -i * 44 - 34), -232, 34, 10, Q.stoneD);
  }
  // head sunk between the shoulders: heavy brow, white eyes, shell ears
  const hy = -760 + br;
  shellEar(g, -150, hy - 60, 1, -1, k); shellEar(g, 150, hy - 60, 1, 1, k);
  stonePlate(g, [[-140, hy + 20], [-160, hy - 140], [-110, hy - 220], [110, hy - 220], [160, hy - 140], [140, hy + 20]], Q.stone, Q.stoneL);
  stonePlate(g, [[-150, hy - 150], [150, hy - 150], [140, hy - 112], [-140, hy - 112]], Q.stoneD);
  whiteEye(g, -110, hy - 112, 80, 52, t); whiteEye(g, 30, hy - 112, 80, 52, t);
  if (roar > 0) roarMouthFront(g, hy, roar, t);
  else { stonePlate(g, [[-90, hy - 30], [90, hy - 30], [80, hy + 10], [-80, hy + 10]], Q.stoneD); for (let i = 0; i < 4; i++) fill(g, -70 + i * 42, hy - 22, 26, 14, '#9aa8b0'); }
  T.line(g, [[60, hy - 200], [40, hy - 160]], 5, Q.stoneD); specks(g, -90, hy - 214, 180, 20, 21, 4, t);
  g.restore();
}
export function guardianSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, listen = 0, angry = 0, roar = 0 } = o, br = Math.sin(t * 1.6) * 6, k = Math.max(listen, angry, roar);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-300, -10, 600, 20);
  // back arm, back leg
  stonePlate(g, [[-40, -720 + br], [40, -720 + br], [70, -470], [-10, -470]], Q.stoneD); stonePlate(g, [[0, -480], [90, -480], [120, -230], [30, -230]], Q.stoneD);
  stonePlate(g, [[-120, -300], [-20, -300], [-10, -60], [-130, -60]], Q.stoneD); stonePlate(g, [[-150, -70], [10, -70], [20, 0], [-160, 0]], Q.stoneD);
  // torso hunched forward, crystal moss on the back
  const TORSO = [[-200, -300], [-260, -560 + br], [-180, -760 + br], [120, -770 + br], [220, -620 + br], [190, -300]];
  stonePlate(g, TORSO, Q.stone, Q.stoneL);
  g.save(); T.poly(g, TORSO); g.clip(); fill(g, -270, -780, 80, 500, Q.stoneD); fill(g, -200, -460, 400, 16, Q.stoneD); g.restore();
  for (const [bx, by, h] of [[-230, -620, 90], [-190, -720, 110], [-130, -780, 80]]) { T.poly(g, [[bx - 20, by + br], [bx + 20, by + br], [bx + 8, by - h + br], [bx - 8, by - h + br]]); T.ink(g, Q.cyanD, 5); glow(g, bx, by - h / 2 + br, 50, Q.cyan, 0.4); }
  box(g, -60, -800 + br, 200, 50, Q.moss, 6); specks(g, -50, -796 + br, 180, 40, 31, 5, t);
  lanternHeart(g, 150, -560 + br, t, k);
  // front leg
  stonePlate(g, [[10, -300], [120, -300], [130, -60], [20, -60]], Q.stone, Q.stoneL); stonePlate(g, [[0, -70], [190, -70], [200, 0], [-10, 0]], Q.stoneD);
  // head pushed forward, ear on the side, one white eye
  const hy = -730 + br;
  stonePlate(g, [[60, hy + 30], [40, hy - 150], [90, hy - 220], [290, hy - 200], [330, hy - 120], [320, hy + 30]], Q.stone, Q.stoneL);
  stonePlate(g, [[150, hy - 150], [330, hy - 140], [326, hy - 104], [150, hy - 112]], Q.stoneD);
  whiteEye(g, 220, hy - 104, 80, 52, t);
  if (roar > 0) roarMouthSide(g, hy, roar, t);
  else { stonePlate(g, [[200, hy - 20], [326, hy - 24], [318, hy + 20], [200, hy + 20]], Q.stoneD); for (let i = 0; i < 3; i++) fill(g, 220 + i * 34, hy - 12, 22, 14, '#9aa8b0'); }
  shellEar(g, 100, hy - 70, 1.05, -1, k);
  // front arm hanging forward with the block fist
  stonePlate(g, [[90, -720 + br], [190, -700 + br], [230, -470], [140, -470]], Q.stone, Q.stoneL);
  stonePlate(g, [[150, -480], [240, -480], [270, -240], [180, -240]], Q.stone);
  stonePlate(g, [[150, -250], [300, -250], [310, -110], [150, -110]], Q.stone, Q.stoneL);
  g.restore();
}

// ---------- sound: footstep waves and the «heard you» ear icon (no text in the game, only these) ----------
// k: 0..1 how far the wave has spread; square rings fit the angular style
export function soundWave(g, x, y, k, big = 1) {
  for (let i = 0; i < 3; i++) { const p = (k + i / 3) % 1, w = (40 + p * 150) * big, h = (20 + p * 90) * big;
    g.save(); g.globalAlpha = (1 - p) * 0.95; T.line(g, [[x - w, y - 4], [x - w, y - h], [x - w * 0.5, y - h * 1.25], [x + w * 0.5, y - h * 1.25], [x + w, y - h], [x + w, y - 4]], 14, INK); T.line(g, [[x - w, y - 4], [x - w, y - h], [x - w * 0.5, y - h * 1.25], [x + w * 0.5, y - h * 1.25], [x + w, y - h], [x + w, y - 4]], 7, Q.cyan); g.restore(); }
}
// the same shell ear the Silent Guardian has, so kids link «ear» with «he heard you»
export function earIcon(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y + Math.sin(t * 8) * 4); g.scale(s, s);
  T.poly(g, [[-46, -46], [46, -46], [46, 34], [12, 34], [0, 52], [-12, 34], [-46, 34]]); T.ink(g, '#f4fdff', 5);
  g.translate(-10, 0); T.poly(g, [[-18, -32], [10, -32], [26, -16], [26, 4], [10, 14], [6, 26], [-10, 26], [-6, 10], [-18, 2]]); T.ink(g, Q.cyanD, 4);
  T.poly(g, [[-6, -18], [8, -18], [14, -8], [8, 0], [-4, 2]]); T.ink(g, '#0a2a30', 0);
  for (const d of [0, 1]) T.line(g, [[32 + d * 8, -20 - d * 6], [38 + d * 10, -6], [32 + d * 8, 8 + d * 6]], 5, Q.cyanD);
  g.restore();
}

// ---------- Вусики-слухачі: a sleepy slate stump with two feeler-whiskers that hear footsteps ----------
// hear: 0 asleep (whiskers droop, eyes shut), 1 heard (whiskers stand up and glow, eyes open)
function feeler(g, x0, y0, dir, hear, t, len = 1, P = { on: '#2ad0e0', off: '#1d6a78', tipOn: '#bff8ff', tipOff: Q.cyanD, glow: Q.cyan }) {
  const wob = Math.sin(t * (hear ? 14 : 2) + dir) * (hear ? 0.18 : 0.06);
  let x = x0, y = y0, a = dir * (0.9 - hear * 0.75) + wob; const pts = [[x, y]];
  for (let i = 0; i < 4; i++) { const seg = 26 * len; x += Math.sin(a) * seg; y -= Math.cos(a) * seg; pts.push([x, y]); a += dir * (0.28 - hear * 0.2); }
  T.line(g, pts, 16, INK); T.line(g, pts, 9, hear ? P.on : P.off);
  const [ex, ey] = pts[pts.length - 1]; box(g, ex - 12, ey - 12, 24, 24, hear ? P.tipOn : P.tipOff, 5);
  glow(g, ex, ey, hear ? 70 : 34, P.glow, hear ? 0.7 : 0.35);
}
export function listenerFront(g, o) {
  const { x, y, s = 1, t = 0, hear = 0 } = o, sq = hear ? Math.sin(t * 20) * 3 : 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-62, -8, 124, 14);
  feeler(g, -26, -92, -1, hear, t); feeler(g, 26, -92, 1, hear, t + 1);
  box(g, -56, -96 - sq, 112, 96 + sq, Q.slate, 6);
  fill(g, -50, -90 - sq, 100, 6, Q.slateL); for (const [a, b] of [[-40, -34], [12, -20]]) fill(g, a, b, 22, 6, Q.slateD);
  box(g, -60, -104 - sq, 120, 26, '#1d6a78', 5); for (const k of [-50, -14, 22]) fill(g, k, -78 - sq, 16, 10, '#1d6a78'); specks(g, -52, -100 - sq, 100, 16, 7, 3, t);
  if (hear) { for (const ex of [-24, 24]) { box(g, ex - 14, -62, 28, 24, '#f4fdff', 4); fill(g, ex - 6, -54, 12, 12, '#0a2a30'); } }
  else for (const ex of [-24, 24]) T.line(g, [[ex - 12, -48], [ex + 12, -48]], 6, INK);
  g.restore();
}
export function listenerSide(g, o) {
  const { x, y, s = 1, t = 0, hear = 0, facing = 1 } = o, sq = hear ? Math.sin(t * 20) * 3 : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-56, -8, 112, 14);
  feeler(g, -10, -92, -1, hear, t + 1, 0.92);
  box(g, -46, -96 - sq, 92, 96 + sq, Q.slateD, 6); fill(g, -40, -90 - sq, 80, 6, Q.slate); fill(g, -30, -34, 22, 6, '#1c1e24');
  box(g, -50, -104 - sq, 100, 26, '#1d6a78', 5); for (const k of [-40, 0]) fill(g, k, -78 - sq, 16, 10, '#1d6a78');
  feeler(g, 14, -92, 1, hear, t);
  if (hear) { box(g, 8, -62, 26, 24, '#f4fdff', 4); fill(g, 20, -54, 12, 12, '#0a2a30'); } else T.line(g, [[10, -48], [30, -48]], 6, INK);
  g.restore();
}

// ---------- Крикун: a bone-white bud on a slate stump; it opens and shrieks to call the Silent Guardian ----------
// open: 0 closed bud (quiet), 1 open and shrieking
const BONE = '#e8e2d0', BONED = '#b8b09a';
function petal(g, bx, by, dir, open, h = 110, m = 1, col = BONE) {
  const a = dir * m * (-0.22 + open * 0.95), c = Math.cos(a), s = Math.sin(a), P = (px, py) => [bx + px * c - py * s, by + px * s + py * c];
  T.poly(g, [P(-24, 0), P(24, 0), P(22, -h * 0.6), P(-dir * 6, -h), P(-22, -h * 0.6)]); T.ink(g, col, 5);
  if (open) for (const k of [0.35, 0.6]) { T.poly(g, [P(-dir * 22, -h * k), P(-dir * 40, -h * k - 8), P(-dir * 22, -h * k - 18)]); T.ink(g, BONE, 4); }
  T.poly(g, [P(-8, -6), P(8, -6), P(4, -h * 0.6), P(-6, -h * 0.55)]); T.ink(g, BONED, 0);
}
export function shriekWave(g, x, y, k) {
  for (let i = 0; i < 3; i++) { const p = (k + i / 3) % 1, w = 60 + p * 200, h = 30 + p * 140, cy = y - p * 120, pts = [[x - w, cy], [x - w * 0.7, cy - h], [x + w * 0.7, cy - h], [x + w, cy]];
    g.save(); g.globalAlpha = 1 - p * 0.7; T.line(g, pts, 18, INK); T.line(g, pts, 10, BONE); g.restore(); }
}
function shriekerBase(g, w, t) {
  box(g, -w / 2, -80, w, 80, Q.slate, 6); fill(g, -w / 2 + 6, -74, w - 12, 6, Q.slateL); fill(g, -w / 2 + 14, -30, 22, 6, Q.slateD);
  box(g, -w / 2 - 4, -88, w + 8, 22, '#1d6a78', 5); for (const k of [-w / 2 + 6, -6, w / 2 - 22]) fill(g, k, -66, 16, 10, '#1d6a78'); specks(g, -w / 2, -86, w - 10, 14, 19, 3, t);
}
export function shriekerFront(g, o) {
  const { x, y, s = 1, t = 0, open = 0 } = o, shake = open ? Math.sin(t * 40) * 3 : 0;
  g.save(); g.translate(x + shake, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-64, -8, 128, 14);
  shriekerBase(g, 112, t);
  const my = -92;
  for (const sx of [-1, 1]) petal(g, sx * 44, my, sx, open, 92, 1.3, BONED);
  for (const sx of [-1, 1]) petal(g, sx * 14, my, sx, open, 124, 0.45, BONED);
  if (open) { glow(g, 0, my - 50, 130, Q.cyan, 0.7); T.poly(g, [[-40, my], [40, my], [30, my - 70], [-30, my - 70]]); T.ink(g, '#0a2a30', 5); box(g, -16, my - 56, 32, 40, '#bff8ff', 4); }
  petal(g, -30, my, -1, open); petal(g, 30, my, 1, open);
  box(g, -36, my - 8, 72, 16, BONED, 5);
  g.restore();
}
export function shriekerSide(g, o) {
  const { x, y, s = 1, t = 0, open = 0, facing = 1 } = o, shake = open ? Math.sin(t * 40) * 3 : 0;
  g.save(); g.translate(x + shake, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-56, -8, 112, 14);
  shriekerBase(g, 96, t);
  const my = -92;
  petal(g, -34, my, -1, open, 90, 1.3, BONED); petal(g, 4, my, 1, open, 120, 0.45, BONED);
  petal(g, -18, my, -1, open * 0.8, 104);
  if (open) { glow(g, 6, my - 50, 120, Q.cyan, 0.7); T.poly(g, [[-20, my], [30, my], [44, my - 64], [-4, my - 70]]); T.ink(g, '#0a2a30', 5); box(g, 4, my - 50, 26, 34, '#bff8ff', 4); }
  petal(g, 24, my, 1, open, 116);
  box(g, -30, my - 8, 64, 16, BONED, 5);
  g.restore();
}

// ---------- level 28 «Підземне озеро»: the flooded part of the city ----------
export function lakeBg(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#24606c', '#1d505a', '#18424c', '#133840']); g.fillRect(0, 0, 1920, h);
  // light from the lit city above falls through the surface in slanted stripes
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [x, w] of [[180, 120], [620, 80], [1060, 140], [1560, 100]]) { g.fillStyle = linGrad(g, 0, 0, 0, h * 0.8, [alpha('#bff8ff', 0.08), alpha('#bff8ff', 0)]); T.poly(g, [[x, 0], [x + w, 0], [x + w + 260, h * 0.8], [x + 260, h * 0.8]]); g.fill(); }
  g.restore();
  const r = rnd(9);
  for (let x = -40; x < 1960;) { const w = 140 + r() * 120, hh = 200 + r() * 320, top = 900 - hh; g.fillStyle = '#163e48'; g.fillRect(x, top, w, hh + 200); g.fillRect(x + w * 0.25, top - 36, w * 0.5, 36);
    for (let k = 0; k < w - 30; k += 46) { g.fillStyle = r() < 0.4 ? alpha(Q.cyan, 0.3) : '#12343c'; g.fillRect(x + 16 + k, top + 50 + Math.floor(r() * 3) * 60, 20, 30); } x += w + 60 + r() * 50; }
  // rising bubbles
  const a = rnd(23); for (let i = 0; i < 40; i++) { const x = a() * 1920 + Math.sin(t * 2 + i) * 8, y = (a() * h - t * 90 + h * 4) % h, sz = 6 + Math.floor(a() * 3) * 4; g.strokeStyle = alpha('#dffcff', 0.45); g.lineWidth = 3; g.strokeRect(x, y, sz, sz); }
  // far swimmers: faded and small so they stay background, not foes
  g.save(); g.globalAlpha = 0.6;
  for (const [x, y, sc, sd] of [[300, 260, 0.5, 1], [1250, 200, 0.42, 2], [1700, 420, 0.38, 3]]) C.jellyfish(g, x, y, sc, t, { seed: sd, side: sd === 2 });
  for (const [x, y, sc, col, f] of [[760, 330, 0.6, 'pink', 1], [1500, 420, 0.55, 'yellow', -1], [1050, 560, 0.5, 'white', 1]]) C.axolotl(g, x + Math.sin(t + x) * 20, y, sc, t, col, { facing: f, seed: x });
  g.restore();
}

// glowing moss strands swaying from the ceiling and up from the bottom (the «kelp» of this world)
export function lakeStrands(g, t, groundY) {
  const r = rnd(51);
  for (let n = 0; n < 16; n++) {
    const up = n % 3 !== 0, x = 40 + n * 118 + r() * 50, len = up ? 180 + r() * 260 : 200 + r() * 200, segs = 9, pts = [];
    for (let k = 0; k <= segs; k++) { const yy = up ? groundY - k * len / segs : k * len / segs; pts.push([x + Math.sin(t * 1.6 + k * 0.7 + x) * k * 3, yy]); }
    T.line(g, pts, 26, '#0f2e36'); T.line(g, pts, 18, n % 2 ? '#185a66' : '#1b6672');
    for (let k = 1; k < segs; k++) { const [px, py] = pts[k], sd = k % 2 ? 1 : -1, lw = 30 + (k % 3) * 8;
      T.poly(g, [[px, py - 8], [px + sd * lw, py - 20], [px + sd * (lw + 10), py - 6], [px, py + 8]]); g.fillStyle = k % 3 ? '#185a66' : '#20788a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#0f2e36'; g.stroke(); }
    for (let k = 3; k <= segs; k += 3) { const [px, py] = pts[k]; fill(g, px - 7, py - 7, 14, 14, alpha(Q.cyan, 0.9)); glow(g, px, py, 30, Q.cyan, 0.3); }
  }
}
export function lakeTile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); const S = 96, lw = 5;
  if (kind === 'silt') {
    box(g, 0, 0, S, S, Q.slate, lw); for (const [a, b] of [[20, 60], [60, 80]]) fill(g, a, b, 18, 6, Q.slateL);
    fill(g, 3, 3, S - 6, 22, '#8a9a8a'); for (const [a, w] of [[6, 16], [34, 10], [60, 20]]) fill(g, a, 25, w, 8, '#8a9a8a');
    for (const [a, b] of [[12, 8], [48, 12], [74, 6]]) box(g, a, b, 12, 10, '#b8c4b0', 3);
  } else if (kind === 'ruin') {
    box(g, 0, 0, S, S, '#34505a', lw); g.save(); g.beginPath(); g.rect(3, 3, S - 6, S - 6); g.clip();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = r % 2 ? 16 : 0; fill(g, c * 34 + off - 30 + 4, r * 24 + 4, 28, 16, r % 2 ? '#3e5e68' : '#466872'); }
    fill(g, 3, 3, 40, 14, '#1d6a78'); fill(g, 10, 17, 12, 16, '#1d6a78'); g.restore();
  } else if (kind === 'water') {
    g.fillStyle = alpha('#3aa8c0', 0.55); g.fillRect(0, 0, S, S);
    g.fillStyle = alpha('#dffcff', 0.85); g.beginPath(); g.moveTo(0, 10); for (let k = 0; k <= S; k += 12) g.lineTo(k, 6 + ((k / 12 + Math.round(t * 4)) % 2) * 6); g.lineTo(S, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  }
  g.restore();
}
// air vent: a moss mound with a glowing hole; bubbles from it refill air
export function airVent(g, x, y, t, bubbles = 1) {
  glow(g, x, y - 56, 60, Q.cyan, 0.35);
  box(g, x - 60, y - 34, 120, 34, '#14505c', 5); box(g, x - 40, y - 54, 80, 22, '#1d6a78', 5); specks(g, x - 54, y - 30, 100, 24, 33, 4, t);
  box(g, x - 16, y - 58, 32, 12, '#bff8ff', 4);
  if (bubbles) for (let i = 0; i < 6; i++) { const p = (t * 0.8 + i / 6) % 1, bx = x + Math.sin(p * 9 + i) * 16, by = y - 76 - p * 380, sz = 18 + (i % 3) * 8; g.save(); g.globalAlpha = 1 - p * 0.6; box(g, bx - sz / 2, by - sz / 2, sz, sz, alpha('#dffcff', 0.75), 4); fill(g, bx - sz / 2 + 3, by - sz / 2 + 3, 4, 4, '#ffffff'); g.restore(); }
}

// ---------- Медуза-слухачка (lake foe): crimson bell with listener feelers; red reads as «danger» against the teal lake ----------
// hear: 0 drifting asleep, 1 heard a swim stroke (feelers up, eyes open, tentacles flare)
const JP = { on: '#ff5a6a', off: '#b02a40', tipOn: '#ffd0d6', tipOff: '#d8304a', glow: '#ff3a5a' };
export function earJelly(g, o) {
  const { x, y, s = 1, t = 0, hear = 0, side = false, facing = 1 } = o, pump = 1 + Math.sin(t * (hear ? 9 : 3)) * 0.06;
  g.save(); g.translate(x, y); g.scale(s * (side ? facing : 1), s);
  if (hear) glow(g, 0, 20, 150, '#ff3a5a', 0.35);
  const W = side ? 0.75 : 1;
  for (let i = 0; i < (side ? 4 : 6); i++) { const tx = (-60 + i * (side ? 34 : 24)) * W, pts = []; for (let j = 0; j <= 6; j++) pts.push([tx + Math.sin(t * 3 + i + j * 0.9) * (6 + hear * 8) + (side ? -j * 6 : 0), 40 + j * (22 + hear * 6)]); T.line(g, pts, 14, INK); T.line(g, pts, 7, i % 2 ? '#ff7a8a' : '#e0405a'); }
  g.save(); g.scale(pump, 1 / pump);
  feeler(g, -26 * W, -62, -1, hear, t, 0.7, JP); feeler(g, 26 * W, -62, 1, hear, t + 1, 0.7, JP);
  T.poly(g, [[-80 * W, 40], [-72 * W, -20], [-44 * W, -60], [44 * W, -60], [72 * W, -20], [80 * W, 40]]); T.ink(g, '#8a1a34', 6);
  fill(g, -60 * W, -48, 40 * W, 10, '#c03050'); fill(g, -76 * W, 28, 152 * W, 12, '#5a1024');
  const r = rnd(side ? 61 : 63); for (let i = 0; i < 6; i++) fill(g, (-60 + r() * 110) * W, -40 + r() * 34, 10, 10, alpha('#ffb03a', 0.6 + 0.4 * Math.sin(t * 3 + i)));
  const eyes = side ? [30] : [-30, 14];
  // angry slanted eyes: inner corners low, so the face frowns even asleep
  for (const ex of eyes) { const inner = side ? 1 : ex < 0 ? 1 : -1, cx = ex + 11;
    if (hear) { glow(g, cx, 4, 40, '#ffb03a', 0.5); T.poly(g, [[cx - 16, -8 - inner * 6], [cx + 16, -8 + inner * 6], [cx + 14, 12], [cx - 14, 12]]); T.ink(g, '#ffd23f', 4); fill(g, cx - 4 + inner * 4, 0, 9, 10, '#2a0810'); }
    else { T.line(g, [[cx - 14, -6 - inner * 6], [cx + 14, -6 + inner * 6]], 6, INK); T.line(g, [[cx - 12, 8], [cx + 12, 8]], 5, INK); } }
  g.restore(); g.restore();
}
