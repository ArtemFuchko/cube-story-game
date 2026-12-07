// engine/skins3.js - shop skins in the themes of worlds 5-8 (Тихе місто, Мегаполіс, Джунглі й вулкан, Кіберпанк).
// Same shape as engine/skins2.js: BASE drawers + per-skin options for the rig hooks (torsoExtra, armExtra, legExtra, backExtra, headExtra).
// Тихе місто is dark teal with turquoise glow; Кіберпанк stays white / chrome with pink-violet-gold holo, never turquoise.
import { alpha, radGrad } from '/engine/core.js';
import * as T from '/engine/toon.js';
import { BASE } from '/engine/skins2.js';
import * as A from '/engine/alisa.js';
import * as SO from '/engine/sonya.js';
import * as IR from '/engine/ira.js';
const { poly, blob, ell, ink, line, limb, INK } = T;

function glow(g, col, blur, fn) { g.save(); g.shadowColor = col; g.shadowBlur = blur; fn(); g.restore(); }
function halo(g, x, y, r, col, a = 0.45) { g.save(); g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, a * 0.35), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
const clipped = (g, o, fn) => { g.save(); o.clip(); g.clip(); fn(); g.restore(); };
const dot = (g, x, y, r, col) => glow(g, col, r * 3, () => { ell(g, x, y, r, r); g.fillStyle = col; g.fill(); });

// ---------- Тихе місто ----------
const QTEAL = '#3af0d8', QFLAME = '#5ab8ff', SLATE = '#4a5a66', SLATE_DK = '#2e3a44', SLATE_HI = '#6e8290';
const qspots = (g, pts) => { for (const [x, y, r] of pts) { dot(g, x, y, r, QTEAL); ell(g, x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.35); g.fillStyle = '#e8fffb'; g.fill(); } };

T.TOOL_EXT.quietFlameSword = (g, col, gl = 0) => {
  if (gl) halo(g, 0, 130, 170, QFLAME, 0.38 * gl);
  poly(g, [[-10, -22], [10, -22], [10, 22], [-10, 22]]); ink(g, SLATE_DK, 5); for (const y of [-12, 0, 12]) line(g, [[-10, y], [10, y]], 3, SLATE_HI);
  poly(g, [[-12, -36], [12, -36], [12, -24], [-12, -24]]); ink(g, SLATE, 4); dot(g, 0, -30, 4, QTEAL);
  poly(g, [[-34, 22], [34, 22], [28, 40], [-28, 40]]); ink(g, SLATE, 5); for (const x of [-20, 20]) dot(g, x, 31, 4.5, QTEAL);
  const bl = [[-14, 42], [14, 42], [14, 196], [0, 232], [-14, 196]];
  if (gl) glow(g, QFLAME, 28, () => { poly(g, bl); g.fillStyle = alpha(QFLAME, 0.6); g.fill(); });
  // blue flame tongues licking up the blade
  const flames = () => { for (const [x, y, h, k] of [[-17, 120, 56, 0], [17, 160, 50, 1], [-15, 204, 46, 2], [16, 84, 44, 3], [0, 240, 40, 4]]) { const sd = x < 0 ? -1 : 1, tip = [x + sd * 10, y + h];
      blob(g, [[x - 11, y - 8], [x + 11, y - 8], [x + 9, y + h * 0.5], tip, [x - 9, y + h * 0.45]]); g.fillStyle = alpha(QFLAME, 0.85); g.fill();
      blob(g, [[x - 5, y - 2], [x + 5, y - 2], [x + 4, y + h * 0.4], [x + sd * 4, y + h * 0.7], [x - 4, y + h * 0.35]]); g.fillStyle = '#e6f6ff'; g.fill(); } };
  if (gl) glow(g, QFLAME, 20, flames);
  poly(g, bl); g.fillStyle = '#5c7080'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  poly(g, [[-5, 52], [5, 52], [5, 192], [0, 212], [-5, 192]]); g.fillStyle = alpha('#bfe6ff', 0.9); g.fill();
  line(g, [[0, 56], [0, 206]], 3, QFLAME); line(g, [[-6, 60], [-6, 186]], 2.5, 'rgba(255,255,255,.55)');
  for (const [x, y] of [[6, 90], [-6, 140], [6, 180]]) dot(g, x, y, 3.5, QTEAL);
};

// slate half-helm with two glowing sensor tendrils
const quietHelm = view => (g, lw) => {
  const tend = (x, sd) => { g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -70); g.quadraticCurveTo(x + sd * 30, -110, x + sd * 18, -150); g.strokeStyle = INK; g.lineWidth = 15; g.stroke(); g.strokeStyle = SLATE; g.lineWidth = 9; g.stroke(); g.restore(); dot(g, x + sd * 18, -152, 9, QTEAL); ell(g, x + sd * 16, -155, 3, 3); g.fillStyle = '#e8fffb'; g.fill(); };
  if (view === 'side') {
    tend(-36, -1); tend(4, 1);
    poly(g, [[-78, -40], [-60, -76], [-10, -92], [40, -84], [74, -56], [76, -36], [30, -50], [-30, -52], [-70, -20]]); ink(g, SLATE, lw * 0.8);
    poly(g, [[-80, -34], [-56, -40], [-50, 20], [-72, 26]]); ink(g, SLATE, lw * 0.7);
    line(g, [[-64, -46], [-28, -60], [30, -60], [70, -44]], 4, SLATE_HI); qspots(g, [[-40, -68, 4], [10, -76, 5], [48, -64, 3.5]]);
  } else {
    tend(-46, -1); tend(46, 1);
    poly(g, [[-84, -34], [-74, -72], [-30, -92], [30, -92], [74, -72], [84, -34], [50, -46], [0, -54], [-50, -46]]); ink(g, SLATE, lw * 0.8);
    for (const sd of [-1, 1]) { poly(g, [[sd * 86, -38], [sd * 70, -42], [sd * 66, 12], [sd * 84, 20]]); ink(g, SLATE, lw * 0.7); }
    poly(g, [[-8, -60], [8, -60], [6, -30], [0, -24], [-6, -30]]); ink(g, SLATE_HI, lw * 0.6);
    line(g, [[-76, -46], [-30, -62], [30, -62], [76, -46]], 4, SLATE_HI); qspots(g, [[0, -74, 6], [-40, -70, 4], [42, -66, 4]]);
  }
};
const quietChest = (g, o) => {
  if (o.view === 'side') { clipped(g, o, () => { for (const [x0, y0] of [[-44, -100], [-40, -40]]) line(g, [[x0, y0], [x0 + 24, y0 + 14], [x0 + 46, y0 + 6]], 4, alpha(QTEAL, 0.75)); });
    qspots(g, [[-20, -96, 4.5], [6, -70, 6], [-30, -46, 4], [24, -40, 3.5], [-4, -24, 4]]); }
  else { clipped(g, o, () => { for (const sd of [-1, 1]) line(g, [[sd * 10, -318], [sd * o.hw * 0.5, -290], [sd * o.hw * 0.7, -250], [sd * o.hw * 0.5, -214]], 4, alpha(QTEAL, 0.75)); });
    qspots(g, [[0, -300, 7], [-o.hw * 0.42, -272, 5], [o.hw * 0.46, -258, 5], [-o.hw * 0.2, -232, 4], [o.hw * 0.24, -222, 4]]); }
};
const quietBracer = (g, o) => { const w = o.w + 8, L = o.len; poly(g, [[-w / 2, L * 0.56], [w / 2, L * 0.56], [w / 2 + 2, L * 0.88], [-w / 2 - 2, L * 0.88]]); ink(g, o.back ? SLATE_DK : SLATE, o.lw * 0.7); if (!o.back) qspots(g, [[0, L * 0.72, 4.5]]); };
const quietKnee = (g, o) => { const w = o.w + 8; poly(g, [[-w / 2, -14], [w / 2, -14], [w / 2 - 2, 24], [-w / 2 + 2, 24]]); ink(g, o.back ? SLATE_DK : SLATE, o.lw * 0.7); if (!o.back) qspots(g, [[0, 5, 4]]); };

