// Mini-game «Теніс»: stadium background, court tiles, net (game view + front view), racket, ball, scoreboard.
// Angular clip style like citylevel.js: straight edges, INK outline, 2-3 tones per surface. Feet / base at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const box = (g, x, y, w, h, c, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, c, lw); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
function shaded(g, pts, base, bands, lw = 6) {
  T.poly(g, pts); T.ink(g, base, 0);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}

export const CT = { blue: '#3a78c4', blueL: '#5a96dc', blueD: '#2a5a9a', green: '#3f9a5a', greenL: '#5ab872', greenD: '#2c7444',
  line: '#f6f6f0', soil: '#9a6a44', soilD: '#7a4e30', soilL: '#b8845a', base: '#5a5a62', baseD: '#45454c',
  post: '#2f7a4a', postL: '#4aa066', postD: '#1f5a34', tape: '#f4f4ee', mesh: '#3a3a46' };

// ---------- background: stadium ----------
// sky, a bowl of stands with a block-people crowd, floodlights and a roof canopy; drawn under a haze by stadiumBg
function crowdRow(g, x0, x1, y, seed, t, k = 1) {
  const r = rnd(seed), SK = ['#f2c8a0', '#e0a878', '#c88a5a', '#8a5a3a'], HR = ['#3a2a1e', '#6a4a2a', '#e8c060', '#1e1a18', '#a84a2a'],
    SH = ['#e8403a', '#3a8ae8', '#ffd23f', '#4ab04a', '#f4f4ec', '#9a6ac8', '#ff8a2a'];
  for (let x = x0; x < x1; x += 30 * k) {
    if (r() < 0.12) { r(); continue; }
    const sk = SK[Math.floor(r() * 4)], hr = HR[Math.floor(r() * 5)], sh = SH[Math.floor(r() * 7)], up = r() < 0.18, bob = Math.sin(t * 6 + x * 0.05) * (up ? 4 : 1.5);
    box(g, x, y - 18 * k + bob, 26 * k, 20 * k, sh, 3);
    if (up) { box(g, x - 4 * k, y - 44 * k + bob, 7 * k, 24 * k, sh, 3); box(g, x + 23 * k, y - 44 * k + bob, 7 * k, 24 * k, sh, 3); }
    box(g, x + 4 * k, y - 38 * k + bob, 18 * k, 18 * k, sk, 3); fill(g, x + 4 * k, y - 38 * k + bob, 18 * k, 6 * k, hr);
    fill(g, x + 8 * k, y - 28 * k + bob, 3 * k, 3 * k, INK); fill(g, x + 15 * k, y - 28 * k + bob, 3 * k, 3 * k, INK);
    if (up && r() < 0.5) { box(g, x - 6 * k, y - 70 * k + bob, 4 * k, 30 * k, '#e8e2d4', 2); box(g, x - 2 * k, y - 70 * k + bob, 26 * k, 16 * k, SH[Math.floor(r() * 7)], 3); ballIcon(g, x + 11 * k, y - 62 * k + bob, 5 * k); }
  }
}
function floodlight(g, x, top, base) {
  for (const k of [-14, 14]) T.line(g, [[x + k, base], [x + k * 0.4, top + 70]], 6, '#7a7e88');
  for (let y = top + 90; y < base; y += 40) T.line(g, [[x - 13 + (base - y) * 0.005, y], [x + 13, y + 30]], 3, '#9a9ea8');
  box(g, x - 60, top, 120, 76, '#5a5e68', 5);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { box(g, x - 52 + c * 27, top + 6 + r * 23, 23, 19, '#fff4c8', 2); fill(g, x - 49 + c * 27, top + 9 + r * 23, 8, 5, '#ffffff'); }
  T.sunGlow(g, x, top + 38, 150, '#fff6d8', 0.45);
}
export function stadiumBg(g, t, GY = 760) {
  g.fillStyle = linGrad(g, 0, 0, 0, GY, ['#6eb0e6', '#a2cdee', '#d2e6f0']); g.fillRect(0, 0, 1920, GY);
  T.cumulus(g, 240 + (t * 10) % 60, 90, 220, 3); T.cumulus(g, 1380 + (t * 7) % 60, 70, 180, 9);
  // roof canopy over the far stand
  shaded(g, [[-20, 150], [1940, 150], [1940, 196], [-20, 196]], '#e8e8e2', [[-20, 150, 1960, 10, '#ffffff'], [-20, 184, 1960, 12, '#b8b8b2']], 5);
  for (let x = 40; x < 1920; x += 160) { box(g, x, 196, 14, 90, '#c8c8c2', 4); T.line(g, [[x + 7, 196], [x + 87, 150]], 4, '#b8b8b2'); }
  // far stand: tiers of seats, each tier a row of block people
  const tiers = 6, top = 230, bot = GY - 170;
  for (let i = 0; i < tiers; i++) {
    const y0 = top + (bot - top) * i / tiers, y1 = top + (bot - top) * (i + 1) / tiers, col = i % 2 ? '#3a6aa8' : '#4a7ab8';
    shaded(g, [[-20, y0], [1940, y0], [1940, y1], [-20, y1]], col, [[-20, y0, 1960, 6, '#6a9ad0'], [-20, y1 - 10, 1960, 10, '#2a4e80']], 4);
    crowdRow(g, -10 + (i % 2) * 14, 1930, y1 - 8, 11 + i * 7, t, 0.8 + i * 0.06);
  }
  // stairs splitting the stand into sectors
  for (const x of [300, 960, 1620]) { shaded(g, [[x - 26, top], [x + 26, top], [x + 30, bot], [x - 30, bot]], '#c8c4b8', [[x - 30, top, 8, bot - top, '#a8a498']], 4); for (let y = top + 14; y < bot; y += 22) T.line(g, [[x - 26, y], [x + 26, y]], 3, '#a8a498'); }
  floodlight(g, 120, 40, 230); floodlight(g, 1800, 40, 230);
  // front wall around the court: padded green panels with icons (ball, racket, star), no words
  const wy = GY - 170;
  shaded(g, [[-20, wy], [1940, wy], [1940, GY], [-20, GY]], CT.greenD, [[-20, wy, 1960, 12, CT.green], [-20, GY - 30, 1960, 30, '#1e5430']], 5);
  for (let x = 20, i = 0; x < 1900; x += 240, i++) {
    shaded(g, [[x, wy + 26], [x + 210, wy + 26], [x + 210, wy + 116], [x, wy + 116]], '#24683c', [[x, wy + 26, 210, 8, '#3a8a54'], [x, wy + 106, 210, 10, '#1a4a2a']], 4);
    const cx = x + 105, cy = wy + 72, kind = i % 3;
    if (kind === 0) ballIcon(g, cx, cy, 24); else if (kind === 1) racketIcon(g, cx, cy, 1); else { T.poly(g, star(cx, cy, 30, 13)); T.ink(g, '#ffd23f', 4); }
  }
  // umpire chair behind the net and team benches by the wall
  umpireChair(g, 960, GY - 20);
  for (const bx of [260, 1500]) bench(g, bx, GY - 20);
  // haze: everything above is background, the court stays brightest
  g.save(); g.fillStyle = 'rgba(214,228,240,.58)'; g.fillRect(0, 0, 1920, GY); g.restore();
}
function star(cx, cy, R, r) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return p; }
export function ballIcon(g, x, y, r) { const k = 0.41; T.poly(g, [[x - r * k, y - r], [x + r * k, y - r], [x + r, y - r * k], [x + r, y + r * k], [x + r * k, y + r], [x - r * k, y + r], [x - r, y + r * k], [x - r, y - r * k]]); T.ink(g, '#d8f040', Math.max(2, r * 0.16)); T.line(g, [[x - r * 0.7, y - r * 0.5], [x - r * 0.1, y], [x - r * 0.7, y + r * 0.5]], Math.max(2, r * 0.14), '#f6f6f0'); T.line(g, [[x + r * 0.7, y - r * 0.5], [x + r * 0.1, y], [x + r * 0.7, y + r * 0.5]], Math.max(2, r * 0.14), '#f6f6f0'); }
function racketIcon(g, x, y, s) {
  g.save(); g.translate(x, y); g.rotate(-0.6); g.scale(s, s);
  box(g, -5, 18, 10, 30, '#3a3a44', 3);
  T.poly(g, [[-14, -34], [14, -34], [22, -20], [22, 8], [14, 20], [-14, 20], [-22, 8], [-22, -20]]); T.ink(g, '#e8403a', 4);
  for (let k = -14; k <= 14; k += 7) { T.line(g, [[k, -28], [k, 14]], 1.5, '#f4f4ee'); T.line(g, [[-17, k - 6], [17, k - 6]], 1.5, '#f4f4ee'); }
  g.restore();
}
function umpireChair(g, x, gy) {
  for (const k of [-34, 34]) T.line(g, [[x + k, gy], [x + k * 0.6, gy - 200]], 9, '#e8e2d4');
  for (let y = gy - 30; y > gy - 200; y -= 34) box(g, x - 30, y, 60, 8, '#c8c0b0', 3);
  shaded(g, [[x - 40, gy - 232], [x + 40, gy - 232], [x + 40, gy - 206], [x - 40, gy - 206]], CT.green, [[x - 40, gy - 232, 80, 6, CT.greenL]], 4);
  box(g, x - 40, gy - 290, 10, 60, CT.green, 4); box(g, x + 30, gy - 290, 10, 60, CT.green, 4);
  T.line(g, [[x, gy - 290], [x, gy - 340]], 5, '#8a8e98');
  T.poly(g, [[x - 70, gy - 330], [x, gy - 360], [x + 70, gy - 330]]); T.ink(g, '#f4f4ee', 4);
  g.save(); T.poly(g, [[x - 70, gy - 330], [x, gy - 360], [x + 70, gy - 330]]); g.clip(); fill(g, x - 70, gy - 360, 35, 40, '#e8403a'); fill(g, x + 35, gy - 360, 35, 40, '#e8403a'); g.restore();
}
function bench(g, x, gy) {
  for (const k of [10, 160]) box(g, x + k, gy - 50, 12, 50, '#7a7e88', 3);
  shaded(g, [[x, gy - 62], [x + 180, gy - 62], [x + 180, gy - 48], [x, gy - 48]], '#c88a4a', [[x, gy - 62, 180, 4, '#e0a868']], 4);
  box(g, x + 4, gy - 120, 172, 50, '#2c7444', 4); fill(g, x + 8, gy - 116, 164, 8, '#3f9a5a');
  box(g, x + 30, gy - 88, 22, 28, '#3a8ae8', 3); fill(g, x + 34, gy - 96, 14, 8, '#f4f4ee');
  box(g, x + 120, gy - 74, 40, 14, '#f4f4ee', 3); fill(g, x + 120, gy - 70, 40, 4, '#e8403a');
}

