// World 12 «Іграшкова кімната» (levels 56-60): the heroes are toy-sized. Room background, tiles, foes and the boss Plush Bear.
// Same build as spacelevel.js: INK outline, light top bands, dark left sides. Feet at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1e1612';
export const box = (g, x, y, w, h, fillc, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fillc, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };

export const C = {
  wood: '#c8884a', woodL: '#e0a868', woodD: '#9a6234', woodDD: '#7a4a26',
  wall: '#7a9ab8', wallL: '#8aaac6', wallD: '#6a88a6',
  red: '#e8463c', redD: '#b42e2a', blue: '#3a82e0', blueD: '#2a5eac', yellow: '#ffc83a', yellowD: '#d89a1a', green: '#4ac06a', greenD: '#2e8e4a',
  paper: '#f4ecd8', paperD: '#d8ccb0', cream: '#fff6e0' };
export const BRICK = { red: [C.red, C.redD], blue: [C.blue, C.blueD], yellow: [C.yellow, C.yellowD], green: [C.green, C.greenD] };

// a warm grey haze over the far room: the toys you can stand on stay the brightest things on screen
export function dimBg(g, col = 'rgba(40,34,60,.38)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }

// ---------- background: a child's room seen from the floor, everything giant ----------
function wallpaper(g, h) {
  fill(g, 0, 0, 1920, h, C.wall);
  for (let x = 0; x < 1920; x += 160) fill(g, x, 0, 80, h, C.wallL);
  const r = rnd(5);
  for (let y = 60; y < h - 100; y += 180) for (let x = (y / 180 % 2) * 80 + 40; x < 1920; x += 160) {
    const c = ['#ffd86a', '#ffffff', '#ff9ab0'][Math.floor(r() * 3)];
    g.save(); g.globalAlpha = 0.5; T.poly(g, [[x, y - 14], [x + 6, y - 4], [x + 16, y - 4], [x + 8, y + 4], [x + 11, y + 14], [x, y + 8], [x - 11, y + 14], [x - 8, y + 4], [x - 16, y - 4], [x - 6, y - 4]]); T.ink(g, c, 0); g.restore();
  }
}
function windowFrame(g, x, y, w, h, t) {
  box(g, x - 16, y - 16, w + 32, h + 32, C.cream, 6);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = linGrad(g, 0, y, 0, y + h, ['#8ad0ff', '#c8eaff']); g.fillRect(x, y, w, h);
  // far roofs and a tree outside, then clouds drifting across
  for (const [a, b, c] of [[x + 20, y + h - 90, '#9ab4c8'], [x + 170, y + h - 130, '#8aa6bc'], [x + 300, y + h - 70, '#9ab4c8']]) { box(g, a, b, 110, 200, c, 0); T.poly(g, [[a - 10, b], [a + 55, b - 40], [a + 120, b]]); T.ink(g, '#c8746a', 0); }
  box(g, x + w - 110, y + h - 210, 30, 210, '#7a5a3a', 0); box(g, x + w - 170, y + h - 280, 150, 110, '#6ab86a', 0); box(g, x + w - 140, y + h - 320, 90, 60, '#7ac87a', 0);
  for (const [b, sp, sc, ph] of [[y + 70, 14, 1, 0], [y + 150, 9, 0.7, 260], [y + 40, 6, 0.55, 520]]) {
    const a = x - 160 + ((t * sp + ph) % (w + 320));
    box(g, a - 70 * sc, b - 20 * sc, 140 * sc, 40 * sc, '#ffffff', 0); box(g, a - 40 * sc, b - 44 * sc, 70 * sc, 30 * sc, '#ffffff', 0);
  }
  // a bird flaps by
  const bx = x + ((t * 40) % (w + 80)) - 40, by = y + 110 + Math.sin(t * 2) * 10, wing = Math.sin(t * 12) > 0 ? -10 : 6;
  T.line(g, [[bx - 14, by + wing], [bx, by], [bx + 14, by + wing]], 4, '#3a4a5a');
  g.restore();
  box(g, x + w / 2 - 8, y, 16, h, C.cream, 4); box(g, x, y + h / 2 - 8, w, 16, C.cream, 4);
  box(g, x - 30, y + h + 16, w + 60, 22, C.cream, 5);
  // curtains sway a little from the open window
  for (const [a, d] of [[x - 76, 1], [x + w - 4, -1]]) {
    const sw = Math.sin(t * 1.6 + d) * 10;
    T.poly(g, [[a, y - 40], [a + 80, y - 40], [a + 80 + sw * d, y + h + 60], [a + sw * d, y + h + 60]]); T.ink(g, '#e86a7a', 5);
    for (let k = 1; k < 4; k++) T.line(g, [[a + k * 20, y - 34], [a + k * 20 + sw * d, y + h + 54]], 5, '#c84a5a');
    box(g, a + (d > 0 ? 50 : 0) + sw * d * 0.6, y + h * 0.55, 30, 16, '#ffc83a', 4);
  }
  box(g, x - 96, y - 56, w + 192, 20, C.woodD, 5);
}
// sunbeam from the window with slow dust motes
function sunbeam(g, x, y, w, GY, t) {
  g.save(); g.globalAlpha = 0.13; T.poly(g, [[x, y], [x + w, y], [x + w + 360, GY], [x + 260, GY]]); T.ink(g, '#fff4c0', 0); g.restore();
  const r = rnd(41);
  for (let i = 0; i < 26; i++) { const px = x + 60 + r() * (w + 300), py = y + ((r() * (GY - y) + t * (10 + r() * 14)) % (GY - y)), a = 0.35 + 0.35 * Math.sin(t * 2 + i); g.save(); g.globalAlpha = a; fill(g, px + Math.sin(t + i) * 8, py, 5, 5, '#fff8d0'); g.restore(); }
}
// a giant shelf full of book spines and toy boxes, far behind
function farShelf(g, x, y, w) {
  box(g, x, y, w, 26, C.woodD, 5);
  for (const a of [x + 30, x + w - 60]) T.poly(g, [[a, y + 26], [a + 30, y + 26], [a + 30, y + 40], [a + 12, y + 40], [a + 12, y + 80], [a, y + 80]]), T.ink(g, '#8a8e98', 4);
  const r = rnd(x | 0); let a = x + 10;
  while (a < x + w - 40) {
    const bw = 26 + r() * 30, bh = 110 + r() * 70, c = ['#c84a4a', '#4a7ac8', '#e8b83a', '#4aa86a', '#9a5ac8'][Math.floor(r() * 5)];
    if (r() < 0.18) { box(g, a, y - 90, 110, 90, '#d8b080', 5); fill(g, a + 30, y - 60, 50, 24, '#c09060'); a += 120; continue; }
    box(g, a, y - bh, bw, bh, c, 4); fill(g, a + 4, y - bh + 20, bw - 8, 6, alpha('#ffffff', 0.4)); fill(g, a + 4, y - 30, bw - 8, 6, alpha('#ffffff', 0.4)); a += bw + 4;
  }
}
// a child's drawing pinned to the wall: house, sun and two square kids
function drawing(g, x, y, t) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.2) * 0.02);
  box(g, -90, 0, 180, 130, '#ffffff', 5); box(g, -8, -8, 16, 16, C.red, 3);
  box(g, -70, 60, 60, 50, '#ff9a5a', 3); T.poly(g, [[-76, 60], [-40, 30], [-4, 60]]); T.ink(g, '#c84a4a', 3);
  box(g, 40, 14, 30, 30, C.yellow, 3); for (const [a, b] of [[20, 52], [56, 60]]) { box(g, a, b, 14, 14, '#ffd0a0', 2); box(g, a - 2, b + 14, 18, 26, a < 30 ? C.blue : C.green, 2); }
  fill(g, -80, 112, 160, 6, '#4ac06a');
  g.restore();
}
// mobile hanging from the ceiling: square stars and a moon turning slowly on strings
function mobile(g, x, t) {
  const a = Math.sin(t * 0.8) * 0.5;
  T.line(g, [[x, 0], [x, 70]], 3, '#5a4a40');
  const arm = 150 * Math.cos(a);
  T.line(g, [[x - arm, 70], [x + arm, 70]], 6, C.woodD);
  [[-1, C.yellow, 110], [1, '#ff9ab0', 80], [-0.35, '#bfe4ff', 140], [0.45, C.yellow, 120]].forEach(([k, c, L], i) => {
    const hx = x + arm * k, sw = Math.sin(t * 1.4 + i) * 6;
    T.line(g, [[hx, 70], [hx + sw, 70 + L]], 3, '#5a4a40');
    g.save(); g.translate(hx + sw, 70 + L + 24); g.rotate(Math.sin(t + i) * 0.2);
    if (i === 2) { T.poly(g, [[-20, -26], [10, -26], [-4, -12], [-4, 12], [10, 26], [-20, 26]]); T.ink(g, c, 4); }
    else { T.poly(g, [[0, -26], [8, -8], [26, -8], [12, 4], [18, 24], [0, 12], [-18, 24], [-12, 4], [-26, -8], [-8, -8]]); T.ink(g, c, 4); }
    g.restore();
  });
}
// mid layer: giant toys on the floor. A rocking horse that rocks, a stacking pyramid, a train on a wooden track that rolls by
function rockingHorse(g, x, y, t) {
  const a = Math.sin(t * 1.5) * 0.12;
  g.save(); g.translate(x, y); g.rotate(a);
  T.poly(g, [[-170, -10], [-120, 6], [120, 6], [170, -10], [170, 6], [120, 22], [-120, 22], [-170, 6]]); T.ink(g, C.woodD, 6);
  for (const lx of [-90, -50, 50, 90]) box(g, lx - 12, -110, 24, 112, '#f0e0c8', 5);
  box(g, -120, -190, 220, 90, '#f0e0c8', 6); box(g, -110, -186, 200, 16, '#ffffff', 0);
  box(g, -40, -200, 80, 22, C.red, 5);
  box(g, 70, -300, 80, 130, '#f0e0c8', 6); box(g, 100, -330, 90, 70, '#f0e0c8', 6); box(g, 150, -310, 12, 12, INK, 0);
  for (let k = 0; k < 5; k++) box(g, 56, -320 + k * 26, 24, 26, '#9a5a3a', 4);
  box(g, -160, -190, 44, 24, '#9a5a3a', 4); box(g, -168, -168, 22, 60, '#9a5a3a', 4);
  g.restore();
}
function trainTrack(g, y, t) {
  for (let x = 0; x < 1920; x += 60) box(g, x, y - 8, 46, 16, C.woodL, 3);
  box(g, -10, y - 18, 1940, 12, C.woodD, 3);
  const tx = ((t * 70 + 1000) % 2600) - 500;
  const car = (x, c) => { box(g, x, y - 100, 150, 76, c, 5); fill(g, x + 6, y - 94, 138, 10, alpha('#ffffff', 0.3)); for (const w of [x + 30, x + 120]) { box(g, w - 20, y - 40, 40, 40, C.yellow, 5); fill(g, w - 6, y - 26, 12, 12, C.woodD); } };
  car(tx, C.blue); box(g, tx + 150, y - 50, 20, 10, '#5a4a40', 3); car(tx + 170, C.green);
  box(g, tx + 340, y - 110, 180, 86, C.red, 6); box(g, tx + 420, y - 180, 100, 72, C.red, 6); box(g, tx + 436, y - 166, 66, 40, '#bfe4ff', 4);
  box(g, tx + 360, y - 160, 34, 52, '#3a3a3a', 5);
  for (let k = 0; k < 3; k++) { const pf = (t * 1.5 + k / 3) % 1; g.save(); g.globalAlpha = 0.6 * (1 - pf); box(g, tx + 360 - pf * 80, y - 180 - pf * 120 - 20, 40 + pf * 30, 30 + pf * 20, '#ffffff', 0); g.restore(); }
  for (const w of [tx + 380, tx + 480]) { box(g, w - 22, y - 44, 44, 44, C.yellow, 5); fill(g, w - 6, y - 28, 12, 12, C.woodD); }
}
export function roomBg(g, t, GY = 860) {
  // far layer: wall, window, shelves, drawing, mobile
  wallpaper(g, GY);
  windowFrame(g, 700, 140, 420, 330, t);
  farShelf(g, 1260, 420, 560); farShelf(g, 70, 330, 440);
  drawing(g, 1500, 120, t);
  mobile(g, 380, t);
  box(g, -10, GY - 150, 1940, 40, C.cream, 5);
  fill(g, 0, GY - 110, 1920, 110, '#a8744a'); for (let x = 0; x < 1920; x += 220) fill(g, x, GY - 110, 6, 110, '#8a5c38');
  dimBg(g, 'rgba(46,40,70,.36)');
  sunbeam(g, 740, 470, 340, GY, t);
  // mid layer: big toys, lightly hazed
  for (let k = 0; k < 5; k++) { const w = 180 - k * 32, c = [C.red, C.yellow, C.green, C.blue, '#9a5ac8'][k]; box(g, 1180 - w / 2, GY - 110 - (k + 1) * 44, w, 44, c, 5); }
  box(g, 1172, GY - 110 - 5 * 44 - 40, 16, 40, C.woodD, 4);
  g.save(); g.translate(1640, GY - 110); g.scale(0.62, 0.62); rockingHorse(g, 0, 0, t); g.restore();
  trainTrack(g, GY - 24, t);
  dimBg(g, 'rgba(46,40,70,.32)');
}

