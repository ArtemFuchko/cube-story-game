// World 1 (levels 1-5) v2 backgrounds: three parallax layers per level (sky, far, near) in the late-world style,
// plus the small ambient things each level gets (chickens, crabs, bats, lava sparks, torches).
// Every layer is 1920x1080 (the game screen x2), ground line GY = 864 (game row 9), and tiles seamlessly in x.
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';
import * as M from '/engine/mobs.js';
import * as R2 from '/engine/royal2.js';
import * as I from '/engine/island.js';
import * as CL from '/engine/cavelevel.js';
import * as CV from '/engine/cave.js';
import * as NL from '/engine/netherlevel.js';
import * as KL from '/engine/castlelevel.js';

export const W = 1920, GY = 864, INK = '#1c1420';
const box = (g, x, y, w, h, c, lw = 5) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, c, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
const oct = (g, x, y, r, c, lw = 0) => { const k = 0.41; T.poly(g, [[x - r * k, y - r], [x + r * k, y - r], [x + r, y - r * k], [x + r, y + r * k], [x + r * k, y + r], [x - r * k, y + r], [x - r, y + r * k], [x - r, y - r * k]]); T.ink(g, c, lw); };
// draw fn at x and at its wrapped copies, so a layer tiles without a seam
const wrap = (g, fn) => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); fn(); g.restore(); } };
// periodic ridge (period W): sum of whole-number sine waves, so the left and right edges meet
const ridge = (x, base, amp, k, ph) => base - amp * (0.55 + 0.3 * Math.sin(x / W * Math.PI * 2 * k + ph) + 0.15 * Math.sin(x / W * Math.PI * 2 * (k * 2 + 1) + ph * 1.7));
const ridgeFill = (g, base, amp, k, ph, col, step = 32) => { g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= W; x += step) g.lineTo(x, ridge(x, base, amp, k, ph)); g.lineTo(W, 1080); g.closePath(); g.fillStyle = col; g.fill(); };
// blocky ridge: the same wave, but stepped every `step` px (our square style)
const stepRidge = (g, base, amp, k, ph, col, step = 48) => { g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x < W; x += step) { const y = Math.round(ridge(x + step / 2, base, amp, k, ph) / 12) * 12; g.lineTo(x, y); g.lineTo(x + step, y); } g.lineTo(W, 1080); g.closePath(); g.fillStyle = col; g.fill(); };

