// Boot scene (loads the art) and UI helpers shared by all scenes: text, buttons, joystick, backdrops.
import { CGSDK, FONT, PC, H, HEROES, LEVELS, PROG, MOBS, SFX, SKIN_PRE_RE, TILE, assetUrl, game, loadProg, loadSheet, makeHeroAnims, store, tg } from '../engine/core';
import { LVL } from '../levels/shared/types';
import { EDGE_INK, LOOK } from '../levels/shared/tiles';

// ---------------- boot ----------------
export class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    CGSDK.loading(true);
    const w = this.scale.width;
    const bar = this.add.rectangle(w / 2 - 150, H / 2, 0, 16, 0xffd23f).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, H / 2, 304, 20).setStrokeStyle(3, 0xffd23f);
    this.add.text(w / 2, H / 2 - 50, tr('Кубічні історії'), { fontFamily: FONT, fontSize: 36, color: '#ffd23f', fontStyle: '900' }).setOrigin(0.5);
    this.load.on('progress', (p: number) => bar.width = 300 * p);
    this.load.json('man', assetUrl('assets/manifest.json'));
    this.load.on('loaderror', () => {});
    this.load.once('filecomplete-json-man', () => {
      const man = this.cache.json.get('man');
      for (const k in man) {
        const m = man[k];
        if (SKIN_PRE_RE.test(k) || k === 'skin_prev') continue;   // skins and their stills are streamed lazily (ensureSkin, skinStill)
        if (/^(w\d+|tn)_/.test(k)) continue;    // worlds 2+ and Tennis art is loaded by the scene that needs it
        if (m.frames > 1 || /_(idle|run|jump|attack|hurt|super|walk)$/.test(k)) loadSheet(this, k, m);
        else this.load.image(k, assetUrl(`assets/${k}.png`));
      }
    });
  }
  create() {
    CGSDK.loading(false);
    const A = (key: string, tex: string, rate: number, rep = -1, frames?: number[]) => this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep });
    for (const h of HEROES) makeHeroAnims(this, h.id);
    for (const k in MOBS) A(k + '_walk', MOBS[k].tex, k === 'spider' || k === 'hspider' ? 12 : k === 'bat' ? 12 : 8);
    A('water3', 'cave_water', 6); A('queen_walk', 'cave_queen_walk', 7); A('queen_hang', 'cave_queen_hang', 1, 0, [0]); A('queen_tell', 'cave_queen_hang', 8, -1, [0, 1]); A('exit', 'cave_exit', 2);
    A('lava', 'tile_lava', 6); A('water', 'tile_water', 6); A('bolt', 'bolt', 18); A('waves', 'waves', 12);
    A('chicken', 'chicken', 3); if (this.textures.exists('football_fire')) A('fball', 'football_fire', 10);
    this.anims.remove('archer_walk'); A('archer_walk', 'archer_shoot', 1, 0, [0]); A('archer_draw', 'archer_shoot', 5, 0, [1, 2]);
    A('zriser_rise', 'zriser_rise', 6, 0);
    A('water2', 'isle_water', 6); A('drowned_rise', 'isle_drowned_rise', 6, 0); A('cap_walk', 'isle_cap_walk', 6); A('cap_tell', 'isle_cap_tell', 8); A('raft', 'isle_raft', 2);
    if (this.textures.exists('lava_lava')) { A('lava4', 'lava_lava', 6); A('lgolem_walk', 'lava_golem_walk', 5); A('lgolem_angry', 'lava_golem_angry', 7); A('portal', 'lava_portal', 3); A('fireb', 'lava_fireball', 10); A('bubble', 'lava_bubble', 8); A('ifrit_tell', 'lava_ifrit_tell', 8); }
    if (this.textures.exists('castle_dk_walk')) { A('dk_walk', 'castle_dk_walk', 8); A('dk_aura', 'castle_dk_aura', 8); A('k5wave', 'castle_wave', 10); }
    A('mutant_angry', 'mutant_angry', 10);
    A('zking_walk', 'zking_walk', 7); A('zking_raise', 'zking_raise', 6); A('zking_slam', 'zking_slam', 10, 0); A('shockwave', 'shockwave', 12);
    makeChestTextures(this);
    // a new player (no hero, nothing played; the cloud progress is in by now) goes straight into level 1 as Sava, one click from start.
    // The hero is not saved here: a cloud copy that came late must not lose its own hero to this guess.
    const first = () => this.scene.start('game', { hero: HEROES[0].id, level: LEVELS[0].id });
    let n = 2, sure = true; const go = () => { if (--n) return; if (store.get('hero')) this.scene.start('home'); else if (sure && PROG.unlocked <= 1 && !Object.keys(PROG.stars).length) first(); else this.scene.start('menu'); };
    loadProg(s => { sure = s; go(); });
    if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('900 20px Rubik'), new Promise(r => setTimeout(r, 1500))]).then(go, go); else go();
  }
}

