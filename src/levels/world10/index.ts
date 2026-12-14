// World 10 «Динозаври» (levels 46-50). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, makeTreasure) and adds: geysers that throw the hero up to a higher tier, riding a diplodocus
// (the hero raises and lowers its neck), a T-Rex chase where every step sends a wave along the ground,
// carrying an egg to its nest (no sword while carrying), and the boss T-Rex King who is beaten with geysers.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/dinolevel.js → assets/w10_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel46, buildLevel47, buildLevel48, buildLevel49, buildLevel50 } from './levels';
import { makeNest } from './mechanics';

WORLDS.push({ name: tr('Динозаври') });
const W10 = ['w10_sky', 'w10_mid', 'w10_lair', 'w10_sandtop', 'w10_sand', 'w10_fossil', 'w10_springtop', 'w10_spring', 'w10_vent', 'w10_ledge', 'w10_bone',
  'w10_gey', 'w10_diplo', 'w10_neck', 'w10_compy', 'w10_raptor', 'w10_ptero', 'w10_egg', 'w10_nest', 'w10_heart', 'w10_rex', 'w10_king', 'w10_wave', 'w10_rock'];
const DINO = { '#': ['w10_sandtop', 'w10_sand'], '=': 'w10_ledge', S: 'w10_spring', D: 'w10_springtop', H: 'w10_bone', C: 'w10_fossil' };
const DINO_LOOK = { tint: [0xffffff, 0xffffff], haze: [0xe8a070, 0.06], lip: [0xffe6a8, 0.9] };

// ================= registry: world 10 =================
const dinoLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W10, tiles: DINO, bg: [['w10_sky', 0, 0.05], ['w10_mid', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: DINO_LOOK, mode: 'geyser', ...o });
defLevel(46, dinoLevel({ name: tr('Долина гейзерів'), build: buildLevel46, music: 'music_level1', winText: tr('Долину пройдено!') }));
defLevel(47, dinoLevel({ name: tr('Шия диплодока'), build: buildLevel47, mode: 'neck', medal: [95, 105, 130], music: 'music_level2', winText: tr('Доїхали!') }));
defLevel(48, dinoLevel({ name: tr('Тупіт Ті-Рекса'), build: buildLevel48, mode: 'stomp', medal: [90, 105, 130], chaseSpeed: 150, music: 'music_level3', winText: tr('Ті-Рекс відстав!') }));
defLevel(49, dinoLevel({ name: tr('Яйце додому'), build: buildLevel49, mode: 'egg', makeGoal: makeNest, music: 'music_level4', winText: tr('Яйце вдома!') }));
defLevel(50, dinoLevel({ name: tr('Логово Ті-Рекса'), build: buildLevel50, bg: [['w10_sky', 0, 0.05], ['w10_lair', 0, 0.3]], music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Динозаврів врятовано!') }));
