// Game asset definitions: every asset is a strip of frames drawn with the clip rigs.
// cell = logical size of one frame; ox, oy = anchor (feet) inside the cell; disp = scale to use in game.
import { E, linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';
import * as R from '/engine/royal.js';
import * as R2 from '/engine/royal2.js';
import * as M from '/engine/mobs.js';
import * as A from '/engine/alisa.js';
import * as SA from '/engine/sasha.js';
import * as MK from '/engine/marik.js';
import * as SO from '/engine/sonya.js';
import * as IR from '/engine/ira.js';
import * as KI from '/engine/kira.js';
import * as MV from '/engine/matvii.js';
import * as SK from '/projects/game-sheets/scenes/skins_sheet.js';
import * as S2 from '/engine/skins2.js';
import * as S3 from '/engine/skins3.js';
import * as S4 from '/engine/skins4.js';

const P = T.POSE;
const stand = P.stand;
const FALL = { hB: -0.25, kB: -0.35, hF: 0.35, kF: -0.5, sB: -2.3, eB: 0.35, sF: 2.4, eF: 0.35, lean: 0, head: -0.05 };
const HURT = { hB: -0.3, kB: -0.2, hF: 0.2, kF: -0.3, sB: -1.6, eB: 0.6, sF: -1.2, eF: 0.8, lean: -0.3, head: -0.2 };
const blend = T.blendPose;
const HERO_CELL = { w: 820, h: 700, ox: 410, oy: 660 };

const heroes = {
  sava: (g, o) => R.king(g, { noCrown: true, tool: 'sword', ...o }),
  ilya: (g, o) => T.hero(g, { tool: 'trident', hood: true, colors: T.CLOAK, eyes: 1, bulk: 0.88, ...o }),
  alisa: (g, o) => A.alisa(g, o),
  sasha: (g, o) => SA.sasha(g, o),
  marik: (g, o) => MK.marik(g, { autoGround: false, ...o }),
  sonya: (g, o) => SO.sonya(g, { autoGround: false, ...o }),
  // Іра: cup in the front hand + tote on the shoulder; attack poses (_tote) swing the tote, cup in the back hand
  ira: (g, o) => IR.ira(g, { autoGround: false, ...o, s: (o.s || 1) * 1.1, attack: !!(o.pose && o.pose._tote) }),   // an adult: 10% taller than the kids
  kira: (g, o) => KI.kira(g, { autoGround: false, ...o }),
};
const ATTACK = {
  sava: [P.swingUp, blend(P.swingUp, P.swingDown, 0.5), P.swingDown, P.slashDown],
  alisa: [P.swingUp, blend(P.swingUp, P.swingDown, 0.5), P.swingDown, P.slashDown],
  sasha: [P.swingUp, blend(P.swingUp, P.swingDown, 0.5), P.swingDown, P.slashDown],
  // Марік: a straight punch with the front fist (wind-up, extend, full reach, recoil)
  marik: [{ ...MK.IDLE, sF: 0.25, eF: 2.0, lean: -0.05, head: -0.03 }, { ...MK.IDLE, sF: 1.1, eF: 0.9, lean: 0.06, hB: -0.2, hF: 0.25 },
    { ...MK.PUNCH, hB: -0.3, kB: -0.05, hF: 0.35, kF: -0.25 }, { ...MK.PUNCH, hB: -0.28, kB: -0.05, hF: 0.32, kF: -0.22, sF: 1.45, eF: 0.4, lean: 0.1 }],
  // Соня: dance kick (chamber the knee, extend, full kick high, recoil)
  sonya: [{ ...SO.IDLE, hF: 1.2, kF: -1.6, sB: -0.9, eB: 0.6, sF: 0.6, eF: 1.3, lean: -0.1 }, { ...SO.KICK, hF: 1.5, kF: -0.6, lean: -0.22 }, SO.KICK, { ...SO.KICK, hF: 1.6, kF: -0.25, lean: -0.24, sB: -1.3 }],
  // Іра: «Сумка-бум», the tote swings from behind over the top and down onto the enemy
  ira: [{ ...IR.SWING, sF: 2.9, eF: 0.4, lean: -0.06, _tote: 1 }, { ...IR.SWING, _tote: 1 }, { ...IR.SWING_HIT, _tote: 1 }, { ...IR.SWING_HIT, sF: 1.3, eF: 0.1, lean: 0.18, _tote: 1 }],
  ilya: [{ ...stand, sF: 1.1, eF: 1.7, lean: -0.05, hF: 0.25, hB: -0.2 }, { ...stand, sF: 1.35, eF: 0.9, lean: 0.1, hF: 0.4, hB: -0.3, kF: -0.2 },
    { ...stand, sF: 1.6, eF: 0.05, lean: 0.25, hF: 0.55, hB: -0.4, kF: -0.3 }, { ...stand, sF: 1.55, eF: 0.2, lean: 0.15, hF: 0.45, hB: -0.35, kF: -0.2 }],
};
const IDLE_POSE = { sava: stand, ilya: { ...stand, sF: 0.5, eF: 0.9 }, alisa: A.IDLE, sasha: SA.STAND, marik: MK.IDLE, sonya: SO.IDLE, ira: IR.IDLE, kira: KI.IDLE };

export const ASSETS = [];
const add = (key, cell, frames, draw, disp = 0.64) => ASSETS.push({ key, ...cell, frames, draw, disp });

function heroAnims(id, H, pre) {
  const base = { x: HERO_CELL.ox, y: HERO_CELL.oy, s: 1, facing: 1, shadow: false };
  const idleExpr = id === 'ilya' ? 'focus' : 'smile';
  add(`${pre}_idle`, HERO_CELL, 4, (g, i) => H(g, { ...base, t: i * 0.25, expr: idleExpr, pose: { ...IDLE_POSE[id], head: Math.sin(i * Math.PI / 2) * 0.03 }, y: base.y - [0, 2, 4, 2][i] }));
  add(`${pre}_run`, HERO_CELL, 8, (g, i) => { const ph = i / 8 * Math.PI * 2; H(g, { ...base, t: i * 0.06, expr: 'grin', pose: T.runPose(ph), y: base.y - Math.abs(Math.sin(ph)) * 14 }); });
  add(`${pre}_jump`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3, expr: 'wow', pose: i ? FALL : P.jump }));
  if (id === 'sonya') add(`${pre}_attack`, HERO_CELL, 4, (g, i) => SO.cartwheel(g, i, HERO_CELL, H.side || {}));   // Соня: колесо через руки
  else if (id === 'kira') add(`${pre}_attack`, HERO_CELL, 4, (g, i) => KI.cartwheel(g, i, HERO_CELL, H.side || {}));   // Кіра: колесо зі стрічкою
  else add(`${pre}_attack`, HERO_CELL, 4, (g, i) => H(g, { ...base, t: 0.3 + i * 0.05, expr: 'focus', pose: ATTACK[id][i] }));
  add(`${pre}_hurt`, HERO_CELL, 1, g => H(g, { ...base, t: 0.3, expr: 'wow', pose: HURT }));
  // slide (підкат) + crawl, poses approved on pidkat.png; clipped at the ground line
  {
    const SLIDE_START = { hB: 0.35, kB: -1.75, hF: 1.15, kF: -0.45, sB: -1.35, eB: 0.45, sF: 1.05, eF: 0.15, lean: -0.5, head: 0.4 };
    const SLIDE = { hB: 1.3, kB: -2.6, hF: 1.25, kF: 0.15, sB: -1.9, eB: 0.35, sF: 0.5, eF: 0.05, lean: -1.25, head: 0.95 };
    const KNEE_START = { hB: 0.25, kB: -1.6, hF: 1.0, kF: -0.6, sB: -1.2, eB: 0.4, sF: 1.6, eF: 0.3, lean: -0.45, head: 0.3 };
    const KNEE = { hB: 0.8, kB: -2.3, hF: 0.9, kF: -2.4, sB: -3.4, eB: 0.2, sF: 0.3, eF: 0.15, lean: -1.3, head: 0.9 };
    const CRAWL = { hB: 0.05, kB: -1.57, hF: 0.25, kF: -1.75, sB: 1.15, eB: 0.35, sF: 1.65, eF: -0.25, lean: 1.35, head: -1.05 };
    const CRAWL_A = { ...CRAWL, lean: 1.5, head: -1.25, kB: -1.75, kF: -1.9 };   // Alisa: lower so the ponytail fits
    const clipG = (g, f) => { g.save(); g.beginPath(); g.rect(0, 0, HERO_CELL.w, HERO_CELL.oy + 4); g.clip(); f(); g.restore(); };
    const sx = { ...base, autoGround: true, shadow: false };
    const ex = id === 'ilya' ? { expr: 'focus', flap: 1.6 } : id === 'alisa' ? { expr: 'grin', tool: 'mic', backTool: 'ironSword' } : { expr: 'focus' };
    const st = id === 'alisa' ? KNEE_START : SLIDE_START, sl = id === 'alisa' ? KNEE : id === 'ilya' ? { ...SLIDE, sF: 0.35, eF: 0 } : SLIDE;
    add(`${pre}_slide`, HERO_CELL, 3, (g, i) => clipG(g, () => H(g, { ...sx, ...ex, t: 0.3 + i * 0.12, pose: i === 0 ? st : { ...sl, head: sl.head + (i === 2 ? 0.05 : 0), sB: sl.sB + (i === 2 ? 0.1 : 0) } })));
    const cr = id === 'alisa' ? CRAWL_A : CRAWL;
    add(`${pre}_crawl`, HERO_CELL, 4, (g, i) => { const ph = Math.sin(i / 4 * Math.PI * 2);
      clipG(g, () => H(g, { ...sx, expr: id === 'ilya' ? 'focus' : 'grin', t: 0.3 + i * 0.1, toolRot: -1.85, pose: { ...cr, hB: cr.hB + 0.18 * ph, hF: cr.hF - 0.18 * ph, sB: cr.sB - 0.15 * ph, sF: cr.sF + 0.15 * ph } })); });
  }
  if (id === 'sava') add(`${pre}_super`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3, expr: 'focus', pose: i ? { ...P.slashDown, sF: 0.35, eF: 0.1 } : P.swingUp }));
  if (id === 'ilya') add(`${pre}_super`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3, glow: 1, expr: 'focus', pose: { ...P.cheer, sB: -0.4, eB: 0.6, sF: 2.45 + i * 0.1, eF: 0.2 } }));
  // Саша-Зоро: «Знак Зоро», sabre raised with a glow, then the downward cut of the Z
  if (id === 'sasha') add(`${pre}_super`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3, glow: 1, flap: 2, expr: 'focus', pose: i ? { ...P.slashDown, sF: 0.4, eF: 0.1 } : { ...P.swingUp, sF: 2.6, eF: 0.3 } }));
  // Марік: «Гол!», wind-up with the kicking leg back, then the big kick forward
  if (id === 'marik') add(`${pre}_super`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3, expr: 'focus', autoGround: true, pose: i ? MK.KICK : { hB: -0.05, kB: 0, hF: -0.7, kF: -1.3, sB: 1.0, eB: 0.5, sF: -0.4, eF: 0.6, lean: 0.06, head: 0.08 } }));
  // Соня: «Денс-батл», a windmill spin on the floor, then the one-hand freeze
  // (skins: H carries the skin's options, so the spin is drawn through H, rotated like SO.sonyaRot)
  const rotH = o => { const g = o.g; g.save(); g.translate(o.cx, o.cy); g.rotate(o.rot); H(g, { ...o, x: o.dx || 0, y: o.dy || 0, autoGround: false }); g.restore(); };
  if (id === 'sonya') add(`${pre}_super`, HERO_CELL, 2, (g, i) => i
    ? rotH({ g, cx: HERO_CELL.ox - 60, cy: HERO_CELL.oy - 14, rot: -Math.PI / 2 + 0.42, dx: 142 * 0.92, dy: 266 * 0.92, s: 1, t: 0.3, pose: SO.FREEZE, expr: 'grin' })
    : rotH({ g, cx: HERO_CELL.ox, cy: HERO_CELL.oy - 250, rot: Math.PI * 0.92, dx: 0, dy: 300, s: 1, t: 0.3, pose: SO.WINDMILL, expr: 'happy' }));
  // Іра: «Тисяча сердець», turns to us and flings the coat open (pink heart lining)
  if (id === 'ira') { const fo = H.front || {}; add(`${pre}_super`, HERO_CELL, 2, (g, i) => IR.withTheme(fo.theme, () => IR.iraOpen(g, { ...fo, theme: null, x: HERO_CELL.ox, y: HERO_CELL.oy, s: 1.18, open: i ? 1 : 0.35, expr: i ? 'grin' : 'smile' }))); }
  if (id === 'alisa') add(`${pre}_super`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3 + i * 0.2, sing: true, glow: 1, expr: 'wow' }));
  // Кіра: «Сальто», a tucked somersault in the air, then the landing with arms up (ribbon spiral is drawn in game)
  if (id === 'kira') add(`${pre}_super`, HERO_CELL, 2, (g, i) => i
    ? H(g, { ...base, t: 0.5, glow: 1, expr: 'happy', pose: KI.LAND })
    : rotH({ g, cx: HERO_CELL.ox, cy: HERO_CELL.oy - 230, rot: 1.9, dx: 0, dy: 120, s: 1, t: 0.3, glow: 1, pose: KI.TUCK, expr: 'grin' }));
}

for (const id of ['sava', 'ilya', 'alisa', 'sasha', 'marik', 'sonya', 'ira', 'kira']) heroAnims(id, heroes[id], id);
// Матвій rides an electric scooter in every frame, so he has his own set (same keys, cells and frame counts as heroAnims).
// Anchor = ground under the wheels. Slide / crawl: lying on the deck with the stem folded, low enough for the crawl height.
function matviiAnims(pre, opt = {}) {
  const H = (g, o) => MV.matvii(g, { x: HERO_CELL.ox, y: HERO_CELL.oy, s: 1, shadow: false, ...opt, ...o });
  const low = { pose: MV.PRONE, hx: MV.PRONE_HX, grip: MV.PRONE_GRIP, fold: 1 };
  const clipG = (g, f) => { g.save(); g.beginPath(); g.rect(0, 0, HERO_CELL.w, HERO_CELL.oy + 4); g.clip(); f(); g.restore(); };
  add(`${pre}_idle`, HERO_CELL, 4, (g, i) => H(g, { t: i * 0.25, expr: 'smile', wind: 0.6, pose: { ...MV.RIDE, head: -0.02 + Math.sin(i * Math.PI / 2) * 0.03 } }));
  add(`${pre}_run`, HERO_CELL, 8, (g, i) => H(g, { t: i * 0.06, expr: 'grin', wind: 2.2, beam: true, y: HERO_CELL.oy - [0, 2, 3, 2, 0, 1, 2, 1][i], pose: { ...MV.RIDE, lean: 0.16 + Math.sin(i / 8 * Math.PI * 2) * 0.02 } }));
  add(`${pre}_jump`, HERO_CELL, 2, (g, i) => H(g, { t: 0.3, expr: 'wow', wind: 1.8, pose: MV.HOP, tilt: i ? 0.12 : -0.18 }));
  add(`${pre}_attack`, HERO_CELL, 4, (g, i) => H(g, { t: 0.3 + i * 0.05, expr: i ? 'focus' : 'grin', pose: MV.HOP, ...[{ lift: 40 }, { lift: 70, rot: -0.9 }, { lift: 60, rot: -1.6 }, { lift: 45, rot: -0.3 }][i] }));
  add(`${pre}_hurt`, HERO_CELL, 1, g => H(g, { t: 0.3, expr: 'wow', tilt: 0.1, pose: { ...MV.RIDE, lean: -0.25, head: -0.25 } }));
  add(`${pre}_slide`, HERO_CELL, 3, (g, i) => clipG(g, () => H(g, i ? { t: 0.3 + i * 0.12, expr: 'focus', ...low } : { t: 0.3, expr: 'focus', pose: MV.SQUAT, grip: MV.SQUAT_GRIP, heroDy: MV.SQUAT_DY, fold: MV.SQUAT_FOLD })));
  add(`${pre}_crawl`, HERO_CELL, 4, (g, i) => { const ph = Math.sin(i / 4 * Math.PI * 2);
    clipG(g, () => H(g, { t: 0.3 + i * 0.1, expr: 'grin', ...low, pose: { ...MV.PRONE, hB: MV.PRONE.hB + 0.1 * ph, hF: MV.PRONE.hF - 0.1 * ph } })); });
  // «Турбо-ривок»: tucked low, the scooter crackles with lightning (the dash and the neon trail are drawn in game)
  add(`${pre}_super`, HERO_CELL, 2, (g, i) => H(g, { t: 0.3 + i * 0.33, expr: 'focus', wind: 2.6, glow: 1, beam: true, pose: { ...MV.TUCK, lean: 0.45 + i * 0.04 } }));
}
matviiAnims('matvii');
// ---------- secret skins (approved skins.png): same cells/anchors/frames as the base, key prefix sava_gold / ilya_light / alisa_star ----------
{
  const fixA = o => ({ ...o, ...(o.backTool === 'ironSword' ? { backTool: 'starSword' } : {}), ...(o.tool === 'ironSword' ? { tool: 'starSword' } : {}), ...(o.sing ? { backTool: 'starSword' } : {}) });
  heroAnims('sava', (g, o) => heroes.sava(g, { ...SK.SAVA_GOLD_OPT, ...o }), 'sava_gold');
  heroAnims('ilya', (g, o) => heroes.ilya(g, { ...SK.ILYA_LIGHT_OPT, ...o }), 'ilya_light');
  heroAnims('alisa', (g, o) => heroes.alisa(g, fixA({ ...SK.ALISA_STAR_OPT, ...o })), 'alisa_star');
}
// ---------- shop skins (skins2.js / skins3.js: Аніме, ТехноПанк, Космос...) and world skins (skins4.js: one per hero per world 2..20), key prefix e.g. sava_anime, sava_night ----------
for (const [key, sk] of [...Object.entries(S2.SKINS2), ...Object.entries(S3.SKINS3), ...Object.entries(S4.SKINS4)]) {
  const opt = sk.side;
  if (sk.hero === 'matvii') matviiAnims(key, opt);
  else if (sk.hero === 'alisa') {
    // the base rig swaps sword <-> mic between hands (slide, sing): map both to the skin's own sword / mic (tool: null = no sword)
    const sw = 'tool' in opt ? opt.tool : 'ironSword', mic = opt.backTool || 'mic', map = t => t === 'ironSword' ? sw : t === 'mic' ? mic : t;
    heroAnims('alisa', (g, o) => heroes.alisa(g, { ...opt, ...o, tool: map(o.tool ?? 'ironSword'), backTool: o.sing ? sw : map(o.backTool ?? 'mic'), micTool: mic }), key);
  } else { const H = (g, o) => heroes[sk.hero](g, { ...opt, ...o }); H.front = sk.front; H.side = opt; heroAnims(sk.hero, H, key); }
}

// ---------- mobs ----------
const MOB_CELL = { w: 620, h: 700, ox: 310, oy: 680 };
add('zombie_walk', MOB_CELL, 6, (g, i) => M.zombie(g, { x: MOB_CELL.ox, y: MOB_CELL.oy, s: 0.85, t: i / 6 * (Math.PI * 2 / 9), walk: true, facing: 1, shadow: false }));
add('mutant_walk', { w: 760, h: 900, ox: 380, oy: 880 }, 6, (g, i) => R2.mutant(g, { x: 380, y: 880, s: 0.92, t: i / 6 * (Math.PI * 2 / 9), walk: true, facing: 1, shadow: false }));
add('skeleton_walk', MOB_CELL, 6, (g, i) => WL.skelSword(g, { x: MOB_CELL.ox, y: MOB_CELL.oy, s: 0.85, t: i / 6 }));
add('spider_walk', { w: 640, h: 360, ox: 320, oy: 340 }, 4, (g, i) => M.spider(g, { x: 320, y: 340, s: 0.55, t: i / 4, facing: 1 }));

