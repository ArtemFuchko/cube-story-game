// World 3 «Зима» (levels 11-15). Art: assets/w3_*.
import { WORLDS } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import { txt } from '../../ui/ui';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel11, buildLevel12, buildLevel13, buildLevel14, buildLevel15 } from './levels';

// ================= world 3: Зима =================
WORLDS.push({ name: tr('Зима') });

// ================= registry =================
const W3 = ['w3_board', 'w3_sky', 'w3_pines', 'w3_snowtop', 'w3_snow', 'w3_ice', 'w3_icecrack', 'w3_rail', 'w3_sled', 'w3_cart'];
const SNOW = { '#': ['w3_snowtop', 'w3_snow'], '=': 'w3_ice', S: 'tile_stone', D: 'w3_snowtop', H: 'w3_snow', I: 'w3_ice', C: 'tile_stone' };
const WINTER_LOOK = { tint: [0xffffff, 0xeef4ff], haze: [0xe8f4ff, 0.14], lip: [0xffffff, 0.95] };
defLevel(11, { name: tr('Сноуборд з гори'), build: buildLevel11, mode: 'ride', medal: [60, 75, 100], lazy: W3, vehicle: 'w3_board', vehicleScale: 0.72, vehicleDy: -2, rideSpeed: 300,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: SNOW, water: ['tile_water', 'water'], music: 'music_level1', goal: 'custom', makeGoal: makeTreasure, winText: tr('З гори з вітерцем!'), look: WINTER_LOOK });
defLevel(12, { name: tr('Крижане озеро'), build: buildLevel12, mode: 'ice', medal: [110, 160, 220], lazy: W3,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: SNOW, water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Озеро пройдено!'), look: WINTER_LOOK });
defLevel(13, { name: tr('Вагонетка в шахті'), build: buildLevel13, mode: 'ride', medal: [65, 80, 110], lazy: W3, vehicle: 'w3_cart', vehicleAnim: 'w_cart', vehicleScale: 0.62, vehicleDy: 8, rideSpeed: 320, rideText: tr('Тримайся! Пригинайся під балками ▼'),
  bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'w3_rail', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
  water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Шахту пройдено!'), look: { tint: [0x9a8a7c, 0x7a6a5e], haze: [0x0c0804, 0.3], lip: [0xffd890, 0.9] } });
defLevel(14, { name: tr('Тиха фортеця'), build: buildLevel14, mode: 'stealth', medal: [120, 170, 240], lazy: W3,
  bg: [['k5_sky', 0, 0.03], ['k5_hall', 0, 0.25]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_balcony', S: 'k5_stone', D: 'k5_carpet', H: 'k5_stone', C: 'k5_stone', K: 'k5_spikes' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'custom', winText: tr('Тебе ніхто не помітив!'),
  makeGoal(sc: LvScene, x: number, y: number) { const c = sc.add.image(x, y - 40, 'zcrown').setScale(1.1).setDepth(3); sc.tweens.add({ targets: c, y: c.y - 10, yoyo: true, repeat: -1, duration: 700 }); txt(sc, x, y - 140, tr('Корона!'), 18, '#ffd23f', 5).setDepth(3); return c; },
  look: { tint: [0x6a70a0, 0x4a5080], haze: [0x060a24, 0.42], lip: [0xc8d0ff, 0.9] } });
defLevel(15, { name: tr('Крижаний Голем'), build: buildLevel15, mode: 'ice', medal: [150, 210, 290], lazy: W3,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: { ...SNOW, D: 'w3_ice', H: 'w3_snow' }, water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Зима переможена!'), look: WINTER_LOOK });
