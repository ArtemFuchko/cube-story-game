// Level hooks shared by every world: types, extra entity spawners (EXT_ENTS), level modes (MODES) and their state.
import type { Game } from '../../engine/game';

// hooks for the worlds: extra entity spawners and level modes (swim, fly, ride, chase...)
export type LvScene = Game & { [k: string]: any };
type LvEnt = (sc: LvScene, x: number, y: number, e: any, ei?: number) => void;
export type LvInput = { left: boolean; right: boolean; jump: boolean; attack: boolean; sup: boolean; down: boolean };
type LvMode = { create?(sc: LvScene): void; update?(sc: LvScene, dt: number, time: number): void; move?(sc: LvScene, inp: LvInput, dt: number, time: number, onGround: boolean): any; anim?(sc: LvScene, want: string, onGround: boolean): any; attack?(sc: LvScene): any; respawn?(sc: LvScene, dead?: boolean): void; [k: string]: any };
export const EXT_ENTS: { [k: string]: LvEnt } = {}, MODES: { [k: string]: LvMode } = {};

// level registry: background layers [texture, y offset, parallax], tiles per grid char, music, goal
type LvLevel = { build(): any; bg: [string, number, number][]; tiles: { [k: string]: any }; [k: string]: any };
export const LVL: { [k: number]: LvLevel } = {};

// the Game scene object is reused between runs: forget everything a mode put on it
export const MODE_KEYS = ['dark', 'catchK', 'coneG', 'stealthG', 'wasHidden', 'lightImg', 'nightAlpha', 'dawn', 'lights2', 'doors', 'air', 'airG', 'airIcon', 'airY', 'airHurtT', 'strokeT', 'vents', 'chaseX', 'chaseV', 'chaseWait', 'swarm',
  'lavaStart', 'shore', 'riding', 'boardOn', 'onBoard', 'surfY', 'surfV', 'surfVY', 'board', 'surfRock', 'pillars2', 'flying', 'flyV', 'flyX', 'mount', 'tclouds', 'stormT', 'bossSeen', 'shots', 'mode', 'tileAt',
  'iceT', 'cracks', 'duckT', 'orbs', 'orbCd', 'flourishT', 'flourishUntil', 'rockHome', 'rockBackT', 'mplatG', 'gates', 'padTo', 'padCd', 'hides', 'towers', 'obstacles', 'guards', 'seen', 'hideT', 'pads', 'levers', 'darts', 'gliding', 'mplats', 'rideV', 'vehicle', 'snowballs'];
export function resetModeState(sc: LvScene) { for (const k of MODE_KEYS) sc[k] = undefined; }
