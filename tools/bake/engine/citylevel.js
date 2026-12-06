// World 6 «Мегаполіс» (levels 26-30): background layers, tiles, foes, props and the boss Robot-Excavator (angular clip style,
// same build as netherlevel.js). Feet at (x, y); side views face +x when facing = 1.
import { linGrad, radGrad, alpha, rr } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
// octagon: our «round» thing (wheels, bolts, lids) with straight edges only
export function oct(g, x, y, r, fillc, lw = 6, ry = r) { const k = 0.41; T.poly(g, [[x - r * k, y - ry], [x + r * k, y - ry], [x + r, y - ry * k], [x + r, y + ry * k], [x + r * k, y + ry], [x - r * k, y + ry], [x - r, y + ry * k], [x - r, y - ry * k]]); T.ink(g, fillc, lw); }
// diagonal hazard stripes inside a rect
function hazard(g, x, y, w, h, a = '#ffd23f', b = '#1c1420', step = 28) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill(g, x, y, w, h, a); g.fillStyle = b;
  for (let k = -h; k < w + h; k += step * 2) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + step, y + h); g.lineTo(x + k + step + h, y); g.lineTo(x + k + h, y); g.closePath(); g.fill(); }
  g.restore(); box(g, x, y, w, h, null, 5);
}
// a rotated bar from a to b (arm parts), with a light strip on top
function bar(g, a, b, w, col, light) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(dy, dx)); box(g, -w * 0.3, -w / 2, L + w * 0.6, w, col, 7); if (light) fill(g, -w * 0.3 + 6, -w / 2 + 6, L + w * 0.6 - 12, w * 0.18, light); g.restore();
}

// ---------- palette ----------
const C = { con: '#a9a9a3', conD: '#86867f', conL: '#cbcbc3', asp: '#45454d', aspD: '#36363d', aspL: '#5c5c66', kerb: '#c4c4bc', brick: '#b0583f', brickD: '#7e3b2b', brickL: '#c87358',
  yel: '#ffd23f', yelD: '#e0a420', steel: '#7a7e88', steelD: '#5a5e68', steelL: '#a8acb6', glass: '#8fd0f0', glassL: '#d4f2ff', moss: '#5a8a3a', slime: '#8ae04a' };

// ---------- background layers ----------
// backgrounds sit behind a light haze so platforms and foes stay the brightest, most contrasted thing on screen
export function dimBg(g, col = 'rgba(206,218,230,.38)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
export function skyCity(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#6aaee6', '#9cc8ec', '#cfe2ee', '#e6ece8']); g.fillRect(0, 0, 1920, h);
  T.sunGlow(g, 1560, 170, 260, '#fff4d0', 0.75); oct(g, 1560, 170, 70, '#fff6d8', 0);
  T.cumulus(g, 180 + (t * 12) % 60, 120, 260, 3); T.cumulus(g, 900 + (t * 8) % 60, 190, 200, 7); T.cumulus(g, 1240, 90, 170, 11);
}
// far skyline: glass towers and old blocks, flat colors (they sit behind haze)
export function farCity(g, t, base = 760) {
  const r = rnd(21);
  for (let x = -40; x < 1960;) {
    const w = 90 + r() * 130, hh = 260 + r() * 360, col = r() < 0.5 ? '#9fb4c8' : '#8ea4bc';
    fill(g, x, base - hh, w, hh + 400, col);
    for (let yy = base - hh + 20; yy < base - 20; yy += 34) for (let xx = x + 12; xx < x + w - 18; xx += 26) fill(g, xx, yy, 14, 18, r() < 0.1 ? '#f6e6a8' : '#b4c6d8');
    if (r() < 0.4) { fill(g, x + w * 0.45, base - hh - 70, 8, 70, col); fill(g, x + w * 0.45 - 3, base - hh - 76, 14, 8, '#e05a4a'); }
    if (r() < 0.3) { fill(g, x + 14, base - hh - 46, 40, 46, '#7a8ea4'); fill(g, x + 10, base - hh - 52, 48, 8, '#6a7e94'); }
    x += w + 6;
  }
  g.fillStyle = 'rgba(220,230,236,.35)'; g.fillRect(0, base - 260, 1920, 260);
}
// near layer: brick and stone blocks with cornices, framed windows, shopfronts with awnings, fire escapes,
// the overpass with graffiti pillars, wordless billboards and street lamps
const BLD = [
  { x: -30, w: 360, hh: 430, c: C.brick, l: C.brickL, d: C.brickD, aw: ['#e8403a', '#f4f4ec'], icon: 'bread' },
  { x: 340, w: 300, hh: 350, c: '#8a7a6a', l: '#b0a090', d: '#6a5c50', aw: ['#3a8ae8', '#f4f4ec'], icon: 'cup' },
  { x: 650, w: 380, hh: 480, c: C.brick, l: C.brickL, d: C.brickD, aw: ['#4ab04a', '#f4f4ec'], icon: 'flower' },
  { x: 1040, w: 320, hh: 390, c: '#a39684', l: '#c4b8a6', d: '#7e7262', aw: ['#ffd23f', '#e8902a'], icon: 'cake' },
  { x: 1370, w: 330, hh: 450, c: C.brick, l: C.brickL, d: C.brickD, aw: ['#9a6ac8', '#f4f4ec'], icon: 'cup' },
  { x: 1710, w: 260, hh: 370, c: '#8a7a6a', l: '#b0a090', d: '#6a5c50', aw: ['#e8403a', '#ffd23f'], icon: 'bread' }];
function shopIcon(g, kind, cx, cy) {
  if (kind === 'bread') { shaded(g, bevPts(cx - 26, cy - 12, 52, 26, 10), '#d8a050', [[cx - 30, cy - 16, 60, 8, '#f0c880']], 4); for (const k of [-12, 0, 12]) fill(g, cx + k - 2, cy - 8, 4, 12, '#a86a30'); }
  else if (kind === 'cup') { box(g, cx - 16, cy - 14, 32, 30, '#f4f4ec', 4); box(g, cx + 16, cy - 8, 10, 16, null, 4); fill(g, cx - 12, cy - 10, 24, 6, '#8a5a3a'); for (const k of [-6, 6]) fill(g, cx + k - 2, cy - 30 - (k > 0 ? 4 : 0), 4, 12, '#ffffff'); }
  else if (kind === 'flower') { box(g, cx - 3, cy - 4, 6, 22, '#4ab04a', 0); for (const [a, b] of [[-10, -14], [10, -14], [0, -24], [0, -4]]) box(g, cx + a - 8, cy + b - 8, 16, 16, '#ff6aa8', 3); box(g, cx - 6, cy - 20, 12, 12, '#ffd23f', 3); }
  else { box(g, cx - 22, cy - 4, 44, 22, '#ff9ac8', 4); box(g, cx - 18, cy - 18, 36, 14, '#f4f4ec', 4); box(g, cx - 3, cy - 30, 6, 12, '#ffd23f', 2); }
}
function building(g, b, groundY, r) {
  const top = groundY - b.hh, { x, w } = b;
  shaded(g, [[x, top], [x + w, top], [x + w, groundY + 10], [x, groundY + 10]], b.c, [[x, top, 22, b.hh + 10, b.d], [x, top + 14, w, 10, 'rgba(0,0,0,.15)']], 6);
  for (let k = 0; k < 14; k++) fill(g, x + 30 + r() * (w - 70), top + 30 + r() * (b.hh - 160), 22, 10, b.d);
  shaded(g, [[x - 10, top - 22], [x + w + 10, top - 22], [x + w + 10, top], [x - 10, top]], b.l, [[x - 10, top - 22, w + 20, 6, '#ffffff33'], [x - 10, top - 6, w + 20, 6, b.d]], 6);
  if (r() < 0.6) { const tx = x + w - 110; for (const k of [10, 54]) box(g, tx + k, top - 60, 8, 40, '#5a5e68', 3); shaded(g, bevPts(tx, top - 120, 72, 64, 10), '#a86a3a', [[tx, top - 120, 72, 8, '#c88a5a'], [tx, top - 96, 72, 4, '#6a4220'], [tx, top - 74, 72, 4, '#6a4220']], 5); }
  for (let yy = top + 34; yy < groundY - 190; yy += 80) for (let xx = x + 30; xx < x + w - 60; xx += 72) {
    box(g, xx - 5, yy - 5, 50, 62, '#e8e2d4', 4);
    const lit = r() < 0.2; box(g, xx, yy, 40, 52, lit ? '#ffe08a' : '#a8cfe4', 3); fill(g, xx, yy + 24, 40, 4, '#e8e2d4'); fill(g, xx + 19, yy, 3, 52, '#e8e2d4');
    if (!lit) { T.poly(g, [[xx + 6, yy + 20], [xx + 16, yy + 4], [xx + 22, yy + 4], [xx + 12, yy + 20]]); T.ink(g, '#d4f2ff', 0); }
    const cur = r(); if (cur < 0.25) fill(g, xx + 2, yy + 2, 14, 20, ['#e8604a', '#4a8ac0', '#ffd23f'][Math.floor(cur * 12) % 3]);
    box(g, xx - 8, yy + 54, 56, 10, b.d, 4);
    if (r() < 0.2) { box(g, xx - 4, yy + 40, 48, 14, '#6a8a3a', 3); for (const k of [4, 18, 32]) box(g, xx + k - 2, yy + 32, 10, 10, r() < 0.5 ? '#ff6aa8' : '#ffd23f', 2); }
  }
  // shopfront: awning, window with goods, door, a sign with a picture instead of words
  const sy = groundY - 150; fill(g, x + 4, sy, w - 8, 150, b.d);
  box(g, x + 20, sy + 40, w * 0.55, 100, C.glass, 5); T.poly(g, [[x + 40, sy + 136], [x + 70, sy + 44], [x + 90, sy + 44], [x + 60, sy + 136]]); T.ink(g, C.glassL, 0);
  for (let k = 0; k < 3; k++) box(g, x + 36 + k * 44, sy + 104, 34, 30, ['#ffd23f', '#e8604a', '#8ae04a'][k], 3);
  const dx = x + w * 0.55 + 40; box(g, dx, sy + 40, 60, 110, '#5a3a2a', 5); box(g, dx + 8, sy + 50, 44, 40, C.glass, 3); fill(g, dx + 46, sy + 100, 8, 8, '#ffd23f');
  const aw = []; const n = Math.floor((w - 20) / 40);
  for (let k = 0; k < n; k++) { const ax = x + 10 + k * 40; T.poly(g, [[ax, sy - 10], [ax + 40, sy - 10], [ax + 46, sy + 30], [ax + 6, sy + 30]]); T.ink(g, b.aw[k % 2], 4); aw.push(ax); }
  box(g, x + 10, sy - 18, n * 40, 10, b.aw[0], 4);
  box(g, x + w / 2 - 44, sy - 70, 88, 48, '#f4efe2', 5); shopIcon(g, b.icon, x + w / 2, sy - 46);
  const fx = x + w * 0.55; for (let yy = top + 110; yy < groundY - 220; yy += 152) { box(g, fx - 10, yy, 120, 12, '#3a3a44', 4); for (let k = 0; k < 120; k += 20) fill(g, fx - 8 + k, yy - 36, 4, 36, '#3a3a44'); fill(g, fx - 10, yy - 38, 120, 5, '#3a3a44'); T.line(g, [[fx + 6, yy + 12], [fx + 40, yy + 150]], 4, '#3a3a44'); }
  box(g, x + 40, top + 120, 50, 34, '#d8d8d0', 4); fill(g, x + 48, top + 128, 34, 4, '#8a8a84'); fill(g, x + 48, top + 138, 34, 4, '#8a8a84');
}
function billboard(g, bx, by, kind) {
  box(g, bx + 100, by + 130, 16, 100, '#5a5e68', 4); T.line(g, [[bx + 108, by + 180], [bx + 40, by + 130]], 4, '#5a5e68');
  shaded(g, [[bx, by], [bx + 240, by], [bx + 240, by + 130], [bx, by + 130]], '#f4efe2', [[bx, by + 118, 240, 12, '#c8c2b4']], 6);
  if (kind === 'ice') {
    box(g, bx + 10, by + 10, 220, 110, '#ff9ac8', 0); for (let k = 0; k < 6; k++) fill(g, bx + 18 + k * 36, by + 16, 14, 14, '#ffc8e0');
    T.poly(g, [[bx + 90, by + 70], [bx + 150, by + 70], [bx + 120, by + 118]]); T.ink(g, '#d8a050', 5); for (const k of [100, 120, 140]) T.line(g, [[bx + k - 6, by + 74], [bx + k + 6, by + 92]], 3, '#a86a30');
    box(g, bx + 86, by + 34, 34, 36, '#fff4e0', 4); box(g, bx + 120, by + 34, 34, 36, '#8ae0c0', 4); box(g, bx + 102, by + 4, 34, 32, '#ff6a8a', 4); box(g, bx + 114, by - 6, 10, 10, '#e8403a', 3);
  } else {
    box(g, bx + 10, by + 10, 220, 110, '#4ab0e8', 0); for (let k = 0; k < 5; k++) fill(g, bx + 20 + k * 44, by + 100, 24, 10, '#8ad0ff');
    T.poly(g, [[bx + 70, by + 26], [bx + 170, by + 26], [bx + 120, by + 112]]); T.ink(g, '#ffd23f', 5); box(g, bx + 66, by + 18, 108, 16, '#d8a050', 5);
    for (const [a, b] of [[100, 44], [134, 46], [118, 70]]) box(g, bx + a - 9, by + b - 9, 18, 18, '#e8403a', 3); box(g, bx + 110, by + 86, 10, 10, '#4ab04a', 2);
  }
}
export function midCity(g, t, groundY) {
  const r = rnd(33);
  for (const b of BLD) building(g, b, groundY, r);
  const dy = groundY - 330;
  shaded(g, [[-20, dy], [1940, dy], [1940, dy + 70], [-20, dy + 70]], C.con, [[-20, dy + 6, 1960, 12, C.conL], [-20, dy + 50, 1960, 20, C.conD]], 6);
  for (let x = 40; x < 1920; x += 192) fill(g, x, dy + 18, 4, 32, C.conD);
  for (let x = 0; x < 1920; x += 36) fill(g, x, dy - 40, 7, 40, '#5a5e68'); fill(g, -20, dy - 46, 1960, 9, '#5a5e68');
  billboard(g, 260, dy - 270, 'ice'); billboard(g, 1240, dy - 270, 'pizza');
  for (const px of [160, 760, 1360]) {
    shaded(g, [[px, dy + 70], [px + 110, dy + 70], [px + 110, groundY], [px, groundY]], C.con, [[px, dy + 70, 20, 400, C.conL], [px + 84, dy + 70, 26, 400, C.conD], [px, dy + 70, 110, 14, C.conD]], 6);
    const gy = groundY - 150; box(g, px + 14, gy, 34, 60, '#ff5aa8', 4); box(g, px + 44, gy + 16, 34, 44, '#4ad8ff', 4); box(g, px + 30, gy - 34, 40, 30, '#ffd23f', 4); fill(g, px + 22, gy + 12, 10, 10, INK);
  }
  for (const lx of [520, 1120, 1700]) {
    shaded(g, bevPts(lx - 12, groundY - 24, 40, 24, 6), '#3a3a44', [], 4);
    box(g, lx, groundY - 300, 16, 280, '#3a3a44', 4); fill(g, lx + 3, groundY - 296, 4, 270, '#5a5e68');
    box(g, lx - 70, groundY - 310, 86, 16, '#3a3a44', 4); shaded(g, [[lx - 72, groundY - 296], [lx - 18, groundY - 296], [lx - 26, groundY - 280], [lx - 64, groundY - 280]], '#fff0b0', [], 3); glow(g, lx - 43, groundY - 270, 90, '#fff0b0', 0.25);
  }
  dimBg(g);
}

export function groundStrip(g, groundY, kind = 'kerbTop', x0 = -10, x1 = 1930) {
  const under = kind === 'road' ? 'asphalt' : kind === 'kerbTop' ? 'asphalt' : kind;
  for (let x = x0; x < x1; x += 96) tile(g, kind, x, groundY, 1);
  for (let x = x0; x < x1; x += 96) for (let y = groundY + 96; y < 1080; y += 96) tile(g, under, x, y, 1);
  T.line(g, [[x0, groundY], [x1, groundY]], 6, INK);
}
export function sewerCavern(g, t, h = 1080, shafts = [], channel = true) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#18221e', '#1e2c26', '#142019']); g.fillRect(0, 0, 1920, h);
  for (let y = 0; y < h; y += 48) for (let x = (y / 48) % 2 ? -48 : 0; x < 1920; x += 96) { fill(g, x + 3, y + 3, 90, 42, '#24342c'); fill(g, x + 3, y + 3, 90, 6, '#2c3e34'); }
  // brick arches with dark tunnels
  for (const ax of [120, 760, 1400]) { fill(g, ax, 330, 400, 760, '#0a100d'); for (let k = 0; k < 9; k++) box(g, ax - 30 + k * 51, 290 - Math.round(Math.sin(k / 8 * Math.PI) * 90), 46, 40, '#3a4a40', 5); box(g, ax - 40, 330, 40, 760, '#33443a', 6); box(g, ax + 400, 330, 40, 760, '#33443a', 6); }
  // pipes along the wall, a valve, slime drips that glow
  for (const [py, col] of [[170, '#6a7a72'], [240, '#7a5a40']]) { box(g, -10, py, 1940, 40, col, 6); fill(g, -10, py + 6, 1940, 8, 'rgba(255,255,255,.18)'); for (let x = 60; x < 1920; x += 280) box(g, x, py - 8, 26, 56, '#3a4640', 5); }
  oct(g, 980, 190, 30, '#c8403a', 5); fill(g, 974, 160, 12, 60, '#8a2a24');
  const r = rnd(41); for (let i = 0; i < 16; i++) { const x = r() * 1920, len = 30 + r() * 70, y0 = 280, drop = (t * 120 + i * 37) % 300; fill(g, x, y0, 12, len, C.slime); glow(g, x + 6, y0 + len, 40, C.slime, 0.3); fill(g, x + 2, y0 + len + drop, 8, 10, C.slime); }
  // eyes in the dark tunnels
  for (const [ex, ey] of [[300, 600], [960, 520], [1620, 640]]) { fill(g, ex, ey, 14, 10, '#ff5a4a'); fill(g, ex + 30, ey, 14, 10, '#ff5a4a'); glow(g, ex + 22, ey + 5, 40, '#ff5a4a', 0.35); }
  // sewage channel behind the walkway: slow green flow with floating junk
  const cy = h - 230; if (channel) { shaded(g, [[-10, cy], [1930, cy], [1930, cy + 60], [-10, cy + 60]], '#3e7e24', [[-10, cy, 1940, 10, '#6aae3a']], 5);
  for (let i = 0; i < 14; i++) { const fx = (i * 151 + t * 50) % 2000 - 40; fill(g, fx, cy + 20 + (i % 3) * 12, 40, 6, '#5a9e2e'); }
  // junk floating by, built from the approved props at small scale: a cone on its side, a parcel, a small sludge
  const bob = k => Math.sin(t * 3 + k) * 3;
  { const fx = (300 + t * 50) % 2000 - 40; g.save(); g.translate(fx, cy + 30 + bob(0)); g.rotate(1.35); cone(g, { x: 0, y: 0, s: 0.32 }); g.restore(); }
  { const fx = (1100 + t * 50) % 2000 - 40; g.save(); g.translate(fx, cy + 16 + bob(1)); g.rotate(0.12); parcel(g, -26, -22, 52, 36); g.restore(); }
  { const fx = (1700 + t * 50) % 2000 - 40; sludge(g, { x: fx, y: cy + 34 + bob(2), s: 0.2, t }); }
  fill(g, -10, cy + 34, 1940, 26, '#3e7e24'); fill(g, -10, cy + 34, 1940, 4, '#6aae3a'); }
  for (const sx of shafts) { for (const k of [-36, 26]) box(g, sx + k, 30, 10, 360, '#7a7e88', 4); for (let y = 60; y < 390; y += 56) box(g, sx - 36, y, 72, 8, '#9aa0aa', 3); }
  dimBg(g, 'rgba(20,30,26,.35)');
  // light shafts from open manholes above: a cone of daylight, dust, and the ladder up
  for (const sx of shafts) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; T.poly(g, [[sx - 50, 0], [sx + 50, 0], [sx + 140, h - 140], [sx - 140, h - 140]]); g.fillStyle = linGrad(g, 0, 0, 0, h, ['#fff6c8', 'rgba(255,246,200,0)']); g.fill(); g.restore();
    box(g, sx - 60, -10, 120, 40, '#2a2e34', 6); fill(g, sx - 50, 0, 100, 20, '#fff6c8');
    for (let i = 0; i < 8; i++) { const f = (t * 0.3 + i / 8) % 1; fill(g, sx - 80 + ((i * 37) % 160), f * (h - 200), 5, 5, 'rgba(255,250,220,.8)'); }
  }
}
export function siteSky(g, t, groundY = 760, plain = 0) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#4a90d8', '#7cb6e6', '#b6d8f0', '#e2eef4']); g.fillRect(0, 0, 1920, 1080);
  T.cumulus(g, 140, 300, 220, 5); T.cumulus(g, 1500, 240, 260, 9); T.cumulus(g, 760, 420, 160, 13);
  farCity(g, t, 1080 + 120);
  if (plain) { dimBg(g); return; }
  // unfinished buildings: concrete floors on columns, blue safety nets, one finished floor with windows
  for (const [fx, fw, fl] of [[60, 420, 5], [1420, 460, 4]]) {
    const fh = 120, top = groundY - fl * fh;
    for (let k = 0; k <= 3; k++) shaded(g, [[fx + k * (fw / 3) - 12, top], [fx + k * (fw / 3) + 12, top], [fx + k * (fw / 3) + 12, groundY], [fx + k * (fw / 3) - 12, groundY]], C.con, [[fx + k * (fw / 3) - 12, top, 6, groundY - top, C.conL]], 5);
    for (let f = 0; f <= fl; f++) shaded(g, [[fx - 20, top + f * fh - 18], [fx + fw + 20, top + f * fh - 18], [fx + fw + 20, top + f * fh], [fx - 20, top + f * fh]], C.con, [[fx - 20, top + f * fh - 18, fw + 40, 5, C.conL], [fx - 20, top + f * fh - 5, fw + 40, 5, C.conD]], 5);
    for (let k = 0; k < 3; k++) { g.save(); g.globalAlpha = 0.35; fill(g, fx + k * (fw / 3) + 12, top + fh, fw / 3 - 24, fh * 2 - 18, '#3a8ae8'); g.restore(); for (let y = top + fh; y < top + fh * 3 - 18; y += 20) fill(g, fx + k * (fw / 3) + 12, y, fw / 3 - 24, 2, 'rgba(58,138,232,.6)'); }
    for (let k = 0; k < 4; k++) box(g, fx + 20 + k * (fw / 4), groundY - fh + 20, fw / 4 - 40, 60, C.glass, 4);
    box(g, fx + fw - 50, top - 120, 10, 102, '#5a5e68', 3); box(g, fx + fw - 80, top - 130, 70, 14, '#e8403a', 4);
  }
  // tower crane: lattice mast with X-bracing, jib truss, cabin, counterweight blocks
  const cx = 980, mt = 120;
  shaded(g, [[cx, mt], [cx + 64, mt], [cx + 64, groundY], [cx, groundY]], C.yel, [[cx, mt, 12, groundY - mt, '#fff0a0'], [cx + 50, mt, 14, groundY - mt, C.yelD]], 6);
  g.save(); T.poly(g, [[cx, mt], [cx + 64, mt], [cx + 64, groundY], [cx, groundY]]); g.clip(); for (let y = mt; y < groundY; y += 64) { T.line(g, [[cx, y], [cx + 64, y + 64]], 6, C.yelD); T.line(g, [[cx + 64, y], [cx, y + 64]], 6, C.yelD); fill(g, cx, y, 64, 6, C.yelD); } g.restore();
  const jy = 100; shaded(g, [[cx - 620, jy], [cx + 500, jy], [cx + 500, jy + 40], [cx - 620, jy + 40]], C.yel, [[cx - 620, jy, 1120, 8, '#fff0a0']], 6);
  for (let x = cx - 610; x < cx + 490; x += 50) { T.line(g, [[x, jy + 36], [x + 25, jy + 4]], 5, C.yelD); T.line(g, [[x + 25, jy + 4], [x + 50, jy + 36]], 5, C.yelD); }
  box(g, cx + 12, 30, 40, 72, C.yel, 5); T.line(g, [[cx + 32, 32], [cx + 480, 102]], 5, INK); T.line(g, [[cx + 32, 32], [cx - 600, 102]], 5, INK);
  for (let k = 0; k < 3; k++) shaded(g, bevPts(cx - 610 + k * 54, jy + 40, 50, 80, 6), '#7a7e88', [[cx - 610 + k * 54, jy + 40, 50, 8, '#9a9ea8']], 5);
  shaded(g, bevPts(cx + 66, 140, 100, 84, 10), '#e8e4da', [[cx + 66, 140, 100, 10, '#ffffff']], 6); box(g, cx + 80, 154, 72, 40, C.glass, 4); T.poly(g, [[cx + 90, 192], [cx + 104, 156], [cx + 114, 156], [cx + 100, 192]]); T.ink(g, C.glassL, 0);
  hazard(g, cx - 20, groundY - 40, 104, 40);
  // materials: a brick pallet, a pipe stack, a cement mixer, a fence with hazard stripes
  const gy = groundY;
  shaded(g, [[260, gy - 20], [400, gy - 20], [400, gy], [260, gy]], '#a86a3a', [[260, gy - 20, 140, 5, '#c88a5a']], 5);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) box(g, 266 + c * 33 + (r % 2) * 8, gy - 44 - r * 24, 30, 22, C.brick, 3);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) { oct(g, 640 + c * 52 + r * 26, gy - 24 - r * 44, 22, '#7a7e88', 5); oct(g, 640 + c * 52 + r * 26, gy - 24 - r * 44, 10, '#2a2e34', 0); }
  shaded(g, bevPts(1180, gy - 110, 120, 80, 18), '#ff8a2a', [[1180, gy - 110, 120, 10, '#ffc080'], [1270, gy - 110, 30, 80, '#c8601a']], 6); box(g, 1200, gy - 30, 80, 30, '#5a5e68', 5); for (const k of [1210, 1270]) oct(g, k, gy - 4, 14, '#2a2a30', 4);
  for (let x = 1660; x < 1920; x += 90) { box(g, x, gy - 110, 10, 110, '#5a5e68', 3); } box(g, 1660, gy - 100, 260, 30, '#ffffff', 4); hazard(g, 1660, gy - 100, 260, 30, '#e8403a', '#ffffff', 30);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const asphalt = () => { box(g, 0, 0, S, S, C.asp, lw); for (const [a, b, w, h] of [[10, 20, 10, 10], [50, 34, 8, 8], [26, 62, 12, 8], [70, 74, 10, 10], [80, 14, 6, 6]]) fill(g, a, b, w, h, C.aspL); for (const [a, b] of [[38, 46], [62, 22], [14, 84]]) fill(g, a, b, 8, 8, C.aspD); };
  if (kind === 'kerbTop') { asphalt(); box(g, 0, 0, S, 22, C.kerb, lw); fill(g, 3, 3, S - 6, 6, '#e4e4dc'); fill(g, 46, 3, 5, 17, '#8a8a84'); fill(g, 0, 22, S, 6, C.aspD); }
  else if (kind === 'asphalt') asphalt();
  else if (kind === 'road') { asphalt(); fill(g, 0, 0, S, 8, C.aspL); box(g, 14, 30, 56, 12, C.yel, 4); }
  else if (kind === 'concrete') { box(g, 0, 0, S, S, C.con, lw); fill(g, 3, 3, S - 6, 10, C.conL); fill(g, 3, 46, S - 6, 4, C.conD); for (const [a, b] of [[16, 24], [64, 66], [40, 80]]) fill(g, a, b, 8, 8, C.conD); T.line(g, [[60, 14], [70, 30], [64, 44]], 4, C.conD); }
  else if (kind === 'brick') { box(g, 0, 0, S, S, C.brickD, lw); g.save(); g.beginPath(); g.rect(3, 3, S - 6, S - 6); g.clip(); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const off = r % 2 ? 16 : 0; fill(g, c * 34 + off - 10 + 4, r * 24 + 4, 28, 16, r % 2 ? C.brick : '#b86248'); fill(g, c * 34 + off - 10 + 4, r * 24 + 4, 28, 4, C.brickL); } g.restore(); }
  else if (kind === 'sewer') { box(g, 0, 0, S, S, '#24342c', lw); g.save(); g.beginPath(); g.rect(3, 3, S - 6, S - 6); g.clip(); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const off = r % 2 ? 16 : 0; fill(g, c * 34 + off - 10 + 4, r * 24 + 4, 28, 16, '#3a4c42'); } g.restore(); fill(g, 3, 3, S - 6, 12, C.moss); for (const k of [12, 44, 72]) fill(g, k, 15, 10, 14, C.moss); }
  else if (kind === 'grate') { box(g, 0, 0, S, S, C.steel, lw); fill(g, 3, 3, S - 6, 8, C.steelL); for (let k = 12; k < S - 10; k += 18) box(g, k, 18, 10, 64, '#1e2228', 3); }
  else if (kind === 'beam') { box(g, 0, 0, S, S * 0.5, '#e8902a', lw); fill(g, 3, 3, S - 6, 8, '#ffb85a'); fill(g, 3, S * 0.5 - 11, S - 6, 8, '#b8661a'); for (const k of [14, 48, 82]) { fill(g, k - 4, 15, 8, 8, '#8a4a14'); } T.line(g, [[8, 26], [48, 40], [88, 26]], 5, '#b8661a'); }
  else if (kind === 'deck') { box(g, 0, 0, S, 28, C.asp, lw); fill(g, 3, 3, S - 6, 6, C.aspL); fill(g, 40, 10, 16, 6, '#ffd23f'); shaded(g, [[0, 28], [S, 28], [S, S], [0, S]], '#3a6ea8', [[0, 28, S, 10, '#5a90c8'], [0, S - 16, S, 16, '#2a4e7a']], lw); for (const k of [10, 40, 70]) { fill(g, k, 50, 10, 10, '#5a90c8'); fill(g, k, 66, 10, 10, '#2a4e7a'); } }
  else if (kind === 'cobble') { box(g, 0, 0, S, S, '#6a665e', lw); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const off = r % 2 ? 16 : 0, bx = c * 34 + off - 10 + 4, by = r * 24 + 4; box(g, bx, by, 28, 18, '#8a8478', 3); fill(g, bx + 3, by + 3, 22, 4, '#a8a294'); } fill(g, 3, 3, S - 6, 8, '#9a9488'); }
  else if (kind === 'stripe') { box(g, 0, S * 0.3, S, S * 0.4, '#ffffff', lw); g.save(); g.beginPath(); g.rect(0, S * 0.3, S, S * 0.4); g.clip(); g.fillStyle = '#e8403a'; for (let k = -40; k < S; k += 40) { g.beginPath(); g.moveTo(k, S * 0.7); g.lineTo(k + 20, S * 0.7); g.lineTo(k + 40, S * 0.3); g.lineTo(k + 20, S * 0.3); g.closePath(); g.fill(); } g.restore(); box(g, 0, S * 0.3, S, S * 0.4, null, lw); }
  g.restore();
}

