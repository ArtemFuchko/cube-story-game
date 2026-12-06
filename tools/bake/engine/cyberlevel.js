// World 8 «Кіберпанк» (levels 36-40): city of tomorrow among the towers. Background layers, tiles, foes, props and
// the boss Mega-Robot, built like citylevel.js (bevelled blocks, INK outline, shade bands). Feet at (x, y);
// side views face +x when facing = 1.
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
export const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
export const bev = (g, x, y, w, h, c, col, lw = 6) => { T.poly(g, bevPts(x, y, w, h, c)); T.ink(g, col, lw); };
// fill a shape, paint shade bands clipped to it, then outline once
export function shaded(g, pts, base, bands, lw = 6) {
  T.poly(g, pts); T.ink(g, base, 0);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
export function oct(g, x, y, r, fillc, lw = 6, ry = r) { const k = 0.41; T.poly(g, [[x - r * k, y - ry], [x + r * k, y - ry], [x + r, y - ry * k], [x + r, y + ry * k], [x + r * k, y + ry], [x - r * k, y + ry], [x - r, y + ry * k], [x - r, y - ry * k]]); T.ink(g, fillc, lw); }
// a neon tube: dark socket, bright core, soft glow
export function neon(g, x, y, w, h, col, a = 0.5) { box(g, x, y, w, h, col, 4); fill(g, x + 3, y + 3, Math.max(2, w - 6), Math.max(2, Math.min(h - 6, 5)), '#ffffff'); glow(g, x + w / 2, y + h / 2, Math.max(w, h) * 0.7, col, a); }

// ---------- palette ----------
export const C = {
  steel: '#5c6884', steelL: '#8492b0', steelD: '#3e475e', steelDD: '#2a3044',
  cyan: '#3ef0ff', mag: '#ff4ad8', yel: '#ffd23f', lime: '#7dff6a', red: '#ff4a4a',
  glass: '#4aa8d0', glassL: '#a8e8ff', glassD: '#2e7096', street: '#33374a', streetD: '#262938', streetL: '#454a60',
};

// ---------- background layers ----------
// backgrounds sit behind a dusk haze so platforms, neon edges and foes stay the brightest things on screen
export function dimBg(g, col = 'rgba(40,30,80,.38)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
// wordless signs: simple icons a 5-year-old knows
function signIcon(g, kind, cx, cy, s = 1) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  if (kind === 'heart') { T.poly(g, [[0, 22], [-26, -2], [-26, -16], [-16, -26], [-6, -26], [0, -18], [6, -26], [16, -26], [26, -16], [26, -2]]); T.ink(g, '#ff5a9a', 4); }
  else if (kind === 'bolt') { T.poly(g, [[6, -28], [-16, 4], [-2, 4], [-8, 28], [16, -6], [2, -6]]); T.ink(g, C.yel, 4); }
  else if (kind === 'robot') { bev(g, -22, -20, 44, 36, 6, '#c8d4e8', 4); fill(g, -12, -8, 8, 8, C.cyan); fill(g, 4, -8, 8, 8, C.cyan); fill(g, -10, 6, 20, 4, INK); fill(g, -2, -30, 4, 10, '#c8d4e8'); fill(g, -5, -34, 10, 6, C.red); }
  else if (kind === 'bowl') { T.poly(g, [[-26, -4], [26, -4], [18, 18], [-18, 18]]); T.ink(g, '#ff8a3a', 4); for (const k of [-10, 2, 14]) T.line(g, [[k, -10], [k + 4, -26]], 4, '#ffffff'); }
  else if (kind === 'star') { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; p.push([Math.cos(a) * r, Math.sin(a) * r]); } T.poly(g, p); T.ink(g, C.yel, 4); }
  else if (kind === 'gem') { T.poly(g, [[-20, -8], [-10, -20], [10, -20], [20, -8], [0, 22]]); T.ink(g, C.cyan, 4); }
  g.restore();
}
// flying car seen far away: a small bevelled pod with a light trail
function farCar(g, x, y, dir, col, s = 1) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  g.save(); g.globalAlpha = 0.35; fill(g, -160, -4, 130, 8, col); g.restore();
  T.poly(g, [[-34, 6], [-38, -6], [-20, -18], [18, -18], [36, -4], [34, 6]]); T.ink(g, col === C.mag ? '#c84aa8' : '#3a9ac0', 3);
  fill(g, -14, -15, 26, 7, '#d8f6ff'); fill(g, -36, 2, 70, 4, 'rgba(0,0,0,.3)'); fill(g, 30, -4, 6, 5, '#fff6c0'); glow(g, 36, -2, 22, '#fff6c0', 0.6); fill(g, -38, -2, 5, 5, C.red);
  g.restore();
}
export function cyberSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#1e1a4e', '#3a2c7a', '#6a3c92', '#b85a9a', '#f0907a']); g.fillRect(0, 0, 1920, h);
  // big pale planet-moon and a few stars
  T.sunGlow(g, 1560, 170, 280, '#ffd0f0', 0.4); oct(g, 1560, 170, 80, '#f0d0e8', 0); oct(g, 1534, 150, 18, '#dcb6d6', 0); oct(g, 1586, 200, 12, '#dcb6d6', 0);
  const r = rnd(5); for (let i = 0; i < 40; i++) { const x = r() * 1920, y = r() * 420, k = 0.5 + 0.5 * Math.sin(t * 4 + i); fill(g, x, y, 4, 4, alpha('#ffffff', 0.35 + 0.4 * k)); }
  cyberFar(g, t, 1080);
}
// far skyline: tall glass towers in cool violets, thin neon crowns, blinking spires, sky lanes with tiny cars
export function cyberFar(g, t, base = 1080) {
  const r = rnd(17);
  for (let x = -40; x < 1960;) {
    const w = 80 + r() * 120, hh = 380 + r() * 460, top = base - hh, col = r() < 0.5 ? '#3e3a7e' : '#35447e', crown = r() < 0.5 ? C.cyan : C.mag;
    const cut = r() < 0.5 ? 26 : 0;
    T.poly(g, [[x, base], [x, top + cut], [x + cut, top], [x + w - cut, top], [x + w, top + cut], [x + w, base]]); T.ink(g, col, 0);
    for (let yy = top + 30; yy < base - 20; yy += 30) for (let xx = x + 10; xx < x + w - 14; xx += 22) if (r() < 0.32) fill(g, xx, yy, 10, 14, r() < 0.3 ? alpha(crown, 0.55) : '#5a66a8');
    fill(g, x + cut, top, w - cut * 2, 4, alpha(crown, 0.8));
    if (r() < 0.45) { const sx = x + w / 2 - 3; fill(g, sx, top - 80, 6, 80, col); if (Math.sin(t * 5 + x) > -0.2) { fill(g, sx - 3, top - 88, 12, 10, C.red); glow(g, sx + 3, top - 83, 26, C.red, 0.5); } }
    x += w + 10;
  }
  for (const [ly, dir, sp] of [[330, 1, 140], [420, -1, 110]]) for (let i = 0; i < 5; i++) { const x = ((i * 430 + t * sp * dir) % 2150 + 2150) % 2150 - 120; farCar(g, x, ly + (i % 2) * 18, dir, i % 2 ? C.mag : C.cyan, 0.8); }
  g.fillStyle = 'rgba(120,90,170,.28)'; g.fillRect(0, base - 340, 1920, 340);
}
// near layer: glass towers with frames, neon edge strips, wordless signs, a sky bridge, holo ads, street lamps
const TOW = [
  { x: -40, w: 330, top: 300, col: '#2a3c66', sign: ['robot', C.cyan] },
  { x: 330, w: 260, top: 470, col: '#36305e', sign: ['bowl', C.mag] },
  { x: 640, w: 340, top: 250, col: '#264660', sign: ['heart', C.mag] },
  { x: 1040, w: 280, top: 430, col: '#342f62', sign: ['bolt', C.yel] },
  { x: 1370, w: 300, top: 330, col: '#2a3c66', sign: ['star', C.cyan] },
  { x: 1720, w: 240, top: 490, col: '#36305e', sign: ['gem', C.cyan] }];