// ---------- tiles (96 px at scale 1) ----------
const stud = (g, x, y, w, c, cd) => { box(g, x, y - 12, w, 14, c, 4); fill(g, x + 3, y - 9, w * 0.35, 4, alpha('#ffffff', 0.55)); fill(g, x + w - 6, y - 10, 4, 10, cd); };
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  if (kind === 'floor' || kind === 'floorD') {
    // parquet: plank rows of two lengths; the top tile has a light worn edge
    box(g, 0, 0, S, S, C.wood, lw); fill(g, 3, 3, 8, S - 6, C.woodD);
    for (let k = 1; k < 4; k++) fill(g, 3, k * 24, S - 6, 4, C.woodD);
    for (const [a, b] of [[48, 0], [24, 24], [72, 48], [36, 72]]) fill(g, a, b + 3, 4, 21, C.woodD);
    if (kind === 'floor') { box(g, 0, 0, S, 18, C.woodL, lw); fill(g, 3, 3, S - 6, 4, '#f4c888'); }
  } else if (kind === 'book' || kind === 'bookB' || kind === 'bookG') {
    // a book lying flat: hard cover on top and bottom, page edges in the middle, a ribbon bookmark
    const [c, cd] = kind === 'book' ? [C.red, C.redD] : kind === 'bookB' ? [C.blue, C.blueD] : [C.green, C.greenD];
    box(g, 0, 0, S, S, C.paper, lw);
    for (let k = 0; k < 7; k++) fill(g, 6, 30 + k * 8, S - 12, 2, C.paperD);
    box(g, 0, 0, S, 24, c, lw); fill(g, 3, 3, S - 6, 5, alpha('#ffffff', 0.4)); box(g, 0, S - 18, S, 18, cd, lw);
    fill(g, 3, 24, 8, S - 42, C.paperD);
    box(g, 62, 20, 12, 46, C.yellow, 3); T.poly(g, [[62, 66], [74, 66], [68, 58]]); T.ink(g, C.paper, 0);
  } else if (kind.startsWith('brick')) {
    // construction brick with square studs (never round): the player builds with these in level 57
    const [c, cd] = BRICK[kind.slice(6) || 'red'] || BRICK.red;
    box(g, 0, 0, S, S, c, lw); fill(g, 3, 3, 10, S - 6, cd); fill(g, 3, S - 12, S - 6, 9, cd);
    fill(g, 14, 6, S - 20, 6, alpha('#ffffff', 0.35));
    stud(g, 12, 2, 28, c, cd); stud(g, 56, 2, 28, c, cd);
  } else if (kind === 'block') {
    // wooden alphabet-style cube, but with a shape instead of a letter (no text in the game)
    box(g, 0, 0, S, S, '#f0d6a0', lw); fill(g, 3, 3, 8, S - 6, '#d0b07a');
    box(g, 12, 12, S - 24, S - 24, '#e8463c', 4);
    T.poly(g, [[48, 22], [56, 40], [74, 40], [60, 52], [66, 72], [48, 60], [30, 72], [36, 52], [22, 40], [40, 40]]); T.ink(g, C.yellow, 4);
  } else if (kind === 'shelf') {
    // thin shelf board: a third of a tile, held by a square bracket, reads as a thin ledge
    box(g, 0, 0, S, 30, C.woodL, lw); fill(g, 3, 3, S - 6, 5, '#f4c888'); fill(g, 3, 22, S - 6, 6, C.woodD);
    T.poly(g, [[34, 30], [62, 30], [62, 40], [44, 40], [44, 66], [34, 66]]); T.ink(g, '#8a8e98', 4);
  } else if (kind === 'box') {
    // toy box: cardboard with tape across the lid
    box(g, 0, 0, S, S, '#c89a62', lw); fill(g, 3, 3, 8, S - 6, '#a87a48');
    box(g, 0, 0, S, 16, '#d8ac74', lw); box(g, 38, 0, 20, S, '#e8d6a8', 3);
    T.poly(g, [[20, 50], [30, 40], [40, 50], [30, 60]]); T.ink(g, C.red, 3);
  }
  g.restore();
}

// ---------- level 56: a big book stands on its spine over a pit. Closed it is a wall (5 rows, too high to jump);
// a hit opens it and the covers lie flat left and right as a bridge 5 tiles wide. k: 0 closed, 1 open. (x, y) = spine bottom.
export function bigBook(g, x, y, k = 0, col = 'red', s = 1, t = 0) {
  const [c, cd] = BRICK[col] || BRICK.red;
  g.save(); g.translate(x, y); g.scale(s, s);
  const H = 480, W = 84;
  if (k < 0.05) {
    box(g, -W / 2, -H, W, H, c, 6); fill(g, -W / 2 + 4, -H + 4, 10, H - 8, cd);
    for (const b of [-H + 40, -60]) box(g, -W / 2, b, W, 14, C.yellow, 4);
    box(g, -10, -H / 2 - 20, 20, 40, C.cream, 4);
  } else {
    // two cover halves rotate down around the spine; page block between them
    for (const side of [-1, 1]) {
      const a = (1 - k) * Math.PI / 2;
      g.save(); g.rotate(side * -a);
      const w = H * 0.5;
      T.poly(g, side < 0 ? [[0, 30], [-w, 30], [-w, 0], [0, 0]] : [[0, 30], [w, 30], [w, 0], [0, 0]]); T.ink(g, c, 6);
      T.poly(g, side < 0 ? [[-6, 0], [-w + 12, 0], [-w + 12, -26], [-6, -26]] : [[6, 0], [w - 12, 0], [w - 12, -26], [6, -26]]); T.ink(g, C.paper, 5);
      for (let i = 1; i < 10; i++) fill(g, side < 0 ? -w + 12 + i * 22 : 6 + i * 22, -22, 3, 18, C.paperD);
      fill(g, side < 0 ? -w + 4 : w - 10, 6, 6, 18, cd);
      g.restore();
    }
    box(g, -12, -30, 24, 60, cd, 5);
  }
  g.restore();
}

