// World 14 «Дикий Захід» (levels 66-70). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, makeTreasure) and adds: mini-games in the town (a duel, shooting bottles, lassoing a sliding post)
// that open the road, a handcar pumped along a broken track, a lasso that pulls crates, foes and the hero
// himself (to iron hooks), the two tiers of a train (roofs and wagons, tunnels push you inside),
// and the boss Black Hat on the steam engine, pulled down from the cab with the lasso.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/westlevel.js → assets/w14_*).
import { CS, JUMP, MOBS, ROWS, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvInput, LvLevel, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, stompCheck, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/mechanics';
import type { LevelBuilder } from '../shared/builder';

WORLDS.push({ name: tr('Дикий Захід') });
const W14 = ['w14_town', 'w14_dunes', 'w14_canyon', 'w14_rail', 'w14_sandtop', 'w14_sandrock', 'w14_plank', 'w14_woodtop', 'w14_wood', 'w14_crate', 'w14_barrel', 'w14_cactus',
  'w14_cantop', 'w14_canrock', 'w14_roof', 'w14_wall', 'w14_floor', 'w14_coupler', 'w14_ladder', 'w14_chassis', 'w14_tunnel', 'w14_hook',
  'w14_bandit', 'w14_bandf', 'w14_cact', 'w14_snake', 'w14_vulture', 'w14_bell', 'w14_bottle', 'w14_chick', 'w14_tap', 'w14_post', 'w14_gun', 'w14_cork',
  'w14_handcar', 'w14_railtop', 'w14_boss', 'w14_loco', 'w14_keg', 'w14_coal'];
MODE_KEYS.push('booths', 'mg', 'cart', 'carV', 'pumpPh', 'cacti', 'hooks', 'crateG', 'rope', 'trainOff', 'kegs', 'bhFx', 'lassoCd', 'zipping');
const WS_TOWN = { '#': ['w14_sandtop', 'w14_sandrock'], '=': 'w14_plank', S: 'w14_barrel', D: 'w14_woodtop', H: 'w14_wood', C: 'w14_sandrock', G: 'w14_crate' };
const WS_CANYON = { '#': ['w14_cantop', 'w14_canrock'], '=': 'w14_plank', S: 'w14_crate', D: 'w14_cantop', H: 'w14_canrock', C: 'w14_canrock' };
const WS_RAILS = { ...WS_TOWN, '#': ['w14_railtop', 'w14_sandrock'], C: 'w14_wood' };
const WS_TRAIN = { '#': ['w14_floor', 'w14_chassis'], '=': 'w14_coupler', S: 'w14_crate', D: 'w14_roof', H: 'w14_wall', C: 'w14_tunnel' };
const WS_LOOK = { tint: [0xffffff], haze: [0xe8a070, 0.05], lip: [0xffe6a8, 0.9] };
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

// a cork from a pop-gun: the foes' shot (hurts) and the hero's in the mini-games (only flies)
const wsCorkShot = (sc: LvScene, m: GameMob, dir: number, dy: number) => shoot(sc, m.x + dir * 64, m.y + dy, dir * 340, 0, { key: 'w14_cork', scale: CS, hit: 20 });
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

// ---------- mobs ----------
// bandit: walks near home; when he sees the hero on his level he stops and shoots corks
MOBS.wsBandit = { tex: 'w14_bandit', body: [125, 90, 50, 212], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.shotT = 900 + Math.random() * 700; m.shotF = 0; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.alive = false; m.destroy(); return; }
    if (m.stun > 0) { m.stun -= dt; m.setFrame(5); if (m.stun <= 0) m.harmless = false; return; }
    const p = sc.player, dx = p.x - m.x, see = Math.abs(dx) < 460 && Math.abs(p.body.bottom - m.body.bottom) < 70;
    m.shotT -= dt; m.shotF -= dt;
    if (see) {
      m.dir = Math.sign(dx) || m.dir; m.setVelocityX(0);
      if (m.shotT <= 0) { m.shotT = 1400; m.shotF = 260; wsCorkShot(sc, m, m.dir, -68); }
      m.setFrame(m.shotF > 0 ? 4 : 0);
    } else {
      if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
      if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
      m.setVelocityX(m.dir * 60); m.setFrame(Math.floor(sc.time.now / 140) % 4);
    }
    m.setFlipX(m.dir < 0);
  } };
