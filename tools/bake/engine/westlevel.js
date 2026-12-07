// World 14 «Дикий Захід» (levels 66-70): background layers, tiles, foes, props and the boss.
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

// ---------- palette: hot sand, red sandstone, sun-bleached wood ----------
export const C = {
  sand: '#e2b46e', sandL: '#f4d496', sandD: '#c08e4e', sandDD: '#9a6c38',
  rock: '#c0643e', rockL: '#da8456', rockD: '#94462c', rockDD: '#6e3220',
  wood: '#a8703e', woodL: '#c88e56', woodD: '#7e4e28', woodDD: '#5a3418',
  iron: '#6a6470', ironL: '#8e8894', cactus: '#5a9a3e', cactusL: '#7ebe56', cactusD: '#3e7228', red: '#d8443a', sky: '#f0b06a' };

// ---------- background layers ----------
// a warm dusty haze over every far layer: platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(120,70,50,.34)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
export function westSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#c8885e', '#e0a46a', '#eebc7c', '#f2c88a']); g.fillRect(0, 0, 1920, h);
  // low sun: an octagon with a square halo
  const sx = 1500, sy = 230;
  glow(g, sx, sy, 260, '#ffe0a0', 0.4); oct(g, sx, sy, 92, '#fff0c0', 0); oct(g, sx, sy, 70, '#fff8e0', 0);
  // flat stepped clouds drift slowly
  for (const [x0, y, w, sp] of [[200, 150, 300, 6], [860, 110, 380, 4], [1300, 330, 240, 8]]) {
    const x = ((x0 + t * sp) % 2300) - 200; g.save(); g.globalAlpha = 0.45;
    box(g, x, y, w, 34, '#f8dcb0', 0); box(g, x + w * 0.2, y - 26, w * 0.45, 28, '#f8dcb0', 0); g.restore();
  }
}
// far: flat-topped mesas and rock pillars in two hazy rows
export function mesas(g, t, base = 760) {
  const rows = [[base - 300, '#b07a6a', '#a06c5e', 11], [base - 170, '#a8684e', '#985a42', 23]];
  for (const [y, c, d, seed] of rows) {
    const r = rnd(seed); let x = -60;
    while (x < 1960) {
      const w = 160 + r() * 260, hh = 80 + r() * 160, gap = 60 + r() * 220;
      T.poly(g, [[x, base + 200], [x, y - hh + 30], [x + 24, y - hh], [x + w - 24, y - hh], [x + w, y - hh + 30], [x + w, base + 200]]); T.ink(g, c, 0);
      fill(g, x, y - hh + 30, 18, base + 200 - (y - hh + 30), d);
      for (let k = 1; k < 4; k++) fill(g, x, y - hh + 30 + k * 40, w, 8, d);
      if (r() < 0.5) { const px = x + w + gap * 0.4, ph = hh * 0.8; box(g, px, y - ph, 46, base + 200 - (y - ph), c, 0); fill(g, px, y - ph, 12, base + 200 - (y - ph), d); }
      x += w + gap;
    }
  }
}
// far train: a small dark loco with wagons crosses a trestle bridge between the mesas; its smoke puffs drift back
function farTrain(g, t, y) {
  const bx = 900;
  for (let x = bx - 420; x < bx + 420; x += 60) { T.line(g, [[x, y], [x + 30, y + 120]], 5, '#9a6a5a'); T.line(g, [[x + 60, y], [x + 30, y + 120]], 5, '#9a6a5a'); }
  fill(g, bx - 440, y - 8, 880, 12, '#8a5a4a');
  const tx = ((t * 60 + 700) % 1500) + bx - 760;
  g.save(); g.beginPath(); g.rect(bx - 440, y - 120, 880, 130); g.clip();
  for (let k = 0; k < 4; k++) { const wx = tx - 70 - k * 76; box(g, wx, y - 34, 68, 28, k % 2 ? '#7a4a44' : '#6a4a50', 0); fill(g, wx + 6, y - 28, 56, 5, '#9a6a5a'); }
  box(g, tx, y - 44, 80, 38, '#4a3a44', 0); box(g, tx + 50, y - 62, 26, 20, '#4a3a44', 0); box(g, tx + 14, y - 66, 14, 24, '#4a3a44', 0);
  g.restore();
  for (let i = 0; i < 6; i++) { const k = ((t * 0.8 + i / 6) % 1), sx = tx + 20 - k * 160, sy = y - 76 - k * 90; g.save(); g.globalAlpha = 0.5 * (1 - k); box(g, sx - 14 - k * 20, sy - 10 - k * 10, 28 + k * 40, 20 + k * 20, '#f4e2d0', 0); g.restore(); }
}
// vultures glide in slow circles far away
function vultures(g, t) {
  for (const [cx, cy, r, ph] of [[420, 200, 70, 0], [1240, 170, 50, 2]]) {
    const a = t * 0.7 + ph, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.4, f = Math.sin(t * 5 + ph) * 8;
    T.poly(g, [[x - 34, y - f], [x - 12, y - 4], [x, y + 2], [x + 12, y - 4], [x + 34, y - f], [x + 14, y + 4], [x, y + 8], [x - 14, y + 4]]); T.ink(g, "#4a2a2a", 0);
  }
}
// sign icons on buildings, so kids read each house without words
function icon(g, kind, x, y) {
  if (kind === 'mug') { box(g, x - 18, y - 20, 30, 40, '#f0c060', 3); fill(g, x - 15, y - 17, 24, 8, '#fff4d8'); T.poly(g, [[x + 12, y - 12], [x + 24, y - 12], [x + 24, y + 8], [x + 12, y + 8]], false); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  else if (kind === 'star') { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } T.poly(g, p); T.ink(g, '#f0c840', 3); }
  else if (kind === 'shoe') { T.poly(g, [[x - 22, y + 20], [x - 22, y - 10], [x - 12, y - 22], [x + 12, y - 22], [x + 22, y - 10], [x + 22, y + 20], [x + 10, y + 20], [x + 10, y - 6], [x - 10, y - 6], [x - 10, y + 20]]); T.ink(g, '#9aa0a8', 3); }
  else if (kind === 'hat') { box(g, x - 30, y + 6, 60, 10, '#8a5a30', 3); box(g, x - 16, y - 18, 32, 26, '#8a5a30', 3); fill(g, x - 16, y - 2, 32, 6, C.red); }
}
// a false-front house: plank wall, sign board with an icon, windows with shutters, a porch roof on posts
function house(g, x, y, w, h, o) {
  const { col, colD, roof = '#7a4a34', sign } = o;
  T.poly(g, [[x, y], [x, y - h], [x + w * 0.1, y - h], [x + w * 0.1, y - h - 50], [x + w * 0.9, y - h - 50], [x + w * 0.9, y - h], [x + w, y - h], [x + w, y]]); T.ink(g, col, 4);
  for (let yy = y - h - 40; yy < y; yy += 22) fill(g, x + 4, yy, w - 8, 3, colD);
  fill(g, x + 4, y - h - 46, 12, h + 46, colD);
  box(g, x + w * 0.3, y - h - 44, w * 0.4, 40, '#e8d0a0', 3); if (sign) icon(g, sign, x + w * 0.5, y - h - 24);
  for (const k of [0.14, 0.62]) { box(g, x + w * k, y - h * 0.86, w * 0.24, h * 0.24, '#f4c870', 3); T.line(g, [[x + w * (k + 0.12), y - h * 0.86], [x + w * (k + 0.12), y - h * 0.62]], 3, INK); box(g, x + w * k - 12, y - h * 0.86, 12, h * 0.24, colD, 3); box(g, x + w * (k + 0.24), y - h * 0.86, 12, h * 0.24, colD, 3); }
  box(g, x - 16, y - h * 0.5, w + 32, 16, roof, 3); for (const k of [0, 1]) box(g, x - 10 + k * (w + 8), y - h * 0.5 + 16, 12, h * 0.5 - 16, colD, 3);
  if (o.doors) { const sw = Math.sin(o.t * 2.4) * 6; box(g, x + w * 0.5 - 50, y - 110, 46 - sw, 70, '#c08a50', 3); box(g, x + w * 0.5 + 4 + sw, y - 110, 46 - sw, 70, '#c08a50', 3); fill(g, x + w * 0.5 - 50, y - 40, 100, 40, '#3a2622'); }
  else { box(g, x + w * 0.5 - 36, y - 120, 72, 120, '#5a3a2a', 3); fill(g, x + w * 0.5 + 20, y - 64, 6, 6, '#f0c060'); }
  if (o.lamp) { const yy = y - h * 0.5 + 30, on = 0.7 + 0.3 * Math.sin(o.t * 3); T.line(g, [[x + 30, yy - 14], [x + 30, yy]], 3, INK); box(g, x + 22, yy, 16, 20, '#f6d070', 3); glow(g, x + 30, yy + 10, 34, '#ffd070', 0.35 * on); }
}
function waterTower(g, x, y, t) {
  for (const k of [-1, 1]) T.line(g, [[x + k * 60, y], [x + k * 40, y - 200]], 10, '#7a5a48');
  T.line(g, [[x - 54, y - 70], [x + 50, y - 150]], 6, '#7a5a48'); T.line(g, [[x + 54, y - 70], [x - 50, y - 150]], 6, '#7a5a48');
  shaded(g, [[x - 80, y - 200], [x + 80, y - 200], [x + 80, y - 320], [x - 80, y - 320]], '#9a6a50', [[x - 80, y - 320, 20, 120, '#82563e'], [x - 80, y - 270, 160, 8, '#6a4a3e'], [x - 80, y - 230, 160, 8, '#6a4a3e']], 4);
  T.poly(g, [[x - 92, y - 320], [x, y - 370], [x + 92, y - 320]]); T.ink(g, '#82563e', 4);
  T.line(g, [[x + 80, y - 220], [x + 120, y - 220], [x + 120, y - 180]], 8, '#6a6470');
  const d = (t * 1.2) % 1; fill(g, x + 116, y - 176 + d * 120, 8, 12, '#8ac0e0');
}
function windmill(g, x, y, t) {
  T.poly(g, [[x - 40, y], [x - 10, y - 260], [x + 10, y - 260], [x + 40, y]]); T.ink(g, '#8a6a58', 4);
  for (let k = 1; k < 5; k++) T.line(g, [[x - 40 + k * 6, y - k * 52], [x + 40 - k * 6, y - k * 52]], 4, '#6e5040');
  const a = t * 1.6;
  for (let i = 0; i < 6; i++) { const b = a + i * Math.PI / 3; g.save(); g.translate(x, y - 260); g.rotate(b); box(g, -8, -100, 16, 90, '#c8a890', 3); g.restore(); }
  oct(g, x, y - 260, 14, '#6e5040', 3); box(g, x + 10, y - 274, 70, 22, '#a88a70', 3);
}
function flag(g, x, y, t) {
  T.line(g, [[x, y], [x, y - 130]], 5, '#5a4a44');
  const p = []; for (let i = 0; i <= 6; i++) p.push([x + i * 12, y - 130 + Math.sin(t * 6 + i) * 4]); for (let i = 6; i >= 0; i--) p.push([x + i * 12, y - 96 + Math.sin(t * 6 + i) * 4]);
  T.poly(g, p); T.ink(g, '#d86a4a', 3);
}
function hitchRail(g, x, y) { for (const k of [0, 110]) box(g, x + k, y - 50, 12, 50, '#7a5236', 3); box(g, x - 8, y - 54, 136, 12, '#8a6040', 3); }
function trough(g, x, y, t) { shaded(g, [[x, y], [x, y - 40], [x + 110, y - 40], [x + 110, y]], '#8a6040', [[x, y - 40, 110, 6, '#a87850']], 3); fill(g, x + 6, y - 34, 98, 8, '#7ab0c8'); fill(g, x + 20 + Math.sin(t * 2) * 20, y - 32, 18, 3, '#c8e8f0'); }
function wanted(g, x, y) { box(g, x, y, 44, 56, '#f0dcb0', 3); box(g, x + 10, y + 10, 24, 22, '#c8a070', 2); fill(g, x + 14, y + 18, 5, 5, INK); fill(g, x + 25, y + 18, 5, 5, INK); fill(g, x + 8, y + 40, 28, 4, '#8a6a4a'); fill(g, x + 8, y + 47, 20, 4, '#8a6a4a'); }
function bgTumble(g, x, y, t) { const r = 26, a = t * 3; g.save(); g.translate(x, y - r - Math.abs(Math.sin(t * 3)) * 18); g.rotate(a); oct(g, 0, 0, r, '#b08a5a', 3); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); T.line(g, [[-r * 0.8, 0], [r * 0.8, 0]], 3, '#7a5a3a'); } g.restore(); }
export function townMid(g, t, groundY) {
  const y = groundY - 4;
  mesas(g, t, groundY); farTrain(g, t, groundY - 440); vultures(g, t);
  dimBg(g, 'rgba(150,90,60,.22)');
  windmill(g, 200, y, t);
  house(g, 330, y, 330, 250, { col: '#b67e58', colD: '#9a6644', sign: 'mug', doors: 1, lamp: 1, t });
  hitchRail(g, 690, y); trough(g, 830, y, t);
  waterTower(g, 1060, y, t);
  house(g, 1200, y, 280, 220, { col: '#a8846a', colD: '#8c6a52', sign: 'star', lamp: 1, t }); flag(g, 1460, y - 270, t); wanted(g, 1240, y - 160);
  house(g, 1560, y, 300, 200, { col: '#b88c62', colD: '#9c7048', sign: 'hat', t });
  bgTumble(g, ((t * 140) % 2200) - 140, y, t);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
// sand has small ripples and pebbles; sandstone shows red layers; boardwalk planks are a thin walkway on posts
function layers(g, S, lw) {
  box(g, 0, 0, S, S, C.rock, lw); fill(g, 3, 3, 8, S - 6, C.rockD);
  for (const [y, h, c] of [[18, 10, C.rockL], [44, 8, C.rockD], [64, 12, C.rockL], [84, 6, C.rockD]]) fill(g, 3, y, S - 6, h, c);
  fill(g, 60, 30, 14, 8, C.rockDD); fill(g, 22, 72, 10, 6, C.rockDD);
}
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  if (kind === 'sandTop') {
    layers(g, S, lw);
    box(g, 0, 0, S, 40, C.sand, lw); fill(g, 3, 3, S - 6, 6, C.sandL);
    for (const [a, w] of [[10, 22], [50, 30]]) fill(g, a, 20, w, 4, C.sandD);
    for (const [a, b] of [[34, 22], [78, 12]]) fill(g, a, b, 6, 5, C.sandDD);
    for (const [a, w] of [[6, 18], [60, 26]]) { T.poly(g, [[a, 0], [a + 4, -6], [a + w - 4, -6], [a + w, 0]]); T.ink(g, C.sand, 3); }
  } else if (kind === 'sandRock') layers(g, S, lw);
  else if (kind === 'plank') {
    // boardwalk: 3/8 of a tile high, nails and a post under each end
    for (const a of [10, 70]) box(g, a, 30, 16, 26, C.woodD, 4);
    shaded(g, [[0, 0], [S, 0], [S, 34], [0, 34]], C.wood, [[0, 0, S, 7, C.woodL], [0, 26, S, 8, C.woodD], [0, 0, 4, 34, C.woodDD]], lw);
    for (const a of [32, 64]) T.line(g, [[a, 4], [a, 30]], 3, C.woodDD);
    for (const a of [8, 40, 72]) fill(g, a + 6, 12, 5, 5, C.iron);
  } else if (kind === 'woodTop' || kind === 'wood') {
    // house wall / roof block: horizontal boards; the top variant has a bright roof edge
    box(g, 0, 0, S, S, C.wood, lw); fill(g, 3, 3, 8, S - 6, C.woodD);
    for (let k = 1; k < 4; k++) T.line(g, [[3, k * 24], [S - 3, k * 24]], 3, C.woodDD);
    for (const [a, b] of [[30, 10], [70, 34], [24, 58], [76, 82]]) fill(g, a, b, 5, 5, C.iron);
    if (kind === 'woodTop') { box(g, 0, 0, S, 20, C.woodL, lw); fill(g, 3, 3, S - 6, 4, '#e8b47a'); }
  } else if (kind === 'crate') {
    box(g, 0, 0, S, S, C.woodL, lw); fill(g, 3, 3, 8, S - 6, C.wood);
    box(g, 8, 8, S - 16, S - 16, null, 4);
    T.line(g, [[12, 14], [S - 14, S - 12]], 10, C.wood); T.line(g, [[12, 14], [S - 14, S - 12]], 3, C.woodD);
    for (const [a, b] of [[14, 14], [S - 18, 14], [14, S - 18], [S - 18, S - 18]]) fill(g, a, b, 5, 5, C.iron);
  } else if (kind === 'barrel') {
    // barrel: octagon-ish side view, two iron hoops
    T.poly(g, [[14, 0], [S - 14, 0], [S - 4, 20], [S - 4, S - 20], [S - 14, S], [14, S], [4, S - 20], [4, 20]]); T.ink(g, C.wood, lw);
    fill(g, 8, 20, 12, S - 40, C.woodD);
    for (const a of [30, 52, 74]) T.line(g, [[a, 4], [a, S - 4]], 3, C.woodD);
    for (const b of [18, S - 26]) box(g, 4, b, S - 8, 10, C.iron, 3);
    fill(g, 16, 4, S - 32, 5, C.woodL);
  } else if (kind === 'cactus') {
    // hazard: a cube cactus with short square spikes; it sways a little
    const sw = Math.sin(t * 3 + x) * 2;
    for (const [a, b] of [[22, 24], [74, 36], [22, 60], [74, 70]]) T.line(g, [[a - 8 + sw, b], [a - 18 + sw, b - 4]], 4, '#fff2c0');
    box(g, 28 + sw, 8, 40, S - 8, C.cactus, lw); fill(g, 31 + sw, 11, 8, S - 14, C.cactusD);
    box(g, 6 + sw, 34, 22, 16, C.cactus, 4); box(g, 6 + sw, 18, 16, 22, C.cactus, 4);
    box(g, 68 + sw, 50, 22, 14, C.cactus, 4); box(g, 74 + sw, 30, 16, 26, C.cactus, 4);
    for (const [a, b] of [[44, 20], [56, 44], [44, 66], [56, 84]]) T.line(g, [[a + sw, b], [a + sw, b + 6]], 3, C.cactusL);
    oct(g, 48 + sw, 6, 8, '#ff7aa8', 3);
  }
  g.restore();
}