// ---------- foes ----------
const RAT = { fur: '#7c706c', furD: '#5e5450', furL: '#9c908a', belly: '#c4b8b0', pink: '#f2a0a8', pinkD: '#d27a86', eye: '#ffd23f' };
const BIGRAT = { ...RAT, fur: '#5e5450', furD: '#463e3a', furL: '#7a706a', eye: '#ff5a4a' };
// rat side: long body, block head with a pointed snout, segmented tail; o.big = sewer boss-rat (scar, torn ear, red eyes)
export function ratSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, walk = 1 } = o, B = !!o.big, P = B ? BIGRAT : RAT, ph = walk ? t * 14 : 0, k1 = Math.sin(ph) * 10, k2 = Math.sin(ph + Math.PI) * 10, bob = walk ? Math.abs(Math.sin(ph)) * 4 : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (!o.swim) { g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-150, -6, 330, 12); }
  // tail: blocks going back and up
  [[-150, -66, 30, 22], [-182, -84, 26, 20], [-208, -106, 22, 18], [-226, -132, 18, 18], [-236, -158, 14, 18]].forEach(([a, b, w, h], i) => box(g, a, b + Math.sin(ph + i) * 3, w, h, P.pink, 5));
  // back legs
  box(g, -110 + k1, -56, 34, 52, P.furD); box(g, -116 + k1, -14, 48, 14, P.pink, 5);
  box(g, 40 + k2, -56, 30, 52, P.furD); box(g, 36 + k2, -14, 44, 14, P.pink, 5);
  g.save(); g.translate(0, -bob);
  // body
  const BODY = [[-150, -50], [-158, -104], [-128, -150], [30, -160], [76, -128], [76, -50]];
  T.poly(g, BODY); T.ink(g, P.fur, 6); g.save(); T.poly(g, BODY); g.clip(); fill(g, -160, -160, 240, 22, P.furL); fill(g, -160, -78, 240, 30, P.belly); fill(g, -160, -160, 30, 120, P.furD); g.restore(); T.poly(g, BODY); T.ink(g, null, 6);
  for (const [a, b] of [[-90, -120], [-40, -110], [10, -124]]) fill(g, a, b, 26, 8, P.furD);
  // head + snout
  T.poly(g, [[50, -72], [50, -170], [130, -180], [176, -142], [176, -72]]); T.ink(g, P.fur, 6); fill(g, 56, -166, 70, 10, P.furL);
  T.poly(g, [[168, -142], [216, -132], [234, -112], [226, -84], [168, -80]]); T.ink(g, P.furL, 6); box(g, 224, -128, 24, 22, '#ff7a9a', 5);
  box(g, 168, -82, 16, 22, '#fff8e8', 4); box(g, 186, -82, 16, 22, '#fff8e8', 4);
  for (const dy of [-112, -98]) T.line(g, [[230, dy], [282, dy - 8]], 4, INK);
  // ear
  box(g, 66, -226, 56, 56, P.fur); box(g, 78, -214, 32, 34, P.pink, 4); if (B) { fill(g, 104, -226, 18, 18, 'rgba(0,0,0,0)'); g.clearRect && 0; box(g, 100, -228, 22, 22, '#2a2226', 0); }
  // eye + brow
  box(g, 122, -156, 34, 30, '#ffffff', 4); fill(g, 134, -150, 16, 20, P.eye); fill(g, 140, -146, 8, 10, INK); fill(g, 112, -170, 52, 10, INK);
  if (B) { T.line(g, [[94, -160], [116, -118]], 6, P.pinkD); for (const [a, b] of [[98, -150], [108, -132]]) fill(g, a, b, 14, 5, P.pinkD); }
  // front paw reaching forward
  box(g, 120 + k1, -62, 32, 58, P.furD); box(g, 116 + k1, -14, 48, 14, P.pink, 5);
  g.restore();
  g.restore();
}
export function ratFront(g, o) {
  const { x, y, s = 1 } = o, B = !!o.big, P = B ? BIGRAT : RAT;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-110, -6, 220, 12);
  // tail curls out on the right
  [[90, -50, 28, 22], [116, -70, 24, 20], [134, -96, 20, 20], [140, -124, 16, 20]].forEach(([a, b, w, h]) => box(g, a, b, w, h, P.pink, 5));
  box(g, -90, -120, 180, 116, P.fur); fill(g, -84, -114, 168, 12, P.furL); fill(g, -50, -100, 100, 90, P.belly);
  for (const sx of [-1, 1]) { box(g, sx * 56 - 22, -40, 44, 40, P.furD); box(g, sx * 56 - 28, -14, 56, 14, P.pink, 5); }
  // head
  const hy = -110; box(g, -80, hy - 120, 160, 120, P.fur); fill(g, -74, hy - 114, 148, 12, P.furL);
  for (const sx of [-1, 1]) { box(g, sx * 74 - 34, hy - 168, 68, 66, P.fur); box(g, sx * 74 - 20, hy - 154, 40, 40, P.pink, 4); }
  if (B) box(g, 72, hy - 170, 30, 26, '#2a2226', 0);
  for (const ex of [-56, 22]) { box(g, ex, hy - 96, 34, 30, '#ffffff', 4); fill(g, ex + 10, hy - 90, 16, 20, P.eye); fill(g, ex + 14, hy - 86, 8, 10, INK); }
  fill(g, -62, hy - 110, 44, 9, INK); fill(g, 18, hy - 110, 44, 9, INK);
  box(g, -36, hy - 58, 72, 52, P.furL); box(g, -14, hy - 60, 28, 22, '#ff7a9a', 5);
  box(g, -18, hy - 8, 16, 22, '#fff8e8', 4); box(g, 2, hy - 8, 16, 22, '#fff8e8', 4);
  for (const sx of [-1, 1]) for (const dy of [-40, -28]) T.line(g, [[sx * 36, hy + dy], [sx * 96, hy + dy - 8]], 4, INK);
  if (B) T.line(g, [[-70, hy - 80], [-40, hy - 40]], 6, P.pinkD);
  g.restore();
}
// sewer sludge v2: a lumpy heap of green goo with sewer junk stuck inside (bottle cap, bolt), uneven block eyes and drips.
// Kept far from a plain jelly cube on purpose. side = leaning forward on the move; squash = landing / splitting.
const SL = { body: '#7ad04a', dark: '#4e9a2e', light: '#b8f88a', core: '#3e7e24', mouth: '#1e3a14' };
const SL_FRONT = [[-136, 0], [-142, -14], [-142, -84], [-112, -90], [-112, -162], [-64, -170], [-64, -214], [-20, -222], [-16, -246], [16, -246], [20, -222], [64, -214], [64, -170], [112, -162], [112, -90], [142, -84], [142, -14], [136, 0]];
const SL_SIDE = [[-200, 0], [-204, -12], [-200, -40], [-140, -46], [-136, -96], [-90, -102], [-86, -166], [-30, -172], [-24, -220], [20, -228], [24, -246], [56, -246], [60, -226], [100, -218], [104, -166], [136, -160], [140, -90], [150, -84], [150, -12], [146, 0]];
function slimeJunk(g, cx, cy) {
  oct(g, cx - 40, cy, 18, '#e8403a', 4); oct(g, cx - 40, cy, 7, '#ff9a8a', 0);
  T.poly(g, [[cx + 22, cy - 26], [cx + 44, cy - 26], [cx + 54, cy - 8], [cx + 44, cy + 10], [cx + 22, cy + 10], [cx + 12, cy - 8]]); T.ink(g, '#a8acb6', 4); fill(g, cx + 28, cy - 14, 10, 10, '#5a5e68');
}
function slimeDrips(g, xs, t) { xs.forEach(([a, h], i) => { const k = h + Math.round(Math.sin(t * 3 + i) * 6); T.poly(g, [[a, -10], [a + 22, -10], [a + 22, k - 8], [a + 14, k], [a + 8, k], [a, k - 8]]); T.ink(g, SL.body, 4); }); }
export function sludge(g, o) {
  const { x, y, s = 1, t = 0, side = 0, squash = 0, facing = 1 } = o, wob = Math.sin(t * 4) * 0.04, sq = 1 - squash * 0.25 + wob;
  g.save(); g.translate(x, y); g.scale(s * facing * (1 + squash * 0.2 - wob), s * sq);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(side ? -200 : -150, -6, side ? 360 : 300, 12);
  glow(g, 0, -110, 180, C.slime, 0.22);
  if (side) { T.poly(g, [[-300, -4], [-280, -14], [-180, -16], [-170, -4]]); T.ink(g, SL.dark, 4); }
  const P = side ? SL_SIDE : SL_FRONT;
  const tiers = side ? [-46, -102, -172, -228] : [-90, -170, -222, -246];
  shaded(g, P, SL.body, [...tiers.map(ty => [-220, ty - 4, 440, 16, SL.light]), [-220, -260, 30, 260, SL.light], [-220, -34, 440, 34, SL.dark], [side ? 116 : 96, -260, 60, 260, SL.dark]]);
  // junk seen through the goo: drawn, then a goo veil on top
  T.poly(g, bevPts(side ? -80 : -70, -72, 140, 58, 16)); T.ink(g, SL.core, 0);
  slimeJunk(g, side ? -20 : -6, -44);
  g.save(); g.globalAlpha = 0.35; T.poly(g, bevPts(side ? -84 : -74, -76, 148, 66, 16)); T.ink(g, SL.body, 0); g.restore();
  // glossy streak and bubbles
  fill(g, -96, -150, 14, 26, '#e8ffd0'); fill(g, -96, -116, 14, 8, '#e8ffd0');
  for (const [bx, by, bs] of [[70, -60, 12], [-110, -40, 10], [30, -170, 8]]) { box(g, bx, by - ((t * 30 + bx) % 20), bs, bs, SL.light, 3); }
  if (side) {
    box(g, 40, -206, 56, 50, '#ffffff', 5); fill(g, 66, -196, 22, 28, INK); fill(g, 70, -192, 7, 7, '#ffffff');
    box(g, 84, -134, 52, 30, SL.mouth, 5); fill(g, 104, -116, 22, 8, '#ff7a9a');
    slimeDrips(g, [[-130, 18], [-60, 30], [40, 22], [110, 16]], t);
  } else {
    box(g, -84, -186, 64, 58, '#ffffff', 5); fill(g, -64, -174, 26, 32, INK); fill(g, -60, -170, 8, 8, '#ffffff');
    box(g, 30, -168, 44, 40, '#ffffff', 5); fill(g, 44, -158, 18, 22, INK); fill(g, 47, -155, 6, 6, '#ffffff');
    box(g, -44, -112, 92, 42, SL.mouth, 5); fill(g, -10, -84, 30, 12, '#ff7a9a');
    T.poly(g, [[22, -112], [36, -112], [36, -84], [29, -78], [22, -84]]); T.ink(g, SL.body, 3);
    slimeDrips(g, [[-120, 22], [-60, 34], [10, 18], [70, 30], [112, 16]], t);
  }
  T.sparkles(g, t, [[-60, -200, 10], [90, -140, 8]], '#e8ffd0');
  g.restore();
}
// the stain a sludge leaves: slippery for heroes, bubbles pop on it
export function sludgePuddle(g, o) {
  const { x, y, s = 1, t = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, [[-170, 0], [-170, -18], [-120, -22], [-116, -38], [96, -40], [100, -22], [166, -18], [170, 0]], SL.body, [[-180, -44, 360, 12, SL.light], [-180, -12, 360, 12, SL.dark]], 5);
  fill(g, -90, -30, 30, 6, '#e8ffd0');
  for (const [bx, k] of [[-80, 0], [10, 0.4], [90, 0.7]]) { const f = (t * 0.9 + k) % 1; if (f < 0.7) box(g, bx, -46 - f * 30, 14 - f * 8, 14 - f * 8, SL.light, 3); }
  g.restore();
}

