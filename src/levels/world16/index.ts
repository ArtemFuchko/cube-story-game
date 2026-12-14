// World 16 «Арктика» (levels 76-80). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, bossBase, bossDown, stompCheck, mplat)
// and levels/world12 (toySolid, dropSolid, innerEdges, pit, wallUp) and adds: snowballs the hero pushes (they grow on snow,
// not on ice; a big one is a step, presses a plate, tips a seesaw, finishes a snowman), every sword swing also throws a
// small snowball (it knocks icicles down into bridges and breaks a chick out of its ice cube), an ice maze where the
// hero cannot stop on ice, drifting floes, a belly slide and the boss Walrus Giant.
// No word hints: only icons and animation. Art is baked in the studio (2d-video engine/arcticlevel.js → assets/w16_*).
import { CS, WORLDS } from '../../engine/core';
import type { LvLevel, LvScene } from '../shared/types';
import { defLevel } from '../shared/builder';
import './foes';
import './mechanics';
import './boss';
import { buildLevel76, buildLevel77, buildLevel78, buildLevel79, buildLevel80 } from './levels';

WORLDS.push({ name: tr('Арктика') });
const W16 = ['w16_bg', 'w16_lair', 'w16_snowtop', 'w16_snow', 'w16_icetop', 'w16_ice', 'w16_bergtop', 'w16_berg', 'w16_shelf', 'w16_plate', 'w16_platep',
  'w16_ball', 'w16_shot', 'w16_gate', 'w16_icicle', 'w16_bridge', 'w16_seesaw', 'w16_snowman', 'w16_chick', 'w16_floe', 'w16_seal', 'w16_fox', 'w16_owl',
  'w16_walrus', 'w16_spike'];
const ARC = { '#': ['w16_snowtop', 'w16_snow'], I: 'w16_icetop', H: 'w16_ice', S: 'w16_berg', C: 'w16_bergtop', '=': 'w16_shelf', D: 'w16_snow', G: 'w16_bergtop' };
const ARC_LOOK = { tint: [0xffffff], haze: [0x24345a, 0.1], lip: [0xffffff, 0.9] };

// ================= registry: world 16 =================
const arcGoal = (sc: LvScene, x: number, y: number) => sc.add.sprite(x, y + 2, 'w16_chick', 2).setOrigin(0.5, 230 / 240).setScale(CS * 0.9).setDepth(3);
const arcLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [120, 170, 230], lazy: W16, tiles: ARC, bg: [['w16_bg', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: arcGoal, look: ARC_LOOK, ckTile: 'w16_bergtop', platTex: 'w16_icetop', ...o });
defLevel(76, arcLevel({ name: tr('Сніжна куля'), build: buildLevel76, mode: 'snowball', medal: [150, 210, 290], music: 'music_level1', winText: tr('Загадки розгадано!') }));
defLevel(77, arcLevel({ name: tr('Крижаний лабіринт'), build: buildLevel77, mode: 'icemaze', music: 'music_level2', winText: tr('Лабіринт пройдено!') }));
defLevel(78, arcLevel({ name: tr('Айсберг угору'), build: buildLevel78, mode: 'snowball', music: 'music_level3', winText: tr('На вершині!') }));
defLevel(79, arcLevel({ name: tr('Пузом з гірки'), build: buildLevel79, mode: 'belly', medal: [80, 110, 150], music: 'music_level4', winText: tr('Доїхали!') }));
defLevel(80, arcLevel({ name: tr('Морж-Велетень'), build: buildLevel80, mode: 'snowball', bg: [['w16_lair', 0, 0.25]], medal: [150, 210, 290], music: 'music_level5', winText: tr('Арктику врятовано!') }));