// ---------- shared mob helpers ----------
export function seg(g, [x1, y1], [x2, y2], w, col, lw = 5) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]]); T.ink(g, col, lw);
}
export function blockEye(g, x, y, w, h, iris, look = 0, lookY = 0) {
  box(g, x, y, w, h, '#ffffff', 4);
  const iw = w * 0.56, ih = h * 0.7, ix = x + (w - iw) / 2 + look * w * 0.18, iy = y + (h - ih) / 2 + lookY * h * 0.12;
  fill(g, ix, iy, iw, ih, iris); fill(g, ix + iw * 0.25, iy + ih * 0.2, iw * 0.5, ih * 0.6, INK); fill(g, ix + 2, iy + 2, iw * 0.3, ih * 0.26, '#ffffff');
}
const shadow = (g, w) => { g.save(); g.fillStyle = 'rgba(40,20,10,.25)'; g.fillRect(-w / 2, -8, w, 14); g.restore(); };
const brow = (g, x, y, w, dir, col = INK) => { T.poly(g, [[x, y + (dir > 0 ? 0 : 12)], [x + w, y + (dir > 0 ? 12 : 0)], [x + w, y + (dir > 0 ? 22 : 10)], [x, y + (dir > 0 ? 10 : 22)]]); T.ink(g, col, 0); };

// ---------- cork pop-gun: kids' toy, shoots a cork on a string ----------
export function popGun(g, x, y, a = 0, fired = 0, s = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  box(g, -14, -6, 30, 44, '#8a5a34', 4); fill(g, -10, 4, 8, 30, '#6a4024');
  box(g, -20, -22, 110, 26, '#9aa0aa', 4); fill(g, -16, -18, 100, 6, '#c8ccd4'); box(g, 82, -26, 16, 34, '#6a6470', 4);
  if (fired) { T.line(g, [[98, -9], [150, -14], [200, -6]], 3, '#f4ecd8'); bev(g, 196, -24, 34, 30, 6, '#d8a86a', 4); fill(g, 204, -18, 6, 18, '#b88848'); }
  else bev(g, 96, -22, 18, 26, 4, '#d8a86a', 3);
  g.restore();
}
export function cork(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); bev(g, -17, -15, 34, 30, 6, '#d8a86a', 4); fill(g, -9, -9, 6, 18, '#b88848'); g.restore(); }