// cactus: hops after the hero and throws three needles in an arc
MOBS.wsCactus = { tex: 'w14_cact', body: [140, 70, 60, 203], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = Math.random() * 800; m.shotT = 1500; m.shotF = 0; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.alive = false; m.destroy(); return; }
    if (m.stun > 0) { m.stun -= dt; if (m.stun <= 0) m.harmless = false; return; }
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 380 && Math.abs(p.y - m.y) < 140, ground = m.body.blocked.down;
    m.hopT -= dt; m.shotT -= dt; m.shotF -= dt;
    if (near) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    if (ground) { m.setVelocityX(0); if (m.hopT <= 0) { m.hopT = near ? 800 : 1300; m.setVelocity(m.dir * (near ? 110 : 60), -260); } }
    if (near && m.shotT <= 0) {
      m.shotT = 2600; m.shotF = 320; SFX.tone(800, 1400, 0.1, 'square', 0.04);
      for (const k of [-1, 0, 1]) shoot(sc, m.x + m.dir * 30, m.y - 90, m.dir * (220 + k * 70), -330 + Math.abs(k) * 60, { r: 7, col: 0xc8f07a, g: 700, life: 2500 });
    }
    m.setFlipX(m.dir < 0); m.setFrame(m.shotF > 0 ? 2 : ground ? 0 : 1);
  } };
// rattlesnake: sits still and rattles; strikes forward when the hero comes close
MOBS.wsSnake = { tex: 'w14_snake', body: [110, 130, 150, 73], hp: 1, speed: 0, rate: 5,
  init(sc, m) { m.anims.stop(); m.cd = 0; m.strikeT = 0; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.alive = false; m.destroy(); return; }
    if (m.stun > 0) { m.stun -= dt; if (m.stun <= 0) m.harmless = false; return; }
    const p = sc.player, dx = p.x - m.x; m.cd -= dt; m.strikeT -= dt;
    if (m.body.blocked.down) m.setVelocityX(0);
    if (Math.abs(dx) < 320) m.dir = Math.sign(dx) || m.dir;
    if (m.cd <= 0 && Math.abs(dx) < 190 && Math.abs(p.body.bottom - m.body.bottom) < 60) { m.cd = 1500; m.strikeT = 380; SFX.noise(0.15, 0.05, 4000); }
    if (m.strikeT > 0 && Math.abs(p.x - (m.x + m.dir * 120)) < 50 && Math.abs(p.body.bottom - m.body.bottom) < 70) sc.hurt(m.dir);
    if (Math.abs(dx) < 400 && sc.time.now - (m.rattle || 0) > 700) { m.rattle = sc.time.now; SFX.noise(0.05, 0.015, 6000); }
    m.setFlipX(m.dir < 0); m.setFrame(m.strikeT > 0 ? 2 : Math.floor(sc.time.now / 90) % 2);
  } };
