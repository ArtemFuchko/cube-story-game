// World 7 mechanics: lianas over the swamp, the raft, temple traps, rising lava with falling rocks.
import { GRAV, ROWS, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { clearShots, updateShots } from '../shared/combat';
import { updateDarts, updateLevers } from '../world4/mechanics';

MODE_KEYS.push('vines', 'held', 'grabCd', 'lavaY', 'lavaImg', 'lavaEdge', 'zones', 'rockfalls', 'leaves', 'crocs', 'raftLand', 'raftX', 'raftY', 'raftShore');

// the grid row of the first solid block at or below row r in column c (for shadows and landing spots)
const floorRow = (sc: LvScene, c: number, r = 0) => { for (let y = Math.max(0, r); y < ROWS; y++) if (isSolid((sc.L.grid[y] || [])[c])) return y; return ROWS; };

// touch the flower ring at the end of a liana to grab it; swing with ◀ ▶, jump to let go. The swamp sends you back.
const SWING = { pump: 2.6, damp: 0.25, max: 1.25, boost: 1.2, lift: 260 };
EXT_ENTS.liana = (sc, x, y, e) => {
  const len = (e.len || 5) * TILE, ay = e.row * TILE, img = sc.add.image(x, ay, 'w7_vine').setOrigin(0.5, 0).setDepth(9);
  const k = len / 375; img.setScale(k);
  const ring = sc.add.circle(x, ay + len, 22, 0xfff07a, 0.3).setDepth(8); sc.tweens.add({ targets: ring, scale: 1.5, alpha: 0.05, yoyo: true, repeat: -1, duration: 600 });
  (sc.vines = sc.vines || []).push({ x, y: ay, len, img, ring, ang: 0, angV: 0 });
};
const ringPos = (v: LvScene['vines'][number]) => [v.x - Math.sin(v.ang) * v.len, v.y + Math.cos(v.ang) * v.len];
function grabVine(sc: LvScene, v: LvScene['vines'][number]) {
  const p = sc.player; sc.held = v; p.body.setAllowGravity(false);
  v.angV = Phaser.Math.Clamp(-p.body.velocity.x / v.len, -2.2, 2.2); SFX.tone(400, 700, 0.08, 'triangle', 0.05);
}
function letGo(sc: LvScene, jump: boolean) {
  const v = sc.held, p = sc.player; if (!v) return; sc.held = null; p.body.setAllowGravity(true); sc.grabCd = { v, t: 450 };
  if (jump) { const vx = -Math.cos(v.ang) * v.angV * v.len * SWING.boost, vy = -Math.sin(v.ang) * v.angV * v.len - SWING.lift; p.setVelocity(vx, vy); SFX.play('jump'); }
}
MODES.swing7 = {
  create(sc) { sc.held = null; sc.grabCd = null; },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, v = sc.held, s = dt / 1000;
    if (sc.grabCd) { sc.grabCd.t -= dt; if (sc.grabCd.t <= 0) sc.grabCd = null; }
    if (!v) {
      if (onGround || sc.respawning) return false;
      // the ring is caught anywhere from the head to the feet, so a jump through it never misses
      for (const w of sc.vines || []) { if (sc.grabCd && sc.grabCd.v === w) continue; const [rx, ry] = ringPos(w); if (Math.abs(p.x - rx) < 56 && ry > p.y - 170 && ry < p.y + 10) { grabVine(sc, w); return true; } }
      return false;
    }
    const inp = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    v.angV += (-(GRAV / v.len) * Math.sin(v.ang) - inp * SWING.pump - v.angV * SWING.damp) * s;
    v.ang = Phaser.Math.Clamp(v.ang + v.angV * s, -SWING.max, SWING.max); if (Math.abs(v.ang) >= SWING.max) v.angV *= 0.5;
    const [rx, ry] = ringPos(v); p.setVelocity(0, 0); p.setPosition(rx, ry + 100);
    const vx = -Math.cos(v.ang) * v.angV; if (Math.abs(vx) > 0.2) { p.facing = vx > 0 ? 1 : -1; p.setFlipX(vx < 0); }
    if (c.jump && !sc.jumpHeld) letGo(sc, true);
    sc.jumpHeld = c.jump;
    return true;
  },
  anim(sc) { if (sc.held) return sc.ak + '_up'; },
  update(sc, dt, time) {
    for (const v of sc.vines || []) { if (v !== sc.held) { v.ang *= 0.98; v.ang += Math.sin(time / 700 + v.x) * 0.002; } v.img.setRotation(v.ang); const [rx, ry] = ringPos(v); v.ring.setPosition(rx, ry); }
    updateShots(sc, dt);
  },
  respawn(sc) { letGo(sc, false); clearShots(sc); sc.grabCd = null; for (const v of sc.vines || []) { v.ang = 0; v.angV = 0; } },
};

