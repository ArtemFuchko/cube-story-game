// engine/matvii.js - Матвій: хлопчик з темним волоссям, синя футболка з блискавкою, сірі шорти, білі кросівки,
// їздить на електросамокаті (чорна дека, неоново-блакитні вогні). Удар: стрибок, самокат прокручується вперед навколо керма.
// Супер «Турбо-ривок»: блискавки на самокаті, ривок через увесь екран з неоновим слідом.
// Рig T.hero / F.heroFront + хуки; руки завжди на кермі (IK до ручки керма).
import { radGrad, linGrad, lerp } from '/engine/core.js';
import * as T from '/engine/toon.js';
import * as F from '/engine/front.js';
const { poly, blob, ell, ink, line, limb, INK } = T;

export const TEE = '#bfae80', TEE_SH = '#9c8b60', TEE_HI = '#d8caa0', BOLT = '#ffd23f', NEON = '#3fe8ff', NEON2 = '#ff4fd8';
export const DECK = '#24262e', DECK_SH = '#15161b', METAL = '#c3cad6', METAL_SH = '#8a92a2';
export const MATVII = {
  ...T.ILYA,
  skin: '#f9d9c0', skinSh: '#e6b597',
  hair: '#2a2433', hairSh: '#16121c', hairHi: '#5d5270', brow: '#1d1824',
  hood: TEE, hoodSh: TEE_SH, hoodHi: TEE_HI,
  pants: '#f9d9c0', pantsSh: '#e6b597',          // голі ноги: шорти малює thighExtra / legExtra
  shoe: '#ffffff', sole: NEON,
  iris: '#7a4a2a', irisDk: '#38190a', irisHi: '#f2cf9a', irisLo: '#c98a52',
};
export const SHORTS = '#ff8a2a', SHORTS_SH = '#d9661a';
// khaki tee: small scattered spots in khaki-family colours (sparse and small on purpose, so it never reads as camouflage)
const SPOTS = ['#7a8746', '#f2e6bd', '#86693f', '#9db368', '#d0985a'];
function spot(g, x, y, r, i) { const pts = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + i, rr = r * (0.7 + 0.5 * T.h2(i, k, 41)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]); } blob(g, pts); g.fillStyle = SPOTS[i % SPOTS.length]; g.fill(); }
function spots(g, x0, y0, w, h, n, seed) { for (let i = 0; i < n; i++) spot(g, x0 + T.h2(i, 1, seed) * w, y0 + T.h2(i, 2, seed) * h, 5 + T.h2(i, 3, seed) * 5, i + seed); }
// orange shorts: small rings of many colours
const RINGS = ['#3fa8ff', '#ff4fa8', '#5fd35e', '#ffe14a', '#ffffff', '#9b6bff'];
function rings(g, x0, y0, w, h, n, seed) { for (let i = 0; i < n; i++) { const x = x0 + T.h2(i, 1, seed) * w, y = y0 + T.h2(i, 2, seed) * h, r = 4.5 + T.h2(i, 3, seed) * 2.5;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.strokeStyle = INK; g.lineWidth = 5.5; g.stroke(); g.strokeStyle = RINGS[(i + seed) % RINGS.length]; g.lineWidth = 3; g.stroke(); } }

// ---------- lightning bolt (print on the tee, sparks) ----------
export function boltIcon(g, x, y, h, fill = BOLT, lw = 4, rot = 0) {
  const w = h * 0.55;
  g.save(); g.translate(x, y); g.rotate(rot);
  poly(g, [[w * 0.15, -h / 2], [-w / 2, h * 0.06], [-w * 0.02, h * 0.06], [-w * 0.18, h / 2], [w / 2, -h * 0.1], [w * 0.04, -h * 0.1], [w * 0.28, -h / 2]]);
  g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
  g.restore();
}

