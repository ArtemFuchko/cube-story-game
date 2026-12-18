// «Кубічні історії»: mini-game «Футбол» for two. A living black and white ball, build blocks, a field in an arena world.
// The rules here (FootRef) mirror server/football.go: the server is the judge online, FootRef judges bot matches locally.
import { CS, GRAV, H, JUMP, ME, PROG, ROWS, SFX, SUPER_MAX, TILE, WORLD_H, game, saveProg, skinPre } from '../engine/core';
import { LVL } from '../levels/shared/types';
import { loadArt, loadWorldArt } from '../levels/shared/art';
import { bgLayers, btnKey, stickRead, stickSetup, topInset, txt } from '../ui/ui';
import { AR, AR_GOLD, AR_INK, AR_PANEL, MINI, arAvatar, arBtn, arGround, arPanel, arToast, ballIcon, botReward, fitText, myName, winnerCrown } from './kit';
import { NET } from './net';
import { ArenaMatch, Fighter, RemoteFighter, botHero } from './arena';
import type { ArenaInput } from './arena';
import type { UiObj } from '../ui/ui';
const FB: { [k: string]: number } = { W: 960, G: AR.G, R: 22, GOAL_W: 96, BAR_H: 8, MATCH: 120000, GO: 1600, GOAL_MS: 2400, GRAV: 1300, KICK_VX: 620, KICK_VY: 380,
  SUP_VX: 1100, REACH: 80, BLOCK_MS: 6000, BLOCK_MAX: 3, RELOAD_MS: 8000, GOAL_COLS: 3, TRAP_FROM: 20000, COLS: 20, STEP: 10 };
FB.BAR_Y = FB.G - 144;
const FB_MOOD = { idle: 0, squish: 1, run: 2, dizzy: 3 };
const FB_TEAM = [0x4aa8f0, 0xff8a2a];   // my side is always blue on my screen
const FB_OWN = ['sava', 'ilya', 'alisa', 'sasha'];   // heroes with their own weapon-free idle / run / jump; the others are empty-handed anyway
interface FbBall { x: number; y: number; vx: number; vy: number; mood: number; moodT: number; glow: number; touchT: number; fleeT: number }
interface FbBlock { id: number; s: number; col: number; row: number; crack: number; born: number }
interface FbPlayer { x: number; y: number; vx: number; f: number; low: boolean }
interface FbBlockSpr { id: number; s: number; col: number; row: number; mine: boolean; spr: Phaser.GameObjects.Image; until: number }
type FbBtn = Phaser.GameObjects.Container & { r: number; bg: Phaser.GameObjects.Arc };

// no blocks in the 3 columns in front of your own goal: a wall there with the hero behind it stopped every shot
function fbNearOwnGoal(s: number, col: number): boolean { return s === 0 ? col < 2 + FB.GOAL_COLS : col > FB.COLS - 3 - FB.GOAL_COLS; }