// ---------- foe: bandit (all levels). Square head, red dotted bandana over the mouth, brown hat; shoots corks ----------
const BD = { skin: '#e8b888', skinD: '#c8946a', skinL: '#f8d0a8', stub: '#a87a5a', shirt: '#d8c8a0', shirtD: '#b8a47e', plaid: '#b8584a', vest: '#5a3a2a', vestL: '#7a5238', vestD: '#3e2618', pants: '#4a5a7a', pantsD: '#36445e', pantsL: '#5e7096', patch: '#b89a6a', boot: '#5a3420', bootL: '#7a4a2a', hat: '#8a5a30', hatD: '#6a4020', hatL: '#a87444', band: '#d8443a', bandD: '#a82e28', eye: '#5a8a3a', gold: '#f0c040', goldD: '#c8941a', steel: '#b8bcc8' };
// texture helpers: dashed stitches, plaid inside a shape, small fold marks
export function stitch(g, pts, col = '#2a1a10', w = 3) { g.save(); g.setLineDash([7, 7]); T.poly(g, pts, false); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.restore(); }
function plaid(g, pts, col, step = 26, bx = [-200, -600, 400, 700]) {
  g.save(); T.poly(g, pts); g.clip(); g.globalAlpha = 0.45;
  for (let x = bx[0]; x < bx[0] + bx[2]; x += step) fill(g, x, bx[1], 7, bx[3], col);
  for (let y = bx[1]; y < bx[1] + bx[3]; y += step) fill(g, bx[0], y, bx[2], 7, col);
  g.globalAlpha = 0.25; for (let x = bx[0] + 13; x < bx[0] + bx[2]; x += step) fill(g, x, bx[1], 3, bx[3], '#ffffff');
  g.restore(); T.poly(g, pts); T.ink(g, null, 6);
}
function folds(g, list, col) { for (const [x, y, w] of list) T.line(g, [[x, y], [x + w * 0.5, y + 6], [x + w, y]], 3, col); }
function patch(g, x, y, w, h, col) { box(g, x, y, w, h, col, 4); stitch(g, [[x + 6, y + 6], [x + w - 6, y + 6], [x + w - 6, y + h - 6], [x + 6, y + h - 6], [x + 6, y + 6]], '#5a3a20', 2); }
function spur(g, x, y, t = 0, dir = 1) { T.line(g, [[x, y], [x - dir * 22, y + 2]], 4, BD.steel); g.save(); g.translate(x - dir * 28, y + 2); g.rotate(t * 3); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4); fill(g, -2, -12, 4, 24, BD.steel); } g.restore(); oct(g, x - dir * 28, y + 2, 5, BD.goldD, 2); }
function hand(g, x, y, col = BD.skin, colD = BD.skinD) { bev(g, x - 18, y - 17, 36, 34, 8, col, 4); for (const k of [-8, 0, 8]) fill(g, x + k - 1, y + 4, 2, 10, colD); fill(g, x - 14, y - 13, 10, 5, BD.skinL); }
function bandana(g, hx, hy, w, side) {
  const p = side ? [[hx - 40, hy - 70], [hx + w, hy - 74], [hx + w + 10, hy - 6], [hx + w - 30, hy + 20], [hx - 40, hy - 4]] : [[hx - w, hy - 74], [hx + w, hy - 74], [hx + w, hy - 18], [hx + 20, hy - 18], [hx, hy + 18], [hx - 20, hy - 18], [hx - w, hy - 18]];
  T.poly(g, p); T.ink(g, BD.band, 5);
  g.save(); T.poly(g, p); g.clip(); fill(g, hx - w - 50, hy - 74, w * 2 + 100, 12, BD.bandD); fill(g, hx - w - 50, hy - 62, w * 2 + 100, 5, '#f06a5a');
  for (const [a, b] of [[-46, -54], [-10, -40], [26, -56], [50, -34], [-34, -28], [8, -8]]) { fill(g, hx + a - 5, hy + b - 5, 10, 10, '#fff2e0'); fill(g, hx + a - 1, hy + b - 9, 2, 18, '#fff2e0'); fill(g, hx + a - 9, hy + b - 1, 18, 2, '#fff2e0'); }
  for (const k of [-0.5, 0.1, 0.6]) T.line(g, [[hx + k * w, hy - 70], [hx + k * w + 8, hy - 22]], 3, BD.bandD);
  g.restore();
}
function cowboyHat(g, hx, hy, side, s = 1, col = BD.hat, colD = BD.hatD, colL = BD.hatL, band = BD.band, studs = 0) {
  g.save(); g.translate(hx, hy); g.scale(s, s);
  if (side) {
    T.poly(g, [[-110, 0], [-96, -16], [96, -16], [128, -6], [118, 8], [-100, 8]]); T.ink(g, colD, 5);
    T.line(g, [[-100, -2], [110, -6]], 3, col);
    shaded(g, [[-60, -16], [-56, -96], [-30, -110], [50, -110], [62, -96], [66, -16]], col, [[-70, -116, 150, 14, colL], [-70, -40, 150, 20, band], [-70, -110, 18, 100, colD]], 5);
    T.line(g, [[-20, -106], [0, -94], [30, -104]], 4, colD); stitch(g, [[-58, -30], [62, -30]], colD, 2);
    if (studs) for (const k of [-30, 10, 46]) { oct(g, k, -30, 9, '#e8ecf4', 3); fill(g, k - 3, -34, 4, 4, '#ffffff'); }
  } else {
    T.poly(g, [[-120, -4], [-130, -24], [-100, -20], [100, -20], [130, -24], [120, -4], [96, 8], [-96, 8]]); T.ink(g, colD, 5);
    T.line(g, [[-110, -10], [110, -10]], 3, col);
    shaded(g, [[-62, -20], [-66, -96], [-40, -116], [-12, -104], [12, -104], [40, -116], [66, -96], [62, -20]], col, [[-70, -120, 140, 14, colL], [-70, -44, 140, 22, band], [-70, -120, 18, 100, colD], [42, -110, 14, 90, colL]], 5);
    T.line(g, [[-6, -104], [0, -70]], 4, colD); stitch(g, [[-60, -34], [60, -34]], colD, 2);
    if (studs) for (const k of [-40, 0, 40]) { oct(g, k, -33, 10, '#e8ecf4', 3); fill(g, k - 4, -38, 4, 4, '#ffffff'); }
    else { box(g, 30, -46, 20, 22, '#e8d8b0', 3); T.line(g, [[34, -40], [46, -30]], 2, colD); }
  }
  g.restore();
}
function stubble(g, x, y, w) { const r = rnd(x | 0); for (let i = 0; i < 10; i++) fill(g, x + r() * w, y + r() * 16, 4, 4, BD.stub); }
function banditHead(g, hx, hy, side, angry, o = {}) {
  const P = o.P || BD;
  if (!side) {
    shaded(g, bevPts(hx - 74, hy - 140, 148, 140, 22), P.skin, [[hx - 80, hy - 144, 160, 14, P.skinL || BD.skinL], [hx - 80, hy - 144, 22, 150, P.skinD], [hx + 50, hy - 120, 20, 100, P.skinD]], 6);
    fill(g, hx - 54, hy - 130, 40, 8, BD.skinL);
    blockEye(g, hx - 56, hy - 108, 40, 36, P.eye, 0); blockEye(g, hx + 16, hy - 108, 40, 36, P.eye, 0);
    brow(g, hx - 60, hy - 126, 48, angry ? 1 : 0); brow(g, hx + 12, hy - 126, 48, angry ? -1 : 0);
    fill(g, hx - 6, hy - 76, 12, 18, P.skinD);
    if (o.scar) { T.line(g, [[hx + 26, hy - 132], [hx + 44, hy - 66]], 5, '#b86a5a'); for (const k of [0.25, 0.55, 0.85]) T.line(g, [[hx + 26 + 18 * k - 6, hy - 132 + 66 * k], [hx + 26 + 18 * k + 6, hy - 132 + 66 * k - 2]], 3, '#b86a5a'); }
    if (o.mustache) {
      stubble(g, hx - 60, hy - 34, 120);
      if (o.grin) { box(g, hx - 34, hy - 40, 68, 24, '#5a1e1e', 4); fill(g, hx - 30, hy - 38, 60, 8, '#fff8e8'); box(g, hx + 6, hy - 38, 12, 10, P.gold || BD.gold, 2); }
      T.poly(g, [[hx - 70, hy - 58], [hx - 10, hy - 66], [hx, hy - 58], [hx + 10, hy - 66], [hx + 70, hy - 58], [hx + 78, hy - 30], [hx + 50, hy - 44], [hx, hy - 44], [hx - 50, hy - 44], [hx - 78, hy - 30]]); T.ink(g, '#2a2024', 5);
      for (const k of [-50, -30, 20, 40]) T.line(g, [[hx + k, hy - 60], [hx + k + 6, hy - 48]], 2, '#5a4a50');
    } else { stubble(g, hx - 66, hy - 86, 20); stubble(g, hx + 46, hy - 86, 20); bandana(g, hx, hy, 74, 0); }
    cowboyHat(g, hx, hy - 132, 0, o.hatS || 1, o.hat, o.hatD, o.hatL, o.hatBand, o.studs);
  } else {
    shaded(g, bevPts(hx - 64, hy - 140, 134, 140, 22), P.skin, [[hx - 70, hy - 144, 150, 14, BD.skinL], [hx - 70, hy - 144, 22, 150, P.skinD]], 6);
    box(g, hx + 64, hy - 84, 20, 28, P.skin, 4); fill(g, hx + 64, hy - 62, 20, 6, P.skinD);
    blockEye(g, hx + 16, hy - 108, 40, 36, P.eye, 1); brow(g, hx + 10, hy - 126, 50, angry ? -1 : 0);
    box(g, hx - 50, hy - 100, 22, 30, P.skinD, 4); fill(g, hx - 44, hy - 92, 8, 14, '#a06a4a');
    if (o.scar) T.line(g, [[hx + 30, hy - 132], [hx + 50, hy - 66]], 5, '#b86a5a');
    if (o.mustache) { stubble(g, hx - 20, hy - 34, 90); T.poly(g, [[hx + 10, hy - 58], [hx + 84, hy - 62], [hx + 96, hy - 34], [hx + 70, hy - 44], [hx + 14, hy - 44]]); T.ink(g, '#2a2024', 5); }
    else { stubble(g, hx - 30, hy - 80, 40); bandana(g, hx + 30, hy, 44, 1); }
    cowboyHat(g, hx + 4, hy - 132, 1, o.hatS || 1, o.hat, o.hatD, o.hatL, o.hatBand, o.studs);
  }
}
function boot(g, x, dir = 1, t = 0, col = BD.boot) {
  T.poly(g, [[x - 26, -44], [x + 22, -44], [x + 22, -14], [x + 22 + dir * 18, -12], [x + 22 + dir * 18, 0], [x - 26, 0]]); T.ink(g, col, 5);
  fill(g, x - 22, -40, 40, 6, BD.bootL); fill(g, x - 26, -6, 48 + Math.max(0, dir) * 18, 6, '#2a1a10');
  stitch(g, [[x - 18, -30], [x + 14, -30]], '#2a1a10', 2); T.line(g, [[x - 10, -40], [x - 2, -22], [x + 6, -40]], 3, BD.bootL);
  spur(g, x - 26 * dir, -10, t, dir);
}
function shirtFront(g, P) {
  const SH = [[-66, -116], [-70, -244], [70, -244], [66, -116]];
  shaded(g, SH, P.shirt, [[-74, -248, 150, 12, '#f0e4c4'], [-74, -248, 20, 140, P.shirtD]], 6);
  plaid(g, SH, P.plaid, 26, [-80, -250, 160, 140]);
  T.poly(g, [[-30, -244], [0, -214], [30, -244]]); T.ink(g, P.shirtD, 4); for (const k of [-226, -196, -166, -140]) oct(g, 0, k, 5, '#f8f0e0', 2);
}
// state: 'stand' | 'shoot'
export function banditFront(g, o) {
  const { x, y, s = 1, t = 0, state = 'stand' } = o, br = Math.round(Math.sin(t * 4) * 3);
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 190);
  for (const sx of [-1, 1]) {
    shaded(g, [[sx * 34 - 22, -120], [sx * 34 + 22, -120], [sx * 34 + 22, -36], [sx * 34 - 22, -36]], BD.pants, [[sx * 34 - 22, -120, 10, 84, BD.pantsD], [sx * 34 + 10, -120, 8, 84, BD.pantsL]], 5);
    stitch(g, [[sx * 34 + (sx > 0 ? -14 : 14), -116], [sx * 34 + (sx > 0 ? -14 : 14), -44]], '#2a3448', 2);
    folds(g, [[sx * 34 - 14, -76, 24], [sx * 34 - 12, -60, 20]], BD.pantsD);
    boot(g, sx * 34, sx, t);
  }
  patch(g, 18, -96, 28, 26, BD.patch);
  shirtFront(g, BD);
  for (const sx of [-1, 1]) {
    const V = [[sx * 70, -244], [sx * 20, -244], [sx * 30, -130], [sx * 66, -130]];
    shaded(g, V, BD.vest, [[sx > 0 ? 56 : -70, -244, 14, 114, BD.vestD], [sx > 0 ? 22 : -60, -244, 10, 114, BD.vestL]], 5);
    stitch(g, [[sx * 26, -236], [sx * 34, -138]], '#c8a070', 2);
    box(g, sx * 44 - 14, -190, 28, 22, BD.vestD, 3); fill(g, sx * 44 - 4, -186, 8, 6, BD.gold);
  }
  box(g, -70, -132, 140, 20, '#4a2a1a', 5); for (const k of [-56, -44, 34, 46]) box(g, k, -130, 8, 16, '#c8a070', 2);
  box(g, -16, -138, 32, 30, BD.gold, 4); box(g, -8, -130, 16, 14, BD.goldD, 2); fill(g, -12, -134, 8, 4, '#fff0a0');
  box(g, 58, -118, 26, 44, '#6a4024', 4); stitch(g, [[64, -112], [64, -80]], '#c8a070', 2);
  const arm = (pts, w) => { seg(g, pts[0], pts[1], w, BD.shirt); seg(g, pts[1], pts[2], w - 4, BD.shirt); const [a, b] = pts[2], [c, d] = pts[1]; seg(g, [c + (a - c) * 0.55, d + (b - d) * 0.55], [c + (a - c) * 0.75, d + (b - d) * 0.75], w, BD.shirtD); for (const k of [0.25, 0.6]) { const [px, py] = [pts[0][0] + (pts[1][0] - pts[0][0]) * k, pts[0][1] + (pts[1][1] - pts[0][1]) * k]; fill(g, px - 12, py - 3, 24, 5, BD.plaid); } };
  arm([[-74, -236], [-96, -160], [-90, -104]], 34); hand(g, -90, -96);
  if (state === 'shoot') { arm([[74, -236], [120, -214], [158, -206]], 34); popGun(g, 166, -198, 0, 1, 0.9); hand(g, 166, -206); }
  else { arm([[74, -236], [96, -160], [90, -104]], 34); popGun(g, 96, -90, Math.PI / 2, 0, 0.8); hand(g, 90, -96); }
  banditHead(g, 0, -236 + br, 0, state === 'shoot');
  g.restore();
}
// state: 'walk' | 'shoot' | 'hit'
export function banditSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 'walk' } = o, ph = t * 9, k = state === 'walk' ? Math.sin(ph) * 22 : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 170);
  if (state === 'hit') g.rotate(-0.25);
  seg(g, [-6, -120], [-6 - k, -40], 42, BD.pantsD); g.save(); g.translate(-k, 0); boot(g, -6, 1, t); g.restore();
  seg(g, [-60, -236], [-70 + k * 0.6, -150], 32, BD.shirtD); hand(g, -70 + k * 0.6, -142, BD.skinD, '#a87a5a');
  const SH = [[-54, -116], [-58, -244], [58, -244], [54, -116]];
  shaded(g, SH, BD.shirt, [[-64, -248, 130, 12, '#f0e4c4'], [-64, -248, 18, 140, BD.shirtD]], 6); plaid(g, SH, BD.plaid, 26, [-70, -250, 140, 140]);
  const V = [[-58, -244], [10, -244], [6, -130], [-54, -130]];
  shaded(g, V, BD.vest, [[-58, -244, 14, 114, BD.vestD], [-4, -244, 10, 114, BD.vestL]], 5); stitch(g, [[2, -236], [0, -138]], '#c8a070', 2); box(g, -40, -200, 26, 22, BD.vestD, 3);
  box(g, -58, -132, 116, 20, '#4a2a1a', 5); for (const kk of [-46, -34, -22]) box(g, kk, -130, 8, 16, '#c8a070', 2); box(g, 40, -136, 20, 28, BD.gold, 3);
  seg(g, [6, -120], [6 + k, -40], 42, BD.pants); folds(g, [[-6 + k * 0.5, -86, 24], [-4 + k * 0.6, -70, 20]], BD.pantsD); g.save(); g.translate(k, 0); boot(g, 6, 1, t); patch(g, -8, -96, 26, 24, BD.patch); g.restore();
  if (state === 'shoot') { seg(g, [10, -232], [84, -200], 34, BD.shirt); fill(g, 50, -222, 18, 30, BD.plaid); popGun(g, 92, -196, -0.05, 1, 0.9); hand(g, 90, -204); }
  else if (state === 'hit') { seg(g, [10, -232], [70, -300], 34, BD.shirt); hand(g, 74, -312); }
  else { seg(g, [10, -232], [30 - k * 0.6, -150], 34, BD.shirt); fill(g, 12 - k * 0.3, -200, 26, 6, BD.plaid); popGun(g, 34 - k * 0.6, -142, Math.PI / 2 - 0.2, 0, 0.8); hand(g, 30 - k * 0.6, -146); }
  banditHead(g, 0, -236 + Math.abs(Math.sin(ph)) * (state === 'walk' ? 4 : 0), 1, state !== 'walk');
  if (state === 'hit') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; oct(g, Math.cos(a) * 60, -420 + Math.sin(a) * 16, 12, '#ffe060', 3); }
  g.restore();
}

