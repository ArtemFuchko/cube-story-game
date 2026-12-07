// World 19 «Хелоуін» (levels 91-95): background layers, tiles, foes, props and the boss Pumpkin King.
// Same build as spacelevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad } from '/engine/core.js';
import * as T from '/engine/toon.js';
import { INK, box, bev, bevPts, shaded, oct, glow } from '/engine/spacelevel.js';
export { INK, box, bev, oct, glow };

const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };

// ---------- palette: teal-violet night, warm orange pumpkins, candy accents (funny-spooky, never black-red) ----------
export const C = {
  pump: '#ff8a2a', pumpL: '#ffb45a', pumpD: '#d0601a', pumpDD: '#a2461a', stem: '#5a8a3a', stemD: '#3e6a28',
  flame: '#ffe07a', soil: '#5a3e4e', soilL: '#73506a', soilD: '#40283a', grass: '#6a8a5a', grassL: '#8ab070', grassD: '#4a6a44',
  wood: '#8a6a52', woodL: '#a88468', woodD: '#64483a', hay: '#e0b860', hayL: '#f4d488', hayD: '#b88a3a',
  ghost: '#eef4ff', ghostD: '#b8c8ec', candyP: '#ff7ab8', candyG: '#7ae0a0', candyB: '#7ab8ff', moon: '#ffd27a' };

// a dim haze over every far layer: platforms and foes stay the brightest things on screen
export function dimBg(g, col = 'rgba(24,18,44,.42)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }

// ---------- pumpkin: ribbed, bevelled, with a stem and a curly vine; face 'none' | 'smile' | 'grin' | 'o' ----------
export function pumpkin(g, x, y, r, o = {}) {
  const { face = 'smile', lit = 0, lw = 6, t = 0, col = C.pump } = o, h = r * 1.5, w = r * 2;
  const ribs = [[-1, 0.62], [-0.38, 0.92], [0.38, 0.92], [1, 0.62]];
  if (lw) { T.poly(g, bevPts(x - w / 2, y - h, w, h, r * 0.32)); T.ink(g, null, lw * 2); }
  T.poly(g, bevPts(x - w / 2, y - h, w, h, r * 0.32)); T.ink(g, col, 0);
  // ribs: lighter middle segments, darker outer ones, a highlight on the top left
  for (const [k, ww] of ribs) { const cx = x + k * r * 0.62, rw = r * 0.62 * ww; T.poly(g, bevPts(cx - rw / 2, y - h * 0.96, rw, h * 0.92, rw * 0.3)); T.ink(g, Math.abs(k) > 0.5 ? C.pumpD : C.pump, 0); }
  for (const k of [-0.62, 0, 0.62]) T.line(g, [[x + k * r, y - h * 0.9], [x + k * r * 1.06, y - h * 0.5], [x + k * r, y - h * 0.1]], lw * 0.6, C.pumpDD);
  fill(g, x - r * 0.7, y - h * 0.86, r * 0.3, r * 0.16, C.pumpL); fill(g, x - r * 0.82, y - h * 0.66, r * 0.12, r * 0.3, C.pumpL);
  fill(g, x - w / 2 + r * 0.2, y - r * 0.2, w - r * 0.4, r * 0.14, C.pumpDD);
  if (lw) { T.poly(g, bevPts(x - w / 2, y - h, w, h, r * 0.32)); T.ink(g, null, lw); }
  // stem with a leaf and a curly vine
  box(g, x - r * 0.14, y - h - r * 0.42, r * 0.28, r * 0.5, C.stem, lw * 0.8); fill(g, x - r * 0.1, y - h - r * 0.36, r * 0.08, r * 0.36, C.stemD);
  T.poly(g, [[x + r * 0.14, y - h - r * 0.2], [x + r * 0.6, y - h - r * 0.5], [x + r * 0.5, y - h - r * 0.1]]); T.ink(g, C.grassL, lw * 0.6);
  T.line(g, [[x - r * 0.14, y - h - r * 0.1], [x - r * 0.5, y - h - r * 0.3], [x - r * 0.6, y - h - r * 0.08], [x - r * 0.44, y - h - r * 0.02]], lw * 0.5, C.stemD);
  if (face === 'none') return;
  // carved face: the inside glows when lit (flickers with t)
  const fl = lit ? 0.75 + 0.25 * Math.sin(t * 11 + x) * Math.sin(t * 7.3) : 0, hole = lit ? '#ffd040' : '#5a2a1a';
  if (lit) glow(g, x, y - h * 0.5, r * 2.4, '#ff9a30', 0.35 * fl + 0.15);
  const eye = (sx) => { T.poly(g, [[x + sx * r * 0.62, y - h * 0.5], [x + sx * r * 0.36, y - h * 0.78], [x + sx * r * 0.1, y - h * 0.5]]); T.ink(g, hole, lw * 0.6); };
  eye(-1); eye(1);
  if (lit) for (const sx of [-1, 1]) fill(g, x + sx * r * 0.36 - r * 0.06, y - h * 0.62, r * 0.12, r * 0.1, '#fff4c0');
  T.poly(g, [[x - r * 0.12, y - h * 0.46], [x + r * 0.12, y - h * 0.46], [x, y - h * 0.34]]); T.ink(g, hole, lw * 0.5);
  if (face === 'o') { oct(g, x, y - h * 0.2, r * 0.2, hole, lw * 0.6); return; }
  const m = face === 'grin' ? 0.24 : 0.16, my = y - h * 0.26;
  const mouth = [[x - r * 0.66, my - r * 0.06], [x - r * 0.4, my + r * m * 0.6], [x - r * 0.24, my + r * 0.02], [x - r * 0.1, my + r * m], [x + r * 0.1, my + r * m], [x + r * 0.24, my + r * 0.02], [x + r * 0.4, my + r * m * 0.6], [x + r * 0.66, my - r * 0.06], [x + r * 0.3, my + r * (m + 0.16)], [x - r * 0.3, my + r * (m + 0.16)]];
  T.poly(g, mouth); T.ink(g, hole, lw * 0.6);
  if (face === 'grin') for (const k of [-0.3, 0.3]) fill(g, x + k * r - r * 0.06, my + r * 0.02, r * 0.12, r * 0.12, C.pump);
}

// ---------- background ----------
// a bat silhouette: square wings flap with t (far ones are dark, they fly across in the game)
export function farBat(g, x, y, s, t, col = '#2a2040') {
  const f = Math.sin(t * 14 + x) * 0.5;
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col;
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 8, -4); g.lineTo(sx * 30, -14 - f * 18); g.lineTo(sx * 46, -6 - f * 22); g.lineTo(sx * 40, 4 - f * 8); g.lineTo(sx * 30, 0); g.lineTo(sx * 22, 6); g.lineTo(sx * 8, 6); g.closePath(); g.fill(); }
  g.fillRect(-9, -10, 18, 18); g.fillRect(-9, -16, 5, 7); g.fillRect(4, -16, 5, 7);
  g.restore();
}
// the big harvest moon: craters, a soft ring; a thin cloud slides over it (moving)
function harvestMoon(g, x, y, r, t) {
  glow(g, x, y, r * 2.6, '#ffc870', 0.32);
  oct(g, x, y, r, C.moon, 0);
  g.save(); oct(g, x, y, r, null, 0); g.clip();
  fill(g, x - r, y + r * 0.4, r * 2, r, 'rgba(230,150,70,.28)'); fill(g, x - r, y - r, r * 0.25, r * 2, 'rgba(230,150,70,.2)');
  for (const [a, b, w] of [[0.3, -0.3, 0.26], [-0.5, 0.15, 0.18], [0.1, 0.45, 0.14], [-0.2, -0.55, 0.1]]) { fill(g, x + a * r, y + b * r, w * r, w * r * 0.7, '#e8b060'); fill(g, x + a * r, y + b * r, w * r, 5, '#c8904a'); }
  g.restore();
  const cx = x - r * 1.6 + ((t * 40) % (r * 3.2));
  for (const [dx, dy, w] of [[0, 0, 1], [r * 0.5, -r * 0.18, 0.6]]) { g.save(); g.globalAlpha = 0.55; fill(g, cx + dx, y + r * 0.1 + dy, r * 1.1 * w, r * 0.18, '#6a5a8a'); fill(g, cx + dx + r * 0.2, y - r * 0.02 + dy, r * 0.6 * w, r * 0.14, '#6a5a8a'); g.restore(); }
}
// a crooked far tree: bare, square branches, a swing hanging from one (silhouette)
function crookedTree(g, x, y, s, col, t) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col;
  g.beginPath(); g.moveTo(-26, 0); g.lineTo(-18, -120); g.lineTo(-34, -200); g.lineTo(-10, -210); g.lineTo(6, -140); g.lineTo(20, -230); g.lineTo(40, -226); g.lineTo(26, -110); g.lineTo(30, 0); g.closePath(); g.fill();
  for (const [a, b, c, d, w] of [[-26, -190, -110, -250, 16], [-90, -236, -120, -300, 10], [30, -210, 120, -260, 16], [96, -250, 140, -300, 10], [10, -140, 90, -170, 12], [-20, -120, -90, -150, 12]]) T.line(g, [[a, b], [c, d]], w, col);
  const sw = Math.sin(t * 1.6) * 6;
  T.line(g, [[60, -160], [60 + sw, -70]], 3, col); T.line(g, [[90, -170], [90 + sw, -70]], 3, col); g.fillRect(54 + sw, -72, 42, 8);
  g.restore();
}
// the far haunted house on the hill: crooked roofs, one window lights up and goes dark again (moving)
function hillHouse(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const wall = '#3a2e52', roof = '#2c2240', win = (wx, wy, ph) => { const on = Math.sin(t * 1.3 + ph) > -0.2; fill(g, wx, wy, 26, 32, on ? '#ffc860' : '#241c36'); if (on) glow(g, wx + 13, wy + 16, 40, '#ffb040', 0.35); fill(g, wx + 11, wy, 4, 32, wall); };
  fill(g, -120, -180, 240, 180, wall); fill(g, -60, -280, 120, 100, wall); fill(g, 70, -230, 60, 60, wall);
  T.poly(g, [[-140, -180], [-10, -260], [140, -180]]); g.fillStyle = roof; g.fill();
  T.poly(g, [[-76, -280], [6, -360], [74, -270]]); g.fillStyle = roof; g.fill();
  T.poly(g, [[60, -230], [100, -290], [140, -232]]); g.fillStyle = roof; g.fill();
  fill(g, 84, -320, 16, 50, roof); fill(g, 80, -326, 24, 10, roof);
  win(-92, -140, 0); win(-36, -140, 1.7); win(40, -140, 3.1); win(-13, -250, 4.4); win(87, -214, 2.2);
  fill(g, -20, -62, 40, 62, '#241c36');
  g.restore();
}
export function halloweenSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#141a34', '#1e2246', '#302a58', '#4a3466', '#6a3e64']); g.fillRect(0, 0, 1920, h);
  const r = rnd(19);
  for (let i = 0; i < 110; i++) { const x = r() * 1920, y = r() * h * 0.55, tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9); g.globalAlpha = 0.25 + 0.45 * tw; fill(g, x, y, r() < 0.15 ? 6 : 3, r() < 0.15 ? 6 : 3, '#fff0d0'); }
  g.globalAlpha = 1;
  harvestMoon(g, 1480, 230, 130, t);
  // a ragged string of far bats crossing the moon (they fly across in the game)
  for (let i = 0; i < 6; i++) farBat(g, 1200 + ((t * 70 + i * 140) % 700) - 100, 200 + Math.sin(t * 2 + i) * 30 + (i % 3) * 40, 0.7 + (i % 2) * 0.3, t);
}
// far: two bands of rolling hills with crooked trees and the house on the hill; mid: the pumpkin patch,
// a scarecrow, a fence, a swaying garland of paper lanterns, fog sliding along the ground
export function halloweenFar(g, t, base = 760) {
  const hill = (y0, col, amp, seed) => { const q = rnd(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 80) g.lineTo(x, y0 - Math.abs(Math.sin(x / 380 + seed)) * amp - q() * 14); g.lineTo(1920, 1080); g.closePath(); g.fill(); };
  hill(base - 230, '#2c2848', 120, 3);
  hillHouse(g, 420, base - 300, 0.9, t);
  for (const [x, s] of [[120, 0.8], [760, 0.7], [1180, 0.9], [1820, 0.75]]) crookedTree(g, x, base - 220, s, '#262240', t + x);
  hill(base - 110, '#36304e', 70, 7);
  for (const [x, s] of [[980, 0.55], [1620, 0.6]]) crookedTree(g, x, base - 120, s, '#2e2a48', t + x);
}
export function fogBand(g, y, t, a = 0.18) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#b8c0e8';
  for (let i = 0; i < 9; i++) { const x = ((i * 260 + t * 35) % 2340) - 260; fill(g, x, y - (i % 3) * 10, 240, 26, '#b8c0e8'); fill(g, x + 40, y - 18 - (i % 3) * 10, 140, 20, '#b8c0e8'); }
  g.restore();
}
function scarecrow(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const sw = Math.sin(t * 1.4) * 0.05; g.rotate(sw);
  fill(g, -6, -200, 12, 200, C.woodD); fill(g, -90, -170, 180, 12, C.woodD);
  box(g, -46, -176, 92, 100, '#5a5a8a', 4); fill(g, -10, -170, 20, 90, '#4a4a78');
  box(g, -20, -150, 18, 18, '#8a5a6a', 3);
  for (const sx of [-1, 1]) for (const k of [0, 1, 2]) T.line(g, [[sx * 88, -164], [sx * (100 + k * 4), -150 + k * 8]], 4, C.hayD);
  pumpkin(g, 0, -170, 34, { face: 'smile', lw: 4 });
  T.poly(g, [[-50, -222], [50, -222], [20, -238], [-20, -238]]); T.ink(g, '#3a3050', 4); box(g, -24, -276, 48, 40, '#3a3050', 4);
  g.restore();
}
// a garland of paper lanterns on a string between two poles; lanterns sway (moving)
export function garland(g, x0, x1, y, t) {
  for (const px of [x0, x1]) box(g, px - 7, y - 10, 14, 1080 - y, C.woodD, 4);
  const n = 7, sag = 60, cols = [C.pump, C.candyP, C.candyG, C.pump, C.candyB, C.candyP, C.pump];
  const pts = []; for (let i = 0; i <= 20; i++) { const k = i / 20; pts.push([x0 + (x1 - x0) * k, y + Math.sin(k * Math.PI) * sag]); }
  T.line(g, pts, 3, '#2a2236');
  for (let i = 1; i <= n; i++) {
    const k = i / (n + 1), lx = x0 + (x1 - x0) * k, ly = y + Math.sin(k * Math.PI) * sag, a = Math.sin(t * 2 + i) * 0.15;
    g.save(); g.translate(lx, ly); g.rotate(a);
    glow(g, 0, 30, 40, cols[i - 1], 0.3);
    T.line(g, [[0, 0], [0, 10]], 3, '#2a2236');
    bev(g, -14, 10, 28, 36, 6, cols[i - 1], 3); fill(g, -10, 14, 6, 28, 'rgba(255,255,255,.35)');
    fill(g, -12, 8, 24, 5, '#3a3050'); fill(g, -12, 44, 24, 5, '#3a3050');
    g.restore();
  }
}
export function halloweenMid(g, t, groundY) {
  halloweenFar(g, t, groundY);
  fogBand(g, groundY - 140, t, 0.14);
  // the patch: rows of pumpkins on dark mounds, a few glow (dim: they are scenery, not pickups)
  g.fillStyle = '#3a2c44'; g.fillRect(0, groundY - 70, 1920, 200);
  for (let x = -40; x < 1960; x += 160) { T.poly(g, bevPts(x, groundY - 92, 150, 40, 14)); g.fillStyle = '#44344e'; g.fill(); }
  const q = rnd(31);
  for (let x = 40; x < 1920; x += 120 + q() * 80) { const r = 18 + q() * 14; pumpkin(g, x, groundY - 64 + q() * 10, r, { face: q() < 0.35 ? 'smile' : 'none', lit: q() < 0.5 ? 1 : 0, lw: 3, t, col: '#c8742e' }); }
  scarecrow(g, 1060, groundY - 60, 0.9, t);
  for (let x = 300; x < 900; x += 70) { fill(g, x, groundY - 130, 14, 80, '#4a3a4e'); T.poly(g, [[x, groundY - 130], [x + 7, groundY - 144], [x + 14, groundY - 130]]); g.fillStyle = '#4a3a4e'; g.fill(); }
  fill(g, 296, groundY - 112, 600, 10, '#4a3a4e'); fill(g, 296, groundY - 82, 600, 10, '#4a3a4e');
  garland(g, 1340, 1860, groundY - 300, t);
  fogBand(g, groundY - 40, t * 1.3, 0.16);
  dimBg(g);
}