T.TOOL_EXT.quietTrident = (g, col, gl = 0) => {
  if (gl) halo(g, 0, 250, 170, QFLAME, 0.38 * gl);
  limb(g, [[0, -60], [0, 200]], 13, SLATE, 5); for (const yy of [-36, 40, 120]) { poly(g, [[-9, yy], [9, yy], [9, yy + 12], [-9, yy + 12]]); ink(g, SLATE_DK, 3); dot(g, 0, yy + 6, 3, QTEAL); }
  poly(g, [[-42, 194], [42, 194], [36, 212], [-36, 212]]); ink(g, SLATE, 5); for (const x of [-22, 0, 22]) dot(g, x, 203, 4, QTEAL);
  const prongs = [-34, 0, 34].map(px => { const L = px ? 0 : 22; return [[px - 8, 208], [px + 8, 208], [px + 6, 262 + L], [px, 286 + L], [px - 6, 262 + L]]; });
  if (gl) glow(g, QFLAME, 20, () => { for (const [px, L] of [[-34, 0], [0, 22], [34, 0]]) { const y = 270 + L, sd = px < 0 ? -1 : px > 0 ? 1 : 0;
    blob(g, [[px - 13, y - 30], [px + 13, y - 30], [px + 11, y + 10], [px + sd * 8, y + 46], [px - 11, y + 10]]); g.fillStyle = alpha(QFLAME, 0.85); g.fill();
    blob(g, [[px - 6, y - 20], [px + 6, y - 20], [px + 5, y + 6], [px + sd * 4, y + 28], [px - 5, y + 6]]); g.fillStyle = '#e6f6ff'; g.fill(); } });
  for (const p of prongs) { poly(g, p); ink(g, '#5c7080', 5); }
  line(g, [[-2, 216], [-2, 296]], 3, alpha('#bfe6ff', 0.9));
};
// Ilya: grey woven cloak with teal stripes, sensor tendrils on the hood, teal eyes
const quietHood = view => (g, lw) => {
  for (const [x, sd, h] of [[-30, -1, 1], [26, 1, 0.85]]) { g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -84); g.quadraticCurveTo(x + sd * 34, -124 * h, x + sd * 20, -164 * h); g.strokeStyle = INK; g.lineWidth = 15; g.stroke(); g.strokeStyle = '#6a737e'; g.lineWidth = 9; g.stroke(); g.restore();
    dot(g, x + sd * 20, -166 * h, 9, QTEAL); ell(g, x + sd * 18, -169 * h, 3, 3); g.fillStyle = '#e8fffb'; g.fill(); }
  qspots(g, [[-50, -40, 4.5], [-60, 10, 3.5], [-24, -76, 4]]);
};
const quietCloak = (g, o) => {
  if (o.view === 'side') { clipped(g, o, () => { for (const y of [-96, -60, -24]) { line(g, [[-70, y], [70, y]], 12, '#4a525c'); line(g, [[-70, y], [70, y]], 3, alpha(QTEAL, 0.8)); } });
    qspots(g, [[-26, -80, 4.5], [14, -44, 5], [-10, -8, 4]]); }
  else { const bot = o.outfit === 'cloak' ? -110 : -196; clipped(g, o, () => { for (let y = -300; y < bot - 10; y += 48) { line(g, [[-160, y], [160, y]], 14, '#4a525c'); line(g, [[-160, y], [160, y]], 3.5, alpha(QTEAL, 0.8)); } });
    qspots(g, [[-o.hw * 0.45, -282, 5], [o.hw * 0.4, -236, 5.5], [-o.hw * 0.2, -180, 4.5], [o.hw * 0.55, -150, 4]]); }
};
const ILYA_QUIET = { ...T.CLOAK, hood: '#5e6772', hoodSh: '#454d57', hoodHi: '#7a848f', pants: '#3a424c', pantsSh: '#2a3038', shoe: '#2e343c', sole: QTEAL, skin: '#3a424c', skinSh: '#2a3038' };