// ---------- court tiles (96 px) ----------
// court: blue hard court on top, then asphalt bed and packed soil; line: the same with a white line across the top;
// apron: the green run-off area behind the baseline; soil: what is under the court (lower rows)
export function tile(g, kind, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const soil = (y0) => {
    shaded(g, [[0, y0], [S, y0], [S, S], [0, S]], CT.soil, [[0, y0, S, 6, CT.soilL], [0, S - 12, S, 12, CT.soilD]], lw);
    for (const [a, b, w, h, c] of [[12, 52, 12, 8, CT.soilD], [56, 64, 14, 10, '#8a8478'], [30, 80, 10, 6, CT.soilL], [76, 46, 8, 8, CT.soilD], [44, 40, 6, 6, '#b8b2a4']]) if (b > y0 + 4) fill(g, a, b, w, h, c);
  };
  if (kind === 'soil') soil(0);
  else {
    const top = kind === 'apron' ? [CT.green, CT.greenL, CT.greenD] : [CT.blue, CT.blueL, CT.blueD];
    soil(34);
    shaded(g, [[0, 26], [S, 26], [S, 34], [0, 34]], '#3a3a42', [[0, 26, S, 3, '#55555e']], 0);
    shaded(g, [[0, 0], [S, 0], [S, 26], [0, 26]], top[0], [[0, 0, S, 6, top[1]], [0, 20, S, 6, top[2]]], lw);
    // acrylic grain: tiny lighter and darker specks
    for (const [a, b] of [[10, 10], [34, 14], [58, 9], [80, 15], [22, 17], [70, 12]]) fill(g, a, b, 3, 3, top[1]);
    for (const [a, b] of [[16, 13], [46, 16], [88, 10]]) fill(g, a, b, 3, 3, top[2]);
    if (kind === 'line') { T.poly(g, [[34, 0], [62, 0], [58, 26], [38, 26]]); T.ink(g, CT.line, 3); fill(g, 36, 2, 24, 4, '#ffffff'); }
    if (kind === 'apron') for (const a of [8, 40, 72]) T.line(g, [[a, 4], [a + 14, 22]], 2, CT.greenD);
    box(g, 0, 0, S, 34, null, lw);
  }
  g.restore();
}
// a full court floor from x0 to x1: baselines and service lines at the given x, apron outside the baselines
export function courtFloor(g, GY, o = {}) {
  const { x0 = -10, x1 = 1930, base = [150, 1770], marks = [560, 960, 1360], rows = 3 } = o;
  for (let x = x0; x < x1; x += 96) {
    const cx = x + 48, out = cx < base[0] - 48 || cx > base[1] + 48, mk = [...base, ...marks].some(m => Math.abs(m - cx) < 48);
    tile(g, out ? 'apron' : mk ? 'line' : 'court', x, GY, 1);
    for (let r = 1; r < rows; r++) tile(g, 'soil', x, GY + r * 96, 1);
  }
}