// ---------- tiles (96 px at scale 1) ----------
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const soilBody = () => {
    box(g, 0, 0, S, S, C.soil, lw); fill(g, 3, 3, 9, S - 6, C.soilD); fill(g, 3, S - 12, S - 6, 9, C.soilD);
    for (const [a, b, w, h] of [[18, 30, 16, 10], [58, 62, 20, 12], [26, 74, 10, 7]]) { bev(g, a, b, w, h, 3, '#6a5470', 0); fill(g, a + 2, b + 1, w - 5, 3, '#86708a'); }
    for (const [a, b] of [[70, 24], [12, 86], [54, 40]]) fill(g, a, b, 6, 4, C.soilD);
    T.line(g, [[40, 20], [46, 40], [40, 52], [48, 66]], 4, '#6a4a3e'); T.line(g, [[46, 40], [60, 46]], 3, '#6a4a3e');
    fill(g, 80, 80, 5, 5, C.soilL); fill(g, 12, 50, 5, 5, C.soilL);
  };
  if (kind === 'soilTop') {
    soilBody();
    // a mossy-violet grass cap with tufts, a little curly vine, a tiny candy wrapper
    shaded(g, bevPts(-2, -10, S + 4, 30, 8), C.grass, [[-2, -10, S + 4, 9, C.grassL], [-2, 12, S + 4, 8, C.grassD]], lw);
    for (const a of [6, 30, 58, 80]) T.poly(g, [[a, -8], [a + 5, -22], [a + 10, -8]]), T.ink(g, C.grassL, 3);
    T.line(g, [[64, 18], [70, 30], [62, 34], [60, 28]], 3, C.stemD); T.poly(g, [[70, 30], [78, 26], [76, 34]]); T.ink(g, C.grass, 2);
    for (const [a, b] of [[20, 24], [44, 20], [86, 24]]) fill(g, a, b, 4, 6, C.grassD);
  } else if (kind === 'soil') soilBody();
  else if (kind === 'ledge') {
    // a thin plank shelf, half a tile, nailed on two brackets
    for (const a of [12, 72]) { T.poly(g, [[a, 32], [a + 12, 32], [a + 12, 54], [a, 40]]); T.ink(g, C.woodD, 4); }
    shaded(g, bevPts(-2, 0, S + 4, 34, 6), C.wood, [[-2, 0, S + 4, 8, C.woodL], [-2, 26, S + 4, 8, C.woodD]], lw);
    T.line(g, [[8, 16], [40, 18], [66, 15], [90, 17]], 2, C.woodD);
    for (const a of [10, 82]) { fill(g, a, 12, 6, 6, '#c0c8d8'); fill(g, a + 1, 12, 3, 3, '#ffffff'); }
  } else if (kind === 'hay') {
    // a hay bale: straw stripes, two twine bands; breakable soft block
    box(g, 0, 0, S, S, C.hay, lw); fill(g, 3, 3, 9, S - 6, C.hayD); fill(g, 3, S - 12, S - 6, 9, C.hayD); fill(g, 12, 6, S - 18, 8, C.hayL);
    const q = rnd(7); for (let i = 0; i < 14; i++) { const a = 10 + q() * 74, b = 14 + q() * 66; T.line(g, [[a, b], [a + 10 + q() * 8, b + (q() - 0.5) * 6]], 3, q() < 0.5 ? C.hayD : C.hayL); }
    for (const a of [26, 64]) { box(g, a, 0, 8, S, '#a05a3a', 3); fill(g, a + 2, 2, 2, S - 4, '#c87a5a'); }
    for (const [a, b] of [[-4, 30], [S - 4, 58], [40, -4]]) T.line(g, [[a, b], [a + 8, b - 6]], 3, C.hay);
  } else if (kind === 'pumpkinBlock') {
    // a crate of pumpkins: wooden box, a pumpkin peeking out; breakable
    box(g, 0, 0, S, S, C.wood, lw); fill(g, 3, 3, 9, S - 6, C.woodD);
    for (const b of [30, 62]) { fill(g, 3, b, S - 6, 5, C.woodD); fill(g, 3, b + 5, S - 6, 3, C.woodL); }
    T.line(g, [[6, 8], [90, 90]], 6, C.woodD); T.line(g, [[6, 8], [90, 90]], 2, C.woodL);
    pumpkin(g, 48, 34, 22, { face: 'none', lw: 4, t });
    for (const [a, b] of [[8, 8], [84, 8], [8, 84], [84, 84]]) fill(g, a, b, 5, 5, '#c0c8d8');
  } else if (kind === 'stone') {
    // a mossy gravestone-coloured stone block (no crosses: just a round-topped slab and moss)
    box(g, 0, 0, S, S, '#6a6684', lw); fill(g, 3, 3, 9, S - 6, '#4e4a66'); fill(g, 3, S - 12, S - 6, 9, '#4e4a66'); fill(g, 12, 6, S - 18, 8, '#8a86a4');
    for (const [a, b, w] of [[14, 28, 30], [52, 54, 32], [20, 70, 20]]) { fill(g, a, b, w, 4, '#4e4a66'); fill(g, a, b + 4, w, 3, '#8a86a4'); }
    for (const [a, b] of [[60, 10], [70, 18], [8, 60]]) box(g, a, b, 14, 10, C.grassD, 2);
  }
  g.restore();
}