// ---------- Мегаполіс ----------
const STREET = '#ff8a1e', REFL = '#f4ff6a';
// backwards cap (bill to the back of the head)
const capBack = (col, sh) => view => (g, lw) => {
  if (view === 'side') {
    g.beginPath(); g.moveTo(-70, -30); g.quadraticCurveTo(-76, -102, -2, -110); g.quadraticCurveTo(66, -108, 72, -38); g.closePath(); ink(g, col, lw);
    g.beginPath(); g.moveTo(-60, -44); g.quadraticCurveTo(-120, -50, -134, -30); g.quadraticCurveTo(-108, -20, -58, -28); g.closePath(); ink(g, sh, lw);
    line(g, [[-2, -108], [6, -40]], 3, sh); ell(g, -2, -110, 8, 5); ink(g, sh, lw * 0.6);
    poly(g, [[14, -84], [44, -84], [44, -60], [14, -60]]); ink(g, '#ffffff', 3); line(g, [[20, -72], [38, -72]], 4, col);
  } else {
    g.beginPath(); g.moveTo(-78, -34); g.quadraticCurveTo(-78, -114, 0, -116); g.quadraticCurveTo(78, -114, 78, -34); g.closePath(); ink(g, col, lw);
    g.save(); g.beginPath(); g.moveTo(-78, -34); g.quadraticCurveTo(-78, -114, 0, -116); g.quadraticCurveTo(78, -114, 78, -34); g.closePath(); g.clip();
    g.strokeStyle = sh; g.lineWidth = 3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, -114); g.quadraticCurveTo(sd * 30, -80, sd * 40, -36); g.stroke(); } g.restore();
    g.beginPath(); g.moveTo(-26, -34); g.quadraticCurveTo(0, -70, 26, -34); g.closePath(); ink(g, '#f9d6b8', lw * 0.7);
    poly(g, [[-30, -46], [30, -46], [30, -36], [-30, -36]]); ink(g, sh, lw * 0.5); ell(g, 0, -116, 8, 5); ink(g, sh, lw * 0.6);
  }
};
function deck(g, w, h, lw, top = '#2e8ae8') {
  g.beginPath(); g.moveTo(-w / 2, -h / 2 + w / 2); g.quadraticCurveTo(-w / 2, -h / 2, 0, -h / 2); g.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + w / 2); g.lineTo(w / 2, h / 2 - w / 2); g.quadraticCurveTo(w / 2, h / 2, 0, h / 2); g.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - w / 2); g.closePath(); ink(g, top, lw);
  g.save(); g.clip(); poly(g, [[-w, -h * 0.1], [w, -h * 0.3], [w, -h * 0.18], [-w, 0.02 * h]]); g.fillStyle = '#ffd23f'; g.fill(); poly(g, [[-w, h * 0.12], [w, -h * 0.08], [w, h * 0.02], [-w, h * 0.22]]); g.fillStyle = '#ff5a3a'; g.fill(); g.restore();
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) { ell(g, sx * (w / 2 + 4), sy * h * 0.32, 8, 11); ink(g, '#f4f1ea', lw * 0.6); }
}
const skateBack = (g, o) => {
  if (o.view === 'side') { g.save(); g.translate(-46 * o.BK - 18, -60); g.rotate(0.12); deck(g, 46, 190, o.lw); g.restore(); }
  else { g.save(); g.translate(o.hw * 0.7, -320); g.rotate(0.5); deck(g, 46, 190, o.lw); g.restore(); }
};
// baggy hoodie: kangaroo pocket + drawstrings over the jersey
const skaterHoodie = (g, o) => {
  if (o.view === 'side') { clipped(g, o, () => { poly(g, [[-20, -60], [44, -60], [56, -10], [-20, -10]]); ink(g, '#4a8a3a', o.lw * 0.6); });
    line(g, [[30, -124], [34, -88]], 4, '#ffffff'); ell(g, 34, -86, 4, 4); g.fillStyle = '#ffffff'; g.fill(); }
  else { const hw = o.hw || 52; clipped(g, o, () => { poly(g, [[-hw * 0.6, -260], [hw * 0.6, -260], [hw * 0.75, -200], [-hw * 0.75, -200]]); ink(g, '#4a8a3a', o.lw * 0.6); });
    for (const sd of [-1, 1]) { line(g, [[sd * 12, -330], [sd * 14, -282]], 4, '#ffffff'); ell(g, sd * 14, -280, 4, 4); g.fillStyle = '#ffffff'; g.fill(); } }
};
const padKnee = (col = '#2a2c34') => (g, o) => { const w = (o.w || 34) + 10; poly(g, [[-w / 2, -14], [w / 2, -14], [w / 2 - 2, 26], [-w / 2 + 2, 26]]); ink(g, o.back ? '#1c1d24' : col, o.lw * 0.7); if (!o.back) line(g, [[-w / 2 + 6, 6], [w / 2 - 6, 6]], 4, '#ffd23f'); };
const MARIK_SKATE = { ...T.ILYA, skin: '#f9d6b8', skinSh: '#e8b292', hair: '#f4c25a', hairSh: '#d99c44', hairHi: '#fff0b8', brow: '#c47a36',
  hood: '#5aa848', hoodSh: '#3e7e32', hoodHi: '#8ad070', pants: '#3a5a8a', pantsSh: '#2a4268', boot: '#f7f4ec', bootSh: '#d8d2c4', shoe: '#22202a', sole: '#ff5a3a',
  iris: '#b0682a', irisDk: '#4c2410', irisHi: '#f6d6a0', irisLo: '#f2c07a', glove: '#26222e', strap: '#ffd23f' };

// hard hat with a headlamp, over Sonya's headphones (they work as ear defenders)
const hardHat = view => (g, lw) => {
  const x0 = view === 'side' ? 0 : 0;
  g.beginPath(); g.moveTo(x0 - 78, -40); g.quadraticCurveTo(x0 - 80, -122, x0, -126); g.quadraticCurveTo(x0 + 80, -122, x0 + 78, -40); g.closePath(); ink(g, '#ffc21a', lw);
  g.save(); g.clip(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x0 - 90, -130, 40, 100); line(g, [[x0, -126], [x0, -44]], 10, '#ffd95a'); g.restore();
  poly(g, [[x0 - 96, -46], [x0 + 96, -46], [x0 + 90, -30], [x0 - 90, -30]]); ink(g, '#e8a810', lw);
  const lx = view === 'side' ? x0 + 54 : x0; poly(g, [[lx - 16, -86], [lx + 16, -86], [lx + 16, -60], [lx - 16, -60]]); ink(g, '#3a3f4e', lw * 0.7);
  glow(g, '#fff6c0', 18, () => { ell(g, lx, -73, 9, 9); g.fillStyle = '#fff6c0'; g.fill(); });
};
const builderVest = (g, o) => {
  if (o.view === 'side') { clipped(g, o, () => { for (const y of [-80, -40]) { line(g, [[-70, y], [70, y]], 12, '#e8e8e0'); line(g, [[-70, y], [70, y]], 5, REFL); } });
    // hammer hanging from the belt
    g.save(); g.translate(-30, -8); g.rotate(0.15); poly(g, [[-5, 0], [5, 0], [5, 60], [-5, 60]]); ink(g, '#b07a3a', 4); poly(g, [[-18, 56], [18, 56], [18, 74], [-18, 74]]); ink(g, '#8a94a8', 4); g.restore(); }
  else { const hw = o.hw || 60; clipped(g, o, () => { for (const y of [-290, -240]) { line(g, [[-hw - 20, y], [hw + 20, y]], 14, '#e8e8e0'); line(g, [[-hw - 20, y], [hw + 20, y]], 6, REFL); } for (const sd of [-1, 1]) { line(g, [[sd * hw * 0.45, -340], [sd * hw * 0.45, -200]], 12, '#e8e8e0'); line(g, [[sd * hw * 0.45, -340], [sd * hw * 0.45, -200]], 5, REFL); } });
    g.save(); g.translate(-hw * 0.85, -196); g.rotate(0.1); poly(g, [[-5, 0], [5, 0], [5, 60], [-5, 60]]); ink(g, '#b07a3a', 4); poly(g, [[-18, 56], [18, 56], [18, 74], [-18, 74]]); ink(g, '#8a94a8', 4); g.restore(); }
};