// ---------- tiles (flat front faces, 192 logical = 48 world) ----------
const TS = 192, TCELL = { w: TS, h: TS, ox: 0, oy: 0 }, lw = 8;
const box = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
add('tile_grass', TCELL, 1, g => {
  box(g, 0, 0, TS, TS, '#a5683c'); for (const [x, y] of [[30, 90], [120, 120], [70, 150], [150, 70]]) box(g, x, y, 22, 22, '#8a522c');
  g.fillStyle = '#7bd35e'; T.poly(g, [[0, 0], [TS, 0], [TS, 46], [160, 58], [128, 40], [96, 62], [62, 42], [30, 60], [0, 44]]); g.fill();
  box(g, 0, 0, TS, 16, '#9be37e');
  g.strokeStyle = '#2a1e2a'; g.lineWidth = lw; g.beginPath(); g.moveTo(0, lw / 2); g.lineTo(TS, lw / 2); g.stroke();
}, 0.25);
add('tile_dirt', TCELL, 1, g => { box(g, 0, 0, TS, TS, '#a5683c'); for (const [x, y] of [[30, 40], [120, 100], [60, 140], [150, 20]]) box(g, x, y, 22, 22, '#8a522c'); }, 0.25);
add('tile_plank', TCELL, 1, g => { box(g, 0, 0, TS, TS, '#cf9350'); for (let k = 1; k < 4; k++) box(g, 0, k * TS / 4 - 3, TS, 6, '#8a5a2c'); box(g, 0, 0, TS, 14, '#e8b56e'); g.strokeStyle = '#2a1e2a'; g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, TS - lw, TS - lw); }, 0.25);
add('tile_stone', TCELL, 1, g => { box(g, 0, 0, TS, TS, '#9399a8'); box(g, 0, 0, TS, 14, '#b9bfcc'); for (const [x, y, w] of [[20, 50, 60], [110, 90, 50], [40, 140, 70]]) box(g, x, y, w, 10, '#7a8090'); g.strokeStyle = '#2a1e2a'; g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, TS - lw, TS - lw); }, 0.25);
for (const [key, c1, c2, c3] of [['lava', '#ff5a1a', '#ffb02a', '#fff0a0'], ['water', '#2a7ad8', '#4aa8f0', '#c8f0ff']]) {
  add(`tile_${key}`, TCELL, 4, (g, i) => {
    g.fillStyle = linGrad(g, 0, 0, 0, TS, [c2, c1]); g.fillRect(0, 0, TS, TS);
    const ph = i / 4 * Math.PI * 2; g.fillStyle = c3; g.beginPath(); g.moveTo(0, 30);
    for (let x = 0; x <= TS; x += 8) g.lineTo(x, 22 + Math.sin(x / TS * Math.PI * 2 + ph) * 10); g.lineTo(TS, 0); g.lineTo(0, 0); g.closePath(); g.globalAlpha = key === 'water' ? 0.9 : 1; g.fill(); g.globalAlpha = 1;
    g.fillStyle = alpha(c3, 0.55); for (let k = 0; k < 3; k++) { const bx = ((k * 70 + i * 16) % TS), by = 80 + k * 36; g.beginPath(); g.arc(bx, by, key === 'lava' ? 10 : 7, 0, Math.PI * 2); g.fill(); }
  }, 0.25);
}

// ---------- props & fx ----------
add('diamond', { w: 160, h: 160, ox: 80, oy: 80 }, 1, g => R2.diamond(g, 80, 80, 1.1), 0.3);
add('heart', { w: 120, h: 110, ox: 60, oy: 55 }, 2, (g, i) => {
  g.beginPath(); g.moveTo(60, 98); g.bezierCurveTo(-10, 50, 10, -8, 60, 28); g.bezierCurveTo(110, -8, 130, 50, 60, 98); g.closePath(); T.ink(g, i ? '#5a4a5e' : '#ff3d5a', 8);
  if (!i) { g.fillStyle = 'rgba(255,255,255,.6)'; T.ell(g, 36, 34, 12, 8, -0.6); g.fill(); }
}, 0.3);
add('pebble', { w: 60, h: 60, ox: 30, oy: 30 }, 2, (g, i) => { const z = 20; T.poly(g, [[30 - z, 30 - z * 0.6], [30 + z * 0.2, 30 - z], [30 + z, 30 - z * 0.2], [30 + z * 0.6, 30 + z * 0.8], [30 - z * 0.7, 30 + z * 0.6]]); T.ink(g, i ? '#7a726c' : '#9a9490', 5); }, 0.5);
add('burst', { w: 260, h: 260, ox: 130, oy: 130 }, 1, (g) => T.impactBurst(g, 130, 130, 110, 0.2, '#fff3a0', 3), 0.32);
add('bolt', { w: 300, h: 1100, ox: 150, oy: 1080 }, 3, (g, i) => T.bolt(g, 150 + (i - 1) * 30, 0, 150, 1060, i * 0.3, { seed: i + 2, w: 12 }), 0.5);
add('waves', { w: 1000, h: 1000, ox: 500, oy: 500 }, 4, (g, i) => A.soundWaves(g, 500, 500, i * 0.12, 0.6, 480), 0.5);
// Соня's super: boombox; Іра's super: hearts (3 colours)
add('boombox', { w: 260, h: 200, ox: 130, oy: 190 }, 1, (g) => SO.boombox(g, 130, 130, 1, 0), 0.5);
add('love_heart', { w: 80, h: 80, ox: 40, oy: 40 }, 3, (g, i) => IR.heart(g, 40, 42, 30, ['#ff4f7a', '#ff9ec0', '#ffd23f'][i], 0, 5), 0.5);
// Марік's super: the blazing football (ball at the anchor, fire trail toward -x)
add('football_fire', { w: 520, h: 220, ox: 400, oy: 110 }, 2, (g, i) => MK.blazingBall(g, 400, 110, 46, 0.3 + i * 0.16, 1, 0), 0.5);
add('chicken', { w: 300, h: 300, ox: 150, oy: 280 }, 2, (g, i) => M.chicken(g, { x: 150, y: 280, s: 0.8, t: i * 0.3, facing: -1 }), 0.4);
add('flag', { w: 300, h: 520, ox: 80, oy: 500 }, 2, (g, i) => {
  box(g, 70, 40, 20, 460, '#6a4224'); g.strokeStyle = '#2a1e2a'; g.lineWidth = 6; g.strokeRect(70, 40, 20, 460);
  g.beginPath(); g.moveTo(90, 50); g.quadraticCurveTo(170, 60 + i * 16, 260, 70); g.lineTo(250, 170); g.quadraticCurveTo(170, 160 - i * 16, 90, 170); g.closePath(); T.ink(g, i === 0 ? '#9a9aa8' : '#ffd23f', 6);
}, 0.3);

// ---------- backgrounds (960x540 world, baked at 0.5 so disp 1) ----------
const BG = { w: 1920, h: 1080, ox: 0, oy: 0 };
add('bg_sky', BG, 1, g => { g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#6fb8f4', '#a8d8fa', '#e6f2ee', '#fff1d6']); g.fillRect(0, 0, 1920, 1080); T.sunGlow(g, 1500, 200, 420); T.cumulus(g, 380, 260, 360, 2); T.cumulus(g, 1200, 180, 300, 5); T.cumulus(g, 1750, 330, 220, 7); }, 1);
const periodicHill = (g, base, amp, cols, k, ph) => { g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 16) g.lineTo(x, base - amp * (0.5 + 0.3 * Math.sin(x / 1920 * Math.PI * 2 * k + ph) + 0.2 * Math.sin(x / 1920 * Math.PI * 2 * (k + 2) + ph * 2))); g.lineTo(1920, 1080); g.closePath(); g.fillStyle = linGrad(g, 0, base - amp, 0, 1080, cols); g.fill(); };
add('bg_hills', BG, 1, g => { periodicHill(g, 720, 220, ['#a8dc8e', '#6fb85e'], 2, 0.5); }, 1);
add('bg_village', BG, 1, g => {
  periodicHill(g, 860, 90, ['#7fca68', '#4f9a45'], 3, 1.3);
  const S = 46;
  R2.villageHouse(g, 300, 840, S, { w: 5, rows: 3, roof: 'brick', wall: 'plank' });
  T.ghibliTree(g, 640, 860, 0.8, 0, 3);
  R2.villageHouse(g, 980, 850, S, { w: 4, rows: 3, roof: 'roofB', wall: 'cobble', chimney: false });
  R2.villageHouse(g, 1500, 845, S, { w: 6, rows: 4, roof: 'dark', wall: 'plank' });
  T.ghibliTree(g, 1820, 870, 0.7, 0, 5);
}, 1);

// ---------- boss 1: Зомбі-король (copied from the approved boss1 sheet) ----------
const zkCrown = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s);
  T.poly(g, [[-80, 0], [-80, -60], [-50, -30], [-25, -80], [0, -35], [25, -80], [50, -30], [80, -60], [80, 0]]); T.ink(g, '#c9902e', 7);
  g.fillStyle = '#8a5a1e'; for (const [cx, cy, r] of [[-50, -10, 10], [30, -14, 8], [60, -40, 6]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
  for (const [cx, c] of [[-40, '#3fd27a'], [0, '#e8403a'], [40, '#3fd27a']]) { T.ell(g, cx, -16, 11, 11); T.ink(g, c, 5); }
  g.restore(); };
const zkCape = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s * f, s); T.poly(g, [[-70, -330], [-10, -330], [10, -40], [-30, -60], [-50, -20], [-75, -55], [-110, -30]]); T.ink(g, '#7a1e2a', 7); g.restore(); };
const zombieKing = (g, o) => { const s = o.s, f = 1; zkCape(g, o.x, o.y, s, f); M.zombie(g, { ...o, s, facing: f, shadow: false }); if (!o.noCrown) zkCrown(g, o.x - 8 * f * s, o.y - 532 * s, 0.62 * s); };
const ZK = { w: 1000, h: 920, ox: 470, oy: 900 }, ZS = 1.35;
const ZK_WALK = { sF: 1.5, eF: 0.05, sB: 1.42, eB: 0.05 }, ZK_UP = { sF: 3.0, eF: 0.15, sB: 2.9, eB: 0.15 }, ZK_MID = { sF: 1.9, eF: 0.4, sB: 1.8, eB: 0.4 }, ZK_SLAM = { sF: 0.55, eF: 0.1, sB: 0.45, eB: 0.1 };
add('zking_walk', ZK, 6, (g, i) => zombieKing(g, { x: ZK.ox, y: ZK.oy, s: ZS, t: i / 6 * (Math.PI * 2 / 9), walk: true, pose: ZK_WALK }));
add('zking_raise', ZK, 2, (g, i) => { T.sunGlow(g, ZK.ox, ZK.oy - 430, 330 + i * 40, '#ff4a4a', 0.55 + i * 0.25); zombieKing(g, { x: ZK.ox, y: ZK.oy, s: ZS, t: 0.3, pose: ZK_UP }); });
add('zking_slam', ZK, 2, (g, i) => zombieKing(g, { x: ZK.ox, y: ZK.oy, s: ZS, t: 0.3, pose: i ? ZK_SLAM : ZK_MID }));
add('zking_hurt', ZK, 1, g => zombieKing(g, { x: ZK.ox, y: ZK.oy, s: ZS, t: 0.3, pose: { sF: 2.2, eF: 0.6, sB: 2.0, eB: 0.6 }, rot: -0.06 }));
add('zking_dead', ZK, 1, g => zombieKing(g, { x: ZK.ox, y: ZK.oy, s: ZS, t: 0.3, pose: ZK_WALK, noCrown: true }));
add('zcrown', { w: 200, h: 120, ox: 100, oy: 100 }, 1, g => zkCrown(g, 100, 100, 1));
add('shockwave', { w: 300, h: 240, ox: 150, oy: 230 }, 3, (g, i) => {
  const k = [0.75, 1, 0.85][i];
  g.save(); g.translate(150, 230); g.scale(1, k);
  T.poly(g, [[-120, 0], [-70, -80], [-40, -40], [0, -150], [40, -60], [80, -110], [125, 0]]); T.ink(g, '#c9a27a', 7);
  T.poly(g, [[-60, 0], [-30, -50], [0, -20], [30, -70], [60, 0]]); T.ink(g, '#a5683c', 6);
  g.restore();
  for (const [x, y, z] of [[60 + i * 10, 120 - i * 14, 16], [230 - i * 8, 140 - i * 10, 12], [150, 70 - i * 10, 10]]) { g.fillStyle = '#8a522c'; g.fillRect(x, y, z, z); }
}, 0.4);

// ---------- level 1 new foes (approved vorogy_sela) ----------
const ZUP = { sF: 2.6, eF: 0.2, sB: 2.4, eB: 0.2 };
const dirtMound = (g, cx, gy, k) => { for (let i = 0; i < 9; i++) { const w = 26 + (i % 3) * 6, x = cx - 130 + i * 30, h = (18 + ((i * 37) % 3) * 14) * k; g.fillStyle = i % 2 ? '#8a522c' : '#a5683c'; g.fillRect(x, gy - h, w, h + 4); g.strokeStyle = '#2a1e2a'; g.lineWidth = 5; g.strokeRect(x, gy - h, w, h + 4); } };
add('zriser_rise', MOB_CELL, 4, (g, i) => {
  const depth = [345, 240, 130, 0][i];
  g.save(); g.beginPath(); g.rect(0, 0, MOB_CELL.w, MOB_CELL.oy + 2); g.clip();
  M.zombie(g, { x: MOB_CELL.ox, y: MOB_CELL.oy + depth, s: 0.85, t: 0.3 + i * 0.1, facing: 1, pose: ZUP, shadow: false });
  g.restore(); dirtMound(g, MOB_CELL.ox, MOB_CELL.oy, 1 - i * 0.2);
});
add('spider_jump', { w: 640, h: 360, ox: 320, oy: 340 }, 2, (g, i) => M.spider(g, { x: 320, y: 300, s: 0.55, t: 0.2, facing: 1, rot: i ? 0.25 : -0.3 }));
add('archer_shoot', MOB_CELL, 3, (g, i) => {
  const s = 0.85, ox = MOB_CELL.ox, oy = MOB_CELL.oy, P = (x, y) => [ox + x * s, oy + y * s];
  R2.skelBlock(g, { x: ox, y: oy, s, t: 0.3, facing: 1, kind: 'archer' });
  if (i > 0) {
    const pull = i === 1 ? 40 : 70, nock = P(107 - pull, -249);
    T.line(g, [P(105, -417), nock, P(105, -81)], 3, '#f4f0e2');
    T.line(g, [nock, P(200, -249)], 6, '#6a4224');
    T.poly(g, [P(200, -262), P(232, -249), P(200, -236)]); T.ink(g, '#b8bec8', 4);
    T.poly(g, [P(107 - pull - 22, -262), P(107 - pull + 8, -249), P(107 - pull - 22, -236)]); T.ink(g, '#c8202e', 3);
  }
});
add('arrow', { w: 180, h: 40, ox: 90, oy: 20 }, 1, g => {
  T.line(g, [[20, 20], [140, 20]], 7, '#6a4224');
  T.poly(g, [[140, 8], [172, 20], [140, 32]]); T.ink(g, '#b8bec8', 4);
  T.poly(g, [[8, 8], [34, 20], [8, 32]]); T.ink(g, '#c8202e', 3);
}, 0.5);

// ---------- level 2: Острів (approved island templates + Капітан-скелет) ----------
import * as I from '/engine/island.js';
import * as BS from '/engine/bosses.js';
add('isle_sky', BG, 1, g => I.skySea(g, 0, 700), 1);
add('isle_far', BG, 1, g => { I.farIsland(g, 260, 700, 300, 70, '#5aa88a'); I.farIsland(g, 980, 700, 420, 110, '#4f9a7a'); I.farIsland(g, 1600, 700, 260, 60, '#6ab89a'); }, 1);
add('isle_palms', BG, 1, g => {
  I.sandStrip(g, 885, 1080, -10, 1930);
  I.palm(g, 300, 895, 0.9, 1); I.bungalow(g, 640, 905, 0.72); I.palm(g, 1010, 895, 0.85, 2);
  I.bungalow(g, 1340, 905, 0.66, '#c89040'); I.palm(g, 1580, 895, 0.85, 3);
}, 1);
const ITC = { w: 192, h: 192, ox: 0, oy: 0 };
add('isle_sandtop', ITC, 1, g => I.tile(g, 'sandTop', 0, 0), 0.25);
add('isle_sand', ITC, 1, g => I.tile(g, 'sand', 0, 0), 0.25);
add('isle_pier', ITC, 1, g => I.tile(g, 'plank', 0, 0), 0.25);
add('isle_rock', ITC, 1, g => I.tile(g, 'rock', 0, 0), 0.25);
add('isle_water', ITC, 4, (g, i) => I.tile(g, 'water', 0, 0, i / 4 * Math.PI * 2), 0.25);
add('isle_hull', ITC, 1, g => { g.fillStyle = '#6a4224'; g.fillRect(0, 0, 192, 192); g.fillStyle = '#5a3418'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 48 + 40, 192, 8); g.fillStyle = '#8a5a34'; g.fillRect(0, 0, 192, 10); g.fillStyle = '#c9902e'; for (const x of [30, 150]) { g.fillRect(x, 20, 12, 12); g.fillRect(x, 150, 12, 12); } }, 0.25);
// foes
const CRAB = { w: 420, h: 260, ox: 210, oy: 240 };
add('isle_crab_walk', CRAB, 4, (g, i) => I.crab(g, { x: CRAB.ox, y: CRAB.oy, s: 0.8, t: i / 4 * (Math.PI * 2 / 14), facing: 1, pinch: i % 2 }));
add('isle_drowned_walk', MOB_CELL, 6, (g, i) => I.drowned(g, { x: MOB_CELL.ox, y: MOB_CELL.oy, s: 0.85, t: i / 6 * (Math.PI * 2 / 9), walk: true, facing: 1, shadow: false }));
add('isle_drowned_rise', MOB_CELL, 4, (g, i) => {
  const depth = [345, 240, 130, 0][i];
  g.save(); g.beginPath(); g.rect(0, 0, MOB_CELL.w, MOB_CELL.oy + 2); g.clip();
  I.drowned(g, { x: MOB_CELL.ox, y: MOB_CELL.oy + depth, s: 0.85, t: 0.3 + i * 0.1, facing: 1, pose: ZUP, shadow: false });
  g.restore();
  const k = 1 - i * 0.22; g.fillStyle = 'rgba(90,190,240,.85)'; T.ell(g, MOB_CELL.ox, MOB_CELL.oy - 6, 150 * k + 40, 22); g.fill();
  g.strokeStyle = '#d8f4ff'; g.lineWidth = 6; T.ell(g, MOB_CELL.ox, MOB_CELL.oy - 8, 150 * k + 40, 22); g.stroke();
  g.fillStyle = '#c8f0ff'; for (const [dx, dy, r] of [[-110, -60, 14], [100, -80, 12], [-40, -120, 10], [60, -40, 16], [130, -20, 10]]) { g.beginPath(); g.arc(MOB_CELL.ox + dx * (0.6 + k * 0.4), MOB_CELL.oy + dy * k, r, 0, 7); g.fill(); }
});
const GULL = { w: 460, h: 420, ox: 230, oy: 280 };
add('isle_gull_fly', GULL, 4, (g, i) => I.gull(g, { x: GULL.ox, y: GULL.oy, s: 0.8, t: i / 4 * (Math.PI * 2 / 10), facing: 1 }));
add('isle_gull_dive', GULL, 1, g => I.gull(g, { x: GULL.ox, y: GULL.oy - 40, s: 0.8, t: 0, facing: 1, dive: 1 }));
const bobWalk = (fn, cell, s, extra = {}) => (g, i) => fn(g, { x: cell.ox, y: cell.oy - [0, 6, 0, 6][i % 4], s, t: i * 0.1, facing: 1, rot: [0.035, 0, -0.035, 0][i % 4], ...extra });
add('isle_pirate_walk', MOB_CELL, 4, bobWalk(I.skelPirate, MOB_CELL, 0.85));
add('isle_pirate_swing', MOB_CELL, 2, (g, i) => I.skelPirate(g, { x: MOB_CELL.ox, y: MOB_CELL.oy, s: 0.85, t: 0.3, facing: 1, swordRot: i ? 1.75 : -0.9, glow: i ? 0 : 1, rot: i ? 0.06 : -0.05 }));
// captain boss
const CAP = { w: 1000, h: 1000, ox: 470, oy: 960 }, CS2 = 1.3;
add('isle_cap_walk', CAP, 4, bobWalk(BS.captainSide, CAP, CS2));
add('isle_cap_tell', CAP, 2, (g, i) => { BS.captainSide(g, { x: CAP.ox, y: CAP.oy + 18, s: CS2, t: 0.3, facing: 1, swordRot: -1.0, glow: 0.6 + i * 0.4, rot: -0.06 }); });
add('isle_cap_swing', CAP, 2, (g, i) => BS.captainSide(g, { x: CAP.ox, y: CAP.oy, s: CS2, t: 0.3, facing: 1, swordRot: i ? 1.8 : 0.7, rot: i ? 0.08 : 0.03 }));
add('isle_cap_dead', CAP, 1, g => BS.captainSide(g, { x: CAP.ox, y: CAP.oy, s: CS2, t: 0.3, facing: 1, noHat: true, sword: false, rot: 0.04 }));
add('isle_cap_hat', { w: 360, h: 200, ox: 180, oy: 170 }, 1, g => BS.tricorn(g, 180, 170, 1.1, false));
add('isle_cannon', { w: 360, h: 260, ox: 180, oy: 236 }, 2, (g, i) => BS.cannon(g, 180, 220, 0.9, i ? 1 : 0, 0.3));
add('isle_ball', { w: 90, h: 90, ox: 45, oy: 45 }, 1, g => { g.beginPath(); g.arc(45, 45, 36, 0, 7); T.ink(g, '#2a2a34', 6); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(28, 26, 14, 10); });
add('isle_barrel', { w: 140, h: 170, ox: 70, oy: 85 }, 1, g => BS.barrel(g, 70, 85, 1));
add('isle_mast', { w: 320, h: 1000, ox: 60, oy: 990 }, 1, g => {
  I.box(g, 40, 40, 40, 950, '#8a5a34'); T.poly(g, [[80, 120], [300, 150], [280, 560], [80, 540]]); T.ink(g, '#efe6d0', 6);
  I.box(g, 0, 70, 120, 40, '#6a4224'); T.line(g, [[60, 40], [300, 150]], 4, '#5a3a24');
}, 0.5);
add('isle_raft', { w: 440, h: 440, ox: 220, oy: 420 }, 2, (g, i) => {
  for (let k = 0; k < 5; k++) I.box(g, 30 + k * 76, 360, 72, 56, k % 2 ? '#a8743e' : '#8a5a2c', 6);
  T.line(g, [[30, 380], [410, 380]], 8, '#5a3a1e'); T.line(g, [[30, 400], [410, 400]], 8, '#5a3a1e');
  I.box(g, 205, 60, 28, 300, '#7a4c26');
  T.poly(g, [[233, 80], [380 + i * 10, 110], [370 + i * 14, 290], [233, 300]]); T.ink(g, '#f4ecd8', 6);
  T.poly(g, [[205, 60], [150, 74 + i * 6], [205, 92]]); T.ink(g, '#3fa8e0', 4);
}, 0.5);