// ---------------- referee (bot matches; the same rules run on the server) ----------------
// Canonical frame: slot 0 defends the left goal. emit(to, m): to = -1 both, else one slot.
class FootRef {
  declare emit: (to: number, m: FootServerMsg) => void; declare clock: number; declare phase: string; declare phaseT: number; declare left: number; declare tmT: number; declare gold: boolean;
  declare score: number[]; declare sup: number[]; declare blocks: FbBlock[]; declare blockID: number; declare used: number[]; declare reloadAt: number[]; declare p: (FbPlayer | null)[]; declare bumpT: number[];
  declare trapNext: number; declare trap: { x: number; at: number } | null; declare played: number; declare ball: FbBall | null;
  constructor(emit: (to: number, m: FootServerMsg) => void) {
    this.emit = emit; this.clock = 0; this.phase = 'idle'; this.phaseT = 0; this.left = FB.MATCH; this.tmT = 0; this.gold = false;
    this.score = [0, 0]; this.sup = [0, 0]; this.blocks = []; this.blockID = 0; this.used = [0, 0]; this.reloadAt = [0, 0]; this.p = [null, null]; this.bumpT = [0, 0];
    this.trapNext = 0; this.trap = null; this.played = 0; this.ball = null;
  }
  start() { this.kickoff(); }
  kickoff() {
    this.phase = 'go'; this.phaseT = FB.GO;
    this.ball = { x: FB.W / 2, y: FB.G - 220, vx: 0, vy: 0, mood: 0, moodT: 0, glow: 0, touchT: 0, fleeT: 0 };
    this.blocks = []; this.trap = null; this.used = [0, 0]; this.reloadAt = [0, 0];
    this.emit(-1, { t: 'ko', sc: this.score.slice(), sup: this.sup.slice(), left: this.left, gold: this.gold });
    this.sendBlocks();
  }
  tick(dt: number) {
    this.clock += dt;
    if (this.phase === 'go') { this.phaseT -= dt; if (this.phaseT <= 0) { this.phase = 'play'; this.emit(-1, { t: 'go', left: this.left }); } }
    else if (this.phase === 'goal') {
      this.phaseT -= dt; this.physics(dt);
      if (this.phaseT <= 0) { if (this.gold) return this.finish(); this.kickoff(); }
    } else if (this.phase === 'play') this.play(dt);
    if (this.phase !== 'end' && this.ball) this.sendBall();
  }
  play(dt: number) {
    this.played += dt;
    if (!this.gold) {
      this.left -= dt; this.tmT -= dt;
      if (this.tmT <= 0) { this.tmT = 1000; this.emit(-1, { t: 'tm', left: Math.max(0, this.left) }); }
      if (this.left <= 0) { if (this.score[0] !== this.score[1]) return this.finish(); this.gold = true; this.emit(-1, { t: 'gold' }); }
    }
    this.traps(); this.expireBlocks(); this.physics(dt);
    const s = this.scorer(); if (s >= 0) this.goal(s);
  }
  finish() { this.phase = 'end'; this.emit(-1, { t: 'end', w: this.score[1] > this.score[0] ? 1 : 0, sc: this.score.slice() }); }
  scorer() {
    const b = this.ball!; if (b.y < FB.BAR_Y + FB.BAR_H + FB.R * 0.5) return -1;
    if (b.x < FB.GOAL_W - FB.R) return 1; if (b.x > FB.W - FB.GOAL_W + FB.R) return 0; return -1;
  }
  goal(s: number) {
    this.score[s]++; this.phase = 'goal'; this.phaseT = FB.GOAL_MS;
    Object.assign(this.ball!, { mood: FB_MOOD.dizzy, moodT: this.clock + FB.GOAL_MS, glow: 0, vx: this.ball!.vx * 0.3 });
    this.emit(-1, { t: 'goal', s, sc: this.score.slice() });
  }
  onMsg(s: number, m: FootClientMsg) {
    if (m.t === 's') { if (this.state(s, m)) this.emit(1 - s, { t: 'o', x: Math.round(m.x), y: Math.round(m.y), vx: Math.round(m.vx), a: m.a, f: m.f, l: m.l, n: m.n }); }
    else if (m.t === 'k') this.kick(s, m);
    else if (m.t === 'bld') this.build(s, m);
    else return false;
    return true;
  }
  state(s: number, m: StateOut) {
    if (![m.x, m.y, m.vx].every(Number.isFinite) || m.x < -60 || m.x > FB.W + 60 || m.y < -400 || m.y > FB.G + 200) return false;
    this.p[s] = { x: m.x, y: m.y, vx: Phaser.Math.Clamp(m.vx, -1400, 1400), f: Math.sign(m.f), low: m.l === 1 }; return true;
  }
  near(s: number, m: KickOut | BuildOut): FbPlayer | null {
    const p = this.p[s]; if (!p || this.phase !== 'play' || !Number.isFinite(m.x) || Math.abs(m.x - p.x) > 120) return null;
    return { ...p, f: Math.sign(m.f) || 1 };
  }
  kick(s: number, m: KickOut) {
    const p = this.near(s, m); if (!p) return;
    this.breakBlocks(s, p);
    const b = this.ball!, fx = p.x + p.f * 28, fy = p.y - 40;
    if (Math.hypot(b.x - fx, b.y - fy) > FB.REACH) return;
    if (m.k === 'sup' && this.sup[s] >= SUPER_MAX) { this.sup[s] = 0; b.vx = p.f * FB.SUP_VX; b.vy = -160; b.glow = s + 1; }
    else { this.sup[s] = Math.min(SUPER_MAX, this.sup[s] + 1); const up = b.y < p.y - 100 ? FB.KICK_VY * 0.5 : FB.KICK_VY; b.vx = p.f * FB.KICK_VX + p.vx * 0.3; b.vy = -up; b.glow = 0; }
    this.touched(FB_MOOD.squish, 300);
    this.emit(-1, { t: 'fx', k: 'kick', s, x: Math.round(b.x), y: Math.round(b.y), sup: this.sup.slice() });
  }
  touched(mood: number, ms: number) { Object.assign(this.ball!, { mood, moodT: this.clock + ms, touchT: this.clock }); }
  breakBlocks(s: number, p: FbPlayer) {
    const x0 = Math.min(p.x, p.x + p.f * 70), x1 = Math.max(p.x, p.x + p.f * 70); let changed = false;
    for (const k of this.blocks) {
      const r = fbBlockRect(k); if (k.s === s || r.x1 < x0 || r.x0 > x1 || r.y1 < p.y - 90 || r.y0 > p.y) continue;
      k.crack++; changed = true;
      if (k.crack >= 2) this.emit(-1, { t: 'fx', k: 'brk', s, x: Math.round((r.x0 + r.x1) / 2), y: Math.round(r.y1) });
    }
    if (changed) this.dropBlocks(k => k.crack >= 2);
  }
  blockAt(col: number, row: number) { return this.blocks.find(k => k.col === col && k.row === row); }
  freeRow(col: number) { for (let row = 0; row < 2; row++) if (!this.blockAt(col, row)) return row; return -1; }
  build(s: number, m: BuildOut) {
    const p = this.near(s, m); if (!p || this.clock < this.reloadAt[s]) return;
    let col = Phaser.Math.Clamp(Math.floor((p.x + p.f * 44) / TILE), 2, FB.COLS - 3), row = this.freeRow(col);
    if (row < 0) { col = Phaser.Math.Clamp(col + p.f, 2, FB.COLS - 3); row = this.freeRow(col); if (row < 0) return; }
    if (fbNearOwnGoal(s, col)) return;
    if (++this.used[s] >= FB.BLOCK_MAX) { this.used[s] = 0; this.reloadAt[s] = this.clock + FB.RELOAD_MS; }
    const k = { id: ++this.blockID, s, col, row, crack: 0, born: this.clock };
    this.blocks.push(k);
    this.sendBlocks();
    this.popOut(s, k);
  }
  popOut(s: number, k: FbBlock) {
    const r = fbBlockRect(k), b = this.ball!;
    if (b.x + FB.R > r.x0 && b.x - FB.R < r.x1 && b.y + FB.R > r.y0 && b.y - FB.R < r.y1) { b.y = r.y0 - FB.R; b.vy = -650; this.touched(FB_MOOD.squish, 300); }
    const o = this.p[1 - s];
    if (o && o.x + 18 > r.x0 && o.x - 18 < r.x1 && o.y > r.y0 && o.y - 110 < r.y1) this.emit(1 - s, { t: 'pop' });
  }
  expireBlocks() { if (this.blocks.some(k => this.clock - k.born >= FB.BLOCK_MS)) this.dropBlocks(k => this.clock - k.born >= FB.BLOCK_MS); }
  dropBlocks(gone: (k: FbBlock) => boolean) {
    this.blocks = this.blocks.filter(k => !gone(k));
    for (const k of this.blocks) if (k.row === 1 && !this.blockAt(k.col, 0)) k.row = 0;
    this.sendBlocks();
  }
  blockList(): FbBlockWire[] { return this.blocks.map(k => [k.id, k.s, k.col, k.row, k.crack, Math.max(0, FB.BLOCK_MS - (this.clock - k.born))]); }
  sendBlocks() { this.emit(-1, { t: 'blk', l: this.blockList(), u: this.used.slice(), r: this.reloadAt.map(t => Math.max(0, t - this.clock)) }); }
  sendBall() { const b = this.ball!; this.emit(-1, { t: 'b', x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), m: b.mood, g: b.glow }); }
  traps() {
    if (this.trap && this.clock >= this.trap.at) {
      const x = this.trap.x, b = this.ball!; this.trap = null;
      if (Math.abs(b.x - x) < 70 && b.y > FB.G - 260) { b.vy = -650; b.vx = Math.random() < 0.5 ? 280 : -280; this.touched(FB_MOOD.squish, 300); }
      this.p.forEach((p, s) => { if (p && Math.abs(p.x - x) < 44) this.emit(-1, { t: 'stun', tgt: s }); });
    }
    if (!this.trap && this.played >= FB.TRAP_FROM && this.played >= this.trapNext) {
      const x = 150 + Math.random() * (FB.W - 300);
      this.trap = { x, at: this.clock + 1000 }; this.trapNext = this.played + 8000 + Math.random() * 3000;
      this.emit(-1, { t: 'hz', x: Math.round(x), d: 1000 });
    }
  }
  // ---------- the living ball ----------
  physics(dt: number) {
    for (let left = dt; left > 0; left -= FB.STEP) this.step(Math.min(left, FB.STEP) / 1000);
    const b = this.ball!;
    if (b.mood !== FB_MOOD.idle && this.clock >= b.moodT) b.mood = FB_MOOD.idle;
    if (this.phase === 'play') this.flee();
  }
  step(sec: number) {
    const b = this.ball!, R = FB.R;
    b.vy += FB.GRAV * (b.glow ? 0.25 : 1) * sec; b.x += b.vx * sec; b.y += b.vy * sec;
    if (b.y + R > FB.G) { b.y = FB.G - R; b.vy = -b.vy * 0.55; if (Math.abs(b.vy) < 120) b.vy = 0; b.vx *= 1 - Math.min(1, 1.6 * sec); }
    if (b.y - R < 0) { b.y = R; b.vy = Math.abs(b.vy) * 0.5; }
    if (b.x - R < 0 || b.x + R > FB.W) { b.x = Phaser.Math.Clamp(b.x, R, FB.W - R); b.vx = -b.vx * 0.45; b.glow = 0; }
    let hit = fbBounce(b, 0, FB.BAR_Y, FB.GOAL_W, FB.BAR_Y + FB.BAR_H, 0.5);
    hit = fbBounce(b, FB.W - FB.GOAL_W, FB.BAR_Y, FB.W, FB.BAR_Y + FB.BAR_H, 0.5) || hit;
    for (const k of this.blocks) { const r = fbBlockRect(k); hit = fbBounce(b, r.x0, r.y0, r.x1, r.y1, 0.5) || hit; }
    if (hit) b.glow = 0;
    this.bump(0); this.bump(1);
  }
  bump(s: number) {
    const p = this.p[s], b = this.ball!; if (!p || this.clock < this.bumpT[s]) return;
    const top = p.y - (p.low ? 60 : 110), dx = b.x - Phaser.Math.Clamp(b.x, p.x - 18, p.x + 18), dy = b.y - Phaser.Math.Clamp(b.y, top, p.y);
    if (dx * dx + dy * dy >= FB.R * FB.R) return;
    this.bumpT[s] = this.clock + 120;
    if (b.glow && b.glow !== s + 1) { b.glow = 0; b.vx *= -0.3; }
    if (b.y < top) { b.y = top - FB.R; b.vy = -560; b.vx = b.vx * 0.5 + p.f * 120 + p.vx * 0.3; this.touched(FB_MOOD.squish, 250); return; }
    const dir = b.x < p.x ? -1 : 1;
    b.x = p.x + dir * (18 + FB.R);
    b.vx = p.vx * dir > 0 ? p.vx * 1.15 + dir * 60 : dir * Math.max(Math.abs(b.vx) * 0.5, 120);
    if (b.y >= FB.G - FB.R - 1) b.vy = Math.min(b.vy, -140);
    b.touchT = this.clock;
  }
  flee() {
    const b = this.ball!;
    if (b.y < FB.G - FB.R - 1 || Math.abs(b.vx) > 50 || this.clock - b.touchT < 700 || this.clock < b.fleeT) return;
    let near = -1;
    this.p.forEach((p, s) => { if (p && Math.abs(p.x - b.x) < 170 && (near < 0 || Math.abs(p.x - b.x) < Math.abs(this.p[near]!.x - b.x))) near = s; });
    if (near < 0) return;
    const dir = b.x < this.p[near]!.x ? -1 : 1;
    Object.assign(b, { vx: dir * 190, vy: -320, fleeT: this.clock + 1300, mood: FB_MOOD.run, moodT: this.clock + 600 });
  }
  forfeit(s: number) { if (this.phase === 'end') return; this.phase = 'end'; this.emit(-1, { t: 'end', w: 1 - s, sc: this.score.slice() }); }
}
function fbBlockRect(k: { col: number; row: number }) { const x0 = k.col * TILE, y1 = FB.G - k.row * TILE; return { x0, y0: y1 - TILE, x1: x0 + TILE, y1 }; }
function fbBounce(b: { x: number; y: number; vx: number; vy: number }, x0: number, y0: number, x1: number, y1: number, bounce: number): boolean {
  const dx = b.x - Phaser.Math.Clamp(b.x, x0, x1), dy = b.y - Phaser.Math.Clamp(b.y, y0, y1), d = Math.hypot(dx, dy);
  if (d >= FB.R) return false;
  const nx = d > 0 ? dx / d : 0, ny = d > 0 ? dy / d : -1;   // the centre inside the box: out through the top
  b.x += nx * (FB.R - d); b.y += ny * (FB.R - d);
  const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny; }
  return true;
}

