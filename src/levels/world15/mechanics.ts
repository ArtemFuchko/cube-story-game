// World 15 mechanics: walking trees, size potions, cracked walls, swap magic and the forest mode.
import { CS, H, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { clearShots, stompCheck, updateShots } from '../shared/combat';
import { updatePlats } from '../world4/mechanics';
import type { GameMob } from '../../engine/game';

MODE_KEYS.push('heroSize', 'sizeT', 'frozenT', 'potions', 'fwalls', 'sstones', 'swapCd', 'swapRing', 'frFx', 'trees', 'frOrbs', 'frTrap', 'frTap', 'tinkT', 'swapHand', 'swapDone');
const FR_SIZE = { big: 1.6, small: 0.42, norm: 1 };

// ---------- walking trees: the leafy crown is a moving platform (shares updatePlats with the cloud blocks) ----------
type Tree = Omit<Phaser.GameObjects.Rectangle, 'body'> & { body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco: Phaser.GameObjects.Sprite };
type Wall = { x: number; bottom: number; top: number; tiles: Phaser.Types.Physics.Arcade.ImageWithStaticBody[]; broken: boolean; boss?: boolean; onBreak?: () => void };
type Stone = { x: number; y: number; hx: number; hy: number; b: Phaser.Types.Physics.Arcade.ImageWithStaticBody; im: Phaser.GameObjects.Sprite; awayT: number };
type FrFx = { im: Phaser.GameObjects.Image; k: 'fly'; x0: number; y0: number; ph: number } | { im: Phaser.GameObjects.Image; k: 'leaf'; x0: number; ph: number; sp: number };
const TREE_K = CS * 1.5, TREE_OY = (37 + 12 / TREE_K) / 260;
EXT_ENTS.wtree = (sc, x, y, e) => {
  if (!sc.mplatG) { sc.mplatG = sc.physics.add.group({ allowGravity: false, immovable: true }); sc.physics.add.collider(sc.mobs, sc.mplatG); }
  const im = sc.add.sprite(x, y, 'w15_tree', 0).setScale(TREE_K).setOrigin(0.5, TREE_OY).setDepth(3);
  const cy = y - (251 - 37) * TREE_K + 8, c = sc.add.rectangle(x, cy, 150, 16, 0x000000, 0) as unknown as Tree;
  sc.physics.add.existing(c); sc.mplatG.add(c); c.body.setAllowGravity(false); c.body.setImmovable(true); c.body.pushable = false;
  c.x0 = x - (e.dx || 8) * TILE * 0.5; c.x1 = x + (e.dx || 8) * TILE * 0.5; c.y0 = c.y1 = cy; c.spd = e.spd || 70;
  c.body.setVelocity(c.spd, 0); c.deco = im; (sc.mplats = sc.mplats || []).push(c); (sc.trees = sc.trees || []).push(c);
  if (!sc.mplatSync) { sc.mplatSync = () => { for (const m of sc.mplats || []) if (m.deco) m.deco.setPosition(m.x, m.y); }; sc.events.on('postupdate', sc.mplatSync); sc.events.once('shutdown', () => { sc.events.off('postupdate', sc.mplatSync!); sc.mplatSync = null; }); }
};

// ---------- potions: orange round flask = grow, blue thin vial = shrink; they come back after a while ----------
EXT_ENTS.potion = (sc, x, y, e) => {
  const kind = e.kind || 'grow', im = sc.add.sprite(x, y, kind === 'grow' ? 'w15_pgrow' : 'w15_pshrink', 0).setOrigin(0.5, 152 / 160).setScale(0.5).setDepth(6);
  sc.tweens.add({ targets: im, y: y - 8, yoyo: true, repeat: -1, duration: 750, ease: 'Sine.inOut' });
  (sc.potions = sc.potions || []).push({ im, kind, back: 0 });
};
// is there room above the feet for the big hero (no solid tile in his way)?
function frRoom(sc: LvScene, x: number, feet: number, h: number) {
  const g = sc.L.grid, c0 = Math.floor((x - 28) / TILE), c1 = Math.floor((x + 28) / TILE), r0 = Math.max(0, Math.floor((feet - h) / TILE)), r1 = Math.floor((feet - 4) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (g[r] && isSolid(g[r][c])) return false;
  return true;
}
export function frSetSize(sc: LvScene, k: keyof typeof FR_SIZE) {
  const p = sc.player; if ((sc.heroSize || 'norm') === k) return true;
  if (k !== 'small' && !frRoom(sc, p.x, p.body.bottom, 190 * CS * FR_SIZE[k] * 0.98)) { SFX.tone(260, 200, 0.12, 'square', 0.04); return false; }
  sc.heroSize = k; const s = CS * FR_SIZE[k];
  sc.tweens.add({ targets: p, scale: s, duration: 300, ease: 'Back.out' });
  SFX.tone(k === 'big' ? 300 : 900, k === 'big' ? 120 : 1600, 0.3, 'sine', 0.06);
  const col = k === 'big' ? 0xffc070 : k === 'small' ? 0xa8e4ff : 0xe4d4ff;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, st = sc.add.star(p.x + Math.cos(a) * 40, p.y - 10, 4, 4, 10, col).setDepth(12); sc.tweens.add({ targets: st, y: p.y - 120 - i * 6, x: st.x + Math.cos(a) * 20, alpha: 0, angle: 200, duration: 600, delay: i * 25, onComplete: () => st.destroy() }); }
  return true;
}

// ---------- cracked walls: a column of cracked tiles; only the big hero breaks them (walk into them or swing) ----------
EXT_ENTS.fwall = (sc, x, y, e) => {
  const n = e.h || 3, tiles: Wall['tiles'] = [];
  for (let i = 0; i < n; i++) tiles.push(sc.solids.create(x, y - TILE / 2 - i * TILE, 'w15_crack').setDisplaySize(TILE, TILE).setDepth(2).refreshBody());
  (sc.fwalls = sc.fwalls || []).push({ x, bottom: y, top: y - n * TILE, tiles, broken: false });
};
export function frSmash(sc: LvScene, w: Wall) {
  w.broken = true; sc.cameras.main.shake(220, 0.012); SFX.noise(0.3, 0.16, 500);
  for (const t of w.tiles) {
    for (let i = 0; i < 4; i++) { const r = sc.add.rectangle(t.x + Phaser.Math.Between(-16, 16), t.y + Phaser.Math.Between(-16, 16), 14, 14, i % 2 ? 0x7e8494 : 0x5a6072).setStrokeStyle(3, 0x1c1420).setDepth(9);
      sc.tweens.add({ targets: r, x: r.x + Phaser.Math.Between(-90, 90), y: r.y - Phaser.Math.Between(20, 80), angle: Phaser.Math.Between(-200, 200), alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => r.destroy() }); }
    t.destroy();
  }
  if (w.onBreak) w.onBreak();
}
function frWalls(sc: LvScene, dt: number) {
  const p = sc.player; sc.tinkT = Math.max(0, (sc.tinkT || 0) - dt);
  for (const w of sc.fwalls || []) {
    if (w.broken) continue;
    const gap = Math.abs(p.x - w.x) - p.body.width / 2 - TILE / 2, beside = gap < 8 && p.body.bottom > w.top + 4 && p.body.top < w.bottom - 4;
    const swing = p.attacking > 0 && Math.abs(p.x - w.x) < 110 && Math.sign(w.x - p.x) === (p.facing || 1) && p.body.bottom > w.top && p.body.top < w.bottom;
    if (sc.heroSize === 'big' && (beside || swing)) frSmash(sc, w);
    else if ((beside || swing) && sc.tinkT <= 0) { sc.tinkT = 700; SFX.tone(1400, 1100, 0.06, 'square', 0.03); for (const t of w.tiles) sc.tweens.add({ targets: t, x: t.x + 3, yoyo: true, repeat: 2, duration: 40 }); }
  }
}

// ---------- swap magic: tap a rune stone or a foe, and you trade places with it ----------
EXT_ENTS.sstone = (sc, x, y) => {
  const b = sc.solids.create(x, y - TILE / 2, null!).setVisible(false); b.body.setSize(TILE, TILE); b.refreshBody();
  const im = sc.add.sprite(x, y, 'w15_stone', 0).setOrigin(0.5, 202 / 230).setScale(0.475).setDepth(4);
  (sc.sstones = sc.sstones || []).push({ x, y, hx: x, hy: y, b, im, awayT: 0 });
};
// what can be swapped: rune stones, live foes (not a hidden vine), the wizard when he lets you
type FrTarget = { s: Stone; m?: undefined; x: number; y: number } | { s?: undefined; m: GameMob; x: number; y: number };
function frTargets(sc: LvScene) {
  const cam = sc.cameras.main, inView = (x: number) => x > cam.scrollX + 10 && x < cam.scrollX + sc.scale.width - 10, out: FrTarget[] = [];
  for (const s of sc.sstones || []) if (inView(s.x)) out.push({ s, x: s.x, y: s.y - TILE / 2 });
  if (sc.LV.swapMobs) for (const m of sc.mobs.getChildren()) if (m.alive && m.body && m.visible && !(m.type === 'vine' && m.st === 'hid') && (!m.isBoss || m.swappable) && inView(m.x)) out.push({ m, x: m.body.center.x, y: m.body.center.y });
  return out;
}
function frStoneTo(s: Stone, x: number, y: number) { s.x = x; s.y = y; s.b.setPosition(x, y - TILE / 2); s.b.refreshBody(); s.im.setPosition(x, y); }
// a swapped stone flies back home after a while when nobody needs it there: the hero can't lose his way up
function frStonesHome(sc: LvScene, dt: number, all?: boolean) {
  const p = sc.player;
  for (const s of sc.sstones || []) {
    if (s.x === s.hx && s.y === s.hy) { s.awayT = 0; continue; }
    const heroAtHome = Math.abs(p.x - s.hx) < 70 && Math.abs(p.body.bottom - s.hy) < 120, heroOnIt = Math.abs(p.x - s.x) < 50 && Math.abs(p.body.bottom - (s.y - TILE)) < 10;
    const taken = (sc.sstones || []).some(o => o !== s && Math.abs(o.x - s.hx) < 30 && Math.abs(o.y - s.hy) < 30);
    s.awayT = heroAtHome || heroOnIt || taken ? 0 : s.awayT + dt;
    if (all || s.awayT > 4000) { sc.sparkle(s.x, s.y - 24); frStoneTo(s, s.hx, s.hy); sc.sparkle(s.x, s.y - 24); s.awayT = 0; if (!all) SFX.tone(900, 1300, 0.12, 'sine', 0.04); }
  }
}
function frSwap(sc: LvScene, tg: FrTarget) {
  const p = sc.player, px = p.x, py = p.body.bottom, tx = tg.s ? tg.s.x : tg.m.x, ty = tg.s ? tg.s.y : tg.m.body.bottom;
  sc.swapCd = 600; sc.swapDone = true; p.inv = Math.max(p.inv, 400);
  if (tg.s) frStoneTo(tg.s, px, py);
  else { const m = tg.m; m.setPosition(px, py - 4); m.setVelocity(0, 0); m.homeX = px; if (m.homeY != null && !m.isBoss) m.homeY = py - 60; if (m.onSwap) m.onSwap(px, py); }
  p.setPosition(tx, ty - 2); p.setVelocity(0, 0);
  const g = sc.add.graphics().setDepth(14); g.lineStyle(10, 0xb48cff, 0.5); g.lineBetween(px, py - 50, tx, ty - 50); g.lineStyle(4, 0xffffff, 0.9); g.lineBetween(px, py - 50, tx, ty - 50);
  sc.tweens.add({ targets: g, alpha: 0, duration: 350, onComplete: () => g.destroy() });
  sc.sparkle(px, py - 50); sc.sparkle(tx, ty - 50); sc.cameras.main.flash(120, 180, 140, 255); SFX.tone(500, 1500, 0.2, 'sine', 0.06);
}
function frTapSetup(sc: LvScene) {
  if (sc.frTap) return;
  sc.frTap = (ptr: Phaser.Input.Pointer) => {
    if (sc.won || sc.respawning || (sc.swapCd || 0) > 0 || sc.frozenT > 0) return;
    // over a control button only a tap right on the object counts (the buttons sit low on the right, where stones often are)
    let onBtn = false; for (const id in sc.btn) { const b = sc.btn[id]; if (b.visible && Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y) < b.r + 26) onBtn = true; }
    let best: FrTarget | null = null, bd = onBtn ? 40 : 80; for (const t of frTargets(sc)) { const d = Phaser.Math.Distance.Between(ptr.worldX, ptr.worldY, t.x, t.y); if (d < bd) { bd = d; best = t; } }
    if (best) frSwap(sc, best);
  };
  sc.input.on('pointerdown', sc.frTap);
  const key = () => { const t = frHint(sc); if (t && !((sc.swapCd || 0) > 0) && !sc.won && !sc.respawning) frSwap(sc, t); };
  if (sc.input.keyboard) sc.input.keyboard.on('keydown-E', key);
  sc.events.once('shutdown', () => { sc.input.off('pointerdown', sc.frTap!); if (sc.input.keyboard) sc.input.keyboard.off('keydown-E', key); sc.frTap = null; });
}
// the ring hint sits on the nearest target ahead of the hero (the keyboard E swaps with that one)
function frHint(sc: LvScene) {
  const p = sc.player, f = p.facing || 1; let best: FrTarget | null = null, bd = 1e9;
  for (const t of frTargets(sc)) { const ahead = (t.x - p.x) * f, d = Math.abs(t.x - p.x) + Math.abs(t.y - p.y) * 0.5 + (ahead < -20 ? 400 : 0); if (d < bd && Math.abs(t.x - p.x) > 30) { bd = d; best = t; } }
  return best;
}