function tower(g, b, groundY, t, i) {
  const { x, w, top, col } = b, lite = i % 2 ? '#4a4a80' : '#3e5c8a', dark = '#1e2442', c = 34;
  shaded(g, [[x, groundY], [x, top + c], [x + c, top], [x + w - c, top], [x + w, top + c], [x + w, groundY]], col,
    [[x, top, 18, groundY - top, lite], [x + w - 26, top, 26, groundY - top, dark]], 6);
  // glass bands with frames, every few floors a lit row
  for (let y = top + 50, k = 0; y < groundY - 140; y += 64, k++) {
    box(g, x + 26, y, w - 58, 40, k % 3 === 1 ? '#40689a' : '#222f52', 4);
    for (let xx = x + 26 + 46; xx < x + w - 40; xx += 46) fill(g, xx, y + 2, 4, 36, INK);
    fill(g, x + 30, y + 4, (w - 66) * 0.3, 5, 'rgba(200,240,255,.18)');
  }
  // vertical neon strip on the edge and a crown light
  const nc = b.sign[1]; fill(g, x + w - 18, top + 40, 6, groundY - top - 200, nc); glow(g, x + w - 15, top + 200, 60, nc, 0.25);
  fill(g, x + c, top - 4, w - c * 2, 6, nc);
  // hanging sign with an icon, swaying a little
  const sx = x + 24, sy = top + 90 + (i % 3) * 50, sw = Math.sin(t * 2 + i) * 0.03;
  g.save(); g.translate(sx, sy); g.rotate(sw); fill(g, 40, -20, 6, 20, '#20263a');
  bev(g, 0, 0, 86, 86, 10, '#141a2e', 5); g.lineWidth = 4; g.strokeStyle = nc; T.poly(g, bevPts(6, 6, 74, 74, 8)); g.stroke();
  signIcon(g, b.sign[0], 43, 43, 1); glow(g, 43, 43, 80, nc, 0.3); g.restore();
}
function holoAd(g, x, y, w, h, kind, col, t) {
  const fl = 0.55 + 0.15 * Math.sin(t * 9) + (Math.sin(t * 23) > 0.92 ? -0.3 : 0);
  g.save(); g.globalAlpha = fl * 0.6;
  T.poly(g, [[x - 20, y + h + 70], [x + w + 20, y + h + 70], [x + w, y + h], [x, y + h]]); T.ink(g, alpha(col, 0.25), 0);
  box(g, x, y, w, h, alpha(col, 0.35), 0); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(x, y, w, h);
  for (let yy = y + 6; yy < y + h; yy += 10) fill(g, x, yy, w, 2, alpha('#ffffff', 0.18));
  g.globalAlpha = fl; signIcon(g, kind, x + w / 2, y + h / 2, h / 70); g.restore();
  fill(g, x + w / 2 - 20, y + h + 70, 40, 12, '#20263a');
}
function skyBridge(g, x0, x1, y) {
  shaded(g, bevPts(x0, y, x1 - x0, 60, 14), '#3a4a6e', [[x0, y, x1 - x0, 10, '#6a7aa0'], [x0, y + 46, x1 - x0, 14, '#252e4a']], 5);
  for (let x = x0 + 20; x < x1 - 40; x += 50) box(g, x, y + 16, 36, 24, '#6ab4e0', 3);
  fill(g, x0 + 10, y + 60, x1 - x0 - 20, 5, C.cyan); glow(g, (x0 + x1) / 2, y + 62, (x1 - x0) * 0.4, C.cyan, 0.2);
}
function lamp(g, lx, groundY, t) {
  shaded(g, bevPts(lx - 18, groundY - 26, 36, 26, 6), '#2a3044', [], 4);
  box(g, lx - 6, groundY - 330, 12, 306, '#2a3044', 4); fill(g, lx - 3, groundY - 326, 4, 290, C.cyan);
  T.poly(g, [[lx - 70, groundY - 340], [lx + 6, groundY - 340], [lx + 6, groundY - 322], [lx - 60, groundY - 322]]); T.ink(g, '#2a3044', 4);
  fill(g, lx - 62, groundY - 322, 56, 6, '#bfefff'); glow(g, lx - 34, groundY - 300, 90, C.cyan, 0.15);
}
export function cyberMid(g, t, groundY) {
  TOW.forEach((b, i) => tower(g, b, groundY, t, i));
  skyBridge(g, 290, 660, 560); skyBridge(g, 1300, 1390, 620);
  holoAd(g, 1090, 250, 150, 96, 'robot', C.cyan, t); holoAd(g, 400, 300, 130, 86, 'heart', C.mag, t + 1);
  for (const [ly, dir, sp] of [[200, 1, 220], [380, -1, 180]]) for (let i = 0; i < 3; i++) { const x = ((i * 760 + t * sp * dir) % 2300 + 2300) % 2300 - 190; farCar(g, x, ly, dir, dir > 0 ? C.cyan : C.mag, 1.5); }
  for (const lx of [300, 900, 1500]) lamp(g, lx, groundY, t);
  dimBg(g, 'rgba(36,28,76,.5)');
}

// ---------- tiles (96 px at scale 1) ----------
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const plate = (col = C.steel, l = C.steelL, d = C.steelD) => {
    box(g, 0, 0, S, S, col, lw); fill(g, 3, 3, S - 6, 8, l); fill(g, 3, S - 12, S - 6, 9, d);
    fill(g, S / 2 - 2, 12, 4, S - 24, d); for (const [a, b] of [[10, 18], [S - 18, 18], [10, S - 26], [S - 18, S - 26]]) { fill(g, a, b, 8, 8, l); fill(g, a + 2, b + 6, 6, 2, d); }
  };
  const neonEdge = (col, y0 = 0) => { fill(g, 0, y0, S, 14, '#20263a'); fill(g, 4, y0 + 4, S - 8, 6, col); fill(g, 4, y0 + 4, S - 8, 2, '#ffffff'); glow(g, S / 2, y0 + 7, 60, col, 0.45); };
  if (kind === 'metalTop') { plate(); neonEdge(C.cyan); box(g, 0, 0, S, S, null, lw); }
  else if (kind === 'metal') { plate(C.steelD, C.steel, C.steelDD); T.line(g, [[14, S - 18], [S - 14, 18]], 4, C.steelDD); }
  else if (kind === 'glassTop') {
    box(g, 0, 0, S, S, C.glass, lw); fill(g, 3, 20, S - 6, 10, C.glassL); fill(g, 3, S - 16, S - 6, 13, C.glassD);
    for (const k of [18, 50]) T.poly(g, [[k, S - 10], [k + 18, 34], [k + 30, 34], [k + 12, S - 10]]), T.ink(g, 'rgba(220,248,255,.4)', 0);
    fill(g, S / 2 - 3, 18, 6, S - 18, C.steelL); box(g, S / 2 - 3, 18, 6, S - 18, null, 2); neonEdge(C.mag); box(g, 0, 0, S, S, null, lw);
  }
  else if (kind === 'glass') { box(g, 0, 0, S, S, C.steelL, lw); for (const yy of [8, 52]) { box(g, 8, yy, S - 16, 36, C.glass, 3); fill(g, 12, yy + 4, 30, 6, C.glassL); fill(g, 8, yy + 28, S - 16, 8, C.glassD); } }
  else if (kind === 'ledge') {
    shaded(g, bevPts(0, 0, S, 40, 0), C.steel, [[0, 0, S, 8, C.steelL], [0, 30, S, 10, C.steelD]], lw);
    fill(g, 0, 40, S, 8, '#20263a'); fill(g, 4, 41, S - 8, 5, C.cyan); glow(g, S / 2, 50, 40, C.cyan, 0.35);
    for (const k of [14, 70]) { fill(g, k, 14, 12, 12, C.steelD); fill(g, k + 3, 17, 6, 6, C.yel); }
  }
  else if (kind === 'vent') {
    plate(C.steelD, C.steel, C.steelDD); oct(g, S / 2, S / 2, 34, '#1a1e2c', 5);
    g.save(); g.translate(S / 2, S / 2); g.rotate(t * 6); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); T.poly(g, [[-6, -4], [6, -4], [10, -28], [-4, -28]]); T.ink(g, '#8492b0', 3); } g.restore();
    oct(g, S / 2, S / 2, 8, C.cyan, 3);
  }
  else if (kind === 'crate') {
    box(g, 0, 0, S, S, '#3a4460', lw); bev(g, 8, 8, S - 16, S - 16, 10, '#4c5878', 4); fill(g, 8, S / 2 - 6, S - 16, 12, '#20263a'); fill(g, 12, S / 2 - 3, S - 24, 6, C.lime); glow(g, S / 2, S / 2, 50, C.lime, 0.3);
    signIcon(g, 'bolt', S / 2, 26, 0.55); for (const [a, b] of [[12, 12], [S - 20, 12], [12, S - 20], [S - 20, S - 20]]) fill(g, a, b, 8, 8, C.steelL);
  }
  else if (kind === 'street') {
    box(g, 0, 0, S, S, C.street, lw); fill(g, 3, 3, S - 6, 8, C.streetL);
    for (const [a, b, w, h] of [[12, 30, 10, 8], [60, 70, 12, 8], [30, 80, 8, 8]]) fill(g, a, b, w, h, C.streetD);
    box(g, 16, 40, 62, 12, '#1e2234', 3); fill(g, 19, 43, 56, 6, alpha(C.cyan, 0.85)); glow(g, 47, 46, 46, C.cyan, 0.3);
  }
  else if (kind === 'streetDeep') { box(g, 0, 0, S, S, C.streetD, lw); for (const [a, b] of [[20, 20], [62, 46], [34, 70]]) fill(g, a, b, 10, 8, C.street); }
  g.restore();
}

