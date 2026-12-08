// World skins: one skin per hero for each world, given free when the boss of the world before it is beaten for the first time.
// A world kit = shared pieces (jacket over the torso, headwear, palette); per hero only the hook names differ.
import * as T from '/engine/toon.js';
import { BASE as B2 } from '/engine/skins2.js';
import * as A from '/engine/alisa.js';
import * as S from '/engine/sasha.js';
import * as MK from '/engine/marik.js';
import * as SO from '/engine/sonya.js';
import * as IR from '/engine/ira.js';
import * as KI from '/engine/kira.js';
import * as MV from '/engine/matvii.js';
import * as S3 from '/engine/skins3.js';
import * as S2 from '/engine/skins2.js';
import { alpha } from '/engine/core.js';
const { poly, blob, ell, ink, line, INK } = T;

export const BASE = {
  ...B2,
  kira: { side: (g, o) => KI.kira(g, o), front: (g, o) => KI.kiraFront(g, o) },
  matvii: { side: (g, o) => MV.matvii(g, o), front: (g, o) => MV.matviiFront(g, o) },
};
export const HEROES = ['sava', 'ilya', 'alisa', 'sasha', 'marik', 'kira', 'matvii', 'sonya', 'ira'];
const PAL = { sava: T.SAVA, ilya: T.CLOAK, alisa: A.ALISA, sasha: S.SASHA, marik: MK.MARIK, kira: KI.KIRA, matvii: MV.MATVII, sonya: SO.SONYA, ira: IR.IRA };

function glow(g, col, blur, fn) { g.save(); g.shadowColor = col; g.shadowBlur = blur; fn(); g.restore(); }
const clipped = (g, o, fn) => { g.save(); o.clip(); g.clip(); fn(); g.restore(); };
const crescent = (g, x, y, r, col, rot = -0.5) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.arc(r * 0.45, -r * 0.2, r * 0.82, 0, Math.PI * 2, true); g.fillStyle = col; g.fill('evenodd'); g.restore(); };
const star4 = (g, x, y, r, col) => { poly(g, [[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28], [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]]); g.fillStyle = col; g.fill(); };

// per hero: the hooks that put a kit on that rig. jacket = torso overlay (g, o), head = headwear (view) => (g, lw)
function dress(hero, k, view) {
  const colors = { ...PAL[hero], ...k.pal };
  const o = { colors };
  const jacket = (k.jacketBy && k.jacketBy[hero]) || k.jacket, fit = k.fit && k.fit[hero] && k.fit[hero][view], headFn = (k.headBy && k.headBy[hero]) || k.head, raw = headFn && headFn(view);
  const head = raw && fit ? (g, lw) => { g.save(); g.translate(fit[0], fit[1]); g.scale(fit[2], fit[3] ?? fit[2]); raw(g, lw); g.restore(); } : raw;
  if (k.back) o.backExtra = k.back;
  if (k.tool && hero in k.tool) { const t = k.tool[hero]; o.tool = t && typeof t === 'object' ? t[view] : t; }
  if (hero === 'sava') Object.assign(o, { armor: false, jersey: true, cape: k.cape, torsoExtra: jacket, headExtra: head, outfit: view === 'front' ? 'jersey' : undefined });
  else if (hero === 'ilya') Object.assign(o, { cloakBack: k.cape || k.pal.hoodSh, torsoExtra: jacket, headExtra: k.hoodMark && k.hoodMark(view), hoodPal: k.hoodPal });
  else if (hero === 'alisa') Object.assign(o, { torsoExtra: jacket, headExtra: head, skirt: k.skirt });
  else if (hero === 'sasha') Object.assign(o, { cape: k.cape, torsoExtra: jacket, hatPal: k.hatPal, hatExtra: k.hatMark });
  else if (hero === 'sonya' || hero === 'ira') Object.assign(o, { torsoExtra2: jacket, headExtra2: hero === 'ira' && !(k.headBy && k.headBy.ira) ? k.capMark && k.capMark(view) : head, theme: k.theme && k.theme[hero] });
  else if (hero === 'marik') Object.assign(o, { torsoExtra2: jacket, headExtra: head, theme: k.theme && k.theme.marik });
  else Object.assign(o, { torsoExtra2: jacket, headExtra: head });
  return o;
}
function worldSkins(world, k, have = {}) {
  const out = {};
  for (const hero of HEROES) if (!have[hero]) out[`${hero}_${k.id}`] = { hero, world, name: k.names[hero], desc: k.desc, side: dress(hero, k, 'side'), front: dress(hero, k, 'front') };
  return out;
}

// ================= world 2: Ніч (zombie village under the moon) =================
const NAVY = '#2a3466', NAVY_SH = '#1a2146', NAVY_HI = '#41508e', SILVER = '#dfe6f4', MOON = '#ffe9a0', LAMP = '#ffd86a';
const nightJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => {
      g.fillStyle = NAVY; g.fillRect(-70, -140, 140, 160); g.fillStyle = NAVY_SH; g.fillRect(-70, -140, 26, 160);
      g.fillStyle = SILVER; g.fillRect(-70, -64, 140, 9); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-70, -62, 140, 2);
      for (const [x, y] of [[-24, -108], [30, -30], [-30, -28]]) star4(g, x, y, 5, 'rgba(223,230,244,.7)');
      line(g, [[24, -124], [20, -8]], 3, NAVY_HI);
    });
    glow(g, MOON, 12, () => crescent(g, 10, -96, 13, MOON));
    // lantern on the belt
    line(g, [[34, -6], [34, 6]], 3, INK);
    poly(g, [[24, 6], [44, 6], [46, 34], [22, 34]]); ink(g, '#3a3f4e', o.lw * 0.6);
    glow(g, LAMP, 18, () => { poly(g, [[28, 11], [40, 11], [41, 30], [27, 30]]); g.fillStyle = LAMP; g.fill(); });
  } else {
    const hw = o.hw;
    clipped(g, o, () => {
      g.fillStyle = NAVY; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = NAVY_SH; g.fillRect(hw * 0.5, -345, hw, 260);
      g.fillStyle = SILVER; g.fillRect(-hw - 40, -262, hw * 2 + 80, 12); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-hw - 40, -260, hw * 2 + 80, 3);
      line(g, [[0, -330], [0, -182]], 4, NAVY_SH); for (let y = -312; y < -190; y += 26) { ell(g, 9, y, 3, 3); g.fillStyle = SILVER; g.fill(); }
      for (const [x, y] of [[-hw * 0.6, -310], [hw * 0.55, -214], [-hw * 0.5, -206]]) star4(g, x, y, 6, 'rgba(223,230,244,.7)');
      poly(g, [[-hw * 0.95, -200], [hw * 0.95, -200], [hw * 0.95, -180], [-hw * 0.95, -180]]); ink(g, '#1b1f33', o.lw * 0.6);
    });
    glow(g, MOON, 12, () => crescent(g, -hw * 0.45, -298, 15, MOON));
    const lx = hw * 0.62; line(g, [[lx, -186], [lx, -174]], 3, INK);
    poly(g, [[lx - 11, -174], [lx + 11, -174], [lx + 13, -144], [lx - 13, -144]]); ink(g, '#3a3f4e', o.lw * 0.6);
    glow(g, LAMP, 18, () => { poly(g, [[lx - 7, -169], [lx + 7, -169], [lx + 8, -149], [lx - 8, -149]]); g.fillStyle = LAMP; g.fill(); });
  }
};
// knitted navy beanie with a silver cuff, a moon badge and a pompom
const nightBeanie = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  // the cuff follows the forehead curve and the dome hugs the skull, so the hat sits on the head, not above it
  const dome = () => { g.beginPath(); g.moveTo(cx - 88, -22); g.bezierCurveTo(cx - 96, -96, cx - 52, -128, cx, -128); g.bezierCurveTo(cx + 52, -128, cx + 96, -96, cx + 88, -22); g.quadraticCurveTo(cx, -40, cx - 88, -22); g.closePath(); };
  dome(); ink(g, NAVY, lw);
  g.save(); dome(); g.clip(); g.fillStyle = NAVY_SH; g.fillRect(side ? cx - 100 : cx + 40, -140, 60, 130);
  for (let x = -72; x <= 72; x += 16) line(g, [[cx + x * 0.7, -118], [cx + x, -40]], 3, 'rgba(255,255,255,.12)'); g.restore();
  const cuff = () => { g.beginPath(); g.moveTo(cx - 92, -50); g.quadraticCurveTo(cx, -74, cx + 92, -50); g.lineTo(cx + 90, -16); g.quadraticCurveTo(cx, -40, cx - 90, -16); g.closePath(); };
  cuff(); ink(g, SILVER, lw);
  g.save(); cuff(); g.clip(); for (let x = -84; x <= 84; x += 14) line(g, [[cx + x, -70], [cx + x, -14]], 2.5, 'rgba(26,33,70,.22)'); g.restore();
  ell(g, cx, -136, 16, 14); ink(g, SILVER, lw * 0.8);
  glow(g, MOON, 12, () => crescent(g, side ? cx + 54 : cx, -42, 12, MOON));
};
const nightHoodMark = view => (g) => { glow(g, MOON, 14, () => crescent(g, view === 'side' ? 34 : 0, -66, 14, MOON)); };
const nightCapMark = view => (g) => { glow(g, MOON, 12, () => crescent(g, view === 'side' ? 40 : 0, -92, 12, MOON)); };
const NIGHT = {
  id: 'night',
  pal: { hood: NAVY, hoodSh: NAVY_SH, hoodHi: NAVY_HI, pants: '#232a50', pantsSh: '#171c38', shoe: '#2e3448', sole: SILVER },
  cape: NAVY_SH, skirt: NAVY_SH,
  jacket: nightJacket, head: nightBeanie, hoodMark: nightHoodMark, capMark: nightCapMark,
  hoodPal: { hood: NAVY, rim: 'rgba(255,233,160,.55)', trim: SILVER, face: ['#060818', '#0a0e26', '#141a3a'], glow: ['rgba(255,246,210,.95)', 'rgba(255,233,160,.3)', 'rgba(255,233,160,0)'] },
  hatPal: { hat: NAVY, hatSh: NAVY_SH, band: SILVER, mask: '#1a2146', feather: SILVER, rib: MOON },
  hatMark: (g, lw, view) => glow(g, MOON, 12, () => crescent(g, view === 'side' ? 22 : 0, -72, 13, MOON)),
  theme: { ira: { CAP: NAVY, CAP_SH: NAVY_SH } },
  names: { sava: 'Сава-Нічний вартовий', ilya: 'Ілюша-Нічний вартовий', alisa: 'Аліса-Нічна вартова', sasha: 'Саша-Нічний вартовий', marik: 'Марік-Нічний вартовий',
    kira: 'Кіра-Нічна вартова', matvii: 'Матвій-Нічний вартовий', sonya: 'Соня-Нічна вартова', ira: 'Іра-Нічна вартова' },
  desc: 'Темно-синя куртка зі срібною світловідбивною смугою і місяцем, в\'язана шапка з помпоном, ліхтарик на поясі.',
};

// ================= world 3: Зима (snowy hills, ice golem) =================
const ICE = '#eef7ff', ICE_SH = '#bcd8ee', ICE_DK = '#8cb4d4', SCARF = '#e2384a', SCARF_SH = '#a8243a', FLAKE = '#4aa8e0';
const flake = (g, x, y, r, col, w = 3) => { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; line(g, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], w, col); } };
const winterJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => {
      g.fillStyle = ICE; g.fillRect(-70, -140, 140, 160); g.fillStyle = ICE_SH; g.fillRect(-70, -140, 24, 160);
      for (let y = -100; y < 10; y += 26) { g.beginPath(); g.moveTo(-70, y); g.quadraticCurveTo(0, y + 8, 70, y); g.strokeStyle = ICE_DK; g.lineWidth = 3; g.stroke(); }
      g.fillStyle = '#ffffff'; g.fillRect(-70, -6, 140, 18);
    });
    flake(g, 18, -64, 12, FLAKE);
    // scarf: wrap at the neck, the end flies back
    poly(g, [[-38, -134], [34, -134], [32, -112], [-40, -112]]); ink(g, SCARF, o.lw * 0.8);
    for (const x of [-20, 4]) line(g, [[x, -133], [x - 2, -113]], 5, '#ffffff');
    poly(g, [[-36, -124], [-58, -118], [-88, -96], [-74, -84], [-44, -106]]); ink(g, SCARF, o.lw * 0.8); line(g, [[-70, -104], [-62, -96]], 5, '#ffffff');
  } else {
    const hw = o.hw;
    clipped(g, o, () => {
      g.fillStyle = ICE; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = ICE_SH; g.fillRect(hw * 0.5, -345, hw, 260);
      for (let y = -300; y < -180; y += 30) { g.beginPath(); g.moveTo(-hw - 20, y); g.quadraticCurveTo(0, y + 10, hw + 20, y); g.strokeStyle = ICE_DK; g.lineWidth = 3; g.stroke(); }
      line(g, [[0, -320], [0, -184]], 5, ICE_DK);
      g.fillStyle = '#ffffff'; g.fillRect(-hw - 40, -198, hw * 2 + 80, 20);
    });
    flake(g, -hw * 0.45, -262, 14, FLAKE);
    poly(g, [[-hw * 0.7, -342], [hw * 0.7, -342], [hw * 0.66, -310], [-hw * 0.66, -310]]); ink(g, SCARF, o.lw * 0.8);
    for (const x of [-0.35, 0, 0.35]) line(g, [[x * hw, -340], [x * hw, -312]], 5, '#ffffff');
    poly(g, [[hw * 0.18, -314], [hw * 0.46, -314], [hw * 0.5, -236], [hw * 0.2, -236]]); ink(g, SCARF, o.lw * 0.8);
    line(g, [[hw * 0.2, -270], [hw * 0.48, -270]], 5, '#ffffff'); for (let x = 0.22; x <= 0.48; x += 0.08) line(g, [[x * hw, -236], [x * hw, -224]], 3, SCARF_SH);
  }
};
// red earmuffs on a white headband over the top of the head
const earmuffs = view => (g, lw) => {
  const side = view === 'side';
  if (side) {
    g.beginPath(); g.moveTo(-44, -30); g.bezierCurveTo(-58, -86, -30, -104, 4, -104); g.quadraticCurveTo(36, -102, 52, -82); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 16; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.stroke();
    ell(g, -42, -6, 24, 30); ink(g, SCARF, lw); ell(g, -46, -12, 10, 13); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
  } else {
    g.beginPath(); g.moveTo(-84, -14); g.bezierCurveTo(-90, -150, 90, -150, 84, -14); g.strokeStyle = INK; g.lineWidth = 16; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.stroke();
    for (const sd of [-1, 1]) { ell(g, sd * 88, -4, 24, 30); ink(g, SCARF, lw); ell(g, sd * 84, -10, 10, 13); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); }
  }
};
const WINTER = {
  id: 'winter',
  pal: { hood: ICE, hoodSh: ICE_SH, hoodHi: '#ffffff', pants: '#6aa8dc', pantsSh: '#4a84b8', shoe: '#f4f8fc', sole: FLAKE },
  cape: '#5a94cc', skirt: ICE_SH,
  jacket: winterJacket, head: earmuffs,
  hoodMark: view => (g) => { const x = view === 'side' ? 30 : 0; flake(g, x, -72, 13, FLAKE, 4); },
  capMark: view => (g) => flake(g, view === 'side' ? 40 : 0, -92, 11, FLAKE, 4),
  hoodPal: { hood: ICE, rim: 'rgba(255,255,255,.9)', trim: '#ffffff', face: ['#0a1828', '#10243a', '#1a3450'], glow: ['rgba(230,248,255,.95)', 'rgba(140,210,255,.35)', 'rgba(140,210,255,0)'] },
  hatPal: { hat: ICE, hatSh: ICE_SH, band: SCARF, mask: '#1b1424', feather: '#ffffff', rib: FLAKE },
  hatMark: (g, lw, view) => flake(g, view === 'side' ? 22 : 0, -72, 12, FLAKE, 4),
  theme: { ira: { CAP: ICE, CAP_SH: ICE_SH } },
  names: { sava: 'Сава-Сніжок', ilya: 'Ілюша-Сніжок', alisa: 'Аліса-Сніжинка', sasha: 'Саша-Сніжок', marik: 'Марік-Сніжок',
    kira: 'Кіра-Сніжинка', matvii: 'Матвій-Сніжок', sonya: 'Соня-Сніжинка', ira: 'Іра-Сніжинка' },
  desc: 'Біла дута куртка зі сніжинкою, червоний смугастий шарф, червоні навушники-хутрянки, блакитні зимові штани.',
};