// ---------- forest life over the backdrop: fireflies drift, leaves fall (behind the tiles) ----------
function frForestFx(sc: LvScene, time: number) {
  if (!sc.frFx) {
    sc.frFx = [];
    for (let i = 0; i < 14; i++) sc.frFx.push({ im: sc.add.image(0, 0, 'w15_speck').setScrollFactor(0).setDepth(0.5).setScale(0.6 + Math.random() * 0.4), k: 'fly', x0: Math.random(), y0: 0.15 + Math.random() * 0.6, ph: Math.random() * 6 });
    for (let i = 0; i < 6; i++) sc.frFx.push({ im: sc.add.image(0, 0, 'w15_leaf', i % 2).setScrollFactor(0).setDepth(0.5), k: 'leaf', x0: Math.random(), ph: Math.random(), sp: 0.05 + Math.random() * 0.04 });
  }
  const w = sc.scale.width, t = time / 1000, sx = sc.cameras.main.scrollX * 0.35;
  for (const f of sc.frFx) {
    if (f.k === 'fly') { const x = ((f.x0 * (w + 200) - sx) % (w + 200) + w + 200) % (w + 200) - 100; f.im.setPosition(x + Math.sin(t * 0.9 + f.ph) * 30, f.y0 * H + Math.cos(t * 0.7 + f.ph) * 18).setAlpha(0.5 + 0.5 * Math.sin(t * 2.4 + f.ph * 3)); }
    else { const k = (t * f.sp + f.ph) % 1, x = ((f.x0 * (w + 100) - sx * 1.4) % (w + 100) + w + 100) % (w + 100) - 50; f.im.setPosition(x + Math.sin(k * 12 + f.ph * 6) * 30, -20 + k * (H + 40)).setAngle(Math.sin(k * 10) * 70); }
  }
}

