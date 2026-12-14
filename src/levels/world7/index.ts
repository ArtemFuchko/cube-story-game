// World 7 «Джунглі й вулкан» (levels 31-35). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// stompCheck, bossBase, bossDown, makeTreasure, darts/levers/gates) and adds: swinging lianas over the swamp (31),
// the raft on the river (32, the ride mode), the two-tier temple (33), lava rising under a climb with falling rocks (34)
// and the boss Stone Totem (35). Art is baked in the studio (2d-video engine/junglelevel.js → assets/w7_*).
import { WORLDS } from '../../engine/core';
import { LVL } from '../shared/types';
import type { LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel31, buildLevel32, buildLevel33, buildLevel34, buildLevel35 } from './levels';

WORLDS.push({ name: tr('Джунглі й вулкан') });
const W7 = ['w7_jungle', 'w7_volcano', 'w7_grasstop', 'w7_dirt', 'w7_templetop', 'w7_temple', 'w7_branch', 'w7_plank', 'w7_water', 'w7_river', 'w7_riverdeep', 'w7_mud',
  'w7_basalttop', 'w7_basalt', 'w7_ledge', 'w7_crust', 'w7_lava', 'w7_monkey', 'w7_coconut', 'w7_frog', 'w7_snake', 'w7_parrot', 'w7_lizard',
  'w7_fireball', 'w7_croc', 'w7_log', 'w7_raft', 'w7_vine', 'w7_rock', 'w7_leaf', 'w7_totem'];

const JUNGLE = { '#': ['w7_grasstop', 'w7_dirt'], '=': 'w7_branch', S: 'w7_temple', D: 'w7_templetop', H: 'w7_plank', C: 'w7_dirt', G: 'w7_temple', K: 'k5_spikes' };
const JUNGLE_LOOK = { tint: [0xffffff], haze: [0x1e3a24, 0.16], lip: [0x9be86a, 0.9] };
const w7Anims = (sc: LvScene) => {
  for (const [key, tex, rate] of [['w7_mud_a', 'w7_mud', 3], ['w7_lava_a', 'w7_lava', 4]] as [string, string, number][]) if (sc.textures.exists(tex) && !sc.anims.exists(key)) sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(tex, {}), frameRate: rate, repeat: -1 });
};

// ================= registry: world 7 =================
const jungleLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W7, bg: [['w7_jungle', 0, 0.1]], tiles: JUNGLE, water: ['w7_mud', 'w7_mud_a'], goal: 'custom', makeGoal: makeTreasure, look: JUNGLE_LOOK, ...o });
defLevel(31, jungleLevel({ name: tr('Ліани над болотом'), build: buildLevel31, mode: 'swing7', music: 'music_level1', winText: tr('Болото позаду!') }));
defLevel(32, jungleLevel({ name: tr('Пліт по річці'), build: buildLevel32, mode: 'raft7', music: 'music_level2', medal: [70, 90, 120], vehicle: 'w7_raft', vehicleScale: 0.5, vehicleDy: 2, rideSpeed: 280, rideText: '🌊',
  tiles: { ...JUNGLE, '#': ['w7_river', 'w7_riverdeep'], H: 'w7_grasstop' }, winText: tr('Річку подолано!') }));
defLevel(33, jungleLevel({ name: tr('Храм у джунглях'), build: buildLevel33, mode: 'temple7', music: 'music_level3', medal: [130, 180, 250],
  tiles: { ...JUNGLE, '#': ['w7_templetop', 'w7_temple'] }, winText: tr('Храм пройдено!') }));
defLevel(34, jungleLevel({ name: tr('Вулкан прокидається'), build: buildLevel34, mode: 'volcano7', music: 'music_level4', medal: [130, 180, 250], bg: [['w7_volcano', 0, 0.1]], ckTile: 'w7_basalt',
  tiles: { '#': ['w7_basalttop', 'w7_basalt'], '=': 'w7_ledge', S: 'w7_crust', D: 'w7_basalttop', H: 'w7_ledge', C: 'w7_basalt', G: 'w7_basalt', K: 'k5_spikes' }, lava: ['w7_lava', 'w7_lava_a'],
  winText: tr('Вулкан позаду!'), look: { tint: [0xffffff], haze: [0x2a0e10, 0.18], lip: [0xffa040, 0.9] } }));
defLevel(35, jungleLevel({ name: tr('Кам’яний Тотем'), build: buildLevel35, mode: 'temple7', music: 'music_level5', medal: [150, 210, 290], goal: 'portal',
  tiles: { ...JUNGLE, '#': ['w7_templetop', 'w7_temple'] }, winText: tr('Джунглі врятовано!') }));
for (let id = 31; id <= 35; id++) { const prep = LVL[id].prepare; LVL[id].prepare = (sc: LvScene) => { prep!(sc); w7Anims(sc); }; }