// ---------- shared mob helpers ----------
const rndS = rnd;
function speckle(g, x, y, w, h, cols, seed, n = 30, sz = 7) { const q = rndS(seed); for (let i = 0; i < n; i++) { const k = sz * (0.6 + q() * 0.8); fill(g, x + q() * w, y + q() * h, k, k * 0.7, cols[i % cols.length]); } }
function eyes(g, x, y, r, gap, o = {}) {
  const { look = 0, angry = 0, sleep = 0, col = '#ffffff', pupil = INK } = o;
  for (const sx of [-1, 1]) {
    const ex = x + sx * gap;
    if (sleep) { T.line(g, [[ex - r, y], [ex, y + r * 0.5], [ex + r, y]], Math.max(3, r * 0.35), INK); continue; }
    oct(g, ex, y, r, col, Math.max(3, r * 0.3));
    fill(g, ex - r * 0.36 + look * r * 0.34, y - r * 0.3, r * 0.72, r * 0.86, pupil);
    fill(g, ex - r * 0.28 + look * r * 0.34, y - r * 0.22, r * 0.3, r * 0.3, '#ffffff');
    if (angry) T.line(g, [[ex - sx * r * 1.1, y - r * 1.5], [ex + sx * r * 0.9, y - r * 0.9]], Math.max(4, r * 0.4), INK);
  }
}
const stitchRow = (g, x0, y0, x1, y1, col = '#e8d8b0', n = 5) => { for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; T.line(g, [[x - 4, y - 4], [x + 4, y + 4]], 2.5, col); } };
export function candy(g, x, y, kind = 0, s = 1, rot = 0) {
  // a wrapped candy: a bevelled middle with stripes and two twisted ends
  const cols = [[C.candyP, '#ffc0dc'], [C.candyG, '#c8ffd8'], [C.candyB, '#c8e0ff'], [C.pump, '#ffd09a']][kind % 4];
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 18, -4], [sx * 36, -16], [sx * 32, 0], [sx * 36, 16], [sx * 18, 4]]); T.ink(g, cols[0], 4); T.line(g, [[sx * 24, -6], [sx * 31, -10]], 2, cols[1]); }
  bev(g, -20, -15, 40, 30, 8, cols[0], 4);
  for (const a of [-10, 2]) fill(g, a, -13, 6, 26, cols[1]);
  fill(g, -15, -11, 10, 5, '#ffffff');
  g.restore();
}
export function heartIcon(g, x, y, r, full = 1) { T.poly(g, [[x - r, y - r * 0.5], [x - r * 0.5, y - r], [x, y - r * 0.6], [x + r * 0.5, y - r], [x + r, y - r * 0.5], [x + r, y], [x, y + r], [x - r, y]]); T.ink(g, full ? '#ff4a6a' : '#4a3a5a', 5); if (full) fill(g, x - r * 0.7, y - r * 0.6, r * 0.35, r * 0.3, '#ffb0c0'); }

// ---------- level 91 «Цукерка чи капость»: a little house front with a door; hit the door to knock ----------
// state: 'closed' | 'knock' (shakes, rings around the knocker) | 'candy' (open, candies fly out) | 'spider' (open, a spider drops)
export function door(g, x, y, state = 'closed', t = 0, s = 1, seed = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const wallC = ['#6a4a6a', '#4a5a7a', '#5a6a4a'][seed % 3], wallD = ['#563a56', '#3a4a66', '#485838'][seed % 3];
  // house front: boards, a crooked little roof, a round window with a curtain
  box(g, -150, -330, 300, 330, wallC, 6);
  for (let i = 0; i < 6; i++) { fill(g, -147, -324 + i * 54, 294, 5, wallD); fill(g, -147 + (i % 2) * 90 + 30, -319 + i * 54, 5, 49, wallD); }
  fill(g, -147, -327, 12, 324, wallD);
  T.poly(g, [[-190, -320], [0, -430], [190, -320], [170, -300], [0, -400], [-170, -300]]); T.ink(g, '#3a2c4a', 6);
  for (let i = 0; i < 5; i++) T.line(g, [[-160 + i * 80, -318 + Math.abs(i - 2) * 0], [-120 + i * 60, -360]], 3, '#2a2038');
  oct(g, 0, -360, 28, '#ffc860', 5); fill(g, -3, -386, 6, 52, '#3a2c4a'); fill(g, -26, -362, 52, 5, '#3a2c4a'); glow(g, 0, -360, 60, '#ffb040', 0.3);
  // porch light: a small lantern that swings
  const sw = Math.sin(t * 2 + seed) * 0.2;
  g.save(); g.translate(110, -300); g.rotate(sw); T.line(g, [[0, 0], [0, 24]], 3, INK); bev(g, -12, 24, 24, 30, 5, '#ffd060', 4); glow(g, 0, 40, 50, '#ffc040', 0.35); g.restore();
  // door frame and the door
  const shake = state === 'knock' ? Math.sin(t * 60) * 4 : 0, open = state === 'candy' || state === 'spider';
  box(g, -78, -250, 156, 250, '#3a2a30', 6);
  if (open) {
    fill(g, -72, -244, 144, 244, '#ffd890'); glow(g, 0, -120, 160, '#ffc060', 0.5);
    for (let i = 0; i < 4; i++) fill(g, -72, -200 + i * 50, 144, 6, '#f0c070');
    // the door swung inward: a thin slab on the left
    shaded(g, [[-72, -244], [-40, -232], [-40, -10], [-72, 0]], '#8a5a3a', [[-72, -244, 10, 244, '#6a4028']], 5);
  } else {
    g.save(); g.translate(shake, 0);
    shaded(g, [[-70, -242], [70, -242], [70, 0], [-70, 0]], '#9a643e', [[-70, -242, 140, 10, '#b87a4e'], [-70, -242, 12, 242, '#7a4a2e']], 5);
    for (const [a, b, w, h] of [[-54, -222, 46, 90], [8, -222, 46, 90], [-54, -110, 46, 90], [8, -110, 46, 90]]) { box(g, a, b, w, h, '#8a5634', 3); fill(g, a + 3, b + 3, w - 6, 5, '#b07a4e'); T.line(g, [[a + 10, b + 30], [a + 30, b + 40], [a + 14, b + 60]], 2, '#7a4a2e'); }
    // a knocker ring held by a little pumpkin face, a keyhole, a heart knob
    pumpkin(g, 0, -150, 14, { face: 'smile', lw: 3 }); oct(g, 0, -126, 14, null, 5); g.strokeStyle = '#d0b060'; g.lineWidth = 5; T.poly(g, [[-10, -130], [10, -130], [14, -116], [0, -106], [-14, -116]]); g.stroke();
    box(g, 40, -128, 14, 14, '#ffd060', 3); fill(g, 44, -124, 5, 5, '#fff0a0');
    if (state === 'knock') for (const r of [30, 50]) { g.save(); g.globalAlpha = 0.7 - r / 100; g.strokeStyle = '#ffe080'; g.lineWidth = 5; oct(g, 0, -120, r, null, 0); g.stroke(); g.restore(); }
    g.restore();
  }
  // steps with a pumpkin and a candle
  box(g, -100, -14, 200, 18, '#5a4a58', 5); box(g, -120, 0, 240, 14, '#4a3a48', 5);
  pumpkin(g, -120, -14, 22, { face: 'grin', lit: 1, lw: 4, t });
  g.restore();
}
// the trick-or-treat bucket: a pumpkin pail with a handle that fills with candies (k 0..1)
export function candyBucket(g, x, y, s = 1, k = 0.6, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  T.line(g, [[-38, -70], [-30, -110], [0, -122], [30, -110], [38, -70]], 6, INK); T.line(g, [[-38, -70], [-30, -110], [0, -122], [30, -110], [38, -70]], 3, '#c0c8d8');
  const n = Math.round(k * 6); for (let i = 0; i < n; i++) candy(g, -26 + (i % 3) * 26, -78 - Math.floor(i / 3) * 14, i, 0.6, (i - 2) * 0.4);
  pumpkin(g, 0, 0, 46, { face: 'grin', lw: 5, t });
  fill(g, -40, -74, 80, 8, C.pumpDD);
  g.restore();
}