// ---------- foe: walking cactus. Hops on two root feet, puffs up and shoots spikes ----------
const CT = { body: '#5a9a3e', light: '#86c45a', dark: '#3e7228', spike: '#fff2c0', flower: '#ff7aa8', eye: '#3a2a1a' };
function areole(g, x, y, dir = 1) { box(g, x - 5, y - 5, 10, 10, '#f4ecd0', 2); for (const a of [-0.5, 0, 0.5]) T.line(g, [[x, y], [x + dir * 16 * Math.cos(a), y - 16 * Math.sin(a) - 4]], 2, CT.spike); }
function cactusBody(g, w, h, puff) {
  const W = w * (1 + puff * 0.18), x0 = -W / 2, P = bevPts(x0, -h, W, h - 40, 26);
  shaded(g, P, CT.body, [[x0, -h, W, 16, CT.light], [x0, -h, 22, h, CT.dark], [x0, -64, W, 24, CT.dark]], 6);
  // ribs: light and dark vertical bands, an old healed cut, a soft highlight
  g.save(); T.poly(g, P); g.clip();
  for (let k = 0; k < 5; k++) fill(g, x0 + 14 + k * W / 5, -h, W / 10, h, k % 2 ? 'rgba(30,80,20,.25)' : 'rgba(160,230,110,.25)');
  fill(g, x0 + W * 0.62, -h + 40, 14, h * 0.4, 'rgba(255,255,255,.22)');
  g.restore();
  T.line(g, [[x0 + W * 0.2, -120], [x0 + W * 0.4, -100]], 4, '#a8b878'); for (const k of [0.25, 0.32]) T.line(g, [[x0 + W * k, -122], [x0 + W * k + 4, -104]], 2, '#a8b878');
  for (const [a, b] of [[-0.3, -0.85], [0.3, -0.75], [-0.3, -0.5], [0.3, -0.4], [-0.3, -0.2], [0.3, -0.12]]) areole(g, a * W, b * h, a < 0 ? -1 : 1);
  for (const a of [-0.25, 0.25]) T.line(g, [[a * W, -h + 30], [a * W, -70]], 4, CT.dark);
  for (const [a, b] of [[-0.5, -0.8], [0.5, -0.66], [-0.5, -0.46], [0.5, -0.32], [0, -0.92], [-0.12, -0.2], [0.18, -0.56]]) { const sx = a * W, sy = b * h; T.line(g, [[sx, sy], [sx + (a || 0.3) * 30 * (1 + puff), sy - 8]], 4, CT.spike); }
}
function cactusFace(g, hx, hy, side, angry, open) {
  if (!side) { blockEye(g, hx - 50, hy, 40, 40, CT.eye, 0); blockEye(g, hx + 10, hy, 40, 40, CT.eye, 0); brow(g, hx - 54, hy - 18, 48, angry ? 1 : 0, CT.dark); brow(g, hx + 6, hy - 18, 48, angry ? -1 : 0, CT.dark); }
  else { blockEye(g, hx + 6, hy, 40, 40, CT.eye, 1); brow(g, hx + 2, hy - 18, 48, angry ? -1 : 0, CT.dark); }
  const mx = side ? hx + 30 : hx;
  if (open) { box(g, mx - 26, hy + 58, 52, 32, '#5a1e1e', 5); for (const k of [-20, -6, 8]) box(g, mx + k, hy + 60, 12, 10, '#ffffff', 2); fill(g, mx - 12, hy + 78, 24, 8, '#e86a7a'); }
  else { T.line(g, [[mx - 22, hy + 66], [mx - 8, hy + 74], [mx + 8, hy + 74], [mx + 22, hy + 66]], 5, INK); }
}
function cactusArms(g, up, side, wave) {
  if (side) { T.poly(g, [[20, -170], [80, -170], [80, -250 - wave], [110, -250 - wave], [110, -140], [20, -140]]); T.ink(g, CT.body, 5); fill(g, 82, -246 - wave, 8, 100, CT.dark); return; }
  for (const sx of [-1, 1]) {
    const lift = up ? 60 : 0, w = sx > 0 ? wave : -wave;
    T.poly(g, [[sx * 60, -160], [sx * 112, -160], [sx * 112, -230 - lift - w], [sx * 140, -230 - lift - w], [sx * 140, -130], [sx * 60, -130]]); T.ink(g, CT.body, 5);
    fill(g, sx > 0 ? 114 : -138, -226 - lift - w, 8, 90 + lift, CT.dark);
  }
}
function flowerTop(g, x, y, t) { const b = Math.sin(t * 4) * 3; for (const [a, c] of [[-16, 0], [16, 0], [0, -16], [0, 16]]) { bev(g, x + a - 12, y + c - 12 + b - 16, 24, 24, 6, CT.flower, 3); fill(g, x + a - 6, y + c - 8 + b - 16, 8, 5, '#ffb0cc'); fill(g, x + a - 2, y + c + 2 + b - 16, 10, 6, '#d84a7a'); } box(g, x - 9, y - 25 + b, 18, 18, '#ffd23f', 3); for (const [p, q] of [[-4, -21], [2, -15]]) fill(g, x + p, y + q + b, 3, 3, '#c88a10'); }
// state: 'stand' | 'walk' | 'shoot'
export function cactusFront(g, o) {
  const { x, y, s = 1, t = 0, state = 'stand' } = o, hop = state === 'walk' ? Math.abs(Math.sin(t * 8)) * 26 : 0, puff = state === 'shoot' ? 1 : 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 170);
  for (const sx of [-1, 1]) { box(g, sx * 34 - 20, -44, 40, 44 - hop * 0.2, CT.dark, 5); fill(g, sx * 34 - 16, -40, 8, 30, CT.body); box(g, sx * 34 - 28, -12, 56, 12, '#8a6a3a', 4); for (const k of [-24, 14]) box(g, sx * 34 + k, -8, 12, 8, '#6a4a2a', 2); T.line(g, [[sx * 34 - 26, 0], [sx * 34 - 34, 6]], 3, '#8a6a3a'); }
  g.translate(0, -hop);
  cactusArms(g, puff, 0, Math.sin(t * 3) * 8);
  cactusBody(g, 130, 300, puff);
  cactusFace(g, 0, -230, 0, puff || state === 'walk', puff);
  flowerTop(g, 0, -300, t);
  if (puff) for (const [a, b] of [[-1, -0.5], [1, -0.5], [-1, 0.1], [1, 0.1], [0, -1.2]]) { const d = 150 + (t * 300) % 60; g.save(); g.translate(a * d, -160 + b * 120); g.rotate(Math.atan2(b, a)); T.poly(g, [[-20, -5], [20, 0], [-20, 5]]); T.ink(g, CT.spike, 3); g.restore(); }
  g.restore();
}
export function cactusSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 'walk' } = o, ph = t * 8, hop = state === 'walk' ? Math.abs(Math.sin(ph)) * 26 : 0, puff = state === 'shoot' ? 1 : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 150);
  const k = state === 'walk' ? Math.sin(ph) * 16 : 0;
  for (const sx of [-1, 1]) { box(g, sx * k - 20, -44, 40, 44, sx < 0 ? CT.dark : CT.body, 5); box(g, sx * k - 22, -12, 60, 12, '#8a6a3a', 4); }
  g.translate(0, -hop);
  cactusBody(g, 120, 300, puff);
  cactusArms(g, 0, 1, Math.sin(t * 3) * 8);
  cactusFace(g, 0, -230, 1, 1, puff);
  flowerTop(g, -10, -300, t);
  if (puff) for (let i = 0; i < 3; i++) { const d = 110 + i * 70 + (t * 300) % 40; g.save(); g.translate(d, -200 + i * 40); T.poly(g, [[-22, -5], [22, 0], [-22, 5]]); T.ink(g, CT.spike, 3); g.restore(); }
  g.restore();
}

