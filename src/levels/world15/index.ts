// World 15 «Зачарований ліс» (levels 71-75). Two new mechanics: potions change the hero's size (big: smashes cracked
// walls and stomps foes, small: runs through one-row root tunnels) and swap magic (tap a rune stone or a foe and you
// trade places with it). Also walking trees (their crowns are moving platforms), four forest foes and the boss
// Dragon-Wizard. No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/forestlevel.js → assets/w15_*).
import { CS, H, MOBS, SFX, TILE, WORLDS } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvLevel, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, stompCheck, updateShots } from '../shared/combat';
import { makeTreasure } from '../world2/mechanics';
import { updatePlats } from '../world4/mechanics';
import type { LevelBuilder } from '../shared/builder';
import type { GameMob } from '../../engine/game';

WORLDS.push({ name: tr('Зачарований ліс') });
const W15 = ['w15_far', 'w15_mid', 'w15_mosstop', 'w15_soil', 'w15_root', 'w15_crack', 'w15_rune', 'w15_stonetop', 'w15_mushcap', 'w15_branch',
  'w15_tree', 'w15_stump', 'w15_shroom', 'w15_spore', 'w15_fly', 'w15_vine', 'w15_pgrow', 'w15_pshrink', 'w15_stone', 'w15_ring', 'w15_speck', 'w15_leaf',
  'w15_wiz', 'w15_circle', 'w15_orbb', 'w15_orbs', 'w15_orbf', 'w14_tap'];
MODE_KEYS.push('heroSize', 'sizeT', 'frozenT', 'potions', 'fwalls', 'sstones', 'swapCd', 'swapRing', 'frFx', 'trees', 'frOrbs', 'frTrap', 'frTap', 'tinkT', 'swapHand', 'swapDone');
const FOREST = { '#': ['w15_mosstop', 'w15_soil'], '=': 'w15_branch', S: 'w15_soil', D: 'w15_mushcap', H: 'w15_rune', C: 'w15_root' };
const TOWER = { '#': ['w15_stonetop', 'w15_soil'], '=': 'w15_branch', S: 'w15_rune', D: 'w15_stonetop', H: 'w15_rune', C: 'w15_root' };
const FOREST_LOOK = { tint: [0xffffff, 0xffffff], haze: [0x1a1830, 0.16], lip: [0x8ade5c, 0.9] };
const FR_SIZE = { big: 1.6, small: 0.42, norm: 1 };

// ---------- mobs (side views face +x, so flipX means «looks left») ----------
// grumpy stump: walks around its home; when the hero is close on the same floor its eyes go red and it charges, then puffs
MOBS.stump = { tex: 'w15_stump', body: [75, 120, 120, 145], hp: 3, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.st = 'walk'; m.t = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 330 && Math.abs(p.y - m.y) < 90; m.t -= dt;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (m.st === 'walk') {
      if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
      m.setVelocityX(m.dir * 55); m.setFrame(Math.floor(sc.time.now / 200) % 2);
      if (near && m.t <= 0) { m.st = 'charge'; m.t = 1100; m.dir = Math.sign(dx) || m.dir; SFX.tone(220, 140, 0.18, 'square', 0.05); }
    } else if (m.st === 'charge') {
      m.setVelocityX(m.dir * 230); m.setFrame(2 + Math.floor(sc.time.now / 90) % 2);
      if (m.t <= 0 || m.body.blocked.left || m.body.blocked.right) { m.st = 'walk'; m.t = 1300; sc.puff(m.x, m.y); }
    }
    m.setFlipX(m.dir < 0);
  } };
// spore mushroom: sits still; when the hero is in range it squashes and puffs a slow green cloud at him
MOBS.shroom = { tex: 'w15_shroom', body: [95, 150, 95, 115], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.t = 1200 + Math.random() * 600; m.puffT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.setVelocityX(0); m.t -= dt; m.puffT -= dt;
    if (Math.abs(dx) < 520 && Math.abs(p.y - m.y) < 200) m.setFlipX(dx < 0);
    if (m.t <= 0 && Math.abs(dx) < 336 && Math.abs(p.y - m.y) < 200) {
      m.t = 1800; m.puffT = 350; const d = m.flipX ? -1 : 1; SFX.tone(260, 120, 0.2, 'sine', 0.05);
      shoot(sc, m.x + d * 40, m.y - 60, d * 140, 0, { key: 'w15_spore', scale: CS * 0.68, hit: 18, life: 2800 });
    }
    m.setFrame(m.puffT > 0 ? 2 : Math.floor(sc.time.now / 500) % 2);
  } };