// ---------- the «washed out» look: the whole layer drawn off-screen, then put back desaturated and softened ----------
const POOL = [];
export function filtered(g, filter, fn) {
  const cw = g.canvas.width, ch = g.canvas.height, depth = filtered.depth = (filtered.depth || 0) + 1;
  let c = POOL[depth]; if (!c || c.width !== cw || c.height !== ch) { c = POOL[depth] = document.createElement('canvas'); c.width = cw; c.height = ch; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch); x.setTransform(g.getTransform());
  try { fn(x); } finally { filtered.depth--; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = filter; g.drawImage(c, 0, 0); g.restore();
}
// per level: how much colour and contrast the backdrop keeps (platforms, foes and heroes keep all of theirs)
export const DIM = {
  1: 'saturate(.55) contrast(.8) brightness(1.04)',
  2: 'saturate(.55) contrast(.8) brightness(1.04)',
  3: 'saturate(.6) contrast(.85) brightness(1.1)',
  4: 'saturate(.55) contrast(.82) brightness(1.06)',
  5: 'saturate(.6) contrast(.85) brightness(1.12)',
};

// =====================================================================================================
// LEVEL 1 · Зомбі-село: sunset sky, far hills with a windmill, near huts with a fence and pumpkins
// =====================================================================================================
export function village1Sky(g, t = 0.4) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#3a2a6a', '#7a4a8a', '#d8707a', '#f8a868', '#ffe0a0']); g.fillRect(0, 0, W, 1080);
  glow(g, 1340, 470, 520, '#ffb070', 0.6); oct(g, 1340, 470, 110, '#ffd890'); oct(g, 1340, 470, 84, '#fff0c0');
  for (let k = 0; k < 4; k++) fill(g, 1340 - 150 + k * 16, 470 + 20 + k * 22, 300 - k * 32, 8, 'rgba(216,112,122,.6)');
  wrap(g, () => { for (const [x, y, w, s] of [[260, 260, 300, 2], [820, 180, 240, 5], [1640, 300, 280, 7], [1000, 420, 200, 3]]) T.cumulus(g, x, y, w, s, '#f4b0a0', 0.7); });
  // far crows: little V shapes high in the sky
  const r = rnd(9); for (let i = 0; i < 6; i++) { const x = 200 + r() * 1500, y = 140 + r() * 200; T.line(g, [[x - 18, y - 8], [x, y], [x + 18, y - 8]], 5, 'rgba(58,32,70,.6)'); }
}
// stone windmill with a wooden cap and four lattice sails
export function windmill(g, x, gy, s = 1, t = 0.4) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  T.poly(g, [[-64, 0], [-44, -250], [44, -250], [64, 0]]); T.ink(g, '#d8c8b0', 6);
  T.poly(g, [[-64, 0], [-44, -250], [-22, -250], [-36, 0]]); T.ink(g, '#b8a68c', 0);
  for (let k = 1; k < 6; k++) fill(g, -60 + k * 3, -k * 42, 118 - k * 7, 5, '#a8967c');
  box(g, -18, -62, 36, 62, '#6a4224', 5); box(g, -12, -180, 24, 30, '#3a2a30', 4);
  T.poly(g, [[-60, -250], [60, -250], [40, -306], [-40, -306]]); T.ink(g, '#9a4a2a', 6); fill(g, -38, -300, 76, 10, '#c0643a');
  const a = 0.35 + t * 0.6;
  for (let k = 0; k < 4; k++) {
    g.save(); g.translate(0, -272); g.rotate(a + k * Math.PI / 2);
    box(g, -6, -230, 12, 230, '#8a5a2c', 4);
    box(g, 6, -220, 46, 170, '#efe4cc', 4); for (let j = 1; j < 5; j++) fill(g, 6, -220 + j * 34, 46, 4, '#a89470'); fill(g, 28, -220, 4, 170, '#a89470');
    g.restore();
  }
  box(g, -12, -284, 24, 24, '#5a3a20', 4);
  g.restore();
}
export function village1Far(g, t = 0.4) {
  stepRidge(g, 740, 140, 2, 0.4, '#9ab89a');
  // fields: stripes of crops on the far slope
  g.save(); g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= W; x += 32) g.lineTo(x, ridge(x, 740, 140, 2, 0.4) + 24); g.lineTo(W, 1080); g.closePath(); g.clip();
  for (let y = 560; y < 1080; y += 46) fill(g, 0, y, W, 20, 'rgba(200,190,110,.28)');
  g.restore();
  wrap(g, () => {
    windmill(g, 560, ridge(560, 740, 140, 2, 0.4) + 24, 0.55, t);
    for (const x of [200, 240, 980, 1020, 1520, 1560, 1600]) { const y = ridge(x, 740, 140, 2, 0.4) + 16; box(g, x - 4, y - 22, 8, 22, '#7a6a54', 2); box(g, x - 16, y - 50, 32, 30, '#7aa07a', 2); }
    // a far farmhouse
    const fx = 1760, fy = ridge(fx, 740, 140, 2, 0.4) + 20; box(g, fx - 30, fy - 36, 60, 36, '#c8b494', 3); T.poly(g, [[fx - 38, fy - 36], [fx, fy - 64], [fx + 38, fy - 36]]); T.ink(g, '#9a5a3a', 3); box(g, fx - 6, fy - 18, 12, 18, '#5a3a24', 2);
  });
  stepRidge(g, 820, 90, 3, 1.9, '#86aa86');
}
// little blocky pumpkin (no face: Halloween lives in world 19)
export function pumpkin(g, x, gy, s = 1) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  box(g, -40, -54, 80, 54, '#e8862a', 5); fill(g, -36, -50, 72, 10, '#ffb05a'); for (const px of [-16, 12]) fill(g, px, -48, 6, 46, '#c0601a'); fill(g, -36, -50, 12, 46, '#c8681e');
  box(g, -6, -74, 12, 22, '#5a6a2a', 4); box(g, 6, -70, 24, 12, '#5aa04a', 3);
  g.restore();
}
function fence(g, x0, x1, gy) {
  for (const y of [gy - 56, gy - 30]) box(g, x0, y, x1 - x0, 12, '#b07a44', 4);
  for (let x = x0; x <= x1 - 20; x += 46) { box(g, x, gy - 78, 20, 78, '#c48a50', 4); fill(g, x + 3, gy - 74, 5, 70, '#dca46a'); }
}
function haystack(g, x, gy, s = 1) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  for (const [a, y, w] of [[0, -50, 150], [10, -96, 120], [24, -132, 86]]) { box(g, -75 + a, y, w, 50, '#e8c860', 5); fill(g, -71 + a, y + 4, w - 8, 8, '#fff0a0'); for (let k = 12; k < w - 10; k += 26) fill(g, -75 + a + k, y + 18, 4, 26, '#c8a040'); }
  g.restore();
}
export function village1Near(g, t = 0.4) {
  stepRidge(g, GY - 20, 50, 3, 1.1, '#6fa868');
  fill(g, 0, GY - 2, W, 1080 - GY + 2, '#5f9458');
  wrap(g, () => {
    const S = 40;
    R2.villageHouse(g, 300, GY - 6, S, { w: 5, rows: 3, roof: 'brick', wall: 'plank' });
    T.ghibliTree(g, 610, GY, 0.7, t, 3);
    R2.villageHouse(g, 980, GY - 4, S, { w: 4, rows: 3, roof: 'roofB', wall: 'cobble', chimney: false });
    haystack(g, 1230, GY, 0.8);
    R2.villageHouse(g, 1560, GY - 6, S, { w: 5, rows: 3, roof: 'dark', wall: 'plank' });
    fence(g, 120, 520, GY + 8); fence(g, 1340, 1780, GY + 8);
    for (const [x, s] of [[180, 0.7], [250, 0.55], [430, 0.8], [1390, 0.6], [1470, 0.8], [1700, 0.65]]) pumpkin(g, x, GY + 18, s);
  });
}
// a background chicken for level 1 (no walk cycle in the rig: a hop frame tilts it forward and lifts it)
export function bgChicken(g, x, gy, s = 0.24, facing = 1, hop = 0) {
  g.save(); g.translate(x, gy - hop * 18); g.rotate(hop * 0.12 * facing); M.chicken(g, { x: 0, y: 0, s, facing }); g.restore();
}