// ---------- foe: rattlesnake. Coiled on the sand, rattle shakes as a warning, then strikes forward ----------
const RS = { body: '#c8a060', light: '#e8c888', dark: '#8a6434', patch: '#7a5228', belly: '#f0dcae', rattle: '#e8d8b0', rattleD: '#b8a478', eye: '#e8c020' };
function diamond(g, x, y, r) { T.poly(g, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]]); T.ink(g, RS.patch, 3); T.poly(g, [[x, y - r * 0.5], [x + r * 0.5, y], [x, y + r * 0.5], [x - r * 0.5, y]]); T.ink(g, RS.light, 0); }
function rsChain(g, pts, w) {
  for (let i = pts.length - 1; i > 0; i--) { const [a, b] = pts[i - 1], [c, d] = pts[i], ww = w * (0.7 + 0.3 * (i / pts.length)); seg(g, [a, b], [c, d], ww, RS.body); const mx = (a + c) / 2, my = (b + d) / 2; diamond(g, mx, my, ww * 0.3); T.line(g, [[a, b], [c, d]], 3, 'rgba(255,240,200,.35)'); }
}
function rattle(g, x, y, t, a = -1.2) {
  const sh = Math.sin(t * 40) * 6;
  g.save(); g.translate(x + sh, y); g.rotate(a);
  for (let i = 0; i < 4; i++) { bev(g, -16 + i * 2, -i * 22 - 20, 32 - i * 4, 22, 6, i % 2 ? RS.rattle : RS.rattleD, 4); fill(g, -10 + i * 2, -i * 22 - 16, 20 - i * 4, 4, '#fff8e0'); }
  g.restore();
  if (Math.abs(sh) > 3) for (const sx of [-1, 1]) T.line(g, [[x + sx * 34, y - 70], [x + sx * 44, y - 60]], 4, '#fff2c0');
}
function rsHead(g, hx, hy, side, strike, t) {
  if (!side) {
    shaded(g, [[hx - 60, hy - 40], [hx - 40, hy - 70], [hx + 40, hy - 70], [hx + 60, hy - 40], [hx + 40, hy + 10], [hx - 40, hy + 10]], RS.body, [[hx - 64, hy - 74, 128, 12, RS.light], [hx - 20, hy - 66, 40, 20, RS.patch]], 6);
    for (const k of [-28, 0, 28]) fill(g, hx + k - 8, hy - 56, 16, 3, RS.dark); fill(g, hx - 14, hy - 14, 6, 6, INK); fill(g, hx + 8, hy - 14, 6, 6, INK);
    for (const sx of [-1, 1]) { box(g, hx + sx * 34 - 14, hy - 46, 28, 24, RS.eye, 4); fill(g, hx + sx * 34 - 3, hy - 44, 6, 20, INK); fill(g, hx + sx * 34 - 10, hy - 42, 5, 5, '#ffffff'); T.poly(g, [[hx + sx * 56, hy - 56], [hx + sx * 14, hy - 48], [hx + sx * 14, hy - 40], [hx + sx * 56, hy - 48]]); T.ink(g, INK, 0); }
    if (strike) { box(g, hx - 34, hy - 6, 68, 34, '#5a1020', 5); for (const sx of [-1, 1]) { T.poly(g, [[hx + sx * 26, hy - 6], [hx + sx * 16, hy - 6], [hx + sx * 21, hy + 14]]); T.ink(g, '#ffffff', 3); } }
    const f = strike ? 1 : Math.max(0, Math.sin(t * 6));
    if (f > 0.1) { T.line(g, [[hx, hy + 10], [hx, hy + 10 + 30 * f]], 5, '#e83a5a'); T.line(g, [[hx, hy + 10 + 30 * f], [hx - 8, hy + 20 + 30 * f]], 4, '#e83a5a'); T.line(g, [[hx, hy + 10 + 30 * f], [hx + 8, hy + 20 + 30 * f]], 4, '#e83a5a'); }
  } else {
    g.save(); g.translate(hx, hy);
    if (strike) { T.poly(g, [[-10, 6], [86, 18], [80, 40], [-10, 30]]); T.ink(g, '#5a1020', 5); T.poly(g, [[30, 16], [42, 17], [36, 34]]); T.ink(g, '#ffffff', 3); }
    shaded(g, [[-40, -40], [50, -46], [100, -24], [104, 8], [50, 14], [-40, 16]], RS.body, [[-44, -50, 150, 12, RS.light], [-44, 4, 150, 14, RS.belly], [0, -40, 30, 16, RS.patch]], 6);
    box(g, 34, -32, 28, 24, RS.eye, 4); fill(g, 46, -30, 6, 20, INK); fill(g, 38, -28, 5, 5, '#ffffff'); for (const k of [-20, 4, 70]) fill(g, k, -38, 14, 3, RS.dark); T.poly(g, [[26, -42], [70, -32], [70, -24], [26, -34]]); T.ink(g, INK, 0);
    fill(g, 90, -12, 7, 7, RS.dark);
    const f = strike ? 1 : Math.max(0, Math.sin(t * 6));
    if (f > 0.1) { T.line(g, [[104, -2], [104 + 34 * f, -2]], 5, '#e83a5a'); T.line(g, [[104 + 34 * f, -2], [114 + 34 * f, -10]], 4, '#e83a5a'); T.line(g, [[104 + 34 * f, -2], [114 + 34 * f, 6]], 4, '#e83a5a'); }
    g.restore();
  }
}
function rsCoil(g, cx, w) { for (let i = 0; i < 3; i++) { const ww = w - i * 34, yy = -24 - i * 34; shaded(g, bevPts(cx - ww / 2, yy - 20, ww, 44, 18), RS.body, [[cx - ww / 2, yy - 20, ww, 8, RS.light], [cx - ww / 2, yy + 14, ww, 10, RS.belly]], 5); for (let k = -1; k <= 1; k++) diamond(g, cx + k * ww * 0.28, yy + 1, 15); for (let k = -2; k <= 2; k++) fill(g, cx + k * ww * 0.18 - 2, yy + 16, 4, 6, RS.dark); } }
// state: 'rattle' | 'strike'
export function snakeFront(g, o) {
  const { x, y, s = 1, t = 0, state = 'rattle' } = o, sw = Math.sin(t * 3) * 10, strike = state === 'strike';
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 220);
  rattle(g, 92, -20, t, -0.3);
  rsCoil(g, 0, 200);
  const top = strike ? -250 : -200, pts = [[0, -110], [sw * 0.5 + 20, -150], [sw - 10, top + 20], [sw * 0.6, top]];
  rsChain(g, pts, 50);
  rsHead(g, pts[3][0], top, 0, strike, t);
  g.restore();
}
export function snakeSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 'rattle' } = o, sw = Math.sin(t * 3) * 8, strike = state === 'strike';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 260);
  rattle(g, -110, -20, t, -0.6);
  rsCoil(g, -30, 190);
  const pts = strike ? [[-20, -100], [30, -140], [90, -130], [150, -100]] : [[-20, -100], [0, -150], [30 + sw, -190], [50, -200]];
  rsChain(g, pts, 50);
  const [hx, hy] = pts[3]; rsHead(g, hx, hy, 1, strike, t);
  g.restore();
}

// ---------- foe: vulture. Sits on a post, then glides down at Sava ----------
const VT = { body: '#4a3640', bodyL: '#6a5060', dark: '#2e2228', collar: '#f0e6d8', collarD: '#c8baa8', head: '#e88a7a', headD: '#c06a5a', beak: '#f0d8a0', beakD: '#c8a868', eye: '#f0c040', leg: '#d8a070' };
function vtWing(g, px, py, a, flip = 1, len = 1) {
  g.save(); g.translate(px, py); g.rotate(a); g.scale(flip, len);
  const W = [[30, 0], [40, -80], [30, -170], [10, -230], [-10, -236], [-14, -206], [-32, -206], [-32, -176], [-50, -176], [-50, -140], [-64, -140], [-64, -100], [-72, -100], [-60, 0]];
  shaded(g, W, VT.body, [[-80, -240, 160, 90, VT.dark], [14, -240, 30, 240, VT.bodyL], [-80, -150, 160, 8, VT.bodyL]], 6);
  g.save(); T.poly(g, W); g.clip();
  for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) { const fx = -64 + k * 22, fy = -40 - r * 34; T.poly(g, [[fx, fy], [fx + 20, fy], [fx + 20, fy + 18], [fx + 10, fy + 26], [fx, fy + 18]]); T.ink(g, (k + r) % 2 ? VT.bodyL : VT.body, 2); }
  for (const k of [-150, -180, -205]) T.line(g, [[-60, k], [30, k - 6]], 3, '#5a4450');
  g.restore();
  g.restore();
}
function wrinkles(g, x, y, w) { for (let k = 0; k < 3; k++) T.line(g, [[x, y + k * 10], [x + w * 0.4, y + k * 10 + 4], [x + w, y + k * 10]], 2, VT.headD); }
function vtHead(g, hx, hy, side, angry) {
  if (side) {
    shaded(g, bevPts(hx - 40, hy - 80, 84, 74, 18), VT.head, [[hx - 44, hy - 84, 90, 12, '#f8aa9a'], [hx - 44, hy - 30, 90, 24, VT.headD]], 6);
    box(g, hx + 4, hy - 64, 26, 24, VT.eye, 4); fill(g, hx + 14, hy - 60, 10, 16, INK); fill(g, hx + 8, hy - 60, 5, 5, '#ffffff'); brow(g, hx - 2, hy - 76, 38, angry ? -1 : 0); wrinkles(g, hx - 34, hy - 36, 40); fill(g, hx + 56, hy - 50, 10, 6, VT.beakD);
    T.poly(g, [[hx + 42, hy - 60], [hx + 90, hy - 54], [hx + 104, hy - 30], [hx + 88, hy - 6], [hx + 84, hy - 28], [hx + 42, hy - 26]]); T.ink(g, VT.beak, 5); fill(g, hx + 80, hy - 36, 14, 10, VT.beakD);
  } else {
    shaded(g, bevPts(hx - 46, hy - 80, 92, 74, 18), VT.head, [[hx - 50, hy - 84, 100, 12, '#f8aa9a'], [hx - 50, hy - 30, 100, 24, VT.headD]], 6);
    for (const sx of [-1, 1]) { box(g, hx + sx * 26 - 13, hy - 64, 26, 24, VT.eye, 4); fill(g, hx + sx * 26 - 5, hy - 60, 10, 16, INK); fill(g, hx + sx * 26 - 10, hy - 60, 5, 5, '#ffffff'); brow(g, hx + sx * 26 - 18, hy - 78, 36, angry ? -sx : 0); }
    wrinkles(g, hx - 40, hy - 28, 24); wrinkles(g, hx + 16, hy - 28, 24);
    T.poly(g, [[hx - 18, hy - 36], [hx + 18, hy - 36], [hx + 14, hy + 4], [hx, hy + 18], [hx - 14, hy + 4]]); T.ink(g, VT.beak, 5); fill(g, hx - 8, hy - 6, 16, 8, VT.beakD);
  }
}
function collar(g, cx, cy, w) { collarInner(g, cx, cy, w); }
function collarInner(g, cx, cy, w) { T.poly(g, [[cx - w / 2, cy], [cx - w / 2 + 10, cy - 30], [cx - w * 0.2, cy - 22], [cx, cy - 34], [cx + w * 0.2, cy - 22], [cx + w / 2 - 10, cy - 30], [cx + w / 2, cy], [cx + w * 0.3, cy + 20], [cx, cy + 10], [cx - w * 0.3, cy + 20]]); T.ink(g, VT.collar, 5); fill(g, cx - w * 0.3, cy + 2, w * 0.6, 6, VT.collarD); for (const k of [-0.3, -0.1, 0.1, 0.3]) T.line(g, [[cx + k * w, cy - 20], [cx + k * w + 4, cy - 4]], 2, VT.collarD); }
// state: 'sit' (on a post) | 'fly'
export function vultureFront(g, o) {
  const { x, y, s = 1, t = 0, state = 'sit' } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (state === 'sit') {
    shadow(g, 150);
    for (const sx of [-1, 1]) { T.line(g, [[sx * 26, -60], [sx * 26, -12]], 10, VT.leg); for (const k of [-8, 4]) fill(g, sx * 26 - 5, -60 + k + 30, 10, 3, '#b8804a'); box(g, sx * 26 - 20, -12, 40, 12, VT.leg, 4); for (const k of [-18, -2, 14]) box(g, sx * 26 + k, -6, 6, 8, '#2a1a14', 1); }
    shaded(g, bevPts(-80, -230, 160, 176, 30), VT.body, [[-84, -234, 168, 14, VT.bodyL], [-84, -234, 24, 180, VT.dark]], 6);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { const fx = -56 + k * 24 + (r % 2) * 12, fy = -190 + r * 32; if (fx < 60) { T.poly(g, [[fx, fy], [fx + 20, fy], [fx + 20, fy + 14], [fx + 10, fy + 20], [fx, fy + 14]]); T.ink(g, (k + r) % 2 ? VT.bodyL : VT.dark, 2); } }
    for (const sx of [-1, 1]) { T.poly(g, [[sx * 80, -210], [sx * 100, -170], [sx * 96, -70], [sx * 66, -60]]); T.ink(g, VT.dark, 5); }
    collar(g, 0, -226, 150);
    vtHead(g, 0, -236 + Math.sin(t * 2) * 4, 0, 0);
  } else {
    const f = Math.sin(t * 6) * 0.25;
    vtWing(g, -50, -150, -1.3 - f, 1); vtWing(g, 50, -150, 1.3 + f, -1);
    shaded(g, bevPts(-60, -210, 120, 140, 28), VT.body, [[-64, -214, 128, 14, VT.bodyL]], 6);
    for (const sx of [-1, 1]) { T.line(g, [[sx * 24, -74], [sx * 30, -30]], 10, VT.leg); for (const k of [-12, 0, 12]) T.line(g, [[sx * 30, -30], [sx * 30 + k, -12]], 6, VT.leg); }
    collar(g, 0, -206, 130);
    vtHead(g, 0, -214, 0, 1);
  }
  g.restore();
}
// state: 'sit' | 'glide' | 'dive'
export function vultureSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 'glide' } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (state === 'sit') {
    shadow(g, 140);
    T.line(g, [[0, -60], [0, -12]], 10, VT.leg); box(g, -18, -12, 52, 12, VT.leg, 4);
    T.poly(g, [[-100, -90], [-140, -40], [-110, -40], [-70, -70]]); T.ink(g, VT.dark, 5);
    shaded(g, bevPts(-90, -220, 170, 160, 30), VT.body, [[-94, -224, 178, 14, VT.bodyL], [-94, -224, 22, 170, VT.dark]], 6);
    T.poly(g, [[-80, -190], [60, -200], [70, -110], [-60, -80]]); T.ink(g, VT.dark, 5);
    collar(g, 50, -210, 100);
    vtHead(g, 60, -226 + Math.sin(t * 2) * 4, 1, 0);
  } else {
    const dive = state === 'dive', f = dive ? 0 : Math.sin(t * 6) * 0.3;
    g.rotate(dive ? 0.5 : 0);
    T.poly(g, [[-110, -120], [-170, -100], [-170, -150], [-110, -150]]); T.ink(g, VT.dark, 5);
    if (!dive) vtWing(g, -10, -150, -0.4 - f, 1, 0.9); else vtWing(g, -20, -150, -1.9, 1, 0.8);
    shaded(g, [[-120, -160], [-90, -186], [60, -190], [90, -160], [70, -116], [-90, -110]], VT.body, [[-130, -196, 230, 14, VT.bodyL], [-130, -130, 230, 20, VT.dark]], 6);
    T.line(g, [[0, -112], [20, -70]], 10, VT.leg); for (const k of [-10, 6, 20]) T.line(g, [[20, -70], [20 + k, -52]], 6, VT.leg);
    collar(g, 70, -176, 70);
    vtHead(g, 100, -170, 1, 1);
    if (!dive) vtWing(g, 10, -150, -0.6 - f, 1, 1);
  }
  g.restore();
}