// ---------- cars and props ----------
const CARS = [{ body: '#ffd23f', dark: '#d8a420', light: '#fff0a0' }, { body: '#e8404e', dark: '#b42a36', light: '#ff8a94' }, { body: '#3a8ae8', dark: '#2a64b4', light: '#8ac4ff' }];
function wheelOld(g, x, y, r, spin = 0) { oct(g, x, y, r, '#26262c', 7); oct(g, x, y, r * 0.5, '#b8bcc6', 5); g.save(); g.translate(x, y); g.rotate(spin); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); fill(g, -4, -r * 0.42, 8, 10, '#6a6e78'); } g.restore(); }
// taxi / city car, built like the approved minecart and horse: bevelled panels, angular wheel arches, a side crease,
// shade bands clipped to the body. Side view faces +x.
const CAR_BODY = [[-338, -78], [-344, -150], [-320, -196], [-192, -208], [-128, -300], [118, -302], [198, -214], [320, -196], [348, -156], [346, -78],
  [292, -78], [278, -118], [244, -142], [176, -142], [142, -118], [128, -78], [-130, -78], [-144, -118], [-178, -142], [-246, -142], [-280, -118], [-294, -78]];
function carWheel(g, x, y, R, spin) {
  const oc = r => { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39 + spin; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return p; };
  T.poly(g, oc(R)); T.ink(g, '#2a2a30', 7); T.poly(g, oc(R * 0.6)); T.ink(g, '#c8ccd4', 5);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 3.1416 + spin; T.line(g, [[x - Math.cos(a) * R * 0.5, y - Math.sin(a) * R * 0.5], [x + Math.cos(a) * R * 0.5, y + Math.sin(a) * R * 0.5]], 5, '#8a8e98'); }
  box(g, x - 10, y - 10, 20, 20, '#7a808a', 4); fill(g, x - R * 0.7, y - R * 0.86, R * 0.5, 6, 'rgba(255,255,255,.18)');
}
// red hatchback: short and tall, rear spoiler, racing stripes, exhaust. Side view faces +x.
const HATCH_BODY = [[-276, -78], [-284, -150], [-272, -246], [-226, -294], [56, -302], [150, -214], [262, -198], [290, -160], [288, -78],
  [240, -78], [228, -116], [202, -134], [148, -134], [122, -116], [110, -78], [-114, -78], [-126, -116], [-152, -134], [-208, -134], [-234, -116], [-246, -78]];
function hatchSide(g, o) {
  const { t = 0 } = o, P = CARS[1];
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-290, -8, 590, 14);
  for (const wx of [-180, 176]) { T.poly(g, [[wx - 72, -78], [wx - 60, -116], [wx - 30, -136], [wx + 30, -136], [wx + 58, -116], [wx + 70, -78]]); T.ink(g, '#16161c', 0); }
  box(g, -300, -98, 34, 16, '#8a8e98', 4); g.save(); g.globalAlpha = 0.5; box(g, -340 - (t * 60 % 30), -104, 26, 26, '#c8ccd0', 0); g.restore();
  T.poly(g, HATCH_BODY); T.ink(g, P.body, 7);
  g.save(); T.poly(g, HATCH_BODY); g.clip();
  fill(g, -300, -112, 600, 36, P.dark); fill(g, -300, -206, 600, 8, P.light); fill(g, -300, -300, 600, 8, P.light);
  fill(g, -300, -158, 600, 14, '#ffffff'); fill(g, -300, -140, 600, 6, '#ffffff');
  g.restore(); T.poly(g, HATCH_BODY); T.ink(g, null, 7);
  oct(g, -30, -176, 30, '#ffffff', 5); T.poly(g, [[-36, -198], [-18, -198], [-28, -178], [-14, -178], [-40, -150], [-32, -172], [-44, -172]]); T.ink(g, P.body, 3);
  T.poly(g, [[-254, -212], [-222, -282], [-150, -286], [-150, -212]]); T.ink(g, C.glass, 5);
  T.poly(g, [[-128, -212], [-128, -288], [50, -290], [134, -214]]); T.ink(g, C.glass, 5);
  for (const gx of [-200, -60, 20]) { T.poly(g, [[gx, -214], [gx + 30, -282], [gx + 46, -282], [gx + 16, -214]]); T.ink(g, C.glassL, 0); }
  box(g, -312, -316, 86, 16, P.dark, 5); box(g, -262, -302, 14, 14, '#2a2a32', 4);
  T.line(g, [[-134, -208], [-134, -96]], 5, INK); T.line(g, [[134, -210], [134, -110]], 5, INK); box(g, -96, -196, 40, 12, P.dark, 4);
  T.poly(g, [[136, -222], [174, -224], [178, -194], [142, -194]]); T.ink(g, P.dark, 5);
  T.poly(g, [[250, -196], [286, -186], [290, -162], [254, -160]]); T.ink(g, '#fff6c0', 5); glow(g, 288, -176, 60, '#fff6b0', 0.3);
  if (o.flash) { g.save(); g.globalAlpha = 0.45; T.poly(g, [[290, -190], [640, -260], [640, -60], [290, -160]]); T.ink(g, '#fff6b0', 0); g.restore(); glow(g, 290, -176, 200, '#fff6b0', 0.9); }
  T.poly(g, [[-286, -232], [-270, -240], [-268, -176], [-288, -176]]); T.ink(g, '#ff4a3a', 5);
  box(g, 262, -114, 46, 30, '#2a2a32', 5); box(g, -300, -114, 46, 30, '#2a2a32', 5); fill(g, 266, -110, 38, 6, '#5a5e68');
  carWheel(g, -180, -60, 58, t * 8); carWheel(g, 176, -60, 58, t * 8);
}
function hatchFront(g, o) {
  const P = CARS[1];
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-220, -8, 440, 14);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 120, -70], [sx * 190, -70], [sx * 184, 0], [sx * 126, 0]]); T.ink(g, '#2a2a30', 6); }
  const LOW = [[-196, -62], [-204, -190], [-176, -226], [176, -226], [204, -190], [196, -62]];
  T.poly(g, LOW); T.ink(g, P.body, 7);
  g.save(); T.poly(g, LOW); g.clip(); fill(g, 140, -230, 80, 170, P.dark); fill(g, -210, -224, 420, 10, P.light); fill(g, -44, -230, 26, 170, '#ffffff'); fill(g, 18, -230, 26, 170, '#ffffff'); g.restore();
  T.poly(g, LOW); T.ink(g, null, 7);
  const CAB = [[-160, -226], [-124, -332], [124, -332], [160, -226]];
  T.poly(g, CAB); T.ink(g, P.body, 7); g.save(); T.poly(g, CAB); g.clip(); fill(g, -44, -340, 26, 20, '#ffffff'); fill(g, 18, -340, 26, 20, '#ffffff'); g.restore(); T.poly(g, CAB); T.ink(g, null, 7);
  T.poly(g, [[-136, -232], [-110, -318], [110, -318], [136, -232]]); T.ink(g, C.glass, 5);
  T.poly(g, [[-60, -236], [-34, -312], [-14, -312], [-40, -236]]); T.ink(g, C.glassL, 0);
  box(g, -150, -350, 300, 18, P.dark, 5);
  for (const sx of [-1, 1]) {
    T.poly(g, [[sx * 160, -244], [sx * 218, -258], [sx * 218, -228], [sx * 172, -224]]); T.ink(g, P.dark, 5);
    oct(g, sx * 140, -170, 34, '#fff6c0', 5); oct(g, sx * 140, -170, 14, '#ffffff', 0); glow(g, sx * 140, -170, o.flash ? 140 : 60, '#fff6b0', o.flash ? 0.7 : 0.25);
  }
  box(g, -84, -152, 168, 40, '#2a2a32', 5); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) fill(g, -76 + k * 27 + (r ? 13 : 0), -146 + r * 16, 14, 10, '#4a4e58');
  box(g, -212, -96, 424, 30, '#2a2a32', 6); fill(g, -206, -92, 412, 6, '#5a5e68'); box(g, -52, -90, 104, 20, '#f4f4ec', 4);
}
// blue delivery van: tall box, sliding door, parcel sign, boxes on the roof rack
const VAN_BODY = [[-318, -78], [-324, -350], [-302, -378], [142, -378], [214, -262], [312, -230], [330, -170], [330, -78],
  [284, -78], [272, -118], [244, -138], [182, -138], [154, -118], [142, -78], [-148, -78], [-160, -118], [-188, -138], [-250, -138], [-278, -118], [-290, -78]];