// ---------- level 3: Печера (approved cave templates + Павучиха) ----------
import * as CL from '/engine/cavelevel.js';
import * as CV from '/engine/cave.js';
import { lit as LIT } from '/engine/verse2.js';
add('cave_wall', BG, 1, g => {
  g.fillStyle = linGrad(g, 0, 0, 0, 1080, ['#101820', '#18262e', '#1e3236']); g.fillRect(0, 0, 1920, 1080);
  CL.rockBand(g, [[-10, 60], [1930, 60], [1930, 1090], [-10, 1090]], '#2c3640', 41);
  for (const [x, y, k] of [[180, 330, 'diamond'], [250, 420, 'gold'], [690, 300, 'gold'], [1010, 470, 'diamond'], [1080, 380, 'diamond'], [1460, 320, 'gold'], [1530, 410, 'diamond'], [1790, 470, 'gold']]) CV.oreBlock(g, x, y, 64, k, 0.3);
  g.fillStyle = 'rgba(10,16,24,.3)'; g.fillRect(0, 0, 1920, 1080);
  LIT(g, 960, 420, 900, 'rgba(255,210,110,.08)');
}, 1);
add('cave_mid', BG, 1, g => {
  const pts = [[-10, 0], [1930, 0], [1930, 110], [1640, 150], [1320, 100], [1000, 160], [700, 110], [380, 155], [120, 105], [-10, 110]];
  CL.rockBand(g, pts, '#222a34', 43);
  for (let i = 0; i < 12; i++) { const x = 80 + i * 160 + (i % 2) * 30, h = 70 + ((i * 37) % 9) * 10; CL.stalactite(g, x, 100 + (i % 3) * 12, 46 + (i % 4) * 6, h); }
  for (let i = 0; i < 6; i++) { const x = 170 + i * 310 + (i % 2) * 40; CV.glowVine(g, x, 120 + (i % 3) * 16, 240 + (i % 3) * 70, 0.3, { seed: i + 3, s: 0.8, glow: 0.9 }); }
  for (const [x, h] of [[90, 90], [560, 60], [1240, 80], [1700, 110]]) CL.stalagmite(g, x, 800, 56, h);
}, 1);
add('cave_stonetop', ITC, 1, g => CL.tile(g, 'stoneTop', 0, 0), 0.25);
add('cave_stone', ITC, 1, g => CL.tile(g, 'stone', 0, 0), 0.25);
add('cave_ceil', ITC, 1, g => { CL.tile(g, 'stone', 0, 0); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 192, 192); }, 0.25);
add('cave_scaffold', ITC, 1, g => CL.tile(g, 'deck', 0, 0), 0.25);
add('cave_ore', ITC, 1, g => { CL.tile(g, 'stone', 0, 0); CV.oreBlock(g, 96, 150, 120, 'diamond', 0.3); }, 0.25);
add('cave_water', ITC, 4, (g, i) => {
  const S = 192, ph = i / 4 * Math.PI * 2;
  g.fillStyle = linGrad(g, 0, 0, 0, S, ['#5af0f0', '#1a8aa8', '#145a7a']); g.fillRect(0, 0, S, S);
  g.fillStyle = '#c8ffff'; g.beginPath(); g.moveTo(0, 26); for (let x = 0; x <= S; x += 8) g.lineTo(x, 22 + Math.sin(x / S * Math.PI * 2 + ph) * 9); g.lineTo(S, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(200,255,255,.5)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc((k * 70 + i * 16) % S, 80 + k * 36, 8, 0, 7); g.fill(); }
}, 0.25);
const BATC = { w: 520, h: 360, ox: 260, oy: 200 };
add('cave_bat', BATC, 4, (g, i) => CL.bat(g, { x: BATC.ox, y: BATC.oy, s: 0.85, t: 0, facing: 1, flap: [0, 0.5, 1, 0.5][i] }));
const SLC = { w: 420, h: 340, ox: 190, oy: 320 };
add('cave_slime', SLC, 2, (g, i) => CL.slime(g, { x: SLC.ox, y: SLC.oy, s: 1, t: 0, facing: 1, squash: i ? 0.1 : -0.04 }));
const GOC = { w: 420, h: 440, ox: 210, oy: 420 };
add('cave_golem', GOC, 4, (g, i) => CL.miniGolem(g, { x: GOC.ox, y: GOC.oy - [0, 6, 0, 6][i], s: 1, t: 0, facing: 1, step: [1, 0, -1, 0][i] }));
const HSC = { w: 640, h: 420, ox: 320, oy: 20 };
add('cave_hspider', HSC, 1, g => {
  LIT(g, 320, 170, 260, 'rgba(200,170,255,.55)');
  g.save(); g.translate(320, 20); g.rotate(Math.PI);
  T.tint(g, { tintCol: 'rgba(230,220,255,1)' }, gg => { for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) M.spider(gg, { x: dx, y: dy, s: 0.55, t: 0.2, facing: 1 }); });
  M.spider(g, { x: 0, y: 0, s: 0.55, t: 0.2, facing: 1 });
  g.restore();
}, 0.5);
// spider queen boss
const QC = { w: 1200, h: 760, ox: 600, oy: 730 }, QS = 0.9;
add('cave_queen_walk', QC, 4, (g, i) => BS.spiderQueen(g, { x: QC.ox, y: QC.oy - [0, 6, 0, 6][i], s: QS, t: i * 0.12, facing: 1 }));
add('cave_queen_dazed', QC, 1, g => BS.spiderQueen(g, { x: QC.ox, y: QC.oy + 30, s: QS, t: 0.3, facing: 1 }));
const QH = { w: 1200, h: 760, ox: 600, oy: 30 };
add('cave_queen_hang', QH, 2, (g, i) => {
  BS.spiderQueen(g, { x: QH.ox, y: QH.oy, s: QS, t: i * 0.25, facing: 1, hang: true });
  if (i === 1) { BS.glow(g, QH.ox - 150 * QS, QH.oy + 150 * QS, 150, '#5aff6a', 0.95); }
});
add('cave_web', { w: 120, h: 120, ox: 60, oy: 60 }, 1, g => BS.webBall(g, 60, 60, 44), 0.5);
add('cave_exit', { w: 560, h: 640, ox: 280, oy: 630 }, 2, (g, i) => {
  LIT(g, 280, 330, 330, `rgba(255,240,170,${i ? 0.9 : 0.7})`);
  g.fillStyle = linGrad(g, 0, 120, 0, 630, ['#fffbe0', '#ffe27a', '#ffb02a']); g.beginPath(); g.moveTo(130, 630); g.lineTo(130, 260); g.quadraticCurveTo(280, 80, 430, 260); g.lineTo(430, 630); g.closePath(); g.fill();
  g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.28; g.fillStyle = 'rgba(255,240,180,.18)'; g.beginPath(); g.moveTo(280, 330); g.lineTo(280 + Math.cos(a - 0.06) * 330, 330 + Math.sin(a - 0.06) * 330); g.lineTo(280 + Math.cos(a + 0.06) * 330, 330 + Math.sin(a + 0.06) * 330); g.closePath(); g.fill(); } g.restore();
  for (let r = 0; r < 7; r++) for (const sd of [0, 1]) { const x = sd ? 430 : 60, y = 630 - (r + 1) * 72; CL.tile(g, 'stone', x, y, 70 / 192); }
  for (let k = 0; k < 6; k++) { const a = Math.PI + k * Math.PI / 5; CL.tile(g, 'stone', 245 + Math.cos(a) * 190, 250 + Math.sin(a) * 190, 70 / 192); }
}, 0.5);

// ---------- level 4: Незер (approved nether templates + Лавовий голем) — nether block, keep separate ----------
import * as NL from '/engine/netherlevel.js';
{
  const BG4 = { w: 1920, h: 1080, ox: 0, oy: 0 };
  add('lava_sky', BG4, 1, g => {
    NL.skyCavern(g, 0.4);
    // seamless ceiling (the template ceiling is random, which would show a seam when tiled)
    g.fillStyle = linGrad(g, 0, 0, 0, 140, ['#1e070c', '#2a0a10']); g.fillRect(0, 0, 1920, 130);
    g.fillStyle = '#2a0a10'; g.beginPath(); g.moveTo(0, 0);
    for (let x = 0; x <= 1920; x += 40) g.lineTo(x, 70 + Math.round(Math.sin(x / 1920 * Math.PI * 8) * 22 + Math.sin(x / 1920 * Math.PI * 14) * 14));
    g.lineTo(1920, 0); g.closePath(); g.fill();
  }, 1);
  add('lava_far', BG4, 1, g => NL.farLayer(g, 0.4, 790), 1);
  add('lava_mid', BG4, 1, g => { for (const [x, h, w] of [[140, 360, 100], [520, 250, 80], [980, 420, 110], [1420, 300, 90], [1800, 380, 100]]) NL.basaltPillar(g, x, 840, h, w); }, 1);
  const T4 = { w: 192, h: 192, ox: 0, oy: 0 };
  add('lava_racktop', T4, 1, g => NL.tile(g, 'rackTop', 0, 0, 2), 0.25);
  add('lava_rack', T4, 1, g => NL.tile(g, 'rack', 0, 0, 2), 0.25);
  add('lava_basalt', T4, 1, g => { NL.tile(g, 'basalt', 0, 0, 2); NL.box(g, 0, 96, 192, 96, '#3e3a46', 10); g.fillStyle = '#5e5a68'; g.fillRect(16, 110, 24, 70); g.fillRect(110, 110, 24, 70); }, 0.25);
  add('lava_brick', T4, 1, g => NL.tile(g, 'brick', 0, 0, 2), 0.25);
  add('lava_lava', T4, 4, (g, i) => NL.tile(g, 'lava', 0, 0, 2, i / 4 * Math.PI * 2 / 3), 0.25);
  // foes
  const PWC = { w: 680, h: 820, ox: 300, oy: 790 };
  const pw = (o) => g => NL.pigmanSide(g, { x: PWC.ox, y: PWC.oy, s: 0.85, facing: 1, ...o });
  add('lava_pigw_walk', PWC, 4, (g, i) => NL.pigmanSide(g, { x: PWC.ox, y: PWC.oy - [0, 6, 0, 6][i], s: 0.85, t: i / 4 * (Math.PI * 2 / 9), walk: 1, facing: 1 }));
  add('lava_pigw_swing', PWC, 2, (g, i) => NL.pigmanSide(g, { x: PWC.ox, y: PWC.oy, s: 0.85, t: 0.3, facing: 1, swing: i ? -0.35 : 1, glow: i ? 0 : 1 }));
  const PBC = { w: 900, h: 1000, ox: 400, oy: 970 };
  add('lava_brute_walk', PBC, 4, (g, i) => NL.pigmanSide(g, { x: PBC.ox, y: PBC.oy - [0, 6, 0, 6][i], s: 0.95, t: i / 4 * (Math.PI * 2 / 9), walk: 1, facing: 1, brute: true }));
  add('lava_brute_slam', PBC, 2, (g, i) => NL.pigmanSide(g, { x: PBC.ox, y: PBC.oy, s: 0.95, t: 0.3, facing: 1, brute: true, swing: i ? -0.55 : 1, glow: i ? 0 : 1 }));
  const IFC = { w: 600, h: 620, ox: 300, oy: 520 };
  add('lava_ifrit', IFC, 4, (g, i) => NL.ifrit(g, { x: IFC.ox, y: IFC.oy - [0, 8, 0, -8][i], s: 0.75, t: i * 0.4, facing: 1 }));
  add('lava_ifrit_tell', IFC, 2, (g, i) => { NL.glow(g, IFC.ox, IFC.oy - 170, 260, '#ffd23f', 0.6 + i * 0.3); NL.ifrit(g, { x: IFC.ox, y: IFC.oy, s: 0.75, t: 0.3 + i * 0.3, facing: 1 }); });
  add('lava_fireball', { w: 280, h: 280, ox: 140, oy: 140 }, 2, (g, i) => NL.fireball(g, 140, 140, 40, i * 0.4, true), 0.5);
  add('lava_sfire', { w: 160, h: 80, ox: 100, oy: 40 }, 1, g => { g.save(); g.translate(160, 0); g.scale(-1, 1); NL.smallFireball(g, 60, 40, 16); g.restore(); }, 0.5);
  add('lava_bubble', { w: 160, h: 110, ox: 80, oy: 90 }, 2, (g, i) => NL.lavaBubble(g, 80, 90, 26 + i * 8), 0.5);
  add('lava_portal', { w: 520, h: 760, ox: 260, oy: 740 }, 2, (g, i) => {
    const px = 260, py = 740;
    NL.glow(g, px, py - 330, 300, '#b06aff', 0.45 + i * 0.15);
    NL.box(g, px - 150, py - 600, 50, 600, '#2a1a3a', 8); NL.box(g, px + 100, py - 600, 50, 600, '#2a1a3a', 8); NL.box(g, px - 150, py - 650, 300, 50, '#2a1a3a', 8);
    g.save(); g.globalAlpha = 0.9; g.fillStyle = linGrad(g, 0, py - 600, 0, py, ['#c18aff', '#7a2ae0', '#b06aff']); g.fillRect(px - 100, py - 600, 200, 600); g.restore();
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 7; k++) { const y = py - 560 + ((k * 90 + i * 45) % 560); g.fillRect(px - 70 + (k % 3) * 40, y, 14, 14); }
  }, 0.5);
  // boss: Лавовий голем
  const GC = { w: 1260, h: 1320, ox: 600, oy: 1280 }, GS = 1.15;
  add('lava_golem_walk', GC, 4, (g, i) => BS.golemSide(g, { x: GC.ox, y: GC.oy - [0, 8, 0, 8][i], s: GS, t: i * 0.1, facing: 1, angry: 0 }));
  add('lava_golem_angry', GC, 4, (g, i) => BS.golemSide(g, { x: GC.ox, y: GC.oy - [0, 8, 0, 8][i], s: GS, t: i * 0.1, facing: 1, angry: 1 }));
  add('lava_golem_throw', GC, 2, (g, i) => BS.golemSide(g, { x: GC.ox, y: GC.oy, s: GS, t: 0.3, facing: 1, throwK: i ? 1 : 0.8 }));
  add('lava_golem_slam', GC, 2, (g, i) => BS.golemFront(g, { x: GC.ox, y: GC.oy, s: GS * 0.92, t: 0.3, angry: 1, armsUp: i ? 0 : 0.92 }));
  add('lava_golem_crack', GC, 1, g => BS.golemSide(g, { x: GC.ox, y: GC.oy, s: GS, t: 0.3, facing: 1, angry: 2 }));
  add('lava_rock', { w: 200, h: 200, ox: 100, oy: 100 }, 1, g => BS.lavaRock(g, 100, 100, 40, 0.3), 0.5);
}
// ---------- level 5: Замок (approved castle templates + Темний лицар) — castle block, keep separate ----------
import * as KL from '/engine/castlelevel.js';
{
  const BG5 = { w: 1920, h: 1080, ox: 0, oy: 0 };
  add('castle_sky', BG5, 1, g => { KL.nightSky(g, 0.4, 1080); KL.farCastle(g, 0.4, 760); }, 1);
  add('castle_hall', BG5, 1, g => KL.hallLayer(g, 0.4, 800), 1);
  const T5 = { w: 192, h: 192, ox: 0, oy: 0 }, tl = k => g => { g.save(); g.scale(2, 2); KL.tile(g, k, 0, 0, 0.4); g.restore(); };
  add('castle_stonetop', T5, 1, tl('stoneTop'), 0.25);
  add('castle_stone', T5, 1, tl('stone'), 0.25);
  add('castle_balcony', T5, 1, tl('balcony'), 0.25);
  add('castle_spikes', T5, 1, tl('spikes'), 0.25);
  add('castle_carpet', T5, 1, tl('carpet'), 0.25);
  const run = ph => T.runPose(ph), walkP = i => { const ph = i / 4 * Math.PI * 2, r = T.runPose(ph); return { ...r, hF: r.hF * 0.55, hB: r.hB * 0.55, kF: r.kF * 0.6, kB: r.kB * 0.6, lean: 0.05 }; };
  // Темний вартовий
  const GDC = { w: 1000, h: 800, ox: 430, oy: 760 };
  const GP = { sF: 0.95, eF: 1.05, sB: 0.9, eB: 1.3 };
  add('castle_guard_walk', GDC, 4, (g, i) => KL.guardSide(g, { x: GDC.ox, y: GDC.oy - [0, 4, 0, 4][i], s: 1, t: i * 0.1, facing: 1, pose: { ...walkP(i), ...GP } }));
  add('castle_guard_thrust', GDC, 2, (g, i) => KL.guardSide(g, { x: GDC.ox, y: GDC.oy, s: 1, t: 0.3, facing: 1, thrust: i, glow: i ? 0 : 1, glint: i ? 0 : 0.8, pose: i ? undefined : { ...T.POSE.stand, sF: 0.6, eF: 1.5, sB: 0.9, eB: 1.3, lean: -0.08 } }));
  // Скелет-лицар
  const SKC = { w: 800, h: 760, ox: 360, oy: 730 };
  // drawn facing right (the game's unflipped direction); speed lines trail behind on the left
  add('castle_sknight_walk', SKC, 6, (g, i) => { KL.skelKnightSide(g, { x: SKC.ox - 150, y: SKC.oy, s: 0.95, t: i / 6 * (Math.PI * 2 / 18), run: 1, facing: -1, lines: false });
    g.save(); g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 4; k++) g.fillRect(SKC.ox - 150 - (110 + k * 30) * 0.95, SKC.oy - (60 + k * 70) * 0.95, -110 * 0.95, 6); g.restore(); });
  add('castle_sknight_swing', SKC, 2, (g, i) => { g.save(); if (i) { g.translate(SKC.ox, SKC.oy); g.rotate(-0.12); g.translate(-SKC.ox, -SKC.oy); } KL.skelKnightSide(g, { x: SKC.ox - (i ? 30 : 0), y: SKC.oy, s: 0.95, t: 0.3, facing: -1, glint: i ? 0 : 1 }); g.restore(); });
  // Привид-лицар
  const GHC = { w: 900, h: 820, ox: 420, oy: 760 };
  add('castle_ghost', GHC, 2, (g, i) => KL.ghostSide(g, { x: GHC.ox, y: GHC.oy - [0, 10][i], s: 0.95, t: i * 0.5, facing: 1, fade: 1 }));
  add('castle_ghost_tell', GHC, 2, (g, i) => KL.ghostSide(g, { x: GHC.ox, y: GHC.oy, s: 0.95, t: 0.3, facing: 1, fade: 1, glow: 1, pose: i ? T.POSE.swingDown : T.POSE.swingUp }));
  // Ожила броня
  const ARC = { w: 900, h: 800, ox: 410, oy: 760 };
  add('castle_armor_stand', ARC, 2, (g, i) => KL.armorSide(g, { x: ARC.ox, y: ARC.oy, s: 1, t: 0.3, facing: 1, awake: 0 }) || (i && (() => { g.save(); g.globalCompositeOperation = 'source-atop'; g.restore(); })()));
  add('castle_armor_wake', ARC, 1, g => { KL.standBase(g, ARC.ox, ARC.oy, 1, true); KL.armorSide(g, { x: ARC.ox, y: ARC.oy - 8, s: 1, t: 0.3, facing: 1, awake: 1, pose: { ...T.POSE.stand, sF: 0.1, eF: 0.2, sB: -0.05, eB: 0.1 } }); });
  add('castle_armor_walk', ARC, 4, (g, i) => KL.armorSide(g, { x: ARC.ox, y: ARC.oy - [0, 4, 0, 4][i], s: 1, t: i * 0.1, facing: 1, awake: 1, pose: { ...walkP(i), sF: 0.9, eF: 1.1, sB: -0.4, eB: 0.5 } }));
  add('castle_armor_swing', ARC, 2, (g, i) => KL.armorSide(g, { x: ARC.ox, y: ARC.oy, s: 1, t: 0.3, facing: 1, awake: 1, pose: i ? T.POSE.swingDown : T.POSE.swingUp }));
  // Темний лицар (boss)
  const DKC = { w: 1200, h: 1000, ox: 560, oy: 950 }, DS = 1.3, kn = o => g => BS.knightSide(g, { x: DKC.ox, y: DKC.oy, s: DS, t: 0.3, facing: 1, ...o });
  add('castle_dk_walk', DKC, 6, (g, i) => BS.knightSide(g, { x: DKC.ox, y: DKC.oy - Math.abs(Math.sin(i / 6 * Math.PI * 2)) * 10, s: DS, t: i * 0.06, facing: 1, pose: walkP(i % 4 + (i > 3 ? 0 : 0)) }));
  add('castle_dk_swing', DKC, 2, (g, i) => BS.knightSide(g, { x: DKC.ox, y: DKC.oy, s: DS, t: 0.3, facing: 1, glow: i ? 0 : 1, pose: i ? T.POSE.slashDown : T.POSE.swingUp }));
  add('castle_dk_aura', DKC, 2, (g, i) => BS.knightSide(g, { x: DKC.ox, y: DKC.oy, s: DS, t: 0.3 + i * 0.2, facing: 1, aura: 0.7 + i * 0.3, glow: 1, pose: { ...T.POSE.cheer, sB: -0.4, eB: 0.6, sF: 2.9, eF: 0.1 } }));
  add('castle_dk_jump', DKC, 1, kn({ pose: T.POSE.jump }));
  add('castle_dk_kneel', DKC, 1, g => { g.save(); BS.knightSide(g, { x: DKC.ox, y: DKC.oy, s: DS, t: 0.3, facing: 1, autoGround: true, pose: { hB: 1.45, kB: -2.6, hF: 0.15, kF: -1.55, sB: 0.2, eB: 0.4, sF: 0.6, eF: 0.4, lean: 0.35, head: 0.35 } }); g.restore(); });
  add('castle_wave', { w: 560, h: 300, ox: 280, oy: 290 }, 2, (g, i) => BS.darkWave(g, 280, 290, 240 + i * 20, 1), 0.5);
}