// ---------- foes ----------
// a straight block from a to b, w thick: legs without round joints
export function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
// screen face: dark visor with block eyes; mood 0 calm (cyan), 1 angry (red, slanted lids)
export function screenEyes(g, x, y, w, h, angry, look = 0) {
  bev(g, x, y, w, h, 10, '#141a2e', 5);
  const col = angry ? C.red : C.cyan, ew = w * 0.22, eh = h * 0.5, ey = y + h * 0.25;
  for (const ex of [x + w * 0.2, x + w * 0.58]) {
    fill(g, ex + look * 6, ey, ew, eh, col); fill(g, ex + look * 6 + 3, ey + 3, ew * 0.4, eh * 0.3, '#ffffff');
    if (angry) T.poly(g, ex < x + w / 2 ? [[ex - 4, ey - 2], [ex + ew + 4, ey + eh * 0.45], [ex + ew + 4, ey - 2]] : [[ex - 4, ey - 2], [ex - 4, ey + eh * 0.45], [ex + ew + 4, ey - 2]]), T.ink(g, '#141a2e', 0);
  }
  glow(g, x + w / 2, y + h / 2, w * 0.7, col, 0.3);
}
// bark: three wordless sound arcs, thick outlined strokes
export function barkWave(g, x, y, dir = 1, k = 0.5, col = C.red) {
  for (let i = 0; i < 3; i++) {
    const r = 28 + i * 24 + k * 8, pts = []; for (let j = -3; j <= 3; j++) { const a = j * 0.2; pts.push([x + dir * Math.cos(a) * r, y + Math.sin(a) * r]); }
    g.save(); g.globalAlpha = 1 - i * 0.22; g.lineCap = 'square'; T.poly(g, pts, false); g.strokeStyle = INK; g.lineWidth = 16; g.lineJoin = 'miter'; g.stroke(); g.strokeStyle = col; g.lineWidth = 8; g.stroke(); g.restore();
  }
}
const DOG = { body: '#dfe5ee', bodyL: '#ffffff', bodyD: '#a8b2c4', joint: '#3e475e', jointL: '#5c6884', paw: '#2a3044' };
// robot dog side: bevelled body with a neon stripe, screen-face head, antenna ears and tail, 4 jointed legs
export function robodogSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, walk = 1, angry = 0 } = o, nc = angry ? C.red : C.cyan;
  const ph = walk ? t * 14 : 0, bob = walk ? Math.abs(Math.sin(ph)) * 5 : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-150, -6, 320, 12);
  const leg = (hx, hy, a, back, dark) => {
    const L1 = 44, L2 = 42, kx = hx + Math.sin(a) * L1, ky = hy + Math.cos(a) * L1, bend = back ? -0.35 : 0.3;
    const fx = kx + Math.sin(a + bend) * L2, fy = Math.min(-14, ky + Math.cos(a + bend) * L2);
    seg(g, [hx, hy], [kx, ky], 36, dark ? DOG.bodyD : DOG.body); seg(g, [kx, ky], [fx, fy], 28, dark ? DOG.jointL : DOG.joint);
    oct(g, kx, ky, 15, dark ? DOG.joint : DOG.jointL, 4); bev(g, fx - 24, fy - 4, 54, 18, 6, DOG.paw, 5);
  };
  const sw = walk ? 0.32 : 0, HIP = -100;
  leg(-84, HIP - bob, Math.sin(ph + Math.PI) * sw, 1, 1); leg(62, HIP - bob, Math.sin(ph) * sw, 0, 1);
  g.save(); g.translate(0, -bob);
  // tail antenna with a light
  seg(g, [-128, -150], [-166, -200 + Math.sin(ph) * 6], 12, DOG.joint, 4); oct(g, -168, -204 + Math.sin(ph) * 6, 12, nc, 4); glow(g, -168, -204, 30, nc, 0.5);
  // body with shoulder and hip plates
  const BODY = bevPts(-140, -192, 236, 100, 26);
  shaded(g, BODY, DOG.body, [[-140, -192, 236, 14, DOG.bodyL], [-140, -116, 236, 24, DOG.bodyD], [-140, -192, 22, 100, DOG.bodyD]], 6);
  box(g, -100, -156, 170, 16, '#20263a', 4); fill(g, -96, -152, 162, 8, nc); glow(g, -15, -148, 110, nc, 0.25);
  for (const px of [-118, 30]) shaded(g, bevPts(px, -132, 70, 48, 12), DOG.bodyD, [[px, -132, 70, 10, DOG.body]], 5);
  bev(g, -74, -186, 64, 24, 6, DOG.bodyD, 4); for (const k of [-64, -48, -32]) fill(g, k, -180, 8, 12, DOG.joint);
  // thick neck block, then a big head close to the shoulders
  shaded(g, [[48, -186], [64, -212], [112, -206], [100, -178]], DOG.bodyD, [[48, -212, 70, 10, DOG.body]], 6);
  const HX = 62, HY = -296;
  shaded(g, bevPts(HX, HY, 136, 112, 22), DOG.body, [[HX, HY, 136, 14, DOG.bodyL], [HX, HY + 88, 136, 24, DOG.bodyD]], 6);
  const open = o.bark ? 1 : 0;
  shaded(g, bevPts(HX + 116, HY + 54, 60, 34, 10), DOG.body, [[HX + 116, HY + 76, 60, 12, DOG.bodyD]], 5);
  if (open) { bev(g, HX + 118, HY + 90, 54, 22, 6, DOG.joint, 4); fill(g, HX + 126, HY + 96, 38, 5, nc); }
  fill(g, HX + 164, HY + 56, 12, 10, INK);
  screenEyes(g, HX + 46, HY + 16, 82, 48, angry, 0.6);
  const ea = angry ? -0.15 : 0.25;
  g.save(); g.translate(HX + 34, HY + 8); g.rotate(ea); T.poly(g, [[-18, 0], [18, 0], [10, -64], [-8, -64]]); T.ink(g, DOG.bodyD, 5); fill(g, -6, -52, 12, 38, DOG.joint); g.restore();
  g.restore();
  leg(-88, HIP - bob, Math.sin(ph) * sw, 1, 0); leg(58, HIP - bob, Math.sin(ph + Math.PI) * sw, 0, 0);
  g.restore();
}
export function robodogFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0 } = o, nc = angry ? C.red : C.cyan;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-120, -6, 240, 12);
  // back legs peek out wide behind
  for (const sx of [-1, 1]) { seg(g, [sx * 80, -120], [sx * 86, -14], 30, DOG.jointL); bev(g, sx * 86 - 24, -20, 48, 20, 5, DOG.paw, 5); }
  // body behind the head
  shaded(g, bevPts(-104, -186, 208, 96, 22), DOG.body, [[-104, -186, 208, 14, DOG.bodyL], [-104, -112, 208, 22, DOG.bodyD]], 6);
  // front legs
  for (const sx of [-1, 1]) { seg(g, [sx * 48, -130], [sx * 50, -64], 38, DOG.body); oct(g, sx * 50, -64, 16, DOG.jointL, 4); seg(g, [sx * 50, -64], [sx * 52, -16], 30, DOG.joint); bev(g, sx * 52 - 28, -22, 56, 22, 6, DOG.paw, 5); shaded(g, bevPts(sx * 50 - 34, -150, 68, 44, 12), DOG.bodyD, [[sx * 50 - 34, -150, 68, 10, DOG.body]], 5); }
  // chest light
  bev(g, -24, -166, 48, 30, 6, '#20263a', 4); fill(g, -16, -159, 32, 16, nc); glow(g, 0, -151, 50, nc, 0.4);
  // ears
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 60, -316); g.rotate(sx * (angry ? 0.08 : 0.3)); T.poly(g, [[-16, 0], [16, 0], [8, -60], [-8, -60]]); T.ink(g, DOG.bodyD, 5); fill(g, -6, -48, 12, 34, DOG.joint); g.restore(); }
  // head with screen face and a snout below it
  shaded(g, bevPts(-84, -326, 168, 124, 22), DOG.body, [[-84, -326, 168, 14, DOG.bodyL], [-84, -226, 168, 24, DOG.bodyD]], 6);
  screenEyes(g, -64, -304, 128, 60, angry);
  shaded(g, bevPts(-38, -236, 76, 38, 10), DOG.body, [[-38, -212, 76, 14, DOG.bodyD]], 5); fill(g, -12, -232, 24, 12, INK);
  if (o.bark) { bev(g, -32, -202, 64, 24, 6, DOG.joint, 4); fill(g, -22, -195, 44, 5, nc); }
  g.restore();
}

// drone: a hovering bevelled box with one camera eye, rotor arms, little skids. Anchor = body centre (it flies).
// o.alert: red eye, scan beam down (it saw Sava and swoops); o.drop: an energy ball hangs under it
const DRN = { body: '#ffd23f', bodyL: '#fff0a0', bodyD: '#d8a020', top: '#ffe680', arm: '#2a3044', armL: '#4a5470', rotor: '#e8eef8' };
function rotor(g, x, y, w, t, side) {
  seg(g, [x, y + 4], [x, y + 20], 10, DRN.arm, 4);
  const k = Math.abs(Math.sin(t * 40)), ww = side ? w : w * (0.4 + 0.6 * k);
  g.save(); g.globalAlpha = 0.35; bev(g, x - w / 2, y - 9, w, 18, 8, DRN.rotor, 0); g.restore();
  bev(g, x - ww / 2, y - 7, ww, 14, 6, DRN.rotor, 4); oct(g, x, y, 10, DRN.arm, 4);
}
function cameraEye(g, x, y, r, alert, look = 0) {
  const col = alert ? C.red : C.cyan;
  oct(g, x, y, r, '#141a2e', 5); oct(g, x + look * r * 0.2, y, r * 0.62, col, 4); oct(g, x + look * r * 0.25, y, r * 0.3, INK, 0);
  fill(g, x - r * 0.35 + look * r * 0.2, y - r * 0.4, r * 0.25, r * 0.25, '#ffffff'); glow(g, x, y, r * 2, col, 0.35);
}
export function energyBall(g, x, y, r = 22, t = 0, col = C.cyan) {
  glow(g, x, y, r * 2.4, col, 0.55); oct(g, x, y, r, col, 4); oct(g, x - r * 0.2, y - r * 0.2, r * 0.45, '#ffffff', 0);
  for (let i = 0; i < 4; i++) { const a = t * 6 + i * Math.PI / 2; fill(g, x + Math.cos(a) * r * 1.4 - 3, y + Math.sin(a) * r * 1.4 - 3, 6, 6, col); }
}
function scanBeam(g, x, y, len, col) {
  g.save(); g.globalAlpha = 0.28; T.poly(g, [[x - 18, y], [x + 18, y], [x + 90, y + len], [x - 90, y + len]]); T.ink(g, col, 0); g.restore();
  g.save(); g.globalAlpha = 0.6; fill(g, x - 90, y + len - 6, 180, 6, col); g.restore();
}
export function droneSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, alert = 0 } = o, col = alert ? C.red : C.cyan, hov = Math.sin(t * 5) * 6, tilt = alert ? 0.18 : 0.06;
  g.save(); g.translate(x, y + hov); g.scale(s * facing, s); g.rotate(tilt);
  if (alert && o.beam) scanBeam(g, 30, 50, o.beam, col);
  // arms back and front with rotors on top
  seg(g, [-60, -20], [-118, -44], 16, DRN.arm, 5); seg(g, [60, -20], [118, -44], 16, DRN.arm, 5);
  rotor(g, -118, -66, 110, t, 1); rotor(g, 118, -66, 110, t + 0.3, 1);
  // skids
  seg(g, [-40, 44], [-48, 72], 10, DRN.arm, 4); seg(g, [40, 44], [48, 72], 10, DRN.arm, 4); bev(g, -76, 68, 152, 12, 5, DRN.arm, 4);
  // body
  shaded(g, bevPts(-84, -48, 168, 96, 22), DRN.body, [[-84, -48, 168, 14, DRN.bodyL], [-84, 26, 168, 22, DRN.bodyD], [-84, -48, 18, 96, DRN.bodyD]], 6);
  box(g, -70, 6, 110, 10, '#141a2e', 3); fill(g, -66, 8, 102, 6, col);
  fill(g, -60, -34, 8, 8, C.yel); fill(g, -44, -34, 8, 8, DRN.bodyL);
  // camera eye on the nose
  shaded(g, bevPts(40, -36, 64, 64, 14), '#2a3044', [], 5); cameraEye(g, 74, -4, 24, alert, 0.6);
  if (o.drop) { seg(g, [0, 48], [0, 92], 6, DRN.arm, 3); energyBall(g, 0, 112, 20, t, col); }
  g.restore();
}
// front view in light 3/4 from above: two back rotors high and small behind the body, two front rotors low and big,
// the top face of the body visible, a face panel with the camera eye
export function droneFront(g, o) {
  const { x, y, s = 1, t = 0, alert = 0 } = o, col = alert ? C.red : C.cyan, hov = Math.sin(t * 5) * 6;
  g.save(); g.translate(x, y + hov); g.scale(s, s);
  if (alert && o.beam) scanBeam(g, 0, 56, o.beam, col);
  for (const sx of [-1, 1]) { seg(g, [sx * 40, -60], [sx * 104, -92], 14, DRN.armL, 4); rotor(g, sx * 104, -110, 92, t + 0.5 + (sx > 0 ? 0.2 : 0), 0); }
  for (const sx of [-1, 1]) { seg(g, [sx * 36, 50], [sx * 50, 80], 10, DRN.arm, 4); bev(g, sx * 50 - 22, 76, 44, 12, 5, DRN.arm, 4); }
  // top face, then the front face
  shaded(g, [[-78, -50], [78, -50], [60, -80], [-60, -80]], DRN.top, [[-80, -80, 160, 8, DRN.bodyL]], 6);
  shaded(g, bevPts(-78, -50, 156, 104, 18), DRN.body, [[-78, -50, 156, 12, DRN.bodyL], [-78, 32, 156, 22, DRN.bodyD], [-78, -50, 14, 104, DRN.bodyD], [64, -50, 14, 104, DRN.bodyD]], 6);
  bev(g, -52, -38, 104, 74, 14, '#2a3044', 5); cameraEye(g, 0, -2, 30, alert);
  for (const sx of [-1, 1]) { fill(g, sx * 64 - 4, -36, 8, 8, sx < 0 ? C.yel : col); seg(g, [sx * 30, -80], [sx * 40, -112], 6, DRN.arm, 3); oct(g, sx * 40, -116, 7, col, 3); }
  box(g, -40, 40, 80, 8, '#141a2e', 3); fill(g, -36, 41, 72, 5, col);
  for (const sx of [-1, 1]) { seg(g, [sx * 70, -10], [sx * 146, 8], 18, DRN.arm, 5); rotor(g, sx * 146, -12, 128, t + (sx > 0 ? 0.3 : 0), 0); }
  if (o.drop) { seg(g, [0, 56], [0, 96], 6, DRN.arm, 3); energyBall(g, 0, 116, 20, t, col); }
  g.restore();
}

