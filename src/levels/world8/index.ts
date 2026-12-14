// World 8 «Кіберпанк» (levels 36-40): the city of tomorrow among glass towers. Uses the helpers of levels/shared
// (mk, defLevel, loadArt, shoot, updateShots, clearShots, bossBase, bossDown, MODES.fly) and adds one new mechanic,
// holo-bridges: glowing tiles that appear and vanish in rhythm (cyan = stand on it, yellow + flicker = about to go,
// dotted = gone). Also robot dogs, drones, laser turrets, lab terminals that open doors, laser barriers, Sava's
// flying car and the boss Mega-Robot. No word hints: only colours, icons and animation.
// Art is baked in the studio (2d-video engine/cyberlevel.js → assets/w8_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel36, buildLevel37, buildLevel38, buildLevel39, buildLevel40 } from './levels';

WORLDS.push({ name: tr('Кіберпанк') });
const W8 = ['w8_city', 'w8_sky', 'w8_street', 'w8_streetdeep', 'w8_metaltop', 'w8_metal', 'w8_glasstop', 'w8_glass', 'w8_ledge', 'w8_vent', 'w8_crate',
  'w8_holo', 'w8_emit', 'w8_dog', 'w8_drone', 'w8_ball', 'w8_turret', 'w8_beam', 'w8_post', 'w8_terminal', 'w8_door', 'w8_car', 'w8_pod', 'w8_mycar', 'w8_mega', 'w8_fist'];

// H = crate steps, C = lab walls and ceiling, I = holo-bridge tiles, G = lab door column (no K: it is the spike tile in engine/game.ts)
const CYBER = { '#': ['w8_street', 'w8_streetdeep'], '=': 'w8_ledge', S: 'w8_glass', D: 'w8_glasstop', H: 'w8_crate', C: 'w8_metal', I: 'w8_holo', G: 'w8_metal' };
const LAB = { ...CYBER, '#': ['w8_metaltop', 'w8_metal'] };
const CYBER_BG: LvLevel['bg'] = [['w8_city', 0, 0.25]];
const CYBER_LOOK = { tint: [0xffffff, 0xeef0ff], haze: [0x2a1e5a, 0.3], lip: [0x3ef0ff, 0.95] };

// ================= registry: world 8 =================
const cyberLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W8, bg: CYBER_BG, tiles: CYBER, water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: CYBER_LOOK, mode: 'cyber', ...o });
defLevel(36, cyberLevel({ name: tr('Вулиці майбутнього'), build: buildLevel36, music: 'music_level1', winText: tr('Вулиці пройдено!') }));
defLevel(37, cyberLevel({ name: tr('Летюча машина'), build: buildLevel37, mode: 'carfly', storm: false, flySpeed: 200, medal: [100, 140, 190], ckTile: 'w8_crate', music: 'music_level2', winText: tr('Долетіли!') }));
defLevel(38, cyberLevel({ name: tr('Голо-мости'), build: buildLevel38, music: 'music_level3', winText: tr('Голо-мости пройдено!') }));
defLevel(39, cyberLevel({ name: tr('Хакерська лабораторія'), build: buildLevel39, tiles: LAB, music: 'music_level4', winText: tr('Усі двері відчинено!') }));
defLevel(40, cyberLevel({ name: tr('Мега-Робот'), build: buildLevel40, tiles: LAB, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Місто майбутнього врятовано!') }));
