// World 13 «Цукеркова країна» (levels 61-65). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots,
// clearShots, bossBase, bossDown) and adds three mechanics, all in one mode: jelly trampolines (land on one and fly
// up 6 rows), the ice-cream bridge (take a cone, the attack button throws a scoop, the chocolate river freezes
// where it lands and melts again) and caramel walls (press toward one in the air to stick; a jump climbs,
// a jump while pressing away leaps off). Foes: jelly bears, candy snakes, cupcake hoppers. Boss: the Cake Fortress.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/candylevel.js → assets/w13_*).
import { CS, GRAV, MOBS, RUN, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, LVL, MODES, MODE_KEYS } from '../shared/types';
import type { LvLevel, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/mechanics';

WORLDS.push({ name: tr('Цукеркова країна') });
const W13 = ['w13_land', 'w13_castle', 'w13_caketop', 'w13_cake', 'w13_chocotop', 'w13_choco', 'w13_wafer', 'w13_caramel',
  'w13_ginger', 'w13_gingertop', 'w13_icing', 'w13_jelly', 'w13_frozen', 'w13_river', 'w13_bear', 'w13_snake', 'w13_cup', 'w13_splat',
  'w13_cone', 'w13_scoop', 'w13_cones', 'w13_fort', 'w13_candle', 'w13_fire', 'w13_wave', 'w13_cherry'];
MODE_KEYS.push('jellies', 'jellyUp', 'cling', 'wjT', 'wjDir', 'iceCones', 'scoops', 'coneIcon', 'flyScoops', 'ices', 'stickRects', 'cakeFx', 'candles', 'cakeZones');
// H is caramel: the only tile the hero sticks to
const CANDY = { '#': ['w13_caketop', 'w13_cake'], '=': 'w13_wafer', S: 'w13_choco', D: 'w13_chocotop', H: 'w13_caramel', C: 'w13_choco' };
const GINGER = { '#': ['w13_gingertop', 'w13_ginger'], '=': 'w13_icing', S: 'w13_ginger', D: 'w13_gingertop', H: 'w13_caramel', C: 'w13_ginger' };
const CANDY_LOOK = { tint: [0xffffff, 0xfff0f8], haze: [0x5a2a5a, 0.14], lip: [0xffe0f0, 0.9] };
const CASTLE_LOOK = { tint: [0xffffff, 0xf4e4e0], haze: [0x3a1828, 0.2], lip: [0xffe8f4, 0.9] };
const JELLY_V = Math.sqrt(2 * GRAV * 6 * TILE);   // 6 rows up: the head stays on screen
const ICE_MS = 8000, SCOOP_VX = 430, SCOOP_VY = -380, SCOOP_G = 1500;
// baked art is drawn at cell scale 1.6 for sheet scale 0.8, so one studio unit is CAKE_SC * 0.8 px
const CAKE_SC = 0.58, CU = CAKE_SC * 0.8;

// ---------- mobs ----------
const wallOrLedge = (sc: LvScene, m: GameMob) => {
  const ahead = m.x + m.dir * (m.body.width / 2 + 6), row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)];
  return (m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0) || (m.body.blocked.down && !(row && isSolid(row[Math.floor(ahead / TILE)])));
};
const nearHero = (sc: LvScene, m: GameMob, dx: number, dy: number) => Math.abs(sc.player.x - m.x) < dx && Math.abs(sc.player.y - m.y) < dy;
// jelly bear: walks around its home; when the hero is near it hops at him and squashes flat on landing
MOBS.jbear = { tex: 'w13_bear', body: [85, 95, 110, 175], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = 600 + Math.random() * 600; m.squashT = 0; m.air = false; },
  upd(sc, m, dt) {
    const ground = m.body.blocked.down, near = nearHero(sc, m, 340, 150);
    if (ground && m.air) { m.squashT = 200; sc.puff(m.x, m.y); }
    m.air = !ground; m.squashT -= dt; m.hopT -= dt;
    if (near) m.dir = Math.sign(sc.player.x - m.x) || m.dir;
    else if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
    if (ground && wallOrLedge(sc, m)) m.dir *= -1;
    if (ground && near && m.hopT <= 0) { m.hopT = 1300; m.setVelocity(m.dir * 210, -520); SFX.tone(500, 900, 0.1, 'sine', 0.04); }
    else if (ground) m.setVelocityX(m.squashT > 0 ? 0 : m.dir * (near ? 90 : 50));
    m.setFlipX(m.dir < 0);
    m.setFrame(m.squashT > 0 ? 4 : ground ? Math.floor(sc.time.now / 150) % 4 : 1);
  } };