// ---------- level 57: brick ghost (where the next brick will snap) and the bag that holds bricks ----------
export function brickGhost(g, x, y, col = 'yellow', t = 0, ok = 1) {
  const [c] = BRICK[col] || BRICK.yellow, a = 0.45 + 0.2 * Math.sin(t * 6);
  g.save(); g.globalAlpha = a; tile(g, 'brick_' + col, x, y, 1, t); g.restore();
  g.save(); g.setLineDash([12, 10]); g.strokeStyle = ok ? '#ffffff' : '#ff4a4a'; g.lineWidth = 5; g.strokeRect(x - 4, y - 16, 104, 116); g.restore();
  if (ok) glow(g, x + 48, y + 48, 70, c, 0.25);
}
// brick counter: a square bag icon with N small bricks above it (no digits: kids count bricks)
export function brickBag(g, x, y, n = 3, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -50, -70, 100, 70, '#8a5ac8', 6); box(g, -30, -88, 60, 22, '#6a3aa8', 5); fill(g, -44, -64, 10, 58, '#6a3aa8');
  const cols = ['red', 'blue', 'yellow', 'green'];
  for (let i = 0; i < n; i++) { const bx = -((n - 1) * 30) / 2 + i * 30 - 13, by = -130 - Math.abs(Math.sin(t * 3 + i)) * 6; g.save(); g.translate(bx, by); g.scale(0.27, 0.27); tile(g, 'brick_' + cols[i % 4], 0, 0, 1, t); g.restore(); }
  g.restore();
}

// ---------- level 57: the brick the player snaps on + placing animation (k 0 drop, 1 snapped) ----------
export function brickDrop(g, x, y, col = 'red', k = 1, t = 0) {
  const dy = (1 - k) * -80;
  if (k < 1) { g.save(); g.globalAlpha = 0.4 * (1 - k); for (let i = 1; i <= 3; i++) fill(g, x + 10 + i * 18, y + dy - 30 * i, 6, 24, '#ffffff'); g.restore(); }
  tile(g, 'brick_' + col, x, y + dy, 1, t);
  if (k >= 1) for (const [a, b] of [[-14, 10], [104, 10], [-10, 90], [100, 90]]) { T.line(g, [[x + a, y + b], [x + a + (a < 0 ? -18 : 18), y + b - 6]], 5, '#fff4c0'); }
}

// ---------- level 58: remote-control car. Square toy car, big wheels, antenna with a flag ----------
const CAR = { body: '#2ab0e8', bodyD: '#1a80b8', bodyL: '#7ad8ff', stripe: '#ffc83a' };
function wheel(g, x, y, r, t, spin = 1) {
  box(g, x - r, y - r, r * 2, r * 2, '#2a2a30', 5);
  g.save(); g.translate(x, y); g.rotate(t * 10 * spin); box(g, -r * 0.45, -r * 0.45, r * 0.9, r * 0.9, '#c8ccd4', 4); fill(g, -r * 0.12, -r * 0.6, r * 0.24, r * 1.2, '#8a8e98'); g.restore();
}
export function carSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, drive = 0 } = o, bump = drive ? Math.abs(Math.sin(t * 14)) * 4 : 0;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (drive) { g.save(); g.globalAlpha = 0.5; for (let i = 0; i < 3; i++) fill(g, -150 - i * 30, -60 + i * 18, 40 - i * 8, 6, '#ffffff'); g.restore(); }
  wheel(g, -66, -30, 30, t * drive); wheel(g, 70, -30, 30, t * drive);
  g.translate(0, -bump);
  T.poly(g, [[-120, -40], [120, -40], [130, -70], [120, -96], [-110, -96], [-124, -70]]); T.ink(g, CAR.body, 6);
  fill(g, -116, -92, 230, 8, CAR.bodyL); fill(g, -120, -56, 250, 12, CAR.bodyD);
  T.poly(g, [[-60, -96], [-40, -150], [50, -150], [80, -96]]); T.ink(g, CAR.body, 6);
  T.poly(g, [[-44, -100], [-30, -140], [10, -140], [10, -100]]); T.ink(g, '#bfe8ff', 4); T.poly(g, [[20, -100], [20, -140], [44, -140], [64, -100]]); T.ink(g, '#bfe8ff', 4);
  fill(g, -100, -80, 200, 10, CAR.stripe);
  box(g, 114, -86, 16, 14, '#fff4a0', 4); glow(g, 140, -80, 40, '#fff4a0', 0.4); box(g, -128, -86, 12, 14, '#ff5a5a', 4);
  // antenna with a little flag that flutters
  T.line(g, [[-90, -96], [-110, -210]], 4, '#3a3a3a'); const f = Math.sin(t * 10) * 6;
  T.poly(g, [[-110, -210], [-150, -200 + f], [-110, -186]]); T.ink(g, '#ff5a5a', 3); box(g, -116, -218, 12, 12, '#ff5a5a', 3);
  g.restore();
}
export function carFront(g, o) {
  const { x, y, s = 1, t = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const d of [-1, 1]) { box(g, d * 92 - 22, -66, 44, 66, '#2a2a30', 5); fill(g, d * 92 - 14, -56, 28, 8, '#5a5a62'); }
  T.poly(g, [[-96, -40], [96, -40], [100, -96], [-100, -96]]); T.ink(g, CAR.body, 6); fill(g, -92, -90, 184, 8, CAR.bodyL);
  T.poly(g, [[-70, -96], [-56, -150], [56, -150], [70, -96]]); T.ink(g, CAR.body, 6); T.poly(g, [[-56, -102], [-46, -140], [46, -140], [56, -102]]); T.ink(g, '#bfe8ff', 4);
  box(g, -50, -78, 100, 26, '#3a3a40', 4); for (let k = -2; k <= 2; k++) fill(g, k * 18 - 3, -74, 6, 18, '#8a8e98');
  for (const d of [-1, 1]) { box(g, d * 72 - 12, -84, 24, 20, '#fff4a0', 4); glow(g, d * 72, -74, 40, '#fff4a0', 0.35); }
  T.line(g, [[-70, -96], [-80, -210]], 4, '#3a3a3a'); const f = Math.sin(t * 10) * 6; T.poly(g, [[-80, -210], [-120, -200 + f], [-80, -186]]); T.ink(g, '#ff5a5a', 3);
  g.restore();
}
// remote control the hero holds (and the HUD icon): two square sticks, a red button, a blinking light
export function remote(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -70, -50, 140, 90, '#4a4a58', 6); fill(g, -64, -44, 128, 8, '#6a6a7a');
  T.line(g, [[50, -50], [60, -120]], 5, '#3a3a3a'); box(g, 54, -130, 12, 12, '#ff5a5a', 3);
  for (const d of [-1, 1]) { box(g, d * 34 - 16, -16, 32, 32, '#2a2a30', 4); box(g, d * 34 - 6 + Math.sin(t * 4 + d) * 6, -34, 12, 24, '#c8ccd4', 3); }
  box(g, -10, 18, 20, 14, C.red, 3);
  if (Math.sin(t * 6) > 0) glow(g, 60, -124, 22, '#ff5a5a', 0.6);
  g.restore();
}
// floor button the car drives onto (k 0 up, 1 pressed) and the toy fence gate it lifts (k 0 shut, 1 open)
export function floorButton(g, x, y, k = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -60, -14, 120, 14, '#8a8e98', 5); const h = 26 * (1 - k);
  box(g, -44, -14 - h, 88, h + 2, k ? '#4ac06a' : C.red, 5); if (k) glow(g, 0, -20, 60, '#4ac06a', 0.4);
  g.restore();
}
export function toyGate(g, x, y, k = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -16, -300, 32, 300, C.woodD, 5); box(g, 160, -300, 32, 300, C.woodD, 5);
  g.save(); g.translate(0, -k * 240); g.beginPath(); g.rect(16, -300, 144, 300); g.clip();
  for (let i = 0; i < 4; i++) { box(g, 22 + i * 36, -290, 28, 290, ['#ffc83a', '#e8463c', '#3a82e0', '#4ac06a'][i], 4); T.poly(g, [[22 + i * 36, -290], [36 + i * 36, -306], [50 + i * 36, -290]]); T.ink(g, ['#ffc83a', '#e8463c', '#3a82e0', '#4ac06a'][i], 4); }
  box(g, 16, -230, 144, 22, C.wood, 4); box(g, 16, -90, 144, 22, C.wood, 4);
  g.restore(); g.restore();
}