// =====================================================================================================
// LEVEL 2 · Острів: sky with gulls, the sea with a far ship, near palms on the sand
// =====================================================================================================
export function island2Sky(g, t = 0.4) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#4aa4ea', '#8ccaf4', '#d4eefa', '#f4f8f0']); g.fillRect(0, 0, W, 1080);
  T.sunGlow(g, 1520, 200, 380, '#fff4c0', 0.9);
  wrap(g, () => { for (const [x, y, w, s] of [[300, 220, 320, 2], [980, 150, 250, 5], [1500, 330, 220, 6], [1820, 180, 180, 4]]) T.cumulus(g, x, y, w, s); });
  wrap(g, () => { for (const [x, y, s, ph] of [[420, 360, 0.18, 0.2], [520, 320, 0.14, 1.4], [1180, 280, 0.2, 2.2], [1260, 340, 0.13, 3.1], [1700, 420, 0.16, 0.9]]) I.gull(g, { x, y, s, t: t + ph, facing: ph > 1.5 ? -1 : 1 }); });
}
// far sailing ship: dark hull, two masts with square sails, a red pennant
export function ship(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  T.poly(g, [[-170, -40], [170, -40], [130, 20], [-140, 20]]); T.ink(g, '#5a3a24', 6); fill(g, -160, -30, 320, 10, '#c8a04a'); for (let k = -110; k < 120; k += 50) box(g, k, -16, 16, 14, '#2a1e1e', 3);
  for (const [mx, h] of [[-60, 240], [70, 200]]) {
    box(g, mx - 6, -40 - h, 12, h, '#6a4224', 4);
    box(g, mx - 70, -40 - h + 24, 140, 70, '#f2ead6', 4); box(g, mx - 60, -40 - h + 104, 120, 64, '#f2ead6', 4);
    fill(g, mx - 66, -40 - h + 30, 18, 60, '#d6cbb0'); fill(g, mx - 56, -40 - h + 110, 16, 54, '#d6cbb0');
  }
  T.poly(g, [[-54, -296], [10, -284], [-54, -270]]); T.ink(g, '#d8403a', 3);
  g.restore();
}
export function island2Far(g, t = 0.4) {
  const HZ = 640;
  g.fillStyle = linGrad(g, 0, HZ, 0, 1080, ['#3a9ac8', '#2a78b0', '#1e5c92']); g.fillRect(0, HZ, W, 1080 - HZ);
  wrap(g, () => { I.farIsland(g, 300, HZ + 4, 300, 70, '#5a9a86'); I.farIsland(g, 1640, HZ + 4, 380, 100, '#4f8e7a'); ship(g, 960, HZ + 30, 0.42); });
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 4;
  for (let i = 0; i < 26; i++) { const y = HZ + 30 + (i % 7) * 34, x = (i * 271) % W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y - 6); g.lineTo(x + 60, y); g.stroke(); }
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) fill(g, 1400 + (i * 53) % 260, HZ + 12 + (i * 29) % 150, 26, 4, 'rgba(255,240,190,.35)'); g.restore();
}
export function island2Near(g, t = 0.4) {
  // wet sand edge, then dry sand: it fills under the ground so a gap never shows the sea through the beach
  fill(g, 0, GY - 30, W, 1080 - GY + 30, '#e8cc88'); fill(g, 0, GY - 30, W, 10, '#f8e4b0');
  const r = rnd(4); for (let i = 0; i < 40; i++) fill(g, r() * W, GY - 14 + r() * 200, 16, 10, '#d4b06a');
  wrap(g, () => {
    for (const [x, s, seed] of [[220, 0.66, 1], [700, 0.74, 2], [1180, 0.62, 3], [1640, 0.7, 4]]) I.palm(g, x, GY - 20, s, seed, t);
    for (const [x, w] of [[440, 90], [960, 70], [1420, 110]]) { box(g, x - w / 2, GY - 66, w, 46, '#8a8f9c', 5); fill(g, x - w / 2 + 4, GY - 62, w - 8, 10, '#b4b9c4'); box(g, x - w / 2 + 10, GY - 92, w * 0.5, 30, '#4faa6a', 4); }
    for (const [x, c] of [[560, '#ff9ab0'], [1020, '#fff0d0'], [1520, '#ffc080']]) { T.poly(g, [[x - 14, GY - 24], [x, GY - 44], [x + 14, GY - 24]]); T.ink(g, c, 3); }
  });
}
// small harmless beach crab (sand-orange, half the size of the red enemy crab so kids do not mix them up)
export function beachCrab(g, x, gy, s = 0.32, facing = 1, t = 0, dig = 0) {
  filtered(g, 'hue-rotate(22deg) saturate(.75) brightness(1.12)', c => {
    c.save(); if (dig) { c.beginPath(); c.rect(x - 200, gy - 400, 400, 400); c.clip(); }
    I.crab(c, { x, y: gy + dig * 70 * s / 0.32, s, t, facing, pinch: 0 }); c.restore();
  });
  if (dig) for (let k = 0; k < 5; k++) fill(g, x - 40 + k * 18, gy - 6 - (k % 2) * 10 * dig, 12, 10, '#e2bc6a');
}

