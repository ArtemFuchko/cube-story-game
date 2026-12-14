// World 14 mechanics: town mini-games, the handcar, the lasso and the two tiers of the train.
import { CS, JUMP, ROWS, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvInput, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { clearShots, stompCheck, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';

MODE_KEYS.push('booths', 'mg', 'cart', 'carV', 'pumpPh', 'cacti', 'hooks', 'crateG', 'rope', 'trainOff', 'kegs', 'bhFx', 'lassoCd', 'zipping');
type Booth = LvScene['booths'][number];
// one booth game; the fields after n belong to one kind of game only (duel, bottles or lasso)
type Mg = {
  B: Booth; kind: Booth['kind']; st: string; t: number; n: number; objs: Phaser.GameObjects.GameObject[];
  tap: Phaser.GameObjects.Image; gun: Phaser.GameObjects.Image; foe: Phaser.GameObjects.Sprite; bell: Phaser.GameObjects.Sprite;
  seq: string[]; icons: (Phaser.GameObjects.Image | Phaser.GameObjects.Arc)[]; cur: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite) & { chick?: boolean }; hit: boolean;
  post: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Graphics; rope: Phaser.GameObjects.Graphics; speed: number; k: number; target: number[]; good: boolean;
};
type Hook = { x: number; y: number; im: Phaser.GameObjects.Image; tx: number; ty: number };
type Crate = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody & { homeX: number; homeY: number; pullT: number; pullDir: number };
type LassoTgt = { t: Hook | Crate | GameMob | null; x: number; y: number; kind: string };
type Rope = { tgt: LassoTgt; t: number; g: Phaser.GameObjects.Graphics; hold: number; boss?: GameMob };
const WS_G = 9 * TILE;   // ground line of every level of the world
export const WS_CAB = 122, WS_LOCO_S = CS * 1.2;

function wsFlyCork(sc: LvScene, x0: number, y0: number, x1: number, y1: number, done: () => void) {
  const c = sc.add.image(x0, y0, 'w14_cork').setScale(CS).setDepth(15);
  SFX.tone(1200, 400, 0.08, 'square', 0.06);
  sc.tweens.add({ targets: c, x: x1, y: y1, angle: 360, duration: 180, onComplete: () => { c.destroy(); if (done) done(); } });
}
// red cross over the hero: a miss in a mini-game (no heart is lost)
function wsMiss(sc: LvScene) {
  const p = sc.player, g = sc.add.graphics().setDepth(30);
  g.lineStyle(14, 0x1c1420, 1); g.lineBetween(-26, -26, 26, 26); g.lineBetween(26, -26, -26, 26);
  g.lineStyle(8, 0xff4a4a, 1); g.lineBetween(-26, -26, 26, 26); g.lineBetween(26, -26, -26, 26);
  g.setPosition(p.x, p.y - 150); SFX.tone(300, 150, 0.25, 'square', 0.07);
  sc.tweens.add({ targets: g, alpha: 0, y: g.y - 30, delay: 500, duration: 300, onComplete: () => g.destroy() });
}
// gems burst out of a point (a finished mini-game, a beaten foe)
function wsGems(sc: LvScene, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const d = sc.dias.create(x, y, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14);
    sc.tweens.add({ targets: d, x: x + (i - (n - 1) / 2) * 34, y: y - 50 - (i % 2) * 30, duration: 450, ease: 'Quad.out', onUpdate: () => d.body && d.refreshBody() });
  }
}

