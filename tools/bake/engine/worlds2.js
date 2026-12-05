// engine/worlds2.js — art for the game's worlds 2-4 (Ніч, Зима, Небо і Енд): backgrounds, tiles, new mobs and bosses.
// Same blocky toon look as the rest: flat fills, dark ink outlines, a light strip on top faces.
import { linGrad, radGrad, alpha, rng } from '/engine/core.js';
import * as T from '/engine/toon.js';
import * as M from '/engine/mobs.js';
const { poly, ink, INK } = T;
const B = (g, x, y, w, h, col, lw = 6) => { poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); ink(g, col, lw); };
const S = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
const glow = (g, x, y, r, col, a = 0.7) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const W = 1920, H = 1080;
const sky = (g, cols) => { g.fillStyle = linGrad(g, 0, 0, 0, H, cols); g.fillRect(0, 0, W, H); };
// periodic silhouette (tiles horizontally): blocky steps
const ridge = (g, base, amp, k, col, seed, step = 48, edge) => {
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += step) { const y = base - amp * (0.55 + 0.3 * Math.sin(x / W * Math.PI * 2 * k + seed) + 0.15 * Math.sin(x / W * Math.PI * 2 * (k + 3) + seed * 2)); g.lineTo(x, Math.round(y / 24) * 24); g.lineTo(x + step, Math.round(y / 24) * 24); }
  g.lineTo(W, H); g.closePath(); g.fillStyle = col; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 6; g.stroke(); }
};
const starsAt = (g, seed, n, y1, col = '#ffffff') => { const r = rng(seed); for (let i = 0; i < n; i++) { const s = 2 + Math.floor(r() * 3) * 2; g.fillStyle = alpha(col, 0.5 + r() * 0.5); g.fillRect(Math.floor(r() * W), Math.floor(r() * y1), s, s); } };