// ---------- the one forest mode: size potions, walls, swap, trees and shots; each part sleeps when the level has none ----------
MODES.forest = {
  create(sc) {
    if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG);
    sc.heroSize = 'norm'; sc.sizeT = 0; sc.frozenT = 0; sc.swapCd = 0;
    if (sc.sstones || sc.LV.swapMobs) { frTapSetup(sc); sc.swapRing = sc.add.sprite(0, 0, 'w15_ring', 0).setScale(0.9).setDepth(13).setVisible(false); }
  },
  move(sc, c, dt) {
    if (!(sc.frozenT > 0)) return false;
    const p = sc.player; sc.frozenT -= dt; p.setVelocityX(0); p.setTint(0x9feaff); if (sc.frozenT <= 0) p.clearTint();
    return true;
  },
  anim(sc, want) { if (sc.frozenT > 0 && !/_hurt$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    const p = sc.player; frForestFx(sc, time);
    updateShots(sc, dt);
    updatePlats(sc, dt);
    for (const c of sc.trees || []) c.deco.setFlipX(c.body.velocity.x < 0).setFrame(Math.floor(time / 220) % 4);
    sc.swapCd = Math.max(0, (sc.swapCd || 0) - dt);
    // potions
    for (const o of sc.potions || []) {
      if (o.back > 0) { o.back -= dt; if (o.back <= 0) { o.im.setVisible(true).setAlpha(0.2); sc.tweens.add({ targets: o.im, alpha: 1, duration: 300 }); } continue; }
      o.im.setFrame(Math.floor(time / 300) % 2);
      if (Math.abs(p.x - o.im.x) < 40 && p.body.bottom > o.im.y - 70 && p.body.top < o.im.y && sc.heroSize !== (o.kind === 'grow' ? 'big' : 'small')) {
        if (frSetSize(sc, o.kind === 'grow' ? 'big' : 'small')) { o.back = 4000; o.im.setVisible(false); sc.sizeT = 0; }
      }
    }
    if (sc.sizeT > 0) { sc.sizeT -= dt; if (sc.sizeT <= 0 && !frSetSize(sc, 'norm')) sc.sizeT = 300; }
    if (sc.heroSize === 'big') stompCheck(sc, dt);
    frWalls(sc, dt);
    for (const s of sc.sstones || []) s.im.setFrame(Math.floor(time / 400) % 2);
    frStonesHome(sc, dt);
    if (sc.swapRing) {
      const t = frHint(sc); sc.swapRing.setVisible(!!t); if (t) sc.swapRing.setPosition(t.x, t.y).setFrame(Math.floor(time / 160) % 3);
      // testers did not guess that the ring means «tap here»: a finger taps it until the first swap
      if (!sc.swapHand) sc.swapHand = sc.add.image(0, 0, 'w14_tap', 0).setOrigin(0.46, 0.15).setScale(0.6).setDepth(14);
      const press = Math.floor(time / 350) % 2;
      sc.swapHand.setVisible(!!t && !sc.swapDone); if (t) sc.swapHand.setPosition(t.x + 6, t.y + 8 + (press ? 0 : 14)).setFrame(press);
    }
  },
  respawn(sc) {
    const p = sc.player; clearShots(sc); sc.frozenT = 0; sc.sizeT = 0; p.clearTint();
    sc.tweens.killTweensOf(p); p.setScale(CS); sc.heroSize = 'norm'; frStonesHome(sc, 0, true);
  },
};

declare module '../../engine/game' {
  interface Game {
    frFx: FrFx[];
    frTap: ((ptr: Phaser.Input.Pointer) => void) | null;
    fwalls: Wall[];
    potions: { im: Phaser.GameObjects.Sprite; kind: string | number; back: number; }[];
    sstones: Stone[];
    swapHand: Phaser.GameObjects.Image;
    swapRing: Phaser.GameObjects.Sprite;
    trees: Tree[];
    frozenT: number;
    heroSize: string;
    sizeT: number;
    swapCd: number;
    swapDone: boolean;
    tinkT: number;
  }
}