// ---------- Джунглі й вулкан ----------
const LAVA = '#ff6a1a', LAVA_HI = '#ffd23f', BASALT = '#4a3a3a', BASALT_DK = '#2e2424', BASALT_HI = '#6e5650';
const crack = (g, pts, w = 4) => { glow(g, LAVA, 12, () => line(g, pts, w + 2, LAVA)); line(g, pts, w * 0.45, LAVA_HI); };
T.TOOL_EXT.lavaSpear = (g, col, gl = 0) => {
  if (gl) halo(g, 0, 220, 140, LAVA, 0.4 * gl);
  limb(g, [[0, -50], [0, 180]], 13, BASALT, 5); for (const yy of [-24, 50, 120]) crack(g, [[-4, yy], [4, yy + 16], [-2, yy + 30]], 3);
  for (const yy of [162, 174]) { poly(g, [[-12, yy], [12, yy], [12, yy + 9], [-12, yy + 9]]); ink(g, '#c8a060', 3); }
  for (const [dx, a] of [[-14, 0.5], [14, -0.5]]) { g.save(); g.translate(dx, 172); g.rotate(a); blob(g, [[-6, 0], [6, 0], [8, -44], [0, -56], [-8, -44]]); ink(g, dx < 0 ? '#e8394a' : '#ffd23f', 3); g.restore(); }
  const tip = [[-22, 184], [22, 184], [15, 230], [0, 268], [-15, 230]];
  if (gl) glow(g, LAVA, 26, () => { poly(g, tip); g.fillStyle = LAVA; g.fill(); });
  poly(g, tip); ink(g, BASALT_DK, 5); crack(g, [[0, 192], [-6, 216], [4, 238], [0, 258]], 5); crack(g, [[-11, 204], [-4, 216]], 3); crack(g, [[11, 210], [4, 226]], 3);
};
// stone totem mask pushed up on the forehead + feathers
const totemMask = view => (g, lw) => {
  const side = view === 'side', cx = side ? 8 : 0, L = side ? -80 : -88, R = side ? 78 : 88;
  for (const [dx, c, a] of [[-42, '#e8394a', -0.45], [-16, '#ffd23f', -0.15], [12, '#3a9a3a', 0.15], [38, '#e8394a', 0.45]]) { g.save(); g.translate(cx + dx * (side ? 0.8 : 1) - (side ? 30 : 0), -104); g.rotate(a - (side ? 0.4 : 0)); blob(g, [[-9, 0], [9, 0], [11, -50], [0, -72], [-11, -50]]); ink(g, c, 3.5); line(g, [[0, -4], [0, -60]], 2.5, 'rgba(0,0,0,.3)'); g.restore(); }
  g.beginPath(); g.moveTo(L, -30); g.lineTo(L + 4, -88); g.quadraticCurveTo(cx, -128, R - 4, -88); g.lineTo(R, -30); g.lineTo(R - 14, -36); g.lineTo(L + 14, -36); g.closePath(); ink(g, BASALT, lw * 0.8);
  line(g, [[L + 8, -46], [R - 8, -46]], 5, BASALT_HI);
  const fx = side ? 30 : 0, ew = side ? 18 : 30;
  for (const sd of side ? [-1, 1] : [-1, 1]) { const ex = fx + sd * ew; poly(g, [[ex - 14, -92], [ex + 14, -92], [ex + 14, -74], [ex - 14, -74]]); g.fillStyle = BASALT_DK; g.fill(); glow(g, LAVA, 10, () => { poly(g, [[ex - 10, -87], [ex + 10, -87], [ex + 10, -79], [ex - 10, -79]]); g.fillStyle = LAVA_HI; g.fill(); }); }
  poly(g, [[fx - 22, -66], [fx + 22, -66], [fx + 22, -54], [fx - 22, -54]]); g.fillStyle = BASALT_DK; g.fill(); for (let k = -2; k <= 2; k++) line(g, [[fx + k * 9, -66], [fx + k * 9, -54]], 2, '#f4efe4');
  crack(g, [[L + 14, -84], [L + 26, -70], [L + 18, -54]], 3); crack(g, [[R - 16, -88], [R - 26, -70]], 3);
};
const lavaChest = (g, o) => {
  if (o.view === 'side') { clipped(g, o, () => { crack(g, [[-40, -110], [-26, -86], [-34, -60], [-20, -30]]); crack(g, [[26, -100], [14, -72], [28, -44]]); });
    for (let k = 0; k < 5; k++) { const x = -6 + k * 9, y = -114 + Math.abs(k - 2) * 4; poly(g, [[x - 4, y], [x + 4, y], [x, y + 14]]); ink(g, '#f4efe4', 2.5); } }
  else { clipped(g, o, () => { crack(g, [[-o.hw * 0.7, -320], [-o.hw * 0.4, -280], [-o.hw * 0.6, -240], [-o.hw * 0.3, -204]]); crack(g, [[o.hw * 0.7, -316], [o.hw * 0.35, -270], [o.hw * 0.6, -226]]); });
    g.beginPath(); g.moveTo(-50, -334); g.quadraticCurveTo(0, -290, 50, -334); g.strokeStyle = '#8a5a2c'; g.lineWidth = 4; g.stroke();
    for (let k = -3; k <= 3; k++) { const x = k * 14, y = -312 + (k * k) * 1.6 - 9; poly(g, [[x - 5, y], [x + 5, y], [x, y + 18]]); ink(g, '#f4efe4', 2.5); } }
};
const lavaArm = (g, o) => { const w = o.w + 8, L = o.len; poly(g, [[-w / 2, L * 0.56], [w / 2, L * 0.56], [w / 2 + 2, L * 0.88], [-w / 2 - 2, L * 0.88]]); ink(g, o.back ? BASALT_DK : BASALT, o.lw * 0.7); if (!o.back) crack(g, [[-w / 2 + 6, L * 0.62], [0, L * 0.72], [w / 2 - 6, L * 0.8]], 3); };
const lavaKnee = (g, o) => { const w = o.w + 8; poly(g, [[-w / 2, -14], [w / 2, -14], [w / 2 - 2, 24], [-w / 2 + 2, 24]]); ink(g, o.back ? BASALT_DK : BASALT, o.lw * 0.7); if (!o.back) crack(g, [[-w / 2 + 6, -6], [0, 6], [w / 2 - 8, 16]], 3); };
const SAVA_LAVA = { ...T.SAVA, hood: '#5a4442', hoodSh: '#3e2e2c', hoodHi: '#7e625a', pants: '#4a3836', pantsSh: '#33262a', shoe: '#2e2424', sole: LAVA };