// ---------- worlds 2-4 (Ніч, Зима, Небо і Енд): prefix w2_/w3_/w4_, streamed per level (not at boot) ----------
import * as WL from '/engine/worlds2.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  // Ніч
  add('w2_nsky', BG, 1, g => WL.nightSky(g), 1);
  add('w2_sea', BG, 1, g => WL.seaBg(g), 1);
  add('w2_kelp', BG, 1, g => WL.seaKelp(g), 1);
  add('w2_storm', BG, 1, g => WL.stormSky(g), 1);
  add('w2_clouds', BG, 1, g => WL.stormClouds(g), 1);
  add('w2_jelly', { w: 300, h: 360, ox: 150, oy: 160 }, 4, (g, i) => WL.jelly(g, { x: 150, y: 160, s: 1, t: i / 4 }), 0.5);
  add('w2_phantom', { w: 900, h: 460, ox: 480, oy: 280 }, 4, (g, i) => WL.phantom(g, { x: 480, y: 280, s: 0.95, t: i * 0.4, flap: [1, 0.3, -0.6, 0.3][i], facing: 1 }), 0.5);
  add('w2_stormking', { w: 1100, h: 640, ox: 520, oy: 420 }, 4, (g, i) => WL.stormKing(g, { x: 520, y: 420, s: 1.05, t: i * 0.4, flap: [1, 0.3, -0.6, 0.3][i], crackle: i % 2 }), 0.5);
  add('w2_strider', { w: 300, h: 330, ox: 150, oy: 320 }, 4, (g, i) => WL.strider(g, { x: 150, y: 320, s: 1, t: i / 4 }), 0.5);
  add('w2_surf', { w: 340, h: 90, ox: 170, oy: 80 }, 1, g => WL.surfRock(g, { x: 170, y: 80, s: 1 }), 0.5);
  add('w2_mgolem', { w: 420, h: 440, ox: 210, oy: 430 }, 4, (g, i) => WL.lavaGolemHalf(g, { x: 210, y: 430, s: 1, t: i / 4 }), 0.5);
  // Зима
  add('w3_sky', BG, 1, g => WL.winterSky(g), 1);
  add('w3_pines', BG, 1, g => WL.winterPines(g), 1);
  for (const k of ['snowTop', 'snow', 'ice', 'iceCrack', 'rail']) add('w3_' + k.toLowerCase(), TC, 1, g => WL.tile(g, k), 0.25);
  add('w3_sled', { w: 420, h: 110, ox: 210, oy: 100 }, 1, g => WL.sled(g, { x: 210, y: 100 }), 0.5);
  add('w3_board', { w: 420, h: 70, ox: 210, oy: 60 }, 1, g => WL.snowboard(g, { x: 210, y: 60 }), 0.5);
  add('w3_cart', { w: 340, h: 180, ox: 170, oy: 170 }, 2, (g, i) => WL.cart(g, { x: 170, y: 170, t: i / 4 }), 0.5);
  // Небо і Енд
  add('w4_sky', BG, 1, g => WL.highSky(g), 1);
  add('w4_isles', BG, 1, g => WL.floatIsles(g), 1);
  add('w4_desert', BG, 1, g => WL.desertSky(g), 1);
  add('w4_dunes', BG, 1, g => WL.dunes(g), 1);
  add('w4_tower', BG, 1, g => WL.towerBg(g), 1);
  add('w4_void', BG, 1, g => WL.endVoid(g), 1);
  for (const k of ['sandTop', 'sandBrick', 'hiero', 'endTop', 'end', 'obsidian', 'cloud', 'pad']) add('w4_' + k.toLowerCase(), TC, 1, g => WL.tile(g, k), 0.25);
  add('w4_ender', { w: 300, h: 640, ox: 150, oy: 630 }, 4, (g, i) => WL.ender(g, { x: 150, y: 630, s: 1, t: i / 4, tp: 0 }), 0.5);
  add('w4_ender_angry', { w: 300, h: 640, ox: 150, oy: 630 }, 4, (g, i) => WL.ender(g, { x: 150, y: 630, s: 1, t: i / 4, tp: 0, mouth: 1 }), 0.5);
  // wing-cape: 8-frame stroke, wings swing down-and-back from the shoulder and fold back like a cape
  add('w4_wings', { w: 460, h: 400, ox: 330, oy: 50 }, 8, (g, i) => { const t = i / 8, o = 0.5 - 0.5 * Math.cos(t * Math.PI * 2); WL.wingCape(g, { x: 330, y: 50, open: o, curl: 0.35 * Math.sin(t * Math.PI * 2 + 0.6) }); }, 0.5);
  add('w4_dragon', { w: 1600, h: 900, ox: 760, oy: 820 }, 4, (g, i) => WL.dragon(g, { x: 760, y: 820, s: 1, t: i / 4, flap: [1, 0.3, -0.5, 0.3][i] }), 0.5);
  add('w4_dragon_land', { w: 1600, h: 900, ox: 760, oy: 820 }, 2, (g, i) => WL.dragon(g, { x: 760, y: 820, s: 1, t: 0, flap: -0.3, land: 1, mouth: i }), 0.5);
}
add('w2_bonfire', { w: 520, h: 560, ox: 260, oy: 520 }, 4, (g, i) => WL.bonfire(g, { x: 260, y: 520, s: 1, t: i / 4 }), 0.5);
// angry mutant: same walk, both arms flailing in front (the game adds the red tint and the anger mark)
add('mutant_angry', { w: 760, h: 900, ox: 380, oy: 880 }, 6, (g, i) => { const k = Math.sin(i / 6 * Math.PI * 2); R2.mutant(g, { x: 380, y: 880, s: 0.92, t: i / 6 * (Math.PI * 2 / 9), walk: true, facing: 1, shadow: false, pose: { sF: 1.7 + k * 0.55, eF: 0.25, sB: 1.5 - k * 0.55, eB: 0.25 } }); });

// ---------- world 5 (Тихе місто): prefix w5_, streamed per level ----------
import * as QCT from '/engine/quietcity.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w5_sky', BG, 1, g => QCT.quietSky(g, 0), 1);
  add('w5_city', BG, 1, g => { QCT.quietFar(g, 0, 700); QCT.quietMid(g, 0.4, 880); }, 1);
  add('w5_lake', BG, 1, g => QCT.lakeBg(g, 0.4), 1);
  add('w5_kelp', BG, 1, g => QCT.lakeStrands(g, 0.4, 880), 1);
  for (const k of ['slateTop', 'slate', 'mossTop', 'rugTop', 'ledge', 'brick', 'shelf']) add('w5_' + k.toLowerCase(), TC, 1, g => QCT.tile(g, k, 0, 0, 2, 0.4), 0.25);
  for (const k of ['silt', 'ruin']) add('w5_' + k, TC, 1, g => QCT.lakeTile(g, k, 0, 0, 2, 0.4), 0.25);
  // listener / shrieker / jelly: frames 0-1 calm, 2-3 alarmed
  add('w5_listener', { w: 720, h: 500, ox: 360, oy: 480 }, 4, (g, i) => QCT.listenerFront(g, { x: 360, y: 480, s: 2.2, t: i * 0.25, hear: i >> 1 }), 0.5);
  add('w5_shrieker', { w: 640, h: 560, ox: 320, oy: 540 }, 4, (g, i) => QCT.shriekerFront(g, { x: 320, y: 540, s: 2.2, t: i * 0.05, open: i >> 1 }), 0.5);
  add('w5_jelly', { w: 460, h: 760, ox: 230, oy: 320 }, 4, (g, i) => QCT.earJelly(g, { x: 230, y: 320, s: 1.6, t: i * 0.3, hear: i >> 1 }), 0.5);
  add('w5_ear', { w: 220, h: 240, ox: 110, oy: 230 }, 1, g => QCT.earIcon(g, 110, 120, 2, 0), 0.5);
  add('w5_vent', { w: 280, h: 140, ox: 140, oy: 136 }, 1, g => { g.save(); g.translate(140, 136); g.scale(2, 2); QCT.airVent(g, 0, 0, 0, 0); g.restore(); }, 0.5);
  // Silent Guardian (side view, faces +x): 0-1 walk, 2 listening (ears lit), 3 angry, 4 jaw half open, 5 roar
  add('w5_guardian', { w: 1200, h: 1700, ox: 560, oy: 1660 }, 6, (g, i) => QCT.guardianSide(g, { x: 560, y: 1660, s: 1.5, t: [0, 0.9, 0, 0, 0.2, 0.4][i], facing: 1, listen: i === 2 ? 1 : 0, angry: i === 3 ? 1 : 0, roar: [0, 0, 0, 0, 0.45, 1][i] }), 0.5);
}

// ---------- world 6 (Мегаполіс): prefix w6_, streamed per level. Sheet scale -> cell scale: x1.6 (Sava at 0.62 on the sheets) ----------
import * as CT from '/engine/citylevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w6_street', BG, 1, g => { CT.skyCity(g, 0.4); CT.farCity(g, 0.4, 640); CT.midCity(g, 0.4, 900); }, 1);
  add('w6_bridge', BG, 1, g => CT.bridgeScene(g, 0.4, 192, 960), 1);
  add('w6_sewerbg', BG, 1, g => CT.sewerCavern(g, 0.4, 1080), 1);
  add('w6_flood', BG, 1, g => CT.floodedSewer(g, 0.4, 1080, []), 1);
  add('w6_site', BG, 1, g => CT.siteSky(g, 0.4, 960), 1);
  add('w6_throne', BG, 1, g => CT.throneHall(g, 0.4, 960, [420, 1500], 1380), 1);
  for (const [k, kind] of [['kerb', 'kerbTop'], ['asphalt', 'asphalt'], ['road', 'road'], ['concrete', 'concrete'], ['brick', 'brick'], ['beam', 'beam'], ['sewer', 'sewer'], ['grate', 'grate'], ['stripe', 'stripe'], ['deck', 'deck'], ['cobble', 'cobble']])
    add('w6_' + k, TC, 1, g => CT.tile(g, kind, 0, 0, 2), 0.25);
  // street foes (side views face +x)
  add('w6_rat', { w: 380, h: 180, ox: 170, oy: 172 }, 4, (g, i) => CT.ratSide(g, { x: 170, y: 172, s: 0.68, t: i * 0.112 }), 0.5);
  add('w6_bigrat', { w: 580, h: 270, ox: 262, oy: 258 }, 4, (g, i) => CT.ratSide(g, { x: 262, y: 258, s: 1.06, t: i * 0.112, big: true }), 0.5);
  add('w6_sludge', { w: 440, h: 430, ox: 220, oy: 370 }, 2, (g, i) => CT.sludge(g, { x: 220, y: 370, s: 1.45, t: 0.4, squash: i ? 0.4 : 0 }), 0.5);
  add('w6_puddle', { w: 520, h: 110, ox: 260, oy: 100 }, 1, g => CT.sludgePuddle(g, { x: 260, y: 100, s: 1.45, t: 0.4 }), 0.5);
  // pigeon: 0-1 flap, 2 holding a nut, 3 sitting
  add('w6_pigeon', { w: 420, h: 370, ox: 215, oy: 330 }, 4, (g, i) => CT.pigeonSide(g, { x: 215, y: 330, s: 1.05, t: [0, 0.11, 0.05, 0][i], fly: i < 3 ? 1 : 0, nut: i === 2 ? 1 : 0 }), 0.5);
  add('w6_nut', { w: 60, h: 60, ox: 30, oy: 30 }, 1, g => CT.hexNut(g, 30, 30, 22), 0.5);
  // trash can: 0 closed, 1 peeking, 2 biting, 3 knocked over (resting)
  add('w6_bin', { w: 540, h: 600, ox: 270, oy: 585 }, 4, (g, i) => CT.trashCanSide(g, { x: 270, y: 585, s: 1.45, t: 0.4, open: [0.12, 0.55, 1, 0.1][i], down: i === 3 ? 1 : 0 }), 0.5);
  // hydrant: 0 calm, 1 angry (about to spray), 2 spraying (the jet reaches far to the right)
  add('w6_hydrant', { w: 1070, h: 450, ox: 160, oy: 440 }, 3, (g, i) => CT.hydrantSide(g, { x: 160, y: 440, s: 1.3, t: 0.4, angry: i === 1 ? 1 : 0, spray: i === 2 ? 1 : 0 }), 0.5);
  // cars: frames = kind (0 taxi, 1 hatchback, 2 van); w6_carlit = same cars flashing the headlights
  add('w6_car', { w: 1390, h: 650, ox: 470, oy: 630 }, 3, (g, i) => CT.carSide(g, { x: 470, y: 630, s: 1.3, kind: i, t: 0.4 }), 0.5);
  add('w6_carlit', { w: 1390, h: 650, ox: 470, oy: 630 }, 3, (g, i) => CT.carSide(g, { x: 470, y: 630, s: 1.3, kind: i, t: 0.4, flash: 1 }), 0.5);
  // props
  add('w6_skate', { w: 500, h: 140, ox: 250, oy: 130 }, 1, g => CT.skateboard(g, { x: 250, y: 90, s: 1.13 }), 0.5);
  add('w6_hook', { w: 380, h: 540, ox: 190, oy: 0 }, 1, g => CT.craneHook(g, { x: 190, y: 0, s: 1.45 }), 0.5);
  add('w6_barrier', { w: 580, h: 560, ox: 190, oy: 550 }, 2, (g, i) => CT.barrier(g, { x: 190, y: 550, s: 1.79, len: 192, t: i ? 0.25 : 0 }), 0.5);
  add('w6_cone', { w: 220, h: 290, ox: 110, oy: 284 }, 1, g => CT.cone(g, { x: 110, y: 284, s: 1.6 }), 0.5);
  add('w6_manhole', { w: 380, h: 90, ox: 190, oy: 55 }, 1, g => CT.manhole(g, { x: 190, y: 55, s: 1.6 }), 0.5);
  add('w6_manhole_open', { w: 560, h: 440, ox: 200, oy: 385 }, 3, (g, i) => CT.manhole(g, { x: 170, y: 385, s: 1.6, open: 1, t: i / 3 }), 0.5);
  add('w6_exit', { w: 240, h: 300, ox: 120, oy: 290 }, 3, (g, i) => CT.exitPad(g, { x: 120, y: 290, s: 1.6, t: i / 3 }), 0.5);
  add('w6_airpipe', { w: 180, h: 260, ox: 90, oy: 250 }, 1, g => CT.airPipe(g, { x: 90, y: 250, s: 1.6, t: 0.99 }), 0.5);
  add('w6_can', { w: 300, h: 560, ox: 150, oy: 300 }, 1, g => CT.tinCan(g, { x: 150, y: 420, s: 2 }), 0.5);
  add('w6_bag', { w: 380, h: 520, ox: 190, oy: 260 }, 1, g => CT.bagJelly(g, { x: 190, y: 500, s: 1.8, t: 0.4, plain: 1 }), 0.5);
  add('w6_lid', { w: 200, h: 60, ox: 100, oy: 30 }, 1, g => CT.manhole(g, { x: 100, y: 30, s: 0.85 }), 0.5);
  // boss Rat King, side view: 0-1 calm (walk), 2-3 angry
  add('w6_ratking', { w: 900, h: 1040, ox: 390, oy: 1025 }, 4, (g, i) => CT.ratKingSide(g, { x: 390, y: 1025, s: 1.32, t: (i % 2) * 1.2, angry: i >> 1 }), 0.5);
}