// ---------- clothes hooks ----------
function teeSide(g, o) {
  const { lw } = o;
  g.save(); o.clip(); g.clip(); spots(g, -44, -124, 90, 128, 13, 3); g.restore();
  poly(g, [[-4, -124], [20, -121], [8, -108]]); ink(g, MATVII.skin, lw * 0.6);            // round neck
}
function teeFront(g, o) {
  const { lw, hw } = o;
  if (o.back) { line(g, [[-26, -326], [26, -326]], 6, TEE_SH); return; }
  g.save(); o.clip(); g.clip(); spots(g, -hw, -330, hw * 2, 150, 20, 7); g.restore();
  ell(g, 0, -328, 30, 12); ink(g, MATVII.skin, lw * 0.7); line(g, [[-30, -324], [30, -324]], 5, TEE_SH);
  g.save(); poly(g, [[-hw, -330], [hw, -330], [hw * 0.92, -180], [-hw * 0.92, -180]]); g.clip(); line(g, [[-hw, -190], [hw, -190]], 10, TEE_SH); g.restore();
}
function shortsSide(g, o) {                                // thigh frame: +y along the thigh
  const w = o.w, L = o.len;
  const sh = () => poly(g, [[-w / 2 - 7, -18], [w / 2 + 7, -18], [w / 2 + 6, L * 0.74], [-w / 2 - 6, L * 0.74]]);
  sh(); ink(g, o.back ? SHORTS_SH : SHORTS, 0); g.save(); sh(); g.clip(); rings(g, -w / 2 - 4, -10, w + 8, L * 0.8, 7, o.back ? 2 : 5); g.restore(); sh(); ink(g, null, o.lw);
}
function legFront(g, o) {                                  // knee frame (front view)
  const w = o.w, L = o.len;
  if (o.view !== 'front') {                                 // side: sock above the shoe
    poly(g, [[-w * 0.56, L * 0.7], [w * 0.56, L * 0.7], [w * 0.56, L * 0.98], [-w * 0.56, L * 0.98]]); ink(g, o.back ? '#e4e6ee' : '#ffffff', o.lw * 0.7);
    line(g, [[-w * 0.5, L * 0.78], [w * 0.5, L * 0.78]], 4, NEON);
    return;
  }
  const sh = () => poly(g, [[-w / 2 - 6, -78], [w / 2 + 6, -78], [w / 2 + 7, -10], [-w / 2 - 7, -10]]);
  sh(); ink(g, o.back ? SHORTS_SH : SHORTS, 0); g.save(); sh(); g.clip(); rings(g, -w / 2 - 4, -74, w + 8, 62, 8, o.back ? 2 : 5); g.restore(); sh(); ink(g, null, o.lw);
  poly(g, [[-w / 2 - 1, L - 30], [w / 2 + 1, L - 30], [w / 2 + 1, L - 6], [-w / 2 - 1, L - 6]]); ink(g, o.back ? '#e4e6ee' : '#ffffff', o.lw * 0.7);
  line(g, [[-w / 2 + 2, L - 22], [w / 2 - 2, L - 22]], 4, NEON);
}
function sleeveSpots(g, o) { spots(g, -14, 4, 28, o.len - 8, 3, o.back ? 11 : 13); }
function sneaker(g, o) {
  if (o.view === 'side') { line(g, [[-4, -2], [22, -4]], 4, NEON); return; }
  line(g, [[-o.w / 2 - 4, -18], [o.w / 2 + 4, -18]], 4, NEON);
}