// ================= world 4: Небо і Енд (sky islands, then the dark End with violet crystals) =================
const OBS = '#241a34', OBS_SH = '#160f22', OBS_HI = '#3a2c52', VIO = '#b45cff', VIO_HI = '#e6b8ff', PEARL = '#2fd4a8';
const crystal = (g, x, y, h, lw) => { poly(g, [[x, y - h], [x + h * 0.42, y - h * 0.2], [x, y + h * 0.5], [x - h * 0.42, y - h * 0.2]]); ink(g, VIO, lw); poly(g, [[x, y - h], [x + h * 0.42, y - h * 0.2], [x, y - h * 0.05]]); g.fillStyle = VIO_HI; g.fill(); };
const pixels = (g, x0, x1, y0, y1, seed) => { for (let i = 0; i < 9; i++) { const x = x0 + T.h2(i, 1, seed) * (x1 - x0), y = y0 + T.h2(i, 2, seed) * (y1 - y0), r = 5 + T.h2(i, 3, seed) * 4; glow(g, VIO, 8, () => { g.fillStyle = i % 3 ? VIO : VIO_HI; g.fillRect(x, y, r, r); }); } };
const endJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = OBS; g.fillRect(-70, -140, 140, 160); g.fillStyle = OBS_SH; g.fillRect(-70, -140, 24, 160); pixels(g, -40, 40, -116, -20, 4);
      g.fillStyle = VIO; g.fillRect(-70, -12, 140, 10); });
    glow(g, VIO, 14, () => crystal(g, 14, -76, 22, o.lw * 0.6));
    glow(g, PEARL, 12, () => { ell(g, 36, 4, 9, 9); g.fillStyle = PEARL; g.fill(); }); ell(g, 33, 1, 3, 3); g.fillStyle = '#c8fff0'; g.fill();
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = OBS; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = OBS_SH; g.fillRect(hw * 0.5, -345, hw, 260); pixels(g, -hw, hw - 10, -320, -210, 7);
      g.fillStyle = VIO; g.fillRect(-hw - 40, -198, hw * 2 + 80, 14); line(g, [[0, -332], [0, -200]], 4, OBS_HI); });
    glow(g, VIO, 14, () => crystal(g, -hw * 0.42, -270, 26, o.lw * 0.6));
    const px = hw * 0.6; glow(g, PEARL, 12, () => { ell(g, px, -176, 10, 10); g.fillStyle = PEARL; g.fill(); }); ell(g, px - 3, -179, 3, 3); g.fillStyle = '#c8fff0'; g.fill();
  }
};
// white sky wings with violet tips, behind the back
const wing = (g, pts, lw) => { blob(g, pts); ink(g, '#ffffff', lw * 0.8); };
const skyWings = (g, o) => {
  const tips = (x, y, sx) => { for (let k = 0; k < 3; k++) { poly(g, [[x + sx * k * 18, y + k * 22], [x + sx * (k * 18 + 34), y + k * 22 + 6], [x + sx * k * 18, y + k * 22 + 18]]); g.fillStyle = VIO; g.fill(); } };
  if (o.view === 'side') { g.save(); g.translate(-30, -104); g.rotate(-0.15 + Math.sin((o.t || 0) * 5) * 0.08);
    wing(g, [[0, 0], [-60, -50], [-130, -60], [-150, -30], [-120, 10], [-90, 40], [-40, 50], [0, 30]], o.lw); for (const y of [-20, 10, 34]) line(g, [[-20, y], [-110, y - 20]], 3, '#d8dcef'); tips(-146, -34, 1); g.restore(); }
  else for (const sd of [-1, 1]) { g.save(); g.translate(sd * o.hw * 0.5, -300); g.scale(sd, 1);
    wing(g, [[0, 0], [60, -60], [140, -80], [168, -40], [140, 10], [110, 50], [50, 70], [0, 40]], o.lw); for (const y of [-10, 20, 46]) line(g, [[20, y], [130, y - 30]], 3, '#d8dcef'); g.restore(); }
};
// thin violet circlet across the forehead with an End crystal floating above it
const endCirclet = view => (g, lw) => {
  const side = view === 'side';
  g.beginPath(); if (side) { g.moveTo(-60, -40); g.quadraticCurveTo(10, -78, 70, -58); } else { g.moveTo(-86, -40); g.quadraticCurveTo(0, -76, 86, -40); }
  g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); g.strokeStyle = VIO; g.lineWidth = 7; g.stroke();
  const cx = side ? 38 : 0; glow(g, VIO, 18, () => crystal(g, cx, -96, 24, lw * 0.6));
};
const END = {
  id: 'end',
  pal: { hood: OBS, hoodSh: OBS_SH, hoodHi: OBS_HI, pants: '#2c2140', pantsSh: '#1c142c', shoe: '#1a1424', sole: VIO },
  cape: OBS_SH, skirt: OBS_HI,
  jacket: endJacket, head: endCirclet, back: skyWings,
  hoodMark: view => (g, lw) => glow(g, VIO, 16, () => crystal(g, view === 'side' ? 30 : 0, -70, 20, lw * 0.6)),
  capMark: view => (g, lw) => glow(g, VIO, 14, () => crystal(g, view === 'side' ? 40 : 0, -96, 16, lw * 0.6)),
  hoodPal: { hood: OBS, rim: 'rgba(180,92,255,.7)', trim: VIO, face: ['#0c0614', '#140a22', '#22103a'], glow: ['rgba(240,220,255,.95)', 'rgba(180,92,255,.4)', 'rgba(180,92,255,0)'] },
  hatPal: { hat: OBS, hatSh: OBS_SH, band: VIO, mask: '#160f22', feather: VIO_HI, rib: VIO },
  hatMark: (g, lw, view) => glow(g, VIO, 14, () => crystal(g, view === 'side' ? 22 : 0, -76, 16, lw * 0.6)),
  theme: { ira: { CAP: OBS, CAP_SH: OBS_SH } },
  names: { sava: 'Сава-Ендер', ilya: 'Ілюша-Ендер', alisa: 'Аліса-Ендер', sasha: 'Саша-Ендер', marik: 'Марік-Ендер',
    kira: 'Кіра-Ендер', matvii: 'Матвій-Ендер', sonya: 'Соня-Ендер', ira: 'Іра-Ендер' },
  desc: 'Чорна обсидіанова куртка зі світними фіолетовими кристалами, обруч із кристалом Енду над чолом, білі крила з фіолетовими кінчиками, перлина Енду на поясі.',
};

// ================= world 5: Тихе місто (dark slate, blind guards that hear you, turquoise glow); Сава and Ілюша already have theirs in skins3 =================
const QT = '#3af0d8', SL = '#4a5a66', SL_DK = '#2e3a44', SL_HI = '#6e8290';
const qdot = (g, x, y, r) => glow(g, QT, r * 3, () => { ell(g, x, y, r, r); g.fillStyle = QT; g.fill(); });
const quietJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = '#3e5260'; g.fillRect(-70, -140, 140, 160); g.fillStyle = SL_DK; g.fillRect(-70, -140, 24, 160);
      glow(g, QT, 8, () => { line(g, [[-50, -96], [10, -96], [26, -70]], 4, QT); line(g, [[-50, -40], [30, -40]], 4, QT); }); });
    for (const [x, y, r] of [[22, -110, 5], [-14, -70, 4], [30, -20, 4]]) qdot(g, x, y, r);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = '#3e5260'; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = SL_DK; g.fillRect(hw * 0.5, -345, hw, 260);
      glow(g, QT, 8, () => { line(g, [[-hw * 0.8, -290], [-hw * 0.2, -290], [0, -260], [hw * 0.2, -290], [hw * 0.8, -290]], 4, QT); line(g, [[-hw, -206], [hw, -206]], 5, QT); }); });
    for (const [x, y, r] of [[-hw * 0.5, -250, 5], [hw * 0.45, -236, 4], [0, -318, 5]]) qdot(g, x, y, r);
  }
};
// slate headband with two sensor feelers, glowing turquoise tips
const feeler = (g, x, y, sd, len = 70) => { g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sd * 26, y - len * 0.55, x + sd * 14, y - len); g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); g.strokeStyle = SL; g.lineWidth = 7; g.stroke(); g.restore(); qdot(g, x + sd * 14, y - len - 2, 8); };
const quietBand = view => (g, lw) => {
  const side = view === 'side';
  if (side) { feeler(g, -30, -70, -1); feeler(g, 8, -74, 1); }
  else { feeler(g, -40, -66, -1); feeler(g, 40, -66, 1); }
  g.beginPath(); if (side) { g.moveTo(-62, -40); g.quadraticCurveTo(6, -80, 72, -58); } else { g.moveTo(-88, -38); g.quadraticCurveTo(0, -78, 88, -38); }
  g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 17; g.stroke(); g.strokeStyle = SL; g.lineWidth = 11; g.stroke();
  qdot(g, side ? 44 : 0, side ? -64 : -58, 5);
};
const QUIET = {
  id: 'quiet',
  pal: { hood: '#3e5260', hoodSh: SL_DK, hoodHi: SL_HI, pants: '#344450', pantsSh: '#26333e', shoe: '#26323c', sole: QT },
  cape: SL_DK, skirt: SL,
  jacket: quietJacket, head: quietBand,
  capMark: view => (g) => { const x = view === 'side' ? 10 : 0; feeler(g, x - 22, -110, -1, 50); feeler(g, x + 22, -110, 1, 50); },
  hatPal: { hat: SL, hatSh: SL_DK, band: QT, mask: SL_DK, feather: SL_HI, rib: QT },
  hatMark: (g, lw, view) => qdot(g, view === 'side' ? 22 : 0, -72, 7),
  theme: { ira: { CAP: SL, CAP_SH: SL_DK } },
  names: { alisa: 'Аліса-Тиха нота', sasha: 'Саша-Тихий крок', marik: 'Марік-Тихий удар', kira: 'Кіра-Тиха стрічка', matvii: 'Матвій-Тихий самокат', sonya: 'Соня-Тихий біт', ira: 'Іра-Тиха кава' },
  desc: 'Темна сланцева куртка зі світними бірюзовими лініями і цятками, обруч із двома вусиками-сенсорами, що світяться.',
};
export const HAVE = { 5: { sava: 'sava_quiet', ilya: 'ilya_quiet' } };

// ================= world 6: Мегаполіс (big city streets); Марік and Соня already have theirs in skins3 =================
const DENIM = '#3c6aa8', DENIM_SH = '#2a4e82', DENIM_HI = '#6a94cc', CAPY = '#ffc21a', CAPY_SH = '#d89a10';
const SPLAT = ['#ff4fa0', '#ffd23f', '#3ad86a', '#3ac8ff'];
const splat = (g, x, y, r, col) => { blob(g, [[x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.8], [x + r, y - r * 0.1], [x + r * 0.6, y + r * 0.8], [x - r * 0.5, y + r * 0.7]]); g.fillStyle = col; g.fill(); ell(g, x + r * 1.4, y - r * 0.6, r * 0.25, r * 0.25); g.fill(); };
const sprayCan = (g, x, y, lw) => { poly(g, [[x - 8, y], [x + 8, y], [x + 8, y + 30], [x - 8, y + 30]]); ink(g, '#ff4fa0', lw * 0.5); poly(g, [[x - 5, y - 7], [x + 5, y - 7], [x + 5, y], [x - 5, y]]); ink(g, '#e8ecf4', lw * 0.4); line(g, [[x - 8, y + 12], [x + 8, y + 12]], 3, '#ffffff'); };
const cityJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = DENIM; g.fillRect(-70, -140, 140, 160); g.fillStyle = DENIM_SH; g.fillRect(-70, -140, 24, 160);
      line(g, [[-50, -84], [40, -84]], 3, DENIM_HI); line(g, [[18, -124], [14, -8]], 3, DENIM_HI);
      splat(g, -16, -104, 11, SPLAT[0]); splat(g, 22, -50, 9, SPLAT[1]); splat(g, -24, -30, 8, SPLAT[2]); });
    sprayCan(g, 34, -2, o.lw);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = DENIM; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = DENIM_SH; g.fillRect(hw * 0.5, -345, hw, 260);
      line(g, [[0, -330], [0, -184]], 4, DENIM_SH); for (const sd of [-1, 1]) { poly(g, [[sd * hw * 0.2, -300], [sd * hw * 0.7, -300], [sd * hw * 0.7, -266], [sd * hw * 0.2, -266]]); g.strokeStyle = DENIM_HI; g.lineWidth = 3; g.stroke(); }
      splat(g, -hw * 0.5, -230, 13, SPLAT[0]); splat(g, hw * 0.45, -310, 10, SPLAT[1]); splat(g, hw * 0.3, -214, 9, SPLAT[2]); splat(g, -hw * 0.2, -320, 7, SPLAT[3]); });
    sprayCan(g, hw * 0.62, -186, o.lw);
  }
};
// yellow snapback, peak forward, with a paint drip
const snapback = view => (g, lw) => {
  const side = view === 'side';
  // sized to the head: the dome stops just above the hair, the band sits on the forehead
  g.save(); g.translate(0, -36); g.scale(0.84, 0.8); g.translate(0, 36);
  const dome = () => { g.beginPath(); g.moveTo(-86, -34); g.bezierCurveTo(-94, -104, -50, -128, side ? -4 : 0, -128); g.bezierCurveTo(50, -128, 94, -104, 86, -34); g.quadraticCurveTo(0, -50, -86, -34); g.closePath(); };
  dome(); ink(g, CAPY, lw); g.save(); dome(); g.clip(); g.fillStyle = CAPY_SH; g.fillRect(side ? -100 : 40, -140, 60, 120); line(g, [[0, -128], [0, -44]], 3, CAPY_SH);
  blob(g, [[-30, -110], [10, -116], [24, -100], [18, -84], [12, -70], [6, -86], [-4, -80], [-10, -94], [-28, -96]]); g.fillStyle = '#ff4fa0'; g.fill(); g.restore();
  ell(g, 0, -128, 8, 6); ink(g, CAPY_SH, lw * 0.6);
  if (side) { g.beginPath(); g.moveTo(56, -46); g.quadraticCurveTo(100, -46, 134, -30); g.lineTo(130, -20); g.quadraticCurveTo(96, -32, 54, -32); g.closePath(); ink(g, CAPY_SH, lw); }
  else { g.beginPath(); g.moveTo(-74, -40); g.quadraticCurveTo(0, -62, 74, -40); g.quadraticCurveTo(0, -18, -74, -40); g.closePath(); ink(g, CAPY_SH, lw); }
  g.restore();
};
const CITY = {
  id: 'city',
  pal: { hood: DENIM, hoodSh: DENIM_SH, hoodHi: DENIM_HI, pants: '#2e3240', pantsSh: '#1e212c', shoe: '#f4f4f4', sole: '#ff4fa0' },
  cape: DENIM_SH, skirt: '#2e3240',
  jacket: cityJacket, head: snapback,
  hoodMark: view => (g) => splat(g, view === 'side' ? 30 : 0, -70, 12, SPLAT[0]),
  capMark: view => (g) => splat(g, view === 'side' ? 30 : 0, -100, 10, SPLAT[0]),
  hoodPal: { hood: DENIM, rim: 'rgba(255,210,63,.6)', trim: CAPY, face: ['#0a0e1a', '#101828', '#18243a'], glow: ['rgba(255,250,230,.95)', 'rgba(255,210,63,.3)', 'rgba(255,210,63,0)'] },
  hatPal: { hat: CAPY, hatSh: CAPY_SH, band: '#ff4fa0', mask: '#1b1424', feather: '#3ac8ff', rib: '#3ad86a' },
  hatMark: (g, lw, view) => splat(g, view === 'side' ? 22 : 0, -76, 9, '#ff4fa0'),
  theme: { ira: { CAP: CAPY, CAP_SH: CAPY_SH } },
  names: { sava: 'Сава-Графіті', ilya: 'Ілюша-Графіті', alisa: 'Аліса-Графіті', sasha: 'Саша-Графіті', kira: 'Кіра-Графіті', matvii: 'Матвій-Графіті', ira: 'Іра-Графіті' },
  desc: 'Джинсова куртка в бризках яскравої фарби, жовта кепка-снепбек козирком уперед, балончик фарби на поясі.',
};
HAVE[6] = { marik: 'marik_skate', sonya: 'sonya_build' };

