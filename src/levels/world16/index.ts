// World 16 «Арктика» (levels 76-80). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, bossBase, bossDown, stompCheck, mplat)
// and levels/world12 (toySolid, dropSolid, innerEdges, pit, wallUp) and adds: snowballs the hero pushes (they grow on snow,
// not on ice; a big one is a step, presses a plate, tips a seesaw, finishes a snowman), every sword swing also throws a
// small snowball (it knocks icicles down into bridges and breaks a chick out of its ice cube), an ice maze where the
// hero cannot stop on ice, drifting floes, a belly slide and the boss Walrus Giant.
// No word hints: only icons and animation. Art is baked in the studio (2d-video engine/arcticlevel.js → assets/w16_*).
import { CS, JUMP, MOBS, ROWS, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvLevel, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, stompCheck } from '../shared/combat';
import { updatePlats } from '../world4/mechanics';
import { dropSolid, innerEdges, toySolid } from '../world12/mechanics';
import { pit, wallUp } from '../world12/levels';
import type { LevelBuilder } from '../shared/builder';
import type { GameHero, GameMob } from '../../engine/game';

WORLDS.push({ name: tr('Арктика') });
const W16 = ['w16_bg', 'w16_lair', 'w16_snowtop', 'w16_snow', 'w16_icetop', 'w16_ice', 'w16_bergtop', 'w16_berg', 'w16_shelf', 'w16_plate', 'w16_platep',
  'w16_ball', 'w16_shot', 'w16_gate', 'w16_icicle', 'w16_bridge', 'w16_seesaw', 'w16_snowman', 'w16_chick', 'w16_floe', 'w16_seal', 'w16_fox', 'w16_owl',
  'w16_walrus', 'w16_spike'];
MODE_KEYS.push('arBalls', 'arShots', 'arPlates', 'arGates', 'arSaws', 'arMen', 'arChicks', 'arIcis', 'arAtk', 'slideV', 'airV', 'belly', 'waFx');
const ARC = { '#': ['w16_snowtop', 'w16_snow'], I: 'w16_icetop', H: 'w16_ice', S: 'w16_berg', C: 'w16_bergtop', '=': 'w16_shelf', D: 'w16_snow', G: 'w16_bergtop' };
const ARC_LOOK = { tint: [0xffffff], haze: [0x24345a, 0.1], lip: [0xffffff, 0.9] };
const GY16 = 9 * TILE;
const BALL_BIG = 40;
type ArcBall = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody & { r: number; r0: number; rMax: number; home: [number, number]; pushT: number; pushDir: number; dist: number; used: boolean };
type Gate = { spr: Phaser.GameObjects.Sprite; cells: ReturnType<typeof toySolid>[]; open: boolean };
type Saw = { x: number; c: number; row: number; spr: Phaser.GameObjects.Sprite; cells: ReturnType<typeof toySolid>[] | null };
type WaFx = Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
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
function arcBallReset(sc: LvScene, b: ArcBall) { b.setPosition(b.home[0], b.home[1]).setVelocity(0, 0).setVisible(true).setActive(true); b.body.enable = true; b.dist = 0; b.used = false; arcBallSize(b, b.r0); sc.puff(b.x, b.y); }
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

// ---------------- foes ----------------
// seal in ski goggles: lies still, then shoots across the ice on its belly at the hero
MOBS.aseal = { tex: 'w16_seal', body: [60, 150, 220, 80], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.st = 'idle'; m.t = 800; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.t -= dt;
    if (m.st === 'idle') {
      m.setVelocityX(0); m.setFrame(Math.floor(sc.time.now / 400) % 2); m.setFlipX(dx < 0);
      if (m.t <= 0 && Math.abs(dx) < 520 && Math.abs(p.y - m.y) < 100) { m.st = 'slide'; m.t = 1700; m.dir = Math.sign(dx) || -1; SFX.tone(300, 600, 0.2, 'sawtooth', 0.03); }
    } else {
      m.setVelocityX(m.dir * 330); m.setFlipX(m.dir < 0); m.setFrame(2 + Math.floor(sc.time.now / 120) % 2);
      if (m.t <= 0 || m.body.blocked.left || m.body.blocked.right) { m.st = 'idle'; m.t = 1300; sc.puff(m.x, m.y); }
    }
  } };
