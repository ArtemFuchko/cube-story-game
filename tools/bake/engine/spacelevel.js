// World 9 «Космос» (levels 41-45): background layers, tiles, foes, props and the boss Star Kraken.
// Same build as cyberlevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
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

// ---------- palette: white suits and sky-blue light of the «Космічне майбутнє» skins ----------
export const C = {
  moon: '#a4a8bc', moonL: '#cdd0de', moonD: '#7c8098', moonDD: '#5e627a',
  white: '#e8eef6', panel: '#b9c3d6', panelD: '#8e9ab2', sky: '#5ad8ff', skyD: '#2a9ad0',
  violet: '#a98cff', orange: '#ff9a3a', orangeD: '#d0702a', star: '#fff4c8' };

// ---------- background layers ----------
// a cold violet haze over every far layer: platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(26,24,64,.42)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
export function spaceSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#0e1030', '#1a1a48', '#2a2660', '#3a3070']); g.fillRect(0, 0, 1920, h);
  // soft square nebula clouds
  for (const [x, y, w, col] of [[260, 260, 520, '#6a3aa0'], [1180, 180, 640, '#2a5aa0'], [700, 520, 460, '#8a3a8a']]) { g.save(); g.globalAlpha = 0.18; bev(g, x - w / 2, y - w * 0.22, w, w * 0.44, w * 0.12, col, 0); bev(g, x - w * 0.3, y - w * 0.34, w * 0.5, w * 0.3, w * 0.08, col, 0); g.restore(); }
  const r = rnd(7);
  for (let i = 0; i < 140; i++) { const x = r() * 1920, y = r() * h * 0.8, s = r() < 0.15 ? 6 : 3, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); g.globalAlpha = 0.35 + 0.45 * tw; fill(g, x, y, s, s, r() < 0.2 ? '#c8d8ff' : '#ffffff'); }
  g.globalAlpha = 1;
  // the Earth: an octagon planet with square continents and a thin glow
  const ex = 1520, ey = 200, er = 110;
  glow(g, ex, ey, er * 1.7, '#5ab8ff', 0.35);
  g.save(); oct(g, ex, ey, er, '#3a7ad0', 0); g.clip();
  for (const [a, b, w, hh] of [[-80, -70, 70, 50], [-40, -20, 50, 60], [20, -90, 60, 40], [40, 10, 80, 50], [-90, 40, 50, 30]]) fill(g, ex + a, ey + b, w, hh, '#4aa84a');
  for (const [a, b, w] of [[-60, -100, 90], [10, -30, 70], [-20, 60, 100]]) fill(g, ex + a, ey + b, w, 12, 'rgba(255,255,255,.7)');
  fill(g, ex - er, ey + er * 0.2, er * 2, er, 'rgba(10,20,60,.35)');
  g.restore();
  // a small ringed planet
  const px = 360, py = 130;
  T.line(g, [[px - 90, py + 16], [px + 90, py - 16]], 10, '#d8b48a'); oct(g, px, py, 44, '#d88a5a', 0);
  fill(g, px - 44, py - 6, 88, 10, '#c07048'); T.line(g, [[px - 4, py + 2], [px + 90, py - 16]], 10, '#d8b48a');
}
// far: grey moon hills made of flat steps with shallow craters
export function moonFar(g, t, base = 760) {
  const rows = [[base - 230, '#4a4a72', '#56568a', 13], [base - 120, '#5a5a82', '#686896', 29]];
  for (const [y, c, l, seed] of rows) {
    const r = rnd(seed), pts = [[-20, base + 200]]; let x = -20;
    while (x < 1960) { const hh = 40 + r() * 120, w = 140 + r() * 160; pts.push([x, y - hh], [x + w, y - hh]); x += w; }
    pts.push([1960, base + 200]); T.poly(g, pts); T.ink(g, c, 0);
    for (let k = 0; k < 6; k++) { const cx = 100 + r() * 1720; fill(g, cx, y + 20 + r() * 40, 60 + r() * 50, 10, l); }
  }
}
// a moon base dome with square windows; lights blink slowly
function dome(g, x, y, w, t, seed) {
  const h = w * 0.55;
  shaded(g, [[x - w / 2, y], [x - w / 2, y - h * 0.5], [x - w * 0.3, y - h], [x + w * 0.3, y - h], [x + w / 2, y - h * 0.5], [x + w / 2, y]], '#7c86a6', [[x - w / 2, y - h, w * 0.12, h, '#646e8e'], [x - w * 0.3, y - h, w * 0.6, h * 0.1, '#9aa4c2']], 4);
  for (let k = -1; k <= 1; k++) { const on = Math.sin(t * 2 + seed + k) > -0.4; box(g, x + k * w * 0.22 - 12, y - h * 0.55, 24, 20, on ? '#8ad0f0' : '#4a5a7a', 3); }
  box(g, x - 22, y - 50, 44, 50, '#4a5272', 4);
}
function antenna(g, x, y, t) {
  T.line(g, [[x, y], [x, y - 220]], 8, '#6a7292'); T.line(g, [[x - 40, y - 160], [x + 40, y - 160]], 6, '#6a7292');
  T.poly(g, [[x - 50, y - 240], [x + 50, y - 240], [x + 30, y - 200], [x - 30, y - 200]]); T.ink(g, '#8a92b2', 4);
  if (Math.sin(t * 4) > 0) glow(g, x, y - 250, 26, '#ff6a6a', 0.6); box(g, x - 6, y - 256, 12, 12, '#ff8a8a', 3);
}
export function moonMid(g, t, groundY) {
  moonFar(g, t, groundY);
  dome(g, 380, groundY - 40, 300, t, 1); dome(g, 1180, groundY - 70, 220, t, 3);
  box(g, 520, groundY - 120, 280, 26, '#5a6282', 4);
  antenna(g, 900, groundY - 40, t); antenna(g, 1700, groundY - 60, t + 0.7);
  dimBg(g);
}