// ================= world 7: Джунглі й вулкан (jungle explorer, a lava stone on the neck); Сава and Іра already have theirs in skins3 =================
const KHAKI = '#c8b47a', KHAKI_SH = '#a08c58', KHAKI_HI = '#e2d4a2', LEAF = '#3a9a3a', LEAF_HI = '#6ac05a', LAVA = '#ff6a1a';
const leaf = (g, x, y, r, rot, col = LEAF) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.6, r, 0); g.quadraticCurveTo(0, r * 0.6, -r, 0); g.fillStyle = col; g.fill(); line(g, [[-r * 0.8, 0], [r * 0.8, 0]], 2, 'rgba(0,0,0,.25)'); g.restore(); };
const lavaStone = (g, x, y, lw) => { line(g, [[x - 18, y - 22], [x, y - 6], [x + 18, y - 22]], 3, '#6a4a2a'); glow(g, LAVA, 12, () => { blob(g, [[x - 8, y - 6], [x + 8, y - 6], [x + 10, y + 6], [x, y + 12], [x - 10, y + 6]]); ink(g, LAVA, lw * 0.5); }); line(g, [[x - 4, y - 2], [x + 3, y + 6]], 2, '#ffd23f'); };
const jungleJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = KHAKI; g.fillRect(-70, -140, 140, 160); g.fillStyle = KHAKI_SH; g.fillRect(-70, -140, 24, 160);
      leaf(g, -20, -40, 18, 0.6); leaf(g, 30, -110, 14, -0.4, LEAF_HI);
      poly(g, [[0, -96], [34, -96], [34, -70], [0, -70]]); g.strokeStyle = KHAKI_SH; g.lineWidth = 3; g.stroke(); g.fillStyle = '#6a4a2a'; g.fillRect(-70, -10, 140, 12); });
    lavaStone(g, 22, -112, o.lw);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = KHAKI; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = KHAKI_SH; g.fillRect(hw * 0.5, -345, hw, 260);
      line(g, [[0, -330], [0, -190]], 3, KHAKI_SH); for (let y = -310; y < -200; y += 28) { ell(g, 8, y, 3, 3); g.fillStyle = '#6a4a2a'; g.fill(); }
      for (const sd of [-1, 1]) { poly(g, [[sd * hw * 0.22, -290], [sd * hw * 0.7, -290], [sd * hw * 0.7, -250], [sd * hw * 0.22, -250]]); g.strokeStyle = KHAKI_SH; g.lineWidth = 3; g.stroke(); line(g, [[sd * hw * 0.22, -280], [sd * hw * 0.7, -280]], 3, KHAKI_SH); }
      leaf(g, -hw * 0.6, -218, 20, 0.5); leaf(g, hw * 0.55, -226, 16, -0.6, LEAF_HI); leaf(g, -hw * 0.7, -320, 14, -0.3, LEAF_HI);
      g.fillStyle = '#6a4a2a'; g.fillRect(-hw - 40, -200, hw * 2 + 80, 16); poly(g, [[-12, -202], [12, -202], [12, -182], [-12, -182]]); g.fillStyle = '#d8b040'; g.fill(); });
    lavaStone(g, 0, -312, o.lw);
  }
};
// safari pith helmet, sized to the head, a green band and a leaf
const pith = view => (g, lw) => {
  const side = view === 'side';
  g.save(); g.translate(0, -36); g.scale(0.84, 0.8); g.translate(0, 36);
  if (side) { g.beginPath(); g.ellipse(6, -36, 118, 16, -0.05, 0, Math.PI * 2); ink(g, KHAKI_SH, lw); }
  else { g.beginPath(); g.ellipse(0, -34, 120, 20, 0, 0, Math.PI * 2); ink(g, KHAKI_SH, lw); }
  const dome = () => { g.beginPath(); g.moveTo(-84, -40); g.bezierCurveTo(-90, -110, -46, -130, 0, -130); g.bezierCurveTo(46, -130, 90, -110, 84, -40); g.closePath(); };
  dome(); ink(g, KHAKI, lw); g.save(); dome(); g.clip(); g.fillStyle = KHAKI_HI; g.fillRect(-60, -126, 24, 80); g.fillStyle = LEAF; g.fillRect(-100, -62, 200, 20); g.restore();
  dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  leaf(g, side ? 56 : 46, -62, 18, side ? -0.7 : -0.5, LEAF_HI);
  ell(g, 0, -130, 9, 6); ink(g, KHAKI_SH, lw * 0.6);
  g.restore();
};
const JUNGLE = {
  id: 'jungle',
  pal: { hood: KHAKI, hoodSh: KHAKI_SH, hoodHi: KHAKI_HI, pants: '#7a6a44', pantsSh: '#5a4c30', shoe: '#6a4a2a', sole: '#3a2a1a' },
  cape: LEAF, skirt: KHAKI_SH,
  jacket: jungleJacket, head: pith,
  hoodMark: view => (g) => { const x = view === 'side' ? 30 : 0; leaf(g, x - 10, -74, 16, -0.6, LEAF_HI); leaf(g, x + 10, -70, 14, 0.5); },
  hoodPal: { hood: KHAKI, rim: 'rgba(255,106,26,.55)', trim: LEAF, face: ['#140a04', '#1e1208', '#2e1c0c'], glow: ['rgba(255,240,210,.95)', 'rgba(255,106,26,.35)', 'rgba(255,106,26,0)'] },
  hatPal: { hat: KHAKI, hatSh: KHAKI_SH, band: LEAF, mask: '#3a2a1a', feather: LEAF_HI, rib: LAVA },
  hatMark: (g, lw, view) => leaf(g, view === 'side' ? 26 : 10, -74, 14, -0.5, LEAF_HI),
  names: { ilya: 'Ілюша-Дослідник', alisa: 'Аліса-Дослідниця', sasha: 'Саша-Дослідник', marik: 'Марік-Дослідник', kira: 'Кіра-Дослідниця', matvii: 'Матвій-Дослідник', sonya: 'Соня-Дослідниця' },
  desc: 'Сорочка дослідника кольору хакі з листям і кишенями, пробковий шолом із зеленою стрічкою, на шиї камінь із лави, що світиться.',
};
HAVE[7] = { sava: 'sava_lava', ira: 'ira_tropic' };

// ================= world 8: Кіберпанк (white glass and chrome, pink-violet-gold holo, never turquoise); Сава, Саша, Марік, Соня, Іра wear techno, Аліса and Ілюша holo =================
const HPINK = '#ff6ad5', HVIO = '#a77bff', HGOLD = '#ffc94a', CHROME = '#f2f4fa', CHROME_SH = '#c4cad8', CHROME_HI = '#ffffff';
const holoFill = (g, x0, y0, x1, y1, a = 0.55) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, alpha(HPINK, a)); gr.addColorStop(0.5, alpha(HVIO, a)); gr.addColorStop(1, alpha(HGOLD, a)); return gr; };
const scan = (g, x0, y0, x1, y1, step = 8) => { g.save(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let y = y0; y < y1; y += step) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } g.restore(); };
const holoPane = (g, P) => { poly(g, P); g.fillStyle = holoFill(g, P[0][0], P[0][1], P[2][0], P[2][1]); g.fill(); g.save(); poly(g, P); g.clip(); scan(g, P[0][0] - 10, P[0][1], P[2][0] + 10, P[2][1]); g.restore(); poly(g, P); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); };
const cyberJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = CHROME; g.fillRect(-70, -140, 140, 160); g.fillStyle = CHROME_SH; g.fillRect(-70, -140, 22, 160);
      glow(g, HVIO, 10, () => line(g, [[-60, -30], [60, -36]], 5, HVIO)); g.fillStyle = HGOLD; g.fillRect(-70, -12, 140, 8); });
    holoPane(g, [[-6, -112], [34, -110], [36, -64], [-4, -62]]);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = CHROME; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = CHROME_SH; g.fillRect(hw * 0.55, -345, hw, 260);
      g.fillStyle = CHROME_HI; g.fillRect(-hw * 0.8, -340, hw * 0.18, 150);
      glow(g, HPINK, 10, () => line(g, [[0, -330], [0, -196]], 4, HPINK));
      glow(g, HVIO, 10, () => { line(g, [[-hw, -214], [-hw * 0.2, -214]], 5, HVIO); line(g, [[hw * 0.2, -214], [hw, -214]], 5, HVIO); });
      g.fillStyle = HGOLD; g.fillRect(-hw - 40, -198, hw * 2 + 80, 10); });
    holoPane(g, [[-hw * 0.62, -318], [-hw * 0.12, -318], [-hw * 0.12, -262], [-hw * 0.64, -262]]);
    T.star4(g, -hw * 0.37, -290, 12, '#ffffff');
    glow(g, HGOLD, 8, () => { ell(g, hw * 0.4, -290, 8, 8); g.fillStyle = HGOLD; g.fill(); });
  }
};
// holo visor over the eyes, a chrome ear piece with a pink light and a short antenna
const holoVisor = view => (g, lw) => {
  const side = view === 'side';
  const pts = side ? [[-24, -36], [78, -34], [80, -6], [-24, -8]] : [[-80, -36], [80, -36], [80, -8], [-80, -8]];
  holoPane(g, pts);
  const ex = side ? -36 : 86;
  for (const x of side ? [ex] : [-ex, ex]) { ell(g, x, -20, 11, 15); ink(g, CHROME_SH, lw * 0.6); glow(g, HPINK, 10, () => { ell(g, x, -20, 4, 5); g.fillStyle = HPINK; g.fill(); }); }
  const ax = ex + (side ? -8 : 8);
  line(g, [[ex, -34], [ax, -96]], 5, INK); line(g, [[ex, -34], [ax, -96]], 2.5, CHROME_SH);
  glow(g, HVIO, 10, () => { ell(g, ax, -98, 6, 6); g.fillStyle = HVIO; g.fill(); });
};
const CYBER = {
  id: 'cyber',
  pal: { hood: CHROME, hoodSh: CHROME_SH, hoodHi: CHROME_HI, pants: '#dfe3ee', pantsSh: '#b8c0d0', shoe: '#ffffff', sole: HPINK },
  cape: '#d8dce8', skirt: CHROME_SH,
  jacket: cyberJacket, head: holoVisor,
  names: { kira: 'Голо-Кіра', matvii: 'Голо-Матвій' },
  desc: 'Біла куртка зі скла і хрому з голо-панеллю, що переливається рожевим, фіолетовим і золотим, голо-візор з антеною, білі кеди з рожевою підошвою.',
};
HAVE[8] = { sava: 'sava_techno', ilya: 'ilya_holo', alisa: 'alisa_holo', sasha: 'sasha_techno', marik: 'marik_techno', sonya: 'sonya_techno', ira: 'ira_techno' };

// ================= world 9: Космос (white space suit, glass helmet, jetpack); 7 heroes already wear *_space from skins2 =================
const SKY = '#3ad8ff', SUIT = '#eef1f7', SUIT_SH = '#c0c8d8', SUIT_HI = '#ffffff', SVIO = '#8a6cff';
const spaceSuit = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = SUIT; g.fillRect(-70, -140, 140, 160); g.fillStyle = SUIT_SH; g.fillRect(-70, -140, 22, 160);
      glow(g, SKY, 10, () => { line(g, [[-50, -36], [50, -40]], 5, SKY); }); g.fillStyle = SVIO; g.fillRect(-70, -12, 140, 9); });
    poly(g, [[-2, -108], [32, -108], [32, -74], [-2, -74]]); ink(g, '#dfe4ee', o.lw * 0.6);
    for (const [x, c] of [[8, SKY], [22, '#ffd23f']]) glow(g, c, 8, () => { ell(g, x, -91, 5, 5); g.fillStyle = c; g.fill(); });
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = SUIT; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = SUIT_SH; g.fillRect(hw * 0.55, -345, hw, 260);
      g.fillStyle = SUIT_HI; g.fillRect(-hw * 0.82, -340, hw * 0.18, 150);
      glow(g, SKY, 10, () => { line(g, [[-hw, -216], [hw, -216]], 5, SKY); }); g.fillStyle = SVIO; g.fillRect(-hw - 40, -198, hw * 2 + 80, 10); });
    const P = [[-hw * 0.5, -316], [hw * 0.5, -316], [hw * 0.5, -262], [-hw * 0.5, -262]];
    poly(g, P); ink(g, '#dfe4ee', o.lw * 0.6);
    for (const [x, c] of [[-0.28, SKY], [0, '#ffd23f'], [0.28, '#ff7fd0']]) glow(g, c, 8, () => { ell(g, x * hw, -289, 6, 6); g.fillStyle = c; g.fill(); });
    glow(g, '#ffd23f', 10, () => star4(g, -hw * 0.5, -238, 12, '#ffd23f'));
  }
};
// glass bubble helmet with a collar ring and an antenna
const bubble = view => (g, lw) => {
  const cx = view === 'side' ? 6 : 0, cy = -10, R = 116;
  g.save(); g.fillStyle = alpha(SKY, 0.16); ell(g, cx, cy, R, R); g.fill(); g.restore();
  g.save(); g.lineWidth = lw; g.strokeStyle = INK; ell(g, cx, cy, R, R); g.stroke(); g.strokeStyle = alpha(SKY, 0.85); g.lineWidth = 4; ell(g, cx, cy, R - 6, R - 6); g.stroke(); g.restore();
  g.save(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.ellipse(cx, cy, R - 20, R - 20, 0, Math.PI * 1.12, Math.PI * 1.42); g.stroke(); g.restore();
  poly(g, [[cx - 86, 74], [cx + 86, 74], [cx + 80, 100], [cx - 80, 100]]); ink(g, '#dfe4ee', lw); line(g, [[cx - 70, 87], [cx + 70, 87]], 5, SKY);
  const ax = view === 'side' ? cx - 50 : cx + 58; line(g, [[ax, -94], [ax - 4, -156]], 6, INK); line(g, [[ax, -94], [ax - 4, -156]], 3, '#c8ccd6');
  glow(g, '#ffd23f', 16, () => { ell(g, ax - 4, -162, 10, 10); g.fillStyle = '#ffd23f'; g.fill(); }); ell(g, ax - 4, -162, 10, 10); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
};
const jetpack = (g, o) => {
  if (o.view === 'side') { const x = -46 * o.BK - 30; poly(g, [[x - 8, -120], [x + 34, -120], [x + 34, -20], [x - 8, -20]]); ink(g, '#dfe4ee', o.lw); line(g, [[x + 2, -100], [x + 24, -100]], 5, SKY); line(g, [[x + 2, -86], [x + 24, -86]], 5, SKY);
    poly(g, [[x - 2, -20], [x + 28, -20], [x + 24, -6], [x + 2, -6]]); ink(g, '#8a94a8', o.lw * 0.7);
    glow(g, SKY, 18, () => { blob(g, [[x + 2, -6], [x + 24, -6], [x + 20, 20], [x + 13, 44], [x + 6, 20]]); g.fillStyle = alpha(SKY, 0.85); g.fill(); }); blob(g, [[x + 7, -4], [x + 19, -4], [x + 17, 12], [x + 13, 26], [x + 9, 12]]); g.fillStyle = '#ffffff'; g.fill(); }
  else { for (const sd of [-1, 1]) { const x = sd * (o.hw + 6); poly(g, [[x - 16, -338], [x + 16, -338], [x + 16, -214], [x - 16, -214]]); ink(g, '#dfe4ee', o.lw); line(g, [[x - 8, -320], [x + 8, -320]], 5, SKY); } }
};
const SPACE = {
  id: 'space',
  pal: { hood: SUIT, hoodSh: SUIT_SH, hoodHi: SUIT_HI, pants: '#dfe3ee', pantsSh: '#b8c0d0', shoe: '#ffffff', sole: SVIO },
  cape: SUIT_SH, skirt: SUIT_SH,
  jacket: spaceSuit, head: bubble, back: jetpack,
  names: { kira: 'Кіра-Астронавтка', matvii: 'Матвій-Астронавт' },
  desc: 'Білий скафандр зі світними кнопками і зіркою, скляний шолом з антеною, реактивний ранець з блакитним вогнем.',
};
HAVE[9] = { sava: 'sava_space', ilya: 'ilya_space', alisa: 'alisa_space', sasha: 'sasha_space', marik: 'marik_space', sonya: 'sonya_space', ira: 'ira_space' };

// ================= world 10: Динозаври (the dinosaur age: a spotted hide tunic, a tooth necklace, a bone headband, a stone axe on the back) =================
const HIDE = '#e0a04a', HIDE_SH = '#b87a2e', HIDE_HI = '#f4c47a', SPOT = '#6a3a1a', BONE = '#f6efd8', BONE_SH = '#d8ccaa', ROPE = '#8a6a3a', STONE = '#8a8e96';
const hideSpots = (g, spots) => { for (const [x, y, r] of spots) { blob(g, [[x - r, y], [x - r * 0.3, y - r * 0.8], [x + r * 0.7, y - r * 0.6], [x + r, y + r * 0.2], [x + r * 0.2, y + r * 0.8], [x - r * 0.7, y + r * 0.6]]); g.fillStyle = SPOT; g.fill(); } };
const bone = (g, x, y, len, rot, lw) => { g.save(); g.translate(x, y); g.rotate(rot); const h = len / 2;
  g.beginPath(); g.moveTo(-h, -4); g.lineTo(h, -4); g.arc(h, -7, 6, Math.PI * 0.6, Math.PI * 1.9, true); g.arc(h + 2, 5, 6, Math.PI * 1.5, Math.PI * 0.6); g.lineTo(-h, 4); g.arc(-h - 2, 5, 6, Math.PI * 0.4, Math.PI * 1.5); g.arc(-h, -7, 6, Math.PI * 1.1, Math.PI * 0.4, true); g.closePath(); ink(g, BONE, lw); g.restore(); };
const tooth = (g, x, y, r, lw) => { poly(g, [[x - r * 0.5, y], [x + r * 0.5, y], [x, y + r * 1.6]]); ink(g, BONE, lw); };
const toothNecklace = (g, pts, lw) => { g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = ROPE; g.lineWidth = 3; g.stroke(); g.restore(); pts.slice(1, -1).forEach(([x, y], i) => tooth(g, x, y, i === Math.floor((pts.length - 2) / 2) ? 12 : 8, lw)); };
const stoneTunic = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = HIDE; g.fillRect(-70, -140, 140, 160); g.fillStyle = HIDE_SH; g.fillRect(-70, -140, 22, 160);
      hideSpots(g, [[-20, -96, 10], [24, -60, 12], [-28, -30, 8], [30, -116, 7], [4, -4, 9]]);
      poly(g, [[-70, -14], [70, -14], [70, 0], [-70, 0]]); g.fillStyle = ROPE; g.fill(); for (let x = -64; x < 70; x += 12) line(g, [[x, -14], [x + 6, 0]], 2, '#5a4220');
      g.fillStyle = HIDE; poly(g, [[-70, 0], [-50, 14], [-30, 2], [-10, 16], [10, 2], [30, 14], [50, 2], [70, 14], [70, 30], [-70, 30]]); g.fill(); });
    toothNecklace(g, [[-16, -126], [0, -116], [14, -110], [28, -112], [40, -122]], o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = HIDE; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = HIDE_SH; g.fillRect(hw * 0.6, -345, hw, 260);
      hideSpots(g, [[-hw * 0.6, -300, 12], [hw * 0.4, -280, 14], [-hw * 0.2, -236, 10], [hw * 0.7, -222, 9], [-hw * 0.75, -210, 8], [hw * 0.1, -322, 8]]);
      poly(g, [[-hw - 40, -204], [hw + 40, -204], [hw + 40, -190], [-hw - 40, -190]]); g.fillStyle = ROPE; g.fill(); for (let x = -hw - 34; x < hw + 40; x += 12) line(g, [[x, -204], [x + 6, -190]], 2, '#5a4220');
      line(g, [[hw * 0.2, -198], [hw * 0.26, -172]], 4, ROPE); line(g, [[hw * 0.3, -198], [hw * 0.4, -174]], 4, ROPE); });
    toothNecklace(g, [[-hw * 0.6, -334], [-hw * 0.38, -318], [-hw * 0.16, -308], [0, -305], [hw * 0.16, -308], [hw * 0.38, -318], [hw * 0.6, -334]], o.lw * 0.5);
  }
};
// leather headband tied round the head, a bone tucked into it and a small feather
const boneBand = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  const band = () => { g.beginPath(); g.moveTo(cx - 90, -34); g.quadraticCurveTo(cx, -56, cx + 90, -34); g.lineTo(cx + 90, -22); g.quadraticCurveTo(cx, -44, cx - 90, -22); g.closePath(); };
  band(); ink(g, ROPE, lw * 0.7);
  g.save(); band(); g.clip(); for (let x = -84; x < 90; x += 12) line(g, [[cx + x, -54], [cx + x + 6, -20]], 2, '#5a4220'); g.restore();
  if (side) { line(g, [[cx - 62, -28], [cx - 82, 6]], 5, ROPE); line(g, [[cx - 58, -28], [cx - 68, 10]], 5, ROPE); bone(g, cx - 40, -58, 46, -0.9, lw * 0.6); }
  else bone(g, cx + 60, -58, 46, -0.7, lw * 0.6);
  g.save(); g.translate(side ? cx - 22 : cx - 58, -44); g.rotate(side ? -0.5 : -0.3); blob(g, [[0, 0], [-8, -20], [-4, -44], [4, -48], [8, -24]]); ink(g, '#d84a2a', lw * 0.5); g.restore();
};
const stoneAxe = (g, o) => {
  if (o.view !== 'side') return;
  const x = -46 * o.BK - 8;
  g.save(); g.translate(x, -60); g.rotate(-0.5);
  poly(g, [[-5, -70], [5, -70], [5, 70], [-5, 70]]); ink(g, '#8a5a2a', o.lw * 0.7);
  blob(g, [[-6, -84], [26, -96], [40, -76], [30, -54], [-6, -58]]); ink(g, STONE, o.lw * 0.8);
  line(g, [[-6, -70], [6, -62]], 4, ROPE); line(g, [[-6, -62], [6, -70]], 4, ROPE);
  g.restore();
};
const DINOS = {
  id: 'dino',
  pal: { hood: HIDE, hoodSh: HIDE_SH, hoodHi: HIDE_HI, pants: '#7a5230', pantsSh: '#5a3a1e', shoe: '#a0703a', sole: '#5a3a1e' },
  cape: HIDE_SH, skirt: HIDE,
  jacket: stoneTunic, head: boneBand, back: stoneAxe,
  hoodMark: view => (g, lw) => { const x = view === 'side' ? 26 : 0; bone(g, x, -74, 40, -0.3, 4); },
  capMark: view => (g, lw) => bone(g, view === 'side' ? 30 : 34, -96, 40, -0.5, 4),
  hoodPal: { hood: HIDE, rim: 'rgba(216,74,42,.5)', trim: SPOT, face: ['#140a04', '#1e1208', '#2e1c0c'], glow: ['rgba(255,240,210,.95)', 'rgba(255,170,80,.3)', 'rgba(255,170,80,0)'] },
  hatPal: { hat: HIDE, hatSh: HIDE_SH, band: ROPE, mask: '#5a3a1e', feather: '#d84a2a', rib: BONE },
  hatMark: (g, lw, view) => bone(g, view === 'side' ? 20 : 0, -76, 40, -0.2, 4),
  theme: { ira: { CAP: HIDE, CAP_SH: HIDE_SH } },
  names: { sava: 'Сава з печери', ilya: 'Ілюша з печери', alisa: 'Аліса з печери', sasha: 'Саша з печери', marik: 'Марік з печери', kira: 'Кіра з печери', matvii: 'Матвій з печери', sonya: 'Соня з печери', ira: 'Іра з печери' },
  desc: 'Туніка зі шкури в плямах, пояс-мотузка, намисто з зубів, шкіряна пов\'язка з кісткою й пером, кам\'яна сокира за спиною.',
};