// angry firefly: hovers around its home; near the hero it blinks, then dives at the spot where he stood and floats back
MOBS.ffly = { tex: 'w15_fly', body: [130, 60, 110, 80], hp: 1, speed: 0, rate: 12,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'hover'; m.t = 900; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'hover') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 140 - m.x) * 1.5, (m.homeY + Math.sin(t * 2.2 + m.ph) * 20 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 60) % 2);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 320 && p.y > m.y) { m.st = 'blink'; m.t = 700; m.tx = p.x; m.ty = p.y - 40; SFX.tone(1300, 1700, 0.08, 'sine', 0.04); }
    } else if (m.st === 'blink') {
      m.setVelocity(0, 0); m.setFrame(2); m.setTintFill(Math.floor(sc.time.now / 70) % 2 ? 0xffffff : 0xfff07a);
      if (m.t <= 0) { m.clearTint(); m.st = 'dive'; m.t = 800; const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1; m.setVelocity((m.tx - m.x) / d * 450, (m.ty - m.y) / d * 450); m.setFlipX(m.tx < m.x); }
    } else if (m.st === 'dive') { m.setFrame(2); if (m.t <= 0) { m.st = 'hover'; m.t = 2000; } }
  } };
// thorn vine: hides in its root (only two thorns show, it can't be hit); rises when the hero comes close and lashes at him
MOBS.vine = { tex: 'w15_vine', body: [80, 80, 60, 270], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.st = 'hid'; m.t = 0; m.harmless = true; m.body.setAllowGravity(false); m.setVelocity(0, 0); },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, close = Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 160; m.t -= dt; m.setVelocity(0, 0);
    if (m.st === 'hid') {
      m.setFrame(0); m.graceUntil = sc.time.now + 100;
      if (close && m.t <= 0) { m.st = 'up'; m.t = 2200; m.harmless = false; SFX.tone(300, 700, 0.12, 'square', 0.04); }
      return;
    }
    m.setFlipX(dx < 0);
    if (m.st === 'up') { m.setFrame(1 + Math.floor(sc.time.now / 300) % 2); if (Math.abs(dx) < 150 && m.t < 1800) { m.st = 'lash'; m.lt = 500; SFX.tone(900, 400, 0.08, 'square', 0.04); } }
    else if (m.st === 'lash') { m.setFrame(3); m.lt -= dt; if (m.lt <= 0) m.st = 'up'; }
    if (m.t <= 0) { m.st = 'hid'; m.t = 1400; m.harmless = true; }
  } };