// ---------- net ----------
// game view: the near post in front, the net runs back to the far post (a narrow 3/4 panel), so the net reads as a
// wall the ball must clear. h = net height at the posts in px (on the sheet 1.2 tiles), sag in the middle.
export function netGame(g, x, gy, o = {}) {
  const { h = 120, depth = 120, rise = 64, t = 0 } = o, far = [x + depth, gy - rise], sway = Math.sin(t * 3) * 2;
  // far post (behind the net)
  shaded(g, [[far[0] - 8, far[1] - h - 8], [far[0] + 8, far[1] - h - 8], [far[0] + 8, far[1]], [far[0] - 8, far[1]]], CT.postD, [], 4);
  // net panel: mesh clipped to the panel, white tape on top, bottom cord
  const sag = 10, P = [[x, gy - h], [(x + far[0]) / 2, (gy - h + far[1] - h) / 2 + sag + sway], [far[0], far[1] - h], [far[0], far[1] - 6], [x, gy - 6]];
  g.save(); T.poly(g, P); g.clip();
  fill(g, x - 10, far[1] - h - 20, depth + 20, h + rise + 30, 'rgba(36,36,42,.18)');
  for (let k = 0; k <= 1; k += 0.07) { const ax = x + depth * k, ay = gy - rise * k; T.line(g, [[ax, ay - h - 20], [ax, ay]], 2.5, CT.mesh); }
  for (let v = 0; v <= h; v += 13) T.line(g, [[x, gy - v], [far[0], far[1] - v]], 2.5, CT.mesh);
  g.restore();
  T.line(g, [[x, gy - h], P[1], [far[0], far[1] - h]], 11, INK); T.line(g, [[x, gy - h], P[1], [far[0], far[1] - h]], 6, CT.tape);
  T.line(g, [[x, gy - 6], [far[0], far[1] - 6]], 4, INK);
  // center strap
  const m = [P[1][0], P[1][1]]; box(g, m[0] - 4, m[1], 8, (gy + far[1]) / 2 - m[1] - 4, CT.tape, 3);
  postNear(g, x, gy, h);
}
function postNear(g, x, gy, h) {
  shaded(g, [[x - 13, gy - h - 12], [x + 13, gy - h - 12], [x + 13, gy], [x - 13, gy]], CT.post, [[x - 13, gy - h - 12, 7, h + 12, CT.postL], [x + 6, gy - h - 12, 7, h + 12, CT.postD]], 5);
  box(g, x - 17, gy - h - 22, 34, 12, '#d8d8d0', 4);
  box(g, x - 18, gy - 12, 36, 12, '#5a5e68', 4);
  // winder crank on the post
  box(g, x + 13, gy - h * 0.45, 12, 16, '#8a8e98', 3); T.line(g, [[x + 25, gy - h * 0.45 + 8], [x + 36, gy - h * 0.45 + 22]], 4, '#5a5e68'); box(g, x + 32, gy - h * 0.45 + 20, 10, 8, '#e8403a', 2);
  for (const v of [0.25, 0.7]) fill(g, x - 3, gy - h * v, 6, 6, '#1f5a34');
}
// front view: the whole net across the court, posts at both ends
export function netFront(g, cx, gy, o = {}) {
  const { w = 700, h = 120, t = 0 } = o, x0 = cx - w / 2, x1 = cx + w / 2, sag = 14, sway = Math.sin(t * 3) * 2;
  g.fillStyle = 'rgba(30,20,60,.18)'; g.fillRect(x0, gy - 4, w, 10);
  const topY = k => gy - h + sag * Math.sin(Math.PI * k) + sway * Math.sin(Math.PI * k);
  g.save(); g.beginPath(); g.moveTo(x0, gy - h); for (let k = 0; k <= 1.001; k += 0.05) g.lineTo(x0 + w * k, topY(k)); g.lineTo(x1, gy - 6); g.lineTo(x0, gy - 6); g.closePath(); g.clip();
  fill(g, x0, gy - h - 20, w, h + 20, 'rgba(200,210,220,.10)');
  for (let x = x0; x <= x1; x += 16) T.line(g, [[x, gy - h - 20], [x, gy]], 2, CT.mesh);
  for (let y = gy - 6; y > gy - h - 30; y -= 16) T.line(g, [[x0, y], [x1, y]], 2, CT.mesh);
  g.restore();
  // tape on top with stitching, bottom cord
  const tp = []; for (let k = 0; k <= 1.001; k += 0.05) tp.push([x0 + w * k, topY(k)]);
  T.line(g, tp, 16, INK); T.line(g, tp, 10, CT.tape);
  g.save(); g.setLineDash([6, 8]); T.line(g, tp.map(([a, b]) => [a, b + 1]), 1.5, '#b8b8b0'); g.restore();
  T.line(g, [[x0, gy - 6], [x1, gy - 6]], 4, INK);
  box(g, cx - 6, topY(0.5) + 2, 12, gy - topY(0.5) - 8, CT.tape, 3); box(g, cx - 10, gy - 10, 20, 10, '#5a5e68', 3);
  postNear(g, x0, gy, h); postNear(g, x1, gy, h);
}