// ---------- electric scooter ----------
// scooter frame: ground y = 0, facing +x. Grip (handlebar) at G, deck top at -DECK_H.
export const DECK_H = 56, G = [86, -232];
const RW = [-92, -22], FW = [112, -24], J = [106, -68];   // J: folding joint of the stem
function wheel(g, c, r, t, glow) {
  ell(g, c[0], c[1], r, r); ink(g, '#1d1e24', 6);
  ell(g, c[0], c[1], r * 0.55, r * 0.55); ink(g, glow ? '#ffffff' : NEON, 4);
  g.save(); g.translate(c[0], c[1]); g.rotate(t * 14); line(g, [[-r * 0.5, 0], [r * 0.5, 0]], 4, INK); line(g, [[0, -r * 0.5], [0, r * 0.5]], 4, INK); g.restore();
  ell(g, c[0], c[1], 4, 4); g.fillStyle = INK; g.fill();
}
export function scooterSide(g, o = {}) {
  const t = o.t || 0, lw = 6, glow = o.glow || 0;
  if (glow) { g.save(); g.fillStyle = radGrad(g, 10, -60, 0, 230, ['rgba(120,240,255,.55)', 'rgba(120,240,255,0)']); g.fillRect(-240, -300, 480, 340); g.restore(); }
  // rear fender + deck
  g.beginPath(); g.moveTo(-122, -30); g.quadraticCurveTo(-118, -58, -84, -58); g.lineTo(-84, -48); g.quadraticCurveTo(-108, -48, -110, -30); g.closePath(); ink(g, DECK, lw * 0.8);
  wheel(g, RW, 22, t, glow);
  poly(g, [[-106, -DECK_H], [86, -DECK_H], [98, -48], [92, -38], [-100, -38], [-110, -46]]); ink(g, DECK, lw);
  g.fillStyle = DECK_SH; g.fillRect(-100, -45, 188, 6);
  line(g, [[-96, -42], [84, -42]], 4, glow ? '#ffffff' : NEON);                       // LED strip
  for (let x = -90; x < 80; x += 22) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, -DECK_H + 3, 12, 3); }   // grip tape
  // neck + fork + stem
  poly(g, [[82, -54], [104, -76], [114, -64], [96, -40]]); ink(g, DECK, lw * 0.8);
  limb(g, [[106, -70], FW], 10, METAL_SH, 4);
  wheel(g, FW, 24, t, glow);
  const fold = o.fold || 0; g.save(); if (fold) { g.translate(J[0], J[1]); g.rotate(-fold * 1.42); g.translate(-J[0], -J[1]); }
  limb(g, [[108, -66], [G[0] + 2, G[1] + 12]], 14, METAL, 5);
  line(g, [[104, -80], [G[0] + 6, G[1] + 16]], 4, '#e8edf4');
  // headlight + display
  poly(g, [[98, -150], [116, -154], [118, -136], [100, -132]]); ink(g, '#ffe680', 4);
  if (o.beam) { g.save(); g.globalAlpha = 0.35; poly(g, [[118, -154], [320, -190], [320, -96], [118, -136]]); g.fillStyle = '#fff4b0'; g.fill(); g.restore(); }
  poly(g, [[G[0] - 4, G[1] + 18], [G[0] + 18, G[1] + 14], [G[0] + 20, G[1] + 32], [G[0] - 2, G[1] + 36]]); ink(g, '#1d1e24', 4);
  boltIcon(g, G[0] + 8, G[1] + 25, 14, NEON, 0);
  // handlebar seen end-on: clamp + grip
  poly(g, [[G[0] - 14, G[1] - 8], [G[0] + 14, G[1] - 8], [G[0] + 14, G[1] + 10], [G[0] - 14, G[1] + 10]]); ink(g, METAL_SH, 4);
  ell(g, G[0], G[1], 13, 13); ink(g, '#1d1e24', 5);
  g.restore();
  if (glow) for (let i = 0; i < 4; i++) T.bolt(g, -80 + i * 55, -40 + (i % 2) * 12, -60 + i * 55, -140 - (i % 2) * 50, t + i * 0.37, { seed: i + 3, w: 6, col: '#ffffff', glowCol: NEON, branches: 1 });
}
export function scooterFront(g, o = {}) {
  const lw = 6, hy = o.barY ?? -211, hx = o.barX ?? 78;
  // wheel (narrow, seen head-on) + fork
  poly(g, [[-12, -48], [12, -48], [12, 0], [-12, 0]]); ink(g, '#1d1e24', lw * 0.8);
  line(g, [[0, -42], [0, -6]], 5, NEON);
  for (const sd of [-1, 1]) limb(g, [[sd * 20, -24], [sd * 16, -64]], 8, METAL_SH, 4);
  poly(g, [[-22, -70], [22, -70], [20, -58], [-20, -58]]); ink(g, DECK, lw * 0.7);
  // deck edge
  poly(g, [[-52, -DECK_H], [52, -DECK_H], [48, -38], [-48, -38]]); ink(g, DECK, lw);
  line(g, [[-44, -43], [44, -43]], 4, NEON);
  return () => {   // drawn over the hero: stem, bar, headlight, then the hands on the grips
    limb(g, [[0, -64], [0, hy + 6]], 14, METAL, 5);
    line(g, [[-3, -70], [-3, hy + 10]], 4, '#e8edf4');
    poly(g, [[-14, -150], [14, -150], [14, -128], [-14, -128]]); ink(g, '#ffe680', 4);
    limb(g, [[-hx, hy], [hx, hy]], 10, METAL_SH, 4);
    for (const sd of [-1, 1]) { poly(g, [[sd * hx - 16, hy - 9], [sd * hx + 16, hy - 9], [sd * hx + 16, hy + 9], [sd * hx - 16, hy + 9]]); ink(g, '#1d1e24', 4); }
    poly(g, [[-14, hy - 16], [14, hy - 16], [14, hy + 4], [-14, hy + 4]]); ink(g, '#1d1e24', 4);
    boltIcon(g, 0, hy - 6, 14, NEON, 0);
  };
}

