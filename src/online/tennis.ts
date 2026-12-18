// «Кубічні історії»: mini-game Tennis for two. Side view, net in the middle, the ball bounces by itself; a ball that
// bounces twice on your side is a point for the other player, first to 5 wins. The racket hits by itself when the ball
// comes close; the racket button makes a strong hit, a hit in a jump is a smash, the star button arms the hero's super.
// Online: server/tennis.go runs the same ball physics and judges points; vs the bot a local judge (TnJudge) does it.
import { CS, H, ME, PROG, SFX, game, saveProg, skinPre } from '../engine/core';
import { loadArt } from '../levels/shared/art';
import { btnKey, stickRead, stickSetup, topInset, txt } from '../ui/ui';
import { AR_GOLD, AR_INK, AR_PANEL, MINI, arAvatar, arBtn, botReward, fitText, makeTrophy, myName } from './kit';
import { NET } from './net';
import { botHero } from './arena';
import type { UiObj } from '../ui/ui';

const TN = { W: 960, NET_X: 480, NET_H: 56, R: 10, G: 1100, HZ: 120, BOUNCE: 0.7, ROLL: 0.9, WALL: 0.7, DEAD_VY: 150,
  WIN: 5, SUP: 5, SERVE_X: 150, SERVE_Y: 300, SERVE_MS: 1500, FIRST_MS: 1200, GROUND: 450,
  SPEED: 300, JUMP: 560, HG: 1500, REACH: 50, REACH_SWING: 66, SWING_MS: 280, HIT_CD: 260, MAX_V: 900 };
const TN_SUPER: { [hero: string]: string } = { sava: 'fire', ilya: 'triple', alisa: 'wave', sasha: 'zap', marik: 'cannon', sonya: 'disco', ira: 'heart', kira: 'loop', matvii: 'rocket' };
const TN_FX: { [kind: string]: number[] } = { fire: [0xff7a1a, 0], triple: [0x9a7aff, 5], wave: [0xff4fb0, 2], zap: [0xbfe4ff, 3], cannon: [0xffffff, 5], disco: [0x3fd8c8, 4], heart: [0xff6a9a, 1], loop: [0x9a6ac8, 5], rocket: [0x3fe8ff, 3] };
const TN_COL: { [hero: string]: number } = { sava: 0xe8403a, ilya: 0x6a4aa8, alisa: 0xff4fb0, sasha: 0x3a8ae8, marik: 0xff8a2a, sonya: 0x3fd8c8, ira: 0xd8a030, kira: 0x9a6ac8, matvii: 0x3fe8ff };
interface TnBall { x: number; y: number; vx: number; vy: number; side: number; bounces: number }
interface TnHit { x: number; y: number; vx: number; vy: number; sup?: boolean }
interface TnPlayer { s: number; hero: string; x: number; y: number; vy: number; spr: Phaser.GameObjects.Sprite; swingT: number; cd: number; run: number; armed: boolean; tx: number; ty: number; ta: number }
interface TnInput { left: boolean; right: boolean; jump: boolean; hit: boolean; sup: boolean }
type TnBtn = Phaser.GameObjects.Container & { r: number; star?: Phaser.GameObjects.Graphics; was?: boolean };
const tnSide = (x: number) => (x < TN.NET_X ? 0 : 1);
const tnHeroKey = (h: string) => (TN_SUPER[h] ? h : 'sava');

// one fixed physics step, the same as tnBall.step in server/tennis.go
function tnStep(b: TnBall): boolean {
  const h = 1 / TN.HZ; b.vy -= TN.G * h;
  let nx = b.x + b.vx * h; const ny0 = b.y + b.vy * h; let ny = ny0;
  if (tnSide(b.x) !== tnSide(nx) && ny < TN.NET_H) { b.vx = -b.vx * 0.3; nx = b.x; }
  if (nx < TN.R) { nx = TN.R; b.vx = -b.vx * TN.WALL; }
  if (nx > TN.W - TN.R) { nx = TN.W - TN.R; b.vx = -b.vx * TN.WALL; }
  let bounced = false;
  if (ny < TN.R) {
    ny = TN.R; b.vy = -b.vy * TN.BOUNCE; b.vx *= TN.ROLL; bounced = true;
    const s = tnSide(nx); if (s !== b.side) { b.side = s; b.bounces = 0; }
    b.bounces++; if (b.vy < TN.DEAD_VY) b.bounces = 2;
  }
  b.x = nx; b.y = ny; return bounced;
}
const tnBall = (a: number[]): TnBall => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], side: tnSide(a[0]), bounces: 0 });

