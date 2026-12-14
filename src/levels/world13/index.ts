// World 13 «Цукеркова країна» (levels 61-65). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots,
// clearShots, bossBase, bossDown) and adds three mechanics, all in one mode: jelly trampolines (land on one and fly
// up 6 rows), the ice-cream bridge (take a cone, the attack button throws a scoop, the chocolate river freezes
// where it lands and melts again) and caramel walls (press toward one in the air to stick; a jump climbs,
// a jump while pressing away leaps off). Foes: jelly bears, candy snakes, cupcake hoppers. Boss: the Cake Fortress.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/candylevel.js → assets/w13_*).
import { WORLDS } from '../../engine/core';
import { LVL } from '../shared/types';
import type { LvLevel, LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel61, buildLevel62, buildLevel63, buildLevel64, buildLevel65 } from './levels';

WORLDS.push({ name: tr('Цукеркова країна') });
const W13 = ['w13_land', 'w13_castle', 'w13_caketop', 'w13_cake', 'w13_chocotop', 'w13_choco', 'w13_wafer', 'w13_caramel',
  'w13_ginger', 'w13_gingertop', 'w13_icing', 'w13_jelly', 'w13_frozen', 'w13_river', 'w13_bear', 'w13_snake', 'w13_cup', 'w13_splat',
  'w13_cone', 'w13_scoop', 'w13_cones', 'w13_fort', 'w13_candle', 'w13_fire', 'w13_wave', 'w13_cherry'];
// H is caramel: the only tile the hero sticks to
const CANDY = { '#': ['w13_caketop', 'w13_cake'], '=': 'w13_wafer', S: 'w13_choco', D: 'w13_chocotop', H: 'w13_caramel', C: 'w13_choco' };
const GINGER = { '#': ['w13_gingertop', 'w13_ginger'], '=': 'w13_icing', S: 'w13_ginger', D: 'w13_gingertop', H: 'w13_caramel', C: 'w13_ginger' };
const CANDY_LOOK = { tint: [0xffffff, 0xfff0f8], haze: [0x5a2a5a, 0.14], lip: [0xffe0f0, 0.9] };
const CASTLE_LOOK = { tint: [0xffffff, 0xf4e4e0], haze: [0x3a1828, 0.2], lip: [0xffe8f4, 0.9] };

// ================= registry: world 13 =================
const candyLevel = (o: Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>): LvLevel => ({ medal: [120, 170, 230], lazy: W13, tiles: CANDY, bg: [['w13_land', 0, 0.25]], water: ['w13_river', 'w13_river_a'], goal: 'custom', makeGoal: makeTreasure, look: CANDY_LOOK, mode: 'candy', ...o });
defLevel(61, candyLevel({ name: tr('Желейні батути'), build: buildLevel61, music: 'music_level1', winText: tr('Стрибнули аж до хмар!') }));
defLevel(62, candyLevel({ name: tr('Морозиво-міст'), build: buildLevel62, music: 'music_level2', winText: tr('Річку перейдено!') }));
defLevel(63, candyLevel({ name: tr('Карамельні стіни'), build: buildLevel63, music: 'music_level3', winText: tr('Стіни підкорено!') }));
defLevel(64, candyLevel({ name: tr('Пряниковий замок'), build: buildLevel64, tiles: GINGER, bg: [['w13_castle', 0, 0.3]], look: CASTLE_LOOK, music: 'music_level4', winText: tr('Замок пройдено!') }));
defLevel(65, candyLevel({ name: tr('Торт-фортеця'), build: buildLevel65, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Цукеркову країну врятовано!') }));
for (let id = 61; id <= 65; id++) {
  const prep = LVL[id].prepare;
  LVL[id].prepare = (sc: LvScene) => { prep!(sc); if (sc.textures.exists('w13_river') && !sc.anims.exists('w13_river_a')) sc.anims.create({ key: 'w13_river_a', frames: sc.anims.generateFrameNumbers('w13_river', {}), frameRate: 4, repeat: -1 }); };
}