// weapon-free hero anims under the key prefix fb_<hero> (the Fighter plays ak + '_idle' ... like a skin)
function footAnims(scene: Phaser.Scene, hero: string): string {
  const pre = 'fb_' + hero, src = scene.textures.exists(pre + '_idle') ? pre : hero, kick = scene.textures.exists(pre + '_kick') ? pre + '_kick' : hero + '_attack';
  const an = scene.anims, A = (key: string, tex: string, rate: number, rep = -1, frames?: number[]) => { if (!an.exists(key) && scene.textures.exists(tex)) an.create({ key, frames: an.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep }); };
  A(pre + '_idle', src + '_idle', 5); A(pre + '_run', src + '_run', 14);
  A(pre + '_up', src + '_jump', 1, 0, [0]); A(pre + '_down', src + '_jump', 1, 0, [1]); A(pre + '_hurt', src + '_jump', 1, 0, [1]);
  A(pre + '_attack', kick, 18, 0); A(pre + '_super', kick, 12, 0); A(pre + '_slide', kick, 10, 0);
  return pre;
}
const footArt = (hero: string): string[] => FB_OWN.includes(hero) ? ['idle', 'run', 'jump', 'kick'].map(a => `fb_${hero}_${a}`) : hero === 'matvii' ? [] : [`fb_${hero}_kick`];

