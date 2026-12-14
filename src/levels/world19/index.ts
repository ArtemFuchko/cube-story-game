// World 19 «Хелоуін» (levels 91-95). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, lightTexture) and adds two mechanics:
//  - the pumpkin lantern: touch the screen (or move the mouse) to aim its beam; sleeping ghosts in the beam wake up
//    and become steps for a moment, bats in the beam fall asleep;
//  - out of the body: ▼ sends the ghost out; it flies through stone and gates, enemies can't touch it, it presses the
//    blue ghost buttons that lift the gates; a candle over the sleeping body melts, then the ghost flies back.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/halloweenlevel.js → assets/w19_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel91, buildLevel92, buildLevel93, buildLevel94, buildLevel95 } from './levels';

WORLDS.push({ name: tr('Хелоуін') });
const W19 = ['w19_sky', 'w19_house', 'w19_soiltop', 'w19_soil', 'w19_ledge', 'w19_hay', 'w19_pbox', 'w19_stone', 'w19_boardtop', 'w19_board', 'w19_bricktop', 'w19_brick', 'w19_beam',
  'w19_door', 'w19_candy', 'w19_lantern', 'w19_gstep', 'w19_candle', 'w19_gbtn', 'w19_gate', 'w19_scare', 'w19_bat', 'w19_spider', 'w19_skel',
  'w19_king', 'w19_rollp', 'w19_vine', 'w19_vwarn'];
const PUMPKIN = { '#': ['w19_soiltop', 'w19_soil'], '=': 'w19_ledge', S: 'w19_stone', D: 'w19_soiltop', H: 'w19_hay', C: 'w19_soil' };
const HOUSE = { '#': ['w19_bricktop', 'w19_brick'], '=': 'w19_beam', S: 'w19_brick', D: 'w19_boardtop', H: 'w19_pbox', C: 'w19_board' };
const HW_LOOK = { tint: [0xffffff, 0xe8e0ff], haze: [0x1a1030, 0.22], lip: [0xffc870, 0.85] };

// ================= registry: world 19 =================
const hwLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W19, tiles: PUMPKIN, bg: [['w19_sky', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: HW_LOOK, mode: 'hallow', ...o });
defLevel(91, hwLevel({ name: tr('Цукерка чи капость'), build: buildLevel91, music: 'music_level1', winText: tr('Цукерок повне відерце!') }));
defLevel(92, hwLevel({ name: tr('Ліхтар-гарбуз'), build: buildLevel92, lantern: true, music: 'music_level2', winText: tr('Привиди допомогли!') }));
defLevel(93, hwLevel({ name: tr('Вийди з тіла'), build: buildLevel93, ghost: true, music: 'music_level3', winText: tr('Усі грати відкрито!') }));
defLevel(94, hwLevel({ name: tr('Горище і підвал'), build: buildLevel94, lantern: true, ghost: true, tiles: HOUSE, bg: [['w19_house', 0, 0.3]], music: 'music_level4', winText: tr('Будинок пройдено!') }));
defLevel(95, hwLevel({ name: tr('Гарбузовий Король'), build: buildLevel95, lantern: true, ghost: true, dark: true, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Хелоуін врятовано!') }));