// =====================================================================================================
// LEVEL 3 · Печера: far wall with stalactites, glowing crystals in the middle, mine supports up close
// =====================================================================================================
export function cave3Far(g, t = 0.4) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#141c26', '#1c2832', '#22343a']); g.fillRect(0, 0, W, 1080);
  CL.rockBand(g, [[-10, 70], [W + 10, 70], [W + 10, 1090], [-10, 1090]], '#2e3844', 41);
  wrap(g, () => {
    for (const [x, y, k] of [[200, 420, 'gold'], [760, 360, 'diamond'], [1120, 480, 'gold'], [1560, 400, 'diamond']]) CV.oreBlock(g, x, y, 56, k, t);
    // a back ceiling with long stalactites, the far wall's own
    for (let i = 0; i < 14; i++) { const x = 40 + i * 138, h = 120 + ((i * 53) % 7) * 26; CL.stalactite(g, x, 60, 54 + (i % 3) * 10, h, '#3a4452'); }
    for (const [x, h] of [[320, 120], [980, 90], [1440, 140]]) CL.stalagmite(g, x, 900, 70, h, '#36404c');
  });
  CL.rockBand(g, [[-10, -10], [W + 10, -10], [W + 10, 80], [-10, 80]], '#1e2630', 43);
  // a far underground stream with a faint shimmer
  fill(g, 0, 920, W, 160, '#1a3a44'); for (let i = 0; i < 20; i++) fill(g, (i * 211) % W, 940 + (i % 5) * 24, 60, 4, 'rgba(120,220,230,.25)');
}
// a cluster of glowing crystals on a rock ledge; col = [face, light, dark]
export function crystals(g, x, gy, s = 1, col = ['#5ae0ff', '#c8f8ff', '#2a90c0']) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  glow(g, 0, -90, 210, col[0], 0.45);
  for (const [dx, w, h, lean] of [[-58, 40, 110, -0.25], [-16, 56, 190, 0], [36, 46, 140, 0.2], [74, 30, 80, 0.4]]) {
    g.save(); g.translate(dx, 0); g.rotate(lean);
    T.poly(g, [[-w / 2, 0], [-w / 2, -h], [0, -h - w * 0.7], [w / 2, -h], [w / 2, 0]]); T.ink(g, col[0], 5);
    T.poly(g, [[-w / 2, 0], [-w / 2, -h], [0, -h - w * 0.7], [0, 0]]); T.ink(g, col[2], 0);
    fill(g, w * 0.12, -h + 10, 6, h * 0.7, col[1]);
    g.restore();
  }
  box(g, -110, -10, 220, 26, '#3a4452', 5); fill(g, -106, -6, 212, 6, '#56606e');
  g.restore();
}
export function cave3Mid(g, t = 0.4) {
  // rock shelves the crystals grow on, and hanging rock with stalactites (bats hang here in the game)
  CL.rockBand(g, [[-10, 0], [W + 10, 0], [W + 10, 120], [1620, 160], [1280, 110], [960, 170], [640, 116], [320, 160], [-10, 118]], '#26303c', 43);
  wrap(g, () => {
    for (let i = 0; i < 12; i++) { const x = 70 + i * 160 + (i % 2) * 30, h = 70 + ((i * 37) % 9) * 9; CL.stalactite(g, x, 110 + (i % 3) * 14, 44 + (i % 4) * 6, h); }
    const PURPLE = ['#b07aff', '#e4d0ff', '#6a3ac0'], PINK = ['#ff7ad0', '#ffd0f0', '#b03a8a'];
    crystals(g, 240, 760, 0.9); crystals(g, 720, 640, 0.7, PURPLE); crystals(g, 1180, 790, 1); crystals(g, 1620, 690, 0.75, PINK);
    for (const [x, len, seed] of [[460, 240, 3], [980, 300, 5], [1420, 220, 7]]) CV.glowVine(g, x, 140, len, t, { seed, s: 0.75, glow: 0.8 });
  });
}
function lantern(g, x, y, t = 0.4) {
  T.line(g, [[x, y - 50], [x, y - 20]], 4, '#3a3a44');
  glow(g, x, y + 10, 150, '#ffc060', 0.5);
  box(g, x - 18, y - 22, 36, 8, '#3a3a44', 4); box(g, x - 14, y - 14, 28, 40, '#ffd27a', 4); fill(g, x - 4, y - 10, 8, 32, '#fff4c0'); box(g, x - 18, y + 26, 36, 8, '#3a3a44', 4);
}
// a timber mine support: two posts, a cross beam, corner blocks, a lantern on a hook
export function mineSupport(g, x, gy, w = 300, h = 520, t = 0.4) {
  const top = gy - h;
  for (const px of [x - w / 2, x + w / 2 - 44]) { box(g, px, top, 44, h, '#7a5030', 6); fill(g, px + 6, top + 6, 10, h - 12, '#a06c40'); for (let k = 60; k < h; k += 110) fill(g, px + 4, top + k, 36, 5, '#5a3820'); }
  box(g, x - w / 2 - 20, top - 40, w + 40, 46, '#7a5030', 6); fill(g, x - w / 2 - 14, top - 34, w + 28, 10, '#a06c40');
  for (const sd of [-1, 1]) { const cx = sd < 0 ? x - w / 2 + 44 : x + w / 2 - 44 - 40; box(g, cx, top + 6, 40, 40, '#6a4224', 5); }
  lantern(g, x, top + 60, t);
}
export function cave3Near(g, t = 0.4) {
  fill(g, 0, GY - 10, W, 1080 - GY + 10, '#2a323c');
  for (let x = 0; x < W; x += 96) { fill(g, x + 4, GY + 10, 88, 6, '#3a4450'); fill(g, x + 30, GY + 60, 50, 6, '#222a32'); }
  wrap(g, () => {
    mineSupport(g, 300, GY, 300, 560, t); mineSupport(g, 1260, GY, 320, 600, t);
    CV.railSide(g, 520, 1060, GY - 6, 0.7);
    CV.minecart2(g, 780, GY - 18, 0.55, { load: 'ore', t });
    for (const [x, w] of [[1620, 120], [1760, 70]]) { box(g, x - w / 2, GY - 50, w, 50, '#3e4854', 5); fill(g, x - w / 2 + 4, GY - 46, w - 8, 8, '#56606e'); }
  });
}
export function caveBat(g, x, y, s = 0.3, flap = 0.5, hang = false) {
  filtered(g, 'brightness(.8) saturate(.7)', c => {
    if (hang) { c.save(); c.translate(x, y); c.scale(1, -1); CL.bat(c, { x: 0, y: 0, s, flap: 0, facing: 1 }); c.restore(); }
    else CL.bat(c, { x, y, s, flap, facing: 1 });
  });
}

