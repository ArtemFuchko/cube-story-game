// World 11 «Піратське море» (levels 51-55): background layers, tiles, deck props, cannons, ships, foes and the boss Captain Octopus.
// Same build as dinolevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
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
export function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
function blockEye(g, x, y, w, h, iris, look = 0, angry = 0) {
  box(g, x, y, w, h, '#ffffff', 5);
  const iw = w * 0.5, ih = h * 0.74, ix = x + (w - iw) / 2 + look * w * 0.16, iy = y + h * 0.13;
  fill(g, ix, iy, iw, ih, angry ? '#ff4a3a' : iris); fill(g, ix + iw * 0.25, iy + ih * 0.2, iw * 0.5, ih * 0.6, INK); fill(g, ix + 2, iy + 2, iw * 0.3, iw * 0.3, '#ffffff');
}
const shadow = (g, w) => { g.fillStyle = 'rgba(20,30,60,.25)'; g.fillRect(-w / 2, -6, w, 12); };

// ---------- palette: warm deck wood, teal sea, cream sails, gold trim ----------
export const C = {
  sea: '#2f8fb0', seaL: '#7fd0e0', seaD: '#1d6488', seaDD: '#164c6c', foam: '#eaf8f6',
  wood: '#b07a44', woodL: '#d49a5c', woodD: '#7e5230', woodDD: '#5a3820',
  hull: '#8a4a32', hullL: '#a8603e', hullD: '#62321f',
  sail: '#e4d8bc', sailL: '#f2e8d0', sailD: '#c4b496',
  rope: '#d8b46a', ropeD: '#a8843e',
  iron: '#4a505c', ironL: '#7a808c', ironD: '#2c3038',
  sand: '#f0cc84', sandL: '#fae4ae', sandD: '#c89c5c', sandDD: '#a07a44',
  rock: '#8a8e96', rockL: '#aab0b8', rockD: '#62666e', cave: '#4a4650', caveD: '#36323c',
  palm: '#4aa848', palmL: '#7ccc5a', palmD: '#2e7a34', trunk: '#a07a4a', trunkD: '#7a5a34',
  gold: '#ffd23f', goldL: '#fff1a0', goldD: '#d8960e',
  red: '#d04040', redD: '#9a2a2a', flag: '#2a2630' };

// ---------- background layers ----------
// a cool sea haze over every far layer: platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(40,70,96,.28)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
// far gulls: flapping Vs that cross the sky
function farGulls(g, t, list, col = 'rgba(70,90,110,.6)') {
  for (const [x0, y0, k, sp] of list) {
    const x = ((x0 + t * sp) % 2100) - 90, y = y0 + Math.sin(t * 1.4 + k) * 14, f = Math.sin(t * 7 + k) * 10;
    T.line(g, [[x - 28, y - f], [x - 8, y + 4], [x, y], [x + 8, y + 4], [x + 28, y - f]], 6, col);
  }
}
export function seaSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#7fc4e4', '#a6daec', '#d0ecee', '#eef4e2']); g.fillRect(0, 0, 1920, h);
  glow(g, 360, 190, 260, '#fff6c8', 0.5); oct(g, 360, 190, 78, '#fff4cc', 0);
  for (const [x0, y, w] of [[260, 120, 360], [980, 70, 280], [1640, 170, 320], [600, 260, 220]]) {
    const x = ((x0 + t * 16) % 2300) - 200;
    g.save(); g.globalAlpha = 0.7; bev(g, x, y, w, 50, 14, '#ffffff', 0); bev(g, x + w * 0.18, y - 34, w * 0.5, 44, 12, '#ffffff', 0); bev(g, x + w * 0.55, y - 18, w * 0.3, 30, 10, '#ffffff', 0); g.restore();
  }
  farGulls(g, t, [[300, 330, 0, 30], [380, 300, 1.7, 30], [1250, 360, 3.1, 24], [1320, 390, 2.2, 24]]);
}
// a small far ship: hull, two square sails, a pennant; bobs on the waves
export function farShip(g, x, y, s, t, col = '#6a8296', sailc = '#c8d8e0') {
  const bob = Math.sin(t * 2 + x * 0.01) * 4 * s;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  T.poly(g, [[-120, -30], [130, -30], [100, 10], [-96, 10]]); T.ink(g, col, 0);
  fill(g, -4, -210, 8, 182, col);
  for (const [yy, w] of [[-200, 150], [-120, 180]]) { T.poly(g, [[-w / 2, yy], [w / 2, yy], [w / 2 + 10, yy + 70], [-w / 2 - 10, yy + 70]]); T.ink(g, sailc, 0); }
  const fl = Math.sin(t * 5) * 6; T.poly(g, [[4, -212], [50, -204 + fl], [4, -194]]); T.ink(g, col, 0);
  g.restore();
}
// far: horizon, hazy islands with palms, a lighthouse that blinks, small ships sailing across, wave stripes
export function seaFar(g, t, hz = 600) {
  g.fillStyle = linGrad(g, 0, hz, 0, 1080, ['#5aa8c4', '#4a98b8', '#3a88aa']); g.fillRect(0, hz, 1920, 1080 - hz);
  // islands: stepped humps with two palms each
  for (const [x, w, hh, seed] of [[140, 420, 90, 3], [1260, 520, 120, 9]]) {
    const r = rnd(seed); T.poly(g, [[x, hz], [x + w * 0.12, hz - hh * 0.5], [x + w * 0.3, hz - hh * 0.5], [x + w * 0.36, hz - hh], [x + w * 0.66, hz - hh], [x + w * 0.74, hz - hh * 0.55], [x + w * 0.9, hz - hh * 0.55], [x + w, hz]]); T.ink(g, '#86aab4', 0);
    for (let k = 0; k < 2; k++) { const px = x + w * (0.42 + k * 0.18 + r() * 0.04), py = hz - hh, lean = (k ? 1 : -1) * 18; T.line(g, [[px, py], [px + lean * 0.5, py - 60], [px + lean, py - 110]], 9, '#7a9ea8'); for (const a of [-2.6, -2, -1.1, -0.5]) T.line(g, [[px + lean, py - 110], [px + lean + Math.cos(a) * 60, py - 110 - Math.sin(-a) * -26 + 18]], 8, '#7a9ea8'); }
  }
  // lighthouse on the right island, the lamp blinks slowly
  const lx = 1700, ly = hz - 120; T.poly(g, [[lx - 26, ly], [lx + 26, ly], [lx + 16, ly - 150], [lx - 16, ly - 150]]); T.ink(g, '#a4bcc4', 0);
  for (const k of [1, 3]) fill(g, lx - 24 + k * 2, ly - k * 36 - 18, 48 - k * 4, 14, '#c47a7a');
  fill(g, lx - 20, ly - 178, 40, 28, '#8aa0a8'); const blink = (Math.sin(t * 2.2) + 1) / 2; glow(g, lx, ly - 164, 90, '#fff2a0', 0.25 + blink * 0.45);
  // ships sail slowly across the horizon
  farShip(g, ((t * 22 + 600) % 2300) - 200, hz + 8, 0.42, t);
  farShip(g, 1900 - ((t * 14 + 300) % 2300), hz + 4, 0.3, t, '#7890a0', '#d4e0e6');
  // wave stripes drift
  for (let row = 0; row < 7; row++) { const y = hz + 20 + row * row * 9, sp = 10 + row * 6, w = 30 + row * 12; for (let x = -100; x < 2020; x += 170 + row * 20) fill(g, ((x + t * sp + row * 53) % 2140) - 110, y, w, 4 + row * 0.6, 'rgba(200,240,244,.45)'); }
  g.fillStyle = 'rgba(220,240,244,.3)'; g.fillRect(0, hz - 140, 1920, 200);
}
// a hanging lantern that swings a little, with a warm glow
export function lantern(g, x, y, t, len = 60, phase = 0) {
  const a = Math.sin(t * 1.8 + phase) * 0.12, lx = x + Math.sin(a) * len, ly = y + Math.cos(a) * len;
  T.line(g, [[x, y], [lx, ly - 30]], 4, C.ropeD);
  glow(g, lx, ly, 70, '#ffc860', 0.45);
  bev(g, lx - 18, ly - 30, 36, 10, 3, C.ironD, 4); box(g, lx - 15, ly - 20, 30, 34, '#ffd88a', 4); fill(g, lx - 3, ly - 20, 6, 34, C.ironD); bev(g, lx - 18, ly + 14, 36, 10, 3, C.ironD, 4);
}
// a waving pennant on a short pole
export function pennant(g, x, y, t, col = '#3a7ad0', len = 90, dir = 1) {
  const w1 = Math.sin(t * 6) * 8, w2 = Math.sin(t * 6 + 1.2) * 12;
  T.poly(g, [[x, y], [x + dir * len * 0.5, y + 4 + w1], [x + dir * len, y + 18 + w2], [x + dir * len * 0.5, y + 34 + w1], [x, y + 40]]); T.ink(g, col, 5);
}
// our ship behind the deck: a mast with a sail that breathes in the wind, shrouds, lanterns, a flag and the bulwark rail
export function deckMid(g, t, GY) {
  const mx = 1040, top = 40, bulge = Math.sin(t * 1.6) * 14;
  // shrouds: rope ladders from the rail to the mast top
  for (const [x0, x1] of [[760, mx - 10], [1320, mx + 10]]) { for (let k = 0; k < 4; k++) T.line(g, [[x0 + (k - 1.5) * 22, GY - 90], [x1, top + 60]], 4, '#9a7e4e'); for (let k = 1; k < 7; k++) { const f = k / 7; T.line(g, [[x0 - 34 + (x1 - x0 + 34) * f, GY - 90 - (GY - 150 - top) * f], [x0 + 34 + (x1 - x0 - 34) * f, GY - 90 - (GY - 150 - top) * f]], 3, '#9a7e4e'); } }
  shaded(g, [[mx - 22, top], [mx + 22, top], [mx + 26, GY], [mx - 26, GY]], C.wood, [[mx - 26, top, 14, GY, C.woodD], [mx + 10, top, 10, GY, C.woodL]], 5);
  for (const yy of [top + 160, top + 420]) fill(g, mx - 26, yy, 52, 12, C.ironD);
  // two yards with sails
  for (const [yy, w, h] of [[top + 70, 460, 230], [top + 330, 560, 250]]) {
    shaded(g, [[mx - w / 2 - 20, yy - 12], [mx + w / 2 + 20, yy - 12], [mx + w / 2 + 20, yy + 6], [mx - w / 2 - 20, yy + 6]], C.woodD, [], 4);
    T.poly(g, [[mx - w / 2, yy + 6], [mx + w / 2, yy + 6], [mx + w / 2 + 16, yy + h * 0.5], [mx + w / 2 + 6, yy + h], [mx, yy + h + bulge], [mx - w / 2 - 6, yy + h], [mx - w / 2 - 16, yy + h * 0.5]]); T.ink(g, C.sail, 5);
    fill(g, mx - w / 2 + 10, yy + 12, 18, h - 20, C.sailD); for (const k of [-1, 1]) T.line(g, [[mx + k * w * 0.22, yy + 10], [mx + k * w * 0.24, yy + h - 6 + bulge * 0.6]], 3, C.sailD);
    // patch on the lower sail
    if (h > 240) { box(g, mx + 120, yy + 80, 54, 46, '#e6d4a8', 3); }
  }
  pennant(g, mx, top - 10, t, '#3a7ad0', 120);
  // lanterns on a beam, bulwark rail along the deck
  for (const [x, ph] of [[300, 0], [1620, 1.4]]) { T.line(g, [[x - 60, 120], [x + 60, 120]], 10, C.woodD); lantern(g, x, 124, t, 70, ph); }
  fill(g, 0, GY - 96, 1920, 16, C.woodD);
  for (let x = 20; x < 1920; x += 120) box(g, x, GY - 90, 18, 90, C.wood, 4);
  shaded(g, [[0, GY - 110], [1920, GY - 110], [1920, GY - 90], [0, GY - 90]], C.woodL, [], 4);
  // coiled rope and a stack of crates against the rail
  for (let k = 0; k < 3; k++) { T.poly(g, bevPts(480 - 40 + k * 4, GY - 26 - k * 14, 80 - k * 8, 18, 6)); T.ink(g, C.rope, 4); }
  for (const [x, y] of [[1480, GY - 70], [1550, GY - 70], [1515, GY - 140]]) { box(g, x, y, 70, 70, C.woodL, 4); T.line(g, [[x + 6, y + 6], [x + 64, y + 64]], 4, C.woodD); }
  dimBg(g);
}
// near foam line in front of the far sea, used under a ship or a beach
export function surf(g, t, y, col = C.foam) {
  for (let x = -60; x < 1980; x += 120) { const k = Math.sin(t * 2 + x * 0.02) * 8; T.poly(g, [[x, y + 6], [x + 30, y - 8 + k], [x + 70, y - 12 + k], [x + 110, y + 2], [x + 110, y + 12], [x, y + 12]]); T.ink(g, col, 0); }
}
// palm tree: stepped trunk segments, a crown of long leaf blades, coconuts
export function palm(g, x, y, h, lean, t, seed = 1, sc = 1) {
  const n = 7, sw = Math.sin(t * 1.2 + seed) * 6;
  let px = x, py = y;
  for (let k = 0; k < n; k++) { const f = (k + 1) / n, nx = x + lean * f * f + sw * f, ny = y - h * f, w = (34 - k * 2) * sc; seg(g, [px, py], [nx, ny], w, k % 2 ? C.trunk : C.trunkD, 4); px = nx; py = ny; }
  for (const [a, L] of [[-2.9, 150], [-2.3, 170], [-1.6, 120], [-0.9, 170], [-0.25, 150], [-1.25, 90]]) {
    const aa = a + Math.sin(t * 1.5 + seed + a) * 0.05, ex = px + Math.cos(aa) * L * sc, ey = py + Math.sin(aa) * L * 0.5 * sc + 40 * sc, mx2 = px + Math.cos(aa) * L * 0.5 * sc, my2 = py + Math.sin(aa) * L * 0.45 * sc - 10;
    T.poly(g, [[px, py - 8], [mx2, my2 - 18], [ex, ey], [mx2, my2 + 12], [px, py + 8]]); T.ink(g, C.palm, 4); T.line(g, [[px, py], [mx2, my2 - 2], [ex, ey]], 3, C.palmD);
  }
  for (const [a, b] of [[-14, 10], [10, 14]]) oct(g, px + a * sc, py + b * sc, 13 * sc, '#7a5a2e', 4);
}
// island background: far sea, a rocky hill with a cave mouth, palms that sway, a wrecked boat half in the sand
export function islandMid(g, t, GY) {
  T.poly(g, [[1050, GY], [1150, GY - 260], [1260, GY - 300], [1420, GY - 420], [1580, GY - 380], [1700, GY - 300], [1800, GY - 320], [1940, GY - 200], [1940, GY]]); T.ink(g, '#94939a', 5);
  T.poly(g, [[1150, GY - 260], [1260, GY - 300], [1420, GY - 420], [1440, GY - 400], [1300, GY - 270], [1180, GY - 230]]); T.ink(g, '#aaa9b0', 0);
  T.poly(g, [[1440, GY], [1460, GY - 120], [1520, GY - 160], [1600, GY - 140], [1630, GY]]); T.ink(g, '#3c3840', 5);
  for (const [x, y, w] of [[1200, GY - 160, 80], [1660, GY - 230, 60], [1330, GY - 340, 50]]) fill(g, x, y, w, 10, '#7a7980');
  // the wreck: a broken hull on its side with a mast stub
  T.poly(g, [[180, GY], [200, GY - 90], [300, GY - 130], [480, GY - 120], [520, GY - 60], [500, GY]]); T.ink(g, '#8a5e40', 5);
  for (const k of [0, 1, 2]) T.line(g, [[210 + k * 10, GY - 80 + k * 26], [500 - k * 6, GY - 100 + k * 30]], 4, '#6a4430');
  seg(g, [330, GY - 120], [420, GY - 300], 18, '#7a5236', 4); T.poly(g, [[420, GY - 300], [460, GY - 240], [400, GY - 220]]); T.ink(g, '#d8ccb0', 4);
  palm(g, 760, GY, 360, -90, t, 3); palm(g, 960, GY, 300, 70, t, 7, 0.85); palm(g, 1860, GY - 200, 240, -50, t, 11, 0.75);
  for (const [x, y] of [[620, GY - 20], [1040, GY - 16]]) { box(g, x, y - 18, 34, 18, '#f4d0d0', 3); box(g, x + 40, y - 12, 18, 12, '#f0e0b0', 3); }
  dimBg(g, 'rgba(60,80,90,.22)');
}
// the inside of the hull: curved ribs, beams, swinging lanterns, barrels, light rays through the planks
export function holdBg(g, t) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#4a3428', '#3a2820', '#2e2018']); g.fillRect(0, 0, 1920, 1080);
  for (let x = -40; x < 1960; x += 64) fill(g, x, 0, 4, 1080, 'rgba(20,10,6,.35)');
  for (let x = 60; x < 1920; x += 260) { T.poly(g, [[x, 0], [x + 40, 0], [x + 60, 500], [x + 30, 1080], [x - 10, 1080], [x + 18, 500]]); T.ink(g, '#5e4230', 5); fill(g, x + 4, 0, 10, 1080, '#6e5038'); }
  for (const y of [70, 190]) shaded(g, [[0, y], [1920, y], [1920, y + 40], [0, y + 40]], '#6a4a32', [[0, y, 1920, 8, '#84603e']], 5);
  // light from the cracks above slides with the sway of the ship
  const sx = Math.sin(t * 0.9) * 60;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const x of [380, 900, 1420]) { g.fillStyle = linGrad(g, 0, 110, 0, 900, ['rgba(255,220,150,.22)', 'rgba(255,220,150,0)']); T.poly(g, [[x, 110], [x + 30, 110], [x + 140 + sx, 900], [x + 40 + sx, 900]]); g.fill(); }
  g.restore();
  for (const [x, ph] of [[640, 0], [1180, 2], [1720, 1]]) lantern(g, x, 230, t, 60, ph);
  // barrels and sacks stacked along the far wall
  for (const [x, y, s] of [[120, 620, 0.9], [210, 620, 0.9], [165, 520, 0.9], [1780, 640, 0.8]]) barrel(g, { x, y, s, front: 1 });
  dimBg(g, 'rgba(30,20,14,.3)');
}

