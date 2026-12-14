// World 20 «Аквапарк» (levels 96-100), the last world. Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots,
// clearShots, bossBase, bossDown, makeTreasure) and adds:
//  - the water pistol: every hit also shoots a jet; the tank on the pistol shows the water left, a shower fills it;
//  - slides with taps: on a chute you ride by yourself, the attack button turns the tap of the next fork;
//  - the wave pool: in a ring you stay on the water, the waves lift you 2 rows and drop you again;
//  - foam: the jet eats foam blocks, near a foam cannon they grow back.
// No word hints: only colours, arrows and animation. Art is baked in the studio (2d-video engine/aqualevel.js → assets/w20_*).
import { WORLDS } from '../../engine/core';
import { LVL } from '../shared/types';
import type { LvLevel, LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel96, buildLevel97, buildLevel98, buildLevel99, buildLevel100 } from './levels';

WORLDS.push({ name: tr('Аквапарк') });
const W20 = ['w20_sky', 'w20_pooltop', 'w20_pool', 'w20_decktop', 'w20_deck', 'w20_ledge', 'w20_ladder', 'w20_water', 'w20_pistol', 'w20_ring',
  'w20_valve', 'w20_wmach', 'w20_foam', 'w20_cannon', 'w20_frog', 'w20_octo', 'w20_otter', 'w20_pel', 'w20_ball', 'w20_wball', 'w20_shark'];
const AQ_POOLT = { '#': ['w20_pooltop', 'w20_pool'], '=': 'w20_ledge', S: 'w20_pool', D: 'w20_decktop', H: 'w20_deck', C: 'w20_deck' };
const AQ_DECKT = { '#': ['w20_decktop', 'w20_deck'], '=': 'w20_ledge', S: 'w20_pool', D: 'w20_decktop', H: 'w20_deck', C: 'w20_deck' };
const AQ_LOOK = { tint: [0xffffff], haze: [0x2a6a8a, 0.1], lip: [0xffffff, 0.85] };

// ================= registry: world 20 =================
function aqAnims(sc: LvScene) {
  if (sc.textures.exists('w20_water') && !sc.anims.exists('w20_water')) sc.anims.create({ key: 'w20_water', frames: sc.anims.generateFrameNumbers('w20_water', {}), frameRate: 6, repeat: -1 });
}
type AqLevelOpts = Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>;
const aqLevel = (o: AqLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W20, tiles: AQ_POOLT, bg: [['w20_sky', 0, 0.25]], water: ['w20_water', 'w20_water'], goal: 'custom', makeGoal: makeTreasure, look: AQ_LOOK, mode: 'aqua', ...o });
for (const [id, o] of [
  [96, { name: tr('Вежа гірок'), build: buildLevel96, tiles: AQ_DECKT, music: 'music_level1', winText: tr('Вежу пройдено!') }],
  [97, { name: tr('Гірка з кранами'), build: buildLevel97, tiles: AQ_DECKT, music: 'music_level2', winText: tr('Усі крани правильно!') }],
  [98, { name: tr('Хвильовий басейн'), build: buildLevel98, music: 'music_level3', winText: tr('Хвилю впіймано!') }],
  [99, { name: tr('Пінна вечірка'), build: buildLevel99, tiles: AQ_DECKT, music: 'music_level4', winText: tr('Піну розчищено!') }],
  [100, { name: tr('Акула-Задира'), build: buildLevel100, music: 'music_level5', medal: [150, 210, 290], winText: tr('Аквапарк врятовано!') }],
] as [number, AqLevelOpts][]) { defLevel(id, aqLevel(o)); const prep = LVL[id].prepare; LVL[id].prepare = (sc: LvScene) => { prep!(sc); aqAnims(sc); }; }
