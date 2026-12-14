// World 15 «Зачарований ліс» (levels 71-75). Two new mechanics: potions change the hero's size (big: smashes cracked
// walls and stomps foes, small: runs through one-row root tunnels) and swap magic (tap a rune stone or a foe and you
// trade places with it). Also walking trees (their crowns are moving platforms), four forest foes and the boss
// Dragon-Wizard. No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/forestlevel.js → assets/w15_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel71, buildLevel72, buildLevel73, buildLevel74, buildLevel75 } from './levels';

WORLDS.push({ name: tr('Зачарований ліс') });
const W15 = ['w15_far', 'w15_mid', 'w15_mosstop', 'w15_soil', 'w15_root', 'w15_crack', 'w15_rune', 'w15_stonetop', 'w15_mushcap', 'w15_branch',
  'w15_tree', 'w15_stump', 'w15_shroom', 'w15_spore', 'w15_fly', 'w15_vine', 'w15_pgrow', 'w15_pshrink', 'w15_stone', 'w15_ring', 'w15_speck', 'w15_leaf',
  'w15_wiz', 'w15_circle', 'w15_orbb', 'w15_orbs', 'w15_orbf', 'w14_tap'];
const FOREST = { '#': ['w15_mosstop', 'w15_soil'], '=': 'w15_branch', S: 'w15_soil', D: 'w15_mushcap', H: 'w15_rune', C: 'w15_root' };
const TOWER = { '#': ['w15_stonetop', 'w15_soil'], '=': 'w15_branch', S: 'w15_rune', D: 'w15_stonetop', H: 'w15_rune', C: 'w15_root' };
const FOREST_LOOK = { tint: [0xffffff, 0xffffff], haze: [0x1a1830, 0.16], lip: [0x8ade5c, 0.9] };

// ================= registry: world 15 =================
const forestLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [120, 170, 230], lazy: W15, tiles: FOREST, bg: [['w15_far', 0, 0.05], ['w15_mid', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: FOREST_LOOK, mode: 'forest', ...o });
defLevel(71, forestLevel({ name: tr('Ходячі дерева'), build: buildLevel71, music: 'music_level1', winText: tr('Ліс пройдено!') }));
defLevel(72, forestLevel({ name: tr('Зілля росту'), build: buildLevel72, music: 'music_level2', winText: tr('Ліс пройдено!') }));
defLevel(73, forestLevel({ name: tr('Чари обміну'), build: buildLevel73, swapMobs: true, music: 'music_level3', winText: tr('Ліс пройдено!') }));
defLevel(74, forestLevel({ name: tr('Корені й крони'), build: buildLevel74, swapMobs: true, medal: [140, 200, 270], music: 'music_level4', winText: tr('Ліс пройдено!') }));
defLevel(75, forestLevel({ name: tr('Дракон-Чарівник'), build: buildLevel75, swapMobs: true, tiles: TOWER, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Ліс врятовано!') }));