// ---------- tiles (96 px at scale 1) ----------
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const planks = (base, lite, dark, nails = 1) => {
    box(g, 0, 0, S, S, base, lw);
    for (let k = 0; k < 3; k++) { const yy = k * 32; fill(g, 3, yy + 3, S - 6, 6, lite); fill(g, 3, yy + 26, S - 6, 4, dark); if (k) T.line(g, [[3, yy], [S - 3, yy]], 4, INK); }
    T.line(g, [[48 + (y % 2) * 0, 3], [48, 29]], 4, dark); T.line(g, [[22, 35], [22, 61]], 4, dark); T.line(g, [[70, 67], [70, 93]], 4, dark);
    if (nails) for (const [a, b] of [[10, 16], [86, 16], [34, 48], [60, 48], [10, 80], [86, 80]]) fill(g, a - 3, b - 3, 6, 6, C.ironD);
  };
  const rockBody = (top) => {
    box(g, 0, 0, S, S, C.rock, lw); fill(g, 3, S - 14, S - 6, 11, C.rockD); fill(g, 3, 3, 10, S - 6, C.rockD);
    for (const [a, b, w, h] of [[22, 30, 30, 18], [58, 54, 26, 16], [18, 66, 22, 14]]) { box(g, a, b, w, h, C.rockL, 3); fill(g, a + 2, b + h - 5, w - 4, 3, C.rockD); }
    if (top) { box(g, 0, 0, S, 18, C.rockL, lw); for (const [a, h] of [[10, 10], [44, 14], [74, 8]]) box(g, a, 14, 14, h, C.rockL, 3); }
  };
  if (kind === 'deckTop') { planks(C.wood, C.woodL, C.woodD); fill(g, 3, 3, S - 6, 8, '#e2ae70'); }
  else if (kind === 'deck') planks(C.hull, C.hullL, C.hullD, 0);
  else if (kind === 'hull') {
    planks(C.hull, C.hullL, C.hullD, 0);
    oct(g, 48, 48, 26, C.goldD, 5); oct(g, 48, 48, 17, '#28465a', 4); fill(g, 38, 38, 8, 8, '#9ad0e0');
  } else if (kind === 'crate') {
    box(g, 0, 0, S, S, C.woodL, lw); box(g, 8, 8, S - 16, S - 16, C.wood, 4);
    T.line(g, [[12, 12], [S - 12, S - 12]], 10, INK); T.line(g, [[12, 12], [S - 12, S - 12]], 5, C.woodL);
    for (const [a, b] of [[4, 4], [S - 10, 4], [4, S - 10], [S - 10, S - 10]]) fill(g, a, b, 6, 6, C.ironD);
  } else if (kind === 'rail') {
    // thin rail platform: a top plank on short balusters, half a tile, so it reads as a light walkway
    shaded(g, [[0, 0], [S, 0], [S, 22], [0, 22]], C.woodL, [[0, 0, S, 6, '#e8b67a'], [0, 16, S, 6, C.woodD]], lw);
    for (const a of [12, 44, 76]) box(g, a, 22, 10, 30, C.wood, 4);
    shaded(g, [[0, 52], [S, 52], [S, 62], [0, 62]], C.woodD, [], 4);
  } else if (kind === 'brokenL' || kind === 'brokenR') {
    // deck plank torn open on one side: splinters point into the hole
    g.save(); if (kind === 'brokenR') { g.translate(S, 0); g.scale(-1, 1); }
    const P = [[0, 0], [62, 0], [80, 10], [66, 22], [92, 34], [70, 46], [86, 60], [60, 70], [50, 96], [0, 96]];
    shaded(g, P, C.wood, [[0, 0, S, 8, '#e2ae70'], [0, 26, S, 4, C.woodD], [0, 58, S, 4, C.woodD]], lw);
    T.line(g, [[3, 32], [70, 32]], 4, INK); T.line(g, [[3, 64], [62, 64]], 4, INK);
    for (const [a, b] of [[10, 16], [34, 48], [10, 80]]) fill(g, a - 3, b - 3, 6, 6, C.ironD);
    g.restore();
  } else if (kind === 'hatch') {
    planks(C.wood, C.woodL, C.woodD, 0); fill(g, 3, 3, S - 6, 8, '#e2ae70');
    box(g, 10, 10, S - 20, S - 20, '#5a3820', 5);
    for (let k = 0; k < 4; k++) fill(g, 16 + k * 18, 16, 10, S - 32, '#3a2416');
    for (const yy of [24, 64]) box(g, 8, yy, S - 16, 10, C.iron, 3);
    oct(g, 48, 48, 10, C.goldD, 4);
  } else if (kind === 'beam') {
    shaded(g, [[0, 0], [S, 0], [S, 34], [0, 34]], '#7a5636', [[0, 0, S, 7, '#a07650'], [0, 26, S, 8, '#5a3e26']], lw);
    for (const a of [20, 76]) fill(g, a - 3, 14, 6, 6, C.ironD);
  } else if (kind === 'sandTop' || kind === 'sand') {
    box(g, 0, 0, S, S, C.sand, lw); fill(g, 3, S - 12, S - 6, 9, C.sandD);
    for (const [a, b, w] of [[14, 34, 18], [56, 52, 22], [26, 72, 16], [70, 80, 10]]) { fill(g, a, b, w, 5, C.sandD); fill(g, a + 4, b - 4, w - 6, 4, C.sandL); }
    if (kind === 'sandTop') { box(g, 0, 0, S, 18, C.sandL, lw); for (const [a, w] of [[6, 24], [40, 18], [66, 24]]) bev(g, a, 12, w, 12, 4, C.sandL, 3); box(g, 60, 30, 14, 10, '#f2c0c0', 3); }
  } else if (kind === 'rockTop') rockBody(1);
  else if (kind === 'rock') rockBody(0);
  else if (kind === 'cave') {
    fill(g, 0, 0, S, S, C.cave); for (const [a, b, w, h] of [[8, 10, 34, 22], [52, 38, 36, 20], [14, 62, 30, 24]]) { fill(g, a, b, w, h, C.caveD); fill(g, a, b, w, 4, '#5a5660'); }
  } else if (kind === 'sea' || kind === 'seaTop') {
    // seamless sea body: no outline, so a row of tiles reads as one water surface
    fill(g, 0, 0, S, S, kind === 'seaTop' ? C.sea : C.seaD);
    if (kind === 'seaTop') { const w = Math.sin(t * 3 + x * 0.05) * 5; fill(g, 0, 0, S, 14, C.seaL); fill(g, 0, 14, S, 4, '#5ab8d0'); fill(g, 10 + w, 6, 26, 4, C.foam); fill(g, 56 - w, 4, 22, 4, C.foam); }
    for (const [a, c, w] of [[8, 40, 30], [52, 62, 34], [20, 84, 26]]) fill(g, a, c, w, 5, 'rgba(160,226,240,.45)');
  }
  g.restore();
}

