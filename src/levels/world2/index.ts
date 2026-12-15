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
  water: ['tile_water', 'water'], music: 'music_level1', makeGoal: makeBonfire, winText: tr('Ніч минула!'),
  look: { tint: [0xffffff, 0x4a5888, 0x3a4878], haze: [0x0a0c30, 0.3], lip: [0xb8d8ff, 0.8] } });
defLevel(7, { name: tr('Підводний острів'), build: buildLevel7, mode: 'swim', medal: [120, 170, 230],
  bg: [['w2_sea', 0, 0.03], ['w2_kelp', 0, 0.3]], tiles: { '#': ['isle_sandtop', 'isle_sand'], '=': 'isle_rock', S: 'isle_rock', D: 'isle_sand', H: 'isle_sand', C: 'isle_rock' },
  water: ['isle_water', 'water2'], music: 'music_level2', makeGoal: makeTreasure, winText: tr('Скарб знайдено!'), ckTile: 'isle_rock',
  look: { tint: [0xffffff, 0xd8f0ff], haze: [0x0a3a70, 0.18], lip: [0xfff4c0, 0.9] } });
defLevel(8, { name: tr('Павуча втеча'), build: buildLevel8, mode: 'chase', medal: [70, 85, 110],
  bg: [['cave_wall', 0, 0.05], ['cave_mid', 0, 0.3]], tiles: { '#': ['cave_stonetop', 'cave_stone'], '=': 'cave_scaffold', S: 'cave_ore', D: 'cave_scaffold', H: 'cave_stone', C: 'cave_ceil' },
  water: ['cave_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Павуки відстали!'), lazy: [],
  look: { tint: [0x8a8e9c, 0x6a6e80], haze: [0x05060c, 0.34], lip: [0xb8f07a, 0.95] } });
defLevel(9, { name: tr('Лавовий серфінг'), build: buildLevel9, mode: 'surf', medal: [75, 95, 130],
  bg: [['lava_sky', 0, 0.03], ['lava_far', 0, 0.12], ['lava_mid', 0, 0.35]], tiles: { '#': ['lava_racktop', 'lava_rack'], '=': 'lava_basalt', S: 'lava_brick', D: 'lava_racktop', H: 'lava_rack' },
  lava: ['lava_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Лаву подолано!'),
  look: { tint: [0xb08a80, 0x9a6a60, 0x7a4a46], haze: [0x2a0604, 0.34], lip: [0xffc070, 0.95] } });
defLevel(10, { name: tr('Політ на Фантомі'), build: buildLevel10, mode: 'fly', medal: [100, 140, 190],
  bg: [['w2_storm', 0, 0.03], ['w2_clouds', 0, 0.3]], tiles: { '#': ['castle_stonetop', 'castle_stone'], '=': 'castle_stone', S: 'castle_stone', D: 'castle_stone', H: 'castle_stone' },
  water: ['tile_water', 'water'], music: 'music_level5', winText: tr('Гроза минула!'), ckTile: 'castle_stone',
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'lava_portal').setOrigin(0.5, 0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xb8f0ff); txt(sc, x, 120, tr('Додому!'), 18, '#9ff6ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xc8c8e0], haze: [0x1a1838, 0.12], lip: [0xe4ecff, 0.95] } });