// ---------- racket ----------
// face view, hand at the origin, the racket runs along +y (T.drawTool convention). frame = hero colour.
export const RACKET_COL = { sava: '#e8403a', ilya: '#6a4aa8', alisa: '#ff4fb0', sasha: '#3a8ae8', marik: '#ff8a2a', sonya: '#3fd8c8', ira: '#d8a030', kira: '#9a6ac8', matvii: '#3fe8ff' };
const HEAD = (w, h, cy) => { const a = w * 0.55, b = h * 0.62; return [[-a, cy - h], [a, cy - h], [w, cy - b], [w, cy + b], [a, cy + h], [-a, cy + h], [-w, cy + b], [-w, cy - b]]; };
export function racket(g, col = '#e8403a', glow = 0) {
  const fr = col, cy = 172, W = 58, Hh = 72;
  if (glow) T.sunGlow(g, 0, cy, 170, '#fff3a0', 0.5 * glow);
  // handle: butt cap, grip wrap with diagonal overlaps, collar
  box(g, -12, -24, 24, 12, '#2a2a32', 4);
  T.poly(g, [[-10, -12], [10, -12], [10, 66], [-10, 66]]); T.ink(g, '#3a3a44', 4);
  g.save(); T.poly(g, [[-10, -12], [10, -12], [10, 66], [-10, 66]]); g.clip();
  for (let y = -14; y < 70; y += 12) { T.poly(g, [[-12, y], [12, y - 8], [12, y - 3], [-12, y + 5]]); T.ink(g, '#55555f', 0); }
  fill(g, -10, -12, 5, 80, 'rgba(255,255,255,.12)'); g.restore();
  T.poly(g, [[-10, -12], [10, -12], [10, 66], [-10, 66]]); T.ink(g, null, 4);
  box(g, -13, 62, 26, 10, fr, 4);
  // throat: two arms from the collar to the head, open triangle between
  T.poly(g, [[-12, 70], [-4, 70], [-W * 0.62, cy + Hh - 2], [-W * 0.86, cy + Hh * 0.7]]); T.ink(g, fr, 4);
  T.poly(g, [[12, 70], [4, 70], [W * 0.62, cy + Hh - 2], [W * 0.86, cy + Hh * 0.7]]); T.ink(g, fr, 4);
  // head: outer frame, string bed, frame inner edge
  T.poly(g, HEAD(W, Hh, cy)); T.ink(g, fr, 5);
  const IN = HEAD(W - 10, Hh - 10, cy);
  g.save(); T.poly(g, IN); g.clip();
  fill(g, -W, cy - Hh, W * 2, Hh * 2, 'rgba(240,244,236,.30)');
  for (let x = -W; x <= W; x += 9) T.line(g, [[x, cy - Hh], [x, cy + Hh]], 2, '#f6f6ee');
  for (let y = cy - Hh; y <= cy + Hh; y += 9) T.line(g, [[-W, y], [W, y]], 2, '#e4e4da');
  fill(g, -W, cy - Hh, 14, Hh * 2, 'rgba(255,255,255,.10)'); g.restore();
  T.poly(g, IN); T.ink(g, null, 3);
  // frame highlight and grommet dots, bumper guard on top, a small dampener near the throat
  T.line(g, [[-W + 4, cy - Hh * 0.5], [-W + 4, cy + Hh * 0.4]], 3, 'rgba(255,255,255,.55)');
  for (let k = -0.5; k <= 0.5; k += 0.25) { fill(g, -W + 1, cy + Hh * k * 1.1 - 2, 4, 4, '#1c1420'); fill(g, W - 5, cy + Hh * k * 1.1 - 2, 4, 4, '#1c1420'); }
  box(g, -W * 0.55, cy + Hh - 5, W * 1.1, 10, '#2a2a32', 3);
  box(g, -8, cy - Hh + 14, 16, 12, '#ffd23f', 3);
}
// edge-on view (the racket turned 90 degrees): a thin beam with the grip
export function racketEdge(g, col = '#e8403a') {
  box(g, -12, -24, 24, 12, '#2a2a32', 4); box(g, -10, -12, 20, 78, '#3a3a44', 4);
  for (let y = -4; y < 66; y += 12) T.line(g, [[-10, y], [10, y - 6]], 3, '#55555f');
  box(g, -13, 62, 26, 10, col, 4);
  T.poly(g, [[-8, 70], [8, 70], [9, 100], [-9, 100]]); T.ink(g, col, 4);
  T.poly(g, [[-11, 100], [11, 100], [11, 244], [-11, 244]]); T.ink(g, col, 5);
  fill(g, -3, 104, 6, 136, '#f6f6ee'); T.line(g, [[-7, 104], [-7, 236]], 2, 'rgba(255,255,255,.6)'); box(g, -13, 238, 26, 10, '#2a2a32', 3);
}
T.TOOL_EXT.racket = (g, col, glow) => racket(g, col || '#e8403a', glow || 0);