// ---------- mini-games of level 66: duel bell, bottles and chicken cut-outs, lasso timing ring ----------
// bell: rings = 1 swings it, makes it gold and sends sound waves; 0 = grey and still (wait)
export function bell(g, x, y, ring = 0, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -70, -16, 140, 16, C.woodD, 4); T.line(g, [[0, 0], [0, 20]], 6, INK);
  g.rotate(ring ? Math.sin(t * 14) * 0.35 : 0);
  if (ring) glow(g, 0, 70, 120, '#ffe070', 0.5);
  const col = ring ? '#f0c040' : '#9a9aa2';
  shaded(g, [[-22, 20], [22, 20], [34, 50], [44, 100], [60, 116], [-60, 116], [-44, 100], [-34, 50]], col, [[-62, 20, 20, 100, ring ? '#c89a20' : '#7a7a82'], [-62, 100, 124, 16, ring ? '#c89a20' : '#7a7a82']], 5);
  box(g, -10, 116, 20, 18, INK, 0);
  g.restore();
  if (ring) for (const sx of [-1, 1]) for (let k = 1; k <= 3; k++) { const a = 1 - ((t * 2 + k / 3) % 1); g.save(); g.globalAlpha = a; T.line(g, [[x + sx * (80 + k * 26), y + 40], [x + sx * (90 + k * 26), y + 70], [x + sx * (80 + k * 26), y + 100]], 6, '#fff2b0'); g.restore(); }
}
export function bottle(g, x, y, col = '#5aa85a', broken = 0, t = 0) {
  g.save(); g.translate(x, y);
  if (broken) { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45, d = 40 + i * 6; g.save(); g.translate(Math.cos(a) * d, -30 + Math.sin(a) * d); g.rotate(i); box(g, -8, -6, 16, 12, col, 3); g.restore(); } box(g, -20, -18, 40, 18, col, 4); g.restore(); return; }
  shaded(g, [[-20, 0], [-20, -60], [-10, -74], [-10, -100], [10, -100], [10, -74], [20, -60], [20, 0]], col, [[-20, -100, 8, 100, 'rgba(0,0,0,.18)'], [6, -64, 6, 50, 'rgba(255,255,255,.45)']], 4);
  box(g, -12, -108, 24, 10, '#b88848', 3); box(g, -16, -48, 32, 24, '#f0e0b8', 3);
  g.restore();
}
// a friendly chicken cut-out on a stick: do NOT hit it
export function chickenTarget(g, x, y, t = 0) {
  g.save(); g.translate(x, y);
  box(g, -6, -60, 12, 60, C.woodD, 3);
  shaded(g, bevPts(-50, -170, 100, 110, 18), '#f8f4ea', [[-54, -174, 20, 120, '#d8d2c4']], 5);
  box(g, -20, -200, 40, 34, '#e83a3a', 4); box(g, 44, -130, 26, 18, '#f0b030', 4);
  box(g, 18, -150, 18, 18, '#ffffff', 3); fill(g, 26, -146, 8, 10, INK);
  box(g, 10, -110, 18, 24, '#e83a3a', 3);
  g.restore();
}
export function crosshair(g, x, y, r = 46, col = '#ffffff') {
  g.save(); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(x - r, y - r, r * 2, r * 2); g.lineWidth = 4; g.strokeStyle = col; g.strokeRect(x - r, y - r, r * 2, r * 2);
  for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) T.line(g, [[x + a * r * 0.4, y + b * r * 0.4], [x + a * r * 1.3, y + b * r * 1.3]], 6, col);
  g.restore();
}
// tap icon: a hand with one finger and click rings, the only "instruction" kids see
export function tapIcon(g, x, y, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const k = (t * 1.5) % 1; g.save(); g.globalAlpha = 1 - k; g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.strokeRect(-20 - k * 30, -80 - k * 30, 40 + k * 60, 40 + k * 60); g.restore();
  shaded(g, [[-10, -60], [10, -60], [10, -20], [40, -20], [44, 30], [30, 60], [-24, 60], [-36, 0], [-10, -6]], '#f8d8b0', [[-40, 40, 90, 20, '#d8b088']], 5);
  g.restore();
}
// lasso rope from the hand to a target point; loop: open ring at the end, or tight around a target
export function lassoRope(g, x0, y0, x1, y1, t = 0, sag = 30) {
  const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag + Math.sin(t * 8 + k * 6) * 4 * (1 - k)]); }
  T.line(g, pts, 10, INK); T.line(g, pts, 5, '#e0c080');
}
export function lassoLoop(g, x, y, rx = 70, ry = 24, t = 0, spin = 1) {
  const pts = [], a0 = spin ? t * 10 : 0; for (let i = 0; i <= 8; i++) { const a = a0 + i * Math.PI / 4; pts.push([x + Math.cos(a) * rx * (spin ? 1 : 1), y + Math.sin(a) * ry]); }
  T.line(g, pts, 10, INK); T.line(g, pts, 5, '#e0c080');
  if (spin) for (let k = 1; k <= 2; k++) { g.save(); g.globalAlpha = 0.4 / k; T.line(g, [[x - rx - k * 16, y], [x - rx - k * 16, y + 10]], 4, '#fff2c0'); g.restore(); }
}
// timing ring: shrinks over the target; throw when it is the size of the inner square
export function timingRing(g, x, y, k, good = 0) {
  const r = 40 + 90 * k, col = good ? '#7fffb0' : '#ffe070';
  g.save(); g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(x - 40, y - 40, 80, 80); g.lineWidth = 5; g.strokeStyle = '#7fffb0'; g.strokeRect(x - 40, y - 40, 80, 80);
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(x - r, y - r, r * 2, r * 2); g.lineWidth = 6; g.strokeStyle = col; g.strokeRect(x - r, y - r, r * 2, r * 2); g.restore();
}
export function slidePost(g, x, y, t = 0) {
  box(g, x - 90, y - 24, 180, 24, C.woodD, 4); for (const a of [-60, 60]) oct(g, x + a, y + 4, 14, C.iron, 3);
  box(g, x - 16, y - 150, 32, 126, C.wood, 5); box(g, x - 26, y - 160, 52, 16, C.woodL, 4);
  for (const sx of [-1, 1]) T.poly(g, [[x + sx * 110, y - 70], [x + sx * 140, y - 88], [x + sx * 140, y - 52]]), T.ink(g, '#fff2c0', 4);
}