// laser turret: hazard-striped base, swivel neck, bevelled head with a visor and a lens barrel (side faces +x).
// o.mode: 0 idle (cyan lens scans), 1 charge (lens grows bright, warning rings), 2 fire (red beam of o.beam px)
const TUR = { body: '#e8ecf4', bodyL: '#ffffff', bodyD: '#a8b0c2', dark: '#2a3044', darkL: '#4a5470', haz: '#ff7a2a' };
function hazardBand(g, x, y, w, h) {
  g.save(); T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); g.clip(); fill(g, x, y, w, h, TUR.haz); g.fillStyle = TUR.dark;
  for (let k = -h; k < w + h; k += 36) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + 18, y + h); g.lineTo(x + k + 18 + h, y); g.lineTo(x + k + h, y); g.closePath(); g.fill(); }
  g.restore(); box(g, x, y, w, h, null, 5);
}
function lensCol(mode) { return mode === 2 ? C.red : mode === 1 ? '#ffb02a' : C.cyan; }
export function laserBeam(g, x, y, len, t = 0, col = C.red, w = 22) {
  const fl = 1 + Math.sin(t * 40) * 0.12;
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = linGrad(g, 0, y - w * 1.6, 0, y + w * 1.6, [alpha(col, 0), alpha(col, 0.5), alpha(col, 0)]); g.fillRect(x, y - w * 1.6 * fl, len, w * 3.2 * fl); g.restore();
  box(g, x, y - w / 2, len, w, col, 4); fill(g, x, y - w * 0.18, len, w * 0.36, '#fff4f0');
  for (let i = 0; i < 5; i++) { const px = x + ((t * 600 + i * len / 5) % len); fill(g, px, y - 3, 14, 6, '#ffffff'); }
}
function chargeRings(g, x, y, k, col) { for (let i = 0; i < 2; i++) { const r = 22 + ((k + i * 0.5) % 1) * 40; g.save(); g.globalAlpha = 1 - ((k + i * 0.5) % 1); g.lineWidth = 6; g.strokeStyle = col; T.poly(g, bevPts(x - r, y - r, r * 2, r * 2, r * 0.4)); g.stroke(); g.restore(); } }
export function turretSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, mode = 0 } = o, col = lensCol(mode), recoil = mode === 2 ? -8 : 0, aim = o.aim || 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-120, -6, 240, 12);
  // base
  shaded(g, bevPts(-104, -70, 208, 70, 14), TUR.dark, [[-104, -70, 208, 10, TUR.darkL]], 6); hazardBand(g, -92, -46, 184, 22);
  shaded(g, bevPts(-40, -112, 80, 46, 8), TUR.darkL, [[-40, -112, 80, 8, '#6a7490']], 5);
  oct(g, 0, -124, 26, TUR.dark, 5);
  g.save(); g.translate(0, -164); g.rotate(aim); g.translate(recoil, 0);
  // barrel
  shaded(g, bevPts(70, -26, 86, 40, 8), TUR.dark, [[60, -26, 96, 8, TUR.darkL]], 5); for (const k of [80, 104, 128]) fill(g, k, -18, 6, 24, TUR.darkL);
  shaded(g, bevPts(150, -34, 34, 56, 8), TUR.body, [[150, -34, 34, 8, TUR.bodyL]], 5); oct(g, 168, -6, 15, col, 4); glow(g, 172, -6, mode ? 90 : 40, col, mode ? 0.7 : 0.4);
  // head
  shaded(g, bevPts(-96, -84, 184, 140, 30), TUR.body, [[-96, -84, 184, 16, TUR.bodyL], [-96, 26, 184, 30, TUR.bodyD], [-96, -84, 20, 140, TUR.bodyD]], 6);
  bev(g, -4, -54, 82, 46, 10, '#141a2e', 5); fill(g, 12, -42, 50, 20, col); fill(g, 16, -39, 16, 7, '#ffffff'); glow(g, 36, -32, 56, col, 0.35);
  hazardBand(g, -80, 22, 140, 16); for (const k of [-64, -40]) { bev(g, k, -60, 16, 50, 4, '#141a2e', 3); }
  g.restore();
  if (mode === 1) chargeRings(g, 168, -170, (t * 2) % 1, col);
  if (mode === 2 && o.beam) laserBeam(g, 184, -170, o.beam, t, col);
  g.restore();
}
export function turretFront(g, o) {
  const { x, y, s = 1, t = 0, mode = 0 } = o, col = lensCol(mode);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-120, -6, 240, 12);
  shaded(g, bevPts(-104, -70, 208, 70, 14), TUR.dark, [[-104, -70, 208, 10, TUR.darkL]], 6); hazardBand(g, -92, -46, 184, 22);
  shaded(g, bevPts(-40, -112, 80, 46, 8), TUR.darkL, [[-40, -112, 80, 8, '#6a7490']], 5);
  // head facing us: wide box, lens barrel pointing at us in the middle, two small vents
  shaded(g, bevPts(-96, -270, 192, 150, 30), TUR.body, [[-96, -270, 192, 16, TUR.bodyL], [-96, -150, 192, 30, TUR.bodyD], [-96, -270, 20, 150, TUR.bodyD], [76, -270, 20, 150, TUR.bodyD]], 6);
  hazardBand(g, -80, -146, 160, 16);
  for (const sx of [-1, 1]) { bev(g, sx * 62 - 14, -240, 28, 56, 6, '#141a2e', 4); for (const k of [-228, -214, -200]) fill(g, sx * 62 - 8, k, 16, 4, TUR.darkL); }
  oct(g, 0, -200, 52, TUR.dark, 6); oct(g, 0, -200, 36, TUR.body, 5); oct(g, 0, -200, 24, col, 4); oct(g, -6, -206, 8, '#ffffff', 0);
  glow(g, 0, -200, mode ? 120 : 60, col, mode ? 0.75 : 0.4);
  if (mode === 1) chargeRings(g, 0, -200, (t * 2) % 1, col);
  if (mode === 2) { glow(g, 0, -200, 200, col, 0.9); oct(g, 0, -200, 40, '#fff4f0', 0); }
  g.restore();
}

// ---------- flying cars ----------
// Built like the approved Megapolis cars v2 (bevelled body, shade bands clipped to it, windows with a pillar and glare,
// doors, handles, mirror, lights, bumpers), but they fly: hover discs sit in the wheel arches and glow downwards.
// kind 'player' = Sava's open red roadster (drawn in two layers so the rider sits between them: layer 'back',
// then the rider, then layer 'front'); 'taxi' = yellow future taxi with a holo roof sign; 'pod' = magenta city pod.
// Anchor = road level under the car (o.lift raises the car above it); side view faces +x.
const HCAR = {
  player: { body: '#ee3e46', light: '#ff9aa0', dark: '#b02630', stripe: '#ffffff', neon: C.cyan },
  taxi: { body: '#ffd23f', light: '#fff0a0', dark: '#d8a420', stripe: INK, neon: C.cyan },
  pod: { body: '#c04ad0', light: '#ea9cf2', dark: '#86289a', stripe: '#ffffff', neon: C.mag },
};
function hoverDisc(g, x, y, R, t, col) {
  const k = 0.8 + 0.2 * Math.sin(t * 30 + x);
  g.save(); g.globalAlpha = 0.5; T.poly(g, [[x - R * 0.8, y + R * 0.6], [x + R * 0.8, y + R * 0.6], [x + R * 0.5, y + R * 0.6 + 60 * k], [x - R * 0.5, y + R * 0.6 + 60 * k]]); T.ink(g, col, 0); g.restore();
  glow(g, x, y + R, R * 1.8, col, 0.45);
  oct(g, x, y, R, '#2a2a34', 7, R * 0.62); oct(g, x, y + 4, R * 0.7, '#4a5470', 5, R * 0.4);
  T.poly(g, [[x - R * 0.56, y + 6], [x + R * 0.56, y + 6], [x + R * 0.4, y + R * 0.34], [x - R * 0.4, y + R * 0.34]]); T.ink(g, col, 4);
  fill(g, x - R * 0.36, y + 10, R * 0.72, 5, '#ffffff');
}
function shadowUnder(g, w, lift) { g.save(); g.globalAlpha = Math.max(0.12, 0.3 - lift / 800); g.fillStyle = '#1e1440'; g.fillRect(-w / 2, -8 + lift, w, 14); g.restore(); }
const SIDE_TAXI = [[-334, -84], [-342, -150], [-316, -198], [-196, -212], [-120, -294], [110, -298], [196, -216], [318, -200], [352, -164], [350, -84],
  [292, -84], [280, -118], [248, -138], [176, -138], [144, -118], [132, -84], [-132, -84], [-146, -118], [-180, -138], [-248, -138], [-280, -118], [-294, -84]];
const SIDE_ROAD = [[-330, -84], [-340, -150], [-318, -200], [-150, -206], [-130, -176], [70, -176], [104, -200], [250, -196], [340, -166], [352, -120], [348, -84],
  [292, -84], [280, -118], [248, -138], [176, -138], [144, -118], [132, -84], [-132, -84], [-146, -118], [-180, -138], [-248, -138], [-280, -118], [-294, -84]];