function makeChestTextures(scene: Phaser.Scene) {
  for (const open of [0, 1]) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false } as Phaser.Types.GameObjects.Graphics.Options), W = 72, Hh = 72, ink = 0x1c1420;
    const box = (x: number, y: number, w: number, h: number, c: number) => { g.fillStyle(c, 1); g.fillRect(x, y, w, h); g.lineStyle(4, ink, 1); g.strokeRect(x, y, w, h); };
    if (open) { g.fillStyle(0xfff1a0, 0.9); g.fillTriangle(16, 34, 56, 34, 36, 0); g.fillStyle(0xffd23f, 1); g.fillRect(14, 30, 44, 8); }
    box(6, 34, 60, 34, 0xa5683c);                     // body
    g.fillStyle(0x8a522c, 1); g.fillRect(8, 50, 56, 3);
    box(6, 34, 8, 34, 0xffd23f); box(58, 34, 8, 34, 0xffd23f); // gold corners
    if (open) { box(4, 6, 64, 14, 0xb87644); box(4, 6, 8, 14, 0xffd23f); box(60, 6, 8, 14, 0xffd23f); }
    else { box(4, 18, 64, 18, 0xb87644); box(4, 18, 8, 18, 0xffd23f); box(60, 18, 8, 18, 0xffd23f); box(30, 30, 12, 14, 0xffd23f); }
    g.generateTexture('chest' + open, W, Hh); g.destroy();
  }
}
// txt lives in the engine, so levels/shared can use it too (levels/shared may not import ui)
export { txt } from '../engine/core';
// left/right safe area (the camera notch of a phone held sideways), in game units; phones get a small margin even if Telegram reports none
export function sideInset() {
  try {
    const k = (typeof game !== 'undefined' ? game.scale.width : 960) / Math.max(1, window.innerWidth);
    const a = Math.max((tg!.safeAreaInset && (tg!.safeAreaInset.left || tg!.safeAreaInset.right)) || 0, (tg!.contentSafeAreaInset && (tg!.contentSafeAreaInset.left || tg!.contentSafeAreaInset.right)) || 0);
    const phone = tg && (tg.platform === 'ios' || tg.platform === 'android') && Math.min(window.innerWidth, window.innerHeight) < 600;
    return Math.min(80, Math.max(a * k, phone ? 34 : 0));
  } catch (e) { return 0; }
}
export function topInset() {
  if (ROT.on) return 0;   // rotated phone: the Telegram bar is handled by the rotation offset
  try { const k = H / Math.max(1, window.innerHeight); return Math.min(70, (((tg!.safeAreaInset && tg!.safeAreaInset.top) || 0) + ((tg!.contentSafeAreaInset && tg!.contentSafeAreaInset.top) || 0)) * k); } catch (e) { return 0; }
}
// the camera may rise this far above the world: a hero on a top tier (row 2) stays below the HUD and the Telegram bar
export function camUp() { return 120 + topInset(); }
// ---------- touch joystick (default on a touch screen; «🕹 Керування» in the pause switches to the old buttons) ----------
// The left part of the screen is the stick: where the finger lands the ring appears, drag to move.
// Sideways = walk, up = jump / swim up / fly up, down = slide / dive.
// a computer starts with the buttons: each one shows its keyboard key
export const CTL = { stick: () => { const c = store.get('ctl'); return c ? c !== 'buttons' : !PC; } };
declare module '../engine/game' {
interface Game { stickG: Phaser.GameObjects.Graphics | null; stickPtr: Phaser.Input.Pointer | null }
}
type StickScene = Phaser.Scene & { stickG?: Phaser.GameObjects.Graphics | null; stickPtr?: Phaser.Input.Pointer | null };
export function stickSetup(scene: StickScene, ui: Phaser.GameObjects.Container, btn: { [id: string]: Phaser.GameObjects.Components.Visible }) {
  const on = CTL.stick(); scene.stickG = on ? scene.add.graphics() : null; scene.stickPtr = null;
  if (on) ui.add(scene.stickG!);
  for (const id of ['left', 'right']) if (btn[id]) btn[id].setVisible(!on);   // ▲ and ▼ stay on the right as buttons too
}
export function stickRead(scene: StickScene, st: { left?: boolean; right?: boolean; jump?: boolean; down?: boolean }) {
  const g = scene.stickG; if (!g) return null;
  const w = scene.scale.width, R = 62;
  let sp = scene.stickPtr; if (sp && !sp.isDown) sp = scene.stickPtr = null;
  if (!sp) for (const ptr of scene.input.manager.pointers) if (ptr.isDown && ptr.downX < w * 0.45 && ptr.downY > H * 0.3) { sp = scene.stickPtr = ptr; break; }
  let bx = 120 + sideInset() * 0.5, by = H - 112, kx = bx, ky = by;
  if (sp) {
    bx = sp.downX; by = sp.downY; const dx = sp.x - bx, dy = sp.y - by, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; kx = bx + dx * k; ky = by + dy * k;
    if (dx > 16) st.right = true; if (dx < -16) st.left = true;
    if (dy < -36 && -dy > Math.abs(dx) * 0.55) st.jump = true;
    if (dy > 36 && dy > Math.abs(dx) * 0.55) st.down = true;
  }
  g.clear();
  g.fillStyle(0x1c1420, sp ? 0.32 : 0.2); g.fillCircle(bx, by, R); g.lineStyle(4, 0xffffff, sp ? 0.75 : 0.45); g.strokeCircle(bx, by, R);
  g.fillStyle(0xffffff, sp ? 0.8 : 0.5); g.fillCircle(kx, ky, 28); g.lineStyle(3, 0x1c1420, 0.5); g.strokeCircle(kx, ky, 28);
  return sp;
}
// keys: keyboard keys that press the button too (Phaser names: 'ENTER', 'P'); on a computer the first one shows as a keycap
export function button(scene: Phaser.Scene, x: number, y: number, label: string, cb: () => void, w = 240, keys: string[] = []) {
  const c = scene.add.container(x, y), g = scene.add.graphics();
  g.fillStyle(0x1c1420, 1); g.fillRoundedRect(-w / 2 + 4, -28 + 6, w, 60, 18); g.fillStyle(0xffd23f, 1); g.fillRoundedRect(-w / 2, -30, w, 60, 18); g.lineStyle(5, 0x1c1420, 1); g.strokeRoundedRect(-w / 2, -30, w, 60, 18);
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: 28, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5);
  const z = scene.add.zone(0, 0, w, 64).setInteractive({ useHandCursor: true }); c.add([g, t, z]);
  const press = () => { c.setScale(0.94); scene.time.delayedCall(90, () => { c.setScale(1); cb(); }); };
  z.on('pointerdown', press);
  if (keys.length && PC) c.add(keycap(scene, w / 2 - 8, -30, keyName(keys[0])));
  const kb = scene.input.keyboard;
  if (keys.length && kb) {
    const onKey = (ev?: KeyboardEvent) => { if (!(ev && ev.repeat) && c.visible && z.input && z.input.enabled) press(); };   // a held key (jump into the goal) must not press the next screen's button
    for (const k of keys) kb.on('keydown-' + k, onKey);
    c.once('destroy', () => { for (const k of keys) kb.off('keydown-' + k, onKey); });
  }
  // input hit-testing uses each child's own scrollFactor, so keep the zone in sync with the container
  const sf = c.setScrollFactor.bind(c); c.setScrollFactor = (x: number, y?: number) => { sf(x, y); z.setScrollFactor(x, y); g.setScrollFactor(x, y); t.setScrollFactor(x, y); return c; };
  return c;
}
const KEY_NAMES: { [k: string]: string } = { ENTER: 'Enter', SPACE: 'Space', ESC: 'Esc', LEFT: '←', RIGHT: '→', UP: '↑', DOWN: '↓' };
export const keyName = (k: string) => KEY_NAMES[k] || k;
// the keyboard key shown under each touch button on a computer (the level, the arena, Football and Tennis use the same keys)
export const BTN_KEYS: { [id: string]: string } = { left: '←', right: '→', jump: '↑', attack: 'Space', kick: 'Space', hit: 'Space', super: 'C', down: '↓', build: '↓' };
// on a computer: put the key under a round touch button of radius r
export function btnKey(scene: Phaser.Scene, c: Phaser.GameObjects.Container, id: string, r: number) { if (PC && BTN_KEYS[id]) c.add(keycap(scene, 0, r + 6, BTN_KEYS[id], 15)); }
// a small dark keyboard key with its name, e.g. on a button corner or in the controls hint
export function keycap(scene: Phaser.Scene, x: number, y: number, label: string, size = 16) {
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: size, fontStyle: '900', color: '#ffffff' }).setOrigin(0.5);
  const kw = Math.max(size * 1.7, t.width + size * 0.9), kh = size * 1.75, g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35); g.fillRoundedRect(-kw / 2, -kh / 2 + 3, kw, kh, 6);
  g.fillStyle(0x3a3048, 1); g.fillRoundedRect(-kw / 2, -kh / 2, kw, kh, 6); g.lineStyle(2, 0xffffff, 0.9); g.strokeRoundedRect(-kw / 2, -kh / 2, kw, kh, 6);
  return scene.add.container(x, y, [g, t]);
}
// any display object kept in an overlay or a HUD list: they all get depth, scroll factor, visibility and destroy
export type UiObj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth & Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Visible & Phaser.GameObjects.Components.AlphaSingle & Phaser.GameObjects.Components.Transform;
export function bgLayers(scene: Phaser.Scene, lvl = 1) {
  const w = scene.scale.width;
  const lk = LOOK[lvl] || LOOK[0];
  const ls = (LVL[lvl] || LVL[1]).bg.map(([k, y, par], i) => { const t: Phaser.GameObjects.TileSprite & { par?: number } = scene.add.tileSprite(0, y, w, H, k).setOrigin(0).setScrollFactor(0); t.par = par; if (lk.tint[i] != null) t.setTint(lk.tint[i]); return t; });
  // flat haze in the level's atmosphere colour between the backdrop and the play layer (wide enough for any resize)
  scene.add.rectangle(-200, 0, 6000, H, lk.haze[0], lk.haze[1]).setOrigin(0).setScrollFactor(0);
  return ls;
}
// One level's own backdrop (its parallax layers from LVL[].bg + optional rows of its ground tiles) in a container,
// so menus can show and crossfade it. opts: { ground: rows of ground tiles at the bottom (0 = none), depth }.
export function drawLevelBackdrop(scene: Phaser.Scene, lvl = 1, opts: BackdropOpts = {}) {
  const w = scene.scale.width, L = LVL[lvl] || LVL[1], c = scene.add.container(0, 0).setDepth(opts.depth != null ? opts.depth : -100) as LevelBackdropC;
  const lk = LOOK[lvl] || LOOK[0];
  c.layers = L.bg.map((b, i) => [...b, i] as [string, number, number, number]).filter(([k]) => scene.textures.exists(k)).map(([k, y, par, i]) => { const t: Phaser.GameObjects.TileSprite & { par?: number } = scene.add.tileSprite(0, y, w, H, k).setOrigin(0); t.par = par; if (lk.tint[i] != null) t.setTint(lk.tint[i]); c.add(t); return t; });
  c.add(scene.add.rectangle(-200, 0, w + 400, H, lk.haze[0], lk.haze[1]).setOrigin(0));   // same recess as in play
  const rows = opts.ground || 0, T = L.tiles['#'];
  for (let r = 0; r < rows; r++) for (let x = 0; x < w + TILE; x += TILE) c.add(scene.add.image(x, H - TILE * (rows - r), r === 0 ? T[0] : T[1]).setOrigin(0).setDisplaySize(TILE, TILE));
  if (rows) { const y = H - TILE * rows; c.add(scene.add.rectangle(0, y - 3, w + TILE, 4, EDGE_INK).setOrigin(0)); c.add(scene.add.rectangle(0, y + 1, w + TILE, 4, lk.lip[0], lk.lip[1]).setOrigin(0)); }
  c.lvl = lvl; return c;
}
// one backdrop container: its parallax layers and its level
type LevelBackdropC = Phaser.GameObjects.Container & { layers: (Phaser.GameObjects.TileSprite & { par?: number })[]; lvl: number };
interface BackdropOpts { ground?: number; depth?: number; shade?: number }
export interface LevelBackdrop { cur: LevelBackdropC; old: LevelBackdropC | null; tw: Phaser.Tweens.Tween | null; lvl(): number; set(l: number): void; update(t: number): void }
// A menu backdrop that follows the selected level: set(lvl) crossfades to that level's backdrop (~350 ms) and destroys
// the old one after the fade, so at most two backdrops ever exist. update(t) gives the layers a slow parallax drift.
export function levelBackdrop(scene: Phaser.Scene, lvl: number, opts: BackdropOpts = {}): LevelBackdrop {
  const bd = { cur: drawLevelBackdrop(scene, lvl, opts), old: null, tw: null } as LevelBackdrop;
  const shade = opts.shade == null ? 0.22 : opts.shade, d = (opts.depth != null ? opts.depth : -100) + 1, w = scene.scale.width;
  if (shade > 0) { // readability: soft dark bands at the top (title) and bottom (cards/buttons) plus an overall tint
    const g = scene.add.graphics().setDepth(d); g.fillStyle(0x1c1420, shade * 0.5); g.fillRect(0, 0, w, H);
    for (let i = 0; i < 8; i++) { const a = shade * (1 - i / 8) * 0.55; g.fillStyle(0x1c1420, a); g.fillRect(0, i * 12, w, 12); g.fillRect(0, H - (i + 1) * 14, w, 14); }
  }
  bd.lvl = () => bd.cur.lvl;
  bd.set = l => {
    if (l === bd.cur.lvl) return;
    if (bd.tw) { bd.tw.stop(); bd.tw = null; }
    if (bd.old) { bd.old.destroy(); bd.old = null; }
    bd.cur.setAlpha(1); bd.old = bd.cur;
    const n = bd.cur = drawLevelBackdrop(scene, l, opts); n.setAlpha(0); bd.update(scene.time.now);
    bd.tw = scene.tweens.add({ targets: n, alpha: 1, duration: 350, ease: 'Sine.inOut', onComplete: () => { bd.tw = null; if (bd.old) { bd.old.destroy(); bd.old = null; } } });
  };
  bd.update = t => { for (const c of [bd.old, bd.cur]) if (c) for (const s of c.layers) s.tilePositionX = t * (0.002 + s.par! * 0.05); };
  scene.events.once('shutdown', () => { if (bd.tw) bd.tw.stop(); if (bd.old) bd.old.destroy(); bd.old = null; });
  return bd;
}