// ---------- poses (legs/lean/head; arms are solved to reach the grip) ----------
export const RIDE = { hB: -0.32, kB: 0.06, hF: 0.18, kF: -0.12, sB: 0, eB: 0, sF: 0, eF: 0, lean: 0.08, head: -0.02 };
export const TUCK = { hB: 0.3, kB: -1.5, hF: 1.0, kF: -1.6, sB: 0, eB: 0, sF: 0, eF: 0, lean: 0.4, head: -0.25 };       // присів, обтічна поза
// підкат: присів низько, руки на стійці нижче керма
export const SQUAT = { hB: 1.0, kB: -2.5, hF: 1.6, kF: -2.5, sB: 0, eB: 0, sF: 0, eF: 0, lean: 1.25, head: -0.9 };
export const SQUAT_GRIP = [118, -58], SQUAT_DY = 4, SQUAT_FOLD = 1;   // стійка вже складена, руки біля шарніра
// лежить на деці животом (підкат, повзання): кермо складене, голова попереду над переднім колесом
export const PRONE = { hB: -1.55, kB: 0.05, hF: -1.48, kF: 0.02, sB: 0, eB: 0, sF: 0, eF: 0, lean: 1.5, head: -1.3 };
export const PRONE_GRIP = [118, -58], PRONE_HX = -72;
export const HOP = { hB: 0.6, kB: -1.9, hF: 1.25, kF: -1.9, sB: 0, eB: 0, sF: 0, eF: 0, lean: 0.1, head: -0.1 };          // ноги підібрані в стрибку