// ---------- level 59: pogo spring under the hero. k 0 squashed (on the floor), 1 stretched (in the air) ----------
export function pogo(g, x, y, k = 1, s = 1, front = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const L = 50 + k * 60, n = 6;
  box(g, -30, -12, 60, 12, '#3a3a40', 4);
  const pts = []; for (let i = 0; i <= n * 2; i++) pts.push([(i % 2 ? 1 : -1) * (front ? 26 : 22), -12 - L * i / (n * 2)]);
  T.line(g, pts, 10, INK); T.line(g, pts, 5, '#c8ccd4');
  box(g, -46, -12 - L - 16, 92, 16, C.red, 5); fill(g, -42, -12 - L - 13, 84, 4, '#ff9a8a');
  g.restore();
}

// ---------- shared build for toy foes (like the rats v2 and the Rat King): bevelled blocks, shade bands clipped
// to each part (light top, dark left side and bottom), block eyes with a highlight, stitched patches ----------
export const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
export function shaded(g, pts, base, bands, lw = 6) {
  T.poly(g, pts); T.ink(g, base, lw);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
// a block with the standard light: top band, dark left band, dark bottom band
export function sblock(g, x, y, w, h, base, light, dark, c = 0, lw = 6) {
  shaded(g, c ? bevPts(x, y, w, h, c) : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], base, [[x - 2, y - 2, w + 4, Math.max(6, h * 0.12), light], [x - 2, y - 2, Math.max(8, w * 0.16), h + 4, dark], [x - 2, y + h - Math.max(6, h * 0.14), w + 4, h, dark]], lw);
}
export function blockEye(g, x, y, w, h, iris, angry, look = 0) {
  box(g, x, y, w, h, '#ffffff', 5); fill(g, x + 3, y + h - 9, w - 6, 6, '#d8dce8');
  const iw = w * 0.5, ix = x + (w - iw) / 2 + look * w * 0.16;
  fill(g, ix, y + h * 0.16, iw, h * 0.72, angry ? '#ff4a3a' : iris); fill(g, ix + iw * 0.25, y + h * 0.3, iw * 0.5, h * 0.44, INK); fill(g, ix + iw * 0.12, y + h * 0.2, iw * 0.3, h * 0.18, '#ffffff');
}
export function brow(g, x0, y0, x1, y1, th = 12) { T.poly(g, [[x0, y0], [x1, y1], [x1, y1 + th], [x0, y0 + th]]); T.ink(g, INK, 0); }
export function patch(g, x, y, w, h, col) { box(g, x, y, w, h, col, 4); fill(g, x + 4, y + 4, w - 8, 5, alpha('#ffffff', 0.35)); for (let k = 6; k < w - 4; k += 12) { fill(g, x + k, y - 4, 4, 8, INK); fill(g, x + k, y + h - 4, 4, 8, INK); } for (let k = 6; k < h - 4; k += 12) { fill(g, x - 4, y + k, 8, 4, INK); fill(g, x + w - 4, y + k, 8, 4, INK); } }
// a straight limb block from a to b
export function limb(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
function rivet(g, x, y, r = 6) { box(g, x - r, y - r, r * 2, r * 2, '#c8ccd4', 3); fill(g, x - r + 2, y - r + 2, r * 0.8, r * 0.6, '#ffffff'); }

// ---------- foe: wind-up soldier (levels 56, 57, 60). A painted wooden toy: fur busby with a plume, red coat with
// white cross belts and gold epaulettes, paint chips show bare wood; a tin wind-up key turns on the back ----------
const SOL = { coat: '#d23a36', coatL: '#ee6a5a', coatD: '#9a2224', pants: '#2a4aa0', pantsL: '#4a6ac8', pantsD: '#1a2e70', hat: '#2a2430', hatL: '#4a4252', gold: '#ffc83a', goldD: '#c8901a', skin: '#f2c49a', skinL: '#ffdcb8', skinD: '#d09a72', wood: '#d8b07a' };
function windKey(g, x, y, t, s = 1) {
  g.save(); g.translate(x, y); g.scale(Math.cos(t * 6) * s, s);
  sblock(g, -8, -10, 16, 20, '#a8acb4', '#e0e4ec', '#7a7e88', 0, 3);
  for (const d of [-1, 1]) { shaded(g, [[d * 8, -6], [d * 36, -26], [d * 40, -20], [d * 40, 20], [d * 36, 26], [d * 8, 6]], '#b8bcc4', [[-44, -30, 88, 8, '#ffffff'], [-44, 16, 88, 12, '#7a7e88']], 4); box(g, d * 24 - 5, -5, 10, 10, '#7a7e88', 2); }
  g.restore();
}
function busby(g, x, y, w, h, side) {
  // fur hat: dark block with short fur strokes in two tones, gold chin strap, red-white plume, gold badge
  sblock(g, x, y, w, h, SOL.hat, SOL.hatL, '#18141c', 8);
  g.save(); T.poly(g, bevPts(x, y, w, h, 8)); g.clip();
  const r = rnd(w | 0); for (let i = 0; i < 40; i++) { const a = x + r() * w, b = y + r() * h; fill(g, a, b, 4, 10 + r() * 8, r() < 0.5 ? '#4a4252' : '#141018'); }
  g.restore();
  const px = side ? x + w * 0.7 : x + w * 0.62;
  sblock(g, px, y - 10, 18, 56, '#ffffff', '#ffffff', '#c8ccd8', 0, 4); fill(g, px + 3, y + 14, 12, 30, C.red);
  box(g, x + w / 2 - 14 + (side ? 10 : 0), y + h * 0.45, 28, 28, SOL.gold, 4); fill(g, x + w / 2 - 6 + (side ? 10 : 0), y + h * 0.45 + 6, 10, 8, '#fff0a0');
  sblock(g, x - 4, y + h - 14, w + 8, 14, SOL.gold, '#fff0a0', SOL.goldD, 0, 4);
}
function sabre(g, len = 120) {
  sblock(g, -10, -14, 20, 26, SOL.gold, '#fff0a0', SOL.goldD, 0, 3); box(g, -18, 10, 36, 8, SOL.goldD, 3);
  shaded(g, [[-6, 18], [6, 18], [10, len], [0, len + 16], [-6, len]], '#dfe6f0', [[-8, 18, 4, len, '#a8b0c0'], [2, 18, 3, len, '#ffffff']], 4);
}
function boot(g, x, y, w) { shaded(g, [[x, y], [x + w, y], [x + w + 6, y + 20], [x + w + 6, y + 30], [x - 2, y + 30], [x - 2, y + 20]], '#2a2022', [[x - 4, y - 2, w + 12, 6, '#5a4a4e'], [x - 4, y + 24, w + 12, 8, '#0e0a0c']], 5); fill(g, x + w * 0.55, y + 6, 8, 6, '#8a7a7e'); }
function solFace(g, x, y, w, h, side, attack) {
  sblock(g, x, y, w, h, SOL.skin, SOL.skinL, SOL.skinD, 6);
  // two paint chips show the bare wood under the skin paint
  box(g, x + w * 0.72, y + h * 0.08, 10, 8, SOL.wood, 0); T.line(g, [[x + w * 0.72, y + h * 0.12], [x + w * 0.72 + 10, y + h * 0.12]], 2, '#b08a5a');
  const ex = side ? [x + w * 0.52] : [x + w * 0.14, x + w * 0.56];
  ex.forEach(e => blockEye(g, e, y + h * 0.26, w * 0.3, h * 0.26, '#3a7ad0', 0, side ? 1 : 0));
  if (side) brow(g, x + w * 0.44, y + h * 0.12, x + w * 0.86, y + h * 0.2, 9);
  else { brow(g, x + w * 0.1, y + h * 0.12, x + w * 0.46, y + h * 0.22, 9); brow(g, x + w * 0.9, y + h * 0.12, x + w * 0.54, y + h * 0.22, 9); }
  for (const c of side ? [x + w * 0.36] : [x + w * 0.06, x + w * 0.8]) fill(g, c, y + h * 0.58, w * 0.14, h * 0.1, '#ff8a8a');
  // block moustache and gritted teeth
  const mx = side ? x + w * 0.5 : x + w * 0.2, mw = side ? w * 0.46 : w * 0.6;
  shaded(g, [[mx, y + h * 0.6], [mx + mw, y + h * 0.6], [mx + mw + 6, y + h * 0.7], [mx - 6, y + h * 0.7]], '#3a2a22', [[mx - 8, y + h * 0.6, mw + 16, 4, '#6a5244']], 3);
  box(g, mx + mw * 0.15, y + h * 0.74, mw * 0.7, h * 0.14, attack ? '#ffffff' : '#7a2a2a', 4);
  if (attack) for (let k = 1; k < 4; k++) fill(g, mx + mw * 0.15 + k * mw * 0.175, y + h * 0.74, 3, h * 0.14, INK);
}
export function soldierSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, walk = 1, attack = 0 } = o, ph = Math.sin(t * 8) * walk, bob = Math.abs(ph) * 4;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-60, -6, 130, 10);
  windKey(g, -52, -152 - bob, t, 1.1); sblock(g, -48, -160 - bob, 14, 16, '#8a8e98', '#c8ccd4', '#5a5e68', 0, 3);
  for (const [d, c, cl] of [[-1, SOL.pantsD, SOL.pants], [1, SOL.pants, SOL.pantsL]]) {
    g.save(); g.translate(0, -92); g.rotate(ph * 0.4 * d);
    sblock(g, -15, 0, 30, 70, c, cl, SOL.pantsD, 0, 5); fill(g, 6, 4, 6, 62, '#ffffff'); boot(g, -16, 64, 34); g.restore();
  }
  g.translate(0, -bob);
  // coat with tails at the back
  shaded(g, [[-38, -204], [38, -204], [40, -96], [-20, -96], [-44, -70], [-44, -96]], SOL.coat, [[-50, -210, 100, 14, SOL.coatL], [-50, -210, 14, 150, SOL.coatD], [-50, -110, 100, 20, SOL.coatD]], 6);
  for (const yy of [-180, -150, -120]) T.line(g, [[-28, yy], [-10, yy + 6]], 3, SOL.coatD);
  T.poly(g, [[-30, -200], [-18, -200], [34, -104], [22, -104]]); T.ink(g, '#ffffff', 4); fill(g, -26, -198, 4, 6, '#d8dce8');
  for (let k = 0; k < 3; k++) { box(g, 26, -186 + k * 28, 12, 12, SOL.gold, 3); fill(g, 28, -184 + k * 28, 4, 4, '#fff8c0'); }
  sblock(g, -42, -102, 84, 16, '#2a2022', '#5a4a4e', '#0e0a0c', 0, 4); sblock(g, -10, -104, 22, 20, SOL.gold, '#fff0a0', SOL.goldD, 0, 3);
  // epaulette with fringe
  sblock(g, -16, -214, 40, 16, SOL.gold, '#fff0a0', SOL.goldD, 0, 4); for (let k = 0; k < 5; k++) fill(g, -14 + k * 8, -198, 4, 12, SOL.goldD);
  solFace(g, -30, -270, 60, 66, 1, attack);
  busby(g, -34, -356, 68, 90, 1);
  g.save(); g.translate(4, -190); g.rotate(attack ? -1.6 : 0.2 + ph * 0.2);
  sblock(g, -13, 0, 26, 66, SOL.coat, SOL.coatL, SOL.coatD, 0, 5); sblock(g, -14, 56, 28, 14, '#ffffff', '#ffffff', '#c8ccd8', 0, 4); box(g, -11, 70, 22, 16, '#ffffff', 4);
  g.translate(0, 84); g.rotate(attack ? 0.3 : -0.4); sabre(g); g.restore();
  g.restore();
}
export function soldierFront(g, o) {
  const { x, y, s = 1, t = 0, walk = 1, attack = 0 } = o, ph = Math.sin(t * 8) * walk;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-70, -6, 140, 10);
  for (const d of [-1, 1]) { const lift = Math.max(0, ph * d) * 14; sblock(g, d * 21 - 15, -94 - lift, 30, 72, d < 0 ? SOL.pantsD : SOL.pants, SOL.pantsL, SOL.pantsD, 0, 5); fill(g, d * 21 + (d < 0 ? -11 : 7), -90 - lift, 5, 64, '#ffffff'); boot(g, d * 21 - 17, -28 - lift, 34); }
  shaded(g, [[-52, -204], [52, -204], [54, -96], [-54, -96]], SOL.coat, [[-60, -210, 120, 14, SOL.coatL], [-60, -210, 16, 120, SOL.coatD], [-60, -112, 120, 20, SOL.coatD]], 6);
  // cross belts with a gold plate where they meet
  for (const d of [-1, 1]) { T.poly(g, [[d * 46, -200], [d * 30, -200], [-d * 46, -110], [-d * 30, -110]]); T.ink(g, '#ffffff', 4); }
  sblock(g, -14, -168, 28, 26, SOL.gold, '#fff0a0', SOL.goldD, 4, 4);
  for (let k = 0; k < 3; k++) if (k !== 1) { box(g, -6, -194 + k * 34, 12, 12, SOL.gold, 3); fill(g, -4, -192 + k * 34, 4, 4, '#fff8c0'); }
  sblock(g, -56, -104, 112, 16, '#2a2022', '#5a4a4e', '#0e0a0c', 0, 4); sblock(g, -12, -106, 24, 20, SOL.gold, '#fff0a0', SOL.goldD, 0, 3);
  // a chip of paint on the coat shows the wood
  box(g, 26, -132, 14, 10, SOL.wood, 0); T.line(g, [[26, -128], [40, -128]], 2, '#b08a5a');
  for (const d of [-1, 1]) { sblock(g, d * 60 - 22, -214, 44, 18, SOL.gold, '#fff0a0', SOL.goldD, 0, 4); for (let k = 0; k < 5; k++) fill(g, d * 60 - 20 + k * 9, -198, 4, 12, SOL.goldD); }
  sblock(g, -80, -194, 26, 74, SOL.coatD, SOL.coat, '#7a1a1c', 0, 5); box(g, -80, -126, 26, 14, '#ffffff', 4); box(g, -78, -112, 22, 18, '#ffffff', 4);
  g.save(); g.translate(66, -194); g.rotate(attack ? -2.4 : 0);
  sblock(g, -13, 0, 26, 74, SOL.coat, SOL.coatL, SOL.coatD, 0, 5); box(g, -13, 66, 26, 14, '#ffffff', 4); box(g, -11, 80, 22, 18, '#ffffff', 4);
  g.translate(0, 96); sabre(g, 100); g.restore();
  solFace(g, -36, -272, 72, 68, 0, attack);
  busby(g, -40, -360, 80, 92, 0);
  windKey(g, 0, -162, t + 0.4, 0.7);
  g.restore();
}