// ---------- station (level 44): inner hull with portholes; the same tiles serve floor and ceiling ----------
function porthole(g, x, y, r, t) {
  oct(g, x, y, r + 14, '#5a6488', 5); g.save(); oct(g, x, y, r, '#141838', 4); g.clip();
  const q = rnd(x | 0); for (let i = 0; i < 16; i++) fill(g, x - r + q() * r * 2, y - r + q() * r * 2, 4, 4, '#dfe6ff');
  oct(g, x + r * 0.5, y + r * 0.7, r * 0.7, '#3a7ad0', 0); fill(g, x + r * 0.2, y + r * 0.3, r * 0.4, r * 0.25, '#4aa84a');
  fill(g, x - r, y - r * 0.6, r * 2, 6, 'rgba(255,255,255,.18)'); g.restore();
}
export function stationBg(g, t, top = 0, bottom = 1080) {
  fill(g, 0, top, 1920, bottom - top, '#3e4668');
  for (let x = 0; x < 1920; x += 240) { box(g, x, top, 240, bottom - top, '#444c72', 4); fill(g, x + 4, top, 10, bottom - top, '#363e5e'); }
  for (let y = top + 120; y < bottom; y += 180) fill(g, 0, y, 1920, 6, '#323a58');
  for (const x of [240, 960, 1680]) porthole(g, x, (top + bottom) / 2, 90, t);
  for (const y of [top + 60, bottom - 70]) { box(g, -10, y, 1940, 22, '#5a6488', 4); for (let x = 60; x < 1920; x += 300) box(g, x, y - 6, 30, 34, '#6a7498', 3); }
  for (const [x, y, c] of [[600, top + 200, '#ff6a6a'], [1320, top + 200, '#7fffb0'], [600, bottom - 200, '#5ad8ff'], [1320, bottom - 200, '#ffd23f']]) { const on = Math.sin(t * 3 + x) > -0.3; box(g, x - 8, y - 8, 16, 16, on ? c : '#4a5272', 3); if (on) glow(g, x, y, 24, c, 0.4); }
  dimBg(g, 'rgba(26,24,64,.34)');
}
// gravity pad: a floor (dir 1) or ceiling (dir -1) plate with a big glowing arrow; Sava steps on it and the world flips
export function gravPad(g, x, y, dir = 1, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s * dir);
  shaded(g, [[0, -30], [96, -30], [96, 0], [0, 0]], C.panel, [[0, -30, 96, 6, C.white], [0, -8, 96, 8, C.panelD]], 5);
  box(g, 10, -24, 76, 14, '#3a2a70', 3);
  const k = (t * 1.5) % 1;
  glow(g, 48, -70, 70, C.violet, 0.5);
  for (const [off, a] of [[0, 1], [-40 * k - 20, 1 - k]]) { g.save(); g.globalAlpha = a; T.poly(g, [[48, -128 + off], [84, -88 + off], [62, -88 + off], [62, -46 + off], [34, -46 + off], [34, -88 + off], [12, -88 + off]]); T.ink(g, C.violet, 5); fill(g, 40, -84 + off, 8, 34, '#e0d4ff'); g.restore(); }
  g.restore();
}

// ---------- tiles (96 px at scale 1) ----------
// moon dust has shallow square craters; base plates have one sky-blue light strip like the space suits
function crater(g, x, y, w) { const r = w / 2; oct(g, x + r, y, r, C.moonL, 0, r * 0.5); oct(g, x + r, y - 2, r * 0.78, C.moonDD, 0, r * 0.36); oct(g, x + r + 2, y + 1, r * 0.5, C.moonD, 0, r * 0.22); }
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const rock = () => { box(g, 0, 0, S, S, C.moon, lw); fill(g, 3, 3, 8, S - 6, C.moonD); crater(g, 20, 40, 28); crater(g, 58, 70, 22); fill(g, 66, 26, 10, 8, C.moonL); fill(g, 30, 78, 8, 6, C.moonDD); };
  const plate = (top) => {
    box(g, 0, 0, S, S, C.panel, lw); fill(g, 3, 3, 8, S - 6, C.panelD); fill(g, 3, S - 10, S - 6, 7, C.panelD);
    for (const [a, b] of [[16, 16], [80, 16], [16, 80], [80, 80]]) fill(g, a - 3, b - 3, 6, 6, C.panelD);
    if (top) { box(g, 0, 0, S, 22, C.white, lw); fill(g, 3, 3, S - 6, 5, '#ffffff'); box(g, 10, 40, S - 20, 10, C.sky, 3); glow(g, 48, 45, 40, C.sky, 0.35); }
    else { T.line(g, [[24, 40], [72, 40]], 4, C.panelD); T.line(g, [[24, 54], [72, 54]], 4, C.panelD); }
  };
  if (kind === 'moonTop') {
    rock(); box(g, 0, 0, S, 20, C.moonL, lw); fill(g, 3, 3, S - 6, 5, '#e4e6f0');
    for (const [a, w] of [[8, 14], [40, 20], [74, 12]]) fill(g, a, 20, w, 5, C.moonD);
    for (const [a, w] of [[14, 16], [56, 22]]) { T.poly(g, [[a, 0], [a + 4, -6], [a + w - 4, -6], [a + w, 0]]); T.ink(g, C.moonL, 3); }
  } else if (kind === 'moonRock') rock();
  else if (kind === 'baseTop') plate(true);
  else if (kind === 'base') plate(false);
  else if (kind === 'ledge') {
    // hover pad: half a tile high with two thruster lights, so it reads as thin and floating
    shaded(g, [[0, 0], [S, 0], [S, 34], [0, 34]], C.white, [[0, 0, S, 7, '#ffffff'], [0, 26, S, 8, C.panel]], lw);
    box(g, 12, 12, S - 24, 8, C.sky, 3);
    for (const a of [14, 66]) { box(g, a, 34, 16, 10, C.panelD, 3); glow(g, a + 8, 50, 22, C.sky, 0.55 + 0.2 * Math.sin(t * 6 + a)); }
  } else if (kind === 'crate') {
    box(g, 0, 0, S, S, C.white, lw); fill(g, 3, 3, 8, S - 6, C.panel);
    for (let k = 0; k < 4; k++) { T.poly(g, [[6 + k * 24, S - 6], [18 + k * 24, S - 6], [30 + k * 24, S - 30], [18 + k * 24, S - 30]]); T.ink(g, C.orange, 0); }
    box(g, 4, S - 32, S - 8, 2, INK, 0); box(g, 22, 18, 52, 34, C.panel, 4); oct(g, 48, 35, 10, C.orange, 3);
  } else if (kind === 'floor' || kind === 'hull') {
    // station deck: grey-blue plate with orange warning stripes on the edge; 'hull' is the deck's body (also used flipped as the ceiling)
    box(g, 0, 0, S, S, '#7a86a8', lw); fill(g, 3, 3, 8, S - 6, '#626e92');
    for (const [a, b] of [[14, 30], [52, 30], [14, 62], [52, 62]]) box(g, a, b, 30, 22, '#6a7698', 3);
    if (kind === 'floor') { box(g, 0, 0, S, 18, C.white, lw); for (let k = 0; k < 4; k++) { T.poly(g, [[4 + k * 24, 18], [16 + k * 24, 18], [10 + k * 24, 28], [-2 + k * 24, 28]]); T.ink(g, C.orange, 0); } T.line(g, [[0, 28], [S, 28]], 3, INK); }
  } else if (kind === 'beam') {
    // truss beam in the middle of the corridor: walkable on top and, after a flip, on its underside
    box(g, 0, 0, S, S, '#4a5478', lw);
    for (let k = 0; k < 2; k++) T.line(g, [[4 + k * 44, S - 18], [26 + k * 44, 18], [48 + k * 44, S - 18]], 7, C.panelD);
    for (const y of [0, S - 20]) { box(g, 0, y, S, 20, C.white, lw); box(g, 10, y + 7, S - 20, 6, C.sky, 0); }
  }
  g.restore();
}