const L1 = 58, L2 = 62;
function solveArm(p0, tgt) {
  const dx = tgt[0] - p0[0], dy = tgt[1] - p0[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - 2);
  const base = Math.atan2(dx, dy), A = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  const a = base - A, p1 = [p0[0] + Math.sin(a) * L1, p0[1] + Math.cos(a) * L1];
  const b = Math.atan2(tgt[0] - p1[0], tgt[1] - p1[1]);
  return [a, b - a];
}
// arms of pose P reaching grip point grip (hero frame: feet at 0) - returns a full pose
function reach(P, grip, BK = 0.9, autoGround = true) {
  const lowest = (autoGround ? Math.max(Math.cos(P.hB) * 70 + Math.cos(P.hB + P.kB) * 64, Math.cos(P.hF) * 70 + Math.cos(P.hF + P.kF) * 64) : 134) + 12;
  const c = Math.cos(-(P.lean || 0)), s = Math.sin(-(P.lean || 0)), q = [grip[0], grip[1] + lowest], loc = [q[0] * c - q[1] * s, q[0] * s + q[1] * c];
  const [sF, eF] = solveArm([26 * BK, -112], loc), [sB, eB] = solveArm([-24 * BK, -112], [loc[0] - 4, loc[1] + 2]);
  return { ...P, sF, eF, sB, eB };
}