// Іра: leaf poncho, flower wreath on the cap, parrot on the shoulder
function hibiscus(g, x, y, r, col = '#ff3a6a', rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * Math.PI * 2 / 5); ell(g, 0, -r * 0.55, r * 0.42, r * 0.6); ink(g, col, Math.max(1.5, r * 0.1)); g.restore(); } ell(g, 0, 0, r * 0.22, r * 0.22); g.fillStyle = '#ffd23f'; g.fill(); g.restore(); }
const wreath = view => (g) => {
  const pts = view === 'side' ? [[-66, -44, 13, '#ff3a6a'], [-40, -58, 11, '#ffd23f'], [-12, -66, 12, '#ff8ac8'], [18, -66, 11, '#ff3a6a'], [46, -56, 12, '#ffd23f']] : [[-70, -40, 13, '#ff3a6a'], [-44, -56, 11, '#ffd23f'], [-16, -64, 12, '#ff8ac8'], [16, -64, 12, '#ff3a6a'], [44, -56, 11, '#ffd23f'], [70, -40, 13, '#ff8ac8']];
  for (const [x, y] of pts) { g.save(); g.translate(x, y); g.rotate(x * 0.02); ell(g, 6, 8, 12, 6); ink(g, '#3a9a3a', 2.5); g.restore(); }
  for (const [x, y, r, c] of pts) hibiscus(g, x, y, r, c, x * 0.05);
  if (view === 'side') parrot(g, -40, 52, 1.0, -1); else parrot(g, -104, 64, 1.0, -1);
};
function parrot(g, x, y, s, f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s);
  for (const [dx, c] of [[-6, '#2e8ae8'], [0, '#ffd23f'], [6, '#e8394a']]) { poly(g, [[-12 + dx, 10], [-4 + dx, 10], [-14 + dx, 66], [-22 + dx, 62]]); ink(g, c, 3); }
  blob(g, [[-18, -28], [14, -34], [22, 0], [12, 24], [-16, 22], [-24, -4]]); ink(g, '#e8394a', 4);
  blob(g, [[-20, -4], [4, -6], [6, 18], [-18, 20]]); ink(g, '#2e8ae8', 3.5); line(g, [[-14, 4], [0, 4]], 2.5, '#ffd23f');
  ell(g, 6, -40, 18, 17); ink(g, '#e8394a', 4);
  ell(g, 10, -44, 6, 6); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); ell(g, 11, -44, 3, 3); g.fillStyle = INK; g.fill();
  g.beginPath(); g.moveTo(20, -46); g.quadraticCurveTo(36, -44, 32, -28); g.quadraticCurveTo(26, -32, 20, -34); g.closePath(); ink(g, '#f4efe4', 3);
  for (const dx of [-6, 6]) line(g, [[dx, 22], [dx, 30]], 4, '#3a3f4e');
  g.restore();
}
const tropicPoncho = (g, o) => {
  const leaf = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); blob(g, [[0, -r], [r * 0.5, -r * 0.2], [0, r], [-r * 0.5, -r * 0.2]]); ink(g, '#2f8a3a', 2.5); line(g, [[0, -r * 0.8], [0, r * 0.8]], 2, '#8ad070'); g.restore(); };
  if (o.view === 'side') { clipped(g, o, () => { for (const [x, y, a] of [[-30, -100, 0.3], [10, -84, -0.4], [-20, -50, 0.5], [24, -40, -0.2], [-4, -14, 0.1]]) leaf(x, y, 20, a); }); }
  else { const hw = o.hw || 50; clipped(g, o, () => { for (const [x, y, a] of [[-0.6, -300, 0.3], [0.5, -290, -0.4], [-0.3, -240, 0.5], [0.6, -220, -0.2], [0, -180, 0.1], [-0.7, -160, 0.4], [0.4, -140, -0.3]]) leaf(x * hw, y, 22, a); }); }
};
const IRA_TROP = { ...IR.IRA, hood: '#3a9a3a', hoodSh: '#2a7a2e', hoodHi: '#6ac05a', pants: '#f4efe4', pantsSh: '#d8d0c0', shoe: '#ffd23f', sole: '#ff3a6a' };