EXT_ENTS.rlog = (sc, x, y) => {
  const im = sc.add.image(x, y + 6, 'w7_log').setOrigin(0.5, 0.75).setScale(0.62).setDepth(9);
  sc.tweens.add({ targets: im, y: im.y - 4, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });
  (sc.obstacles = sc.obstacles || []).push({ x, top: y - 46, w: 34, hit: false });
};
EXT_ENTS.croc = (sc, x, y) => {
  const im = sc.add.sprite(x, y + 8, 'w7_croc', 0).setOrigin(0.5, 290 / 340).setScale(0.62).setFlipX(true).setDepth(9);
  (sc.obstacles = sc.obstacles || []).push({ x: x - 40, top: y - 56, w: 70, hit: false }); (sc.crocs = sc.crocs || []).push(im);
};
// the ride mode plus crocodiles that open their jaws as the raft comes close
// on the far bank (plank tiles under the hero) the raft stays at the shore and the hero runs on
MODES.raft7 = { ...MODES.ride,
  anim(sc, want, onGround) { return sc.raftLand ? want : MODES.ride.anim!(sc, want, onGround); },
  update(sc, dt, time) {
    MODES.ride.update!(sc, dt, time);
    const p = sc.player, row = sc.L.grid[Math.floor((p.body.bottom + 4) / TILE)];
    sc.raftLand = !!row && row[Math.floor(p.x / TILE)] === 'H' && p.x > 20 * TILE;
    if (sc.raftLand && sc.raftX != null) {
      if (!sc.raftShore) { sc.raftShore = true; sc.raftX = Math.min(sc.raftX, Math.floor(p.x / TILE) * TILE - sc.vehicle.displayWidth / 2 + 8); }
      sc.vehicle.setPosition(sc.raftX, sc.raftY);
    } else if (!sc.raftLand) { sc.raftShore = false; sc.raftX = sc.vehicle.x; sc.raftY = sc.vehicle.y; }
    for (const im of sc.crocs || []) { const d = im.x - sc.player.x; im.setFrame(d > -40 && d < 260 ? 1 : 0); }
  } };

MODES.temple7 = { update(sc, dt) { updateShots(sc, dt); updateDarts(sc, dt); updateLevers(sc); } , respawn(sc) { clearShots(sc); } };

const LAVA = { rest: 10.6 * TILE, rise: 9, rise2: 12, drain: 140 };
EXT_ENTS.lzone = (sc, x, y, e) => { (sc.zones = sc.zones || []).push({ x0: x, x1: ((e.to as number) + 0.5) * TILE, fast: !!e.fast }); };
EXT_ENTS.rockfall = (sc, x) => { (sc.rockfalls = sc.rockfalls || []).push({ x, t: 0, warn: null }); };
function dropRock(sc: LvScene, r: LvScene['rockfalls'][number]) {
  const c = Math.floor(r.x / TILE), gy = floorRow(sc, c, 2) * TILE;
  r.warn = sc.add.rectangle(r.x, gy - 6, 70, 12, 0xff3a2a, 0.8).setStrokeStyle(3, 0x1c1420).setDepth(7);
  sc.tweens.add({ targets: r.warn, alpha: 0.2, yoyo: true, repeat: 3, duration: 110 });
  sc.time.delayedCall(900, () => {
    if (r.warn) { r.warn.destroy(); r.warn = null; } if (!sc.scene.isActive() || sc.won) return;
    const rock = sc.add.image(r.x, -40, 'w7_rock').setScale(0.7).setDepth(14);
    sc.tweens.add({ targets: rock, y: gy - 22, angle: 160, duration: 480, ease: 'Quad.in', onComplete: () => {
      const p = sc.player; if (Math.abs(p.x - r.x) < 46 && Math.abs(p.body.bottom - gy) < 70) sc.hurt(p.x < r.x ? -1 : 1);
      sc.cameras.main.shake(120, 0.006); SFX.play('fall'); sc.puff(r.x, gy);
      sc.tweens.add({ targets: rock, alpha: 0, duration: 300, delay: 200, onComplete: () => rock.destroy() });
    } });
  });
}
MODES.volcano7 = {
  create(sc) {
    sc.lavaY = LAVA.rest; sc.lavaImg = sc.add.tileSprite(0, sc.lavaY, sc.L.W * TILE, WORLD_H, 'w7_lava', 0).setOrigin(0).setDepth(12).setTileScale(0.5);
    sc.lavaEdge = sc.add.rectangle(0, sc.lavaY, sc.L.W * TILE, 8, 0xffd23f).setOrigin(0, 0.5).setDepth(12);
  },
  update(sc, dt, time) {
    const p = sc.player, s = dt / 1000, z = (sc.zones || []).find((q) => p.x > q.x0 && p.x < q.x1);
    if (z && !sc.respawning) sc.lavaY -= (z.fast ? LAVA.rise2 : LAVA.rise) * s; else sc.lavaY = Math.min(LAVA.rest, sc.lavaY + LAVA.drain * s);
    sc.lavaImg.y = sc.lavaY + Math.sin(time / 300) * 3; sc.lavaImg.tilePositionX = time / 40; sc.lavaEdge.y = sc.lavaImg.y;
    if (p.body.bottom > sc.lavaY + 14 && !sc.respawning) sc.fallOut(true);
    for (const r of sc.rockfalls || []) { r.t -= dt; if (r.t <= 0 && Math.abs(p.x - r.x) < 240 && !r.warn) { r.t = 2600; dropRock(sc, r); } }
    updateShots(sc, dt);
  },
  respawn(sc) { sc.lavaY = LAVA.rest; clearShots(sc); },
};

declare module '../../engine/game' {
  interface Game {
    crocs: Phaser.GameObjects.Sprite[];
    grabCd: { v: Game['vines'][number]; t: number } | null;
    held: Game['vines'][number] | null;
    lavaEdge: Phaser.GameObjects.Rectangle;
    lavaImg: Phaser.GameObjects.TileSprite;
    raftX: number;
    raftY: number;
    rockfalls: { x: number; t: number; warn: Phaser.GameObjects.Rectangle | null; }[];
    vines: { x: number; y: number; len: number; img: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Arc; ang: number; angV: number; }[];
    zones: { x0: number; x1: number; fast: boolean; }[];
    lavaY: number;
    raftLand: boolean;
    raftShore: boolean;
  }
}