export function hoverCarSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, kind = 'taxi', layer = 'all', lift = 70 } = o, P = HCAR[kind], hov = Math.sin(t * 4) * 6;
  const back = layer !== 'front', front = layer !== 'back', R = kind === 'player';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (back && lift > 0) shadowUnder(g, 640, lift);
  g.translate(0, -lift + hov);
  if (back && R) {
    // rear spoiler on struts and the seat back the rider leans on
    for (const k of [-300, -250]) box(g, k, -246, 12, 50, '#2a3044', 4);
    shaded(g, bevPts(-336, -266, 130, 24, 6), P.body, [[-336, -266, 130, 7, P.light]], 6);
    if (!o.noSeat) shaded(g, bevPts(-150, -270, 50, 96, 10), '#2a3044', [[-150, -270, 50, 10, '#4a5470']], 5);
  }
  if (front) {
    const BODY = R ? SIDE_ROAD : SIDE_TAXI;
    for (const wx of [-214, 212]) { T.poly(g, [[wx - 84, -84], [wx - 70, -118], [wx - 36, -142], [wx + 32, -142], [wx + 66, -118], [wx + 82, -84]]); T.ink(g, '#16161c', 0); }
    T.poly(g, BODY); T.ink(g, P.body, 7);
    g.save(); T.poly(g, BODY); g.clip();
    fill(g, -360, -118, 720, 40, P.dark); fill(g, -360, -164, 720, 10, P.light); fill(g, -360, -210, 720, 8, P.light);
    if (kind === 'taxi') for (let k = -320; k < 330; k += 36) { fill(g, k, -152, 18, 10, INK); fill(g, k + 18, -142, 18, 10, INK); }
    else { fill(g, -360, -150, 720, 12, P.stripe); fill(g, -360, -132, 720, 5, P.stripe); }
    g.restore(); T.poly(g, BODY); T.ink(g, null, 7);
    // neon underglow strip under the sill
    box(g, -300, -90, 600, 10, '#20263a', 4); fill(g, -296, -88, 592, 5, P.neon); glow(g, 0, -80, 260, P.neon, 0.25);
    if (R) {
      // windscreen frame, cockpit rim, side intake, one door
      T.poly(g, [[70, -176], [104, -200], [60, -262], [38, -262]]); T.ink(g, 'rgba(160,230,255,.55)', 5); T.poly(g, [[56, -250], [66, -250], [88, -206], [78, -206]]); T.ink(g, C.glassL, 0);
      fill(g, -130, -184, 200, 8, '#2a3044');
      T.poly(g, [[200, -176], [262, -176], [250, -150], [212, -150]]); T.ink(g, '#2a3044', 4); for (const k of [214, 230, 246]) fill(g, k, -170, 6, 14, '#4a5470');
      for (const dx of [-130, 120]) T.line(g, [[dx, -172], [dx, -96]], 5, INK); box(g, 70, -160, 40, 12, P.dark, 4);
      T.poly(g, [[110, -206], [148, -212], [150, -186], [116, -184]]); T.ink(g, P.dark, 5);
    } else {
      T.poly(g, [[-182, -212], [-118, -286], [-12, -288], [-12, -212]]); T.ink(g, C.glass, 5);
      T.poly(g, [[10, -212], [10, -288], [104, -288], [176, -216]]); T.ink(g, C.glass, 5);
      for (const gx of [-104, 36]) { T.poly(g, [[gx, -216], [gx + 34, -282], [gx + 54, -282], [gx + 20, -216]]); T.ink(g, C.glassL, 0); }
      fill(g, -114, -294, 224, 8, P.light);
      for (const [dx, y0, y1] of [[-176, -210], [-1, -210], [180, -204]]) T.line(g, [[dx, y0], [dx, y0 + (dx === -1 ? 124 : 84)]], 5, INK);
      box(g, -124, -190, 44, 12, P.dark, 4); box(g, 40, -190, 44, 12, P.dark, 4);
      T.poly(g, [[178, -220], [218, -222], [224, -190], [186, -190]]); T.ink(g, P.dark, 5);
      if (kind === 'taxi') { T.poly(g, [[-66, -298], [66, -298], [56, -340], [-56, -340]]); T.ink(g, '#20263a', 6); fill(g, -48, -334, 96, 30, alpha(C.cyan, 0.85)); for (let k = 0; k < 3; k++) fill(g, -36 + k * 26, -326, 16, 14, INK); glow(g, 0, -320, 90, C.cyan, 0.35); }
      else { for (const k of [-60, 30]) box(g, k, -310, 30, 12, '#2a3044', 4); }
    }
    // long LED headlight and tail light, bumpers
    T.poly(g, [[296, -194], [348, -170], [352, -152], [300, -158]]); T.ink(g, '#e8fbff', 5); glow(g, 350, -166, 70, '#e8fbff', 0.4);
    T.poly(g, [[-338, -184], [-316, -196], [-314, -156], [-340, -156]]); T.ink(g, C.red, 5); glow(g, -336, -176, 40, C.red, 0.35);
    box(g, 300, -118, 58, 30, '#9aa0aa', 5); fill(g, 304, -114, 50, 6, '#c8ccd4'); box(g, -358, -118, 54, 30, '#9aa0aa', 5); fill(g, -354, -114, 46, 6, '#c8ccd4');
    hoverDisc(g, -214, -78, 64, t, P.neon); hoverDisc(g, 212, -78, 64, t + 0.3, P.neon);
  }
  g.restore();
}
export function hoverCarFront(g, o) {
  const { x, y, s = 1, t = 0, kind = 'taxi', layer = 'all', lift = 70 } = o, P = HCAR[kind], hov = Math.sin(t * 4) * 6;
  const back = layer !== 'front', front = layer !== 'back', R = kind === 'player';
  g.save(); g.translate(x, y); g.scale(s, s);
  if (back) shadowUnder(g, 460, lift);
  g.translate(0, -lift + hov);
  if (back && R) {
    for (const sx of [-1, 1]) box(g, sx * 170 - 6, -262, 12, 30, '#2a3044', 4);
    shaded(g, bevPts(-210, -282, 420, 24, 8), P.body, [[-210, -282, 420, 8, P.light]], 6);
    shaded(g, bevPts(-90, -300, 180, 90, 14), '#2a3044', [[-90, -300, 180, 10, '#4a5470']], 5);
  }
  if (front) {
    for (const sx of [-1, 1]) hoverDisc(g, sx * 168, -62, 52, t + (sx > 0 ? 0.3 : 0), P.neon);
    const LOW = [[-216, -66], [-224, -196], [-198, -234], [198, -234], [224, -196], [216, -66]];
    T.poly(g, LOW); T.ink(g, P.body, 7);
    g.save(); T.poly(g, LOW); g.clip(); fill(g, 150, -240, 80, 180, P.dark); fill(g, -230, -232, 460, 10, P.light);
    if (kind === 'taxi') for (let k = -220; k < 220; k += 36) { fill(g, k, -136, 18, 10, INK); fill(g, k + 18, -126, 18, 10, INK); }
    else { fill(g, -44, -240, 26, 180, P.stripe); fill(g, 18, -240, 26, 180, P.stripe); }
    g.restore(); T.poly(g, LOW); T.ink(g, null, 7);
    if (R) {
      T.poly(g, [[-170, -234], [-140, -300], [140, -300], [170, -234]]); T.ink(g, 'rgba(160,230,255,.45)', 6);
      T.poly(g, [[-70, -240], [-46, -292], [-26, -292], [-50, -240]]); T.ink(g, 'rgba(230,250,255,.6)', 0);
    } else {
      const CAB = [[-178, -234], [-140, -326], [140, -326], [178, -234]];
      T.poly(g, CAB); T.ink(g, P.body, 7);
      T.poly(g, [[-152, -240], [-120, -312], [120, -312], [152, -240]]); T.ink(g, C.glass, 5);
      T.poly(g, [[-70, -244], [-40, -306], [-16, -306], [-46, -244]]); T.ink(g, C.glassL, 0); T.poly(g, [[0, -244], [26, -300], [38, -300], [12, -244]]); T.ink(g, C.glassL, 0);
      if (kind === 'taxi') { T.poly(g, [[-66, -326], [66, -326], [56, -368], [-56, -368]]); T.ink(g, '#20263a', 6); fill(g, -48, -362, 96, 30, alpha(C.cyan, 0.85)); for (let k = 0; k < 3; k++) fill(g, -36 + k * 26, -354, 16, 14, INK); glow(g, 0, -348, 90, C.cyan, 0.35); }
    }
    for (const sx of [-1, 1]) {
      T.poly(g, [[sx * 180, -250], [sx * 240, -264], [sx * 240, -232], [sx * 190, -228]]); T.ink(g, P.dark, 5);
      T.poly(g, [[sx * 206, -204], [sx * 108, -194], [sx * 112, -172], [sx * 210, -178]]); T.ink(g, '#e8fbff', 5); glow(g, sx * 160, -188, 70, '#e8fbff', 0.35);
    }
    box(g, -90, -200, 180, 46, '#2a2a32', 5); for (let k = 0; k < 3; k++) fill(g, -80, -192 + k * 14, 160, 5, '#6a6e78'); oct(g, 0, -177, 14, P.neon, 4);
    box(g, -232, -98, 464, 32, '#9aa0aa', 6); fill(g, -226, -94, 452, 6, '#c8ccd4'); box(g, -58, -92, 116, 22, '#f4f4ec', 4);
    box(g, -180, -66, 360, 10, '#20263a', 4); fill(g, -176, -64, 352, 5, P.neon); glow(g, 0, -58, 200, P.neon, 0.25);
  }
  g.restore();
}