// ---------- level 67: dunes. Far dunes, rock arches, a dust devil drifting, a cow skull on the near dune ----------
function dustDevil(g, x, y, t) {
  for (let i = 0; i < 7; i++) { const w = 20 + i * 14, yy = y - i * 34, sx = Math.sin(t * 4 + i * 0.8) * 10; g.save(); g.globalAlpha = 0.35; box(g, x + sx - w / 2, yy - 30, w, 28, '#e8c898', 0); g.restore(); }
}
function skull(g, x, y) {
  box(g, x - 30, y - 40, 60, 40, '#f0e8d8', 4); box(g, x - 20, y - 30, 14, 12, '#5a4a40', 0); box(g, x + 6, y - 30, 14, 12, '#5a4a40', 0);
  for (const sx of [-1, 1]) T.poly(g, [[x + sx * 30, y - 34], [x + sx * 70, y - 50], [x + sx * 74, y - 70], [x + sx * 60, y - 50], [x + sx * 30, y - 24]]), T.ink(g, '#f0e8d8', 4);
}
function arch(g, x, y, w, h, col, colD) {
  const P = [[x, y], [x + 10, y - h + 40], [x + 40, y - h], [x + w - 40, y - h], [x + w - 10, y - h + 40], [x + w, y], [x + w - 80, y], [x + w - 90, y - h + 110], [x + w - 130, y - h + 80], [x + 130, y - h + 80], [x + 90, y - h + 110], [x + 80, y]];
  T.poly(g, P); T.ink(g, col, 0);
  g.save(); T.poly(g, P); g.clip(); for (let k = 0; k < 8; k++) fill(g, x, y - h + 14 + k * 40, w, 10, k % 2 ? colD : '#c08068'); fill(g, x, y - h, 20, h, colD); g.restore();
}
export function dunesBg(g, t, groundY) {
  westSky(g, t);
  arch(g, 260, groundY - 200, 360, 300, '#b0705a', '#985a46');
  for (const [y, c, cd, seed] of [[groundY - 230, '#d8a874', '#c89460', 5], [groundY - 120, '#e0b47e', '#cc9c66', 9]]) {
    const r = rnd(seed), pts = [[-20, groundY + 100]]; let x = -20;
    while (x < 1960) { const w = 120 + r() * 200, hh = 30 + r() * 80; pts.push([x, y - hh * 0.4], [x + w * 0.3, y - hh], [x + w * 0.7, y - hh], [x + w, y - hh * 0.3]); x += w; }
    pts.push([1960, groundY + 100]); T.poly(g, pts); T.ink(g, c, 0);
    for (let k = 0; k < 8; k++) fill(g, r() * 1900, y - 10 + r() * 50, 50 + r() * 60, 6, cd);
  }
  dustDevil(g, 1300 + Math.sin(t * 0.5) * 200, groundY - 140, t);
  for (const [x, h] of [[820, 120], [1640, 90]]) { box(g, x - 12, groundY - 60 - h, 24, h, '#6a8a4e', 0); box(g, x - 40, groundY - 40 - h * 0.7, 28, 14, '#6a8a4e', 0); box(g, x - 40, groundY - 70 - h * 0.7, 14, 40, '#6a8a4e', 0); }
  skull(g, 1100, groundY - 70);
  dimBg(g, 'rgba(140,80,50,.28)');
}
// wind zone: sand streaks blow across, an arrow shows which way it pushes
export function windGust(g, x, y, w, h, dir = 1, t = 0) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = 'rgba(255,230,180,.16)'; g.fillRect(x, y, w, h);
  const r = rnd(3);
  for (let i = 0; i < 16; i++) { const yy = y + r() * h, len = 60 + r() * 80, sp = 400 + r() * 200, xx = x + ((r() * w + t * sp * dir) % (w + 200) + w + 200) % (w + 200) - 100; g.globalAlpha = 0.6; fill(g, xx, yy, len, 6, '#fff0d0'); }
  g.restore();
  const ax = x + w / 2, ay = y + 50; g.save(); g.translate(ax, ay); g.scale(dir, 1); T.poly(g, [[-50, -14], [10, -14], [10, -34], [54, 0], [10, 34], [10, 14], [-50, 14]]); T.ink(g, '#fff0d0', 5); g.restore();
}
// the tumbleweed ball: a square-ish knot of twigs; Sava rides inside it (inner draws him), twigs spin over him
export function tumbleBall(g, x, y, r, t = 0, inner = null, spin = 0) {
  g.save(); g.translate(x, y - r);
  oct(g, 0, 0, r, 'rgba(200,160,100,.25)', 0);
  if (inner) { g.save(); oct(g, 0, 0, r * 0.92, null, 0); g.clip(); inner(g); g.restore(); }
  g.rotate(spin);
  // twigs: a thick knotted rim and a few thin chords across, so Sava stays visible inside
  const tw = ['#8a6a3a', '#a8844a', '#6e5028'];
  for (let i = 0; i < 16; i++) { const a0 = i * Math.PI / 8, a1 = a0 + 0.7; T.line(g, [[Math.cos(a0) * r * 0.9, Math.sin(a0) * r * 0.9], [Math.cos(a1) * r * 0.78, Math.sin(a1) * r * 0.78]], 9, tw[i % 3]); }
  for (const [a, b] of [[0.3, 2.2], [1.9, 4.0], [3.5, 5.6], [5.0, 0.9]]) T.line(g, [[Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85], [Math.cos(b) * r * 0.85, Math.sin(b) * r * 0.85]], 4, '#8a6a3a');
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3; T.line(g, [[Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1]], 6, '#8a6a3a'); }
  g.restore();
}
export function speedLines(g, x, y, r, dir = 1) { for (let k = 0; k < 4; k++) { g.save(); g.globalAlpha = 0.6 - k * 0.12; fill(g, x - dir * (r + 30 + k * 34) - (dir > 0 ? 30 : 0), y - r * 1.6 + k * r * 0.4, 50, 8, '#fff0d0'); g.restore(); } }

// ---------- level 68: canyon. Two tall layered walls, a far river that flows, a rope bridge, pebbles fall ----------
export function canyonBg(g, t, groundY) {
  westSky(g, t);
  fill(g, 0, groundY - 260, 1920, 400, '#a8644e');
  const wy = groundY - 170; fill(g, 0, wy, 1920, 40, '#5a9ab8');
  for (let i = 0; i < 12; i++) { const x = ((i * 170 + t * 90) % 2000) - 40; fill(g, x, wy + 10 + (i % 3) * 10, 60, 5, '#a8d8f0'); }
  for (const side of [0, 1]) {
    const r = rnd(side ? 17 : 4), x0 = side ? 1380 : 0, w = 540, pts = [];
    let y = 120; pts.push([side ? x0 + w : x0, groundY + 100]);
    for (let k = 0; k <= 6; k++) { const xx = side ? x0 + w - k * 30 - r() * 30 : x0 + k * 40 + r() * 40, yy = 140 + k * 100; pts.push([xx + (side ? -60 : 60), yy]); }
    pts.unshift([side ? x0 + w + 20 : x0 - 20, 120]); pts.push([side ? x0 + 60 : x0 + w - 60, groundY + 100]);
    T.poly(g, side ? [[1940, 100], [1940, groundY + 100], [x0, groundY + 100], [x0 + 80, 600], [x0 + 40, 420], [x0 + 120, 260], [x0 + 100, 100]] : [[-20, 100], [-20, groundY + 100], [w, groundY + 100], [w - 80, 600], [w - 40, 420], [w - 120, 260], [w - 100, 100]]);
    T.ink(g, '#b4664a', 0);
    for (let k = 0; k < 7; k++) fill(g, side ? x0 : 0, 150 + k * 90, side ? 600 : w, 14, k % 2 ? '#9a5040' : '#c87a5a');
  }
  const by = 360; T.line(g, [[440, by], [960, by + 50], [1480, by]], 6, '#6a4a3a'); for (let x = 470; x < 1460; x += 34) { const yy = by + Math.sin((x - 440) / 1040 * Math.PI) * 50; fill(g, x, yy, 24, 10, '#9a7050'); }
  const pk = (t * 1.3) % 1; fill(g, 520, 260 + pk * 360, 12, 12, '#7a4a3a'); fill(g, 1420, 200 + ((pk + 0.5) % 1) * 360, 10, 10, '#7a4a3a');
  for (const [cx, cy, ph] of [[960, 180, 0]]) { const a = t * 0.8 + ph, x = cx + Math.cos(a) * 120, y = cy + Math.sin(a) * 30, f = Math.sin(t * 5) * 8; T.poly(g, [[x - 34, y - f], [x, y + 4], [x + 34, y - f], [x, y + 10]]); T.ink(g, '#4a2a2a', 0); }
  dimBg(g, 'rgba(120,60,40,.3)');
}
export function ctile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  if (kind === 'canyonTop' || kind === 'canyonRock') {
    layers(g, S, lw);
    if (kind === 'canyonTop') { box(g, 0, 0, S, 24, C.rockL, lw); fill(g, 3, 3, S - 6, 5, '#f0a070'); for (const a of [12, 44, 76]) { T.line(g, [[a, 0], [a - 6, -16]], 4, '#c8a040'); T.line(g, [[a + 4, 0], [a + 8, -14]], 4, '#a8882c'); } }
  } else if (kind === 'hook') {
    // iron ring on a post: the lasso catches it and pulls Sava up
    box(g, 38, 30, 20, 66, C.iron, 4); fill(g, 40, 34, 6, 58, '#4a4450');
    oct(g, 48, 18, 26, null, 0); g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(26, -4, 44, 44); g.lineWidth = 8; g.strokeStyle = '#b8b4c0'; g.strokeRect(26, -4, 44, 44);
  }
  g.restore();
}
export function pullLines(g, x, y, dir = -1) { for (let k = 0; k < 3; k++) { g.save(); g.globalAlpha = 0.7 - k * 0.2; fill(g, x - dir * (60 + k * 30), y - 40 + k * 30, 40, 8, '#fff0d0'); g.restore(); } }