// ---------- foe: baby saucer (levels 41, 43, 45). One big eye under a glass dome; drops light balls ----------
const UFO = { rim: '#c8b8f0', rimL: '#e8defc', rimD: '#9a86d0', belly: '#7a64b8', dome: '#5a8ab8', lamp: ['#ff6fb0', '#ffd23f', '#7fffb0'] };
export function bigEye(g, x, y, r, look = 0, angry = 0, lookY = 0) {
  oct(g, x, y, r, '#ffffff', 5);
  oct(g, x + look * r * 0.32, y + lookY * r * 0.25, r * 0.6, angry ? '#ff4a5a' : '#38c46a', 4);
  fill(g, x + look * r * 0.38 - r * 0.22, y + lookY * r * 0.3 - r * 0.22, r * 0.44, r * 0.44, INK);
  fill(g, x + look * r * 0.3 - r * 0.42, y - r * 0.5, r * 0.26, r * 0.22, '#ffffff');
  if (angry) { T.poly(g, [[x - r * 1.1, y - r * 1.15], [x + r * 1.1, y - r * 1.15], [x + r * 1.1, y - r * 0.6], [x, y - r * 0.28], [x - r * 1.1, y - r * 0.6]]); T.ink(g, UFO.rimD, 5); }
}
export function lightBall(g, x, y, r = 20, t = 0) {
  glow(g, x, y, r * 2.6, '#ff6fb0', 0.55); oct(g, x, y, r, '#ffb0d8', 4); oct(g, x, y, r * 0.55, '#fff4c8', 0);
  for (let i = 0; i < 4; i++) { const a = t * 6 + i * Math.PI / 2; fill(g, x + Math.cos(a) * r * 1.5 - 3, y + Math.sin(a) * r * 1.5 - 3, 6, 6, '#ffd23f'); }
}
function lamps(g, pts, t, angry) { pts.forEach(([a, b], i) => { const on = angry || Math.sin(t * 6 + i * 1.3) > -0.2, c = angry ? '#ff4a5a' : UFO.lamp[i % 3]; box(g, a - 8, b - 6, 16, 12, on ? c : UFO.rimD, 3); if (on) glow(g, a, b, 18, c, 0.45); }); }
// front: seen a little from above, so the top of the disk and the full ring of lamps show
export function ufoFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0 } = o, hov = Math.sin(t * 4) * 8;
  g.save(); g.translate(x, y + hov); g.scale(s, s);
  if (o.shoot) { g.save(); g.globalAlpha = 0.3; T.poly(g, [[-26, 30], [26, 30], [60, 150], [-60, 150]]); T.ink(g, '#ff6fb0', 0); g.restore(); lightBall(g, 0, 140, 22, t); }
  glow(g, 0, 40, 60, '#7fffb0', 0.35);
  bev(g, -50, 14, 100, 30, 12, UFO.belly, 5); box(g, -26, 36, 52, 12, '#3a2a70', 4); fill(g, -20, 40, 40, 5, o.shoot ? '#ff6fb0' : '#7fffb0');
  // top face of the disk shows (seen from a little above), lamps sit on the front edge
  T.poly(g, [[-130, -6], [-96, -40], [96, -40], [130, -6]]); T.ink(g, UFO.rimL, 6);
  shaded(g, [[-130, -6], [130, -6], [110, 24], [-110, 24]], UFO.rim, [[-130, 12, 260, 12, UFO.rimD]], 6);
  lamps(g, [[-96, 8], [-48, 9], [0, 9], [48, 9], [96, 8]], t, angry);
  const dm = [[-70, -22], [-70, -66], [-42, -106], [42, -106], [70, -66], [70, -22]];
  T.line(g, [[0, -106], [0, -134]], 5, INK); oct(g, 0, -140, 10, angry ? '#ff4a5a' : '#ffd23f', 4);
  T.poly(g, dm); T.ink(g, UFO.dome, 0); bigEye(g, 0, -60, 38, 0, angry);
  T.poly(g, dm); T.ink(g, null, 6); fill(g, -56, -86, 12, 40, 'rgba(255,255,255,.6)');
  g.restore();
}
// side: thin disk edge, tilted toward where it flies, the eye looks ahead
export function ufoSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, angry = 0 } = o, hov = Math.sin(t * 4) * 8;
  g.save(); g.translate(x, y + hov); g.scale(s * facing, s);
  if (o.shoot) { g.save(); g.globalAlpha = 0.3; T.poly(g, [[-16, 24], [36, 24], [70, 150], [-30, 150]]); T.ink(g, '#ff6fb0', 0); g.restore(); lightBall(g, 20, 140, 22, t); }
  g.rotate(o.shoot ? 0 : 0.12);
  for (let k = 1; k <= 3; k++) { g.save(); g.globalAlpha = 0.25 / k; fill(g, -130 - k * 34, -6, 30, 6, UFO.rimL); g.restore(); }
  bev(g, -40, 8, 80, 22, 10, UFO.belly, 5); fill(g, -20, 24, 40, 5, o.shoot ? '#ff6fb0' : '#7fffb0');
  shaded(g, [[-124, 0], [-100, -14], [100, -14], [124, 0], [100, 12], [-100, 12]], UFO.rim, [[-124, -14, 248, 6, UFO.rimL], [-124, 6, 248, 6, UFO.rimD]], 6);
  lamps(g, [[-70, 0], [-20, 0], [30, 0], [80, 0]], t, angry);
  const dm = [[-66, -14], [-66, -56], [-40, -96], [40, -96], [66, -56], [66, -14]];
  T.line(g, [[-8, -96], [-18, -124]], 5, INK); oct(g, -19, -130, 10, angry ? '#ff4a5a' : '#ffd23f', 4);
  T.poly(g, dm); T.ink(g, UFO.dome, 0); bigEye(g, 10, -52, 36, 1, angry);
  T.poly(g, dm); T.ink(g, null, 6); fill(g, -54, -80, 12, 38, 'rgba(255,255,255,.6)');
  g.restore();
}