// ---------- world 7 (Джунглі й вулкан): prefix w7_, streamed per level. Sheet scale -> cell scale: x1.6 (Sava at 0.62 on the sheets) ----------
import * as JG from '/engine/junglelevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w7_jungle', BG, 1, g => { JG.jungleSky(g, 0.4); JG.jungleFar(g, 0.4, 640); JG.jungleMid(g, 0.4, 880); }, 1);
  add('w7_volcano', BG, 1, g => JG.volcanoBg(g, 0.4), 1);
  for (const [k, kind] of [['grasstop', 'grassTop'], ['dirt', 'dirt'], ['templetop', 'templeTop'], ['temple', 'temple'], ['branch', 'branch'], ['plank', 'plank'], ['water', 'water'], ['river', 'river'], ['riverdeep', 'riverDeep']])
    add('w7_' + k, TC, 1, g => JG.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  add('w7_mud', TC, 2, (g, i) => JG.tile(g, 'mud', 0, 0, 2, i * 0.33), 0.25);
  for (const [k, kind] of [['basalttop', 'basaltTop'], ['basalt', 'basalt'], ['ledge', 'ledge'], ['crust', 'crust']]) add('w7_' + k, TC, 1, g => JG.vtile(g, kind, 0, 0, 2, 0.4), 0.25);
  add('w7_lava', TC, 2, (g, i) => JG.vtile(g, 'lava', 0, 0, 2, i * 0.5), 0.25);
  // foes, side views face +x
  add('w7_monkey', { w: 600, h: 520, ox: 300, oy: 500 }, 3, (g, i) => JG.monkeySide(g, { x: 300, y: 500, s: 0.83, t: i * 0.16, pose: i < 2 ? 'walk' : 'throw' }), 0.5);
  add('w7_coconut', { w: 80, h: 80, ox: 40, oy: 40 }, 1, g => JG.coconut(g, 40, 40, 32, 0.3), 0.5);
  add('w7_frog', { w: 680, h: 520, ox: 360, oy: 420 }, 2, (g, i) => JG.frogSide(g, { x: 360, y: 420 - i * 130, s: 0.96, t: 0.4, jump: i, lift: 0 }), 0.5);
  add('w7_snake', { w: 560, h: 780, ox: 180, oy: 0 }, 2, (g, i) => JG.snakeSide(g, { x: 180, y: 0, s: 0.9, t: 0.4, strike: i, len: 300 }), 0.5);
  add('w7_parrot', { w: 760, h: 620, ox: 400, oy: 440 }, 3, (g, i) => JG.parrotSide(g, { x: 400, y: 440, s: 1.3, t: [0.1, 0.36, 0.4][i], dive: i === 2 ? 1 : 0 }), 0.5);
  add('w7_lizard', { w: 720, h: 300, ox: 400, oy: 280 }, 3, (g, i) => JG.lizardSide(g, { x: 400, y: 280, s: 0.96, t: i * 0.13, spit: i === 2 ? 1 : 0, noBall: 1 }), 0.5);
  add('w7_fireball', { w: 200, h: 140, ox: 100, oy: 70 }, 2, (g, i) => JG.fireball(g, 120, 70, 40, i * 0.5), 0.5);
  add('w7_croc', { w: 820, h: 340, ox: 400, oy: 290 }, 2, (g, i) => JG.crocSide(g, { x: 400, y: 290, s: 1, t: 0.4, snap: i }), 0.5);
  add('w7_log', { w: 200, h: 200, ox: 100, oy: 150 }, 1, g => JG.driftLog(g, { x: 100, y: 150, s: 1.3, t: 0, side: 1 }), 0.5);
  add('w7_raft', { w: 760, h: 260, ox: 380, oy: 130 }, 1, g => JG.raft(g, { x: 380, y: 130 + 46 * 1.28, s: 1.28, t: 0, side: 1, flag: 0 }), 0.5);
  add('w7_vine', { w: 160, h: 820, ox: 80, oy: 0 }, 1, g => JG.swingLiana(g, { x: 80, top: 0, len: 720, t: 0, lit: 0 }), 0.5);
  add('w7_rock', { w: 160, h: 160, ox: 80, oy: 80 }, 1, g => JG.fallingRock(g, 80, 80, 60, 0.3), 0.5);
  add('w7_leaf', { w: 220, h: 120, ox: 110, oy: 60 }, 1, g => JG.leafBoomerang(g, 110, 70, 1, 0), 0.5);
  // boss Stone Totem, front view: frames 3 x [stand, crouch, mouth open] for 3, 2 and 1 heads left
  add('w7_totem', { w: 880, h: 1260, ox: 440, oy: 1240 }, 9, (g, i) => JG.totemFront(g, { x: 440, y: 1240, s: 1.45, t: 0.4, heads: 3 - Math.floor(i / 3), crouch: i % 3 === 1 ? 1 : 0, open: i % 3 === 2 ? 1 : 0 }), 0.5);
}

// ---------- world 8 (Кіберпанк): prefix w8_, streamed per level. Sheet scale -> cell scale: x2 (Sava at 0.5 on the sheets), cars x1.61 (Sava 0.62) ----------
import * as CY from '/engine/cyberlevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w8_city', BG, 1, g => { CY.cyberSky(g, 0.4); CY.cyberMid(g, 0.4, 900); }, 1);
  add('w8_sky', BG, 1, g => CY.cyberSky(g, 0.4), 1);
  for (const [k, kind] of [['street', 'street'], ['streetdeep', 'streetDeep'], ['metaltop', 'metalTop'], ['metal', 'metal'], ['glasstop', 'glassTop'], ['glass', 'glass'], ['ledge', 'ledge'], ['vent', 'vent'], ['crate', 'crate']])
    add('w8_' + k, TC, 1, g => CY.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  add('w8_holo', TC, 3, (g, i) => CY.holoTile(g, 0, 0, 192, i, 0.4), 0.25);
  add('w8_emit', { w: 120, h: 150, ox: 60, oy: 140 }, 2, (g, i) => CY.holoEmitter(g, 60, 140, 1.8, i ? 0 : 1), 0.5);
  // foes, side views face +x
  add('w8_dog', { w: 600, h: 520, ox: 260, oy: 500 }, 6, (g, i) => CY.robodogSide(g, { x: 260, y: 500, s: 1.24, t: (i % 4) * 0.112, facing: 1, walk: 1, angry: i > 3 ? 1 : 0, bark: i === 5 ? 1 : 0 }), 0.5);
  add('w8_drone', { w: 640, h: 480, ox: 320, oy: 200 }, 4, (g, i) => CY.droneSide(g, { x: 320, y: 200, s: 1.7, t: [0, 0.05, 0.3, 0.3][i], facing: 1, alert: i > 1 ? 1 : 0, drop: i === 3 ? 1 : 0 }), 0.5);
  add('w8_ball', { w: 160, h: 160, ox: 80, oy: 80 }, 2, (g, i) => CY.energyBall(g, 80, 80, 34, i * 0.3, CY.C.red), 0.5);
  add('w8_turret', { w: 460, h: 400, ox: 170, oy: 390 }, 3, (g, i) => CY.turretSide(g, { x: 170, y: 390, s: 1.4, t: 0.4, facing: 1, mode: i }), 0.5);
  add('w8_beam', { w: 256, h: 120, ox: 0, oy: 60 }, 2, (g, i) => CY.laserBeam(g, 0, 60, 256, i * 0.05, CY.C.red, 44), 0.5);
  add('w8_post', { w: 140, h: 90, ox: 70, oy: 84 }, 2, (g, i) => CY.barrierPost(g, 70, 84, 2, i ? 0 : 1), 0.5);
  add('w8_terminal', { w: 400, h: 600, ox: 200, oy: 580 }, 3, (g, i) => CY.terminalFront(g, { x: 200, y: 580, s: 1.4, t: 0.4, state: i }), 0.5);
  add('w8_door', { w: 420, h: 580, ox: 210, oy: 570 }, 2, (g, i) => CY.labDoor(g, { x: 210, y: 570, s: 1.6, open: i }), 0.5);
  // flying cars (lift 0: anchored at the hover discs)
  add('w8_car', { w: 760, h: 460, ox: 380, oy: 390 }, 2, (g, i) => CY.hoverCarSide(g, { x: 380, y: 390, s: 1, t: i * 0.05, kind: 'taxi', lift: 0 }), 0.5);
  add('w8_pod', { w: 760, h: 460, ox: 380, oy: 390 }, 2, (g, i) => CY.hoverCarSide(g, { x: 380, y: 390, s: 1, t: i * 0.05, kind: 'pod', lift: 0 }), 0.5);
  add('w8_mycar', { w: 760, h: 460, ox: 380, oy: 390 }, 2, (g, i) => CY.hoverCarSide(g, { x: 380, y: 390, s: 1, t: i * 0.05, kind: 'player', lift: 0, noSeat: 1 }), 0.5);
  // boss: about 3x Sava in the game (the sheet shows 3.7x, it would not fit the screen height)
  const MC = { w: 700, h: 1400, ox: 390, oy: 1380 }, MS = 1.1, mega = o => g => CY.megaSide(g, { x: MC.ox, y: MC.oy, s: MS, facing: 1, t: 0, ...o });
  add('w8_mega', MC, 8, (g, i) => mega([{}, { t: 0.5 }, { mood: 'laser', beam: 0 }, { mood: 'angry', fistOut: 1, fistX: 3000 }, { mood: 'hurt', hatch: 1 }, { rage: 1, mood: 'angry' }, { rage: 1, mood: 'laser', beam: 0 }, { rage: 1, mood: 'angry', fistOut: 1, fistX: 3000 }][i])(g), 0.5);
  add('w8_fist', { w: 460, h: 240, ox: 300, oy: 120 }, 2, (g, i) => CY.rocketFist(g, 300, 120, 1.1, i * 0.05), 0.5);
}

// ---------- world 9 (Космос): prefix w9_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as SP from '/engine/spacelevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w9_moon', BG, 1, g => { SP.spaceSky(g, 0.4); SP.moonMid(g, 0.4, 900); }, 1);
  add('w9_space', BG, 1, g => { SP.spaceSky(g, 0.4); SP.dimBg(g, 'rgba(26,24,64,.25)'); }, 1);
  add('w9_station', BG, 1, g => SP.stationBg(g, 0.4), 1);
  for (const [k, kind] of [['moontop', 'moonTop'], ['moonrock', 'moonRock'], ['basetop', 'baseTop'], ['base', 'base'], ['ledge', 'ledge'], ['crate', 'crate'], ['floor', 'floor'], ['hull', 'hull'], ['beam', 'beam']])
    add('w9_' + k, TC, 1, g => SP.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  add('w9_ceil', TC, 1, g => { g.translate(0, 192); g.scale(1, -1); SP.tile(g, 'floor', 0, 0, 2, 0.4); }, 0.25);
  add('w9_grav', { w: 200, h: 280, ox: 4, oy: 276 }, 2, (g, i) => SP.gravPad(g, 4, 276, 1, i * 0.33, 2), 0.5);
  // foes, side views face +x
  add('w9_ufo', { w: 760, h: 620, ox: 460, oy: 300 }, 4, (g, i) => SP.ufoSide(g, { x: 460, y: 300, s: 2, t: [0, 0.4, 0.2, 0.2][i], facing: 1, angry: i > 1 ? 1 : 0, shoot: 0 }), 0.5);
  add('w9_lball', { w: 200, h: 200, ox: 100, oy: 100 }, 2, (g, i) => SP.lightBall(g, 100, 100, 36, i * 0.3), 0.5);
  add('w9_meteor', { w: 640, h: 560, ox: 420, oy: 540 }, 4, (g, i) => SP.meteorSide(g, { x: 420, y: 540, s: 1.8, t: i * 0.07, facing: 1, angry: 1, roll: [0, 0.6, 1.2, 1.8][i] }), 0.5);
  add('w9_crab', { w: 800, h: 560, ox: 400, oy: 540 }, 4, (g, i) => SP.crabFront(g, { x: 400, y: 540, s: 2, t: i * 0.08, state: ['hide', 'out', 'out', 'snap'][i] }), 0.5);
  add('w9_ray', { w: 860, h: 560, ox: 540, oy: 280 }, 3, (g, i) => SP.raySide(g, { x: 540, y: 280, s: 1.8, t: [0, 0.3, 0.1][i], facing: 1, dive: i === 2 ? 1 : 0 }), 0.5);
  // props
  add('w9_rocket', { w: 1400, h: 560, ox: 860, oy: 260 }, 2, (g, i) => SP.rocketSide(g, { x: 860, y: 260, s: 2, t: i * 0.05, facing: 1, clear: 1 }), 0.5);
  add('w9_aster', { w: 280, h: 280, ox: 140, oy: 140 }, 1, g => SP.asteroid(g, 140, 140, 120, 0, 3), 0.5);
  add('w9_aster2', { w: 280, h: 280, ox: 140, oy: 140 }, 1, g => SP.asteroid(g, 140, 140, 120, 0, 7), 0.5);
  add('w9_junk', { w: 460, h: 240, ox: 230, oy: 120 }, 1, g => SP.junk(g, 230, 120, 1.6, 0), 0.5);
  add('w9_jet', { w: 160, h: 360, ox: 80, oy: 130 }, 3, (g, i) => SP.jetpack(g, 80, 130, 1, i * 0.05, i ? 1 : 0), 0.5);
  add('w9_fuel', { w: 120, h: 220, ox: 60, oy: 110 }, 5, (g, i) => SP.fuelGauge(g, 60, 116, i / 4, 0.2, 1.1), 0.5);
  add('w9_orb', { w: 260, h: 260, ox: 130, oy: 130 }, 2, (g, i) => SP.fuelOrb(g, 130, 130, i * 0.3, 1.6), 0.5);
  // boss Star Kraken (front view): idle x2, slam, stars, eye open; the same in rage (1 heart left)
  const KC = { w: 1400, h: 1200, ox: 700, oy: 900 }, kr = o => g => SP.krakenFront(g, { x: KC.ox, y: KC.oy, s: 1.15, t: 0, ...o });
  add('w9_kraken', KC, 8, (g, i) => kr([{}, { t: 0.5 }, { pose: 'slam' }, { pose: 'stars' }, { eye: 1, t: 0.15 }, { hp: 1 }, { hp: 1, pose: 'slam' }, { hp: 1, pose: 'stars' }][i])(g), 0.5);
  add('w9_arm', { w: 260, h: 900, ox: 130, oy: 880 }, 1, g => SP.tentacle(g, 130, 20, [0, 0.05, -0.05, 0.04, -0.04, 0.05, -0.05, 0.04, -0.04], 120, 0, 0), 0.5);
  add('w9_neb', { w: 760, h: 420, ox: 380, oy: 210 }, 1, g => SP.nebula(g, 380, 220, 640, 0.4), 0.5);
  add('w9_srock', { w: 220, h: 420, ox: 110, oy: 360 }, 2, (g, i) => SP.starRock(g, 110, 360, 1.4, i * 0.05), 0.5);
}

// ---------- world 10 (Динозаври): prefix w10_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as DN from '/engine/dinolevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 }, GY = 870;
  add('w10_sky', BG, 1, g => DN.dinoSky(g, 0.4), 1);
  add('w10_mid', BG, 1, g => DN.dinoMid(g, 0.4, GY), 1);
  add('w10_lair', BG, 1, g => { DN.dinoMid(g, 1.3, GY); DN.dimBg(g, 'rgba(110,30,20,.22)'); }, 1);
  for (const [k, kind] of [['sandtop', 'sandTop'], ['sand', 'sand'], ['fossil', 'fossil'], ['springtop', 'springTop'], ['spring', 'spring'], ['vent', 'vent'], ['ledge', 'ledge'], ['bone', 'bone']])
    add('w10_' + k, TC, 1, g => DN.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  // geyser at the mouth (y = cell bottom - 40): calm x2, warn x2, blast x2 at full height (the game slides it up and crops it)
  const GC = { w: 900, h: 1700, ox: 450, oy: 1640 }, GMAX = 6.4 * 96;
  add('w10_gey', GC, 6, (g, i) => { g.translate(GC.ox, GC.oy); g.scale(2, 2); DN.geyser(g, 0, 0, [0.2, 0.2, 0.55, 0.55, 0.8, 0.8][i], [0, 0.5, 0.1, 0.35, 0.2, 0.45][i], GMAX); }, 0.5);
  // diplodocus (sheet 0.7 -> cell 1.4): the body walks (4 frames), the neck with the head is separate (7 frames, neck 0..1)
  const DS = 1.4, DB = { w: 1720, h: 760, ox: 1290, oy: 720 }, DNK = { w: 1300, h: 1340, ox: 40, oy: 1300 };
  add('w10_diplo', DB, 4, (g, i) => DN.diploSide(g, { x: DB.ox, y: DB.oy, s: DS, t: i * 0.49, facing: 1, part: 'body' }), 0.5);
  add('w10_neck', DNK, 7, (g, i) => DN.diploSide(g, { x: DNK.ox, y: DNK.oy, s: DS, t: 0, facing: 1, neck: i / 6, part: 'neck' }), 0.5);
  // foes, side views face +x
  add('w10_compy', { w: 600, h: 460, ox: 300, oy: 440 }, 4, (g, i) => DN.compySide(g, { x: 300, y: 440, s: 2, t: [0.05, 0.12, 0.2, 0][i], facing: 1, pose: i === 3 ? 'nip' : 'hop' }), 0.5);
  add('w10_raptor', { w: 1060, h: 720, ox: 640, oy: 700 }, 7, (g, i) => DN.raptorSide(g, { x: 640, y: 700, s: 1.6, t: [0, 0.055, 0.11, 0.165, 0, 0, 0.055][i], facing: 1, pose: i < 4 ? 'run' : i === 4 ? 'leap' : 'egg' }), 0.5);
  add('w10_ptero', { w: 1100, h: 760, ox: 560, oy: 400 }, 4, (g, i) => DN.pteroSide(g, { x: 560, y: 400, s: 2, t: [0, 0.2, 0.4, 0][i], facing: 1, pose: i === 3 ? 'dive' : 'glide' }), 0.5);
  add('w10_egg', { w: 220, h: 220, ox: 110, oy: 200 }, 2, (g, i) => DN.egg(g, 110, 200, 2, i * 0.1, 0), 0.5);
  add('w10_nest', { w: 760, h: 300, ox: 380, oy: 280 }, 2, (g, i) => DN.nest(g, 380, 280, 2, 0, i + 1), 0.5);
  add('w10_heart', { w: 120, h: 120, ox: 60, oy: 60 }, 1, g => DN.heart(g, 60, 60, 2), 0.5);
  // T-Rex (sheet 0.6 -> cell 1.2): walk x4, stomp, roar; the King: walk x2, stomp, roar, dizzy
  const RC = { w: 1600, h: 1000, ox: 880, oy: 970 }, rx = o => g => DN.rexSide(g, { x: RC.ox, y: RC.oy, s: 1.2, facing: 1, ...o });
  add('w10_rex', RC, 6, (g, i) => rx([{ t: 0 }, { t: 0.2 }, { t: 0.4 }, { t: 0.6 }, { pose: 'stomp' }, { pose: 'roar' }][i])(g), 0.5);
  add('w10_king', RC, 5, (g, i) => rx({ king: 1, ...[{ t: 0 }, { t: 0.4 }, { pose: 'stomp' }, { pose: 'roar' }, { pose: 'dizzy', t: 0.3 }][i] })(g), 0.5);
  add('w10_wave', { w: 640, h: 300, ox: 320, oy: 280 }, 2, (g, i) => DN.stompWave(g, 320, 280, 1, i * 0.25, 1.2), 0.5);
  add('w10_rock', { w: 240, h: 240, ox: 120, oy: 120 }, 1, g => DN.rock(g, 120, 120, 2, 0), 0.5);
}