function parcel(g, x, y, w, h) { box(g, x, y, w, h, '#c89a5a', 5); fill(g, x + w / 2 - 6, y + 3, 12, h - 6, '#e8d4a0'); fill(g, x + 3, y + 3, w - 6, 6, '#e0b878'); }
function vanSide(g, o) {
  const { t = 0 } = o, P = CARS[2];
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-330, -8, 670, 14);
  for (const wx of [-218, 212]) { T.poly(g, [[wx - 74, -78], [wx - 62, -118], [wx - 32, -140], [wx + 32, -140], [wx + 60, -118], [wx + 72, -78]]); T.ink(g, '#16161c', 0); }
  T.poly(g, VAN_BODY); T.ink(g, P.body, 7);
  g.save(); T.poly(g, VAN_BODY); g.clip(); fill(g, -340, -114, 690, 38, P.dark); fill(g, -340, -376, 690, 10, P.light); fill(g, -340, -178, 690, 8, P.light); g.restore();
  T.poly(g, VAN_BODY); T.ink(g, null, 7);
  for (const k of [-260, -120]) { box(g, k, -394, 14, 18, '#5a5e68', 4); }
  box(g, -290, -404, 230, 12, '#7a7e88', 5); parcel(g, -280, -470, 90, 66); parcel(g, -176, -452, 70, 48);
  box(g, -60, -320, 160, 200, P.dark, 5); fill(g, -54, -314, 148, 8, P.light); T.line(g, [[-60, -324], [104, -324]], 6, '#5a5e68'); box(g, -48, -206, 30, 12, '#2a2a32', 4);
  T.poly(g, [[-44, -306], [84, -306], [84, -250], [-44, -250]]); T.ink(g, C.glass, 5); T.poly(g, [[-10, -252], [20, -304], [36, -304], [6, -252]]); T.ink(g, C.glassL, 0);
  box(g, -296, -300, 210, 120, '#f4f4ec', 5); parcel(g, -230, -280, 80, 64); T.poly(g, [[-282, -200], [-250, -228], [-250, -212], [-200, -212], [-200, -188], [-250, -188], [-250, -172]]); T.ink(g, P.body, 4);
  T.poly(g, [[120, -362], [150, -362], [206, -268], [120, -268]]); T.ink(g, C.glass, 5); T.poly(g, [[140, -352], [156, -352], [190, -272], [172, -272]]); T.ink(g, C.glassL, 0);
  T.line(g, [[112, -370], [112, -96]], 5, INK); box(g, 124, -240, 36, 12, P.dark, 4);
  T.poly(g, [[200, -276], [236, -282], [240, -246], [206, -246]]); T.ink(g, '#2a2a32', 5);
  T.poly(g, [[300, -224], [326, -214], [330, -184], [302, -184]]); T.ink(g, '#fff6c0', 5); glow(g, 328, -200, 60, '#fff6b0', 0.3);
  if (o.flash) { g.save(); g.globalAlpha = 0.45; T.poly(g, [[330, -216], [680, -290], [680, -80], [330, -184]]); T.ink(g, '#fff6b0', 0); g.restore(); glow(g, 330, -200, 200, '#fff6b0', 0.9); }
  T.poly(g, [[-330, -300], [-316, -306], [-316, -220], [-330, -220]]); T.ink(g, '#ff4a3a', 5);
  box(g, 300, -116, 50, 32, '#9aa0aa', 5); fill(g, 304, -112, 42, 6, '#c8ccd4'); box(g, -340, -116, 50, 32, '#9aa0aa', 5); fill(g, -336, -112, 42, 6, '#c8ccd4');
  carWheel(g, -218, -62, 60, t * 8); carWheel(g, 212, -62, 60, t * 8);
}
function vanFront(g, o) {
  const P = CARS[2];
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-240, -8, 480, 14);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 130, -70], [sx * 204, -70], [sx * 198, 0], [sx * 136, 0]]); T.ink(g, '#2a2a30', 6); }
  const B = [[-214, -62], [-222, -350], [-196, -378], [196, -378], [222, -350], [214, -62]];
  T.poly(g, B); T.ink(g, P.body, 7); g.save(); T.poly(g, B); g.clip(); fill(g, 160, -390, 80, 330, P.dark); fill(g, -230, -376, 460, 10, P.light); fill(g, -230, -114, 460, 50, P.dark); g.restore(); T.poly(g, B); T.ink(g, null, 7);
  box(g, -200, -404, 400, 12, '#7a7e88', 5); for (const k of [-170, 150]) box(g, k, -394, 14, 16, '#5a5e68', 4); parcel(g, -150, -470, 100, 66); parcel(g, 20, -452, 80, 48);
  T.poly(g, [[-184, -230], [-170, -350], [170, -350], [184, -230]]); T.ink(g, C.glass, 5);
  T.poly(g, [[-80, -236], [-50, -340], [-26, -340], [-56, -236]]); T.ink(g, C.glassL, 0); T.poly(g, [[10, -236], [36, -330], [50, -330], [24, -236]]); T.ink(g, C.glassL, 0);
  for (const sx of [-1, 1]) {
    T.poly(g, [[sx * 214, -300], [sx * 252, -306], [sx * 252, -240], [sx * 218, -236]]); T.ink(g, '#2a2a32', 5);
    T.poly(g, [[sx * 200, -206], [sx * 128, -206], [sx * 128, -168], [sx * 204, -168]]); T.ink(g, '#fff6c0', 5); glow(g, sx * 164, -186, o.flash ? 140 : 60, '#fff6b0', o.flash ? 0.7 : 0.25);
  }
  box(g, -110, -210, 220, 50, '#2a2a32', 5); for (let k = 0; k < 3; k++) fill(g, -100, -202 + k * 14, 200, 5, '#6a6e78'); parcel(g, -18, -200, 36, 30);
  box(g, -232, -96, 464, 32, '#9aa0aa', 6); fill(g, -226, -92, 452, 6, '#c8ccd4'); box(g, -58, -90, 116, 22, '#f4f4ec', 4);
}
export function carSide(g, o) {
  const { x, y, s = 1, kind = 0, t = 0, facing = 1 } = o, P = CARS[kind];
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (kind === 1 || kind === 2) { (kind === 1 ? hatchSide : vanSide)(g, o); g.restore(); return; }
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-340, -8, 680, 14);
  for (const wx of [-212, 210]) { T.poly(g, [[wx - 84, -78], [wx - 70, -118], [wx - 36, -142], [wx + 32, -142], [wx + 66, -118], [wx + 82, -78]]); T.ink(g, '#16161c', 0); }
  T.poly(g, CAR_BODY); T.ink(g, P.body, 7);
  g.save(); T.poly(g, CAR_BODY); g.clip();
  fill(g, -360, -114, 720, 40, P.dark); fill(g, -360, -160, 720, 10, P.light); fill(g, -360, -206, 720, 8, P.light);
  if (kind === 0) for (let k = -310; k < 320; k += 36) { fill(g, k, -148, 18, 10, INK); fill(g, k + 18, -138, 18, 10, INK); }
  g.restore();
  T.poly(g, CAR_BODY); T.ink(g, null, 7);
  T.line(g, [[-336, -150], [344, -154]], 5, P.dark);
  // windows with a pillar between them and a slanted glare
  T.poly(g, [[-178, -208], [-122, -288], [-14, -290], [-14, -208]]); T.ink(g, C.glass, 5);
  T.poly(g, [[8, -208], [8, -290], [110, -290], [174, -212]]); T.ink(g, C.glass, 5);
  for (const gx of [-100, 40]) { T.poly(g, [[gx, -212], [gx + 34, -284], [gx + 54, -284], [gx + 20, -212]]); T.ink(g, C.glassL, 0); }
  fill(g, -118, -296, 232, 8, P.light);
  // doors, handles, mirror, lights, bumpers
  for (const [dx, y0, y1] of [[-170, -206, -124], [-2, -206, -82], [176, -200, -124]]) T.line(g, [[dx, y0], [dx, y1]], 5, INK);
  box(g, -122, -186, 44, 12, P.dark, 4); box(g, 42, -186, 44, 12, P.dark, 4);
  T.poly(g, [[176, -216], [216, -218], [222, -186], [184, -186]]); T.ink(g, P.dark, 5);
  T.poly(g, [[302, -190], [340, -180], [346, -152], [306, -150]]); T.ink(g, '#fff6c0', 5); glow(g, 346, -168, 70, '#fff6b0', 0.3);
  if (o.flash) { g.save(); g.globalAlpha = 0.45; T.poly(g, [[346, -186], [700, -260], [700, -60], [346, -150]]); T.ink(g, '#fff6b0', 0); g.restore(); glow(g, 346, -168, 200, '#fff6b0', 0.9); }
  T.poly(g, [[-340, -178], [-320, -192], [-318, -152], [-342, -152]]); T.ink(g, '#ff4a3a', 5);
  box(g, 300, -114, 56, 30, '#9aa0aa', 5); fill(g, 304, -110, 48, 6, '#c8ccd4'); box(g, -356, -114, 52, 30, '#9aa0aa', 5); fill(g, -352, -110, 44, 6, '#c8ccd4');
  if (kind === 0) { T.poly(g, [[-62, -302], [62, -302], [50, -344], [-50, -344]]); T.ink(g, C.yel, 6); fill(g, -44, -338, 88, 6, '#fff0a0'); for (let k = 0; k < 3; k++) fill(g, -34 + k * 26, -326, 16, 16, INK); }
  carWheel(g, -212, -62, 62, t * 8); carWheel(g, 210, -62, 62, t * 8);
  g.restore();
}
export function carFront(g, o) {
  const { x, y, s = 1, kind = 0 } = o, P = CARS[kind];
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 1 || kind === 2) { (kind === 1 ? hatchFront : vanFront)(g, o); g.restore(); return; }
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-240, -8, 480, 14);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 132, -70], [sx * 204, -70], [sx * 198, 0], [sx * 138, 0]]); T.ink(g, '#2a2a30', 6); fill(g, sx * 132 + (sx > 0 ? 8 : -26), -62, 18, 54, '#3e3e46'); }
  const LOW = [[-216, -62], [-224, -196], [-198, -234], [198, -234], [224, -196], [216, -62]];
  T.poly(g, LOW); T.ink(g, P.body, 7);
  g.save(); T.poly(g, LOW); g.clip(); fill(g, 150, -240, 80, 160, P.dark); fill(g, -230, -232, 460, 10, P.light); if (kind === 0) for (let k = -220; k < 220; k += 36) { fill(g, k, -132, 18, 10, INK); fill(g, k + 18, -122, 18, 10, INK); } g.restore();
  T.poly(g, LOW); T.ink(g, null, 7);
  const CAB = [[-178, -234], [-140, -326], [140, -326], [178, -234]];
  T.poly(g, CAB); T.ink(g, P.body, 7);
  T.poly(g, [[-152, -240], [-120, -312], [120, -312], [152, -240]]); T.ink(g, C.glass, 5);
  T.poly(g, [[-70, -244], [-40, -306], [-16, -306], [-46, -244]]); T.ink(g, C.glassL, 0); T.poly(g, [[0, -244], [26, -300], [38, -300], [12, -244]]); T.ink(g, C.glassL, 0);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 178, -250], [sx * 240, -264], [sx * 240, -232], [sx * 190, -228]]); T.ink(g, P.dark, 5);
    T.poly(g, [[sx * 204, -204], [sx * 116, -204], [sx * 122, -164], [sx * 208, -170]]); T.ink(g, '#fff6c0', 5); glow(g, sx * 162, -186, o.flash ? 140 : 70, '#fff6b0', o.flash ? 0.7 : 0.25); }
  box(g, -96, -202, 192, 48, '#2a2a32', 5); for (let k = 0; k < 3; k++) fill(g, -86, -194 + k * 14, 172, 5, '#6a6e78'); box(g, -14, -190, 28, 24, C.yel, 4);
  box(g, -232, -94, 464, 32, '#9aa0aa', 6); fill(g, -226, -90, 452, 6, '#c8ccd4'); box(g, -58, -88, 116, 22, '#f4f4ec', 4);
  if (kind === 0) { T.poly(g, [[-62, -326], [62, -326], [50, -366], [-50, -366]]); T.ink(g, C.yel, 6); fill(g, -44, -360, 88, 6, '#fff0a0'); for (let k = 0; k < 3; k++) fill(g, -34 + k * 26, -350, 16, 16, INK); }
  g.restore();
}
// crane hook: the cable end is the anchor (x, y). Pulley block with hazard stripes, an orange handle bar for the
// hero's hands, a blocky steel hook with a safety latch. side = seen from the side (thinner block, hook in profile)
export function craneHook(g, o) {
  const { x, y, s = 1, side = 0, t = 0 } = o, W = side ? 0.5 : 1;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const dx of side ? [0] : [-30, 30]) T.line(g, [[dx * 0.3, 0], [dx, 30]], 6, '#3a3a44');
  shaded(g, bevPts(-96 * W, 24, 192 * W, 116, 14), C.yel, [[-100, 20, 200, 12, '#fff0a0'], [60 * W, 20, 40, 130, C.yelD]], 7);
  g.save(); T.poly(g, bevPts(-96 * W, 24, 192 * W, 116, 14)); g.clip(); hazard(g, -100, 100, 200, 30); g.restore(); T.poly(g, bevPts(-96 * W, 24, 192 * W, 116, 14)); T.ink(g, null, 7);
  if (side) { box(g, -10, 40, 20, 50, '#5a5e68', 4); }
  else { oct(g, 0, 62, 30, '#5a5e68', 5); oct(g, 0, 62, 12, '#a8acb6', 4); g.save(); g.translate(0, 62); g.rotate(t * 3); fill(g, -3, -26, 6, 14, '#a8acb6'); g.restore(); for (const sx of [-1, 1]) box(g, sx * 72 - 7, 40, 14, 14, '#a8acb6', 3); }
  box(g, -16, 140, 32, 40, '#5a5e68', 5); oct(g, 0, 186, 18, '#7a7e88', 5); oct(g, 0, 186, 6, '#3a3e48', 0);
  const HW = side ? 24 : 120;
  shaded(g, bevPts(-HW, 200, HW * 2, 34, 10), '#ff8a2a', [[-124, 196, 248, 10, '#ffc080'], [-124, 226, 248, 10, '#c8601a']], 6);
  box(g, -16, 234, 32, 40, C.steel, 5); fill(g, -10, 238, 8, 32, C.steelL);
  const J = side ? 0.45 : 1;
  const HOOK = [[-20, 274], [20, 274], [20, 318], [68 * J, 318], [68 * J, 278], [52 * J, 262], [92 * J, 262], [96 * J, 340], [72 * J, 360], [-6, 360], [-20, 344]];
  shaded(g, HOOK, C.steel, [[-30, 256, 20, 110, C.steelL], [-30, 344, 140, 20, C.steelD]], 6);
  if (!side) T.line(g, [[52, 268], [26, 286]], 5, '#ffd23f');
  g.restore();
}
const SK = { deck: '#ff8a2a', deckD: '#c8601a', deckL: '#ffb070', grip: '#2a2a34', gripL: '#4a4a56', truck: '#a8acb6', truckD: '#6a6e78', wheel: '#ffe066', wheelD: '#d8b030', art: '#4ad8ff' };
export function skateboard(g, o) {
  const { x, y, s = 1, top = 0, t = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (top) {
    const D = [[-214, -30], [-196, -58], [-160, -66], [160, -66], [196, -58], [214, -30], [214, 30], [196, 58], [160, 66], [-160, 66], [-196, 58], [-214, 30]];
    shaded(g, D, SK.grip, [[-220, -70, 440, 12, SK.gripL], [-220, 54, 440, 12, '#1a1a22']], 7);
    for (const [a, b] of [[-150, -30], [-90, 20], [-20, -40], [40, 30], [110, -20], [170, 24]]) fill(g, a, b, 8, 8, SK.gripL);
    T.poly(g, [[-70, -6], [-10, -36], [-22, -4], [40, -12], [-6, 30], [6, 4], [-56, 14]]); T.ink(g, SK.deck, 4);
    for (const sx of [-1, 1]) { box(g, sx * 124 - 30, -26, 60, 52, SK.truckD, 4); for (const kx of [-1, 1]) for (const ky of [-1, 1]) fill(g, sx * 124 + kx * 16 - 5, ky * 14 - 5, 10, 10, '#d8dce6'); }
  } else {
    const D = [[-214, -70], [-190, -44], [190, -44], [214, -70], [208, -32], [182, -20], [-182, -20], [-208, -32]];
    shaded(g, D, SK.deck, [[-220, -50, 440, 10, SK.grip], [-220, -30, 440, 10, SK.deckD]], 7);
    for (const k of [-140, -60, 20, 100]) { T.poly(g, [[k, -36], [k + 30, -36], [k + 40, -28], [k + 10, -28]]); T.ink(g, SK.art, 0); }
    for (const sx of [-1, 1]) {
      box(g, sx * 124 - 30, -20, 60, 10, SK.truckD, 4);
      T.poly(g, [[sx * 124 - 40, -10], [sx * 124 + 40, -10], [sx * 124 + 30, 6], [sx * 124 - 30, 6]]); T.ink(g, SK.truck, 5); fill(g, sx * 124 - 34, -6, 68, 4, '#d8dce6');
      for (const wx of [-24, 24]) { const a = t * 10; oct(g, sx * 124 + wx, 18, 17, SK.wheel, 5); fill(g, sx * 124 + wx - 5 + Math.cos(a) * 6, 13 + Math.sin(a) * 6, 10, 10, SK.wheelD); fill(g, sx * 124 + wx - 3, 15, 6, 6, '#5a5e68'); }
    }
  }
  g.restore();
}
// cone: block cone on a square base, reflective stripes; same from the front and the side
export function cone(g, o) {
  const { x, y, s = 1 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-64, -24, 128, 24, 6), '#2a2a32', [[-70, -28, 140, 6, '#4a4a56']], 6);
  const B = [[-46, -24], [46, -24], [18, -156], [-18, -156]];
  shaded(g, B, '#ff7a2a', [[-60, -160, 22, 140, '#ffa860'], [26, -160, 40, 140, '#d85a1a'], [-60, -110, 120, 22, '#f4f4ec'], [-60, -66, 120, 22, '#f4f4ec'], [-60, -110, 120, 5, '#ffffff']], 6);
  box(g, -20, -170, 40, 16, '#ff7a2a', 5);
  g.restore();
}
// barrier side view: post, counterweight, red-white arm with a light at the tip; front view: the arm end-on
const BAR = { post: '#5a5e68', postL: '#7a7e88', postD: '#3a3e48', red: '#e8403a', white: '#f4f4ec' };
export function barrier(g, o) {
  const { x, y, s = 1, len = 300, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-56, -40, 112, 40, 8), BAR.postD, [[-60, -44, 120, 8, BAR.post]], 6);
  shaded(g, [[-30, -40], [-30, -250], [30, -250], [30, -40]], BAR.post, [[-34, -254, 14, 220, BAR.postL], [16, -254, 18, 220, BAR.postD]], 6);
  hazard(g, -30, -120, 60, 40);
  shaded(g, bevPts(-90, -262, 66, 50, 8), BAR.postD, [[-94, -266, 74, 8, BAR.post]], 6);
  const A = [[-24, -258], [len, -254], [len + 10, -244], [len, -226], [-24, -222]];
  T.poly(g, A); T.ink(g, BAR.white, 6);
  g.save(); T.poly(g, A); g.clip(); for (let k = 0; k < len + 20; k += 64) { T.poly(g, [[k, -260], [k + 32, -260], [k + 22, -220], [k - 10, -220]]); T.ink(g, BAR.red, 0); } fill(g, -30, -258, len + 40, 6, 'rgba(255,255,255,.5)'); g.restore();
  T.poly(g, A); T.ink(g, null, 6);
  oct(g, 0, -240, 18, '#a8acb6', 5);
  const on = Math.sin(t * 8) > 0;
  box(g, len - 22, -276, 26, 22, on ? '#ff5a3a' : '#8a2a24', 5); if (on) glow(g, len - 9, -265, 50, '#ff5a3a', 0.6);
  g.restore();
}
export function barrierFront(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-56, -40, 112, 40, 8), BAR.postD, [[-60, -44, 120, 8, BAR.post]], 6);
  shaded(g, [[-30, -40], [-30, -250], [30, -250], [30, -40]], BAR.post, [[-34, -254, 14, 220, BAR.postL], [16, -254, 18, 220, BAR.postD]], 6);
  hazard(g, -30, -120, 60, 40);
  shaded(g, bevPts(-84, -266, 60, 46, 8), BAR.postD, [[-88, -270, 68, 8, BAR.post]], 6);
  const A = [[-20, -260], [250, -318], [256, -306], [250, -294], [-20, -220]];
  T.poly(g, A); T.ink(g, BAR.white, 6);
  g.save(); T.poly(g, A); g.clip(); for (let k = 0; k < 6; k++) { const x0 = -20 + k * 46, x1 = x0 + 24, yt = v => -260 - (v + 20) * 0.215, yb = v => -220 - (v + 20) * 0.274; T.poly(g, [[x0, yt(x0)], [x1, yt(x1)], [x1 - 6, yb(x1 - 6)], [x0 - 6, yb(x0 - 6)]]); T.ink(g, BAR.red, 0); } g.restore();
  T.poly(g, A); T.ink(g, null, 6);
  oct(g, 0, -240, 18, '#a8acb6', 5);
  const on = Math.sin(t * 8) > 0; box(g, 236, -334, 20, 18, on ? '#ff5a3a' : '#8a2a24', 4); if (on) glow(g, 246, -325, 44, '#ff5a3a', 0.6);
  g.restore();
}
// manhole: closed lid in the road with a block grid; open = lid slid aside, ladder going down, green glow and steam
export function manhole(g, o) {
  const { x, y, s = 1, open = 0, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const lid = (cx, cy) => {
    oct(g, cx, cy, 112, '#3a3e48', 6, 32); oct(g, cx, cy - 4, 96, '#5a5e68', 5, 26);
    g.save(); oct(g, cx, cy - 4, 96, null, 0, 26); g.clip(); for (let k = -84; k < 90; k += 24) fill(g, cx + k, cy - 34, 10, 60, '#464a54'); fill(g, cx - 100, cy - 8, 200, 8, '#464a54'); fill(g, cx - 100, cy - 28, 200, 6, '#7a7e88'); g.restore();
    oct(g, cx, cy - 4, 96, null, 5, 26);
  };
  if (open) {
    oct(g, 0, 0, 112, '#3a3e48', 6, 32); oct(g, 0, 2, 94, '#060a08', 0, 24); glow(g, 0, 0, 110, C.slime, 0.35);
    for (const sx of [-1, 1]) { box(g, sx * 34 - 6, -56, 12, 70, '#7a7e88', 4); box(g, sx * 34 - 10, -64, 20, 12, '#9aa0aa', 4); }
    for (const k of [-38, -12]) box(g, -34, k, 68, 8, '#9aa0aa', 3);
    for (let i = 0; i < 4; i++) { const f = (t * 0.7 + i / 4) % 1, sz = 34 + f * 46; g.save(); g.globalAlpha = 0.85 * (1 - f); box(g, -sz / 2 + Math.sin(i * 2.3) * 30, -40 - f * 200 - sz, sz, sz, '#f0f8f2', 4); g.restore(); }
    g.save(); g.translate(170, -6); g.scale(0.8, 0.8); lid(0, 0); g.restore();
  } else lid(0, 0);
  g.restore();
}

// ---------- boss: Robot-Excavator ----------
// side view faces +x. arm: 'mid' | 'up' | 'slam'; angry -> red eyes, brows, black smoke
const ARM = { mid: [[200, -470], [470, -720], [640, -380]], up: [[200, -470], [420, -880], [690, -820]], slam: [[200, -470], [540, -600], [720, -190]] };
function bucket(g, p, up) {
  const [bx, by] = p, d = up ? -1 : 1;
  T.poly(g, [[bx - 90, by - 30 * d], [bx + 100, by - 60 * d], [bx + 120, by + 80 * d], [bx - 70, by + 100 * d]]); T.ink(g, C.yelD, 7);
  fill(g, bx - 70, by - 18 * d, 150, 12 * d, '#ffe066');
  for (let k = 0; k < 4; k++) { const tx = bx - 56 + k * 46; T.poly(g, [[tx, by + 98 * d], [tx + 30, by + 96 * d], [tx + 15, by + 140 * d]]); T.ink(g, C.steelL, 5); }
}
function tracks(g, x0, x1, t, hgt = 170) {
  box(g, x0, -hgt, x1 - x0, hgt, '#34343c', 8); fill(g, x0 + 6, -hgt + 6, x1 - x0 - 12, 14, '#4a4a54');
  for (let k = x0 + 10 + ((t * 120) % 46); k < x1 - 20; k += 46) { fill(g, k, -hgt - 8, 26, 12, INK); fill(g, k, -6, 26, 12, INK); }
  const n = 4, step = (x1 - x0 - 140) / (n - 1); for (let i = 0; i < n; i++) oct(g, x0 + 70 + i * step, -hgt / 2, 50, '#5a5e68', 6), oct(g, x0 + 70 + i * step, -hgt / 2, 18, '#a8acb6', 4);
  for (const [a, b] of [[x0 + 30, -40], [x1 - 90, -60], [x0 + 200, -30]]) fill(g, a, b, 40, 16, '#6a4a2a');
}
function robotFace(g, x, y, w, h, angry, t) {
  box(g, x, y, w, h, '#16202c', 7); fill(g, x + 10, y + 10, w * 0.4, 10, 'rgba(160,220,255,.25)');
  const eye = angry ? '#ff4a3a' : '#5ae8ff', ew = w * 0.24, eh = h * 0.32, ey = y + h * 0.22, blink = Math.sin(t * 2.3) > 0.97 ? 0.2 : 1;
  for (const ex of [x + w * 0.16, x + w * 0.6]) { glow(g, ex + ew / 2, ey + eh / 2, w * 0.3, eye, 0.55); box(g, ex, ey + eh * (1 - blink) / 2, ew, eh * blink, eye, 5); fill(g, ex + ew * 0.55, ey + eh * 0.2, ew * 0.25, eh * 0.35 * blink, '#ffffff'); }
  if (angry) { T.poly(g, [[x + w * 0.1, y + h * 0.1], [x + w * 0.44, y + h * 0.2], [x + w * 0.44, y + h * 0.3], [x + w * 0.1, y + h * 0.2]]); T.ink(g, INK, 0); T.poly(g, [[x + w * 0.9, y + h * 0.1], [x + w * 0.56, y + h * 0.2], [x + w * 0.56, y + h * 0.3], [x + w * 0.9, y + h * 0.2]]); T.ink(g, INK, 0); }
  const my = y + h * 0.72; for (let k = 0; k < 7; k++) fill(g, x + w * 0.2 + k * w * 0.088, my, w * 0.06, h * (angry ? 0.16 : 0.1), angry ? '#ff8a7a' : '#8adcf0');
}
function smoke(g, x, y, t, dark) { for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i * 0.25) % 1, sz = 30 + k * 60; g.save(); g.globalAlpha = 0.6 * (1 - k); box(g, x - sz / 2 + k * 40, y - k * 260 - sz, sz, sz, dark ? '#3a3a40' : '#c8ccd0', 0); g.restore(); } }
export function excavatorSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, arm = 'mid', angry = 0 } = o, J = ARM[arm];
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-380, -8, 760, 16);
  // exhaust + smoke behind the cab
  smoke(g, -300, -700, t, angry); box(g, -320, -700, 34, 160, '#5a5e68', 5); box(g, -326, -712, 46, 18, '#3a3a44', 5);
  // arm (behind the cab): boom, stick, hydraulic cylinders, bolts, bucket
  bar(g, J[0], J[1], 110, C.yel, '#ffe066'); bar(g, J[1], J[2], 80, C.yel, '#ffe066');
  const mid = [(J[0][0] + J[1][0]) / 2, (J[0][1] + J[1][1]) / 2]; bar(g, [60, -380], mid, 34, C.steelL); bar(g, [J[1][0] - 30, J[1][1] + 40], [(J[1][0] + J[2][0]) / 2, (J[1][1] + J[2][1]) / 2], 26, C.steelL);
  for (const p of J) oct(g, p[0], p[1], 30, '#5a5e68', 6), oct(g, p[0], p[1], 12, '#a8acb6', 4);
  bucket(g, J[2], arm === 'up');
  tracks(g, -350, 350, t);
  box(g, -330, -250, 640, 70, '#4a4e58', 7); fill(g, -324, -244, 628, 10, '#6a6e78');
  // counterweight with hazard stripes
  box(g, -400, -520, 160, 270, C.yelD, 7); hazard(g, -392, -330, 144, 60);
  // cab = the robot's body and head
  box(g, -260, -720, 440, 470, C.yel, 8); fill(g, -252, -712, 424, 18, '#ffe066'); fill(g, -252, -712, 50, 454, C.yelD);
  for (const [a, b] of [[-230, -690], [140, -690], [-230, -290], [140, -290]]) fill(g, a, b, 14, 14, '#b8861a');
  hazard(g, -250, -330, 420, 56);
  robotFace(g, -170, -670, 320, 260, angry, t);
  // beacon on the roof
  box(g, -50, -770, 80, 50, '#5a5e68', 6); box(g, -36, -812, 52, 46, angry ? '#ff4a3a' : '#ff9a20', 5); glow(g, -10, -790, 120, angry ? '#ff4a3a' : '#ff9a20', 0.5 + 0.3 * Math.sin(t * 8));
  // side mirror and a step ladder to the cab
  box(g, 176, -640, 20, 80, '#3a3a44', 4); box(g, 190, -660, 40, 60, '#a8cfe4', 5);
  for (let k = 0; k < 3; k++) fill(g, -200, -230 + k * 26, 60, 8, '#3a3a44');
  g.restore();
}
export function excavatorFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-380, -8, 760, 16);
  smoke(g, -230, -760, t, angry); box(g, -250, -760, 34, 120, '#5a5e68', 5);
  // tracks on both sides, seen from the front
  for (const sx of [-1, 1]) { box(g, sx * 290 - 70, -170, 140, 170, '#34343c', 8); for (let k = 0; k < 4; k++) fill(g, sx * 290 - 60, -160 + k * 42, 120, 14, INK); }
  box(g, -300, -250, 600, 80, '#4a4e58', 7);
  // boom rising on the right, bucket hanging in front of it
  box(g, 230, -900, 110, 520, C.yel, 7); fill(g, 238, -892, 18, 504, '#ffe066'); box(g, 250, -820, 30, 300, C.steelL, 5); oct(g, 285, -880, 30, '#5a5e68', 6);
  box(g, 200, -420, 170, 130, C.yelD, 7); for (let k = 0; k < 4; k++) { const tx = 212 + k * 40; T.poly(g, [[tx, -290], [tx + 26, -290], [tx + 13, -250]]); T.ink(g, C.steelL, 5); }
  // cab
  box(g, -230, -760, 440, 510, C.yel, 8); fill(g, -222, -752, 424, 18, '#ffe066'); fill(g, 150, -752, 52, 494, C.yelD);
  hazard(g, -220, -330, 420, 56);
  robotFace(g, -170, -710, 320, 280, angry, t);
  for (const [a, b] of [[-210, -730], [180, -730], [-210, -290], [180, -290]]) fill(g, a, b, 14, 14, '#b8861a');
  box(g, -50, -810, 80, 50, '#5a5e68', 6); box(g, -36, -852, 52, 46, angry ? '#ff4a3a' : '#ff9a20', 5); glow(g, -10, -830, 120, angry ? '#ff4a3a' : '#ff9a20', 0.5 + 0.3 * Math.sin(t * 8));
  for (const sx of [-1, 1]) box(g, sx * 250 - 20, -700, 40, 60, '#a8cfe4', 5);
  g.restore();
}
// shock wave of the slam: blocks of concrete jumping along the floor
export function shockWave(g, x, y, k, dir = 1) { for (let i = 0; i < 6; i++) { const d = i * 60 * dir, h = Math.max(0, Math.sin((k * 6 - i) * 0.9)) * 50; box(g, x + d - 20, y - h - 30, 40, 30, C.con, 5); } glow(g, x, y - 20, 140, '#ffe8a0', 0.4); }
export function brick(g, x, y, s = 1, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); box(g, -40, -20, 80, 40, C.brick, 6); fill(g, -34, -14, 68, 8, C.brickL); fill(g, -10, -14, 4, 28, C.brickD); g.restore(); }