// ---------- foe: little meteor (level 42). A hot stone block with glowing cracks and a flame on top; rolls and bounces ----------
const MET = { rock: '#7a4a3a', rockL: '#9a6248', rockD: '#5a3428', hot: '#ff8a2a', hotL: '#ffd23f' };
function flame(g, x, y, w, h, t, back = 0) {
  // stepped flame tongues; with back > 0 they stream away behind a rolling meteor
  for (const [k, col] of [[1, MET.hot], [0.62, MET.hotL], [0.3, '#fff4c8']]) {
    const fw = w * k, fh = h * k, wob = Math.sin(t * 14 + k * 5) * 6;
    T.poly(g, [[x - fw / 2, y], [x - fw / 2 - back * fh * 0.4, y - fh * 0.45], [x - fw * 0.2 - back * fh * 0.8 + wob, y - fh], [x + fw * 0.05 - back * fh * 0.6, y - fh * 0.55], [x + fw * 0.3 - back * fh * 0.9 - wob, y - fh * 0.85], [x + fw / 2 - back * fh * 0.3, y - fh * 0.35], [x + fw / 2, y]]);
    T.ink(g, col, k === 1 ? 5 : 0);
  }
}
function cracks(g, pts) { for (const p of pts) { T.line(g, p, 9, MET.hot); T.line(g, p, 3, MET.hotL); } }
function meteorBody(g, w, h, angry, look, t) {
  glow(g, 0, -h / 2, w, MET.hot, 0.35);
  shaded(g, bevPts(-w / 2, -h, w, h, w * 0.22), MET.rock, [[-w / 2, -h, w, h * 0.14, MET.rockL], [-w / 2, -h * 0.2, w, h * 0.2, MET.rockD], [-w / 2, -h, w * 0.14, h, MET.rockD]], 6);
  cracks(g, [[[-w * 0.36, -h * 0.25], [-w * 0.2, -h * 0.18], [-w * 0.24, -h * 0.06]], [[w * 0.3, -h * 0.82], [w * 0.36, -h * 0.66], [w * 0.22, -h * 0.6]]]);
  for (const sx of look ? [look] : [-1, 1]) {
    const ex = look ? sx * w * 0.2 : sx * w * 0.2, ey = -h * 0.55;
    box(g, ex - 15, ey - 16, 30, 32, '#fff4c8', 4); fill(g, ex - 8 + (look ? sx * 6 : 0), ey - 6, 14, 16, INK);
    if (angry) { T.poly(g, [[ex - 20, ey - 26], [ex + 20, ey - 26], [ex + 20, ey - 12 - (look ? 0 : sx * 6)], [ex - 20, ey - 12 + (look ? 0 : sx * 6)]]); T.ink(g, MET.rockD, 4); }
  }
  const mx = look ? look * w * 0.18 : 0;
  if (angry) { box(g, mx - 18, -h * 0.28, 36, 14, INK, 3); fill(g, mx - 12, -h * 0.28 + 2, 8, 6, '#ffffff'); fill(g, mx + 4, -h * 0.28 + 2, 8, 6, '#ffffff'); }
  else box(g, mx - 12, -h * 0.26, 24, 8, INK, 0);
}
export function meteorFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0, bounce = 0 } = o, w = 120, h = 110;
  g.save(); g.translate(x, y - bounce * 150); g.scale(s * (bounce ? 0.9 : 1), s * (bounce ? 1.12 : 1));
  flame(g, 0, -h + 10, w * 0.8, 90, t);
  meteorBody(g, w, h, angry, 0, t);
  g.restore();
  if (bounce) dustPuff(g, x, y, s, t);
}
export function meteorSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, angry = 0, bounce = 0, roll = 0 } = o, w = 120, h = 110;
  g.save(); g.translate(x, y - bounce * 150); g.scale(s * facing, s);
  for (let k = 1; k <= 3; k++) { g.save(); g.globalAlpha = 0.35 / k; fill(g, -w / 2 - 30 - k * 36, -h * (0.3 + 0.2 * k), 28, 8, MET.hot); g.restore(); }
  flame(g, -w * 0.15, -h + 10, w * 0.7, 100, t, 1);
  if (roll) { g.save(); g.translate(0, -h / 2); g.rotate(roll * 0.5); g.translate(0, h / 2); }
  meteorBody(g, w, h, angry, 1, t);
  if (roll) g.restore();
  g.restore();
  if (bounce) dustPuff(g, x, y, s, t);
}
export function dustPuff(g, x, y, s = 1, t = 0) {
  for (const [a, sz] of [[-60, 30], [-24, 40], [24, 36], [62, 28]]) { g.save(); g.globalAlpha = 0.7; bev(g, x + a * s - sz * s / 2, y - sz * s * 0.7, sz * s, sz * s * 0.7, sz * s * 0.2, '#cdd0de', 3); g.restore(); }
}

// ---------- foe: moon crab (level 42). Hides in a crater with only the eye stalks out, pops out and snaps ----------
const CRB = { shell: '#e07a9a', shellL: '#f6aac2', shellD: '#b0506e', claw: '#d0607e' };
function stalkEye(g, x, y, h, angry, look = 0) {
  T.line(g, [[x, y], [x, y - h]], 10, INK); T.line(g, [[x, y], [x, y - h]], 5, CRB.shellL);
  box(g, x - 14, y - h - 24, 28, 26, '#ffffff', 4); fill(g, x - 6 + look * 5, y - h - 16, 12, 14, INK);
  if (angry) { T.poly(g, [[x - 18, y - h - 32], [x + 18, y - h - 32], [x + 18, y - h - 20 - look * 4], [x - 18, y - h - 20 + look * 4]]); T.ink(g, CRB.shellD, 3); }
}
function crabCrater(g, x, y, w) { T.poly(g, [[x - w / 2, y], [x - w * 0.4, y - 12], [x + w * 0.4, y - 12], [x + w / 2, y]]); T.ink(g, C.moonL, 4); fill(g, x - w * 0.36, y - 8, w * 0.72, 8, '#2a2840'); }
function claw(g, x, y, s, open, flip = 1) {
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  shaded(g, bevPts(-26, -30, 52, 50, 12), CRB.claw, [[-26, -30, 52, 10, CRB.shellL], [-26, 10, 52, 10, CRB.shellD]], 5);
  g.save(); g.translate(-8, -30); g.rotate(open ? -0.55 : -0.05); T.poly(g, [[-14, 0], [-16, -46], [0, -60], [12, -44], [12, 0]]); T.ink(g, CRB.claw, 5); g.restore();
  g.save(); g.translate(14, -26); g.rotate(open ? 0.5 : 0.05); T.poly(g, [[-10, 0], [-8, -38], [6, -48], [14, -34], [12, 0]]); T.ink(g, CRB.shellD, 5); g.restore();
  g.restore();
}
function crabLegs(g, xs, y, t, flip) { xs.forEach((lx, i) => { const k = Math.sin(t * 10 + i) * 6; T.line(g, [[lx, y - 34], [lx + flip * 30, y - 46 + k], [lx + flip * 44, y]], 14, INK); T.line(g, [[lx, y - 34], [lx + flip * 30, y - 46 + k], [lx + flip * 44, y]], 7, CRB.shellD); }); }
export function crabFront(g, o) {
  const { x, y, s = 1, t = 0, state = 'out' } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (state === 'hide') { crabCrater(g, 0, 0, 220); stalkEye(g, -22, -6, 40, 0, Math.sin(t * 2)); stalkEye(g, 22, -6, 40, 0, Math.sin(t * 2)); g.restore(); return; }
  const snap = state === 'snap';
  crabCrater(g, 0, 0, 220);
  crabLegs(g, [-70, -56, -42], 0, t, -1); crabLegs(g, [70, 56, 42], 0, t, 1);
  stalkEye(g, -26, -88, 34, snap); stalkEye(g, 26, -88, 34, snap);
  shaded(g, bevPts(-90, -96, 180, 76, 22), CRB.shell, [[-90, -96, 180, 14, CRB.shellL], [-90, -40, 180, 20, CRB.shellD]], 6);
  for (const [a, b] of [[-50, -78], [30, -72], [-6, -60]]) fill(g, a, b, 18, 10, CRB.shellL);
  if (snap) { box(g, -24, -50, 48, 14, INK, 3); for (const a of [-16, 4]) fill(g, a, -48, 10, 6, '#ffffff'); } else box(g, -14, -48, 28, 6, INK, 0);
  claw(g, -128, -70 - (snap ? 40 : 10), 1, !snap, -1); claw(g, 128, -70 - (snap ? 40 : 10), 1, !snap, 1);
  T.line(g, [[-90, -58], [-118, -78 - (snap ? 30 : 0)]], 14, INK); T.line(g, [[90, -58], [118, -78 - (snap ? 30 : 0)]], 14, INK);
  g.restore();
}
export function crabSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, state = 'out' } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (state === 'hide') { crabCrater(g, 0, 0, 200); stalkEye(g, 10, -6, 40, 0, 1); g.restore(); return; }
  const snap = state === 'snap';
  crabCrater(g, 0, 0, 200);
  crabLegs(g, [-50, -20, 10], 0, t, -1); crabLegs(g, [-36, -6, 24], 0, t + 0.5, 1);
  stalkEye(g, 30, -86, 34, snap, 1);
  shaded(g, bevPts(-80, -94, 150, 70, 20), CRB.shell, [[-80, -94, 150, 14, CRB.shellL], [-80, -42, 150, 18, CRB.shellD], [-80, -94, 16, 70, CRB.shellD]], 6);
  if (snap) { box(g, 46, -54, 30, 12, INK, 3); fill(g, 52, -52, 8, 6, '#ffffff'); } else box(g, 54, -50, 18, 6, INK, 0);
  T.line(g, [[60, -56], [snap ? 140 : 100, snap ? -70 : -80]], 14, INK);
  claw(g, snap ? 170 : 120, snap ? -60 : -76, 1, !snap, 1);
  g.restore();
}