// ================= world 11: Піратське море (striped shirt, a brown vest with gold buttons, a red sash, a red bandana with white dots) =================
const PRED = '#d8343a', PRED_SH = '#a8222a', VEST = '#6a4426', VEST_SH = '#4a2e18', STRIPE = '#f6f2ea', PGOLD = '#ffc93a';
const skull = (g, x, y, r, lw) => {
  for (const a of [0.7, -0.7]) { g.save(); g.translate(x, y + r * 0.9); g.rotate(a); poly(g, [[-r * 1.3, -r * 0.16], [r * 1.3, -r * 0.16], [r * 1.3, r * 0.16], [-r * 1.3, r * 0.16]]); ink(g, '#ffffff', lw * 0.4); g.restore(); }
  ell(g, x, y, r, r * 0.9); ink(g, '#ffffff', lw * 0.5); for (const sd of [-1, 1]) { ell(g, x + sd * r * 0.38, y, r * 0.24, r * 0.26); g.fillStyle = INK; g.fill(); }
};
const pirateShirt = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = STRIPE; g.fillRect(-70, -140, 140, 160); for (let y = -136; y < 20; y += 24) { g.fillStyle = PRED; g.fillRect(-70, y, 140, 11); }
      g.fillStyle = VEST; g.fillRect(-70, -140, 70, 160); g.fillStyle = VEST_SH; g.fillRect(-70, -140, 20, 160); line(g, [[0, -140], [0, 10]], 3, VEST_SH);
      g.fillStyle = PRED; g.fillRect(-70, -26, 140, 20); });
    poly(g, [[-30, -10], [-40, 26], [-24, 24], [-18, -8]]); ink(g, PRED_SH, o.lw * 0.5);
    for (const y of [-110, -80, -50]) { ell(g, -6, y, 5, 5); ink(g, PGOLD, 2); }
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = STRIPE; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); for (let y = -340; y < -80; y += 26) { g.fillStyle = PRED; g.fillRect(-hw - 40, y, hw * 2 + 80, 12); }
      for (const sd of [-1, 1]) { poly(g, [[sd * (hw + 40), -345], [sd * hw * 0.3, -345], [sd * hw * 0.42, -190], [sd * (hw + 40), -190]]); g.fillStyle = sd > 0 ? VEST_SH : VEST; g.fill(); }
      g.fillStyle = PRED; g.fillRect(-hw - 40, -216, hw * 2 + 80, 22); });
    poly(g, [[hw * 0.36, -204], [hw * 0.24, -164], [hw * 0.42, -166], [hw * 0.5, -200]]); ink(g, PRED_SH, o.lw * 0.5);
    for (const y of [-310, -280, -250]) for (const sd of [-1, 1]) { ell(g, sd * hw * 0.42, y, 5, 5); ink(g, PGOLD, 2); }
    glow(g, PGOLD, 8, () => { ell(g, -hw * 0.6, -205, 9, 9); ink(g, PGOLD, 2.5); });
  }
};
// red bandana tied at the back, white dots, two knot tails
const bandana = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.8); g.translate(0, 30);
  const dome = () => { g.beginPath(); g.moveTo(cx - 90, -32); g.bezierCurveTo(cx - 98, -100, cx - 52, -128, cx, -128); g.bezierCurveTo(cx + 52, -128, cx + 98, -100, cx + 90, -32); g.quadraticCurveTo(cx, -54, cx - 90, -32); g.closePath(); };
  if (side) { blob(g, [[cx - 80, -60], [cx - 120, -40], [cx - 132, -6], [cx - 110, -20], [cx - 96, -48]]); ink(g, PRED_SH, lw * 0.7); blob(g, [[cx - 80, -54], [cx - 104, -18], [cx - 100, 14], [cx - 88, -12]]); ink(g, PRED_SH, lw * 0.7); }
  dome(); ink(g, PRED, lw);
  g.save(); dome(); g.clip(); g.fillStyle = PRED_SH; g.fillRect(side ? cx - 100 : cx + 46, -140, 56, 120);
  for (const [x, y] of [[-62, -92], [-30, -114], [40, -112], [66, -80], [-74, -54], [72, -50]]) { ell(g, cx + x, y, 2.5, 2.5); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); }
  g.beginPath(); g.moveTo(cx - 92, -44); g.quadraticCurveTo(cx, -66, cx + 92, -44); g.strokeStyle = PRED_SH; g.lineWidth = 6; g.stroke(); g.restore();
  dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  skull(g, side ? cx + 46 : cx, -90, 14, lw);
  if (!side) { ell(g, cx + 88, -40, 12, 10); ink(g, PRED_SH, lw * 0.6); }
  g.restore();
};
const PIRATE = {
  id: 'pirate',
  pal: { hood: PRED, hoodSh: PRED_SH, hoodHi: '#f05a5e', pants: '#3a3a4a', pantsSh: '#26262e', shoe: '#2a1a10', sole: '#140c06' },
  cape: VEST, skirt: '#3a3a4a',
  jacket: pirateShirt, head: bandana,
  hoodMark: view => (g, lw) => skull(g, view === 'side' ? 30 : 0, -76, 13, 5),
  capMark: view => (g, lw) => skull(g, view === 'side' ? 36 : 0, -96, 12, 5),
  hoodPal: { hood: '#2a2a34', rim: 'rgba(216,52,58,.55)', trim: PGOLD, face: ['#0a0608', '#14090c', '#201014'], glow: ['rgba(255,240,220,.95)', 'rgba(255,201,58,.3)', 'rgba(255,201,58,0)'] },
  hatPal: { hat: '#2a2a34', hatSh: '#18181e', band: PGOLD, mask: '#18181e', feather: PRED, rib: PGOLD },
  hatMark: (g, lw, view) => skull(g, view === 'side' ? 22 : 0, -78, 12, 5),
  theme: { ira: { CAP: PRED, CAP_SH: PRED_SH } },
  names: { sava: 'Сава-Пірат', ilya: 'Ілюша-Пірат', alisa: 'Аліса-Піратка', sasha: 'Саша-Пірат', marik: 'Марік-Пірат', kira: 'Кіра-Піратка', matvii: 'Матвій-Пірат', sonya: 'Соня-Піратка', ira: 'Іра-Піратка' },
  desc: 'Смугаста сорочка, коричневий жилет із золотими ґудзиками, червоний пояс із золотою монетою, червона бандана в білий горошок.',
};

// ================= world 12: Іграшкова кімната (blue overalls with toy-block patches over a yellow tee, a propeller beanie, a wind-up key on the back) =================
const TBLUE = '#3a7ae0', TBLUE_SH = '#2a5aae', TYEL = '#ffd23f', TYEL_SH = '#e0aa1a', TRED = '#ff4a4a', TGRN = '#3ac85a';
const block = (g, x, y, w, col, lw) => { poly(g, [[x - w / 2, y - w / 2], [x + w / 2, y - w / 2], [x + w / 2, y + w / 2], [x - w / 2, y + w / 2]]); ink(g, col, lw); for (const sd of [-1, 1]) { ell(g, x + sd * w * 0.22, y - w / 2 - 3, w * 0.14, 4); ink(g, col, lw * 0.7); } };
const propeller = (g, x, y, r, lw) => {
  line(g, [[x, y], [x, y - r * 0.5]], 5, INK); line(g, [[x, y], [x, y - r * 0.5]], 2.5, '#c8ccd6');
  for (const [sd, col] of [[-1, TRED], [1, TBLUE]]) { g.beginPath(); g.ellipse(x + sd * r * 0.55, y - r * 0.55, r * 0.55, r * 0.16, sd * 0.12, 0, Math.PI * 2); ink(g, col, lw * 0.6); }
  ell(g, x, y - r * 0.55, 5, 5); ink(g, TYEL, lw * 0.5);
};
const toyOveralls = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = TYEL; g.fillRect(-70, -140, 140, 160); g.fillStyle = TBLUE; g.fillRect(-70, -84, 140, 110); g.fillStyle = TBLUE_SH; g.fillRect(-70, -84, 22, 110);
      poly(g, [[-6, -140], [14, -140], [20, -84], [0, -84]]); g.fillStyle = TBLUE; g.fill(); });
    ell(g, 10, -88, 6, 6); ink(g, TYEL, 2.5); block(g, 24, -44, 22, TRED, o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = TYEL; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = TYEL_SH; g.fillRect(hw * 0.6, -345, hw, 120);
      poly(g, [[-hw * 0.62, -276], [hw * 0.62, -276], [hw + 40, -250], [hw + 40, -80], [-hw - 40, -80], [-hw - 40, -250]]); g.fillStyle = TBLUE; g.fill();
      g.fillStyle = TBLUE_SH; g.fillRect(hw * 0.6, -276, hw, 200);
      for (const sd of [-1, 1]) { poly(g, [[sd * hw * 0.6, -345], [sd * hw * 0.32, -345], [sd * hw * 0.36, -276], [sd * hw * 0.64, -276]]); g.fillStyle = TBLUE; g.fill(); } });
    for (const sd of [-1, 1]) { ell(g, sd * hw * 0.48, -272, 7, 7); ink(g, TYEL, 2.5); }
    block(g, -hw * 0.3, -232, 26, TRED, o.lw * 0.5); block(g, hw * 0.24, -236, 22, TGRN, o.lw * 0.5);
    poly(g, [[-hw * 0.42, -214], [hw * 0.42, -214], [hw * 0.38, -190], [-hw * 0.38, -190]]); g.strokeStyle = TBLUE_SH; g.lineWidth = 3; g.stroke();
  }
};
// four-colour beanie with a little propeller on top, sized to the head
const propBeanie = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.8); g.translate(0, 30);
  const dome = () => { g.beginPath(); g.moveTo(cx - 90, -32); g.bezierCurveTo(cx - 98, -100, cx - 52, -128, cx, -128); g.bezierCurveTo(cx + 52, -128, cx + 98, -100, cx + 90, -32); g.quadraticCurveTo(cx, -54, cx - 90, -32); g.closePath(); };
  dome(); ink(g, TYEL, lw);
  g.save(); dome(); g.clip(); const cols = [TRED, TYEL, TBLUE, TGRN];
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx, -128); g.lineTo(cx - 120 + i * 60, -20); g.lineTo(cx - 60 + i * 60, -20); g.closePath(); g.fillStyle = cols[i]; g.fill(); }
  g.beginPath(); g.moveTo(cx - 92, -44); g.quadraticCurveTo(cx, -66, cx + 92, -44); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 8; g.stroke(); g.restore();
  dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  propeller(g, cx, -128, 60, lw);
  g.restore();
};
const windKey = (g, o) => {
  if (o.view !== 'side') return;
  const x = -46 * o.BK - 8, y = -70;
  line(g, [[x, y], [x - 30, y]], 8, INK); line(g, [[x, y], [x - 30, y]], 4, '#c8ccd6');
  for (const sd of [-1, 1]) { ell(g, x - 40, y + sd * 16, 12, 16); ink(g, TYEL, o.lw * 0.6); ell(g, x - 40, y + sd * 16, 4, 6); g.fillStyle = INK; g.fill(); }
};
const TOYS = {
  id: 'toy',
  pal: { hood: TBLUE, hoodSh: TBLUE_SH, hoodHi: '#6a9cf0', pants: TBLUE, pantsSh: TBLUE_SH, shoe: TRED, sole: '#ffffff' },
  cape: TRED, skirt: TBLUE,
  jacket: toyOveralls, head: propBeanie, back: windKey,
  fit: { marik: { side: [6, 4, 0.94] }, matvii: { front: [0, 10, 1], side: [-16, 10, 0.96] } },
  hoodMark: view => (g, lw) => propeller(g, view === 'side' ? 0 : 0, -96, 50, 5),
  capMark: view => (g, lw) => propeller(g, view === 'side' ? 6 : 0, -118, 46, 5),
  hoodPal: { hood: TBLUE, rim: 'rgba(255,210,63,.55)', trim: TYEL, face: ['#060a18', '#0a1026', '#141c3a'], glow: ['rgba(255,250,220,.95)', 'rgba(255,210,63,.3)', 'rgba(255,210,63,0)'] },
  hatPal: { hat: TYEL, hatSh: TYEL_SH, band: TRED, mask: TBLUE_SH, feather: TGRN, rib: TBLUE },
  hatMark: (g, lw, view) => block(g, view === 'side' ? 20 : 0, -78, 18, TRED, 4),
  theme: { ira: { CAP: TYEL, CAP_SH: TYEL_SH } },
  names: { sava: 'Сава-Іграшка', ilya: 'Ілюша-Іграшка', alisa: 'Аліса-Іграшка', sasha: 'Саша-Іграшка', marik: 'Марік-Іграшка', kira: 'Кіра-Іграшка', matvii: 'Матвій-Іграшка', sonya: 'Соня-Іграшка', ira: 'Іра-Іграшка' },
  desc: 'Сині комбінезон-шорти з кубиками конструктора на жовтій футболці, різнокольорова шапка з пропелером, ключик заводної іграшки на спині.',
};