// ---------- deck props ----------
// barrel. front: upright staves with iron hoops. side (rolling): an octagon end with hoop ring, spin turns the stave marks
export function barrel(g, o) {
  const { x, y, s = 1, front = 0, spin = 0, rolling = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (front && !rolling) {
    shadow(g, 110);
    T.poly(g, [[-40, 0], [-50, -40], [-50, -80], [-40, -120], [40, -120], [50, -80], [50, -40], [40, 0]]); T.ink(g, C.wood, 6);
    for (const k of [-24, 0, 24]) T.line(g, [[k, -116], [k * 1.2, -60], [k, -4]], 4, C.woodD);
    fill(g, -46, -110, 14, 100, C.woodD); fill(g, 28, -110, 10, 100, C.woodL);
    for (const yy of [-104, -62, -20]) { T.poly(g, [[-48, yy - 6], [48, yy - 6], [50, yy + 6], [-50, yy + 6]]); T.ink(g, C.iron, 4); fill(g, -44, yy - 4, 88, 3, C.ironL); }
    box(g, -36, -128, 72, 10, C.woodL, 4);
  } else {
    g.translate(0, -52);
    if (!rolling) shadow(g, 0);
    g.save(); g.rotate(spin);
    oct(g, 0, 0, 52, C.wood, 6); oct(g, 0, 0, 40, C.woodL, 4); oct(g, 0, 0, 40, null, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; T.line(g, [[Math.cos(a) * 36, Math.sin(a) * 36], [-Math.cos(a) * 36, -Math.sin(a) * 36]], 4, C.woodD); }
    oct(g, 0, 0, 12, C.ironD, 4);
    g.restore();
    oct(g, 0, 0, 52, null, 6);
    T.poly(g, [[-52, -10], [-46, -32], [-32, -46]], false); g.lineWidth = 8; g.strokeStyle = C.iron; g.stroke();
  }
  g.restore();
}
// motion streaks behind a rolling thing, dir = rolling direction
export function speedLines(g, x, y, dir, len = 90, n = 3) { for (let k = 0; k < n; k++) T.line(g, [[x - dir * 20, y - 30 + k * 26], [x - dir * (20 + len - k * 16), y - 30 + k * 26]], 6, 'rgba(255,255,255,.75)'); }
// a curved arrow showing which way the deck tips now
export function tiltArrow(g, x, y, dir, r = 70) {
  g.save(); g.translate(x, y); g.scale(dir, 1);
  g.beginPath(); g.arc(0, 0, r, -2.4, -0.7); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#ffd23f'; g.stroke();
  const ex = Math.cos(-0.7) * r, ey = Math.sin(-0.7) * r; T.poly(g, [[ex - 6, ey - 26], [ex + 30, ey + 4], [ex - 22, ey + 18]]); T.ink(g, '#ffd23f', 5);
  g.restore();
}
// air bubble pocket under a beam in the hold: a big glossy bubble that wobbles, small ones rise
export function airBubble(g, x, y, r, t) {
  const wob = Math.sin(t * 4) * 3;
  glow(g, x, y, r * 2, '#c8f4ff', 0.35);
  oct(g, x, y, r + wob, 'rgba(190,240,255,.85)', 5, r - wob); oct(g, x + 4, y + 6, (r + wob) * 0.7, 'rgba(140,220,250,.6)', 0, (r - wob) * 0.6);
  fill(g, x - r * 0.5, y - r * 0.55, r * 0.3, r * 0.3, '#ffffff'); fill(g, x - r * 0.2, y - r * 0.62, r * 0.14, r * 0.14, '#ffffff');
  for (let k = 0; k < 3; k++) { const f = (t * 0.6 + k / 3) % 1; g.save(); g.globalAlpha = 1 - f; oct(g, x + (k - 1) * r * 0.6, y + r * 2.4 - f * r * 2.2, 8 + k * 2, 'rgba(210,246,255,.6)', 3); g.restore(); }
}
// water filling the hold: a top surface that leans with the ship, wave dashes, darker deep part
export function holdWater(g, t, level, tilt = 0, x0 = 0, x1 = 1920) {
  const yl = level - tilt * (x0 - 960), yr = level - tilt * (x1 - 960), wv = k => Math.sin(t * 2.4 + k * 0.012) * 8;
  g.save(); T.poly(g, [[x0, yl], ...Array.from({ length: 21 }, (_, i) => { const x = x0 + (x1 - x0) * i / 20; return [x, level - tilt * (x - 960) + wv(x)]; }), [x1, yr], [x1, 1080], [x0, 1080]]);
  g.fillStyle = linGrad(g, 0, level, 0, 1080, ['rgba(60,150,170,.78)', 'rgba(26,80,110,.9)']); g.fill(); g.lineWidth = 6; g.strokeStyle = '#bff0f4'; g.stroke(); g.restore();
  for (let k = 0; k < 9; k++) { const x = x0 + 80 + k * (x1 - x0 - 160) / 8, y = level - tilt * (x - 960) + 40 + (k % 3) * 70; fill(g, x + Math.sin(t * 2 + k) * 10, y, 40, 5, 'rgba(190,240,244,.4)'); }
}
// a rope ladder hanging from a hatch
export function ropeLadder(g, x, y0, y1, t, w = 70) {
  const sw = Math.sin(t * 1.6) * 6;
  T.line(g, [[x - w / 2, y0], [x - w / 2 + sw, y1]], 7, C.ropeD); T.line(g, [[x + w / 2, y0], [x + w / 2 + sw, y1]], 7, C.ropeD);
  for (let yy = y0 + 30; yy < y1; yy += 44) { const f = (yy - y0) / (y1 - y0); box(g, x - w / 2 + sw * f - 4, yy - 7, w + 8, 14, C.woodL, 4); }
}

// ---------- foes (v2: shell plates, scales, feathers, cloth seams and patches) ----------
const alphaFill = (g, x, y, w, h, c, a) => { g.save(); g.globalAlpha = a; fill(g, x, y, w, h, c); g.restore(); };
// short dashed stitches along a polyline
function stitch(g, pts, col = 'rgba(255,255,255,.75)', w = 3) { g.save(); g.setLineDash([7, 6]); T.poly(g, pts, false); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore(); }
function glint(g, x, y, w, h, a = 0.55) { alphaFill(g, x, y, w, h, '#ffffff', a); }
// clip to a shape, run fn, restore: used to lay scales or stripes inside a body
function inside(g, pts, fn) { g.save(); T.poly(g, pts); g.clip(); fn(); g.restore(); }

// a short pirate cutlass: curved blade with a fuller groove and a bright edge, gold guard, wrapped grip, round pommel
export function cutlass(g, x, y, ang, len = 120, sc = 1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc);
  const B = [[-8, 0], [8, 0], [14, -len * 0.5], [10, -len * 0.9], [-2, -len], [-12, -len * 0.82], [-10, -len * 0.4]];
  T.poly(g, B); T.ink(g, '#cfd8e2', 5);
  inside(g, B, () => { fill(g, 2, -len, 14, len, '#a4b0be'); fill(g, -6, -len * 0.92, 4, len * 0.88, '#ffffff'); fill(g, 4, -len * 0.8, 3, len * 0.7, '#8a96a6'); });
  T.poly(g, B); T.ink(g, null, 5);
  fill(g, 8, -len * 0.42, 6, 8, '#8a96a6');
  T.poly(g, [[-26, -2], [26, -2], [22, 10], [-22, 10]]); T.ink(g, C.gold, 4); fill(g, -18, 0, 12, 4, C.goldL);
  box(g, -7, 10, 14, 30, C.woodDD, 4); for (const k of [14, 22, 30]) T.line(g, [[-6, k], [6, k - 5]], 3, '#b08a5a');
  oct(g, 0, 46, 9, C.gold, 4); fill(g, -4, 41, 4, 3, C.goldL);
  g.restore();
}

// ---------- crab with two cutlasses: walks sideways, swings both blades ----------
const CR = { body: '#e0583a', bodyL: '#f48a5a', bodyLL: '#ffb488', bodyD: '#a83a26', bodyDD: '#7a2618', belly: '#f6c08a', bellyD: '#d89a64', eye: '#3a2a1e', band: '#d02828', bandD: '#9a1a1a', barn: '#d8d4c8' };
function crabEye(g, x, y, stalkY, look = 0, angry = 1) {
  seg(g, [x, stalkY], [x, y + 18], 16, CR.bodyD, 4); for (const f of [0.3, 0.65]) fill(g, x - 8, stalkY + (y + 18 - stalkY) * f, 16, 4, CR.bodyDD);
  bev(g, x - 24, y - 26, 48, 48, 10, '#fbf6ea', 5);
  fill(g, x - 9 + look * 6, y - 14, 18, 24, CR.eye); fill(g, x - 7 + look * 6, y - 12, 7, 7, '#ffffff'); fill(g, x + 3 + look * 6, y + 4, 3, 3, '#ffffff');
  if (angry) { T.poly(g, [[x - 24, y - 26], [x + 24, y - 26], [x + 24, y - 20], [x - 24, y - 14]]); T.ink(g, CR.body, 4); }
}
function crabLegs(g, side, t, walk = 1) {
  for (let k = 0; k < 3; k++) {
    const ph = Math.sin(t * 10 + k * 1.3 + side) * 10 * walk, bx = side * (70 + k * 22), kx = side * (120 + k * 26), fx = side * (110 + k * 34), ky = -104 + ph * 0.5;
    seg(g, [bx, -70], [kx, ky], 20, CR.bodyD, 4); seg(g, [kx, ky], [fx, -4], 15, CR.bodyD, 4);
    seg(g, [kx + (fx - kx) * 0.65, ky + (-4 - ky) * 0.65], [fx, -4], 12, CR.bodyDD, 4);
    oct(g, kx, ky, 11, CR.body, 4); fill(g, kx - 5, ky - 6, 5, 4, CR.bodyLL);
  }
}
// a two-part pincer with serrated jaws; the cutlass grip sits between them
function claw(g, x, y, open) {
  const P = bevPts(x - 36, y - 30, 72, 58, 12);
  shaded(g, P, CR.body, [[x - 40, y - 34, 80, 12, CR.bodyL], [x - 40, y + 12, 80, 18, CR.bodyD], [x - 40, y - 34, 12, 70, CR.bodyD]], 5);
  for (const [a, b] of [[-14, -6], [10, 2], [20, -14]]) { oct(g, x + a, y + b, 5, CR.bodyLL, 0); }
  glint(g, x - 24, y - 24, 14, 6);
  const U = [[x - 32, y - 26], [x - 22, y - 66 - open * 10], [x - 2, y - 62 - open * 8], [x - 4, y - 26]];
  T.poly(g, U); T.ink(g, CR.body, 5); fill(g, x - 26, y - 56 - open * 8, 8, 24, CR.bodyL);
  for (let k = 0; k < 3; k++) { const yy = y - 32 - k * 10; T.poly(g, [[x - 4, yy], [x + 4, yy - 4], [x - 4, yy - 8]]); T.ink(g, '#fff6e6', 2); }
  const L = [[x + 6, y - 26], [x + 16, y - 58 + open * 6], [x + 34, y - 54 + open * 6], [x + 32, y - 26]];
  T.poly(g, L); T.ink(g, CR.bodyD, 5); fill(g, x + 24, y - 48 + open * 6, 6, 18, CR.bodyDD);
  for (let k = 0; k < 2; k++) { const yy = y - 32 - k * 10; T.poly(g, [[x + 6, yy], [x - 2, yy - 4], [x + 6, yy - 8]]); T.ink(g, '#fff6e6', 2); }
}
// shell detail shared by front and side: plates, ridge, bumps, spots, barnacles, a scar and a glint
function shellTex(g, B, x0, y0, w, h) {
  inside(g, B, () => {
    fill(g, x0, y0, w, h * 0.16, CR.bodyL); fill(g, x0 + w * 0.12, y0 + h * 0.16, w * 0.5, h * 0.08, CR.bodyLL);
    fill(g, x0, y0 + h * 0.72, w, h * 0.28, CR.bodyD); fill(g, x0, y0 + h * 0.88, w, h * 0.12, CR.bodyDD);
    fill(g, x0, y0, w * 0.1, h, CR.bodyD);
    T.line(g, [[x0 + w * 0.5, y0 + 4], [x0 + w * 0.5, y0 + h * 0.5]], 5, CR.bodyD);
    for (const sd of [-1, 1]) T.line(g, [[x0 + w * 0.5 + sd * 10, y0 + h * 0.55], [x0 + w * (0.5 + sd * 0.28), y0 + h * 0.4], [x0 + w * (0.5 + sd * 0.48), y0 + h * 0.5]], 4, CR.bodyD);
    for (const [a, b, r] of [[0.22, 0.3, 9], [0.74, 0.26, 7], [0.36, 0.58, 6], [0.82, 0.6, 8], [0.6, 0.42, 5]]) { oct(g, x0 + w * a, y0 + h * b, r + 3, CR.bodyD, 0); oct(g, x0 + w * a, y0 + h * b, r, CR.bodyLL, 0); }
    glint(g, x0 + w * 0.16, y0 + h * 0.12, w * 0.16, 7, 0.7); glint(g, x0 + w * 0.36, y0 + h * 0.12, 10, 7, 0.7);
  });
  for (let k = 0; k < 6; k++) { const bx = x0 + w * (0.1 + k * 0.16); T.poly(g, [[bx - 9, y0 + 6], [bx, y0 - 9], [bx + 9, y0 + 6]]); T.ink(g, CR.body, 4); fill(g, bx - 3, y0 - 3, 4, 5, CR.bodyLL); }
  // barnacles on the left plate
  for (const [a, b, r] of [[0.16, 0.48, 10], [0.24, 0.6, 8], [0.11, 0.62, 6]]) { oct(g, x0 + w * a, y0 + h * b, r, CR.barn, 3); fill(g, x0 + w * a - 3, y0 + h * b - 2, 6, 5, '#8a8478'); }
  // an old sword scratch on the right plate
  for (const k of [0, 12, 24]) T.line(g, [[x0 + w * 0.66 + k, y0 + h * 0.2], [x0 + w * 0.72 + k, y0 + h * 0.5]], 4, CR.bodyLL);
}
function bandana(g, pts, x0, x1, ytop, knotX, knotDir) {
  T.poly(g, pts); T.ink(g, CR.band, 5);
  inside(g, pts, () => { for (let x = x0 + 10; x < x1; x += 30) for (let yy = ytop + 6; yy < ytop + 26; yy += 14) fill(g, x + ((yy / 14) % 2) * 12, yy, 8, 8, '#ffffff'); fill(g, x0, ytop + 18, x1 - x0, 8, CR.bandD); for (let x = x0 + 30; x < x1; x += 50) T.line(g, [[x, ytop + 2], [x + 10, ytop + 22]], 3, CR.bandD); });
  stitch(g, [[x0 + 8, ytop + 22], [x1 - 8, ytop + 22]]);
  for (const [dx, dy, l] of [[0, 0, 40], [6, 18, 34]]) { T.poly(g, [[knotX, ytop + 6 + dy * 0.2], [knotX + knotDir * l, ytop - 10 + dy], [knotX + knotDir * (l + 8), ytop + 10 + dy], [knotX + knotDir * 10, ytop + 18 + dy * 0.3]]); T.ink(g, CR.band, 4); T.line(g, [[knotX + knotDir * 10, ytop + 8 + dy * 0.3], [knotX + knotDir * (l - 6), ytop + 2 + dy]], 3, CR.bandD); }
  oct(g, knotX, ytop + 10, 9, CR.bandD, 4);
}
export function crabFront(g, o) {
  const { x, y, s = 1, t = 0, attack = 0, walk = 1 } = o, bob = Math.round(Math.abs(Math.sin(t * 10)) * 4 * walk);
  g.save(); g.translate(x, y - bob); g.scale(s, s);
  g.save(); g.translate(0, bob); shadow(g, 300); g.restore();
  crabLegs(g, -1, t, walk); crabLegs(g, 1, t, walk);
  for (const sd of [-1, 1]) {
    const ex = sd * (attack ? 150 : 170), ey = attack ? -250 : -150, hx = sd * (attack ? 130 : 200), hy = attack ? -320 : -210;
    seg(g, [sd * 90, -110], [ex, ey], 28, CR.bodyD, 5); seg(g, [ex, ey], [hx, hy], 24, CR.body, 5); oct(g, ex, ey, 14, CR.body, 4); fill(g, ex - 6, ey - 8, 6, 5, CR.bodyLL);
    cutlass(g, hx + sd * 2, hy - 36, attack ? sd * -0.5 : sd * 0.35, 130);
    claw(g, hx, hy, attack);
  }
  // belly apron under the shell
  shaded(g, [[-56, -70], [56, -70], [44, -36], [-44, -36]], CR.belly, [[-60, -44, 120, 8, CR.bellyD]], 4); for (const k of [-20, 0, 20]) T.line(g, [[k, -66], [k * 0.8, -40]], 3, CR.bellyD);
  const B = bevPts(-120, -160, 240, 118, 30);
  T.poly(g, B); T.ink(g, CR.body, 6); shellTex(g, B, -120, -160, 240, 118); T.poly(g, B); T.ink(g, null, 6);
  bandana(g, [[-96, -160], [-80, -186], [80, -186], [96, -160]], -96, 96, -186, 98, 1);
  crabEye(g, -44, -240, -170, 0); crabEye(g, 44, -240, -170, 0);
  T.line(g, [[-74, -212], [-20, -198]], 8, INK); T.line(g, [[74, -212], [20, -198]], 8, INK);
  // open angry mouth with teeth and a tongue
  T.poly(g, [[-36, -92], [36, -92], [26, -66], [-26, -66]]); T.ink(g, '#5a1e1e', 4);
  for (const k of [-26, -8, 10]) T.poly(g, [[k, -92], [k + 14, -92], [k + 7, -82]]), T.ink(g, '#fffaf0', 2);
  fill(g, -14, -74, 28, 7, '#e05a6a');
  g.restore();
}
// side: the crab faces +x and steps sideways; one blade forward, one held back
export function crabSide(g, o) {
  const { x, y, s = 1, t = 0, attack = 0, facing = 1, walk = 1 } = o, bob = Math.round(Math.abs(Math.sin(t * 10)) * 4 * walk);
  g.save(); g.translate(x, y - bob); g.scale(s * facing, s);
  g.save(); g.translate(0, bob); shadow(g, 220); g.restore();
  for (let k = 0; k < 3; k++) { const ph = Math.sin(t * 10 + k * 1.4) * 10 * walk, kx = -60 + k * 50, ky = -110 + ph * 0.4, fx = -80 + k * 64; seg(g, [-30 + k * 30, -70], [kx, ky], 17, CR.bodyD, 4); seg(g, [kx, ky], [fx, -4], 13, CR.bodyD, 4); seg(g, [kx + (fx - kx) * 0.6, ky + (-4 - ky) * 0.6], [fx, -4], 10, CR.bodyDD, 4); oct(g, kx, ky, 10, CR.body, 4); }
  seg(g, [-40, -120], [-90, -200], 24, CR.bodyD, 5); cutlass(g, -96, -236, -0.4, 120); claw(g, -96, -200, 0);
  shaded(g, [[-60, -64], [60, -64], [50, -40], [-50, -40]], CR.belly, [[-64, -46, 128, 8, CR.bellyD]], 4);
  const B = [[-90, -150], [60, -160], [96, -130], [96, -64], [70, -44], [-80, -44], [-100, -70], [-100, -130]];
  T.poly(g, B); T.ink(g, CR.body, 6); shellTex(g, B, -100, -160, 196, 116); T.poly(g, B); T.ink(g, null, 6);
  bandana(g, [[-80, -150], [-70, -178], [60, -186], [74, -160]], -80, 74, -184, -82, -1);
  crabEye(g, 50, -236, -168, 1);
  T.line(g, [[28, -214], [76, -200]], 8, INK);
  T.poly(g, [[66, -90], [98, -90], [98, -68], [72, -68]]); T.ink(g, '#5a1e1e', 4); T.poly(g, [[74, -90], [88, -90], [81, -80]]); T.ink(g, '#fffaf0', 2);
  const ex = attack ? 150 : 120, ey = attack ? -150 : -120;
  seg(g, [60, -100], [ex, ey], 26, CR.bodyD, 5); oct(g, ex, ey, 13, CR.body, 4); claw(g, ex + 30, ey - 6, attack); cutlass(g, ex + 30, ey - 40, attack ? 1.2 : 0.3, 140);
  g.restore();
}