// candy snake: crawls slowly; when the hero comes close it rears up (a warning), then lunges at him and rests
MOBS.csnake = { tex: 'w13_snake', body: [70, 255, 320, 85], hp: 3, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.st = 'crawl'; m.t = 600; },
  upd(sc, m, dt) {
    m.t -= dt; const ground = m.body.blocked.down;
    if (m.st === 'crawl') {
      if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
      if (ground && wallOrLedge(sc, m)) m.dir *= -1;
      m.setVelocityX(m.dir * 40); m.setFrame(Math.floor(sc.time.now / 200) % 3);
      if (m.t <= 0 && nearHero(sc, m, 320, 110)) { m.st = 'rear'; m.t = 600; m.dir = Math.sign(sc.player.x - m.x) || m.dir; SFX.tone(900, 600, 0.2, 'sawtooth', 0.03); }
    } else if (m.st === 'rear') {
      m.setVelocityX(0); m.setFrame(3);
      if (m.t <= 0) { m.st = 'lunge'; m.t = 450; m.setVelocityX(m.dir * 400); }
    } else {
      m.setFrame(4);
      if (m.t <= 0 || wallOrLedge(sc, m)) { m.st = 'crawl'; m.t = 1300; m.setVelocityX(0); }
    }
    m.setFlipX(m.dir < 0);
  } };
// cupcake hopper: stands still, crouches when the hero is near and jumps at him; a cream splat where it lands
MOBS.cupcake = { tex: 'w13_cup', body: [90, 285, 100, 155], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = 800; m.crouch = 0; m.air = false; },
  upd(sc, m, dt) {
    const ground = m.body.blocked.down;
    if (ground && m.air) {
      m.setAngle(0); m.setVelocityX(0); sc.puff(m.x, m.y);
      const s = sc.add.image(m.x, m.y + 2, 'w13_splat').setOrigin(0.5, 130 / 160).setScale(CS).setDepth(4);
      sc.tweens.add({ targets: s, alpha: 0, delay: 600, duration: 500, onComplete: () => s.destroy() });
    }
    m.air = !ground; m.hopT -= dt;
    if (!ground) { m.setFrame(0); m.setAngle(m.dir * 10); return; }
    if (m.crouch > 0) {
      m.crouch -= dt; m.setFrame(1);
      if (m.crouch <= 0) { m.setVelocity(m.dir * 220, -640); m.hopT = 1500; SFX.tone(400, 1000, 0.12, 'square', 0.03); }
      return;
    }
    m.setFrame(0);
    if (m.hopT <= 0 && nearHero(sc, m, 400, 200)) { m.crouch = 320; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setFlipX(m.dir < 0); }
  } };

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