// ---------- foe: bouncy ball (levels 56, 59). A rubber beach ball made square: a white cap, four painted panels with
// their own light and shade, a thick rubber rim, a grey valve, a big shine. In the air it stretches, on landing it
// squashes, squints and kicks up dust; seen from the side the panels roll and the face looks where it bounces ----------
const BALL = [['#e8463c', '#ff7a6a', '#b42e2a'], ['#ffc83a', '#ffe48a', '#d89a1a'], ['#3a82e0', '#7ab4ff', '#2a5eac'], ['#4ac06a', '#8ae09a', '#2e8e4a']];
function dustPuff(g, x, y, d, t) { for (let i = 0; i < 3; i++) { const k = (t * 2 + i / 3) % 1; g.save(); g.globalAlpha = 0.7 * (1 - k); sblock(g, x + d * (20 + k * 60 + i * 14) - 12, y - 10 - k * 30 - i * 6, 24 - i * 4, 18 - i * 3, '#f0e0c8', '#ffffff', '#c8b090', 4, 3); g.restore(); } }
const oct8 = r => [[-r * 0.42, -r], [r * 0.42, -r], [r, -r * 0.42], [r, r * 0.42], [r * 0.42, r], [-r * 0.42, r], [-r, r * 0.42], [-r, -r * 0.42]];
export function ballFoe(g, o) {
  const { x, y, s = 1, t = 0, angry = 1, squash = 0, side = 0, facing = 1 } = o, r = 64;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  const sx = squash ? 1.3 : 0.94, sy = squash ? 0.72 : 1.08;
  if (!squash) { g.save(); g.globalAlpha = 0.45; for (let i = 0; i < 3; i++) fill(g, (i - 1) * 26 - 5 - (side ? 30 : 0), r * 2.3 - 30 + i * 10 - 2 * r * sy, 10, 22 - i * 4, '#ffffff'); g.restore(); }
  if (side && !squash) { g.save(); g.globalAlpha = 0.5; for (let i = 1; i <= 3; i++) fill(g, -r - 20 - i * 30, -r * 1.2 + i * 18, 26, 7, '#ffffff'); g.restore(); }
  g.save(); g.translate(0, -r * sy); g.scale(sx, sy); if (side && !squash) g.rotate(-0.12);
  const P = oct8(r);
  T.poly(g, P); T.ink(g, '#ffffff', 7);
  g.save(); T.poly(g, P); g.clip();
  // panels: four coloured slices under a white cap; from the side they roll by
  const pw = 44, off = side ? (t * 50) % (pw * 4) : 0;
  for (let k = -6; k <= 6; k++) {
    const [c, cl, cd] = BALL[((k % 4) + 4) % 4], px = -pw * 2 + k * pw + off;
    fill(g, px, -r * 0.42, pw, r * 1.6, c); fill(g, px, -r * 0.42, pw, 8, cl); fill(g, px, -r * 0.42, 7, r * 1.6, cd);
  }
  fill(g, -r, -r, r * 2, r * 0.58, '#ffffff'); fill(g, -r, -r * 0.46, r * 2, 6, '#d8dce8');
  // rubber thickness: a dark rim inside the outline, deeper shade at the bottom and left
  fill(g, -r, -r, 16, r * 2, 'rgba(60,20,50,.22)'); fill(g, -r, r * 0.5, r * 2, r, 'rgba(60,20,50,.3)');
  T.poly(g, oct8(r - 8)); g.lineWidth = 6; g.strokeStyle = 'rgba(60,20,50,.18)'; g.stroke();
  // scuffs and a big square shine
  for (const [a, b] of [[-30, 40], [30, 48], [44, -6]]) T.line(g, [[a, b], [a + 12, b - 4]], 3, 'rgba(60,20,40,.45)');
  fill(g, -r * 0.66, -r * 0.84, r * 0.42, r * 0.22, '#ffffff'); fill(g, -r * 0.66, -r * 0.56, r * 0.16, r * 0.14, '#ffffff');
  g.restore();
  T.poly(g, P); T.ink(g, null, 7);
  sblock(g, r * 0.34, -r - 10, 18, 14, '#8a8e98', '#c8ccd4', '#5a5e68', 0, 3);
  const fx = side ? 20 : 0;
  if (squash) {
    for (const d of side ? [1] : [-1, 1]) { const ex = side ? fx + 14 : d * 24; T.line(g, [[ex - 16, -18], [ex, -10], [ex + 16, -18]], 7, INK); brow(g, ex - 18, -34, ex + 18, -30, 7); }
    shaded(g, [[fx - 30, 6], [fx + 30, 6], [fx + 24, 28], [fx - 24, 28]], '#7a1a2a', [[fx - 30, 20, 60, 10, '#ff6a8a']], 4);
    for (let k = 0; k < 4; k++) box(g, fx - 24 + k * 13, 6, 10, 8, '#ffffff', 2);
  } else {
    (side ? [fx] : [-42, 4]).forEach(e => blockEye(g, e, -30, 38, 34, '#3a7ad0', angry, side ? 1 : 0));
    if (angry) { if (side) brow(g, fx - 6, -48, fx + 44, -36, 9); else { brow(g, -48, -50, -4, -38, 9); brow(g, 48, -50, 4, -38, 9); } }
    if (!side) for (const d of [-1, 1]) fill(g, d * 40 - 8, 10, 16, 10, '#ff8aa0');
    shaded(g, [[fx - 18, 14], [fx + 18, 14], [fx + 14, 34], [fx - 14, 34]], '#7a1a2a', [[fx - 20, 26, 40, 10, '#ff6a8a']], 4);
    fill(g, fx - 14, 14, 28, 6, '#ffffff'); for (const k of [-5, 5]) fill(g, fx + k - 1, 14, 2, 6, INK);
  }
  g.restore();
  if (squash) { dustPuff(g, -r * 1.1, 0, -1, t); dustPuff(g, r * 1.1, 0, 1, t); }
  g.restore();
}