// ---------- boss: Rat King ----------
// a rat standing on its hind legs, twice Sava's height: manhole-lid crown, patched rag cape, pipe sceptre with a red valve.
const KING = { fur: '#6e625e', furD: '#504642', furL: '#8c807a', belly: '#bcb0a8', pink: '#f2a0a8', pinkD: '#d27a86', cape: '#5a3a72', capeD: '#432a58', lid: '#6a6e78', lidL: '#9aa0aa', eye: '#ffd23f' };
function kingCrown(g, cx, top, w) {
  // band = a slice of a manhole lid with its grid; spikes = bent nails; a red bottle cap as the gem
  for (let k = 0; k < 5; k++) { const x = cx - w / 2 + 10 + k * (w - 20) / 4; T.poly(g, [[x - 14, top], [x + 14, top], [x + 4, top - 56 - (k % 2) * 24], [x - 4, top - 56 - (k % 2) * 24]]); T.ink(g, KING.lidL, 5); }
  box(g, cx - w / 2, top - 4, w, 54, KING.lid, 6); fill(g, cx - w / 2 + 6, top + 2, w - 12, 8, KING.lidL);
  for (let x = cx - w / 2 + 22; x < cx + w / 2 - 10; x += 26) fill(g, x, top + 16, 8, 26, '#4a4e58');
  oct(g, cx, top + 22, 22, '#e8403a', 5); oct(g, cx, top + 22, 9, '#ff9a8a', 0); glow(g, cx, top + 22, 50, '#ff6a5a', 0.4);
}
function pipeSceptre(g, x, yTop, yBot, t) {
  box(g, x - 16, yTop, 32, yBot - yTop, '#7a7e88', 6); fill(g, x - 10, yTop + 6, 8, yBot - yTop - 12, '#a8acb6');
  for (const yy of [yTop + 40, yBot - 60]) box(g, x - 22, yy, 44, 22, '#5a5e68', 5);
  oct(g, x, yTop - 34, 46, '#d8403a', 6); oct(g, x, yTop - 34, 16, '#7a2a24', 4);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 3.1416 + t * 0.5; T.line(g, [[x - Math.cos(a) * 34, yTop - 34 - Math.sin(a) * 34], [x + Math.cos(a) * 34, yTop - 34 + Math.sin(a) * 34]], 7, '#a82a24'); }
  glow(g, x, yTop - 34, 90, '#7dff6a', 0.25);
}
// v4: built like the approved rats v2 and taxi: bevelled blocks, shade bands clipped to each part, block eyes.
const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
function shaded(g, pts, base, bands, lw = 7) {
  T.poly(g, pts); T.ink(g, base, lw);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
const bev = (g, x, y, w, h, c, col, lw = 6) => { T.poly(g, bevPts(x, y, w, h, c)); T.ink(g, col, lw); };
// a straight block from a to b, w thick: arms and legs without round joints
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
function blockEye(g, x, y, angry, look = 0) {
  box(g, x, y, 62, 54, '#ffffff', 5);
  fill(g, x + 16 + look * 10, y + 8, 30, 40, angry ? '#ff4a3a' : P_EYE); fill(g, x + 24 + look * 10, y + 16, 14, 22, INK); fill(g, x + 18 + look * 10, y + 10, 8, 8, '#ffffff');
}
const P_EYE = '#ffd23f';
// tail lies on the floor in front of the cape hem and curls up at the end
const KING_TAIL = [[90, -40, 46, 30], [130, -42, 44, 30], [168, -50, 42, 30], [202, -66, 40, 32], [230, -92, 36, 32], [250, -124, 32, 34], [258, -160, 28, 34], [254, -192, 24, 30]];
function kingTail(g, dir, sw) { KING_TAIL.forEach(([a, b, w, h], i) => { const xx = a + (i > 4 ? sw * 0.4 : 0); box(g, dir > 0 ? xx : -xx - w, b, w, h, KING.pink, 5); }); }
function patch(g, x, y, w, h, col) { box(g, x, y, w, h, col, 4); for (let k = 6; k < w - 4; k += 12) { fill(g, x + k, y - 4, 4, 8, INK); fill(g, x + k, y + h - 4, 4, 8, INK); } }
function kingFoot(g, x, dir, col) { bev(g, x - 40 + dir * 10, -32, 84, 32, 8, col, 6); for (const k of [-14, 6, 26]) fill(g, x + k * dir + dir * 4 - 2, -14, 4, 14, KING.pinkD); }
function crownOn(g, cx, top, w, rot) { g.save(); g.translate(cx, top); g.rotate(rot); kingCrown(g, 0, 0, w); g.restore(); }

export function ratKingFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0 } = o, P = KING, br = Math.round(Math.sin(t * 3) * 4), sw = Math.sin(t * 2) * 10;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-250, -8, 520, 14);
  // tail: pink blocks curling up on the right, from behind the cape
  // cape: straight edges, torn zig-zag hem, darker fold bands, two patches
  const hem = []; for (let i = 0; i <= 8; i++) hem.push([236 + sw - i * (472 + sw * 2) / 8, i % 2 ? -14 : -44]);
  const CAPE = [[-152, -420], [152, -420], [204, -270], [236 + sw, -44], ...hem.slice(1, -1), [-236 - sw, -44], [-204, -270]];
  shaded(g, CAPE, P.cape, [[-260, -430, 90, 440, P.capeD], [130, -300, 20, 300, P.capeD], [-130, -300, 20, 300, P.capeD], [-260, -430, 520, 14, '#7a5a96']]);
  patch(g, 168, -258, 46, 42, '#c08a4a'); patch(g, -214, -150, 44, 40, '#4a8ac0');
  kingTail(g, 1, sw);
  // legs and feet
  for (const sx of [-1, 1]) { box(g, sx * 86 - 32, -118, 64, 92, P.furD); kingFoot(g, sx * 92, sx, P.pink); }
  // body: pear block, light top, dark left side and bottom
  const BODY = [[-128, -96], [-170, -138], [-176, -330], [-132, -410], [132, -410], [176, -330], [170, -138], [128, -96]];
  shaded(g, BODY, P.fur, [[-190, -414, 380, 18, P.furL], [-190, -420, 44, 340, P.furD], [-190, -128, 380, 40, P.furD]]);
  shaded(g, bevPts(-92, -372, 184, 262, 30), P.belly, [[-100, -380, 200, 14, '#d8ccc4'], [-100, -150, 200, 44, '#a89c94']], 5);
  // chest tuft: stepped zig-zag
  T.poly(g, [[-70, -378], [70, -378], [70, -352], [44, -352], [44, -334], [18, -334], [18, -318], [-18, -318], [-18, -334], [-44, -334], [-44, -352], [-70, -352]]); T.ink(g, '#d8ccc4', 5);
  // rope belt with a bottle-cap buckle
  box(g, -176, -206, 352, 30, '#c09a5a', 6); g.save(); g.beginPath(); g.rect(-176, -206, 352, 30); g.clip(); for (let k = -190; k < 190; k += 26) { T.poly(g, [[k, -176], [k + 10, -176], [k + 24, -206], [k + 14, -206]]); T.ink(g, '#9a7a44', 0); } g.restore(); box(g, -176, -206, 352, 30, null, 6);
  oct(g, 0, -191, 26, '#e8403a', 5); oct(g, 0, -191, 10, '#ff9a8a', 0);
  // left arm holds the pipe sceptre
  pipeSceptre(g, -236, -560, -24, t);
  seg(g, [-150, -388], [-206, -310], 56, P.furD); seg(g, [-206, -310], [-236, -262], 50, P.furD);
  bev(g, -270, -292, 68, 56, 12, P.pink, 6); fill(g, -262, -270, 52, 4, P.pinkD);
  // right arm: open paw at chest height, fist up when angry
  const hand = angry ? [[150, -388], [226, -444], [236, -530]] : [[150, -388], [228, -326], [262, -388]];
  seg(g, hand[0], hand[1], 56, P.fur); seg(g, hand[1], hand[2], 50, P.fur);
  bev(g, hand[2][0] - 34, hand[2][1] - 34, 68, 60, 12, P.pink, 6); for (const k of [-16, 0, 16]) fill(g, hand[2][0] + k - 2, hand[2][1] - 34, 4, 16, P.pinkD);
  // head
  const hy = -396 + br;
  for (const sx of [-1, 1]) { const ex = sx * 150 - 56; shaded(g, bevPts(ex, hy - 300, 112, 112, 18), P.fur, [[ex - 4, hy - 304, 120, 14, P.furL]], 7); box(g, ex + 26, hy - 274, 60, 60, P.pink, 4); }
  T.poly(g, [[176, hy - 304], [206, hy - 304], [206, hy - 266], [190, hy - 280]]); T.ink(g, '#2a2226', 0);
  const HEAD = bevPts(-172, hy - 250, 344, 262, 44);
  shaded(g, HEAD, P.fur, [[-180, hy - 254, 360, 20, P.furL], [-180, hy - 254, 40, 270, P.furD], [-180, hy - 18, 360, 34, P.furD]]);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 166, hy - 96], [sx * 204, hy - 84], [sx * 186, hy - 64], [sx * 210, hy - 46], [sx * 184, hy - 30], [sx * 196, hy - 10], [sx * 150, hy - 8]]); T.ink(g, P.fur, 6); }
  blockEye(g, -108, hy - 168, angry, 0); blockEye(g, 46, hy - 168, angry, 0);
  const bd = angry ? 22 : 10;
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 124, hy - 196], [sx * 30, hy - 186 + bd], [sx * 30, hy - 170 + bd], [sx * 124, hy - 180]]); T.ink(g, INK, 0); }
  // scar over the left eye with stitches
  T.line(g, [[-124, hy - 212], [-84, hy - 100]], 7, P.pinkD); for (const [a, b] of [[-118, -186], [-104, -146], [-92, -118]]) fill(g, a - 6, hy + b, 22, 5, P.pinkD);
  // snout, nose, buck teeth, whiskers
  shaded(g, bevPts(-78, hy - 98, 156, 86, 22), P.furL, [[-80, hy - 34, 160, 24, '#a89c94']], 6);
  bev(g, -28, hy - 106, 56, 34, 8, '#ff7a9a', 5); fill(g, -18, hy - 100, 18, 6, '#ffb8c8');
  T.line(g, [[-40, hy - 46], [0, hy - 36], [40, hy - 46]], 6, INK);
  box(g, -22, hy - 38, 20, 30, '#fff8e8', 4); box(g, 2, hy - 38, 20, 30, '#fff8e8', 4);
  for (const sx of [-1, 1]) for (const dy of [-68, -52]) T.line(g, [[sx * 76, hy + dy], [sx * 150, hy + dy - 12]], 4, INK);
  crownOn(g, 6, hy - 296, 240, -0.07);
  g.restore();
}
export function ratKingSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, angry = 0 } = o, P = KING, br = Math.round(Math.sin(t * 3) * 4), sw = Math.sin(t * 2) * 10;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-260, -8, 560, 14);
  // far leg, then cape hanging down the back
  box(g, -64, -118, 60, 92, P.furD); kingFoot(g, -20, 1, P.pinkD);
  const hem = []; for (let i = 0; i <= 6; i++) hem.push([-40 - i * (180 + sw) / 6, i % 2 ? -14 : -44]);
  const CAPE = [[-60, -430], [20, -424], [-30, -260], [-40, -44], ...hem.slice(1, -1), [-220 - sw, -44], [-196, -260], [-140, -400]];
  shaded(g, CAPE, P.cape, [[-260, -440, 70, 440, P.capeD], [-130, -300, 18, 300, P.capeD], [-260, -440, 300, 14, '#7a5a96']]);
  patch(g, -186, -230, 44, 40, '#c08a4a');
  g.save(); g.translate(-40, 0); kingTail(g, -1, sw); g.restore();
  const BODY = [[-116, -96], [-150, -140], [-156, -320], [-112, -410], [96, -410], [150, -330], [158, -140], [118, -96]];
  shaded(g, BODY, P.fur, [[-170, -414, 340, 18, P.furL], [80, -360, 90, 250, P.belly], [80, -360, 90, 12, '#d8ccc4'], [-170, -420, 40, 340, P.furD], [-170, -128, 340, 40, P.furD]]);
  box(g, -150, -206, 308, 30, '#c09a5a', 6); g.save(); g.beginPath(); g.rect(-150, -206, 308, 30); g.clip(); for (let k = -170; k < 170; k += 26) { T.poly(g, [[k, -176], [k + 10, -176], [k + 24, -206], [k + 14, -206]]); T.ink(g, '#9a7a44', 0); } g.restore(); box(g, -150, -206, 308, 30, null, 6);
  oct(g, 132, -191, 24, '#e8403a', 5);
  // near leg and foot pointing forward
  box(g, 20, -118, 64, 92, P.fur); kingFoot(g, 66, 1, P.pink);
  // near arm holds the sceptre out in front
  pipeSceptre(g, 236, -560, -24, t);
  seg(g, [30, -386], [140, -326], 56, P.fur); seg(g, [140, -326], [222, -292], 50, P.fur);
  bev(g, 202, -322, 68, 56, 12, P.pink, 6); fill(g, 210, -300, 52, 4, P.pinkD);
  // head in profile: block skull, long wedge snout
  const hy = -400 + br;
  shaded(g, bevPts(-116, hy - 310, 112, 112, 18), P.fur, [[-120, hy - 314, 120, 14, P.furL]], 7); box(g, -90, hy - 284, 60, 60, P.pink, 4);
  const SKULL = [[-110, hy - 206], [-66, hy - 250], [100, hy - 250], [150, hy - 200], [244, hy - 150], [282, hy - 110], [282, hy - 58], [236, hy - 20], [120, hy + 12], [-70, hy + 12], [-120, hy - 32]];
  shaded(g, SKULL, P.fur, [[-130, hy - 254, 300, 20, P.furL], [-130, hy - 260, 40, 290, P.furD], [-130, hy - 18, 420, 34, P.furD]]);
  T.poly(g, [[-114, hy - 96], [-150, hy - 84], [-132, hy - 64], [-156, hy - 46], [-130, hy - 30], [-140, hy - 10], [-96, hy - 8]]); T.ink(g, P.fur, 6);
  blockEye(g, 70, hy - 178, angry, 1);
  T.poly(g, [[44, hy - 204], [150, hy - 196 + (angry ? 22 : 10)], [150, hy - 180 + (angry ? 22 : 10)], [44, hy - 188]]); T.ink(g, INK, 0);
  T.line(g, [[52, hy - 222], [86, hy - 110]], 7, P.pinkD); for (const [a, b] of [[58, -196], [70, -156], [80, -126]]) fill(g, a - 6, hy + b, 22, 5, P.pinkD);
  bev(g, 266, hy - 126, 40, 40, 8, '#ff7a9a', 5);
  T.line(g, [[160, hy - 40], [210, hy - 30], [256, hy - 44]], 6, INK);
  box(g, 216, hy - 32, 20, 30, '#fff8e8', 4); box(g, 238, hy - 34, 20, 30, '#fff8e8', 4);
  for (const dy of [-88, -72]) T.line(g, [[282, hy + dy], [360, hy + dy - 12]], 4, INK);
  crownOn(g, 0, hy - 296, 210, -0.05);
  g.restore();
}