// ---------- world 11 (Піратське море): prefix w11_, streamed per level. Sheets have Sava at 0.5 (props) or 0.62 (foes): cells x2 / x1.6 ----------
import * as PR from '/engine/piratelevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w11_deck', BG, 1, g => { PR.seaSky(g, 0.4); PR.seaFar(g, 0.4, 560); PR.deckMid(g, 0.4, 880); PR.dimBg(g); }, 1);
  add('w11_sea', BG, 1, g => { PR.seaSky(g, 0.4); PR.seaFar(g, 0.4, 600); PR.dimBg(g, 'rgba(40,70,96,.18)'); }, 1);
  add('w11_bsea', BG, 1, g => { PR.seaSky(g, 0.4); PR.seaFar(g, 0.4, 420); }, 1);
  add('w11_isle', BG, 1, g => { PR.seaSky(g, 0.4); PR.seaFar(g, 0.4, 560); PR.islandMid(g, 0.4, 900); }, 1);
  add('w11_hold', BG, 1, g => PR.holdBg(g, 0.4), 1);
  for (const [k, kind] of [['decktop', 'deckTop'], ['planks', 'deck'], ['hull', 'hull'], ['crate', 'crate'], ['rail', 'rail'], ['beam', 'beam'], ['hatch', 'hatch'],
    ['sandtop', 'sandTop'], ['sand', 'sand'], ['rocktop', 'rockTop'], ['rock', 'rock'], ['cave', 'cave']])
    add('w11_' + k, TC, 1, g => PR.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  // foes, side views face +x: 0-3 walk, 4-5 attack
  add('w11_crab', { w: 640, h: 500, ox: 320, oy: 480 }, 6, (g, i) => PR.crabSide(g, { x: 320, y: 480, s: 1, t: (i % 4) * 0.08, facing: 1, attack: i > 3 ? 1 : 0, walk: i > 3 ? 0 : 1 }), 0.5);
  add('w11_fish', { w: 720, h: 760, ox: 300, oy: 740 }, 6, (g, i) => PR.fishSide(g, { x: 300, y: 740, s: 1, t: (i % 4) * 0.1, facing: 1, attack: i > 3 ? 1 : 0 }), 0.5);
  // gull: 0-3 flap with a crab in the feet, 4-5 flap empty (the crab was dropped)
  add('w11_gull', { w: 560, h: 560, ox: 280, oy: 280 }, 6, (g, i) => PR.gullSide(g, { x: 300, y: 300, s: 1.1, t: (i % 4) * 0.2, facing: 1, carry: i < 4 ? 1 : 0, drop: 0 }), 0.5);
  // props
  add('w11_barrel', { w: 200, h: 200, ox: 100, oy: 190 }, 4, (g, i) => PR.barrel(g, { x: 100, y: 190, s: 1.4, spin: i * Math.PI / 8, rolling: 1 }), 0.5);
  add('w11_cannon', { w: 700, h: 620, ox: 240, oy: 600 }, 6, (g, i) => PR.cannonSide(g, { x: 240, y: 600, s: 1.4, ang: 0.15 + i * 0.2, facing: 1 }), 0.5);
  add('w11_flash', { w: 360, h: 300, ox: 100, oy: 170 }, 2, (g, i) => { PR.flash(g, 100, 170, 90); PR.smokePuff(g, 180, 130, 60 + i * 10, i * 0.3); }, 0.5);
  add('w11_ball', { w: 160, h: 160, ox: 80, oy: 80 }, 2, (g, i) => PR.cannonball(g, 80, 80, 40, i), 0.5);
  add('w11_ship', { w: 1000, h: 660, ox: 520, oy: 620 }, 8, (g, i) => PR.shipSide(g, { x: 520, y: 620, s: 0.9, t: 0, ...[{ size: 1 }, { size: 2 }, { size: 3 }, { size: 3, hit: 1 }, { size: 3, hit: 2 }, { size: 1, hit: 1 }, { size: 2, hit: 1 }, { size: 3, hit: 3 }][i] }), 0.5);
  add('w11_raft', { w: 380, h: 340, ox: 190, oy: 300 }, 2, (g, i) => PR.fisherRaft(g, { x: 190, y: 300, s: 1, t: i * 0.4 }, R2), 0.5);
  add('w11_flag', { w: 300, h: 300, ox: 30, oy: 290 }, 3, (g, i) => PR.windFlag(g, 30, 290, 1, [0.2, 0.6, 1][i], 0.2), 0.5);
  add('w11_dig', { w: 520, h: 220, ox: 260, oy: 200 }, 3, (g, i) => { g.translate(260, 200); g.scale(1.6, 1.6); PR.digSpot(g, 0, 0, i, 0.2); }, 0.5);
  add('w11_chest', { w: 460, h: 460, ox: 230, oy: 440 }, 2, (g, i) => PR.chest(g, { x: 230, y: 440, s: 1.3, open: i, t: 0.3 }), 0.5);
  add('w11_ring', { w: 300, h: 80, ox: 150, oy: 60 }, 2, (g, i) => PR.landRing(g, 150, 56, 240, i ? 0.4 : 1.2), 0.5);
  add('w11_bubble', { w: 340, h: 460, ox: 170, oy: 170 }, 3, (g, i) => PR.airBubble(g, 170, 170, 70, i * 0.4), 0.5);
  add('w11_ladder', { w: 180, h: 760, ox: 90, oy: 0 }, 1, g => PR.ropeLadder(g, 90, 0, 760, 0.2, 110), 0.5);
  add('w11_tilt', { w: 240, h: 180, ox: 120, oy: 140 }, 1, g => PR.tiltArrow(g, 120, 140, 1, 80), 0.5);
  add('w11_ink', { w: 760, h: 620, ox: 380, oy: 330 }, 1, g => PR.inkCloud(g, 380, 340, 200, 0.3), 0.5);
  add('w11_tent', { w: 560, h: 520, ox: 380, oy: 510 }, 2, (g, i) => PR.railGrab(g, 380, 250, i * 0.4, 1), 0.5);
  // boss Captain Octopus (front view): idle x2, four sabres, throw, ink, dizzy
  const OC = { w: 1300, h: 1150, ox: 650, oy: 1110 }, oc = o => g => PR.octoFront(g, { x: OC.ox, y: OC.oy, s: 0.95, t: 0, ...o });
  add('w11_octo', OC, 6, (g, i) => oc([{}, { t: 0.5 }, { pose: 'swipe' }, { pose: 'throw' }, { pose: 'ink' }, { pose: 'dizzy', t: 0.2 }][i])(g), 0.5);
}

// ---------- world 14 (Дикий Захід): prefix w14_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as WS from '/engine/westlevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 }, GY = 870;
  add('w14_town', BG, 1, g => { WS.westSky(g, 0.4); WS.townMid(g, 0.4, GY); }, 1);
  add('w14_dunes', BG, 1, g => WS.dunesBg(g, 0.4, GY), 1);
  add('w14_canyon', BG, 1, g => WS.canyonBg(g, 0.4, GY), 1);
  add('w14_rail', BG, 1, g => WS.trainScenery(g, 0, GY), 1);
  for (const [k, kind] of [['sandtop', 'sandTop'], ['sandrock', 'sandRock'], ['plank', 'plank'], ['woodtop', 'woodTop'], ['wood', 'wood'], ['crate', 'crate'], ['barrel', 'barrel'], ['cactus', 'cactus']])
    add('w14_' + k, TC, 1, g => WS.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  for (const [k, kind] of [['cantop', 'canyonTop'], ['canrock', 'canyonRock']]) add('w14_' + k, TC, 1, g => WS.ctile(g, kind, 0, 0, 2, 0.4), 0.25);
  for (const [k, kind] of [['roof', 'roof'], ['wall', 'wall'], ['floor', 'floor'], ['coupler', 'coupler'], ['ladder', 'ladder']]) add('w14_' + k, TC, 1, g => WS.ttile(g, kind, 0, 0, 2, 0.4), 0.25);
  add('w14_chassis', TC, 1, g => { WS.box(g, 0, 0, 192, 192, '#3a3a44', 10); WS.oct(g, 96, 110, 56, '#5a5a66', 8); WS.oct(g, 96, 110, 20, '#c8443a', 6); }, 0.25);
  add('w14_tunnel', TC, 1, g => { WS.box(g, 0, 0, 192, 192, '#6a5048', 10); WS.box(g, 8, 12, 112, 80, '#7a5e54', 6); WS.box(g, 72, 104, 112, 80, '#7a5e54', 6); }, 0.25);
  add('w14_hook', { w: 192, h: 240, ox: 96, oy: 192 }, 1, g => WS.ctile(g, 'hook', 0, 48, 2, 0), 0.5);
  // foes, side views face +x. Bandit: walk x4, shoot, hit. Cactus: walk x2, shoot. Snake: rattle x2, strike. Vulture: glide x2, dive, sit
  const BC = { w: 760, h: 620, ox: 300, oy: 600 };
  add('w14_bandit', BC, 6, (g, i) => WS.banditSide(g, { x: BC.ox, y: BC.oy, s: 1.1, t: [0, 0.087, 0.175, 0.262, 0, 1.1][i], facing: 1, state: i < 4 ? 'walk' : i === 4 ? 'shoot' : 'hit' }), 0.5);
  const DF = { w: 940, h: 620, ox: 380, oy: 600 };
  add('w14_bandf', DF, 2, (g, i) => WS.banditFront(g, { x: DF.ox, y: DF.oy, s: 1.1, t: 0, state: i ? 'shoot' : 'stand' }), 0.5);
  const CC = { w: 640, h: 560, ox: 320, oy: 540 };
  add('w14_cact', CC, 3, (g, i) => WS.cactusSide(g, { x: CC.ox, y: CC.oy, s: 1.24, t: [0, 0.2, 0][i], facing: 1, state: i < 2 ? 'walk' : 'shoot' }), 0.5);
  const SC = { w: 820, h: 420, ox: 380, oy: 400 };
  add('w14_snake', SC, 3, (g, i) => WS.snakeSide(g, { x: SC.ox, y: SC.oy, s: 1.24, t: [0, 0.3, 0][i], facing: 1, state: i < 2 ? 'rattle' : 'strike' }), 0.5);
  const VC = { w: 820, h: 740, ox: 410, oy: 500 };
  add('w14_vulture', VC, 4, (g, i) => WS.vultureSide(g, { x: VC.ox, y: VC.oy, s: 1.2, t: [0, 0.25, 0, 0][i], facing: 1, state: ['glide', 'glide', 'dive', 'sit'][i] }), 0.5);
  // mini-games: bell (quiet, ringing), bottle (whole, broken), chicken cut-out, tap hand, sliding post, pop-gun (ready, fired), cork
  add('w14_bell', { w: 560, h: 340, ox: 280, oy: 40 }, 2, (g, i) => WS.bell(g, 280, 40, i, 0.1, 1.4), 0.5);
  add('w14_bottle', { w: 260, h: 300, ox: 130, oy: 280 }, 2, (g, i) => { g.translate(130, 280); g.scale(1.3, 1.3); WS.bottle(g, 0, 0, '#5aa85a', i, 0); }, 0.5);
  add('w14_chick', { w: 240, h: 440, ox: 110, oy: 420 }, 1, g => { g.translate(110, 420); g.scale(1.9, 1.9); WS.chickenTarget(g, 0, 0, 0); }, 0.5);
  add('w14_tap', { w: 240, h: 300, ox: 120, oy: 150 }, 2, (g, i) => WS.tapIcon(g, 120, 150, i * 0.33, 1.4), 0.5);
  add('w14_post', { w: 640, h: 360, ox: 320, oy: 340 }, 1, g => { g.translate(320, 340); g.scale(1.8, 1.8); WS.slidePost(g, 0, 0, 0); }, 0.5);
  add('w14_gun', { w: 520, h: 180, ox: 60, oy: 100 }, 2, (g, i) => WS.popGun(g, 60, 100, 0, i, 1.1), 0.5);
  add('w14_cork', { w: 100, h: 100, ox: 50, oy: 50 }, 1, g => WS.cork(g, 50, 50, 1.4), 0.5);
  // tumbleweed ball (Sava rides inside; the game turns the sprite) and a wind panel (2 frames)
  add('w14_ball', { w: 600, h: 600, ox: 300, oy: 300 }, 1, g => WS.tumbleBall(g, 300, 560, 260, 0.4, null, 0), 0.5);
  add('w14_wind', { w: 480, h: 700, ox: 0, oy: 0 }, 2, (g, i) => WS.windGust(g, 0, 0, 480, 700, -1, i * 0.12), 0.5);
  // handcar of level 67: lever down-left, level, down-right; rail tile with a free row above for the rail itself
  add('w14_handcar', { w: 520, h: 340, ox: 260, oy: 320 }, 3, (g, i) => WS.handcar(g, 260, 320, i - 1, 1), 0.5);
  add('w14_railtop', { w: 192, h: 192, ox: 0, oy: 0 }, 1, g => WS.tile(g, 'railTop', 0, 28, 2, 0.4), 0.25);
  // boss Black Hat (side, faces +x): stand, throw, dizzy; the steam engine (2 frames of wheels and smoke); barrel and coal
  const KC = { w: 900, h: 920, ox: 420, oy: 860 };
  add('w14_boss', KC, 3, (g, i) => WS.bossSide(g, { x: KC.ox, y: KC.oy, s: 1.1, t: [0, 0, 0.3][i], facing: 1, state: ['stand', 'throw', 'dizzy'][i] }), 0.5);
  const LC = { w: 1900, h: 1420, ox: 950, oy: 1360 };
  add('w14_loco', LC, 2, (g, i) => WS.locomotive(g, LC.ox, LC.oy, i * 0.13, 1.9), 0.5);
  add('w14_keg', { w: 200, h: 200, ox: 100, oy: 100 }, 1, g => WS.tile(g, 'barrel', 14, 14, 1.8, 0), 0.5);
  add('w14_coal', { w: 120, h: 120, ox: 60, oy: 60 }, 1, g => WS.coal(g, 60, 60, 1.6), 0.5);
}

// ---------- world 12 (Іграшкова кімната): prefix w12_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as TY from '/engine/toylevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w12_room', BG, 1, g => TY.roomBg(g, 0.4, 900), 1);
  add('w12_lair', BG, 1, g => { TY.roomBg(g, 1.1, 900); TY.dimBg(g, 'rgba(60,30,70,.3)'); }, 1);
  for (const [k, kind] of [['floor', 'floor'], ['floord', 'floorD'], ['book', 'book'], ['bookb', 'bookB'], ['bookg', 'bookG'], ['block', 'block'], ['box', 'box'],
    ['brickr', 'brick_red'], ['brickb', 'brick_blue'], ['bricky', 'brick_yellow'], ['brickg', 'brick_green']])
    add('w12_' + k, TC, 1, g => TY.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  // big book over a pit: closed, opening x3, open (cell origin = spine bottom)
  add('w12_bigbook', { w: 1080, h: 1060, ox: 540, oy: 1000 }, 5, (g, i) => TY.bigBook(g, 540, 1000, i / 4, 'blue', 2, 0.4), 0.5);
  add('w12_bag', { w: 300, h: 340, ox: 150, oy: 320 }, 2, (g, i) => TY.brickBag(g, 150, 320, 3, 1.6, i * 0.3), 0.5);
  // RC car (side, faces +x): idle, drive x3; remote on a stand; floor button up/down; gate shut..open
  add('w12_car', { w: 1000, h: 520, ox: 520, oy: 500 }, 4, (g, i) => TY.carSide(g, { x: 520, y: 500, s: 2, t: i * 0.06, facing: 1, drive: i ? 1 : 0 }), 0.5);
  add('w12_remote', { w: 300, h: 320, ox: 150, oy: 300 }, 2, (g, i) => { TY.box(g, 120, 160, 60, 140, TY.C.woodD, 6); TY.remote(g, 150, 150, 1.5, i ? 0.3 : 0.05); }, 0.5);
  add('w12_button', { w: 280, h: 100, ox: 140, oy: 90 }, 2, (g, i) => TY.floorButton(g, 140, 90, i, 2), 0.5);
  add('w12_gate', { w: 440, h: 660, ox: 50, oy: 640 }, 4, (g, i) => TY.toyGate(g, 50, 640, i / 3, 2), 0.5);
  // pogo spring under the hero: squashed, mid, stretched
  add('w12_pogo', { w: 220, h: 300, ox: 110, oy: 290 }, 3, (g, i) => TY.pogo(g, 110, 290, i / 2, 1.8), 0.5);
  // foes, side views face +x
  add('w12_soldier', { w: 760, h: 820, ox: 380, oy: 800 }, 6, (g, i) => TY.soldierSide(g, { x: 380, y: 800, s: 1.5, t: (i % 4) * 0.2, facing: 1, walk: i < 4 ? 1 : 0, attack: i < 4 ? 0 : i - 3 }), 0.5);
  add('w12_ball', { w: 680, h: 460, ox: 340, oy: 440 }, 3, (g, i) => TY.ballFoe(g, { x: 340, y: 440, s: 2, t: i * 0.2, side: 1, facing: 1, squash: i === 2 ? 1 : 0 }), 0.5);
  add('w12_jack', { w: 700, h: 1100, ox: 350, oy: 1080 }, 4, (g, i) => TY.jackBox(g, { x: 350, y: 1080, s: 1.8, t: [0, 0.05, 0, 0.3][i], side: 1, facing: 1, open: i > 1 ? 1 : 0 }), 0.5);
  add('w12_top', { w: 800, h: 640, ox: 400, oy: 620 }, 5, (g, i) => TY.topFoe(g, { x: i === 4 ? 300 : 400, y: 620, s: 2, t: i * 0.05, side: 1, facing: 1, fallen: i === 4 ? 1 : 0 }), 0.5);
  // boss Plush Bear (front): idle x2, throw, ripped; for hp 3, 2, 1
  const BC = { w: 1100, h: 1300, ox: 550, oy: 1260 }, bear = o => g => TY.bearFront(g, { x: BC.ox, y: BC.oy, s: 1.1, t: 0, ...o });
  add('w12_bear', BC, 12, (g, i) => bear({ hp: 3 - Math.floor(i / 4), ...[{}, { t: 0.8 }, { pose: 'throw' }, { pose: 'ripped', t: 0.3 }][i % 4] })(g), 0.5);
  add('w12_pillow', { w: 380, h: 300, ox: 190, oy: 150 }, 1, g => TY.pillow(g, 190, 150, 1, 0), 0.5);
  add('w12_fluff', { w: 560, h: 320, ox: 280, oy: 300 }, 2, (g, i) => TY.fluff(g, 280, 300, 1.8, i * 0.5), 0.5);
}