// ---------- foe: star ray (level 43). Glides in open space, flashes, then dives at Sava in an arc ----------
const RAY = { body: '#3a72e0', bodyL: '#6aa0ff', belly: '#c8dcff', spot: '#fff4a0' };
function raySpots(g, pts, t) { pts.forEach(([a, b], i) => { const on = Math.sin(t * 4 + i) > -0.3; fill(g, a - 5, b - 5, 10, 10, on ? RAY.spot : RAY.bodyL); if (on) glow(g, a, b, 14, RAY.spot, 0.5); }); }
export function raySide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, dive = 0 } = o, flap = Math.sin(t * 5) * 16;
  g.save(); g.translate(x, y); g.scale(s * facing, s); g.rotate(dive ? 0.45 : 0);
  if (dive) { g.save(); g.globalAlpha = 0.5; T.poly(g, [[140, 0], [40, -50 - flap], [-30, -90 - flap], [-100, -20], [-30, 40], [60, 34]]); T.ink(g, '#ffffff', 0); g.restore(); glow(g, 20, -10, 150, '#ffffff', 0.35); }
  // tail with a glowing tip
  T.line(g, [[-80, 0], [-170, 10], [-240, 0]], 14, INK); T.line(g, [[-80, 0], [-170, 10], [-240, 0]], 7, RAY.bodyL);
  oct(g, -248, 0, 12, RAY.spot, 4); glow(g, -248, 0, 30, RAY.spot, 0.6);
  // far wing, body, near wing (wings flap up and down)
  T.poly(g, [[40, -10], [-10, -44 + flap * 0.5], [-60, -40 + flap * 0.5], [-70, -10]]); T.ink(g, RAY.body, 5);
  shaded(g, [[120, 0], [60, -24], [-60, -24], [-90, 0], [-60, 24], [60, 24]], RAY.body, [[-90, 10, 210, 14, RAY.belly], [-90, -24, 210, 8, RAY.bodyL]], 6);
  T.poly(g, [[70, -16], [30, -54 - flap], [-30, -70 - flap], [-110, -44 - flap * 0.6], [-80, -14]]); T.ink(g, RAY.bodyL, 5);
  raySpots(g, [[0, -44 - flap * 0.8], [-50, -52 - flap * 0.9], [20, -8], [-30, -8]], t);
  box(g, 70, -22, 24, 22, '#ffffff', 4); fill(g, 80, -16, 12, 14, INK);
  if (dive) { T.poly(g, [[64, -30], [100, -30], [100, -22], [64, -16]]); T.ink(g, RAY.body, 3); }
  box(g, 96, 4, 20, 6, INK, 0);
  g.restore();
}
export function rayFront(g, o) {
  const { x, y, s = 1, t = 0, dive = 0 } = o, flap = Math.sin(t * 5) * 18;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (dive) glow(g, 0, 0, 200, '#ffffff', 0.4);
  for (const sx of [-1, 1]) {
    T.poly(g, [[sx * 40, -20], [sx * 120, -50 - flap], [sx * 190, -60 - flap * 1.4], [sx * 170, -30 - flap], [sx * 40, 20]]); T.ink(g, RAY.bodyL, 6);
    raySpots(g, [[sx * 110, -36 - flap], [sx * 160, -48 - flap * 1.3]], t + sx);
  }
  shaded(g, bevPts(-56, -34, 112, 68, 18), RAY.body, [[-56, 14, 112, 20, RAY.belly], [-56, -34, 112, 10, RAY.bodyL]], 6);
  for (const sx of [-1, 1]) { box(g, sx * 26 - 13, -26, 26, 22, '#ffffff', 4); fill(g, sx * 26 - 6, -20, 12, 14, INK); if (dive) { T.poly(g, [[sx * 26 - 16, -34], [sx * 26 + 16, -34], [sx * 26 + 16, -24 + sx * 5], [sx * 26 - 16, -24 - sx * 5]]); T.ink(g, RAY.body, 3); } }
  box(g, -16, 10, 32, 8, INK, 0);
  T.line(g, [[0, 34], [0, 70]], 12, INK); T.line(g, [[0, 34], [0, 70]], 6, RAY.bodyL); oct(g, 0, 78, 11, RAY.spot, 4);
  g.restore();
}