// ---------- ball ----------
// felt ball: an octagon in 3 tones, white seam, fuzz on the rim; o.sq squash along the motion (0..0.4), o.dir motion angle,
// o.trail = number of fading copies behind, o.fx = 'fire'|'ice'|'zap'|'heart'|'neon'|null for super shots
export function ball(g, x, y, r = 22, o = {}) {
  const { sq = 0, dir = 0, trail = 0, spin = 0 } = o;
  for (let i = trail; i >= 1; i--) { g.save(); g.globalAlpha = 0.16 * (trail - i + 1) / trail; g.translate(x - Math.cos(dir) * i * r * 0.9, y - Math.sin(dir) * i * r * 0.9); octa(g, 0, 0, r * (1 - i * 0.06), '#e6f878', 0); g.restore(); }
  g.save(); g.translate(x, y); g.rotate(dir); g.scale(1 + sq, 1 - sq * 0.8); g.rotate(-dir + spin);
  octa(g, 0, 0, r, '#d4ee3a', 0);
  g.save(); octa(g, 0, 0, r, null, 0); g.clip();
  T.poly(g, [[-r, r * 0.1], [r * 0.2, r], [-r, r]]); T.ink(g, '#a8c41e', 0);
  T.poly(g, [[r * 0.1, -r], [r, -r], [r, -r * 0.1]]); T.ink(g, '#f0ff8a', 0);
  for (const [a, b] of [[-0.5, -0.2], [0.3, 0.4], [-0.1, 0.6], [0.5, -0.5]]) fill(g, a * r, b * r, 3, 3, '#b8d02a');
  g.restore();
  // seam: two opposed arcs, each a polyline
  const seam = sd => { const p = []; for (let k = -1; k <= 1.001; k += 0.25) p.push([sd * (r * 0.95 - Math.abs(k) * 0 - (1 - k * k) * r * 0.55), k * r * 0.85]); return p; };
  g.save(); octa(g, 0, 0, r, null, 0); g.clip(); T.line(g, seam(1), r * 0.16, '#f8f8f0'); T.line(g, seam(-1), r * 0.16, '#f8f8f0'); g.restore();
  octa(g, 0, 0, r, null, Math.max(3, r * 0.14));
  // felt fuzz: short light hairs just outside the outline
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, q = r * (1.0 + (i % 3) * 0.03); T.line(g, [[Math.cos(a) * q, Math.sin(a) * q], [Math.cos(a + 0.05) * (q + r * 0.07), Math.sin(a + 0.05) * (q + r * 0.07)]], Math.max(1.5, r * 0.05), '#e8fa80'); }
  fill(g, r * 0.3, -r * 0.6, r * 0.18, r * 0.12, '#ffffff');
  g.restore();
}
function octa(g, x, y, r, c, lw) { const k = 0.41; T.poly(g, [[x - r * k, y - r], [x + r * k, y - r], [x + r, y - r * k], [x + r, y + r * k], [x + r * k, y + r], [x - r * k, y + r], [x - r, y + r * k], [x - r, y - r * k]]); T.ink(g, c, lw); }
export function ballShadow(g, x, gy, h, r = 22) { const k = Math.max(0.3, 1 - h / 600); g.fillStyle = `rgba(20,30,60,${0.35 * k})`; g.fillRect(x - r * 1.3 * k, gy - 5, r * 2.6 * k, 10); }
// bounce mark: dust ring and a couple of specks where the ball touched the court
export function bounceMark(g, x, gy, k = 1) {
  for (const [dx, dy, w] of [[-34, -10, 12], [30, -14, 10], [-14, -22, 8], [18, -24, 8]]) { box(g, x + dx * k, gy + dy * k, w * k, w * k, 'rgba(240,244,250,.85)', 2); }
  T.line(g, [[x - 40 * k, gy - 3], [x + 40 * k, gy - 3]], 5, 'rgba(255,255,255,.8)');
}