// ---------- foe: jack-in-the-box (levels 57, 58). A painted tin box with rivets and a crank; the lid flies open and
// a jester head on a spring bites: two-colour hat with bells, red nose, wide grin with teeth ----------
function jester(g, side, t) {
  const fx = side ? 12 : 0;
  sblock(g, -52, -102, 104, 94, '#fff0dc', '#ffffff', '#e0c8a8', 10, 6);
  for (const c of side ? [fx - 30] : [-44, 26]) fill(g, c, -48, 18, 12, '#ff8a8a');
  (side ? [fx + 4] : [-38, 6]).forEach(e => blockEye(g, e, -80, 32, 28, '#4ac06a', 1, side ? 1 : 0));
  if (side) brow(g, fx - 2, -96, fx + 40, -86, 8); else { brow(g, -42, -98, -6, -88, 8); brow(g, 42, -98, 6, -88, 8); }
  sblock(g, fx - 12 + (side ? 30 : 0), -56, 24, 20, C.red, '#ff8a7a', C.redD, 4, 4);
  // wide grin with square teeth and one gap
  shaded(g, [[fx - 36, -34], [fx + 36, -34], [fx + 28, -14], [fx - 28, -14]], '#5a1420', [[fx - 40, -20, 80, 8, '#a83040']], 4);
  for (let k = 0; k < 5; k++) if (k !== 3) { box(g, fx - 30 + k * 13, -34, 10, 9, '#ffffff', 2); }
  // two-colour jester hat, a bell on each tip
  shaded(g, [[-56, -100], [0, -100], [-30, -150], [-70, -170]], '#8a5ac8', [[-80, -174, 20, 80, '#6a3aa8']], 5);
  shaded(g, [[0, -100], [56, -100], [70, -170], [30, -150]], C.yellow, [[56, -174, 20, 80, C.yellowD]], 5);
  for (const [bx, by] of [[-70, -170], [70, -170]]) { const sw = Math.sin(t * 8 + bx) * 4; sblock(g, bx - 12 + sw, by - 22, 24, 24, '#ffd23f', '#fff4a0', '#c89a1a', 6, 4); fill(g, bx - 6 + sw, by - 8, 12, 3, INK); }
  sblock(g, -58, -108, 116, 14, '#4ac06a', '#7ae08a', '#2e8e4a', 0, 4);
}
export function jackBox(g, o) {
  const { x, y, s = 1, t = 0, open = 0, side = 0, facing = 1 } = o, shake = open ? 0 : Math.sin(t * 30) * 3;
  g.save(); g.translate(x + shake, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-80, -6, 160, 10);
  const W = side ? 110 : 130, [bc, bl, bd] = side ? ['#3a82e0', '#6aa8ff', '#2a5eac'] : ['#4ac06a', '#7ae08a', '#2e8e4a'];
  if (open) {
    const L = 150 * open, n = 5, pts = []; for (let i = 0; i <= n * 2; i++) pts.push([(i % 2 ? 1 : -1) * 22 + Math.sin(t * 8) * 6 * i / n, -130 - L * i / (n * 2)]);
    T.line(g, pts, 13, INK); T.line(g, pts, 7, '#a8acb4'); T.line(g, pts.map(([a, b]) => [a - 2, b - 2]), 2, '#ffffff');
    const hx = pts[pts.length - 1][0], hy = -130 - L;
    g.save(); g.translate(hx, hy); g.rotate(Math.sin(t * 6) * 0.15); jester(g, side, t); g.restore();
  }
  sblock(g, -W / 2, -130, W, 130, bc, bl, bd, 0, 6);
  shaded(g, bevPts(-W / 2 + 16, -114, W - 32, 96, 8), side ? '#5a9ef0' : C.yellow, [[-W, -118, W * 2, 10, '#ffffff'], [-W, -30, W * 2, 14, side ? '#3a7ad0' : C.yellowD]], 4);
  T.poly(g, [[0, -96], [8, -78], [26, -78], [12, -66], [18, -46], [0, -58], [-18, -46], [-12, -66], [-26, -78], [-8, -78]]); T.ink(g, C.red, 3); fill(g, -4, -88, 6, 8, '#ff9a8a');
  for (const [a, b] of [[-W / 2 + 8, -122], [W / 2 - 8, -122], [-W / 2 + 8, -8], [W / 2 - 8, -8]]) rivet(g, a, b, 5);
  // scratches on the paint
  T.line(g, [[-W / 2 + 22, -24], [-W / 2 + 40, -14]], 2, alpha('#ffffff', 0.6));
  if (open) { g.save(); g.translate(-W / 2, -130); g.rotate(-2.3); sblock(g, 0, -14, W, 14, bd, bl, bd, 0, 5); g.restore(); }
  else sblock(g, -W / 2 - 6, -144, W + 12, 16, bd, bl, '#1e4a2e', 0, 5);
  if (side) { g.save(); g.translate(-W / 2 - 8, -66); sblock(g, -12, -8, 20, 16, '#8a8e98', '#c8ccd4', '#5a5e68', 0, 3); g.rotate(t * 8); limb(g, [0, 0], [0, 50], 9, '#a8acb4', 4); sblock(g, -12, 44, 24, 24, C.red, '#ff8a7a', C.redD, 4, 4); g.restore(); }
  g.restore();
}

