// World 13 mechanics: jelly trampolines, the ice-cream bridge, caramel walls, all in the candy mode.
import { CS, GRAV, RUN, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { clearShots, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';

MODE_KEYS.push('jellies', 'jellyUp', 'cling', 'wjT', 'wjDir', 'iceCones', 'scoops', 'coneIcon', 'flyScoops', 'ices', 'stickRects', 'cakeFx', 'candles', 'cakeZones');
const JELLY_V = Math.sqrt(2 * GRAV * 6 * TILE);   // 6 rows up: the head stays on screen
const ICE_MS = 8000, SCOOP_VX = 430, SCOOP_VY = -380, SCOOP_G = 1500;

// ---------- jelly trampolines ----------
// a jelly block sits in the row given; landing on it throws the hero up 6 rows
EXT_ENTS.tramp = (sc, x, y, e) => {
  const j = sc.solids.create(x, e.row * TILE + TILE / 2, 'w13_jelly', 0).setDisplaySize(TILE, TILE).refreshBody();
  (sc.jellies = sc.jellies || []).push({ im: j, top: e.row * TILE, t: 0 });
};
function updateJellies(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const j of sc.jellies || []) {
    if (j.t > 0) { j.t -= dt; if (j.t <= 0) j.im.setFrame(0); }
    if (!(p.body.blocked.down || p.body.touching.down) || Math.abs(p.body.bottom - j.top) > 6 || Math.abs(p.x - j.im.x) > TILE / 2 + 16) continue;
    p.setVelocityY(-JELLY_V); sc.jellyUp = true; j.im.setFrame(1); j.t = 160;
    SFX.tone(300, 1200, 0.25, 'sine', 0.06); sc.puff(j.im.x, j.top);
  }
}

// ---------- the ice-cream bridge ----------
EXT_ENTS.icecone = (sc, x, y) => {
  const im = sc.add.sprite(x, y - 6, 'w13_cone', 0).setOrigin(0.5, 300 / 320).setScale(CS).setDepth(6);
  sc.tweens.add({ targets: im, y: im.y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  (sc.iceCones = sc.iceCones || []).push({ im, back: 0 });
};
function coneHud(sc: LvScene) { if (sc.coneIcon) sc.coneIcon.setFrame(sc.scoops || 0); }
function throwScoop(sc: LvScene) {
  const p = sc.player, f = p.facing || 1; sc.scoops--; coneHud(sc); sc.swing();
  const im = sc.add.sprite(p.x + f * 30, p.y - 70, 'w13_scoop', 0).setScale(CS).setDepth(15).setFlipX(f < 0);
  (sc.flyScoops = sc.flyScoops || []).push({ im, vx: f * SCOOP_VX, vy: SCOOP_VY });
}
// the river is W from row G+1 down; the ice is laid on row G, level with the banks
function freezeAt(sc: LvScene, col: number) {
  const g = sc.L.grid, r = sc.L.G || 9;
  for (let c = col - 1; c <= col + 2; c++) {
    if (!g[r + 1] || g[r + 1][c] !== 'W' || g[r][c] !== '.') continue;
    const key = c, old = (sc.ices || []).find((i) => i.c === key);
    if (old) { old.t = ICE_MS; old.im.setFrame(0).setAlpha(1); continue; }
    const im = sc.solids.create(c * TILE + TILE / 2, r * TILE + TILE / 2, 'w13_frozen', 0).setDisplaySize(TILE, TILE).refreshBody().setDepth(4);
    im.setScale(im.scaleX * 0.2, im.scaleY); sc.tweens.add({ targets: im, scaleX: im.scaleY, duration: 180 });
    (sc.ices = sc.ices || []).push({ c, im, t: ICE_MS });
  }
  SFX.tone(1400, 700, 0.3, 'triangle', 0.05); sc.sparkle(col * TILE + TILE / 2, r * TILE);
}
function updateIce(sc: LvScene, dt: number, time: number) {
  const p = sc.player;
  for (const o of sc.iceCones || []) {
    if (o.back > 0) { o.back -= dt; if (o.back <= 0) o.im.setVisible(true); continue; }
    o.im.setFrame(Math.floor(time / 250) % 2);
    if (Math.abs(p.x - o.im.x) < 40 && Math.abs(p.y - 40 - o.im.y) < 70) { sc.scoops = 3; coneHud(sc); o.back = 3000; o.im.setVisible(false); SFX.play('check'); sc.sparkle(o.im.x, o.im.y - 30); }
  }
  for (const s of sc.flyScoops || []) {
    s.vy += SCOOP_G * dt / 1000; s.im.x += s.vx * dt / 1000; s.im.y += s.vy * dt / 1000; s.im.setFrame(Math.floor(time / 80) % 2);
    const c = Math.floor(s.im.x / TILE), r = Math.floor(s.im.y / TILE), g = sc.L.grid, G = sc.L.G || 9;
    const hit = sc.mobs.getChildren().find((m: GameMob) => m.alive && !m.isBoss && m.body && Math.abs(m.x - s.im.x) < m.body.width / 2 + 16 && s.im.y > m.body.y && s.im.y < m.body.bottom);
    if (hit) { sc.damage(hit, 1, Math.sign(s.vx)); s.dead = true; }
    else if (s.im.y >= G * TILE && g[G + 1] && g[G + 1][c] === 'W') { freezeAt(sc, c); s.dead = true; }
    else if ((g[r] && isSolid(g[r][c])) || s.im.y > WORLD_H) { sc.puff(s.im.x, s.im.y); s.dead = true; }
    if (s.dead) s.im.destroy();
  }
  if (sc.flyScoops) sc.flyScoops = sc.flyScoops.filter((s) => !s.dead);
  for (const i of sc.ices || []) {
    i.t -= dt;
    i.im.setFrame(i.t > 3000 ? 0 : i.t > 1500 ? 1 : i.t > 600 ? 2 : 3);
    if (i.t < 600) i.im.setAlpha(Math.floor(time / 90) % 2 ? 0.5 : 1);
    if (i.t <= 0) { sc.solids.remove(i.im, true, true); i.dead = true; SFX.tone(600, 300, 0.15, 'sine', 0.03); }
  }
  if (sc.ices) sc.ices = sc.ices.filter((i) => !i.dead);
}

// ---------- caramel walls ----------
function stickyAt(sc: LvScene, x: number, y: number) {
  const row = sc.L.grid[Math.floor(y / TILE)];
  if (row && row[Math.floor(x / TILE)] === 'H') return true;
  return (sc.stickRects || []).some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}
function caramelSide(sc: LvScene, side: number) {
  const b = sc.player.body, x = side > 0 ? b.right + 3 : b.x - 3;
  return [b.y + 12, b.y + b.height / 2, b.bottom - 12].some(y => stickyAt(sc, x, y));
}

// ---------- the mode of all five levels ----------
MODES.candy = {
  create(sc) {
    sc.scoops = 0; sc.cling = 0; sc.wjT = 0;
    if (sc.iceCones && sc.iceCones.length) sc.coneIcon = sc.add.sprite(40, 150, 'w13_cones', 0).setScrollFactor(0).setScale(0.62).setDepth(60);
  },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0), tap = c.jump && !sc.jumpHeld;
    // with scoops in hand the attack button throws one (the game's own swing then sees the button as held)
    if (c.attack && !sc.attackHeld && sc.scoops > 0 && p.attacking <= 0) { throwScoop(sc); sc.attackHeld = true; }
    if (onGround) { sc.cling = 0; sc.wjT = 0; }
    if (sc.wjT > 0) { sc.wjT -= dt; p.setVelocityX(sc.wjDir * 300); return true; }
    // stick: in the air, pressing into caramel. Stuck, a jump climbs (kids often let go of the stick before they jump),
    // a jump while pressing away leaps off; pressing away alone lets go
    if (!onGround && vx && (vx > 0 ? p.body.blocked.right : p.body.blocked.left) && caramelSide(sc, vx)) sc.cling = vx;
    else if (sc.cling && (onGround || !caramelSide(sc, sc.cling))) {
      // climbed past the top edge: a short hop onto it, so the stick need not be held
      if (!onGround && p.body.velocity.y < 0) { sc.wjDir = sc.cling; sc.wjT = 220; }
      sc.cling = 0;
    }
    if (sc.cling) {
      const s = sc.cling;
      if (tap && vx !== -s) { p.setVelocityY(-560); SFX.play('jump'); }
      else if (tap) { sc.cling = 0; sc.wjDir = -s; sc.wjT = 220; p.facing = -s; p.setFlipX(s > 0); p.setVelocityY(-760); SFX.play('jump'); return true; }
      else if (vx === -s) { sc.cling = 0; return false; }
      p.facing = s; p.setFlipX(s < 0); p.setVelocityX(s * 40);
      if (p.body.velocity.y > 50) p.setVelocityY(50);
      return true;
    }
    // a jelly bounce is not cut short by letting go of jump
    if (sc.jellyUp && p.body.velocity.y < 0) { p.setVelocityX(vx * RUN); if (vx) { p.facing = vx; p.setFlipX(vx < 0); } return true; }
    sc.jellyUp = false;
    return false;
  },
  anim(sc, want) { if (sc.cling && !/_(hurt|attack)$/.test(want)) return sc.ak + '_up'; },
  update(sc, dt, time) {
    updateJellies(sc, dt); updateIce(sc, dt, time); updateShots(sc, dt);
  },
  respawn(sc) { sc.cling = 0; sc.wjT = 0; sc.jellyUp = false; clearShots(sc); for (const s of sc.flyScoops || []) s.im.destroy(); sc.flyScoops = []; },
};

declare module '../../engine/game' {
  interface Game {
    coneIcon: Phaser.GameObjects.Sprite;
    flyScoops: { im: Phaser.GameObjects.Sprite; vx: number; vy: number; dead?: boolean }[];
    iceCones: { im: Phaser.GameObjects.Sprite; back: number; }[];
    ices: { c: number; im: Phaser.Types.Physics.Arcade.ImageWithStaticBody; t: number; dead?: boolean }[];
    jellies: { im: Phaser.Types.Physics.Arcade.ImageWithStaticBody; top: number; t: number }[];
    cling: number;
    jellyUp: boolean;
    scoops: number;
    wjDir: number;
    wjT: number;
  }
}
