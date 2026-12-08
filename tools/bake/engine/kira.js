// engine/kira.js: Кіра, гімнастка з художньої гімнастики: б'ється стрічкою.
// Коротке біляве каре з чубчиком, біла пов'язка, блискучий малиновий гімнастичний купальник, поверх нього коротка
// бузкова кофта на блискавці, голі ноги, гімнастичні півчешки. Удар: колесо зі стрічкою. Супер «Сальто»: усі вороги падають.
// Зроблено на хуках T.hero / F.heroFront (torsoExtra, legExtra, armExtra, shoeExtra, headExtra) + T.HAIR_EXT.kiraBob + T.TOOL_EXT.
import * as T from '/engine/toon.js';
import * as F from '/engine/front.js';
const { poly, blob, ell, ink, line, INK } = T;

export const CORAL = '#ff5a5f', CORAL_SH = '#d63a46', CORAL_HI = '#ff9a9c', NAVY = '#26315e', NAVY_SH = '#1a2246', LIME = '#c8f03a';
export const LEO = '#e0389a', LEO_SH = '#a8226e', LEO_HI = '#ff8ad0', LILAC = '#b79cff', LILAC_SH = '#8a6ee0', LILAC_HI = '#dccfff';
export const KIRA = {
  ...T.ILYA,
  skin: '#ffe2cc', skinSh: '#f0bea0',
  hair: '#fbe8a6', hairSh: '#e0c36c', hairHi: '#fffdf0', brow: '#c9a24e',
  hood: LILAC, hoodSh: LILAC_SH, hoodHi: LILAC_HI,                 // кофта (рукави й верх)
  pants: '#ffe2cc', pantsSh: '#f0bea0', boot: '#ffe2cc', bootSh: '#f0bea0',   // голі ноги
  shoe: '#ffd6dc', sole: '#f4b0bc', glove: '#ffe2cc', strap: '#ffffff',
  iris: '#2e8cf0', irisDk: '#0e3e7a', irisHi: '#d6ecff', irisLo: '#7cbcff',
  mouth: '#d8505e', tongue: '#ff9aaa', lashes: true,
};