// ================= world 13: Цукеркова країна (pink jacket with sprinkles and a candy-cane zip, a lollipop badge, a cupcake hat with a cherry) =================
const CPINK = '#ff8ac8', CPINK_SH = '#e05ea6', CPINK_HI = '#ffc2e2', CREAM = '#fff6ec', CREAM_SH = '#f0dcc8', CHERRY = '#e8243a', CAKE = '#c88a4a', CAKE_SH = '#a06a32', MINT = '#7ae0c8';
const SPRINK = ['#ffd23f', '#3ac8ff', '#7ae0c8', '#ffffff', '#a77bff'];
const sprinkles = (g, x0, x1, y0, y1, seed) => { for (let i = 0; i < 16; i++) { const x = x0 + T.h2(i, 1, seed) * (x1 - x0), y = y0 + T.h2(i, 2, seed) * (y1 - y0), a = T.h2(i, 3, seed) * 3; g.save(); g.translate(x, y); g.rotate(a); g.lineCap = 'round'; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.strokeStyle = SPRINK[i % 5]; g.lineWidth = 4; g.stroke(); g.restore(); } };
const lolly = (g, x, y, r, lw) => { line(g, [[x, y], [x, y + r * 2]], 5, INK); line(g, [[x, y], [x, y + r * 2]], 2.5, '#ffffff'); ell(g, x, y, r, r); ink(g, '#ffffff', lw * 0.5);
  g.save(); ell(g, x, y, r - 2, r - 2); g.clip(); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x, y, r * (0.3 + k * 0.22), k, k + 3.6); g.strokeStyle = k % 2 ? CPINK : MINT; g.lineWidth = 4; g.stroke(); } g.restore(); };
const candyJacket = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = CPINK; g.fillRect(-70, -140, 140, 160); g.fillStyle = CPINK_SH; g.fillRect(-70, -140, 22, 160); sprinkles(g, -50, 60, -130, 0, 3);
      g.fillStyle = '#ffffff'; g.fillRect(-70, -12, 140, 12); for (let x = -70; x < 70; x += 16) { poly(g, [[x, -12], [x + 8, -12], [x + 16, 0], [x + 8, 0]]); g.fillStyle = CHERRY; g.fill(); } });
    lolly(g, 22, -96, 14, o.lw);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = CPINK; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = CPINK_SH; g.fillRect(hw * 0.6, -345, hw, 260); sprinkles(g, -hw, hw, -335, -200, 7);
      g.fillStyle = '#ffffff'; g.fillRect(-8, -345, 16, 160); for (let y = -345; y < -185; y += 18) { poly(g, [[-8, y], [8, y + 9], [8, y + 18], [-8, y + 9]]); g.fillStyle = CHERRY; g.fill(); }
      g.fillStyle = '#ffffff'; g.fillRect(-hw - 40, -204, hw * 2 + 80, 14); for (let x = -hw - 40; x < hw + 40; x += 16) { poly(g, [[x, -204], [x + 8, -204], [x + 16, -190], [x + 8, -190]]); g.fillStyle = CHERRY; g.fill(); } });
    lolly(g, -hw * 0.5, -290, 16, o.lw);
  }
};
// cupcake hat: a pink wrapper band, a cream swirl and a cherry on top, sized to the head
const cupcake = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.8); g.translate(0, 30);
  const swirl = () => { g.beginPath(); g.moveTo(cx - 94, -54); g.bezierCurveTo(cx - 110, -96, cx - 70, -112, cx - 40, -104); g.bezierCurveTo(cx - 40, -134, cx + 40, -134, cx + 40, -104); g.bezierCurveTo(cx + 70, -112, cx + 110, -96, cx + 94, -54); g.closePath(); };
  swirl(); ink(g, CREAM, lw);
  g.save(); swirl(); g.clip(); g.fillStyle = CREAM_SH; g.fillRect(side ? cx - 100 : cx + 50, -140, 50, 100);
  g.beginPath(); g.moveTo(cx - 80, -76); g.quadraticCurveTo(cx, -100, cx + 80, -76); g.strokeStyle = CREAM_SH; g.lineWidth = 4; g.stroke(); sprinkles(g, cx - 70, cx + 70, -120, -64, 11); g.restore();
  const band = () => { g.beginPath(); g.moveTo(cx - 92, -58); g.quadraticCurveTo(cx, -80, cx + 92, -58); g.lineTo(cx + 88, -26); g.quadraticCurveTo(cx, -48, cx - 88, -26); g.closePath(); };
  band(); ink(g, CPINK, lw);
  g.save(); band(); g.clip(); for (let x = -84; x <= 84; x += 14) line(g, [[cx + x, -84], [cx + x * 0.94, -20]], 3, CPINK_SH); g.restore();
  ell(g, cx + (side ? 6 : 0), -136, 14, 14); ink(g, CHERRY, lw * 0.8); ell(g, cx + (side ? 2 : -4), -140, 4, 3); g.fillStyle = '#ffffff'; g.fill();
  g.beginPath(); g.moveTo(cx + (side ? 6 : 0), -148); g.quadraticCurveTo(cx + 14, -166, cx + 24, -168); g.strokeStyle = '#3a8a2a'; g.lineWidth = 4; g.stroke();
  g.restore();
};
const cherry = (g, x, y, r, lw) => { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r, y - r * 2.4, x + r * 1.8, y - r * 2.5); g.strokeStyle = '#3a8a2a'; g.lineWidth = 4; g.stroke(); ell(g, x, y, r, r); ink(g, CHERRY, lw); ell(g, x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.22); g.fillStyle = '#ffffff'; g.fill(); };
const CANDY = {
  id: 'candy',
  pal: { hood: CPINK, hoodSh: CPINK_SH, hoodHi: CPINK_HI, pants: CREAM, pantsSh: CREAM_SH, shoe: CPINK, sole: '#ffffff' },
  cape: MINT, skirt: MINT,
  jacket: candyJacket, head: cupcake,
  fit: { marik: { side: [0, 4, 0.84, 0.94] }, matvii: { front: [0, 10, 1], side: [-6, 10, 0.76, 0.96] } },
  hoodMark: view => (g, lw) => cherry(g, view === 'side' ? 28 : 0, -72, 11, 4),
  capMark: view => (g, lw) => cherry(g, view === 'side' ? 34 : 0, -94, 11, 4),
  hoodPal: { hood: CPINK, rim: 'rgba(255,255,255,.6)', trim: MINT, face: ['#1a0612', '#260a1a', '#3a1228'], glow: ['rgba(255,245,250,.95)', 'rgba(255,138,200,.3)', 'rgba(255,138,200,0)'] },
  hatPal: { hat: CPINK, hatSh: CPINK_SH, band: '#ffffff', mask: CPINK_SH, feather: MINT, rib: CHERRY },
  hatMark: (g, lw, view) => lolly(g, view === 'side' ? 22 : 0, -82, 12, 4),
  theme: { ira: { CAP: CPINK, CAP_SH: CPINK_SH } },
  names: { sava: 'Сава-Цукерка', ilya: 'Ілюша-Цукерка', alisa: 'Аліса-Цукерка', sasha: 'Саша-Цукерка', marik: 'Марік-Цукерка', kira: 'Кіра-Цукерка', matvii: 'Матвій-Цукерка', sonya: 'Соня-Цукерка', ira: 'Іра-Цукерка' },
  desc: 'Рожева куртка з посипкою і застібкою-льодяником, значок-льодяник, шапка-капкейк із кремом і вишенькою.',
};

// ================= world 14: Дикий Захід (red plaid shirt, a brown leather vest with a sheriff star, a yellow neckerchief, a cowboy hat sized to the head) =================
const PLAID = '#d8443a', PLAID_DK = '#9a2a24', LEATHER = '#8a5a32', LEATHER_SH = '#64401e', LEATHER_HI = '#b07a48', HATB = '#a8743e', HATB_SH = '#7a5226', SGOLD = '#ffc93a', NECK = '#ffd23f';
const plaid = (g, x0, y0, x1, y1) => { g.fillStyle = PLAID; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.fillStyle = 'rgba(80,10,10,.35)'; for (let x = x0; x < x1; x += 22) g.fillRect(x, y0, 8, y1 - y0); for (let y = y0; y < y1; y += 22) g.fillRect(x0, y, x1 - x0, 8); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for (let x = x0 + 15; x < x1; x += 22) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); } };
const sheriffStar = (g, x, y, r, lw) => { const p = []; for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + k * Math.PI / 6, rr = k % 2 ? r * 0.5 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } glow(g, SGOLD, 8, () => { poly(g, p); ink(g, SGOLD, lw); }); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; ell(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.16, r * 0.16); g.fillStyle = SGOLD; g.fill(); } ell(g, x, y, r * 0.22, r * 0.22); g.fillStyle = '#d89a10'; g.fill(); };
const westShirt = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { plaid(g, -70, -140, 70, 20); g.fillStyle = LEATHER; g.fillRect(-70, -140, 76, 160); g.fillStyle = LEATHER_SH; g.fillRect(-70, -140, 20, 160);
      for (let y = -130; y < 10; y += 14) line(g, [[4, y], [10, y + 6]], 2, '#e8c890'); g.fillStyle = LEATHER_SH; g.fillRect(-70, -16, 140, 14); });
    poly(g, [[-2, -130], [40, -130], [26, -100]]); ink(g, NECK, o.lw * 0.5);
    poly(g, [[-6, -16], [10, -16], [10, -2], [-6, -2]]); ink(g, SGOLD, 2);
    sheriffStar(g, -24, -92, 15, o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { plaid(g, -hw - 40, -345, hw + 40, -85);
      for (const sd of [-1, 1]) { poly(g, [[sd * (hw + 40), -345], [sd * hw * 0.28, -345], [sd * hw * 0.36, -200], [sd * (hw + 40), -200]]); g.fillStyle = sd > 0 ? LEATHER_SH : LEATHER; g.fill(); for (let y = -335; y < -205; y += 14) line(g, [[sd * hw * 0.32, y], [sd * hw * 0.42, y + 6]], 2, '#e8c890'); }
      g.fillStyle = LEATHER_SH; g.fillRect(-hw - 40, -206, hw * 2 + 80, 16); });
    poly(g, [[-hw * 0.32, -342], [hw * 0.32, -342], [0, -300]]); ink(g, NECK, o.lw * 0.5);
    poly(g, [[-14, -208], [14, -208], [14, -188], [-14, -188]]); ink(g, SGOLD, 2.5);
    sheriffStar(g, -hw * 0.6, -280, 16, o.lw * 0.5);
  }
};
// cowboy hat: a dented crown that hugs the head, a short curled brim, a band with a small star
const cowboyHat = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, 24); g.scale(0.96, 1);
  if (side) { g.beginPath(); g.moveTo(cx - 116, -44); g.quadraticCurveTo(cx - 120, -62, cx - 104, -58); g.quadraticCurveTo(cx, -46, cx + 104, -58); g.quadraticCurveTo(cx + 124, -62, cx + 118, -40); g.quadraticCurveTo(cx, -24, cx - 116, -44); g.closePath(); ink(g, HATB_SH, lw); }
  else { g.beginPath(); g.moveTo(cx - 128, -56); g.quadraticCurveTo(cx - 132, -82, cx - 112, -70); g.quadraticCurveTo(cx, -50, cx + 112, -70); g.quadraticCurveTo(cx + 132, -82, cx + 128, -56); g.quadraticCurveTo(cx, -24, cx - 128, -56); g.closePath(); ink(g, HATB_SH, lw); }
  const crown = () => { g.beginPath(); g.moveTo(cx - 80, -50); g.bezierCurveTo(cx - 88, -110, cx - 60, -136, cx - 26, -124); g.quadraticCurveTo(cx, -112, cx + 26, -124); g.bezierCurveTo(cx + 60, -136, cx + 88, -110, cx + 80, -50); g.closePath(); };
  crown(); ink(g, HATB, lw);
  g.save(); crown(); g.clip(); g.fillStyle = HATB_SH; g.fillRect(side ? cx - 100 : cx + 44, -140, 56, 100); g.fillStyle = LEATHER_SH; g.fillRect(cx - 100, -74, 200, 18); g.restore();
  crown(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  sheriffStar(g, side ? cx + 50 : cx, -65, 9, lw * 0.4);
  g.restore();
};
// Kira's whip: a wrapped brown handle and a long tapering lash that curls at the end (tool frame: +y runs away from the hand)
const whip = (g) => {
  poly(g, [[-7, -18], [7, -18], [6, 40], [-6, 40]]); ink(g, '#6a4220', 4); for (let y = -10; y < 40; y += 9) line(g, [[-7, y], [7, y + 5]], 2.5, '#3a2210');
  const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([Math.sin(u * 5) * 26 * u + u * u * 40, 40 + u * 190 - Math.max(0, u - 0.8) * 120]); }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, col] of [[4, INK], [0, '#8a5a2a']]) for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.strokeStyle = col; g.lineWidth = (9 - i * 0.22) + w; g.stroke(); }
  g.restore();
};
T.TOOL_EXT.kiraWhip = whip;
T.TOOL_EXT.kiraWhipFront = (g) => { g.save(); g.rotate(Math.PI); whip(g); g.restore(); };
const WEST = {
  id: 'west',
  pal: { hood: LEATHER, hoodSh: LEATHER_SH, hoodHi: LEATHER_HI, pants: '#3a5a8a', pantsSh: '#2a4266', shoe: '#6a4220', sole: '#3a2210' },
  cape: LEATHER_SH, skirt: '#3a5a8a',
  jacket: westShirt, head: cowboyHat,
  tool: { sava: null, ilya: null, alisa: null, sasha: null, kira: { side: 'kiraWhip', front: 'kiraWhipFront' } },
  fit: { marik: { side: [4, -4, 0.92, 1.04] }, matvii: { front: [0, 4, 1, 1.04], side: [-6, 2, 0.84, 1.06] } },
  hoodMark: view => (g, lw) => sheriffStar(g, view === 'side' ? 30 : 0, -74, 13, 3),
  capMark: view => (g, lw) => sheriffStar(g, view === 'side' ? 34 : 0, -94, 12, 3),
  hoodPal: { hood: LEATHER, rim: 'rgba(255,201,58,.5)', trim: SGOLD, face: ['#140a04', '#1e1208', '#2e1c0c'], glow: ['rgba(255,240,210,.95)', 'rgba(255,201,58,.3)', 'rgba(255,201,58,0)'] },
  hatPal: { hat: HATB, hatSh: HATB_SH, band: LEATHER_SH, mask: '#3a2210', feather: NECK, rib: SGOLD },
  hatMark: (g, lw, view) => sheriffStar(g, view === 'side' ? 22 : 0, -76, 11, 3),
  theme: { ira: { CAP: HATB, CAP_SH: HATB_SH } },
  names: { sava: 'Сава-Шериф', ilya: 'Ілюша-Шериф', alisa: 'Аліса-Шериф', sasha: 'Саша-Шериф', marik: 'Марік-Шериф', kira: 'Кіра-Шериф', matvii: 'Матвій-Шериф', sonya: 'Соня-Шериф', ira: 'Іра-Шериф' },
  desc: 'Червона сорочка в клітинку, шкіряний жилет із бахромою і зіркою шерифа, жовта хустка на шиї, ковбойський капелюх.',
};

