// engine/front.js — front views of the anime heroes (Ilyusha, Sava) matching the side rig in toon.js.
import { E, linGrad, radGrad } from '/engine/core.js';
import * as T from '/engine/toon.js';
const { poly, blob, ell, ink, line, limb, INK } = T;

export function faceFront(g, C, o) {
  const { expr = 'smile', lw = 6, hair = 'short' } = o;
  // back hair (bowl reaches the ears)
  if (hair === 'bowl') { blob(g, [[-76, -20], [-80, 14], [-68, 22], [68, 22], [80, 14], [76, -20]]); ink(g, C.hairSh, lw); }
  if (hair === 'quiff') { blob(g, [[-70, -40], [-74, -6], [-64, 4], [64, 4], [74, -6], [70, -40]]); ink(g, C.hairSh, lw); }
  if (T.HAIR_EXT[hair] && T.HAIR_EXT[hair].frontBack) T.HAIR_EXT[hair].frontBack(g, C, lw, o);
  if (hair === 'pony') { const sw = o.sway || 0; blob(g, [[-74, -30], [-82, 40], [-70, 96], [-48, 70], [48, 70], [70, 96], [82, 40], [74, -30]]); ink(g, C.hairSh, lw);
    const tail = [[30, -96], [84, -112], [126 + sw, -70], [134 + sw, 30], [124 + sw, 150], [100 + sw, 210], [96 + sw, 140], [100 + sw, 40], [84, -40], [50, -70]]; blob(g, tail); ink(g, C.hair, lw);
    g.save(); blob(g, tail); g.clip(); g.strokeStyle = C.hairHi; g.lineWidth = 6; g.beginPath(); g.moveTo(80, -96); g.quadraticCurveTo(120 + sw, -40, 112 + sw, 120); g.stroke(); g.restore(); }
  // ears
  for (const sd of [-1, 1]) { ell(g, sd * 66, 10, 13, 17); ink(g, C.skin, lw * 0.8); line(g, [[sd * 68, 4], [sd * 64, 14]], 3, C.skinSh); }
  blob(g, [[0, -76], [50, -66], [66, -16], [62, 24], [42, 56], [0, 72], [-42, 56], [-62, 24], [-66, -16], [-50, -66]]); ink(g, C.skin, lw);
  g.fillStyle = 'rgba(255,120,120,.28)'; for (const sd of [-1, 1]) { ell(g, sd * 40, 30, 13, 7); g.fill(); }
  const eye = (x, y, rx, ry, CC = C) => {
    ell(g, x, y, rx, ry); g.fillStyle = '#fff'; g.fill(); g.save(); ell(g, x, y, rx, ry); g.clip();
    const ix = x, iy = y + ry * 0.12; ell(g, ix, iy, rx * 0.8, ry * 0.86); g.fillStyle = linGrad(g, 0, iy - ry, 0, iy + ry, [CC.irisDk, CC.iris, CC.irisHi || '#a8d4ff']); g.fill();
    ell(g, ix, iy, rx * 0.42, ry * 0.5); g.fillStyle = '#10142a'; g.fill();
    if (CC.veins) { g.strokeStyle = CC.veins; g.lineWidth = 1.5; for (let v = 0; v < 9; v++) { const a = (v / 9) * Math.PI * 2 + 0.3; g.beginPath(); g.moveTo(ix + Math.cos(a) * rx * 0.36, iy + Math.sin(a) * ry * 0.42); g.lineTo(ix + Math.cos(a + 0.12) * rx * 0.74, iy + Math.sin(a + 0.12) * ry * 0.8); g.stroke(); } }
    ell(g, ix - rx * 0.3, iy - ry * 0.38, rx * 0.34, ry * 0.26); g.fillStyle = '#fff'; g.fill(); ell(g, ix + rx * 0.32, iy + ry * 0.42, rx * 0.14, ry * 0.1); g.fill(); if (CC.sparkle) T.star4(g, ix + rx * 0.22, iy - ry * 0.1, rx * 0.42, CC.sparkle === true ? '#ffffff' : CC.sparkle, 0.2); g.restore();
    g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.lineWidth = lw * 0.5; ell(g, x, y, rx, ry); g.stroke();
    if (C.lashes) { const sd = Math.sign(x) || 1; line(g, [[x + sd * rx * 0.75, y - ry * 0.7], [x + sd * rx * 1.3, y - ry * 1.0]], lw * 0.7, INK); line(g, [[x + sd * rx * 0.98, y - ry * 0.35], [x + sd * rx * 1.5, y - ry * 0.5]], lw * 0.7, INK); }
    if (C.liner) { const sd = Math.sign(x) || 1; g.strokeStyle = INK; g.lineWidth = lw * 2.3; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, rx + 2, ry + 2, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); line(g, [[x + sd * rx * 0.95, y - ry * 0.3], [x + sd * rx * 1.6, y - ry * 0.72]], lw * 1.5, INK); g.lineWidth = lw * 0.9; g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  };
  if (o.eyes === 'round') for (const ex of [-26, 26]) { ell(g, ex, 0, 19, 24); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); ell(g, ex, 3, 5, 6); g.fillStyle = '#10142a'; g.fill(); }
  else if (o.eyes === 'gold') { const GC = { ...C, iris: '#ffc21a', irisDk: '#8a5200', irisHi: '#fff6b0', veins: null }; eye(-26, 2, 16, 22, GC); eye(26, 2, 16, 22, GC);
    for (const ex of [-26, 26]) { const sx = ex - 6, sy = -6, r = 11; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(sx, sy - r); g.lineTo(sx + 3, sy - 3); g.lineTo(sx + r, sy); g.lineTo(sx + 3, sy + 3); g.lineTo(sx, sy + r); g.lineTo(sx - 3, sy + 3); g.lineTo(sx - r, sy); g.lineTo(sx - 3, sy - 3); g.closePath(); g.fill(); } }
  else { eye(-26, 2, 15, 21); eye(26, 2, 15, 21); }
  if (o.brows === 'up') { line(g, [[-42, -40], [-14, -46]], 5, C.brow); line(g, [[14, -46], [42, -40]], 5, C.brow); }
  else if (o.brows === 'sly') { line(g, [[-42, -30], [-12, -17]], 6, C.brow); line(g, [[12, -17], [42, -30]], 6, C.brow); }
  else { line(g, [[-40, -28], [-14, -31]], 5, C.brow); line(g, [[14, -31], [40, -28]], 5, C.brow); }
  line(g, [[-2, 24], [3, 29]], 3, C.skinSh);
  const my = 44;
  if (expr === 'o') { ell(g, 0, my + 2, 8, 10); ink(g, C.mouth, lw * 0.7); }
  else if (expr === 'smirkL' || expr === 'smirkR') { const d = expr === 'smirkR' ? 1 : -1; g.beginPath(); g.moveTo(-16 * d, my + 1); g.lineTo(6 * d, my + 4); g.quadraticCurveTo(18 * d, my + 3, 24 * d, my - 13); g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.lineCap = 'round'; g.stroke(); g.lineCap = 'butt'; line(g, [[23 * d, my - 18], [28 * d, my - 8]], 3, C.skinSh); }
  else if (expr === 'grin') { g.beginPath(); g.moveTo(-15, my - 3); g.quadraticCurveTo(0, my + 22, 15, my - 3); g.closePath(); ink(g, C.mouth, lw * 0.7); g.fillStyle = '#fff'; g.fillRect(-11, my - 3, 22, C.braces ? 8 : 4); if (C.braces) T.braces(g, 0, my + 1, 10, lw, C.braces); }
  else { g.beginPath(); g.moveTo(-12, my - 2); g.quadraticCurveTo(0, my + 9, 12, my - 2); g.strokeStyle = INK; g.lineWidth = lw * 0.8; g.stroke(); }
  // front hair
  const W = (i) => 0;
  if (hair === 'quiff') { quiffFront(g, C, lw); return; }
  if (T.HAIR_EXT[hair] && T.HAIR_EXT[hair].front) { T.HAIR_EXT[hair].front(g, C, lw, o); return; }
  let pts;
  if (hair === 'pony') pts = [[-74, 40], [-78, -30], [-60, -66], [-28, -86], [0, -92], [30, -86], [60, -66], [78, -30], [74, 40], [64, 30], [62, -10], [54, -28], [46, -16], [36, -36], [22, -22], [8, -40], [-8, -26], [-22, -42], [-38, -28], [-52, -40], [-62, -10], [-64, 30]];
  else if (hair === 'bowl') pts = [[-76, 16], [-80, -28], [-64, -64], [-30, -84], [6, -88], [38, -82], [66, -62], [80, -28], [76, 16], [66, 16], [62, -6], [54, -18], [44, -12], [36, -22], [26, -14], [16, -24], [4, -16], [-6, -26], [-18, -18], [-30, -26], [-40, -18], [-52, -22], [-62, -6], [-66, 16]];
  else pts = [[-72, 0], [-76, -34], [-58, -66], [-28, -86], [0, -92], [28, -86], [58, -66], [76, -34], [72, 0], [62, -16], [52, -30], [42, -22], [30, -36], [18, -26], [6, -38], [-6, -26], [-18, -38], [-30, -24], [-42, -34], [-54, -22], [-64, -14]];
  poly(g, pts); ink(g, C.hair, lw); g.save(); poly(g, pts); g.clip();
  g.fillStyle = C.hairSh; g.fillRect(40, -110, 70, 150);
  if (hair === 'bowl') { g.strokeStyle = C.hairSh; g.lineWidth = 3; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(-30 + k * 12, -80); g.lineTo(k * 17 + 6, -26); g.stroke(); } }
  g.strokeStyle = C.hairHi; g.lineWidth = 9; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(-6, -60, 52, 20, 0, Math.PI * 1.1, Math.PI * 1.8); g.stroke(); g.restore();
  poly(g, pts); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
  if (hair === 'pony') { poly(g, [[28, -100], [52, -108], [56, -86], [32, -80]]); ink(g, C.tie || '#ff4fb0', lw * 0.8); }
}