// ---------- level 41: Sava's rocket, asteroids and space junk ----------
const RKT = { hull: '#eef2f8', hullL: '#ffffff', hullD: '#b4bed2', dark: '#3a4262', darkL: '#56608a', acc: '#ff8a2a', accD: '#d0642a', glass: '#1a2a64', glassL: '#4a7ad8' };
function rocketFlame(g, x, y, len, w, t) { const f = 1 + Math.sin(t * 20) * 0.12; for (const [k, col] of [[1, C.orange], [0.66, '#ffd23f'], [0.33, '#fff4c8']]) { T.poly(g, [[x, y - w * k / 2], [x - len * k * f * 0.6, y - w * k * 0.4], [x - len * k * f, y], [x - len * k * f * 0.6, y + w * k * 0.4], [x, y + w * k / 2]]); T.ink(g, col, k === 1 ? 5 : 0); } }
// modern engines: blue plasma with a white core and a thin orange rim
function plasmaFlame(g, x, y, len, w, t) { const f = 1 + Math.sin(t * 22) * 0.1; glow(g, x - len * 0.4, y, len * 0.7, C.sky, 0.45); for (const [k, col, lw] of [[1, '#ffb05a', 4], [0.82, C.sky, 0], [0.5, '#c8f4ff', 0], [0.26, '#ffffff', 0]]) { T.poly(g, [[x, y - w * k / 2], [x - len * k * f * 0.5, y - w * k * 0.42], [x - len * k * f, y], [x - len * k * f * 0.5, y + w * k * 0.42], [x, y + w * k / 2]]); T.ink(g, col, lw); } }
// side: points to +x. Long hull with panel lines and a light stripe, a glass cockpit with Sava, swept wings,
// a tail fin with an orange tip, twin engine bells and a small booster under the belly
export function rocketSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, tilt = 0 } = o, bob = Math.sin(t * 4) * 6;
  g.save(); g.translate(x, y + bob); g.scale(s * facing, s); g.rotate(tilt);
  plasmaFlame(g, -236, -16, 170, 40, t); plasmaFlame(g, -236, 18, 150, 36, t + 0.4); plasmaFlame(g, -150, 66, 90, 22, t + 0.8);
  // far wing peeks above the hull
  T.poly(g, [[-120, -30], [-40, -30], [-110, -86], [-160, -86]]); T.ink(g, RKT.darkL, 5);
  // cockpit glass with Sava inside
  const cp = [[30, -40], [64, -102], [150, -102], [196, -30]];
  // clear: in the game the hero sprite sits behind the rocket and shows through a see-through cockpit
  T.poly(g, cp); T.ink(g, o.clear ? 'rgba(26,42,100,.3)' : RKT.glass, 0);
  g.save(); T.poly(g, cp); g.clip(); if (!o.clear) R_head(g, 102, 28, t); g.fillStyle = 'rgba(120,180,255,.18)'; g.fillRect(20, -106, 190, 80); fill(g, 70, -94, 14, 50, 'rgba(255,255,255,.55)'); fill(g, 90, -94, 6, 50, 'rgba(255,255,255,.4)'); g.restore();
  T.poly(g, cp); T.ink(g, null, 6); T.line(g, [[150, -102], [168, -36]], 6, RKT.dark);
  // hull
  const hull = [[-220, -44], [140, -44], [210, -26], [250, 0], [210, 22], [140, 40], [-220, 40]];
  shaded(g, hull, RKT.hull, [[-230, -44, 480, 10, RKT.hullL], [-230, 14, 480, 26, RKT.hullD]], 6);
  g.save(); T.poly(g, hull); g.clip();
  fill(g, -230, 26, 480, 14, RKT.dark); fill(g, 196, -50, 60, 100, RKT.acc); fill(g, 190, -50, 8, 100, RKT.accD);
  for (const px of [-140, -40, 60, 150]) T.line(g, [[px, -44], [px, 26]], 3, RKT.hullD);
  for (const px of [-180, -90, 10, 110]) { fill(g, px, -34, 5, 5, RKT.hullD); fill(g, px, 16, 5, 5, RKT.hullD); }
  g.restore(); T.poly(g, hull); T.ink(g, null, 6);
  box(g, -180, -4, 300, 8, C.sky, 3); glow(g, -30, 0, 140, C.sky, 0.25);
  // planet emblem and a hatch
  oct(g, -100, -20, 14, '#3a7ad0', 4); fill(g, -110, -24, 10, 6, '#4aa84a'); T.line(g, [[-122, -12], [-78, -28]], 4, '#ffd23f');
  bev(g, 10, -36, 40, 30, 6, null, 4);
  // engine bells and belly booster
  for (const ey of [-16, 18]) { T.poly(g, [[-220, ey - 16], [-220, ey + 16], [-240, ey + 22], [-240, ey - 22]]); T.ink(g, RKT.dark, 5); fill(g, -238, ey - 18, 6, 36, '#5ad8ff'); }
  shaded(g, bevPts(-150, 40, 150, 30, 10), RKT.hullD, [[-150, 60, 150, 10, RKT.dark]], 5); fill(g, -100, 48, 60, 6, C.sky);
  // near wing (swept back) and tail fin, both with orange tips
  T.poly(g, [[-70, 22], [40, 22], [-60, 104], [-140, 104]]); T.ink(g, RKT.darkL, 6); fill(g, -110, 90, 60, 8, RKT.acc); T.line(g, [[-40, 36], [-100, 86]], 5, C.sky);
  T.poly(g, [[-216, -44], [-130, -44], [-190, -132], [-236, -132]]); T.ink(g, RKT.hull, 6); T.poly(g, [[-205, -116], [-186, -116], [-190, -132], [-236, -132]]); T.ink(g, RKT.acc, 5);
  T.line(g, [[160, -40], [176, -72]], 5, INK); oct(g, 178, -78, 6, '#ff4a5a', 3);
  g.restore();
}
// set by the sheet: draws Sava so that only the head and shoulders show in the cockpit
export let R_head = () => {};
export function setHeadDrawer(fn) { R_head = fn; }
// front: nose at the viewer, cockpit above it, wings swept down, tail fin on top, engine glow around the hull
export function rocketFront(g, o) {
  const { x, y, s = 1, t = 0 } = o, bob = Math.sin(t * 4) * 6;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  glow(g, 0, 0, 180, C.sky, 0.3);
  T.poly(g, [[-16, -60], [16, -60], [10, -150], [-10, -150]]); T.ink(g, RKT.hull, 6); fill(g, -10, -150, 20, 18, RKT.acc);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 60, 0], [sx * 60, 40], [sx * 190, 96], [sx * 200, 76]]); T.ink(g, RKT.darkL, 6); fill(g, sx * 190 - 12, 76, 22, 18, RKT.acc); T.line(g, [[sx * 80, 30], [sx * 170, 76]], 5, C.sky); }
  oct(g, 0, 0, 88, RKT.hull, 6); fill(g, -84, 30, 168, 22, RKT.hullD); fill(g, -70, 52, 140, 12, RKT.dark);
  T.poly(g, [[-60, -40], [60, -40], [44, -86], [-44, -86]]); T.ink(g, RKT.glass, 6); fill(g, -36, -78, 14, 30, 'rgba(255,255,255,.5)');
  oct(g, 0, 8, 44, RKT.dark, 6); oct(g, 0, 8, 28, RKT.acc, 4); oct(g, -6, 2, 10, '#ffd0a0', 0);
  for (const sx of [-1, 1]) { box(g, sx * 64 - 8, -8, 16, 24, C.sky, 3); glow(g, sx * 64, 4, 26, C.sky, 0.5); }
  g.restore();
}

// asteroid: lumpy block with craters; spins slowly
export function asteroid(g, x, y, r, t = 0, seed = 1) {
  const q = rnd(seed); g.save(); g.translate(x, y); g.rotate(t * (0.3 + q() * 0.5) * (q() < 0.5 ? -1 : 1));
  const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, rr = r * (0.82 + q() * 0.22); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  shaded(g, pts, '#8a7a6e', [[-r, -r, r * 2, r * 0.35, '#a89888'], [-r, r * 0.5, r * 2, r, '#6a5a50']], 6);
  for (let k = 0; k < 3; k++) { const cx = (q() - 0.5) * r, cy = (q() - 0.5) * r, cr = r * (0.14 + q() * 0.12); oct(g, cx, cy, cr, '#5a4a42', 0, cr * 0.7); fill(g, cx - cr, cy - cr * 0.7 - 4, cr * 2, 4, '#b8a898'); }
  g.restore();
}
// broken solar panel from an old satellite
export function junk(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(t * 0.6 + 0.3);
  T.line(g, [[-10, 0], [40, 10], [60, -10]], 10, INK); T.line(g, [[-10, 0], [40, 10], [60, -10]], 5, C.panel);
  box(g, -120, -40, 110, 80, '#2a4a9a', 6); for (let a = -110; a < -10; a += 26) fill(g, a, -36, 3, 72, '#7a9ae0'); fill(g, -116, -2, 102, 3, '#7a9ae0');
  T.poly(g, [[-120, -40], [-90, -40], [-120, -10]]); T.ink(g, '#141838', 0);
  box(g, 54, -26, 30, 30, C.panelD, 5);
  g.restore();
}