// ---------- foe: spinning top (levels 58, 59). A wooden top seen a little from above: a turned handle, a flat painted
// crown with a square spiral, painted rings down the cone with wood grain and chips, a steel tip that strikes
// sparks. Spin marks run across the rings; beaten it lies on its side, dizzy ----------
const TOPR = [['#fff0dc', '#ffffff', '#d8c0a0'], ['#e8463c', '#ff7a6a', '#b42e2a'], ['#ffc83a', '#ffe48a', '#d89a1a'], ['#3a82e0', '#7ab4ff', '#2a5eac']];
export function topFoe(g, o) {
  const { x, y, s = 1, t = 0, side = 0, facing = 1, fallen = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (fallen) { g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-110, -6, 220, 10); g.translate(0, -80); g.rotate(1.42 + Math.sin(t * 6) * 0.06); }
  else { g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-70, -6, 140, 10); g.rotate((side ? -0.14 : 0) + Math.sin(t * 9) * 0.05); }
  if (side && !fallen) {
    g.save(); g.globalAlpha = 0.5; for (let i = 1; i <= 3; i++) fill(g, -140 - i * 26, -120 + i * 22, 34, 7, '#ffffff'); g.restore();
    for (let i = 0; i < 4; i++) { const k = (t * 3 + i / 4) % 1; sblock(g, -20 - k * 70, -10 - Math.sin(k * 3.14) * 30, 10, 10, '#fff4a0', '#ffffff', '#ffb02a', 0, 2); }
  }
  // steel tip
  shaded(g, [[-14, -22], [14, -22], [6, -2], [-6, -2]], '#a8acb4', [[-16, -24, 30, 6, '#ffffff'], [-16, -24, 8, 30, '#6a6e78']], 4);
  // cone: three painted rings narrowing to the tip
  const rings = [[-100, -150, 100, -104], [-104, -104, 92, -70], [-92, -70, 66, -44], [-66, -44, 16, -22]];
  rings.forEach(([lx, ty, rx, by], i) => {
    const [c, cl, cd] = TOPR[i], w0 = i ? -lx : 100, w1 = i ? rx : 104;
    const pts = [[-w0, ty], [w0, ty], [w1, by], [-w1, by]];
    shaded(g, pts, c, [[-w0 - 4, ty - 2, w0 * 2 + 8, 7, cl], [-w0 - 4, ty - 2, 20, by - ty + 4, cd], [-w0, by - 6, w0 * 2, 8, cd]], 5);
    g.save(); T.poly(g, pts); g.clip();
    for (let k = 1; k < 3; k++) T.line(g, [[-w0, ty + k * (by - ty) / 3], [w0, ty + k * (by - ty) / 3 + 2]], 2, 'rgba(70,30,10,.25)');
    if (!fallen) { const sp = (t * 160 + i * 30) % (w0 * 2); for (const a of [sp - w0, sp - w0 - w0]) T.line(g, [[a, ty + 4], [a + 26, by - 4]], 5, alpha('#ffffff', 0.45)); }
    g.restore();
  });
  box(g, 44, -92, 14, 8, '#d8b07a', 0); T.line(g, [[44, -88], [58, -88]], 2, '#b08a5a');
  box(g, -56, -60, 12, 7, '#d8b07a', 0);
  // crown: flat top disk seen a little from above, a square spiral painted on it, a steel band with rivets
  shaded(g, [[-106, -162], [-80, -186], [80, -186], [106, -162]], '#3a82e0', [[-120, -190, 240, 8, '#7ab4ff'], [-120, -190, 30, 40, '#2a5eac']], 5);
  const sw = (t * 4) % 1;
  for (let k = 0; k < 6; k++) { const a = (k / 6 + sw / 6) * Math.PI * 2, rr2 = 30 + k * 7; box(g, Math.cos(a) * rr2 * 1.3 - 6, -174 + Math.sin(a) * rr2 * 0.18 - 4, 12, 8, ['#ffc83a', '#ffffff', '#e8463c'][k % 3], 2); }
  sblock(g, -108, -164, 216, 14, '#a8acb4', '#e8ecf4', '#6a6e78', 0, 5);
  for (let k = -3; k <= 3; k++) rivet(g, k * 30, -157, 4);
  // face on the top ring
  if (fallen) { for (const d of [-1, 1]) { T.line(g, [[d * 30 - 10, -140], [d * 30 + 10, -122]], 6, INK); T.line(g, [[d * 30 + 10, -140], [d * 30 - 10, -122]], 6, INK); } box(g, -16, -116, 32, 8, '#5a1420', 3); }
  else {
    (side ? [14] : [-50, 12]).forEach(e => blockEye(g, e, -144, 38, 26, '#ff9a3a', 1, side ? 1 : 0));
    if (side) brow(g, 8, -150, 56, -142, 7); else { brow(g, -54, -150, -10, -142, 7); brow(g, 54, -150, 10, -142, 7); }
    if (!side) for (const d of [-1, 1]) fill(g, d * 74 - 8, -124, 16, 8, '#ff8a8a');
    const mx = side ? 40 : 0;
    shaded(g, [[mx - 22, -116], [mx + 22, -116], [mx + 16, -103], [mx - 16, -103]], '#5a1420', [[mx - 24, -108, 48, 8, '#a83040']], 4);
    for (let k = 0; k < 3; k++) box(g, mx - 18 + k * 13, -116, 10, 6, '#ffffff', 2);
  }
  // turned wooden handle with grain and a round-cut knob made of steps
  sblock(g, -14, -240, 28, 60, C.wood, C.woodL, C.woodD, 0, 5); for (const yy of [-226, -210, -196]) T.line(g, [[-10, yy], [10, yy + 3]], 2, C.woodDD);
  shaded(g, [[-22, -240], [-14, -250], [14, -250], [22, -240], [22, -230], [-22, -230]], C.woodL, [[-24, -252, 48, 6, '#f4c888'], [-24, -236, 48, 8, C.woodD]], 4);
  g.restore();
  if (fallen) for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; T.poly(g, [[0, -14], [5, -4], [16, -4], [7, 3], [10, 14], [0, 7], [-10, 14], [-7, 3], [-16, -4], [-5, -4]].map(([p, q]) => [x + Math.cos(a) * 70 + p, y - 170 + Math.sin(a) * 18 + q])); T.ink(g, C.yellow, 3); }
}