// ---------- fish sailor: a scaly fish head on a sailor body, striped shirt with a patch, red bandana, a boarding hook ----------
const FS = { skin: '#4ab0a8', skinL: '#7ad4c4', skinLL: '#b4ecdc', skinD: '#2e8078', skinDD: '#1e5e58', belly: '#dcecc8', fin: '#f09a3a', finL: '#ffc070', finD: '#c46e1e', lip: '#f08a6a', lipL: '#ffb49a', shirt: '#f4f4ee', shirtD: '#d4d4cc', stripe: '#3a6ad0', stripeD: '#2a4ea0', pants: '#3a4a7a', pantsL: '#4e60a0', pantsD: '#28345a', band: '#d83030', bandD: '#9a1e1e', boot: '#3a2a22', bootL: '#5a4436', eye: '#e8c020' };
function hook(g, x, y, ang, len = 200) {
  g.save(); g.translate(x, y); g.rotate(ang);
  seg(g, [0, 40], [0, -len], 16, C.woodL, 4); for (let k = -len + 20; k < 30; k += 34) T.line(g, [[-3, k], [-2, k + 18]], 2, C.woodD); fill(g, 2, -len, 3, len + 40, '#e8b67a');
  for (let k = 0; k < 4; k++) box(g, -10, -24 + k * 8, 20, 8, C.rope, 2);
  box(g, -10, -len - 6, 20, 14, C.iron, 4);
  const H = [[-8, -len], [8, -len], [8, -len - 40], [30, -len - 56], [44, -len - 40], [36, -len - 30], [26, -len - 40], [20, -len - 34], [20, -len - 60], [-8, -len - 60]];
  T.poly(g, H); T.ink(g, C.ironL, 5); fill(g, -4, -len - 56, 4, 50, '#c4ccd8'); fill(g, 28, -len - 52, 8, 4, '#c4ccd8'); oct(g, 2, -len - 6, 4, C.ironD, 0);
  g.restore();
}
function fishScales(g, x0, y0, w, h) { for (let yy = y0, r = 0; yy < y0 + h; yy += 18, r++) for (let xx = x0 + (r % 2) * 12; xx < x0 + w; xx += 24) { fill(g, xx, yy, 20, 14, FS.skinD); fill(g, xx + 2, yy, 16, 8, FS.skinL); } }
function fin(g, pts, rays) { T.poly(g, pts); T.ink(g, FS.fin, 5); for (const [a, b] of rays) T.line(g, [a, b], 3, FS.finD); }
function fishHead(g, hx, hy, side, look = 0) {
  if (!side) {
    fin(g, [[-30, -160], [-10, -204], [10, -188], [28, -218], [44, -170]].map(([a, b]) => [hx + a, hy + b]), [[[hx - 14, hy - 168], [hx - 8, hy - 196]], [[hx + 14, hy - 168], [hx + 24, hy - 206]]]);
    for (const sd of [-1, 1]) fin(g, [[hx + sd * 90, hy - 100], [hx + sd * 142, hy - 134], [hx + sd * 138, hy - 70], [hx + sd * 90, hy - 60]], [[[hx + sd * 96, hy - 84], [hx + sd * 134, hy - 120]], [[hx + sd * 96, hy - 74], [hx + sd * 134, hy - 82]]]);
    const P = bevPts(hx - 96, hy - 180, 192, 180, 40);
    T.poly(g, P); T.ink(g, FS.skin, 6);
    inside(g, P, () => { fishScales(g, hx - 96, hy - 150, 192, 70); fill(g, hx - 96, hy - 80, 192, 80, FS.belly); fill(g, hx - 96, hy - 80, 192, 8, FS.skinL); fill(g, hx - 96, hy - 30, 192, 30, '#c4d8b0'); fill(g, hx - 96, hy - 180, 26, 180, 'rgba(20,60,60,.25)'); glint(g, hx - 70, hy - 168, 50, 8, 0.5); });
    T.poly(g, P); T.ink(g, null, 6);
    for (const sd of [-1, 1]) for (const k of [0, 10]) T.line(g, [[hx + sd * (74 - k), hy - 110], [hx + sd * (80 - k), hy - 70]], 4, FS.skinDD);
    bandanaFish(g, hx, hy, 0);
    blockEye(g, hx - 74, hy - 140, 60, 56, FS.eye, look); blockEye(g, hx + 14, hy - 140, 60, 56, FS.eye, look);
    fill(g, hx + 30, hy - 118, 6, 5, '#ffffff');
    T.line(g, [[hx - 78, hy - 152], [hx - 18, hy - 136]], 9, INK); T.line(g, [[hx + 78, hy - 152], [hx + 18, hy - 136]], 9, INK);
    // scar over the left eye
    T.line(g, [[hx - 60, hy - 160], [hx - 34, hy - 94]], 5, '#e8a0a0'); for (const k of [0.3, 0.6]) T.line(g, [[hx - 60 + 26 * k - 8, hy - 160 + 66 * k], [hx - 60 + 26 * k + 8, hy - 160 + 66 * k - 3]], 3, '#e8a0a0');
    bev(g, hx - 42, hy - 72, 84, 22, 8, FS.lip, 5); fill(g, hx - 30, hy - 68, 30, 5, FS.lipL);
    fill(g, hx - 36, hy - 52, 72, 10, '#5a1e1e'); box(g, hx + 4, hy - 52, 14, 14, '#fffaf0', 3);
    bev(g, hx - 38, hy - 44, 76, 20, 8, FS.lip, 5);
    for (const sd of [-1, 1]) T.line(g, [[hx + sd * 40, hy - 46], [hx + sd * 56, hy - 20], [hx + sd * 50, hy - 6]], 5, FS.skinDD);
  } else {
    fin(g, [[-60, -170], [-40, -216], [-14, -198], [10, -224], [26, -176]].map(([a, b]) => [hx + a, hy + b]), [[[hx - 40, hy - 176], [hx - 36, hy - 206]], [[hx - 8, hy - 176], [hx + 6, hy - 212]]]);
    const P = [[hx - 70, hy - 180], [hx + 60, hy - 180], [hx + 110, hy - 130], [hx + 124, hy - 70], [hx + 100, hy - 20], [hx - 70, hy - 10], [hx - 90, hy - 60], [hx - 90, hy - 150]];
    T.poly(g, P); T.ink(g, FS.skin, 6);
    inside(g, P, () => { fishScales(g, hx - 90, hy - 150, 220, 70); fill(g, hx - 90, hy - 80, 230, 80, FS.belly); fill(g, hx - 90, hy - 80, 230, 8, FS.skinL); fill(g, hx - 90, hy - 30, 230, 30, '#c4d8b0'); fill(g, hx - 90, hy - 180, 24, 180, 'rgba(20,60,60,.25)'); glint(g, hx + 10, hy - 168, 60, 8, 0.5); });
    T.poly(g, P); T.ink(g, null, 6);
    for (const k of [0, 14, 28]) T.line(g, [[hx - 34 + k, hy - 124], [hx - 44 + k, hy - 54]], 5, FS.skinDD);
    fin(g, [[hx - 60, hy - 90], [hx - 122, hy - 124], [hx - 118, hy - 58], [hx - 66, hy - 54]], [[[hx - 70, hy - 80], [hx - 114, hy - 110]], [[hx - 70, hy - 66], [hx - 112, hy - 70]]]);
    bandanaFish(g, hx, hy, 1);
    blockEye(g, hx + 30, hy - 140, 56, 52, FS.eye, 1); T.line(g, [[hx + 24, hy - 152], [hx + 86, hy - 138]], 9, INK);
    bev(g, hx + 92, hy - 76, 50, 22, 8, FS.lip, 5); fill(g, hx + 104, hy - 72, 24, 5, FS.lipL);
    fill(g, hx + 96, hy - 56, 44, 8, '#5a1e1e'); box(g, hx + 120, hy - 56, 12, 12, '#fffaf0', 3);
    bev(g, hx + 92, hy - 48, 46, 20, 8, FS.lip, 5);
    T.line(g, [[hx + 100, hy - 46], [hx + 92, hy - 20], [hx + 100, hy - 6]], 5, FS.skinDD);
  }
}
function bandanaFish(g, hx, hy, side) {
  const pts = side ? [[hx - 70, hy - 150], [hx - 50, hy - 188], [hx + 60, hy - 188], [hx + 90, hy - 150]] : [[hx - 96, hy - 150], [hx - 70, hy - 188], [hx + 70, hy - 188], [hx + 96, hy - 150]];
  T.poly(g, pts); T.ink(g, FS.band, 5);
  inside(g, pts, () => { for (let x = hx - 90; x < hx + 96; x += 26) fill(g, x, hy - 178, 9, 9, '#ffffff'); fill(g, hx - 100, hy - 162, 200, 12, FS.bandD); });
  stitch(g, side ? [[hx - 60, hy - 156], [hx + 82, hy - 156]] : [[hx - 88, hy - 156], [hx + 88, hy - 156]]);
  const kx = side ? hx - 70 : hx + 92, d = side ? -1 : 1;
  for (const dy of [0, 18]) { T.poly(g, [[kx, hy - 166 + dy * 0.3], [kx + d * 40, hy - 190 + dy], [kx + d * 46, hy - 160 + dy], [kx + d * 12, hy - 150 + dy * 0.3]]); T.ink(g, FS.band, 4); T.line(g, [[kx + d * 10, hy - 162 + dy * 0.3], [kx + d * 34, hy - 176 + dy]], 3, FS.bandD); }
  oct(g, kx, hy - 160, 9, FS.bandD, 4);
}
function sailorBody(g, side) {
  const B = side ? [[-58, -330], [58, -330], [62, -180], [-62, -180]] : [[-76, -330], [76, -330], [82, -180], [-82, -180]];
  T.poly(g, B); T.ink(g, FS.shirt, 6);
  inside(g, B, () => {
    for (let yy = -312; yy < -180; yy += 30) { fill(g, -90, yy, 180, 13, FS.stripe); fill(g, -90, yy + 10, 180, 3, FS.stripeD); }
    // folds: the stripes bend a little at two creases
    for (const k of side ? [-20, 30] : [-40, 34]) { T.line(g, [[k, -330], [k + 6, -250], [k - 4, -180]], 4, 'rgba(0,0,0,.14)'); }
    fill(g, side ? -60 : -80, -330, 18, 150, 'rgba(0,0,0,.14)'); fill(g, side ? 44 : 62, -330, 14, 150, 'rgba(255,255,255,.18)');
    // a patch with cross stitches
    const px = side ? -30 : 20; box(g, px, -268, 38, 34, '#e0c890', 3); for (const k of [6, 18, 30]) { T.line(g, [[px + k - 4, -272], [px + k + 4, -264]], 2, '#8a6a3a'); T.line(g, [[px + k - 4, -238], [px + k + 4, -230]], 2, '#8a6a3a'); }
  });
  T.poly(g, B); T.ink(g, null, 6);
  // sailor collar: a blue V with two white trim lines
  if (!side) { T.poly(g, [[-56, -330], [56, -330], [0, -270]]); T.ink(g, FS.stripe, 5); for (const k of [8, 16]) T.line(g, [[-56 + k, -330], [0, -270 + k * 0.4 * 0], [56 - k, -330]], 3, '#ffffff'); T.poly(g, [[-10, -282], [10, -282], [6, -262], [-6, -262]]); T.ink(g, FS.band, 3); }
  else { T.poly(g, [[-58, -330], [-10, -330], [-58, -290]]); T.ink(g, FS.stripe, 5); T.line(g, [[-50, -326], [-20, -326], [-54, -300]], 3, '#ffffff'); }
  const bw = side ? 124 : 168, bx = side ? -62 : -84;
  box(g, bx, -196, bw, 22, '#5a3a22', 5); fill(g, bx + 4, -194, bw - 8, 5, '#7a5236'); for (let k = bx + 20; k < bx + bw - 10; k += 28) fill(g, k, -188, 5, 5, '#2a1a10');
  box(g, -16, -200, 32, 30, C.gold, 4); box(g, -8, -192, 16, 14, '#5a3a22', 3); fill(g, -12, -196, 8, 4, C.goldL);
}
function boot(g, x, dir) { T.poly(g, [[x - 30, -40], [x + 20, -40], [x + 24, -18], [x + 44 * dir * 0 + 40, -8], [x + 40, 0], [x - 34, 0]]); T.ink(g, FS.boot, 5); fill(g, x - 32, -8, 72, 6, '#1a120e'); fill(g, x - 24, -36, 30, 5, FS.bootL); for (const k of [-16, -4]) T.line(g, [[x - 6, -36 + k * -0], [x + 10, -30 + k * 0.3]], 2, '#8a7a6a'); }
// pose: 'walk' | 'attack' (the hook comes down); hook in the right hand
export function fishFront(g, o) {
  const { x, y, s = 1, t = 0, attack = 0 } = o, st = Math.sin(t * 8) * 10;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 220);
  for (const sd of [-1, 1]) {
    const fx = sd * 40 + (sd > 0 ? st : -st) * 0.3;
    seg(g, [sd * 36, -184], [fx, -40], 48, FS.pants); fill(g, sd * 36 - 4, -180, 8, 130, FS.pantsD);
    fill(g, fx - 22, -60, 44, 14, FS.pantsL); T.line(g, [[fx - 22, -60], [fx + 22, -60]], 4, INK);
    if (sd < 0) { box(g, fx - 16, -130, 30, 26, '#8a6a4a', 3); stitch(g, [[fx - 14, -128], [fx + 12, -128], [fx + 12, -106], [fx - 14, -106], [fx - 14, -128]], '#e8d0a0', 2); }
    g.save(); g.translate(0, 0); boot(g, fx, sd); g.restore();
  }
  hook(g, 110, -230, attack ? -0.9 : 0.12, 210);
  sailorBody(g, 0);
  for (const sd of [-1, 1]) {
    const hx = sd * 104, hy = sd < 0 ? -220 : -238;
    seg(g, [sd * 74, -316], [hx, hy], 36, FS.shirt);
    for (const f of [0.25, 0.55]) { const ax = sd * 74 + (hx - sd * 74) * f, ay = -316 + (hy + 316) * f, bx = ax + (hx - sd * 74) * 0.12, by = ay + (hy + 316) * 0.12; seg(g, [ax, ay], [bx, by], 34, FS.stripe, 0); }
    seg(g, [sd * 74, -316], [hx, hy], 36, null);
    box(g, hx - 20, hy - 6, 40, 12, FS.stripe, 3);
    bev(g, hx - 20, hy + 4, 40, 36, 10, FS.skin, 5); for (const k of [-8, 4]) T.line(g, [[hx + k, hy + 18], [hx + k, hy + 38]], 2, FS.skinDD);
  }
  fishHead(g, 0, -322, 0);
  g.restore();
}
export function fishSide(g, o) {
  const { x, y, s = 1, t = 0, attack = 0, facing = 1 } = o, st = Math.sin(t * 8) * 0.45;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 200);
  for (const [k, c] of [[-1, FS.pantsD], [1, FS.pants]]) { const a = st * k, kx = Math.sin(a) * 80, ky = -184 + Math.cos(a) * 80, fx = kx * 0.6; seg(g, [0, -184], [kx, ky], 46, c); seg(g, [kx, ky], [fx, -40], 44, c); fill(g, fx - 22, -62, 44, 14, FS.pantsL); T.line(g, [[fx - 22, -62], [fx + 22, -62]], 4, INK); if (k > 0) box(g, kx - 14, ky - 14, 28, 26, '#8a6a4a', 3); boot(g, fx, 1); }
  seg(g, [-10, -316], [-50, -226], 34, FS.shirtD); bev(g, -68, -232, 36, 34, 10, FS.skinD, 4);
  sailorBody(g, 1);
  fishHead(g, 0, -322, 1);
  const hx = attack ? 120 : 64, hy = attack ? -320 : -240;
  seg(g, [10, -312], [hx, hy], 34, FS.shirt); seg(g, [10 + (hx - 10) * 0.3, -312 + (hy + 312) * 0.3], [10 + (hx - 10) * 0.4, -312 + (hy + 312) * 0.4], 34, FS.stripe, 3);
  hook(g, hx, hy, attack ? 0.9 : 0.2, 200); bev(g, hx - 20, hy - 20, 40, 40, 10, FS.skin, 5); T.line(g, [[hx - 8, hy - 4], [hx + 12, hy - 4]], 2, FS.skinDD);
  g.restore();
}