// ---------------- world 2: Ніч ----------------
export function nightSky(g) {
  sky(g, ['#0b0c2a', '#1a1a4a', '#2c2a5e']); starsAt(g, 3, 220, 700);
  glow(g, 1480, 230, 300, '#c8d8ff', 0.35); T.ell(g, 1480, 230, 110, 110); ink(g, '#eef2ff', 0);
  for (const [x, y, r] of [[1440, 200, 22], [1520, 260, 16], [1500, 180, 10]]) { T.ell(g, x, y, r, r); ink(g, '#cdd6f0', 0); }
  ridge(g, 860, 260, 2, '#1c1c44', 1.3); ridge(g, 960, 160, 3, '#141434', 2.1);
}
export function seaBg(g) {
  sky(g, ['#3ad0e8', '#1a7ab8', '#0c3a70', '#081e44']);
  g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const x = 120 + k * 290; g.fillStyle = 'rgba(200,255,255,.07)'; poly(g, [[x, 0], [x + 90, 0], [x + 260, H], [x + 120, H]]); g.fill(); } g.restore();
  ridge(g, 1010, 240, 2, '#0a2a50', 0.7); const r = rng(7); for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * 900, s = 6 + r() * 14; T.ell(g, x, y, s, s); g.strokeStyle = 'rgba(220,255,255,.35)'; g.lineWidth = 3; g.stroke(); }
}
export function seaKelp(g) {
  const r = rng(11);
  for (let i = 0; i < 16; i++) {
    const x = 60 + i * 120 + r() * 40, h = 260 + r() * 420, col = i % 2 ? '#1f8a5a' : '#2aa86a';
    for (let y = 0; y < h; y += 40) { const dx = Math.round(Math.sin(y / 80 + i) * 2) * 10; B(g, x + dx, H - 40 - y - 40, 30, 44, col, 5); if (y % 120 === 0) B(g, x + dx + (i % 2 ? 26 : -30), H - 40 - y - 30, 34, 18, '#3ac080', 4); }
  }
  ridge(g, 1060, 90, 3, '#d8b878', 0.4, 48, INK);
}
export function jelly(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  glow(g, 0, -40, 160, '#ff8af0', 0.35);
  const sq = Math.sin(t * Math.PI * 2) * 10;
  g.beginPath(); g.moveTo(-90 - sq, 0); g.quadraticCurveTo(-90 - sq, -110 + sq, 0, -112 + sq); g.quadraticCurveTo(90 + sq, -110 + sq, 90 + sq, 0); g.closePath(); ink(g, 'rgba(255,150,230,.85)', 6);
  S(g, -50, -84 + sq, 40, 14, 'rgba(255,230,250,.8)');
  for (let k = 0; k < 5; k++) { const tx = -64 + k * 32; const pts = []; for (let j = 0; j <= 6; j++) pts.push([tx + Math.sin(t * 6 + j + k) * 10, j * 26]); T.line(g, pts, 10, INK); T.line(g, pts, 5, '#ffb8f0'); }
  for (const ex of [-32, 22]) { B(g, ex, -60 + sq, 16, 20, '#1b1424', 0); }
  g.restore();
}
export function phantom(g, o) { M.phantom(g, o); }
export function stormKing(g, o) {
  const { x, y, s = 1, t = 0, flap = 0 } = o;
  g.save(); glow(g, x + 40 * s, y - 60 * s, 380 * s, '#fff07a', 0.25); g.restore();
  g.save(); g.filter = 'saturate(0.6) brightness(0.8)'; M.phantom(g, { x, y, s, t, flap, facing: -1 }); g.restore();
  // crown + glowing eyes on the head (head is at local +150..+220 → facing -1 puts it on the left)
  g.save(); g.translate(x - 186 * s, y - 70 * s); g.scale(s, s);
  B(g, -60, -40, 120, 40, '#ffd23f', 6); for (const cx of [-60, -12, 36]) poly(g, [[cx, -40], [cx + 12, -90], [cx + 24, -40]]), ink(g, '#ffd23f', 6);
  for (const cx of [-40, 8, 46]) B(g, cx - 8, -26, 16, 14, '#ff4a6a', 3);
  g.restore();
  for (const [ex, ey] of [[-170, -30], [-206, -30]]) glow(g, x + ex * s, y + ey * s, 50 * s, '#fff07a', 0.9);
  // lightning crackle
  if (o.crackle) { g.strokeStyle = '#fff6a0'; g.lineWidth = 8 * s; g.beginPath(); let px = x + 120 * s, py = y - 160 * s; g.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (k % 2 ? 40 : -30) * s; py -= 40 * s; g.lineTo(px, py); } g.stroke(); }
}
export function stormSky(g) {
  sky(g, ['#1a1830', '#2e2c52', '#4a4870', '#2a2848']);
  const r = rng(5); for (let i = 0; i < 14; i++) { const cx = r() * W, cy = 120 + r() * 520, w = 260 + r() * 300; for (let k = 0; k < 6; k++) { T.ell(g, cx + (k - 3) * w / 6, cy + Math.sin(k) * 20, w / 5, 50 + r() * 40); ink(g, i % 2 ? '#3a3860' : '#46446e', 0); } }
  // distant forked lightning: a trunk with side branches (and twigs on some branches), soft glow under it
  g.save(); g.lineJoin = 'round';
  const bolt = (pts, w, a) => { g.strokeStyle = `rgba(255,246,160,${a * 0.25})`; g.lineWidth = w * 3; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); g.strokeStyle = `rgba(255,250,200,${a})`; g.lineWidth = w; g.stroke(); };
  for (const x0 of [380, 1340]) {
    const trunk = [[x0, 0]]; let x = x0, y = 0; while (y < 700) { x += (r() - 0.5) * 120; y += 60 + r() * 50; trunk.push([x, y]); }
    bolt(trunk, 6, 0.6);
    trunk.forEach(([tx, ty], i) => { if (i < 1 || i > trunk.length - 2 || r() < 0.35) return; const dir = r() < 0.5 ? -1 : 1, br = [[tx, ty]]; let bx = tx, by = ty;
      for (let k = 0; k < 3 + Math.floor(r() * 3); k++) { bx += dir * (30 + r() * 50); by += 20 + r() * 40; br.push([bx, by]); if (k === 1 && r() < 0.6) bolt([[bx, by], [bx + dir * 40, by + 30], [bx + dir * 60, by + 70]], 2, 0.45); }
      bolt(br, 3.5, 0.5); });
  }
  g.restore();
}
export function stormClouds(g) {
  const r = rng(9);
  for (let i = 0; i < 9; i++) { const cx = i * 220 + r() * 80, cy = 760 + r() * 220; for (let k = 0; k < 5; k++) { T.ell(g, cx + (k - 2) * 70, cy - Math.abs(k - 2) * -18, 110, 70); ink(g, i % 2 ? '#5a587e' : '#6c6a92', 0); } }
  for (let i = 0; i < 9; i++) { const cx = i * 220 + 110, cy = 1000; T.ell(g, cx, cy, 160, 90); ink(g, '#4a486e', 0); }
}
export function strider(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const ph = t * Math.PI * 2;
  for (const [lx, k] of [[-70, 0], [-24, 1], [24, 2], [70, 3]]) { const lift = Math.max(0, Math.sin(ph + k * 1.6)) * 30; B(g, lx - 12, -170, 24, 170 - lift, '#7a2a3a', 5); B(g, lx - 16, -lift - 14, 32, 16, '#4a1a26', 4); }
  B(g, -100, -260, 200, 110, '#c83a4a', 6); S(g, -94, -254, 188, 14, '#e8687a'); S(g, -94, -176, 188, 18, '#9a2a38');
  for (const hx of [-70, -30, 10, 50]) B(g, hx, -290, 14, 34, '#ffd0d0', 4);
  B(g, -64, -230, 30, 26, '#ffffff', 4); S(g, -56, -224, 14, 16, '#1b1424'); B(g, 26, -230, 30, 26, '#ffffff', 4); S(g, 34, -224, 14, 16, '#1b1424');
  S(g, -36, -186, 72, 10, '#4a1a26');
  g.restore();
}
export function surfRock(g, o) {
  const { x, y, s = 1 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  B(g, -150, -60, 300, 60, '#3a3444', 6); S(g, -144, -54, 288, 12, '#6a6478'); for (const [a, b] of [[-110, -34], [-20, -40], [70, -30]]) S(g, a, b, 40, 14, '#2a2434');
  B(g, -150, -14, 300, 14, '#ff8a2a', 4);
  g.restore();
}
export function lavaGolemHalf(g, o) {   // magma golem shown to the waist (the lower half is under the lava in game)
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const bob = Math.sin(t * Math.PI * 2) * 6;
  B(g, -110, -260 + bob, 220, 260, '#4a2a2a', 7); for (const [a, b, w, h] of [[-90, -230, 60, 18], [10, -200, 70, 16], [-60, -140, 90, 14], [30, -90, 50, 16]]) S(g, a, b + bob, w, h, '#ff7a1a');
  B(g, -80, -380 + bob, 160, 130, '#5a3030', 7); S(g, -74, -374 + bob, 148, 14, '#7a4848');
  for (const ex of [-50, 18]) { B(g, ex, -340 + bob, 32, 24, '#ffd23f', 4); glow(g, ex + 16, -328 + bob, 50, '#ffb02a', 0.6); }
  S(g, -40, -290 + bob, 80, 12, '#ff7a1a');
  const arm = Math.sin(t * Math.PI * 2) * 0.3;
  for (const sd of [-1, 1]) { g.save(); g.translate(sd * 120, -230 + bob); g.rotate(sd * (0.3 + arm)); B(g, -30, 0, 60, 150, '#4a2a2a', 7); S(g, -20, 60, 40, 14, '#ff7a1a'); g.restore(); }
  g.restore();
}

// ---------------- world 3: Зима ----------------
export function winterSky(g) {
  sky(g, ['#8ac8ff', '#c8e6ff', '#eef6ff']);
  ridge(g, 760, 420, 1, '#b8c8e8', 0.4, 48); ridge(g, 760, 420, 1, 'rgba(255,255,255,0)', 0.4);
  // snow caps
  g.save(); g.beginPath(); g.rect(0, 0, W, 520); g.clip(); ridge(g, 760, 420, 1, '#ffffff', 0.4, 48); g.restore();
  ridge(g, 900, 260, 2, '#9ab4dc', 1.7, 48);
}
export function winterPines(g) {
  const r = rng(13);
  for (let i = 0; i < 22; i++) {
    const x = i * 90 + r() * 30, h = 180 + r() * 220, base = H - 60;
    for (let k = 0; k < 4; k++) { const w = (120 - k * 24) * (h / 300), y = base - k * h / 4; poly(g, [[x - w, y], [x + w, y], [x, y - h / 3]]); ink(g, k % 2 ? '#2a6a5a' : '#347a68', 5); poly(g, [[x - w * 0.6, y - h / 6], [x + w * 0.6, y - h / 6], [x, y - h / 3]]); ink(g, '#ffffff', 0); }
    B(g, x - 10, base, 20, 40, '#5a3a2a', 4);
  }
  B(g, -10, H - 40, W + 20, 60, '#f4f8ff', 6);
}
export function tile(g, kind) {
  const S2 = 192;
  if (kind === 'snowTop') { S(g, 0, 0, S2, S2, '#8a6a4a'); S(g, 0, 0, S2, 70, '#f4f8ff'); for (let x = 0; x < S2; x += 48) S(g, x, 64, 24, 22, '#f4f8ff'); S(g, 0, 0, S2, 12, '#ffffff'); for (const [a, b] of [[30, 120], [120, 150], [80, 100]]) S(g, a, b, 22, 16, '#6a4a32'); }
  else if (kind === 'snow') { S(g, 0, 0, S2, S2, '#8a6a4a'); for (const [a, b] of [[30, 40], [120, 80], [60, 140], [150, 160]]) S(g, a, b, 26, 18, '#6a4a32'); }
  else if (kind === 'ice') { S(g, 0, 0, S2, S2, '#9ae0ff'); S(g, 0, 0, S2, 16, '#e8faff'); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(30, 150); g.lineTo(90, 60); g.moveTo(110, 170); g.lineTo(160, 90); g.stroke(); S(g, 0, S2 - 14, S2, 14, '#6ab8e0'); }
  else if (kind === 'iceCrack') { tile(g, 'ice'); g.strokeStyle = '#2a6a90'; g.lineWidth = 6; g.beginPath(); g.moveTo(20, 30); g.lineTo(80, 90); g.lineTo(60, 150); g.moveTo(80, 90); g.lineTo(170, 70); g.moveTo(120, 80); g.lineTo(140, 170); g.stroke(); }
  else if (kind === 'rail') { S(g, 0, 0, S2, S2, '#5a4a3a'); S(g, 0, 0, S2, 26, '#9a9aa8'); S(g, 0, 6, S2, 6, '#d8d8e0'); for (let x = 10; x < S2; x += 60) B(g, x, 26, 40, 30, '#7a5a3a', 4); }
  else if (kind === 'sandTop') { S(g, 0, 0, S2, S2, '#e0b870'); S(g, 0, 0, S2, 18, '#f8dc98'); for (const [a, b] of [[30, 60], [120, 100], [70, 150]]) S(g, a, b, 26, 14, '#c89a50'); }
  else if (kind === 'sandBrick') { S(g, 0, 0, S2, S2, '#d8a860'); g.strokeStyle = '#9a6a30'; g.lineWidth = 8; for (let y = 0; y < S2; y += 64) { g.strokeRect(-4 + ((y / 64) % 2) * 48, y, 96, 64); g.strokeRect(92 + ((y / 64) % 2) * 48, y, 96, 64); } S(g, 0, 0, S2, 10, '#f0cc88'); }
  else if (kind === 'hiero') { tile(g, 'sandBrick'); for (const [a, b] of [[40, 40], [110, 100]]) { T.ell(g, a + 20, b + 20, 18, 18); ink(g, null, 6); S(g, a + 14, b + 40, 12, 26, '#7a4a20'); } }
  else if (kind === 'endTop' || kind === 'end') { S(g, 0, 0, S2, S2, '#e8e4a8'); for (const [a, b] of [[30, 40], [120, 80], [60, 140], [150, 160]]) S(g, a, b, 26, 22, '#c8c488'); if (kind === 'endTop') S(g, 0, 0, S2, 14, '#fffbd0'); }
  else if (kind === 'obsidian') { S(g, 0, 0, S2, S2, '#1e1630'); for (const [a, b] of [[30, 40], [120, 80], [60, 140]]) S(g, a, b, 30, 20, '#3a2a5a'); S(g, 0, 0, S2, 10, '#4a3a70'); }
  else if (kind === 'cloud') { S(g, 0, 0, S2, S2, '#ffffff'); S(g, 0, S2 - 40, S2, 40, '#dce8f8'); S(g, 0, 0, S2, 12, '#ffffff'); for (const [a, b] of [[40, 60], [130, 100]]) S(g, a, b, 26, 16, '#e8f0fc'); }
  else if (kind === 'pad') { S(g, 0, 0, S2, S2, '#3a2a5a'); S(g, 0, 0, S2, 40, '#c060ff'); glow(g, 96, 20, 90, '#e0a0ff', 0.8); }
}
export function sled(g, o) {
  const { x, y, s = 1 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  T.line(g, [[-170, -14], [150, -14], [190, -40]], 22, INK); T.line(g, [[-170, -14], [150, -14], [190, -40]], 12, '#d8d8e8');
  for (const sx of [-110, 0, 110]) B(g, sx - 8, -56, 16, 40, '#7a4a2a', 4);
  B(g, -150, -82, 300, 34, '#c8483a', 6); S(g, -144, -76, 288, 10, '#e8786a');
  g.restore();
}
export function cart(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  for (const wx of [-90, 90]) { T.ell(g, wx, -30, 32, 32); ink(g, '#4a4a54', 6); g.save(); g.translate(wx, -30); g.rotate(t * Math.PI * 2); S(g, -4, -26, 8, 52, '#8a8a96'); S(g, -26, -4, 52, 8, '#8a8a96'); g.restore(); }
  poly(g, [[-150, -150], [150, -150], [124, -50], [-124, -50]]); ink(g, '#7a7a86', 7); S(g, -140, -146, 280, 14, '#a8a8b4');
  for (const bx of [-90, 0, 90]) S(g, bx - 6, -136, 12, 80, '#5a5a66');
  g.restore();
}
export function iceGolem(g, o) {   // stand-in drawn only for the map icon; the boss uses the lava golem rig tinted
  const { x, y, s = 1 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  B(g, -120, -300, 240, 300, '#8ad8f8', 7); B(g, -80, -420, 160, 130, '#a8e8ff', 7); for (const ex of [-50, 18]) B(g, ex, -380, 32, 24, '#2a6aa8', 4);
  g.restore();
}

// ---------------- world 4: Небо і Енд ----------------
export function highSky(g) {
  sky(g, ['#4aa8ff', '#8ad0ff', '#d8f0ff']);
  const r = rng(21); for (let i = 0; i < 10; i++) { const cx = r() * W, cy = 200 + r() * 700, w = 200 + r() * 260; for (let k = 0; k < 5; k++) { T.ell(g, cx + (k - 2) * w / 5, cy - (k % 2) * 24, w / 4, 50); ink(g, '#ffffff', 0); } T.ell(g, cx, cy + 30, w * 0.6, 30); ink(g, '#e4f0ff', 0); }
}
export function floatIsles(g) {
  const r = rng(23);
  for (let i = 0; i < 5; i++) {
    const cx = 200 + i * 380 + r() * 60, cy = 380 + r() * 360, w = 140 + r() * 120;
    poly(g, [[cx - w, cy], [cx + w, cy], [cx + w * 0.5, cy + 80], [cx + w * 0.2, cy + 160], [cx - w * 0.3, cy + 110]]); ink(g, '#7a5a42', 6);
    B(g, cx - w, cy - 24, w * 2, 30, '#5ac04a', 6);
    for (let k = 0; k < 3; k++) B(g, cx - w * 0.6 + k * w * 0.5, cy - 100, 26, 76, '#6a4a32', 4), B(g, cx - w * 0.6 + k * w * 0.5 - 40, cy - 160, 106, 70, '#3aa04a', 5);
  }
}
export function ender(g, o) {
  const { x, y, s = 1, t = 0, tp = 0, mouth = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const ph = t * Math.PI * 2;
  if (tp) glow(g, 0, -260, 260, '#c060ff', 0.6);
  for (const [lx, k] of [[-30, 0], [10, 1]]) { const sw = Math.sin(ph + k * Math.PI) * 18; B(g, lx + sw, -300, 22, 300, '#1a1420', 5); }
  B(g, -40, -470, 82, 180, '#1a1420', 6);
  for (const [ax, k] of [[-62, 0], [42, 1]]) { const sw = Math.sin(ph + k * Math.PI + 1) * 14; B(g, ax - sw, -460, 20, 230, '#1a1420', 5); }
  B(g, -60, -590, 120, 120, '#1a1420', 6); S(g, -54, -584, 108, 10, '#2e2638');
  for (const ex of [-48, 14]) { S(g, ex, -540, 36, 14, '#e8a0ff'); S(g, ex + 10, -540, 16, 14, '#b040ff'); glow(g, ex + 18, -533, 40, '#d080ff', 0.6); }
  // angry: the jaw drops below the head, the open mouth glows the same violet as the eyes
  if (mouth) { const jd = 26 + Math.sin(ph * 2) * 6;
    B(g, -60, -486 + jd, 120, 36, '#1a1420', 6);                       // lower jaw, hanging
    B(g, -46, -500, 92, jd + 18, '#2a0a3a', 4); S(g, -38, -494, 76, jd + 6, '#b040ff'); S(g, -28, -488, 56, jd - 6, '#e8a0ff');
    glow(g, 0, -486 + jd / 2, 80, '#d080ff', 0.8); }
  if (tp) { const r = rng(4); for (let i = 0; i < 14; i++) S(g, -120 + r() * 240, -600 + r() * 600, 12, 12, '#c060ff'); }
  g.restore();
}
export function desertSky(g) { sky(g, ['#ffb860', '#ffd890', '#fff0c8']); glow(g, 1500, 260, 260, '#fff0a0', 0.6); T.ell(g, 1500, 260, 90, 90); ink(g, '#fff6d0', 0); ridge(g, 880, 200, 2, '#e8b870', 0.9, 48); }
export function dunes(g) {
  ridge(g, 980, 160, 3, '#d89a50', 2.2, 48);
  for (const [cx, w] of [[460, 300], [1380, 420]]) { for (let k = 0; k < 7; k++) { const ww = w - k * (w / 7); B(g, cx - ww, 900 - k * 60, ww * 2, 62, k % 2 ? '#d8a860' : '#c89850', 5); } }
}
export function towerBg(g) {
  sky(g, ['#1a1030', '#2a1a48', '#3a2460']); starsAt(g, 31, 120, 1080, '#e0c8ff');
  for (const x of [200, 760, 1340]) { B(g, x, 0, 380, H, '#2a2040', 6); for (let y = 40; y < H; y += 120) { B(g, x + 60, y, 70, 90, '#140c24', 4); glow(g, x + 95, y + 45, 60, '#c070ff', 0.3); B(g, x + 250, y + 40, 70, 90, '#140c24', 4); } }
}
export function endVoid(g) {
  sky(g, ['#0a0614', '#160c28', '#22123a']); starsAt(g, 41, 260, 1080, '#f0e0ff');
  for (const [x, y, w] of [[260, 700, 260], [900, 560, 180], [1560, 760, 300]]) { poly(g, [[x - w, y], [x + w, y], [x + w * 0.4, y + 140], [x - w * 0.5, y + 90]]); ink(g, '#c8c488', 6); S(g, x - w, y - 6, w * 2, 14, '#e8e4a8'); }
  for (const x of [520, 1240, 1760]) { B(g, x, 320, 70, 420, '#1e1630', 6); glow(g, x + 35, 300, 70, '#ff8aff', 0.7); B(g, x + 15, 280, 40, 40, '#ff80ff', 4); }
}
export function wings(g, o) {
  const { x, y, s = 1, flap = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  for (const sd of [-1, 1]) { g.save(); g.scale(sd, 1); g.rotate(-0.3 - flap * 0.5);
    poly(g, [[0, 0], [220, -60], [300, 10], [240, 60], [140, 70], [40, 40]]); ink(g, '#a8a0c8', 6);
    for (const k of [0, 1, 2]) S(g, 80 + k * 60, -20 + k * 8, 50, 10, '#7a70a0');
    g.restore(); }
  g.restore();
}
// wing-cape (side view, hero faces right): two long leaf-shaped wings hang from the shoulder pivot (0,0) like a cape;
// open 0 = folded along the back, 1 = swung down-and-back; the lower half lags behind (cape curl)
export function wingCape(g, o) {
  const { x, y, s = 1, open = 0, curl = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const L = 300, shape = [[0, 0], [-26, 30], [-44, 90], [-50, 160], [-40, 230], [-14, 285], [4, 300], [16, 250], [26, 170], [26, 90], [18, 30]];
  const bend = (pts, a) => pts.map(([px, py]) => { const t = Math.max(0, py) / L, r = a + curl * t * t; return [px * Math.cos(r) - py * Math.sin(r), px * Math.sin(r) + py * Math.cos(r)]; });
  const wing = (a, col, edge, vein, dx, dy) => {
    g.save(); g.translate(dx, dy);
    poly(g, bend(shape, a)); ink(g, col, 6);
    poly(g, bend([[18, 30], [26, 90], [26, 170], [16, 250], [4, 300], [-2, 262], [8, 170], [8, 90], [4, 34]], a)); ink(g, edge, 0);
    for (const k of [-1, 0, 1]) T.line(g, bend([[0, 20], [k * 16 - 6, 120], [k * 22 - 8, 220]], a), 5, vein);
    g.restore();
  };
  const a = 0.2 + open * 0.8;
  wing(a * 0.8 + 0.05, '#6e6494', '#5a5080', '#4a4070', 10, -6);   // far wing
  wing(a, '#b0a8d4', '#8e84b8', '#6a6096', 0, 0);                   // near wing
  // shoulder clasp
  B(g, -16, -14, 32, 26, '#5a5080', 5);
  g.restore();
}
export function dragon(g, o) {
  const { x, y, s = 1, t = 0, flap = 0, land = 0, mouth = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const body = '#241a34', dark = '#160e22', hi = '#3e2e58', eye = '#e070ff';
  glow(g, 0, -200, 520, '#a040ff', 0.18);
  const wing = (col, dx) => { const up = flap * 160; poly(g, [[dx - 60, -260], [dx - 200, -420 - up], [dx - 420, -520 - up * 1.3], [dx - 380, -330 - up * 0.4], [dx - 520, -300 - up * 0.6], [dx - 300, -220]]); ink(g, col, 7); for (const k of [0, 1, 2]) T.line(g, [[dx - 80, -250], [dx - 260 - k * 80, -430 - up * (1 - k * 0.2)]], 6, INK); };
  wing(dark, 80);
  // tail
  const tl = []; for (let k = 0; k < 8; k++) tl.push([-300 - k * 70, -170 + Math.sin(t * Math.PI * 2 + k * 0.7) * 26 + k * 6]);
  tl.forEach(([tx, ty], k) => B(g, tx - 40, ty - 26 + k * 2, 80, 52 - k * 4, k % 2 ? dark : body, 5));
  B(g, -320, -280, 460, 170, body, 7); S(g, -314, -274, 448, 14, hi); for (let k = 0; k < 6; k++) poly(g, [[-280 + k * 70, -280], [-252 + k * 70, -330], [-224 + k * 70, -280]]), ink(g, hi, 5);
  if (!land) { for (const lx of [-220, 40]) B(g, lx, -120, 60, 70, dark, 6); } else { for (const lx of [-230, 50]) { B(g, lx, -120, 64, 120, dark, 6); B(g, lx - 10, -14, 84, 16, '#0c0614', 4); } }
  // neck + head
  B(g, 100, -360, 90, 150, body, 7); B(g, 140, -440, 220, 110, body, 7); S(g, 146, -434, 208, 12, hi);
  B(g, 300, -390 + mouth * 30, 110, 40 + mouth * 10, dark, 6);
  for (const hx of [170, 220]) poly(g, [[hx, -440], [hx - 30, -520], [hx + 20, -440]]), ink(g, '#8a7aa8', 5);
  S(g, 250, -414, 40, 18, eye); glow(g, 270, -405, 70, eye, 0.8);
  if (mouth) glow(g, 420, -360, 120 * mouth, '#c050ff', 0.9);
  wing(body, 140);
  g.restore();
}

// bonfire: ring of stones, crossed logs, three-layer flame (red, orange, yellow core), embers; t = animation phase 0..1
export function bonfire(g, o) {
  const { x, y, s = 1, t = 0 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  const ph = t * Math.PI * 2;
  // soft light, kept inside the frame (no square edges)
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, 0, -170, 0, 250, [alpha('#ff9a3a', 0.5), alpha('#ff9a3a', 0)]); g.beginPath(); g.arc(0, -170, 250, 0, Math.PI * 2); g.fill(); g.restore();
  // teepee of logs leaning together behind the flame, plus a back log
  const log = (x0, y0, ang, len, col) => { g.save(); g.translate(x0, y0); g.rotate(ang); B(g, 0, -15, len, 30, col, 6); S(g, 6, -10, len - 12, 7, '#9a6a3a'); B(g, len - 22, -15, 22, 30, '#e8c48a', 5); g.restore(); };
  g.save(); g.translate(0, -34); B(g, -130, -16, 260, 34, '#5a341c', 6); S(g, -124, -10, 248, 8, '#7a4a2a'); g.restore();
  // flame: three layers of wobbling tongues
  const tongue = (w, h, col, k) => {
    const pts = [[-w, -20]], n = 7;
    for (let i = 1; i < n; i++) { const fx = -w + 2 * w * i / n, peak = Math.sin(Math.PI * i / n); pts.push([fx + Math.sin(ph * 2 + i * 1.9 + k) * w * 0.12, -20 - h * (0.35 + 0.65 * peak) * (i % 2 ? 1 : 0.72) - Math.abs(Math.sin(ph + i * 0.8 + k)) * h * 0.16]); }
    pts.push([w, -20]); poly(g, pts); ink(g, col, 6);
  };
  tongue(118, 230, '#ff4a2a', 0);
  tongue(86, 175, '#ff8a1a', 1.3);
  tongue(50, 115, '#ffd23f', 2.6);
  T.ell(g, 0, -34, 44, 16); ink(g, '#fff4c0', 0);
  // teepee in front of the flame's base: four short logs leaning together, the fire shows between and above them
  log(-150, -24, -0.78, 170, '#6a3e22'); log(150, -24, -2.36, 170, '#7a4a2a'); log(-88, -20, -1.08, 150, '#5a341c'); log(88, -20, -2.06, 150, '#6a3e22');
  // two front logs crossed in an X, bright cut ends
  for (const sd of [-1, 1]) { g.save(); g.translate(0, -22); g.rotate(sd * 0.28); B(g, -150, -18, 300, 38, sd < 0 ? '#7a4a2a' : '#6a3e22', 6); S(g, -144, -12, 288, 9, '#9a6a3a'); B(g, sd < 0 ? 122 : -150, -18, 28, 38, '#e8c48a', 5); S(g, (sd < 0 ? 122 : -150) + 9, -6, 10, 12, '#b08850'); g.restore(); }
  // two more logs lying across the front
  for (const [lx, ly, lw, col] of [[-180, -10, 210, '#6a3e22'], [-30, -4, 210, '#7a4a2a']]) { B(g, lx, ly - 36, lw, 36, col, 6); S(g, lx + 6, ly - 24, lw - 12, 7, '#9a6a3a'); B(g, lx + lw - 24, ly - 30, 24, 30, '#e8c48a', 5); S(g, lx + lw - 16, ly - 20, 8, 10, '#b08850'); }
  // embers rising
  const r = rng(77); for (let i = 0; i < 8; i++) { const sx = (r() - 0.5) * 170, sp = (t + r()) % 1, sy = -150 - sp * 260; g.globalAlpha = 1 - sp; S(g, sx + Math.sin(ph + i) * 18, sy, 12, 12, i % 2 ? '#ffd23f' : '#ff8a2a'); } g.globalAlpha = 1;
  // a few stones on the sides
  for (const [sx, sw, sh, c] of [[-232, 64, 44, '#7a7488'], [-178, 50, 32, '#8a8498'], [130, 50, 34, '#8a8498'], [172, 62, 44, '#6a6478']]) { B(g, sx, -sh, sw, sh, c, 6); S(g, sx + 6, -sh + 6, sw - 12, 8, '#a8a2b8'); }
  g.restore();
}

// plain skeleton running forward (to the right) with a sword held in front; speed lines trail behind it
export function skelSword(g, o) {
  const { x, y, s = 1, t = 0 } = o, Bn = '#f4f0e2', ph = t * Math.PI * 2;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,20,60,.2)'; T.ell(g, 0, 0, 70, 12); g.fill();
  // speed lines behind (left)
  g.save(); g.fillStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 3; i++) g.fillRect(-120 - i * 26 - ((t * 3 + i) % 1) * 30, -300 + i * 80, -100 + i * 10, 6); g.restore();
  const bob = Math.abs(Math.sin(ph)) * -10; g.translate(0, bob);
  const bone = (pts, w) => { T.line(g, pts, w + 12, INK); T.line(g, pts, w, Bn); };
  const leg = (a, front) => { g.save(); g.translate(front ? 10 : -10, -150); g.rotate(a); bone([[0, 0], [0, 70]], 14); g.translate(0, 70); const k = Math.max(0, -a) * 1.1 + 0.15; g.rotate(k); bone([[0, 0], [0, 70]], 14); B(g, -10, 64, 34, 14, Bn, 6); g.restore(); };
  const sw = Math.sin(ph) * 0.75;
  leg(-sw, false);
  // back arm swings
  g.save(); g.translate(-30, -292); g.rotate(-sw * 0.8 + 0.2); bone([[0, 0], [0, 60], [0, 112]], 12); B(g, -12, 108, 24, 24, Bn, 5); g.restore();
  g.save(); g.rotate(0.12);   // slight lean forward
  B(g, -34, -170, 68, 26, Bn, 6); for (let i = 0; i < 4; i++) B(g, -40 + i * 2, -290 + i * 28, 80 - i * 4, 14, Bn, 5);
  T.line(g, [[0, -300], [0, -170]], 24, INK); T.line(g, [[0, -300], [0, -170]], 12, Bn);
  g.restore();
  leg(sw, true);
  // head, looking forward
  g.save(); g.translate(14, -362); g.rotate(0.06);
  poly(g, [[-60, -60], [60, -60], [64, 30], [36, 40], [36, 64], [-36, 64], [-36, 40], [-64, 30]]); ink(g, Bn, 6);
  B(g, -30, -24, 32, 30, INK, 0); B(g, 22, -24, 32, 30, INK, 0); S(g, -16, -14, 9, 9, '#ff5a4a'); S(g, 36, -14, 9, 9, '#ff5a4a');
  for (let i = 0; i < 4; i++) B(g, -22 + i * 14, 44, 12, 16, '#fff', 3);
  g.restore();
  // front arm forward, sword pointing ahead and up
  g.save(); g.translate(34, -292); g.rotate(-1.25 + Math.sin(ph * 2) * 0.06); bone([[0, 0], [0, 60], [0, 110]], 12);
  g.translate(0, 112); g.rotate(1.25 - 0.35);
  B(g, -8, -10, 16, 46, '#6a4224', 5); B(g, -12, 34, 24, 16, '#8a909c', 5); B(g, -34, -26, 68, 16, '#8a909c', 5); B(g, -12, -190, 24, 166, '#dfe4ec', 5); S(g, 2, -184, 8, 156, '#a8aeb8');
  B(g, -14, -14, 28, 28, Bn, 5);
  g.restore();
  g.restore();
}

// snowboard seen from the side: long board with turned-up tips, bright top graphic, two bindings
export function snowboard(g, o) {
  const { x, y, s = 1 } = o; g.save(); g.translate(x, y); g.scale(s, s);
  poly(g, [[-190, -34], [-170, -18], [170, -18], [190, -34], [184, -12], [160, 0], [-160, 0], [-184, -12]]); ink(g, '#2a8ad8', 6);
  S(g, -160, -16, 320, 7, '#7fd0ff');
  for (const [a, c] of [[-120, '#ffd23f'], [-60, '#ff5a6a'], [0, '#ffd23f'], [60, '#ff5a6a'], [120, '#ffd23f']]) S(g, a - 14, -10, 28, 6, c);
  for (const bx of [-70, 50]) { B(g, bx, -46, 34, 28, '#1c1420', 4); S(g, bx + 4, -42, 26, 6, '#6a6478'); }
  g.restore();
}
