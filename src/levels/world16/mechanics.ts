// World 16 mechanics: pushed snowballs, thrown snowballs, the snow puzzles, the ice maze and the belly slide.
import { CS, JUMP, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { stompCheck } from '../shared/combat';
import { updatePlats } from '../world4/mechanics';
import { dropSolid, innerEdges, toySolid } from '../world12/mechanics';
import type { GameHero } from '../../engine/game';

MODE_KEYS.push('arBalls', 'arShots', 'arPlates', 'arGates', 'arSaws', 'arMen', 'arChicks', 'arIcis', 'arAtk', 'slideV', 'airV', 'belly', 'waFx');
const GY16 = 9 * TILE;
export const BALL_BIG = 40;
type ArcBall = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody & { r: number; r0: number; rMax: number; home: [number, number]; pushT: number; pushDir: number; dist: number; used: boolean };
type Gate = { spr: Phaser.GameObjects.Sprite; cells: ReturnType<typeof toySolid>[]; open: boolean };
type Saw = { x: number; c: number; row: number; spr: Phaser.GameObjects.Sprite; cells: ReturnType<typeof toySolid>[] | null };
const cellAt = (sc: LvScene, x: number, y: number) => { const r = sc.L.grid[Math.floor(y / TILE)]; return r ? r[Math.floor(x / TILE)] : undefined; };

// ---------------- snowballs the hero pushes ----------------
// radius in world px; the baked ball has radius 100, so scale = r / 100
EXT_ENTS.aball = (sc, x, y, e) => {
  const b = sc.physics.add.sprite(x, y - 4, 'w16_ball', 0).setOrigin(0.5, 215 / 220).setDepth(7) as ArcBall;
  b.body.setSize(170, 170).setOffset(25, 45); b.body.pushable = false; b.setDragX(0);
  b.r0 = e.r || 14; b.rMax = e.max || 48; b.home = [x, y - 4]; b.pushT = 0; b.dist = 0;
  arcBallSize(b, b.r0); sc.physics.add.collider(b, sc.solids);
  (sc.arBalls = sc.arBalls || []).push(b);
};
function arcBallSize(b: ArcBall, r: number) { b.r = r; b.setScale(r / 100); }
export function arcBallReset(sc: LvScene, b: ArcBall) { b.setPosition(b.home[0], b.home[1]).setVelocity(0, 0).setVisible(true).setActive(true); b.body.enable = true; b.dist = 0; b.used = false; arcBallSize(b, b.r0); sc.puff(b.x, b.y); }
function arcBallsCreate(sc: LvScene) {
  // the pair is always (hero, this ball); the callback type only knows generic bodies
  for (const b of sc.arBalls || []) sc.physics.add.collider(sc.player, b, (p, ball) => {
    if ((p as GameHero).body.touching.right && (p as GameHero).facing > 0) { (ball as ArcBall).pushDir = 1; (ball as ArcBall).pushT = 140; } else if ((p as GameHero).body.touching.left && (p as GameHero).facing < 0) { (ball as ArcBall).pushDir = -1; (ball as ArcBall).pushT = 140; }
  });
}
function arcBallsUpdate(sc: LvScene, dt: number) {
  for (const b of sc.arBalls || []) {
    if (!b.body.enable) continue;
    const on = b.body.blocked.down, under = cellAt(sc, b.x, b.body.bottom + 4);
    b.pushT -= dt;
    if (b.pushT > 0 && on) b.setVelocityX(b.pushDir * 230);
    else if (on && under !== 'I') b.setVelocityX(b.body.velocity.x * 0.8);   // snow holds the ball, ice lets it roll on
    if (b.body.blocked.left || b.body.blocked.right) b.setVelocityX(0);
    const v = Math.abs(b.body.velocity.x);
    if (v > 20 && on && under === '#' && b.r < b.rMax) { b.dist += v * dt / 1000; arcBallSize(b, Math.min(b.rMax, b.r0 + b.dist * 0.035)); }
    b.setFrame(Math.floor(b.x / 14) % 4);
    if (b.y > WORLD_H + 40 || cellAt(sc, b.x, b.y - 4) === 'W') { b.body.enable = false; b.setVisible(false); sc.time.delayedCall(700, () => b.active && arcBallReset(sc, b)); }
  }
}
const bigBallNear = (sc: LvScene, x: number, dx: number) => (sc.arBalls || []).find(b => b.body.enable && b.r >= BALL_BIG && b.body.blocked.down && Math.abs(b.x - x) < dx);

// ---------------- thrown snowballs: every sword swing throws one ----------------
function arcThrow(sc: LvScene) {
  const p = sc.player, f = p.facing || 1, img = sc.add.image(p.x + f * 30, p.y - 70, 'w16_shot').setScale(CS).setDepth(12).setFlipX(f < 0);
  (sc.arShots = sc.arShots || []).push({ img, vx: f * 600 + (sc.belly ? p.body.velocity.x : 0), vy: sc.belly ? -220 : -380, life: 1400 });
  SFX.tone(500, 300, 0.06, 'sine', 0.04);
}
function arcShotsUpdate(sc: LvScene, dt: number) {
  const p = sc.player;
  if (p.attacking > 0 && !sc.arAtk) arcThrow(sc);
  sc.arAtk = p.attacking > 0;
  for (const s of sc.arShots || []) {
    const k = dt / 1000; s.vy += 1400 * k; s.img.x += s.vx * k; s.img.y += s.vy * k; s.life -= dt; s.img.angle += s.vx * k;
    const x = s.img.x, y = s.img.y;
    let hit = isSolid(cellAt(sc, x, y));
    for (const ic of sc.arIcis || []) if (!hit && !ic.down && Math.abs(x - ic.x) < 34 && y > ic.y && y < ic.y + 150) { hit = true; arcIcicleFall(sc, ic); }
    for (const c of sc.arChicks || []) if (!hit && !c.free && Math.abs(x - c.x) < 40 && y > c.y - 90 && y < c.y) { hit = true; arcChickFree(sc, c); }
    for (const m of sc.mobs.getChildren()) {
      if (hit || !m.alive || !m.body || p.hitSet.has(m)) continue;   // the sword already hit it in this swing
      const b = m.body; if (x > b.x && x < b.right && y > b.y && y < b.bottom) { hit = true; sc.damage(m, 1, Math.sign(s.vx) || 1); }
    }
    if (hit || s.life <= 0) { s.life = 0; sc.puff(x, y + 8); s.img.destroy(); }
  }
  sc.arShots = (sc.arShots || []).filter((s) => s.life > 0);
}

// ---------------- 76 puzzles: plate + gate, seesaw, snowman, icicle bridge, chick in ice ----------------
EXT_ENTS.aplate = (sc, x, y, e) => {
  const img = sc.add.image(x, y + TILE / 2, 'w16_plate').setDisplaySize(TILE, TILE).setDepth(3);
  (sc.arPlates = sc.arPlates || []).push({ x, img, id: e.id, on: false });
};
// the gate is 3 rows; the column above it is built into the level (S)
EXT_ENTS.agate = (sc, x, y, e) => {
  const spr = sc.add.sprite(x - TILE / 2, y, 'w16_gate', 0).setOrigin(30 / 170, 325 / 340).setScale(CS * 0.9).setDepth(4);
  const cells: Gate['cells'] = []; for (let r = e.row - 3; r < e.row; r++) cells.push(toySolid(sc, e.x, r, null));
  (sc.arGates = sc.arGates || {})[e.id!] = { spr, cells, open: false };
};
function arcOpenGate(sc: LvScene, id: LvEntSpec['id']) {
  const gt = sc.arGates && sc.arGates[id!]; if (!gt || gt.open) return;
  gt.open = true; gt.cells.forEach(t => dropSolid(sc, t)); [1, 2, 3].forEach((f, i) => sc.time.delayedCall(i * 120, () => gt.spr.active && gt.spr.setFrame(f)));
  SFX.play('check'); sc.cameras.main.shake(200, 0.004);
}
// seesaw 4 tiles wide: a big ball on its left half lifts the right end (2 rows up), the hero climbs it to a high ledge
EXT_ENTS.asaw = (sc, x, y, e) => {
  const spr = sc.add.sprite(x, y, 'w16_seesaw', 0).setOrigin(0.5, 190 / 200).setScale(CS * 1.15).setDepth(3);
  (sc.arSaws = sc.arSaws || []).push({ x, c: e.x, row: e.row, spr, cells: null });
};
function arcSawsUpdate(sc: LvScene) {
  for (const s of sc.arSaws || []) {
    const ball = (sc.arBalls || []).find(b => b.body.enable && b.r >= BALL_BIG && b.x > s.x - TILE * 2.3 && b.x < s.x - TILE * 0.2 && b.body.bottom > (s.row - 1) * TILE);
    if (ball && !s.cells) { s.spr.setFrame(1); s.cells = [toySolid(sc, s.c + 1, s.row - 2, null), toySolid(sc, s.c + 2, s.row - 2, null)]; SFX.tone(300, 700, 0.15, 'sine', 0.05); }
    else if (!ball && s.cells) { s.spr.setFrame(0); s.cells.forEach(t => dropSolid(sc, t)); s.cells = null; }
  }
}
// snowman of two balls: push a third ball into him, he wakes up and holds the gate open
EXT_ENTS.asnowman = (sc, x, y, e) => {
  const spr = sc.add.sprite(x, y, 'w16_snowman', 0).setOrigin(0.5, 350 / 360).setScale(CS * 0.8).setDepth(3);
  (sc.arMen = sc.arMen || []).push({ x, spr, id: e.id, awake: false });
};
function arcMenUpdate(sc: LvScene, time: number) {
  for (const s of sc.arMen || []) {
    if (s.awake) { s.spr.setFrame(Math.floor(time / 500) % 2 ? 2 : 1); continue; }
    const b = (sc.arBalls || []).find(ball => ball.body.enable && Math.abs(ball.x - s.x) < 50 && Math.abs(ball.body.bottom - s.spr.y) < 30);
    if (!b) continue;
    b.body.enable = false; b.setVisible(false); s.awake = true; sc.sparkle(s.x, s.spr.y - 120); SFX.play('gem');
    sc.time.delayedCall(400, () => arcOpenGate(sc, s.id));
  }
}
// icicle over a pit: a snowball knocks it down, it lies across the pit as a bridge
EXT_ENTS.aicicle = (sc, x, y, e) => {
  const iy = e.top! * TILE, spr = sc.add.sprite(x, iy, 'w16_icicle', 0).setOrigin(0.5, 10 / 330).setScale(CS * 0.9).setDepth(4);
  sc.tweens.add({ targets: spr, angle: 2, yoyo: true, repeat: -1, duration: 700 });
  (sc.arIcis = sc.arIcis || []).push({ x, y: iy, spr, pit: e.pit, down: false });
};
function arcIcicleFall(sc: LvScene, ic: LvScene['arIcis'][number]) {
  ic.down = true; sc.tweens.killTweensOf(ic.spr); ic.spr.setFrame(1); SFX.noise(0.12, 0.08, 2400);
  sc.tweens.add({ targets: ic.spr, y: GY16 - 40, angle: 70, duration: 380, ease: 'Quad.in', onComplete: () => {
    ic.spr.destroy(); const [a, z] = ic.pit!;
    sc.add.image(a * TILE - 6, GY16, 'w16_bridge').setOrigin(5 / 320, 10 / 50).setDisplaySize((z - a + 1) * TILE + 12, 30).setDepth(4);
    for (let c = a; c <= z; c++) toySolid(sc, c, 9, null);
    sc.cameras.main.shake(180, 0.005); sc.puff(ic.x, GY16);
  } });
}
// chick frozen in an ice cube: a sword hit or a snowball frees it, it gives gems
EXT_ENTS.achick = (sc, x, y) => {
  const spr = sc.add.sprite(x, y, 'w16_chick', 0).setOrigin(0.5, 230 / 240).setScale(CS * 0.8).setDepth(4);
  (sc.arChicks = sc.arChicks || []).push({ x, y, spr, free: false });
};
function arcChickFree(sc: LvScene, c: LvScene['arChicks'][number]) {
  c.free = true; c.spr.setFrame(1); SFX.noise(0.12, 0.1, 2600);
  sc.time.delayedCall(250, () => { if (!c.spr.active) return; c.spr.setFrame(2); sc.sparkle(c.x, c.y - 60); SFX.play('gem'); sc.tweens.add({ targets: c.spr, y: c.y - 20, yoyo: true, repeat: 2, duration: 160 }); });
  for (let i = 0; i < 4; i++) { const d = sc.dias.create(c.x + (i - 1.5) * 26, c.y - 90 - (i % 2) * 20, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); }
}
function arcPuzzles(sc: LvScene, time: number) {
  const p = sc.player;
  for (const pl of sc.arPlates || []) if (!pl.on && bigBallNear(sc, pl.x, 30)) { pl.on = true; pl.img.setTexture('w16_platep').setDisplaySize(TILE, TILE); arcOpenGate(sc, pl.id); }
  arcSawsUpdate(sc); arcMenUpdate(sc, time);
  if (p.attacking > 0) for (const c of sc.arChicks || []) if (!c.free && Math.abs(p.x + (p.facing || 1) * 40 - c.x) < 60 && Math.abs(p.y - c.y) < 60) arcChickFree(sc, c);
}

// ---------------- 76: snowball puzzles (mode snowball) ----------------
MODES.snowball = {
  create(sc) { innerEdges(sc); arcBallsCreate(sc); if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); },
  update(sc, dt, time) { arcBallsUpdate(sc, dt); arcPuzzles(sc, time); arcShotsUpdate(sc, dt); if (sc.mplats) updatePlats(sc, dt); },
};