// ---------- level 92 «Ліхтар-гарбуз» (new mechanic): a lantern you aim; ghosts in its beam turn solid ----------
export function lantern(g, x, y, s = 1, t = 0, on = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -5, -6, 10, 40, C.woodD, 3);
  T.line(g, [[0, -6], [0, -24]], 3, INK);
  pumpkin(g, 0, 26, 24, { face: 'grin', lit: on, lw: 4, t });
  g.restore();
}
// the beam: a cone of warm light from (x, y) at angle a; dust motes float in it
export function beam(g, x, y, a, len = 520, t = 0, spread = 0.32) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.globalCompositeOperation = 'lighter';
  for (const [k, al] of [[1, 0.16], [0.7, 0.14], [0.4, 0.14]]) { T.poly(g, [[0, -10], [len, -len * Math.tan(spread * k)], [len, len * Math.tan(spread * k)], [0, 10]]); g.fillStyle = `rgba(255,200,110,${al})`; g.fill(); }
  const q = rndS(5); for (let i = 0; i < 12; i++) { const d = q() * len, w = d * Math.tan(spread) * 0.8; fill(g, d + Math.sin(t * 2 + i) * 6, (q() - 0.5) * 2 * w, 5, 5, 'rgba(255,240,190,.6)'); }
  g.restore();
}
// a sleeping ghost lying flat in the air: lit = solid friendly platform (bright, smiles, little feet);
// dark = only a faint dashed outline with «z», you fall through it
export function ghostStep(g, x, y, w = 192, lit = 1, t = 0) {
  const h = 46, bob = Math.sin(t * 2.4 + x) * 4;
  g.save(); g.translate(x, y + bob);
  const outline = [[0, 10], [10, 0], [w - 30, 0], [w, 14], [w - 6, 34], [w - 26, h], [w - 44, h - 8], [w - 62, h], [w - 80, h - 8], [w - 98, h], [w - 116, h - 8], [w - 134, h], [w - 152, h - 8], [10, h], [0, h - 10]].filter(p => p[0] >= 0);
  if (!lit) {
    g.save(); g.setLineDash([10, 9]); g.strokeStyle = 'rgba(200,215,255,.55)'; g.lineWidth = 4; T.poly(g, outline); g.stroke(); g.restore();
    T.ttext(g, 'z', w - 20, -14 + Math.sin(t * 2) * 4, { size: 26, fill: 'rgba(220,230,255,.7)', stroke: 4 });
    g.restore(); return;
  }
  glow(g, w / 2, h / 2, w * 0.7, '#d8e8ff', 0.35);
  T.poly(g, outline); T.ink(g, C.ghost, 6);
  T.poly(g, outline); g.save(); g.clip(); fill(g, 0, h - 16, w, 20, C.ghostD); fill(g, 0, 0, 14, h, C.ghostD); fill(g, 20, 6, w * 0.5, 7, '#ffffff'); g.restore();
  T.poly(g, outline); T.ink(g, null, 6);
  // a face at the front end: sleepy eyes opened, blush, a little «o» mouth
  const fx = w - 44; eyes(g, fx, 18, 6, 14, { look: 1 });
  fill(g, fx - 30, 28, 10, 5, 'rgba(255,140,170,.6)'); fill(g, fx + 18, 28, 10, 5, 'rgba(255,140,170,.6)');
  oct(g, fx + 2, 32, 4, '#5a3a6a', 2);
  // tiny arms hold the board up
  for (const a of [30, 80]) box(g, a, h - 6, 14, 12, C.ghost, 4);
  g.restore();
}

// ---------- level 93 «Вийди з тіла» (new mechanic): the ghost-Sava leaves the sleeping body ----------
// a soul thread from the body to the ghost: dotted glowing line that sags
export function soulThread(g, x0, y0, x1, y1, t = 0) {
  const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 50 + Math.sin(t * 4 + k * 8) * 6]); }
  g.save(); g.globalAlpha = 0.5; T.line(g, pts, 10, '#8ac8ff'); g.restore(); g.save(); g.setLineDash([6, 10]); T.line(g, pts, 4, '#e8f4ff'); g.restore();
}
// ghost tail: wavy bevelled sheet under the ghost's hips (drawn where the legs were)
export function ghostTail(g, x, y, w, t = 0, facing = 1) {
  const wv = Math.sin(t * 5) * 8, f = facing;
  T.poly(g, [[x - w / 2, y - 70], [x + w / 2, y - 70], [x + w / 2 + 4, y - 30], [x + w * 0.3, y + 6], [x - f * w * 0.1, y + 26 + wv], [x - f * w * 0.6, y + 40 - wv], [x - f * w * 0.42, y + 14], [x - w / 2 - 4, y - 24]]);
  T.ink(g, 'rgba(200,230,255,.85)', 5);
  T.line(g, [[x - w * 0.2, y - 50], [x + w * 0.1, y - 10]], 4, 'rgba(140,190,240,.8)');
}
// the soul candle: a timer over the body; the flame shrinks, back to the body before it goes out
export function soulCandle(g, x, y, k = 1, t = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const h = 20 + 70 * k;
  box(g, -26, -8, 52, 12, '#c0a070', 4);
  box(g, -14, -8 - h, 28, h, '#eef0ff', 4); fill(g, -11, -5 - h, 7, h - 4, '#c8d0f0');
  T.poly(g, [[-4, -8 - h], [-10, -h + 6], [-2, -h + 2]]); T.ink(g, '#eef0ff', 3);
  const f = 0.6 + 0.4 * k + Math.sin(t * 13) * 0.08;
  glow(g, 0, -h - 30, 50 * f, '#8ac8ff', 0.6);
  T.poly(g, [[0, -h - 8 - 46 * f], [12 * f, -h - 22], [0, -h - 10], [-12 * f, -h - 22]]); T.ink(g, '#8ad0ff', 3);
  T.poly(g, [[0, -h - 14 - 26 * f], [6, -h - 20], [0, -h - 12], [-6, -h - 20]]); T.ink(g, '#ffffff', 0);
  g.restore();
}
// a ghost button on the far side of a wall: only the ghost can press it; it lifts the gate
export function ghostButton(g, x, y, pressed = 0, t = 0) {
  box(g, x - 40, y - 14, 80, 14, '#4a4a66', 4);
  const h = pressed ? 6 : 20; bev(g, x - 28, y - 14 - h, 56, h + 2, 6, '#8ac8ff', 4); fill(g, x - 22, y - 12 - h, 26, 5, '#e8f4ff');
  if (!pressed) glow(g, x, y - 24, 46, '#8ac8ff', 0.4 + 0.2 * Math.sin(t * 4));
}
export function gate(g, x, y, h = 288, open = 0) {
  const up = open * (h - 30);
  box(g, x - 10, y - h - 30, 76, 30, '#4a3a4a', 5);
  g.save(); g.beginPath(); g.rect(x - 20, y - h, 100, h); g.clip();
  for (const a of [0, 20, 40]) { box(g, x + a, y - h - up, 14, h, '#6a6a7a', 4); fill(g, x + a + 3, y - h - up, 4, h, '#9a9aaa'); T.poly(g, [[x + a, y - up], [x + a + 7, y - up + 14], [x + a + 14, y - up]]); T.ink(g, '#6a6a7a', 4); }
  for (const b of [0.3, 0.7]) box(g, x - 4, y - h * b - up, 62, 12, '#5a5a6a', 4);
  g.restore();
}