// vulture: glides around its home; dives at the spot where the hero was, then climbs back
MOBS.wsVulture = { tex: 'w14_vulture', body: [140, 100, 140, 110], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'glide'; m.t = 1500; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.stun > 0) { m.stun -= dt; m.setVelocity(0, 0); if (m.stun <= 0) m.harmless = false; return; }
    if (m.st === 'glide') {
      m.setVelocity((m.homeX + Math.sin(t * 0.7 + m.ph) * 170 - m.x) * 1.4, (m.homeY + Math.sin(t * 2 + m.ph) * 22 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.7 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 200) % 2);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 330) { m.st = 'dive'; m.t = 900; const tx = p.x, ty = p.y - 50, d = Math.hypot(tx - m.x, ty - m.y) || 1; m.setVelocity((tx - m.x) / d * 420, (ty - m.y) / d * 420); m.setFlipX(tx < m.x); SFX.tone(1100, 600, 0.15, 'sine', 0.04); }
    } else { m.setFrame(2); if (m.t <= 0) { m.st = 'glide'; m.t = 2600; } }
  } };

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
function wsRopeDraw(sc: LvScene, k: number) {
  const R = sc.rope!, p = sc.player, g = R.g, hx = p.x + (p.facing || 1) * 24, hy = p.y - 76, tx = R.tgt.x, ty = R.tgt.y;
  const ex = hx + (tx - hx) * k, ey = hy + (ty - hy) * k; g.clear();
  g.lineStyle(9, 0x1c1420, 1); g.lineBetween(hx, hy, ex, ey); g.lineStyle(5, 0xe0c080, 1); g.lineBetween(hx, hy, ex, ey);
  g.lineStyle(5, 0xe0c080, 1); g.strokeEllipse(ex, ey, k >= 1 ? 36 : 56, 16);
}
function wsThrowLasso(sc: LvScene, tgt: LassoTgt) {
  sc.rope = { tgt, t: 0, g: sc.add.graphics().setDepth(12), hold: 0 }; sc.lassoCd = 600;
  SFX.noise(0.12, 0.06, 1500);
}
function wsRopeUpdate(sc: LvScene, dt: number) {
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
function wsCrates(sc: LvScene, dt: number) {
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
const WS_ROOF = 5;
function wsTrainUpdate(sc: LvScene, dt: number, time: number) {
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

// ---------- level layouts ----------
function buildLevel66() {
  const b = mk(184), G = b.G;
  const house = (a: number, e: number, top: number) => { b.ground(a, e, 'H', top); b.plat(a, e, top, 'D'); };
  const booth = (x: number, kind: string) => { b.ent('wsBooth', x, G, { kind, gate: 9 }); b.col(x + 9, 1, G - 1, 'G'); };
  b.ground(0, 183); b.ent('start', 3); b.gems(6, 9, 7); b.ent('wsBandit', 15);
  house(19, 22, 6); b.gems(19, 22, 5); b.ent('check', 26);
  booth(30, 'duel');
  b.ent('wsSnake', 45); b.plat(49, 52, 6, '='); b.gems(49, 52, 5); b.ent('wsVulture', 55, 3); b.ent('wsCactus', 60); b.ent('chest', 62); b.ent('check', 66);
  booth(70, 'bottles');
  b.ent('wsBandit', 92); house(95, 98, 6); b.ent('wsBandit', 97, 6); b.ent('wsSnake', 102); b.gems(85, 88, 7); b.ent('wsVulture', 105, 3); b.ent('check', 108);
  booth(112, 'lasso');
  b.ent('wsCactus', 128); b.ent('wsBandit', 134); b.plat(138, 141, 6, '='); b.ent('chest', 140, 6); b.ent('wsSnake', 146); b.ent('check', 150);
  house(154, 158, 7); b.gems(154, 158, 6); b.ent('wsBandit', 163); b.ent('wsVulture', 166, 3); b.ent('wsCactus', 170); b.gems(172, 175, 7); b.ent('end', 178);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Курне містечко') };
}
function buildLevel67() {
  const b = mk(240), run = (a: number, e: number) => b.ground(a, e);
  // gaps grow 3, 4, 6, 7, 7 tiles: from 6 on only a pumped-up car clears them. A full-speed jump is ~11 tiles long,
  // so each cactus stands 12+ tiles before the next gap or beam; beams sit one row over a ducked hero
  run(0, 34); b.ent('start', 3); b.gems(8, 13, 7); b.ent('wsCact', 14); b.gems(35, 37, 6);
  run(38, 76); b.ent('check', 40); b.ceil(54, 57, 6); b.gems(54, 57, 8); b.ent('wsCact', 64); b.gems(77, 80, 6);
  run(81, 112); b.ent('check', 83); b.plat(88, 91, 5, '='); b.gems(88, 91, 4); b.ent('wsVulture', 92, 4); b.ent('wsCact', 99); b.gems(113, 118, 5);
  run(119, 152); b.ent('check', 121); b.ceil(132, 136, 6); b.gems(132, 136, 8); b.gems(153, 159, 4);
  run(160, 194); b.ent('check', 162); b.ent('wsVulture', 168, 4); b.plat(172, 175, 5, '='); b.ent('chest', 173, 5); b.ent('wsCact', 182); b.gems(195, 201, 4);
  run(202, 239); b.ent('check', 204); b.ceil(214, 218, 6); b.gems(214, 218, 8); b.ent('wsCact', 226); b.gems(229, 232, 7); b.ent('end', 236);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Дрезина') };
}
function buildLevel68() {
  const b = mk(214);
  b.ground(0, 26); b.ent('start', 3); b.gems(6, 9, 7); b.ent('wsBandit', 14); b.ent('wsCrate', 20); b.gems(18, 22, 5);
  // a cliff 5 rows high: the hook on its edge pulls the hero up
  b.ground(27, 52, '#', 4); b.ent('wsHook', 27, 4, { tx: 29, ty: 4 }); b.ent('wsSnake', 36, 4); b.gems(33, 37, 2); b.ent('check', 40, 4); b.ent('wsBandit', 47, 4);
  b.ground(53, 76); b.ent('wsCactus', 60); b.ent('check', 66);
  // a wall 5 rows high with a crate on top: pull it down, climb it
  b.ground(77, 96, '#', 4); b.ent('wsCrate', 78, 4); b.ent('wsCrate', 80, 4); b.gems(84, 88, 3); b.ent('wsVulture', 90, 1);
  // a wide chasm: the hook on a post on the far side
  b.ground(103, 115, '#', 2); b.ent('wsHook', 103, 2, { tx: 105, ty: 2 }); b.gems(98, 102, 3); b.ent('check', 108, 2); b.ground(116, 132); b.gems(110, 114, 1);
  b.ent('wsBandit', 120); b.ent('wsBandit', 126); b.plat(124, 127, 6, '='); b.ent('chest', 125, 6); b.ent('wsSnake', 130);
  b.ground(133, 160, '#', 6); b.ent('wsCrate', 140, 6); b.ent('wsCactus', 146, 6); b.ent('check', 150, 6); b.gems(152, 158, 5);
  b.ground(161, 213); b.ent('wsVulture', 166, 3); b.ent('wsBandit', 172); b.ground(176, 190, '#', 4); b.ent('wsHook', 176, 4, { tx: 178, ty: 4 });
  b.ent('wsSnake', 184, 4); b.gems(180, 188, 3); b.ent('check', 194); b.ent('wsCactus', 198); b.gems(200, 204, 7); b.ent('end', 208);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ласо в каньйоні') };
}
// a wsWagon: roof row 5, floor row 9; the open space between is the inside. hatches: roof holes (absolute cols)
function wsWagon(b: LevelBuilder, a: number, e: number, hatches: number[] = []) {
  b.plat(a, e, WS_ROOF, 'D'); b.ground(a, e, '#');
  // a one-row step in the hatch: from the floor alone a jump barely clears the roof
  for (const h of hatches) { b.set(h, WS_ROOF, '.'); b.set(h + 1, WS_ROOF, '.'); b.col(h + 1, 8, 8, 'S'); }
  (b.insides = b.insides || []).push([a, e]);
}
const wsCoupler = (b: LevelBuilder, a: number) => b.plat(a, a + 1, 9, '=');
function buildLevel69() {
  const b = mk(236);
  wsWagon(b, 0, 22, [17]); b.ent('start', 3, WS_ROOF); b.gems(6, 10, 3); b.ent('wsBandit', 12, WS_ROOF); b.ent('wsCrate', 8);
  wsCoupler(b, 23); wsWagon(b, 25, 46, [27, 42]); b.ceil(30, 38, 2, 'C'); b.ent('wsBandit', 34); b.gems(31, 37, 7); b.ent('check', 44, WS_ROOF);
  wsCoupler(b, 47); wsWagon(b, 49, 72, [60]); b.ent('wsVulture', 54, 1); b.ent('wsBandit', 57, WS_ROOF); b.gems(50, 54, 3); b.ent('wsBandit', 66); b.ent('chest', 70);
  wsCoupler(b, 73); wsWagon(b, 75, 98, [76, 93]); b.ceil(80, 90, 2, 'C'); b.ent('wsCactus', 84); b.ent('wsBandit', 89); b.gems(81, 87, 7); b.ent('check', 96, WS_ROOF);
  wsCoupler(b, 99); wsWagon(b, 101, 124, [112]); b.ent('wsVulture', 106, 1); b.ent('wsBandit', 110, WS_ROOF); b.ent('wsSnake', 118, WS_ROOF); b.gems(102, 108, 3);
  wsCoupler(b, 125); wsWagon(b, 127, 150, [128, 146]); b.ceil(132, 143, 2, 'C'); b.ent('wsBandit', 135); b.ent('wsBandit', 140); b.gems(133, 142, 7); b.ent('check', 149, WS_ROOF);
  wsCoupler(b, 151); wsWagon(b, 153, 176, [165]); b.ent('wsVulture', 158, 1); b.ent('wsVulture', 170, 1); b.ent('wsBandit', 162, WS_ROOF); b.plat(166, 168, 3, '='); b.ent('chest', 167, 3); b.ent('wsCactus', 172);
  wsCoupler(b, 177); wsWagon(b, 179, 206, [180, 200]); b.ceil(184, 197, 2, 'C'); b.ent('wsBandit', 188); b.ent('wsSnake', 194); b.gems(185, 196, 7); b.ent('check', 205, WS_ROOF);
  wsCoupler(b, 207); wsWagon(b, 209, 235); b.ent('wsBandit', 214, WS_ROOF); b.gems(216, 222, 3); b.ent('end', 228, WS_ROOF);
  return { W: b.W, grid: b.grid, ents: b.ents, insides: b.insides, name: tr('Дахами потяга') };
}

// ---------- 70: Black Hat on the steam engine (boss) ----------
// He stands on the cab roof (swords bounce off) and throws barrels that roll along the roof; when angry he throws coal too.
// Lasso him (⚔ from the roof): he falls onto the roof, dizzy, and takes hits; then he jumps back to the cab.
const WS_CAB = 122, WS_LOCO_S = CS * 1.2;
function buildLevel70() {
  const b = mk(140);
  wsWagon(b, 0, 22, [18]); b.ent('start', 3, WS_ROOF); b.gems(6, 10, 3); b.ent('wsBandit', 13, WS_ROOF); b.ent('wsCrate', 9);
  wsCoupler(b, 23); wsWagon(b, 25, 48, [26, 44]); b.ceil(30, 40, 2, 'C'); b.ent('wsBandit', 33); b.ent('wsCactus', 38); b.gems(31, 39, 7); b.ent('check', 47, WS_ROOF);
  wsCoupler(b, 49); wsWagon(b, 51, 74, [62]); b.ent('wsVulture', 56, 1); b.ent('wsBandit', 60, WS_ROOF); b.ent('chest', 70); b.gems(52, 56, 3); b.ent('check', 72, WS_ROOF);
  wsCoupler(b, 75); wsWagon(b, 77, 96); b.ent('wsBandit', 84, WS_ROOF); b.ent('wsSnake', 90, WS_ROOF); b.ent('check', 95, WS_ROOF);
  // the last wsWagon is the arena: a solid wsWagon with its roof; the cab of the engine is a solid block one row higher
  b.ground(98, WS_CAB - 1, 'H', WS_ROOF + 1); b.plat(98, WS_CAB - 1, WS_ROOF, 'D');
  for (let x = WS_CAB; x < WS_CAB + 5; x++) for (let r = WS_ROOF - 1; r < ROWS; r++) b.set(x, r, 'R');
  b.ent('wsBoss', WS_CAB + 2, WS_ROOF - 1);
  return { W: b.W, grid: b.grid, ents: b.ents, insides: b.insides, name: tr('Бандит на паровозі'), arena: { x0: WS_CAB - 14, x1: WS_CAB + 5, trigger: WS_CAB - 12 } };
}
const WS_BH_F = { stand: 0, throw: 1, dizzy: 2 };
EXT_ENTS.wsBoss = (sc, x, y) => {
  // cab of the engine: its left edge is WS_CAB; the sprite origin is the middle of the rails
  const lx = WS_CAB * TILE + 420 * WS_LOCO_S;
  sc.loco = sc.add.sprite(lx, (WS_ROOF - 1) * TILE + 292 * WS_LOCO_S, 'w14_loco', 0).setOrigin(0.5, 680 / 710).setScale(WS_LOCO_S).setDepth(1);
  const k = sc.mobs.create(x, y - 2, 'w14_boss', 0).setScale(CS * 0.85).setDepth(8);
  k.setOrigin(210 / 450, 430 / 460); k.body.setSize(100, 200).setOffset(160, 230); k.anims.stop(); k.setFlipX(true);
  bossBase(sc, k, { kind: 'blackhat', name: tr('ЧОРНИЙ КАПЕЛЮХ'), intro: tr('Чорний Капелюх!'), hp: 12, noPillars: true, anim: null });
  k.perchX = x; k.perchY = y - 2;
  k.bossUpdate = (dt: number, time: number) => wsBhUpdate(sc, k, dt, time);
  k.bossKill = () => { wsBhClear(sc); bossDown(sc, k, tr('Чорного Капелюха переможено!')); sc.time.delayedCall(1800, () => { if (!sc.won) sc.endX = sc.player.x; }); };
  k.bossReset = () => { wsBhClear(sc); clearShots(sc); sc.tweens.killTweensOf(k); k.state = 'sleep'; k.ph2 = false; k.harmless = false; k.body.setAllowGravity(true); k.setPosition(k.perchX, k.perchY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); k.setAngle(0); };
};
function wsBhClear(sc: LvScene) { for (const o of sc.kegs || []) o.im.destroy(); sc.kegs = []; for (const o of sc.bhFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.bhFx = []; }
// a barrel: flies out of his hand in an arc, lands on the roof and rolls toward the end of the wsWagon
function wsKeg(sc: LvScene, k: GameMob) {
  const im = sc.add.image(k.x - 30, k.y - 200, 'w14_keg').setScale(CS * 0.9).setDepth(9);
  (sc.kegs = sc.kegs || []).push({ im, vx: -(k.ph2 ? 330 : 260), vy: -300, roll: false });
}
function wsKegs(sc: LvScene, dt: number) {
  const p = sc.player, s = dt / 1000, top = WS_ROOF * TILE - 24, x0 = sc.L.arena!.x0 * TILE;
  for (const K of sc.kegs || []) {
    K.vy += 1400 * s; K.im.x += K.vx * s; K.im.y += K.vy * s; K.im.angle += K.vx * s * 2;
    if (K.im.y >= top) { K.im.y = top; K.vy = K.roll ? 0 : -160; if (!K.roll) SFX.noise(0.1, 0.06, 500); K.roll = true; }
    if (Math.abs(p.x - K.im.x) < 36 && p.body.bottom > K.im.y - 26 && p.body.y < K.im.y + 24) sc.hurt(K.vx > 0 ? 1 : -1);
    if (K.im.x < x0 - 40) { sc.puff(K.im.x, top + 24); K.im.destroy(); K.dead = true; }
  }
  sc.kegs = (sc.kegs || []).filter(K => !K.dead);
}
function wsBhUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  k.t -= dt;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'perch'; k.t = 1200; }
  if (k.state === 'perch') {
    k.graceUntil = time + 60; k.harmless = false; k.setVelocityX(0); k.setFlipX(true);
    if (k.t <= 0) { k.state = 'throw'; k.t = 320; k.setFrame(WS_BH_F.throw); }
    else k.setFrame(WS_BH_F.stand);
  } else if (k.state === 'throw') {
    k.graceUntil = time + 60;
    if (k.t <= 0) {
      wsKeg(sc, k); SFX.tone(400, 200, 0.12, 'square', 0.05);
      if (k.ph2) for (const vx of [-260, -380]) shoot(sc, k.x - 30, k.y - 200, vx, -420, { key: 'w14_coal', scale: CS * 0.8, g: 900, life: 3000, hit: 22 });
      k.state = 'perch'; k.t = k.ph2 ? 1500 : 1900;
    }
  } else if (k.state === 'dizzy') {
    k.setFrame(WS_BH_F.dizzy); k.setVelocityX(0);
    if (k.t <= 0) {   // jumps back to the cab
      k.state = 'back'; k.harmless = true; k.body.setAllowGravity(false); k.setVelocity(0, 0); k.setFrame(WS_BH_F.stand);
      sc.tweens.add({ targets: k, x: k.perchX, duration: 650, ease: 'Sine.inOut' });
      sc.tweens.add({ targets: k, y: k.perchY - 120, duration: 325, yoyo: true, ease: 'Quad.out', onComplete: () => { if (!k.alive) return; k.y = k.perchY; k.body.reset(k.x, k.y); k.body.setAllowGravity(true); k.harmless = false; k.state = 'perch'; k.t = 1400; } });
    }
  }
  wsKegs(sc, dt); updateShots(sc, dt);
}
// the lasso pulls him off the cab: he lands on the roof in front of it, dizzy
function wsBhYank(sc: LvScene, k: GameMob) {
  k.state = 'yank'; k.harmless = true; k.graceUntil = 0; k.body.setAllowGravity(false); k.setVelocity(0, 0); sc.tweens.killTweensOf(k);
  const tx = Math.min((WS_CAB - 1) * TILE, Math.max(sc.player.x + 90, k.x - 200)), ty = WS_ROOF * TILE - 2;
  sc.tweens.add({ targets: k, x: tx, duration: 420, ease: 'Quad.in' });
  sc.tweens.add({ targets: k, y: ty - 80, duration: 200, ease: 'Quad.out', yoyo: false, onComplete: () => sc.tweens.add({ targets: k, y: ty, duration: 220, ease: 'Quad.in', onComplete: () => {
    if (!k.alive) return; k.body.reset(k.x, k.y); k.body.setAllowGravity(true); sc.cameras.main.shake(200, 0.008); SFX.noise(0.2, 0.12, 400); sc.puff(k.x, ty);
    k.state = 'dizzy'; k.t = k.ph2 ? 2600 : 3200; k.harmless = true;
  } }) });
}
MODES.wsBossTrain = {
  create(sc) { MODES.wsTrain.create!(sc); },
  attack(sc) { return !!sc.rope; },
  move(sc, c) {
    const k = sc.king, p = sc.player;
    if (c.attack && !sc.attackHeld && p.attacking <= 0 && !sc.rope && sc.lassoCd <= 0 && k && k.alive && sc.bossOn && (k.state === 'perch' || k.state === 'throw') && Math.abs(k.x - p.x) < 900 && p.facing > 0) {
      wsThrowLasso(sc, { t: null, x: k.x, y: k.y - 120, kind: 'boss' }); sc.rope!.boss = k; return true;
    }
    return (MODES.wsLasso.move as (sc: LvScene, c: LvInput) => boolean)(sc, c);
  },
  update(sc, dt, time) {
    wsTrainUpdate(sc, dt, time); sc.lassoCd = Math.max(0, (sc.lassoCd || 0) - dt);
    const R = sc.rope, k = sc.king!;
    if (R && R.boss) { R.tgt.x = k.x; R.tgt.y = k.y - 120; if (R.t < 180) { R.t += dt; wsRopeDraw(sc, Math.min(1, R.t / 180)); if (R.t >= 180) { R.hold = 300; SFX.play('check'); if (k.alive && (k.state === 'perch' || k.state === 'throw')) wsBhYank(sc, k); } } else { R.hold -= dt; wsRopeDraw(sc, 1); if (R.hold <= 0) { R.g.destroy(); sc.rope = null; sc.lassoCd = 1200; } } }
    else wsRopeUpdate(sc, dt);
    wsCrates(sc, dt);
    if (!sc.bossOn) updateShots(sc, dt);
    if (sc.loco) sc.loco.setFrame(Math.floor(time / 140) % 2);
  },
  respawn(sc) { clearShots(sc); if (sc.rope) { sc.rope.g.destroy(); sc.rope = null; } wsBhClear(sc); },
};

// ================= registry: world 14 =================
const wsLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [130, 180, 240], lazy: W14, tiles: WS_TOWN, bg: [['w14_town', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: WS_LOOK, ...o });
defLevel(66, wsLevel({ name: tr('Курне містечко'), build: buildLevel66, mode: 'wsTown', music: 'music_level1', winText: tr('Містечко пройдено!') }));
defLevel(67, wsLevel({ name: tr('Дрезина'), build: buildLevel67, mode: 'wsCart', tiles: WS_RAILS, bg: [['w14_dunes', 0, 0.3]], medal: [40, 55, 80], music: 'music_level2', winText: tr('Доїхали!') }));
defLevel(68, wsLevel({ name: tr('Ласо в каньйоні'), build: buildLevel68, mode: 'wsLasso', tiles: WS_CANYON, bg: [['w14_canyon', 0, 0.3]], music: 'music_level3', winText: tr('Каньйон пройдено!') }));
defLevel(69, wsLevel({ name: tr('Дахами потяга'), build: buildLevel69, mode: 'wsTrain', tiles: WS_TRAIN, bg: [['w14_rail', 0, 0.3]], music: 'music_level4', winText: tr('Потяг наш!') }));
defLevel(70, wsLevel({ name: tr('Бандит на паровозі'), build: buildLevel70, mode: 'wsBossTrain', tiles: WS_TRAIN, bg: [['w14_rail', 0, 0.3]], medal: [140, 190, 260], music: 'music_level5', goal: 'portal', winText: tr('Дикий Захід врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    bhFx: Phaser.GameObjects.GameObject[];
    booths: { kind: string | number | undefined; x: number; gate: number; done: boolean; }[];
    cacti: { x: number; y: number; im: Phaser.GameObjects.Image; }[];
    cart: Phaser.GameObjects.Sprite;
    crateG: { getChildren(): Crate[] } & Phaser.Physics.Arcade.Group;
    kegs: { im: Phaser.GameObjects.Image; vx: number; vy: number; roll: boolean; dead?: boolean }[];
    loco: Phaser.GameObjects.Sprite;
    mg: Mg | null;
    rope: Rope | null;
    trainOff: number;
    carV: number;
    lassoCd: number;
    pumpPh: number;
    streakT: number;
    zipping: boolean;
  }
  interface GameMob {
    rattle: number;
    shotF: number;
    shotT: number;
  }
}