// ---------- seagull: carries a little crab and drops it on the deck ----------
const GL = { white: '#f6f6f2', whiteD: '#dcdcd6', whiteDD: '#c0c2c4', grey: '#a4acb8', greyL: '#c4cad4', greyD: '#7a8290', tip: '#2e2e36', beak: '#f6c63a', beakL: '#fff0a0', beakD: '#d89a1a', foot: '#f08a3a', footD: '#c4622a', scarf: '#3a6ad0' };
// wing: a covert row of rounded feather blocks, long primaries with black tips and a white spot
function wing(g, sd, flap, span = 220) {
  const up = flap * 80, W = [[sd * 30, -40], [sd * span * 0.5, -60 - up * 0.5], [sd * span, -50 - up], [sd * (span + 10), -30 - up], [sd * span * 0.55, -10 - up * 0.4], [sd * 30, 0]];
  T.poly(g, W); T.ink(g, GL.grey, 5);
  inside(g, W, () => {
    for (let k = 0; k < 5; k++) { const f = k / 5, xx = sd * (34 + (span * 0.5 - 30) * f), yy = -52 - up * 0.5 * f; fill(g, sd > 0 ? xx : xx - 30, yy, 30, 20, GL.greyL); fill(g, sd > 0 ? xx : xx - 30, yy + 16, 30, 4, GL.greyD); }
    fill(g, Math.min(sd * 30, sd * span), -20 - up * 0.6, Math.abs(sd * (span - 30)), 30, GL.greyD);
  });
  for (let k = 0; k < 4; k++) { const f = 0.55 + k * 0.13, ax = sd * span * f, ay = -40 - up * f; T.line(g, [[ax, ay - 14], [ax + sd * 10, ay + 22]], 4, GL.greyD); }
  const TP = [[sd * span * 0.78, -56 - up * 0.85], [sd * span, -50 - up], [sd * (span + 10), -30 - up], [sd * span * 0.8, -24 - up * 0.8]];
  T.poly(g, TP); T.ink(g, GL.tip, 4); fill(g, sd * span * 0.92 - 5, -44 - up * 0.95, 10, 8, '#ffffff');
}
function gullHead(g, hx, hy, side) {
  const P = bevPts(hx - 50, hy - 50, 100, 100, 26);
  T.poly(g, P); T.ink(g, GL.white, 6);
  inside(g, P, () => { fill(g, hx - 50, hy + 26, 100, 24, GL.whiteD); fill(g, hx - 50, hy - 50, 18, 100, GL.whiteD); glint(g, hx - 30, hy - 44, 40, 8, 0.8); fill(g, hx - 40, hy + 10, 6, 6, GL.whiteDD); fill(g, hx + 30, hy + 16, 6, 6, GL.whiteDD); });
  T.poly(g, P); T.ink(g, null, 6);
  if (!side) {
    for (const sd of [-1, 1]) { const ex = hx + sd * 25 - 15; box(g, ex, hy - 26, 30, 30, '#fffef8', 4); fill(g, ex + 6, hy - 20, 18, 22, '#e8c020'); fill(g, ex + 10, hy - 16, 10, 14, INK); fill(g, ex + 8, hy - 18, 5, 5, '#ffffff'); fill(g, ex, hy - 2, 30, 4, '#e86a4a'); }
    T.line(g, [[hx - 46, hy - 34], [hx - 10, hy - 22]], 7, '#6a7280'); T.line(g, [[hx + 46, hy - 34], [hx + 10, hy - 22]], 7, '#6a7280');
    const BK = [[hx - 18, hy + 10], [hx + 18, hy + 10], [hx + 12, hy + 44], [hx, hy + 56], [hx - 12, hy + 44]];
    T.poly(g, BK); T.ink(g, GL.beak, 5); fill(g, hx - 12, hy + 12, 8, 26, GL.beakL); fill(g, hx - 6, hy + 34, 12, 8, '#e04a3a'); T.line(g, [[hx - 6, hy + 18], [hx - 2, hy + 22]], 3, GL.beakD); T.line(g, [[hx + 6, hy + 18], [hx + 2, hy + 22]], 3, GL.beakD);
  } else {
    box(g, hx + 4, hy - 24, 30, 30, '#fffef8', 4); fill(g, hx + 12, hy - 18, 18, 22, '#e8c020'); fill(g, hx + 18, hy - 14, 10, 14, INK); fill(g, hx + 14, hy - 16, 5, 5, '#ffffff'); fill(g, hx + 4, hy, 30, 4, '#e86a4a');
    T.line(g, [[hx, hy - 32], [hx + 40, hy - 20]], 7, '#6a7280');
    const BK = [[hx + 44, hy - 2], [hx + 112, hy + 6], [hx + 116, hy + 20], [hx + 104, hy + 26], [hx + 44, hy + 26]];
    T.poly(g, BK); T.ink(g, GL.beak, 5); fill(g, hx + 48, hy + 2, 50, 6, GL.beakL); fill(g, hx + 90, hy + 16, 12, 8, '#e04a3a'); T.line(g, [[hx + 58, hy + 10], [hx + 72, hy + 10]], 3, GL.beakD); T.line(g, [[hx + 46, hy + 16], [hx + 108, hy + 16]], 3, GL.beakD);
  }
}
function webFoot(g, x, y, dir = 1) { T.poly(g, [[x - 18, y], [x + 18, y], [x + 22 * dir, y + 16], [x - 22 * dir * -1, y + 16]]); T.ink(g, GL.foot, 4); for (const k of [-12, 0, 12]) T.line(g, [[x, y + 2], [x + k, y + 16]], 3, GL.footD); }
function gullBody(g, B, x0, y0, w, h) {
  T.poly(g, B); T.ink(g, GL.white, 6);
  inside(g, B, () => { fill(g, x0, y0 + h * 0.7, w, h * 0.3, GL.whiteD); fill(g, x0, y0 + h * 0.88, w, h * 0.12, GL.whiteDD); fill(g, x0, y0, w * 0.14, h, GL.whiteD); glint(g, x0 + w * 0.3, y0 + 8, w * 0.3, 8, 0.9); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const cx = x0 + w * (0.3 + k * 0.2) + (r % 2) * 10, cy = y0 + h * (0.4 + r * 0.14); T.line(g, [[cx - 8, cy], [cx, cy + 6], [cx + 8, cy]], 3, GL.whiteDD); } });
  T.poly(g, B); T.ink(g, null, 6);
}
function scarf(g, x, y, w, side) { box(g, x - w / 2, y - 12, w, 22, GL.scarf, 4); for (let k = x - w / 2 + 6; k < x + w / 2 - 4; k += 16) fill(g, k, y - 8, 6, 14, '#ffffff'); const d = side ? -1 : 1; T.poly(g, [[x + d * w * 0.3, y + 6], [x + d * w * 0.4, y + 40], [x + d * w * 0.2, y + 36]]); T.ink(g, GL.scarf, 4); }
export function gullFront(g, o) {
  const { x, y, s = 1, t = 0, carry = 1 } = o, flap = Math.sin(t * 8);
  g.save(); g.translate(x, y); g.scale(s, s);
  wing(g, -1, flap); wing(g, 1, flap);
  gullBody(g, bevPts(-50, -100, 100, 150, 30), -50, -100, 100, 150);
  for (const sd of [-1, 1]) { seg(g, [sd * 18, 40], [sd * 22, 76], 10, GL.foot, 4); webFoot(g, sd * 22, 74, sd); }
  if (carry) crabFront(g, { x: 0, y: 150, s: 0.32, t, walk: 0 });
  gullHead(g, 0, -140, 0);
  scarf(g, 0, -92, 86, 0);
  g.restore();
}
export function gullSide(g, o) {
  const { x, y, s = 1, t = 0, carry = 1, facing = 1, drop = 0 } = o, flap = Math.sin(t * 8);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  wing(g, -1, flap * 0.6 - 0.3, 200);
  const TL = [[-150, -70], [-100, -84], [-90, -40], [-150, -30]]; T.poly(g, TL); T.ink(g, GL.grey, 5); fill(g, -148, -40, 50, 8, GL.tip); T.line(g, [[-146, -62], [-102, -70]], 3, GL.greyD);
  gullBody(g, [[-110, -90], [40, -100], [80, -60], [60, -10], [-100, -20]], -110, -100, 190, 90);
  const FW = [[-90, -86], [20, -96], [10, -60], [-80, -54]]; T.poly(g, FW); T.ink(g, GL.grey, 5);
  inside(g, FW, () => { for (let k = 0; k < 4; k++) { fill(g, -84 + k * 26, -90, 22, 16, GL.greyL); fill(g, -84 + k * 26, -76, 22, 4, GL.greyD); } });
  if (!drop) { seg(g, [10, -10], [10, 26], 10, GL.foot, 4); webFoot(g, 14, 24, 1); if (carry) crabSide(g, { x: 10, y: 130, s: 0.3, t, walk: 0 }); }
  else { seg(g, [0, -10], [-30, 20], 10, GL.foot, 4); webFoot(g, -30, 18, 1); }
  gullHead(g, 80, -122, 1);
  scarf(g, 60, -78, 70, 1);
  g.restore();
}