// short hair variants: sides and back buzzed (dark stubble fading into the skin, ear visible), short hair on top
const stubbleFill = (g, y0, y1, k = 1) => linGrad(g, 0, y0, 0, y1, [`rgba(42,36,51,${0.62 * k})`, `rgba(42,36,51,${0.34 * k})`, 'rgba(42,36,51,.12)']);
function stubbleSide(g, C, lw) {
  const buzz = [[-30, -50], [-58, -32], [-64, -8], [-58, 22], [-48, 38], [-34, 30], [-28, 8], [-24, -16], [-22, -40]];
  blob(g, buzz); g.fillStyle = stubbleFill(g, -60, 38); g.fill();
  ell(g, -44, 8, 11, 15); ink(g, C.skin, lw * 0.8); line(g, [[-46, 2], [-42, 12]], 3, C.skinSh);
}
function stubbleFront(g) {
  for (const sd of [-1, 1]) { blob(g, [[sd * 66, 6], [sd * 68, -24], [sd * 62, -50], [sd * 48, -66], [sd * 44, -50], [sd * 54, -30], [sd * 58, 0]]); g.fillStyle = stubbleFill(g, -66, 6, sd > 0 ? 1.4 : 1.25); g.fill(); }
}
function hairShape(g, C, lw, pts, smooth, shade, strands, hi) {
  const path = () => (smooth ? blob(g, pts) : poly(g, pts));
  path(); ink(g, C.hair, lw); g.save(); path(); g.clip();
  if (shade) { g.fillStyle = C.hairSh; poly(g, shade); g.fill(); }
  g.strokeStyle = C.hairSh; g.lineWidth = 3; g.lineCap = 'round'; for (const [a, b, c] of strands) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0], b[1], c[0], c[1]); g.stroke(); }
  if (hi) { g.strokeStyle = C.hairHi; g.lineWidth = 7; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(...hi, Math.PI * 1.1, Math.PI * 1.7); g.stroke(); }
  g.restore(); path(); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
}
const VAR = {
  // А: textured top, short fringe pushed forward in small pieces
  a: { side: [[44, -44], [50, -56], [44, -74], [22, -90], [-8, -96], [-38, -90], [-56, -76], [-63, -54], [-64, -32], [-60, -16], [-54, -22], [-52, -14], [-44, -28], [-34, -40], [-22, -56], [0, -60], [16, -52], [24, -60], [32, -48], [38, -56]], sideSmooth: false,
       front: [[-50, -50], [-58, -70], [-40, -94], [0, -102], [40, -94], [58, -70], [50, -50], [42, -60], [32, -46], [22, -60], [10, -44], [0, -58], [-10, -44], [-22, -60], [-32, -46], [-42, -60]], frontSmooth: false,
       sideStr: [[[-30, -88], [-6, -76], [20, -60]], [[-10, -92], [14, -78], [34, -62]]], frontStr: [[[-30, -94], [-28, -70], [-24, -56]], [[0, -100], [2, -74], [0, -56]], [[30, -94], [28, -70], [24, -56]]] },
  // Б: French crop, straight short fringe
  b: { side: [[44, -46], [46, -64], [30, -84], [2, -92], [-30, -88], [-52, -72], [-58, -56], [-44, -52], [-20, -58], [6, -58], [30, -54], [42, -50]], sideSmooth: true,
       front: [[-50, -48], [-58, -70], [-40, -94], [0, -100], [40, -94], [58, -70], [50, -48], [44, -54], [-44, -54]], frontSmooth: false,
       sideStr: [[[-20, -84], [10, -74], [40, -60]], [[-40, -74], [-10, -66], [20, -58]]], frontStr: [[[-36, -88], [-34, -70], [-30, -54]], [[-12, -98], [-10, -74], [-8, -54]], [[12, -98], [10, -74], [8, -54]], [[36, -88], [34, -70], [30, -54]]] },
  // В: short top brushed up into small spikes
  v: { side: [[42, -48], [50, -66], [40, -72], [42, -92], [24, -84], [16, -102], [0, -88], [-14, -102], [-24, -86], [-42, -94], [-46, -76], [-58, -70], [-56, -56], [-42, -54], [-20, -60], [4, -62], [26, -56]], sideSmooth: false,
       front: [[-50, -54], [-58, -72], [-48, -80], [-46, -100], [-26, -92], [-14, -112], [0, -96], [14, -112], [26, -92], [46, -100], [48, -80], [58, -72], [50, -54], [28, -60], [0, -56], [-28, -60]], frontSmooth: false,
       sideStr: [[[-30, -64], [-24, -78], [-12, -100]], [[0, -64], [6, -80], [16, -100]], [[24, -60], [30, -72], [40, -90]]], frontStr: [[[-30, -62], [-34, -80], [-40, -96]], [[0, -60], [0, -80], [-2, -96]], [[30, -62], [32, -80], [38, -96]]] },
  // Г: short top combed to one side with a parting
  g: { side: [[44, -46], [52, -60], [42, -80], [16, -92], [-16, -92], [-42, -82], [-56, -64], [-58, -52], [-44, -52], [-20, -60], [8, -62], [30, -56]], sideSmooth: true,
       front: [[-50, -50], [-58, -70], [-44, -90], [-22, -98], [-20, -86], [10, -100], [44, -92], [60, -70], [54, -48], [38, -62], [10, -66], [-18, -64], [-34, -56]], frontSmooth: true,
       sideStr: [[[-40, -80], [-6, -90], [40, -70]], [[-50, -66], [-10, -78], [34, -60]]], frontStr: [[[-16, -88], [16, -90], [52, -70]], [[-10, -76], [20, -82], [48, -62]], [[-26, -86], [-40, -80], [-52, -62]]],
       part: true },
};
for (const [k, V] of Object.entries(VAR)) T.HAIR_EXT['m_' + k] = {
  side(g, C, lw) { stubbleSide(g, C, lw); hairShape(g, C, lw, V.side, V.sideSmooth, [[-90, -110], [-46, -110], [-50, -10], [-90, -10]], V.sideStr, [4, -76, 36, 11, -0.1]); },
  front(g, C, lw) { stubbleFront(g); hairShape(g, C, lw, V.front, V.frontSmooth, [[38, -120], [90, -120], [90, -30], [44, -30]], V.frontStr, [-10, -86, 36, 12, -0.15]);
    if (V.part) line(g, [[-21, -98], [-20, -82]], 3, INK); },
};
export let HAIR = 'm_a';
export function setHair(h) { HAIR = h; }
const BASE = { colors: MATVII, bulk: 0.9, jersey: true, sleeve: 0.5, sleeveTrim: TEE_SH, sleeveExtra: sleeveSpots, shadow: false, autoGround: true, expr: 'grin',
  torsoExtra: teeSide, thighExtra: shortsSide, legExtra: legFront, shoeExtra: sneaker };
export const HX = -6;   // hero feet x on the deck