// ---------- new city foes: pigeon, trash can, hydrant (same build as rats v2 and sludge) ----------
const PG = { body: '#9aa6be', dark: '#6a7690', light: '#c4cee2', belly: '#b4bed4', wing: '#aab4ca', tip: '#4a5470', neckG: '#4ac08a', neckP: '#9a6ac8', eye: '#ff8a2a', leg: '#ec6a6a', beak: '#3a3a44' };
export function hexNut(g, x, y, r = 16) { T.poly(g, [[x - r, y], [x - r / 2, y - r * 0.86], [x + r / 2, y - r * 0.86], [x + r, y], [x + r / 2, y + r * 0.86], [x - r / 2, y + r * 0.86]]); T.ink(g, '#a8acb6', 4); fill(g, x - r * 0.35, y - r * 0.35, r * 0.7, r * 0.7, '#4a4e58'); }
// open wing: one block shape with a stepped trailing edge (along -y from the shoulder), two black bars, dark tip
function pigeonWing(g, px, py, a) {
  g.save(); g.translate(px, py); g.rotate(a);
  const W = [[26, 0], [32, -64], [24, -134], [10, -186], [-16, -192], [-16, -156], [-36, -156], [-36, -116], [-52, -116], [-52, -66], [-62, -66], [-58, 0]];
  shaded(g, W, PG.wing, [[8, -200, 30, 200, PG.light], [-70, -52, 110, 14, INK], [-70, -86, 110, 14, INK], [-70, -200, 110, 56, PG.tip]], 6);
  g.restore();
}
function pigeonHead(g, hx, hy, side, look) {
  shaded(g, bevPts(hx, hy, 90, 76, 16), PG.body, [[hx - 4, hy - 4, 98, 12, PG.light]], 6);
  if (side) {
    T.poly(g, [[hx + 88, hy + 30], [hx + 124, hy + 40], [hx + 88, hy + 52]]); T.ink(g, PG.beak, 5); box(g, hx + 82, hy + 22, 18, 12, '#eef0f6', 3);
    box(g, hx + 44, hy + 16, 30, 28, PG.eye, 4); fill(g, hx + 56 + look, hy + 22, 12, 14, INK); fill(g, hx + 58, hy + 24, 4, 4, '#ffffff'); fill(g, hx + 38, hy + 6, 42, 8, INK);
  } else {
    for (const sx of [-1, 1]) { box(g, hx + 45 + sx * 26 - 14, hy + 18, 28, 26, PG.eye, 4); fill(g, hx + 45 + sx * 26 - 5, hy + 24, 11, 13, INK); fill(g, hx + 45 + sx * 26 - 18, hy + 8, 36, 8, INK); }
    box(g, hx + 34, hy + 38, 22, 10, '#eef0f6', 3); T.poly(g, [[hx + 34, hy + 48], [hx + 56, hy + 48], [hx + 45, hy + 72]]); T.ink(g, PG.beak, 5);
  }
}
export function pigeonSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, fly = 1, nut = 0 } = o, fl = fly ? Math.sin(t * 14) : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (!fly) { g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-150, -6, 270, 12); }
  if (fly) pigeonWing(g, -30, -112, -0.95 + fl * 0.35);
  shaded(g, [[-110, -70], [-206, -98], [-216, -70], [-206, -46], [-110, -46]], PG.dark, [[-220, -100, 26, 60, INK]], 6);
  const lp = fly ? [[-36, -40, 12, 30], [-10, -40, 12, 30]] : [[-34, -44, 14, 44], [-4, -44, 14, 44]];
  for (const [a, b, w, h] of lp) { box(g, a, b, w, h, PG.leg, 4); box(g, a - 10, b + h - 8, w + 22, 10, PG.leg, 4); }
  if (nut) hexNut(g, -16, 8, 18);
  const BODY = [[-60, -28], [-114, -52], [-120, -92], [-90, -122], [40, -142], [86, -122], [102, -84], [92, -48], [50, -28]];
  shaded(g, BODY, PG.body, [[-130, -146, 250, 14, PG.light], [-130, -68, 250, 44, PG.belly], [-130, -146, 30, 130, PG.dark]]);
  shaded(g, [[28, -138], [84, -124], [100, -92], [100, -150], [86, -176], [34, -176]], PG.neckG, [[20, -134, 90, 50, PG.neckP], [20, -180, 90, 12, '#8ae8b8']], 6);
  pigeonHead(g, 30, -236, 1, 0);
  if (!fly) { shaded(g, [[-110, -112], [50, -130], [70, -100], [10, -74], [-160, -80]], PG.wing, [[-170, -134, 240, 10, PG.light], [-20, -134, 16, 70, INK], [14, -134, 16, 70, INK], [-170, -134, 70, 70, PG.tip]], 6); }
  else pigeonWing(g, -14, -110, -0.8 + fl * 0.35);
  g.restore();
}
export function pigeonFront(g, o) {
  const { x, y, s = 1, t = 0, fly = 1, nut = 0 } = o, fl = fly ? Math.sin(t * 14) : 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (!fly) { g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-110, -6, 220, 12); }
  if (fly) for (const sx of [-1, 1]) { g.save(); g.scale(sx, 1); pigeonWing(g, 70, -110, Math.PI / 2 - 0.4 + fl * 0.35); g.restore(); }
  for (const sx of [-1, 1]) { box(g, sx * 26 - 7, -38, 14, 34, PG.leg, 4); box(g, sx * 26 - 18, -12, 36, 10, PG.leg, 4); }
  if (nut) hexNut(g, 0, 8, 18);
  shaded(g, bevPts(-88, -150, 176, 124, 34), PG.body, [[-92, -154, 184, 14, PG.light], [-92, -154, 26, 130, PG.dark], [-56, -110, 112, 84, PG.belly]]);
  shaded(g, [[-62, -148], [62, -148], [54, -178], [-54, -178]], PG.neckG, [[-70, -158, 140, 12, PG.neckP], [-70, -182, 140, 10, '#8ae8b8']], 6);
  pigeonHead(g, -45, -244, 0, 0);
  g.restore();
}