// ---------- super shots ----------
// each hero's super: the ball's look and path. drawn along a path list of points [[x,y]...] ending at the ball
export const SUPER = { sava: 'fire', ilya: 'triple', alisa: 'wave', sasha: 'zap', marik: 'cannon', sonya: 'disco', ira: 'heart', kira: 'loop', matvii: 'rocket' };
export function superShot(g, kind, path, t = 0) {
  const [x, y] = path[path.length - 1], p0 = path[path.length - 2] || [x - 10, y], dir = Math.atan2(y - p0[1], x - p0[0]);
  const trailLine = (w, c, a = 1) => { g.save(); g.globalAlpha = a; T.line(g, path, w, c); g.restore(); };
  if (kind === 'fire') {
    trailLine(46, '#ff5a1a', 0.55); trailLine(26, '#ffb21a', 0.8); trailLine(10, '#fff4a0');
    for (let i = 0; i < path.length - 1; i++) { const [a, b] = path[i]; T.poly(g, [[a - 10, b], [a, b - 22 - (i % 3) * 8], [a + 10, b]]); T.ink(g, i % 2 ? '#ffd23f' : '#ff7a1a', 3); }
    T.sunGlow(g, x, y, 110, '#ffb21a', 0.8); ball(g, x, y, 26, { dir, sq: 0.25 });
  } else if (kind === 'triple') {
    for (const dy of [-70, 0, 70]) { const pp = path.map(([a, b], i) => [a, b + dy * i / (path.length - 1)]); g.save(); g.globalAlpha = 0.5; T.line(g, pp, 16, '#6a4aa8'); g.restore(); const e = pp[pp.length - 1]; T.sunGlow(g, e[0], e[1], 60, '#b08aff', 0.6); ball(g, e[0], e[1], 20, { dir }); }
  } else if (kind === 'wave') {
    const pp = path.map(([a, b], i) => [a, b + Math.sin(i * 1.4 + t * 6) * 40]); trailLine(1, 'rgba(0,0,0,0)'); g.save(); g.globalAlpha = 0.7; T.line(g, pp, 14, '#ff4fb0'); g.restore();
    for (let i = 1; i < pp.length - 1; i += 2) { const [a, b] = pp[i]; box(g, a - 6, b - 26, 12, 22, '#ff4fb0', 3); box(g, a + 2, b - 34, 14, 8, '#ff4fb0', 3); }
    const e = pp[pp.length - 1]; for (const R of [50, 80]) { g.save(); g.globalAlpha = 0.6; T.poly(g, [[e[0] - R * 0.4, e[1] - R], [e[0] + R * 0.4, e[1] - R], [e[0] + R, e[1] - R * 0.4], [e[0] + R, e[1] + R * 0.4], [e[0] + R * 0.4, e[1] + R], [e[0] - R * 0.4, e[1] + R], [e[0] - R, e[1] + R * 0.4], [e[0] - R, e[1] - R * 0.4]]); T.ink(g, null, 5); g.restore(); }
    ball(g, e[0], e[1], 22, { dir });
  } else if (kind === 'zap') {
    const pp = path.map(([a, b], i) => [a, b + (i % 2 ? -45 : 45) * (i > 0 && i < path.length - 1 ? 1 : 0)]);
    g.save(); g.globalCompositeOperation = 'lighter'; T.line(g, pp, 30, 'rgba(90,170,255,.5)'); g.restore(); T.line(g, pp, 12, '#bfe4ff'); T.line(g, pp, 5, '#ffffff');
    const e = pp[pp.length - 1]; T.sunGlow(g, e[0], e[1], 90, '#7ac8ff', 0.8); ball(g, e[0], e[1], 22, { dir, sq: 0.3 });
  } else if (kind === 'cannon') {
    trailLine(70, 'rgba(255,255,255,.35)'); for (let i = 0; i < path.length - 1; i++) { const [a, b] = path[i]; box(g, a - 12, b - 12 + (i % 2) * 10, 24, 24, 'rgba(230,230,230,.8)', 3); }
    T.sunGlow(g, x, y, 120, '#ffe08a', 0.6); ball(g, x, y, 48, { dir, sq: 0.15 });
  } else if (kind === 'disco') {
    trailLine(22, '#3fd8c8', 0.6); for (let i = 1; i < path.length; i++) { const [a, b] = path[i]; box(g, a - 8, b - 8, 16, 16, ['#3fd8c8', '#ff4fd8', '#ffd23f'][i % 3], 3); }
    for (const R of [44, 70]) { g.save(); g.globalAlpha = 0.7; g.strokeStyle = R > 50 ? '#ff4fd8' : '#3fd8c8'; g.lineWidth = 6; g.strokeRect(x - R, y - R, R * 2, R * 2); g.restore(); }
    ball(g, x, y, 24, { dir });
  } else if (kind === 'heart') {
    trailLine(18, '#ff6a9a', 0.6); for (let i = 1; i < path.length; i += 2) { const [a, b] = path[i]; heartIcon(g, a, b - 30, 14); }
    T.sunGlow(g, x, y, 80, '#ff9ac0', 0.6); ball(g, x, y, 22, { dir }); heartIcon(g, x, y - 46, 20);
  } else if (kind === 'loop') {
    const [sx, sy] = path[0], pp = []; for (let k = 0; k <= 1.0001; k += 0.04) { const a = k * Math.PI * 2; pp.push([sx + (x - sx) * k + Math.sin(a) * 110, sy + (y - sy) * k - (1 - Math.cos(a)) * 60]); }
    g.save(); g.globalAlpha = 0.75; T.line(g, pp, 14, '#9a6ac8'); T.line(g, pp.map(([a, b]) => [a, b + 10]), 6, '#ffd23f'); g.restore(); ball(g, x, y, 22, { dir });
  } else if (kind === 'rocket') {
    trailLine(34, '#3fe8ff', 0.4); trailLine(12, '#ffffff', 0.9);
    for (let i = 0; i < path.length - 1; i += 2) { const [a, b] = path[i]; T.line(g, [[a, b - 30], [a + 10, b - 14], [a - 4, b - 10], [a + 8, b + 6]], 4, '#ffd23f'); }
    g.save(); g.translate(x, y); g.rotate(dir); T.poly(g, [[-30, -10], [-56, 0], [-30, 10]]); T.ink(g, '#ff8a2a', 3); g.restore();
    T.sunGlow(g, x, y, 90, '#3fe8ff', 0.7); ball(g, x, y, 24, { dir, sq: 0.3 });
  }
}
export function heartIcon(g, x, y, r, col = '#ff4f7a') { T.poly(g, [[x, y + r], [x - r, y], [x - r, y - r * 0.5], [x - r * 0.5, y - r], [x, y - r * 0.55], [x + r * 0.5, y - r], [x + r, y - r * 0.5], [x + r, y]]); T.ink(g, col, Math.max(2, r * 0.2)); }

