// World 12 «Іграшкова кімната» (levels 56-60). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, bossBase, bossDown, stompCheck)
// and adds: a big book that a sword hit opens into a bridge, bricks the hero places himself (a bag holds three), an RC car
// the hero drives under a gate onto its floor button, a pogo spring that always bounces (jump at the landing = high bounce),
// wind-up soldiers, beach balls, jacks-in-the-box, spinning tops and the boss Plush Bear on his toy chest.
// No word hints: only icons and animation. Art is baked in the studio (2d-video engine/toylevel.js → assets/w12_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel56, buildLevel57, buildLevel58, buildLevel59, buildLevel60 } from './levels';

WORLDS.push({ name: tr('Іграшкова кімната') });
const W12 = ['w12_room', 'w12_lair', 'w12_floor', 'w12_floord', 'w12_book', 'w12_bookb', 'w12_bookg', 'w12_block', 'w12_box', 'w12_brickr', 'w12_brickb',
  'w12_bricky', 'w12_brickg', 'w12_bigbook', 'w12_bag', 'w12_car', 'w12_remote', 'w12_button', 'w12_gate', 'w12_pogo', 'w12_soldier', 'w12_ball',
  'w12_jack', 'w12_top', 'w12_bear', 'w12_pillow', 'w12_fluff'];
const TOY = { '#': ['w12_floor', 'w12_floord'], '=': 'w12_book', S: 'w12_block', C: 'w12_bookb', D: 'w12_bookg', H: 'w12_box', G: 'w12_block' };
const TOY_LOOK = { tint: [0xffffff], haze: [0x2e2846, 0.12], lip: [0xfff0c8, 0.9] };

// ================= registry: world 12 =================
const toyLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W12, tiles: TOY, bg: [['w12_room', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: TOY_LOOK, ckTile: 'w12_block', ...o });
defLevel(56, toyLevel({ name: tr('Книжкова полиця'), build: buildLevel56, mode: 'books', music: 'music_level1', winText: tr('Полицю пройдено!') }));
defLevel(57, toyLevel({ name: tr('Конструктор'), build: buildLevel57, mode: 'bricks', music: 'music_level2', winText: tr('Збудовано!') }));
defLevel(58, toyLevel({ name: tr('Машинка на пульті'), build: buildLevel58, mode: 'rc', music: 'music_level3', winText: tr('Приїхали!') }));
defLevel(59, toyLevel({ name: tr('Пружинка-стрибунець'), build: buildLevel59, mode: 'pogo', medal: [90, 130, 180], music: 'music_level4', winText: tr('Допригали!') }));
defLevel(60, toyLevel({ name: tr('Плюшевий Ведмідь'), build: buildLevel60, mode: 'bricks', bg: [['w12_lair', 0, 0.25]], medal: [150, 210, 290], music: 'music_level5', winText: tr('Кімнату врятовано!') }));