// arctic fox thief: sneaks low to the hero, then pounces and runs off
MOBS.afox = { tex: 'w16_fox', body: [90, 110, 190, 110], hp: 2, speed: 0, rate: 10,
  init(sc, m) { m.anims.stop(); m.st = 'sneak'; m.t = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.t -= dt;
    if (m.st === 'sneak') {
      const near = Math.abs(dx) < 420 && Math.abs(p.y - m.y) < 120; m.dir = near ? Math.sign(dx) || m.dir : m.x < m.homeX - 120 ? 1 : m.x > m.homeX + 120 ? -1 : m.dir;
      m.setVelocityX(m.dir * (near ? 70 : 45)); m.setFlipX(m.dir < 0); m.setFrame(4 + Math.floor(sc.time.now / 260) % 2);
      if (near && Math.abs(dx) < 170 && m.body.blocked.down && m.t <= 0) { m.st = 'pounce'; m.t = 500; m.setVelocity(m.dir * 320, -380); SFX.tone(600, 900, 0.1, 'square', 0.04); }
    } else if (m.st === 'pounce') {
      m.setFrame(1); if (m.t <= 0 && m.body.blocked.down) { m.st = 'run'; m.t = 700; m.dir = -m.dir; }
    } else {
      m.setVelocityX(m.dir * 260); m.setFlipX(m.dir < 0); m.setFrame(Math.floor(sc.time.now / 80) % 4);
      if (m.t <= 0 || m.body.blocked.left || m.body.blocked.right) { m.st = 'sneak'; m.t = 900; }
    }
  } };
// snowy owl: circles high, then dives at the hero and climbs back
MOBS.aowl = { tex: 'w16_owl', body: [140, 150, 110, 100], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.body.setAllowGravity(false); m.noCollide = true; m.homeY = m.y - 4; m.st = 'fly'; m.t = 1500; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now; m.t -= dt;
    if (m.st === 'fly') {
      const nx = m.homeX + Math.sin(t / 1000 + m.ph) * 120; m.setFlipX(nx < m.x); m.x = nx; m.y = m.homeY + Math.sin(t / 300 + m.ph) * 20; m.setVelocity(0, 0);
      m.setFrame(Math.floor(t / 120) % 3);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 60) {
        m.st = 'dive'; m.setFrame(3); m.setFlipX(p.x < m.x); SFX.play('swing');
        sc.tweens.add({ targets: m, x: p.x, y: p.y - 40, duration: Math.max(150, Math.hypot(p.x - m.x, p.y - 40 - m.y) / 0.38), ease: 'Quad.in', onComplete: () => {
          if (!m.active || !m.alive) return;
          sc.tweens.add({ targets: m, y: m.homeY, duration: 800, ease: 'Sine.out', onComplete: () => { if (m.active) { m.homeX = m.x; m.st = 'fly'; m.t = 2800; } } });
        } });
      }
    }
  },
  onHit(sc: LvScene, m: GameMob) { sc.tweens.killTweensOf(m); m.st = 'fly'; m.t = 1500; m.homeY = Math.min(m.homeY, m.y); } };

