// World 4 «Небо і Енд» (levels 16-20). Art: assets/w4_*.
import { WORLDS } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import { txt } from '../../ui/ui';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel16, buildLevel17, buildLevel18, buildLevel19, buildLevel20 } from './levels';

// ================= world 4: Небо і Енд =================
WORLDS.push({ name: tr('Небо і Енд') });

// ================= registry =================
const W4 = ['w4_ender_angry', 'w4_sky', 'w4_isles', 'w4_desert', 'w4_dunes', 'w4_tower', 'w4_void', 'w4_sandtop', 'w4_sandbrick', 'w4_hiero', 'w4_endtop', 'w4_end', 'w4_obsidian', 'w4_cloud', 'w4_pad', 'w4_ender', 'w4_wings', 'w4_dragon', 'w4_dragon_land', 'w2_phantom'];
defLevel(16, { name: tr('Острови в небі'), build: buildLevel16, mode: 'lowgrav', medal: [110, 160, 220], lazy: W4,
  bg: [['w4_sky', 0, 0.03], ['w4_isles', 0, 0.25]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'w4_cloud', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Острови пройдено!'), look: { tint: [0xffffff, 0xf0f8ff], haze: [0xffffff, 0.1], lip: [0xd8ff9a, 0.9] } });
defLevel(17, { name: tr('Піраміда'), build: buildLevel17, mode: 'lowgrav', grav: 1, modeText: tr('Обережно, пастки! Важелі відчиняють двері'), medal: [120, 170, 230], lazy: W4,
  bg: [['w4_desert', 0, 0.03], ['w4_dunes', 0, 0.25]], tiles: { '#': ['w4_sandtop', 'w4_sandbrick'], '=': 'w4_sandbrick', S: 'w4_hiero', D: 'w4_sandbrick', H: 'w4_sandbrick', C: 'w4_sandbrick', K: 'k5_spikes', G: 'w4_hiero' },
  water: ['tile_water', 'water'], music: 'music_level3', goal: 'custom', makeGoal: makeTreasure, winText: tr('Скарб фараона твій!'), look: { tint: [0xffffff, 0xf8eed8], haze: [0xfff0c8, 0.12], lip: [0xfff4c0, 0.9] } });
defLevel(18, { name: tr('Вежа порталів'), build: buildLevel18, mode: 'lowgrav', grav: 1, modeText: tr('Стань на портал!'), medal: [110, 160, 220], lazy: W4, platTex: 'w4_obsidian',
  bg: [['w4_tower', 0, 0.05]], tiles: { '#': ['w4_obsidian', 'w4_obsidian'], '=': 'w4_obsidian', S: 'w4_obsidian', D: 'w4_obsidian', H: 'w4_obsidian', C: 'w4_obsidian' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'portal', winText: tr('Вежу пройдено!'), look: { tint: [0xffffff], haze: [0x10061c, 0.2], lip: [0xe0a0ff, 0.95] } });
defLevel(19, { name: tr('Політ на крилах'), build: buildLevel19, mode: 'glide', storm: false, medal: [90, 120, 160], lazy: W4, ckTile: 'w4_obsidian',
  bg: [['w4_sky', 0, 0.03], ['w4_isles', 0, 0.25]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'w4_cloud', S: 'w4_obsidian', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', winText: tr('Ти долетів!'),
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'n4_portal').setOrigin(0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xe0b0ff); txt(sc, x, 120, tr('До Енду!'), 18, '#e0b8ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xf0f8ff], haze: [0xffffff, 0.1], lip: [0xd8ff9a, 0.9] } });
defLevel(20, { name: tr('Тіньовий Дракон'), build: buildLevel20, mode: 'lowgrav', grav: 0.85, modeText: tr('Енд! Тут живе Тіньовий Дракон'), medal: [150, 210, 290], lazy: W4, platTex: 'w4_end',
  bg: [['w4_void', 0, 0.05]], tiles: { '#': ['w4_endtop', 'w4_end'], '=': 'w4_end', S: 'w4_obsidian', D: 'w4_endtop', H: 'w4_end' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'portal', winText: tr('Енд звільнено!'), look: { tint: [0xffffff], haze: [0x8a6ab8, 0.32], lip: [0xfffbd0, 0.95] } });   // a lighter violet haze: the void was too dark for the enders