// o: x, y (ground under the wheels), s, facing, t, pose (legs), rot (scooter spin round the grip), lift, free (hands off the bar: own arm angles)
const both2 = (a, b) => b ? (g, q) => { a(g, q); b(g, q); } : a;   // skins: o.torsoExtra2 draws over the base tee
export function matvii(g, o = {}) {
  const s = o.s || 1, f = o.facing ?? 1, P0 = o.pose || RIDE;
  g.save(); g.translate(o.x, o.y); g.scale(s * f, s);
  if (o.shadow !== false) { g.fillStyle = 'rgba(30,20,60,.2)'; ell(g, 10, 0, 140, 14); g.fill(); }
  g.translate(0, -(o.lift || 0)); if (o.tilt) { g.translate(RW[0], 0); g.rotate(o.tilt); g.translate(-RW[0], 0); }
  const sc = () => { g.save(); if (o.rot) { g.translate(G[0], G[1]); g.rotate(o.rot); g.translate(-G[0], -G[1]); } scooterSide(g, { t: o.t, glow: o.glow, beam: o.beam, fold: o.fold }); g.restore(); };
  const hy = o.heroDy || 0, hx = o.hx ?? HX, tg = o.grip || G, P = o.free ? P0 : reach(P0, [tg[0] - hx, tg[1] + DECK_H - hy]);
  if (o.freeFront) { P.sF = P0.sF; P.eF = P0.eF; }
  if (!o.scooterOver) sc();
  T.hero(g, { ...BASE, hair: HAIR, ...o, torsoExtra: both2(o.torsoExtra || BASE.torsoExtra, o.torsoExtra2), x: hx, y: -DECK_H + hy, s: 1, facing: 1, pose: P, wind: o.wind ?? 1.5 });
  if (o.scooterOver) sc();
  g.restore();
}
export function matviiFront(g, o = {}) {
  const s = o.s || 1;
  g.save(); g.translate(o.x, o.y); g.scale(s, s);
  if (o.shadow !== false) { g.fillStyle = 'rgba(30,20,60,.2)'; ell(g, 0, 0, 90, 14); g.fill(); }
  const over = scooterFront(g, o);
  F.heroFront(g, { colors: MATVII, hair: HAIR, outfit: 'jersey', bulk: 0.9, sleeve: 0.5, sleeveTrim: TEE_SH, expr: 'grin', ...o, x: 0, y: -DECK_H, s: 1, shadow: false,
    torsoExtra: both2(teeFront, o.torsoExtra2), legExtra: legFront, shoeExtra: sneaker, sleeveExtra: sleeveSpots });
  over();
  for (const sd of [-1, 1]) { ell(g, sd * 74.2 * 0.87, -DECK_H - 178 * 0.87, 13, 13); ink(g, MATVII.skin, 5); }
  g.restore();
}
// scooter only (props on the sheet)
export function scooterAlone(g, x, y, s = 1, front = false, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(30,20,60,.2)'; ell(g, front ? 0 : 10, 0, front ? 60 : 140, 12); g.fill();
  if (front) scooterFront(g, {})(); else scooterSide(g, { t });
  g.restore();
}

// neon trail behind the dash (from x0 to x1 at ground y), ribbons of cyan and pink
export function neonTrail(g, x0, x1, y, t = 0, h = 120) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [col, dy, w] of [[NEON, -h * 0.75, 22], [NEON2, -h * 0.45, 18], ['#ffffff', -h * 0.6, 6], [NEON, -h * 0.25, 12]]) {
    g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = w; g.beginPath();
    for (let i = 0; i <= 30; i++) { const k = i / 30, x = lerp(x0, x1, k); g.lineTo(x, y + dy + Math.sin(k * 9 + t * 10 + dy) * 8 * k); }
    g.globalAlpha = 0.85; g.stroke();
  }
  g.restore();
}
export { line };