// ---------- level 52 «Морський бій»: our cannon, the aim arc, wind, enemy ships, the fisher raft ----------
export function cannonball(g, x, y, r = 22, fire = 0) {
  if (fire) glow(g, x, y, r * 3, '#ffb040', 0.5);
  oct(g, x, y, r, '#2c3038', 5); fill(g, x - r * 0.5, y - r * 0.55, r * 0.4, r * 0.35, '#6a707c');
}
export function smokePuff(g, x, y, r, t, a = 0.85) {
  g.save(); g.globalAlpha = a;
  for (const [dx, dy, k] of [[0, 0, 1], [-r * 0.7, r * 0.2, 0.7], [r * 0.7, r * 0.15, 0.75], [r * 0.2, -r * 0.6, 0.65]]) oct(g, x + dx + Math.sin(t * 3 + k) * 4, y + dy, r * k, '#f0eee8', 4);
  g.restore();
}
export function flash(g, x, y, r, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); glow(g, 0, 0, r * 1.6, '#ffd060', 0.7);
  T.poly(g, [[0, -r * 0.5], [r * 0.6, -r * 0.7], [r * 0.5, -r * 0.25], [r * 1.2, 0], [r * 0.5, r * 0.25], [r * 0.6, r * 0.7], [0, r * 0.5]]); T.ink(g, '#ffd23f', 5);
  T.poly(g, [[0, -r * 0.25], [r * 0.6, 0], [0, r * 0.25]]); T.ink(g, '#fff6c0', 0);
  g.restore();
}
const wheel = (g, x, y, r) => { oct(g, x, y, r, C.woodD, 5); oct(g, x, y, r * 0.45, C.wood, 4); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + 0.4; T.line(g, [[x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45], [x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85]], 4, INK); } };
// side: barrel points +x, raised by ang (radians, up is positive). returns the muzzle point
export function cannonSide(g, o) {
  const { x, y, s = 1, ang = 0.4, facing = 1, fire = 0, t = 0, big = 0 } = o, L = big ? 300 : 210, R = big ? 58 : 42;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 260);
  shaded(g, [[-120, -30], [100, -30], [120, -70], [40, -110], [-60, -110], [-130, -70]], C.wood, [[-134, -114, 260, 12, C.woodL], [-134, -50, 260, 20, C.woodD]], 5);
  g.save(); g.translate(0, -110); g.rotate(-ang);
  shaded(g, [[-80, -R], [L - 20, -R * 0.8], [L - 20, R * 0.8], [-80, R]], C.iron, [[-84, -R - 4, L + 70, 12, C.ironL], [-84, R - 14, L + 70, 14, C.ironD]], 6);
  for (const k of [-40, 60, L * 0.7]) box(g, k, -R - 4, 22, R * 2 + 8, C.ironD, 4);
  box(g, L - 24, -R - 6, 40, R * 2 + 12, C.iron, 6); fill(g, L + 10, -R * 0.5, 6, R, INK);
  oct(g, -96, 0, R * 0.5, C.ironD, 5);
  if (fire) { flash(g, L + 30, 0, 70); smokePuff(g, L + 60, -30, 50, t); }
  g.restore();
  wheel(g, -70, -30, 40); wheel(g, 70, -30, 40);
  g.restore();
  const a2 = facing > 0 ? -ang : Math.PI + ang; return [x + (Math.cos(a2) * (L + 20) * s), y - 110 * s + Math.sin(a2) * (L + 20) * s];
}
export function cannonFront(g, o) {
  const { x, y, s = 1, fire = 0, t = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 260);
  shaded(g, [[-110, -30], [110, -30], [100, -110], [-100, -110]], C.wood, [[-114, -114, 230, 12, C.woodL], [-114, -50, 230, 20, C.woodD]], 5);
  for (const sd of [-1, 1]) { T.poly(g, [[sd * 112, -100], [sd * 140, -100], [sd * 140, -10], [sd * 112, -10]]); T.ink(g, C.woodD, 5); fill(g, sd * 126 - 4, -90, 8, 70, INK); }
  oct(g, 0, -150, 80, C.iron, 6); oct(g, 0, -150, 62, C.ironD, 5); oct(g, 0, -150, 40, '#121418', 4);
  fill(g, -50, -214, 40, 10, C.ironL);
  if (fire) { flash(g, 0, -150, 60, -Math.PI / 2); smokePuff(g, 0, -230, 60, t); }
  g.restore();
}
// dotted flight path: starts at the muzzle, bends with gravity and the wind
export function aimArc(g, x0, y0, vx, vy, grav = 900, wind = 0, n = 16, dt = 0.07, col = '#ffffff') {
  for (let i = 1; i <= n; i++) {
    const tt = i * dt, x = x0 + vx * tt + 0.5 * wind * tt * tt, y = y0 + vy * tt + 0.5 * grav * tt * tt, r = 9 - i * 0.3;
    g.save(); g.globalAlpha = 1 - i / (n + 4); oct(g, x, y, r, col, 3); g.restore();
  }
}
// wind flag on a pole: the cloth blows toward dir; strength 0..1 makes it longer and adds wind lines
export function windFlag(g, x, y, dir, strength, t) {
  box(g, x - 6, y - 220, 12, 220, C.woodD, 4); oct(g, x, y - 226, 12, C.gold, 4);
  const L = 70 + strength * 90, w = Math.sin(t * 8) * 10 * strength;
  T.poly(g, [[x, y - 214], [x + dir * L * 0.5, y - 210 + w], [x + dir * L, y - 196 - w], [x + dir * L * 0.5, y - 176 + w], [x, y - 170]]); T.ink(g, '#ff7a3a', 5);
  fill(g, Math.min(x, x + dir * L * 0.5), y - 200, Math.abs(dir * L * 0.5), 10, '#ffffff');
  for (let k = 0; k < 1 + Math.round(strength * 2); k++) { const ox = ((t * 200 + k * 70) % 140) * dir; T.line(g, [[x + dir * 40 + ox, y - 260 + k * 20], [x + dir * 110 + ox, y - 260 + k * 20]], 5, 'rgba(255,255,255,.8)'); }
}
// the octopus emblem on the pirate flags: a little purple head with eyes and three legs
export function emblem(g, x, y, r) {
  oct(g, x, y - r * 0.2, r * 0.6, '#c060a0', 3);
  fill(g, x - r * 0.32, y - r * 0.3, r * 0.2, r * 0.2, '#ffffff'); fill(g, x + r * 0.12, y - r * 0.3, r * 0.2, r * 0.2, '#ffffff');
  for (const k of [-1, 0, 1]) T.line(g, [[x + k * r * 0.3, y + r * 0.3], [x + k * r * 0.5, y + r * 0.8]], r * 0.18, '#c060a0');
}
const PS = { hull: '#5a3a3a', hullL: '#7a4e48', hullD: '#3e2626', sail: '#3a3644', sailL: '#54505e', trim: '#c8a040' };
// pirate ship side view, bow to -x (it sails left). size 1 sloop, 2 brig, 3 the big galleon (three hits)
export function shipSide(g, o) {
  const { x, y, s = 1, t = 0, size = 1, hit = 0, sink = 0, facing = 1 } = o, W = 160 + size * 90, bob = Math.sin(t * 2 + x * 0.01) * 6;
  g.save(); g.translate(x, y + bob + sink * 90); g.rotate(sink * 0.35 * facing); g.scale(s * facing, s);
  const masts = size === 1 ? [0] : size === 2 ? [-W * 0.25, W * 0.3] : [-W * 0.4, 0, W * 0.4];
  for (const mx of masts) {
    const H = 260 + size * 30; box(g, mx - 8, -H - 60, 16, H, C.woodD, 4);
    for (const [yy, ww, hh] of [[-H - 40, 110 + size * 8, 90], [-H + 70, 140 + size * 10, 100]]) {
      T.poly(g, [[mx - ww / 2, yy], [mx + ww / 2, yy], [mx + ww / 2 + 8, yy + hh], [mx - ww / 2 - 8, yy + hh]]); T.ink(g, PS.sail, 5);
      fill(g, mx - ww / 2 + 6, yy + 6, 12, hh - 12, PS.sailL);
    }
    emblem(g, mx, -H + 120, 34);
    const fl = Math.sin(t * 6 + mx) * 6; T.poly(g, [[mx, -H - 60], [mx - 50, -H - 52 + fl], [mx, -H - 40]]); T.ink(g, PS.sail, 4);
  }
  T.line(g, [[-W - 40, -110], [masts[0], -300 - size * 30]], 4, C.ropeD);
  shaded(g, [[-W - 50, -110], [W + 10, -110], [W + 30, -150], [W + 60, -150], [W + 40, 0], [-W + 30, 0]], PS.hull, [[-W - 60, -114, W * 2 + 130, 14, PS.hullL], [-W - 60, -24, W * 2 + 130, 24, PS.hullD]], 6);
  fill(g, -W - 40, -86, W * 2 + 60, 8, PS.trim);
  for (let k = 0; k < size; k++) { const px = -W * 0.5 + k * W * 0.5; box(g, px - 22, -66, 44, 34, PS.hullD, 4); box(g, px - 40, -58, 22, 18, C.iron, 3); }
  if (size === 3) for (let k = 0; k < 3; k++) { const on = k < 3 - hit; box(g, -60 + k * 50, -200 - 300, 34, 34, on ? '#ff5a5a' : '#5a5a5a', 4); }
  if (hit) { oct(g, masts[0] + 20, -260, 26, '#1a1418', 4); smokePuff(g, masts[0] + 30, -140, 40, t, 0.7); }
  if (sink) for (let k = 0; k < 4; k++) { const f = (t + k / 4) % 1; g.save(); g.globalAlpha = 1 - f; oct(g, -W * 0.5 + k * 70, -20 - f * 120, 10 + k * 2, 'rgba(220,246,255,.8)', 3); g.restore(); }
  g.restore();
}
// pirate ship from the bow: a narrow hull, sails front-on, the bowsprit pointing at us
export function shipFront(g, o) {
  const { x, y, s = 1, t = 0, size = 2 } = o, bob = Math.sin(t * 2) * 6;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  const H = 260 + size * 30;
  box(g, -8, -H - 60, 16, H, C.woodD, 4);
  for (const [yy, ww, hh] of [[-H - 40, 190, 90], [-H + 70, 250, 110]]) { T.poly(g, [[-ww / 2, yy], [ww / 2, yy], [ww / 2 + 10, yy + hh], [-ww / 2 - 10, yy + hh]]); T.ink(g, PS.sail, 5); fill(g, -ww / 2 + 8, yy + 6, 14, hh - 12, PS.sailL); }
  emblem(g, 0, -H + 128, 40);
  shaded(g, [[-110, -130], [110, -130], [80, -20], [30, 10], [-30, 10], [-80, -20]], PS.hull, [[-114, -134, 230, 14, PS.hullL], [-114, -40, 230, 50, PS.hullD]], 6);
  fill(g, -100, -100, 200, 8, PS.trim);
  seg(g, [0, -120], [0, -150], 20, C.woodD); oct(g, 0, -90, 26, PS.trim, 5); oct(g, 0, -90, 14, PS.hullD, 3);
  g.restore();
}
// the friendly raft: a fisher and a white flag; do not shoot it
export function fisherRaft(g, o, Q) {
  const { x, y, s = 1, t = 0, facing = 1 } = o, bob = Math.sin(t * 2.4) * 5;
  g.save(); g.translate(x, y + bob); g.scale(s * facing, s);
  box(g, -10, -260, 10, 220, C.woodL, 4); const fl = Math.sin(t * 6) * 6;
  T.poly(g, [[0, -256], [70, -250 + fl], [70, -196 - fl], [0, -200]]); T.ink(g, '#ffffff', 5);
  Q.prof(g, 'farmer', { x: -70, y: -34, s: 0.42, facing: 1, t });
  T.line(g, [[-40, -150], [120, -230]], 6, C.woodD); T.line(g, [[120, -230], [150, 40]], 2, '#ffffff');
  for (let k = 0; k < 5; k++) shaded(g, [[-140 + k * 56, -40], [-88 + k * 56, -40], [-88 + k * 56, 0], [-140 + k * 56, 0]], C.woodL, [[-140 + k * 56, -40, 52, 8, '#e8b67a']], 4);
  T.line(g, [[-140, -20], [140, -20]], 5, C.rope);
  g.restore();
}