// ---------------- 76: snowball puzzles (mode snowball) ----------------
MODES.snowball = {
  create(sc) { innerEdges(sc); arcBallsCreate(sc); if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); },
  update(sc, dt, time) { arcBallsUpdate(sc, dt); arcPuzzles(sc, time); arcShotsUpdate(sc, dt); if (sc.mplats) updatePlats(sc, dt); },
};
function buildLevel76() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 8, 7);
  // 1. roll the ball on snow until it is big, use it as a step up a 5-row ledge
  b.ent('aball', 10); for (let c = 30; c <= 36; c++) b.col(c, G - 5, G - 1, 'S'); b.plat(30, 36, G - 5, 'C'); b.gems(31, 35, G - 6);
  b.ent('aseal', 40);
  // 2. ice: the ball keeps its size; a plate opens the gate (bring the big ball)
  b.ent('check', 43); b.ent('aball', 45, G, { r: 26 });
  for (let c = 50; c <= 58; c++) { b.set(c, G, 'I'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'H'); }
  b.ent('aplate', 64, G, { id: 1 }); b.col(68, 0, G - 4, 'S'); b.ent('agate', 68, G, { id: 1 }); b.gems(70, 73, 7);
  b.ent('afox', 77); b.ent('check', 81);
  // 3. icicle bridge: a wide pit under an ice ceiling, knock the icicle down with a snowball
  pit(b, 87, 90); for (let c = 84; c <= 93; c++) b.col(c, 3, 5, 'S'); b.ent('aicicle', 88.5, G, { top: 6, pit: [87, 90] }); b.gems(87, 90, 6);
  b.ent('aowl', 98, 4); b.ent('check', 104);
  // 4. seesaw: a big ball on its left end lifts the right end, climb it to the high ledge with a chest
  b.ent('aball', 106, G, { r: 26 }); b.ent('asaw', 118, G); b.plat(122, 127, 4, 'C'); b.ent('chest', 125, 4); b.gems(122, 124, 3);
  b.ent('aseal', 132); b.ent('check', 136);
  // 5. snowman: push a ball into the two-ball snowman, he wakes up and holds the gate
  b.ent('aball', 139, G, { max: 30 }); b.ent('asnowman', 146, G, { id: 2 }); b.col(150, 0, G - 4, 'S'); b.ent('agate', 150, G, { id: 2 });
  b.ent('achick', 155); b.ent('afox', 162); b.ent('check', 166);
  // 6. last climb: a big ball to the ledge, the chick in ice on top
  b.ent('aball', 169, G, { r: 26 }); for (let c = 182; c <= 187; c++) b.col(c, G - 5, G - 1, 'S'); b.plat(182, 187, G - 5, 'C'); b.ent('achick', 185, G - 5);
  b.ent('aowl', 176, 3); b.gems(189, 192, 7);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сніжна куля') };
}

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
// a strip of ice floor
const iceFloor = (b: LevelBuilder, a: number, z: number) => { for (let c = a; c <= z; c++) { b.set(c, b.G, 'I'); for (let r = b.G + 1; r < ROWS; r++) b.set(c, r, 'H'); } };
const icePlat = (b: LevelBuilder, a: number, z: number, row: number) => { for (let c = a; c <= z; c++) b.set(c, row, 'I'); };
function buildLevel77() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(5, 7, 7);
  // 1. a long ice run into a block: the hero stops only at the block, then hops over it
  iceFloor(b, 9, 26); b.col(27, G - 1, G - 1, 'S'); b.gems(12, 24, 8); iceFloor(b, 28, 40); wallUp(b, 41, 2);
  // 2. upper ice tier with one snow tile: stop on the snow to get the chest
  b.ent('check', 44); iceFloor(b, 45, 70); icePlat(b, 52, 64, 5); b.set(59, 5, '#'); b.ent('chest', 59, 5); b.gems(53, 57, 4);
  b.set(70, G - 1, 'S'); b.ent('aseal', 64);
  // 3. water in the middle of the ice: jump while sliding
  iceFloor(b, 71, 98); for (let c = 78; c <= 81; c++) { b.set(c, G, '.'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'W'); } b.gems(78, 81, 6);
  for (let c = 89; c <= 92; c++) { b.set(c, G, '.'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'W'); } b.gems(89, 92, 6); wallUp(b, 99, 2);
  // 4. a pocket: slide in, stop at the block, jump up to the ledge from there
  b.ent('check', 102); iceFloor(b, 103, 124); b.set(116, G - 1, 'S'); icePlat(b, 113, 118, 5); b.gems(113, 118, 4); wallUp(b, 125, 3);
  b.ent('aowl', 120, 3);
  // 5. zig-zag of blocks on ice, snow islands to rest
  b.ent('check', 128); iceFloor(b, 129, 170); for (const c of [138, 150, 162]) b.set(c, G - 1, 'S'); for (const c of [143, 144, 155, 156]) b.set(c, G, '#');
  icePlat(b, 145, 154, 5); b.gems(146, 153, 4); b.ent('aseal', 148); b.ent('afox', 166);
  b.ent('check', 174); iceFloor(b, 175, 188); b.set(189, G - 1, 'S'); b.gems(178, 186, 8);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижаний лабіринт') };
}

