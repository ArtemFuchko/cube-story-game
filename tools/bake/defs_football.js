// Mini-game «Футбол»: the ball, blocks, goals, buttons and the heroes without weapons (approved shablony/football).
// Same cell rules as defs.js: cell = logical frame size, (ox, oy) = anchor, disp = in-game scale.
import * as T from '/engine/toon.js';
import * as R from '/engine/royal.js';
import * as A from '/engine/alisa.js';
import * as SA from '/engine/sasha.js';
import * as MK from '/engine/marik.js';
import * as SO from '/engine/sonya.js';
import * as IR from '/engine/ira.js';
import * as KI from '/engine/kira.js';
import * as FB from '/engine/football.js';

export const ASSETS = [];
const add = (key, cell, frames, draw, disp = 0.5) => ASSETS.push({ key, ...cell, frames, draw, disp });
const HERO_CELL = { w: 820, h: 700, ox: 410, oy: 660 };
const P = T.POSE, stand = P.stand, FALL = { hB: -0.25, kB: -0.35, hF: 0.35, kF: -0.5, sB: -2.3, eB: 0.35, sF: 2.4, eF: 0.35, lean: 0, head: -0.05 };

// the same rigs as defs.js, empty hands ('none' is a tool no rig draws)
const NO = { tool: 'none', backTool: 'none' };
const heroes = {
  sava: (g, o) => R.king(g, { noCrown: true, ...o, ...NO }),
  ilya: (g, o) => T.hero(g, { hood: true, colors: T.CLOAK, eyes: 1, bulk: 0.88, ...o, ...NO }),
  alisa: (g, o) => A.alisa(g, { ...o, ...NO }),
  sasha: (g, o) => SA.sasha(g, { ...o, ...NO }),
  marik: (g, o) => MK.marik(g, { autoGround: false, ...o }),
  sonya: (g, o) => SO.sonya(g, { autoGround: false, ...o }),
  ira: (g, o) => IR.ira(g, { autoGround: false, ...o, s: (o.s || 1) * 1.1 }),
  kira: (g, o) => KI.kira(g, { autoGround: false, ...o }),
};
const IDLE = { sava: stand, ilya: { ...stand, sF: 0.5, eF: 0.9 }, alisa: A.IDLE, sasha: SA.STAND, marik: MK.IDLE, sonya: SO.IDLE, ira: IR.IDLE, kira: KI.IDLE };
// a foot kick: leg back, swing through the ball, follow-through high, settle; arms open for balance
const kickPose = (id, i) => ({ ...IDLE[id], ...[
  { hB: -0.15, kB: -0.15, hF: -0.55, kF: -1.1, sB: 0.6, eB: 0.5, sF: -0.6, eF: 0.4, lean: 0.12, head: 0.05 },
  { hB: -0.2, kB: -0.1, hF: 0.9, kF: -0.45, sB: 0.85, eB: 0.5, sF: -0.85, eF: 0.4, lean: -0.05, head: 0 },
  { hB: -0.25, kB: -0.1, hF: 1.4, kF: -0.12, sB: 0.95, eB: 0.5, sF: -0.95, eF: 0.4, lean: -0.15, head: -0.03 },
  { hB: -0.2, kB: -0.15, hF: 0.6, kF: -0.4, sB: 0.4, eB: 0.4, sF: -0.4, eF: 0.4, lean: -0.05, head: 0 },
][i] });

const base = { x: HERO_CELL.ox, y: HERO_CELL.oy, s: 1, facing: 1, shadow: false };
for (const id of Object.keys(heroes)) {
  const H = heroes[id];
  // only the heroes who carry a weapon need their own idle / run / jump
  if (['sava', 'ilya', 'alisa', 'sasha'].includes(id)) {
    add(`fb_${id}_idle`, HERO_CELL, 4, (g, i) => H(g, { ...base, t: i * 0.25, expr: 'smile', pose: { ...IDLE[id], head: Math.sin(i * Math.PI / 2) * 0.03 }, y: base.y - [0, 2, 4, 2][i] }), 0.64);
    add(`fb_${id}_run`, HERO_CELL, 8, (g, i) => { const ph = i / 8 * Math.PI * 2; H(g, { ...base, t: i * 0.06, expr: 'grin', pose: T.runPose(ph), y: base.y - Math.abs(Math.sin(ph)) * 14 }); }, 0.64);
    add(`fb_${id}_jump`, HERO_CELL, 2, (g, i) => H(g, { ...base, t: 0.3, expr: 'wow', pose: i ? FALL : P.jump }), 0.64);
  }
  add(`fb_${id}_kick`, HERO_CELL, 4, (g, i) => H(g, { ...base, t: 0.3 + i * 0.05, expr: i ? 'focus' : 'grin', pose: kickPose(id, i) }), 0.64);
}

// the living ball: 4 rolling frames, then squish, laugh, run (fleeing), dizzy. No shadow: the game puts it on the ground.
const BALL = { w: 260, h: 260, ox: 130, oy: 210 };
const MOODS = [['idle', 0], ['idle', 0.6], ['idle', 1.2], ['idle', 1.9], ['squish', 0.4], ['laugh', 0.4], ['run', 0], ['dizzy', 0.4]];
add('fb_ball', BALL, MOODS.length, (g, i) => FB.ball(g, { x: BALL.ox, y: BALL.oy, t: MOODS[i][1], mood: MOODS[i][0], facing: 1, shadow: false, marks: false }));

// build block, front view: blue clean / cracked / almost broken, then orange
const BLOCK = { w: 112, h: 112, ox: 56, oy: 104 };
const TEAMS = [FB.TEAM.blue, FB.TEAM.orange];
add('fb_block', BLOCK, 6, (g, i) => FB.block(g, { x: BLOCK.ox, y: BLOCK.oy, team: TEAMS[Math.floor(i / 3)], crack: i % 3 }));

// goal, side view, mouth at the anchor, the net behind it to the left: blue, orange (the game flashes it after a goal)
const GOAL = { w: 440, h: 360, ox: 230, oy: 340 };
add('fb_goal', GOAL, 2, (g, i) => FB.goalSide(g, { x: GOAL.ox, y: GOAL.oy, facing: 1, team: TEAMS[i] }));

// button icons over the game's round buttons: kick (boot), build (block +)
add('fb_btn', { w: 120, h: 120, ox: 60, oy: 60 }, 2, (g, i) => FB.touchBtn(g, 60, 60, 50, ['kick', 'build'][i]));