// ---------- walking trees: the leafy crown is a moving platform (shares updatePlats with the cloud blocks) ----------
type Tree = Omit<Phaser.GameObjects.Rectangle, 'body'> & { body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco: Phaser.GameObjects.Sprite };
type Wall = { x: number; bottom: number; top: number; tiles: Phaser.Types.Physics.Arcade.ImageWithStaticBody[]; broken: boolean; boss?: boolean; onBreak?: () => void };
type Stone = { x: number; y: number; hx: number; hy: number; b: Phaser.Types.Physics.Arcade.ImageWithStaticBody; im: Phaser.GameObjects.Sprite; awayT: number };
type FrFx = { im: Phaser.GameObjects.Image; k: 'fly'; x0: number; y0: number; ph: number } | { im: Phaser.GameObjects.Image; k: 'leaf'; x0: number; ph: number; sp: number };
type FrOrb = { img: Phaser.GameObjects.Sprite; kind: string; life: number; vx: number; vy: number; g: number; hops?: number };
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
function frSetSize(sc: LvScene, k: keyof typeof FR_SIZE) {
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
function frSmash(sc: LvScene, w: Wall) {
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

// ---------- 71: Ходячі дерева (ride the crowns of walking trees over rivers and up the cliffs) ----------
function buildLevel71() {
  const b = mk(210), G = b.G;
  const river = (a: number, e: number) => b.pool(a, e, 'W', G);
  b.ground(0, 14); b.ent('start', 3); b.gems(5, 8, 7); b.ent('stump', 11);
  river(15, 28); b.ent('wtree', 21, G, { dx: 10, spd: 70 }); b.gems(18, 25, 4);
  b.ground(29, 46); b.ent('check', 31); b.ent('shroom', 38); b.plat(40, 43, 6, '='); b.gems(40, 43, 5); b.ent('stump', 44);
  // a high cliff: only a tree crown is tall enough to step up from
  b.ground(47, 52); b.ent('wtree', 49, G, { dx: 3, spd: 45 }); b.ground(53, 64, '#', 4); b.ent('chest', 58, 4); b.gems(54, 63, 3); b.ent('ffly', 60, 3);
  river(65, 84); b.ent('wtree', 70, G, { dx: 8, spd: 80 }); b.ent('wtree', 80, G, { dx: 6, spd: 60 }); b.gems(67, 82, 4);
  b.ground(85, 104); b.ent('check', 87); b.ent('vine', 93); b.ent('ffly', 98, 4); b.ent('shroom', 102);
  river(105, 122); b.ent('wtree', 113, G, { dx: 12, spd: 90 }); b.gems(107, 120, 4); b.ent('ffly', 114, 3);
  b.ground(123, 128); b.ent('wtree', 125, G, { dx: 3, spd: 45 }); b.ground(129, 140, '#', 4); b.gems(130, 139, 3); b.ent('stump', 136, 4);
  b.ground(141, 160); b.ent('check', 143); b.ent('vine', 150); b.plat(153, 156, 6, '='); b.ent('chest', 154, 6); b.ent('stump', 158);
  river(161, 180); b.ent('wtree', 166, G, { dx: 8, spd: 80 }); b.ent('wtree', 176, G, { dx: 6, spd: 70 }); b.gems(163, 178, 4);
  b.ground(181, 209); b.ent('shroom', 188); b.ent('vine', 194); b.gems(197, 201, 7); b.ent('end', 205);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ходячі дерева') };
}

// ---------- 72: Зілля росту (grow to break cracked walls, shrink to run under the roots) ----------
// big hero is ~4 rows tall: where he walks the 4 rows above the floor stay free. A root tunnel is an earth mound
// too high to jump (its top is 5 rows up) with roots hanging under it and one free row below: only the small hero fits.
const frTunnel = (b: LevelBuilder, a: number, e: number) => { for (let r = b.G - 5; r <= b.G - 3; r++) b.plat(a, e, r, '#'); b.plat(a, e, b.G - 2, 'C'); };
function buildLevel72() {
  const b = mk(200), G = b.G;
  const tunnel = (a: number, e: number) => frTunnel(b, a, e);
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('potion', 12, G, { kind: 'grow' }); b.ent('fwall', 18, G, { h: 5 }); b.gems(19, 22, 7); b.ent('stump', 24); b.ent('stump', 28);
  b.ent('check', 31); b.ent('potion', 33, G, { kind: 'shrink' }); tunnel(37, 46); b.gems(37, 46, 8); b.ent('shroom', 50);
  b.ent('potion', 54, G, { kind: 'grow' }); b.ent('fwall', 58, G, { h: 5 }); b.ent('stump', 62); b.ent('chest', 66);
  b.ent('check', 69); b.ent('potion', 72, G, { kind: 'shrink' }); tunnel(75, 82); b.gems(75, 82, 8); b.ent('vine', 86); tunnel(89, 96); b.gems(89, 96, 8);
  b.ent('check', 100); b.ent('potion', 102, G, { kind: 'shrink' }); tunnel(105, 110); b.gems(105, 110, 8); b.ent('chest', 112); b.ent('potion', 114, G, { kind: 'grow' });
  b.ent('fwall', 118, G, { h: 5 }); b.ent('stump', 121); b.ent('fwall', 125, G, { h: 5 }); b.ent('ffly', 128, 4); b.gems(126, 130, 7);
  b.ent('check', 133); b.ent('shroom', 138); b.ent('potion', 141, G, { kind: 'shrink' }); tunnel(144, 156); b.gems(144, 156, 8); b.ent('vine', 160);
  b.ent('potion', 163, G, { kind: 'grow' }); b.ent('fwall', 167, G, { h: 5 }); b.ent('stump', 171); b.ent('fwall', 176, G, { h: 5 }); b.gems(178, 184, 7); b.ent('end', 192);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Зілля росту') };
}

// ---------- 73: Чари обміну (tap a rune stone or a foe to trade places with it) ----------
function buildLevel73() {
  const b = mk(210), G = b.G;
  b.ground(0, 30); b.ent('start', 3); b.gems(6, 9, 7);
  // a wall too high to jump: the stone sits on top of it
  b.ground(14, 17, 'S', 3); b.ent('sstone', 16, 3); b.ent('check', 20); b.gems(19, 24, 7);
  // a pit too wide to jump: the stone waits on the far bank
  b.pool(31, 37, 'W', G + 1); b.ground(38, 60); b.ent('sstone', 38); b.ent('stump', 52); b.gems(32, 36, 6);
  // a high ledge: swap with the stone or with the stump on it
  b.ground(61, 66); b.ground(67, 80, '#', 4); b.ent('sstone', 69, 4); b.ent('stump', 74, 4); b.ent('check', 62); b.gems(70, 79, 3); b.ent('shroom', 79, 4);
  b.ground(81, 98); b.ent('vine', 86); b.ent('ffly', 92, 4); b.ent('chest', 96);
  // water with a firefly over the far bank: swap with it (the stone is there too)
  b.pool(99, 105, 'W', G + 1); b.ground(106, 126); b.ent('sstone', 107); b.ent('ffly', 108, 5); b.ent('check', 116); b.ent('stump', 121); b.gems(100, 104, 6);
  b.ground(127, 132); b.ground(133, 135, 'S', 2); b.ent('sstone', 134, 2); b.ground(136, 150); b.ent('shroom', 142); b.gems(137, 142, 7);
  // a long pit: first the stone on the island, then the stone on the far bank; fireflies get in the way
  b.pool(151, 164, 'W', G + 1); b.plat(158, 159, 7, 'H'); b.ent('sstone', 158, 7); b.ent('ffly', 155, 4); b.ent('ffly', 162, 4); b.ground(165, 209); b.ent('sstone', 166);
  b.ent('check', 172); b.ent('stump', 180); b.ent('vine', 186); b.ent('chest', 190); b.gems(194, 199, 7); b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Чари обміну') };
}

// ---------- 74: Корені й крони (two tiers: a root slab with a one-row tunnel under it, branches above it; potions and swap together) ----------
// branches sit on row 3: higher ones hide under the top bar of the screen
function buildLevel74() {
  const b = mk(220), G = b.G;
  const tunnel = (a: number, e: number) => frTunnel(b, a, e), slab = (a: number, e: number) => b.plat(a, e, G - 2, 'C'), crown = (a: number, e: number, r = 3) => b.plat(a, e, r, '=');
  b.ground(0, 219); b.ent('start', 3); b.gems(6, 9, 7);
  // low road under the roots (small, gems) or high road over them (a stone up to the branches, a chest)
  b.ent('potion', 12, G, { kind: 'shrink' }); slab(16, 28); b.gems(16, 28, 8); crown(20, 26); b.ent('chest', 24, 3); b.ent('ffly', 22, 5);
  b.ent('check', 31); b.ent('potion', 34, G, { kind: 'grow' }); b.ent('fwall', 39, G, { h: 5 }); b.ent('stump', 43); b.ent('stump', 47);
  crown(50, 58); b.ent('sstone', 55, 3); b.ent('chest', 52, 3); b.gems(50, 58, 2); b.ent('shroom', 56);
  b.ent('check', 62); b.ent('potion', 64, G, { kind: 'shrink' }); tunnel(68, 80); b.gems(68, 80, 8); b.ent('vine', 84);
  b.ent('wtree', 90, G, { dx: 8, spd: 70 }); crown(96, 106, 4); b.ent('sstone', 104, 4); b.gems(96, 106, 3); b.ent('ffly', 100, 3);
  b.ent('check', 110); b.ent('potion', 112, G, { kind: 'grow' }); b.ent('fwall', 117, G, { h: 5 }); b.ent('shroom', 121); b.ent('fwall', 126, G, { h: 5 });
  b.ent('potion', 130, G, { kind: 'shrink' }); slab(133, 142); b.gems(133, 142, 8); crown(135, 140); b.ent('sstone', 137, 3); b.gems(135, 140, 2);
  b.ent('check', 146); b.pool(150, 164, 'W', G); b.ent('wtree', 157, G, { dx: 10, spd: 85 }); b.gems(151, 163, 4);
  b.ent('stump', 170); b.ent('potion', 174, G, { kind: 'grow' }); b.ent('fwall', 178, G, { h: 5 }); b.ent('vine', 183);
  b.ent('check', 187); b.ent('potion', 190, G, { kind: 'shrink' }); tunnel(193, 203); b.gems(193, 203, 8); b.ent('ffly', 206, 4); b.gems(206, 210, 7); b.ent('end', 214);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Корені й крони') };
}

// ---------- 75: Дракон-Чарівник (boss) ----------
// He never flies: he stands, casts orbs (violet bounces and hurts, pink makes the hero small for a while, cyan freezes him),
// teleports through rune circles and raises a cracked wall to hide behind. Two ways to open him up:
// drink the grow potion and smash his wall (he gets dizzy), or stand in the glowing trap circle and tap him: you trade places
// and the vines of the trap hold him. Half health: angry face, faster orbs, one more orb per cast.
function buildLevel75() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('stump', 16); b.ent('check', 24); b.ent('shroom', 32); b.plat(40, 44, 5, 'H'); b.ent('chest', 42, 5);
  b.ent('ffly', 50, 4); b.ent('vine', 58); b.ent('check', 66); b.ent('stump', 74); b.gems(78, 84, 7); b.ent('check', 90);
  b.ent('potion', 104, G, { kind: 'grow' }); b.ent('frtrap', 116); b.ent('wizard', 124);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Дракон-Чарівник'), arena: { x0: 101, x1: 134, trigger: 106 } };
}
const WZ_K = CS * 0.85, WZ_F = { idle: 0, idle2: 1, bounce: 2, shrink: 3, freeze: 4, angry: 5, angryCast: 6, tele: 7 };
EXT_ENTS.frtrap = (sc, x, y) => {
  const im = sc.add.sprite(x, y + 4, 'w15_circle', 0).setOrigin(0.5, 400 / 380).setScale(0.32).setDepth(2).setAlpha(0.35);
  sc.frTrap = { x, y, im, on: false };
};
EXT_ENTS.wizard = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w15_wiz', 0).setScale(WZ_K).setDepth(8);
  k.setOrigin(0.5, 556 / 570); k.body.setSize(130, 340).setOffset(210, 216); k.anims.stop(); k.harmless = true; k.setFlipX(true);
  bossBase(sc, k, { kind: 'wizard', name: tr('ДРАКОН-ЧАРІВНИК'), intro: tr('Дракон-Чарівник!'), hp: 12, noPillars: false, anim: null });
  k.swappable = true;
  k.onSwap = () => { k.homeY = y - 4; const tr0 = sc.frTrap; if (tr0 && tr0.on && Math.abs(k.x - tr0.x) < 50) wzOpen(sc, k, 'trapped'); };
  k.bossUpdate = (dt: number, time: number) => wzUpdate(sc, k, dt, time);
  k.bossKill = () => { wzClear(sc); bossDown(sc, k, tr('Чарівника переможено!')); };
  k.bossReset = () => { wzClear(sc); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.setAlpha(1).setAngle(0).clearTint(); k.setPosition(k.homeX, y - 4); k.setVelocity(0, 0); k.setFrame(0); };
};
function wzClear(sc: LvScene) {
  for (const o of sc.frOrbs || []) o.img.destroy(); sc.frOrbs = [];
  for (const w of sc.fwalls || []) if (!w.broken && w.boss) { w.broken = true; w.tiles.forEach(t => t.destroy()); }
  if (sc.frTrap) { sc.frTrap.on = false; sc.frTrap.im.setAlpha(0.35); }
  for (const v of sc.wzVines || []) v.destroy(); sc.wzVines = [];
}
const wzFace = (sc: LvScene, k: GameMob) => k.setFlipX(sc.player.x < k.x);
const wzIdleF = (k: GameMob, time: number) => k.ph2 ? WZ_F.angry : (Math.floor(time / 450) % 2 ? WZ_F.idle2 : WZ_F.idle);
function wzOpen(sc: LvScene, k: GameMob, why: string) {
  k.state = why; k.t = why === 'trapped' ? 3200 : 2800; SFX.play('check'); sc.cameras.main.shake(200, 0.008);
  if (why === 'trapped') { if (sc.frTrap) { sc.frTrap.on = false; sc.frTrap.im.setAlpha(0.35); }
    sc.wzVines = [-1, 1].map(d => sc.add.sprite(k.x + d * 40, k.y + 4, 'w15_vine', 2).setOrigin(110 / 380, 350 / 360).setScale(CS).setFlipX(d > 0).setDepth(9)); }
}
function wzUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; k.setVelocityX(0);
  const open = k.state === 'dizzy' || k.state === 'trapped';
  if (!open) k.graceUntil = time + 60;
  wzOrbs(sc, dt);
  if (sc.frTrap) sc.frTrap.im.setFrame(Math.floor(time / 200) % 2).setAlpha(sc.frTrap.on ? 0.75 + 0.25 * Math.sin(time / 120) : 0.35);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 900; k.cyc = 0; }
  if (k.state === 'idle') {
    wzFace(sc, k); k.setFrame(wzIdleF(k, time));
    if (k.t <= 0) {
      const a = ['orb', 'tele', 'wall', 'orb', 'tele', 'trap'][k.cyc++ % 6];
      if (a === 'orb') { k.state = 'orb'; k.n = k.ph2 ? 3 : 2; k.t = 500; }
      else if (a === 'tele') wzTele(sc, k);
      else if (a === 'wall') wzWall(sc, k);
      else { k.state = 'trap'; k.t = 6500; k.castT = 1600; if (sc.frTrap) sc.frTrap.on = true; SFX.tone(400, 900, 0.3, 'sine', 0.05); }
    }
  } else if (k.state === 'orb') {
    wzFace(sc, k);
    if (k.t <= 0) { if (k.n-- > 0) { wzCast(sc, k, ['bounce', 'shrink', 'freeze'][(k.orbI = (k.orbI || 0) + 1) % 3]); k.t = k.ph2 ? 650 : 850; } else { k.state = 'idle'; k.t = k.ph2 ? 800 : 1200; } }
    else if (k.t < 350) k.setFrame(wzIdleF(k, time));
  } else if (k.state === 'wall' || k.state === 'trap') {
    // hiding behind the wall or waiting at the trap: slow bouncing orbs over the top
    wzFace(sc, k); k.castT -= dt;
    if (k.castT <= 0) { wzCast(sc, k, 'bounce', true); k.castT = k.ph2 ? 1300 : 1800; }
    else if (k.castT < 1200) k.setFrame(wzIdleF(k, time));
    if (k.t <= 0) { if (k.state === 'trap' && sc.frTrap) sc.frTrap.on = false; for (const w of sc.fwalls || []) if (w.boss && !w.broken) frSmash(sc, w); k.state = 'idle'; k.t = 900; }
  } else if (open) {
    k.setFrame(k.state === 'dizzy' ? WZ_F.idle : WZ_F.idle2); k.setAngle(k.state === 'dizzy' ? Math.sin(time / 90) * 6 : 0);
    if (Math.floor(time / 120) % 2) sc.sparkle(k.x + Phaser.Math.Between(-30, 30), k.y - 250 + Phaser.Math.Between(-10, 10));
    if (k.t <= 0) { k.setAngle(0); for (const v of sc.wzVines || []) v.destroy(); sc.wzVines = []; wzTele(sc, k); }
  }
  // the hint ring over the wizard shows only while the hero stands in the lit trap circle
  const tr0 = sc.frTrap; k.swappable = !!(tr0 && tr0.on && Math.abs(p.x - tr0.x) < 40) || k.state === 'idle' || k.state === 'orb';
}
function wzCast(sc: LvScene, k: GameMob, kind: string, lob?: boolean) {
  const p = sc.player, d = p.x < k.x ? -1 : 1, hx = k.x + d * 70, hy = k.y - 160;
  k.setFrame(k.ph2 ? WZ_F.angryCast : WZ_F[kind as keyof typeof WZ_F]); SFX.tone(600, 1200, 0.15, 'sine', 0.05);
  const key = { bounce: 'w15_orbb', shrink: 'w15_orbs', freeze: 'w15_orbf' }[kind as 'bounce' | 'shrink' | 'freeze'], img = sc.add.sprite(hx, hy, key, 0).setOrigin(90 / 140, 0.5).setScale(CS * 0.8).setDepth(15).setFlipX(d < 0);
  const sp = k.ph2 ? 340 : 270, dx = p.x - hx, dy = (p.y - 50) - hy, dd = Math.hypot(dx, dy) || 1;
  const o = kind === 'bounce' ? { vx: d * (lob ? 220 : 260), vy: lob ? -620 : -200, g: 1300, hops: 3 } : { vx: dx / dd * sp, vy: dy / dd * sp, g: 0 };
  (sc.frOrbs = sc.frOrbs || []).push({ img, kind, life: 4500, ...o });
}
function wzOrbs(sc: LvScene, dt: number) {
  const p = sc.player, gy = 9 * TILE;
  for (const o of sc.frOrbs || []) {
    o.life -= dt; o.vy += o.g * dt / 1000; o.img.x += o.vx * dt / 1000; o.img.y += o.vy * dt / 1000; o.img.setFrame(Math.floor(sc.time.now / 120) % 2);
    if (o.kind === 'bounce' && o.img.y > gy - 16 && o.vy > 0) { o.img.y = gy - 16; o.vy = -520; if (--o.hops! < 0) o.life = 0; SFX.tone(300, 500, 0.05, 'sine', 0.03); }
    for (const w of sc.fwalls || []) if (!w.broken && Math.abs(o.img.x - w.x) < 30 && o.img.y > w.top) { o.vx = -o.vx; o.img.x += o.vx * 0.05; }
    if (o.kind !== 'bounce' && o.img.y > gy - 10) o.life = 0;
    const hh = 190 * p.scaleY * 0.5;
    if (o.life > 0 && Math.abs(o.img.x - p.x) < 34 && Math.abs(o.img.y - (p.y - hh)) < hh + 16 && p.inv <= 0) {
      o.life = 0; sc.sparkle(o.img.x, o.img.y);
      if (o.kind === 'bounce') sc.hurt(o.vx > 0 ? 1 : -1);
      else if (o.kind === 'shrink') { if (frSetSize(sc, 'small')) sc.sizeT = 5000; p.inv = 600; }
      else { sc.frozenT = 1200; p.inv = 600; SFX.tone(1800, 1200, 0.2, 'sine', 0.05); }
    }
    if (o.life <= 0 || o.img.x < -100) o.img.destroy();
  }
  sc.frOrbs = (sc.frOrbs || []).filter(o => o.life > 0 && o.img.active);
}
// teleport: he fades into a rune circle and comes out of another one on the far side of the hero
function wzTele(sc: LvScene, k: GameMob) {
  const p = sc.player, A = sc.L.arena!, lo = A.x0 * TILE + 120, hi = A.x1 * TILE - 120;
  let nx = p.x < (lo + hi) / 2 ? Phaser.Math.Between(p.x + 300, hi) : Phaser.Math.Between(lo, p.x - 300);
  nx = Phaser.Math.Clamp(nx, lo, hi); if (sc.frTrap && Math.abs(nx - sc.frTrap.x) < 60) nx += nx < sc.frTrap.x ? -80 : 80;
  k.state = 'tele'; k.t = 1100; k.setFrame(WZ_F.tele); SFX.tone(300, 900, 0.2, 'sine', 0.05);
  const c0 = sc.add.sprite(k.x, k.y + 4, 'w15_circle', 0).setOrigin(0.5, 400 / 380).setScale(0.32).setDepth(7), c1 = sc.add.sprite(nx, k.y + 4, 'w15_circle', 1).setOrigin(0.5, 400 / 380).setScale(0.32).setDepth(7).setAlpha(0);
  sc.tweens.add({ targets: k, alpha: 0, duration: 350 }); sc.tweens.add({ targets: c1, alpha: 1, duration: 350 });
  sc.time.delayedCall(550, () => { if (!k.active || !k.alive) return; k.setPosition(nx, k.y); sc.tweens.add({ targets: k, alpha: 1, duration: 300 }); });
  sc.time.delayedCall(1000, () => { c0.destroy(); c1.destroy(); if (k.active && k.alive && k.state === 'tele') { k.state = 'idle'; k.t = k.ph2 ? 500 : 800; } });
}
// the wall: three cracked tiles rise between him and the hero; smashing it (big hero only) makes him dizzy
function wzWall(sc: LvScene, k: GameMob) {
  const p = sc.player, d = p.x < k.x ? -1 : 1, col = Math.floor((k.x + d * 110) / TILE), x = col * TILE + TILE / 2, gy = 9 * TILE;
  if (Math.abs(p.x - x) < 70) { k.state = 'orb'; k.n = 2; k.t = 300; return; }
  k.state = 'wall'; k.t = 7000; k.castT = 900; SFX.noise(0.3, 0.1, 300); sc.cameras.main.shake(200, 0.006);
  EXT_ENTS.fwall(sc, x, gy, { h: 3 } as LvEntSpec); const w = sc.fwalls[sc.fwalls.length - 1]; w.boss = true;
  w.tiles.forEach((t, i) => { t.setAlpha(0); sc.tweens.add({ targets: t, alpha: 1, delay: i * 90, duration: 200 }); });
  w.onBreak = () => { if (k.alive && k.state === 'wall') wzOpen(sc, k, 'dizzy'); };
}