// ---------------- 78: iceberg climb (mode snowball, two tiers) ----------------
// lower way: drifting floes over the sea; upper way: a berg staircase, a ball to roll over the top to a high step
function buildLevel78() {
  const b = mk(200), G = b.G;
  const sea = (a: number, z: number) => { for (let c = a; c <= z; c++) { b.set(c, G, '.'); for (let r = G + 1; r < ROWS; r++) b.set(c, r, 'W'); } };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 8, 7); b.ent('aseal', 14);
  sea(20, 31); b.ent('mplat', 23, 8, { w: 3, dx: 6, spd: 70 }); b.gems(22, 29, 6);
  b.ent('check', 35); b.ent('afox', 40);
  // the berg: a snow top at row 4 over a low corridor (rows 6-8). Upper way: roll the ball on the snow onto the plate,
  // the gate opens to a chest. Lower way: floes at the waterline under the berg (no room to jump there)
  b.plat(45, 47, 6, 'C'); for (let c = 50; c <= 100; c++) { b.set(c, 4, '#'); b.set(c, 5, 'S'); }
  b.ent('aball', 53, 4, { r: 20 }); b.ent('aplate', 86, 4, { id: 1 }); b.col(92, 0, 0, 'S'); b.ent('agate', 92, 4, { id: 1 });
  b.gems(55, 62, 3); b.ent('chest', 96, 4); b.ent('aowl', 70, 1);
  sea(64, 77); b.ent('mplat', 69, 9, { w: 3, dx: 9, spd: 70 }); b.gems(66, 75, 8); b.ent('afox', 85);
  b.ent('check', 104); b.ent('aseal', 110);
  sea(116, 135); b.ent('mplat', 119, 8, { w: 3, dx: 5, spd: 60 }); b.ent('mplat', 129, 7, { w: 3, dx: 6, spd: 80 }); b.gems(118, 133, 5);
  b.ent('check', 139); b.plat(143, 147, 5, 'C'); b.gems(143, 147, 4); b.ent('afox', 152);
  sea(158, 177); b.ent('mplat', 161, 8, { w: 3, dx: 4, spd: 70 }); b.ent('mplat', 170, 7, { w: 3, dx: 4, spd: 90 }); b.ent('aowl', 167, 2); b.gems(160, 175, 6);
  b.ent('check', 181); b.gems(184, 188, 7);
  b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Айсберг угору') };
}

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
function buildLevel79() {
  const b = mk(230), G = b.G;
  // pit under a low ice slab (rows 4..6): a jump hits the ceiling, the icicle bridge is the way
  const tunnel = (a: number, z: number) => { for (let c = a - 3; c <= z + 3; c++) b.col(c, 4, 6, 'S'); pit(b, a, z); b.ent('aicicle', (a + z) / 2, G, { top: 7, pit: [a, z] }); };
  b.ground(0, 229); b.ent('start', 3); b.gems(10, 14, 8);
  pit(b, 22, 24); b.gems(21, 25, 6); b.ent('aseal', 34, G, {}); b.gems(38, 42, 8);
  tunnel(52, 55); b.gems(49, 58, 8); b.ent('check', 62);
  b.ent('aowl', 72, 3); pit(b, 78, 80); b.gems(77, 81, 6); b.ent('aseal', 92);
  tunnel(104, 107); b.gems(100, 110, 8); b.ent('check', 114);
  b.set(122, G - 1, 'S'); b.gems(121, 123, 6); pit(b, 132, 134); b.ent('aowl', 140, 3); b.ent('aseal', 150);
  tunnel(160, 163); b.ent('check', 170); b.set(178, G - 1, 'S'); b.set(179, G - 1, 'S'); b.gems(177, 180, 6);
  pit(b, 188, 190); b.ent('aseal', 198); b.gems(204, 210, 8);
  b.ent('end', 222);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пузом з гірки') };
}