// ---------- level 69: the train. Two tiers: the roof and inside the wagons. Scenery rushes past ----------
export function trainScenery(g, t, groundY) {
  westSky(g, t * 0.2);
  mesas(g, t, groundY);
  const off = (t * 900) % 400;
  for (let x = -off; x < 2000; x += 400) { T.line(g, [[x, groundY - 10], [x, groundY - 260]], 10, '#7a5a48'); T.line(g, [[x - 40, groundY - 240], [x + 40, groundY - 240]], 8, '#7a5a48'); }
  T.line(g, [[-20, groundY - 236], [1940, groundY - 236]], 3, '#5a4a40');
  for (let i = 0; i < 10; i++) { const x = ((i * 230 - t * 1400) % 2100 + 2100) % 2100 - 100; fill(g, x, groundY - 40 - (i % 4) * 60, 120, 6, 'rgba(255,240,210,.5)'); }
  dimBg(g, 'rgba(140,80,50,.3)');
}
export function wagonInside(g, x, y, w, h, t) {
  fill(g, x, y, w, h, '#6a4030');
  for (let xx = x; xx < x + w; xx += 48) fill(g, xx, y, 6, h, '#5a3424');
  for (let k = 0; k < Math.floor(w / 300); k++) {
    const wx = x + 60 + k * 300; box(g, wx, y + 50, 160, 90, '#f0c890', 4);
    g.save(); g.beginPath(); g.rect(wx, y + 50, 160, 90); g.clip(); const o = (t * 600) % 200; for (let i = -1; i < 3; i++) fill(g, wx + i * 100 - o, y + 100, 60, 40, '#c89060'); g.restore();
    T.line(g, [[wx + 80, y + 50], [wx + 80, y + 140]], 4, INK);
    const sw = Math.sin(t * 3 + k) * 0.2; g.save(); g.translate(wx + 230, y + 10); g.rotate(sw); T.line(g, [[0, 0], [0, 40]], 3, INK); box(g, -12, 40, 24, 28, '#f6d070', 3); g.restore(); glow(g, wx + 230, y + 64, 40, '#ffd070', 0.35);
  }
  dimBg(g, 'rgba(60,30,20,.25)');
}
export function ttile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  if (kind === 'roof') {
    box(g, 0, 0, S, 34, '#8a3a2a', lw); fill(g, 3, 3, S - 6, 6, '#b05a40'); for (const a of [14, 46, 78]) fill(g, a, 18, 6, 6, '#5a2418');
    box(g, 0, 34, S, S - 34, '#a8452e', lw); fill(g, 3, 37, 8, S - 40, '#7a2e1e');
    box(g, 22, 50, 52, 32, '#f0c890', 4); T.line(g, [[48, 50], [48, 82]], 3, INK);
  } else if (kind === 'wall') {
    box(g, 0, 0, S, S, '#a8452e', lw); fill(g, 3, 3, 8, S - 6, '#7a2e1e'); for (const a of [24, 72]) T.line(g, [[3, a], [S - 3, a]], 3, '#7a2e1e');
    for (const [a, b] of [[16, 12], [80, 12], [16, 84], [80, 84]]) fill(g, a - 3, b - 3, 6, 6, '#5a2418');
  } else if (kind === 'floor') {
    box(g, 0, 0, S, 26, '#c88a52', lw); fill(g, 3, 3, S - 6, 5, '#e8aa6a'); for (const a of [32, 64]) T.line(g, [[a, 3], [a, 23]], 3, '#8a5a30');
    box(g, 0, 26, S, S - 26, '#3a3a44', lw); for (const a of [20, 70]) oct(g, a, 70, 16, '#5a5a66', 4);
  } else if (kind === 'coupler') {
    box(g, 0, 40, S, 16, C.iron, 4); box(g, 30, 30, 36, 36, '#4a4450', 4);
  } else if (kind === 'ladder') {
    for (const a of [20, 70]) box(g, a, 0, 8, S, C.iron, 3); for (let b = 12; b < S; b += 24) box(g, 20, b, 58, 6, C.ironL, 2);
  }
  g.restore();
}
// tunnel mouth: a low stone arch rushing toward the train; on the roof Sava must duck or jump down inside
export function tunnel(g, x, top, bottom, t) {
  g.save(); g.fillStyle = 'rgba(20,10,10,.6)'; g.fillRect(x, top, 1920 - x, bottom - top); g.restore();
  box(g, x, -10, 1940 - x, top + 10, '#6a5048', 5);
  for (let yy = 0; yy < top - 30; yy += 50) for (let xx = x + ((yy / 50) % 2) * 30; xx < 1900; xx += 60) box(g, xx, yy + 6, 56, 44, '#7a5e54', 3);
  box(g, x - 16, top - 30, 1950 - x, 34, '#8a6a5e', 5);
  box(g, x - 16, top - 30, 40, bottom - top + 30, '#7a5e54', 5);
  g.save(); g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 6); T.poly(g, [[x - 80, top + 30], [x - 40, top], [x - 40, top + 60]]); T.ink(g, '#ffe070', 4); g.restore();
}
// ---------- boss: Black Hat, the bandit on the steam engine ----------
const BH = { skin: '#e8b888', skinD: '#c8946a', eye: '#3a3a3a', coat: '#2e2a34', coatL: '#4a4452', coatD: '#1e1a22', shirt: '#c8b090', band: '#d8443a', gold: '#f0c040', silver: '#c8ccd4', hat: '#1e1a22', hatD: '#0e0a12', hatL: '#3a3440' };
export function bossFront(g, o) {
  const { x, y, s = 1, t = 0, state = 'stand' } = o, br = Math.round(Math.sin(t * 3) * 4);
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 300);
  for (const sx of [-1, 1]) { shaded(g, [[sx * 50 - 32, -150], [sx * 50 + 32, -150], [sx * 50 + 32, -40], [sx * 50 - 32, -40]], '#3a3a48', [[sx * 50 - 32, -150, 12, 110, '#2a2a36'], [sx * 50 + 18, -150, 10, 110, '#4e4e60']], 5); for (let k = 0; k < 4; k++) fill(g, sx * 50 - 30, -146 + k * 26, 60, 3, '#4a4a5a'); boot(g, sx * 50, sx, t, '#2a1a14'); }
  const COAT = [[-110, -140], [-120, -330], [120, -330], [110, -140]];
  shaded(g, COAT, BH.coat, [[-124, -334, 250, 14, BH.coatL], [-124, -334, 28, 200, BH.coatD], [90, -330, 20, 190, BH.coatL]], 6);
  for (const [a, b] of [[-90, -260], [-80, -200], [70, -250], [84, -190]]) T.line(g, [[a, b], [a + 10, b + 30]], 4, BH.coatD);
  // shirt, red waistcoat with gold buttons, watch chain
  T.poly(g, [[-56, -330], [56, -330], [40, -170], [-40, -170]]); T.ink(g, '#8a2a24', 5);
  T.poly(g, [[-24, -330], [24, -330], [12, -260], [-12, -260]]); T.ink(g, BH.shirt, 4);
  for (const k of [-240, -212, -184]) { oct(g, 0, k, 7, BH.gold, 3); fill(g, -3, k - 4, 3, 3, '#fff0a0'); }
  T.line(g, [[-36, -230], [-20, -214], [0, -212]], 4, BH.gold); oct(g, -40, -232, 12, BH.gold, 3); fill(g, -44, -236, 8, 4, '#fff0a0');
  // lapels and pockets with stitches
  for (const sx of [-1, 1]) {
    T.poly(g, [[sx * 56, -330], [sx * 96, -330], [sx * 60, -230], [sx * 44, -250]]); T.ink(g, BH.coatL, 5);
    box(g, sx * 80 - 24, -210, 48, 30, BH.coatD, 4); stitch(g, [[sx * 80 - 18, -204], [sx * 80 + 18, -204]], '#6a6474', 2);
  }
  box(g, -116, -170, 232, 26, '#4a2a1a', 5); stitch(g, [[-110, -158], [110, -158]], '#a8784a', 2);
  box(g, -24, -176, 48, 38, BH.gold, 4); box(g, -14, -166, 28, 18, '#c8941a', 3); fill(g, -18, -172, 12, 5, '#fff0a0');
  T.poly(g, [[-60, -330], [60, -330], [40, -296], [0, -270], [-40, -296]]); T.ink(g, BH.band, 5); for (const k of [-30, 0, 30]) fill(g, k - 4, -318, 8, 8, '#fff2e0');
  const up = state === 'throw';
  const sleeve = (a, b, c) => { seg(g, a, b, 52, BH.coat); seg(g, b, c, 46, BH.coat); const cx = b[0] + (c[0] - b[0]) * 0.8, cy = b[1] + (c[1] - b[1]) * 0.8; seg(g, [cx, cy], c, 50, BH.coatL); };
  sleeve([-120, -320], [-160, -220], [-150, -150]); hand(g, -150, -132, BH.skin, BH.skinD);
  if (up) { sleeve([120, -320], [180, -400], [170, -470]); g.save(); g.translate(170, -560); g.scale(1.5, 1.5); tile(g, 'barrel', -48, -60, 1, t); g.restore(); hand(g, 170, -490, BH.skin, BH.skinD); }
  else { sleeve([120, -320], [160, -220], [150, -150]); hand(g, 150, -132, BH.skin, BH.skinD); }
  g.save(); g.translate(0, -320 + br); g.scale(1.3, 1.3);
  banditHead(g, 0, 0, 0, 1, { mustache: 1, scar: 1, studs: 1, grin: state !== 'dizzy', hat: BH.hat, hatD: BH.hatD, hatL: BH.hatL, hatBand: '#5a5266', hatS: 1.25, P: { ...BD, eye: BH.eye } });
  g.restore();
  if (state === 'dizzy') for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.6; oct(g, Math.cos(a) * 120, -720 + Math.sin(a) * 24, 14, '#ffe060', 3); }
  g.restore();
}
export function bossSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 'stand' } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 280);
  if (state === 'dizzy') g.rotate(-0.12);
  seg(g, [-20, -150], [-30, -40], 60, '#2a2a36'); boot(g, -30, 1, t, '#2a1a14');
  T.poly(g, [[-90, -150], [-130, -40], [-60, -40], [-50, -150]]); T.ink(g, BH.coatD, 5);
  shaded(g, [[-90, -140], [-100, -330], [90, -330], [96, -140]], BH.coat, [[-104, -334, 210, 14, BH.coatL], [-104, -334, 26, 200, BH.coatD]], 6);
  for (const [a, b] of [[-70, -270], [-60, -210], [40, -260]]) T.line(g, [[a, b], [a + 10, b + 30]], 4, BH.coatD);
  T.poly(g, [[30, -330], [96, -330], [92, -170], [40, -170]]); T.ink(g, '#8a2a24', 5); for (const k of [-290, -250, -210]) oct(g, 70, k, 7, BH.gold, 3);
  box(g, -60, -220, 50, 30, BH.coatD, 4); stitch(g, [[-54, -214], [-16, -214]], '#6a6474', 2);
  box(g, -96, -170, 194, 26, '#4a2a1a', 5); stitch(g, [[-90, -158], [90, -158]], '#a8784a', 2); box(g, 66, -176, 36, 38, BH.gold, 4); fill(g, 70, -172, 12, 5, '#fff0a0');
  seg(g, [20, -150], [30, -40], 60, '#3a3a48'); for (let k = 0; k < 3; k++) fill(g, 0, -140 + k * 28, 56, 3, '#4a4a5a'); boot(g, 30, 1, t, '#2a1a14');
  if (state === 'throw') { seg(g, [0, -320], [-60, -400], 52, BH.coat); seg(g, [-60, -400], [-20, -480], 46, BH.coat); bev(g, -46, -510, 52, 48, 10, BH.skin, 5); }
  else { seg(g, [0, -320], [60, -230], 52, BH.coat); seg(g, [60, -230], [120, -200], 46, BH.coat); bev(g, 112, -224, 52, 48, 10, BH.skin, 5); }
  g.save(); g.translate(0, -320); g.scale(1.3, 1.3);
  banditHead(g, 0, 0, 1, 1, { mustache: 1, scar: 1, studs: 1, hat: BH.hat, hatD: BH.hatD, hatL: BH.hatL, hatBand: '#5a5266', hatS: 1.25, P: { ...BD, eye: BH.eye } });
  g.restore();
  T.poly(g, [[-30, -330], [60, -330], [70, -300], [-20, -296]]); T.ink(g, BH.band, 5);
  if (state === 'dizzy') for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.6; oct(g, Math.cos(a) * 110, -720 + Math.sin(a) * 24, 14, '#ffe060', 3); }
  g.restore();
}
// steam engine: boiler, smoke stack puffing, cab where the boss stands, cowcatcher; wheels turn
export function locomotive(g, x, y, t = 0, s = 1, cabInner = null) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const sp = t * 6;
  for (const [a, r] of [[-300, 60], [-140, 60], [40, 70], [220, 70]]) { g.save(); g.translate(a, -r); g.rotate(sp); oct(g, 0, 0, r, '#3a3a44', 6); oct(g, 0, 0, r * 0.7, '#c8443a', 5); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4); fill(g, -4, -r * 0.6, 8, r * 1.2, '#2a2a34'); } oct(g, 0, 0, 14, '#f0c040', 4); g.restore(); }
  T.line(g, [[-300 + Math.cos(sp) * 30, -60 + Math.sin(sp) * 30], [220 + Math.cos(sp) * 30, -70 + Math.sin(sp) * 30]], 14, '#9aa0aa');
  shaded(g, [[-420, -110], [-420, -330], [-120, -330], [-120, -110]], '#2e2a34', [[-424, -334, 310, 14, '#4a4452'], [-424, -334, 24, 230, '#1e1a22']], 6);
  T.poly(g, [[-390, -150], [-390, -310], [-150, -310], [-150, -150]]); T.ink(g, '#5a3020', 4);
  if (cabInner) { cabInner(g); shaded(g, [[-420, -110], [-420, -200], [-120, -200], [-120, -110]], '#2e2a34', [[-424, -204, 310, 12, '#4a4452']], 6); }
  T.poly(g, [[-440, -330], [-100, -330], [-100, -370], [-440, -370]]); T.ink(g, '#8a2a20', 6);
  shaded(g, [[-120, -110], [-120, -290], [320, -290], [340, -270], [340, -110]], '#3a3640', [[-124, -294, 470, 14, '#5a5462'], [-124, -150, 470, 40, '#2a2630']], 6);
  for (const a of [0, 140]) box(g, a - 10, -294, 20, 184, '#f0c040', 4);
  box(g, 200, -390, 60, 100, '#2e2a34', 6); box(g, 186, -410, 88, 26, '#2e2a34', 6);
  box(g, 60, -340, 50, 50, '#f0c040', 5);
  box(g, 300, -260, 50, 40, '#ffe8a0', 5); glow(g, 330, -240, 90, '#ffe8a0', 0.5);
  T.poly(g, [[340, -110], [420, -10], [340, -10]]); T.ink(g, '#c8443a', 6); for (const k of [360, 390]) T.line(g, [[k, -100], [k, -14]], 4, INK);
  box(g, -440, -26, 880, 20, '#4a4450', 5);
  for (let i = 0; i < 5; i++) { const k = ((t * 0.9 + i / 5) % 1); g.save(); g.globalAlpha = 0.8 * (1 - k); const r = 34 + k * 70; bev(g, 230 - k * 300 - r, -440 - k * 220 - r, r * 2, r * 1.6, r * 0.4, '#e8e0d8', 4); g.restore(); }
  g.restore();
}
export function barrelRoll(g, x, y, t = 0, s = 1) { g.save(); g.translate(x, y - 48 * s); g.rotate(t * 6); g.scale(s, s); tile(g, 'barrel', -48, -48, 1, t); g.restore(); }
export function coal(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); T.poly(g, [[-22, -10], [-8, -24], [18, -18], [24, 6], [6, 20], [-18, 14]]); T.ink(g, '#2a2a30', 4); fill(g, -8, -14, 10, 6, '#5a5a66'); glow(g, 0, 0, 30, '#ff7a2a', 0.4); g.restore(); }
export function steamBlast(g, x, y, w, t = 0) { for (let i = 0; i < 6; i++) { const k = ((t * 1.5 + i / 6) % 1), r = 30 + k * 40; g.save(); g.globalAlpha = 0.85 * (1 - k * 0.6); bev(g, x + k * w - r, y - r * 0.8 + Math.sin(i) * 20, r * 2, r * 1.6, r * 0.4, '#f4f0ec', 4); g.restore(); } }
