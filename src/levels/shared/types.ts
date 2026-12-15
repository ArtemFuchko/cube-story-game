// Level hooks shared by every world: types, extra entity spawners (EXT_ENTS), level modes (MODES) and their state.
import type { Game } from '../../engine/game';

// hooks for the worlds: extra entity spawners and level modes (swim, fly, ride, chase...)
export type LvScene = Game;
type LvEnt = (sc: LvScene, x: number, y: number, e: LvEntSpec, ei?: number) => void;
export type LvInput = { left: boolean; right: boolean; jump: boolean; attack: boolean; sup: boolean; down: boolean };
export type LvMode = { create?(sc: LvScene): void; update?(sc: LvScene, dt: number, time: number): void; move?(sc: LvScene, inp: LvInput, dt: number, time: number, onGround: boolean): boolean | void; anim?(sc: LvScene, want: string, onGround: boolean): string | void; attack?(sc: LvScene): boolean | void; respawn?(sc: LvScene, dead?: boolean): void; ahead?: boolean;
  // helpers of one mode that its own code calls: pin (neck, race) keeps the hero on the mount, tryLasso throws the lasso
  pin?(sc: LvScene): void; tryLasso?(sc: LvScene): boolean };
export type LvGoal = (sc: LvScene, x: number, y: number) => Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
export const EXT_ENTS: { [k: string]: LvEnt } = {}, MODES: { [k: string]: LvMode } = {};
// level end markers by LvLevel.goal; they win over a makeGoal that a level gets from its world factory (boss levels set goal: 'portal').
// A level with no known goal uses its makeGoal, else the chicken
export const GOALS: { [k: string]: LvGoal } = {};

// level registry: background layers [texture, y offset, parallax], tiles per grid char, music, goal
export type LvLevel = {
  build(): LvMap; bg: [string, number, number][]; tiles: { [ch: string]: string | string[] };
  music: string; name?: string; winText?: string; goal?: string; mode?: string; modeText?: string; medal?: number[]; medalTimes?: number[];
  lazy?: string[]; look?: { tint: number[]; haze: number[]; lip: number[] }; art?: boolean;
  water?: string[]; lava?: string[]; ckTile?: string; platTex?: string; dark?: boolean; ghost?: boolean; lantern?: boolean; storm?: boolean;
  swapBg?: boolean; swapMobs?: boolean; grav?: number; chaseSpeed?: number; flySpeed?: number; rideSpeed?: number; rideText?: string;
  chaseText?: string; vehicle?: string; vehicleAnim?: string; vehicleDx?: number; vehicleDy?: number; vehicleScale?: number; swarmTex?: string; swarmAnim?: string; swarmTint?: number;
  makeGoal?: LvGoal;
  ambient?(sc: LvScene): ((dt: number) => void) | null; preload?(sc: Phaser.Scene): void; prepare?(sc: Phaser.Scene): void;
};
// what a world's level factory (cityLevel...) takes: the world fills in the rest
export type LvLevelOpts = Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>;
// a level map, as build() returns it
export type LvMap = {
  W: number; G?: number; grid: string[][]; ents: LvEntSpec[]; name?: string; arena?: { x0: number; x1: number; trigger: number };
  deckX0?: number; depth?: number; fall?: { k: string; x: number; d: number }[]; holes?: { a: number; b: number; room: number }[]; insides?: number[][];
  pools?: { x0: number; x1: number; base: number; amp: number; len?: number; speed?: number; deadly?: boolean }[]; rooms?: { x0: number; exitX: number }[];
};
// an entity of a level map (b.ent(type, x, row, extra)); the extra fields depend on the type
export type LvEntSpec = {
  type: string; x: number; row: number;
  a?: number; at?: number; big?: number; ceil?: number; cells?: number[][]; ch?: number[]; cut?: number; delay?: number; dir?: number; dx?: number; dy?: number;
  e?: number; fast?: boolean; inv?: boolean; forks?: { at: number; alt: number[][]; good?: boolean }[]; gap?: number; gate?: number; h?: number; id?: number | string; k?: string;
  key?: string; kind?: number | string; lane?: number; len?: number; loot?: string; max?: number; n?: number; open?: boolean; per?: number; ph?: number;
  pit?: number[]; pits?: number[][]; pts?: number[][]; push?: number; r?: number; range?: number; room?: number; rot?: number; set?: string; spd?: number;
  team?: string; to?: string | number; top?: number; topY?: number; trick?: number; tx?: number; ty?: number; v?: number; w?: number; x0?: number; x1?: number;
};
export const LVL: { [k: number]: LvLevel } = {};

// the Game scene object is reused between runs: forget everything a mode put on it
export const MODE_KEYS = ['dark', 'catchK', 'coneG', 'stealthG', 'wasHidden', 'lightImg', 'nightAlpha', 'dawn', 'lights2', 'doors', 'air', 'airG', 'airIcon', 'airY', 'airHurtT', 'strokeT', 'vents', 'chaseX', 'chaseV', 'chaseWait', 'swarm',
  'lavaStart', 'shore', 'riding', 'boardOn', 'onBoard', 'surfY', 'surfV', 'surfVY', 'board', 'surfRock', 'pillars2', 'flying', 'flyV', 'flyX', 'mount', 'tclouds', 'stormT', 'bossSeen', 'shots', 'mode', 'tileAt',
  'iceT', 'cracks', 'duckT', 'orbs', 'orbCd', 'flourishT', 'flourishUntil', 'rockHome', 'rockBackT', 'mplatG', 'gates', 'padTo', 'padCd', 'hides', 'towers', 'obstacles', 'guards', 'seen', 'hideT', 'pads', 'levers', 'darts', 'gliding', 'mplats', 'rideV', 'vehicle', 'snowballs'];
export function resetModeState(sc: LvScene) { for (const k of MODE_KEYS) (sc as unknown as Record<string, unknown>)[k] = undefined; }

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    airHurtT: number;
    bossSeen: boolean;
    catchK: number;
    chaseWait: number;
    chaseX: number;
    duckT: number;
    flourishT: number;
    flyX: number;
    gliding: boolean;
    padCd: number;
    rideWait: number;
    strokeT: number;
  }
  interface GameMob {
    alertT: number;
    angry: boolean;
    asleep: boolean;
    atk: number;
    atkT: number;
    bT: number;
    baseTint: number;
    bossName: string;
    bossUpdate: (dt: number, time: number) => void;
    bstate: string;
    cyc: number;
    dashOn: boolean;
    dashT: number;
    drawing: boolean;
    dropT: number;
    faded: boolean;
    gT: number;
    graceUntil: number;
    gstate: string;
    hidden: boolean;
    homeY: number;
    hopT: number;
    introName: string;
    isBoss: boolean;
    jT: number;
    jstate: string;
    kind: string;
    lavaText: string;
    maxHp: number;
    noCollide: boolean;
    noPillars: boolean;
    pair: number;
    ph2: boolean;
    raising: boolean;
    recover: boolean;
    shootT: number;
    speed: number;
    squashT: number;
    strikeT: number;
    stun: number;
    swinging: boolean;
    throwT: number;
    tpping: boolean;
    tx: number;
    ty: number;
    warnT: number;
  }
}

// state this file keeps on the level scene and on mobs
declare module '../../engine/game' {
  interface Game {
    chaseV: number;
    flyV: number;
  }
}