// =====================================================================================================
// LEVEL 4 · Незер: red sky with ash, far volcanoes, near basalt columns
// =====================================================================================================
export function nether4Sky(g, t = 0.4) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#2a0a14', '#5a141c', '#8e2a1e', '#c4502a', '#e07a3a']); g.fillRect(0, 0, W, 1080);
  // slow smoke bands
  for (const [y, h, a] of [[120, 60, 0.35], [240, 40, 0.25], [380, 70, 0.2]]) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 48) g.lineTo(x, y + Math.round(Math.sin(x / W * Math.PI * 4 + y) * 18 / 6) * 6); g.lineTo(W, y + h); g.lineTo(0, y + h); g.closePath(); g.fillStyle = `rgba(40,10,14,${a})`; g.fill(); }
  const a = rnd(11); for (let i = 0; i < 90; i++) { const x = a() * W, y = a() * 900, s = 3 + a() * 6; fill(g, x, y, s, s, a() < 0.6 ? 'rgba(210,190,190,.5)' : 'rgba(255,170,60,.65)'); }
}
export function volcano(g, x, gy, w, h, t = 0.4) {
  const top = gy - h, cw = w * 0.22;
  T.poly(g, [[x - w / 2, gy], [x - cw, top], [x + cw, top], [x + w / 2, gy]]); T.ink(g, '#4a2026', 6);
  T.poly(g, [[x - w / 2, gy], [x - cw, top], [x - cw * 0.3, top], [x - w * 0.18, gy]]); T.ink(g, '#38161c', 0);
  for (let k = 1; k < 5; k++) { const yy = top + (gy - top) * k / 5; fill(g, x - cw - (w / 2 - cw) * k / 5 + 10, yy, 40, 5, '#5e2a30'); }
  glow(g, x, top, w * 0.5, '#ff7a1a', 0.85); box(g, x - cw, top - 12, cw * 2, 22, '#ff8a1a', 0); box(g, x - cw * 0.7, top - 8, cw * 1.4, 10, '#ffe070', 0);
  // lava runs down in right-angle steps
  for (const [sx, dir] of [[-cw * 0.5, -1], [cw * 0.4, 1]]) {
    const pts = [[x + sx, top + 4]]; let px = x + sx, py = top + 4;
    for (let k = 0; k < 5; k++) { py += h / 7; pts.push([px, py]); px += dir * w * 0.05; pts.push([px, py]); }
    T.line(g, pts, 22, '#ff5a0a'); T.line(g, pts, 10, '#ffb020'); T.line(g, pts, 4, '#fff0a0');
  }
  for (let i = 0; i < 4; i++) { const p = (t * 0.2 + i / 4) % 1; g.save(); g.globalAlpha = 0.45 * (1 - p); oct(g, x + Math.sin(p * 4 + i) * 30, top - 40 - p * 260, 26 + p * 50, '#4a2a2e'); g.restore(); }
}
export function nether4Far(g, t = 0.4) {
  stepRidge(g, 780, 90, 3, 0.8, '#3a141a');
  wrap(g, () => { volcano(g, 380, 790, 520, 340, t); volcano(g, 1180, 800, 680, 440, t + 0.3); volcano(g, 1760, 790, 360, 230, t + 0.6); });
  g.fillStyle = linGrad(g, 0, 800, 0, 1080, ['#d8501a', '#a0301a', '#6a1a14']); g.fillRect(0, 800, W, 280);
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) fill(g, (i * 157) % W, 812 + (i % 6) * 40, 70, 5, 'rgba(255,220,120,.3)'); g.restore();
}
export function nether4Near(g, t = 0.4) {
  fill(g, 0, GY - 20, W, 1080 - GY + 20, '#2e1a20');
  for (let x = 0; x < W; x += 120) { glow(g, x + 60, GY + 40, 60, '#ff6a1a', 0.25); fill(g, x + 40, GY + 36, 40, 6, '#ff8a2a'); }
  wrap(g, () => {
    for (const [x, h, w] of [[120, 420, 104], [340, 260, 80], [760, 520, 116], [1000, 320, 88], [1380, 460, 104], [1640, 280, 84], [1840, 380, 96]]) NL.basaltPillar(g, x, GY, h, w);
    for (const x of [560, 1200]) { glow(g, x, GY - 20, 110, '#ff7a1a', 0.4); box(g, x - 40, GY - 26, 80, 26, '#3e3a46', 5); fill(g, x - 30, GY - 22, 60, 8, '#ff9a3a'); }
  });
}
// a lava bubble about to pop, and a rising spark: the level 4 ambient things over the lava pools
export function lavaBubble(g, x, y, r = 20) { NL.lavaBubble(g, x, y, r); }
export function spark(g, x, y, s = 1, a = 1) { g.save(); g.globalAlpha = a; glow(g, x, y, 22 * s, '#ffb040', 0.7); fill(g, x - 5 * s, y - 5 * s, 10 * s, 10 * s, '#fff0a0'); g.restore(); }

