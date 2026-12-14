// World 9 «Космос» (levels 41-45), the last world. Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots,
// clearShots, bossBase, bossDown, mountUp, MODES.fly) and adds two mechanics: a jetpack (hold jump to fly, the fuel
// icon empties, green orbs refill it) and gravity pads on the station (step on the arrow and you walk on the ceiling).
// Also baby saucers, little meteors, moon crabs, star rays, Sava's rocket and the boss Star Kraken.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/spacelevel.js → assets/w9_*).
import { WORLDS } from '../../engine/core';
import type { LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel } from '../shared/builder';
import { makeTreasure } from '../world2/mechanics';
import './foes';
import './mechanics';
import './boss';
import { buildLevel41, buildLevel42, buildLevel43, buildLevel44, buildLevel45 } from './levels';

WORLDS.push({ name: tr('Космос') });
const W9 = ['w9_moon', 'w9_space', 'w9_station', 'w9_moontop', 'w9_moonrock', 'w9_basetop', 'w9_base', 'w9_ledge', 'w9_crate', 'w9_floor', 'w9_hull', 'w9_beam', 'w9_ceil',
  'w9_grav', 'w9_ufo', 'w9_lball', 'w9_meteor', 'w9_crab', 'w9_ray', 'w9_rocket', 'w9_aster', 'w9_aster2', 'w9_junk', 'w9_jet', 'w9_fuel', 'w9_orb',
  'w9_kraken', 'w9_arm', 'w9_neb', 'w9_srock'];
const MOON = { '#': ['w9_moontop', 'w9_moonrock'], '=': 'w9_ledge', S: 'w9_base', D: 'w9_basetop', H: 'w9_crate', C: 'w9_moonrock' };
const SPACE = { '#': ['w9_basetop', 'w9_base'], '=': 'w9_ledge', S: 'w9_base', D: 'w9_basetop', H: 'w9_crate' };
// station: D = the ceiling deck (the floor tile upside down), C = hull above it, H = the beam in the middle
const STATION = { '#': ['w9_floor', 'w9_hull'], C: 'w9_hull', D: 'w9_ceil', H: 'w9_beam', S: 'w9_hull', '=': 'w9_beam' };
const SPACE_LOOK = { tint: [0xffffff, 0xeef0ff], haze: [0x1a1840, 0.25], lip: [0x9fe6ff, 0.9] };

// ================= registry: world 9 =================
const spaceLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W9, tiles: MOON, bg: [['w9_moon', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: SPACE_LOOK, mode: 'moon', ...o });
defLevel(41, spaceLevel({ name: tr('Астероїдний пояс'), build: buildLevel41, mode: 'rocket', storm: false, flySpeed: 200, medal: [100, 140, 190], tiles: SPACE, bg: [['w9_space', 0, 0.1]], ckTile: 'w9_crate', music: 'music_level2', winText: tr('Долетіли!') }));
defLevel(42, spaceLevel({ name: tr('Місячна база'), build: buildLevel42, music: 'music_level1', winText: tr('Базу пройдено!') }));
defLevel(43, spaceLevel({ name: tr('Відкритий космос'), build: buildLevel43, mode: 'jet', tiles: SPACE, bg: [['w9_space', 0, 0.1]], music: 'music_level3', winText: tr('Долетіли!') }));
defLevel(44, spaceLevel({ name: tr('Орбітальна станція'), build: buildLevel44, mode: 'station', tiles: STATION, bg: [['w9_station', 0, 0.3]], music: 'music_level4', winText: tr('Станцію пройдено!') }));
defLevel(45, spaceLevel({ name: tr('Зоряний Кракен'), build: buildLevel45, tiles: SPACE, mode: 'moon', grav: 1, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Космос врятовано!') }));