// ---------- level 43: jetpack, fuel gauge (HUD icon) and fuel orbs ----------
// flameOnly: redraw just the flames over the hero, because the pack itself sits behind the body
export function jetpack(g, x, y, s = 1, t = 0, thrust = 1, flameOnly = false) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const a of [-30, 30]) {
    if (thrust) { g.save(); g.translate(a, 64); g.rotate(-Math.PI / 2); rocketFlame(g, 0, 0, 90 * thrust, 34, t + a); g.restore(); }
    if (flameOnly) continue;
    box(g, a - 14, 50, 28, 16, C.panelD, 5);
    shaded(g, bevPts(a - 26, -60, 52, 112, 14), C.white, [[a - 26, -60, 52, 10, '#ffffff'], [a - 26, 32, 52, 20, C.panel]], 6);
    box(g, a - 16, -20, 32, 10, C.sky, 3);
  }
  if (!flameOnly) box(g, -10, -40, 20, 70, C.panelD, 5);
  g.restore();
}
// fuel canister icon with four bars; empty bars are dark, the last bar blinks red when almost empty
export function fuelGauge(g, x, y, level = 1, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -18, -86, 36, 16, C.panelD, 5);
  shaded(g, bevPts(-40, -72, 80, 144, 16), C.white, [[-40, -72, 80, 10, '#ffffff'], [-40, 52, 80, 20, C.panel]], 6);
  const n = Math.ceil(level * 4 - 0.01);
  for (let k = 0; k < 4; k++) { const on = k < n, warn = n === 1 && k === 0, col = warn ? (Math.sin(t * 10) > 0 ? '#ff4a5a' : '#5a2030') : on ? '#7fffb0' : '#3a4060'; box(g, -26, 34 - k * 28, 52, 20, col, 4); if (on && !warn) glow(g, 0, 44 - k * 28, 30, '#7fffb0', 0.25); }
  g.restore();
}
export function fuelOrb(g, x, y, t = 0, s = 1) {
  const pulse = 1 + Math.sin(t * 5) * 0.06;
  g.save(); g.translate(x, y); g.scale(s * pulse, s * pulse);
  glow(g, 0, 0, 90, '#7fffb0', 0.55); oct(g, 0, 0, 46, 'rgba(127,255,176,.35)', 5);
  box(g, -8, -30, 16, 8, C.panelD, 3); shaded(g, bevPts(-18, -22, 36, 48, 8), C.white, [[-18, 14, 36, 12, C.panel]], 4); box(g, -10, -4, 20, 12, '#7fffb0', 3);
  fill(g, -34, -30, 12, 18, 'rgba(255,255,255,.6)');
  g.restore();
}

