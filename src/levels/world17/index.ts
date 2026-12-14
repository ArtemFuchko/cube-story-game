// World 17 «Країна снів» (levels 81-85). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, makeTreasure). Mechanics: sleepy sheep carry Sava over wide pits (81), a fall through the dream
// where you only steer left and right (82), a moon button that swaps the dream and the waking platforms (83, new),
// a room that turns 90° every few seconds (84, new) and the boss Night Nightmare (85): hit a pillow, the feathers
// make him sneeze, and only then can he be hit. No word hints: only colours, icons and animation.
// Art is baked in the studio (2d-video engine/dreamlevel.js → assets/w17_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel81, buildLevel82, buildLevel83, buildLevel84, buildLevel85 } from './levels';

WORLDS.push({ name: tr('Країна снів') });
const W17 = ['w17_dream', 'w17_fall', 'w17_room', 'w17_cloudtop', 'w17_cloud', 'w17_quilttop', 'w17_quilt', 'w17_ledge', 'w17_star', 'w17_floortop', 'w17_floor', 'w17_drawer', 'w17_shelf',
  'w17_dplat', 'w17_rplat', 'w17_moonbtn', 'w17_turn', 'w17_fence', 'w17_bed', 'w17_sheep', 'w17_walker', 'w17_alarm', 'w17_wave', 'w17_bat', 'w17_blot', 'w17_thunder',
  'w17_pillow', 'w17_feather', 'w17_dstar', 'w17_boss', 'w17_peek'];
const DREAM = { '#': ['w17_cloudtop', 'w17_cloud'], '=': 'w17_ledge', S: 'w17_quilt', D: 'w17_quilttop', H: 'w17_star', C: 'w17_cloud' };
const BEDROOM = { '#': ['w17_floortop', 'w17_floor'], '=': 'w17_shelf', S: 'w17_drawer', D: 'w17_floortop', H: 'w17_drawer', C: 'w17_drawer' };
const DREAM_LOOK = { tint: [0xffffff], haze: [0x1a1440, 0.22], lip: [0xd8c8ff, 0.9] };
const ROOM_LOOK = { tint: [0xffffff], haze: [0x1a1030, 0.2], lip: [0xffd8a0, 0.85] };

// ================= registry: world 17 =================
const dreamLevel = (o: Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>): LvLevel => ({ medal: [120, 170, 230], lazy: W17, tiles: DREAM, bg: [['w17_dream', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: DREAM_LOOK, ...o });
defLevel(81, dreamLevel({ name: tr('Рахуємо овечок'), build: buildLevel81, mode: 'sheep', music: 'music_level1', winText: tr('Усіх овечок пораховано!') }));
defLevel(82, dreamLevel({ name: tr('Падіння крізь сон'), build: buildLevel82, mode: 'dfall', medal: [45, 55, 75], bg: [['w17_fall', 0, 0]], music: 'music_level2', winText: tr('М’яке приземлення!') }));
defLevel(83, dreamLevel({ name: tr('Сон і ява'), build: buildLevel83, mode: 'dswap', swapBg: true, music: 'music_level3', winText: tr('Прокинувся!') }));
defLevel(84, dreamLevel({ name: tr('Кімната-обертайка'), build: buildLevel84, mode: 'droom', tiles: BEDROOM, bg: [['w17_room', 0, 0.2]], look: ROOM_LOOK, medal: [130, 180, 250], music: 'music_level4', winText: tr('Кімнату пройдено!') }));
defLevel(85, dreamLevel({ name: tr('Нічний Кошмар'), build: buildLevel85, mode: 'dboss', tiles: BEDROOM, bg: [['w17_room', 0, 0.2]], look: ROOM_LOOK, medal: [150, 210, 290], goal: 'portal', music: 'music_level5', winText: tr('Сни знову солодкі!') }));