// ---------- world 13 (Цукеркова країна): prefix w13_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as CA from '/engine/candylevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w13_land', BG, 1, g => { CA.candySky(g, 0.4); CA.candyMid(g, 0.4, 900); }, 1);
  add('w13_castle', BG, 1, g => CA.castleBg(g, 0.4), 1);
  for (const [k, kind] of [['caketop', 'cakeTop'], ['cake', 'cake'], ['chocotop', 'chocoTop'], ['choco', 'choco'], ['wafer', 'wafer'], ['caramel', 'caramel']])
    add('w13_' + k, TC, 1, g => CA.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  for (const kind of ['ginger', 'gingerTop']) add('w13_' + kind.toLowerCase(), TC, 1, g => CA.castleTile(g, kind, 0, 0, 2), 0.25);
  add('w13_icing', TC, 1, g => { CA.tile(g, 'wafer', 0, 0, 2, 0.4); CA.castleTile(g, 'icing', 0, 0, 2); }, 0.25);
  add('w13_jelly', TC, 2, (g, i) => CA.tile(g, 'jelly', 0, 0, 2, 0.4, { squash: i }), 0.25);
  add('w13_frozen', TC, 4, (g, i) => CA.tile(g, 'frozen', 0, 0, 2, 0.4, { melt: [0, 0.35, 0.65, 0.9][i] }), 0.25);
  add('w13_river', TC, 4, (g, i) => { g.scale(2, 2); CA.chocoRiver(g, 0, 96, 14, i * 0.52, 96); }, 0.25);
  // foes, side views face +x
  add('w13_bear', { w: 560, h: 560, ox: 280, oy: 540 }, 5, (g, i) => CA.bearSide(g, { x: 280, y: 540, s: 1.6, t: [0, 0.2, 0.4, 0.6, 0][i], facing: 1, angry: 1, squash: i === 4 ? 1 : 0 }), 0.5);
  add('w13_snake', { w: 900, h: 700, ox: 420, oy: 680 }, 5, (g, i) => CA.snakeSide(g, { x: 420, y: 680, s: 1.6, t: [0, 0.25, 0.5, 0, 0.2][i], facing: 1, rear: i >= 3 ? 1 : 0, angry: i === 4 ? 1 : 0 }), 0.5);
  add('w13_cup', { w: 560, h: 900, ox: 280, oy: 880 }, 3, (g, i) => CA.cupSide(g, { x: 280, y: 880, s: 1.6, t: 0.4, facing: 1, angry: 1, squash: i === 1 ? 1 : 0, jump: i === 2 ? 1 : 0 }), 0.5);
  add('w13_splat', { w: 420, h: 160, ox: 210, oy: 130 }, 1, g => CA.creamSplat(g, 210, 130, 1.6), 0.5);
  // ice cream: the cone pickup, the thrown scoop, the HUD cone with 0..3 scoops
  add('w13_cone', { w: 240, h: 320, ox: 120, oy: 300 }, 2, (g, i) => CA.coneItem(g, 120, 300, 2, i * 0.5), 0.5);
  add('w13_scoop', { w: 200, h: 120, ox: 140, oy: 60 }, 2, (g, i) => CA.scoopShot(g, 140, 60, 1.4, i * 0.13), 0.5);
  add('w13_cones', { w: 200, h: 340, ox: 100, oy: 170 }, 4, (g, i) => { g.save(); if (!i) g.globalAlpha = 0.35; CA.coneItem(g, 100, 330, 1.5, 0); g.restore(); for (let k = 1; k < i; k++) CA.bev(g, 56, 150 - k * 62, 88, 70, 22, CA.IC.scoop, 6); }, 0.5);
  // boss Cake Fortress (sheet 0.8 -> cell 1.6), candles are separate sprites: idle, mouth open, hurt
  const KC = { w: 1500, h: 1140, ox: 750, oy: 1100 }, ck = o => g => CA.cakeFront(g, { x: KC.ox, y: KC.oy, s: 1.6, t: 0, noCandles: 1, ...o });
  add('w13_fort', KC, 3, (g, i) => ck([{}, { open: 1 }, { hurt: 1, angry: 0 }][i])(g), 0.5);
  add('w13_candle', { w: 120, h: 420, ox: 60, oy: 380 }, 5, (g, i) => { g.translate(60, 380); g.scale(1.6, 1.6); CA.candle(g, 0, 0, 90, [0, 0.13, 0.1, 0.2, 0.9][i], i >= 3, i === 2, 0); }, 0.5);
  add('w13_fire', { w: 200, h: 200, ox: 100, oy: 100 }, 2, (g, i) => CA.fireball(g, 100, 100, 44, i * 0.07), 0.5);
  add('w13_wave', { w: 460, h: 320, ox: 160, oy: 300 }, 1, g => { g.translate(160, 300); g.scale(1.6, 1.6); CA.creamWave(g, 0, 0, 120, -1); }, 0.5);
  add('w13_cherry', { w: 200, h: 260, ox: 100, oy: 160 }, 2, (g, i) => CA.cherryBomb(g, 100, 160, 1.8, i * 0.25), 0.5);
// ---------- world 16 (Арктика): prefix w16_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as AR from '/engine/arcticlevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  // draw a sheet-scale prop into a cell: origin at (ox, oy), everything x2
  const x2 = (ox, oy, fn) => g => { g.save(); g.translate(ox, oy); g.scale(2, 2); fn(g); g.restore(); };
  add('w16_bg', BG, 1, g => { AR.arcticSky(g, 0.4); AR.arcticMid(g, 0.4, 900); }, 1);
  add('w16_lair', BG, 1, g => { AR.arcticSky(g, 1.2); AR.arcticMid(g, 1.2, 900); AR.dimBg(g, 'rgba(30,20,70,.3)'); }, 1);
  for (const [k, kind] of [['snowtop', 'snowTop'], ['snow', 'snow'], ['icetop', 'iceTop'], ['ice', 'ice'], ['bergtop', 'bergTop'], ['berg', 'berg'],
    ['shelf', 'shelf'], ['plate', 'plate'], ['platep', 'platePressed']])
    add('w16_' + k, TC, 1, g => AR.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  // snowball (radius 100 on the sheet scale): 4 spin frames; the game scales it by size
  add('w16_ball', { w: 440, h: 440, ox: 220, oy: 430 }, 4, (g, i) => x2(220, 430, g => AR.snowball(g, 0, 0, 100, i * Math.PI / 4))(g), 0.5);
  add('w16_shot', { w: 120, h: 80, ox: 60, oy: 40 }, 1, x2(60, 40, g => AR.shot(g, 0, 0, 1)), 0.5);
  // ice gate 3 rows high (288 on the sheet): shut .. open
  add('w16_gate', { w: 340, h: 680, ox: 60, oy: 650 }, 4, (g, i) => x2(60, 650, g => AR.gate(g, 0, 0, 288, i / 3))(g), 0.5);
  // icicle: hang, fall (cell origin = its root at the ceiling); bridge 3 tiles long
  add('w16_icicle', { w: 340, h: 660, ox: 170, oy: 20 }, 2, (g, i) => x2(170, 20, g => AR.icicle(g, 0, 0, 260, i ? 'fall' : 'hang'))(g), 0.5);
  add('w16_bridge', { w: 640, h: 100, ox: 10, oy: 20 }, 1, x2(10, 20, g => AR.icicle(g, 0, 0, 300, 'bridge')), 0.5);
  // seesaw 4 tiles wide: flat, left end down (ball on it), right end down
  add('w16_seesaw', { w: 860, h: 400, ox: 430, oy: 380 }, 3, (g, i) => x2(430, 380, g => AR.seesaw(g, 0, 0, 384, [0, -1, 1][i]))(g), 0.5);
  add('w16_snowman', { w: 600, h: 720, ox: 300, oy: 700 }, 3, (g, i) => x2(300, 700, g => AR.snowman(g, 0, 0, 0.85, { awake: i ? 1 : 0, t: 0.4, wave: i === 2 ? 1 : 0 }))(g), 0.5);
  add('w16_chick', { w: 440, h: 480, ox: 220, oy: 460 }, 3, (g, i) => x2(220, 460, g => AR.chick(g, 0, 0, 1, [{ inIce: true }, { inIce: true, broken: true }, { t: 0.1 }][i]))(g), 0.5);
  add('w16_floe', { w: 440, h: 120, ox: 220, oy: 20 }, 2, (g, i) => x2(220, 20, g => AR.floe(g, -95, 0, 190, 0, i * 0.5))(g), 0.5);
  // foes, side views face +x
  add('w16_seal', { w: 720, h: 480, ox: 340, oy: 460 }, 4, (g, i) => AR.sealSide(g, { x: 340, y: 460, s: 1.4, t: (i % 2) * 0.5, facing: 1, pose: i < 2 ? 'idle' : 'slide' }), 0.5);
  add('w16_fox', { w: 660, h: 460, ox: 310, oy: 440 }, 6, (g, i) => AR.foxSide(g, { x: 310, y: 440, s: 1.5, t: i < 4 ? i * 0.06 : (i - 4) * 0.15, facing: 1, pose: i < 4 ? 'run' : 'sneak' }), 0.5);
  add('w16_owl', { w: 720, h: 720, ox: 380, oy: 440 }, 4, (g, i) => AR.owlSide(g, { x: 340, y: 360, s: 1.3, t: i * 0.1, facing: 1, pose: i < 3 ? 'fly' : 'dive' }), 0.5);
  // boss Walrus Giant (front): idle x2, slam, dizzy, dive
  const WC = { w: 1000, h: 900, ox: 500, oy: 860 };
  add('w16_walrus', WC, 5, (g, i) => AR.walrusFront(g, { x: WC.ox, y: WC.oy, s: 1.2, t: [0, 0.8, 0, 0.4, 0][i], pose: ['idle', 'idle', 'slam', 'dizzy', 'dive'][i] }), 0.5);
  // shard that pops up in the slam wave
  add('w16_spike', { w: 160, h: 200, ox: 80, oy: 190 }, 1, x2(80, 95, g => { T.poly(g, [[-30, 0], [-8, -80], [12, -56], [30, 0]]); T.ink(g, '#cfeefa', 5); T.poly(g, [[-8, -80], [12, -56], [4, 0], [-10, 0]]); T.ink(g, '#8ccbe6', 0); }), 0.5);
}

// ---------- world 15 (Зачарований ліс): prefix w15_, streamed per level. Sheets have Sava at 0.62, so cells are x1.6 ----------
import * as FR from '/engine/forestlevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 }, GY = 900;
  // two parallax layers: far (sky, wizard tower, spruces, fog) and mid (oaks with eyes, glowing mushrooms, ferns; transparent, with the dim veil)
  add('w15_far', BG, 1, g => { FR.forestSky(g, 0.4); FR.forestFar(g, 0.4, 700); }, 1);
  add('w15_mid', BG, 1, g => FR.forestMid(g, 0.4, GY), 1);
  for (const [k, kind] of [['mosstop', 'mossTop'], ['soil', 'soil'], ['root', 'root'], ['crack', 'crack'], ['rune', 'runeStone'], ['stonetop', 'stoneTop'], ['mushcap', 'mushCap'], ['branch', 'leafBranch']])
    add('w15_' + k, TC, 1, g => FR.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  // walking tree (side, faces +x): 4 step frames; the crown is the platform
  const WC = { w: 560, h: 520, ox: 280, oy: 500 };
  add('w15_tree', WC, 4, (g, i) => FR.walkTreeSide(g, { x: WC.ox, y: WC.oy, s: 0.9, t: i * 0.21, facing: 1 }), 0.5);
  // foes, side views face +x. Stump: walk x2, charge x2. Mushroom: idle x2, puff. Firefly: fly x2, dive. Vine: hidden, up x2, lash
  const SC = { w: 560, h: 560, ox: 260, oy: 530 };
  add('w15_stump', SC, 4, (g, i) => FR.stumpSide(g, { x: SC.ox, y: SC.oy, s: 1.28, t: [0, 0.26, 0, 0.13][i], facing: 1, charge: i > 1 ? 1 : 0 }), 0.5);
  const MC = { w: 720, h: 560, ox: 280, oy: 530 };
  add('w15_shroom', MC, 3, (g, i) => FR.shroomSide(g, { x: MC.ox, y: MC.oy, s: 1.44, t: [0, 0.5, 0][i], facing: 1, puff: i === 2 ? 1 : 0 }), 0.5);
  add('w15_spore', { w: 200, h: 200, ox: 100, oy: 100 }, 2, (g, i) => FR.sporeCloud(g, 100, 100, 60, i * 0.8), 0.5);
  const FC = { w: 680, h: 500, ox: 390, oy: 250 };
  add('w15_fly', FC, 3, (g, i) => FR.fireflySide(g, { x: FC.ox, y: FC.oy, s: 1.44, t: [0, 0.04, 0][i], facing: 1, dive: i === 2 ? 1 : 0 }), 0.5);
  const VC = { w: 760, h: 720, ox: 220, oy: 700 };
  add('w15_vine', VC, 4, (g, i) => FR.vineSide(g, { x: VC.ox, y: VC.oy, s: 1.44, t: [0, 0, 0.8, 0][i], facing: 1, up: i ? 1 : 0, lash: i === 3 ? 1 : 0 }), 0.5);
  // potions (grow, shrink: 2 glow frames each), swap stone (dim, lit), tap ring, a firefly speck for the backdrop motion
  add('w15_pgrow', { w: 300, h: 320, ox: 150, oy: 300 }, 2, (g, i) => FR.potion(g, 150, 300, 'grow', 1.3, i * 0.4), 0.5);
  add('w15_pshrink', { w: 300, h: 320, ox: 150, oy: 300 }, 2, (g, i) => FR.potion(g, 150, 300, 'shrink', 1.3, i * 0.4), 0.5);
  add('w15_stone', { w: 420, h: 460, ox: 210, oy: 400 }, 2, (g, i) => FR.swapStone(g, 210, 400, 1.6, 0.4, i), 0.5);
  add('w15_ring', { w: 300, h: 300, ox: 150, oy: 150 }, 3, (g, i) => FR.tapRing(g, 150, 150, 90, i * 0.25), 0.5);
  add('w15_speck', { w: 64, h: 64, ox: 32, oy: 32 }, 1, g => { FR.glow(g, 32, 32, 30, FR.C.flyG, 0.7); g.fillStyle = '#fffbd0'; g.fillRect(28, 28, 8, 8); }, 0.5);
  add('w15_leaf', { w: 48, h: 32, ox: 24, oy: 16 }, 2, (g, i) => { g.translate(24, 16); g.scale(1.6, 1.6); FR.box(g, -10, -5, 20, 10, i ? '#d8a040' : '#9ab85a', 3); }, 0.5);
  // boss Dragon-Wizard (front): idle x2, cast x3 (orb colour per kind), angry idle, angry cast, teleport (fading); rune circle x2; orbs
  const DC = { w: 1100, h: 1140, ox: 550, oy: 1110 }, dw = o => g => FR.wizardFront(g, { x: DC.ox, y: DC.oy, s: 1.3, t: 0, ...o });
  add('w15_wiz', DC, 8, (g, i) => dw([{}, { t: 0.5 }, { phase: 'cast', orb: FR.ORB.bounce }, { phase: 'cast', orb: FR.ORB.shrink }, { phase: 'cast', orb: FR.ORB.freeze }, { angry: 1 }, { phase: 'cast', angry: 1, orb: FR.ORB.shrink }, { phase: 'teleport' }][i])(g), 0.5);
  add('w15_circle', { w: 800, h: 760, ox: 400, oy: 400 }, 2, (g, i) => FR.runeCircle(g, 400, 400, 480, i * 0.26), 0.5);
  for (const k of ['bounce', 'shrink', 'freeze']) add('w15_orb' + k[0], { w: 280, h: 200, ox: 180, oy: 100 }, 2, (g, i) => FR.magicOrb(g, 180, 100, 46, k, i * 0.25), 0.5);
}

// ---------- world 17 (Країна снів): prefix w17_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as DR from '/engine/dreamlevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  add('w17_dream', BG, 1, g => { DR.dreamSky(g, 0.4); DR.dreamMid(g, 0.4, 900); }, 1);
  add('w17_fall', BG, 1, g => { DR.dreamSky(g, 0.4); DR.dreamFar(g, 0.4, 1300); DR.dimBg(g); }, 1);
  add('w17_room', BG, 1, g => DR.bedroomBg(g, 0.4, 0, 1060), 1);
  for (const [k, kind] of [['cloudtop', 'cloudTop'], ['cloud', 'cloud'], ['quilttop', 'quiltTop'], ['quilt', 'quilt'], ['ledge', 'ledge'], ['star', 'starBlock']])
    add('w17_' + k, TC, 1, g => DR.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  for (const [k, kind] of [['floortop', 'floorTop'], ['floor', 'floor'], ['drawer', 'drawer'], ['shelf', 'shelf']])
    add('w17_' + k, TC, 1, g => DR.roomTile(g, kind, 0, 0, 2, 0.4), 0.25);
  // sleep / wake platforms, one tile wide: solid, then the see-through ghost in two blinks
  add('w17_dplat', TC, 3, (g, i) => { g.scale(2, 2); DR.dreamPlat(g, 2, 4, 92, i === 0, [0, 0, 0.4][i]); }, 0.25);
  add('w17_rplat', TC, 3, (g, i) => { g.scale(2, 2); DR.realPlat(g, 2, 4, 92, i === 0, [0, 0, 0.4][i]); }, 0.25);
  add('w17_moonbtn', { w: 360, h: 360, ox: 180, oy: 180 }, 4, (g, i) => DR.moonButton(g, 180, 190, i < 2 ? 'sleep' : 'awake', 1.6, (i % 2) * 0.3), 0.5);
  add('w17_turn', { w: 420, h: 360, ox: 210, oy: 190 }, 2, (g, i) => DR.turnWarn(g, 210, 190, 1, i ? 0.16 : 0, 1.4), 0.5);
  add('w17_fence', { w: 400, h: 280, ox: 200, oy: 270 }, 1, g => DR.fence(g, 200, 270, 2), 0.5);
  add('w17_bed', { w: 760, h: 520, ox: 380, oy: 500 }, 1, g => DR.landingBed(g, 80, 500, 600), 0.5);
  // friends and foes, side views face +x
  add('w17_sheep', { w: 640, h: 460, ox: 280, oy: 440 }, 5, (g, i) => DR.sheepSide(g, { x: 280, y: 440, s: 2, t: [0, 0.1, 0.2, 0.3, 0][i], facing: 1, hop: i === 4 ? 1 : 0 }), 0.5);
  add('w17_walker', { w: 760, h: 560, ox: 400, oy: 540 }, 6, (g, i) => DR.walkerSide(g, { x: 400, y: 540, s: 2, t: [0, 0.1, 0.2, 0.3, 0, 0.1][i], facing: 1, awake: i > 3 ? 1 : 0 }), 0.5);
  add('w17_alarm', { w: 720, h: 640, ox: 310, oy: 620 }, 4, (g, i) => DR.alarmSide(g, { x: 310, y: 620, s: 1.6, t: [0, 0.2, 0, 0.06][i], facing: 1, ring: i > 1 ? 1 : 0 }), 0.5);
  add('w17_wave', { w: 420, h: 420, ox: 60, oy: 210 }, 2, (g, i) => DR.soundWave(g, 60, 210, 1, i * 0.2, 1.6), 0.5);
  add('w17_bat', { w: 680, h: 600, ox: 340, oy: 260 }, 3, (g, i) => DR.batSide(g, { x: 340, y: 260, s: 2, t: [0, 0.12, 0][i], facing: 1, dive: i === 2 ? 1 : 0 }), 0.5);
  add('w17_blot', { w: 680, h: 680, ox: 360, oy: 660 }, 3, (g, i) => DR.blotSide(g, { x: 360, y: 660, s: 2, t: [0, 0.2, 0][i], facing: 1, jump: i === 2 ? 1 : 0 }), 0.5);
  add('w17_thunder', { w: 760, h: 700, ox: 380, oy: 260 }, 2, (g, i) => DR.thunderCloud(g, 380, 260, 1.8, i * 0.2, i), 0.5);
  add('w17_pillow', { w: 560, h: 460, ox: 280, oy: 320 }, 2, (g, i) => DR.pillow(g, 280, 320, 2, 0, i), 0.5);
  add('w17_feather', { w: 200, h: 200, ox: 100, oy: 100 }, 1, g => DR.feather(g, 100, 100, 2, 0.4), 0.5);
  add('w17_dstar', { w: 180, h: 180, ox: 90, oy: 90 }, 2, (g, i) => DR.dreamStar(g, 90, 90, i * 0.3, 1.6), 0.5);
  // boss (sheet 0.6 -> cell 1.2): idle x2, throw, sneeze, sneeze facing left (the word stays readable); wardrobe peek x2
  const NC = { w: 1240, h: 1120, ox: 600, oy: 1080 }, nm = o => g => DR.nightmareSide(g, { x: NC.ox, y: NC.oy, s: 1.2, facing: 1, t: 0, ...o });
  add('w17_boss', NC, 5, (g, i) => nm([{}, { t: 0.6 }, { mode: 'throw' }, { mode: 'sneeze', t: 0.2 }, { mode: 'sneeze', t: 0.2, facing: -1 }][i])(g), 0.5);
  add('w17_peek', { w: 620, h: 1000, ox: 310, oy: 980 }, 2, (g, i) => DR.nightmarePeek(g, 310, 980, 1.6, i * 0.4), 0.5);
}

// ---------- world 18 (Римляни): prefix w18_, streamed per level. Sheets have Sava at 0.5 (tile 96 = one row), so cells are x2 ----------
import * as RM from '/engine/romelevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 }, GY = 870;
  const sc2 = (ox, oy, fn) => (g, i) => { g.save(); g.translate(ox, oy); g.scale(2, 2); fn(g, i); g.restore(); };
  add('w18_sky', BG, 1, g => RM.romeSky(g, 0.4), 1);
  add('w18_mid', BG, 1, g => RM.romeMid(g, 0.4, GY), 1);
  add('w18_circus', BG, 1, g => RM.circusBg(g, 0.4, GY - 60), 1);
  add('w18_arena', BG, 1, g => RM.arenaBg(g, 0.4, GY + 60), 1);
  for (const [k, kind] of [['stonetop', 'stoneTop'], ['stone', 'stone'], ['brick', 'brick'], ['road', 'road'], ['rooftop', 'roofTop'],
    ['marble', 'marble'], ['capital', 'capital'], ['chantop', 'channelTop'], ['chandry', 'channelDry'], ['arch', 'arch']])
    add('w18_' + k, TC, 1, g => RM.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  for (const [k, kind] of [['tufa', 'tufa'], ['grate', 'grate']])
    add('w18_' + k, TC, 1, g => { g.scale(2, 2); RM.tunnelTile(g, kind, 0, 0, 0.4); }, 0.25);
  for (const [k, kind] of [['asandtop', 'sandTop'], ['asand', 'sand'], ['hatch', 'hatch'], ['hatchopen', 'hatchOpen']])
    add('w18_' + k, TC, 1, g => { g.scale(2, 2); RM.arenaTile(g, kind, 0, 0, 0.4); }, 0.25);
  add('w18_track', TC, 1, g => { g.scale(2, 2); RM.trackTile(g, 'sand', 0, 0, 0.4); }, 0.25);
  add('w18_finish', TC, 1, g => { g.scale(2, 2); RM.trackTile(g, 'finish', 0, 0, 0.4); }, 0.25);
  // aqueduct: the gate (closed, half, open), falling water (5 rows tall, 2 frames), the mill wheel (no post, the game turns it), the lift
  add('w18_sluice', { w: 300, h: 600, ox: 40, oy: 570 }, 3, sc2(40, 570, (g, i) => RM.sluice(g, 0, 0, [0, 0.5, 1][i], 0.2)), 0.5);
  add('w18_pour', { w: 220, h: 1000, ox: 110, oy: 0 }, 2, sc2(110, 0, (g, i) => RM.pour(g, -28, 0, 480, 0.2 + i * 0.12)), 0.5);
  add('w18_wheel', { w: 600, h: 600, ox: 300, oy: 300 }, 1, sc2(300, 300, g => RM.millWheel(g, 0, 0, 120, 0, 1, false)), 0.5);
  add('w18_lift', { w: 400, h: 90, ox: 200, oy: 4 }, 1, sc2(8, 4, g => RM.liftPlat(g, 0, 0, 0, 192)), 0.5);
  // testudo: legionary side, walk x4 with the shield forward then x4 with the shield up; the hero's own shield (forward, up); arrow; ram
  add('w18_legion', { w: 400, h: 920, ox: 180, oy: 900 }, 8, (g, i) => RM.legionary(g, { x: 180, y: 900, s: 2, t: (i % 4) * 0.028, walk: 1, shield: i < 4 ? 'front' : 'up' }), 0.5);
  add('w18_shield', { w: 400, h: 400, ox: 200, oy: 200 }, 2, sc2(200, 200, (g, i) => RM.scutum(g, 0, 0, 0.84, i ? Math.PI / 2 : 0, 1)), 0.5);
  add('w18_arrow', { w: 260, h: 60, ox: 130, oy: 30 }, 1, sc2(130, 30, g => RM.arrow(g, 0, 0, 0, 0.9)), 0.5);
  add('w18_ram', { w: 860, h: 640, ox: 430, oy: 620 }, 2, (g, i) => RM.ram(g, { x: 430, y: 620, s: 2 * 0.8, t: i * 0.15, facing: -1 }), 0.5);
  // chariot race: the hero's chariot with no driver, and the two rivals (blue, green) with a legionary driving; 4 gallop frames each
  const CH = { w: 1160, h: 720, ox: 200, oy: 690 };
  add('w18_chariot', CH, 4, (g, i) => RM.chariot(g, { x: CH.ox, y: CH.oy, s: 2, t: i * 0.13 }), 0.5);
  const rival = team => (g, i) => RM.chariot(g, { x: CH.ox, y: CH.oy, s: 2, t: i * 0.13, team: RM.TEAMS[team], coat: 'bay', coat2: 'white', driver: (c, x, y) => RM.legionary(c, { x, y, s: 0.7, shield: 'none', team: RM.TEAMS[team] }) });
  add('w18_rivalb', CH, 4, rival('blue'), 0.5); add('w18_rivalg', CH, 4, rival('green'), 0.5);
  add('w18_cones', { w: 400, h: 440, ox: 200, oy: 420 }, 1, sc2(200, 420, g => RM.turnPost(g, 0, 0, 1)), 0.5);
  add('w18_laurel', { w: 260, h: 260, ox: 130, oy: 130 }, 1, sc2(130, 120, g => RM.laurel(g, 0, 0, 1)), 0.5);
  // roofs and tunnels: amphora (whole, breaking, broken with the coin)
  add('w18_amphora', { w: 260, h: 420, ox: 130, oy: 400 }, 3, sc2(130, 400, (g, i) => RM.amphora(g, 0, 0, 1, [0, 0.5, 1][i])), 0.5);
  // foes: goose walk x4, honk x2, run x2 (sheet 0.8 -> 1.6); dummy idle, wind-up, strike; catapult loaded, half, thrown; melon, splat; lion idle, spit x2
  add('w18_goose', { w: 520, h: 420, ox: 220, oy: 400 }, 8, (g, i) => RM.gooseSide(g, { x: 220, y: 400, s: 1.6, t: [0, 0.03, 0.06, 0.09, 0, 0.12, 0, 0.03][i], mode: i < 4 ? 'walk' : i < 6 ? 'honk' : 'run' }), 0.5);
  add('w18_dummy', { w: 420, h: 760, ox: 200, oy: 740 }, 3, (g, i) => RM.dummySide(g, { x: 200, y: 740, s: 2, t: 0, hop: 0, swing: [0.3, 0, 1][i] }), 0.5);
  add('w18_catapult', { w: 640, h: 560, ox: 320, oy: 540 }, 3, (g, i) => RM.catapultSide(g, { x: 320, y: 540, s: 2, t: 0, arm: [0, 0.5, 1][i] }), 0.5);
  add('w18_melon', { w: 160, h: 160, ox: 80, oy: 80 }, 1, sc2(80, 80, g => RM.melon(g, 0, 0, 1)), 0.5);
  add('w18_splat', { w: 320, h: 120, ox: 160, oy: 100 }, 1, sc2(160, 100, g => RM.melon(g, 0, 0, 1, 1)), 0.5);
  add('w18_lion', { w: 1060, h: 580, ox: 280, oy: 560 }, 3, (g, i) => RM.lionSide(g, { x: 280, y: 560, s: 2, t: i * 0.05, mode: i ? 'spit' : 'idle' }), 0.5);
  // boss: front view; idle x2, throw, stomp, stuck (sunk to the waist); the disc, the sand wave
  const BC = { w: 1200, h: 1840, ox: 600, oy: 1800 }, bz = o => g => RM.colossusFront(g, { x: BC.ox, y: BC.oy, s: 2, ...o });
  add('w18_boss', BC, 5, (g, i) => bz([{ t: 0 }, { t: 0.8 }, { pose: 'throw', t: 0 }, { pose: 'stomp' }, { pose: 'stuck', t: 0.2 }][i])(g), 0.5);
  add('w18_disc', { w: 220, h: 220, ox: 110, oy: 110 }, 1, sc2(110, 154, g => RM.disc(g, 0, 0, 44, 0)), 0.5);
  // one sand wave (the right half of the stomp ring)
  add('w18_wave', { w: 120, h: 130, ox: 60, oy: 120 }, 1, sc2(60, 120, g => { g.beginPath(); g.rect(-40, -80, 80, 90); g.clip(); RM.stompWave(g, -80, 0, 0); }), 0.5);
}

// ---------- world 19 (Хелоуін): prefix w19_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as HW from '/engine/halloweenlevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  const sc2 = fn => (g, i) => { g.save(); g.scale(2, 2); fn(g, i); g.restore(); };
  add('w19_sky', BG, 1, g => { HW.halloweenSky(g, 0.4); HW.halloweenMid(g, 0.4, 900); }, 1);
  add('w19_house', BG, 1, g => HW.houseBg(g, 0.4, 470), 1);
  for (const [k, kind] of [['soiltop', 'soilTop'], ['soil', 'soil'], ['ledge', 'ledge'], ['hay', 'hay'], ['pbox', 'pumpkinBlock'], ['stone', 'stone']])
    add('w19_' + k, TC, 1, g => HW.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  for (const [k, kind] of [['boardtop', 'boardTop'], ['board', 'board'], ['bricktop', 'brickTop'], ['brick', 'brick'], ['beam', 'beam']])
    add('w19_' + k, TC, 1, g => HW.houseTile(g, kind, 0, 0, 2, 0.4), 0.25);
  // doors: 3 colours x (closed, knock, knock, open)
  add('w19_door', { w: 680, h: 920, ox: 340, oy: 900 }, 12, (g, i) => HW.door(g, 340, 900, ['closed', 'knock', 'knock', 'candy'][i % 4], [0.4, 0.4, 0.425, 0.4][i % 4], 1.6, Math.floor(i / 4)), 0.5);
  add('w19_candy', { w: 200, h: 120, ox: 100, oy: 60 }, 4, (g, i) => HW.candy(g, 100, 60, i, 2), 0.5);
  add('w19_lantern', { w: 160, h: 220, ox: 80, oy: 30 }, 2, (g, i) => HW.lantern(g, 80, 40, 2, i * 0.13, 1), 0.5);
  add('w19_gstep', { w: 420, h: 170, ox: 20, oy: 60 }, 3, sc2((g, i) => HW.ghostStep(g, 10, 30, 192, i ? 1 : 0, [0, 0, 0.65][i])), 0.5);
  add('w19_candle', { w: 160, h: 360, ox: 80, oy: 340 }, 5, (g, i) => HW.soulCandle(g, 80, 340, [1, 0.75, 0.5, 0.25, 0.04][i], 0.2, 1.6), 0.5);
  add('w19_gbtn', { w: 200, h: 140, ox: 100, oy: 130 }, 2, sc2((g, i) => HW.ghostButton(g, 50, 65, i, 0.2)), 0.5);
  add('w19_gate', { w: 180, h: 680, ox: 0, oy: 660 }, 1, sc2(g => HW.gate(g, 10, 330, 288, 0)), 0.5);
  add('w19_scare', { w: 640, h: 680, ox: 300, oy: 660 }, 6, (g, i) => HW.scarecrowSide(g, { x: 300, y: 660, s: 1.4, t: [0, 0.05, 0.1, 0.15, 0, 0.1][i], facing: 1, angry: i > 3 ? 1 : 0 }), 0.5);
  add('w19_bat', { w: 600, h: 560, ox: 300, oy: 320 }, 4, (g, i) => i === 3 ? HW.batFront(g, { x: 300, y: 260, s: 1.6, t: 0.2, sleep: 1 }) : HW.batSide(g, { x: 300, y: 320, s: 1.8, t: [0, 0.13, 0][i], facing: 1, dive: i === 2 ? 1 : 0 }), 0.5);
  add('w19_spider', { w: 600, h: 420, ox: 300, oy: 340 }, 3, (g, i) => HW.spiderFront(g, { x: 300, y: 340, s: 1.8, t: [0, 0.1, 0][i], drop: i === 2 ? 1 : 0, len: 96 }), 0.5);
  add('w19_skel', { w: 600, h: 660, ox: 300, oy: 640 }, 5, (g, i) => i === 4 ? HW.skeletonFront(g, { x: 300, y: 640, s: 1.5, t: 0.4, pile: 1 }) : HW.skeletonFront(g, { x: 300, y: 640, s: 1.5, t: [0, 0.26, 0.52, 0.78][i] }), 0.5);
  // boss Pumpkin King (front view): idle x2, throw, dizzy (candle out)
  const KC = { w: 1400, h: 1460, ox: 700, oy: 1420 }, kg = o => g => HW.kingFront(g, { x: KC.ox, y: KC.oy, s: 1.9, t: 0, hearts: false, ...o });
  add('w19_king', KC, 4, (g, i) => kg([{}, { t: 0.5 }, { pose: 'throw' }, { candle: 0, t: 0.2 }][i])(g), 0.5);
  add('w19_rollp', { w: 160, h: 160, ox: 80, oy: 80 }, 1, g => HW.pumpkin(g, 80, 125, 56, { face: 'grin', lw: 8 }), 0.5);
  add('w19_vine', { w: 220, h: 720, ox: 80, oy: 700 }, 2, sc2((g, i) => HW.vineWhip(g, 40, 350, 320, i * 0.2)), 0.5);
  add('w19_vwarn', { w: 240, h: 200, ox: 120, oy: 180 }, 2, sc2((g, i) => HW.vineWarn(g, 60, 90, i ? 1 : 0.3, i * 0.1)), 0.5);
}

// ---------- world 20 (Аквапарк): prefix w20_, streamed per level. Sheets have Sava at 0.5, so cells are x2 ----------
import * as AQ from '/engine/aqualevel.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 }, TC = { w: 192, h: 192, ox: 0, oy: 0 };
  const sc2 = fn => (g, i) => { g.save(); g.scale(2, 2); fn(g, i); g.restore(); };
  add('w20_sky', BG, 1, g => { AQ.aquaSky(g, 0.4); AQ.aquaMid(g, 0.4, 900); }, 1);
  for (const [k, kind] of [['pooltop', 'poolTop'], ['pool', 'pool'], ['decktop', 'deckTop'], ['deck', 'deck'], ['ledge', 'ledge'], ['ladder', 'ladder']])
    add('w20_' + k, TC, 1, g => AQ.tile(g, kind, 0, 0, 2, 0.4), 0.25);
  add('w20_water', TC, 4, (g, i) => AQ.tile(g, 'water', 0, 16, 2, i * 0.25), 0.25);
  // the pistol in the hero's hand: full, half, empty (the tank shows the water left)
  add('w20_pistol', { w: 260, h: 200, ox: 90, oy: 120 }, 3, (g, i) => AQ.pistol(g, 90, 110, 1.4, 1, [0.85, 0.45, 0.04][i]), 0.5);
  add('w20_ring', { w: 400, h: 200, ox: 200, oy: 150 }, 1, g => AQ.ringFront(g, 200, 160, 1.7), 0.5);
  // the tap at a fork: arrow up / down, two turns of the wheel each
  add('w20_valve', { w: 240, h: 600, ox: 120, oy: 580 }, 4, (g, i) => AQ.valve(g, 120, 580, i < 2 ? -1 : 1, 0, (i % 2) * 0.4, 2 * 0.62), 0.5);
  add('w20_wmach', { w: 520, h: 600, ox: 260, oy: 560 }, 2, (g, i) => AQ.waveMachine(g, 260, 560, i ? 0.6 : 1.3, 2), 0.5);
  add('w20_foam', { w: 230, h: 230, ox: 115, oy: 115 }, 4, (g, i) => AQ.foam(g, 0, 0, 230, [1, 0.62, 0.32, 1][i], [0.4, 0.4, 0.4, 0.9][i], i === 3 ? 5 : 3), 0.5);
  add('w20_cannon', { w: 360, h: 300, ox: 80, oy: 150 }, 1, g => AQ.foamCannon(g, 100, 150, 0.4, 1, 2), 0.5);
  // foes, side views look to +x
  add('w20_frog', { w: 720, h: 600, ox: 420, oy: 560 }, 3, (g, i) => AQ.frogSide(g, { x: 420, y: i === 2 ? 470 : 540, s: 1.6, t: [0, 0.26, 0][i], jump: i === 2 ? 1 : 0 }), 0.5);
  add('w20_octo', { w: 760, h: 620, ox: 340, oy: 580 }, 3, (g, i) => AQ.octoSide(g, { x: 340, y: 570, s: 1.4, t: [0, 0.5, 0][i], shoot: i === 2 ? 1 : 0, fx: false }), 0.5);
  add('w20_otter', { w: 560, h: 620, ox: 280, oy: 540 }, 3, (g, i) => AQ.otterFront(g, { x: 280, y: 540, s: 1.4, t: [0, 1.05, 0][i], toss: i === 2 ? 1 : 0 }), 0.5);
  add('w20_pel', { w: 860, h: 560, ox: 400, oy: 340 }, 3, (g, i) => AQ.pelicanSide(g, { x: 400, y: 340, s: 1.3, t: [0, 0.4, 0.2][i], drop: i === 2 ? 1 : 0, fx: false }), 0.5);
  add('w20_ball', { w: 120, h: 120, ox: 60, oy: 60 }, 1, g => AQ.beachBall(g, 60, 60, 46, 0.3), 0.5);
  add('w20_wball', { w: 200, h: 140, ox: 120, oy: 70 }, 1, g => { g.save(); g.translate(120, 70); g.scale(1.6, 1.6); AQ.waterBall(g, 0, 0, 34, 0.2); g.restore(); }, 0.5);
  // boss Shark Bully (side view): idle x2, mouth open, tail slap, plug open (ring goes flat)
  const SC = { w: 1500, h: 1000, ox: 780, oy: 900 }, sk = o => g => AQ.sharkSide(g, { x: SC.ox, y: SC.oy, s: 1.7, t: 0, facing: 1, ...o });
  add('w20_shark', SC, 5, (g, i) => sk([{}, { t: 1.309 }, { mouth: 1 }, { slap: 1 }, { deflate: 1, t: 0.2 }][i])(g), 0.5);
}
// ---------- mini-game «Теніс» (approved tennis-sheets): stadium with the court and the net, ball, fx icons, heroes with rackets ----------
import * as TN from '/engine/tennis.js';
{
  const st = T.POSE.stand;
  const TP = {
    ready: { ...st, sF: 0.45, eF: 1.75, sB: -0.5, eB: 0.6, lean: 0.12 },
    wind: { ...st, hB: -0.3, kB: 0.3, hF: 0.3, kF: -0.3, sF: -1.5, eF: 0.5, sB: 0.6, eB: 0.4, lean: -0.08 },
    hit: { ...st, hB: -0.35, kB: 0.1, hF: 0.45, kF: -0.35, sF: 1.45, eF: 0.15, sB: -0.7, eB: 0.4, lean: 0.14 },
    follow: { ...st, hB: -0.3, kB: 0.1, hF: 0.4, kF: -0.2, sF: 2.7, eF: 0.6, sB: -0.4, eB: 0.5, lean: 0.06 },
    smash: { ...st, hB: 0.2, kB: -1.3, hF: 0.95, kF: -1.5, sF: 3.0, eF: -0.4, sB: 1.4, eB: 0.4, lean: -0.1 },
  };
  add('tn_bg', { w: 1920, h: 1080, ox: 0, oy: 0 }, 1, g => { TN.stadiumBg(g, 0.4, 900); TN.courtFloor(g, 900, { base: [150, 1770], marks: [540, 1380], rows: 2 }); TN.netGame(g, 900, 900, { t: 0.4 }); }, 0.5);
  add('tn_ball', { w: 72, h: 72, ox: 36, oy: 36 }, 4, (g, i) => TN.ball(g, 36, 36, 24, { spin: i * Math.PI / 8 }), 0.5);
  // fx icons for the super-shot trails: flame, heart, note, bolt, square, star
  add('tn_fx', { w: 80, h: 80, ox: 40, oy: 40 }, 6, (g, i) => {
    if (i === 0) { T.poly(g, [[22, 66], [40, 8], [58, 66]]); T.ink(g, '#ff7a1a', 5); T.poly(g, [[32, 66], [40, 34], [48, 66]]); T.ink(g, '#ffd23f', 0); }
    else if (i === 1) TN.heartIcon(g, 40, 40, 26);
    else if (i === 2) { TN.box(g, 30, 22, 10, 40, '#ff4fb0', 4); TN.box(g, 30, 18, 30, 12, '#ff4fb0', 4); TN.box(g, 18, 52, 22, 16, '#ff4fb0', 4); }
    else if (i === 3) T.line(g, [[30, 8], [52, 34], [34, 42], [50, 72]], 9, '#ffd23f');
    else if (i === 4) TN.box(g, 22, 22, 36, 36, '#3fd8c8', 5);
    else { const p = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 14 : 32; p.push([40 + Math.cos(a) * q, 40 + Math.sin(a) * q]); } T.poly(g, p); T.ink(g, '#ffd23f', 5); }
  }, 0.5);
  const RK = id => ({ tool: 'racket', toolCol: TN.RACKET_COL[id], backTool: id === 'marik' ? 'fists' : null });
  const tnHero = { ...heroes, matvii: (g, o) => MV.matvii(g, { ...o, pose: undefined }) };
  // frames: 0 ready, 1-4 run, 5 wind-up, 6 hit, 7 follow-through, 8 smash in the air
  for (const id of ['sava', 'ilya', 'alisa', 'sasha', 'marik', 'sonya', 'ira', 'kira', 'matvii']) {
    const base = { x: HERO_CELL.ox, y: HERO_CELL.oy, s: 1, facing: 1, shadow: false, t: 0.3, ...RK(id) };
    const poses = [TP.ready, T.runPose(0), T.runPose(Math.PI / 2), T.runPose(Math.PI), T.runPose(Math.PI * 1.5), TP.wind, TP.hit, TP.follow, TP.smash];
    add(`tn_${id}`, HERO_CELL, 9, (g, i) => {
      const run = i >= 1 && i <= 4, p = poses[i], o = { ...base, pose: run ? { ...p, sF: 0.6, eF: 1.5 } : p, expr: i >= 5 ? 'focus' : 'grin' };
      if (id === 'matvii') return tnHero.matvii(g, { ...o, lift: i === 8 ? 60 : 0, toolRot: [0, 0, 0, 0, 0, -1.2, 0.4, 1.0, -0.6][i] });
      tnHero[id](g, { ...o, y: o.y - (run ? Math.abs(Math.sin(i * Math.PI / 2)) * 12 : 0), autoGround: id === 'sonya' || id === 'marik' || id === 'kira' || id === 'ira' ? false : undefined });
    });
  }
}