// ---------- boss: Star Kraken (level 45) ----------
// a space octopus: cube-built mantle with star freckles, two angry eyes and a third big eye on the forehead.
// The third eye opens after an attack: that is the weak spot (pink rim pulses). o.hp 3..1: more anger, redder eyes.
const KR = { body: '#7a46b8', bodyL: '#9a6ad8', bodyD: '#5a3290', belly: '#e88ac8', sucker: '#ffc0e0', star: '#fff4c8' };
export function tentacle(g, x, y, angs, w0, t, ph = 0) {
  let px = x, py = y, a = 0, w = w0; const segs = [];
  angs.forEach((da, i) => { a += da + Math.sin(t * 3 + ph + i * 0.7) * 0.08; const L = w * 1.05, nx = px + Math.sin(a) * L, ny = py + Math.cos(a) * L; segs.push([px, py, nx, ny, w, a]); px = nx; py = ny; w *= 0.84; });
  for (const [ax, ay, bx, by, sw, sa] of segs) {
    g.save(); g.translate((ax + bx) / 2, (ay + by) / 2); g.rotate(-sa);
    shaded(g, bevPts(-sw / 2, -sw * 0.62, sw, sw * 1.24, sw * 0.24), KR.body, [[-sw / 2, -sw, sw * 0.24, sw * 2, KR.bodyD], [sw * 0.18, -sw, sw * 0.32, sw * 2, KR.belly]], 5);
    box(g, sw * 0.22, -sw * 0.14, sw * 0.18, sw * 0.28, KR.sucker, 3);
    g.restore();
  }
  return [px, py];
}
function krEye(g, x, y, r, look, rage) {
  box(g, x - r, y - r * 0.8, r * 2, r * 1.6, '#ffe46a', 5);
  fill(g, x - r * 0.18 + look * r * 0.35, y - r * 0.6, r * 0.36, r * 1.2, INK);
  T.poly(g, [[x - r * 1.2, y - r * 1.25], [x + r * 1.2, y - r * 1.25], [x + r * 1.2, y - r * (0.5 + rage * 0.1)], [x - r * 1.2, y - r * 0.85]]); T.ink(g, KR.bodyD, 5);
}
function thirdEye(g, x, y, r, open, t) {
  if (!open) { T.line(g, [[x - r, y], [x + r, y]], 10, INK); T.line(g, [[x - r, y], [x + r, y]], 4, KR.bodyD); for (const a of [-0.6, 0, 0.6]) T.line(g, [[x + a * r, y + 4], [x + a * r * 1.2, y + 16]], 5, INK); return; }
  const p = 0.6 + 0.4 * Math.sin(t * 8);
  glow(g, x, y, r * 2.4, '#ff6fb0', 0.5 * p + 0.3);
  oct(g, x, y, r + 12, '#ff6fb0', 6); oct(g, x, y, r, '#ffffff', 5); oct(g, x, y, r * 0.55, '#ff4a8a', 4); fill(g, x - r * 0.2, y - r * 0.2, r * 0.4, r * 0.4, INK); fill(g, x - r * 0.5, y - r * 0.55, r * 0.25, r * 0.2, '#ffffff');
}
function stars(g, pts) { for (const [a, b, z] of pts) { T.poly(g, [[a, b - z], [a + z * 0.3, b - z * 0.3], [a + z, b], [a + z * 0.3, b + z * 0.3], [a, b + z], [a - z * 0.3, b + z * 0.3], [a - z, b], [a - z * 0.3, b - z * 0.3]]); T.ink(g, KR.star, 0); } }
export function krakenFront(g, o) {
  const { x, y, s = 1, t = 0, eye = 0, hp = 3, pose = 'idle' } = o, rage = 3 - hp, bob = Math.sin(t * 2) * 10;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  glow(g, 0, -260, 380, '#a98cff', 0.25);
  const raise = pose === 'slam' ? 1 : 0, up = pose === 'stars' ? 1 : 0;
  // back tentacles, then the mantle, then front tentacles
  tentacle(g, -180, -140, [-1.5, 0.3, 0.3, 0.3, 0.3, 0.3], 70, t, 1); tentacle(g, 180, -140, [1.5, -0.3, -0.3, -0.3, -0.3, -0.3], 70, t, 2);
  if (up) { tentacle(g, -190, -220, [-2.6, -0.3, -0.3, -0.2, -0.3], 68, t, 3); tentacle(g, 190, -220, [2.6, 0.3, 0.3, 0.2, 0.3], 68, t, 4); }
  shaded(g, bevPts(-210, -560, 420, 460, 90), KR.body, [[-210, -560, 420, 40, KR.bodyL], [-210, -560, 50, 460, KR.bodyD], [-210, -170, 420, 70, KR.bodyD]], 7);
  stars(g, [[-120, -470, 16], [110, -500, 12], [140, -380, 18], [-150, -330, 12], [60, -440, 8], [-60, -510, 9]]);
  for (const [a, b] of [[-140, -420], [150, -440], [-90, -250], [120, -260]]) fill(g, a, b, 26, 18, KR.bodyL);
  thirdEye(g, 0, -430, 52, eye, t);
  krEye(g, -90, -300, 40, 0.3, rage);
  krEye(g, 90, -300, 40, -0.3, rage);
  box(g, -60, -220, 120, 26, INK, 4); for (let a = -50; a < 50; a += 26) { T.poly(g, [[a, -220], [a + 16, -220], [a + 8, -204]]); T.ink(g, '#ffffff', 0); }
  for (const [sx, i] of [[-1, 0], [1, 1]]) tentacle(g, sx * 120, -120, [sx * 0.7, sx * 0.2, -sx * 0.2, -sx * 0.4, -sx * 0.5, -sx * 0.6], 76, t, 5 + i);
  tentacle(g, -40, -110, [-0.2, 0.1, 0.3, 0.4, 0.5], 72, t, 7); tentacle(g, 40, -110, [0.2, -0.1, -0.3, -0.4, -0.5], 72, t, 8);
  if (raise) tentacle(g, 210, -300, [2.4, 0.4, 0.4, 0.3, 0.3, 0.2], 74, t, 9);
  g.restore();
}
export function krakenSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, eye = 0, hp = 3, pose = 'idle' } = o, rage = 3 - hp, bob = Math.sin(t * 2) * 10;
  g.save(); g.translate(x, y + bob); g.scale(s * facing, s);
  glow(g, -40, -260, 380, '#a98cff', 0.25);
  // tentacles trail back (-x), the mantle leans back too
  for (let i = 0; i < 4; i++) tentacle(g, -80 + i * 50, -130, [-0.6 - i * 0.15, -0.3, -0.1, 0.2, 0.3, 0.4], 74 - i * 4, t, i);
  g.save(); g.translate(-30, -330); g.rotate(-0.32);
  shaded(g, bevPts(-190, -230, 380, 420, 80), KR.body, [[-190, -230, 380, 40, KR.bodyL], [-190, -230, 50, 420, KR.bodyD], [-190, 120, 380, 70, KR.bodyD]], 7);
  stars(g, [[-100, -160, 16], [40, -180, 12], [-130, -40, 10], [-20, -90, 8], [-60, 60, 12]]);
  for (const [a2, b2] of [[-120, 0], [10, -120], [-40, 40]]) fill(g, a2, b2, 26, 18, KR.bodyL);
  g.restore();
  thirdEye(g, 60, -410, 44, eye, t);
  krEye(g, 110, -300, 38, 0.8, rage);
  box(g, 110, -220, 50, 22, INK, 4); for (const a of [116, 136]) { T.poly(g, [[a, -220], [a + 14, -220], [a + 7, -206]]); T.ink(g, '#ffffff', 0); }
  if (pose === 'slam') tentacle(g, 150, -300, [2.5, 0.4, 0.3, 0.3, 0.2], 74, t, 9);
  else for (let i = 0; i < 2; i++) tentacle(g, 80 + i * 40, -130, [0.5 + i * 0.25, 0.2, -0.1, -0.3, -0.4], 76, t, 5 + i);
  if (pose === 'stars') tentacle(g, 40, -520, [3.0, -0.2, -0.3, -0.3, -0.3], 70, t, 11);
  g.restore();
}
// attack fx: pink warning where a tentacle will hit; a nebula ink cloud; a falling star rock with its ground shadow
export function slamWarn(g, x, y, w, t = 0) { const p = 0.5 + 0.5 * Math.sin(t * 12); g.save(); g.globalAlpha = 0.35 + 0.35 * p; fill(g, x - w / 2, y - 14, w, 14, '#ff6fb0'); g.restore(); glow(g, x, y - 10, w * 0.6, '#ff6fb0', 0.4 * p + 0.2); for (const sx of [-1, 1]) { T.poly(g, [[x + sx * w * 0.3, y - 40], [x + sx * w * 0.3 - 10, y - 20], [x + sx * w * 0.3 + 10, y - 20]]); T.ink(g, '#ff6fb0', 3); } }
export function nebula(g, x, y, w, t = 0) {
  const q = rnd(5);
  for (let i = 0; i < 9; i++) { const bw = w * (0.3 + q() * 0.25), bx = x - w / 2 + q() * (w - bw), by = y - w * 0.25 + q() * w * 0.3 + Math.sin(t * 2 + i) * 8, col = ['#7a46b8', '#3a6ad0', '#c85ab0'][i % 3]; g.save(); g.globalAlpha = 0.78; bev(g, bx, by, bw, bw * 0.6, bw * 0.16, col, 0); g.restore(); }
  for (let i = 0; i < 10; i++) { const tw = Math.sin(t * 5 + i) > 0; if (tw) fill(g, x - w / 2 + q() * w, y - w * 0.2 + q() * w * 0.4, 8, 8, '#ffffff'); }
}
export function starRock(g, x, y, s = 1, t = 0) { g.save(); g.translate(x, y); g.scale(s, s); for (const [k, col] of [[1, MET.hot], [0.6, MET.hotL]]) { T.poly(g, [[-30 * k, -10], [30 * k, -10], [10 * k, -150 * k], [-10 * k, -150 * k]]); T.ink(g, col, k === 1 ? 4 : 0); } shaded(g, bevPts(-36, -30, 72, 64, 16), MET.rock, [[-36, -30, 72, 10, MET.rockL], [-36, 20, 72, 14, MET.rockD]], 5); cracks(g, [[[-20, 0], [-6, 6], [-10, 18]], [[12, -18], [20, -6]]]); g.restore(); }
export function fallShadow(g, x, y, w, k = 0.5) { g.save(); g.globalAlpha = 0.35 + 0.45 * k; fill(g, x - w * (0.4 + 0.6 * k) / 2, y - 16, w * (0.4 + 0.6 * k), 18, '#1a1030'); g.restore(); }
export function heartIcon(g, x, y, r, full = 1) { T.poly(g, [[x - r, y - r * 0.5], [x - r * 0.5, y - r], [x, y - r * 0.6], [x + r * 0.5, y - r], [x + r, y - r * 0.5], [x + r, y], [x, y + r], [x - r, y]]); T.ink(g, full ? '#ff4a6a' : '#4a3a5a', 5); if (full) fill(g, x - r * 0.7, y - r * 0.6, r * 0.35, r * 0.3, '#ffb0c0'); }