// ---------------- 80: boss Walrus Giant (mode snowball) ----------------
// he sits at the far end of an ice field. He slams his tusks: a wave of ice spikes runs along the floor (jump it). Then
// icicles fall where shadows grow. After that he is dizzy: hit him with the sword or snowballs, or roll a big snowball
// from the snow patch into him (3 hits at once)
function buildLevel80() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('aseal', 20); b.ent('afox', 30); b.plat(34, 37, 5, 'C'); b.gems(34, 37, 4); b.ent('check', 42);
  b.ent('aowl', 52, 3); b.ent('aseal', 62); b.ent('afox', 72); b.ent('check', 82); b.ent('aowl', 92, 3); b.ent('check', 104);
  iceFloor(b, 118, 139); b.ent('aball', 112, G, { r: 26 });
  b.ent('awalrus', 135, G);
  b.ent('end', 145);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Морж-Велетень'), arena: { x0: 108, x1: 140, trigger: 114 } };
}
const WA_F = { idle: 0, idle2: 1, slam: 2, dizzy: 3, dive: 4 };
EXT_ENTS.awalrus = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w16_walrus', 0).setScale(CS).setDepth(6).setOrigin(0.5, 430 / 450);
  k.body.setAllowGravity(false); k.body.setSize(320, 210).setOffset(90, 220); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'awalrus', name: tr('МОРЖ-ВЕЛЕТЕНЬ'), intro: tr('Морж-Велетень!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => walrusUpdate(sc, k, dt, time);
  k.bossKill = () => { walrusClear(sc); bossDown(sc, k, tr('Моржа переможено!')); };
  k.bossReset = () => { walrusClear(sc); k.state = 'sleep'; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setFrame(0); };
};
const waFx = <T extends WaFx>(sc: LvScene, o: T) => { (sc.waFx = sc.waFx || []).push(o); return o; };
function walrusClear(sc: LvScene) { for (const o of sc.waFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.waFx = []; }
function walrusUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const fast = k.hp <= 4 ? 0.75 : 1; k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1400; k.cyc = 0; }
  if (k.state === 'idle') {
    k.setFrame(Math.floor(time / 500) % 2 ? WA_F.idle2 : WA_F.idle);
    if (k.t <= 0) { k.state = 'slam'; k.t = 1300 * fast; k.setFrame(WA_F.slam); k.cyc++; sc.time.delayedCall(350, () => k.active && k.alive && walrusWave(sc, k)); }
  } else if (k.state === 'slam') {
    if (k.t <= 0) {
      if (k.cyc % 2 === 0) { k.state = 'rain'; k.t = 2200; k.setFrame(WA_F.idle); walrusRain(sc, k); }
      else { k.state = 'idle'; k.t = 700 * fast; }
    }
  } else if (k.state === 'rain') {
    if (k.t <= 0) { k.state = 'dizzy'; k.t = 3600; k.setFrame(WA_F.dizzy); SFX.play('check'); }
  } else if (k.state === 'dizzy') {
    if (k.t <= 0) { k.state = 'idle'; k.t = 900 * fast; }
  }
  if (k.state !== 'dizzy') k.graceUntil = time + 60;
  // a big snowball rolled into him while he is dizzy: three hits; at other times it bounces back
  for (const ball of sc.arBalls || []) {
    if (!ball.body.enable || ball.x < k.x - 170 || ball.x > k.x || Math.abs(ball.body.bottom - k.y) > 30) continue;
    if (k.state === 'dizzy' && ball.r >= BALL_BIG) { ball.body.enable = false; ball.setVisible(false); sc.damage(k, 3, 1); sc.cameras.main.shake(250, 0.01); sc.time.delayedCall(900, () => ball.active && arcBallReset(sc, ball)); }
    else { ball.setVelocityX(-260); ball.pushT = 0; }
  }
}
// tusk slam: ice spikes pop up one after another along the floor toward the hero
function walrusWave(sc: LvScene, k: GameMob) {
  SFX.noise(0.3, 0.12, 400); sc.cameras.main.shake(300, 0.008);
  const A = sc.L.arena!, x0 = k.x - 150;
  for (let i = 0; x0 - i * TILE > A.x0 * TILE; i++) {
    const x = x0 - i * TILE;
    sc.time.delayedCall(i * 70, () => {
      if (!k.alive || !sc.bossOn) return;
      const gy = sc.groundBelow(x, 0), sp = waFx(sc, sc.add.image(x, gy + 4, 'w16_spike').setOrigin(0.5, 0.95).setScale(CS, 0.1).setDepth(7));
      sc.tweens.add({ targets: sp, scaleY: CS, duration: 90, yoyo: true, hold: 160, onComplete: () => sp.destroy() });
      const p = sc.player; if (Math.abs(p.x - x) < 30 && p.body.bottom > gy - 30) sc.hurt(-1);
    });
  }
}
// icicles fall from above: the first over the hero, the rest at random spots; a shadow grows first
function walrusRain(sc: LvScene, k: GameMob) {
  const A = sc.L.arena!, n = k.hp <= 4 ? 4 : 3, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 80, (A.x1 - 8) * TILE));
  xs.forEach((x, i) => {
    const gy = sc.groundBelow(x, 0), sh = waFx(sc, sc.add.rectangle(x, gy - 6, 36, 12, 0x1a2a4a, 0.45).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.2, alpha: 0.85, duration: 950, delay: i * 220 });
    sc.time.delayedCall(950 + i * 220, () => {
      if (!sh.active) return;
      const ic = waFx(sc, sc.add.image(x, -80, 'w16_icicle', 1).setOrigin(0.5, 0.1).setScale(CS * 0.7).setAngle(-10).setDepth(13));
      sc.tweens.add({ targets: ic, y: gy - 150, duration: 360, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.15, 0.08, 2600); sc.puff(x, gy); sh.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 46 && p.body.bottom > gy - 130 && p.body.bottom < gy + 10) sc.hurt(p.x < x ? -1 : 1);
        sc.tweens.add({ targets: ic, alpha: 0, duration: 260, onComplete: () => ic.destroy() });
      } });
    });
  });
}

