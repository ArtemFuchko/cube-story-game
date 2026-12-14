// World 5 «Тихе місто» (levels 21-25): a dark underground city that listens. Uses the helpers of levels/shared
// (mk, defLevel, loadArt, clearShots, bossBase, bossDown) and adds one mechanic, sound:
// steps on stone send out waves, moss and rugs are silent, holding ▼ sneaks without a sound, a landing is loud.
// Listeners hear a wave (ear sign), a second wave in time sends the hero back; a shrieker sends him back at once.
// Art is baked in the studio (2d-video engine/quietcity.js → assets/w5_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel21, buildLevel22, buildLevel23, buildLevel24, buildLevel25 } from './levels';

WORLDS.push({ name: tr('Тихе місто') });
const W5 = ['w5_sky', 'w5_city', 'w5_lake', 'w5_kelp', 'w5_slatetop', 'w5_slate', 'w5_mosstop', 'w5_rugtop', 'w5_ledge', 'w5_brick', 'w5_shelf',
  'w5_silt', 'w5_ruin', 'w5_listener', 'w5_shrieker', 'w5_jelly', 'w5_ear', 'w5_vent', 'w5_guardian'];
// C is the plain slate under moss/rug columns, so the moss top does not get a second «top» tile under it
const QUIET = { '#': ['w5_slatetop', 'w5_slate'], '=': 'w5_ledge', S: 'w5_brick', D: 'w5_mosstop', H: 'w5_rugtop', C: 'w5_slate' };
const QUIET_BG: LvLevel['bg'] = [['w5_sky', 0, 0.03], ['w5_city', 0, 0.3]];
const QUIET_LOOK = { tint: [0xffffff, 0xe0eef0], haze: [0x1d4048, 0.38], lip: [0x3ff0ff, 0.9] };

// ================= registry: world 5 =================
const quietLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W5, bg: QUIET_BG, tiles: QUIET, water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: QUIET_LOOK, ...o });
defLevel(21, quietLevel({ name: tr('Сходи вниз'), build: buildLevel21, mode: 'quiet', music: 'music_level1', winText: tr('Спуск пройдено!') }));
defLevel(22, quietLevel({ name: tr('Сонні сенсори'), build: buildLevel22, mode: 'quiet', music: 'music_level2', winText: tr('Ніхто не прокинувся!') }));
defLevel(23, quietLevel({ name: tr('Підземне озеро'), build: buildLevel23, mode: 'lake', music: 'music_level3', medal: [120, 170, 230], ckTile: 'w5_ruin',
  bg: [['w5_lake', 0, 0.03], ['w5_kelp', 0, 0.3]], tiles: { ...QUIET, '#': ['w5_silt', 'w5_slate'], S: 'w5_ruin' }, winText: tr('Озеро перепливли!'),
  look: { tint: [0xffffff, 0xe8f8ff], haze: [0x1a4450, 0.32], lip: [0xc8d8c0, 0.9] } }));
defLevel(24, quietLevel({ name: tr('Бібліотека тиші'), build: buildLevel24, mode: 'quiet', music: 'music_level4', winText: tr('Тихо, як миша!') }));
defLevel(25, quietLevel({ name: tr('Сліпий Сторож'), build: buildLevel25, mode: 'quiet', music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Тихе місто врятовано!') }));
