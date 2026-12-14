// World 14 «Дикий Захід» (levels 66-70). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, makeTreasure) and adds: mini-games in the town (a duel, shooting bottles, lassoing a sliding post)
// that open the road, a handcar pumped along a broken track, a lasso that pulls crates, foes and the hero
// himself (to iron hooks), the two tiers of a train (roofs and wagons, tunnels push you inside),
// and the boss Black Hat on the steam engine, pulled down from the cab with the lasso.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/westlevel.js → assets/w14_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel66, buildLevel67, buildLevel68, buildLevel69, buildLevel70 } from './levels';

WORLDS.push({ name: tr('Дикий Захід') });
const W14 = ['w14_town', 'w14_dunes', 'w14_canyon', 'w14_rail', 'w14_sandtop', 'w14_sandrock', 'w14_plank', 'w14_woodtop', 'w14_wood', 'w14_crate', 'w14_barrel', 'w14_cactus',
  'w14_cantop', 'w14_canrock', 'w14_roof', 'w14_wall', 'w14_floor', 'w14_coupler', 'w14_ladder', 'w14_chassis', 'w14_tunnel', 'w14_hook',
  'w14_bandit', 'w14_bandf', 'w14_cact', 'w14_snake', 'w14_vulture', 'w14_bell', 'w14_bottle', 'w14_chick', 'w14_tap', 'w14_post', 'w14_gun', 'w14_cork',
  'w14_handcar', 'w14_railtop', 'w14_boss', 'w14_loco', 'w14_keg', 'w14_coal'];
const WS_TOWN = { '#': ['w14_sandtop', 'w14_sandrock'], '=': 'w14_plank', S: 'w14_barrel', D: 'w14_woodtop', H: 'w14_wood', C: 'w14_sandrock', G: 'w14_crate' };
const WS_CANYON = { '#': ['w14_cantop', 'w14_canrock'], '=': 'w14_plank', S: 'w14_crate', D: 'w14_cantop', H: 'w14_canrock', C: 'w14_canrock' };
const WS_RAILS = { ...WS_TOWN, '#': ['w14_railtop', 'w14_sandrock'], C: 'w14_wood' };
const WS_TRAIN = { '#': ['w14_floor', 'w14_chassis'], '=': 'w14_coupler', S: 'w14_crate', D: 'w14_roof', H: 'w14_wall', C: 'w14_tunnel' };
const WS_LOOK = { tint: [0xffffff], haze: [0xe8a070, 0.05], lip: [0xffe6a8, 0.9] };

// ================= registry: world 14 =================
const wsLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [130, 180, 240], lazy: W14, tiles: WS_TOWN, bg: [['w14_town', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: WS_LOOK, ...o });
defLevel(66, wsLevel({ name: tr('Курне містечко'), build: buildLevel66, mode: 'wsTown', music: 'music_level1', winText: tr('Містечко пройдено!') }));
defLevel(67, wsLevel({ name: tr('Дрезина'), build: buildLevel67, mode: 'wsCart', tiles: WS_RAILS, bg: [['w14_dunes', 0, 0.3]], medal: [40, 55, 80], music: 'music_level2', winText: tr('Доїхали!') }));
defLevel(68, wsLevel({ name: tr('Ласо в каньйоні'), build: buildLevel68, mode: 'wsLasso', tiles: WS_CANYON, bg: [['w14_canyon', 0, 0.3]], music: 'music_level3', winText: tr('Каньйон пройдено!') }));
defLevel(69, wsLevel({ name: tr('Дахами потяга'), build: buildLevel69, mode: 'wsTrain', tiles: WS_TRAIN, bg: [['w14_rail', 0, 0.3]], music: 'music_level4', winText: tr('Потяг наш!') }));
defLevel(70, wsLevel({ name: tr('Бандит на паровозі'), build: buildLevel70, mode: 'wsBossTrain', tiles: WS_TRAIN, bg: [['w14_rail', 0, 0.3]], medal: [140, 190, 260], music: 'music_level5', goal: 'portal', winText: tr('Дикий Захід врятовано!') }));