// ---------- boss (level 60): Plush Bear. Square plush with fur tufts in two tones, stitched patches, square button
// eyes with thread, a felt snout with a stitched mouth, a torn ear with stuffing and a tag. The belly seam is the weak spot.
// pose: idle | throw (pillow over head) | ripped (seam open, stuffing flies). hp 3..1 adds patches torn.
const BEAR = { fur: '#b07a4a', furL: '#cc9862', furD: '#86562e', furDD: '#6a4222', belly: '#ecd0a2', bellyD: '#cfae7c', nose: '#3a2418', patch: '#6ab0d8', patch2: '#e86a7a' };
function furTufts(g, pts, seed, n, dark = BEAR.furD, light = BEAR.furL) {
  g.save(); T.poly(g, pts); g.clip();
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), r = rnd(seed);
  for (let i = 0; i < n; i++) { const a = x0 + r() * (x1 - x0), b = y0 + r() * (y1 - y0); T.poly(g, [[a, b], [a + 8, b - 14], [a + 14, b]]); T.ink(g, r() < 0.6 ? dark : light, 0); }
  g.restore();
}
function furBlock(g, x, y, w, h, seed, base = BEAR.fur, c = 14) {
  const pts = bevPts(x, y, w, h, c);
  shaded(g, pts, base, [[x - 2, y - 2, w + 4, Math.max(10, h * 0.08), BEAR.furL], [x - 2, y - 2, Math.max(14, w * 0.12), h + 4, BEAR.furD], [x - 2, y + h - Math.max(14, h * 0.1), w + 4, h, BEAR.furD]], 7);
  furTufts(g, pts, seed, Math.round(w * h / 1400));
  T.poly(g, pts); T.ink(g, null, 7);
}
function buttonEye(g, x, y, r, ripped) {
  sblock(g, x - r, y - r, r * 2, r * 2, '#2a1a14', '#5a3a2a', '#140c08', 8, 6);
  for (const [a, b] of [[-0.35, -0.35], [0.15, -0.35], [-0.35, 0.15], [0.15, 0.15]]) fill(g, x + a * r, y + b * r, r * 0.2, r * 0.2, '#6a4a38');
  for (const d of [-0.25, 0.25]) T.line(g, [[x - r * 0.25, y + d * r], [x + r * 0.25, y + d * r]], 4, '#d8c8a8');
  fill(g, x - r * 0.75, y - r * 0.75, r * 0.4, r * 0.28, '#ffffff');
  if (ripped) { T.line(g, [[x + r, y - r * 0.2], [x + r * 1.5, y - r * 0.6]], 3, '#d8c8a8'); }
}
function seam(g, x, y, h, open, t) {
  if (open) {
    shaded(g, [[x - 6, y], [x + 6, y], [x + 34, y + h * 0.5], [x + 6, y + h], [x - 6, y + h], [x - 34, y + h * 0.5]], '#ffffff', [[x - 40, y + h * 0.6, 80, h, '#e0e4f0']], 5);
    for (let k = 0; k <= h; k += 22) { const w = 34 * (1 - Math.abs(k / h - 0.5) * 2); for (const d of [-1, 1]) T.line(g, [[x + d * w, y + k], [x + d * (w + 14), y + k - 6]], 3, '#3a2418'); }
    for (let i = 0; i < 6; i++) { const a = t * 2 + i, px = x + Math.cos(a * 1.7) * 40 + (i - 2.5) * 30, py = y - 20 - ((t * 60 + i * 40) % 160); sblock(g, px - 14, py - 10, 28, 20, '#ffffff', '#ffffff', '#d8dce8', 6, 3); }
    glow(g, x, y + h / 2, 90, '#fff4c0', 0.4);
  } else {
    T.line(g, [[x, y], [x, y + h]], 4, BEAR.bellyD);
    for (let k = 0; k <= h; k += 18) T.line(g, [[x - 12, y + k], [x + 12, y + k + 6]], 4, '#3a2418');
    glow(g, x, y + h / 2, 60, '#fff4c0', 0.25 + 0.15 * Math.sin(t * 5));
  }
}
function paw(g, x, y, w, h) {
  sblock(g, x, y, w, h, BEAR.belly, '#fff0d0', BEAR.bellyD, 8, 5);
  sblock(g, x + w * 0.3, y + h * 0.4, w * 0.4, h * 0.45, BEAR.furD, BEAR.fur, BEAR.furDD, 4, 3);
  for (let k = 0; k < 3; k++) box(g, x + w * 0.16 + k * w * 0.26, y + h * 0.12, w * 0.16, h * 0.2, BEAR.furD, 3);
}
function bowTie(g, cx, cy, s = 1) {
  for (const d of [-1, 1]) shaded(g, [[cx, cy], [cx + d * 80 * s, cy - 40 * s], [cx + d * 80 * s, cy + 40 * s]], C.red, [[cx + (d < 0 ? -90 : 40) * s, cy - 50 * s, 50 * s, 100 * s, d < 0 ? C.redD : '#ff7a6a'], [cx - 90 * s, cy + 20 * s, 180 * s, 30 * s, C.redD]], 5);
  for (const d of [-1, 1]) for (const k of [-16, 0, 16]) T.line(g, [[cx + d * 24 * s, cy + k * s * 0.5], [cx + d * 64 * s, cy + k * s * 1.4]], 2, '#8a1a1a');
  sblock(g, cx - 22 * s, cy - 22 * s, 44 * s, 44 * s, C.redD, C.red, '#7a1414', 6, 5);
}
function earTag(g, x, y) { sblock(g, x, y, 46, 30, '#ffffff', '#ffffff', '#d8dce8', 0, 4); fill(g, x + 8, y + 8, 30, 4, '#8a8e98'); fill(g, x + 8, y + 16, 20, 4, '#8a8e98'); T.line(g, [[x, y + 15], [x - 16, y + 6]], 3, '#d8c8a8'); }
export function bearFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'idle', hp = 3 } = o, br = Math.sin(t * 2) * 6, ripped = pose === 'ripped';
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-240, -10, 480, 16);
  for (const d of [-1, 1]) { furBlock(g, d * 90 - 70, -160, 140, 160, 11 + d); paw(g, d * 90 - 52, -60, 104, 54); }
  g.translate(0, br);
  furBlock(g, -190, -560, 380, 420, 3);
  shaded(g, bevPts(-120, -500, 240, 330, 24), BEAR.belly, [[-124, -504, 248, 16, '#fff0d0'], [-124, -504, 24, 340, BEAR.bellyD], [-124, -210, 248, 50, BEAR.bellyD]], 6);
  furTufts(g, bevPts(-120, -500, 240, 330, 24), 77, 30, BEAR.bellyD, '#fff0d0'); T.poly(g, bevPts(-120, -500, 240, 330, 24)); T.ink(g, null, 6);
  if (hp < 3) patch(g, 110, -520, 66, 58, BEAR.patch);
  if (hp < 2) patch(g, -178, -300, 58, 66, BEAR.patch2);
  patch(g, -160, -200, 50, 40, '#8ac86a');
  seam(g, 0, -470, 260, ripped, t);
  const arm = (d, a) => { g.save(); g.translate(d * 190, -520); g.rotate(a); furBlock(g, -46, 0, 92, 220, 30 + d); paw(g, -40, 190, 80, 50); g.restore(); };
  if (pose === 'throw') { arm(-1, 2.8); arm(1, -2.8); pillow(g, 0, -900, 1.3, Math.sin(t * 3) * 0.1); }
  else if (ripped) { arm(-1, 0.9 + Math.sin(t * 8) * 0.2); arm(1, -0.9 - Math.sin(t * 8) * 0.2); }
  else { arm(-1, 0.3 + Math.sin(t * 2) * 0.08); arm(1, -0.3 - Math.sin(t * 2) * 0.08); }
  // ears: the right one is torn, stuffing pokes out; a tag hangs from the left
  for (const d of [-1, 1]) { furBlock(g, d * 150 - 56, -904, 112, 104, 50 + d); shaded(g, bevPts(d * 150 - 32, -880, 64, 60, 10), BEAR.belly, [[d * 150 - 36, -884, 72, 10, '#fff0d0'], [d * 150 - 36, -840, 72, 30, BEAR.bellyD]], 5); }
  T.poly(g, [[180, -904], [206, -904], [206, -870], [190, -884]]); T.ink(g, '#2a1a14', 0);
  sblock(g, 176, -920, 30, 24, '#ffffff', '#ffffff', '#d8dce8', 6, 3);
  earTag(g, -230, -840);
  furBlock(g, -200, -860, 400, 300, 9);
  shaded(g, bevPts(-96, -706, 192, 128, 22), BEAR.belly, [[-100, -710, 200, 12, '#fff0d0'], [-100, -610, 200, 40, BEAR.bellyD]], 6);
  sblock(g, -36, -696, 72, 42, BEAR.nose, '#6a4a38', '#1e120c', 10, 5); fill(g, -24, -688, 20, 8, '#9a7a68');
  T.line(g, [[0, -654], [0, -626]], 5, BEAR.nose);
  // stitched mouth: grumpy line with felt fangs, or a wobbly open mouth when ripped
  if (ripped) { box(g, -40, -626, 80, 30, '#5a1420', 5); fill(g, -36, -626, 72, 6, '#a83040'); }
  else { T.line(g, [[-52, -606], [-26, -622], [0, -626], [26, -622], [52, -606]], 6, BEAR.nose); for (const d of [-1, 1]) { T.poly(g, [[d * 18, -623], [d * 34, -620], [d * 26, -604]]); T.ink(g, '#ffffff', 3); } }
  for (const k of [-30, -10, 10, 30]) T.line(g, [[k, -614], [k + 4, -604]], 2, BEAR.nose);
  for (const d of [-1, 1]) buttonEye(g, d * 90, -756, 34, ripped);
  if (ripped) for (const d of [-1, 1]) brow(g, d * 40 - (d < 0 ? 90 : 0), -824, d * 130 - (d < 0 ? 0 : 90), -804, 12);
  else { brow(g, -130, -842, -40, -812, 14); brow(g, 130, -842, 40, -812, 14); }
  patch(g, -160, -884, 54, 30, BEAR.patch2);
  bowTie(g, 0, -560);
  g.restore();
}
export function bearSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'idle' } = o, br = Math.sin(t * 2) * 6, ripped = pose === 'ripped';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  g.fillStyle = 'rgba(30,20,40,.25)'; g.fillRect(-200, -10, 400, 16);
  furBlock(g, -100, -160, 140, 160, 21, BEAR.furD); furBlock(g, -30, -160, 140, 160, 22); paw(g, 40, -60, 96, 54);
  g.translate(0, br);
  furBlock(g, -150, -560, 300, 420, 4);
  shaded(g, bevPts(60, -500, 110, 330, 20), BEAR.belly, [[56, -504, 120, 14, '#fff0d0'], [56, -210, 120, 50, BEAR.bellyD]], 6);
  furBlock(g, -196, -280, 56, 56, 23);
  patch(g, -120, -420, 60, 70, BEAR.patch);
  seam(g, 130, -470, 260, ripped, t);
  g.save(); g.translate(20, -520); g.rotate(pose === 'throw' ? -2.9 : ripped ? -0.9 : -0.25 - Math.sin(t * 2) * 0.08); furBlock(g, -46, 0, 92, 220, 24); paw(g, -40, 190, 80, 50); g.restore();
  if (pose === 'throw') pillow(g, 40, -900, 1.2, -0.2);
  furBlock(g, -64, -904, 112, 104, 25); shaded(g, bevPts(-40, -880, 64, 60, 10), BEAR.belly, [[-44, -884, 72, 10, '#fff0d0']], 5);
  earTag(g, -120, -840);
  furBlock(g, -150, -860, 320, 300, 26);
  // snout pokes forward from the head, felt nose at the tip
  shaded(g, bevPts(130, -726, 130, 128, 20), BEAR.belly, [[126, -730, 140, 12, '#fff0d0'], [126, -630, 140, 40, BEAR.bellyD]], 6);
  sblock(g, 214, -736, 56, 46, BEAR.nose, '#6a4a38', '#1e120c', 10, 5); fill(g, 224, -728, 16, 8, '#9a7a68');
  T.line(g, [[160, -630], [200, -640], [236, -632]], 6, BEAR.nose); if (!ripped) { T.poly(g, [[200, -640], [216, -638], [208, -622]]); T.ink(g, '#ffffff', 3); }
  buttonEye(g, 96, -770, 32, ripped);
  if (!ripped) brow(g, 50, -836, 150, -806, 14);
  bowTie(g, 120, -560, 0.7);
  g.restore();
}

// attacks: pillow falls with a shadow on the floor; stuffing cloud that slows; heart for the boss bar
// a square cushion (x, y = centre), puffed edges, stitched seam, corner tassels; rot in radians
export function pillow(g, x, y, s = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  T.poly(g, [[-150, -110], [0, -96], [150, -110], [136, 0], [150, 110], [0, 96], [-150, 110], [-136, 0]]); T.ink(g, '#8ac8f0', 7);
  T.poly(g, [[-150, 30], [-136, 0], [-150, 110], [0, 96], [150, 110], [140, 50], [0, 70]]); T.ink(g, '#5a98c8', 0);
  fill(g, -110, -86, 120, 12, '#d8f0ff');
  g.save(); g.setLineDash([14, 10]); g.strokeStyle = '#2a5a88'; g.lineWidth = 5; g.strokeRect(-112, -72, 224, 144); g.restore();
  for (const [a, b] of [[-150, -110], [150, -110], [-150, 110], [150, 110]]) box(g, a - 14, b - 14, 28, 28, C.yellow, 4);
  g.restore();
}
export function fallShadow(g, x, y, w, k = 1) { g.save(); g.globalAlpha = 0.25 + 0.3 * k; fill(g, x - w * k / 2, y - 8, w * k, 16, '#2a1a3a'); g.restore(); }
export function fluff(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [a, b, w, h] of [[-80, -40, 90, 60], [-20, -70, 110, 80], [50, -36, 80, 56], [-40, -10, 140, 50]]) box(g, a + Math.sin(t * 2 + a) * 4, b, w, h, '#ffffff', 5);
  for (let i = 0; i < 6; i++) fill(g, -90 + i * 34, -90 - ((t * 30 + i * 20) % 60), 8, 8, '#ffffff');
  g.restore();
}
export function heart(g, x, y, s = 1, full = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  T.poly(g, [[-30, -30], [-10, -30], [0, -18], [10, -30], [30, -30], [36, -14], [0, 28], [-36, -14]]); T.ink(g, full ? '#e86a7a' : '#6a5a6a', 5);
  if (full) fill(g, -24, -24, 12, 8, '#ffffff');
  g.restore();
}