// ---------------- 77: ice maze (mode icemaze) ----------------
// on ice the hero cannot stop: he slides until he hits a block; snow stops him. A jump keeps the slide speed
const SLIDE16 = 360;
function arcWallAhead(sc: LvScene, dir: number) {
  const p = sc.player, g = sc.L.grid, cx = Math.floor((dir > 0 ? p.body.right + 4 : p.body.x - 4) / TILE), r0 = Math.floor((p.body.y + 6) / TILE), r1 = Math.floor((p.body.bottom - 6) / TILE);
  for (let r = r0; r <= r1; r++) if (g[r] && isSolid(g[r][cx])) return true;
  return false;
}
MODES.icemaze = {
  create(sc) { innerEdges(sc); sc.slideV = 0; sc.airV = 0; },
  move(sc, inp, dt, time, onGround) {
    const p = sc.player, under = cellAt(sc, p.x, p.body.bottom + 4), dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (onGround && under !== 'I') { sc.slideV = 0; sc.airV = 0; return false; }
    if (!onGround) {
      if (!sc.airV) return false;
      p.setVelocityX(sc.airV); if (!inp.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
      if (arcWallAhead(sc, Math.sign(sc.airV))) sc.airV = 0;
      return true;
    }
    // stepping onto ice from snow or landing from a jump keeps going the same way
    const carry = sc.airV || (Math.abs(p.body.velocity.x) > 40 ? p.body.velocity.x : 0);
    if (!sc.slideV && carry) sc.slideV = Math.sign(carry) * SLIDE16;
    sc.airV = 0;
    if (!sc.slideV && dir && !arcWallAhead(sc, dir)) { sc.slideV = dir * SLIDE16; SFX.tone(700, 500, 0.06, 'sine', 0.03); }
    if (sc.slideV && arcWallAhead(sc, Math.sign(sc.slideV))) { sc.slideV = 0; sc.puff(p.x, p.body.bottom); SFX.noise(0.08, 0.06, 1200); }
    p.setVelocityX(sc.slideV); if (sc.slideV) { p.facing = Math.sign(sc.slideV); p.setFlipX(p.facing < 0); }
    if (inp.jump && !sc.jumpHeld) { p.setVelocityY(-JUMP); sc.airV = sc.slideV; sc.slideV = 0; SFX.play('jump'); sc.puff(p.x, p.y); }
    return true;
  },
  anim(sc, want, onGround) { if (onGround && sc.slideV && /_run$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt) { arcShotsUpdate(sc, dt); },
  respawn(sc) { sc.slideV = 0; sc.airV = 0; },
};

// ---------------- 79: belly slide (mode belly) ----------------
// the hero rides on his belly by himself; jump over gaps and seals; under a low ice ceiling a jump is too short, so knock
// the icicle down in advance: it falls across the pit as a bridge
MODES.belly = {
  create(sc) {
    innerEdges(sc); sc.belly = sc.add.sprite(0, 0, sc.ak + '_idle', 0).setOrigin(0.5, 335 / 350).setScale(CS).setDepth(10).setAngle(90);
    sc.rideV = 290; sc.rideWait = 1200; sc.setLowBody(true);
  },
  move(sc, c, dt, time, onGround) {
    const p = sc.player;
    if (sc.rideWait > 0) { sc.rideWait -= dt; p.setVelocityX(0); return true; }
    if (!p.low) sc.setLowBody(true);
    p.setVelocityX(sc.won ? 0 : sc.rideV); p.facing = 1; p.setFlipX(false);
    if (c.jump && !sc.jumpHeld && onGround) { p.setVelocityY(-JUMP * 0.92); SFX.play('jump'); }
    if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
    return true;
  },
  anim(sc) { return sc.ak + '_idle'; },
  update(sc, dt) {
    const p = sc.player; arcShotsUpdate(sc, dt); stompCheck(sc, dt);
    const f = p.anims.currentFrame; sc.belly.setTexture(p.texture.key, f ? f.textureFrame : 0).setPosition(p.x - 52, p.body.bottom - 26).setAlpha(p.alpha).setAngle(90 + Math.max(-20, Math.min(20, p.body.velocity.y / 40)));
    p.setAlpha(0);
    // a real crash only when a block is in front (tile seams on flat ground also report «blocked»)
    if (p.body.blocked.right && !sc.won && sc.rideWait <= 0) { if (arcWallAhead(sc, 1)) { sc.hurt(-1); p.setVelocity(40, -600); } else { p.y -= 2; p.setVelocityX(sc.rideV); } }
  },
  respawn(sc) { sc.rideWait = 900; sc.setLowBody(true); },
};

declare module '../../engine/game' {
  interface Game {
    arBalls: ArcBall[];
    arChicks: { x: number; y: number; spr: Phaser.GameObjects.Sprite; free: boolean; }[];
    arGates: { [id: string]: Gate };
    arIcis: { x: number; y: number; spr: Phaser.GameObjects.Sprite; pit: number[] | undefined; down: boolean; }[];
    arMen: { x: number; spr: Phaser.GameObjects.Sprite; id: string | number | undefined; awake: boolean; }[];
    arPlates: { x: number; img: Phaser.GameObjects.Image; id: string | number | undefined; on: boolean; }[];
    arSaws: Saw[];
    arShots: { img: Phaser.GameObjects.Image; vx: number; vy: number; life: number; }[];
    belly: Phaser.GameObjects.Sprite;
    airV: number;
    arAtk: boolean;
    slideV: number;
  }
}