// a hit from (x, y) by the player of side s: the lowest arc over the net that lands on the target spot of the other side
function tnShot(s: number, x: number, y: number, kind: string): TnHit {
  const dir = s === 0 ? 1 : -1, far = TN.NET_X + dir * 370, mid = TN.NET_X + dir * 240;
  const vys = kind === 'smash' ? [-300, -150, 0, 150, 300, 450] : kind === 'normal' ? [520, 440, 600, 360, 680, 280, 760] : [300, 380, 460, 540, 620, 700, 780];
  const tx = kind === 'normal' ? mid + (Math.random() - 0.5) * 220 : far - dir * Math.random() * 120;
  for (const t0 of [tx, mid, TN.NET_X + dir * 140]) for (const vy of vys.concat([840])) {
    const t = (vy + Math.sqrt(vy * vy + 2 * TN.G * Math.max(0, y - TN.R))) / TN.G, vx = (t0 - x) / t;
    if (Math.abs(vx) < 120 || Math.hypot(vx, vy) > TN.MAX_V - 20) continue;
    const tn = (TN.NET_X - x) / vx, yn = y + vy * tn - TN.G * tn * tn / 2;
    if (yn > TN.NET_H + TN.R + 14) return { x, y, vx: Math.round(vx), vy };
  }
  return { x, y, vx: dir * 300, vy: 800 };
}

// local judge for the bot match: the same rules and messages as server/tennis.go; the scene steps the ball and calls point()
class TnJudge {
  declare emit: (m: TennisServerMsg) => void; declare score: number[]; declare sup: number[]; declare server: number; declare clock: number; declare live: boolean; declare over: boolean; declare serveAt: number;
  constructor(emit: (m: TennisServerMsg) => void) { this.emit = emit; this.score = [0, 0]; this.sup = [0, 0]; this.server = 0; this.clock = 0; this.live = false; this.over = false; this.serveAt = TN.FIRST_MS; }
  start() { this.emit({ t: 'tscore', sc: this.score, sup: this.sup }); }
  tick(dt: number) {
    if (this.over) return; this.clock += dt;
    if (!this.live && this.serveAt >= 0 && this.clock >= this.serveAt) this.serve();
  }
  serve() { const x = this.server ? TN.W - TN.SERVE_X : TN.SERVE_X; this.live = true; this.serveAt = -1; this.emit({ t: 'serve', s: this.server, b: [x, TN.SERVE_Y, 0, 0] }); }
  point(w: number) {
    this.score[w]++; this.live = false;
    if (this.score[w] >= TN.WIN) { this.over = true; this.emit({ t: 'point', w, sc: this.score }); this.emit({ t: 'end', w, sc: this.score }); return; }
    this.server = 1 - w; this.serveAt = this.clock + TN.SERVE_MS; this.emit({ t: 'point', w, sc: this.score, s: this.server });
  }
  hit(s: number, h: TnHit) {
    if (!this.live || tnSide(h.x) !== s || (h.sup && this.sup[s] < TN.SUP)) return;
    this.sup[s] = h.sup ? 0 : Math.min(TN.SUP, this.sup[s] + 1);
    this.emit({ t: 'th', s, b: [h.x, h.y, h.vx, h.vy], x: !!h.sup, sup: this.sup });
  }
}