const BIN = { body: '#4e7a58', dark: '#36583e', light: '#6e9a78', lid: '#3e6248', lidL: '#5a8a64', inside: '#1a1418', eye: '#ffd23f' };
function binTrash(g) {
  T.poly(g, [[-70, -250], [-40, -290], [-20, -282], [-44, -244]]); T.ink(g, '#ffd23f', 5);
  box(g, -10, -280, 44, 34, '#f4f4ec', 4); T.line(g, [[-2, -268], [26, -268]], 3, '#9aa0aa');
  T.line(g, [[40, -258], [86, -290]], 6, '#e8e8f0'); for (const k of [52, 64, 76]) T.line(g, [[k, -268 - (k - 40) * 0.6], [k + 6, -258 - (k - 40) * 0.6]], 4, '#e8e8f0');
}
// lid opens about the back hinge (open 0..1); eyes peek out of the dark gap, teeth along the lid edge
export function trashCanSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, open = 0.3, down = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(down ? -150 : -120, -6, down ? 300 : 240, 12);
  if (down) { T.sparkles(g, t, [[-60, -260, 16], [10, -290, 20], [80, -250, 14]], '#ffe14a'); g.translate(0, 28 - 136); g.rotate(Math.PI / 2); g.translate(0, 136); }
  for (const wx of [-60, 56]) { oct(g, wx, -18, 20, '#2a2a30', 5); oct(g, wx, -18, 8, '#8a8e98', 0); }
  const BODY = [[-96, -36], [-108, -236], [108, -236], [96, -36]];
  shaded(g, BODY, BIN.body, [[-120, -240, 240, 14, BIN.light], [-120, -240, 28, 220, BIN.dark], [-120, -70, 240, 34, BIN.dark], [-60, -220, 12, 160, BIN.dark], [0, -220, 12, 160, BIN.dark], [56, -220, 12, 160, BIN.dark]]);
  box(g, 92, -190, 30, 16, BIN.dark, 5); box(g, 98, -184, 24, 50, BIN.dark, 5);
  T.poly(g, [[-104, -236], [104, -236], [104, -236 - 60 * open], [-104, -236 - 14]]); T.ink(g, BIN.inside, 0);
  binTrash(g);
  box(g, 20, -236 - 44 * open, 26, 22, BIN.eye, 0); box(g, 60, -236 - 50 * open, 26, 22, BIN.eye, 0); fill(g, 30, -230 - 44 * open, 10, 12, INK); fill(g, 70, -236 - 44 * open, 10, 12, INK);
  for (let k = -80; k < 100; k += 30) { T.poly(g, [[k, -236], [k + 20, -236], [k + 10, -252]]); T.ink(g, '#f4f4ec', 3); }
  g.save(); g.translate(-112, -240); g.rotate(-open * 0.7);
  shaded(g, [[0, 0], [228, 0], [234, -16], [214, -34], [14, -34], [-4, -16]], BIN.lid, [[-10, -40, 250, 10, BIN.lidL]], 6);
  for (let k = 20; k < 220; k += 30) { T.poly(g, [[k, 0], [k + 20, 0], [k + 10, 16]]); T.ink(g, '#f4f4ec', 3); }
  box(g, 96, -50, 40, 18, BIN.dark, 5);
  g.restore();
  g.restore();
}
export function trashCanFront(g, o) {
  const { x, y, s = 1, open = 0.3 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-130, -6, 260, 12);
  for (const wx of [-80, 80]) { box(g, wx - 16, -40, 32, 40, '#2a2a30', 5); fill(g, wx - 10, -34, 6, 28, '#5a5e68'); }
  const BODY = [[-110, -36], [-122, -236], [122, -236], [110, -36]];
  shaded(g, BODY, BIN.body, [[-130, -240, 260, 14, BIN.light], [-130, -240, 30, 220, BIN.dark], [-130, -70, 260, 34, BIN.dark], [-60, -220, 12, 140, BIN.dark], [48, -220, 12, 140, BIN.dark]]);
  for (const sx of [-1, 1]) { box(g, sx * 122 - (sx > 0 ? 0 : 26), -196, 26, 50, BIN.dark, 5); }
  box(g, -40, -150, 80, 50, '#f4f4ec', 4); T.poly(g, [[-14, -112], [0, -138], [14, -112]]); T.ink(g, null, 5); T.line(g, [[-20, -126], [-8, -140]], 5, INK); T.line(g, [[8, -140], [20, -126]], 5, INK);
  const gap = 20 + 50 * open;
  T.poly(g, [[-120, -236], [120, -236], [120, -236 - gap], [-120, -236 - gap]]); T.ink(g, BIN.inside, 0);
  for (let k = -110; k < 110; k += 32) { T.poly(g, [[k, -236], [k + 22, -236], [k + 11, -248]]); T.ink(g, '#f4f4ec', 3); T.poly(g, [[k, -236 - gap], [k + 22, -236 - gap], [k + 11, -224 - gap]]); T.ink(g, '#f4f4ec', 3); }
  for (const ex of [-62, 22]) { box(g, ex, -236 - gap + 14, 40, gap - 26, BIN.eye, 4); fill(g, ex + 14, -236 - gap + 18, 14, gap - 34, INK); }
  shaded(g, [[-130, -236 - gap], [130, -236 - gap], [130, -258 - gap], [110, -276 - gap], [-110, -276 - gap], [-130, -258 - gap]], BIN.lid, [[-140, -282 - gap, 280, 10, BIN.lidL]], 6);
  box(g, -26, -296 - gap, 52, 22, BIN.dark, 5);
  g.restore();
}

const HY = { body: '#e8403a', dark: '#b42a26', light: '#ff7a6a', cap: '#ffd23f', capD: '#d8a420', bolt: '#9aa0aa', water: '#5ab8f0', waterL: '#c8ecff' };
function hydrantBody(g, angry) {
  box(g, -90, -40, 180, 40, HY.dark, 6); fill(g, -84, -36, 168, 8, HY.body);
  const B = [[-66, -40], [-70, -210], [70, -210], [66, -40]];
  shaded(g, B, HY.body, [[-80, -214, 160, 14, HY.light], [-80, -214, 26, 180, HY.dark], [-80, -70, 160, 30, HY.dark]]);
  box(g, -84, -230, 168, 28, HY.cap, 6); fill(g, -78, -226, 156, 6, '#fff0a0');
  T.poly(g, [[-70, -230], [-50, -270], [-20, -286], [20, -286], [50, -270], [70, -230]]); T.ink(g, HY.cap, 6); fill(g, -40, -276, 50, 8, '#fff0a0');
  T.poly(g, [[-18, -286], [-12, -312], [12, -312], [18, -286]]); T.ink(g, HY.bolt, 5);
  for (const yy of [-180, -66]) for (const xx of [-56, 44]) box(g, xx, yy, 12, 12, HY.bolt, 3);
  const bd = angry ? 14 : 4;
  for (const [ex, sx] of [[-50, -1], [12, 1]]) { box(g, ex, -170, 38, 32, '#ffffff', 4); fill(g, ex + 12 + (sx > 0 ? 4 : 0), -164, 14, 20, INK); T.poly(g, [[ex - 4, -182 - (sx < 0 ? 0 : bd)], [ex + 42, -182 - (sx < 0 ? bd : 0)], [ex + 42, -172 - (sx < 0 ? bd : 0)], [ex - 4, -172 - (sx < 0 ? 0 : bd)]]); T.ink(g, INK, 0); }
  box(g, -24, -116, 48, 14, INK, 0);
}
export function hydrantFront(g, o) {
  const { x, y, s = 1, angry = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-110, -6, 220, 12);
  for (const sx of [-1, 1]) { box(g, sx * 66 - (sx > 0 ? 0 : 34), -160, 34, 44, HY.body, 6); oct(g, sx * 108, -138, 24, HY.cap, 5); oct(g, sx * 108, -138, 10, HY.capD, 0); }
  hydrantBody(g, angry);
  oct(g, 0, -88, 26, HY.cap, 5); box(g, -8, -96, 16, 16, HY.capD, 0);
  g.restore();
}
// spray 0..1: a jet of water blocks from the side nozzle that pushes the hero back
export function hydrantSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, spray = 0, angry = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,60,.25)'; g.fillRect(-110, -6, 220, 12);
  hydrantBody(g, angry || spray);
  box(g, 66, -164, 40, 48, HY.body, 6); fill(g, 70, -160, 32, 8, HY.light);
  if (spray) {
    const len = 520 * spray;
    for (let k = 0; k < len; k += 46) { const wob = Math.sin(t * 20 + k * 0.05) * 6, h = 34 + k * 0.05; box(g, 110 + k, -140 - h / 2 + wob + k * 0.08, 48, h, HY.water, 4); fill(g, 114 + k, -136 - h / 2 + wob + k * 0.08, 40, 6, HY.waterL); }
    for (const [dx, dy] of [[80, -40], [200, 10], [330, -10], [440, 30]]) { if (dx < len) box(g, 110 + dx, -140 + dy + ((t * 200 + dx) % 60), 14, 14, HY.water, 3); }
    T.poly(g, [[106, -170], [130, -184], [130, -96], [106, -110]]); T.ink(g, HY.waterL, 4);
  } else { oct(g, 118, -140, 26, HY.cap, 5); oct(g, 118, -140, 10, HY.capD, 0); }
  box(g, -100, -162, 34, 44, HY.body, 6); oct(g, -100, -140, 22, HY.cap, 5);
  g.restore();
}

// ---------- level 21 «Під мостом»: two paths, the deck above (gems) and the embankment below (puddles, rats) ----------
const BR = { steel: '#3a6ea8', steelL: '#5a90c8', steelD: '#2a4e7a', stone: '#8a8478', stoneL: '#a8a294', stoneD: '#686256', water: '#3a7ab0', waterL: '#6aaad8', waterD: '#2a5a88' };
function stonePier(g, x, top, w, bottom) {
  shaded(g, [[x, top], [x + w, top], [x + w, bottom], [x, bottom]], BR.stone, [[x, top, 20, bottom - top, BR.stoneL], [x + w - 26, top, 26, bottom - top, BR.stoneD]], 6);
  g.save(); g.beginPath(); g.rect(x, top, w, bottom - top); g.clip();
  for (let y = top + 6; y < bottom; y += 44) for (let k = ((y - top) / 44) % 2 ? -30 : 0; k < w; k += 64) { box(g, x + k + 4, y, 58, 38, BR.stone, 3); fill(g, x + k + 8, y + 4, 50, 6, BR.stoneL); }
  g.restore(); T.poly(g, [[x, top], [x + w, top], [x + w, bottom], [x, bottom]]); T.ink(g, null, 6);
  shaded(g, [[x - 16, top - 24], [x + w + 16, top - 24], [x + w + 16, top], [x - 16, top]], BR.stoneL, [[x - 16, top - 6, w + 32, 6, BR.stoneD]], 6);
  // walk-through passage at the bottom so the lower path goes on under the pier: a stepped (block) arch
  const pw = w - 70, px = x + 35, ph = 330, py = bottom - ph;
  const ARCH = [[px, bottom], [px, py + 60], [px + 20, py + 60], [px + 20, py + 30], [px + 50, py + 30], [px + 50, py], [px + pw - 50, py], [px + pw - 50, py + 30], [px + pw - 20, py + 30], [px + pw - 20, py + 60], [px + pw, py + 60], [px + pw, bottom]];
  shaded(g, ARCH, '#1a1a22', [[px, py, pw, 40, '#2a2a34'], [px + pw * 0.3, py + 80, pw * 0.4, ph, '#3a4a5a']], 6);
  for (let k = 0; k < 6; k++) fill(g, px + pw * 0.3 + 6, py + 100 + k * 36, pw * 0.4 - 12, 4, '#4a5a6a');
}
export function bridgeScene(g, t, deckY, groundY) {
  skyCity(g, t); farCity(g, t, deckY + 220);
  // river behind the embankment
  shaded(g, [[-10, deckY + 230], [1930, deckY + 230], [1930, groundY], [-10, groundY]], BR.water, [[-10, deckY + 230, 1940, 10, BR.waterL]], 0);
  for (let i = 0; i < 18; i++) { const wx = (i * 137 + t * 40) % 2000 - 40, wy = deckY + 270 + (i % 5) * 40; fill(g, wx, wy, 60, 6, BR.waterL); }
  // embankment wall behind the lower path
  shaded(g, [[-10, groundY - 160], [1930, groundY - 160], [1930, groundY], [-10, groundY]], BR.stoneD, [[-10, groundY - 160, 1940, 12, BR.stone]], 6);
  for (let y = groundY - 146; y < groundY; y += 36) for (let k = ((y - groundY) / 36) % 2 ? -40 : 0; k < 1930; k += 80) { box(g, k + 4, y, 72, 30, BR.stoneD, 3); fill(g, k + 8, y + 4, 64, 5, BR.stone); }
  // shadow under the deck
  g.save(); g.fillStyle = linGrad(g, 0, deckY + 90, 0, groundY, ['rgba(10,16,30,.55)', 'rgba(10,16,30,.15)']); g.fillRect(-10, deckY + 90, 1940, groundY - deckY - 90); g.restore();
  for (const px of [260, 1380]) stonePier(g, px, deckY + 120, 220, groundY);
  // cross bracing under the deck between the piers
  for (let x = 480; x < 1380; x += 150) { T.line(g, [[x, deckY + 96], [x + 150, deckY + 200]], 10, BR.steelD); T.line(g, [[x + 150, deckY + 96], [x, deckY + 200]], 10, BR.steelD); }
  fill(g, 480, deckY + 196, 900, 10, BR.steelD);
  // arch truss above the deck
  const archH = Math.min(260, deckY - 50), arch = x => deckY - archH * Math.sin(Math.max(0, Math.min(1, (x - 200) / 1520)) * Math.PI);
  for (let x = 200; x < 1720; x += 76) { const a = arch(x), b = arch(x + 76); T.poly(g, [[x, a - 16], [x + 76, b - 16], [x + 76, b + 10], [x, a + 10]]); T.ink(g, BR.steel, 5); fill(g, x + 4, a - 12, 70, 6, BR.steelL); }
  for (let x = 276; x < 1700; x += 152) { const a = arch(x); if (deckY - a > 30) { box(g, x - 7, a + 8, 14, deckY - a - 8, BR.steelD, 4); } }
  // lamps and railing on the deck
  for (let x = 0; x < 1920; x += 40) fill(g, x, deckY - 30, 6, 30, '#2a3a50'); fill(g, -10, deckY - 36, 1940, 8, '#2a3a50');
  const lh = Math.min(170, deckY - 40); for (const lx of [120, 860, 1800]) { box(g, lx, deckY - lh, 12, lh, '#2a3a50', 4); box(g, lx - 20, deckY - lh - 20, 52, 22, '#fff0b0', 4); glow(g, lx + 6, deckY - lh - 10, 70, '#fff0b0', 0.3); }
  // embankment wall with a drain pipe dripping into the puddles
  box(g, 600, groundY - 130, 70, 50, '#6a6e78', 5); oct(g, 635, groundY - 105, 18, '#2a2e34', 4);
  for (let i = 0; i < 3; i++) { const f = (t * 1.3 + i / 3) % 1; fill(g, 630, groundY - 86 + f * 80, 10, 14, BR.waterL); }
  dimBg(g);
}
// puddle on the lower path: a flat stepped pool, ripples move
export function puddle(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, [[-120, 0], [-120, -10], [-80, -14], [-76, -22], [70, -22], [74, -14], [120, -10], [120, 0]], BR.water, [[-130, -26, 260, 8, BR.waterL]], 5);
  const f = (t * 0.8) % 1; fill(g, -40 - f * 30, -16, 80 + f * 60, 4, BR.waterL);
  g.restore();
}
// exit pad under a light shaft: a lit floor plate with rising block chevrons (an icon, no words)
export function exitPad(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, bevPts(-70, -16, 140, 16, 6), '#5a5e68', [[-74, -20, 148, 6, '#9aa0aa']], 5); glow(g, 0, -10, 90, '#fff6c8', 0.5);
  for (let i = 0; i < 3; i++) { const f = (t * 1.2 + i / 3) % 1, yy = -40 - f * 120; g.save(); g.globalAlpha = 1 - f; T.poly(g, [[-30, yy + 20], [0, yy - 10], [30, yy + 20], [30, yy + 34], [0, yy + 4], [-30, yy + 34]]); T.ink(g, '#ffe678', 4); g.restore(); }
  g.restore();
}

// flooded sewer tunnel (swim zone): murky water over brick, shafts of light from the open manholes in the ceiling
export function floodedSewer(g, t, h = 1080, holes = []) {
  sewerCavern(g, t, h, [], false);
  g.save(); g.fillStyle = linGrad(g, 0, 0, 0, h, ['rgba(40,120,110,.45)', 'rgba(10,50,44,.7)']); g.fillRect(0, 0, 1920, h); g.restore();
  for (let i = 0; i < 26; i++) { const x = (i * 173) % 1920, y = (i * 97 + t * 20) % h; fill(g, x, y, 6, 6, 'rgba(180,240,220,.35)'); }
  for (const hx of holes) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25; T.poly(g, [[hx - 60, 0], [hx + 60, 0], [hx + 180, h], [hx - 180, h]]); g.fillStyle = linGrad(g, 0, 0, 0, h, ['#d8fff0', 'rgba(216,255,240,0)']); g.fill(); g.restore(); }
  // surface wobble just under the ceiling
  for (let x = -20; x < 1940; x += 60) fill(g, x + Math.sin(t * 3 + x * 0.05) * 6, 210, 40, 6, 'rgba(200,255,240,.35)');
  dimBg(g, 'rgba(20,60,56,.25)');
}
// air pipe on the floor: a short block pipe with a grate cap; square bubbles rise and refill the hero's air
export function airPipe(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  shaded(g, [[-30, 0], [-30, -90], [30, -90], [30, 0]], '#7a7e88', [[-34, -94, 14, 94, '#a8acb6'], [16, -94, 18, 94, '#5a5e68']], 6);
  shaded(g, bevPts(-44, -116, 88, 28, 8), '#5a5e68', [[-48, -120, 96, 8, '#8a8e98']], 6); for (const k of [-26, -6, 14]) fill(g, k, -112, 10, 20, '#2a2e34');
  for (let i = 0; i < 9; i++) { const f = (t * 0.9 + i / 9) % 1, sz = 12 + (i % 3) * 8, bx = Math.sin(f * 9 + i) * 18 - sz / 2; g.save(); g.globalAlpha = 0.95 - f * 0.6; box(g, bx, -130 - f * 620 - sz, sz, sz, '#d8fff4', 3); fill(g, bx + 3, -127 - f * 620 - sz, sz * 0.35, sz * 0.35, '#ffffff'); g.restore(); }
  glow(g, 0, -140, 80, '#bff8ff', 0.35);
  g.restore();
}

