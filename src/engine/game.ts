// The level scene: create, update loop, UI, death and win. Its other methods are in game-*.ts (mixin).
import { API, CS, GRAV, H, HEARTS, HEROES, JUMP, LEVELS, LOW_H, MEDALS, MEDAL_TIMES, MOBS, PROG, ROWS, RUN, SECRET_PRE, SFX, SKINS, STATS, SUPER_MAX, TILE, WORLD_H, ensureSkin, fmtTime, heroSprite, makeMedalTexture, medalTier, saveProg, setSkin, skinPre, skinReady, store, tg, worldGift } from './core';
import { EXT_ENTS, LVL, MODES, resetModeState } from '../levels/shared/types';
import type { LvEntSpec, LvLevel, LvMap, LvMode } from '../levels/shared/types';
import { isSolid, solidEdges } from '../levels/shared/tiles';
import { bgLayers, button, camUp, stickRead, stickSetup, topInset, txt } from '../ui/ui';
import { COOP } from '../online/coop';
import type { UiObj } from '../ui/ui';
// _crop is Phaser's own crop rect (set by setCrop), not in its public types
export type GameHero = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody & {
  _crop: { height: number }; atkDur: number; attacking: number; dash: boolean; extX: number | null; facing: number; hitSet: Set<unknown>; hurtT: number; inv: number;
  low: string | null; mvDy: number; scanned: boolean; shieldT: number; slideCd: number; slideT: number; slowT: number; speedT: number; superT: number;
};
export interface GameMob extends Phaser.Types.Physics.Arcade.SpriteWithDynamicBody {
  air: boolean;
  alive: boolean;
  arm: Phaser.GameObjects.GameObject | null;
  atkR: number;
  beam: Phaser.GameObjects.Image | null;
  blockTxt: Phaser.GameObjects.Text;
  barCol?: [number, number];
  bossKill: () => void;
  bossReset: () => void;
  cd: number;
  ceilY: number;
  cid: number;
  combo: number | boolean;
  cone: Phaser.GameObjects.Graphics;
  cstep: number;
  cycles: number;
  dir: number;
  ear: Phaser.GameObjects.Image;
  face: number;
  fist: Phaser.GameObjects.Sprite | null;
  hangY: number;
  harmless: boolean;
  hasEgg: boolean;
  hearAt: (wx: number) => void;
  highY: number;
  hit: boolean | number;
  homeX: number;
  hp: number;
  jumpX: number;
  lastHp: number;
  mound: Phaser.GameObjects.Graphics;
  open: number | boolean;
  passPlats: boolean;
  perchX: number;
  perchY: number;
  ph: number;
  rageFx: Phaser.FX.Glow | null;
  range: number;
  rider: Phaser.GameObjects.Sprite | null;
  roar: { x: number; y: number; dir: number; t: number; hit: boolean } | null;
  sdir: number;
  shadowG: Phaser.GameObjects.Ellipse;
  shake: Phaser.Tweens.Tween;
  slams: number;
  st: number | string;
  stars: Phaser.GameObjects.Container | Phaser.GameObjects.Text[] | null;
  swappable: boolean;
  sway: number;
  swingTex: string;
  t: number;
  target: number | null;
  tellMs: number;
  thread: Phaser.GameObjects.Graphics | null;
  topY: number;
  v: number;
  walkAnim: string | null;
  walkKey: string;
}
type Body = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
export type GameArrow = Body & { fire?: boolean; lavaY?: number };
export type GameDia = Phaser.Types.Physics.Arcade.SpriteWithStaticBody & { eid?: number; value?: number };
export type GameChest = Phaser.Types.Physics.Arcade.SpriteWithStaticBody & { opened?: boolean; secret?: boolean; eid?: number; glow?: Phaser.GameObjects.Arc };
export type GameShock = (Phaser.GameObjects.Sprite | Phaser.GameObjects.Image) & { vx: number; lastPuff?: number };
export type GameMiniShock = Phaser.GameObjects.Sprite & { vx: number; left: number; lastPuff?: number };
export type GameBall = Phaser.GameObjects.Image & { vx: number; bt: number };
export type GameRock = Phaser.GameObjects.Image & { vx: number; vy: number };
export type GameBtn = Phaser.GameObjects.Container & { r: number; bg: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text };
// the co-op run: slot, room and partner come from the lobby, the rest is set by COOP.setup
export interface GameCoop {
  slot: number; room: string; partner: { name?: string; hero: string; pre?: string }; dropIn?: boolean;
  gone: boolean; tgt: CoopSt | null; last: number; ko: boolean; fin: boolean; revCd: number; seen?: boolean; bossSent?: boolean;
}
// the data scene.start('game', d) gets
export interface GameInit { hero?: string; level?: number; coop?: GameCoop | null }
type GameGroup<T> = { getChildren(): T[] } & Phaser.Physics.Arcade.Group;
type GameStaticGroup<T> = { getChildren(): T[] } & Phaser.Physics.Arcade.StaticGroup;

