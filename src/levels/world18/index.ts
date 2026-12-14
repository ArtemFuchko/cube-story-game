// World 18 «Римляни» (levels 86-90). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, updatePlats, bossBase, bossDown, makeTreasure)
// and adds: aqueduct sluices that the sword opens and closes (water turns mill wheels, lifts go up, waterfalls stop),
// the testudo squad (hold ▼ to raise the shields against arrows, keep them forward against rams), a two-lane chariot race,
// roofs and tunnels with Roman foes, and the boss Bronze Colossus who gets stuck in the arena hatches.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/romelevel.js → assets/w18_*).
import { ROWS, TILE, WORLDS } from '../../engine/core';
import type { LvLevel, LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { rmSpr } from './mechanics';
import { buildLevel86, buildLevel87, buildLevel88, buildLevel89, buildLevel90 } from './levels';

WORLDS.push({ name: tr('Римляни') });
const W18 = ['w18_sky', 'w18_mid', 'w18_circus', 'w18_arena', 'w18_stonetop', 'w18_stone', 'w18_brick', 'w18_road', 'w18_rooftop',
  'w18_marble', 'w18_capital', 'w18_chantop', 'w18_chandry', 'w18_arch', 'w18_tufa', 'w18_grate', 'w18_asandtop', 'w18_asand', 'w18_hatch',
  'w18_hatchopen', 'w18_track', 'w18_finish', 'w18_sluice', 'w18_pour', 'w18_wheel', 'w18_lift', 'w18_legion', 'w18_shield', 'w18_arrow', 'w18_ram', 'w18_chariot',
  'w18_rivalb', 'w18_rivalg', 'w18_cones', 'w18_laurel', 'w18_amphora', 'w18_goose', 'w18_dummy', 'w18_catapult', 'w18_melon', 'w18_splat', 'w18_lion', 'w18_boss',
  'w18_disc', 'w18_wave'];
const ROME = { '#': ['w18_stonetop', 'w18_stone'], '=': 'w18_marble', D: 'w18_capital', H: 'w18_brick', C: 'w18_arch', I: 'w18_chandry', G: 'w18_grate' };
const ROME_LOOK = { tint: [0xffffff, 0xffffff], haze: [0xf0d8b0, 0.05], lip: [0xfff0c8, 0.9] };
const makeFinish = (sc: LvScene, x: number, y: number) => {
  for (let r = 9; r < ROWS; r++) sc.add.image(x, r * TILE + TILE / 2, 'w18_finish').setDisplaySize(TILE, TILE).setDepth(2);
  sc.add.rectangle(x, y - 120, 10, 240, 0xd8c8a8).setStrokeStyle(4, 0x1c1420).setDepth(2);
  return rmSpr(sc, x, y - 250, 'w18_laurel', 0, 1.4).setDepth(2);
};

// ================= registry: world 18 =================
const ROOF_T = { ...ROME, '#': ['w18_road', 'w18_stone'], D: 'w18_rooftop', C: 'w18_tufa', G: 'w18_grate' };
const romeLevel = (o: Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>): LvLevel => ({ medal: [120, 170, 230], lazy: W18, tiles: ROME, bg: [['w18_sky', 0, 0.05], ['w18_mid', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: ROME_LOOK, mode: 'rome', ...o });
defLevel(86, romeLevel({ name: tr('Акведук'), build: buildLevel86, mode: 'aqueduct', music: 'music_level1', winText: tr('Вода тече!') }));
defLevel(87, romeLevel({ name: tr('Стрій «Черепаха»'), build: buildLevel87, mode: 'testudo', tiles: { ...ROME, '#': ['w18_road', 'w18_stone'] }, music: 'music_level2', winText: tr('Стрій пройшов!') }));
defLevel(88, romeLevel({ name: tr('Перегони колісниць'), build: buildLevel88, mode: 'race', medal: [45, 60, 90], tiles: { ...ROME, '#': ['w18_track', 'w18_stone'] }, bg: [['w18_circus', 0, 0.3]], makeGoal: makeFinish, music: 'music_level3', winText: tr('Перше місце!') }));
defLevel(89, romeLevel({ name: tr('Дахи й підземні ходи'), build: buildLevel89, tiles: ROOF_T, music: 'music_level4', winText: tr('Рим пройдено!') }));
defLevel(90, romeLevel({ name: tr('Бронзовий Колос'), build: buildLevel90, tiles: { ...ROME, '#': ['w18_asandtop', 'w18_asand'] }, bg: [['w18_sky', 0, 0.05], ['w18_arena', 0, 0.3]], music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Рим врятовано!') }));
