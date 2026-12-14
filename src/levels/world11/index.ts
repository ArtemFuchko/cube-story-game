// World 11 «Піратське море» (levels 51-55). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown) and adds three mechanics: a deck that tips in the storm (holes drop the hero into the flooded hold,
// where he swims from bubble to bubble to the rope ladder), a cannon range against pirate ships, and a cannon that fires
// the hero to the next ship. Also crab fencers, fish sailors with a hook, gulls that drop crabs, and the boss Captain Octopus.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/piratelevel.js → assets/w11_*).
import { CS, WORLDS } from '../../engine/core';
import type { LvLevel, LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import './foes';
import './mechanics';
import './boss';
import { buildLevel51, buildLevel52, buildLevel53, buildLevel54, buildLevel55 } from './levels';

WORLDS.push({ name: tr('Піратське море') });
const W11 = ['w11_deck', 'w11_sea', 'w11_bsea', 'w11_isle', 'w11_hold', 'w11_decktop', 'w11_planks', 'w11_hull', 'w11_crate', 'w11_rail', 'w11_beam', 'w11_hatch',
  'w11_sandtop', 'w11_sand', 'w11_rocktop', 'w11_rock', 'w11_cave', 'w11_crab', 'w11_fish', 'w11_gull', 'w11_barrel', 'w11_cannon', 'w11_flash', 'w11_ball',
  'w11_ship', 'w11_raft', 'w11_flag', 'w11_dig', 'w11_chest', 'w11_ring', 'w11_bubble', 'w11_ladder', 'w11_tilt', 'w11_ink', 'w11_tent', 'w11_octo'];
const DECK = { '#': ['w11_decktop', 'w11_hull'], '=': 'w11_beam', S: 'w11_hull', C: 'w11_hull', D: 'w11_planks', H: 'w11_crate' };
const ISLE = { '#': ['w11_sandtop', 'w11_sand'], '=': 'w11_rocktop', S: 'w11_rock', C: 'w11_cave', D: 'w11_planks', H: 'w11_crate' };
const SEA_LOOK = { tint: [0xffffff], haze: [0x204060, 0.1], lip: [0xfff0c0, 0.9] };
// the end of a level: a closed treasure chest
function pirateChest(sc: LvScene, x: number, y: number) { return sc.add.image(x, y, 'w11_chest', 0).setOrigin(0.5, 440 / 460).setScale(CS).setDepth(3); }

// ================= registry: world 11 =================
const seaLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [120, 170, 230], lazy: W11, tiles: DECK, bg: [['w11_deck', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: pirateChest, look: SEA_LOOK, ckTile: 'w11_crate', ...o });
defLevel(51, seaLevel({ name: tr('Палуба в шторм'), build: buildLevel51, mode: 'storm', music: 'music_level1', winText: tr('Шторм минув!') }));
defLevel(52, seaLevel({ name: tr('Морський бій'), build: buildLevel52, mode: 'battle', bg: [['w11_bsea', 0, 0]], medal: [70, 100, 140], music: 'music_level2', winText: tr('Флот потоплено!') }));
defLevel(53, seaLevel({ name: tr('Острів скарбів'), build: buildLevel53, mode: 'isle', tiles: ISLE, bg: [['w11_isle', 0, 0.25]], music: 'music_level3', winText: tr('Скарб знайдено!') }));
defLevel(54, seaLevel({ name: tr('Постріл з гармати'), build: buildLevel54, mode: 'launch', bg: [['w11_sea', 0, 0.2]], medal: [90, 130, 180], music: 'music_level4', winText: tr('Долетіли!') }));
defLevel(55, seaLevel({ name: tr('Капітан Восьминіг'), build: buildLevel55, music: 'music_level5', medal: [150, 210, 290], winText: tr('Море врятовано!') }));