// ---------------- the level ----------------
export class Game extends Phaser.Scene {
  declare heroId: string; declare levelId: number; declare ak: string; declare LV: LvLevel; declare L: LvMap; declare mode: LvMode | null; declare coop: GameCoop | null; declare ko: boolean; declare nextWait: Phaser.GameObjects.Container | null;
  declare player: GameHero; declare mobs: GameGroup<GameMob>; declare solids: GameStaticGroup<Phaser.Types.Physics.Arcade.ImageWithStaticBody>; declare hazards: Phaser.Physics.Arcade.StaticGroup; declare dias: GameStaticGroup<GameDia>; declare chests: GameStaticGroup<GameChest>;
  declare arrows: GameGroup<GameArrow>; declare webs: GameGroup<Body>; declare checks: { x: number; y: number; f: { setFrame(n: number): unknown }; on: boolean }[]; declare goal: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image | null; declare chicken: Phaser.GameObjects.Sprite | null; declare cannon: Phaser.GameObjects.Sprite; declare bg: ReturnType<typeof bgLayers>; declare ambient: ReturnType<NonNullable<LvLevel['ambient']>>; declare music: Phaser.Sound.BaseSound | null;
  declare bossOn: boolean; declare king: GameMob | null; declare bossUI: Phaser.GameObjects.Container | null; declare bossG: Phaser.GameObjects.Graphics; declare bossName: Phaser.GameObjects.Text; declare arenaWalls: Phaser.Physics.Arcade.StaticGroup | null; declare wallCol: Phaser.Physics.Arcade.Collider[] | null; declare pillars: Phaser.GameObjects.Image[]; declare gift: ReturnType<typeof worldGift>; declare secretWorn: boolean;
  declare floorTiles: Phaser.GameObjects.Image[]; declare fireSpawners: { x: number; y: number; t: number; state: string; bubble?: Phaser.GameObjects.Sprite | null }[]; declare miniShocks: GameMiniShock[]; declare shocks: GameShock[]; declare summoned: GameMob[]; declare balls: GameBall[]; declare rocks: GameRock[]; declare capFx: (Phaser.GameObjects.Ellipse | Phaser.GameObjects.Image)[]; declare golemFx: (Phaser.GameObjects.Sprite & { splash?: boolean })[]; declare qFx: Phaser.GameObjects.Arc[]; declare lavaSprites: Phaser.GameObjects.Sprite[]; declare tileAt: { [k: string]: Phaser.Types.Physics.Arcade.ImageWithStaticBody };
  declare respawning: boolean; declare endX: number; declare maxX: number; declare bannerN: number; declare spawn: { x: number; y: number }; declare spawnEnt: LvEntSpec | null; declare hearts: number; declare gems: number; declare totalGems: number; declare charge: number; declare elapsed: number; declare clockSec: number; declare deaths: number; declare lost: number; declare won: boolean; declare lavaOn: boolean; declare mobTotal: number; declare mobKills: number; declare lastDust: number;
  declare keys: { [k: string]: Phaser.Input.Keyboard.Key } | null; declare q: { [k: string]: boolean }; declare btn: { [k: string]: GameBtn }; declare attackHeld: boolean; declare jumpHeld: boolean; declare downHeld: boolean; declare superHeld: boolean;
  declare ui: Phaser.GameObjects.Container; declare heartImgs: Phaser.GameObjects.Image[]; declare gemIcon: Phaser.GameObjects.Image; declare gemTxt: Phaser.GameObjects.Text; declare clockTxt: Phaser.GameObjects.Text; declare pauseBtn: Phaser.GameObjects.Text; declare pauseZone: Phaser.GameObjects.Zone; declare shieldRing: Phaser.GameObjects.Arc; declare superRing: Phaser.GameObjects.Graphics; declare webOverlay: Phaser.GameObjects.Image;
  declare remoteHit: boolean; declare vehicle: Phaser.GameObjects.Sprite; declare riding: boolean; declare rideV: number; declare flying: boolean; declare mount: Phaser.GameObjects.Sprite;
  constructor() { super('game'); }
  init(d: GameInit) {
    if (d && d.level && !d.coop) store.set('lastLv', d.level);   // for «Продовжити»
    this.heroId = d.hero || 'sava'; this.levelId = d.level || 1; this.bannerN = 0; this.coop = d.coop || null; this.ko = false; this.nextWait = null;
    // the scene object is reused between runs: clear per-run state so a quit mid-boss or a replay starts clean
    this.bossOn = false; this.king = null; this.bossUI = null; this.arenaWalls = null; this.wallCol = null; this.pillars = []; this.gift = null; this.secretWorn = false;
    if (typeof resetModeState === 'function') resetModeState(this);
    this.floorTiles = []; this.fireSpawners = []; this.miniShocks = []; this.shocks = []; this.summoned = []; this.respawning = false; this.endX = 0; this.goal = null; this.chicken = null;
  }
  preload() { const LV = LVL[this.levelId]; if (LV && LV.preload) LV.preload(this); }
  create() {
    const LV = this.LV = LVL[this.levelId] || LVL[1]; if (LV.prepare) LV.prepare(this); const L = this.L = LV.build();
    this.physics.world.gravity.y = GRAV;
    this.physics.world.setBounds(0, 0, L.W * TILE, WORLD_H + 400);
    this.bg = bgLayers(this, this.levelId);
    this.ambient = LV.ambient ? LV.ambient(this) : null;   // cosmetic things on the backdrop, before the tiles so they stay behind
    // tiles
    this.solids = this.physics.add.staticGroup() as Game['solids'];
    this.hazards = this.physics.add.staticGroup();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < L.W; x++) {
      const c = L.grid[y][x], px = x * TILE, py = y * TILE;
      if (c === '#') { const top = y === 0 || L.grid[y - 1][x] !== '#'; this.solids.create(px + TILE / 2, py + TILE / 2, LV.tiles['#'][top ? 0 : 1]).setDisplaySize(TILE, TILE).refreshBody(); }
      else if (c === '=' || c === 'S' || c === 'D' || c === 'H' || c === 'C' || c === 'K' || c === 'I' || c === 'G') { const t = this.solids.create(px + TILE / 2, py + TILE / 2, LV.tiles[c] as string).setDisplaySize(TILE, TILE).refreshBody(); if (c === 'D') (this.floorTiles = this.floorTiles || []).push(t); if (c === 'I' || c === 'G') (this.tileAt = this.tileAt || {})[x + ',' + y] = t; }
      else if (c === 'R') { const t = this.solids.create(px + TILE / 2, py + TILE / 2, null!).setVisible(false); t.body.setSize(TILE, TILE); t.refreshBody(); }
      else if (c === 'L' || c === 'W') {
        const top = L.grid[y - 1][x] !== c;
        const lv = LV.lava || ['tile_lava', 'lava'];
        const s = this.add.sprite(px + TILE / 2, py + TILE / 2 + (top ? 10 : 0), c === 'L' ? lv[0] : LV.water![0]).setDisplaySize(TILE, TILE).setDepth(5);
        if (top) s.play(c === 'L' ? lv[1] : LV.water![1]); else s.setFrame(0);
        if (top) { const hz = this.hazards.create(px + TILE / 2, py + TILE / 2 + 22, null!).setVisible(false); hz.body.setSize(TILE, TILE); hz.kind = c; }
      }
    }
    const inArena = (c: number) => L.arena && c >= L.arena.x0 && c <= L.arena.x1;   // arena islands can be smashed: no fixed outline for them
    solidEdges(this, this.levelId, (c: number, r: number) => c >= 0 && c < L.W && isSolid(L.grid[r][c]) && !'IRG'.includes(L.grid[r][c]) && !(L.grid[r][c] === '=' && inArena(c)) && L.grid[r][c], 0, L.W - 1);
    // entities
    this.mobs = this.physics.add.group() as GameGroup<GameMob>; this.dias = this.physics.add.staticGroup() as Game['dias']; this.checks = []; this.chests = this.physics.add.staticGroup() as Game['chests'];
    this.totalGems = L.ents.filter((e: LvEntSpec) => e.type === 'd').length;
    let start = { x: 3 * TILE, y: 9 * TILE };
    this.mobTotal = 0;
    for (const [ei, e] of L.ents.entries()) {
      const x = e.x * TILE + TILE / 2, y = e.row * TILE;
      if (e.type === 'start') start = { x, y };
      else if (e.type === 'd') { const d = this.dias.create(x, y + TILE / 2, 'diamond').setScale(0.42); d.eid = ei; d.body.setCircle(26, 14, 14); this.tweens.add({ targets: d, y: d.y - 6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' }); }
      else if (e.type === 'check') { let y = e.row * TILE; { const g = this.L.grid, c = Math.floor(x / TILE); let r = e.row; while (r > 1 && g[r - 1] && isSolid(g[r - 1][c])) r--; y = r * TILE; } // never inside a solid column
        const f = this.add.sprite(x, y, 'flag', 0).setOrigin(80 / 150, 250 / 260).setScale(0.42).setDepth(2); this.checks.push({ x, y, f, on: false }); }
      else if (e.type === 'end') {
        this.endX = x;
        if (LV.goal === 'exit') { this.goal = this.add.sprite(x, y + 4, 'c3_exit').setOrigin(0.5, 630 / 640).setScale(0.9).play('exit').setDepth(1); txt(this, x, y - 300, tr('Вихід на поверхню!'), 18, '#ffd23f', 5).setDepth(3); }
        else if (LV.goal === 'portal') { this.goal = this.add.sprite(x, y + 4, 'n4_portal').setOrigin(0.5, 740 / 760).setScale(0.62).play('portal').setDepth(3); txt(this, x, y - 270, tr('Портал додому!'), 18, '#e0b8ff', 5).setDepth(3); }
        else if (LV.goal === 'custom') this.goal = LV.makeGoal!(this, x, y);
        else if (LV.goal === 'raft') { this.goal = this.add.sprite(x, y + 4, 'raft').setOrigin(0.5, 400 / 440).setScale(0.75).play('raft').setDepth(3); txt(this, x, y - 190, tr('Пливи додому!'), 18, '#ffd23f', 5).setDepth(3); }
        else { this.goal = this.chicken = this.add.sprite(x, y + 2, 'chicken').setOrigin(0.5, 280 / 300).setScale(0.55).play('chicken').setDepth(3); txt(this, x, y - 100, tr('Врятуй курочку!'), 18, '#ffd23f', 5).setDepth(3); }
      }
      else if (e.type === 'mast') this.add.image(x, y, 'i2_mast').setOrigin(60 / 320, 990 / 1000).setScale(0.62).setDepth(1);
      else if (e.type === 'captain') this.spawnCaptain(x, y);
      else if (e.type === 'queen') this.spawnQueen(x);
      else if (e.type === 'lavagolem') this.spawnGolem(x, y);
      else if (e.type === 'dknight') this.spawnDK(x, y);
      else if (e.type === 'fireb') {
        // the fireball must have open sky above it: move the spout to the nearest lava column with no block overhead
        const g = L.grid, lr = e.row + 1, clear = (c: number) => c >= 0 && c < L.W && g[lr] && g[lr][c] === 'L' && g.slice(0, lr).every((row: string[]) => !isSolid(row[c]));
        let fx = x; for (let d = 0; d <= 8; d++) { if (clear(e.x + d)) { fx = (e.x + d) * TILE + TILE / 2; break; } if (clear(e.x - d)) { fx = (e.x - d) * TILE + TILE / 2; break; } }
        (this.fireSpawners = this.fireSpawners || []).push({ x: fx, y: (e.row + 1) * TILE + 6, t: 1200 + Math.random() * 1200, state: 'idle' });
      }
      else if (e.type === 'chest') { const c = this.chests.create(x, y - 30, 'chest0').setScale(0.75).setDepth(4); c.refreshBody(); c.opened = false; c.eid = ei; }
      else if (e.type === 'king') this.spawnKing(x, y);
      else if (EXT_ENTS[e.type]) EXT_ENTS[e.type](this, x, y, e, ei);
      else if (MOBS[e.type]) { this.spawnEnt = e; const m = this.spawnMob(e.type, x, y); this.spawnEnt = null; if (m) { m.cid = ei; if (MOBS[e.type].hp < 999) this.mobTotal++; } }   // hp 999: traffic, rocks, pillows - obstacles, not foes
    }
    this.spawn = { ...start };
    // hero
    this.ak = this.heroId; { const pre = skinPre(this.heroId); if (pre !== this.heroId) ensureSkin(this, pre, () => { this.ak = pre; if (this.player && this.player.active) this.player.setTexture(pre + '_idle'); }); if (skinReady(this, pre)) this.ak = pre; }
    const p: GameHero = this.player = this.physics.add.sprite(start.x, start.y - 10, this.ak + '_idle').setOrigin(0.5, 335 / 350).setScale(CS).setDepth(10) as GameHero;
    p.body.setSize(60, 195).setOffset(175, 140); p.setCollideWorldBounds(false);
    p.play(this.ak + '_idle'); p.facing = 1; p.attacking = 0; p.hurtT = 0; p.inv = 0; p.superT = 0; p.low = null; p.slideT = 0; p.slideCd = 0;
    this.physics.add.collider(p, this.solids);
    this.physics.add.collider(this.mobs, this.solids, null!, (m: GameMob, s: Phaser.Types.Physics.Arcade.ImageWithStaticBody) => !m.noCollide && !(m.passPlats && s.y < m.body.bottom));
    this.physics.add.overlap(p, this.dias, (pl, d: GameDia) => { if (this.coop && d.eid != null) COOP.send({ k: 'g', i: d.eid }); d.destroy(); this.gems += d.value || 1; this.hud(); this.sparkle(d.x, d.y); SFX.play('gem'); });
    this.physics.add.overlap(p, this.hazards, () => this.fallOut(true));
    this.physics.add.overlap(p, this.chests, (pl, c: GameChest) => this.openChest(c));
    p.shieldT = 0; p.speedT = 0; this.shieldRing = this.add.circle(0, 0, 70, 0x7af6ff, 0.18).setStrokeStyle(5, 0x7af6ff, 0.9).setDepth(11).setVisible(false);
    this.physics.add.overlap(p, this.mobs, (pl, m: GameMob) => { if (m.alive && !m.harmless && !this.graced(m)) this.hurt(m.x < p.x ? 1 : -1); });
    this.webs = this.physics.add.group({ allowGravity: false }) as Game['webs'];
    this.physics.add.overlap(p, this.webs, (pl, w: Body) => { if (!w.active) return; this.splatWeb(w); this.slowHero(); });
    this.physics.add.collider(this.webs, this.solids, (w: Body) => this.splatWeb(w));
    p.slowT = 0; this.webOverlay = this.add.image(0, 0, 'c3_web').setScale(1.4).setAlpha(0.8).setDepth(11).setVisible(false);
    this.arrows = this.physics.add.group({ allowGravity: false }) as Game['arrows'];
    this.physics.add.overlap(p, this.arrows, (pl, a: GameArrow) => { if (!a.active) return; const d = a.body.velocity.x > 0 ? 1 : -1; a.destroy(); this.hurt(d); });
    this.physics.add.collider(this.arrows, this.solids, (a: GameArrow) => this.breakArrow(a), (a: GameArrow) => !a.fire);   // lava fireballs fly through blocks
    // camera
    const cam = this.cameras.main; cam.setBounds(0, -camUp(), L.W * TILE, WORLD_H + camUp()); cam.startFollow(p, true, 0.12, 0.1, 0, 60); cam.setDeadzone(80, 120);
    // state
    this.hearts = HEARTS; this.gems = 0; this.charge = 0; this.won = false; this.lost = 0; this.mobKills = 0; this.elapsed = 0; this.deaths = 0; this.maxX = 0; STATS.levelStart(this);
    this.buildUI();
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W,J,K,X,C,Z') as Game['keys'] : null;
    this.q = {};
    if (this.input.keyboard) for (const [k, a] of [['J', 'attack'], ['X', 'attack'], ['Z', 'attack'], ['K', 'super'], ['C', 'super'], ['SPACE', 'jump'], ['UP', 'jump'], ['W', 'jump'], ['S', 'down'], ['DOWN', 'down'], ['L', 'down']]) this.input.keyboard.on('keydown-' + k, () => this.q[a] = true);
    this.scale.on('resize', this.layoutUI, this); this.events.once('shutdown', () => this.scale.off('resize', this.layoutUI, this));
    this.cameras.main.fadeIn(300);
    this.banner(L.name!);
    SFX.playMusic(this, LV.music);
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.pauseGame());
    this.game.events.on('hidden', this.autoPause, this); this.events.once('shutdown', () => this.game.events.off('hidden', this.autoPause, this));
    this.mode = (LV.mode && MODES[LV.mode]) || null; if (this.mode && this.mode.create) this.mode.create(this);
    if (this.coop && typeof COOP !== 'undefined') COOP.setup(this);
  }
  spawnMob(type: string, x: number, y: number) {
    const M = MOBS[type], m = this.mobs.create(x, y - 4, M.tex).setOrigin(0.5, 1).setScale(CS).setDepth(8);
    const fh = this.textures.get(M.tex).get(0).height; m.setOrigin(0.5, (M.body[1] + M.body[3]) / fh);
    m.body.setSize(M.body[2], M.body[3]).setOffset(M.body[0], M.body[1]);
    m.type = type; m.hp = M.hp; m.dir = -1; m.alive = true; m.stun = 0; m.speed = M.speed; m.homeX = x;
    { const wa = this.anims.get(type + '_walk'); if (wa && wa.frames.length) { m.play(type + '_walk'); m.anims.setProgress(Math.random()); } }
    if (M.rise) {
      m.alive = false; m.hidden = true; m.body.enable = false; m.setTexture(M.rise, 0); m.anims.stop(); m.setVisible(false);
      const gy = y; m.mound = this.add.graphics().setDepth(7);
      if (type === 'zriser') for (let i = 0; i < 5; i++) { m.mound.fillStyle(i % 2 ? 0x8a522c : 0xa5683c, 1); m.mound.fillRect(x - 40 + i * 16, gy - 6 - (i % 3) * 3, 14, 8 + (i % 3) * 3); }
      else { m.mound.fillStyle(0x5ac0f0, 0.7); m.mound.fillEllipse(x, gy - 3, 70, 12); m.mound.lineStyle(3, 0xd8f4ff, 0.9); m.mound.strokeEllipse(x, gy - 3, 70, 12); this.tweens.add({ targets: m.mound, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 }); }
    }
    if (type === 'gull') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.gstate = 'fly'; m.gT = 1500; m.ph = Math.random() * 6; }
    if (type === 'crab') { m.dashT = Math.random() * 500; m.dashOn = true; }
    if (type === 'bat') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y; m.bstate = 'fly'; m.bT = 1200 + Math.random() * 800; m.ph = Math.random() * 6; }
    if (type === 'slime' || type === 'slimeS') { m.hopT = 600 + Math.random() * 600; m.anims.stop(); m.setFrame(0); if (type === 'slimeS') { m.setScale(CS * 0.6); m.hopT = 300; } }
    if (type === 'golem') m.anims.timeScale = 0.6;
    if (type === 'hspider') {
      const cy = this.ceilBelow(x); m.hanging = true; m.alive = false; m.body.enable = false; m.anims.stop(); m.setTexture('c3_hspider'); m.setOrigin(0.5, 10 / 210); m.setPosition(x, cy + 70);
      m.ceilY = cy; m.thread = this.add.graphics().setDepth(7); m.sway = Math.random() * 6;
    }
    if (type === 'pirate') { m.atkT = 600; m.swingTex = 'i2_pirate_swing'; m.walkKey = 'pirate_walk'; m.tellMs = 400; }
    if (type === 'pigw') { m.atkT = 600; m.swingTex = 'n4_pigw_swing'; m.walkKey = 'pigw_walk'; m.tellMs = 300; m.atkR = 163; m.atkCd = 1000; }
    if (type === 'brute') { m.atkT = 900; }
    if (type === 'ifrit') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.shootT = 1500 + Math.random() * 800; m.ph = Math.random() * 6; }
    if (type === 'jspider') { m.jstate = 'walk'; m.jT = 0; }
    if (type === 'guard') { m.atkT = 900; }
    if (type === 'sknight') { m.atkT = 600; m.swingTex = 'k5_sknight_swing'; m.walkKey = 'sknight_walk'; m.tellMs = 600; m.atkCd = 1800; }
    if (type === 'larmor') { m.atkT = 500; m.swingTex = 'k5_armor_swing'; m.walkKey = 'larmor_walk'; m.tellMs = 450; m.asleep = true; m.harmless = true; m.anims.stop(); m.setTexture('k5_armor_stand', 0); m.setFlipX(true); }
    if (type === 'ghost') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.gstate = 'float'; m.gT = 1600 + Math.random() * 800; m.atkCd = 1200; m.ph = Math.random() * 6; m.setAlpha(0.85); }
    if (type === 'archer') { m.shootT = 1200 + Math.random() * 800; m.body.setAllowGravity(true); }
    if (M.init) M.init(this, m);
    return m;
  }
  // ---------- UI ----------
  buildUI() {
    this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.heartImgs = []; for (let i = 0; i < HEARTS; i++) { const h = this.add.image(26 + i * 34, 28, 'heart', 0).setScale(0.5); this.heartImgs.push(h); this.ui.add(h); }
    this.gemIcon = this.add.image(0, 28, 'diamond').setScale(0.34); this.gemTxt = txt(this, 0, 28, '0', 24, '#ffffff', 6).setOrigin(0, 0.5);
    this.ui.add([this.gemIcon, this.gemTxt]);
    this.clockTxt = txt(this, 0, 28, '⏱\uFE0E 0:00', 22, '#ffffff', 6).setOrigin(0, 0.5).setVisible(store.get('clock') !== '0'); this.clockSec = 0; this.ui.add(this.clockTxt);
    this.input.addPointer(3);
    this.btn = {};
    const mk = (id: string, label: string, r: number, col = 0x1c1420) => {
      const c = this.add.container(0, 0) as GameBtn; const g = this.add.circle(0, 0, r, col, 0.38).setStrokeStyle(4, 0xffffff, 0.7);
      const t = txt(this, 0, 0, label, r * 0.62, '#ffffff', 5); c.add([g, t]); c.r = r; c.bg = g; c.label = t; this.ui.add(c); this.btn[id] = c; return c;
    };
    mk('left', '◀\uFE0E', 46); mk('right', '▶\uFE0E', 46); mk('jump', '▲', 50); mk('attack', '⚔\uFE0E', 50); mk('super', '★', 44, 0x3a2a50); mk('down', '▼\uFE0E', 40);
    stickSetup(this, this.ui, this.btn);
    this.superRing = this.add.graphics(); this.ui.add(this.superRing);
    this.pauseBtn = txt(this, 0, 28, '☰', 30, '#ffffff', 6); this.ui.add(this.pauseBtn);
    // input hit-testing uses the object's own scrollFactor (not the container's), so the hit zone must be scrollFactor 0
    // a generous ~100x100 invisible hit area centred on the icon (small fingers, iPhone corners)
    this.pauseZone = this.add.zone(0, 28, 104, 100).setScrollFactor(0).setDepth(101).setInteractive({ useHandCursor: true });
    this.pauseZone.on('pointerdown', (ptr: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); this.pauseGame(); });
    this.layoutUI(); this.hud();
  }
  layoutUI() {
    const w = this.scale.width, b = this.btn;
    const top = topInset(); this.heartImgs.forEach(h => h.y = 28 + top);
    this.bg.forEach((s: Phaser.GameObjects.TileSprite) => s.setSize(w, H));
    b.left.setPosition(70, H - 70); b.right.setPosition(180, H - 70);
    b.attack.setPosition(w - 75, H - 75); b.jump.setPosition(w - 200, H - 172); b.super.setPosition(w - 92, H - 196); b.down.setPosition(w - 190, H - 60);   // ▲ on top (bigger, used most), ▼ below it
    this.gemIcon.setPosition(26 + HEARTS * 34 + 14, 28 + top); this.gemTxt.setPosition(26 + HEARTS * 34 + 32, 28 + top);
    this.clockTxt.setPosition(26 + HEARTS * 34 + 80, 28 + top);
    this.pauseBtn.setPosition(w - 42, 28 + top); this.pauseZone.setPosition(w - 42, 30 + top);
    if (this.bossOn && this.bossUI) this.bossBar(true);
    this.hud();
  }
  hud() {
    this.heartImgs.forEach((h, i) => h.setFrame(i < this.hearts ? 0 : 1));
    this.gemTxt.setText(String(this.gems));
    const s = this.btn.super, g = this.superRing; g.clear();
    const k = this.charge / SUPER_MAX; g.lineStyle(8, 0xffd23f, 1); g.beginPath(); g.arc(s.x, s.y, s.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.strokePath();
    s.bg.setFillStyle(k >= 1 ? 0xffb02a : 0x3a2a50, k >= 1 ? 0.85 : 0.38);
  }
  readTouch() {
    const st = { left: false, right: false, jump: false, attack: false, super: false, down: false };
    const sp = stickRead(this, st);
    for (const ptr of this.input.manager.pointers) {
      if (!ptr.isDown || ptr === sp) continue;
      let best: string | null = null, bd = 1e9;
      for (const id in this.btn) { if (!this.btn[id].visible) continue; const b = this.btn[id], d = Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y); if (d < b.r + 22 && d - b.r < bd) { bd = d - b.r; best = id; } }
      if (best) st[best as keyof typeof st] = true;
    }
    for (const id in this.btn) this.btn[id].setScale(st[id as keyof typeof st] ? 0.9 : 1);
    return st;
  }
  // ---------- loop ----------
  update(time: number, dt: number) {
    const cam = this.cameras.main;
    if (!this.won && dt > 0) { this.elapsed += Math.min(dt, 250); if (this.clockTxt && Math.floor(this.elapsed / 1000) !== this.clockSec) { this.clockSec = Math.floor(this.elapsed / 1000); this.clockTxt.setText('⏱\uFE0E ' + fmtTime(this.elapsed)); } }
    this.bg.forEach((b) => b.tilePositionX = cam.scrollX * b.par!);
    if (this.ambient) this.ambient(dt);
    const p = this.player; if (!p.active) return;
    if (p.x > this.maxX) this.maxX = p.x;
    const T = this.readTouch(), K = this.keys;
    const kd = (k: string) => (K && K[k] && K[k].isDown) as boolean;
    const left = T.left || kd('LEFT') || kd('A'), right = T.right || kd('RIGHT') || kd('D');
    const q = this.q; this.q = {};
    const jumpHeldKey = kd('UP') || kd('W') || kd('SPACE');
    const jump = T.jump || jumpHeldKey || q.jump, attack = T.attack || q.attack, sup = T.super || q.super;
    if (q.jump) this.jumpHeld = false; if (q.attack) this.attackHeld = false; if (q.super) this.superHeld = false;
    const down = T.down || q.down; if (q.down) this.downHeld = false;
    p.slideCd = Math.max(0, p.slideCd - dt);
    const onGround = p.body.blocked.down || p.body.touching.down;
    p.inv = Math.max(0, p.inv - dt); p.setAlpha(p.dash ? 0 : p.inv > 0 && Math.floor(time / 80) % 2 ? 0.45 : 1);
    if (this.won) { p.setVelocityX(0); return; }
    const modeMoved = this.mode && this.mode.move && p.hurtT <= 0 && p.superT <= 0 && this.mode.move(this, { left, right, jump, attack, sup, down }, dt, time, onGround);
    if (modeMoved) { if (attack && !this.attackHeld && p.attacking <= 0) { if (this.mode!.attack && this.mode!.attack(this)) {} else this.swing(); } this.attackHeld = attack; if (sup && !this.superHeld && this.charge >= SUPER_MAX) this.doSuper(); this.superHeld = sup; this.jumpHeld = jump; this.downHeld = down; }   // keep «held» flags fresh, or a stale ▼ blocks the next slide
    else if (p.hurtT > 0) { p.hurtT -= dt; }
    else if (p.superT > 0) { p.superT -= dt; p.setVelocityX(0); if (p.superT <= 0) p.inv = Math.max(p.inv, 350); }
    else if (p.low) { if (attack && !this.attackHeld && p.attacking <= 0) this.swing(); this.updateLow(dt, time, left, right, onGround, sup); this.jumpHeld = jump; this.attackHeld = attack; this.superHeld = sup; this.downHeld = down; }   // you can hit while crawling too
    else {
      if (down && !this.downHeld && onGround && p.slideCd <= 0 && p.attacking <= 0) this.startSlide();
      this.downHeld = down;
      const vx = (right ? 1 : 0) - (left ? 1 : 0);
      if (!p.low) p.setVelocityX(vx * RUN * (p.speedT > 0 ? 1.5 : 1) * (p.slowT > 0 ? 0.45 : 1) * (p.attacking > 0 && onGround ? 0.35 : 1));
      if (p.speedT > 0 && vx && onGround && time - (this.lastDust || 0) > 110) { this.lastDust = time; const c = this.add.circle(p.x - vx * 20, p.y - 6, 7, 0xe8d8b0, 0.8).setDepth(9); this.tweens.add({ targets: c, x: c.x - vx * 30, alpha: 0, scale: 1.8, duration: 380, onComplete: () => c.destroy() }); }
      if (vx && !p.low) { p.facing = vx; p.setFlipX(vx < 0); }
      if (!p.low && jump && onGround && !this.jumpHeld) { p.setVelocityY(-JUMP); this.jumpHeld = true; SFX.play('jump'); this.puff(p.x, p.y); }
      if (!jump) { this.jumpHeld = false; if (p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85); }
      if (!p.low && attack && !this.attackHeld && p.attacking <= 0) this.swing();
      this.attackHeld = attack;
      if (!p.low && sup && !this.superHeld && this.charge >= SUPER_MAX) this.doSuper();
      this.superHeld = sup;
    }
    // bonuses
    if (p.speedT > 0) { p.speedT -= dt; if (p.speedT <= 0) this.banner(tr('Швидкість скінчилась'), 18); }
    if (p.slowT > 0) { p.slowT -= dt; this.webOverlay.setVisible(true).setPosition(p.x, p.y - 55).setAngle(time / 20); if (p.slowT <= 0) this.webOverlay.setVisible(false); }
    if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) this.shieldRing.setVisible(false); }
    if (this.shieldRing.visible) { this.shieldRing.setPosition(p.x, p.body.center.y).setAlpha(p.shieldT < 1500 && Math.floor(time / 120) % 2 ? 0.3 : 1); }
    // attack window
    if (p.attacking > 0) { p.attacking -= dt; const ph = 1 - p.attacking / (p.atkDur || 260); if (ph > 0.3 && (ph < 0.85 || !p.scanned)) { p.scanned = true; this.hitScan(); } }   // scan at least once even on a slow frame
    // animation
    const id = this.ak, cur = p.anims.currentAnim && p.anims.currentAnim.key;
    let want;
    if (p.superT > 0) want = id + '_super'; else if (p.low) want = id + (p.low === 'crawl' ? '_crawl' : '_slide'); else if (p.hurtT > 0) want = id + '_hurt'; else if (p.attacking > 0) want = id + '_attack';
    else if (!onGround) want = p.body.velocity.y < 0 ? id + '_up' : id + '_down'; else want = Math.abs(p.body.velocity.x) > 10 ? id + '_run' : id + '_idle';
    if (this.mode && this.mode.anim) want = this.mode.anim(this, want, onGround) || want;
    if (cur !== want) p.play(want);
    // Matvii's sheets have his scooter drawn in: on a board, a raft, a mount or in flight cut it off (deck below y 298, stem right of x 242)
    // and on a board or raft lower the picture by the deck height (32), the body stays where it is
    if (this.heroId === 'matvii') {
      const board = !!(this.vehicle || this.riding), ride = board || !!(this.flying && this.mount), dy = board ? 32 : 0;
      if (ride) p.setCrop(0, 0, 242, 298); else if (p.isCropped) p.setCrop();
      if (dy || p.mvDy) { p.mvDy = dy; p.setOrigin(0.5, (335 - dy) / 350); p.body.offset.y = (p.low ? 335 - LOW_H : 140) - dy; }
    }
    if (p.low === 'crawl') { if (Math.abs(p.body.velocity.x) > 5) p.anims.resume(); else p.anims.pause(); }
    // falls
    if (p.y > WORLD_H + 60) this.fallOut(false);
    if (onGround && p.inv <= 0 && !this.respawning) { const r = this.L.grid[Math.floor((p.body.bottom + 4) / TILE)], c0 = Math.floor((p.body.x + 6) / TILE), c1 = Math.floor((p.body.right - 6) / TILE); if (r && (r[c0] === 'K' || r[c1] === 'K')) { this.hurt(-(p.facing || 1)); p.setVelocityY(-640); this.puff(p.x, p.y); } }
    // checkpoints
    for (const c of this.checks) if (!c.on && p.x > c.x - 10) { c.on = true; c.f.setFrame(1); SFX.play('check'); this.spawn = { x: c.x, y: c.y }; this.banner(tr('Збережено!'), 18); this.hearts = Math.max(this.hearts, 3); this.hud(); }
    if (this.endX && p.x > this.endX - 30 && !this.won) this.win();
    // the camera looks ahead: levels that run by themselves (ride, surf, modes with ahead) keep the hero at ~20% from the
    // left edge, clear of the joystick; elsewhere he sits at ~35% when he faces right and ~65% when he faces left
    const auto = this.rideV || this.riding || (this.mode && this.mode.ahead);
    const ahead = -Math.round(this.scale.width * (auto ? 0.30 : 0.19 * (p.facing || 1))); if (cam.followOffset.x !== ahead) cam.setFollowOffset(ahead, 60);
    this.updateMobs(dt);
    this.updateFire(dt, time);
    this.updateBoss(dt, time);
    if (this.mode && this.mode.update) this.mode.update(this, dt, time);
    if (this.coop) COOP.update(this, time, dt);
  }
  openSecret(c: GameChest) {
    if (c.opened || this.won) return; c.opened = true; c.setTexture('chest1'); SFX.play('win'); this.cameras.main.flash(300, 255, 240, 160);
    PROG.secretSkins = true; saveProg();
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 160, () => this.sparkle(c.x + Phaser.Math.Between(-30, 30), c.y - 40));
    const w = this.scale.width, objs: UiObj[] = [];
    objs.push(this.add.rectangle(0, 0, w, H, 0x1c1420, 0.7).setOrigin(0));
    objs.push(txt(this, w / 2, 90, tr('Секретні скіни відкрито!'), 38, '#ffd23f', 10));
    const withSecret = HEROES.filter(h => SECRET_PRE[h.id as keyof typeof SECRET_PRE]);
    withSecret.forEach((h, i) => {
      const x = w / 2 + (i - (withSecret.length - 1) / 2) * 200, y = 350, sk = SKINS[h.id as keyof typeof SKINS].find(k => k.secret)!;
      objs.push(this.add.ellipse(x, y, 130, 26, 0xffd23f, 0.3));
      const s = heroSprite(this, x, y, h.id, sk.pre, CS * 1.15, '_super');
      if (!skinReady(this, sk.pre)) s.setTintFill(0x2a2438);
      ensureSkin(this, sk.pre, () => s.active && s.clearTint());
      objs.push(s);
      objs.push(txt(this, x, y + 28, h.name, 22, h.col, 6), txt(this, x, y + 54, sk.name, 17, '#ffffff', 5));
    });
    let done = false;
    const finish = (equip: boolean) => { if (done) return; done = true; if (equip) { this.secretWorn = true; for (const h of withSecret) setSkin(h.id, SKINS[h.id as keyof typeof SKINS].find(k => k.secret)!.id); const pre = skinPre(this.heroId); ensureSkin(this, pre, () => { this.ak = pre; }); SFX.play('check'); }
      objs.forEach(o => o.destroy()); c.glow && c.glow.destroy(); this.win(); };
    const bw = Math.min(230, (w - 60) / 2);
    objs.push(button(this, w / 2 - bw / 2 - 10, 460, tr('👕\uFE0E Одягнути!'), () => finish(true), bw), button(this, w / 2 + bw / 2 + 10, 460, tr('▶\uFE0E Далі'), () => finish(false), bw));
    objs.forEach((o, i) => { o.setScrollFactor(0).setDepth(130).setAlpha(0); this.tweens.add({ targets: o, alpha: o.type === 'Rectangle' ? 0.7 : 1, delay: 100 + i * 30, duration: 300 }); });
  }
  groundBelow(x: number, y: number) {
    const tx = Math.floor(x / TILE);
    for (let r = Math.max(0, Math.floor(y / TILE)); r < ROWS; r++) { const c = this.L.grid[r][tx]; if (isSolid(c)) return r * TILE; }
    return y;
  }
  hurt(dir: number) {
    const p = this.player; if (p.inv > 0 || p.superT > 0 || this.won) return; // super attack = invulnerable
    if (p.shieldT > 0) { p.shieldT = 0; this.shieldRing.setVisible(false); p.inv = 900; SFX.play('check'); this.cameras.main.flash(150, 120, 240, 255); this.banner(tr('Щит врятував!'), 22); return; }
    this.lost++; SFX.play('hurt'); this.hearts--; this.hud(); p.inv = 1300; p.hurtT = 350; p.attacking = 0; p.superT = 0; if (p.low) p.low = 'crawl';
    // crawling in a tunnel: the mob that hit you is shoved back, so it can't block the exit forever
    if (p.low) for (const m of this.mobs.getChildren()) if (m.alive && !m.isBoss && m.body && Math.abs(m.x - p.x) < 170 && Math.abs(m.y - p.y) < 120) { const d = Math.sign(m.x - p.x) || 1; m.setVelocity(d * 260, -200); m.stun = 900; m.dir = d; }
    p.setVelocity(dir * 260, -380); this.cameras.main.shake(150, 0.006);
    if (this.hearts <= 0) { if (this.coop && COOP.partnerHere(this)) COOP.knockOut(this); else this.respawn(true); }
  }
  fallOut(hazard: boolean) {
    const p = this.player; if (this.respawning) return; this.respawning = true; SFX.play('fall');
    if (hazard) { p.setTintFill(0xff8a3a); p.setVelocity(0, -200); }
    this.hearts--; this.lost++; this.hud();
    this.time.delayedCall(hazard ? 350 : 50, () => this.respawn(this.hearts <= 0));
  }
  respawn(dead: boolean) {
    const p = this.player; this.respawning = false;
    if (dead) { this.hearts = HEARTS; this.deaths++; this.banner(tr('Спробуй ще раз!'), 26); }
    this.hud();
    this.cameras.main.flash(250, 255, 255, 255);
    if (this.bossOn) this.resetArena();
    p.clearTint(); if (p.low) this.setLowBody(false); p.setPosition(this.spawn.x, this.spawn.y - 20); p.setVelocity(0, 0); p.inv = 1500; p.hurtT = 0;
    if (this.mode && this.mode.respawn) this.mode.respawn(this, dead);
  }
  puff(x: number, y: number) { for (let i = 0; i < 5; i++) { const c = this.add.circle(x + Phaser.Math.Between(-16, 16), y - 4, Phaser.Math.Between(5, 9), 0xffffff, 0.8).setDepth(9); this.tweens.add({ targets: c, y: c.y - 14, alpha: 0, scale: 1.6, duration: 320, onComplete: () => c.destroy() }); } }
  sparkle(x: number, y: number) { for (let i = 0; i < 6; i++) { const c = this.add.star(x, y, 4, 3, 9, 0x9ff6ff).setDepth(20); const a = i / 6 * Math.PI * 2; this.tweens.add({ targets: c, x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40, alpha: 0, angle: 180, duration: 400, onComplete: () => c.destroy() }); } }
  banner(s: string, size = 34) {

    this.bannerN = (this.bannerN || 0) + 1; const off = (this.bannerN - 1) * 46;
    const t = txt(this, this.scale.width / 2, 120 + off, s, size, '#ffd23f', 9).setScrollFactor(0).setDepth(110).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: 100 + off, duration: 250, hold: 1100, yoyo: true, onComplete: () => { t.destroy(); this.bannerN = Math.max(0, this.bannerN - 1); } });
  }
  win() {
    if (this.coop && !this.remoteHit) COOP.send({ k: 'fin' });
    this.won = true; const w = this.scale.width, p = this.player; SFX.stopMusic(); SFX.play('win');
    p.play(this.ak + '_idle');
    const lid = this.levelId, bk = 'best' + lid, best = +(store.get(bk) || 0); if (this.gems > best) store.set(bk, this.gems);
    const stars = (this.mobKills >= Math.ceil(this.mobTotal * 0.9) ? 1 : 0) + (this.gems >= Math.ceil(this.totalGems * 0.7) ? 1 : 0) + (this.lost <= 2 ? 1 : 0);
    const tms = Math.round(this.elapsed), prevBest = PROG.times[lid] || 0, newRec = !prevBest || tms < prevBest;
    if (newRec) PROG.times[lid] = tms;
    const medal = medalTier(tms, this.LV.medalTimes || MEDAL_TIMES); if (medal > (PROG.medals[lid] || 0)) PROG.medals[lid] = medal;
    PROG.stars[lid] = Math.max(PROG.stars[lid] || 0, stars); PROG.unlocked = Math.max(PROG.unlocked, lid + 1); PROG.wallet += this.gems; saveProg();
    const li = LEVELS.findIndex(L => L.id === lid), bossWorld = li % 5 === 4 ? Math.floor(li / 5) + 1 : 0;
    const sent = API.submit(lid, tms, this.gems, stars); STATS.levelEnd(this, 'win');
    if (bossWorld) { this.gift = worldGift(this.heroId, bossWorld, !this.secretWorn, sent); if (this.gift) ensureSkin(this, this.gift.pre); }   // a boss: the next world's skin
    if (this.chicken) { this.chicken.setFlipX(true); this.tweens.add({ targets: this.chicken, y: this.chicken.y - 30, yoyo: true, repeat: 4, duration: 220 }); }
    else if (this.goal) this.tweens.add({ targets: this.goal, y: this.goal.y - 12, angle: 4, yoyo: true, repeat: 5, duration: 260 });
    const ov = this.add.rectangle(0, 0, w, H, 0x1c1420, 0.55).setOrigin(0).setScrollFactor(0).setDepth(120);
    const g = [txt(this, w / 2, 85, tr('ПЕРЕМОГА!'), 58, '#ffd23f', 14), txt(this, w / 2, 232, this.LV.winText, 27, '#ffffff', 8),
      txt(this, w / 2, 270, tr('Діамантів: {0}   Рекорд: {1}   Усього: {2}', this.gems, Math.max(best, this.gems), PROG.wallet), 21, '#9ff6ff', 6),
      txt(this, w / 2, 304, tr('Час: {0}   Рекорд: {1}', fmtTime(tms), fmtTime(PROG.times[lid])) + (this.mobTotal ? '   ' + tr('Мобів: {0}/{1}', this.mobKills, this.mobTotal) : ''), 21, '#ffe9a0', 6)];
    if (newRec && prevBest) {
      const nr = txt(this, w / 2, 336, tr('Новий рекорд!'), 24, '#ff7fd0', 7).setScrollFactor(0).setDepth(122).setScale(0);
      this.tweens.add({ targets: nr, scale: 1, delay: 1300, duration: 360, ease: 'Back.out', onStart: () => SFX.play('check') });
    }
    makeMedalTexture(this);
    const md = this.add.image(w / 2 + 210, 160, medal ? MEDALS[medal].key : 'medal_gold').setScrollFactor(0).setDepth(122).setScale(0);
    if (medal) {
      const mn = txt(this, w / 2 + 210, 208, MEDALS[medal].name, 17, '#ffe9a0', 5).setScrollFactor(0).setDepth(122).setAlpha(0);
      this.tweens.add({ targets: md, scale: 0.9, angle: 360, delay: 300 + 3 * 280, duration: 420, ease: 'Back.out', onStart: () => SFX.play('ready') });
      this.tweens.add({ targets: mn, alpha: 1, delay: 300 + 3 * 280 + 300, duration: 300 });
    } else md.setVisible(false);
    this.ui.setVisible(false); this.shieldRing.setVisible(false); this.bossUI && this.bossUI.setVisible(false);
    for (let k = 0; k < 3; k++) {
      const st = this.add.star(w / 2 + (k - 1) * 90, 160, 5, 18, 40, k < stars ? 0xffd23f : 0x3a3048).setStrokeStyle(5, 0x1c1420).setScrollFactor(0).setDepth(122).setScale(0);
      this.tweens.add({ targets: st, scale: k === 1 ? 1.2 : 1, angle: 360, delay: 300 + k * 280, duration: 380, ease: 'Back.out', onStart: () => k < stars && SFX.play('gem') });
    }
    const bw = Math.min(230, (w - 60) / 3);
    const b1 = this.coop ? button(this, w / 2 - bw - 12, 395, tr('🏠\uFE0E Меню'), () => { SFX.stopMusic(); COOP.leave(this); this.scene.start('home'); }, bw)
        : button(this, w / 2 - bw - 12, 395, tr('↻ Ще раз'), () => this.scene.restart({ hero: this.heroId, level: this.levelId }), bw),
      b2 = (!this.coop && bossWorld) ? button(this, w / 2, 395, tr('🎁\uFE0E Нагорода'), () => { SFX.stopMusic(); this.scene.start('finale', { hero: this.heroId, world: bossWorld, gift: this.gift && this.gift.pre }); }, bw)
        : button(this, w / 2, 395, tr('🗺\uFE0E Карта'), () => { SFX.stopMusic(); if (this.coop) COOP.leave(this); this.scene.start('map', { hero: this.heroId }); }, bw),
      // together: only the room's host (slot 0) presses «Далі», and both go on to the next level in the same room
      coopNext = this.coop && !this.coop.gone && typeof COOP !== 'undefined',
      b3 = coopNext ? (this.coop!.slot === 0
          ? button(this, w / 2 + bw + 12, 395, tr('▶\uFE0E Далі разом'), () => COOP.next(this), bw)
          : (this.nextWait = button(this, w / 2 + bw + 12, 395, tr('⏳\uFE0E Далі'), () => { if (this.coop!.gone) COOP.next(this, true); else this.banner(tr('«Далі» натискає {0}', this.coop!.partner.name || tr('друг')), 20); }, bw).setAlpha(0.55)))
        : button(this, w / 2 + bw + 12, 395, tr('▶\uFE0E Далі'), () => { SFX.stopMusic(); if (this.coop) COOP.leave(this); const nx = LEVELS[LEVELS.findIndex(L => L.id === lid) + 1]; if (nx && nx.ready && nx.id <= PROG.unlocked) { store.set('mapSel', nx.id); this.scene.start('game', { hero: this.heroId, level: nx.id }); } else this.scene.start('map', { hero: this.heroId }); }, bw);
    [ov, ...g, b1, b2, b3].forEach(o => o.setScrollFactor(0).setDepth(121));
    if (API.on()) button(this, w / 2, 470, tr('🏆\uFE0E Рекорди друзів'), () => { SFX.stopMusic(); this.scene.start('records', { level: lid, hero: this.heroId, from: 'game' }); }, 300).setScrollFactor(0).setDepth(121);
    try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
  }
  autoPause() { if (this.scene.isActive() && !this.coop) this.pauseGame(); }
  pauseGame() {
    if (this.won || this.scene.isPaused()) return; SFX.play('click');
    // co-op keeps running under the menu: a paused game stops sending its state, and after 3 s the server freezes the friend
    if (!this.coop) { try { this.music && this.music.pause(); SFX.music && SFX.music.pause(); } catch (e) {} this.scene.pause(); }
    this.scene.launch('pause', { from: 'game' });
  }
  toMenu() { STATS.levelEnd(this, 'quit'); SFX.stopMusic(); if (this.coop) COOP.leave(this); this.scene.stop('pause'); this.scene.start('home'); }
}