// ---------- holo-platform (level 38, new mechanic): appears and vanishes in rhythm ----------
// x, y = top-left of the walking surface, w = width. state 0 solid (cyan), 1 warning (yellow, flickers, k = 0..1
// how close to vanishing), 2 gone (only the emitters and a faint dotted outline).
export function holoPlatform(g, o) {
  const { x, y, w = 288, t = 0, state = 0, k = 0.5 } = o, h = 40;
  const col = state === 1 ? C.yel : C.cyan;
  const emit = ex => { shaded(g, bevPts(ex - 26, y - 12, 52, 64, 10), C.steelD, [[ex - 26, y - 12, 52, 10, C.steel]], 5); oct(g, ex, y + 20, 13, state === 2 ? '#3a4460' : col, 4); if (state !== 2) glow(g, ex, y + 20, 40, col, 0.5); };
  if (state === 2) {
    g.save(); g.globalAlpha = 0.45; g.strokeStyle = C.cyan; g.lineWidth = 4; g.setLineDash([10, 14]); g.strokeRect(x + 26, y, w - 52, h); g.restore();
  } else {
    const on = state === 0 ? 1 : (Math.sin(t * 40) > (k * 1.6 - 0.8) ? 1 : 0.6) * (1 - k * 0.25);
    g.save(); g.globalAlpha = on;
    glow(g, x + w / 2, y + h / 2, w * 0.55, col, 0.35);
    box(g, x + 26, y, w - 52, h, alpha(col, state === 1 ? 0.55 : 0.42), 0);
    fill(g, x + 26, y, w - 52, 7, '#ffffff'); fill(g, x + 26, y + 7, w - 52, 5, col);
    g.save(); g.beginPath(); g.rect(x + 26, y, w - 52, h); g.clip();
    for (let gx = x + 26; gx < x + w - 26; gx += 32) fill(g, gx, y + 12, 3, h - 12, alpha('#ffffff', 0.35));
    const sy = y + 12 + ((t * 60) % (h - 12)); fill(g, x + 26, sy, w - 52, 3, alpha('#ffffff', 0.6));
    if (state === 1) for (let gx = x + 40; gx < x + w - 40; gx += 64) if (((gx / 64) | 0) % 2 === ((t * 8) | 0) % 2) fill(g, gx, y + 14, 24, h - 18, alpha('#1e1440', 0.55));
    g.restore();
    g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(x + 26, y, w - 52, h);
    // light drips under the bridge
    for (let i = 0; i < 4; i++) { const px = x + 50 + i * (w - 100) / 3, d = ((t * 50 + i * 17) % 40); fill(g, px, y + h + d, 6, 10, alpha(col, 1 - d / 40)); }
    g.restore();
  }
  emit(x + 26); emit(x + w - 26);
}
// 3/4 view from the front and above: the same bridge as a slab with depth, four corner emitters
export function holoPlatformFront(g, o) {
  const { x, y, w = 300, d = 110, t = 0, state = 0 } = o, col = state === 1 ? C.yel : C.cyan;
  const tl = [x - w / 2 + d * 0.4, y - d], tr = [x + w / 2 + d * 0.4, y - d], br = [x + w / 2, y], bl = [x - w / 2, y];
  const post = (px, py, back) => { shaded(g, bevPts(px - 22, py - 10, 44, 56, 8), back ? C.steelDD : C.steelD, [[px - 22, py - 10, 44, 8, C.steel]], 5); oct(g, px, py + 16, 11, state === 2 ? '#3a4460' : col, 4); };
  post(tl[0], tl[1], 1); post(tr[0], tr[1], 1);
  if (state === 2) { g.save(); g.globalAlpha = 0.45; g.strokeStyle = C.cyan; g.lineWidth = 4; g.setLineDash([10, 14]); T.poly(g, [tl, tr, br, bl]); g.stroke(); g.restore(); }
  else {
    g.save(); g.globalAlpha = state === 1 ? (Math.sin(t * 40) > 0 ? 1 : 0.65) : 1;
    glow(g, x + d * 0.2, y - d / 2, w * 0.6, col, 0.3);
    T.poly(g, [tl, tr, br, bl]); T.ink(g, alpha(col, 0.38), 0);
    for (let i = 1; i < 6; i++) { const a = i / 6; T.line(g, [[bl[0] + (br[0] - bl[0]) * a, y], [tl[0] + (tr[0] - tl[0]) * a, y - d]], 3, alpha('#ffffff', 0.35)); }
    for (let i = 1; i < 3; i++) { const a = i / 3; T.line(g, [[bl[0] + d * 0.4 * a, y - d * a], [br[0] + d * 0.4 * a, y - d * a]], 3, alpha('#ffffff', 0.35)); }
    box(g, bl[0], y, w, 24, alpha(col, 0.55), 0); fill(g, bl[0], y, w, 6, '#ffffff');
    g.strokeStyle = col; g.lineWidth = 4; T.poly(g, [tl, tr, [br[0], y + 24], [bl[0], y + 24]]); g.stroke();
    g.restore();
  }
  post(bl[0], bl[1], 0); post(br[0], br[1], 0);
}

// ---------- hacker lab (level 39): terminal, lab door, laser barrier ----------
// terminal: o.state 0 locked (red screen, closed lock), 1 hit (sparks, glitch), 2 open (green screen, open lock)
const TRM = { body: '#4c5878', bodyL: '#6c7aa0', bodyD: '#323a54', key: '#8492b0' };
function lockIcon(g, x, y, s, open, col) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.lineWidth = 9; g.strokeStyle = col; g.lineCap = 'butt'; T.poly(g, open ? [[-14, -6], [-14, -30], [14, -30], [14, -40]] : [[-14, -6], [-14, -30], [14, -30], [14, -6]], false); g.stroke();
  bev(g, -24, -8, 48, 36, 6, col, 4); fill(g, -4, 2, 8, 14, '#141a2e'); g.restore();
}
function sparks(g, x, y, t, col = C.yel) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + t, r = 30 + (i % 3) * 14; T.line(g, [[x + Math.cos(a) * 12, y + Math.sin(a) * 12], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 6, col); } glow(g, x, y, 70, col, 0.6); }
function screenCol(st) { return st === 2 ? C.lime : st === 1 ? '#ffffff' : C.red; }
export function terminalFront(g, o) {
  const { x, y, s = 1, t = 0, state = 0 } = o, col = screenCol(state);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-120, -6, 240, 12);
  shaded(g, bevPts(-100, -40, 200, 40, 10), TRM.bodyD, [[-100, -40, 200, 8, TRM.body]], 6);
  shaded(g, bevPts(-50, -150, 100, 116, 10), TRM.body, [[-50, -150, 100, 10, TRM.bodyL], [30, -150, 20, 116, TRM.bodyD]], 6);
  for (const k of [-120, -96, -72]) fill(g, -34, k, 68, 8, TRM.bodyD);
  // keyboard ledge
  shaded(g, [[-124, -150], [124, -150], [110, -184], [-110, -184]], TRM.bodyL, [], 6);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) fill(g, -96 + k * 28 + r * 12, -176 + r * 12, 18, 8, r === 0 && k === 3 ? col : TRM.key);
  // monitor
  shaded(g, bevPts(-120, -350, 240, 170, 18), TRM.body, [[-120, -350, 240, 12, TRM.bodyL], [-120, -200, 240, 20, TRM.bodyD]], 6);
  bev(g, -98, -330, 196, 124, 12, '#0e1222', 5);
  g.save(); T.poly(g, bevPts(-98, -330, 196, 124, 12)); g.clip();
  fill(g, -98, -330, 196, 124, alpha(col, 0.18));
  for (let yy = -326; yy < -206; yy += 8) fill(g, -98, yy, 196, 2, alpha(col, 0.25));
  if (state === 1) { for (let i = 0; i < 6; i++) fill(g, -98 + ((i * 53 + t * 900) % 196), -326 + i * 20, 40 + i * 6, 10, alpha(i % 2 ? C.cyan : C.mag, 0.8)); }
  g.restore();
  if (state !== 1) lockIcon(g, 0, -262, 1.1, state === 2, col); glow(g, 0, -268, 120, col, 0.3);
  fill(g, 80, -214, 10, 6, col); oct(g, -100, -360, 0, null, 0);
  // antenna + cable to the door
  box(g, 90, -392, 10, 44, TRM.bodyD, 4); oct(g, 95, -398, 10, col, 4);
  if (state === 1) sparks(g, 0, -268, t * 3);
  g.restore();
}
export function terminalSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 0 } = o, col = screenCol(state);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-100, -6, 200, 12);
  shaded(g, bevPts(-80, -40, 160, 40, 10), TRM.bodyD, [[-80, -40, 160, 8, TRM.body]], 6);
  shaded(g, bevPts(-40, -150, 70, 116, 10), TRM.body, [[-40, -150, 70, 10, TRM.bodyL], [-40, -150, 16, 116, TRM.bodyD]], 6);
  // keyboard wedge sticking out to the front
  shaded(g, [[-40, -150], [96, -150], [96, -168], [-40, -192]], TRM.bodyL, [[-40, -158, 140, 8, TRM.bodyD]], 6);
  // monitor tilted back, screen faces +x
  g.save(); g.translate(-10, -200); g.rotate(-0.18);
  shaded(g, bevPts(-50, -170, 96, 170, 14), TRM.body, [[-50, -170, 96, 12, TRM.bodyL], [-50, -170, 18, 170, TRM.bodyD]], 6); for (const k of [-140, -110, -80]) fill(g, -30, k, 40, 8, TRM.bodyD);
  bev(g, 36, -160, 22, 148, 5, alpha(col, 0.9), 5); fill(g, 42, -150, 6, 128, '#ffffff'); glow(g, 52, -86, 100, col, 0.4);
  g.restore();
  box(g, -46, -420, 10, 44, TRM.bodyD, 4); oct(g, -41, -426, 10, col, 4);
  if (state === 1) sparks(g, 60, -300, t * 3);
  g.restore();
}
// lab door in a wall: o.open 0..1 slides the two halves apart; status light red (closed) / green (open)
export function labDoor(g, o) {
  const { x, y, s = 1, open = 0 } = o, W = 180, H = 300, col = open > 0.5 ? C.lime : C.red;
  g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-W / 2 - 30, -H - 40, W + 60, H + 40, 12), C.steelD, [[-W / 2 - 30, -H - 40, W + 60, 12, C.steel]], 6);
  box(g, -W / 2, -H, W, H, '#0e1222', 5);
  const half = (sx) => { const off = open * (W / 2 - 14) * sx, hx = sx < 0 ? -W / 2 : 0;
    g.save(); g.beginPath(); g.rect(-W / 2, -H, W, H); g.clip(); g.translate(off, 0);
    shaded(g, [[hx, -H], [hx + W / 2, -H], [hx + W / 2, 0], [hx, 0]], C.steel, [[hx, -H, W / 2, 10, C.steelL], [sx < 0 ? hx : hx + W / 2 - 16, -H, 16, H, C.steelD]], 5);
    g.save(); T.poly(g, [[hx + 10, -150], [hx + W / 2 - 10, -150], [hx + W / 2 - 10, -116], [hx + 10, -116]]); g.clip(); fill(g, hx, -150, W / 2, 34, C.yel); g.fillStyle = INK; for (let k = -40; k < W; k += 28) { g.beginPath(); g.moveTo(hx + k, -116); g.lineTo(hx + k + 14, -116); g.lineTo(hx + k + 48, -150); g.lineTo(hx + k + 34, -150); g.fill(); } g.restore();
    box(g, hx + 10, -150, W / 2 - 20, 34, null, 4); box(g, hx + 20, -260, W / 2 - 40, 70, '#2a3e5a', 4); g.restore(); };
  half(-1); half(1);
  oct(g, 0, -H - 20, 13, col, 4); glow(g, 0, -H - 20, 50, col, 0.6);
  g.restore();
}
// vertical laser barrier between a floor and a ceiling emitter, o.on
export function laserBarrier(g, o) {
  const { x, y, h = 300, t = 0, on = 1 } = o, col = C.red;
  if (on) { g.save(); g.translate(x, y - h); g.rotate(Math.PI / 2); laserBeam(g, 30, 0, h - 60, t, col, 18); g.restore(); }
  else { g.save(); g.globalAlpha = 0.4; g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([10, 14]); T.poly(g, [[x, y - h + 30], [x, y - 30]], false); g.stroke(); g.restore(); }
  for (const [yy, dir] of [[y, -1], [y - h, 1]]) { shaded(g, bevPts(x - 30, dir < 0 ? yy - 34 : yy, 60, 34, 8), C.steelD, [[x - 30, dir < 0 ? yy - 34 : yy, 60, 8, C.steel]], 5); oct(g, x, dir < 0 ? yy - 34 : yy + 34, 12, on ? col : '#3a4460', 4); if (on) glow(g, x, dir < 0 ? yy - 34 : yy + 34, 40, col, 0.5); }
}