// =====================================================================================================
// LEVEL 5 · Замок: night sky with the moon, far towers, near hall with banners (torches are separate, they flicker)
// =====================================================================================================
export function castle5Sky(g, t = 0.4) {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#0e0c26', '#1e1c46', '#3a2e62', '#5a4a7a']); g.fillRect(0, 0, W, 1080);
  for (let i = 0; i < 80; i++) { const x = (i * 271) % W, y = (i * 137) % 640, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); fill(g, x, y, i % 5 ? 4 : 7, i % 5 ? 4 : 7, alpha('#fff6d8', 0.4 + 0.5 * tw)); }
  const MX = 1300, MY = 260;
  glow(g, MX, MY, 300, '#dfe6ff', 0.5); oct(g, MX, MY, 96, '#f4f0dc', 6);
  for (const [dx, dy, r] of [[-30, -22, 16], [26, 18, 20], [-10, 44, 11], [40, -36, 9]]) oct(g, MX + dx, MY + dy, r, '#d8d2b8');
  wrap(g, () => { for (const [x, y, w] of [[400, 380, 300], [1180, 330, 240], [1700, 440, 260]]) { box(g, x - w / 2, y, w, 26, 'rgba(70,60,110,.75)', 0); box(g, x - w / 2 + 40, y - 22, w - 90, 24, 'rgba(70,60,110,.75)', 0); } });
}
export function castle5Far(g, t = 0.4) {
  KL.farCastle(g, t, 790, '#2a2648');
  fill(g, 0, 786, W, 1080 - 786, '#221e3a');
}
function banner(g, x, y, h = 300, t = 0.4, col = ['#3a2a8a', '#5a4ab0', '#ffd23f']) {
  const sw = Math.sin(t * 2.2 + x) * 6;
  T.line(g, [[x - 74, y], [x + 74, y]], 10, '#6a4224'); box(g, x - 84, y - 8, 16, 16, '#c9902e', 3); box(g, x + 68, y - 8, 16, 16, '#c9902e', 3);
  T.poly(g, [[x - 56, y], [x + 56, y], [x + 56 + sw, y + h], [x, y + h - 50], [x - 56 + sw, y + h]]); T.ink(g, col[0], 6);
  T.poly(g, [[x - 40, y + 10], [x + 40, y + 10], [x + 40 + sw * 0.8, y + h - 30], [x, y + h - 72], [x - 40 + sw * 0.8, y + h - 30]]); T.ink(g, col[1], 0);
  // emblem: a crown on a shield
  const ey = y + h * 0.38;
  T.poly(g, [[x - 30, ey - 26], [x + 30, ey - 26], [x + 30, ey + 16], [x, ey + 40], [x - 30, ey + 16]]); T.ink(g, '#e8e0d0', 4);
  T.poly(g, [[x - 20, ey + 6], [x - 20, ey - 14], [x - 10, ey - 4], [x, ey - 18], [x + 10, ey - 4], [x + 20, ey - 14], [x + 20, ey + 6]]); T.ink(g, col[2], 3);
}
// the torch holders are part of the wall; the flame is a separate sprite in the game so it can flicker
// torches sit on the arcade columns; the holder is part of this layer, the flame is a separate sprite so it can flicker
export const TORCHES = [0, 480, 960, 1440].map(x => [x, 500]);
function sconce(g, x, y) { box(g, x - 24, y + 4, 48, 14, '#3e3c50', 4); box(g, x - 8, y + 18, 16, 46, '#3e3c50', 4); }
// a stone block wall area: rows of offset blocks with a light top edge and a dark left edge on every block
function blocks(g, x0, y0, x1, y1, bw = 96, bh = 48, col = ['#3a384e', '#46445c', '#2c2a3c']) {
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  fill(g, x0, y0, x1 - x0, y1 - y0, col[0]);
  for (let y = y0, r = 0; y < y1; y += bh, r++) for (let x = x0 - (r % 2 ? bw / 2 : 0); x < x1; x += bw) {
    fill(g, x + 3, y + 3, bw - 6, 6, col[1]); fill(g, x + 3, y + 3, 6, bh - 6, col[2]);
    g.strokeStyle = 'rgba(10,8,20,.45)'; g.lineWidth = 3; g.strokeRect(x, y, bw, bh);
  }
  g.restore();
}
// open arcade: square columns, stepped arches, a low balustrade; the far towers and the moon show through every arch
export function castle5Near(g, t = 0.4) {
  const gy = GY, top = 96, archTop = 150, rail = gy - 150, cols = [0, 480, 960, 1440, 1920], cw = 120;
  // the arch band under the ceiling: solid stone with stepped openings cut out between the columns
  g.save(); g.beginPath(); g.rect(-10, 0, W + 20, rail);
  for (let i = 0; i < 4; i++) { const a = cols[i] + cw / 2, b = cols[i + 1] - cw / 2, m = (a + b) / 2, hw = (b - a) / 2;
    g.moveTo(a, rail); g.lineTo(a, archTop + 120); g.lineTo(a + hw * 0.22, archTop + 120); g.lineTo(a + hw * 0.22, archTop + 60); g.lineTo(a + hw * 0.5, archTop + 60); g.lineTo(a + hw * 0.5, archTop + 20);
    g.lineTo(m + hw * 0.5, archTop + 20); g.lineTo(m + hw * 0.5, archTop + 60); g.lineTo(b - hw * 0.22, archTop + 60); g.lineTo(b - hw * 0.22, archTop + 120); g.lineTo(b, archTop + 120); g.lineTo(b, rail); g.closePath(); }
  g.clip('evenodd'); blocks(g, -10, 0, W + 10, rail); g.restore();
  // ceiling beam with a light lip
  blocks(g, -10, 0, W + 10, top, 192, 48, ['#2e2c40', '#3c3a52', '#222032']); fill(g, -10, top - 8, W + 20, 8, '#56546e'); fill(g, -10, top, W + 20, 6, INK);
  // keystones over each arch
  for (let i = 0; i < 4; i++) { const m = (cols[i] + cols[i + 1]) / 2; box(g, m - 30, archTop - 14, 60, 40, '#5e5c78', 5); fill(g, m - 24, archTop - 8, 48, 8, '#7a7894'); }
  // balustrade: a top rail, square balusters with the sky between them, a base
  box(g, -10, rail - 8, W + 20, 30, '#56546e', 5); fill(g, -10, rail - 4, W + 20, 8, '#706e8a');
  for (let x = 20; x < W; x += 64) { box(g, x, rail + 22, 28, gy - rail - 70, '#4a4862', 4); fill(g, x + 4, rail + 26, 8, gy - rail - 78, '#5e5c78'); }
  blocks(g, -10, gy - 48, W + 10, gy, 96, 48);
  // columns over everything: shaft of blocks, capital and base
  wrap(g, () => { for (const x of cols) {
    blocks(g, x - cw / 2, top, x + cw / 2, gy, 60, 48, ['#4a4862', '#5c5a76', '#38364c']);
    g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x - cw / 2, top, cw, gy - top);
    box(g, x - cw / 2 - 16, top, cw + 32, 34, '#5e5c78', 5); box(g, x - cw / 2 - 16, gy - 40, cw + 32, 40, '#5e5c78', 5);
  } });
  // banners hang in the arches, each with its own colour and emblem
  const pal = [['#3a2a8a', '#5a4ab0'], ['#8a1e2a', '#b0303a'], ['#2a5a3a', '#3a7a4e'], ['#8a6a1a', '#b08a2a']];
  for (let i = 0; i < 4; i++) banner(g, (cols[i] + cols[i + 1]) / 2, archTop + 34, 300 + (i % 2) * 50, t, [...pal[i], '#ffd23f']);
  wrap(g, () => { for (const [x, y] of TORCHES) sconce(g, x, y); });
  fill(g, 0, gy, W, 1080 - gy, '#262434');
}
// one torch flame frame (k = 0, 1, 2), drawn with its glow; the holder is in the wall layer
export function torchFlame(g, x, y, k = 0) {
  const f = [-6, 4, 8][k], hgt = [70, 80, 64][k];
  glow(g, x, y - 36, [160, 185, 150][k], '#ffb02a', [0.55, 0.65, 0.5][k]);
  box(g, x - 18, y - 6, 36, 14, '#4a4a5e', 4);
  T.poly(g, [[x - 18, y - 6], [x - 6 + f, y - hgt + 8], [x + 2, y - 36], [x + 10 - f, y - hgt], [x + 18, y - 6]]); T.ink(g, '#ff8a2a', 4);
  T.poly(g, [[x - 8, y - 6], [x + f * 0.5, y - 40], [x + 8, y - 6]]); T.ink(g, '#ffe27a', 0);
}

// ---------- registry: per level, its three layers back to front ----------
export const LAYERS = {
  1: [village1Sky, village1Far, village1Near],
  2: [island2Sky, island2Far, island2Near],
  3: [cave3Far, cave3Mid, cave3Near],
  4: [nether4Sky, nether4Far, nether4Near],
  5: [castle5Sky, castle5Far, castle5Near],
};
// all three layers of a level at one parallax offset each (ox = how far each layer has scrolled), washed out
export function scene(g, lvl, t = 0.4, ox = [0, 0, 0]) {
  filtered(g, DIM[lvl], c => LAYERS[lvl].forEach((fn, i) => { c.save(); c.translate(-(ox[i] % W), 0); fn(c, t); c.translate(W, 0); fn(c, t); c.restore(); }));
}