// ---------- level 53 «Острів скарбів»: dig spots, the treasure chest ----------
// state 0: an X on the sand; 1: Sava dug, a sand heap and a hole; 2: the hole shows the chest lid
export function digSpot(g, x, y, state, t = 0) {
  if (state === 0) { for (const k of [-1, 1]) { g.save(); g.translate(x, y - 14); g.rotate(k * 0.7); box(g, -36, -8, 72, 16, '#c8302a', 4); g.restore(); } const b = Math.abs(Math.sin(t * 3)) * 10; T.poly(g, [[x - 14, y - 70 - b], [x + 14, y - 70 - b], [x, y - 46 - b]]); T.ink(g, C.gold, 4); return; }
  T.poly(g, [[x - 70, y], [x - 50, y - 26], [x + 50, y - 26], [x + 70, y]]); T.ink(g, '#3a2a18', 5);
  for (const sd of [-1, 1]) { T.poly(g, [[x + sd * 70, y], [x + sd * 84, y - 40], [x + sd * 120, y - 50], [x + sd * 150, y]]); T.ink(g, C.sandD, 5); fill(g, x + sd * 100 - 8, y - 40, 16, 8, C.sandL); }
  if (state === 2) { bev(g, x - 44, y - 34, 88, 26, 6, C.woodL, 5); box(g, x - 8, y - 36, 16, 22, C.gold, 4); glow(g, x, y - 30, 90, '#ffe080', 0.5); }
}
// treasure chest: front or side, open spills gold
export function chest(g, o) {
  const { x, y, s = 1, open = 0, side = 0, t = 0 } = o, W = side ? 120 : 170;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, W + 40);
  if (open) { glow(g, 0, -120, 180, '#ffe080', 0.55); for (let k = 0; k < 6; k++) { const a = -2.4 + k * 0.32, f = (t * 0.8 + k / 6) % 1; T.star4(g, Math.cos(a) * 120 * f, -110 + Math.sin(a) * 140 * f, 14 * (1 - f) + 4, '#fff6c0'); } }
  shaded(g, [[-W / 2, -100], [W / 2, -100], [W / 2, 0], [-W / 2, 0]], C.woodL, [[-W / 2 - 4, -104, W + 8, 12, '#e8b67a'], [-W / 2 - 4, -26, W + 8, 26, C.woodD]], 6);
  for (const k of side ? [-W / 2 + 16] : [-W / 2 + 16, W / 2 - 34]) box(g, k, -100, 18, 100, C.gold, 4);
  if (open) {
    for (const [a, b] of [[-50, -110], [-10, -122], [30, -112], [60, -104], [-30, -100], [10, -104]]) oct(g, a * W / 170, b, 16, C.gold, 4);
    T.poly(g, [[-W / 2, -100], [W / 2, -100], [W / 2 - 10, -190], [-W / 2 + 10, -190]]); T.ink(g, C.wood, 6); fill(g, -W / 2 + 14, -186, W - 28, 12, C.woodL);
    box(g, -14, -150, 28, 30, C.gold, 4);
  } else {
    shaded(g, [[-W / 2, -100], [-W / 2 + 10, -150], [-W / 2 + 40, -170], [W / 2 - 40, -170], [W / 2 - 10, -150], [W / 2, -100]], C.wood, [[-W / 2, -174, W, 12, C.woodL]], 6);
    if (!side) { box(g, -18, -120, 36, 40, C.gold, 4); fill(g, -4, -108, 8, 14, INK); }
  }
  g.restore();
}
// a little shovel the hero holds while digging
export function shovel(g, x, y, ang) { g.save(); g.translate(x, y); g.rotate(ang); seg(g, [0, 0], [0, 110], 12, C.woodL, 4); T.poly(g, [[-22, 110], [22, 110], [18, 150], [0, 164], [-18, 150]]); T.ink(g, C.ironL, 5); g.restore(); }
// sand flying out of the hole
export function sandSpray(g, x, y, t) { for (let k = 0; k < 6; k++) { const f = (t * 2 + k / 6) % 1, a = -2.2 + k * 0.26; g.save(); g.globalAlpha = 1 - f; box(g, x + Math.cos(a) * 120 * f - 8, y + Math.sin(a) * 160 * f + f * f * 120 - 8, 16, 16, C.sandL, 3); g.restore(); } }

// ---------- level 54 «Постріл з гармати»: the big cannon shoots Sava from ship to ship ----------
// Sava rolled up as a ball in flight: a ring of motion behind, curled hero drawn by the caller
export function flightTrail(g, pts) { for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], k = i / pts.length; g.save(); g.globalAlpha = 0.2 + k * 0.6; oct(g, x, y, 10 + k * 18, '#f0eee8', 3); g.restore(); } }
// a target ring painted on the next deck: land inside to stay safe
export function landRing(g, x, y, w, t) { const p = (Math.sin(t * 4) + 1) / 2; g.save(); g.globalAlpha = 0.6 + p * 0.4; T.poly(g, [[x - w / 2, y + 4], [x + w / 2, y + 4], [x + w / 2 - 20, y - 18], [x - w / 2 + 20, y - 18]]); T.ink(g, null, 0); g.lineWidth = 8; g.strokeStyle = '#ffd23f'; g.stroke(); g.restore(); }

// ---------- boss: Captain Octopus (v2: skin tones and spots, ringed suckers, a coat with lapels, a medal, a plumed hat, a gold tooth) ----------
const OC = { skin: '#b04a8a', skinL: '#d478b0', skinLL: '#f0a8d0', skinD: '#7a2e60', skinDD: '#5a1e46', spot: '#e090c0', spotD: '#8a3468', suck: '#f4c0dc', suckD: '#c47aa2',
  coat: '#2a4a8a', coatL: '#3e64b0', coatD: '#1c3260', coatDD: '#12224a', hat: '#26222c', hatL: '#3a3444', hatD: '#16121c', eye: '#ffd23f', feather: '#d83030', featherD: '#9a1e1e', shirt: '#f2ecdc', shirtD: '#cfc6b0' };