// ---------- boss: Mega-Robot ----------
// A modern humanoid battle android (robot-fight style), about 3.7x Sava's height: V-shaped armoured chest, narrow
// piston waist, big angled shoulder pads, bulky forearms, a helmet with a visor screen that shows moods, fighting stance.
// o.mood: 'calm' | 'angry' | 'laser' | 'hurt'; o.rage = phase 2 (red visor and stripes). Side view: o.hatch 0..1 opens
// the battery pack on its back (bolt icon, hit here), o.fistOut = the near fist flies as a rocket to (o.fistX, o.fistY).
const MR = { arm: '#e2e7f0', armL: '#ffffff', armD: '#9ea8be', frame: '#3a4260', frameL: '#58628c', frameD: '#232940', yel: C.yel };
function limb(g, a, b, w1, w2, col, light, dark, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const P = (p, w) => [p[0] + nx * w, p[1] + ny * w];
  const pts = [P(a, w1 / 2), P(b, w2 / 2), P(b, -w2 / 2), P(a, -w1 / 2)];
  T.poly(g, pts); T.ink(g, col, 0);
  if (light) { T.poly(g, [P(a, w1 / 2), P(b, w2 / 2), P(b, w2 * 0.22), P(a, w1 * 0.22)]); T.ink(g, light, 0); }
  if (dark) { T.poly(g, [P(a, -w1 * 0.3), P(b, -w2 * 0.3), P(b, -w2 / 2), P(a, -w1 / 2)]); T.ink(g, dark, 0); }
  T.poly(g, pts); T.ink(g, null, lw);
}
function joint(g, x, y, r) { oct(g, x, y, r, MR.frame, 5); oct(g, x, y, r * 0.45, MR.frameL, 3); }
function piston(g, a, b) { seg(g, a, b, 16, MR.frameD, 4); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; seg(g, a, m, 10, '#b8c0d4', 3); }
function visor(g, pts, eyes, mood, rage, t) {
  const col = rage || mood === 'angry' ? C.red : mood === 'hurt' ? C.yel : C.cyan;
  T.poly(g, pts); T.ink(g, '#0c101e', 5);
  g.save(); T.poly(g, pts); g.clip(); for (const [ex, ey, ew, eh, dir] of eyes) {
    if (mood === 'hurt') { g.lineWidth = 8; g.strokeStyle = col; g.beginPath(); g.moveTo(ex, ey - eh / 2); g.lineTo(ex + ew, ey + eh / 2); g.moveTo(ex + ew, ey - eh / 2); g.lineTo(ex, ey + eh / 2); g.stroke(); continue; }
    const slant = mood === 'angry' || rage ? 10 * dir : mood === 'laser' ? 0 : -3 * dir, big = mood === 'laser' ? 1.4 : 1;
    T.poly(g, [[ex, ey - eh * big / 2 + slant], [ex + ew, ey - eh * big / 2 - slant], [ex + ew, ey + eh * big / 2], [ex, ey + eh * big / 2]]); T.ink(g, col, 0);
    fill(g, ex + 4, ey - eh * big / 2 + 4, ew * 0.3, 4, '#ffffff');
  } g.restore();
  const cx = eyes.reduce((s, e) => s + e[0] + e[2] / 2, 0) / eyes.length, cy = eyes[0][1];
  glow(g, cx, cy, 120, col, mood === 'laser' ? 0.8 : 0.4);
  return col;
}
function neonLine(g, pts, col) { T.line(g, pts, 12, '#141a2e'); T.line(g, pts, 5, col); }
function fistBlock(g, x, y, w, col, dir = 1) {
  shaded(g, bevPts(x - w / 2, y - w / 2, w, w, w * 0.2), MR.frame, [[x - w / 2, y - w / 2, w, 10, MR.frameL]], 6);
  shaded(g, bevPts(x - w / 2 + 8, y - w / 2 + 6, w - 16, w * 0.45, 10), MR.arm, [[x - w / 2, y - w / 2, w, 8, MR.armL]], 5);
  for (let k = 1; k < 4; k++) T.line(g, [[x - w / 2 + k * w / 4, y - w / 2 + 8], [x - w / 2 + k * w / 4, y - w / 2 + w * 0.42]], 4, MR.armD);
  fill(g, x - w / 2 + 12, y + w * 0.12, w - 24, 6, col);
}
function rocketFlame(g, x, y, dir, t) {
  for (let i = 0; i < 3; i++) { const k = 0.8 + 0.2 * Math.sin(t * 30 + i); g.save(); g.globalAlpha = 0.85 - i * 0.2; T.poly(g, [[x, y - 34], [x - dir * (90 * k + i * 50), y], [x, y + 34]]); T.ink(g, i ? '#ffb02a' : '#ffffff', 0); g.restore(); }
  glow(g, x - dir * 50, y, 110, '#ffb02a', 0.6);
}
export function megaFront(g, o) {
  const { x, y, s = 1, t = 0, mood = 'calm', rage = 0 } = o, nc = rage ? C.red : C.cyan, bob = Math.sin(t * 3) * 6;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.3)'; g.fillRect(-300, -10, 600, 18);
  // legs in a wide fighting stance
  for (const sx of [-1, 1]) {
    const H = [sx * 90, -500 + bob], K = [sx * 160, -270], A = [sx * 175, -64];
    limb(g, H, K, 140, 104, MR.arm, MR.armL, MR.armD); neonLine(g, [[H[0] + sx * 20, H[1] + 40], [K[0] + sx * 6, K[1] - 50]], nc);
    limb(g, K, A, 120, 84, MR.frame, MR.frameL, MR.frameD);
    limb(g, [K[0] + sx * 4, K[1] + 30], [A[0], A[1] - 70], 84, 58, MR.arm, MR.armL, MR.armD, 5);
    joint(g, K[0], K[1], 40); shaded(g, bevPts(K[0] - 40, K[1] - 40, 80, 60, 14), MR.arm, [[K[0] - 40, K[1] - 40, 80, 8, MR.armL]], 5);
    T.poly(g, [[A[0] - 80, 0], [A[0] + 80, 0], [A[0] + 66, -52], [A[0] - 60, -66]]); T.ink(g, MR.frame, 6); shaded(g, bevPts(A[0] - 50, -64, 100, 30, 8), MR.arm, [], 5);
  }
  g.translate(0, bob);
  // pelvis armour, piston waist
  T.poly(g, [[-130, -570], [130, -570], [110, -480], [34, -446], [-34, -446], [-110, -480]]); T.ink(g, MR.frame, 6);
  shaded(g, [[-40, -560], [40, -560], [30, -456], [-30, -456]], MR.arm, [[-40, -560, 80, 8, MR.armL]], 5);
  shaded(g, bevPts(-76, -670, 152, 110, 12), MR.frameD, [], 6);
  for (const k of [-50, -18, 18, 50]) piston(g, [k, -664], [k * 1.1, -572]);
  // V chest with pec plates, neon edges and a core
  const CH = [[-220, -950], [220, -950], [250, -880], [170, -662], [-170, -662], [-250, -880]];
  shaded(g, CH, MR.arm, [[-260, -950, 520, 16, MR.armL], [-260, -720, 520, 60, MR.armD]], 7);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 20, -920], [sx * 200, -920], [sx * 220, -870], [sx * 150, -760], [sx * 20, -760]]); T.ink(g, MR.arm, 5); neonLine(g, [[sx * 30, -756], [sx * 150, -756], [sx * 214, -872]], nc); }
  for (const yy of [-736, -700]) for (const sx of [-1, 1]) shaded(g, bevPts(sx > 0 ? 14 : -84, yy, 70, 30, 6), MR.armD, [], 4);
  oct(g, 0, -840, 46, '#141a2e', 6); oct(g, 0, -840, 30, nc, 4); oct(g, -8, -848, 10, '#ffffff', 0); glow(g, 0, -840, 130, nc, 0.45);
  // arms: upper arm, elbow, bulky forearm, fist held ready
  for (const sx of [-1, 1]) {
    const S = [sx * 262, -880], E = [sx * 330, -690], F = [sx * 300, -540];
    joint(g, S[0], S[1], 52); limb(g, S, E, 96, 84, MR.frame, MR.frameL, MR.frameD);
    joint(g, E[0], E[1], 40); limb(g, E, F, 120, 140, MR.arm, MR.armL, MR.armD); neonLine(g, [[E[0] - sx * 4, E[1] + 40], [F[0] - sx * 6, F[1] - 50]], nc);
    fistBlock(g, F[0], F[1] + 40, 120, nc);
    // angled shoulder pad
    shaded(g, [[sx * 170, -985], [sx * 300, -978], [sx * 360, -880], [sx * 330, -800], [sx * 230, -830], [sx * 190, -900]], MR.arm, [[sx > 0 ? 160 : -370, -990, 210, 16, MR.armL]], 7);
    neonLine(g, [[sx * 230, -830], [sx * 330, -800]], nc); fill(g, sx * 270 - 18, -940, 36, 10, MR.frame);
  }
  // neck pistons + helmet with visor, crest and ear sensors
  shaded(g, bevPts(-46, -1010, 92, 70, 10), MR.frameD, [], 6); piston(g, [-28, -1004], [-36, -950]); piston(g, [28, -1004], [36, -950]);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 92, -1100], [sx * 140, -1140], [sx * 130, -1060], [sx * 96, -1040]]); T.ink(g, MR.frame, 5); fill(g, sx * 118 - 4, -1110, 8, 40, nc); }
  const HEL = [[-80, -1180], [80, -1180], [104, -1130], [100, -1040], [62, -1000], [-62, -1000], [-100, -1040], [-104, -1130]];
  shaded(g, HEL, MR.arm, [[-110, -1180, 220, 14, MR.armL], [-110, -1040, 220, 40, MR.armD]], 7);
  T.poly(g, [[-14, -1196], [14, -1196], [10, -1150], [-10, -1150]]); T.ink(g, MR.frame, 5);
  visor(g, [[-88, -1128], [88, -1128], [78, -1074], [-78, -1074]], [[-66, -1101, 48, 22, 1], [18, -1101, 48, 22, -1]], mood, rage, t);
  for (const k of [-30, -10, 10, 30]) fill(g, k - 3, -1050, 6, 30, MR.frame);
  g.restore();
}
export function megaSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, mood = 'calm', rage = 0, hatch = 0 } = o, nc = rage ? C.red : C.cyan, bob = Math.sin(t * 3) * 6;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.3)'; g.fillRect(-260, -10, 520, 18);
  const leg = (H, K, A, dark) => {
    const c = dark ? MR.armD : MR.arm, f = dark ? MR.frameD : MR.frame;
    limb(g, H, K, 140, 104, c, dark ? MR.arm : MR.armL, dark ? MR.frame : MR.armD);
    limb(g, K, A, 116, 84, f, dark ? MR.frame : MR.frameL, MR.frameD);
    limb(g, [K[0] + 26, K[1] + 26], [A[0] + 34, A[1] - 66], 60, 44, c, dark ? null : MR.armL, null, 5);
    joint(g, K[0], K[1], 40); shaded(g, bevPts(K[0] + 4, K[1] - 46, 56, 70, 12), c, [], 5);
    T.poly(g, [[A[0] - 60, 0], [A[0] + 110, 0], [A[0] + 96, -40], [A[0] + 30, -64], [A[0] - 50, -64]]); T.ink(g, f, 6); shaded(g, bevPts(A[0] + 10, -50, 80, 26, 8), c, [], 4);
  };
  leg([-20, -500 + bob], [-80, -270], [-150, -64], 1);
  g.save(); g.translate(0, bob);
  // far arm in guard, behind the body
  joint(g, -20, -870, 44); limb(g, [-20, -870], [40, -720], 86, 78, MR.frameD, MR.frame, null); limb(g, [40, -720], [150, -840], 110, 120, MR.armD, MR.arm, null); fistBlock(g, 170, -860, 104, nc);
  // pelvis, piston waist
  T.poly(g, [[-110, -570], [100, -570], [90, -480], [20, -446], [-90, -470]]); T.ink(g, MR.frame, 6);
  shaded(g, bevPts(-70, -670, 130, 110, 12), MR.frameD, [], 6); for (const k of [-40, -8, 24]) piston(g, [k, -664], [k, -572]);
  // chest in profile: deep and forward
  const CH = [[-150, -950], [80, -956], [150, -890], [160, -800], [110, -680], [-110, -662], [-150, -760]];
  shaded(g, CH, MR.arm, [[-170, -960, 340, 16, MR.armL], [-170, -720, 340, 60, MR.armD], [-170, -960, 30, 300, MR.armD]], 7);
  neonLine(g, [[-120, -760], [100, -760], [150, -880]], nc);
  bev(g, 130, -880, 26, 90, 8, nc, 4); glow(g, 150, -836, 90, nc, 0.4);
  // battery pack on the back: the hatch swings down and shows a glowing battery with a bolt
  const bx = -250, by = -800;
  shaded(g, bevPts(bx, by, 90, 250, 14), MR.frame, [[bx, by, 90, 12, MR.frameL]], 6);
  if (hatch > 0) {
    g.save(); g.translate(bx, by + 250); g.rotate(hatch * 0.55); shaded(g, bevPts(-90, -230, 70, 230, 12), MR.arm, [[-80, -230, 70, 12, MR.armL]], 6); fill(g, -66, -130, 42, 12, MR.frame); g.restore();
    shaded(g, bevPts(bx + 6, by + 20, 78, 200, 10), '#ffd23f', [[bx + 6, by + 20, 78, 14, '#fff0a0'], [bx + 6, by + 200, 78, 20, '#d8a020']], 6);
    glow(g, bx + 45, by + 120, 230 * hatch, C.yel, 0.75); signIcon(g, 'bolt', bx + 45, by + 120, 2.3);
  } else { shaded(g, bevPts(bx - 14, by + 16, 80, 220, 12), MR.arm, [[bx - 14, by + 16, 80, 12, MR.armL]], 6); for (const k of [70, 110, 150]) fill(g, bx, by + k, 50, 8, MR.frame); }
  // helmet in profile, visor wraps to the front
  shaded(g, bevPts(-30, -1010, 80, 70, 10), MR.frameD, [], 6); piston(g, [-10, -1004], [0, -950]);
  const HEL = [[-90, -1180], [60, -1186], [110, -1140], [116, -1050], [80, -1000], [-60, -1000], [-100, -1040], [-110, -1130]];
  shaded(g, HEL, MR.arm, [[-120, -1190, 240, 14, MR.armL], [-120, -1040, 240, 40, MR.armD], [-120, -1190, 26, 200, MR.armD]], 7);
  T.poly(g, [[-100, -1190], [40, -1200], [30, -1170], [-90, -1166]]); T.ink(g, MR.frame, 5);
  T.poly(g, [[-50, -1110], [-10, -1150], [0, -1070], [-40, -1060]]); T.ink(g, MR.frame, 5); fill(g, -30, -1120, 8, 40, nc);
  visor(g, [[30, -1130], [114, -1130], [112, -1076], [40, -1076]], [[60, -1103, 46, 22, -1]], mood, rage, t);
  for (const k of [40, 60, 80]) fill(g, k, -1050, 6, 30, MR.frame);
  if (mood === 'laser' && o.beam !== 0) { const a = o.beamAng || 0.62, L = o.beam || 900, ox = 110, oy = -1103; g.save(); g.translate(ox, oy); g.rotate(a); laserBeam(g, 0, 0, L, t, C.red, 26); g.restore();
    const hx = ox + Math.cos(a) * L, hy = oy + Math.sin(a) * L + bob; laserBeam(g, hx, hy - 14, o.sweep || 300, t, C.red, 22); sparks(g, hx, hy - 14, t * 3, '#ffb02a'); }
  // near arm: shoulder pad, upper arm, forearm forward in guard (or the fist flies off as a rocket)
  joint(g, -30, -880, 52); limb(g, [-30, -880], [20, -700], 96, 84, MR.frame, MR.frameL, MR.frameD); joint(g, 20, -700, 40);
  if (o.fistOut) { limb(g, [20, -700], [150, -770], 120, 120, MR.arm, MR.armL, MR.armD); oct(g, 168, -780, 40, '#141a2e', 5); glow(g, 176, -780, 70, '#ffb02a', 0.6);
    const fx = o.fistX || 500, fy = o.fistY || -800; rocketFlame(g, fx - 60, fy, 1, t); fistBlock(g, fx, fy, 120, nc); }
  else { limb(g, [20, -700], [150, -800], 120, 136, MR.arm, MR.armL, MR.armD); neonLine(g, [[50, -690], [140, -760]], nc); fistBlock(g, 176, -830, 120, nc); }
  shaded(g, [[-120, -990], [40, -990], [90, -900], [60, -820], [-60, -830], [-110, -900]], MR.arm, [[-130, -1000, 230, 16, MR.armL]], 7); neonLine(g, [[-60, -830], [60, -820]], nc);
  g.restore();
  leg([30, -500 + bob], [120, -280], [100, -64], 0);
  g.restore();
}