// ---------- level 94 «Горище і підвал»: inside the haunted house (attic on top, cellar below) ----------
export function houseBg(g, t, split = 520) {
  // attic: slanted rafters, a round window with the moon, a rocking chair that rocks, a trunk, cobweb corners
  g.fillStyle = linGrad(g, 0, 0, 0, split, ['#2a2236', '#3a2e44']); g.fillRect(0, 0, 1920, split);
  for (let x = -100; x < 2000; x += 220) { T.poly(g, [[x, 0], [x + 30, 0], [x + 260, split], [x + 230, split]]); g.fillStyle = '#463650'; g.fill(); fill(g, x + 6, 0, 6, 40, '#56445e'); }
  for (let x = 0; x < 1920; x += 48) fill(g, x, 0, 3, split, 'rgba(0,0,0,.1)');
  fill(g, 0, 60, 1920, 26, '#52405a'); fill(g, 0, 60, 1920, 6, '#64506c');
  oct(g, 1500, 230, 90, '#1c1a40', 8); g.save(); oct(g, 1500, 230, 84, null, 0); g.clip();
  g.fillStyle = linGrad(g, 0, 140, 0, 320, ['#22285a', '#4a3a6a']); g.fillRect(1400, 140, 200, 180); glow(g, 1530, 200, 60, '#ffd27a', 0.5); oct(g, 1530, 200, 28, C.moon, 0);
  farBat(g, 1450 + Math.sin(t) * 20, 250, 0.5, t, '#141228');
  g.restore(); fill(g, 1496, 146, 8, 168, '#3a2c3a'); fill(g, 1416, 226, 168, 8, '#3a2c3a');
  for (const [cx, cy, sx] of [[0, 90, 1], [1920, 90, -1]]) { g.save(); g.strokeStyle = 'rgba(220,220,255,.28)'; g.lineWidth = 2; for (let i = 1; i <= 4; i++) { g.beginPath(); g.moveTo(cx, cy + i * 30); g.lineTo(cx + sx * i * 30, cy); g.stroke(); } for (const a of [0.2, 0.6, 1]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx * 130 * a, cy + 130 * (1 - a)); g.stroke(); } g.restore(); }
  const rk = Math.sin(t * 1.6) * 0.12;
  g.save(); g.translate(400, split - 10); g.rotate(rk);
  T.line(g, [[-70, 0], [-40, 10], [40, 10], [70, 0]], 8, '#5a3e4a'); box(g, -40, -80, 80, 14, '#6a4a54', 4); box(g, -40, -180, 14, 100, '#6a4a54', 4); box(g, 26, -180, 14, 100, '#6a4a54', 4); box(g, -40, -186, 80, 14, '#6a4a54', 4); for (const a of [-14, 6]) fill(g, a, -170, 8, 90, '#5a3e4a'); box(g, -40, -10, 8, 18, '#6a4a54', 3); box(g, 32, -10, 8, 18, '#6a4a54', 3);
  g.restore();
  box(g, 900, split - 110, 180, 100, '#5a4050', 5); box(g, 900, split - 130, 180, 30, '#6a4c5c', 5); box(g, 980, split - 90, 20, 26, '#c0a060', 3); for (const a of [930, 1040]) fill(g, a, split - 128, 8, 116, '#4a3442');
  // cellar: brick walls, shelves with jars that glow, a dripping pipe (drops move)
  g.fillStyle = linGrad(g, 0, split, 0, 1080, ['#2e2a3a', '#221e2c']); g.fillRect(0, split, 1920, 1080 - split);
  for (let r = 0; r * 40 + split < 1080; r++) for (let x = -(r % 2) * 50; x < 1920; x += 100) { box(g, x, split + r * 40, 100, 40, r % 3 ? '#3e3646' : '#443a4c', 0); fill(g, x, split + r * 40, 100, 3, '#2a2432'); fill(g, x, split + r * 40, 3, 40, '#2a2432'); }
  for (const sx of [250, 1250]) { box(g, sx, split + 220, 300, 14, '#5a4050', 4); for (let i = 0; i < 5; i++) { const jc = [C.candyG, C.pump, C.candyB, C.candyP, '#c8e870'][i]; box(g, sx + 14 + i * 56, split + 170, 40, 50, 'rgba(160,180,200,.35)', 3); fill(g, sx + 18 + i * 56, split + 190, 32, 28, jc); glow(g, sx + 34 + i * 56, split + 200, 36, jc, 0.18 + 0.1 * Math.sin(t * 2 + i)); box(g, sx + 18 + i * 56, split + 162, 32, 10, '#8a6a5a', 2); } }
  box(g, 0, split + 70, 1920, 22, '#5a5a6a', 4); for (const a of [700, 1700]) { box(g, a, split + 60, 30, 42, '#6a6a7a', 4); const d = (t * 1.2 + a) % 1; fill(g, a + 12, split + 104 + d * 200, 6, 10, '#8ac8ff'); }
  dimBg(g, 'rgba(20,16,34,.38)');
}
export function houseTile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  if (kind === 'boardTop' || kind === 'board') {
    // old floorboards: three planks, nails, a loose board end; top has a lighter worn edge
    for (let i = 0; i < 3; i++) { box(g, 0, i * 32, S, 32, ['#7a5a4a', '#8a6650', '#74543e'][i], 0); fill(g, 0, i * 32, S, 4, '#5a4030'); T.line(g, [[10 + i * 20, i * 32 + 14], [50 + i * 10, i * 32 + 18]], 2, '#5a4030'); fill(g, 6, i * 32 + 10, 5, 5, '#b8b8c8'); fill(g, S - 12, i * 32 + 10, 5, 5, '#b8b8c8'); }
    fill(g, 3, 3, 9, S - 6, 'rgba(40,20,20,.35)'); box(g, 0, 0, S, S, null, lw);
    if (kind === 'boardTop') { shaded(g, bevPts(-2, -8, S + 4, 22, 6), '#9a7458', [[-2, -8, S + 4, 7, '#b88e6a'], [-2, 8, S + 4, 6, '#6a4c3a']], lw); fill(g, 60, -4, 20, 4, '#6a4c3a'); }
  } else if (kind === 'brickTop' || kind === 'brick') {
    box(g, 0, 0, S, S, '#6a5a72', lw);
    for (let r = 0; r < 4; r++) for (let c = -(r % 2); c < 3; c++) { const bx = c * 40 + (r % 2) * 20 + 4, by = r * 24 + 3; if (bx > S - 6) continue; box(g, Math.max(3, bx), by, Math.min(36, S - 3 - Math.max(3, bx)), 20, r % 2 ? '#7a6884' : '#72607c', 2); fill(g, Math.max(5, bx + 2), by + 2, 14, 4, '#8e7c98'); }
    fill(g, 3, 3, 9, S - 6, 'rgba(30,20,40,.35)'); box(g, 0, 0, S, S, null, lw);
    if (kind === 'brickTop') { shaded(g, bevPts(-2, -8, S + 4, 20, 5), '#8a7a92', [[-2, -8, S + 4, 6, '#a898b0'], [-2, 7, S + 4, 5, '#5a4a62']], lw); fill(g, 14, 4, 18, 10, C.grassD); }
  } else if (kind === 'beam') {
    shaded(g, bevPts(0, 0, S, 34, 5), '#6a4a3a', [[0, 0, S, 8, '#8a6450'], [0, 26, S, 8, '#4a3228']], lw);
    for (const a of [20, 60]) T.line(g, [[a, 14], [a + 14, 20]], 3, '#4a3228'); for (const a of [8, 84]) fill(g, a, 12, 6, 6, '#b8b8c8');
  }
  g.restore();
}

// ---------- foe: pumpkin-head scarecrow (91, 94). Burlap shirt with patches and stitches, straw cuffs, a patched hat ----------
const SC = { shirt: '#7a8a5a', shirtD: '#5a6a40', shirtL: '#9aaa72', patch: '#b85a6a', patch2: '#5a7aaa', pants: '#5a5a8a', pantsD: '#42426a', hat: '#4a3a5a', hatD: '#342842', rope: '#c09a5a' };
function strawTuft(g, x, y, dir, n = 4) { for (let i = 0; i < n; i++) T.line(g, [[x, y + i * 4 - 6], [x + dir * (14 + (i % 2) * 8), y + i * 6 - 10]], 4, i % 2 ? C.hayD : C.hay); }
function scareHat(g, x, y, w, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  bev(g, -w * 0.75, -10, w * 1.5, 18, 6, SC.hat, 5); fill(g, -w * 0.7, -6, w * 1.4, 4, SC.hatD);
  T.poly(g, [[-w * 0.42, -8], [-w * 0.34, -w * 0.8], [w * 0.1, -w * 0.95], [w * 0.36, -w * 0.62], [w * 0.42, -8]]); T.ink(g, SC.hat, 5);
  fill(g, -w * 0.38, -26, w * 0.8, 12, SC.rope); stitchRow(g, -w * 0.38, -20, w * 0.4, -20, '#8a6a3a', 6);
  box(g, w * 0.02, -w * 0.62, w * 0.26, w * 0.24, SC.patch, 3); stitchRow(g, w * 0.04, -w * 0.62, w * 0.04, -w * 0.4, '#ffe0d0', 3);
  T.poly(g, [[w * 0.36, -24], [w * 0.6, -48], [w * 0.5, -18]]); T.ink(g, '#d8a040', 3);
  g.restore();
}
function scareBody(g, w, h, t, facing = 0) {
  const bp = bevPts(-w / 2, -h, w, h, 10);
  shaded(g, bp, SC.shirt, [[-w / 2, -h, w, 10, SC.shirtL], [-w / 2, -h, 12, h, SC.shirtD]], 6);
  g.save(); T.poly(g, bp); g.clip();
  for (let i = 0; i < 6; i++) fill(g, -w / 2 + i * w / 6, -h, 3, h, 'rgba(60,70,30,.25)');
  box(g, -w * 0.38, -h * 0.5, w * 0.3, h * 0.3, SC.patch, 3); stitchRow(g, -w * 0.38, -h * 0.5, -w * 0.08, -h * 0.5, '#ffe0d0', 4);
  box(g, w * 0.12, -h * 0.86, w * 0.26, h * 0.22, SC.patch2, 3); stitchRow(g, w * 0.12, -h * 0.64, w * 0.38, -h * 0.64, '#e0f0ff', 4);
  fill(g, -w / 2, -h * 0.16, w, h * 0.12, SC.rope); for (let i = 0; i < 5; i++) fill(g, -w / 2 + 6 + i * w / 5, -h * 0.14, 6, 6, '#8a6a3a');
  g.restore(); T.poly(g, bp); T.ink(g, null, 6);
  for (const k of [-0.2, 0.2]) if (!facing) box(g, k * w - 5, -h * 0.4, 10, 10, '#d8c8a0', 3);
}
export function scarecrowFront(g, o) {
  const { x, y, s = 1, t = 0, angry = 0 } = o, step = Math.sin(t * 8) * 6;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) { box(g, sx * 22 - 14, -100 + (sx > 0 ? step : -step) * 0.3, 28, 100, SC.pants, 5); fill(g, sx * 22 - 11, -60, 22, 5, SC.pantsD); strawTuft(g, sx * 22, -4, sx, 3); box(g, sx * 22 - 18, -12, 36, 12, '#4a3a30', 4); }
  box(g, -24, -88, 22, 20, SC.patch2, 3);
  g.translate(0, -90); scareBody(g, 120, 120, t); g.translate(0, -112);
  for (const sx of [-1, 1]) { const up = angry ? -40 : 0; box(g, sx * 60 - (sx > 0 ? 0 : 54), -18 + up * 0.3, 54, 26, SC.shirt, 5); fill(g, sx * 60 - (sx > 0 ? 0 : 54), -18 + up * 0.3, 54, 6, SC.shirtL); strawTuft(g, sx * 114, -6 + up * 0.3, sx, 4); }
  pumpkin(g, 0, -10, 52, { face: angry ? 'grin' : 'smile', lit: 1, t, lw: 6 });
  if (angry) for (const sx of [-1, 1]) T.line(g, [[sx * 48, -100], [sx * 12, -84]], 7, INK); else for (const sx of [-1, 1]) T.line(g, [[sx * 46, -94], [sx * 14, -98]], 6, INK);
  scareHat(g, 0, -86, 56, -0.08);
  g.restore();
}
export function scarecrowSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, angry = 0 } = o, step = Math.sin(t * 8);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  for (const k of [-1, 1]) { g.save(); g.translate(0, -100); g.rotate(step * k * 0.35); box(g, -14, 0, 28, 100, k < 0 ? SC.pantsD : SC.pants, 5); strawTuft(g, 10, 94, 1, 3); box(g, -14, 88, 40, 12, '#4a3a30', 4); g.restore(); }
  g.translate(0, -92); scareBody(g, 90, 120, t, 1); g.translate(0, -112);
  const arm = angry ? -1.1 : 0.4 + step * 0.3;
  g.save(); g.translate(10, -10); g.rotate(-Math.PI / 2 + arm); box(g, -13, 0, 26, 70, SC.shirt, 5); fill(g, -13, 0, 6, 70, SC.shirtD); strawTuft(g, 0, 74, 1, 4); g.restore();
  pumpkin(g, 8, -10, 46, { face: 'none', lit: 0, t, lw: 6 });
  // side face: one carved eye and half a grin toward the front
  const hole = '#ffd040'; glow(g, 34, -50, 50, '#ff9a30', 0.35);
  T.poly(g, [[46, -46], [34, -66], [22, -46]]); T.ink(g, hole, 4); fill(g, 30, -56, 6, 5, '#fff4c0');
  T.poly(g, [[16, -30], [54, -32], [48, -20], [22, -18]]); T.ink(g, hole, 4); fill(g, 30, -30, 8, 6, C.pump);
  T.line(g, [[18, -80], [50, angry ? -66 : -74]], 6, INK);
  scareHat(g, 4, -76, 50, 0.08);
  g.restore();
}