// ---------------- the match ----------------
// data: { mode: 'bot'|'net', lvl, slot, me: {name, hero, pre, id}, opp: {...}, room, quick }
// The screen is the LOCAL frame: my goal is on the left. Online, slot 1 sees the field mirrored (x -> W - x).
// football input: the arena moves plus build (a block wall); held keeps last frame's keys for edge presses
type FootInput = { [k in 'left' | 'right' | 'jump' | 'attack' | 'super' | 'build']: boolean | null };
type FootHeld = { super?: boolean; build?: boolean };
class FootMatch extends Phaser.Scene {
  declare d: MatchData; declare mode: string; declare lvl: number; declare slot: number; declare op: number; declare mir: boolean;
  declare phase: string; declare score: number[]; declare sup: number[]; declare left: number; declare gold: boolean; declare ended: boolean;
  declare sendT: number; declare ballS: (BallMsg & { at: number }) | null; declare blockSpr: FbBlockSpr[]; declare blkUsed: number[]; declare reloadEnd: number[]; declare waitOv: UiObj[] | null; declare held: FootHeld; declare laughT: number; declare spin: number;
  declare bot: { kickCd: number; buildCd: number; jumpCd: number }; declare botHeld: FootHeld;
  declare bg: ReturnType<typeof bgLayers>; declare me: Fighter; declare opp: Fighter | RemoteFighter; declare F: (Fighter | RemoteFighter)[]; declare rings: Phaser.GameObjects.Ellipse[]; declare keys: Record<string, Phaser.Input.Keyboard.Key> | null;
  declare ref: FootRef; declare send: (m: FootClientMsg) => void;
  declare solids: Phaser.Physics.Arcade.StaticGroup; declare blockG: Phaser.Physics.Arcade.StaticGroup; declare goals: Phaser.GameObjects.Image[];
  declare ghost: Phaser.GameObjects.Graphics; declare reloadG: Phaser.GameObjects.Graphics; declare trapG: Phaser.GameObjects.Graphics;
  declare shadow: Phaser.GameObjects.Ellipse; declare glow: Phaser.GameObjects.Arc; declare ball: Phaser.GameObjects.Sprite;
  declare ui: Phaser.GameObjects.Container; declare boardG: Phaser.GameObjects.Graphics; declare btnG: Phaser.GameObjects.Graphics; declare av: Phaser.GameObjects.Container[]; declare scoreT: Phaser.GameObjects.Text[];
  declare btn: Record<string, FbBtn>; declare menuB: Phaser.GameObjects.Container; declare menuZ: Phaser.GameObjects.Zone;
  declare top: number; declare bx: number; declare by: number; declare boardKey: string; declare trailT: number;
  declare showWait: (s: string, secs: number) => void; declare hideWait: () => void; declare spark: (x: number, y: number) => void; declare cleanup: () => void; declare autoPause: () => void;
  constructor() { super('footMatch'); }
  init(d: MatchData) {
    this.d = d; this.mode = d.mode || 'bot'; this.lvl = d.lvl || 1; this.slot = d.slot || 0; this.op = 1 - this.slot; this.mir = this.slot === 1;
    this.phase = 'go'; this.score = [0, 0]; this.sup = [0, 0]; this.left = FB.MATCH; this.gold = false; this.ended = false;
    this.sendT = 0; this.ballS = null; this.blockSpr = []; this.blkUsed = [0, 0]; this.reloadEnd = [0, 0]; this.waitOv = null; this.held = {}; this.laughT = 0; this.spin = 0;
    this.bot = { kickCd: 0, buildCd: 4000, jumpCd: 0 };
  }
  preload() {
    loadWorldArt(this, [this.lvl]); const LV = LVL[this.lvl]; if (LV && LV.preload) LV.preload(this);
    loadArt(this, ['fb_ball', 'fb_block', 'fb_goal', 'fb_btn', ...footArt(this.d.me.hero), ...footArt(this.d.opp.hero)]);
  }
  toC<T extends Mirrored>(m: T): T { if (!this.mir) return m; const o: Mirrored = { ...m }; if (o.x != null) o.x = FB.W - o.x; if (o.vx != null) o.vx = -o.vx; if (o.f != null) o.f = -o.f; return o as T; }
  fromC(m: FootNetMsg) {
    const o = this.toC(m);
    if (o !== m && (o as BlkMsg).l && o.t === 'blk') o.l = o.l.map((k: FbBlockWire): FbBlockWire => [k[0], k[1], FB.COLS - 1 - k[2], k[3], k[4], k[5]]);
    return o;
  }
  create() {
    const me = this.d.me, op = this.d.opp;
    this.physics.world.gravity.y = GRAV; this.physics.world.setBounds(-300, 0, FB.W + 600, WORLD_H + 400);
    this.bg = bgLayers(this, this.lvl);
    this.buildField();
    this.me = this.fighter(Fighter, 200, me.hero, 1) as Fighter; this.me.s.setDepth(10);
    this.opp = this.fighter(this.mode === 'bot' ? Fighter : RemoteFighter, FB.W - 200, op.hero, -1);
    for (const F of this.mode === 'bot' ? [this.me, this.opp] : [this.me]) for (const g of [this.solids, this.blockG]) this.physics.add.collider(F.s, g);
    this.F = []; this.F[this.slot] = this.me; this.F[this.op] = this.opp;
    this.rings = FB_TEAM.map(c => this.add.ellipse(0, 0, 64, 13, c, 0.85).setStrokeStyle(3, AR_INK).setDepth(8));   // team colour under the feet
    this.buildBall(); this.buildHUD();
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,SPACE,A,D,W,S,J,K,X,C,Z,L,B') as Record<string, Phaser.Input.Keyboard.Key> : null;
    this.scale.on('resize', this.layoutUI, this); this.events.once('shutdown', () => { this.scale.off('resize', this.layoutUI, this); this.cleanup(); });
    this.cameras.main.fadeIn(250); this.camTo(true);
    SFX.playMusic(this, (LVL[this.lvl] && LVL[this.lvl].music) || 'music_menu');
    if (this.mode === 'bot') {
      this.ref = new FootRef((to, m) => { if (m.t === 'o') return; if (to < 0 || to === this.slot) this.onMsg(m); else if (m.t === 'pop') (this.opp as Fighter).s.setVelocityY(-JUMP * 0.9); });
      this.send = m => this.ref.onMsg(this.slot, m);
      this.ref.start();
      this.game.events.on('hidden', this.autoPause, this);
    } else {
      this.send = m => NET.send(this.toC(m));
      NET.handler = m => this.onMsg(this.fromC(m as FootNetMsg));
      NET.flushPending();
    }
  }
  fighter(Cls: typeof Fighter | typeof RemoteFighter, x: number, hero: string, facing: number) {
    const F = new Cls(this, x, hero, hero, facing), pre = footAnims(this, hero);
    F.ak = pre; F.lastA = -1; F.s.setTexture(this.anims.get(pre + '_idle').frames[0].textureKey); F.s.play(pre + '_idle');
    return F;
  }
  // ---------- field: the world's ground, goals, crossbars to stand on, side walls ----------
  buildField() {
    const LV = LVL[this.lvl] || LVL[1], T = LV.tiles['#'] || ['tile_grass', 'tile_dirt'];
    for (let c = -20; c < FB.COLS + 20; c++) for (let r = 9; r < ROWS; r++) this.add.image(c * TILE, r * TILE, r === 9 ? T[0] : T[1]).setOrigin(0).setDisplaySize(TILE, TILE).setDepth(4);
    const g = this.add.graphics().setDepth(5); g.fillStyle(0xffffff, 0.55);
    for (const x of [FB.GOAL_W, FB.W / 2, FB.W - FB.GOAL_W]) g.fillRect(x - 3, FB.G - 2, 6, 6);
    g.fillRect(FB.GOAL_W, FB.G - 1, FB.W - 2 * FB.GOAL_W, 3);
    for (const wx of [-TILE / 2, FB.W + TILE / 2]) for (let r = 0; r < 4; r++) this.add.image(wx, FB.G - TILE / 2 - r * TILE, 'tile_stone').setDisplaySize(TILE, TILE).setDepth(7);
    this.solids = this.physics.add.staticGroup();
    const wall = (x: number, y: number, w: number, h: number) => { const z = this.add.zone(x, y, w, h); this.physics.add.existing(z, true); this.solids.add(z); };
    wall(FB.W / 2, FB.G + 48, FB.W + 1200, 96); wall(-10, WORLD_H / 2, 20, WORLD_H * 2); wall(FB.W + 10, WORLD_H / 2, 20, WORLD_H * 2);
    wall(FB.GOAL_W / 2, FB.BAR_Y + FB.BAR_H / 2, FB.GOAL_W, FB.BAR_H); wall(FB.W - FB.GOAL_W / 2, FB.BAR_Y + FB.BAR_H / 2, FB.GOAL_W, FB.BAR_H);
    const ox = 230 / 440, oy = 340 / 360;
    this.goals = [this.add.image(FB.GOAL_W, FB.G, 'fb_goal', 0).setOrigin(ox, oy).setDepth(12),
      this.add.image(FB.W - FB.GOAL_W, FB.G, 'fb_goal', 1).setOrigin(1 - ox, oy).setFlipX(true).setDepth(12)];
    this.blockG = this.physics.add.staticGroup();
    this.ghost = this.add.graphics().setDepth(9); this.reloadG = this.add.graphics().setDepth(12);
    this.trapG = this.add.graphics().setDepth(6);
  }
  buildBall() {
    this.shadow = this.add.ellipse(0, FB.G + 2, 46, 10, 0x1e143c, 0.25).setDepth(8);
    this.glow = this.add.circle(0, 0, 40, 0xffffff, 0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(10).setVisible(false);
    this.ball = this.add.sprite(FB.W / 2, FB.G - 220, 'fb_ball', 0).setOrigin(0.5, 210 / 260).setDepth(11);
  }
  // ---------- HUD: scoreboard (faces, goals, a melting clock, super cells) + touch buttons ----------
  buildHUD() {
    const ui = this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.boardG = this.add.graphics(); ui.add(this.boardG);
    this.av = [this.add.container(0, 0), this.add.container(0, 0)]; ui.add(this.av);
    arAvatar(this, 0, 0, 24, this.d.me, this.av[0]); arAvatar(this, 0, 0, 24, this.d.opp, this.av[1]);
    this.scoreT = [txt(this, 0, 0, '0', 44, '#ffffff', 8), txt(this, 0, 0, '0', 44, '#ffffff', 8)]; ui.add(this.scoreT);
    this.input.addPointer(3); this.btn = {};
    const mk = (id: string, r: number, frame?: number) => {
      const c = this.add.container(0, 0) as FbBtn, g = this.add.circle(0, 0, r, AR_INK, 0.38).setStrokeStyle(4, 0xffffff, 0.7); c.add(g);
      if (frame != null) c.add(this.add.image(0, 0, 'fb_btn', frame).setScale(r / 50));
      else c.add(txt(this, 0, 0, { left: '◀︎', right: '▶︎', jump: '▲', super: '★' }[id], r * 0.62, id === 'super' ? '#ffd23f' : '#ffffff', 5));
      c.r = r; c.bg = g; btnKey(this, c, id, r); ui.add(c); this.btn[id] = c; return c;
    };
    mk('left', 46); mk('right', 46); mk('jump', 50); mk('kick', 50, 0); mk('super', 44); mk('build', 40, 1);
    stickSetup(this, ui, this.btn);
    this.btnG = this.add.graphics(); ui.add(this.btnG);
    this.menuB = this.add.container(0, 0); this.menuB.add([this.add.circle(0, 0, 22, AR_INK, 0.45).setStrokeStyle(3, 0xffffff, 0.6), txt(this, 0, 1, '☰', 22, '#ffffff', 4)]); ui.add(this.menuB);
    this.menuZ = this.add.zone(0, 0, 110, 96).setScrollFactor(0).setDepth(101).setInteractive({ useHandCursor: true });
    this.menuZ.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); this.openMenu(); });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.openMenu());
    this.layoutUI();
  }
  layoutUI() {
    const w = this.scale.width, b = this.btn, top = topInset(); this.top = top;
    this.bg.forEach(s => s.setSize(w, H));
    b.left.setPosition(70, H - 70); b.right.setPosition(180, H - 70);
    b.kick.setPosition(w - 75, H - 75); b.jump.setPosition(w - 200, H - 172); b.super.setPosition(w - 92, H - 196); b.build.setPosition(w - 190, H - 60);
    this.menuB.setPosition(w / 2, H - 32); this.menuZ.setPosition(w / 2, H - 40);
    this.bx = w / 2; this.by = 10 + top;
    this.av[0].setPosition(this.bx - 120, this.by + 34); this.av[1].setPosition(this.bx + 120, this.by + 34);
    this.scoreT[0].setPosition(this.bx - 62, this.by + 34); this.scoreT[1].setPosition(this.bx + 62, this.by + 34);
    this.board(); this.camTo(true);
  }
  board() {
    const x = this.bx, y = this.by, W = 330, k = this.gold ? 1 : Phaser.Math.Clamp(this.left / FB.MATCH, 0, 1);
    const n = this.reloadLeft(this.slot) > 0 ? 0 : FB.BLOCK_MAX - this.blkUsed[this.slot], sb = this.btn.super;
    const key = `${x},${y},${sb.x},${sb.y},${this.gold},${Math.ceil(k * 240)},${this.score},${this.sup},${n}`;
    if (key === this.boardKey) return; this.boardKey = key;
    const g = this.boardG; g.clear();
    g.fillStyle(AR_INK, 1); g.fillRoundedRect(x - W / 2 - 4, y - 4, W + 8, 86, 18);
    g.fillStyle(AR_PANEL, 1); g.fillRoundedRect(x - W / 2, y, W, 78, 15); g.lineStyle(4, this.gold ? 0xffb02a : AR_GOLD, 1); g.strokeRoundedRect(x - W / 2, y, W, 78, 15);
    for (const i of [0, 1]) { g.fillStyle(FB_TEAM[i], 1); g.fillRoundedRect(x + (i ? 92 : -148), y + 6, 56, 6, 3); }
    // clock: a pie that melts away; gold for the golden goal
    const cy = y + 34;
    g.fillStyle(0xf4f4ee, 1); g.fillCircle(x, cy, 20); g.fillStyle(AR_INK, 1); g.fillCircle(x, cy, 17);
    if (k > 0) { g.fillStyle(this.gold ? 0xffb02a : k < 0.15 ? 0xff7a5a : AR_GOLD, 1); g.slice(x, cy, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k, false); g.fillPath(); }
    // super cells under each face
    for (const i of [0, 1]) {
      const s = i ? this.op : this.slot, full = this.sup[s] >= SUPER_MAX, ax = x + (i ? 120 : -120);
      for (let c = 0; c < SUPER_MAX; c++) { const px = ax - 45 + c * 15; g.fillStyle(AR_INK, 1); g.fillRoundedRect(px - 1, y + 64, 14, 9, 3); g.fillStyle(c < this.sup[s] ? (full ? 0xffb02a : AR_GOLD) : 0x3a3048, 1); g.fillRoundedRect(px, y + 65, 12, 7, 3); }
    }
    this.scoreT[0].setText(String(this.score[this.slot])); this.scoreT[1].setText(String(this.score[this.op]));
    // super button: a ring that fills, gold when ready; build button: 3 dots = blocks left before the reload
    const bg = this.btnG, kk = this.sup[this.slot] / SUPER_MAX; bg.clear();
    bg.lineStyle(8, AR_GOLD, 1); bg.beginPath(); bg.arc(sb.x, sb.y, sb.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * kk); bg.strokePath();
    sb.bg.setFillStyle(kk >= 1 ? 0xffb02a : AR_INK, kk >= 1 ? 0.85 : 0.38);
    const bb = this.btn.build;
    for (let i = 0; i < FB.BLOCK_MAX; i++) { bg.fillStyle(AR_INK, 1); bg.fillCircle(bb.x + (i - 1) * 16, bb.y + bb.r + 12, 6); bg.fillStyle(i < n ? 0xc8935a : 0x5a5060, 1); bg.fillCircle(bb.x + (i - 1) * 16, bb.y + bb.r + 12, 4); }
  }
  readTouch() {
    const st = { left: false, right: false, jump: false, kick: false, super: false, build: false };
    const sp = stickRead(this, st);
    for (const ptr of this.input.manager.pointers) {
      if (!ptr.isDown || ptr === sp) continue; let best: string | null = null, bd = 1e9;
      for (const id in this.btn) { const b = this.btn[id], d = Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y); if (d < b.r + 22 && d - b.r < bd) { bd = d - b.r; best = id; } }
      if (best) st[best as keyof typeof st] = true;
    }
    for (const id in this.btn) this.btn[id].setScale(st[id as keyof typeof st] ? 0.9 : 1);
    const K = this.keys, kd = (k: string) => K && K[k] && K[k].isDown;
    return { left: st.left || kd('LEFT') || kd('A'), right: st.right || kd('RIGHT') || kd('D'), jump: st.jump || kd('UP') || kd('W') || kd('SPACE'),
      attack: st.kick || kd('J') || kd('X') || kd('Z'), super: st.super || kd('K') || kd('C'), build: st.build || kd('DOWN') || kd('S') || kd('L') || kd('B') };
  }
  // ---------- loop ----------
  update(time: number, delta: number) {
    const dt = Math.min(delta, 100), locked = this.phase === 'go' || this.ended || !!this.waitOv;
    this.drive(this.me, this.readTouch(), dt, locked, this.slot, (m: FootClientMsg) => this.send(m), this.held);
    if (this.mode === 'bot') {
      this.drive(this.opp as Fighter, this.botThink(dt), dt, locked, this.op, (m: FootClientMsg) => this.ref.onMsg(this.op, this.toC(m)), this.botHeld || (this.botHeld = {}));
      this.ref.onMsg(this.slot, this.me.state()); this.ref.onMsg(this.op, (this.opp as Fighter).state());
      this.ref.tick(dt);
    } else {
      (this.opp as RemoteFighter).update(this.time.now, dt);
      this.sendT -= delta; if (this.sendT <= 0) { this.sendT = 50; this.send(this.me.state()); }
    }
    if (this.phase === 'play' && !this.gold && !this.waitOv) { this.left -= dt; }
    [this.me, this.opp].forEach((F, i) => this.rings[i].setPosition(F.x, F.y + 2));
    this.drawBall(dt); this.drawGhost(); this.drawReload(); this.blinkBlocks(); this.board(); this.camTo(false);
  }
  // inp from touch or the bot; the kick is the attack swing, the super a kick with the full meter, build a tap
  drive(F: Fighter, inp: FootInput, dt: number, locked: boolean, slot: number, send: (m: FootClientMsg) => void, held: FootHeld) {
    const edge = (k: 'super' | 'build') => inp[k] && !held[k];
    const sup = edge('super') && this.sup[slot] >= SUPER_MAX && !locked;
    const ev = F.update({ ...inp, attack: inp.attack || sup, down: false, super: false } as ArenaInput, dt, locked, false);
    if (ev === 'swing') { send({ t: 'k', x: Math.round(F.x), y: Math.round(F.y), f: F.facing, k: sup ? 'sup' : '' }); if (sup) this.superFx(F, slot); }
    if (edge('build') && !locked && F.hurtT <= 0) { send({ t: 'bld', x: Math.round(F.x), y: Math.round(F.y), f: F.facing }); SFX.play('check'); }
    Object.assign(held, { super: inp.super, build: inp.build });
  }
  camTo(snap: boolean) {
    const cam = this.cameras.main, w = this.scale.width; cam.scrollY = WORLD_H - H;
    let tx = FB.W / 2 - w / 2;
    if (w < FB.W + 40) { const fx = this.me ? this.me.x * 0.6 + this.ball.x * 0.4 : FB.W / 2; tx = Phaser.Math.Clamp(fx - w / 2, -20, FB.W + 20 - w); }
    cam.scrollX = snap ? tx : cam.scrollX + (tx - cam.scrollX) * 0.12;
    this.bg.forEach(b => b.tilePositionX = cam.scrollX * b.par!);
  }
  // the ball is drawn ahead of the last snapshot along its flight, then eased in: no jumps at 20 updates a second
  drawBall(dt: number) {
    const s = this.ballS, sp = this.ball; if (!s) return;
    const e = Math.min(0.2, (this.time.now - s.at) / 1000);
    let x = s.x + s.vx * e, y = s.y + s.vy * e + 0.5 * FB.GRAV * (s.g ? 0.25 : 1) * e * e; y = Math.min(y, FB.G - FB.R);
    x = Phaser.Math.Clamp(x, FB.R, FB.W - FB.R);
    const k = Math.min(1, dt / 60), cx = sp.x + (x - sp.x) * k, cy = sp.y + (y + FB.R - sp.y) * k;   // the sprite's origin is the ball's bottom
    const moved = cx - sp.x; sp.setPosition(cx, cy);
    let fr; this.laughT -= dt;
    if (s.m === FB_MOOD.squish) { fr = 4; this.laughT = 650; } else if (s.m === FB_MOOD.dizzy) fr = 7; else if (s.m === FB_MOOD.run) fr = 6; else if (this.laughT > 0) fr = 5;
    else { this.spin += moved / 30; fr = ((Math.floor(this.spin) % 4) + 4) % 4; }
    sp.setFrame(fr); if (Math.abs(s.vx) > 20) sp.setFlipX(s.vx < 0);
    const hgt = FB.G - cy; this.shadow.setPosition(cx, FB.G + 2).setScale(Phaser.Math.Clamp(1 - hgt / 400, 0.35, 1)).setAlpha(Phaser.Math.Clamp(1 - hgt / 500, 0.2, 1));
    const gl = s.g > 0; this.glow.setVisible(gl);
    if (gl) {
      this.glow.setPosition(cx, cy - FB.R).setFillStyle(FB_TEAM[(s.g - 1) === this.slot ? 0 : 1], 0.5).setScale(1 + Math.sin(this.time.now / 60) * 0.1);
      if (this.time.now - (this.trailT || 0) < 35) return; this.trailT = this.time.now;
      const tr2 = this.add.circle(cx, cy - FB.R, 18, FB_TEAM[(s.g - 1) === this.slot ? 0 : 1], 0.55).setDepth(9);
      this.tweens.add({ targets: tr2, scale: 0.2, alpha: 0, duration: 260, onComplete: () => tr2.destroy() });
    }
  }
  // where a tap on «build» puts the block: shown all the time, faint
  drawGhost() {
    const g = this.ghost; g.clear(); if (this.phase !== 'play' || this.ended) return;
    const F = this.me, col = Phaser.Math.Clamp(Math.floor((F.x + F.facing * 44) / TILE), 2, FB.COLS - 3);
    if (this.reloadLeft(this.slot) > 0 || fbNearOwnGoal(0, col)) return;   // the local frame puts my goal on the left
    const used = (r: number) => this.blockSpr.some(o => o.col === col && o.row === r), row = used(0) ? (used(1) ? -1 : 1) : 0; if (row < 0) return;
    const x = col * TILE, y = FB.G - (row + 1) * TILE;
    g.lineStyle(3, 0xbfe4ff, 0.55); g.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6); g.fillStyle(0x4aa8f0, 0.12); g.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
  }
  reloadLeft(s: number) { return Math.max(0, this.reloadEnd[s] - this.time.now); }
  // over the head while a hero reloads: a block with a gold ring that runs down
  drawReload() {
    const g = this.reloadG; g.clear(); if (this.ended) return;
    for (const [s, F] of [[this.slot, this.me], [this.op, this.opp]] as [number, Fighter | RemoteFighter][]) {
      const left = this.reloadLeft(s); if (left <= 0) continue;
      const x = F.x, y = F.y - 150;
      g.fillStyle(AR_INK, 0.85); g.fillCircle(x, y, 19);
      g.fillStyle(0xc8935a, 1); g.fillRoundedRect(x - 8, y - 8, 16, 16, 3); g.lineStyle(2, AR_INK, 1); g.strokeRoundedRect(x - 8, y - 8, 16, 16, 3);
      g.lineStyle(4, AR_GOLD, 1); g.beginPath(); g.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left / FB.RELOAD_MS); g.strokePath();
    }
  }
  setBlocks(l: [number, number, number, number, number, number][]) {
    this.blockSpr.forEach(o => o.spr.destroy()); this.blockG.clear(true, true);
    this.blockSpr = l.map(([id, s, col, row, crack, msLeft]) => {
      const mine = s === this.slot, x = col * TILE + TILE / 2, y = FB.G - row * TILE;
      const spr = this.add.image(x, y, 'fb_block', (mine ? 0 : 3) + Math.min(2, crack)).setOrigin(56 / 112, 104 / 112).setDepth(7);
      const z = this.add.zone(x, y - TILE / 2, TILE, TILE); this.physics.add.existing(z, true); this.blockG.add(z);
      return { id, s, col, row, mine, spr, until: this.time.now + msLeft };
    });
  }
  blinkBlocks() { const now = this.time.now; for (const o of this.blockSpr) o.spr.setAlpha(o.until - now < 2000 && Math.floor(now / 120) % 2 ? 0.35 : 1); }
  // ---------- messages from the referee (local or server), already in the local frame ----------
  onMsg(m: FootNetMsg) {
    if (!this.me || !this.me.s.active) return;
    switch (m.t) {
      case 'ko': this.kickoff(m); break;
      case 'go': this.phase = 'play'; if (m.left != null) this.left = m.left; SFX.play('check'); this.pulse(this.ball.x, this.ball.y - FB.R, 0xffffff); break;
      case 'tm': this.left = m.left; break;
      case 'gold': this.gold = true; SFX.play('ready'); this.pulse(this.bx + this.cameras.main.scrollX, this.by + 34 + this.cameras.main.scrollY, 0xffb02a); break;
      case 'b': this.ballS = { ...m, at: this.time.now }; break;
      case 'blk': this.setBlocks(m.l || []); if (m.u) this.blkUsed = m.u; if (m.r) this.reloadEnd = m.r.map((ms: number) => this.time.now + ms); break;
      case 'fx': this.fx(m); break;
      case 'goal': this.goalFx(m); break;
      case 'hz': this.trapFx(m); break;
      case 'stun': this.stun(m.tgt); break;
      case 'pop': this.me.s.setVelocityY(-JUMP * 0.9); break;
      case 'st': this.score = m.sc; this.sup = m.sup; this.left = m.left; this.gold = m.gold; if (m.phase !== 'end') this.phase = m.phase === 'play' ? 'play' : 'go'; break;
      case 'end': this.matchEnd(m); break;
      default: this.netMsg(m);
    }
  }
  kickoff(m: KoMsg) {
    this.phase = 'go'; this.score = m.sc; this.sup = m.sup; this.left = m.left; this.gold = !!m.gold;
    this.me.reset(200, 1); this.opp.reset(FB.W - 200, -1); this.ballS = null; this.ball.setPosition(FB.W / 2, FB.G - 220 + FB.R).setFrame(0);
    this.goals.forEach(gl => gl.clearTint()); this.camTo(true); SFX.play('ready');
  }
  fx(m: FxKickMsg | FxBrkMsg) {
    if (m.sup) this.sup = m.sup;
    if (m.k === 'kick') { this.spark(m.x, m.y); }
    if (m.k === 'brk') {
      SFX.play('kill');
      for (let i = 0; i < 7; i++) { const p = this.add.rectangle(m.x, m.y - TILE / 2, 10 + Math.random() * 8, 7, i % 2 ? 0xc8935a : 0x8a5a2c).setStrokeStyle(2, AR_INK).setDepth(13);
        this.tweens.add({ targets: p, x: m.x + (Math.random() - 0.5) * 140, y: m.y - TILE / 2 - 40 - Math.random() * 60, angle: Math.random() * 360, alpha: 0, duration: 500, ease: 'Quad.out', onComplete: () => p.destroy() }); }
    }
  }
  superFx(F: Fighter, slot: number) { this.pulse(F.x + F.facing * 30, F.y - 40, FB_TEAM[slot === this.slot ? 0 : 1]); this.cameras.main.shake(120, 0.004); }
  goalFx(m: FootGoalMsg) {
    this.phase = 'goal'; this.score = m.sc; const mine = m.s === this.slot, net = this.goals[mine ? 1 : 0], col = FB_TEAM[mine ? 0 : 1];
    SFX.play(mine ? 'win' : 'kill'); this.cameras.main.shake(200, 0.006);
    net.setTint(0xfff6a0); this.time.delayedCall(900, () => net.active && net.clearTint());
    const cx = mine ? FB.W - FB.GOAL_W / 2 : FB.GOAL_W / 2, cy = FB.G - 90;
    for (let i = 0; i < 36; i++) { const c = this.add.rectangle(cx, cy, 8, 12, i % 3 ? col : AR_GOLD).setDepth(30), a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 220;
      this.tweens.add({ targets: c, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.7 + 80, angle: Math.random() * 720, alpha: 0, duration: 1100 + Math.random() * 500, ease: 'Quad.out', onComplete: () => c.destroy() }); }
    this.pulse(cx, cy, col);
  }
  // a world trap: a warning on the ground for 1 s, then a block of the world falls there
  trapFx(m: TrapMsg) {
    const LV = LVL[this.lvl] || LVL[1], tex = (LV.tiles['#'] || ['tile_stone'])[0], g = this.trapG, x = m.x, t0 = this.time.now;
    const warn = this.time.addEvent({ delay: 30, loop: true, callback: () => { g.clear(); const k = (this.time.now - t0) / m.d; if (k >= 1) return; g.fillStyle(0xff3a2a, 0.25 + 0.25 * Math.abs(Math.sin(k * 12))); g.fillEllipse(x, FB.G + 2, 90 * (0.6 + k * 0.4), 16); } });
    const rock = this.add.image(x, FB.G - 600, tex).setDisplaySize(TILE * 1.2, TILE * 1.2).setDepth(13).setAngle(20);
    this.tweens.add({ targets: rock, y: FB.G - TILE * 0.6, angle: 0, delay: m.d - 350, duration: 350, ease: 'Quad.in', onComplete: () => {
      warn.remove(); g.clear(); this.cameras.main.shake(120, 0.005); this.spark(x, FB.G - 20);
      this.tweens.add({ targets: rock, alpha: 0, scale: rock.scale * 1.3, duration: 260, onComplete: () => rock.destroy() }); } });
  }
  stun(tgt: number) {
    const F = this.F[tgt]; if (!F) return;
    if (F instanceof Fighter) F.hurt(F.x < FB.W / 2 ? 1 : -1, true);
    for (let i = 0; i < 3; i++) { const st = this.add.star(F.x, F.y - 130, 5, 5, 11, AR_GOLD).setStrokeStyle(2, AR_INK).setDepth(21), a0 = i * 2.1;
      this.tweens.addCounter({ from: 0, to: 1, duration: 900, onUpdate: tw => { const a = a0 + tw.getValue() * 8; st.setPosition(F.x + Math.cos(a) * 30, F.y - 125 + Math.sin(a) * 6); }, onComplete: () => st.destroy() }); }
  }
  pulse(x: number, y: number, col: number) { const r = this.add.circle(x, y, 20).setStrokeStyle(6, col, 0.9).setDepth(25); this.tweens.add({ targets: r, scale: 4, alpha: 0, duration: 500, onComplete: () => r.destroy() }); }
  netMsg(m: FootNetMsg) {
    switch (m.t) {
      case 'o': (this.opp as RemoteFighter).push(m, this.time.now); break;
      case 'wait': this.showWait(tr('Чекаємо суперника…'), m.left); break;
      case 'resume': this.hideWait(); break;
      case 'net':
        if (m.dead) { this.hideWait(); arToast(this, tr('Немає звʼязку з сервером'), '#ff9a8a'); this.time.delayedCall(1800, () => this.scene.isActive() && this.scene.start('miniMenu')); }
        else if (!m.on) this.showWait(tr('Звʼязок втрачено…'), 20); else this.hideWait();
        break;
    }
  }
  matchEnd(m: FootEndMsg) {
    if (this.ended) return; this.ended = true; this.phase = 'end';
    const win = m.w === this.slot; let reward = m.reward || null;
    if (this.mode === 'bot') reward = botReward(win);
    if (reward && reward.dia > 0) PROG.wallet += reward.dia;
    saveProg();
    this.time.delayedCall(900, () => { this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('footResult', { ...this.d, win, sc: m.sc, reward, left: m.why === 'left' })); });
  }
  openMenu() {
    if (this.ended || this.scene.isPaused() || this.scene.isActive('arenaPause')) return; SFX.play('click');
    if (this.mode === 'bot') this.scene.pause();
    this.scene.launch('arenaPause', { net: this.mode === 'net', host: 'footMatch' });
  }
  quit() {
    if (this.mode === 'net') { NET.send({ t: 'leave' }); NET.close(); }
    SFX.stopMusic(); this.scene.stop('arenaPause'); this.scene.start('miniMenu');
  }
  // ---------- the bot: gets behind the ball and kicks it toward my goal; sometimes walls its own goal ----------
  botThink(dt: number) {
    const b = this.opp as Fighter, B = this.bot, inp = { left: false, right: false, jump: false, attack: false, super: false, build: false };
    if (this.phase !== 'play') return inp;
    B.kickCd -= dt; B.buildCd -= dt; B.jumpCd -= dt;
    const bx = this.ball.x, by = this.ball.y - FB.R, behind = bx + 34, dx = behind - b.x, go = (d: number) => { if (d > 0) inp.right = true; else inp.left = true; };
    if (Math.abs(dx) > 14) go(dx); else inp.left = true;   // stand just right of the ball, facing my goal (left)
    const close = Math.abs(bx - (b.x - 28)) < 70 && b.x > bx;
    if (close && B.kickCd <= 0) { inp.attack = true; inp.left = true; B.kickCd = 450 + Math.random() * 400; if (this.sup[this.op] >= SUPER_MAX && Math.random() < 0.6) inp.super = true; }
    if (by < FB.G - 130 && Math.abs(bx - b.x) < 60 && B.jumpCd <= 0 && b.onGround()) { inp.jump = true; B.jumpCd = 700; }
    // the ball heads for its goal and I am near it: a quick block in front of the net
    if (B.buildCd <= 0 && bx > FB.W * 0.62 && this.me.x > FB.W * 0.5 && b.x > bx) { inp.build = true; inp.left = true; B.buildCd = 5000 + Math.random() * 4000; }
    if ((inp.right && b.s.body.blocked.right) || (inp.left && b.s.body.blocked.left)) inp.jump = !b.held.jump;
    return inp;
  }
}
for (const k of ['showWait', 'hideWait', 'spark', 'cleanup', 'autoPause'] as const) (FootMatch.prototype as Record<typeof k, unknown>)[k] = (ArenaMatch.prototype as Record<typeof k, unknown>)[k];