// ================= registry: world 15 =================
const forestLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [120, 170, 230], lazy: W15, tiles: FOREST, bg: [['w15_far', 0, 0.05], ['w15_mid', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: FOREST_LOOK, mode: 'forest', ...o });
defLevel(71, forestLevel({ name: tr('Ходячі дерева'), build: buildLevel71, music: 'music_level1', winText: tr('Ліс пройдено!') }));
defLevel(72, forestLevel({ name: tr('Зілля росту'), build: buildLevel72, music: 'music_level2', winText: tr('Ліс пройдено!') }));
defLevel(73, forestLevel({ name: tr('Чари обміну'), build: buildLevel73, swapMobs: true, music: 'music_level3', winText: tr('Ліс пройдено!') }));
defLevel(74, forestLevel({ name: tr('Корені й крони'), build: buildLevel74, swapMobs: true, medal: [140, 200, 270], music: 'music_level4', winText: tr('Ліс пройдено!') }));
defLevel(75, forestLevel({ name: tr('Дракон-Чарівник'), build: buildLevel75, swapMobs: true, tiles: TOWER, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Ліс врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    frFx: FrFx[];
    frOrbs: FrOrb[];
    frTap: ((ptr: Phaser.Input.Pointer) => void) | null;
    frTrap: { x: number; y: number; im: Phaser.GameObjects.Sprite; on: boolean; };
    fwalls: Wall[];
    potions: { im: Phaser.GameObjects.Sprite; kind: string | number; back: number; }[];
    sstones: Stone[];
    swapHand: Phaser.GameObjects.Image;
    swapRing: Phaser.GameObjects.Sprite;
    trees: Tree[];
    wzVines: Phaser.GameObjects.Sprite[];
    frozenT: number;
    heroSize: string;
    sizeT: number;
    swapCd: number;
    swapDone: boolean;
    tinkT: number;
  }
  interface GameMob {
    castT: number;
    lt: number;
    n: number;
    onSwap?: (px: number, py: number) => void;
    orbI: number;
    puffT: number;
  }
}