// ---------- foe: candy bat (91-95). Plush fur tufts, ribbed wings, orange belly, two tiny fangs; in the lantern beam it falls asleep upside down ----------
const BT = { fur: '#6a4a8a', furD: '#4a3266', furL: '#8a6aaa', wing: '#5a3a78', wingL: '#7a5a9a', belly: '#ffb46a', ear: '#ff9ab8' };
function batWing(g, sx, flap, s = 1) {
  g.save(); g.scale(sx, 1); g.rotate(-flap);
  const pts = [[20, -20], [70, -54], [118, -44], [128, -10], [104, 4], [92, -8], [74, 8], [58, -4], [40, 10], [20, 6]];
  T.poly(g, pts); T.ink(g, BT.wing, 5);
  for (const [a, b] of [[70, -54], [104, 4], [74, 8], [40, 10]]) T.line(g, [[22, -10], [a, b]], 3, BT.furD);
  fill(g, 60, -44, 40, 6, BT.wingL); fill(g, 112, -40, 10, 10, BT.furL);
  g.restore();
}
function batHead(g, sleep, angry, side) {
  for (const sx of side ? [1] : [-1, 1]) { T.poly(g, [[sx * 14 + (side ? 10 : 0), -46], [sx * 34 + (side ? 6 : 0), -88], [sx * 44 + (side ? 6 : 0), -42]]); T.ink(g, BT.fur, 5); T.poly(g, [[sx * 22 + (side ? 10 : 0), -46], [sx * 32 + (side ? 6 : 0), -74], [sx * 38 + (side ? 6 : 0), -46]]); T.ink(g, BT.ear, 0); }
}
export function batFront(g, o) {
  const { x, y, s = 1, t = 0, sleep = 0 } = o, flap = Math.sin(t * 12) * 0.4, hov = Math.sin(t * 4) * 8;
  g.save(); g.translate(x, y + (sleep ? 0 : hov)); g.scale(s, sleep ? -s : s);
  if (sleep) { g.save(); g.scale(1, -1); T.line(g, [[-10, 60], [-10, 90]], 5, INK); T.line(g, [[10, 60], [10, 90]], 5, INK); box(g, -60, 86, 120, 14, C.woodD, 4); g.restore(); }
  if (!sleep) { batWing(g, -1, flap); batWing(g, 1, flap); } else for (const sx of [-1, 1]) { T.poly(g, [[sx * 30, -40], [sx * 54, -10], [sx * 46, 40], [sx * 30, 46]]); T.ink(g, BT.wing, 5); for (const b of [-10, 14]) T.line(g, [[sx * 34, b], [sx * 50, b + 6]], 3, BT.furD); }
  batHead(g);
  const bp = bevPts(-44, -54, 88, 102, 24);
  shaded(g, bp, BT.fur, [[-44, -54, 88, 12, BT.furL], [-44, -54, 12, 102, BT.furD]], 6);
  g.save(); T.poly(g, bp); g.clip(); speckle(g, -44, -54, 88, 102, [BT.furD, BT.furL], 3, 26, 7);
  bev(g, -24, 4, 48, 40, 12, BT.belly, 0); for (const b of [14, 26]) fill(g, -16, b, 32, 4, '#e88a40'); g.restore(); T.poly(g, bp); T.ink(g, null, 6);
  // fur tuft on the head
  for (const a of [-10, 0, 10]) T.poly(g, [[a - 5, -52], [a, -66], [a + 5, -52]]), T.ink(g, BT.fur, 3);
  if (sleep) { g.save(); g.scale(1, -1); eyes(g, 0, 20, 12, 18, { sleep: 1 }); T.ttext(g, 'z', 50, -40 + Math.sin(t * 2) * 5, { size: 30, fill: '#d8d0ff', stroke: 5 }); g.restore(); }
  else eyes(g, 0, -24, 12, 18, { look: 0 });
  if (!sleep) { fill(g, -34, -12, 12, 6, 'rgba(255,120,160,.6)'); fill(g, 22, -12, 12, 6, 'rgba(255,120,160,.6)'); T.line(g, [[-10, -4], [0, 2], [10, -4]], 4, INK); for (const sx of [-1, 1]) { T.poly(g, [[sx * 6, -2], [sx * 9, 8], [sx * 2, 0]]); T.ink(g, '#ffffff', 2); } }
  g.restore();
}
export function batSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, dive = 0 } = o, flap = Math.sin(t * 12) * 0.45, hov = Math.sin(t * 4) * 8;
  g.save(); g.translate(x, y + hov); g.scale(s * facing, s); g.rotate(dive ? 0.5 : 0);
  g.save(); g.translate(-12, -10); batWing(g, -0.6, flap); g.restore();
  batHead(g, 0, 0, 1);
  const sp = bevPts(-38, -54, 82, 98, 24);
  shaded(g, sp, BT.fur, [[-38, -54, 82, 12, BT.furL], [-38, -54, 14, 98, BT.furD]], 6);
  g.save(); T.poly(g, sp); g.clip(); speckle(g, -38, -54, 82, 98, [BT.furD, BT.furL], 8, 24, 7); bev(g, 4, 2, 36, 38, 10, BT.belly, 0); fill(g, 8, 14, 30, 4, '#e88a40'); g.restore(); T.poly(g, sp); T.ink(g, null, 6);
  box(g, 18, -38, 20, 20, '#ffffff', 4); fill(g, 28, -34, 9, 12, INK); fill(g, 29, -33, 4, 4, '#ffffff');
  T.line(g, [[14, -46], [40, dive ? -38 : -48]], 5, INK);
  fill(g, 26, -12, 12, 6, 'rgba(255,120,160,.6)'); T.line(g, [[32, -2], [44, -4]], 4, INK); T.poly(g, [[38, -3], [42, 8], [44, -3]]); T.ink(g, '#ffffff', 2);
  g.save(); g.translate(10, -14); batWing(g, 1, flap); g.restore();
  g.restore();
}