// ---------- 66: mini-games in the town (new mechanic) ----------
// A crate wall closes the road at each booth. The hero stops in front of it and plays with the ⚔ button only:
// duel (shoot after the bell, not before), bottles (hit 5 bottles, never the chicken), lasso (throw when the ring is small).
// A miss shows a red cross and starts the game again, no heart is lost. A win throws the crates away and gives gems.
EXT_ENTS.wsBooth = (sc, x, y, e) => { (sc.booths = sc.booths || []).push({ kind: e.kind, x, gate: e.x + e.gate!, done: false }); };
const wsMgAdd = <T extends Phaser.GameObjects.GameObject>(sc: LvScene, o: T) => { sc.mg!.objs.push(o); return o; };
function wsMgStart(sc: LvScene, B: Booth) {
  const p = sc.player, gx = B.x, gy = WS_G;
  sc.mg = { B, kind: B.kind, st: 'wait', t: 1000, n: 0, objs: [] } as Partial<Mg> as Mg;
  p.setVelocityX(0); p.facing = 1; p.setFlipX(false);
  const w = sc.scale.width, at = sc.btn.attack, cam = sc.cameras.main;
  // the hero to the left quarter of the screen, so the targets are not under the buttons
  cam.stopFollow(); sc.tweens.add({ targets: cam, scrollX: Phaser.Math.Clamp(gx - w * 0.2, 0, sc.L.W * TILE - w), duration: 400, ease: 'Sine.inOut' });
  sc.mg.tap = wsMgAdd(sc, sc.add.image(at.x + 14, at.y + 44, 'w14_tap', 0).setScale(0.5).setScrollFactor(0).setDepth(106));
  sc.tweens.add({ targets: sc.mg.tap, y: at.y + 32, yoyo: true, repeat: -1, duration: 350 });
  if (B.kind !== 'lasso') sc.mg.gun = wsMgAdd(sc, sc.add.image(p.x + 22, p.y - 64, 'w14_gun', 0).setOrigin(30 / 260, 50 / 90).setScale(CS * 0.7).setDepth(11));
  if (B.kind === 'duel') {
    sc.mg.foe = wsMgAdd(sc, sc.add.sprite(gx + 330, gy + 2, 'w14_bandf', 0).setOrigin(190 / 470, 300 / 310).setScale(CS).setDepth(8));
    sc.mg.bell = wsMgAdd(sc, sc.add.sprite(gx + 170, gy - 260, 'w14_bell', 0).setOrigin(0.5, 20 / 170).setScale(CS).setDepth(8));
    sc.mg.t = 1500 + Math.random() * 1500;
  } else if (B.kind === 'bottles') {
    for (let i = 0; i < 6; i++) wsMgAdd(sc, sc.add.image(gx + 140 + i * TILE, gy - 70, 'w14_plank').setDisplaySize(TILE, TILE).setDepth(3));
    const seq = ['b', 'b', 'b', 'b', 'b', 'b', 'c', 'c'].map(v => [Math.random(), v] as [number, string]).sort((a, c) => a[0] - c[0]).map(v => v[1]); while (seq[0] === 'c') seq.push(seq.shift()!);
    sc.mg.seq = seq; sc.mg.st = 'gap'; sc.mg.t = 700;
    sc.mg.icons = [0, 1, 2, 3, 4].map(i => wsMgAdd(sc, sc.add.image(w / 2 + (i - 2) * 34, 92, 'w14_bottle', 0).setScale(0.45).setScrollFactor(0).setDepth(106).setAlpha(0.35)));
  } else {
    sc.mg.post = wsMgAdd(sc, sc.add.image(gx + 300, gy + 2, 'w14_post').setOrigin(0.5, 170 / 180).setScale(CS).setDepth(4));
    sc.mg.ring = wsMgAdd(sc, sc.add.graphics().setDepth(12));
    sc.mg.rope = wsMgAdd(sc, sc.add.graphics().setDepth(11));
    sc.mg.speed = 1; sc.mg.st = 'swing';
    sc.mg.icons = [0, 1, 2].map(i => wsMgAdd(sc, sc.add.circle(w / 2 + (i - 1) * 40, 92, 13, 0xe0c080, 0.35).setStrokeStyle(5, 0x1c1420).setScrollFactor(0).setDepth(106)));
  }
}
function wsMgEnd(sc: LvScene, keepCam?: boolean) {
  if (!sc.mg) return; for (const o of sc.mg.objs) { sc.tweens.killTweensOf(o); o.destroy(); } sc.mg = null;
  if (!keepCam) { const cam = sc.cameras.main; sc.tweens.killTweensOf(cam); cam.startFollow(sc.player, true, 0.12, 0.1, 0, 60); }
}
function wsMgFail(sc: LvScene) { wsMiss(sc); const B = sc.mg!.B; wsMgEnd(sc, true); sc.mg = { B, kind: B.kind, st: 'pause', t: 800, objs: [] } as Partial<Mg> as Mg; }
function wsMgWin(sc: LvScene) {
  const B = sc.mg!.B; B.done = true; SFX.play('check');
  sc.time.delayedCall(600, () => {
    wsMgEnd(sc);
    for (let r = 0; r < ROWS; r++) { const key = B.gate + ',' + r, t = sc.tileAt && sc.tileAt[key]; if (!t) continue;
      sc.L.grid[r][B.gate] = '.'; t.body.enable = false; delete sc.tileAt[key];
      sc.tweens.add({ targets: t, x: t.x + 120 + r * 10, y: t.y - 160, angle: 200, alpha: 0, delay: r * 50, duration: 600, onComplete: () => t.destroy() }); }
    sc.cameras.main.shake(250, 0.005); SFX.play('win'); wsGems(sc, B.gate * TILE, WS_G - 120, 5);
  });
}
function wsMgPress(sc: LvScene) {
  const M = sc.mg, p = sc.player; if (!M || M.st === 'pause' || M.st === 'done') return;
  const hand = [p.x + 70, p.y - 70];
  if (M.kind === 'duel') {
    if (M.st === 'wait') { M.bell.setFrame(0); wsMgFail(sc); return; }   // too early
    if (M.st !== 'ring') return;
    M.st = 'done'; M.gun.setFrame(1);
    wsFlyCork(sc, hand[0], hand[1], M.foe.x, M.foe.y - 110, () => { SFX.play('hit'); sc.tweens.add({ targets: M.foe, angle: 80, y: M.foe.y + 10, alpha: 0.3, duration: 400 }); wsMgWin(sc); });
  } else if (M.kind === 'bottles') {
    if (M.st !== 'show' || M.hit) return;
    const T = M.cur; M.hit = true; M.gun.setFrame(1); sc.time.delayedCall(200, () => M.gun && M.gun.active && M.gun.setFrame(0));
    wsFlyCork(sc, hand[0], hand[1], T.x, T.y - 40, () => {
      if (!sc.mg || sc.mg !== M) return;
      if (T.chick) { wsMgFail(sc); return; }
      T.setFrame(1); SFX.noise(0.15, 0.1, 3000); M.icons[M.n].setAlpha(1); M.n++;
      if (M.n >= 5) { M.st = 'done'; wsMgWin(sc); }
    });
  } else {
    if (M.st !== 'swing') return;
    const k = M.k, px = M.post.x, py = M.post.y - 80;
    M.st = 'throw'; M.t = 260; M.target = k < 0.28 ? [px, py] : [px - 60, WS_G - 4]; M.good = k < 0.28;
    SFX.noise(0.12, 0.06, 1500);
  }
}
function wsMgUpdate(sc: LvScene, dt: number, time: number) {
  const M = sc.mg, p = sc.player; if (!M) return;
  M.t -= dt;
  if (M.st === 'pause') { if (M.t <= 0) { const B = M.B; sc.mg = null; wsMgStart(sc, B); } return; }
  if (M.gun) M.gun.setPosition(p.x + 22, p.y - 64);
  if (M.kind === 'duel') {
    if (M.st === 'wait' && M.t <= 0) { M.st = 'ring'; M.t = 900; M.bell.setFrame(1); SFX.tone(1500, 1450, 0.5, 'sine', 0.1); sc.tweens.add({ targets: M.bell, angle: 14, yoyo: true, repeat: 3, duration: 90 }); }
    else if (M.st === 'ring' && M.t <= 0) {   // too slow: the bandit shoots first
      M.st = 'done'; M.foe.setFrame(1); wsFlyCork(sc, M.foe.x - 60, M.foe.y - 120, p.x, p.y - 70, () => { if (sc.mg === M) wsMgFail(sc); });
    }
  } else if (M.kind === 'bottles') {
    if (M.st === 'gap' && M.t <= 0) {
      if (!M.seq.length) { wsMgFail(sc); return; }
      const kind = M.seq.shift(), x = M.B.x + 140 + Phaser.Math.Between(0, 5) * TILE, y = WS_G - 94;
      M.cur = wsMgAdd(sc, kind === 'c' ? sc.add.image(x, y, 'w14_chick').setOrigin(55 / 120, 210 / 220).setScale(CS * 0.75) : sc.add.sprite(x, y, 'w14_bottle', 0).setOrigin(0.5, 140 / 150).setScale(CS * 1.5));
      M.cur.chick = kind === 'c'; M.cur.setDepth(5); M.cur.scaleY = 0; sc.tweens.add({ targets: M.cur, scaleY: M.cur.scaleX, duration: 120 });
      M.st = 'show'; M.t = Math.max(800, 1200 - M.n * 60); M.hit = false;
    } else if (M.st === 'show' && M.t <= 0) {
      const T = M.cur; sc.tweens.add({ targets: T, scaleY: 0, duration: 120, onComplete: () => T.setVisible(false) });
      M.st = 'gap'; M.t = 380;
    }
  } else {
    const post = M.post, x0 = M.B.x + 190, x1 = M.B.x + 430;
    if (M.st === 'swing' || M.st === 'throw') post.x = (x0 + x1) / 2 + Math.sin(time / 1000 * 1.6 * M.speed) * (x1 - x0) / 2;
    const per = 1400 / M.speed; M.k = 1 - (time % per) / per;
    const g = M.ring, r = 22 + 60 * M.k, cx = post.x, cy = post.y - 80; g.clear();
    if (M.st === 'swing') {
      g.lineStyle(9, 0x1c1420, 1); g.strokeRect(cx - 22, cy - 22, 44, 44); g.lineStyle(5, 0x7fffb0, 1); g.strokeRect(cx - 22, cy - 22, 44, 44);
      g.lineStyle(9, 0x1c1420, 1); g.strokeRect(cx - r, cy - r, r * 2, r * 2); g.lineStyle(5, M.k < 0.28 ? 0x7fffb0 : 0xffe070, 1); g.strokeRect(cx - r, cy - r, r * 2, r * 2);
    }
    const rg = M.rope; rg.clear();
    const hx = p.x + 20, hy = p.y - 90;
    if (M.st === 'swing') { const a = time / 90; rg.lineStyle(6, 0xe0c080, 1); rg.strokeEllipse(hx, hy - 30 + Math.sin(a) * 4, 70, 22); }
    if (M.st === 'throw' || M.st === 'hold') {
      const k = M.st === 'throw' ? 1 - Math.max(0, M.t) / 260 : 1, tx = M.st === 'hold' && M.good ? post.x : M.target[0], ty = M.target[1];
      const ex = hx + (tx - hx) * k, ey = hy + (ty - hy) * k;
      rg.lineStyle(5, 0xe0c080, 1); rg.lineBetween(hx, hy, ex, ey); rg.strokeEllipse(ex, ey, M.good && k >= 1 ? 40 : 60, 18);
      if (M.st === 'throw' && M.t <= 0) {
        M.st = 'hold'; M.t = 600;
        if (M.good) { SFX.play('gem'); sc.sparkle(post.x, post.y - 80); (M.icons[M.n] as Phaser.GameObjects.Arc).setFillStyle(0xe0c080, 1); M.n++; } else SFX.tone(300, 200, 0.15, 'sine', 0.05);
      }
    }
    if (M.st === 'hold' && M.t <= 0) { if (M.good && M.n >= 3) { M.st = 'done'; wsMgWin(sc); } else { M.st = 'swing'; if (M.good) M.speed += 0.35; } }
  }
}
MODES.wsTown = {
  move(sc) { if (!sc.mg) return false; sc.player.setVelocityX(0); return true; },
  attack(sc) { if (!sc.mg) return false; wsMgPress(sc); return true; },
  anim(sc, want) { if (sc.mg) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    updateShots(sc, dt); wsMgUpdate(sc, dt, time);
    const p = sc.player, onGround = p.body.blocked.down;
    if (!sc.mg && onGround && !sc.respawning) for (const B of sc.booths || []) if (!B.done && p.x > B.x - 6 && p.x < B.gate * TILE) { p.x = B.x; wsMgStart(sc, B); break; }
  },
  respawn(sc) { clearShots(sc); wsMgEnd(sc); },
};