// ---------- hair: short blond bob to the cheekbones, side-swept fringe ----------
T.HAIR_EXT.kiraBob = {
  sideBack(g, C, lw) {
    const pts = [[-10, -84], [-50, -74], [-74, -40], [-82, 14], [-78, 62], [-52, 70], [-36, 40], [-30, -10], [0, -40]];
    blob(g, pts); ink(g, C.hairSh, lw);
  },
  side(g, C, lw, W) {
    const w = (i, a) => (W ? W(i, a) : 0);
    const pts = [[-68, 58], [-76, 6], [-70, -40], [-48, -70], [-14, -88], [22, -86], [52, -70], [70, -46], [72, -20], [62, -26], [54, -8 + w(10, 1)], [40, -34], [22, -40], [4, -36], [-12, -26], [-22, -6], [-30, 30], [-40, 62]];
    poly(g, pts); ink(g, C.hair, lw); g.save(); poly(g, pts); g.clip();
    g.fillStyle = C.hairSh; poly(g, [[-90, -20], [-40, -76], [-40, 60], [-90, 60]]); g.fill();
    g.strokeStyle = C.hairSh; g.lineWidth = 3.5; for (const [x0, y0, cx, cy, x1, y1] of [[60, -30, 30, -70, -20, -60], [-40, -60, -66, -10, -56, 40]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
    g.strokeStyle = C.hairHi; g.lineWidth = 8; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(8, -58, 48, 18, -0.1, Math.PI * 1.1, Math.PI * 1.75); g.stroke(); g.restore();
    poly(g, pts); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
  },
  frontBack(g, C, lw) {
    poly(g, [[-80, -30], [-90, 24], [-86, 76], [-58, 80], [58, 80], [86, 76], [90, 24], [80, -30]]); ink(g, C.hairSh, lw);
  },
  front(g, C, lw) {
    // bob framing the face, fringe swept to her right
    const pts = [[-60, 78], [-88, 74], [-86, 4], [-78, -40], [-56, -72], [-22, -88], [14, -90], [48, -78], [72, -56], [84, -24], [88, 24], [86, 74], [60, 78], [62, 24], [56, -18], [40, -36], [10, -30], [-20, -44], [-44, -40], [-58, -18], [-62, 24]];
    poly(g, pts); ink(g, C.hair, lw); g.save(); poly(g, pts); g.clip();
    g.fillStyle = C.hairSh; g.fillRect(60, -100, 60, 180); g.fillRect(-110, 30, 60, 40);
    g.strokeStyle = C.hairSh; g.lineWidth = 3.5; for (const [x0, y0, cx, cy, x1, y1] of [[-6, -84, 30, -60, 56, -20], [-30, -80, -60, -40, -72, 40], [20, -86, 60, -70, 76, 30]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
    g.strokeStyle = C.hairHi; g.lineWidth = 9; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(-24, -58, 40, 20, -0.3, Math.PI * 1.05, Math.PI * 1.6); g.stroke(); g.restore();
    poly(g, pts); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
  },
};

// ---------- headband (sweatband) ----------
function bandSide(g, lw) {
  poly(g, [[-70, -40], [-44, -62], [4, -72], [50, -64], [72, -48], [70, -34], [48, -48], [4, -56], [-42, -46], [-66, -26]]); ink(g, '#ffffff', lw * 0.8);
  line(g, [[-40, -54], [48, -56]], 4, CORAL);
  // knot tails at the back of the head
  poly(g, [[-66, -36], [-96, -50], [-92, -28]]); ink(g, '#ffffff', lw * 0.7); poly(g, [[-66, -32], [-90, -14], [-76, -6]]); ink(g, '#ffffff', lw * 0.7);
}
function bandFront(g, lw) {
  poly(g, [[-84, -44], [-40, -62], [40, -62], [84, -44], [84, -28], [40, -46], [-40, -46], [-84, -28]]); ink(g, '#ffffff', lw * 0.8);
  line(g, [[-70, -40], [70, -40]], 4, CORAL);
}

// back of the head: a rounded blond bob with the headband knot
function backHead(g, lw) {
  const C = KIRA, pts = [[-86, 72], [-90, 4], [-80, -44], [-56, -76], [-20, -92], [20, -92], [56, -76], [80, -44], [90, 4], [86, 72], [40, 82], [-40, 82]];
  blob(g, pts); ink(g, C.hair, lw); g.save(); blob(g, pts); g.clip();
  g.fillStyle = C.hairSh; g.fillRect(48, -110, 60, 220); g.fillRect(-100, 60, 200, 30);
  g.strokeStyle = C.hairSh; g.lineWidth = 3.5; for (const x of [-50, -24, 0, 24, 50]) { g.beginPath(); g.moveTo(x * 0.5, -86); g.quadraticCurveTo(x * 1.1, -10, x * 1.06, 76); g.stroke(); }
  g.strokeStyle = C.hairHi; g.lineWidth = 9; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(-10, -56, 48, 22, 0, Math.PI * 1.1, Math.PI * 1.8); g.stroke(); g.restore();
}
function bandBack(g, lw) {
  poly(g, [[-86, -38], [86, -38], [86, -22], [-86, -22]]); ink(g, '#ffffff', lw * 0.8); line(g, [[-80, -30], [80, -30]], 4, CORAL);
  poly(g, [[-6, -34], [-30, -6], [-12, -2]]); ink(g, '#ffffff', lw * 0.7); poly(g, [[6, -34], [30, -4], [12, 0]]); ink(g, '#ffffff', lw * 0.7);
}

// ---------- leotard under a short zip cardigan ----------
function sparkle(g, x, y, r) { poly(g, [[x, y - r], [x + r * 0.3, y - r * 0.3], [x + r, y], [x + r * 0.3, y + r * 0.3], [x, y + r], [x - r * 0.3, y + r * 0.3], [x - r, y], [x - r * 0.3, y - r * 0.3]]); g.fillStyle = '#ffffff'; g.fill(); }
function outfit(view) {
  return (g, o) => {
    const { lw } = o;
    if (view === 'side') {
      g.save(); o.clip(); g.clip();
      g.fillStyle = LEO; g.fillRect(-70, -46, 150, 60);
      g.fillStyle = LEO_SH; g.fillRect(-70, -6, 150, 20);
      g.fillStyle = LEO; poly(g, [[24, -124], [50, -124], [50, -46], [30, -46]]); g.fill();
      g.fillStyle = LILAC_SH; g.fillRect(-70, -52, 150, 8);
      g.restore();
      line(g, [[24, -122], [30, -48]], 4, '#ffffff');
      for (const [x, y, r] of [[40, -100, 5], [36, -74, 4], [10, -24, 5], [-30, -16, 4]]) sparkle(g, x, y, r);
      return;
    }
    const hw = o.hw;
    g.save(); o.clip(); g.clip();
    g.fillStyle = LEO; g.fillRect(-hw - 10, -232, hw * 2 + 20, 70);
    g.fillStyle = LEO_SH; g.fillRect(-hw - 10, -192, hw * 2 + 20, 20);
    if (view === 'front') { g.fillStyle = LEO; poly(g, [[-hw * 0.34, -330], [hw * 0.34, -330], [hw * 0.2, -232], [-hw * 0.2, -232]]); g.fill(); }
    g.fillStyle = LILAC_SH; g.fillRect(-hw - 10, -240, hw * 2 + 20, 10);
    g.restore();
    if (view === 'front') { for (const sd of [-1, 1]) line(g, [[sd * hw * 0.34, -328], [sd * hw * 0.2, -236]], 4, '#ffffff');
      for (const [x, y, r] of [[0, -300, 6], [-8, -270, 4], [10, -250, 5], [-hw * 0.5, -210, 5], [hw * 0.45, -205, 4], [0, -200, 6]]) sparkle(g, x, y, r); }
    else { for (const [x, y, r] of [[-hw * 0.4, -210, 5], [hw * 0.4, -206, 4]]) sparkle(g, x, y, r); }
  };
}
// leggings: a white stripe down the outside; sneakers
function legStripe() {}
function sneaker(g, o) {   // gymnastics half-shoes
  const lw = o.lw;
  if (o.view === 'side') { blob(g, [[-16, -8], [20, -10], [38, 2], [36, 12], [-18, 12]]); ink(g, o.back ? '#f0c4cc' : '#ffd6dc', lw); line(g, [[4, -8], [10, 10]], 4, '#f4b0bc'); return; }
  const w = o.w; poly(g, [[-w / 2 - 7, -22], [w / 2 + 7, -22], [w / 2 + 9, 0], [-w / 2 - 9, 0]]); ink(g, o.back ? '#f0c4cc' : '#ffd6dc', lw);
  line(g, [[-w / 2 - 6, -12], [w / 2 + 6, -12]], 4, '#f4b0bc');
}
// wristband on the racket hand
function wrist(g, o) { const r = (o.w || 26) * 0.6; poly(g, [[-r, (o.len || 90) * 0.78], [r, (o.len || 90) * 0.78], [r, (o.len || 90) * 0.92], [-r, (o.len || 90) * 0.92]]); ink(g, '#ffffff', (o.lw || 6) * 0.6); }

// ---------- gymnastics ribbon on a stick ----------
let RPH = 0;   // ribbon wave phase, from the pose time
export function ribbon(g, glow, len = 250) {
  // stick: white with a pink grip, a silver swivel ring at the tip
  line(g, [[0, -14], [0, 74]], 13, INK); line(g, [[0, -14], [0, 74]], 8, '#ffffff'); line(g, [[-2, 0], [-2, 66]], 2.5, '#e6e2f0');
  line(g, [[0, -14], [0, 14]], 15, INK); line(g, [[0, -14], [0, 14]], 10, LEO); for (const y of [-8, 0, 8]) line(g, [[-4, y], [4, y + 3]], 2, LEO_SH);
  ell(g, 0, -16, 7, 7); ink(g, LEO_HI, 3); ell(g, 0, 80, 7, 5); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#d8dce8'; g.stroke();
  // the band: a flat satin ribbon whose width breathes as it twists (front face pink, back face darker)
  const N = 40, mid = [];
  for (let k = 0; k <= N; k++) { const u = k / N, y = 84 + u * len, x = Math.sin(u * 8.5 + RPH) * (10 + u * 56) + u * u * 20; mid.push([x, y]); }
  const nrm = k => { const a = mid[Math.max(0, k - 1)], b = mid[Math.min(N, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  const halfW = k => { const u = k / N; return 12 * Math.cos(u * 7 + RPH * 0.8) * (1 - u * 0.2); };   // signed: flips at a twist
  if (glow) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,138,208,' + (0.4 * glow) + ')'; g.lineWidth = 36; g.lineCap = 'round'; g.beginPath(); mid.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); }
  const L = [], R = [];
  for (let k = 0; k <= N; k++) { const [x, y] = mid[k], n = nrm(k), w = halfW(k); L.push([x + n[0] * w, y + n[1] * w]); R.push([x - n[0] * w, y - n[1] * w]); }
  // fill: one smooth band, front face pink / back face darker where it has turned over
  for (let k = 0; k < N; k++) { poly(g, [L[k], L[k + 1], R[k + 1], R[k]]); g.fillStyle = halfW(k) + halfW(k + 1) > 0 ? LEO : LEO_SH; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.2; g.stroke(); }
  // a soft satin sheen along the front face
  g.save(); g.lineCap = 'round'; g.strokeStyle = LEO_HI; g.lineWidth = 3;
  for (let k = 0; k < N; k++) { if (halfW(k) > 6 && halfW(k + 1) > 6) { const p = (a, b) => [a[0] * 0.35 + b[0] * 0.65, a[1] * 0.35 + b[1] * 0.65]; g.beginPath(); g.moveTo(...p(L[k], R[k])); g.lineTo(...p(L[k + 1], R[k + 1])); g.stroke(); } }
  g.restore();
  // ink only on the two outer edges and the end
  for (const E2 of [L, R]) { g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); E2.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); }
  line(g, [L[N], R[N]], 3.5, INK);
  // little sparkles along the ribbon
  for (const k of [10, 24, 36]) { const [x, y] = mid[k]; g.fillStyle = '#ffffff'; poly(g, [[x + 14, y - 8], [x + 17, y - 2], [x + 23, y], [x + 17, y + 2], [x + 14, y + 8], [x + 11, y + 2], [x + 5, y], [x + 11, y - 2]]); g.fill(); }
}
T.TOOL_EXT.kiraRibbon = (g, col, glow) => ribbon(g, glow);
T.TOOL_EXT.kiraRibbonFront = (g, col, glow) => { g.save(); g.rotate(Math.PI); ribbon(g, glow, 220); g.restore(); };
export function ribbonSpiral(g, cx, cy, r, turns = 2.2, ph = 0) {
  const N = 140, mid = []; for (let k = 0; k <= N; k++) { const u = k / N, a = ph + u * turns * Math.PI * 2, rr = r * (0.3 + 0.7 * u); mid.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8]); }
  const hw = k => 11 * Math.cos(k * 0.16), L = [], R = [];
  for (let k = 0; k <= N; k++) { const a = mid[Math.max(0, k - 1)], b = mid[Math.min(N, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = hw(k); L.push([mid[k][0] + nx * w, mid[k][1] + ny * w]); R.push([mid[k][0] - nx * w, mid[k][1] - ny * w]); }
  for (let k = 0; k < N; k++) { poly(g, [L[k], L[k + 1], R[k + 1], R[k]]); g.fillStyle = hw(k) > 0 ? LEO : LEO_SH; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.2; g.stroke(); }
  for (const E2 of [L, R]) { g.save(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); E2.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); }
}
// the ball
export function ball(g, x, y, r = 16, trail = 0) {
  if (trail) { g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 1; k <= 5; k++) { g.fillStyle = 'rgba(200,240,58,' + (0.18 * trail * (1 - k / 6)) + ')'; ell(g, x - k * r * 1.1, y + k * r * 0.25, r * (1 - k * 0.1), r * (1 - k * 0.1)); g.fill(); } g.restore(); }
  ell(g, x, y, r, r); ink(g, LIME, 4); g.save(); ell(g, x, y, r, r); g.clip(); g.strokeStyle = '#ffffff'; g.lineWidth = 3;
  g.beginPath(); g.arc(x - r * 1.1, y, r * 0.9, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(x + r * 1.1, y, r * 0.9, Math.PI - 0.9, Math.PI + 0.9); g.stroke(); g.restore();
}

// ---------- poses ----------
export const IDLE = { hB: -0.08, kB: 0, hF: 0.1, kF: -0.02, sB: -0.12, eB: 0.3, sF: 0.3, eF: 0.55, lean: 0, head: -0.04 };
export const SMASH_UP = { hB: -0.3, kB: -0.1, hF: 0.4, kF: -0.3, sB: -0.3, eB: 0.6, sF: 3.05, eF: 0.5, lean: -0.14, head: -0.14 };
export const SMASH_HIT = { hB: -0.45, kB: -0.15, hF: 0.6, kF: -0.45, sB: -0.7, eB: 0.9, sF: 1.2, eF: 0.1, lean: 0.2, head: 0.1 };
export const SERVE = { hB: -0.2, kB: -0.05, hF: 0.25, kF: -0.1, sB: -2.6, eB: -0.3, sF: 2.9, eF: 0.9, lean: -0.1, head: -0.2 };

export const BASE = { headK: 0.86, headDy: 10, colors: KIRA, hair: 'kiraBob', bulk: 0.82, legK: 1.42, jersey: true, shadow: false, autoGround: true, shoeExtra: sneaker };
const both2 = (a, b) => b ? (g, q) => { a(g, q); b(g, q); } : a;   // skins: o.torsoExtra2 draws over the base outfit
export function kira(g, o = {}) {
  RPH = (o.t || 0) * 6; T.hero(g, { ...BASE, expr: 'grin', tool: 'kiraRibbon', ...o, pose: o.pose || IDLE, torsoExtra: both2(outfit('side'), o.torsoExtra2) });
}
const FBASE = { headK: 0.86, headDy: 12, colors: KIRA, hair: 'kiraBob', bulk: 0.82, legK: 1.42, shoeExtra: sneaker, expr: 'grin' };
export function kiraFront(g, o = {}) {
  RPH = (o.t || 0) * 6; F.heroFront(g, { ...FBASE, tool: 'kiraRibbonFront', ...o, torsoExtra: both2(outfit('front'), o.torsoExtra2) });
}
export function kiraBack(g, o = {}) {
  F.heroFront(g, { ...FBASE, back: true, tool: null, ...o, torsoExtra: outfit('back'), headExtra: (g2, lw) => backHead(g2, lw) });
}

// ---------- acrobatics ----------
export const CARTWHEEL = { hB: -0.75, kB: 0, hF: 0.75, kF: 0, sB: -2.85, eB: 0.1, sF: 2.85, eF: 0.1, lean: 0, head: 0.1 };
export const TUCK = { hB: 1.75, kB: -2.4, hF: 1.95, kF: -2.4, sB: 0.9, eB: 1.2, sF: 1.1, eF: 1.3, lean: 0, head: 0.25 };      // сальто: коліна до грудей
export const LAND = { hB: -0.35, kB: 0.5, hF: 0.4, kF: 0.6, sB: -2.6, eB: -0.1, sF: 2.6, eF: 0.1, lean: 0.05, head: -0.1 };   // приземлення, руки вгору
export function kiraRot(g, o) { g.save(); g.translate(o.cx, o.cy); g.rotate(o.rot); kira(g, { ...o, x: o.dx || 0, y: o.dy || 0, autoGround: false }); g.restore(); }
// attack: cartwheel, frame i of 4, inside a sprite cell {ox, oy}
export function cartwheel(g, i, cell, extra = {}) {
  const rot = [0.75, 1.65, 2.75, 3.85][i], HIP = 232, REACH = 300, c = Math.cos(rot);
  const low = Math.max(HIP * Math.cos(rot + 0.75), HIP * Math.cos(rot - 0.75), -REACH * c, 60);
  kiraRot(g, { ...extra, cx: cell.ox + (i - 1.5) * 26, cy: cell.oy - low - 6, rot, dx: 0, dy: HIP, s: 1, t: 0.3 + i * 0.05, pose: CARTWHEEL, expr: 'grin' });
}
// super: a tucked somersault spinning around its middle
export function salto(g, cx, cy, rot, s = 1, t = 0.3) { kiraRot(g, { cx, cy, rot, dx: 0, dy: 120 * s, s, t, pose: TUCK, expr: 'grin' }); }