// ---------------- result ----------------
class FootResult extends Phaser.Scene {
  declare d: MatchResultData & { sc: number[] }; declare meRematch: boolean; declare oppRematch: boolean; declare bg: ReturnType<typeof bgLayers>; declare rem: ReturnType<typeof arBtn>;
  constructor() { super('footResult'); }
  init(d: MatchResultData & { sc: number[] }) { this.d = d; this.meRematch = false; }
  create() {
    const w = this.scale.width, d = this.d, win = d.win, top = Math.max(0, topInset() - 20), sc = d.sc || [0, 0], s = d.slot || 0;
    this.bg = bgLayers(this, d.lvl); arGround(this, d.lvl, 2);
    this.add.rectangle(0, 0, w, H, AR_INK, 0.25).setOrigin(0);
    SFX.stopMusic(); SFX.play(win ? 'win' : 'kill');
    if (win) for (let i = 0; i < 60; i++) { const c = this.add.rectangle(Phaser.Math.Between(0, w), Phaser.Math.Between(-300, 0), 8, 12, [0x4aa8f0, AR_GOLD, 0xffffff][i % 3]).setAngle(Phaser.Math.Between(0, 90)); this.tweens.add({ targets: c, y: H + 20, angle: c.angle + 360, duration: Phaser.Math.Between(2600, 5200), delay: Phaser.Math.Between(0, 2500), repeat: -1 }); }
    const t1 = fitText(txt(this, w / 2, 52 + top, win ? tr('ПЕРЕМОГА!') : tr('ДОБРА ГРА!'), 66, win ? '#ffd23f' : '#ffffff', 14), w - 80), t1s = t1.scaleX;
    t1.setScale(0); this.tweens.add({ targets: t1, scale: t1s, duration: 500, ease: 'Back.out' });
    { const sy = 112 + top, st = txt(this, w / 2, sy, `${sc[s]} : ${sc[1 - s]}`, 40, '#ffd23f', 8), half = st.width / 2 + 16, nw = Math.min(360, w / 2 - half - 24);
      fitText(txt(this, w / 2 - half, sy, '', 26, '#ffffff', 7).setOrigin(1, 0.5), nw, { full: d.me.name, ellipsis: true, minSize: 18 });
      fitText(txt(this, w / 2 + half, sy, '', 26, '#ffffff', 7).setOrigin(0, 0.5), nw, { full: d.opp.name, ellipsis: true, minSize: 18 }); }
    const gy = H - TILE * 2, W = win ? d.me : d.opp, L = win ? d.opp : d.me;
    const hero = (pl: MatchPlayer, x: number, sc: number) => { const pre = footAnims(this, pl.hero); return this.add.sprite(x, gy, this.anims.get(pre + '_idle').frames[0].textureKey).setOrigin(0.5, 335 / 350).setScale(sc).play(pre + '_idle'); };
    winnerCrown(this, hero(W, w / 2 - 60, CS * 1.1), { delay: 400 });
    hero(L, w / 2 + 90, CS * 0.9).setFlipX(true);
    this.add.image(w / 2 + 20, gy - FB.R, 'fb_ball', win ? 5 : 7);
    const rew = d.reward || { dia: 0 } as Reward, rx = 28, ry = 160 + top;
    arPanel(this, rx, ry, 250, 96, AR_GOLD, AR_PANEL, 0.95, 18);
    this.add.image(rx + 40, ry + 48, 'diamond').setScale(0.4);
    fitText(txt(this, rx + 70, ry + 40, rew.dia > 0 ? `+${rew.dia}` : '0', 30, '#9ff6ff', 6).setOrigin(0, 0.5), 160);
    if (rew.capped) fitText(txt(this, rx + 70, ry + 72, tr('Ліміт на сьогодні вичерпано'), 12, '#ffe9a0', 4).setOrigin(0, 0.5), 170);
    const bx = w - 150, net = d.mode === 'net';
    this.rem = arBtn(this, bx, 214 + top, tr('Реванш'), () => this.rematch(), { w: 240, h: 66, size: 30 });
    if (net && d.left) this.rem.setEnabled(false);
    arBtn(this, bx, 296 + top, tr('Вийти'), () => { if (net) { NET.send({ t: 'leave' }); NET.close(); } this.scene.start('miniMenu'); }, { w: 240, h: 54, size: 24, fill: 0xc9c0dc });
    if (net) { NET.handler = m => this.netMsg(m); NET.flushPending(); }
    this.events.once('shutdown', () => { if (net && NET.handler) NET.handler = null; });
  }
  rematch() {
    const d = this.d;
    if (d.mode !== 'net') { this.scene.start('footMatch', { ...d, opp: { ...d.opp, hero: botHero(d.me.hero) } }); return; }
    if (this.meRematch) return; this.meRematch = true; NET.send({ t: 'rematch' }); this.rem.setLabel(tr('Чекаємо…')); this.rem.setEnabled(false); this.rem.setAlpha(1);
  }
  netMsg(m: NetMsg) {
    if (m.t === 'rematch' && m.s !== this.d.slot && !this.oppRematch) { this.oppRematch = true; arToast(this, tr('Ще раз?'), '#9ff6ff', 470); SFX.play('ready'); }
    else if (m.t === 'gone') { this.rem.setLabel(tr('Реванш')); this.rem.setEnabled(false); arToast(this, tr('Суперник вийшов'), '#ffe9a0', 470); }
    else if (m.t === 'room' && m.state === 'countdown') { NET.handler = null; this.scene.start('arenaLobby', { room: m.id, lvl: this.d.lvl, hero: this.d.me.hero, mode: 'foot', connected: true, first: m }); }
  }
  update(t: number) { this.bg.forEach((b, i) => b.tilePositionX = t * 0.01 * (i + 1)); }
}