// one game tile of a holo bridge (x, y = tile top-left, S = tile size): the slab sits in the top 40% of the tile
export function holoTile(g, x, y, S, state, t = 0) {
  const h = S * 0.42, col = state === 1 ? C.yel : C.cyan;
  if (state === 2) { g.save(); g.globalAlpha = 0.55; g.strokeStyle = C.cyan; g.lineWidth = S * 0.04; g.setLineDash([S * 0.1, S * 0.14]); g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + S, y + 2); g.moveTo(x, y + h); g.lineTo(x + S, y + h); g.stroke(); g.restore(); return; }
  glow(g, x + S / 2, y + h / 2, S * 0.7, col, 0.3);
  fill(g, x, y, S, h, alpha(col, state === 1 ? 0.6 : 0.48));
  fill(g, x, y, S, S * 0.07, '#ffffff'); fill(g, x, y + S * 0.07, S, S * 0.05, col);
  for (let gx = x + S * 0.16; gx < x + S; gx += S / 3) fill(g, gx, y + S * 0.12, S * 0.03, h - S * 0.12, alpha('#ffffff', 0.4));
  if (state === 1) { fill(g, x + S * 0.08, y + S * 0.16, S * 0.3, h - S * 0.2, alpha('#1e1440', 0.5)); fill(g, x + S * 0.6, y + S * 0.16, S * 0.22, h - S * 0.2, alpha('#1e1440', 0.5)); }
  fill(g, x, y + h - S * 0.04, S, S * 0.04, col);
  for (let i = 0; i < 2; i++) fill(g, x + S * (0.25 + i * 0.45), y + h + S * (0.06 + i * 0.1), S * 0.06, S * 0.1, alpha(col, 0.7 - i * 0.3));
}
// a holo emitter post seen from the side, feet at (x, y)
export function holoEmitter(g, x, y, s = 1, on = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-26, -64, 52, 64, 10), C.steelD, [[-26, -64, 52, 10, C.steel]], 5); oct(g, 0, -32, 13, on ? C.cyan : '#3a4460', 4); if (on) glow(g, 0, -32, 40, C.cyan, 0.5);
  g.restore();
}
// a laser barrier emitter (floor one; flip vertically for the ceiling)
export function barrierPost(g, x, y, s = 1, on = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-30, -34, 60, 34, 8), C.steelD, [[-30, -34, 60, 8, C.steel]], 5); oct(g, 0, -34, 12, on ? C.red : '#3a4460', 4); if (on) glow(g, 0, -34, 40, C.red, 0.5);
  g.restore();
}
// the boss's rocket fist flying +x with its flame, centre at (x, y)
export function rocketFist(g, x, y, s = 1, t = 0, rage = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); rocketFlame(g, -60, 0, 1, t); fistBlock(g, 0, 0, 120, rage ? C.red : C.cyan); g.restore();
}
