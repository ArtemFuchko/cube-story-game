// World 1: level registry (background layers [texture, y offset, parallax], tiles per grid char, music, goal).
import { EXT_ENTS, LVL } from '../shared/types';
import './boss';
import { buildLevel1, buildLevel2, buildLevel3, buildLevel4, buildLevel5 } from './maps';
import { w1Bats, w1Chickens, w1Crabs, w1LavaFx, w1Torches } from './ambient';

// level 2: the ship mast behind the hero (decor)
EXT_ENTS.mast = (sc, x, y) => sc.add.image(x, y, 'isle_mast').setOrigin(60 / 320, 990 / 1000).setScale(0.62).setDepth(1);

Object.assign(LVL, {
  1: { build: buildLevel1, bg: [['l1_sky', 0, 0.05], ['l1_far', 0, 0.2], ['l1_near', -38, 0.45]], ambient: w1Chickens, tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
    water: ['tile_water', 'water'], music: 'music_level1', goal: 'chicken', winText: tr('Курочку врятовано!') },
  2: { build: buildLevel2, bg: [['l2_sky', 0, 0.03], ['l2_far', 0, 0.12], ['l2_near', -38, 0.4]], ambient: w1Crabs, tiles: { '#': ['isle_sandtop', 'isle_sand'], '=': 'isle_pier', S: 'isle_rock', D: 'tile_plank', H: 'isle_hull' },
    water: ['isle_water', 'water2'], music: 'music_level2', goal: 'raft', winText: tr('Острів пройдено!') },
  3: { build: buildLevel3, bg: [['l3_sky', 0, 0.05], ['l3_far', 0, 0.2], ['l3_near', -38, 0.45]], ambient: w1Bats, tiles: { '#': ['cave_stonetop', 'cave_stone'], '=': 'cave_scaffold', S: 'cave_ore', D: 'cave_scaffold', H: 'cave_stone', C: 'cave_ceil' },
    water: ['cave_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Печеру пройдено!') },
  4: { build: buildLevel4, bg: [['l4_sky', 0, 0.03], ['l4_far', 0, 0.12], ['l4_near', -38, 0.35]], ambient: w1LavaFx, tiles: { '#': ['lava_racktop', 'lava_rack'], '=': 'lava_basalt', S: 'lava_brick', D: 'lava_racktop', H: 'lava_rack' },
    lava: ['lava_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Портал додому відкрито!') },
  5: { build: buildLevel5, bg: [['l5_sky', 0, 0.03], ['l5_far', 0, 0.12], ['l5_near', -38, 0.4]], ambient: w1Torches, tiles: { '#': ['castle_stonetop', 'castle_stone'], '=': 'castle_balcony', S: 'castle_stone', D: 'castle_carpet', H: 'castle_stone', C: 'castle_stone', K: 'castle_spikes' },
    water: ['tile_water', 'water'], music: 'music_level5', goal: 'secret', winText: tr('Замок звільнено!') },
} satisfies typeof LVL);