// ================= world 15: Зачарований ліс (moss-green tunic with silver leaves and glowing fireflies, a mushroom pouch, a leaf-and-flower wreath with glowing berries) =================
const MOSS = '#4a8a5a', MOSS_SH = '#336a42', MOSS_HI = '#7ab88a', FVIO = '#b07adf', FIRE = '#e8ff7a', BERRY = '#ff6ab0', BARK = '#7a5a3a';
const fireflies = (g, pts) => { for (const [x, y] of pts) glow(g, FIRE, 12, () => { ell(g, x, y, 4, 4); g.fillStyle = FIRE; g.fill(); }); };
const mushroom = (g, x, y, r, lw) => { poly(g, [[x - r * 0.3, y], [x + r * 0.3, y], [x + r * 0.26, y + r * 0.9], [x - r * 0.26, y + r * 0.9]]); ink(g, '#f6efd8', lw); glow(g, FVIO, 10, () => { g.beginPath(); g.moveTo(x - r, y + 2); g.quadraticCurveTo(x - r, y - r * 0.9, x, y - r * 0.9); g.quadraticCurveTo(x + r, y - r * 0.9, x + r, y + 2); g.closePath(); ink(g, FVIO, lw); }); for (const [dx, dy] of [[-0.4, -0.35], [0.3, -0.5], [0.5, -0.1]]) { ell(g, x + dx * r, y + dy * r, r * 0.14, r * 0.12); g.fillStyle = '#ffffff'; g.fill(); } };
const forestTunic = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = MOSS; g.fillRect(-70, -140, 140, 160); g.fillStyle = MOSS_SH; g.fillRect(-70, -140, 22, 160);
      leaf(g, -20, -100, 16, 0.6, 'rgba(230,240,255,.55)'); leaf(g, 24, -50, 14, -0.5, 'rgba(230,240,255,.55)');
      g.fillStyle = BARK; g.fillRect(-70, -14, 140, 12); });
    fireflies(g, [[30, -116], [-30, -60], [40, -80]]);
    mushroom(g, 22, -30, 14, o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = MOSS; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = MOSS_SH; g.fillRect(hw * 0.6, -345, hw, 260);
      poly(g, [[-hw * 0.3, -345], [hw * 0.3, -345], [0, -290]]); g.fillStyle = MOSS_HI; g.fill();
      for (const [x, y, a] of [[-0.6, -300, 0.6], [0.5, -260, -0.5], [-0.4, -230, 0.4], [0.62, -320, -0.3]]) leaf(g, x * hw, y, 18, a, 'rgba(230,240,255,.55)');
      g.fillStyle = BARK; g.fillRect(-hw - 40, -204, hw * 2 + 80, 14); });
    fireflies(g, [[-hw * 0.2, -320], [hw * 0.3, -296], [-hw * 0.7, -250], [hw * 0.6, -230]]);
    mushroom(g, hw * 0.48, -192, 16, o.lw * 0.5);
  }
};
// wreath of leaves round the head with pink flowers and glowing berries
const flowerC = (g, x, y, r) => { for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; ell(g, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.5); g.fillStyle = BERRY; g.fill(); } ell(g, x, y, r * 0.35, r * 0.35); g.fillStyle = '#ffd23f'; g.fill(); };
const forestWreath = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0, x0 = side ? cx - 66 : cx - 72, x1 = side ? cx + 70 : cx + 72;
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, x = x0 + t * (x1 - x0), y = side ? -50 - Math.sin(t * Math.PI) * 16 : -54 - Math.sin(t * Math.PI) * 20; pts.push([x, y]); }
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = INK; g.lineWidth = 14; g.stroke(); g.strokeStyle = BARK; g.lineWidth = 8; g.stroke(); g.restore();
  pts.forEach(([x, y], i) => { leaf(g, x, y + 6, 18, 0.5 - (i % 2) * 1.0, MOSS); leaf(g, x, y - 14, 20, -0.9 + (i % 2) * 1.8, i % 3 ? MOSS_HI : MOSS); leaf(g, x, y - 30, 16, -1.4 + (i % 2) * 2.8, MOSS_HI); });
  for (const i of side ? [2, 5, 7] : [1, 4, 7]) flowerC(g, pts[i][0], pts[i][1] - 12, 15);
  for (const i of side ? [3, 6] : [2, 3, 5, 6]) glow(g, FVIO, 10, () => { ell(g, pts[i][0], pts[i][1] - 26, 6, 6); g.fillStyle = FVIO; g.fill(); });
};
const FOREST = {
  id: 'forest',
  pal: { hood: MOSS, hoodSh: MOSS_SH, hoodHi: MOSS_HI, pants: '#5a4a3a', pantsSh: '#40342a', shoe: BARK, sole: '#4a3220' },
  cape: MOSS_SH, skirt: FVIO,
  jacket: forestTunic, head: forestWreath,
  fit: { marik: { side: [0, 4, 0.86, 1] }, matvii: { front: [0, 10, 0.94, 1], side: [-6, 10, 0.8, 1] } },
  hoodMark: view => (g, lw) => mushroom(g, view === 'side' ? 30 : 0, -72, 13, 4),
  capMark: view => (g, lw) => flowerC(g, view === 'side' ? 36 : 0, -94, 13),
  hoodPal: { hood: MOSS, rim: 'rgba(232,255,122,.55)', trim: FVIO, face: ['#04100a', '#081a10', '#10281a'], glow: ['rgba(240,255,220,.95)', 'rgba(176,122,223,.3)', 'rgba(176,122,223,0)'] },
  hatPal: { hat: MOSS, hatSh: MOSS_SH, band: BARK, mask: MOSS_SH, feather: FVIO, rib: BERRY },
  hatMark: (g, lw, view) => flowerC(g, view === 'side' ? 22 : 0, -76, 12),
  theme: { ira: { CAP: MOSS, CAP_SH: MOSS_SH } },
  names: { sava: 'Сава-Лісовик', ilya: 'Ілюша-Лісовик', alisa: 'Аліса-Лісовичка', sasha: 'Саша-Лісовик', marik: 'Марік-Лісовик', kira: 'Кіра-Лісовичка', matvii: 'Матвій-Лісовик', sonya: 'Соня-Лісовичка', ira: 'Іра-Лісовичка' },
  desc: 'Туніка кольору моху зі срібним листям і світлячками, грибочок, що світиться, вінок із листя, квітів і чарівних ягід.',
};

// ================= world 16: Арктика (orange polar expedition parka with silver stripes and a penguin patch, a white polar-bear hat with round ears) =================
const PARKA = '#d8343a', PARKA_SH = '#a8222a', PARKA_HI = '#f05a5e', FUR = '#f6f4ee', FUR_SH = '#d8d4ca', REFL2 = '#e8eef6';
const penguin = (g, x, y, r, lw) => { ell(g, x, y, r * 0.7, r); ink(g, '#2a2c3a', lw); ell(g, x, y + r * 0.3, r * 0.4, r * 0.55); g.fillStyle = '#ffffff'; g.fill(); ell(g, x, y - r * 0.45, r * 0.42, r * 0.3); g.fillStyle = '#ffffff'; g.fill(); for (const sd of [-1, 1]) { ell(g, x + sd * r * 0.2, y - r * 0.5, r * 0.08, r * 0.1); g.fillStyle = INK; g.fill(); } poly(g, [[x - r * 0.14, y - r * 0.32], [x + r * 0.14, y - r * 0.32], [x, y - r * 0.12]]); g.fillStyle = '#ffb020'; g.fill(); for (const sd of [-1, 1]) { ell(g, x + sd * r * 0.25, y + r * 0.95, r * 0.2, r * 0.1); g.fillStyle = '#ffb020'; g.fill(); } };
const furEdge = (g, pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; for (let t = 0; t < 1; t += 0.2) { ell(g, ax + (bx - ax) * t, ay + (by - ay) * t, r, r * 0.8); g.fillStyle = FUR; g.fill(); } } };
const arcticParka = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = PARKA; g.fillRect(-70, -140, 140, 160); g.fillStyle = PARKA_SH; g.fillRect(-70, -140, 22, 160);
      for (let y = -126; y < 10; y += 34) line(g, [[-70, y], [70, y]], 2.5, 'rgba(0,0,0,.14)'); });
    furEdge(g, [[-34, -134], [10, -128], [44, -116]], 13);
    penguin(g, 20, -80, 22, o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = PARKA; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = PARKA_SH; g.fillRect(hw * 0.6, -345, hw, 260);
      for (let y = -320; y < -190; y += 34) line(g, [[-hw - 40, y], [hw + 40, y]], 3, 'rgba(0,0,0,.14)');
      line(g, [[0, -340], [0, -190]], 4, PARKA_SH); });
    furEdge(g, [[-hw * 0.8, -342], [0, -324], [hw * 0.8, -342]], 15);
    penguin(g, -hw * 0.46, -270, 26, o.lw * 0.5);
  }
};
// white fluffy polar-bear hat with two round ears, sized to the head
const bearHat = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.8); g.translate(0, 30);
  const ears = side ? [[cx - 30, -118]] : [[cx - 62, -110], [cx + 62, -110]];
  for (const [x, y] of ears) { ell(g, x, y, 34, 32); ink(g, FUR, lw); ell(g, x, y + 3, 17, 15); g.fillStyle = '#f4b8c8'; g.fill(); }
  const dome = () => { g.beginPath(); g.moveTo(cx - 90, -30); g.bezierCurveTo(cx - 98, -100, cx - 52, -128, cx, -128); g.bezierCurveTo(cx + 52, -128, cx + 98, -100, cx + 90, -30); g.quadraticCurveTo(cx, -52, cx - 90, -30); g.closePath(); };
  dome(); ink(g, FUR, lw);
  g.save(); dome(); g.clip(); g.fillStyle = FUR_SH; g.fillRect(side ? cx - 100 : cx + 48, -140, 54, 120);
  for (const [x, y] of [[-50, -100], [-10, -116], [30, -104], [60, -76], [-66, -64], [10, -80]]) { g.beginPath(); g.arc(cx + x, y, 8, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = 'rgba(160,160,170,.45)'; g.lineWidth = 2.5; g.stroke(); }
  g.restore();
  dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  for (let i = 0; i <= 9; i++) { const t = i / 9, x = cx - 88 + t * 176, y = -34 - Math.sin(t * Math.PI) * 18; ell(g, x, y, 15, 13); ink(g, FUR, lw * 0.6); }
  g.restore();
};
const ARCTIC = {
  id: 'arctic',
  pal: { hood: PARKA, hoodSh: PARKA_SH, hoodHi: PARKA_HI, pants: '#3a4a66', pantsSh: '#2a364c', shoe: FUR, sole: '#6a7080' },
  cape: PARKA_SH, skirt: '#3a4a66',
  jacket: arcticParka, head: bearHat,
  fit: { marik: { side: [0, 4, 0.84, 0.94] }, matvii: { front: [0, 10, 0.94, 1], side: [-6, 10, 0.76, 0.96] } },
  hoodMark: view => (g, lw) => { for (const x of view === 'side' ? [-20] : [-46, 46]) { ell(g, x, -86, 16, 15); ink(g, FUR, 4); ell(g, x, -85, 7, 6); g.fillStyle = '#f4b8c8'; g.fill(); } },
  capMark: view => (g, lw) => penguin(g, view === 'side' ? 34 : 0, -94, 13, 4),
  hoodPal: { hood: FUR, rim: 'rgba(255,122,42,.55)', trim: PARKA, face: ['#06101a', '#0a1826', '#12243a'], glow: ['rgba(240,250,255,.95)', 'rgba(140,200,255,.3)', 'rgba(140,200,255,0)'] },
  hatPal: { hat: FUR, hatSh: FUR_SH, band: PARKA_SH, mask: '#3a4a66', feather: PARKA, rib: '#3ac8ff' },
  hatMark: (g, lw, view) => penguin(g, view === 'side' ? 22 : 0, -78, 12, 4),
  theme: { ira: { CAP: FUR, CAP_SH: FUR_SH } },
  names: { sava: 'Сава-Полярник', ilya: 'Ілюша-Полярник', alisa: 'Аліса-Полярниця', sasha: 'Саша-Полярник', marik: 'Марік-Полярник', kira: 'Кіра-Полярниця', matvii: 'Матвій-Полярник', sonya: 'Соня-Полярниця', ira: 'Іра-Полярниця' },
  desc: 'Помаранчева парка полярника з хутряним коміром, срібними смугами і значком-пінгвіном, біла шапка-ведмедик з круглими вушками.',
};

// ================= world 17: Країна снів (lilac pyjamas with clouds and stars, a long nightcap that flops to the side with a pompom) =================
const PJ = '#b8a4f0', PJ_SH = '#9480d8', PJ_HI = '#d8ccff', CLOUD = '#ffffff', DSTAR = '#ffe36a', PJBLUE = '#8ab8ff';
const cloud = (g, x, y, r) => { g.fillStyle = CLOUD; for (const [dx, dy, k] of [[-0.6, 0.1, 0.6], [0, -0.2, 0.8], [0.6, 0.1, 0.6]]) { ell(g, x + dx * r, y + dy * r, r * k, r * k * 0.85); g.fill(); } };
const zz = (g, x, y, r) => { g.save(); g.font = `900 ${r}px "Rubik"`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText('Z', x, y); g.fillStyle = '#ffffff'; g.fillText('Z', x, y); g.restore(); };
const pyjamas = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = PJ; g.fillRect(-70, -140, 140, 160); g.fillStyle = PJ_SH; g.fillRect(-70, -140, 22, 160);
      cloud(g, -14, -96, 16); cloud(g, 30, -36, 13); star4(g, 30, -110, 9, DSTAR); star4(g, -30, -50, 7, DSTAR); star4(g, 6, -6, 8, DSTAR);
      g.fillStyle = PJ_HI; g.fillRect(-70, -12, 140, 10); });
    for (const y of [-110, -76, -42]) { ell(g, 8, y, 5, 5); ink(g, PJ_HI, 2); }
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = PJ; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = PJ_SH; g.fillRect(hw * 0.6, -345, hw, 260);
      cloud(g, -hw * 0.5, -300, 18); cloud(g, hw * 0.45, -240, 16); cloud(g, -hw * 0.6, -216, 12);
      for (const [x, y, r] of [[0.4, -318, 10], [-0.15, -256, 8], [0.7, -290, 7], [-0.75, -260, 8], [0.15, -214, 9]]) star4(g, x * hw, y, r, DSTAR);
      poly(g, [[-hw * 0.34, -345], [hw * 0.34, -345], [hw * 0.12, -318], [-hw * 0.12, -318]]); g.fillStyle = PJ_HI; g.fill(); g.fillStyle = PJ_HI; g.fillRect(-hw - 40, -202, hw * 2 + 80, 10); });
    for (const y of [-300, -264, -228]) { ell(g, 0, y, 6, 6); ink(g, PJ_HI, 2.5); }
  }
};
// long striped nightcap that flops to the back, a fluffy pompom at the tip, sized to the head
const nightcap = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0, sd = side ? -1 : 1;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.8); g.translate(0, 30);
  const tip = [cx + sd * 136, -44];
  const stripes = (shape) => { g.save(); shape(); g.clip(); for (let k = -8; k < 9; k++) { g.save(); g.translate(cx + k * 34, -80); g.rotate(sd * 0.5); g.fillStyle = PJBLUE; g.fillRect(-7, -140, 14, 280); g.restore(); } g.restore(); };
  const tail = () => { g.beginPath(); g.moveTo(cx - sd * 30, -126); g.bezierCurveTo(cx + sd * 50, -160, cx + sd * 120, -120, tip[0], tip[1]); g.bezierCurveTo(cx + sd * 112, -80, cx + sd * 80, -96, cx + sd * 40, -96); g.closePath(); };
  const dome = () => { g.beginPath(); g.moveTo(cx - 90, -34); g.bezierCurveTo(cx - 98, -100, cx - 52, -130, cx, -130); g.bezierCurveTo(cx + 52, -130, cx + 98, -100, cx + 90, -34); g.quadraticCurveTo(cx, -56, cx - 90, -34); g.closePath(); };
  tail(); ink(g, PJ, lw); stripes(tail); tail(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  dome(); ink(g, PJ, lw); stripes(dome); dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.moveTo(cx - 92, -46); g.quadraticCurveTo(cx, -70, cx + 92, -46); g.lineTo(cx + 90, -28); g.quadraticCurveTo(cx, -52, cx - 90, -28); g.closePath(); ink(g, '#ffffff', lw * 0.8);
  ell(g, tip[0], tip[1], 22, 22); ink(g, '#ffffff', lw * 0.8); star4(g, tip[0], tip[1], 10, DSTAR);
  g.restore();
};
const DREAM = {
  id: 'dream',
  pal: { hood: PJ, hoodSh: PJ_SH, hoodHi: PJ_HI, pants: PJ, pantsSh: PJ_SH, shoe: '#ffffff', sole: PJ_SH },
  cape: PJBLUE, skirt: PJ_SH,
  jacket: pyjamas, head: nightcap,
  fit: { marik: { side: [0, 4, 0.84, 0.94] }, matvii: { front: [0, 10, 0.94, 1], side: [-6, 10, 0.76, 0.96] } },
  hoodMark: view => (g, lw) => { zz(g, view === 'side' ? 30 : -10, -60, 34); zz(g, view === 'side' ? 54 : 18, -92, 24); },
  capMark: view => (g, lw) => star4(g, view === 'side' ? 36 : 0, -94, 13, DSTAR),
  hoodPal: { hood: PJ, rim: 'rgba(255,227,106,.55)', trim: PJ_HI, face: ['#0a0618', '#120a26', '#1c1238'], glow: ['rgba(255,250,230,.95)', 'rgba(255,227,106,.3)', 'rgba(255,227,106,0)'] },
  hatPal: { hat: PJ, hatSh: PJ_SH, band: '#ffffff', mask: PJ_SH, feather: PJBLUE, rib: DSTAR },
  hatMark: (g, lw, view) => star4(g, view === 'side' ? 22 : 0, -76, 12, DSTAR),
  theme: { ira: { CAP: PJ, CAP_SH: PJ_SH } },
  names: { sava: 'Сава-Сонько', ilya: 'Ілюша-Сонько', alisa: 'Аліса-Сонька', sasha: 'Саша-Сонько', marik: 'Марік-Сонько', kira: 'Кіра-Сонька', matvii: 'Матвій-Сонько', sonya: 'Соня-Сонька', ira: 'Іра-Сонька' },
  desc: 'Бузкова піжама з хмаринками і зірками, довгий смугастий нічний ковпак з пухнастим помпоном.',
};

