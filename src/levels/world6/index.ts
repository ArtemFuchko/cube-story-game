// World 6 «Мегаполіс» (levels 26-30): a concrete city above and the sewer below. Uses the helpers of levels/shared
// (mk, defLevel, loadArt, shoot, updateShots, clearShots, stompCheck, bossBase, bossDown, bubbleAt) and adds:
// a two-tier bridge, oncoming traffic, manholes that drop into a flooded tunnel (swim zone with air pipes),
// crane hooks over the pits and the boss Rat King in his throne hall. No word hints: icons and animation only.
// Art is baked in the studio (2d-video engine/citylevel.js → assets/w6_*).
import { WORLDS } from '../../engine/core';
import { LVL } from '../shared/types';
import type { LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel26, buildLevel27, buildLevel28, buildLevel29, buildLevel30 } from './levels';

WORLDS.push({ name: tr('Мегаполіс') });
const W6 = ['w6_street', 'w6_bridge', 'w6_sewerbg', 'w6_flood', 'w6_site', 'w6_throne', 'w6_kerb', 'w6_asphalt', 'w6_road', 'w6_concrete', 'w6_brick',
  'w6_beam', 'w6_sewer', 'w6_grate', 'w6_deck', 'w6_cobble', 'w6_rat', 'w6_bigrat', 'w6_sludge', 'w6_puddle', 'w6_pigeon', 'w6_nut', 'w6_bin',
  'w6_hydrant', 'w6_car', 'w6_carlit', 'w6_skate', 'w6_hook', 'w6_barrier', 'w6_cone', 'w6_manhole', 'w6_manhole_open', 'w6_exit', 'w6_airpipe',
  'w6_can', 'w6_bag', 'w6_lid', 'w6_ratking'];

const CITY = { '#': ['w6_kerb', 'w6_asphalt'], '=': 'w6_concrete', S: 'w6_brick', D: 'w6_asphalt', H: 'w6_sewer', C: 'w6_sewer', K: 'k5_spikes' };
const CITY_BG: LvLevel['bg'] = [['w6_street', 0, 0.25]];
const CITY_LOOK = { tint: [0xffffff, 0xe8ecf0], haze: [0x9aaabc, 0.08], lip: [0xe8e8e0, 0.9] };

// ================= registry: world 6 =================
function cityAnims(sc: LvScene) { if (sc.textures.exists('w6_exit') && !sc.anims.exists('w6_exit_up')) sc.anims.create({ key: 'w6_exit_up', frames: sc.anims.generateFrameNumbers('w6_exit', { start: 0, end: 2 }), frameRate: 6, repeat: -1 }); }
const cityLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W6, bg: CITY_BG, tiles: CITY, water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: CITY_LOOK, ...o });
defLevel(26, cityLevel({ name: tr('Під мостом'), build: buildLevel26, mode: 'bridge6', music: 'music_level1', medal: [110, 160, 220], bg: [['w6_bridge', 0, 0.2]],
  tiles: { ...CITY, '#': ['w6_cobble', 'w6_cobble'], '=': 'w6_deck' }, winText: tr('Мости пройдено!') }));
defLevel(27, cityLevel({ name: tr('Зустрічна смуга'), build: buildLevel27, mode: 'traffic6', music: 'music_level2', tiles: { ...CITY, '#': ['w6_road', 'w6_asphalt'], '=': 'w6_kerb' }, winText: tr('Дорогу перейдено!') }));
defLevel(28, cityLevel({ name: tr('Люки'), build: buildLevel28, mode: 'sewer', music: 'music_level3', ckTile: 'w6_grate', tiles: { ...CITY, H: 'w6_sewer', C: 'w6_sewer' }, winText: tr('Каналізацію пройдено!') }));
defLevel(29, cityLevel({ name: tr('Скейт містом'), build: buildLevel29, mode: 'ride6', medal: [70, 90, 120], vehicle: 'w6_skate', vehicleScale: 0.3, vehicleDy: 4, rideSpeed: 310, music: 'music_level4', winText: tr('Оце так трюки!') }));
defLevel(30, cityLevel({ name: tr('Будмайданчик'), build: buildLevel30, mode: 'crane6', music: 'music_level5', medal: [150, 210, 290], goal: 'portal', bg: [['w6_site', 0, 0.1]],
  tiles: { '#': ['w6_concrete', 'w6_concrete'], '=': 'w6_beam', S: 'w6_brick', D: 'w6_concrete', H: 'w6_sewer', C: 'w6_sewer', G: 'w6_grate' }, winText: tr('Місто врятовано!'),
  look: { tint: [0xffffff, 0xf0f4f8], haze: [0xcfe4f2, 0.08], lip: [0xffe8a0, 0.9] } }));
for (const id of [26, 27, 28, 29, 30]) { const L = LVL[id], prep = L.prepare; L.prepare = (sc: LvScene) => { prep!(sc); cityAnims(sc); }; }