// ---------- 67: the handcar (new mechanic) ----------
// The hero rides a handcar on rails. ▶ pumps the lever and speeds it up, ◀ brakes, with neither it rolls on and slows
// down a little. Only a fast car jumps the wide gaps in the track; cacti on the rails hurt, ▼ ducks under low beams.
const WS_CAR_MAX = 470, WS_CAR_ACC = 300, WS_CAR_BRAKE = 700;
EXT_ENTS.wsCact = (sc, x, y) => {
  const im = sc.add.image(x, y + 2, 'w14_cactus').setOrigin(0.5, 1).setDisplaySize(TILE * 1.2, TILE * 1.6).setDepth(6);
  (sc.cacti = sc.cacti || []).push({ x, y, im });
};
MODES.wsCart = {
  ahead: true,
  create(sc) { sc.cart = sc.add.sprite(0, 0, 'w14_handcar', 1).setOrigin(0.5, 0.94).setScale(CS * 1.1).setDepth(11); sc.carV = 0; sc.pumpPh = 0; },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, s = dt / 1000;
    if (c.right) { sc.carV = Math.min(WS_CAR_MAX, sc.carV + WS_CAR_ACC * s); sc.pumpPh += s * (2 + sc.carV / 120); }
    else if (c.left) sc.carV = Math.max(0, sc.carV - WS_CAR_BRAKE * s);
    else if (onGround) sc.carV *= 1 - 0.2 * s;
    // a real wall ahead (not a seam of the rails): the car bounces back
    const g = sc.L.grid[Math.floor((p.body.bottom - 20) / TILE)], ahead = g && g[Math.floor((p.body.right + 3) / TILE)];
    if (p.body.blocked.right && isSolid(ahead)) sc.carV = 0;
    // ▼ comes as one press: the hero stays ducked for a while, and under a beam until there is room to stand
    sc.duckT = c.down ? 700 : Math.max(0, (sc.duckT || 0) - dt);
    if (sc.duckT > 0 && onGround) { if (!p.low) sc.setLowBody(true); } else if (p.low && sc.headroomFree()) sc.setLowBody(false);
    p.setVelocityX(sc.won ? 0 : sc.carV); p.facing = 1; p.setFlipX(false);
    // the car always makes a full jump: a short tap must clear a gap too
    if (c.jump && !sc.jumpHeld && onGround && !p.low) { p.setVelocityY(-JUMP); SFX.play('jump'); sc.puff(p.x, p.y); }
    return true;
  },
  anim(sc, want) { if (!sc.player.low && !/_(hurt|attack)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt) {
    const p = sc.player, k = Math.sin(sc.pumpPh * Math.PI);
    sc.cart.setPosition(p.x, p.body.bottom + 2).setFrame(k < -0.4 ? 0 : k > 0.4 ? 2 : 1).setVisible(p.visible).setAlpha(p.alpha);
    // a low beam hit at speed: duck through it, like the mine cart
    const gr = sc.L.grid, cx = Math.floor((p.body.right + 6) / TILE), head = Math.floor((p.body.y + 4) / TILE), feet = Math.floor((p.body.bottom - 10) / TILE);
    if (p.body.blocked.right && gr[head] && isSolid(gr[head][cx]) && !(gr[feet] && isSolid(gr[feet][cx])) && !sc.won) { sc.hurt(-1); sc.setLowBody(true); p.hurtT = 0; p.setVelocityY(0); sc.duckT = 1200; }
    if (!sc.respawning && p.inv <= 0) for (const C of sc.cacti || []) if (Math.abs(p.x - C.x) < 46 && p.body.bottom > C.y - TILE * 1.4) { sc.hurt(-1); sc.carV = 60; break; }
    updateShots(sc, dt); stompCheck(sc, dt);
  },
  respawn(sc) { clearShots(sc); sc.carV = 0; sc.duckT = 0; },
};