// ================= world 18: Римляни (red tunic under golden plate armour, a red cape, a bronze helmet with a red crest) =================
const RRED = '#c8282e', RRED_SH = '#961c22', RGOLD = '#e8b440', RGOLD_SH = '#b8862a', RGOLD_HI = '#ffd87a', LAUREL = '#5a9a3a';
const laurel = (g, x, y, r) => { for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) leaf(g, x + sd * (r * 0.3 + k * r * 0.22), y - k * r * 0.18 + k * k * 2, r * 0.32, sd * (0.4 + k * 0.25), LAUREL); };
const romanArmour = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = RRED; g.fillRect(-70, -140, 140, 160);
      g.fillStyle = RGOLD; g.fillRect(-70, -132, 140, 96); for (let y = -112; y < -36; y += 20) line(g, [[-70, y], [70, y]], 3, RGOLD_SH); g.fillStyle = RGOLD_SH; g.fillRect(-70, -132, 22, 96);
      g.fillStyle = '#6a3a1a'; g.fillRect(-70, -36, 140, 12);
      for (let x = -66; x < 70; x += 16) { poly(g, [[x, -24], [x + 10, -24], [x + 10, 16], [x, 16]]); g.fillStyle = '#7a4a22'; g.fill(); ell(g, x + 5, 14, 3, 3); g.fillStyle = RGOLD; g.fill(); } });
    ell(g, 30, -118, 7, 7); ink(g, RGOLD_HI, 2);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = RRED; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260);
      g.fillStyle = RGOLD; g.fillRect(-hw - 40, -330, hw * 2 + 80, 116); g.fillStyle = RGOLD_SH; g.fillRect(hw * 0.6, -330, hw, 116);
      for (let y = -300; y < -214; y += 22) line(g, [[-hw - 40, y], [hw + 40, y]], 3, RGOLD_SH);
      g.fillStyle = RGOLD_HI; g.fillRect(-hw * 0.7, -326, hw * 0.16, 108);
      g.fillStyle = '#6a3a1a'; g.fillRect(-hw - 40, -214, hw * 2 + 80, 14);
      for (let x = -hw - 36; x < hw + 40; x += 18) { poly(g, [[x, -200], [x + 12, -200], [x + 12, -160], [x, -160]]); g.fillStyle = '#7a4a22'; g.fill(); ell(g, x + 6, -162, 3, 3); g.fillStyle = RGOLD; g.fill(); } });
    laurel(g, 0, -280, 40);
    for (const sd of [-1, 1]) { ell(g, sd * hw * 0.62, -324, 8, 8); ink(g, RGOLD_HI, 2.5); }
  }
};
// short bronze gladius with a round pommel and a leaf-shaped blade
T.TOOL_EXT.gladius = (g) => {
  ell(g, 0, -26, 10, 10); ink(g, RGOLD, 4);
  poly(g, [[-6, -18], [6, -18], [6, 20], [-6, 20]]); ink(g, '#6a3a1a', 4);
  poly(g, [[-22, 20], [22, 20], [18, 32], [-18, 32]]); ink(g, RGOLD, 4);
  g.beginPath(); g.moveTo(-12, 32); g.quadraticCurveTo(-18, 110, -4, 170); g.lineTo(0, 186); g.lineTo(4, 170); g.quadraticCurveTo(18, 110, 12, 32); g.closePath(); ink(g, '#d89a4a', 4);
  line(g, [[0, 40], [0, 166]], 3, '#ffd08a');
};
// small bronze helmet with two white wings (Іра, Соня, Марік)
const wingedHelmet = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.82); g.translate(0, 30);
  const feather = (len, w, rot, col, shade) => { g.save(); g.rotate(rot); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, -len * 0.5, w * 0.3, -len); g.quadraticCurveTo(-w * 0.2, -len * 0.92, -w * 0.5, -len * 0.55); g.quadraticCurveTo(-w * 0.6, -len * 0.2, 0, 0); g.closePath(); ink(g, col, lw * 0.45); g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(w * 0.25, -len * 0.5, w * 0.2, -len * 0.92); g.strokeStyle = shade; g.lineWidth = 2; g.stroke(); g.restore(); };
  const wingAt = (x, y, sd) => { g.save(); g.translate(x, y); g.scale(sd * 1.5, 1.5);
    for (let i = 0; i < 7; i++) feather(78 - i * 6, 16, 0.15 + i * 0.24, '#ffffff', '#c8d0e0');
    for (let i = 0; i < 6; i++) feather(50 - i * 3, 14, 0.3 + i * 0.25, '#f4f6fb', '#c8d0e0');
    for (let i = 0; i < 5; i++) feather(28, 12, 0.45 + i * 0.28, '#e8ecf6', '#b8c0d4');
    poly(g, [[-8, -6], [10, -10], [14, 6], [-6, 10]]); ink(g, RGOLD, lw * 0.6); ell(g, 3, 0, 4, 4); g.fillStyle = RGOLD_HI; g.fill();
    g.restore(); };
  if (side) wingAt(cx - 70, -84, -1); else { wingAt(cx - 84, -80, -1); wingAt(cx + 84, -80, 1); }
  const dome = () => { g.beginPath(); g.moveTo(cx - 90, -34); g.bezierCurveTo(cx - 98, -100, cx - 52, -132, cx, -132); g.bezierCurveTo(cx + 52, -132, cx + 98, -100, cx + 90, -34); g.quadraticCurveTo(cx, -54, cx - 90, -34); g.closePath(); };
  dome(); ink(g, RGOLD, lw);
  g.save(); dome(); g.clip(); g.fillStyle = RGOLD_SH; g.fillRect(side ? cx - 100 : cx + 50, -140, 50, 120); g.fillStyle = RGOLD_HI; g.fillRect(side ? cx + 30 : cx - 60, -126, 16, 80); g.restore();
  dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.moveTo(cx - 92, -48); g.quadraticCurveTo(cx, -72, cx + 92, -48); g.strokeStyle = RGOLD_SH; g.lineWidth = 8; g.stroke();
  if (side) wingAt(cx - 70, -84, -1);
  g.restore();
};
const ROME = {
  id: 'rome',
  pal: { hood: RRED, hoodSh: RRED_SH, hoodHi: '#e04a50', pants: '#e8dcc0', pantsSh: '#c8bc9e', shoe: '#7a4a22', sole: '#4a2a12' },
  cape: RRED, skirt: RRED,
  jacket: romanArmour, head: wingedHelmet,
  headBy: { ira: wingedHelmet },
  tool: { sava: 'gladius', alisa: 'gladius', sasha: 'gladius', kira: { side: 'kiraWhip', front: 'kiraWhipFront' } },
  fit: { marik: { side: [0, 4, 0.84, 0.94] }, matvii: { front: [0, 10, 0.94, 1], side: [-6, 10, 0.76, 0.96] } },
  hoodMark: view => (g, lw) => laurel(g, view === 'side' ? 26 : 0, -66, 34),
  capMark: view => (g, lw) => laurel(g, view === 'side' ? 32 : 0, -90, 30),
  hoodPal: { hood: RRED, rim: 'rgba(232,180,64,.55)', trim: RGOLD, face: ['#140406', '#200a0c', '#301012'], glow: ['rgba(255,245,220,.95)', 'rgba(232,180,64,.3)', 'rgba(232,180,64,0)'] },
  hatPal: { hat: RRED, hatSh: RRED_SH, band: RGOLD, mask: RRED_SH, feather: RRED, rib: RGOLD },
  hatMark: (g, lw, view) => laurel(g, view === 'side' ? 20 : 0, -72, 28),
  theme: { ira: { CAP: RGOLD, CAP_SH: RGOLD_SH } },
  names: { sava: 'Сава-Легіонер', ilya: 'Ілюша-Легіонер', alisa: 'Аліса-Легіонерка', sasha: 'Саша-Легіонер', marik: 'Марік-Легіонер', kira: 'Кіра-Легіонерка', matvii: 'Матвій-Легіонер', sonya: 'Соня-Легіонерка', ira: 'Іра-Легіонерка' },
  desc: 'Червона туніка під золотими обладунками з лавровим вінком, червоний плащ, бронзовий шолом із білими крильцями.',
};

// ================= world 19: Хелоуін (purple-black robe top with a pumpkin badge, bats and a web, a pointed witch hat with an orange band) =================
const HPUR = '#5a3a8a', HPUR_SH = '#3e2662', HPUR_HI = '#7a5aaa', PUMP = '#ff8a1a', PUMP_SH = '#d8641a', WEB = 'rgba(255,255,255,.6)', HBLK = '#2a2234';
const pumpkin = (g, x, y, r, lw) => { for (const dx of [-0.5, 0.5, 0]) { ell(g, x + dx * r, y, r * (dx ? 0.65 : 0.7), r * 0.85); ink(g, dx ? PUMP_SH : PUMP, lw); }
  poly(g, [[x - 3, y - r * 0.8], [x + 4, y - r * 0.8], [x + 6, y - r * 1.15], [x - 1, y - r * 1.1]]); ink(g, '#3a8a2a', lw * 0.6);
  g.fillStyle = '#ffe36a'; for (const sd of [-1, 1]) { poly(g, [[x + sd * r * 0.42, y - r * 0.28], [x + sd * r * 0.12, y - r * 0.28], [x + sd * r * 0.27, y - r * 0.5]]); g.fill(); }
  g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.12); for (let k = 0; k <= 6; k++) g.lineTo(x - r * 0.5 + k * r / 6, y + r * (k % 2 ? 0.28 : 0.4)); g.lineTo(x + r * 0.5, y + r * 0.12); g.quadraticCurveTo(x, y + r * 0.62, x - r * 0.5, y + r * 0.12); g.fill(); };
const bat = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - r * 0.5, y - r * 0.6, x - r * 1.2, y - r * 0.3); g.quadraticCurveTo(x - r, y, x - r * 0.9, y + r * 0.2); g.quadraticCurveTo(x - r * 0.6, y, x - r * 0.4, y + r * 0.25); g.quadraticCurveTo(x - r * 0.2, y + r * 0.05, x, y + r * 0.3); g.quadraticCurveTo(x + r * 0.2, y + r * 0.05, x + r * 0.4, y + r * 0.25); g.quadraticCurveTo(x + r * 0.6, y, x + r * 0.9, y + r * 0.2); g.quadraticCurveTo(x + r, y, x + r * 1.2, y - r * 0.3); g.quadraticCurveTo(x + r * 0.5, y - r * 0.6, x, y); g.fillStyle = HBLK; g.fill(); };
const web = (g, x, y, r, sx = 1) => { g.save(); g.strokeStyle = WEB; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { const a = k * Math.PI / 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } for (const f of [0.35, 0.65, 0.95]) { g.beginPath(); for (let k = 0; k <= 4; k++) { const a = k * Math.PI / 8; g[k ? 'lineTo' : 'moveTo'](x + sx * Math.cos(a) * r * f, y + Math.sin(a) * r * f); } g.stroke(); } g.restore(); };
const halloweenTop = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = HPUR; g.fillRect(-70, -140, 140, 160); g.fillStyle = HPUR_SH; g.fillRect(-70, -140, 22, 160); web(g, -70, -140, 60);
      bat(g, 30, -110, 14); bat(g, -18, -40, 11); g.fillStyle = PUMP; g.fillRect(-70, -14, 140, 10); });
    pumpkin(g, 20, -70, 18, o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = HPUR; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = HPUR_SH; g.fillRect(hw * 0.6, -345, hw, 260);
      web(g, -hw - 10, -345, 80); web(g, hw + 10, -345, 70, -1); bat(g, hw * 0.5, -300, 16); bat(g, -hw * 0.55, -226, 13);
      g.fillStyle = PUMP; g.fillRect(-hw - 40, -202, hw * 2 + 80, 12); });
    pumpkin(g, 0, -268, 26, o.lw * 0.5);
  }
};
// pointed witch hat: a flat brim, a tall cone bent at the tip, an orange band with a buckle, sized to the head
const witchHat = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0, sd = side ? -1 : 1;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.82); g.translate(0, 30);
  g.beginPath(); g.ellipse(cx, -48, side ? 118 : 124, 18, 0, 0, Math.PI * 2); ink(g, HBLK, lw);
  const cone = () => { g.beginPath(); g.moveTo(cx - 82, -54); g.bezierCurveTo(cx - 60, -120, cx - 30, -180, cx + sd * 10, -214); g.quadraticCurveTo(cx + sd * 50, -226, cx + sd * 74, -200); g.quadraticCurveTo(cx + sd * 40, -196, cx + sd * 26, -178); g.bezierCurveTo(cx + 40, -140, cx + 60, -100, cx + 82, -54); g.closePath(); };
  cone(); ink(g, HPUR, lw);
  g.save(); cone(); g.clip(); g.fillStyle = HPUR_SH; g.fillRect(side ? cx - 100 : cx + 34, -240, 60, 200); g.fillStyle = PUMP; g.fillRect(cx - 100, -86, 200, 22); g.restore();
  cone(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  poly(g, [[cx - 14, -88], [cx + 14, -88], [cx + 14, -62], [cx - 14, -62]]); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.stroke();
  star4(g, cx + sd * 30, -140, 9, '#ffe36a');
  g.restore();
};
const HALLOWEEN = {
  id: 'halloween',
  pal: { hood: HPUR, hoodSh: HPUR_SH, hoodHi: HPUR_HI, pants: HBLK, pantsSh: '#18121e', shoe: PUMP, sole: HBLK },
  cape: HBLK, skirt: PUMP,
  jacket: halloweenTop, head: witchHat,
  fit: { marik: { side: [8, 2, 0.9, 1] }, matvii: { front: [0, 10, 0.94, 1], side: [-6, 10, 0.76, 0.96] } },
  hoodMark: view => (g, lw) => bat(g, view === 'side' ? 30 : 0, -78, 20),
  capMark: view => (g, lw) => pumpkin(g, view === 'side' ? 34 : 0, -92, 13, 4),
  hoodPal: { hood: HPUR, rim: 'rgba(255,138,26,.55)', trim: PUMP, face: ['#0a0612', '#120a1e', '#1c1230'], glow: ['rgba(255,240,220,.95)', 'rgba(255,138,26,.35)', 'rgba(255,138,26,0)'] },
  hatPal: { hat: HBLK, hatSh: '#18121e', band: PUMP, mask: HPUR_SH, feather: HPUR_HI, rib: PUMP },
  hatMark: (g, lw, view) => pumpkin(g, view === 'side' ? 22 : 0, -76, 12, 4),
  theme: { ira: { CAP: HBLK, CAP_SH: '#18121e' } },
  names: { sava: 'Сава-Чарівник', ilya: 'Ілюша-Чарівник', alisa: 'Аліса-Відьмочка', sasha: 'Саша-Чарівник', marik: 'Марік-Чарівник', kira: 'Кіра-Відьмочка', matvii: 'Матвій-Чарівник', sonya: 'Соня-Відьмочка', ira: 'Іра-Відьмочка' },
  desc: 'Фіолетова мантія з кажанами і павутинкою, значок-гарбуз, що усміхається, гостроверхий капелюх із помаранчевою стрічкою.',
};

const AQUA = '#1ec8d8', AQUA_SH = '#139aaa', AQUA_HI = '#7ae8f0', AQY = '#ffd23f', AQY_SH = '#e0aa1a', RING = '#ff5a3a', LENS = '#3a7ae0', SHORTS = '#ff7a2a';
const lifeRing = (g, x, y, r, lw) => { ell(g, x, y, r, r); ink(g, '#ffffff', lw); g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip(); g.fillStyle = RING; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r + 2, k * Math.PI / 2 + 0.3, k * Math.PI / 2 + 1.1); g.closePath(); g.fill(); } g.restore();
  ell(g, x, y, r * 0.48, r * 0.48); ink(g, AQUA, lw * 0.8); };