// ---------- foe: thread spider (91, 94). Fuzzy round body with orange stripes, four eyes, sneakers on the front feet; goes up and down a thread ----------
const SP = { body: '#3a2e52', bodyL: '#5a4a78', bodyD: '#241c38', stripe: '#ff9a3a', leg: '#2e2442' };
function spiderLegs(g, t, side) {
  const wig = Math.sin(t * 10) * 0.15;
  for (let i = 0; i < 4; i++) for (const sx of side ? [1, -1] : [-1, 1]) {
    const a = (i - 1.5) * 0.35 + wig * (i % 2 ? 1 : -1), x0 = sx * 34, y0 = -50 + i * 10, kx = x0 + sx * (44 + i * 4), ky = y0 - 30 + i * 8, fx = kx + sx * 22, fy = ky + 52 + a * 30;
    T.line(g, [[x0, y0], [kx, ky], [fx, fy]], 11, INK); T.line(g, [[x0, y0], [kx, ky], [fx, fy]], 6, i % 2 ? SP.leg : SP.bodyL);
    if (i === 0) { box(g, fx - 10, fy - 4, 22, 12, '#ffffff', 3); fill(g, fx - 8, fy + 4, 18, 3, SP.stripe); }
  }
}
export function spiderFront(g, o) {
  const { x, y, s = 1, t = 0, drop = 0, len = 200 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  T.line(g, [[0, -len], [0, -96]], 3, 'rgba(230,230,255,.8)');
  spiderLegs(g, t, 0);
  const bp = bevPts(-46, -100, 92, 86, 26);
  shaded(g, bp, SP.body, [[-46, -100, 92, 12, SP.bodyL], [-46, -100, 12, 86, SP.bodyD]], 6);
  g.save(); T.poly(g, bp); g.clip(); for (const b of [-80, -60]) fill(g, -46, b, 92, 8, SP.stripe); speckle(g, -46, -100, 92, 86, [SP.bodyL, SP.bodyD], 4, 20, 6); g.restore(); T.poly(g, bp); T.ink(g, null, 6);
  for (const a of [-20, -6, 8, 22]) T.line(g, [[a, -100], [a + 2, -110]], 3, SP.bodyL);
  eyes(g, 0, -46, 11, 16, { look: drop ? 0 : 0.4 }); for (const sx of [-1, 1]) oct(g, sx * 32, -64, 5, '#ffffff', 3);
  if (drop) { T.poly(g, [[-12, -26], [12, -26], [0, -14]]); T.ink(g, '#ff7aa8', 3); } else T.line(g, [[-10, -24], [0, -20], [10, -24]], 4, INK);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 4, -22], [sx * 8, -12], [sx * 12, -22]]); T.ink(g, '#ffffff', 2); }
  g.restore();
}
export function spiderSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, len = 200 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  T.line(g, [[-6, -len], [-6, -96]], 3, 'rgba(230,230,255,.8)');
  spiderLegs(g, t, 1);
  const bp = bevPts(-50, -96, 70, 76, 22); shaded(g, bp, SP.body, [[-50, -96, 70, 12, SP.bodyL], [-50, -96, 12, 76, SP.bodyD]], 6);
  g.save(); T.poly(g, bp); g.clip(); for (const a of [-40, -24]) fill(g, a, -96, 8, 76, SP.stripe); g.restore(); T.poly(g, bp); T.ink(g, null, 6);
  const hp = bevPts(6, -76, 46, 50, 14); shaded(g, hp, SP.body, [[6, -76, 46, 10, SP.bodyL]], 6);
  box(g, 26, -66, 18, 18, '#ffffff', 4); fill(g, 34, -62, 9, 12, INK); fill(g, 35, -61, 4, 4, '#ffffff'); oct(g, 46, -40, 4, '#ffffff', 2);
  T.line(g, [[32, -38], [44, -34]], 4, INK); T.poly(g, [[42, -34], [46, -26], [48, -34]]); T.ink(g, '#ffffff', 2);
  g.restore();
}

// ---------- foe: dancing skeleton (93-95). Bow tie, top hat, light-blue eye glints; falls into a pile of bones when hit and puts itself back ----------
const SK = { bone: '#eee6d4', boneD: '#c8bca4', boneL: '#ffffff', tie: '#ff7ab8', hat: '#3a2e4a', band: C.pump };
function bone(g, x0, y0, x1, y1, w = 12) {
  T.line(g, [[x0, y0], [x1, y1]], w + 8, INK); T.line(g, [[x0, y0], [x1, y1]], w, SK.bone);
  for (const [a, b] of [[x0, y0], [x1, y1]]) { oct(g, a - w * 0.35, b, w * 0.55, SK.bone, 4); oct(g, a + w * 0.35, b, w * 0.55, SK.bone, 4); }
  T.line(g, [[x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2 - 2], [x0 + (x1 - x0) * 0.8, y0 + (y1 - y0) * 0.8 - 2]], 3, SK.boneL);
}
function skull(g, x, y, r, side = 0, t = 0) {
  const bp = bevPts(x - r, y - r * 1.1, r * 2, r * 1.7, r * 0.4);
  shaded(g, bp, SK.bone, [[x - r, y - r * 1.1, r * 2, r * 0.24, SK.boneL], [x - r, y + r * 0.4, r * 2, r * 0.2, SK.boneD]], 6);
  if (side) { box(g, x + r * 0.1, y - r * 0.5, r * 0.6, r * 0.6, '#3a2e52', 4); glow(g, x + r * 0.4, y - r * 0.2, r * 0.6, '#8ac8ff', 0.6); fill(g, x + r * 0.32, y - r * 0.28, r * 0.18, r * 0.18, '#c8ecff'); T.poly(g, [[x + r * 0.9, y + r * 0.04], [x + r * 0.7, y + r * 0.2], [x + r * 0.9, y + r * 0.24]]); T.ink(g, '#3a2e52', 3); }
  else for (const sx of [-1, 1]) { oct(g, x + sx * r * 0.42, y - r * 0.24, r * 0.32, '#3a2e52', 4); glow(g, x + sx * r * 0.42, y - r * 0.24, r * 0.5, '#8ac8ff', 0.6); fill(g, x + sx * r * 0.42 - r * 0.08, y - r * 0.32, r * 0.16, r * 0.16, '#c8ecff'); }
  if (!side) { T.poly(g, [[x - r * 0.1, y + r * 0.08], [x + r * 0.1, y + r * 0.08], [x, y + r * 0.24]]); T.ink(g, '#3a2e52', 3); }
  // jaw with square teeth, grinning
  const jx = side ? x - r * 0.1 : x - r * 0.62, jw = side ? r * 1.0 : r * 1.24;
  box(g, jx, y + r * 0.38, jw, r * 0.3, SK.bone, 4); for (let i = 1; i < 5; i++) T.line(g, [[jx + jw * i / 5, y + r * 0.38], [jx + jw * i / 5, y + r * 0.6]], 2.5, SK.boneD);
  fill(g, x - r * 0.7, y - r * 0.9, r * 0.4, r * 0.14, SK.boneL);
}
function topHat(g, x, y, w, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  box(g, -w * 0.7, -8, w * 1.4, 12, SK.hat, 5); box(g, -w * 0.42, -w * 0.9, w * 0.84, w * 0.86, SK.hat, 5); fill(g, -w * 0.42, -20, w * 0.84, 12, SK.band); fill(g, -w * 0.36, -w * 0.84, 8, w * 0.6, '#54466a');
  g.restore();
}
export function skeletonFront(g, o) {
  const { x, y, s = 1, t = 0, pile = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (pile) {
    for (const [a, b, c, d] of [[-60, -10, 10, -24], [-20, -6, 60, -18], [-40, -30, 30, -40], [0, -14, 70, -4], [-70, -26, -10, -50]]) bone(g, a, b, c, d, 10);
    skull(g, 10, -64, 28, 0, t); topHat(g, -48, -10, 30, -0.6);
    for (let i = 0; i < 3; i++) T.star4(g, -40 + i * 40, -110 - (i % 2) * 14, 10, '#fff4c0', t * 3 + i);
    g.restore(); return;
  }
  const d = Math.sin(t * 6), hip = d * 10;
  bone(g, -14 + hip, -84, -26 + hip - d * 10, -44); bone(g, -26 + hip - d * 10, -44, -24 + hip, -6);
  bone(g, 14 + hip, -84, 26 + hip + d * 10, -44); bone(g, 26 + hip + d * 10, -44, 24 + hip, -6);
  for (const sx of [-1, 1]) box(g, sx * 24 + hip - 16, -12, 32, 12, SK.boneD, 4);
  bev(g, -24 + hip, -96, 48, 16, 6, SK.bone, 5);
  bone(g, hip * 0.6, -96, 0, -160, 10);
  for (let i = 0; i < 3; i++) { const yy = -150 + i * 16, w = 44 - i * 6; T.line(g, [[-w, yy + 6], [0, yy], [w, yy + 6]], 14, INK); T.line(g, [[-w, yy + 6], [0, yy], [w, yy + 6]], 8, SK.bone); }
  for (const sx of [-1, 1]) { const up = sx * d > 0; bone(g, sx * 40, -160, sx * 70, up ? -200 : -120); bone(g, sx * 70, up ? -200 : -120, sx * (up ? 84 : 92), up ? -246 : -90); for (const k of [-1, 0, 1]) T.line(g, [[sx * (up ? 84 : 92), up ? -246 : -90], [sx * (up ? 84 : 92) + k * 7, (up ? -260 : -76)]], 5, SK.bone); }
  T.poly(g, [[-26, -168], [0, -158], [26, -168], [26, -148], [0, -158], [-26, -148]]); T.ink(g, SK.tie, 4); oct(g, 0, -158, 7, '#ff4a9a', 3);
  skull(g, d * 6, -192, 34, 0, t);
  topHat(g, d * 6 + 4, -228, 46, d * 0.15);
  for (const [a, b] of [[-110, -140], [110, -170]]) { g.save(); g.globalAlpha = 0.8; T.ttext(g, '♪', a + d * 8, b, { size: 36, fill: '#ffe07a', stroke: 6 }); g.restore(); }
  g.restore();
}
export function skeletonSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  const d = Math.sin(t * 6);
  for (const k of [-1, 1]) { bone(g, 0, -84, 10 * k * d + 6, -44); bone(g, 10 * k * d + 6, -44, k * d * 4, -6); box(g, k * d * 4 - 10, -12, 36, 12, SK.boneD, 4); }
  bev(g, -18, -96, 36, 16, 6, SK.bone, 5);
  bone(g, -4, -96, 0, -160, 10);
  for (let i = 0; i < 3; i++) { const yy = -150 + i * 16; T.line(g, [[-4, yy], [26, yy + 8]], 14, INK); T.line(g, [[-4, yy], [26, yy + 8]], 8, SK.bone); }
  bone(g, 0, -160, 30, -120 - d * 40); bone(g, 30, -120 - d * 40, 60, -150 - d * 60);
  T.poly(g, [[14, -170], [30, -162], [14, -152]]); T.ink(g, SK.tie, 4);
  skull(g, 6, -192, 32, 1, t);
  topHat(g, 4, -226, 44, -0.1);
  g.restore();
}

