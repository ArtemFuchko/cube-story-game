// World 2 «Ніч» (levels 6-10). Art: 2d-video engine/worlds2.js → assets/w2_*.
import { WORLDS } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import { txt } from '../../ui/ui';
import './foes';
import { makeBonfire } from './mechanics';
import { makeTreasure } from '../shared/props';
import './boss';
import { buildLevel6, buildLevel7, buildLevel8, buildLevel9, buildLevel10 } from './levels';

// ================= world 2: Ніч =================
WORLDS.push({ name: tr('Ніч') });

defLevel(6, { name: tr('Нічне село'), build: buildLevel6, mode: 'night', medal: [110, 160, 220],
  bg: [['w2_nsky', 0, 0.03], ['bg_hills', 0, 0.2], ['bg_village', -70, 0.45]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level1', goal: 'custom', makeGoal: makeBonfire, winText: tr('Ніч минула!'),
  look: { tint: [0xffffff, 0x4a5888, 0x3a4878], haze: [0x0a0c30, 0.3], lip: [0xb8d8ff, 0.8] } });
defLevel(7, { name: tr('Підводний острів'), build: buildLevel7, mode: 'swim', medal: [120, 170, 230],
  bg: [['w2_sea', 0, 0.03], ['w2_kelp', 0, 0.3]], tiles: { '#': ['i2_sandtop', 'i2_sand'], '=': 'i2_rock', S: 'i2_rock', D: 'i2_sand', H: 'i2_sand', C: 'i2_rock' },
  water: ['i2_water', 'water2'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Скарб знайдено!'), ckTile: 'i2_rock',
  look: { tint: [0xffffff, 0xd8f0ff], haze: [0x0a3a70, 0.18], lip: [0xfff4c0, 0.9] } });
defLevel(8, { name: tr('Павуча втеча'), build: buildLevel8, mode: 'chase', medal: [70, 85, 110],
  bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'c3_scaffold', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
  water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Павуки відстали!'), lazy: [],
  look: { tint: [0x8a8e9c, 0x6a6e80], haze: [0x05060c, 0.34], lip: [0xb8f07a, 0.95] } });
defLevel(9, { name: tr('Лавовий серфінг'), build: buildLevel9, mode: 'surf', medal: [75, 95, 130],
  bg: [['n4_sky', 0, 0.03], ['n4_far', 0, 0.12], ['n4_mid', 0, 0.35]], tiles: { '#': ['n4_racktop', 'n4_rack'], '=': 'n4_basalt', S: 'n4_brick', D: 'n4_racktop', H: 'n4_rack' },
  lava: ['n4_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Лаву подолано!'),
  look: { tint: [0xb08a80, 0x9a6a60, 0x7a4a46], haze: [0x2a0604, 0.34], lip: [0xffc070, 0.95] } });
defLevel(10, { name: tr('Політ на Фантомі'), build: buildLevel10, mode: 'fly', medal: [100, 140, 190],
  bg: [['w2_storm', 0, 0.03], ['w2_clouds', 0, 0.3]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_stone', S: 'k5_stone', D: 'k5_stone', H: 'k5_stone' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'custom', winText: tr('Гроза минула!'), ckTile: 'k5_stone',
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'n4_portal').setOrigin(0.5, 0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xb8f0ff); txt(sc, x, 120, tr('Додому!'), 18, '#9ff6ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xc8c8e0], haze: [0x1a1838, 0.12], lip: [0xe4ecff, 0.95] } });