// ---------- underwater foes for the flooded tunnel ----------
// rat swimming in zig-zags: the street rat tilted, legs paddling, a trail of square bubbles from the nose
export function ratSwim(g, o) {
  const { x, y, s = 1, t = 0, facing = 1 } = o, tilt = Math.sin(t * 5) * 0.18;
  g.save(); g.translate(x, y); g.scale(facing, 1); g.rotate(tilt);
  ratSide(g, { x: 0, y: 0, s, t: t * 1.6, facing: 1, walk: 1, swim: 1 });
  for (let i = 0; i < 4; i++) { const f = (t * 1.1 + i / 4) % 1, sz = (8 + i * 3) * s * 2; g.save(); g.globalAlpha = 1 - f; box(g, 250 * s + f * 30 * s, -130 * s - f * 160 * s, sz, sz, '#d8fff4', 3); g.restore(); }
  g.restore();
}
// bag jelly: a lost shopping bag that came alive; handles stick up like ears, torn strips hang like tentacles.
// It drifts up and down and pulses; touching it stings. side = thinner bag seen edge-on
const BAG = { body: '#e8f4f0', shade: '#b8d4cc', light: '#ffffff', strip: '#c8e4dc', eye: '#2a2a32' };
export function bagJelly(g, o) {
  const { x, y, s = 1, t = 0, side = 0 } = o, pulse = Math.sin(t * 4), W = side ? 0.55 : 1;
  g.save(); g.translate(x, y); g.scale(s * W * (1 + pulse * 0.06), s * (1 - pulse * 0.06));
  if (!o.plain) for (let i = 0; i < 5; i++) { const sx = -64 + i * 32, sw = Math.sin(t * 5 + i) * 10; T.poly(g, [[sx - 8, -40], [sx + 8, -40], [sx + 8 + sw, 40], [sx + 2 + sw * 1.4, 90 + (i % 2) * 30], [sx - 6 + sw * 1.4, 90 + (i % 2) * 30], [sx - 8 + sw, 40]]); T.ink(g, BAG.strip, 4); }
  g.save(); g.globalAlpha = 0.92;
  const B = o.plain ? [[-96, -20], [-100, -150], [-80, -200], [80, -200], [100, -150], [96, -20], [70, -6], [40, -18], [0, -8], [-40, -18], [-70, -6]] : [[-92, -40], [-100, -150], [-80, -200], [80, -200], [100, -150], [92, -40], [60, -20], [30, -40], [0, -18], [-30, -40], [-60, -20]];
  shaded(g, B, BAG.body, [[-110, -210, 40, 200, BAG.shade], [60, -210, 50, 200, BAG.shade], [-110, -200, 220, 12, BAG.light]], 6);
  if (o.plain) { for (const [a1, b1, a2, b2] of [[-60, -170, -30, -60], [20, -150, 50, -50], [-10, -120, 10, -40]]) T.line(g, [[a1, b1], [a2, b2]], 4, BAG.shade); }
  g.restore();
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 40, -198], [sx * 40, -258], [sx * 72, -258], [sx * 72, -198], [sx * 60, -198], [sx * 60, -244], [sx * 52, -244], [sx * 52, -198]]); T.ink(g, BAG.body, 5); }
  T.poly(g, [[-40, -150], [-10, -170], [10, -130], [40, -150], [20, -110], [-20, -110]]); T.ink(g, '#ff9a8a', 0); g.globalAlpha = 1;
  if (o.plain) { g.restore(); return; }
  if (!side) { for (const ex of [-46, 16]) { box(g, ex, -150, 30, 30, '#ffffff', 4); fill(g, ex + 10, -142, 12, 16, BAG.eye); } box(g, -20, -96, 40, 12, BAG.eye, 0); }
  else { box(g, 40, -150, 30, 30, '#ffffff', 4); fill(g, 54, -142, 12, 16, BAG.eye); box(g, 50, -96, 30, 12, BAG.eye, 0); }
  g.restore();
}
// pipe catfish: lives in a wall pipe; out = how far it lunges (0 hidden .. 1 fully out). Side view faces +x.
const CAT = { body: '#6a7a5a', dark: '#4a5a3e', light: '#8a9a72', belly: '#c8c49a', lip: '#d88a7a' };
export function pipeCatfish(g, o) {
  const { x, y, s = 1, t = 0, out = 1, facing = 1, front = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (front) {
    oct(g, 0, -110, 110, '#5a5e68', 7); oct(g, 0, -110, 86, '#14181c', 0);
    const k = 0.4 + out * 0.6; g.save(); g.translate(0, -110); g.scale(k, k);
    shaded(g, bevPts(-90, -70, 180, 140, 30), CAT.body, [[-94, -74, 188, 14, CAT.light], [-94, 30, 188, 44, CAT.belly]], 6);
    for (const ex of [-66, 36]) { box(g, ex, -44, 30, 28, '#fff6c0', 4); fill(g, ex + 10, -38, 12, 16, INK); }
    box(g, -50, 4, 100, 26, CAT.lip, 5); fill(g, -40, 12, 80, 8, '#5a2a2a');
    for (const sx of [-1, 1]) { T.line(g, [[sx * 50, 10], [sx * 120, 30], [sx * 150, 70]], 6, CAT.dark); T.line(g, [[sx * 50, 24], [sx * 110, 60]], 5, CAT.dark); }
    g.restore();
  } else {
    const ext = out * 260;
    g.save(); g.beginPath(); g.rect(0, -260, 600, 300); g.clip();
    const B = [[-40, -60], [-40, -170], [ext + 20, -170], [ext + 80, -150], [ext + 100, -110], [ext + 80, -70], [ext + 20, -56]];
    shaded(g, B, CAT.body, [[-50, -180, ext + 160, 14, CAT.light], [-50, -86, ext + 160, 30, CAT.belly]], 6);
    for (let k = 20; k < ext - 40; k += 56) fill(g, k, -150, 30, 8, CAT.dark);
    T.poly(g, [[ext - 60, -170], [ext - 20, -200], [ext + 10, -170]]); T.ink(g, CAT.dark, 5);
    box(g, ext + 30, -150, 30, 28, '#fff6c0', 4); fill(g, ext + 42, -144, 12, 16, INK); fill(g, ext + 24, -158, 40, 8, INK);
    T.poly(g, [[ext + 60, -96], [ext + 102, -100], [ext + 98, -80], [ext + 60, -78]]); T.ink(g, '#5a2a2a', 5); fill(g, ext + 66, -96, 30, 6, CAT.lip);
    T.line(g, [[ext + 90, -104], [ext + 150, -96], [ext + 170, -60]], 6, CAT.dark); T.line(g, [[ext + 90, -86], [ext + 140, -50]], 5, CAT.dark);
    g.restore();
    shaded(g, [[-60, -200], [20, -200], [20, -30], [-60, -30]], '#5a5e68', [[-64, -204, 18, 178, '#7a7e88'], [0, -204, 24, 178, '#3a3e48']], 7);
    box(g, 10, -214, 26, 198, '#7a7e88', 6); for (const yy of [-190, -60]) box(g, 4, yy, 38, 20, '#5a5e68', 4);
    for (let i = 0; i < 3; i++) { const f = (t + i / 3) % 1; g.save(); g.globalAlpha = 1 - f; box(g, ext + 120 + f * 20, -140 - f * 100, 12, 12, '#d8fff4', 3); g.restore(); }
  }
  g.restore();
}
// open tin can drifting in the water: block can with a ribbed side, a fish label, the lid bent up on a hinge
export function tinCan(g, o) {
  const { x, y, s = 1, rot = 0 } = o; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const B = [[-60, -10], [-60, -120], [60, -120], [60, -10]];
  shaded(g, B, '#c8ccd4', [[-64, -124, 18, 118, '#eef0f6'], [40, -124, 24, 118, '#9aa0aa'], [-64, -96, 128, 50, '#e8604a']], 6);
  for (const yy of [-110, -20]) fill(g, -56, yy, 112, 5, '#9aa0aa');
  T.poly(g, [[-30, -72], [10, -88], [30, -72], [10, -56]]); T.ink(g, '#ffd23f', 3); T.poly(g, [[30, -72], [44, -84], [44, -60]]); T.ink(g, '#ffd23f', 3); fill(g, -18, -76, 6, 6, INK);
  shaded(g, [[-60, -120], [60, -120], [52, -134], [-52, -134]], '#3a3e48', [], 5);
  g.save(); g.translate(-60, -126); g.rotate(-1.1); shaded(g, [[0, -8], [120, -8], [120, 8], [0, 8]], '#d8dce6', [[0, -8, 120, 5, '#ffffff']], 5); for (let k = 8; k < 116; k += 18) T.poly(g, [[k, 8], [k + 9, 16], [k + 18, 8]]), T.ink(g, '#d8dce6', 3); g.restore();
  g.restore();
}

// junk throne: brick steps, a pallet base, a torn red car seat, a tyre-stack armrest and a tin-can armrest,
// a backrest of planks and a bent road sign, a manhole-lid crown on top, a bottle-cap garland and odd junk
function tyre(g, x, y, r) { oct(g, x, y, r, '#2a2a30', 6, r * 0.42); oct(g, x, y - 2, r * 0.55, '#1a1a20', 0, r * 0.2); for (let k = -0.8; k <= 0.8; k += 0.4) fill(g, x + k * r - 4, y - r * 0.34, 8, 8, '#4a4a52'); }
export function junkThrone(g, tx, gy, t = 0) {
  // brick steps
  for (const [w, h] of [[420, 30], [360, 30]]) {}
  shaded(g, [[tx - 210, gy - 30], [tx + 210, gy - 30], [tx + 210, gy], [tx - 210, gy]], C.brick, [[tx - 210, gy - 30, 420, 6, C.brickL]], 5);
  for (let k = -200; k < 200; k += 50) fill(g, tx + k, gy - 24, 4, 22, C.brickD);
  shaded(g, [[tx - 180, gy - 60], [tx + 180, gy - 60], [tx + 180, gy - 30], [tx - 180, gy - 30]], C.brick, [[tx - 180, gy - 60, 360, 6, C.brickL]], 5);
  for (let k = -160; k < 180; k += 50) fill(g, tx + k + 20, gy - 54, 4, 22, C.brickD);
  // pallet base
  const py = gy - 140;
  shaded(g, [[tx - 160, py], [tx + 160, py], [tx + 160, gy - 60], [tx - 160, gy - 60]], '#b88a4a', [[tx - 160, py, 320, 8, '#d8aa6a'], [tx - 160, gy - 74, 320, 14, '#8a5a2a']], 6);
  for (const yy of [py + 22, py + 50]) fill(g, tx - 156, yy, 312, 4, '#8a5a2a');
  for (const k of [-150, -6, 136]) box(g, tx + k, py + 54, 18, 26, '#6a4220', 4);
  for (const k of [-120, -40, 40, 120]) { fill(g, tx + k, py + 10, 6, 6, '#5a5e68'); fill(g, tx + k, py + 38, 6, 6, '#5a5e68'); }
  // backrest: planks and a bent road sign
  const by = py - 300;
  for (const [k, h, c] of [[-90, 290, '#9a6a3a'], [-40, 320, '#a87a4a'], [10, 300, '#8a5a2a'], [60, 280, '#9a6a3a']]) { shaded(g, [[tx + k, py - h + 20], [tx + k + 46, py - h + 10], [tx + k + 46, py], [tx + k, py]], c, [[tx + k, py - h, 10, h, 'rgba(255,255,255,.15)']], 5); fill(g, tx + k + 18, py - h + 40, 8, 8, '#5a5e68'); }
  g.save(); g.translate(tx + 20, by + 120); g.rotate(0.12); shaded(g, bevPts(-70, -50, 140, 90, 12), '#3a8ae8', [[-74, -54, 148, 10, '#8ac4ff']], 6); box(g, -50, -30, 100, 50, '#ffffff', 0); T.poly(g, [[-30, -6], [10, -26], [10, -14], [36, -14], [36, 2], [10, 2], [10, 14]]); T.ink(g, '#3a8ae8', 3); g.restore();
  // manhole-lid crown on top with bent-nail spikes and a bottle-cap gem
  const cy = by - 10;
  for (let k = 0; k < 5; k++) { const x = tx - 80 + k * 40, h = 44 + (k % 2) * 26; T.poly(g, [[x - 10, cy], [x + 10, cy], [x + 3, cy - h], [x - 3, cy - h]]); T.ink(g, '#9aa0aa', 4); }
  oct(g, tx, cy + 22, 96, '#6a6e78', 6, 34); oct(g, tx, cy + 18, 80, '#5a5e68', 0, 26);
  for (let k = -64; k < 70; k += 22) fill(g, tx + k, cy + 6, 8, 26, '#464a54');
  oct(g, tx, cy + 18, 22, '#e8403a', 5); oct(g, tx - 6, cy + 12, 7, '#ffb8a8', 0); glow(g, tx, cy + 18, 70, '#ff6a5a', 0.45);
  // seat: a torn red car-seat cushion with stitches and stuffing
  shaded(g, bevPts(tx - 120, py - 70, 240, 76, 18), '#c8403a', [[tx - 124, py - 74, 248, 12, '#e8605a'], [tx - 124, py - 12, 248, 18, '#962a24']], 6);
  for (let k = -100; k < 100; k += 20) fill(g, tx + k, py - 36, 10, 4, '#962a24');
  box(g, tx + 40, py - 60, 40, 26, '#4a8ac0', 4); for (let k = 0; k < 40; k += 10) fill(g, tx + 42 + k, py - 64, 4, 8, INK);
  T.poly(g, [[tx - 70, py - 64], [tx - 40, py - 74], [tx - 20, py - 60], [tx - 44, py - 52]]); T.ink(g, '#f4f0e0', 4);
  // left armrest: two tyres; right armrest: tin cans
  tyre(g, tx - 160, py - 6, 56); tyre(g, tx - 160, py - 60, 50);
  for (const [k, yy, c] of [[150, py - 64, '#e8604a'], [150, py - 128, '#4ab04a']]) { shaded(g, [[tx + k - 40, yy], [tx + k + 40, yy], [tx + k + 40, yy + 64], [tx + k - 40, yy + 64]], '#c8ccd4', [[tx + k - 44, yy + 18, 88, 28, c], [tx + k - 44, yy - 4, 14, 72, '#eef0f6'], [tx + k + 26, yy - 4, 18, 72, '#9aa0aa']], 5); box(g, tx + k - 40, yy - 8, 80, 10, '#9aa0aa', 4); }
  // bottle-cap garland across the backrest
  for (let i = 0; i <= 8; i++) { const x = tx - 110 + i * 27, y = by + 210 + Math.sin(i / 8 * Math.PI) * 30; oct(g, x, y, 9, ['#e8403a', '#ffd23f', '#3a8ae8'][i % 3], 3); }
  T.line(g, [[tx - 110, by + 210], [tx - 2, by + 240], [tx + 106, by + 210]], 2, '#3a3a44');
  // junk around the base: a cone on the top spike, a fish bone, a banana peel, crumpled paper
  g.save(); g.translate(tx + 80, cy - 62); g.rotate(0.25); cone(g, { x: 0, y: 0, s: 0.36 }); g.restore();
  T.line(g, [[tx - 230, gy - 12], [tx - 170, gy - 12]], 6, '#e8e8f0'); for (const k of [-220, -205, -190]) T.line(g, [[tx + k, gy - 22], [tx + k + 6, gy - 2]], 4, '#e8e8f0'); T.poly(g, [[tx - 170, gy - 12], [tx - 150, gy - 24], [tx - 150, gy]]); T.ink(g, '#e8e8f0', 4);
  T.poly(g, [[tx + 200, gy - 6], [tx + 220, gy - 30], [tx + 232, gy - 10], [tx + 250, gy - 26], [tx + 246, gy - 2]]); T.ink(g, '#ffd23f', 4);
  shaded(g, bevPts(tx + 260, gy - 34, 40, 34, 8), '#f4f4ec', [[tx + 260, gy - 34, 40, 6, '#ffffff']], 4); T.line(g, [[tx + 266, gy - 20], [tx + 292, gy - 14]], 3, '#9aa0aa');
}

// boss arena: the Rat King's throne hall under the city. A big brick vault, a throne of junk (tyre, crates,
// cans, a cone), rag banners with a lid-crown sign, bent street lamps as torches, manholes in the ceiling.
export function throneHall(g, t, groundY = 960, holes = [], tx = 960) {
  sewerCavern(g, t, 1080, [], false);
  // rag banners with the king's sign
  for (const bx of [140, 1720]) {
    box(g, bx - 70, 140, 140, 12, '#5a3a2a', 4);
    const B = [[bx - 60, 152], [bx + 60, 152], [bx + 60, 430], [bx + 30, 400], [bx, 440], [bx - 30, 400], [bx - 60, 430]];
    shaded(g, B, '#5a3a72', [[bx - 64, 150, 24, 300, '#432a58'], [bx + 20, 200, 34, 30, '#c08a4a']], 6);
    oct(g, bx, 260, 34, '#6a6e78', 5); for (const k of [-20, 0, 20]) T.poly(g, [[bx + k - 8, 232], [bx + k + 8, 232], [bx + k, 206]]), T.ink(g, '#9aa0aa', 3); oct(g, bx, 262, 10, '#e8403a', 0);
  }
  // bent street lamps as torches, greenish light
  for (const lx of [560, 1360]) { box(g, lx, groundY - 300, 14, 300, '#3a3a44', 4); T.poly(g, [[lx, groundY - 300], [lx + 14, groundY - 300], [lx + 60, groundY - 360], [lx + 46, groundY - 370]]); T.ink(g, '#3a3a44', 4); box(g, lx + 34, groundY - 380, 40, 22, '#d8ff9a', 4); glow(g, lx + 54, groundY - 360, 120, '#b8ff7a', 0.35); }
  junkThrone(g, tx, groundY, t);
  // ceiling manholes the king uses (a lid glints, steam drifts)
  for (const hx of holes) { box(g, hx - 60, 0, 120, 30, '#2a2e34', 6); oct(g, hx, 12, 44, '#5a5e68', 4, 10); for (let i = 0; i < 3; i++) { const f = (t * 0.6 + i / 3) % 1; g.save(); g.globalAlpha = 0.5 * (1 - f); box(g, hx - 20 + (i - 1) * 24, 30 + f * 120, 30 + f * 20, 30 + f * 20, '#e8f4ea', 0); g.restore(); } }
  dimBg(g, 'rgba(20,30,26,.3)');
}