// ---------- boss: the Pumpkin King (95). A giant pumpkin body with vine arms, a leaf cape and a carved crown with a blue candle on top.
// He hides in the dark; the lantern beam shows him. The ghost-Sava blows out his candle: then he is dizzy and can be hit.
const PK = { vine: '#4a7a3a', vineD: '#2e5a28', vineL: '#6a9a4a', leaf: '#3e6a30', leafL: '#5a8a42', crown: '#ffc040', crownD: '#d08a20', gem: '#7ab8ff' };
function vineArm(g, x0, y0, x1, y1, t, ph = 0) {
  const mx = (x0 + x1) / 2 + Math.sin(t * 3 + ph) * 20, my = (y0 + y1) / 2 - 40;
  T.line(g, [[x0, y0], [mx, my], [x1, y1]], 28, INK); T.line(g, [[x0, y0], [mx, my], [x1, y1]], 18, PK.vine); T.line(g, [[x0, y0 - 4], [mx, my - 4]], 5, PK.vineL);
  for (const k of [0.3, 0.6]) { const lx = x0 + (mx - x0) * k * 2 * (k < 0.5 ? 1 : 0.5), ly = y0 + (my - y0) * k * 2 * (k < 0.5 ? 1 : 0.5); T.poly(g, [[lx, ly], [lx + 22, ly - 26], [lx + 34, ly - 4]]); T.ink(g, PK.leafL, 4); }
  for (const a of [-0.6, 0, 0.6]) T.line(g, [[x1, y1], [x1 + Math.cos(a - 1.57) * 30, y1 + Math.sin(a - 1.57) * 30 + 40]], 10, PK.vineD);
  T.line(g, [[mx, my], [mx - 20, my - 30], [mx - 8, my - 40], [mx, my - 30]], 4, PK.vineD);
}
export function kingCrown(g, x, y, w, candle = 1, t = 0) {
  T.poly(g, [[x - w / 2, y], [x - w / 2, y - w * 0.4], [x - w * 0.3, y - w * 0.22], [x - w * 0.12, y - w * 0.5], [x + w * 0.06, y - w * 0.24], [x + w * 0.24, y - w * 0.52], [x + w * 0.36, y - w * 0.22], [x + w / 2, y - w * 0.42], [x + w / 2, y]]); T.ink(g, PK.crown, 6);
  fill(g, x - w / 2 + 4, y - 18, w - 8, 12, PK.crownD); fill(g, x - w * 0.44, y - w * 0.34, 8, w * 0.2, '#ffe080');
  for (const a of [-0.3, 0, 0.3]) { oct(g, x + a * w, y - 12, 9, PK.gem, 3); fill(g, x + a * w - 4, y - 17, 4, 4, '#ffffff'); }
  // the candle on top: blue flame = the weak spot
  box(g, x - 14, y - w * 0.5 - 60, 28, 64, '#eef0ff', 5); fill(g, x - 10, y - w * 0.5 - 56, 6, 58, '#c8d0f0');
  if (candle) { const f = 1 + Math.sin(t * 13) * 0.1; glow(g, x, y - w * 0.5 - 90, 70, '#8ac8ff', 0.7); T.poly(g, [[x, y - w * 0.5 - 124 * f], [x + 16, y - w * 0.5 - 76], [x, y - w * 0.5 - 62], [x - 16, y - w * 0.5 - 76]]); T.ink(g, '#8ad0ff', 4); T.poly(g, [[x, y - w * 0.5 - 100 * f], [x + 7, y - w * 0.5 - 76], [x, y - w * 0.5 - 68], [x - 7, y - w * 0.5 - 76]]); T.ink(g, '#ffffff', 0); }
  else for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = 0.6 - i * 0.15; fill(g, x - 8 + Math.sin(t * 3 + i) * 10, y - w * 0.5 - 80 - i * 26, 16, 16, '#9a98b0'); g.restore(); }
}
export function kingFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'idle', candle = 1, hp = 3 } = o, dizzy = !candle;
  g.save(); g.translate(x, y); g.scale(s, s);
  // leaf cape behind
  for (let i = 0; i < 7; i++) { const a = -150 + i * 50; T.poly(g, [[a, -330], [a + 50, -330], [a + 40, -20 - (i % 2) * 20], [a + 25, 0], [a + 10, -20]]); T.ink(g, i % 2 ? PK.leaf : PK.leafL, 5); T.line(g, [[a + 25, -320], [a + 25, -20]], 3, PK.vineD); }
  // stubby root feet
  for (const sx of [-1, 1]) { box(g, sx * 70 - 30, -40, 60, 40, PK.vineD, 6); for (const k of [-1, 0, 1]) T.line(g, [[sx * 70 + k * 18, -4], [sx * 70 + k * 24, 6]], 8, PK.vineD); }
  const throwA = pose === 'throw' ? -1 : 0, wv = Math.sin(t * 2.5) * 10;
  vineArm(g, -150, -200, -260 - throwA * 20, -120 + throwA * 180 + wv, t);
  vineArm(g, 150, -200, 260, -120 + (pose === 'throw' ? -200 : wv), t, 1);
  if (pose === 'throw') pumpkin(g, 270, -300, 34, { face: 'grin', lw: 5, t });
  pumpkin(g, 0, -20, 170, { face: 'none', lw: 7, t });
  // face: deep carved eyes with glowing irises, carved brows, a wide toothy grin; dizzy = spiral eyes, wobbly mouth
  const fy = -170;
  if (dizzy) { for (const sx of [-1, 1]) { oct(g, sx * 70, fy, 40, '#5a2a1a', 6); T.line(g, [[sx * 70 - 22, fy], [sx * 70, fy - 20], [sx * 70 + 20, fy], [sx * 70, fy + 16], [sx * 70 - 10, fy]], 6, '#ffd040'); } for (let i = 0; i < 4; i++) T.star4(g, Math.cos(t * 4 + i * 1.57) * 150, -440 + Math.sin(t * 4 + i * 1.57) * 26, 16, '#fff4a0'); }
  else { glow(g, 0, fy, 220, '#ff9a30', 0.35); for (const sx of [-1, 1]) { T.poly(g, [[sx * 120, fy + 30], [sx * 70, fy - 50], [sx * 20, fy + 30]]); T.ink(g, '#ffd040', 6); fill(g, sx * 70 - 14, fy - 8, 28, 28, '#ff7a20'); fill(g, sx * 70 - 8, fy - 4, 10, 10, '#fff4c0'); T.line(g, [[sx * 136, fy - 70], [sx * 30, fy - 46]], 14, C.pumpDD); } }
  const my = -90, mt = dizzy ? 0.6 : 1;
  T.poly(g, [[-130, my - 10], [-80, my + 20 * mt], [-50, my], [-20, my + 26 * mt], [20, my + 26 * mt], [50, my], [80, my + 20 * mt], [130, my - 10], [90, my + 60 * mt], [-90, my + 60 * mt]]); T.ink(g, dizzy ? '#5a2a1a' : '#ffd040', 6);
  if (!dizzy) for (const a of [-60, 0, 60]) box(g, a - 12, my + 2, 24, 20, C.pump, 4);
  kingCrown(g, 0, -262, 200, candle, t);
  if (o.hearts !== false) for (let i = 0; i < 3; i++) heartIcon(g, -60 + i * 60, 60, 22, i < hp);
  g.restore();
}
export function kingSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, candle = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  for (let i = 0; i < 4; i++) { const a = -200 + i * 40; T.poly(g, [[a, -330], [a + 50, -330], [a + 30, -20], [a + 10, 0]]); T.ink(g, i % 2 ? PK.leaf : PK.leafL, 5); }
  for (const k of [-1, 1]) box(g, k * 40 - 30, -40, 70, 40, PK.vineD, 6);
  vineArm(g, -60, -200, -200, -110, t);
  pumpkin(g, 0, -20, 150, { face: 'none', lw: 7, t });
  glow(g, 100, -170, 120, '#ff9a30', 0.35);
  T.poly(g, [[140, -150], [110, -220], [60, -150]]); T.ink(g, '#ffd040', 6); fill(g, 94, -186, 22, 22, '#ff7a20'); T.line(g, [[50, -230], [150, -214]], 14, C.pumpDD);
  T.poly(g, [[40, -90], [150, -100], [130, -40], [50, -30]]); T.ink(g, '#ffd040', 6); box(g, 80, -92, 22, 18, C.pump, 4);
  vineArm(g, 90, -60, 240, -20 + Math.sin(t * 2.5) * 10, t, 1);
  kingCrown(g, 10, -238, 170, candle, t);
  g.restore();
}
// a little rolling pumpkin the king throws; a sprout that warns where a vine whip comes out of the floor
export function rollPumpkin(g, x, y, t = 0, s = 1) { g.save(); g.translate(x, y - 30 * s); g.rotate(t * 6); g.translate(0, 30 * s); pumpkin(g, 0, 0, 30 * s, { face: 'grin', lw: 5, t }); g.restore(); }
export function vineWarn(g, x, y, k = 0.5, t = 0) {
  for (let i = 0; i < 3; i++) fill(g, x - 50 + i * 40 + Math.sin(t * 20 + i) * 3, y - 8, 20, 8, '#5a3e4e');
  T.line(g, [[x, y], [x + 6, y - 20 - k * 30]], 8, PK.vine); T.poly(g, [[x + 6, y - 20 - k * 30], [x + 26, y - 40 - k * 30], [x + 20, y - 16 - k * 30]]); T.ink(g, PK.leafL, 3);
}
export function vineWhip(g, x, y, h = 300, t = 0) {
  const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push([x + Math.sin(k * 5 + t * 8) * 20 * k, y - h * k]); }
  T.line(g, pts, 36, INK); T.line(g, pts, 26, PK.vine); T.line(g, pts.map(([a, b]) => [a - 6, b]), 6, PK.vineL);
  for (let i = 2; i < 10; i += 3) T.poly(g, [[pts[i][0] + 12, pts[i][1]], [pts[i][0] + 40, pts[i][1] - 20], [pts[i][0] + 30, pts[i][1] + 6]]), T.ink(g, PK.leafL, 4);
}