// ================= registry: world 16 =================
const arcGoal = (sc: LvScene, x: number, y: number) => sc.add.sprite(x, y + 2, 'w16_chick', 2).setOrigin(0.5, 230 / 240).setScale(CS * 0.9).setDepth(3);
const arcLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [120, 170, 230], lazy: W16, tiles: ARC, bg: [['w16_bg', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: arcGoal, look: ARC_LOOK, ckTile: 'w16_bergtop', platTex: 'w16_icetop', ...o });
defLevel(76, arcLevel({ name: tr('Сніжна куля'), build: buildLevel76, mode: 'snowball', medal: [150, 210, 290], music: 'music_level1', winText: tr('Загадки розгадано!') }));
defLevel(77, arcLevel({ name: tr('Крижаний лабіринт'), build: buildLevel77, mode: 'icemaze', music: 'music_level2', winText: tr('Лабіринт пройдено!') }));
defLevel(78, arcLevel({ name: tr('Айсберг угору'), build: buildLevel78, mode: 'snowball', music: 'music_level3', winText: tr('На вершині!') }));
defLevel(79, arcLevel({ name: tr('Пузом з гірки'), build: buildLevel79, mode: 'belly', medal: [80, 110, 150], music: 'music_level4', winText: tr('Доїхали!') }));
defLevel(80, arcLevel({ name: tr('Морж-Велетень'), build: buildLevel80, mode: 'snowball', bg: [['w16_lair', 0, 0.25]], medal: [150, 210, 290], music: 'music_level5', winText: tr('Арктику врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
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
    waFx: WaFx[];
    airV: number;
    arAtk: boolean;
    slideV: number;
  }
}