// ---------- 61: Желейні батути (cake towers and wide pits: only a jelly bounce gets over) ----------
function buildLevel61() {
  const b = mk(200), G = b.G, jelly = (x: number, row = G - 1) => b.ent('tramp', x, row);
  b.ground(0, 40); b.ent('start', 3); b.gems(6, 9, 7);
  jelly(12); b.plat(14, 20, 4, '='); b.gems(14, 20, 3); b.ent('jbear', 18, 4); b.ent('jbear', 24);
  jelly(27); b.ground(30, 32, '#', 3); b.gems(30, 32, 2); b.ent('check', 36); b.ent('cupcake', 39);
  // a pit with one jelly pillar in it
  b.ground(44, 44, '#', G); jelly(44); b.gems(46, 50, 4);
  b.ground(52, 90); b.ent('jbear', 58); jelly(62); b.plat(64, 70, 4, '='); b.ent('chest', 68, 4); b.gems(64, 67, 3);
  jelly(71); b.ground(74, 76, '#', 3); b.ent('check', 80); b.ent('cupcake', 84); b.ent('jbear', 88);
  // two jelly pillars in a row
  b.ground(94, 94, '#', G); jelly(94); b.ground(100, 100, '#', G); jelly(100); b.gems(95, 99, 3);
  b.ground(105, 150); b.ent('check', 108); jelly(113); b.plat(115, 121, 4, '='); b.gems(115, 121, 3); b.ent('cupcake', 118, 4);
  jelly(122); b.ground(124, 127, '#', 3); b.gems(124, 127, 2); b.ent('jbear', 132); b.ent('cupcake', 137);
  jelly(142); b.plat(144, 149, 4, '='); b.ent('chest', 147, 4);
  b.ground(150, 199); b.ent('check', 155); b.ent('jbear', 160); jelly(166); b.ground(169, 171, '#', 3); b.ent('cupcake', 176);
  b.gems(180, 186, 7); b.ent('end', 195);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Желейні батути') };
}

// ---------- 62: Морозиво-міст (chocolate rivers too wide to jump: freeze them with ice cream) ----------
function buildLevel62() {
  const b = mk(210), G = b.G, river = (a: number, e: number) => b.pool(a, e, 'W', G + 1);
  b.ground(0, 24); b.ent('start', 3); b.gems(6, 9, 7); b.ent('icecone', 20); river(25, 34); b.gems(27, 32, 7);
  b.ground(35, 60); b.ent('check', 38); b.ent('csnake', 44); b.ent('jbear', 52); b.ent('icecone', 57); river(61, 72);
  b.ground(73, 110); b.ent('check', 76); b.ent('jbear', 80); b.plat(84, 89, 5, '='); b.gems(84, 89, 4); b.ent('cupcake', 96); b.ent('csnake', 102); b.ent('icecone', 107);
  river(111, 121); b.gems(112, 120, 7);
  b.ground(122, 150); b.ent('check', 125); b.ent('csnake', 130); b.ent('chest', 140); b.ent('cupcake', 144); b.ent('icecone', 147); river(151, 163);
  b.ground(164, 209); b.ent('check', 167); b.ent('csnake', 172); b.ent('cupcake', 178); b.ent('jbear', 184); b.gems(188, 193, 7); b.ent('end', 204);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Морозиво-міст') };
}

// ---------- 63: Карамельні стіни (cliffs with caramel faces, a canyon and pillars over pits) ----------
function buildLevel63() {
  const b = mk(200), G = b.G;
  b.ground(0, 15); b.ent('start', 3); b.gems(6, 9, 7);
  b.ground(16, 27, '#', 3); b.col(16, 3, 8, 'H'); b.gems(19, 25, 2); b.ent('csnake', 23, 3);
  b.ground(28, 40); b.ent('check', 30); b.ent('jbear', 35);
  // a canyon: climb the left cliff, drop in, climb out on the other side
  b.ground(41, 46, '#', 3); b.col(41, 3, 8, 'H'); b.col(46, 3, 8, 'H'); b.ground(47, 49); b.gems(47, 49, 8);
  b.ground(50, 60, '#', 3); b.col(50, 3, 8, 'H'); b.ent('chest', 55, 3); b.ent('check', 58, 3);
  b.ground(61, 80); b.ent('cupcake', 66); b.ent('jbear', 74);
  // a pit with a caramel pillar
  b.ground(86, 86, 'H', 4); b.gems(83, 85, 6); b.gems(87, 89, 6);
  b.ground(93, 120); b.ent('check', 96); b.ent('csnake', 102);
  b.ground(108, 112, '#', 5); b.col(108, 5, 8, 'H'); b.ground(113, 118, '#', 3); b.col(113, 3, 4, 'H'); b.gems(114, 117, 2);
  b.ground(119, 140); b.ent('cupcake', 124); b.ent('check', 128); b.ent('jbear', 135);
  b.ground(145, 145, 'H', 5); b.ground(150, 150, 'H', 4); b.gems(146, 149, 5);
  b.ground(155, 199); b.ent('check', 158); b.ent('jbear', 162); b.ground(168, 172, '#', 3); b.col(168, 3, 8, 'H'); b.col(172, 3, 8, 'H'); b.ent('chest', 170, 3);
  b.ent('csnake', 178); b.ent('cupcake', 184); b.gems(186, 190, 7); b.ent('end', 195);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Карамельні стіни') };
}