class TennisMatch extends Phaser.Scene {
  declare d: MatchData; declare mode: string; declare slot: number; declare mir: boolean; declare ended: boolean; declare z: number;
  declare world: Phaser.GameObjects.Container; declare trail: Phaser.GameObjects.Graphics; declare shadow: Phaser.GameObjects.Ellipse;
  declare ballS: Phaser.GameObjects.Sprite; declare ghosts: Phaser.GameObjects.Sprite[]; declare P: TnPlayer[]; declare me: TnPlayer; declare op: TnPlayer;
  declare ball: TnBall | null; declare live: boolean; declare sc: number[]; declare sup: number[]; declare superKind: string | null; declare acc: number; declare sendT: number;
  declare judge: TnJudge; declare bot: { lvl: number; tx: number; react: number; miss?: number }; declare keys: Record<string, Phaser.Input.Keyboard.Key> | null;
  declare ui: Phaser.GameObjects.Container; declare supG: Phaser.GameObjects.Graphics; declare hs: { num: Phaser.GameObjects.Text; pips: Phaser.GameObjects.Image[]; sx: number; sy: number }[];
  declare btn: Record<string, TnBtn>; declare menuB: Phaser.GameObjects.Text; declare stickPtr: Phaser.Input.Pointer | null;
  declare trailPts: number[][]; declare bannerT: Phaser.GameObjects.Text | null; declare fxT: number; declare menuOv: UiObj[] | null;
  constructor() { super('tennisMatch'); }
  init(d: MatchData) { this.d = d; this.mode = d.mode; this.slot = d.slot || 0; this.mir = this.slot === 1; this.ended = false; }
  preload() { loadArt(this, ['tn_bg', 'tn_ball', 'tn_fx', 'tn_' + tnHeroKey(this.d.me.hero), 'tn_' + tnHeroKey(this.d.opp.hero)]); }
  create() {
    const w = this.scale.width, d = this.d;
    SFX.playMusic(this, 'music_level2');
    this.cameras.main.setBackgroundColor('#cfe3f0');
    const z = this.z = w / TN.W;
    this.world = this.add.container(0, H - 540 * z).setScale(z);
    this.world.add(this.add.image(0, 0, 'tn_bg').setOrigin(0).setDisplaySize(960, 540));
    this.trail = this.add.graphics(); this.world.add(this.trail);
    this.shadow = this.add.ellipse(0, TN.GROUND - 2, 26, 8, 0x14203c, 0.35); this.world.add(this.shadow);
    this.ballS = this.add.sprite(0, 0, 'tn_ball', 0).setDisplaySize(28, 28); this.world.add(this.ballS);
    this.ghosts = [0, 1].map(() => { const g = this.add.sprite(0, 0, 'tn_ball', 0).setDisplaySize(24, 24).setAlpha(0.45).setVisible(false); this.world.add(g); return g; });
    const mk = (s: number, pl: MatchPlayer): TnPlayer => {
      const hero = tnHeroKey(pl.hero), x = s === 0 ? 120 : TN.W - 120;
      const spr = this.add.sprite(0, 0, 'tn_' + hero, 0).setOrigin(0.5, 335 / 350).setScale(CS); this.world.add(spr);
      return { s, hero, x, y: 0, vy: 0, spr, swingT: 0, cd: 0, run: 0, armed: false, tx: x, ty: 0, ta: 0 };
    };
    this.P = []; this.P[this.slot] = mk(this.slot, d.me); this.P[1 - this.slot] = mk(1 - this.slot, d.opp);
    this.me = this.P[this.slot]; this.op = this.P[1 - this.slot];
    this.ball = null; this.live = false; this.sc = [0, 0]; this.sup = [0, 0]; this.superKind = null; this.acc = 0; this.sendT = 0;
    this.buildHUD();
    if (this.mode === 'net') { NET.handler = m => this.onMsg(m as TennisNetMsg); NET.flushPending(); }
    else { this.judge = new TnJudge(m => this.onMsg(m)); this.bot = { lvl: 0.7, tx: TN.W - 120, react: 0 }; this.judge.start(); }
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W,J,K,X,C') as Record<string, Phaser.Input.Keyboard.Key> : null;
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart(this.d));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => { this.scale.off('resize', onResize); if (this.mode === 'net' && NET.handler) NET.handler = null; });
  }
  vx(x: number) { return this.mir ? TN.W - x : x; }
  // ---------- HUD: scoreboard (hero, score, 5 balls to win, super star) and touch buttons ----------
  buildHUD() {
    const w = this.scale.width, top = topInset(), ui = this.ui = this.add.container(0, 0).setDepth(100);
    const bw = Math.min(560, w - 200), cx = w / 2, cy = 46 + top;
    const g = this.add.graphics(); ui.add(g);
    g.fillStyle(AR_INK, 1); g.fillRoundedRect(cx - bw / 2 - 4, cy - 40, bw + 8, 88, 16); g.fillStyle(AR_PANEL, 1); g.fillRoundedRect(cx - bw / 2, cy - 36, bw, 80, 13);
    g.lineStyle(3, AR_GOLD, 1); g.strokeRoundedRect(cx - bw / 2, cy - 36, bw, 80, 13);
    g.fillStyle(0x2f7a4a, 1); g.fillRect(cx - 4, cy - 28, 8, 56); g.fillStyle(0xf4f4ee, 1); g.fillRect(cx - 26, cy - 28, 52, 6);
    for (let k = -22; k <= 22; k += 8) { g.fillStyle(0xd8d8d0, 0.8); g.fillRect(cx + k, cy - 22, 2, 46); }
    this.supG = this.add.graphics(); ui.add(this.supG);
    this.hs = [0, 1].map(i => {   // i 0 = left on screen = me
      const pl = i ? this.d.opp : this.d.me, sd = i ? 1 : -1, ax = cx + sd * (bw / 2 - 40);
      const av = this.add.container(ax, cy - 4); ui.add(av); arAvatar(this, 0, 0, 28, pl, av);
      const num = txt(this, cx + sd * 74, cy - 8, '0', 46, '#ffd23f', 9); ui.add(num);
      const pips: Phaser.GameObjects.Image[] = []; for (let k = 0; k < TN.WIN; k++) { const p = this.add.image(cx + sd * (40 + k * 22), cy + 30, 'tn_ball', 0).setDisplaySize(16, 16); ui.add(p); pips.push(p); }
      return { num, pips, sx: cx + sd * (bw / 2 - 96), sy: cy - 6 };
    });
    // touch buttons: octagons with icons (no words)
    this.input.addPointer(3); this.btn = {};
    const oct = (gr: Phaser.GameObjects.Graphics, r: number, fill: number, a: number) => { const k = 0.41, pts = [[-r * k, -r], [r * k, -r], [r, -r * k], [r, r * k], [r * k, r], [-r * k, r], [-r, r * k], [-r, -r * k]].map(([x, y]) => new Phaser.Geom.Point(x, y)); gr.fillStyle(fill, a); gr.fillPoints(pts, true); gr.lineStyle(4, 0xffffff, 0.7); gr.strokePoints(pts, true); };
    const mk = (id: string, r: number, icon: (c: TnBtn, r: number) => void) => { const c = this.add.container(0, 0) as TnBtn, gr = this.add.graphics(); oct(gr, r, AR_INK, 0.42); c.add(gr); icon(c, r); c.r = r; btnKey(this, c, id, r); ui.add(c); this.btn[id] = c; return c; };
    const arrow = (c: TnBtn, r: number, a: number) => { const gr = this.add.graphics(); gr.fillStyle(0xf4f4ee, 1); gr.lineStyle(3, AR_INK, 1); const p = [[0.55, 0], [-0.1, -0.55], [-0.1, -0.22], [-0.55, -0.22], [-0.55, 0.22], [-0.1, 0.22], [-0.1, 0.55]].map(([x, y]) => new Phaser.Geom.Point(r * (x * Math.cos(a) - y * Math.sin(a)), r * (x * Math.sin(a) + y * Math.cos(a)))); gr.fillPoints(p, true); gr.strokePoints(p, true); c.add(gr); };
    mk('left', 44, (c, r) => arrow(c, r, Math.PI)); mk('right', 44, (c, r) => arrow(c, r, 0)); mk('jump', 46, (c, r) => arrow(c, r, -Math.PI / 2));
    mk('hit', 52, (c, r) => { const gr = this.add.graphics(), col = TN_COL[this.me.hero]; gr.lineStyle(7, 0x3a3a44, 1); gr.lineBetween(-r * 0.4, r * 0.45, -r * 0.05, r * 0.05); gr.fillStyle(col, 1); gr.fillEllipse(r * 0.15, -r * 0.2, r * 0.6, r * 0.75); gr.lineStyle(3, AR_INK, 1); gr.strokeEllipse(r * 0.15, -r * 0.2, r * 0.6, r * 0.75); gr.fillStyle(0xf4f4ee, 0.55); gr.fillEllipse(r * 0.15, -r * 0.2, r * 0.4, r * 0.55); c.add(gr); c.add(this.add.image(r * 0.42, -r * 0.5, 'tn_ball', 0).setDisplaySize(18, 18)); });
    mk('super', 46, (c, r) => { c.star = this.add.graphics(); c.add(c.star); });
    stickSetup(this, ui, this.btn);
    this.menuB = txt(this, w - 34, 30 + top, '☰', 30, '#ffffff', 6).setInteractive({ useHandCursor: true }); ui.add(this.menuB);
    this.menuB.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); this.openMenu(); });
    const b = this.btn;
    b.left.setPosition(70, H - 64); b.right.setPosition(180, H - 64);
    b.hit.setPosition(w - 76, H - 74); b.jump.setPosition(w - 196, H - 66); b.super.setPosition(w - 90, H - 196);
    this.drawHUD();
  }
  drawHUD() {
    const view = [this.slot, 1 - this.slot];
    this.hs.forEach((o, i) => {
      const s = view[i], sc = this.sc[s]; o.num.setText(String(sc)); o.pips.forEach((p, k) => p.setTint(k < sc ? 0xffffff : 0x4a3e5a));
    });
    const g = this.supG; g.clear();
    this.hs.forEach((o, i) => tnStar(g, o.sx, o.sy, 18, this.sup[view[i]] / TN.SUP));
    const st = this.btn.super.star!, full = this.sup[this.slot] >= TN.SUP; st.clear(); tnStar(st, 0, 0, 28, this.sup[this.slot] / TN.SUP, this.me.armed);
    this.btn.super.setAlpha(full ? 1 : 0.7);
  }
  // ---------- messages: from the server (net) or from TnJudge (bot) ----------
  onMsg(m: TennisNetMsg) {
    switch (m.t) {
      case 'tscore': case 'tstate': this.sc = m.sc; this.sup = m.sup; if (m.t === 'tstate' && m.live) this.setBall(m.b, 0); this.drawHUD(); break;
      case 'serve': this.serve(m); break;
      case 'th': this.onHit(m); break;
      case 'tfix': if (m.live) this.setBall(m.b, 0); break;
      case 'point': this.onPoint(m); break;
      case 'tp': if (m.x != null) { const o = this.op; o.tx = m.x; o.ty = m.y; o.ta = m.a; } break;
      case 'end': this.matchEnd(m); break;
      case 'wait': this.banner('⏳'); break;
      case 'resume': this.clearBanner(); break;
      case 'net': if (m.dead) { this.ended = true; this.time.delayedCall(1200, () => this.scene.isActive() && this.scene.start('miniMenu')); } break;
    }
  }
  setBall(b: number[], ms: number) { this.ball = tnBall(b); this.live = true; this.acc = 0; for (let i = 0; i < Math.round(ms * TN.HZ / 1000); i++) tnStep(this.ball); }
  serve(m: ServeMsg) {
    for (const p of this.P) { p.x = p.s === 0 ? 120 : TN.W - 120; p.y = 0; p.vy = 0; p.armed = false; p.tx = p.x; }
    this.superKind = null; this.trail.clear(); this.setBall(m.b, 0); this.ball!.side = m.s; this.clearBanner();
  }
  onHit(m: Omit<ThMsg, 't' | 'x'> & { x?: boolean }) {
    this.sup = m.sup || this.sup;
    if (this.mode === 'net' && m.s !== this.slot) this.setBall(m.b, Math.min(150, (NET.ping || 80) / 2));
    if (this.bot) this.bot.miss = m.s === this.slot && Math.random() < 0.45 - this.bot.lvl * 0.4 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    this.superKind = m.x ? TN_SUPER[this.P[m.s].hero] : null; this.trailPts = [];
    if (m.x) { this.cameras.main.shake(160, 0.006); SFX.play(this.P[m.s].hero); } else SFX.play('hit');
    this.drawHUD();
  }
  onPoint(m: PointMsg) {
    this.live = false; this.sc = m.sc; this.superKind = null; this.trail.clear(); this.ghosts.forEach(g => g.setVisible(false));
    const mine = m.w === this.slot, x = this.vx(this.ball ? this.ball.x : TN.NET_X);
    SFX.play(mine ? 'gem' : 'hurt'); this.burst(x, TN.GROUND - 80, mine ? 0xffd23f : 0xc9c0dc);
    this.drawHUD();
  }
  burst(x: number, y: number, col: number) {
    const g = this.add.graphics(); this.world.add(g);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineStyle(7, col, 1); g.lineBetween(x + Math.cos(a) * 26, y + Math.sin(a) * 26, x + Math.cos(a) * (i % 2 ? 60 : 78), y + Math.sin(a) * (i % 2 ? 60 : 78)); }
    const st = this.add.graphics(); this.world.add(st); tnStar(st, x, y, 30, 1);
    this.tweens.add({ targets: [g, st], alpha: 0, duration: 900, delay: 300, onComplete: () => { g.destroy(); st.destroy(); } });
  }
  banner(s: string) { this.clearBanner(); this.bannerT = txt(this, this.scale.width / 2, H / 2, s, 64, '#ffd23f', 10).setDepth(120); }
  clearBanner() { if (this.bannerT) { this.bannerT.destroy(); this.bannerT = null; } }
  // ---------- input ----------
  readInput(): TnInput {
    const k = this.keys, st: TnInput = { left: false, right: false, jump: false, hit: false, sup: false };
    if (k) { st.left = k.LEFT.isDown || k.A.isDown; st.right = k.RIGHT.isDown || k.D.isDown; st.jump = k.UP.isDown || k.W.isDown; st.hit = Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.J) || Phaser.Input.Keyboard.JustDown(k.X); st.sup = Phaser.Input.Keyboard.JustDown(k.C) || Phaser.Input.Keyboard.JustDown(k.K); }
    stickRead(this, st);
    const down: Phaser.Input.Pointer[] = []; for (const ptr of this.input.manager.pointers) if (ptr.isDown && ptr !== this.stickPtr) down.push(ptr);
    for (const [id, b] of Object.entries(this.btn)) {
      const on = b.visible && down.some(p => Math.hypot(p.x - b.x, p.y - b.y) < b.r + 12); b.setScale(on ? 0.92 : 1);
      if (id === 'hit' || id === 'super') { if (on && !b.was) st[id === 'hit' ? 'hit' : 'sup'] = true; b.was = on; } else if (on) st[id as keyof TnInput] = true;
    }
    return st;
  }
  // ---------- players ----------
  movePlayer(p: TnPlayer, st: TnInput, dt: number) {
    const sec = dt / 1000, dir = (st.right ? 1 : 0) - (st.left ? 1 : 0), cdir = this.mir && p === this.me ? -dir : dir;
    p.x += cdir * TN.SPEED * sec; p.run = cdir ? p.run + Math.abs(TN.SPEED * sec) : 0;
    const lo = p.s === 0 ? 24 : TN.NET_X + 26, hi = p.s === 0 ? TN.NET_X - 26 : TN.W - 24; p.x = Phaser.Math.Clamp(p.x, lo, hi);
    if (st.jump && p.y <= 0) { p.vy = TN.JUMP; SFX.play('jump'); }
    p.vy -= TN.HG * sec; p.y = Math.max(0, p.y + p.vy * sec); if (p.y <= 0) p.vy = 0;
    if (st.hit && p.swingT <= 0) { p.swingT = TN.SWING_MS; SFX.play('swing'); }
    if (st.sup && this.sup[p.s] >= TN.SUP) p.armed = !p.armed;
    p.swingT = Math.max(0, p.swingT - dt); p.cd = Math.max(0, p.cd - dt);
  }
  racket(p: TnPlayer) { const f = p.s === 0 ? 1 : -1; return p.y > 40 ? [p.x + f * 18, p.y + 120] : [p.x + f * 34, p.y + 58]; }
  // the racket meets the ball by itself; the button makes the hit strong, a jump makes it a smash
  tryHit(p: TnPlayer) {
    const b = this.ball; if (!this.live || !b || p.cd > 0 || tnSide(b.x) !== p.s) return false;
    const [rx, ry] = this.racket(p), reach = p.swingT > 0 ? TN.REACH_SWING : TN.REACH;
    if (Math.hypot(b.x - rx, b.y - ry) > reach) return false;
    const kind = p.armed && this.sup[p.s] >= TN.SUP ? 'super' : p.y > 40 && b.y > 110 ? 'smash' : p.swingT > 0 ? 'strong' : 'normal';
    const h = tnShot(p.s, b.x, b.y, kind); h.sup = kind === 'super';
    p.cd = TN.HIT_CD; p.armed = false; p.swingT = Math.max(p.swingT, 160);
    if (p === this.me && this.mode === 'net') { this.ball = tnBall([h.x, h.y, h.vx, h.vy]); this.ball.side = p.s; NET.send({ t: 'th', d: h }); this.onHit({ s: p.s, b: [h.x, h.y, h.vx, h.vy], x: h.sup, sup: this.sup }); }
    else if (this.judge) { this.ball = tnBall([h.x, h.y, h.vx, h.vy]); this.ball.side = p.s; this.judge.hit(p.s, h); }
    return true;
  }
  // bot: runs to where the ball will come down on its side, a bit late and a bit off; easier while it leads
  botInput(dt: number): TnInput {
    const p = this.op, B = this.bot, st: TnInput = { left: false, right: false, jump: false, hit: false, sup: false }, b = this.ball;
    B.lvl = Phaser.Math.Clamp(0.72 + (this.sc[this.slot] - this.sc[p.s]) * 0.07, 0.5, 0.95);
    B.react -= dt;
    if (this.live && b && B.react <= 0) {
      B.react = 260 - B.lvl * 180;
      const c = { ...b }; let tx = TN.W - 120;
      for (let i = 0; i < TN.HZ * 2; i++) { tnStep(c); if (tnSide(c.x) === p.s && c.vy < 0 && c.y < 90 && c.y > 30) { tx = c.x + 34; break; } }
      B.tx = tx + (1 - B.lvl) * (Math.random() - 0.3) * 90 + (B.miss ? B.miss * 120 : 0);
      if (this.sup[p.s] >= TN.SUP && !p.armed && Math.random() < 0.4) st.sup = true;
      if (Math.random() < 0.25 * B.lvl) st.hit = true;
    }
    const want = B.tx - p.x; if (Math.abs(want) > 8) st[want > 0 ? 'right' : 'left'] = true;
    return st;
  }
  update(time: number, dt: number) {
    if (this.ended) return; dt = Math.min(dt, 50);
    const st = this.readInput();
    this.movePlayer(this.me, st, dt);
    if (this.mode === 'bot') { this.movePlayer(this.op, this.botInput(dt), dt); this.judge.tick(dt); }
    else { const o = this.op, k = Math.min(1, dt / 90); o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 66; NET.send({ t: 'tp', x: Math.round(this.me.x), y: Math.round(this.me.y), f: 0, a: this.frameOf(this.me) }); } }
    if (this.live && this.ball) for (this.acc += dt; this.acc >= 1000 / TN.HZ; this.acc -= 1000 / TN.HZ) {
      if (tnStep(this.ball)) SFX.play('kick');
      if (this.judge && this.ball.bounces >= 2) { this.judge.point(1 - this.ball.side); break; }
      if (!this.tryHit(this.me) && this.mode === 'bot') this.tryHit(this.op);
    }
    this.draw();
  }
  frameOf(p: TnPlayer) {
    if (p.swingT > 0) return p.y > 40 ? 8 : p.swingT > TN.SWING_MS * 0.6 ? 5 : p.swingT > TN.SWING_MS * 0.3 ? 6 : 7;
    if (p.y > 0) return 8;
    return p.run > 0 ? 1 + Math.floor(p.run / 22) % 4 : 0;
  }
  draw() {
    for (const p of this.P) {
      const f = p === this.op && this.mode === 'net' ? this.op.ta || 0 : this.frameOf(p);
      p.spr.setFrame(f).setPosition(this.vx(p.x), TN.GROUND - p.y).setFlipX((p.s === 1) !== this.mir);
      if (p.armed) p.spr.setTint(0xfff0a0); else p.spr.clearTint();
    }
    const b = this.ball, vis = this.live && !!b; this.ballS.setVisible(vis); this.shadow.setVisible(vis);
    if (!vis) return;
    const x = this.vx(b.x), y = TN.GROUND - b.y;
    this.ballS.setPosition(x, y).setFrame(Math.floor(this.time.now / 60) % 4).setDisplaySize(this.superKind === 'cannon' ? 60 : 28, this.superKind === 'cannon' ? 60 : 28);
    const k = Math.max(0.3, 1 - b.y / 500); this.shadow.setPosition(x, TN.GROUND - 2).setScale(k);
    this.drawTrail(x, y);
  }
  // super-shot trail: a line in the hero's colour with icons along it (flames, hearts, notes, bolts ...)
  drawTrail(x: number, y: number) {
    const g = this.trail; g.clear(); this.ghosts.forEach(s => s.setVisible(false));
    if (!this.superKind) return;
    const [col, icon] = TN_FX[this.superKind], pts = this.trailPts = (this.trailPts || []).concat([[x, y]]).slice(-18), wob = this.superKind === 'wave' || this.superKind === 'zap';
    const P = pts.map(([a, c], i) => [a, c + (wob ? Math.sin(i * 1.3 + this.time.now / 60) * (this.superKind === 'zap' ? 14 : 10) : 0)]);
    g.lineStyle(this.superKind === 'cannon' ? 26 : 14, col, 0.55); g.beginPath(); P.forEach(([a, c], i) => (i ? g.lineTo(a, c) : g.moveTo(a, c))); g.strokePath();
    g.lineStyle(5, 0xffffff, 0.8); g.beginPath(); P.forEach(([a, c], i) => (i ? g.lineTo(a, c) : g.moveTo(a, c))); g.strokePath();
    if (this.superKind === 'triple') this.ghosts.forEach((s, i) => s.setVisible(true).setPosition(x - (i ? -1 : 1) * 10, y + (i ? 40 : -40)));
    if (this.time.now - (this.fxT || 0) > 90) {
      this.fxT = this.time.now; const s = this.add.image(x, y - 16, 'tn_fx', icon).setScale(0.8).setTint(icon === 4 ? [0x3fd8c8, 0xff4fd8, 0xffd23f][Math.floor(this.time.now / 90) % 3] : 0xffffff); this.world.add(s);
      this.tweens.add({ targets: s, alpha: 0, y: y - 40, duration: 500, onComplete: () => s.destroy() });
    }
  }
  matchEnd(m: TennisEndMsg) {
    if (this.ended) return; this.ended = true; this.sc = m.sc || this.sc; this.drawHUD();
    const win = m.w === this.slot, reward = this.mode === 'net' ? m.reward : botReward(win);
    if (reward && reward.dia > 0) PROG.wallet += reward.dia;
    saveProg();
    this.time.delayedCall(900, () => this.scene.start('tennisResult', { ...this.d, win, sc: this.sc, reward, left: m.why === 'left' }));
  }
  openMenu() {
    if (this.menuOv) return; SFX.play('click'); const w = this.scale.width, o = this.menuOv = [] as UiObj[];
    if (this.mode === 'bot') this.ended = true;
    o.push(this.add.rectangle(0, 0, w, H, AR_INK, 0.6).setOrigin(0).setDepth(130).setInteractive());
    const close = () => { o.forEach(x => x.destroy()); this.menuOv = null; if (this.mode === 'bot') this.ended = false; };
    o.push(arBtn(this, w / 2, H / 2 - 40, tr('Продовжити'), close, { w: 260, h: 64, size: 26 }).setDepth(131));
    o.push(arBtn(this, w / 2, H / 2 + 50, tr('Вийти'), () => { if (this.mode === 'net') { NET.send({ t: 'leave' }); NET.close(); } this.scene.start('miniMenu'); }, { w: 260, h: 56, size: 24, fill: 0xc9c0dc }).setDepth(131));
  }
}