// ---------- 68: the lasso (new mechanic) ----------
// ⚔ throws the lasso when something is in reach ahead: an iron hook (pulls the hero up to it), a crate (slides to the hero,
// so he can climb it) or a foe (pulled close and dizzy). With nothing in reach ⚔ is the usual sword.
const WS_LASSO_R = 330, WS_HOOK_R = 520;
EXT_ENTS.wsHook = (sc, x, y, e) => {
  const im = sc.add.image(x, y + 2, 'w14_hook').setOrigin(0.5, 1).setScale(CS).setDepth(4);
  (sc.hooks = sc.hooks || []).push({ x, y: y - 40, im, tx: e.tx! * TILE + TILE / 2, ty: e.ty! * TILE });
};
EXT_ENTS.wsCrate = (sc, x, y) => {
  if (!sc.crateG) {
    sc.crateG = sc.physics.add.group() as LvScene['crateG'];
    sc.physics.add.collider(sc.crateG, sc.solids); sc.physics.add.collider(sc.crateG, sc.crateG);
  }
  const c = sc.crateG.create(x, y - TILE / 2, 'w14_crate').setDisplaySize(TILE, TILE).setDepth(4);
  c.body.pushable = false; c.body.setDragX(900); c.homeX = c.x; c.homeY = c.y; c.pullT = 0;
};
function wsLassoTarget(sc: LvScene) {
  const p = sc.player, f = p.facing || 1, hy = p.y - 60; let best: LassoTgt | null = null, bd = 1e9;
  const look = (t: LassoTgt['t'], x: number, y: number, kind: string, minDx: number) => { const dx = (x - p.x) * f, d = Math.hypot(x - p.x, y - hy); if (dx > minDx && d < (kind === 'hook' ? WS_HOOK_R : WS_LASSO_R) && d < bd) { bd = d; best = { t, x, y, kind }; } };
  for (const H of (sc.hooks || []) as Hook[]) look(H, H.x, H.y, 'hook', -10);
  for (const c of sc.crateG ? sc.crateG.getChildren() : []) look(c, c.x, c.y, 'crate', 60);
  for (const m of sc.mobs.getChildren()) if (m.alive && !m.isBoss && m.body) look(m, m.x, m.body.center.y, 'mob', 90);
  return best;
}
export function wsRopeDraw(sc: LvScene, k: number) {
  const R = sc.rope!, p = sc.player, g = R.g, hx = p.x + (p.facing || 1) * 24, hy = p.y - 76, tx = R.tgt.x, ty = R.tgt.y;
  const ex = hx + (tx - hx) * k, ey = hy + (ty - hy) * k; g.clear();
  g.lineStyle(9, 0x1c1420, 1); g.lineBetween(hx, hy, ex, ey); g.lineStyle(5, 0xe0c080, 1); g.lineBetween(hx, hy, ex, ey);
  g.lineStyle(5, 0xe0c080, 1); g.strokeEllipse(ex, ey, k >= 1 ? 36 : 56, 16);
}
export function wsThrowLasso(sc: LvScene, tgt: LassoTgt) {
  sc.rope = { tgt, t: 0, g: sc.add.graphics().setDepth(12), hold: 0 }; sc.lassoCd = 600;
  SFX.noise(0.12, 0.06, 1500);
}
export function wsRopeUpdate(sc: LvScene, dt: number) {
  const R = sc.rope; if (!R) return; const p = sc.player;
  const T = R.tgt.t as Crate | GameMob;   // read only for crate and mob targets
  if (R.tgt.kind === 'mob' && T.active && T.body) { R.tgt.x = T.x; R.tgt.y = T.body.center.y; } else if (R.tgt.kind === 'crate' && T.active) { R.tgt.x = T.x; R.tgt.y = T.y; }
  if (R.t < 180) {
    R.t += dt; wsRopeDraw(sc, Math.min(1, R.t / 180));
    if (R.t >= 180) {   // caught: act on the target (a hook is a plain object, its active reads undefined)
      const T = R.tgt, d = Math.sign(p.x - T.x) || 1; if ((T.t as Crate | GameMob).active === false) { R.hold = 0; return; } R.hold = 450; SFX.play('check');
      if (T.kind === 'hook') {
        sc.zipping = true; p.body.moves = false; p.setVelocity(0, 0); R.hold = 700;
        const sx = p.x, sy = p.y;
        sc.tweens.addCounter({ from: 0, to: 1, duration: 650, ease: 'Sine.inOut', onUpdate: (tw: Phaser.Tweens.Tween) => { const k = tw.getValue(); p.setPosition(sx + ((T.t as Hook).tx - sx) * k, sy + ((T.t as Hook).ty - sy) * k - Math.sin(k * Math.PI) * 90); },
          onComplete: () => { p.body.moves = true; p.body.reset(p.x, p.y); p.setVelocity(0, 0); sc.zipping = false; } });
      } else if (T.kind === 'crate') { (T.t as Crate).pullT = 900; (T.t as Crate).pullDir = d; }
      else if (T.kind === 'mob') { const m = T.t as GameMob; m.stun = 1500; m.harmless = true; m.setVelocity(d * Math.min(300, Math.max(0, Math.abs(p.x - m.x) - 90) * 2.4), -160); if (m.noCollide) m.setVelocity(d * 200, 120); }
    }
  } else { R.hold -= dt; wsRopeDraw(sc, 1); if (R.hold <= 0) { R.g.destroy(); sc.rope = null; } }
}
export function wsCrates(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const c of sc.crateG ? sc.crateG.getChildren() : []) {
    if (c.pullT > 0) { c.pullT -= dt; c.setVelocityX(Math.abs(c.x - p.x) > 96 ? c.pullDir * 260 : 0); if (Math.abs(c.x - p.x) <= 96) c.pullT = 0; }
    if (c.y > WORLD_H + 60) { c.setPosition(c.homeX, c.homeY); c.setVelocity(0, 0); sc.puff(c.x, c.y); }
  }
}
MODES.wsLasso = {
  create(sc) { if (sc.crateG) sc.physics.add.collider(sc.player, sc.crateG); sc.lassoCd = 0; },
  // the game swings the sword on ⚔ unless move() takes the frame: so the lasso is thrown here, and attack() then says «no swing»
  move(sc, c) { return sc.zipping || (c.attack && !sc.attackHeld && sc.player.attacking <= 0 && MODES.wsLasso.tryLasso!(sc)); },
  tryLasso(sc: LvScene) {
    if (sc.rope || sc.lassoCd > 0) return false;
    const t = wsLassoTarget(sc); if (!t) return false;
    wsThrowLasso(sc, t); return true;
  },
  attack(sc) { return !!sc.rope; },
  update(sc, dt) {
    sc.lassoCd = Math.max(0, (sc.lassoCd || 0) - dt);
    updateShots(sc, dt); wsRopeUpdate(sc, dt); wsCrates(sc, dt);
  },
  respawn(sc) { clearShots(sc); if (sc.rope) { sc.rope.g.destroy(); sc.rope = null; } sc.zipping = false; sc.player.body.moves = true; },
};