// one tentacle: a chain of shrinking bevelled blocks that curls by `curl` per segment; a light top stripe, a dark tip, ringed suckers inside
export function tentacle(g, x, y, ang, curl, n = 7, w0 = 50, t = 0, ph = 0) {
  let px = x, py = y, a = ang;
  const pts = [];
  for (let k = 0; k < n; k++) { const w = w0 * (1 - k / (n + 2)), L = w * 1.05; a += curl + Math.sin(t * 3 + ph + k * 0.6) * 0.06; const nx = px + Math.cos(a) * L, ny = py + Math.sin(a) * L; pts.push([px, py, nx, ny, w, k]); px = nx; py = ny; }
  const sd = curl >= 0 ? 1 : -1;
  for (const [ax, ay, bx, by, w, k] of pts) {
    seg(g, [ax, ay], [bx, by], w, k >= n - 2 ? OC.skinD : OC.skin, 5);
    const dx = by - ay, dy = -(bx - ax), L = Math.hypot(dx, dy) || 1, ox = dx / L * w * 0.3 * -sd, oy = dy / L * w * 0.3 * -sd;
    T.line(g, [[ax + ox, ay + oy], [bx + ox, by + oy]], Math.max(3, w * 0.16), k >= n - 2 ? OC.skin : OC.skinL);
  }
  for (const [ax, ay, bx, by, w] of pts) { const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = by - ay, dy = -(bx - ax), L = Math.hypot(dx, dy) || 1, cx = mx + dx / L * w * 0.26 * sd, cy = my + dy / L * w * 0.26 * sd; oct(g, cx, cy, w * 0.17, OC.suck, 3); oct(g, cx, cy, w * 0.07, OC.suckD, 0); }
  return [px, py, a];
}
function feather(g, x, y, ang, len) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const F = [[0, 0], [len * 0.2, -16], [len * 0.6, -22], [len, -6], [len * 0.95, 6], [len * 0.55, 14], [len * 0.15, 10]];
  T.poly(g, F); T.ink(g, OC.feather, 4);
  T.line(g, [[0, 0], [len * 0.98, -2]], 3, OC.featherD);
  for (let k = 1; k < 7; k++) { const f = k / 7; T.line(g, [[len * f, -1], [len * (f + 0.06), -14 + Math.abs(f - 0.5) * 10]], 2, OC.featherD); T.line(g, [[len * f, 1], [len * (f + 0.06), 10 - Math.abs(f - 0.5) * 8]], 2, '#ff6a6a'); }
  g.restore();
}
function tricorn(g, hx, hy, side = 0) {
  const felt = P => inside(g, P, () => { for (let k = 0; k < 40; k++) { fill(g, hx - 160 + (k * 53) % 320, hy - 140 + (k * 29) % 150, 4, 4, OC.hatL); } });
  if (!side) {
    const BR = [[hx - 170, hy - 10], [hx - 120, hy - 60], [hx - 40, hy - 40], [hx, hy - 70], [hx + 40, hy - 40], [hx + 120, hy - 60], [hx + 170, hy - 10], [hx + 100, hy + 10], [hx - 100, hy + 10]];
    const CR2 = [[hx - 90, hy - 40], [hx - 70, hy - 130], [hx + 70, hy - 130], [hx + 90, hy - 40]];
    feather(g, hx + 60, hy - 110, -0.9, 150);
    T.poly(g, CR2); T.ink(g, OC.hat, 6); felt(CR2); fill(g, hx - 80, hy - 126, 160, 12, OC.hatL); fill(g, hx - 88, hy - 60, 176, 14, '#5a1e1e'); T.poly(g, CR2); T.ink(g, null, 6);
    T.poly(g, BR); T.ink(g, OC.hat, 6); felt(BR); inside(g, BR, () => fill(g, hx - 170, hy - 4, 340, 20, OC.hatD)); T.poly(g, BR); T.ink(g, null, 6);
    T.line(g, [[hx - 168, hy - 12], [hx - 120, hy - 58], [hx - 40, hy - 38], [hx, hy - 68], [hx + 40, hy - 38], [hx + 120, hy - 58], [hx + 168, hy - 12]], 10, C.goldD);
    T.line(g, [[hx - 168, hy - 14], [hx - 120, hy - 60], [hx - 40, hy - 40], [hx, hy - 70], [hx + 40, hy - 40], [hx + 120, hy - 60], [hx + 168, hy - 14]], 5, C.gold);
    for (const [a, b] of [[-140, -36], [-80, -50], [80, -50], [140, -36]]) fill(g, hx + a - 3, hy + b - 3, 6, 6, C.goldL);
    oct(g, hx, hy - 80, 30, C.gold, 5); oct(g, hx, hy - 80, 23, '#ffffff', 3); emblem(g, hx, hy - 78, 26); fill(g, hx - 20, hy - 104, 8, 6, C.goldL);
  } else {
    const BR = [[hx - 140, hy], [hx - 100, hy - 60], [hx + 20, hy - 50], [hx + 130, hy - 60], [hx + 150, hy - 10], [hx, hy + 10]];
    const CR2 = [[hx - 70, hy - 40], [hx - 50, hy - 130], [hx + 70, hy - 130], [hx + 80, hy - 40]];
    feather(g, hx - 40, hy - 110, -2.3, 150);
    T.poly(g, CR2); T.ink(g, OC.hat, 6); felt(CR2); fill(g, hx - 66, hy - 60, 146, 14, '#5a1e1e'); T.poly(g, CR2); T.ink(g, null, 6);
    T.poly(g, BR); T.ink(g, OC.hat, 6); felt(BR); T.poly(g, BR); T.ink(g, null, 6);
    T.line(g, [[hx - 138, hy - 2], [hx - 100, hy - 58], [hx + 20, hy - 48], [hx + 128, hy - 58], [hx + 148, hy - 12]], 10, C.goldD);
    T.line(g, [[hx - 138, hy - 4], [hx - 100, hy - 60], [hx + 20, hy - 50], [hx + 128, hy - 60], [hx + 148, hy - 14]], 5, C.gold);
  }
}
// head skin: tone bands, spots with dark rims, brow wrinkles, a stitched scar, a glossy glint
function octoSkin(g, P, x0, y0, w, h, side) {
  inside(g, P, () => {
    fill(g, x0, y0, w, h * 0.08, OC.skinL); fill(g, x0 + w * 0.2, y0 + h * 0.08, w * 0.4, h * 0.05, OC.skinLL);
    fill(g, x0, y0 + h * 0.86, w, h * 0.14, OC.skinD); fill(g, x0, y0, w * 0.1, h, OC.skinD); fill(g, x0 + w * 0.92, y0, w * 0.08, h, OC.skinDD);
    for (const [a, b, r] of [[0.18, 0.2, 20], [0.78, 0.16, 15], [0.85, 0.42, 18], [0.12, 0.52, 14], [0.4, 0.1, 11], [0.62, 0.3, 9], [0.28, 0.36, 8]]) { oct(g, x0 + w * a, y0 + h * b, r + 4, OC.spotD, 0); oct(g, x0 + w * a, y0 + h * b, r, OC.spot, 0); fill(g, x0 + w * a - r * 0.5, y0 + h * b - r * 0.5, r * 0.4, r * 0.3, OC.skinLL); }
    glint(g, x0 + w * 0.22, y0 + h * 0.05, w * 0.26, 12, 0.5); glint(g, x0 + w * 0.52, y0 + h * 0.05, 18, 12, 0.5);
  });
  for (let k = 0; k < 3; k++) T.line(g, [[x0 + w * (side ? 0.4 : 0.36), y0 + h * (0.28 + k * 0.035)], [x0 + w * (side ? 0.72 : 0.64), y0 + h * (0.28 + k * 0.035)]], 4, OC.skinD);
  const sx = x0 + w * (side ? 0.2 : 0.7), sy = y0 + h * 0.12; T.line(g, [[sx, sy], [sx + 30, sy + 70]], 6, OC.skinDD); for (const f of [0.2, 0.5, 0.8]) T.line(g, [[sx + 30 * f - 12, sy + 70 * f + 4], [sx + 30 * f + 12, sy + 70 * f - 6]], 4, OC.skinLL);
}
function octoEye(g, x, y, w, h, look, angry) {
  box(g, x, y, w, h, '#fffaf0', 6); fill(g, x + 3, y + h - 14, w - 6, 10, '#e8dcc8');
  const iw = w * 0.52, ih = h * 0.74, ix = x + (w - iw) / 2 + look * w * 0.16, iy = y + h * 0.14;
  fill(g, ix, iy, iw, ih, angry ? '#ff4a3a' : OC.eye); fill(g, ix, iy + ih * 0.7, iw, ih * 0.3, angry ? '#c42a1e' : '#e0a010');
  fill(g, ix + iw * 0.25, iy + ih * 0.2, iw * 0.5, ih * 0.6, INK); fill(g, ix + 4, iy + 4, iw * 0.3, iw * 0.3, '#ffffff'); fill(g, ix + iw * 0.62, iy + ih * 0.66, 6, 6, '#ffffff');
  T.poly(g, [[x - 4, y - 4], [x + w + 4, y - 4], [x + w + 4, y + h * 0.22], [x - 4, y + h * 0.3]]); T.ink(g, OC.skin, 5);
}
function coat(g, side) {
  const B = side ? [[-120, -380], [110, -380], [150, -170], [100, -130], [-110, -130], [-150, -170]] : [[-150, -380], [150, -380], [180, -170], [120, -130], [-120, -130], [-180, -170]];
  T.poly(g, B); T.ink(g, OC.coat, 6);
  inside(g, B, () => {
    fill(g, -190, -384, 380, 16, OC.coatL); fill(g, -190, -384, 36, 260, OC.coatD); fill(g, -190, -164, 380, 40, OC.coatD); fill(g, 140, -384, 40, 260, OC.coatDD);
    for (const k of side ? [-60, 20] : [-110, 100]) T.line(g, [[k, -370], [k + 8, -260], [k - 4, -150]], 4, OC.coatDD);
    stitch(g, side ? [[-140, -150], [130, -150]] : [[-170, -150], [170, -150]], 'rgba(255,220,140,.7)');
    // pocket flaps with a gold button
    for (const px of side ? [-90] : [-130, 70]) { box(g, px, -214, 60, 20, OC.coatD, 4); oct(g, px + 30, -204, 6, C.gold, 3); }
  });
  T.poly(g, B); T.ink(g, null, 6);
  if (!side) {
    // jabot ruffles and lapels
    T.poly(g, [[-44, -380], [44, -380], [24, -150], [-24, -150]]); T.ink(g, OC.shirt, 5);
    for (let k = 0; k < 4; k++) { const yy = -360 + k * 46; T.poly(g, [[-30 + k * 3, yy], [30 - k * 3, yy], [22 - k * 3, yy + 34], [0, yy + 40], [-22 + k * 3, yy + 34]]); T.ink(g, '#ffffff', 4); T.line(g, [[-10, yy + 8], [-6, yy + 30]], 3, OC.shirtD); T.line(g, [[10, yy + 8], [6, yy + 30]], 3, OC.shirtD); }
    for (const sd of [-1, 1]) { T.poly(g, [[sd * 44, -380], [sd * 100, -380], [sd * 70, -280], [sd * 40, -250]]); T.ink(g, OC.coatD, 5); T.line(g, [[sd * 52, -372], [sd * 90, -372], [sd * 64, -286]], 4, C.gold); }
    for (const yy of [-240, -200, -160]) for (const sd of [-1, 1]) { oct(g, sd * 70, yy, 11, C.gold, 3); fill(g, sd * 70 - 6, yy - 6, 5, 4, C.goldL); }
    // a medal on a ribbon
    box(g, -126, -330, 26, 30, '#d83030', 3); fill(g, -118, -330, 8, 30, '#ffffff'); T.star4(g, -113, -282, 22, C.gold); T.star4(g, -113, -282, 11, C.goldL);
    for (const sd of [-1, 1]) { box(g, sd * 150 - 44, -400, 88, 32, C.gold, 5); fill(g, sd * 150 - 40, -396, 80, 8, C.goldL); for (let k = 0; k < 5; k++) { box(g, sd * 150 - 40 + k * 17, -368, 10, 26, C.goldD, 2); } }
  } else {
    T.poly(g, [[60, -380], [120, -380], [150, -170], [100, -150]]); T.ink(g, OC.shirt, 5);
    for (let k = 0; k < 3; k++) { const yy = -360 + k * 60; T.poly(g, [[70, yy], [124, yy + 6], [118, yy + 40], [90, yy + 44]]); T.ink(g, '#ffffff', 4); }
    T.poly(g, [[40, -380], [80, -380], [60, -270]]); T.ink(g, OC.coatD, 5);
    for (const yy of [-320, -260, -200]) { oct(g, 40, yy, 11, C.gold, 3); fill(g, 34, yy - 6, 5, 4, C.goldL); }
    box(g, -70, -400, 100, 32, C.gold, 5); for (let k = 0; k < 5; k++) box(g, -66 + k * 19, -368, 10, 26, C.goldD, 2);
  }
}
function octoMouth(g, hx, hy, side) {
  if (!side) {
    T.poly(g, [[hx - 64, hy - 94], [hx + 64, hy - 94], [hx + 48, hy - 54], [hx - 48, hy - 54]]); T.ink(g, '#4a1630', 5);
    for (let k = 0; k < 6; k++) { const tx = hx - 54 + k * 18; box(g, tx, hy - 94, 16, 14, k === 4 ? C.gold : '#fffaf0', 2); }
    fill(g, hx - 30, hy - 66, 60, 10, '#e05a8a');
    T.line(g, [[hx - 70, hy - 98], [hx - 56, hy - 88]], 5, OC.skinDD); T.line(g, [[hx + 70, hy - 98], [hx + 56, hy - 88]], 5, OC.skinDD);
  } else {
    T.poly(g, [[hx + 96, hy - 94], [hx + 170, hy - 90], [hx + 160, hy - 56], [hx + 94, hy - 60]]); T.ink(g, '#4a1630', 5);
    for (let k = 0; k < 3; k++) box(g, hx + 104 + k * 18, hy - 92, 16, 12, k === 1 ? C.gold : '#fffaf0', 2);
  }
}
// pose: 'stand' | 'swipe' (sabres high) | 'throw' (barrel over the head) | 'ink' (puffed, ink cloud) | 'dizzy' (head down: hit now)
export function octoFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'stand' } = o, br = Math.round(Math.sin(t * 2) * 6), dz = pose === 'dizzy';
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 520);
  for (const [a, c, ph] of [[2.1, 0.22, 0], [2.4, 0.18, 1], [1.05, -0.22, 2], [0.75, -0.18, 3]]) tentacle(g, a > 1.5 ? -80 : 80, -170, a, c, 7, 74, t, ph);
  coat(g, 0);
  const arm = (bx, by, a, c, ph, sab) => { const [ex, ey, ea] = tentacle(g, bx, by, a, c, 6, 58, t, ph); if (sab) cutlass(g, ex, ey, bx < 0 ? -0.5 : 0.5, 170); return [ex, ey]; };
  if (pose === 'swipe') { arm(-150, -340, -2.4, 0.12, 0, 1); arm(150, -340, -0.7, -0.12, 1, 1); arm(-160, -260, -2.9, 0.1, 2, 1); arm(160, -260, -0.25, -0.1, 3, 1); }
  else if (dz) { arm(-150, -300, 2.2, 0.15, 0, 1); arm(150, -300, 0.9, -0.15, 1, 1); arm(-160, -240, 2.6, 0.1, 2, 0); arm(160, -240, 0.5, -0.1, 3, 0); }
  else { arm(-150, -340, -2.0, -0.12, 0, 1); arm(150, -340, -1.1, 0.12, 1, 1); arm(-170, -250, 3.0, 0.14, 2, 1); arm(170, -250, 0.1, -0.14, 3, 1); }
  const hy = -340 + br + (dz ? 50 : 0), HP = bevPts(-170, hy - 360, 340, 380, 80);
  T.poly(g, HP); T.ink(g, OC.skin, 6); octoSkin(g, HP, -170, hy - 360, 340, 380, 0); T.poly(g, HP); T.ink(g, null, 6);
  if (dz) {
    for (const sd of [-1, 1]) { const cx = sd * 64, cy = hy - 150; box(g, cx - 42, cy - 34, 84, 68, '#fffaf0', 5); T.line(g, [[cx - 20, cy - 16], [cx + 20, cy + 16]], 8, INK); T.line(g, [[cx + 20, cy - 16], [cx - 20, cy + 16]], 8, INK); }
    for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1; T.star4(g, Math.cos(a) * 140, hy - 380 + Math.sin(a) * 30, 22, C.gold); }
  } else {
    octoEye(g, -124, hy - 204, 100, 88, 0.3, pose === 'swipe'); octoEye(g, 24, hy - 204, 100, 88, -0.3, pose === 'swipe');
    T.poly(g, [[-134, hy - 236], [-20, hy - 210], [-20, hy - 196], [-134, hy - 218]]); T.ink(g, OC.skinDD, 4);
    T.poly(g, [[134, hy - 236], [20, hy - 210], [20, hy - 196], [134, hy - 218]]); T.ink(g, OC.skinDD, 4);
    // gold monocle on a chain over the right eye
    T.poly(g, bevPts(16, hy - 212, 116, 104, 22)); g.lineWidth = 8; g.strokeStyle = C.gold; g.stroke(); T.line(g, [[130, hy - 150], [160, hy - 60], [150, hy + 20]], 3, C.goldD);
  }
  octoMouth(g, 0, hy, 0);
  for (const k of [-60, -20, 20, 60]) tentacle(g, k, hy - 46, Math.PI / 2 + k * 0.004, (k < 0 ? 0.25 : -0.25), 3, 24, t, k);
  tricorn(g, 0, hy - 330);
  if (pose === 'throw') { const [ex, ey] = arm(150, -330, -1.45, -0.07, 4, 0); barrel(g, { x: ex, y: ey + 40, s: 1.7, spin: 0.3 }); }
  if (pose === 'ink') { for (let k = 0; k < 5; k++) { const f = (t * 0.5 + k / 5) % 1; g.save(); g.globalAlpha = 0.85 * (1 - f * 0.6); oct(g, (k - 2) * 90 + f * 40, hy + 40 + f * 200, 50 + f * 90, '#2a1a34', 5); g.restore(); } }
  g.restore();
}
export function octoSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'stand' } = o, br = Math.round(Math.sin(t * 2) * 6);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 460);
  for (const [a, c, ph, bx] of [[2.5, 0.2, 0, -60], [2.0, 0.16, 1, -20], [1.0, -0.2, 2, 50], [0.6, -0.14, 3, 90]]) tentacle(g, bx, -170, a, c, 7, 72, t, ph);
  tentacle(g, -120, -300, -2.6, 0.12, 6, 50, t, 5);
  coat(g, 1);
  const hy = -340 + br, HP = [[-180, hy - 280], [-120, hy - 360], [60, hy - 360], [140, hy - 300], [170, hy - 150], [150, hy - 20], [-100, hy], [-180, hy - 100]];
  T.poly(g, HP); T.ink(g, OC.skin, 6); octoSkin(g, HP, -180, hy - 360, 350, 360, 1); T.poly(g, HP); T.ink(g, null, 6);
  octoEye(g, 40, hy - 204, 100, 88, 1, pose === 'swipe');
  T.poly(g, [[30, hy - 236], [146, hy - 210], [146, hy - 196], [30, hy - 218]]); T.ink(g, OC.skinDD, 4);
  octoMouth(g, 0, hy, 1);
  for (const k of [100, 140]) tentacle(g, k, hy - 46, Math.PI / 2, 0.25, 3, 24, t, k);
  tricorn(g, -10, hy - 330, 1);
  const [ex, ey] = tentacle(g, 120, -320, pose === 'swipe' ? -0.6 : -0.2, pose === 'swipe' ? 0.22 : 0.12, 6, 58, t, 7);
  cutlass(g, ex, ey, pose === 'swipe' ? 1.6 : 0.8, 170);
  g.restore();
}

// an ink cloud that sits on part of the screen for a while
export function inkCloud(g, x, y, r, t) { g.save(); g.globalAlpha = 0.9; for (const [dx, dy, k] of [[0, 0, 1], [-r * 0.7, r * 0.25, 0.75], [r * 0.7, r * 0.2, 0.8], [r * 0.15, -r * 0.6, 0.7], [-r * 0.4, -r * 0.45, 0.55]]) oct(g, x + dx + Math.sin(t * 2 + k * 5) * 6, y + dy, r * k, '#2a1a34', 5); fill(g, x - r * 0.5, y - r * 0.5, r * 0.3, r * 0.2, '#4a3a5a'); g.restore(); }
// a tentacle grabbing the rail and pulling the ship down on one side
export function railGrab(g, x, y, t, dir = 1) {
  const [ex, ey] = tentacle(g, x, y + 260, -Math.PI / 2 + dir * 0.1, dir * -0.3, 8, 60, t, 0);
  return [ex, ey];
}