// ---------- 64: Пряниковий замок (two paths: the icing gallery on top, gingerbread and chocolate below) ----------
// the gallery is on row 4, so the lower path keeps rows 5-8 free under it
function buildLevel64() {
  const b = mk(220), G = b.G, river = (a: number, e: number) => b.pool(a, e, 'W', G + 1);
  b.ground(0, 30); b.ent('start', 3); b.gems(6, 9, 7);
  b.ground(14, 16, '#', 4); b.col(14, 4, 8, 'H');
  b.plat(17, 34, 4, '='); b.plat(38, 60, 4, '='); b.gems(18, 33, 3); b.ent('cupcake', 26, 4); b.ent('jbear', 45, 4); b.ent('chest', 56, 4);
  b.ent('chest', 22); b.gems(17, 26, 7); b.ent('icecone', 27); river(31, 40); b.ground(41, 75); b.ent('csnake', 48); b.ent('check', 62); b.ent('cupcake', 68);
  b.ent('tramp', 76, G - 1); b.ground(76, 100); b.plat(80, 97, 4, '='); b.plat(101, 130, 4, '='); b.gems(81, 96, 3); b.ent('jbear', 88, 4); b.ent('csnake', 110, 4); b.ent('chest', 125, 4);
  b.ent('jbear', 90); b.ent('icecone', 97); river(101, 112); b.ground(113, 160); b.ent('check', 116); b.ent('cupcake', 122); b.ent('csnake', 134);
  b.ent('check', 140); b.ground(150, 153, '#', 3); b.col(150, 3, 8, 'H'); b.gems(150, 153, 2);
  b.ent('icecone', 158); river(161, 172); b.gems(163, 170, 7);
  b.ground(173, 219); b.ent('check', 176); b.ent('csnake', 184); b.ent('jbear', 192); b.ent('cupcake', 200); b.gems(204, 209, 7); b.ent('end', 214);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Пряниковий замок') };
}