function footBot(scene: Phaser.Scene, lvl: number, hero: string) {
  const oh = botHero(hero);
  scene.cameras.main.fadeOut(200);
  scene.time.delayedCall(220, () => scene.scene.start('footMatch', { mode: 'bot', lvl, slot: 0, me: { name: myName(), hero, pre: skinPre(hero), id: ME && ME.id }, opp: { name: tr('Бот'), hero: oh, pre: oh, bot: true } }));
}
function footIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  s *= 0.8; y += 6 * s;
  const g = scene.add.graphics(), L = x - 40 * s, T = y - 34 * s;
  g.lineStyle(1.5 * s, 0xc9c0dc, 0.8);
  for (let i = 1; i < 8; i++) g.lineBetween(L + i * 10 * s, T, L + i * 10 * s, y + 22 * s);
  for (let j = 1; j < 6; j++) g.lineBetween(L, T + j * 9.3 * s, x + 40 * s, T + j * 9.3 * s);
  g.lineStyle(6 * s, 0xf4f4ee, 1); g.strokeRect(L, T, 80 * s, 56 * s);
  g.fillStyle(0x3fae5a, 1); g.fillRect(x - 56 * s, y + 22 * s, 112 * s, 8 * s);
  g.lineStyle(4 * s, AR_GOLD, 0.9);
  for (let k = 0; k < 3; k++) g.lineBetween(x - 46 * s - k * 6 * s, y + 18 * s - k * 8 * s, x - 20 * s - k * 6 * s, y + 10 * s - k * 8 * s);
  ballIcon(scene, x + 14 * s, y + 4 * s, 0.85 * s);
  return g;
}
MINI.foot = { name: tr('Футбол'), icon: footIcon, scene: 'footMatch', bot: footBot, rules: tr('2 хвилини · більше голів перемагає') };
game.scene.add('footMatch', FootMatch);
game.scene.add('footResult', FootResult);