// ---------- Кіберпанк: white glass, chrome and pink-violet-gold holo ----------
const HPINK = '#ff6ad5', HVIO = '#a77bff', HGOLD = '#ffc94a', CHROME = '#e8ecf4', CHROME_SH = '#b8c0d0';
const holoFill = (g, x0, y0, x1, y1, a = 0.55) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, alpha(HPINK, a)); gr.addColorStop(0.5, alpha(HVIO, a)); gr.addColorStop(1, alpha(HGOLD, a)); return gr; };
const scan = (g, x0, y0, x1, y1, step = 10) => { g.save(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let y = y0; y < y1; y += step) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } g.restore(); };
T.TOOL_EXT.holoSword = (g, col, gl = 0) => {
  if (gl) halo(g, 0, 130, 160, HVIO, 0.32 * gl);
  poly(g, [[-10, -22], [10, -22], [10, 22], [-10, 22]]); ink(g, CHROME, 5); line(g, [[-10, -4], [10, -4]], 3, HPINK); line(g, [[-10, 8], [10, 8]], 3, HVIO);
  poly(g, [[-30, 22], [30, 22], [24, 38], [-24, 38]]); ink(g, CHROME, 5); ell(g, 0, 30, 5, 5); g.fillStyle = HGOLD; g.fill();
  const bl = [[-15, 42], [15, 42], [15, 196], [0, 232], [-15, 196]];
  if (gl) glow(g, HPINK, 22, () => { poly(g, bl); g.fillStyle = alpha(HPINK, 0.35); g.fill(); });
  poly(g, bl); g.fillStyle = holoFill(g, 0, 42, 0, 232, 0.6); g.fill();
  g.save(); poly(g, bl); g.clip(); scan(g, -16, 46, 16, 230, 12); g.restore();
  poly(g, bl); g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
};
T.TOOL_EXT.holoMic = (g) => {
  poly(g, [[-10, -16], [10, -16], [14, 84], [-14, 84]]); ink(g, CHROME, 5); line(g, [[-4, -6], [-6, 74]], 3, HPINK);
  poly(g, [[-18, 76], [18, 76], [18, 92], [-18, 92]]); ink(g, CHROME_SH, 4);
  glow(g, HVIO, 16, () => { ell(g, 0, 118, 30, 30); g.fillStyle = holoFill(g, -30, 90, 30, 148, 0.55); g.fill(); });
  ell(g, 0, 118, 30, 30); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); g.save(); ell(g, 0, 118, 28, 28); g.clip(); scan(g, -30, 90, 30, 148, 9); g.restore();
};
T.TOOL_EXT.holoTrident = (g, col, gl = 0) => {
  if (gl) halo(g, 0, 250, 170, HVIO, 0.36 * gl);
  limb(g, [[0, -60], [0, 200]], 12, CHROME, 5); for (const [yy, c] of [[-30, HPINK], [70, HVIO], [170, HGOLD]]) line(g, [[-7, yy], [7, yy]], 5, c);
  poly(g, [[-40, 196], [40, 196], [34, 212], [-34, 212]]); ink(g, CHROME, 5); ell(g, 0, 204, 6, 6); g.fillStyle = HPINK; g.fill();
  for (const [px, c] of [[-34, HPINK], [0, HVIO], [34, HGOLD]]) { const L = px ? 0 : 22, pts = [[px - 9, 214], [px + 9, 214], [px + 7, 262 + L], [px, 288 + L], [px - 7, 262 + L]];
    if (gl) glow(g, c, 18, () => { poly(g, pts); g.fillStyle = alpha(c, 0.45); g.fill(); });
    poly(g, pts); g.fillStyle = alpha(c, 0.55); g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
};
// holo visor band (Alisa)
const holoVisor = view => (g, lw) => {
  const pts = view === 'side' ? [[-30, -70], [72, -66], [74, -40], [-30, -44]] : [[-76, -72], [76, -72], [76, -44], [-76, -44]];
  poly(g, pts); g.fillStyle = holoFill(g, pts[0][0], 0, pts[1][0], 0, 0.45); g.fill(); g.save(); poly(g, pts); g.clip(); scan(g, -90, -74, 90, -42, 7); g.restore();
  poly(g, pts); g.lineWidth = 3.5; g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  const ex = view === 'side' ? -38 : 80; ell(g, ex, -56, 10, 14); ink(g, CHROME_SH, lw * 0.6); ell(g, ex, -56, 4, 5); g.fillStyle = HPINK; g.fill();
};
const holoPanels = (g, o) => {
  if (o.view === 'side') { poly(g, [[-8, -112], [34, -110], [36, -62], [-6, -60]]); g.fillStyle = holoFill(g, -8, -112, 36, -60); g.fill(); g.save(); poly(g, [[-8, -112], [34, -110], [36, -62], [-6, -60]]); g.clip(); scan(g, -10, -112, 40, -58, 8); g.restore(); poly(g, [[-8, -112], [34, -110], [36, -62], [-6, -60]]); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
    clipped(g, o, () => { line(g, [[-60, -40], [60, -46]], 6, alpha(HVIO, 0.7)); }); }
  else { const hw = o.hw, P = [[-hw * 0.56, -322], [hw * 0.56, -322], [hw * 0.6, -250], [-hw * 0.6, -250]];
    poly(g, P); g.fillStyle = holoFill(g, -hw, -322, hw, -250); g.fill(); g.save(); poly(g, P); g.clip(); scan(g, -hw, -322, hw, -250, 8); g.restore(); poly(g, P); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
    T.star4(g, 0, -286, 12, '#ffffff'); }
};
const hoverAnkle = (g, o) => { const w = (o.w || 30) + 10, L = o.len || 64; if (o.back) return; g.save(); glow(g, HPINK, 12, () => { g.beginPath(); g.ellipse(0, L * 0.9, w / 2 + 2, 6, 0, 0, Math.PI * 2); g.strokeStyle = HPINK; g.lineWidth = 4; g.stroke(); }); g.restore(); };
const holoCuff = (g, o) => { const w = o.w + 6, L = o.len; poly(g, [[-w / 2, L * 0.62], [w / 2, L * 0.62], [w / 2, L * 0.88], [-w / 2, L * 0.88]]); ink(g, o.back ? CHROME_SH : CHROME, o.lw * 0.7); if (!o.back) glow(g, HVIO, 10, () => line(g, [[-w / 2 + 5, L * 0.75], [w / 2 - 5, L * 0.75]], 4, HVIO)); };
// Ilya: shimmering cloak stripes + small drone
const holoCloak = (g, o) => {
  if (o.view === 'side') clipped(g, o, () => { for (let k = -3; k < 5; k++) { g.save(); g.globalAlpha = 0.5; line(g, [[-80 + k * 34, 10], [-20 + k * 34, -140]], 14, [HPINK, HVIO, HGOLD][(k + 3) % 3]); g.restore(); } });
  else clipped(g, o, () => { for (let k = -5; k < 6; k++) { g.save(); g.globalAlpha = 0.45; line(g, [[-160 + k * 40, -90], [-60 + k * 40, -340]], 16, [HPINK, HVIO, HGOLD][(k + 6) % 3]); g.restore(); } });
};
function drone(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sd of [-1, 1]) { line(g, [[sd * 14, -6], [sd * 34, -14]], 5, INK); g.save(); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(sd * 36, -18, 20, 4, 0, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.restore(); g.beginPath(); g.ellipse(sd * 36, -18, 20, 4, 0, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
  poly(g, [[-20, -12], [20, -12], [16, 12], [-16, 12]]); ink(g, CHROME, 4); ell(g, 0, 0, 7, 7); g.fillStyle = HPINK; g.fill(); glow(g, HPINK, 12, () => { ell(g, 0, 0, 3, 3); g.fillStyle = '#ffffff'; g.fill(); });
  g.save(); g.globalAlpha = 0.35; poly(g, [[-8, 12], [8, 12], [22, 54], [-22, 54]]); g.fillStyle = holoFill(g, 0, 12, 0, 54, 0.9); g.fill(); g.restore();
  g.restore();
}
const droneBack = (g, o) => { if (o.view === 'side') drone(g, -96, -200, 1.4); else drone(g, -o.hw - 80, -430, 1.4); };
const ALISA_HOLO = { ...A.ALISA, hood: CHROME, hoodSh: CHROME_SH, hoodHi: '#ffffff', pants: '#dfe3ee', pantsSh: '#b4bccc', shoe: '#ffffff', sole: HPINK, tie: HVIO };
const ILYA_HOLO = { ...T.CLOAK, hood: '#f4f5fa', hoodSh: '#c8cdda', hoodHi: '#ffffff', pants: '#d8dce8', pantsSh: '#b0b8c8', shoe: '#e8ecf4', sole: HPINK, skin: '#dfe3ee', skinSh: '#b8c0d0' };
const SONYA_BUILD = { ...SO.SONYA, hood: STREET, hoodSh: '#d86a10', hoodHi: '#ffb060', pants: '#3a5a8a', pantsSh: '#2a4268', shoe: '#8a5a2c', sole: '#3a2a1a' };

// ---------- за діаманти: домашній Сава (футболка, шорти, махровий халат з капюшоном-єнотом) ----------
const ROBE = '#8c929c', ROBE_SH = '#6e747e', ROBE_HI = '#aeb4be', ROBE_DK = '#4e545e';
const terry = (g, x0, y0, x1, y1) => { g.save(); g.fillStyle = alpha(ROBE_HI, 0.75); for (let y = y0; y < y1; y += 9) for (let x = x0 + ((y / 9) % 2) * 4.5; x < x1; x += 9) { g.beginPath(); g.arc(x, y, 1.7, 0, Math.PI * 2); g.fill(); } g.restore(); };
// the hood itself is the raccoon head (like a kids' animal robe): ears on the hood, mask and eyes on its brow, snout over the face
const raccoonHood = view => (g, lw) => {
  const side = view === 'side', fx = side ? 18 : 0, rx = side ? 62 : 74;
  const ear = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); poly(g, [[-26, 10], [0, -42], [26, 10]]); ink(g, ROBE_DK, lw); poly(g, [[-14, 4], [0, -24], [14, 4]]); g.fillStyle = '#ffb0c0'; g.fill(); g.restore(); };
  if (side) { ear(-58, -128, -0.5); ear(4, -150, 0.15); } else { ear(-70, -128, -0.35); ear(70, -128, 0.35); }
  for (const sd of side ? [-1] : [-1, 1]) { const x0 = side ? -96 : sd * 96; poly(g, [[x0, 0], [x0 + sd * 26, 12], [x0 + sd * 10, 22], [x0 + sd * 30, 36], [x0 + sd * 4, 42], [x0 + sd * 16, 58], [x0 - sd * 14, 52]]); ink(g, '#f4f1ea', lw * 0.8); }
  const outer = () => { g.beginPath();
    if (side) { g.moveTo(-104, 40); g.quadraticCurveTo(-112, -120, -20, -150); g.quadraticCurveTo(70, -160, 96, -70); g.quadraticCurveTo(102, -30, 88, 6); g.lineTo(64, 72); g.lineTo(-60, 86); g.closePath(); }
    else { g.moveTo(-104, 60); g.quadraticCurveTo(-118, -126, 0, -152); g.quadraticCurveTo(118, -126, 104, 60); g.lineTo(70, 86); g.lineTo(-70, 86); g.closePath(); } };
  outer(); g.ellipse(fx, 22, rx, 72, 0, 0, Math.PI * 2, true);
  g.fillStyle = ROBE; g.fill('evenodd'); g.save(); g.clip('evenodd'); terry(g, -120, -160, 120, 90);
  g.beginPath(); g.ellipse(fx, 22, rx + 10, 82, 0, 0, Math.PI * 2); g.strokeStyle = ROBE_DK; g.lineWidth = 12; g.stroke();
  // forehead stripe + black mask band across the brow of the hood
  if (side) { poly(g, [[-20, -150], [-4, -150], [10, -96], [-8, -96]]); g.fillStyle = ROBE_DK; g.fill(); }
  else { poly(g, [[-9, -152], [9, -152], [7, -96], [-7, -96]]); g.fillStyle = ROBE_DK; g.fill(); }
  g.restore();
  if (side) { blob(g, [[22, -104], [60, -112], [98, -96], [100, -70], [64, -66], [26, -76]]); ink(g, '#2e3238', lw * 0.7);
    blob(g, [[34, -118], [58, -126], [76, -114], [56, -108]]); g.fillStyle = '#f4f1ea'; g.fill();
    ell(g, 64, -88, 12, 12); ink(g, '#ffffff', 3); ell(g, 67, -87, 7, 8); g.fillStyle = '#1b1424'; g.fill(); ell(g, 69, -90, 2.5, 2.5); g.fillStyle = '#ffffff'; g.fill();
    blob(g, [[80, -70], [104, -70], [112, -54], [96, -44], [80, -50]]); ink(g, '#f4f1ea', lw * 0.7); ell(g, 108, -60, 7, 6); g.fillStyle = '#1b1424'; g.fill(); }
  else { blob(g, [[-80, -84], [-40, -106], [0, -94], [40, -106], [80, -84], [64, -62], [0, -70], [-64, -62]]); ink(g, '#2e3238', lw * 0.7);
    for (const sd of [-1, 1]) { blob(g, [[sd * 14, -118], [sd * 34, -126], [sd * 58, -114], [sd * 40, -106]]); g.fillStyle = '#f4f1ea'; g.fill();
      ell(g, sd * 36, -86, 12, 12); ink(g, '#ffffff', 3); ell(g, sd * 36 + 2, -85, 7, 8); g.fillStyle = '#1b1424'; g.fill(); ell(g, sd * 36 + 4, -88, 2.5, 2.5); g.fillStyle = '#ffffff'; g.fill(); }
    blob(g, [[-22, -72], [0, -78], [22, -72], [18, -50], [0, -44], [-18, -50]]); ink(g, '#f4f1ea', lw * 0.7); ell(g, 0, -64, 9, 6); g.fillStyle = '#1b1424'; g.fill(); ell(g, -3, -66, 3, 2); g.fillStyle = '#ffffff'; g.fill(); }
  outer(); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  g.beginPath(); g.ellipse(fx, 22, rx, 72, 0, 0, Math.PI * 2); g.lineWidth = lw * 0.8; g.stroke();
};
// open robe: the whole football shirt (blue and white stripes) and the shorts show between the flaps
const homeRobe = (g, o) => {
  // smooth blue-white marble: blue base plus soft white and deep-blue clouds at fixed pseudo-random spots
  const stripes = (x0, x1, y0, y1) => { const w = x1 - x0, h = y1 - y0; g.fillStyle = '#3a76e0'; g.fillRect(x0, y0, w, h);
    const spots = [[0.2, 0.2, 0.38, '#ffffff'], [0.8, 0.35, 0.34, '#ffffff'], [0.45, 0.55, 0.4, '#1f4aa8'], [0.75, 0.85, 0.32, '#ffffff'], [0.1, 0.75, 0.36, '#1f4aa8'], [0.55, 0.0, 0.3, '#1f4aa8'], [0.35, 0.95, 0.28, '#ffffff']];
    for (const [fx, fy, fr, c] of spots) { const cx = x0 + fx * w, cy = y0 + fy * h, r = fr * Math.max(w, h); const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, c); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x0, y0, w, h); } };
  if (o.view === 'side') {
    clipped(g, o, () => { stripes(-60, 64, -130, 4); poly(g, [[4, -128], [24, -128], [14, -110]]); g.fillStyle = '#1f4aa8'; g.fill(); });
    const P = [[-62, -130], [-30, -130], [-34, -40], [-44, 40], [-74, 40]]; poly(g, P); ink(g, ROBE, o.lw); g.save(); poly(g, P); g.clip(); terry(g, -76, -130, -28, 42); g.restore();
    line(g, [[-30, -128], [-34, -40], [-44, 38]], 8, ROBE_HI);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { stripes(-hw - 16, hw + 16, -340, -150); poly(g, [[-18, -336], [18, -336], [0, -306]]); g.fillStyle = '#1f4aa8'; g.fill(); line(g, [[-20, -334], [0, -304], [20, -334]], 5, '#ffffff'); });
    for (const sd of [-1, 1]) { const P = [[sd * (hw + 10), -342], [sd * hw * 0.66, -342], [sd * hw * 0.74, -250], [sd * hw * 0.9, -146], [sd * (hw + 30), -146]];
      poly(g, P); ink(g, sd < 0 ? ROBE : ROBE_SH, o.lw); g.save(); poly(g, P); g.clip(); terry(g, -hw - 34, -342, hw + 34, -144); g.restore();
      line(g, [[sd * hw * 0.66, -340], [sd * hw * 0.74, -250], [sd * hw * 0.9, -148]], 9, ROBE_HI);
      poly(g, [[sd * hw * 0.9 + sd * 2, -206], [sd * (hw + 22), -206], [sd * (hw + 24), -170], [sd * hw * 0.94 + sd * 2, -170]]); ink(g, ROBE_SH, o.lw * 0.5); }
  }
};
const robeBack = (g, o) => {
  if (o.view === 'side') { const P = [[-64, -128], [6, -128], [20, 40], [-78, 44]]; poly(g, P); ink(g, ROBE_SH, o.lw); g.save(); poly(g, P); g.clip(); terry(g, -80, -130, 22, 46); g.restore(); }
  else { const P = [[-o.hw - 10, -340], [o.hw + 10, -340], [o.hw + 30, -146], [-o.hw - 30, -146]]; poly(g, P); ink(g, ROBE_SH, o.lw); }
};
const robeCuff = (g, o) => { const w = o.w + 8, L = o.len; poly(g, [[-w / 2, L * 0.68], [w / 2, L * 0.68], [w / 2 + 2, L * 0.9], [-w / 2 - 2, L * 0.9]]); ink(g, o.back ? ROBE_SH : ROBE_HI, o.lw * 0.6); };
const SAVA_HOME = { ...T.SAVA, hood: ROBE, hoodSh: ROBE_SH, hoodHi: ROBE_HI, pants: '#e4e7ec', pantsSh: '#c4c9d2', boot: T.SAVA.skin, bootSh: T.SAVA.skinSh, shoe: '#c8ccd6', sole: '#8a909a' };