// ---------- 65: Торт-фортеця (boss) ----------
// The cake stands still in the arena. Climb its caramel sides tier by tier and hit the four candles on top
// (3 hits each puts one out). It shoots fireballs from the lit candles, opens its gate mouth to send cream waves
// along the floor (jump them) and drops cherries (a shadow shows where). Half health: it attacks faster.
function buildLevel65() {
  const b = mk(130), G = b.G;
  b.ground(0, 129); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('jbear', 16); b.ent('tramp', 22, G - 1); b.plat(24, 29, 4, '='); b.gems(24, 29, 3); b.ent('cupcake', 34); b.ent('check', 40);
  b.ground(46, 48, '#', 5); b.col(46, 5, 8, 'H'); b.gems(46, 48, 4); b.ent('csnake', 56); b.ent('chest', 62); b.ent('check', 70);
  b.ent('cakeboss', 94);
  b.ent('end', 118);
  return { W: b.W, G, grid: b.grid, ents: b.ents, name: tr('Торт-фортеця'), arena: { x0: 80, x1: 108, trigger: 82 } };
}
// tiers as [x0, x1, y0, y1] in studio units from the cake's bottom centre; candles as [x, y] of the candle foot
const CAKE_TIERS = [[-310, 310, -230, 0], [-225, 225, -400, -230], [-150, 150, -540, -400]];
const CAKE_CANDLES = [[-210, -404], [-110, -548], [110, -548], [210, -404]];
EXT_ENTS.cakeboss = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w13_fort', 0).setScale(CAKE_SC).setOrigin(0.5, 1100 / 1140).setDepth(6);
  k.body.setAllowGravity(false); k.body.setSize(20, 20).setOffset(365, 300); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'cake', name: tr('ТОРТ-ФОРТЕЦЯ'), intro: tr('Торт-фортеця!'), hp: 12, noPillars: true, anim: null });
  k.graceUntil = Infinity;   // the sword does nothing to the cake itself: only candle hits count
  sc.stickRects = []; sc.cakeZones = [];
  for (const [x0, x1, y0, y1] of CAKE_TIERS) {
    const r = { x: x + x0 * CU, y: y + y0 * CU, w: (x1 - x0) * CU, h: (y1 - y0) * CU };
    const z = sc.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h); sc.physics.add.existing(z, true); sc.solids.add(z);
    sc.cakeZones.push(z); sc.stickRects.push(r);
  }
  sc.candles = CAKE_CANDLES.map(([cx, cy], i) => ({ i, x: x + cx * CU, y: y + cy * CU, hp: 3, im: sc.add.sprite(x + cx * CU, y + cy * CU, 'w13_candle', 0).setOrigin(0.5, 380 / 420).setScale(CAKE_SC).setDepth(6.5) }));
  k.fireT = 1500; k.atkT = 3000; k.cyc = 0; k.hurtT = 0;
  k.bossUpdate = (dt: number, time: number) => cakeUpdate(sc, k, dt, time);
  k.bossKill = () => {
    cakeClear(sc); for (const c of sc.candles) sc.tweens.add({ targets: c.im, alpha: 0, y: c.im.y + 60, duration: 900 });
    for (const z of sc.cakeZones) sc.solids.remove(z, true, true); sc.cakeZones = []; sc.stickRects = [];
    k.setFrame(2); bossDown(sc, k, tr('Торт переможено!'));
  };
  k.bossReset = () => { cakeClear(sc); clearShots(sc); k.state = 'sleep'; k.setFrame(0); k.fireT = 1500; k.atkT = 3000; };
};
function cakeClear(sc: LvScene) { for (const o of sc.cakeFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.cakeFx = []; }
const cakeFx = <T extends CakeFx>(sc: LvScene, o: T & { vx?: number }) => { (sc.cakeFx = sc.cakeFx || []).push(o); return o; };
function cakeUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, lit = sc.candles.filter((c) => c.hp > 0), gy = 9 * TILE;
  if (k.state === 'sleep' || k.state === 'intro') k.state = 'fight';
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  // candle hits: the same reach box as the sword swing
  if (p.attacking > 0 && p.hitSet && !p.hitSet.has(k)) {
    const f = p.facing || 1, r = new Phaser.Geom.Rectangle(f > 0 ? p.x - 10 : p.x - 100, p.y - 130, 110, 130);
    for (const c of lit) {
      if (!Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(c.x - 20, c.y - 110, 40, 110))) continue;
      p.hitSet.add(k); c.hp--; k.candleHit = true; k.graceUntil = 0; sc.damage(k, 1, f); k.graceUntil = Infinity; sc.sparkle(c.x, c.y - 60);
      if (c.hp <= 0) { k.hurtT = 400; SFX.tone(800, 200, 0.4, 'sine', 0.06); sc.puff(c.x, c.y - 50); }
      if (!k.alive) return;
      break;   // one candle per swing (the cake itself marks the swing as used)
    }
  }
  k.hurtT -= dt; k.fireT -= dt; k.atkT -= dt;
  // testers did not see that the candles are the target: an arrow bobs over the nearest lit one until the first hit
  if (!k.candleHit && lit.length) {
    if (!sc.cakeArrow || !sc.cakeArrow.active) { const g = sc.cakeArrow = cakeFx(sc, sc.add.graphics().setDepth(14)); g.fillStyle(0xffe040).lineStyle(4, 0x3a1a2a).fillTriangle(-22, -32, 22, -32, 0, 0).strokeTriangle(-22, -32, 22, -32, 0, 0); }
    const c = lit.reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
    sc.cakeArrow.setPosition(c.x, c.y - 72 - Math.abs(Math.sin(time / 180)) * 18);
  } else if (sc.cakeArrow && sc.cakeArrow.active) sc.cakeArrow.destroy();
  // fireballs from a lit candle (it flares up first)
  if (k.fireT <= 0 && lit.length) {
    const c = lit[Math.floor(Math.random() * lit.length)]; c.flare = 450; k.fireT = k.ph2 ? 1500 : 2300;
    sc.time.delayedCall(450, () => {
      if (!k.alive || !sc.bossOn || c.hp <= 0) return;
      const sx = c.x, sy = c.y - 70, d = Math.hypot(p.x - sx, p.y - 60 - sy) || 1, v = k.ph2 ? 330 : 260;
      shoot(sc, sx, sy, (p.x - sx) / d * v, (p.y - 60 - sy) / d * v, { key: 'w13_fire', scale: CS, hit: 22, life: 4000 });
      const s = sc.shots[sc.shots.length - 1]; s.img.setFlipX(p.x > sx); s.img.setRotation(Math.atan2(p.y - 60 - sy, p.x - sx) + (p.x > sx ? 0 : Math.PI));
      SFX.tone(500, 200, 0.2, 'sawtooth', 0.04);
    });
  }
  if (k.atkT <= 0) { k.atkT = k.ph2 ? 3800 : 5000; if (k.cyc++ % 2 === 0) cakeWave(sc, k); else cakeCherries(sc, k); }
  k.setFrame(k.hurtT > 0 ? 2 : k.mouthT > time ? 1 : 0);
  for (const c of sc.candles) {
    if (c.flare! > 0) c.flare! -= dt;
    c.im.setFrame(c.hp <= 0 ? 3 + (Math.floor(time / 300) % 2) : c.flare! > 0 ? 2 : Math.floor(time / 160 + c.i) % 2);
  }
  // cream waves roll along the floor to the arena walls
  const A = sc.L.arena!;
  for (const w of sc.cakeFx || []) {
    if (!w.vx || !w.active) continue;
    w.x += w.vx * dt / 1000;
    if (w.x < A.x0 * TILE || w.x > A.x1 * TILE) { w.vx = 0; sc.tweens.add({ targets: w, alpha: 0, duration: 200 }); continue; }
    if (Math.abs(p.x - w.x) < 40 && p.body.bottom > gy - 40) sc.hurt(Math.sign(w.vx));
  }
}
// the gate mouth opens, then a wave of cream rolls out to each side
function cakeWave(sc: LvScene, k: GameMob) {
  k.mouthT = sc.time.now + 900; SFX.tone(200, 120, 0.5, 'sine', 0.06);
  sc.time.delayedCall(700, () => {
    if (!k.alive || !sc.bossOn) return;
    for (const d of [-1, 1]) {
      const w = cakeFx(sc, sc.add.image(k.x + d * 330 * CU, 9 * TILE + 4, 'w13_wave').setOrigin(160 / 460, 300 / 320).setScale(CS).setDepth(12).setFlipX(d > 0));
      w.vx = d * (k.ph2 ? 300 : 240);
    }
    sc.cameras.main.shake(150, 0.005);
  });
}
// cherries fall from the sky; a dark shadow grows on the floor first where each one lands
function cakeCherries(sc: LvScene, k: GameMob) {
  SFX.play('ready');
  const A = sc.L.arena!, gy = 9 * TILE, n = k.ph2 ? 5 : 3, xs = [Phaser.Math.Clamp(sc.player.x, A.x0 * TILE + 40, A.x1 * TILE - 40)];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, A.x1 * TILE - 60));
  xs.forEach((x, i) => {
    const sh = cakeFx(sc, sc.add.rectangle(x, gy - 6, 40, 12, 0x3a1030, 0.5).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.2, alpha: 0.9, duration: 1000, delay: i * 200 });
    sc.time.delayedCall(1000 + i * 200, () => {
      if (!sh.active) return;
      const c = cakeFx(sc, sc.add.sprite(x, -40, 'w13_cherry', 0).setOrigin(0.5, 160 / 260).setScale(CS).setDepth(13));
      sc.tweens.add({ targets: c, y: gy - 14, duration: 380, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.15, 0.1, 900); sc.puff(x, gy); sh.destroy(); c.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 44 && p.body.bottom > gy - 110) sc.hurt(p.x < x ? -1 : 1);
      } });
    });
  });
}