// ---------- world 1 v2 backgrounds (levels 1-5): three washed-out layers per level + the small ambient things ----------
// approved sheet shablony/w01_fony_rivni_1_5_v2. Prefix l1_..l5_ (not w1_: /^w\d+_/ is streamed art). Drawn at sheet scale, so disp 1.
import * as W1 from '/engine/w1fony.js';
{
  const BG = { w: 1920, h: 1080, ox: 0, oy: 0 };
  for (let lv = 1; lv <= 5; lv++) W1.LAYERS[lv].forEach((fn, i) => add(`l${lv}_${['sky', 'far', 'near'][i]}`, BG, 1, g => W1.filtered(g, W1.DIM[lv], c => fn(c, 0.4)), 1));
  add('l1_chicken', { w: 240, h: 200, ox: 120, oy: 190 }, 2, (g, i) => W1.filtered(g, W1.DIM[1], c => W1.bgChicken(c, 120, 190, 0.2, 1, i)), 1);
  add('l2_crab', { w: 260, h: 160, ox: 130, oy: 140 }, 5, (g, i) => W1.beachCrab(g, 130, 140, 0.3, 1, [0, 0.11, 0, 0, 0][i], [0, 0, 0.3, 0.6, 0.9][i]), 1);
  add('l3_bat', { w: 300, h: 220, ox: 150, oy: 110 }, 4, (g, i) => W1.filtered(g, W1.DIM[3], c => W1.caveBat(c, 150, 110, 0.28, [0, 0, 0.5, 1][i], i === 0)), 1);
  add('l4_bubble', { w: 140, h: 120, ox: 70, oy: 90 }, 1, g => W1.lavaBubble(g, 70, 90, 22), 1);
  add('l4_spark', { w: 60, h: 60, ox: 30, oy: 30 }, 1, g => W1.spark(g, 30, 30, 1, 1), 1);
  add('l5_torch', { w: 400, h: 440, ox: 200, oy: 280 }, 3, (g, i) => W1.filtered(g, W1.DIM[5], c => W1.torchFlame(c, 200, 280, i)), 1);
}