const waves = (g, x0, x1, y, amp, col, w) => { g.beginPath(); g.moveTo(x0, y); for (let x = x0; x <= x1; x += 4) g.lineTo(x, y + Math.sin((x - x0) / 14) * amp); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
const bubbles = (g, pts) => { for (const [x, y, r] of pts) { ell(g, x, y, r, r); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5; g.stroke(); ell(g, x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.25); g.fillStyle = '#ffffff'; g.fill(); } };
const aquaTop = (g, o) => {
  if (o.view === 'side') {
    clipped(g, o, () => { g.fillStyle = AQUA; g.fillRect(-70, -140, 140, 160); g.fillStyle = AQUA_SH; g.fillRect(-70, -140, 22, 160);
      waves(g, -70, 70, -34, 5, '#ffffff', 8); waves(g, -70, 70, -18, 5, AQUA_HI, 6); bubbles(g, [[-20, -112, 7], [-34, -90, 5], [40, -120, 5]]); });
    lifeRing(g, 18, -78, 18, o.lw * 0.5);
  } else {
    const hw = o.hw;
    clipped(g, o, () => { g.fillStyle = AQUA; g.fillRect(-hw - 40, -345, hw * 2 + 80, 260); g.fillStyle = AQUA_SH; g.fillRect(hw * 0.6, -345, hw, 260);
      waves(g, -hw - 40, hw + 40, -222, 6, '#ffffff', 10); waves(g, -hw - 40, hw + 40, -204, 6, AQUA_HI, 7);
      bubbles(g, [[-hw * 0.6, -318, 9], [-hw * 0.75, -290, 6], [hw * 0.6, -310, 7], [hw * 0.45, -286, 5]]); });
    lifeRing(g, 0, -272, 26, o.lw * 0.5);
  }
};
const DUCK = '#ffd23f', DUCK_SH = '#e0aa1a', FLAM = '#ff8ac8', FLAM_SH = '#e05ea6', BEAK = '#ff8a1a';
// inflatable ring around the waist: only the front half shows, the body hides the back half
const floatRing = (g, cx, cy, rx, ry, t, col, sh, lw) => { g.save(); g.lineCap = 'round';
  const arc = () => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0.02, Math.PI - 0.02); };
  arc(); g.strokeStyle = INK; g.lineWidth = t + lw * 2; g.stroke(); arc(); g.strokeStyle = col; g.lineWidth = t; g.stroke();
  g.beginPath(); g.ellipse(cx, cy + t * 0.22, rx, ry, 0, 0.2, Math.PI - 0.2); g.strokeStyle = sh; g.lineWidth = t * 0.35; g.stroke();
  g.beginPath(); g.ellipse(cx, cy - t * 0.2, rx, ry, 0, 0.5, 1.2); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = t * 0.16; g.stroke(); g.restore(); };
const duckHead = (g, x, y, r, sd, lw) => {
  ell(g, x - sd * r * 0.05, y + r * 0.95, r * 0.6, r * 0.62); ink(g, DUCK, lw);
  ell(g, x, y, r, r * 0.95); ink(g, DUCK, lw);
  g.save(); ell(g, x, y, r, r * 0.95); g.clip(); ell(g, x - sd * r * 0.55, y + r * 0.5, r * 0.8, r * 0.7); g.fillStyle = DUCK_SH; g.fill();
  ell(g, x + sd * r * 0.25, y - r * 0.5, r * 0.4, r * 0.22); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.restore();
  for (const [dx, h] of [[-0.18, 0.5], [0.02, 0.62], [0.2, 0.42]]) { g.beginPath(); g.moveTo(x + dx * r - r * 0.08, y - r * 0.88); g.quadraticCurveTo(x + dx * r + sd * r * 0.2, y - r * (0.9 + h), x + dx * r + sd * r * 0.12, y - r * 0.86); ink(g, DUCK, lw * 0.6); }
  g.beginPath(); g.moveTo(x + sd * r * 0.62, y - r * 0.02); g.quadraticCurveTo(x + sd * r * 1.55, y - r * 0.12, x + sd * r * 1.62, y + r * 0.2); g.quadraticCurveTo(x + sd * r * 1.2, y + r * 0.3, x + sd * r * 0.66, y + r * 0.26); g.closePath(); ink(g, BEAK, lw * 0.8);
  g.beginPath(); g.moveTo(x + sd * r * 0.68, y + r * 0.26); g.quadraticCurveTo(x + sd * r * 1.3, y + r * 0.3, x + sd * r * 1.45, y + r * 0.4); g.quadraticCurveTo(x + sd * r * 1.05, y + r * 0.58, x + sd * r * 0.7, y + r * 0.42); g.closePath(); ink(g, '#e86a10', lw * 0.8);
  ell(g, x + sd * r * 1.05, y + r * 0.02, r * 0.06, r * 0.04); g.fillStyle = INK; g.fill();
  ell(g, x + sd * r * 0.3, y - r * 0.22, r * 0.24, r * 0.3); ink(g, '#ffffff', lw * 0.6); ell(g, x + sd * r * 0.38, y - r * 0.18, r * 0.14, r * 0.19); g.fillStyle = INK; g.fill();
  ell(g, x + sd * r * 0.42, y - r * 0.26, r * 0.05, r * 0.06); g.fillStyle = '#ffffff'; g.fill();
  g.beginPath(); g.moveTo(x + sd * r * 0.1, y - r * 0.56); g.quadraticCurveTo(x + sd * r * 0.32, y - r * 0.66, x + sd * r * 0.54, y - r * 0.54); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  ell(g, x + sd * r * 0.02, y + r * 0.28, r * 0.2, r * 0.12); g.fillStyle = 'rgba(255,110,110,.55)'; g.fill(); };
const flamingoHead = (g, x, y, h, r, sd, lw) => {
  const neck = () => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - sd * h * 0.5, y - h * 0.35, x + sd * h * 0.45, y - h * 0.6, x, y - h); };
  g.lineCap = 'round'; neck(); g.strokeStyle = INK; g.lineWidth = r * 0.9 + lw * 2; g.stroke(); neck(); g.strokeStyle = FLAM; g.lineWidth = r * 0.9; g.stroke();
  g.save(); g.translate(sd * r * 0.18, 0); neck(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = r * 0.22; g.stroke(); g.restore();
  const hx = x, hy = y - h;
  for (const [dx, a] of [[-0.3, -0.9], [-0.05, -1.25], [0.2, -1.05]]) { g.beginPath(); g.moveTo(hx + dx * r - r * 0.12, hy - r * 0.7); g.quadraticCurveTo(hx + dx * r - sd * r * 0.25, hy + a * r, hx + dx * r - sd * r * 0.4, hy + (a - 0.15) * r); g.quadraticCurveTo(hx + dx * r, hy + (a + 0.25) * r, hx + dx * r + r * 0.12, hy - r * 0.7); ink(g, FLAM_SH, lw * 0.5); }
  ell(g, hx, hy, r, r * 0.9); ink(g, FLAM, lw);
  g.save(); ell(g, hx, hy, r, r * 0.9); g.clip(); ell(g, hx - sd * r * 0.5, hy + r * 0.5, r * 0.8, r * 0.6); g.fillStyle = FLAM_SH; g.fill(); ell(g, hx + sd * r * 0.15, hy - r * 0.5, r * 0.4, r * 0.2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.restore();
  const bk = () => { g.beginPath(); g.moveTo(hx + sd * r * 0.6, hy - r * 0.38); g.quadraticCurveTo(hx + sd * r * 2.1, hy - r * 0.3, hx + sd * r * 1.8, hy + r * 1.25); g.quadraticCurveTo(hx + sd * r * 1.25, hy + r * 0.45, hx + sd * r * 0.62, hy + r * 0.36); g.closePath(); };
  bk(); ink(g, '#fff4ea', lw * 0.8);
  g.save(); bk(); g.clip(); g.fillStyle = INK; g.beginPath(); g.moveTo(hx + sd * r * 1.3, hy - r * 0.6); g.lineTo(hx + sd * r * 2.4, hy - r * 0.2); g.lineTo(hx + sd * r * 2.4, hy + r * 1.6); g.lineTo(hx + sd * r * 1.3, hy + r * 0.9); g.closePath(); g.fill(); g.restore();
  g.beginPath(); g.moveTo(hx + sd * r * 0.64, hy - r * 0.02); g.quadraticCurveTo(hx + sd * r * 1.1, hy + r * 0.05, hx + sd * r * 1.3, hy + r * 0.3); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
  ell(g, hx + sd * r * 0.12, hy - r * 0.18, r * 0.26, r * 0.32); ink(g, '#ffffff', lw * 0.5); ell(g, hx + sd * r * 0.2, hy - r * 0.14, r * 0.15, r * 0.2); g.fillStyle = INK; g.fill();
  ell(g, hx + sd * r * 0.24, hy - r * 0.22, r * 0.05, r * 0.06); g.fillStyle = '#ffffff'; g.fill();
  for (let k = 0; k < 3; k++) line(g, [[hx + sd * r * (0.0 + k * 0.12), hy - r * 0.5], [hx + sd * r * (-0.04 + k * 0.14), hy - r * 0.62]], 2.5, INK);
  ell(g, hx - sd * r * 0.1, hy + r * 0.3, r * 0.2, r * 0.12); g.fillStyle = 'rgba(255,60,120,.5)'; g.fill(); };
const ringJacket = (girl, dy = {}) => (g, o) => { aquaTop(g, o);
  const side = o.view === 'side', lw = o.lw * 0.6, col = girl ? FLAM : DUCK, sh = girl ? FLAM_SH : DUCK_SH;
  const [cx, cy, rx, ry, t] = side ? [6, -16 + (dy.side || 0), 66, 16, 26] : [0, -196 + (dy.front || 0), o.hw + 40, 26, 32];
  floatRing(g, cx, cy, rx, ry, t, col, sh, lw);
  const hx = side ? cx + rx * 0.8 : cx + rx * 0.34, hy = cy + ry * (side ? 0.55 : 0.8);
  if (girl) flamingoHead(g, hx, hy - t * 0.2, side ? 92 : 120, side ? 19 : 24, 1, lw);
  else duckHead(g, hx, hy - t * 1.3, side ? 27 : 33, 1, lw); };
// swim cap that hugs the head, with swim goggles pushed up on the forehead
const swimCap = view => (g, lw) => {
  const side = view === 'side', cx = side ? 4 : 0;
  g.save(); g.translate(0, -30); g.scale(0.86, 0.8); g.translate(0, 30);
  const dome = () => { g.beginPath(); g.moveTo(cx - 92, -30); g.bezierCurveTo(cx - 98, -104, cx - 52, -132, cx, -132); g.bezierCurveTo(cx + 52, -132, cx + 98, -104, cx + 92, -30); g.quadraticCurveTo(cx, -50, cx - 92, -30); g.closePath(); };
  dome(); ink(g, AQY, lw);
  g.save(); dome(); g.clip(); g.fillStyle = AQY_SH; g.fillRect(side ? cx - 100 : cx + 50, -140, 54, 120);
  g.fillStyle = RING; g.fillRect(cx - 100, -112, 200, 10); g.restore();
  dome(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.moveTo(cx - 94, -58); g.quadraticCurveTo(cx, -80, cx + 94, -58); g.strokeStyle = INK; g.lineWidth = 16; g.stroke(); g.strokeStyle = LENS; g.lineWidth = 9; g.stroke();
  const lenses = side ? [[cx + 56, -66]] : [[cx - 32, -70], [cx + 32, -70]];
  if (!side) { line(g, [[cx - 12, -72], [cx + 12, -72]], 8, INK); }
  for (const [x, y] of lenses) { ell(g, x, y, 26, 20); ink(g, LENS, lw); ell(g, x, y, 17, 12); g.fillStyle = AQUA_HI; g.fill(); ell(g, x - 7, y - 5, 5, 4); g.fillStyle = '#ffffff'; g.fill(); }
  g.restore();
};
// twisted long balloons (the kind used for balloon dogs): glossy sausages pinched into segments
const balloon = (g, pts, w, col) => { g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); };
  path(); g.strokeStyle = INK; g.lineWidth = w + 9; g.stroke(); path(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  g.translate(-w * 0.22, 0); path(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = w * 0.22; g.stroke(); g.restore(); };
const knot = (g, x, y, w, col) => { ell(g, x, y, w * 0.32, w * 0.22); ink(g, col, 3.5); };
const seg = (g, x0, y0, x1, y1, w, col) => { balloon(g, [[x0, y0], [x1, y1]], w, col); knot(g, x0, y0, w, col); };
const BSWORD = '#4ab8ff', BGUARD = '#ffd23f', BTRI = '#4ade8a';
T.TOOL_EXT.balloonSword = (g) => {
  seg(g, 0, -28, 0, -6, 22, BGUARD); seg(g, 0, -2, 0, 22, 18, BGUARD);
  for (const sd of [-1, 1]) { balloon(g, [[0, 28], [sd * 22, 18], [sd * 40, 26], [sd * 26, 40], [0, 34]], 15, BGUARD); }
  knot(g, 0, 30, 20, BGUARD);
  balloon(g, [[0, 44], [1, 120], [0, 196]], 24, BSWORD);
  knot(g, 0, 44, 24, BSWORD); g.beginPath(); g.moveTo(0, 206); g.quadraticCurveTo(5, 214, 0, 220); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = BSWORD; g.lineWidth = 4; g.stroke();
};
T.TOOL_EXT.balloonTrident = (g) => {
  for (const [a, b] of [[-60, 10], [14, 90], [94, 186]]) seg(g, 0, a, 0, b, 16, BTRI);
  balloon(g, [[-40, 200], [40, 200]], 16, BTRI); knot(g, 0, 196, 18, BTRI);
  for (const px of [-40, 0, 40]) { const top = px ? 272 : 300; balloon(g, [[px, 206], [px * 1.05, top]], 15, BTRI); knot(g, px, 206, 15, BTRI);
    g.beginPath(); g.moveTo(px, top + 8); g.quadraticCurveTo(px + 5, top + 15, px, top + 21); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = BTRI; g.lineWidth = 4; g.stroke(); }
};
const AQUAPARK = {
  id: 'aquapark',
  pal: { hood: AQUA, hoodSh: AQUA_SH, hoodHi: AQUA_HI, pants: SHORTS, pantsSh: '#d8561a', shoe: AQY, sole: AQUA_SH },
  cape: AQUA_SH, skirt: SHORTS,
  jacket: ringJacket(false), head: swimCap,
  tool: { sava: 'balloonSword', alisa: 'balloonSword', sasha: 'balloonSword', ilya: 'balloonTrident' },
  jacketBy: { alisa: ringJacket(true), kira: ringJacket(true), sonya: ringJacket(true), ira: ringJacket(true), matvii: ringJacket(false, { front: -30 }) },
  fit: { marik: { side: [0, 4, 0.84, 0.94] }, matvii: { front: [0, 10, 0.94, 1], side: [-6, 10, 0.76, 0.96] } },
  hoodMark: view => (g, lw) => lifeRing(g, view === 'side' ? 30 : 0, -80, 18, 4),
  capMark: view => (g, lw) => lifeRing(g, view === 'side' ? 34 : 0, -92, 13, 4),
  hoodPal: { hood: AQUA, rim: 'rgba(122,232,240,.6)', trim: AQY, face: ['#062a30', '#0a3a42', '#105058'], glow: ['rgba(230,255,255,.95)', 'rgba(30,200,216,.35)', 'rgba(30,200,216,0)'] },
  hatPal: { hat: AQY, hatSh: AQY_SH, band: AQUA, mask: AQUA_SH, feather: AQUA_HI, rib: RING },
  hatMark: (g, lw, view) => lifeRing(g, view === 'side' ? 22 : 0, -76, 12, 4),
  theme: { ira: { CAP: AQUA, CAP_SH: AQUA_SH } },
  names: { sava: 'Сава-Плавець', ilya: 'Ілюша-Плавець', alisa: 'Аліса-Плавчиня', sasha: 'Саша-Плавець', marik: 'Марік-Плавець', kira: 'Кіра-Плавчиня', matvii: 'Матвій-Плавець', sonya: 'Соня-Плавчиня', ira: 'Іра-Плавчиня' },
  desc: 'Бірюзова футболка для плавання з хвилями і бульбашками, рятувальний круг на грудях, надувний круг-качечка або круг-фламінго, помаранчеві шорти, жовта шапочка з окулярами.',
};
export const SKINS4 = { ...worldSkins(2, NIGHT), ...worldSkins(3, WINTER), ...worldSkins(4, END), ...worldSkins(5, QUIET, HAVE[5]), ...worldSkins(6, CITY, HAVE[6]), ...worldSkins(7, JUNGLE, HAVE[7]), ...worldSkins(8, CYBER, HAVE[8]), ...worldSkins(9, SPACE, HAVE[9]), ...worldSkins(10, DINOS), ...worldSkins(11, PIRATE), ...worldSkins(12, TOYS), ...worldSkins(13, CANDY), ...worldSkins(14, WEST), ...worldSkins(15, FOREST), ...worldSkins(16, ARCTIC), ...worldSkins(17, DREAM), ...worldSkins(18, ROME), ...worldSkins(19, HALLOWEEN), ...worldSkins(20, AQUAPARK) };
export const WORLD_NAME = { 2: 'Ніч', 3: 'Зима', 4: 'Небо і Енд', 5: 'Тихе місто', 6: 'Мегаполіс', 7: 'Джунглі й вулкан', 8: 'Кіберпанк', 9: 'Космос', 10: 'Динозаври', 11: 'Піратське море', 12: 'Іграшкова кімната', 13: 'Цукеркова країна', 14: 'Дикий Захід', 15: 'Зачарований ліс', 16: 'Арктика', 17: 'Країна снів', 18: 'Римляни', 19: 'Хелоуін', 20: 'Аквапарк' };
export const SKIN_LIST = Object.keys(SKINS4);
// a world skin made earlier (engine/skins3.js) is drawn from there
export function drawAny(key, view, g, o) { return SKINS4[key] ? drawSkin(key, view, g, o) : S3.SKINS3[key] ? S3.drawSkin(key, view, g, o) : S2.drawSkin(key, view, g, o); }
export function drawSkin(key, view, g, o) { const sk = SKINS4[key]; return BASE[sk.hero][view](g, { ...sk[view], ...o }); }