// Марік's rounded quiff, front view
export function quiffFront(g, C, lw = 6) {
  const pts = [[-64, -2], [-72, -32], [-66, -60], [-44, -78], [-16, -88], [14, -96], [44, -92], [66, -78], [74, -56], [70, -30], [64, -2],
    [58, -20], [50, -38], [40, -30], [30, -44], [16, -36], [4, -48], [-10, -38], [-24, -48], [-36, -34], [-48, -42], [-56, -20]];
  blob(g, pts); ink(g, C.hair, lw); g.save(); blob(g, pts); g.clip();
  g.fillStyle = C.hairSh; g.fillRect(44, -140, 70, 180);
  g.strokeStyle = C.hairSh; g.lineWidth = 4; for (const [x0, y0, cx, cy, x1, y1] of [[-48, -50, -38, -78, 0, -88], [-24, -50, -10, -82, 34, -92], [4, -50, 22, -76, 58, -80]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
  g.strokeStyle = C.hairHi; g.lineWidth = 9; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(-42, -64); g.quadraticCurveTo(-8, -90, 34, -88); g.stroke(); g.restore();
  blob(g, pts); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
}

// o: { x, y, s, colors, hair, outfit: 'hoodie'|'armor'|'cloak', tool: 'sword'|'trident'|'mace'|null, bulk, crown, cape, expr }
export function heroFront(g, o) {
  const { x, y, s = 1, lw = 6, outfit = 'hoodie', bulk = 1, t = 0 } = o, C = o.colors || T.ILYA;
  const hw = 58 * bulk, legW = 48 * Math.min(1.15, bulk) * (o.legBulk || 1), LX = 190 * ((o.legK || 1) - 1), TR = o.trim || '#ffd23f';
  g.save(); g.translate(x, y); g.scale(s * 0.87, s * 0.87);
  if (o.shadow !== false) { g.fillStyle = 'rgba(30,20,60,.2)'; ell(g, 0, 0, 110 * bulk, 16); g.fill(); }
  // cape behind
  if (o.cape) { const ct = -330 + (o.sit ? 80 : 0), cb = o.sit ? -100 : -24; poly(g, [[-hw - 4, ct], [hw + 4, ct], [hw + 26, cb], [-hw - 26, cb]]); ink(g, o.cape, lw); g.fillStyle = 'rgba(0,0,0,.18)'; poly(g, [[hw - 10, ct + 10], [hw + 4, ct], [hw + 26, cb], [hw + 4, cb]]); g.fill(); }
  if (outfit === 'cloak') { poly(g, [[-hw - 20, -330], [hw + 20, -330], [hw + 46, -70], [-hw - 46, -70]]); ink(g, o.cloakBack || '#1d1930', lw); }
  if (o.backExtra) o.backExtra(g, { bulk, lw, t, view: 'front', hw });
  if (o.sit) {
    for (const sd of [-1, 1]) { const lx = sd * (legW / 2 + 2);
      poly(g, [[lx - legW / 2, -70], [lx + legW / 2, -70], [lx + legW / 2 - 4, -24], [lx - legW / 2 + 4, -24]]); ink(g, sd > 0 ? C.pantsSh : C.pants, lw);
      poly(g, [[lx - legW / 2 - 8, -30], [lx + legW / 2 + 8, -30], [lx + legW / 2 + 10, 0], [lx - legW / 2 - 10, 0]]); ink(g, C.shoe, lw); g.fillStyle = C.sole; g.fillRect(lx - legW / 2 - 8, -10, legW + 16, 8); }
    g.translate(0, 80);
  } else
  for (const sd of [-1, 1]) { const lx = sd * (legW / 2 + 2), LO = o.legOff ? o.legOff[sd < 0 ? 0 : 1] : null; if (LO) { g.save(); g.translate(LO[0], -LO[1]); }
    poly(g, [[lx - legW / 2, -190 - LX], [lx + legW / 2, -190 - LX], [lx + legW / 2 - 4, -24], [lx - legW / 2 + 4, -24]]); ink(g, sd > 0 ? C.pantsSh : C.pants, lw);
    if (o.shorts) { const sk = sd > 0 ? C.skinSh : C.skin, bt = sd > 0 ? (C.bootSh || '#0c0c10') : (C.boot || '#18181e');
      poly(g, [[lx - legW / 2 + 2, -132], [lx + legW / 2 - 2, -132], [lx + legW / 2 - 3, -96], [lx - legW / 2 + 3, -96]]); ink(g, sk, lw);
      poly(g, [[lx - legW / 2 - 3, -100], [lx + legW / 2 + 3, -100], [lx + legW / 2 - 1, -24], [lx - legW / 2 + 1, -24]]); ink(g, bt, lw);
      poly(g, [[lx - legW / 2 - 7, -108], [lx + legW / 2 + 7, -108], [lx + legW / 2 + 5, -90], [lx - legW / 2 - 5, -90]]); ink(g, bt, lw * 0.8); }
    if (o.legExtra) { const ky = -112 - LX * 0.5; g.save(); g.translate(lx, ky); o.legExtra(g, { lw, back: sd > 0, view: 'front', len: 88 + LX * 0.5, w: legW }); g.restore(); }
    if (outfit === 'armor') { const ky = -98 - LX * 0.5; poly(g, [[lx - legW / 2 - 2, ky - 12], [lx + legW / 2 + 2, ky - 12], [lx + legW / 2 + 2, ky + 12], [lx - legW / 2 - 2, ky + 12]]); ink(g, C.hoodHi, lw * 0.8); }
    poly(g, [[lx - legW / 2 - 8, -30], [lx + legW / 2 + 8, -30], [lx + legW / 2 + 10, 0], [lx - legW / 2 - 10, 0]]); ink(g, C.shoe, lw); g.fillStyle = C.sole; g.fillRect(lx - legW / 2 - 8, -10, legW + 16, 8); if (o.shoeExtra) { g.save(); g.translate(lx, 0); o.shoeExtra(g, { lw, back: sd > 0, view: 'front', w: legW }); g.restore(); } if (LO) g.restore(); }
  if (LX) g.translate(0, -LX);
  // torso
  const tor = [[-hw, -330], [hw, -330], [hw * 0.92, -180], [-hw * 0.92, -180]];
  if (outfit === 'cloak') { poly(g, [[-hw - 12, -335], [hw + 12, -335], [hw + 30, -90], [-hw - 30, -90]]); ink(g, C.hood, lw); line(g, [[0, -330], [0, -100]], 4, o.trim && o.cloakTrim ? o.trim : C.hoodSh); if (o.cloakTrim) { line(g, [[-hw - 28, -96], [hw + 28, -96]], 7, o.trim || '#ffd23f'); for (const sd of [-1, 1]) line(g, [[sd * (hw + 12), -333], [sd * (hw + 29), -98]], 6, o.trim || '#ffd23f'); } }
  else { poly(g, tor); ink(g, C.hood, lw); g.save(); poly(g, tor); g.clip(); g.fillStyle = C.hoodSh; g.fillRect(hw * 0.5, -340, hw, 170); g.restore(); poly(g, tor); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
  if (outfit === 'hoodie') {
    poly(g, [[-32, -330], [32, -330], [20, -312], [-20, -312]]); ink(g, C.hoodSh, lw * 0.8); line(g, [[0, -312], [0, -190]], 3, C.hoodHi);
    for (const sd of [-1, 1]) line(g, [[sd * 12, -318], [sd * 14, -276]], 3, '#f2f2f2');
    poly(g, [[-38, -240], [38, -240], [44, -196], [-44, -196]]); ink(g, C.hoodSh, lw * 0.7);
    poly(g, [[-hw * 0.92, -194], [hw * 0.92, -194], [hw * 0.92, -178], [-hw * 0.92, -178]]); ink(g, C.hoodSh, lw * 0.7);
  }
  if (outfit === 'armor') {
    // diamond texture + gold trim cross
    g.save(); poly(g, tor); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = -3; i <= 3; i++) for (let j = 0; j < 5; j++) { const dx = i * 28 + (j % 2) * 14, dy = -315 + j * 28; poly(g, [[dx, dy - 10], [dx + 10, dy], [dx, dy + 10], [dx - 10, dy]]); g.fill(); } g.restore();
    if (o.chestExtra) { g.save(); poly(g, tor); g.clip(); o.chestExtra(g, bulk, lw, 'front'); g.restore(); }
    if (!o.plain) { line(g, [[0, -328], [0, -200]], 6, TR); line(g, [[-hw * 0.8, -276], [hw * 0.8, -276]], 6, TR); }
    if (o.skirt) { poly(g, [[-hw * 0.95, -192], [hw * 0.95, -192], [hw * 1.25, -128], [-hw * 1.25, -128]]); ink(g, o.skirt, lw); for (const xx of [-0.4, 0.4]) line(g, [[xx * hw, -190], [xx * hw * 1.3, -130]], 3, 'rgba(0,0,0,.4)'); line(g, [[-hw * 1.22, -134], [hw * 1.22, -134]], 6, TR); }
    poly(g, [[-hw * 0.95, -206], [hw * 0.95, -206], [hw * 0.95, -180], [-hw * 0.95, -180]]); ink(g, o.plain ? '#6a4224' : TR, lw * 0.8); if (!o.plain) { poly(g, [[-12, -208], [12, -208], [12, -178], [-12, -178]]); ink(g, o.gem || '#2fbf6a', lw * 0.7); }
    for (const sd of [-1, 1]) { poly(g, [[sd * (hw - 22), -336], [sd * (hw + 18), -336], [sd * (hw + 22), -300], [sd * (hw - 18), -300]]); ink(g, C.hoodHi, lw); if (!o.plain) line(g, [[sd * (hw - 18), -304], [sd * (hw + 20), -304]], 4, TR); }
  }
  if (o.torsoExtra) o.torsoExtra(g, { BK: bulk, lw, t, view: 'front', hw, outfit, clip: () => outfit === 'cloak' ? poly(g, [[-hw - 12, -335], [hw + 12, -335], [hw + 30, -90], [-hw - 30, -90]]) : poly(g, tor) });
  if (o.sit) for (const sd of [-1, 1]) { const lx = sd * (legW / 2 + 4), w = legW + 10;
    poly(g, [[lx - w / 2, -186], [lx + w / 2, -186], [lx + w / 2, -146], [lx - w / 2, -146]]); ink(g, outfit === 'armor' ? C.pants : (sd > 0 ? C.pantsSh : C.pants), lw);
    poly(g, [[lx - w / 2 + 4, -160], [lx + w / 2 - 4, -160], [lx + w / 2 - 4, -140], [lx - w / 2 + 4, -140]]); ink(g, outfit === 'armor' ? C.hoodHi : (sd > 0 ? C.pantsSh : C.pants), lw * 0.8); }
  // arms
  const armX = hw + 14, toolSide = 1;
  for (const sd of [-1, 1]) { const TL = sd === toolSide ? o.tool : o.tool2, holds = !!TL, ax = sd * armX, AO = o.armsOut != null, at = AO ? (o.armsSym ? o.armsOut : o.armsOut * sd) : 0, end = AO ? [ax + sd * 150 * Math.cos(at), -312 + 150 * Math.sin(at)] : holds ? [sd * (armX + 34), -196] : [sd * (armX + 8), -186];
    if (o.raiseMace && sd === 1) { const el = [ax + 74, -296], hd = [ax + 84, -420]; limb(g, [[ax, -318], el, hd], 30 * Math.min(1.15, bulk), C.hoodSh, lw); if (outfit === 'armor') { poly(g, [[ax + 60, -366], [ax + 98, -366], [ax + 98, -336], [ax + 60, -336]]); ink(g, C.hoodHi, lw * 0.7); } g.save(); g.translate(hd[0], hd[1] - 6); g.rotate(Math.PI); T.drawTool(g, o.raiseTool || 'mace'); g.restore(); ell(g, hd[0], hd[1], 16, 16); ink(g, C.skin, lw); continue; }
    if (AO) { limb(g, [[ax - sd * 6, -312], [ax + sd * 75 * Math.cos(at), -312 + 75 * Math.sin(at)], end], 30 * Math.min(1.15, bulk), sd > 0 ? C.hoodSh : C.hood, lw); if (outfit === 'armor') { g.save(); g.translate(ax + sd * 100 * Math.cos(at), -312 + 100 * Math.sin(at)); g.rotate(at); poly(g, [[-14, -18], [14, -18], [14, 18], [-14, 18]]); ink(g, C.hoodHi, lw * 0.7); g.restore(); } ell(g, end[0] + sd * 8, end[1], 15, 15); ink(g, C.skin, lw); continue; }
    if (o.sleeve) { limb(g, [[ax, -318], [ax + sd * 10, -254], end], 26 * Math.min(1.15, bulk), sd > 0 ? C.skinSh : C.skin, lw); const sy = -318 + 64 * o.sleeve, sx = ax + sd * 10 * o.sleeve; limb(g, [[ax, -318], [sx, sy]], 36 * Math.min(1.15, bulk), sd > 0 ? C.hoodSh : C.hood, lw); if (o.sleeveTrim) line(g, [[sx - 17, sy], [sx + 17, sy]], 6, o.sleeveTrim); if (o.sleeveExtra) { g.save(); g.translate(ax, -318); o.sleeveExtra(g, { lw, back: sd < 0, side: sd, view: 'front', len: 64 * o.sleeve }); g.restore(); } }
    else limb(g, [[ax, -318], [ax + sd * 10, -254], end], 30 * Math.min(1.15, bulk), sd > 0 ? C.hoodSh : C.hood, lw);
    if (o.armExtra) { const el = [ax + sd * 10, -254], dx = end[0] - el[0], dy = end[1] - el[1]; g.save(); g.translate(el[0], el[1]); g.rotate(Math.atan2(-dx, dy)); o.armExtra(g, { lw, back: sd < 0, view: 'front', len: Math.hypot(dx, dy) - 8, w: 30 * Math.min(1.15, bulk) }); g.restore(); }
    if (outfit === 'armor' && !o.plain) { poly(g, [[ax - 18, -262], [ax + 18, -262], [ax + 18 + sd * 6, -232], [ax - 18 + sd * 6, -232]]); ink(g, C.hoodHi, lw * 0.7); }
    if (TL === 'fists') { g.save(); g.translate(end[0], end[1] + (o.back ? 4 : 8)); T.drawFist(g, C.skin, lw, C.glove, C.strap, 'front'); g.restore(); continue; }
    if (holds) { g.save(); g.translate(end[0], end[1] + 6); g.rotate(Math.PI); g.translate(0, -10); if (TL === 'bow') { g.rotate(Math.PI / 2); g.translate(-10, -20); } T.drawTool(g, TL, o.toolCol, o.glow || 0); g.restore(); }
    ell(g, end[0], end[1] + 8, 15, 15); ink(g, outfit === 'cloak' ? '#ffe5d2' : C.skin, lw); }
  // head
  g.save(); g.translate(0, -410 + (o.headDy || 0)); g.rotate(o.headRot || 0); g.scale(1.14 * (o.headK || 1), 1.14 * (o.headK || 1));
  if (outfit === 'cloak' && o.hoodDown) { const H = T.CLOAK; poly(g, [[-96, 40], [-104, 70], [-60, 96], [60, 96], [104, 70], [96, 40], [60, 64], [-60, 64]]); ink(g, H.hood, lw); line(g, [[-70, 74], [70, 74]], 4, H.hoodSh);
    faceFront(g, T.ILYA, { expr: o.expr || 'grin', lw, hair: 'bowl', eyes: o.eyes, brows: o.brows }); }
  else if (outfit === 'cloak') { T.hoodHead(g, { eyes: 1, t, lw, pal: o.hoodPal }); if (o.headExtra) o.headExtra(g, lw); }
  else { faceFront(g, C, { expr: o.expr, lw, hair: o.hair, eyes: o.eyes, brows: o.brows }); if (o.helmet) { poly(g, [[-78, 16], [-80, -46], [-56, -90], [56, -90], [80, -46], [78, 16], [62, 16], [60, -30], [-60, -30], [-62, 16]]); ink(g, C.helm || '#c4cad4', lw); poly(g, [[-8, -30], [8, -30], [8, 6], [-8, 6]]); ink(g, C.helm || '#c4cad4', lw * 0.8); line(g, [[-50, -70], [50, -70]], 4, C.helmD || '#8a909c'); } if (o.crown) T.royalCrown(g, 0, -54, lw); if (o.headExtra) o.headExtra(g, lw); }
  g.restore();
  g.restore();
}