// wallet-side round buttons of the main screens: sound on/off and language
export function cornerButtons(scene: Phaser.Scene, top: number) {
  const w = scene.scale.width;
    // sound on/off: a round speaker button under the wallet
    {
      const sx = w - 46, sy = 86 + top, g = scene.add.graphics().setDepth(20);
      const draw = () => {
        g.clear(); g.fillStyle(0x1c1420, 1); g.fillCircle(sx + 2, sy + 4, 30); g.fillStyle(SFX.on ? 0xffd23f : 0x9a90ae, 1); g.fillCircle(sx, sy, 30); g.lineStyle(4, 0x1c1420, 1); g.strokeCircle(sx, sy, 30);
        g.fillStyle(0x1c1420, 1); g.fillRect(sx - 15, sy - 7, 9, 14); g.fillTriangle(sx - 8, sy - 7, sx + 4, sy - 16, sx + 4, sy + 16); g.fillRect(sx - 8, sy - 7, 12, 14);
        g.lineStyle(4, 0x1c1420, 1);
        if (SFX.on) { g.beginPath(); g.arc(sx + 6, sy, 8, -0.9, 0.9); g.strokePath(); g.beginPath(); g.arc(sx + 6, sy, 15, -0.9, 0.9); g.strokePath(); }
        else { g.lineBetween(sx + 9, sy - 8, sx + 21, sy + 8); g.lineBetween(sx + 21, sy - 8, sx + 9, sy + 8); }
      };
      draw();
      const z = scene.add.zone(sx, sy, 76, 76).setInteractive({ useHandCursor: true }).setDepth(21);
      z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); SFX.unlock(); SFX.toggle(); draw(); if (SFX.on) { SFX.play('click'); SFX.playMusic(scene, 'music_menu'); } });
    }
    // language: round button under the sound one, cycles UA → EN → IT and reloads
    {
      const lx = w - 46, ly = 158 + top, g = scene.add.graphics().setDepth(20);
      g.fillStyle(0x1c1420, 1); g.fillCircle(lx + 2, ly + 4, 30); g.fillStyle(0x7fd0ff, 1); g.fillCircle(lx, ly, 30); g.lineStyle(4, 0x1c1420, 1); g.strokeCircle(lx, ly, 30);
      scene.add.text(lx, ly + 1, LANG.label, { fontFamily: FONT, fontSize: 22, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5).setDepth(21);
      const z = scene.add.zone(lx, ly, 76, 76).setInteractive({ useHandCursor: true }).setDepth(21);
      z.on('pointerdown', (p: Phaser.Input.Pointer, a: number, b: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); SFX.play('click'); LANG.next(); });
    }
}

// phone held upright: the game is shown turned by 90° (applyRot in scenes/main.ts)
export const ROT = { on: false, T: 0 };
// release of held pointers (the listeners are in scenes/main.ts)
export function freePointer(p: Phaser.Input.Pointer) { p.isDown = false; p.primaryDown = false; p.buttons = 0; p.upTime = game.loop.time; if (p.id) p.active = false; }
export function releasePointers() {
  try { for (const p of game.input.pointers) if (p.isDown || (p.id && p.active)) freePointer(p); } catch (e) {}
}