// ================= registry: world 13 =================
const candyLevel = (o: Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>): LvLevel => ({ medal: [120, 170, 230], lazy: W13, tiles: CANDY, bg: [['w13_land', 0, 0.25]], water: ['w13_river', 'w13_river_a'], goal: 'custom', makeGoal: makeTreasure, look: CANDY_LOOK, mode: 'candy', ...o });
defLevel(61, candyLevel({ name: tr('Желейні батути'), build: buildLevel61, music: 'music_level1', winText: tr('Стрибнули аж до хмар!') }));
defLevel(62, candyLevel({ name: tr('Морозиво-міст'), build: buildLevel62, music: 'music_level2', winText: tr('Річку перейдено!') }));
defLevel(63, candyLevel({ name: tr('Карамельні стіни'), build: buildLevel63, music: 'music_level3', winText: tr('Стіни підкорено!') }));
defLevel(64, candyLevel({ name: tr('Пряниковий замок'), build: buildLevel64, tiles: GINGER, bg: [['w13_castle', 0, 0.3]], look: CASTLE_LOOK, music: 'music_level4', winText: tr('Замок пройдено!') }));
defLevel(65, candyLevel({ name: tr('Торт-фортеця'), build: buildLevel65, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Цукеркову країну врятовано!') }));
for (let id = 61; id <= 65; id++) {
  const prep = LVL[id].prepare;
  LVL[id].prepare = (sc: LvScene) => { prep!(sc); if (sc.textures.exists('w13_river') && !sc.anims.exists('w13_river_a')) sc.anims.create({ key: 'w13_river_a', frames: sc.anims.generateFrameNumbers('w13_river', {}), frameRate: 4, repeat: -1 }); };
}

// boss effects: the cream waves roll by vx
type CakeFx = (Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite) & { vx?: number };

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    cakeArrow: Phaser.GameObjects.Graphics;
    cakeFx: CakeFx[];
    cakeZones: Phaser.GameObjects.Zone[];
    candles: { i: number; x: number; y: number; hp: number; im: Phaser.GameObjects.Sprite; flare?: number }[];
    coneIcon: Phaser.GameObjects.Sprite;
    flyScoops: { im: Phaser.GameObjects.Sprite; vx: number; vy: number; dead?: boolean }[];
    iceCones: { im: Phaser.GameObjects.Sprite; back: number; }[];
    ices: { c: number; im: Phaser.Types.Physics.Arcade.ImageWithStaticBody; t: number; dead?: boolean }[];
    jellies: { im: Phaser.Types.Physics.Arcade.ImageWithStaticBody; top: number; t: number }[];
    cling: number;
    jellyUp: boolean;
    scoops: number;
    stickRects: ({ x: number; y: number; w: number; h: number; })[];
    wjDir: number;
    wjT: number;
  }
  interface GameMob {
    candleHit: boolean;
    crouch: number;
    fireT: number;
    hurtT: number;
    mouthT: number;
  }
}