// ---------- 69: the train (two tiers) ----------
// The roofs and the wagons below. The scenery rushes by; tunnels come low over the roof, so the hero drops inside
// through a hatch and climbs back up on crates. A gust on the roof pushes him back a little.
export const WS_ROOF = 5;
export function wsTrainUpdate(sc: LvScene, dt: number, time: number) {
  sc.trainOff = (sc.trainOff || 0) + dt * 0.9;
  for (const b of sc.bg) b.tilePositionX += sc.trainOff;
  const p = sc.player;
  if (!sc.won && p.body.blocked.down && p.body.bottom <= WS_ROOF * TILE + 4) p.x -= 30 * dt / 1000;
  if (time - (sc.streakT || 0) > 160) {
    sc.streakT = time; const cam = sc.cameras.main, y = Phaser.Math.Between(40, 300);
    const r = sc.add.rectangle(cam.scrollX + sc.scale.width + 40, y, Phaser.Math.Between(50, 110), 5, 0xfff0d0, 0.5).setDepth(13);
    sc.tweens.add({ targets: r, x: r.x - sc.scale.width - 200, duration: 600, onComplete: () => r.destroy() });
  }
}
MODES.wsTrain = {
  create(sc) {
    for (const [a, e] of sc.L.insides || []) for (let x = a; x <= e; x++) for (let r = WS_ROOF + 1; r < 9; r++) sc.add.image(x * TILE + TILE / 2, r * TILE + TILE / 2, 'w14_wall').setDisplaySize(TILE, TILE).setTint(0x8a6a60);
    MODES.wsLasso.create!(sc);
  },
  move: (sc, c) => (MODES.wsLasso.move as (sc: LvScene, c: LvInput) => boolean)(sc, c),
  attack: sc => MODES.wsLasso.attack!(sc),
  update(sc, dt, time) { wsTrainUpdate(sc, dt, time); (MODES.wsLasso.update as (sc: LvScene, dt: number) => void)(sc, dt); },
  respawn(sc) { MODES.wsLasso.respawn!(sc); },
};

declare module '../../engine/game' {
  interface Game {
    booths: { kind: string | number | undefined; x: number; gate: number; done: boolean; }[];
    cacti: { x: number; y: number; im: Phaser.GameObjects.Image; }[];
    cart: Phaser.GameObjects.Sprite;
    crateG: { getChildren(): Crate[] } & Phaser.Physics.Arcade.Group;
    mg: Mg | null;
    rope: Rope | null;
    trainOff: number;
    carV: number;
    lassoCd: number;
    pumpPh: number;
    streakT: number;
    zipping: boolean;
  }
}