const SAVA_QUIET = { ...T.SAVA, hood: '#3e5260', hoodSh: '#2c3c48', hoodHi: '#5f7a88', pants: '#344450', pantsSh: '#26333e', shoe: '#26323c', sole: QTEAL };

// ---------- skins ----------
function skin(hero, world, name, price, desc, opt, perView = {}) {
  return { hero, world, name, price, desc, side: { ...opt, ...(perView.side || {}) }, front: { ...opt, ...(perView.front || {}) } };
}
const H = fn => ({ side: { headExtra: fn('side') }, front: { headExtra: fn('front') } });

export const SKINS3 = {
  sava_quiet: skin('sava', 5, 'Сава-Сторож тиші', 25, 'Обладунки з темного сланцю зі світними бірюзовими цятками, шолом з вусиками-сенсорами, меч із блакитним полум\'ям.',
    { colors: SAVA_QUIET, cape: '#5a636e', trim: QTEAL, gem: QFLAME, tool: 'quietFlameSword', glow: 0.9, torsoExtra: quietChest, armExtra: quietBracer, legExtra: quietKnee }, H(quietHelm)),
  ilya_quiet: skin('ilya', 5, 'Ілюша-Тінь глибин', 25, 'Сірий плащ із бірюзовими смугами і світними цятками, на капюшоні вусики-сенсори, очі світяться бірюзовим, тризуб із блакитним вогнем.',
    { colors: ILYA_QUIET, cloakBack: '#4a525c', cloakTrim: true, trim: QTEAL, tool: 'quietTrident', glow: 0.9, torsoExtra: quietCloak, armExtra: quietBracer, legExtra: quietKnee,
      hoodPal: { hood: '#5e6772', rim: 'rgba(58,240,216,.6)', trim: QTEAL, face: ['#03100f', '#071a1a', '#0e2a2a'], glow: ['rgba(230,255,250,.9)', 'rgba(58,240,216,.22)', 'rgba(58,240,216,0)'] } }, H(quietHood)),
  marik_skate: skin('marik', 6, 'Марік-Скейтер', 20, 'Зелене худі з кишенею, джинсові шорти, кепка козирком назад, наколінники, скейт за спиною.',
    { colors: MARIK_SKATE, theme: { ORANGE: '#5aa848', ORANGE_SH: '#3e7e32', WHITE: '#ffd23f', BAND: '#ff5a3a' }, torsoExtra2: skaterHoodie, legExtra2: padKnee(), backExtra: skateBack },
    { side: { headExtra: capBack('#ff5a3a', '#c83a22')('side') }, front: { headExtra: capBack('#ff5a3a', '#c83a22')('front') } }),
  sonya_build: skin('sonya', 6, 'Соня-Будівельниця', 20, 'Помаранчевий жилет зі світними смугами, жовта каска з ліхтариком, молоток на поясі, робочі черевики.',
    { colors: SONYA_BUILD, theme: { TEAL: STREET, TEAL_SH: '#d86a10', TEAL_HI: '#ffb060', YEL: REFL, NEON: '#ffc21a', CHAR: '#3a5a8a' }, torsoExtra2: builderVest },
    { side: { headExtra2: hardHat('side') }, front: { headExtra2: hardHat('front') } }),
  sava_lava: skin('sava', 7, 'Сава-Вождь вулкана', 30, 'Обладунки з чорного каменю з лавовими тріщинами, маска-тотем із пір\'ям на лобі, намисто з іклів, вогняний спис.',
    { colors: SAVA_LAVA, cape: '#c8401a', trim: LAVA, gem: LAVA_HI, tool: 'lavaSpear', glow: 0.9, torsoExtra: lavaChest, armExtra: lavaArm, legExtra: lavaKnee }, H(totemMask)),
  ira_tropic: skin('ira', 7, 'Іра-Тропічна', 20, 'Зелене пончо з листя, вінок із квітів на кепці, світлі шорти, жовті кеди і папуга на плечі.',
    { colors: IRA_TROP, theme: { CAMEL: '#3a9a3a', CAMEL_SH: '#2a7a2e', CAMEL_HI: '#6ac05a', LINING: '#ffd23f', HEART: '#ff3a6a', DENIM: '#f4efe4', CAP: '#f4e2a0', CAP_SH: '#d8c070', BAG: '#ff8ac8', GOLD: '#ffd23f' }, torsoExtra2: tropicPoncho },
    { side: { headExtra2: wreath('side') }, front: { headExtra2: wreath('front') } }),
  alisa_holo: skin('alisa', 8, 'Голо-Аліса', 25, 'Біла куртка зі скла і хрому з голо-панелями, що переливаються рожевим, фіолетовим і золотим, голо-візор, ховер-кеди, голо-меч і голо-мікрофон.',
    { colors: ALISA_HOLO, trim: HPINK, gem: HGOLD, skirt: '#dfe3ee', tool: 'holoSword', backTool: 'holoMic', tool2: 'holoMic', glow: 0.8, torsoExtra: holoPanels, armExtra: holoCuff, legExtra: hoverAnkle }, H(holoVisor)),
  ilya_holo: skin('ilya', 8, 'Голо-Ілюша', 30, 'Білий плащ мерехтить, як голограма, очі світяться рожевим, тризуб із голо-ліній, біля плеча літає маленький дрон.',
    { colors: ILYA_HOLO, cloakBack: '#d8dce8', cloakTrim: true, trim: HVIO, tool: 'holoTrident', glow: 0.9, torsoExtra: holoCloak, armExtra: holoCuff, backExtra: droneBack,
      hoodPal: { hood: '#f4f5fa', rim: 'rgba(167,123,255,.6)', trim: HPINK, face: ['#1a0a2a', '#120820', '#24123a'], glow: ['rgba(255,240,250,.95)', 'rgba(255,106,213,.3)', 'rgba(255,106,213,0)'] } }),
  sava_home: skin('sava', 'gems', 'Сава-Єнот', 5, 'Синьо-біла футбольна футболка, світло-сірі шорти, сірий махровий халат з капюшоном, на капюшоні голова єнота.',
    { colors: SAVA_HOME, armor: false, jersey: true, shorts: true, cape: null, tool: 'sword', torsoExtra: homeRobe, backExtra: robeBack, armExtra: robeCuff }, { ...H(raccoonHood), front: { headExtra: raccoonHood('front'), outfit: 'hoodie' } }),
};
export const WORLD_LABEL = { gems: 'За діаманти', 5: 'Тихе місто', 6: 'Мегаполіс', 7: 'Джунглі й вулкан', 8: 'Кіберпанк' };
export const SKIN_LIST = Object.keys(SKINS3);
export function drawSkin(key, view, g, o) { const sk = SKINS3[key]; return BASE[sk.hero][view](g, { ...sk[view], ...o }); }