// a 5-point star that fills from the bottom with the super meter
function tnStar(g: Phaser.GameObjects.Graphics, x: number, y: number, R: number, fill: number, glow?: boolean) {
  const pts: Phaser.Geom.Point[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * 0.44 : R; pts.push(new Phaser.Geom.Point(x + Math.cos(a) * q, y + Math.sin(a) * q)); }
  if (glow || fill >= 1) { g.fillStyle(0xffe08a, 0.35); g.fillCircle(x, y, R * 1.5); }
  g.fillStyle(0x4a3e5a, 1); g.fillPoints(pts, true);
  if (fill > 0) { const top = y + R - 2 * R * Math.min(1, fill), cut = pts.map(p => new Phaser.Geom.Point(p.x, Math.max(p.y, top))); g.fillStyle(0xffd23f, 1); g.fillPoints(cut, true); }
  g.lineStyle(3, AR_INK, 1); g.strokePoints(pts, true);
}

class TennisResult extends Phaser.Scene {
  declare d: MatchResultData & { sc: number[] };
  constructor() { super('tennisResult'); }
  init(d: MatchResultData & { sc: number[] }) { this.d = d; }
  preload() { loadArt(this, ['tn_bg', 'tn_' + tnHeroKey(this.d.me.hero), 'tn_' + tnHeroKey(this.d.opp.hero)]); }
  create() {
    const w = this.scale.width, d = this.d, win = d.win, top = Math.max(0, topInset() - 20), z = w / TN.W, net = d.mode === 'net';
    this.cameras.main.setBackgroundColor('#cfe3f0');
    this.add.image(0, H - 540 * z, 'tn_bg').setOrigin(0).setDisplaySize(960 * z, 540 * z);
    this.add.rectangle(0, 0, w, H, AR_INK, 0.3).setOrigin(0);
    SFX.stopMusic(); SFX.play(win ? 'win' : 'kill');
    makeTrophy(this);
    const a = d.sc[d.slot || 0], b = d.sc[1 - (d.slot || 0)];
    fitText(txt(this, w / 2, 52 + top, `${a} : ${b}`, 66, win ? '#ffd23f' : '#ffffff', 14), w - 80);
    const gy = H - 70 * z, W = win ? d.me : d.opp, L = win ? d.opp : d.me;
    this.add.image(w / 2, gy - 150, 'trophy').setScale(0.9);
    this.add.sprite(w / 2 - 150, gy, 'tn_' + tnHeroKey(W.hero), 8).setOrigin(0.5, 335 / 350).setScale(CS * 1.2);
    this.add.sprite(w / 2 + 150, gy, 'tn_' + tnHeroKey(L.hero), 0).setOrigin(0.5, 335 / 350).setScale(CS).setFlipX(true);
    const rew = d.reward || { dia: 0 };
    this.add.image(60, 150 + top, 'diamond').setScale(0.4);
    txt(this, 90, 150 + top, rew.dia > 0 ? `+${rew.dia}` : '0', 30, '#9ff6ff', 6).setOrigin(0, 0.5);
    const bx = w - 150;
    const again = arBtn(this, bx, 200 + top, tr('Ще раз'), () => this.again(), { w: 240, h: 66, size: 30 });
    if (net && d.left) again.setEnabled(false);
    arBtn(this, bx, 282 + top, tr('Вийти'), () => { if (net) { NET.send({ t: 'leave' }); NET.close(); } this.scene.start('miniMenu'); }, { w: 240, h: 54, size: 24, fill: 0xc9c0dc });
    if (net) { NET.handler = m => { if (m.t === 'room' && m.state === 'countdown') { NET.handler = null; this.scene.start('arenaLobby', { room: m.id, mode: 'tennis', lvl: d.lvl, hero: d.me.hero, connected: true, first: m }); } }; NET.flushPending(); }
  }
  again() {
    const d = this.d;
    if (d.mode !== 'net') { this.scene.start('tennisMatch', { ...d, opp: (h => ({ ...d.opp, hero: h, pre: h }))(botHero(d.me.hero)) }); return; }
    NET.send({ t: 'rematch' });
  }
}

function tennisIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  const g = scene.add.graphics(), cy = y + 6 * s, P = (a: number, u: number, v: number) => new Phaser.Geom.Point(x + (u * Math.cos(a) - v * Math.sin(a)) * s, cy + (u * Math.sin(a) + v * Math.cos(a)) * s);
  const racket = (a: number, col: number) => {
    g.lineStyle(10 * s, AR_INK, 1); g.strokePoints([P(a, 0, 30), P(a, 0, -2)]); g.lineStyle(6 * s, 0x3a3a44, 1); g.strokePoints([P(a, 0, 30), P(a, 0, -2)]);
    const head: Phaser.Geom.Point[] = []; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; head.push(P(a, Math.cos(t) * 17, -24 + Math.sin(t) * 21)); }
    g.fillStyle(col, 1); g.fillPoints(head, true); g.lineStyle(4 * s, AR_INK, 1); g.strokePoints(head, true);
    const c = P(a, 0, -24), inner = head.map(p => new Phaser.Geom.Point(c.x + (p.x - c.x) * 0.76, c.y + (p.y - c.y) * 0.76));
    g.fillStyle(0xf4f4ee, 0.7); g.fillPoints(inner, true); g.lineStyle(1.5 * s, col, 0.9);
    for (let k = -2; k <= 2; k++) {
      const hv = 16 * Math.sqrt(1 - (k * 5 / 13) ** 2), hh = 13 * Math.sqrt(1 - (k * 6 / 16) ** 2);
      g.strokePoints([P(a, k * 5, -24 - hv), P(a, k * 5, -24 + hv)]); g.strokePoints([P(a, -hh, -24 + k * 6), P(a, hh, -24 + k * 6)]);
    }
  };
  racket(-0.72, TN_COL.sava); racket(0.72, TN_COL.sasha);
  g.fillStyle(0xd4ee3a, 1); g.fillCircle(x, y - 30 * s, 9 * s); g.lineStyle(3 * s, AR_INK, 1); g.strokeCircle(x, y - 30 * s, 9 * s);
  return g;
}
MINI.tennis = {
  name: tr('Теніс'), rules: tr('до 5 очок'), icon: tennisIcon, scene: 'tennisMatch',
  bot: (scene, lvl, hero) => { const o = ({ mode: 'bot', lvl, slot: 0, me: { name: myName(), hero, pre: skinPre(hero), id: ME && ME.id }, opp: { name: tr('Бот'), hero: botHero(hero), bot: true } }) as MatchData; o.opp.pre = o.opp.hero; scene.scene.start('tennisMatch', o); },
};
game.scene.add('tennisMatch', TennisMatch); game.scene.add('tennisResult', TennisResult);