// ---------- UI (icons only, no words) ----------
// scoreboard: two hero head plates, big score digits, 5 ball pips per player, super stars under each
export function scoreboard(g, cx, cy, o = {}) {
  const { a = 3, b = 2, max = 5, ca = '#e8403a', cb = '#6a4aa8', supA = 0.6, supB = 1, heads = null } = o;
  T.poly(g, [[cx - 380, cy - 70], [cx + 380, cy - 70], [cx + 400, cy - 40], [cx + 400, cy + 86], [cx - 400, cy + 86], [cx - 400, cy - 40]]); T.ink(g, '#2c2238', 6);
  fill(g, cx - 392, cy - 60, 784, 8, '#3a2e4a');
  for (const sd of [-1, 1]) {
    const col = sd < 0 ? ca : cb, sc = sd < 0 ? a : b, sup = sd < 0 ? supA : supB, hx = cx + sd * 330;
    box(g, hx - 50, cy - 50, 100, 100, col, 5); fill(g, hx - 46, cy - 46, 92, 10, 'rgba(255,255,255,.3)');
    if (heads) heads(g, sd < 0 ? 0 : 1, hx, cy);
    const dx = cx + sd * 150; box(g, dx - 60, cy - 54, 120, 92, '#14101c', 5); T.ttext(g, String(sc), dx, cy - 8, { size: 84, fill: '#ffd23f', stroke: 10 });
    for (let i = 0; i < max; i++) { const px = dx - 92 + i * 46; if (i < sc) ballIcon(g, px, cy + 54, 13); else octa(g, px, cy + 54, 13, '#4a3e5a', 3); }
    // super meter: a star that fills from the bottom
    const sx = cx + sd * 248, sy = cy + 6; T.poly(g, star(sx, sy, 34, 15)); T.ink(g, '#4a3e5a', 4);
    g.save(); T.poly(g, star(sx, sy, 34, 15)); g.clip(); fill(g, sx - 40, sy + 34 - 68 * sup, 80, 68 * sup, '#ffd23f'); g.restore(); T.poly(g, star(sx, sy, 34, 15)); T.ink(g, null, 4);
    if (sup >= 1) T.sunGlow(g, sx, sy, 70, '#ffe08a', 0.7);
  }
  // net icon in the middle
  box(g, cx - 6, cy - 44, 12, 88, '#2f7a4a', 4); g.save(); g.beginPath(); g.rect(cx - 40, cy - 30, 80, 56); g.clip(); for (let k = -40; k <= 40; k += 12) { T.line(g, [[cx + k, cy - 30], [cx + k, cy + 26]], 2, '#d8d8d0'); T.line(g, [[cx - 40, cy - 30 + k + 40], [cx + 40, cy - 30 + k + 40]], 2, '#d8d8d0'); } g.restore(); T.line(g, [[cx - 40, cy - 30], [cx + 40, cy - 30]], 6, '#f4f4ee');
}
// round-cornered octagon touch buttons with an icon: 'left' | 'right' | 'jump' | 'hit' | 'super'
export function button(g, x, y, kind, o = {}) {
  const { r = 64, on = 0, col = '#3a2e4a', sup = 1 } = o, k = 0.41;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - r, y + r - 6, r * 2, 14);
  T.poly(g, [[x - r * k, y - r], [x + r * k, y - r], [x + r, y - r * k], [x + r, y + r * k], [x + r * k, y + r], [x - r * k, y + r], [x - r, y + r * k], [x - r, y - r * k]]); T.ink(g, on ? '#5a4a74' : col, 6);
  fill(g, x - r * 0.6, y - r * 0.86, r * 1.2, r * 0.18, 'rgba(255,255,255,.18)');
  const W = '#f4f4ee';
  if (kind === 'left' || kind === 'right') { const s = kind === 'left' ? -1 : 1; T.poly(g, [[x + s * 34, y], [x - s * 12, y - 34], [x - s * 12, y - 14], [x - s * 34, y - 14], [x - s * 34, y + 14], [x - s * 12, y + 14], [x - s * 12, y + 34]]); T.ink(g, W, 5); }
  else if (kind === 'jump') { T.poly(g, [[x, y - 36], [x + 34, y - 2], [x + 14, y - 2], [x + 14, y + 32], [x - 14, y + 32], [x - 14, y - 2], [x - 34, y - 2]]); T.ink(g, W, 5); }
  else if (kind === 'hit') { g.save(); g.translate(x - 4, y + 30); g.rotate(-2.4); g.scale(0.27, 0.27); racket(g, o.rc || '#e8403a'); g.restore(); ball(g, x + 26, y - 24, 11); }
  else if (kind === 'super') {
    if (sup >= 1) T.sunGlow(g, x, y, r * 1.6, '#ffe08a', 0.8);
    T.poly(g, star(x, y, 40, 17)); T.ink(g, '#4a3e5a', 5); g.save(); T.poly(g, star(x, y, 40, 17)); g.clip(); fill(g, x - 44, y + 40 - 80 * sup, 88, 80 * sup, '#ffd23f'); g.restore(); T.poly(g, star(x, y, 40, 17)); T.ink(g, null, 5);
  }
}
// a point: the ball pops into a star burst over the side that won it
export function pointBurst(g, x, y, col = '#ffd23f', k = 1) {
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r0 = 40 * k, r1 = (i % 2 ? 90 : 120) * k; T.line(g, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], 8 * k, col); }
  T.poly(g, star(x, y, 50 * k, 22 * k)); T.ink(g, '#ffd23f', 5); ballIcon(g, x, y, 16 * k);
}
// trophy cup with crossed rackets for the winner screen
export function tennisTrophy(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sd of [-1, 1]) { g.save(); g.translate(sd * 60, -40); g.rotate(sd * 2.6); g.scale(0.55, 0.55); racket(g, sd < 0 ? '#e8403a' : '#3a8ae8'); g.restore(); }
  box(g, -60, -24, 120, 24, '#8a5a2a', 5); box(g, -40, -48, 80, 24, '#a86a30', 5);
  T.poly(g, [[-16, -48], [16, -48], [10, -90], [-10, -90]]); T.ink(g, '#e0a420', 5);
  T.poly(g, [[-70, -200], [70, -200], [56, -130], [20, -90], [-20, -90], [-56, -130]]); T.ink(g, '#ffd23f', 6);
  for (const sd of [-1, 1]) { T.poly(g, [[sd * 66, -190], [sd * 100, -186], [sd * 100, -146], [sd * 60, -136], [sd * 62, -150], [sd * 86, -156], [sd * 86, -176], [sd * 68, -176]]); T.ink(g, '#e0a420', 5); }
  fill(g, -50, -192, 20, 70, 'rgba(255,255,255,.45)'); ballIcon(g, 0, -150, 26);
  g.restore();
}
