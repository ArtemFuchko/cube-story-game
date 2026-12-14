// World 11 «Піратське море» (levels 51-55). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown) and adds three mechanics: a deck that tips in the storm (holes drop the hero into the flooded hold,
// where he swims from bubble to bubble to the rope ladder), a cannon range against pirate ships, and a cannon that fires
// the hero to the next ship. Also crab fencers, fish sailors with a hook, gulls that drop crabs, and the boss Captain Octopus.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/piratelevel.js → assets/w11_*).
import { CS, H, MOBS, ROWS, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvLevel, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, splash, stompCheck } from '../shared/combat';
import { camUp, topInset } from '../../ui/ui';
import type { GameHero, GameMob } from '../../engine/game';
import { bubbleAt } from '../world2/mechanics';

WORLDS.push({ name: tr('Піратське море') });
const W11 = ['w11_deck', 'w11_sea', 'w11_bsea', 'w11_isle', 'w11_hold', 'w11_decktop', 'w11_planks', 'w11_hull', 'w11_crate', 'w11_rail', 'w11_beam', 'w11_hatch',
  'w11_sandtop', 'w11_sand', 'w11_rocktop', 'w11_rock', 'w11_cave', 'w11_crab', 'w11_fish', 'w11_gull', 'w11_barrel', 'w11_cannon', 'w11_flash', 'w11_ball',
  'w11_ship', 'w11_raft', 'w11_flag', 'w11_dig', 'w11_chest', 'w11_ring', 'w11_bubble', 'w11_ladder', 'w11_tilt', 'w11_ink', 'w11_tent', 'w11_octo'];
MODE_KEYS.push('tiltS', 'tiltT', 'tiltDir', 'inHold', 'pbubs', 'pladders', 'holdTint', 'tiltIcon', 'airIcon2', 'cannon', 'aimI', 'aimRep', 'power', 'charging',
  'pballs', 'ships', 'eballs', 'sunk', 'sunkIcons', 'wind', 'windT', 'flagSpr', 'arcG', 'shipT', 'fireCd', 'shotCd', 'inCannon', 'flyBall', 'canCd', 'cannons',
  'rings', 'trailT', 'aimT', 'digs', 'ocFx', 'ocG', 'lastCannon');
const DECK = { '#': ['w11_decktop', 'w11_hull'], '=': 'w11_beam', S: 'w11_hull', C: 'w11_hull', D: 'w11_planks', H: 'w11_crate' };
const ISLE = { '#': ['w11_sandtop', 'w11_sand'], '=': 'w11_rocktop', S: 'w11_rock', C: 'w11_cave', D: 'w11_planks', H: 'w11_crate' };
const SEA_LOOK = { tint: [0xffffff], haze: [0x204060, 0.1], lip: [0xfff0c0, 0.9] };
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
const prOff = (d: number) => d * 0.5 * CS;
const GY9 = 9 * TILE;

// the deck tips: rotate the camera a little and zoom in, so the corners never show the empty space
function tiltCam(sc: LvScene, dir: number) {
  const cam = sc.cameras.main; sc.tweens.killTweensOf(cam);
  sc.tweens.add({ targets: cam, rotation: dir * 0.045, zoom: dir ? 1.09 : 1, duration: dir ? 450 : 350, ease: 'Sine.inOut' });
}
function camReset(sc: LvScene) { const cam = sc.cameras.main; if (!cam) return;   // on scene shutdown the camera is already gone
  sc.tweens.killTweensOf(cam); cam.setRotation(0); cam.setZoom(1); }
// a barrel that rolls along the deck: a mob, so a sword hit breaks it and touching it hurts
function rollBarrel(sc: LvScene, x: number, dir: number, v = 240) {
  const m = sc.spawnMob('pbarrel', x, GY9 - 2); if (!m) return null;
  m.dir = dir; m.rollV = v; return m;
}

// ---------- mobs ----------
// crab fencer: walks sideways, comes at the hero and lunges with both cutlasses
MOBS.pcrab = { tex: 'w11_crab', body: [110, 150, 100, 90], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.atk = 0; m.cd = 600; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.destroy(); return; }
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 320 && Math.abs(p.y - m.y) < 120;
    m.cd -= dt;
    if (m.atk > 0) {
      m.atk -= dt; m.setVelocityX(0); m.setFrame(m.atk > 200 ? 4 : 5);
      if (m.atk < 250 && !m.hit && Math.abs(dx) < 100 && Math.sign(dx) === m.dir && Math.abs(p.y - m.y) < 90) { m.hit = true; sc.hurt(m.dir); }
      return;
    }
    if (near) m.dir = Math.sign(dx) || m.dir;
    else if (m.x < m.homeX - 160) m.dir = 1; else if (m.x > m.homeX + 160) m.dir = -1;
    const ahead = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], col = Math.floor((m.x + m.dir * 40) / TILE);
    if (m.body.blocked.down && (!ahead || !isSolid(ahead[col]))) m.dir *= -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (near && Math.abs(dx) < 96 && m.cd <= 0) { m.atk = 450; m.hit = false; m.cd = 1300; SFX.play('swing'); return; }
    m.setVelocityX(m.dir * (near ? 90 : 60)); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / (near ? 90 : 140)) % 4);
  } };
// fish sailor: walks slowly; when the hero is in front, swings the boat hook and pulls him in
MOBS.pfish = { tex: 'w11_fish', body: [120, 100, 60, 270], hp: 3, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.atk = 0; m.cd = 900; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 360 && Math.abs(p.y - m.y) < 140;
    m.cd -= dt;
    if (m.atk > 0) {
      m.atk -= dt; m.setVelocityX(0); m.setFrame(m.atk > 300 ? 4 : 5);
      if (m.atk <= 300 && !m.hit && Math.sign(dx) === m.dir && Math.abs(dx) < 170 && Math.abs(p.y - m.y) < 110) {
        m.hit = true; p.setVelocity(-m.dir * 320, -200); sc.time.delayedCall(180, () => { if (m.alive && Math.abs(p.x - m.x) < 120) sc.hurt(m.dir); });
      }
      return;
    }
    if (near) m.dir = Math.sign(dx) || m.dir;
    else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (near && Math.abs(dx) < 170 && m.cd <= 0) { m.atk = 650; m.hit = false; m.cd = 1700; SFX.tone(300, 520, 0.12, 'square', 0.04); return; }
    m.setVelocityX(m.dir * 45); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / 160) % 4);
  } };
// gull: flies over its home with a crab in the feet; above the hero it lets the crab go
MOBS.pgull = { tex: 'w11_gull', body: [100, 90, 90, 60], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.body.setAllowGravity(false); m.noCollide = true; m.carry = true; m.homeY = m.y - 30; m.ph = Math.random() * 6; },
  upd(sc, m) {
    const p = sc.player, t = sc.time.now / 1000;
    // after the drop it dives at the hero (380 px/s), climbs back and rests 2.6 s
    if (!m.carry) {
      m.dcd = (m.dcd == null ? 1500 : m.dcd) - sc.game.loop.delta;
      if (m.dive) {
        const dx = m.dive.x - m.x, dy = m.dive.y - m.y, L = Math.hypot(dx, dy) || 1; m.setVelocity(dx / L * 380, dy / L * 380); m.setFlipX(dx < 0); m.setFrame(4);
        if (L < 24 || m.y > WORLD_H - 2 * TILE) { m.dive = null; m.up = true; }
        return;
      }
      if (m.up) { m.setVelocity(0, -260); if (m.y > m.homeY) return; m.up = false; m.dcd = 2600; }
      if (m.dcd <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 60) { m.dive = { x: p.x, y: p.y - 50 }; SFX.play('swing'); return; }
    }
    const tx = m.carry && Math.abs(p.x - m.x) < 420 ? p.x : m.homeX + Math.sin(t * 0.7 + m.ph) * 220;
    m.setVelocity(Phaser.Math.Clamp((tx - m.x) * 1.4, -230, 230), (m.homeY + Math.sin(t * 2.4 + m.ph) * 16 - m.y) * 3);
    m.setFlipX(tx < m.x - 4);
    if (m.carry && Math.abs(p.x - m.x) < 40 && p.y > m.y + 60) {
      m.carry = false; SFX.tone(900, 400, 0.18, 'square', 0.04);
      const c = sc.spawnMob('pcrab', m.x, m.y + 70); if (c) { c.setVelocity(0, 100); c.cd = 900; }
    }
    m.setFrame((m.carry ? 0 : 4) + Math.floor(sc.time.now / 120) % (m.carry ? 4 : 2));
  } };
MOBS.pbarrel = { tex: 'w11_barrel', body: [16, 12, 68, 83], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.rollV = 240; },
  upd(sc, m) {
    m.setVelocityX(m.dir * m.rollV); m.setFrame(Math.floor(sc.time.now / 70) % 4);
    if ((m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0)) { sc.puff(m.x, m.y); m.destroy(); return; }
    if (m.y > WORLD_H + 40) m.destroy();
  } };
// the end of a level: a closed treasure chest
function pirateChest(sc: LvScene, x: number, y: number) { return sc.add.image(x, y, 'w11_chest', 0).setOrigin(0.5, 440 / 460).setScale(CS).setDepth(3); }

// ---------- 51: the deck in the storm (new: the deck tips; holes drop you into the flooded hold) ----------
EXT_ENTS.pbub = (sc, x, y, e) => {
  const im = sc.add.sprite(x, e.row * TILE, 'w11_bubble', 0).setOrigin(0.5, 170 / 460).setScale(CS * 0.8).setDepth(6);
  (sc.pbubs = sc.pbubs || []).push({ im, back: 0 });
};
EXT_ENTS.pladder = (sc, x, y, e) => {
  sc.add.image(x, e.row * TILE - TILE, 'w11_hatch').setOrigin(0.5, 0).setDisplaySize(TILE, TILE).setDepth(2);
  sc.add.image(x, e.row * TILE, 'w11_ladder').setOrigin(0.5, 0).setScale(CS * 0.85).setDepth(3);
  (sc.pladders = sc.pladders || []).push({ x, y0: e.row * TILE, room: e.room });
};
function enterHold(sc: LvScene, room: number) {
  const p = sc.player, R = sc.L.rooms![room], cam = sc.cameras.main;
  sc.inHold = room + 1; sc.air = 100; sc.airHurtT = 0; sc.strokeT = 0;
  p.body.setAllowGravity(false); p.setPosition((R.x0 + 3) * TILE, 3 * TILE); p.setVelocity(0, 120);
  cam.setBounds(R.x0 * TILE, 0, 20 * TILE, WORLD_H); cam.setScroll(p.x - sc.scale.width / 2, 0); cam.flash(200, 120, 200, 230);
  sc.bg[0].setTexture('w11_hold'); sc.holdTint.setVisible(true); sc.airIcon2.setVisible(true);
  if (sc.tiltS !== 'calm') { sc.tiltS = 'calm'; sc.tiltT = 3000; tiltCam(sc, 0); sc.tiltIcon.setVisible(false); }
  SFX.noise(0.3, 0.12, 500); for (let i = 0; i < 6; i++) bubbleAt(sc, p.x + Phaser.Math.Between(-30, 30), p.y - 40, i % 2);
}
function leaveHold(sc: LvScene, toDeck: boolean) {
  const p = sc.player, R = sc.inHold && sc.L.rooms![sc.inHold - 1];
  sc.inHold = 0; p.body.setAllowGravity(true); deckBounds(sc);
  sc.bg[0].setTexture('w11_deck'); sc.holdTint.setVisible(false); sc.airIcon2.setVisible(false); sc.airG.clear();
  if (toDeck && R) { p.setPosition(R.exitX * TILE, 8 * TILE); p.setVelocity(0, -520); sc.cameras.main.setScroll(p.x - sc.scale.width / 2, 0); sc.puff(p.x, p.y); SFX.play('jump'); }
}
function deckBounds(sc: LvScene) { const L = sc.L; sc.cameras.main.setBounds(L.deckX0! * TILE, -camUp(), (L.W - L.deckX0!) * TILE, WORLD_H + camUp()); }
MODES.storm = {
  create(sc) {
    sc.tiltS = 'calm'; sc.tiltT = 3500; sc.tiltDir = 0; sc.inHold = 0; sc.air = 100;
    camReset(sc); sc.events.once('shutdown', () => camReset(sc)); deckBounds(sc);
    sc.holdTint = sc.add.rectangle(-200, 0, 6000, H, 0x2a8ab0, 0.24).setOrigin(0).setScrollFactor(0).setDepth(48).setVisible(false);
    const top = topInset(); sc.airY = 58 + top; sc.airG = sc.add.graphics().setScrollFactor(0).setDepth(101);
    sc.airIcon2 = sc.add.image(28, sc.airY, 'w11_bubble', 0).setScale(0.22).setScrollFactor(0).setDepth(101).setVisible(false);
    sc.tiltIcon = sc.add.image(sc.scale.width / 2, 70 + top, 'w11_tilt').setScale(0.7).setScrollFactor(0).setDepth(101).setVisible(false);
  },
  // in the hold the hero swims like in level 7
  move(sc, c, dt, time, onGround) { return !!sc.inHold && MODES.swim.move!(sc, c, dt, time, onGround); },
  update(sc, dt, time) {
    const p = sc.player; if (sc.won) { if (sc.tiltS !== 'calm') { sc.tiltS = 'calm'; tiltCam(sc, 0); sc.tiltIcon.setVisible(false); } return; }
    if (sc.inHold) {
      let refill = false;
      for (const b of sc.pbubs || []) {
        if (b.back > 0) { b.back -= dt; if (b.back <= 0) sc.tweens.add({ targets: b.im.setVisible(true).setScale(0), scale: CS * 0.8, duration: 300 }); continue; }
        b.im.setFrame(Math.floor(time / 250) % 3);
        if (Math.abs(p.x - b.im.x) < 50 && Math.abs(p.y - 55 - b.im.y) < 70) { refill = true; b.back = 3500; b.im.setVisible(false); SFX.play('check'); sc.sparkle(b.im.x, b.im.y); }
      }
      sc.air = refill ? 100 : Math.max(0, sc.air - 14 * dt / 1000);
      if (sc.air <= 0) { sc.airHurtT -= dt; if (sc.airHurtT <= 0) { sc.airHurtT = 1500; sc.hurt(0); } }
      if (time % 900 < dt) bubbleAt(sc, p.x + p.facing * 20, p.y - 100);
      const g = sc.airG, k = sc.air / 100, x = 46, y = sc.airY; g.clear();
      g.fillStyle(0x1c1420, 0.8); g.fillRoundedRect(x - 4, y - 10, 168, 20, 8); g.fillStyle(k < 0.25 ? 0xff6a5a : 0x7af6ff, 1); g.fillRoundedRect(x, y - 6, 160 * k, 12, 5);
      sc.airIcon2.setAlpha(k < 0.25 && Math.floor(time / 200) % 2 ? 0.3 : 1);
      for (const l of sc.pladders || []) if (l.room === sc.inHold - 1 && Math.abs(p.x - l.x) < 40 && p.y < l.y0 + 6 * TILE) { leaveHold(sc, true); break; }
      return;
    }
    // a hole in the deck: the hero drops into the hold below instead of the sea
    if (p.y > WORLD_H - 20 && !sc.respawning) { const h = (sc.L.holes || []).find((h) => p.x > h.a * TILE - 20 && p.x < (h.b + 1) * TILE + 20); if (h) { enterHold(sc, h.room); return; } }
    // calm → the arrow blinks (which side goes down) → the deck tips, everything slides that way, barrels roll
    sc.tiltT -= dt;
    if (sc.tiltS === 'calm' && sc.tiltT <= 0) {
      sc.tiltS = 'warn'; sc.tiltT = 1100; sc.tiltDir = Math.random() < 0.5 ? -1 : 1;
      sc.tiltIcon.setVisible(true).setFlipX(sc.tiltDir < 0).setX(sc.scale.width / 2); SFX.tone(220, 160, 0.4, 'sawtooth', 0.04);
    } else if (sc.tiltS === 'warn') {
      sc.tiltIcon.setAlpha(Math.floor(time / 140) % 2 ? 0.35 : 1);
      if (sc.tiltT <= 0) {
        sc.tiltS = 'tilt'; sc.tiltT = 3200; tiltCam(sc, sc.tiltDir); SFX.noise(0.5, 0.1, 300);
        const cam = sc.cameras.main, w = sc.scale.width;
        for (let i = 0; i < 2; i++) sc.time.delayedCall(250 + i * 1100, () => { if (sc.tiltS === 'tilt' && !sc.inHold) rollBarrel(sc, cam.scrollX + (sc.tiltDir < 0 ? w + 40 : -40), sc.tiltDir, 260); });
      }
    } else if (sc.tiltS === 'tilt') {
      sc.tiltIcon.setAlpha(1);
      if (!sc.respawning) p.x += sc.tiltDir * 120 * dt / 1000;
      if (sc.tiltT <= 0) { sc.tiltS = 'calm'; sc.tiltT = Phaser.Math.Between(3500, 5500); tiltCam(sc, 0); sc.tiltIcon.setVisible(false); }
    }
  },
  respawn(sc) { if (sc.inHold) leaveHold(sc, false); sc.tiltS = 'calm'; sc.tiltT = 3000; tiltCam(sc, 0); sc.tiltIcon && sc.tiltIcon.setVisible(false); },
};
// The holds sit left of the deck, out of sight, so the finish line never touches them.
function buildLevel51() {
  const O = 72, b = mk(O + 200), G = b.G, holes = [[40, 42], [96, 98], [152, 154]], rooms: { x0: number; exitX: number }[] = [];
  const ent = (t: string, x: number, row?: number, ex?: Phaser.GameObjects.Sprite) => b.ent(t, x + O, row, ex), gems = (a: number, e: number, row: number) => b.gems(a + O, e + O, row), plat = (a: number, e: number, row: number, ch?: string) => b.plat(a + O, e + O, row, ch);
  b.ground(0, O - 1, 'S', 0); b.ground(O, O + 199);
  holes.forEach(([a, e], i) => {
    for (let x = a + O; x <= e + O; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.');
    // the hold: a closed room in the hull; bubbles of air, two beams to swim around, the ladder up on the right
    const x0 = 2 + i * 22; rooms.push({ x0, exitX: e + O + 3 });
    for (let x = x0 + 1; x <= x0 + 18; x++) for (let y = 2; y <= 9; y++) b.set(x, y, '.');
    b.plat(x0 + 6, x0 + 7, 3, '='); b.plat(x0 + 6, x0 + 7, 4, '='); b.plat(x0 + 11, x0 + 12, 7, '='); b.plat(x0 + 11, x0 + 12, 8, '=');
    b.ent('pbub', x0 + 5, 7); b.ent('pbub', x0 + 10, 4); b.ent('pbub', x0 + 15, 7);
    b.ent('pladder', x0 + 17, 2, { room: i }); b.gems(x0 + 13, x0 + 14, 3);
  });
  ent('start', 3); gems(6, 9, 7);
  ent('pcrab', 18); plat(24, 27, 5, 'H'); gems(24, 27, 4); gems(39, 43, 6); ent('check', 48);
  ent('pfish', 58); ent('pgull', 66, 3); plat(72, 75, 5, 'H'); ent('chest', 74, 5); ent('pcrab', 82); gems(95, 99, 6);
  ent('check', 104); ent('pfish', 114); plat(120, 123, 5, 'H'); gems(120, 123, 4); ent('pgull', 128, 3); ent('pcrab', 136); ent('chest', 144);
  gems(151, 155, 6); ent('check', 160); ent('pfish', 170); ent('pcrab', 178); plat(182, 185, 5, 'H'); gems(182, 185, 4); ent('end', 196);
  return { W: b.W, grid: b.grid, ents: b.ents, holes: holes.map(([a, e], i) => ({ a: a + O, b: e + O, room: i })), rooms, deckX0: O, name: tr('Палуба в шторм') };
}

// ---------- 52: sea battle (new: hold jump to grow the shot, release to fire; ◀ ▶ raise and lower the barrel) ----------
// Ships sail on three lanes: far (small on screen), middle, near. The big galleon takes three hits. The fisher raft
// with the white flag is a friend: a hit on it costs a heart. Enemy ships fire back; a shot can knock their ball down.
const LANES = [{ y: 262, k: 0.3, v: 34 }, { y: 334, k: 0.42, v: 50 }, { y: 424, k: 0.56, v: 66 }];
const BALL_G = 650, SINK_NEED = 6;
const aimAng = (i: number) => 0.15 + i * 0.2;
function muzzle(spr: Phaser.GameObjects.Sprite, i: number) { const a = aimAng(i); return [spr.x + prOff(Math.cos(a) * 322), spr.y + prOff(-154 - Math.sin(a) * 322), a]; }
type Ship = { spr: Phaser.GameObjects.Sprite; lane: number; size: number; raft: boolean; k: number; hp: number; dir: number; v: number; life: number; ph: number; dead?: boolean; gone?: boolean };
type PBall = { im: Phaser.GameObjects.Sprite; vx: number; vy: number; done?: boolean };
type EBall = PBall & { t: number; T: number };
type Cannon = { x: number; y: number; spr: Phaser.GameObjects.Sprite };
type OcFx = (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite) & { tent?: boolean };
function shipBox(s: Ship) {
  if (s.raft) return { l: s.spr.x - 70 * s.k, r: s.spr.x + 70 * s.k, t: s.spr.y - 130 * s.k, b: s.spr.y };
  const W = 160 + s.size * 90; return { l: s.spr.x - (W + 40) * 0.45 * s.k, r: s.spr.x + (W + 40) * 0.45 * s.k, t: s.spr.y - (320 + s.size * 30) * 0.45 * s.k, b: s.spr.y };
}
function newShip(sc: LvScene, li: number) {
  const L = LANES[li], R = sc.cameras.main.scrollX + sc.scale.width, raft = li > 0 && Math.random() < 0.25 && !sc.ships.some(s => s.raft);
  const size = raft ? 0 : li === 0 ? (sc.sunk >= 2 && !sc.ships.some(s => s.size === 3) ? 3 : 1) : li === 1 ? 2 : 1;
  const spr = raft ? sc.add.sprite(R + 100, L.y, 'w11_raft', 0).setOrigin(0.5, 300 / 340).setScale(L.k * 1.4)
    : sc.add.sprite(R + 160, L.y, 'w11_ship', size - 1).setOrigin(520 / 1000, 620 / 660).setScale(L.k);
  spr.setDepth(4 + li);
  sc.ships.push({ spr, lane: li, size, raft, k: L.k, hp: size === 3 ? 3 : 1, dir: -1, v: L.v * (raft ? 0.7 : 1), life: Phaser.Math.Between(12000, 18000), ph: Math.random() * 6 });
}
function sinkShip(sc: LvScene, s: Ship) {
  s.dead = true; s.spr.setFrame([5, 6, 7][s.size - 1]); SFX.play('kill'); sc.puff(s.spr.x, s.spr.y - 20);
  sc.tweens.add({ targets: s.spr, y: s.spr.y + 40 * s.k * 2, angle: s.dir * 12, alpha: 0, duration: 1300, onComplete: () => s.spr.destroy() });
  sc.sunk++; sc.gems += s.size; sc.hud();
  const ic = sc.sunkIcons[sc.sunk - 1]; if (ic) { ic.setAlpha(1).clearTint(); sc.tweens.add({ targets: ic, scale: ic.scale * 1.5, yoyo: true, duration: 200 }); }
  if (sc.sunk >= SINK_NEED) sc.time.delayedCall(900, () => !sc.won && sc.win());
}
MODES.battle = {
  create(sc) {
    const cam = sc.cameras.main; cam.stopFollow(); cam.setScroll(0, 0);
    const p = sc.player; p.setPosition(2.4 * TILE, GY9); p.setFlipX(false); p.facing = 1;
    sc.cannon = sc.add.sprite(4.7 * TILE, GY9, 'w11_cannon', 2).setOrigin(240 / 700, 600 / 620).setScale(CS).setDepth(9);
    sc.aimI = 2; sc.aimRep = 0; sc.power = 0; sc.charging = false; sc.pballs = []; sc.ships = []; sc.eballs = []; sc.sunk = 0; sc.shipT = 600; sc.fireCd = 7000; sc.shotCd = 0;
    sc.wind = 0; sc.windT = 0; sc.flagSpr = sc.add.sprite(0.6 * TILE, GY9, 'w11_flag', 0).setOrigin(30 / 300, 290 / 300).setScale(CS).setDepth(3);
    sc.arcG = sc.add.graphics().setDepth(14);
    const top = topInset(), w = sc.scale.width;
    sc.sunkIcons = Array.from({ length: SINK_NEED }, (_, i) => sc.add.image(w / 2 + (i - (SINK_NEED - 1) / 2) * 52, 72 + top, 'w11_ship', 0).setScale(0.1).setScrollFactor(0).setDepth(101).setAlpha(0.45).setTint(0x404040));
  },
  move(sc, c, dt) {
    const p = sc.player; p.setVelocityX(0); p.x = 2.4 * TILE; p.setFlipX(false); p.facing = 1;
    sc.aimRep -= dt; const d = (c.left ? 1 : 0) - (c.right ? 1 : 0);
    if (!d) sc.aimRep = 0; else if (sc.aimRep <= 0) { sc.aimI = Phaser.Math.Clamp(sc.aimI + d, 0, 5); sc.aimRep = 170; SFX.tone(400 + sc.aimI * 60, 400 + sc.aimI * 60, 0.04, 'square', 0.03); }
    sc.cannon.setFrame(sc.aimI);
    sc.shotCd -= dt;
    if (c.jump && sc.shotCd <= 0) { if (!sc.charging) { sc.charging = true; sc.power = 0; } sc.power = Math.min(1, sc.power + dt / 1100); }
    else if (sc.charging) { sc.charging = false; fireBall(sc); }
    return true;
  },
  anim(sc, want) { if (/_(run|up|down)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    if (sc.won) { sc.arcG.clear(); return; }
    const cam = sc.cameras.main, R = cam.scrollX + sc.scale.width, g = sc.arcG; g.clear();
    // the dotted arc grows while the button is held
    if (sc.charging) {
      const [mx, my, a] = muzzle(sc.cannon, sc.aimI), v = 300 + sc.power * 460, n = 5 + Math.round(sc.power * 15);
      for (let i = 1; i <= n; i++) { const t = i * 0.08, x = mx + Math.cos(a) * v * t + 0.5 * sc.wind * t * t, y = my - Math.sin(a) * v * t + 0.5 * BALL_G * t * t; g.fillStyle(0x1c1420, 0.8); g.fillCircle(x, y, 7); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 4.5); }
    }
    // wind: the flag shows where it blows and how strong
    sc.windT -= dt; if (sc.windT <= 0) { sc.windT = 9000; sc.wind = Phaser.Utils.Array.GetRandom([-110, -50, 0, 50, 110]); sc.flagSpr.setFrame(Math.abs(sc.wind) > 80 ? 2 : sc.wind ? 1 : 0).setFlipX(sc.wind < 0); if (sc.wind < 0) sc.flagSpr.setOrigin(1 - 30 / 300, 290 / 300); else sc.flagSpr.setOrigin(30 / 300, 290 / 300); }
    // ships: one per lane, sail in, turn at our side, after a while sail away
    sc.shipT -= dt;
    if (sc.shipT <= 0) { sc.shipT = 1500; const free = [0, 1, 2].filter(li => !sc.ships.some(s => s.lane === li && !s.dead)); if (free.length) newShip(sc, Phaser.Utils.Array.GetRandom(free)); }
    for (const s of sc.ships) {
      if (s.dead) continue;
      s.life -= dt; if (s.life <= 0) s.dir = 1;
      else if (s.spr.x < 360 && s.dir < 0) s.dir = 1; else if (s.spr.x > R - 120 && s.dir > 0 && s.life > 0) s.dir = -1;
      s.spr.x += s.dir * s.v * dt / 1000; s.spr.y = LANES[s.lane].y + Math.sin(time / 500 + s.ph) * 3;
      s.spr.setFlipX(s.dir > 0); if (s.raft) s.spr.setFrame(Math.floor(time / 400) % 2);
      if (s.spr.x > R + 260) { s.gone = true; s.spr.destroy(); }
    }
    sc.ships = sc.ships.filter(s => !s.gone && !(s.dead && !s.spr.active));
    // enemy fire: a puff on the ship, then a glowing ball flies at our cannon
    sc.fireCd -= dt;
    const shooters = sc.ships.filter(s => !s.dead && !s.raft && s.lane > 0 && s.spr.x < R - 60);
    if (sc.fireCd <= 0 && shooters.length && sc.eballs.length < 1) {
      sc.fireCd = Phaser.Math.Between(6000, 9000); const s: Ship = Phaser.Utils.Array.GetRandom(shooters), T = 2.8, x0 = s.spr.x, y0 = s.spr.y - 60 * s.k, tx = sc.cannon.x, ty = GY9 - 40;
      sc.puff(x0, y0); SFX.noise(0.2, 0.08, 700);
      sc.eballs.push({ im: sc.add.sprite(x0, y0, 'w11_ball', 1).setScale(CS * 0.9).setDepth(15), vx: (tx - x0) / T, vy: (ty - y0 - 0.5 * 300 * T * T) / T, t: 0, T });
    }
    for (const e of sc.eballs) {
      e.t += dt / 1000; e.vy += 300 * dt / 1000; e.im.x += e.vx * dt / 1000; e.im.y += e.vy * dt / 1000; e.im.setFrame(Math.floor(time / 120) % 2);
      if (e.t >= e.T) { e.done = true; sc.puff(e.im.x, e.im.y); SFX.noise(0.3, 0.15, 400); sc.cameras.main.shake(150, 0.008); sc.hurt(-1); e.im.destroy(); }
    }
    // our balls
    for (const b of sc.pballs) {
      b.vx += sc.wind * dt / 1000; b.vy += BALL_G * dt / 1000; b.im.x += b.vx * dt / 1000; b.im.y += b.vy * dt / 1000;
      for (const e of sc.eballs) if (!e.done && Math.hypot(e.im.x - b.im.x, e.im.y - b.im.y) < 40) { e.done = true; b.done = true; sc.sparkle(e.im.x, e.im.y); SFX.play('check'); e.im.destroy(); }
      if (b.done) continue;
      if (b.vy > 0) for (const s of sc.ships) {
        if (s.dead) continue; const r = shipBox(s);
        if (b.im.x > r.l && b.im.x < r.r && b.im.y > r.t && b.im.y < r.b) {
          b.done = true; sc.puff(b.im.x, b.im.y);
          if (s.raft) { sc.hurt(0); sc.tweens.add({ targets: s.spr, angle: 10, yoyo: true, repeat: 2, duration: 90 }); }
          else if (--s.hp > 0) { s.spr.setFrame(2 + (3 - s.hp)); SFX.noise(0.2, 0.12, 600); sc.cameras.main.shake(100, 0.004); }
          else sinkShip(sc, s);
          break;
        }
      }
      if (!b.done && b.im.y > LANES[2].y + 30) { b.done = true; splash(sc, b.im.x, LANES[2].y + 20); }
      if (b.done) b.im.destroy();
    }
    sc.pballs = sc.pballs.filter(b => !b.done); sc.eballs = sc.eballs.filter(e => !e.done);
  },
  respawn(sc) { for (const e of sc.eballs || []) e.im.destroy(); sc.eballs = []; sc.player.setPosition(2.4 * TILE, GY9 - 10); },
};
function fireBall(sc: LvScene) {
  const [mx, my, a] = muzzle(sc.cannon, sc.aimI), v = 300 + sc.power * 460;
  sc.pballs.push({ im: sc.add.sprite(mx, my, 'w11_ball', 0).setScale(CS * 0.8).setDepth(15), vx: Math.cos(a) * v, vy: -Math.sin(a) * v });
  const f = sc.add.sprite(mx, my, 'w11_flash', 0).setOrigin(100 / 360, 170 / 300).setScale(CS * 0.8).setRotation(-a).setDepth(15);
  sc.tweens.add({ targets: f, alpha: 0, duration: 380, onComplete: () => f.destroy() });
  sc.player.play(sc.ak + '_attack', true); SFX.noise(0.35, 0.16, 500); sc.cameras.main.shake(90, 0.004); sc.shotCd = 450; sc.power = 0;
}
function buildLevel52() {
  const b = mk(26);
  b.ground(0, 6); b.ent('start', 2);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Морський бій') };
}

// ---------- 53: treasure island (dig at the X: a chest of gems or an angry crab) ----------
EXT_ENTS.pdig = (sc, x, y, e) => {
  const im = sc.add.sprite(x, y + 2, 'w11_dig', 0).setOrigin(0.5, 200 / 220).setScale(CS).setDepth(3);
  (sc.digs = sc.digs || []).push({ x, y, im, loot: e.loot, done: false });
};
function digUp(sc: LvScene, d: LvScene['digs'][number]) {
  d.done = true; d.im.setFrame(1); SFX.noise(0.2, 0.08, 1800); sc.puff(d.x - 20, d.y); sc.puff(d.x + 20, d.y);
  sc.time.delayedCall(350, () => {
    if (d.loot === 'crab') { const c = sc.spawnMob('pcrab', d.x, d.y - 10); if (c) { c.setVelocityY(-520); c.cd = 700; } SFX.tone(300, 700, 0.15, 'square', 0.05); return; }
    d.im.setFrame(2); SFX.play('win');
    const ch = sc.add.image(d.x, d.y, 'w11_chest', 1).setOrigin(0.5, 440 / 460).setScale(CS * 0.8).setDepth(4).setAlpha(0);
    sc.tweens.add({ targets: ch, alpha: 1, y: d.y - 20, duration: 350 });
    // the gems fly wide and high, so the hero standing at the X does not pick them all up before they are seen
    sc.banner(tr('Скарб! +{0} 💎', 7), 20);
    for (let i = 0; i < 7; i++) { const g = sc.dias.create(d.x, d.y - 40, 'diamond').setScale(0.42); g.body.setCircle(26, 14, 14); sc.tweens.add({ targets: g, x: d.x + (i - 3) * 48, y: d.y - 130 - (i % 2) * 40, duration: 550, ease: 'Quad.out', onComplete: () => g.body && g.refreshBody() }); }
  });
}
MODES.isle = {
  update(sc) {
    const p = sc.player; if (p.attacking <= 0 || !(p.body.blocked.down || p.body.touching.down)) return;
    for (const d of sc.digs || []) if (!d.done && Math.abs(p.x + (p.facing || 1) * 20 - d.x) < 60 && Math.abs(p.body.bottom - d.y) < 20) { digUp(sc, d); break; }
  },
};
function buildLevel53() {
  const b = mk(210), G = b.G;
  const cliff = (a: number, e: number, top: number) => { b.plat(a, e, top, '='); for (let y = top + 1; y < ROWS; y++) b.plat(a, e, y, 'S'); };
  const cave = (a: number, e: number) => b.ceil(a, e, 4, 'C');
  b.ground(0, 209); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('pdig', 14, G, { loot: 'chest' }); b.ent('pcrab', 22); b.plat(26, 29, 5, '='); b.gems(26, 29, 4);
  b.pool(33, 36, 'W', G); b.gems(33, 36, 6); b.ent('check', 40);
  cliff(44, 56, 6); b.ent('pdig', 50, 6, { loot: 'crab' }); b.ent('pgull', 52, 2); b.gems(58, 62, 7);
  cave(64, 82); b.ent('pfish', 70); b.ent('pdig', 76, G, { loot: 'chest' }); b.ent('check', 86);
  b.pool(89, 92, 'W', G); b.plat(90, 91, 6, 'D'); b.ent('pcrab', 98); cliff(102, 108, 6); b.plat(111, 114, 3, '='); b.gems(111, 114, 2); b.ent('pdig', 112, 3, { loot: 'chest' });
  cliff(116, 120, 6); b.ent('pgull', 124, 2); b.ent('pdig', 128, G, { loot: 'crab' }); b.ent('check', 134);
  cave(138, 156); b.ent('pfish', 144); b.ent('pdig', 150, G, { loot: 'chest' }); b.ent('pcrab', 160);
  b.pool(164, 167, 'W', G); b.gems(164, 167, 6); b.ent('check', 172); cliff(176, 186, 6); b.ent('pdig', 182, 6, { loot: 'crab' }); b.ent('pfish', 192);
  b.ent('pdig', 198, G, { loot: 'chest' }); b.ent('end', 205);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Острів скарбів') };
}

// ---------- 54: fired from the cannon (new: step into the cannon, it swings its barrel, jump = fire; land on the next ship) ----------
const SHOT_V = 900;
EXT_ENTS.pcannon = (sc, x, y) => { const spr = sc.add.sprite(x, y, 'w11_cannon', 0).setOrigin(240 / 700, 600 / 620).setScale(CS).setDepth(9); (sc.cannons = sc.cannons || []).push({ x, y, spr }); };
EXT_ENTS.pring = (sc, x, y) => { const im = sc.add.sprite(x, y + 6, 'w11_ring', 0).setOrigin(0.5, 60 / 80).setScale(CS).setDepth(2); (sc.rings = sc.rings || []).push({ x, y, im }); };
// in flight the hero spins round the middle of the body, not round the feet: the origin moves there, the body stays put
function ballPivot(p: GameHero & { ballPivot?: boolean }, on: boolean) {
  if (!!p.ballPivot === on) return; p.ballPivot = on; const d = (335 - 237) * p.scaleY;
  p.setOrigin(0.5, (on ? 237 : 335) / 350).setPosition(p.x, p.y + (on ? -d : d)); if (!on) p.setAngle(0);
}
MODES.launch = {
  create(sc) { sc.inCannon = null; sc.flyBall = false; sc.canCd = 0; sc.aimT = 0; sc.aimI = 0; sc.trailT = 0; },
  move(sc, c, dt) {
    const p = sc.player;
    if (sc.inCannon) {
      const C = sc.inCannon; p.setVelocity(0, 0); p.setPosition(C.x, C.y - 10); p.inv = Math.max(p.inv, 100);
      sc.aimT += dt; const k = Math.floor(sc.aimT / 260) % 10; sc.aimI = k < 6 ? k : 10 - k; C.spr.setFrame(sc.aimI);
      if (c.jump && !sc.jumpHeld) {
        const [mx, my, a] = muzzle(C.spr, sc.aimI); sc.inCannon = null; sc.flyBall = true; sc.canCd = 900;
        p.setVisible(true); p.body.setAllowGravity(true); p.setPosition(mx, my + 40); ballPivot(p, true); p.setVelocity(Math.cos(a) * SHOT_V, -Math.sin(a) * SHOT_V);
        const f = sc.add.sprite(mx, my, 'w11_flash', 0).setOrigin(100 / 360, 170 / 300).setScale(CS * 0.8).setRotation(-a).setDepth(15);
        sc.tweens.add({ targets: f, alpha: 0, duration: 400, onComplete: () => f.destroy() }); SFX.noise(0.4, 0.18, 450); sc.cameras.main.shake(120, 0.006);
      }
      return true;
    }
    return sc.flyBall;
  },
  anim(sc) { if (sc.flyBall) return sc.ak + '_up'; },
  update(sc, dt, time) {
    const p = sc.player; sc.canCd -= dt;
    for (const r of sc.rings || []) r.im.setFrame(Math.floor(time / 300) % 2);
    if (sc.flyBall) {
      p.angle += 450 * dt / 1000; stompCheck(sc, dt);
      sc.trailT -= dt; if (sc.trailT <= 0) { sc.trailT = 50; const c = sc.add.circle(p.x, p.y - 40, 9, 0xf0eee8, 0.8).setDepth(9); sc.tweens.add({ targets: c, alpha: 0, scale: 1.8, duration: 380, onComplete: () => c.destroy() }); }
      if (p.body.blocked.down) {
        sc.flyBall = false; ballPivot(p, false); p.setVelocityX(0); sc.puff(p.x, p.y); SFX.play('jump');
        const r = (sc.rings || []).find(r => Math.abs(p.x - r.x) < 70 && Math.abs(p.y - r.y) < 30); if (r) { sc.sparkle(r.x, r.y - 30); SFX.play('check'); }
      } else if (p.y > WORLD_H - 30 && !sc.respawning) {
        // a miss: a splash, then back into the last cannon, no heart lost
        splash(sc, p.x, WORLD_H - 40); sc.flyBall = false; ballPivot(p, false);
        const C = sc.lastCannon; if (C) { sc.cameras.main.flash(200, 120, 200, 230); p.setPosition(C.x, C.y - 10); p.setVelocity(0, 0); sc.canCd = 0; }
      }
      return;
    }
    if (sc.inCannon || sc.canCd > 0 || !(p.body.blocked.down || p.body.touching.down)) return;
    for (const C of sc.cannons || []) if (Math.abs(p.x - C.x) < 34 && Math.abs(p.y - C.y) < 20) {
      sc.inCannon = C; sc.lastCannon = C; sc.aimT = 0; p.setVisible(false); p.body.setAllowGravity(false); SFX.tone(300, 600, 0.15, 'square', 0.05); sc.puff(C.x, C.y); break;
    }
  },
  respawn(sc) { const p = sc.player; sc.inCannon = null; sc.flyBall = false; ballPivot(p, false); p.setVisible(true); p.body.setAllowGravity(true); sc.canCd = 500; },
};
function buildLevel54() {
  const b = mk(200);
  const ships = [[0, 16, 9], [27, 36, 8], [47, 58, 9], [69, 78, 7], [90, 102, 9], [113, 121, 8], [133, 146, 9], [155, 166, 8], [178, 199, 9]];
  ships.forEach(([a, e, top], i) => {
    b.ground(a, e, '#', top);
    if (i < ships.length - 1) b.ent('pcannon', e - 1, top);
    if (i > 0) { b.ent('check', a + 1, top); b.ent('pring', a + 5, top); }
  });
  b.ent('start', 3); b.gems(5, 9, 7); b.ent('pcrab', 9);
  b.ent('pgull', 22, 2); b.gems(19, 24, 4); b.ent('pfish', 33, 8); b.ent('pcrab', 54, 9); b.gems(62, 66, 3); b.ent('pgull', 85, 2);
  b.ent('pfish', 97, 9); b.gems(106, 110, 4); b.ent('pcrab', 118, 8); b.ent('pgull', 128, 2); b.ent('pfish', 141, 9); b.gems(149, 155, 4);
  b.ent('pcrab', 163, 8); b.ent('pcrab', 186, 9); b.gems(184, 190, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Постріл з гармати') };
}

// ---------- 55: Капітан Восьминіг (boss) ----------
// Attacks in turn: four sabres (a red glow on the deck first), barrels thrown along the deck, an ink cloud over the screen,
// and the tilt (tentacles grab the rail, the deck tips, everything slides away). After each attack he gets dizzy:
// only then does he take hits. Half health: red face, faster, two barrels.
function buildLevel55() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('pcrab', 18); b.plat(24, 27, 5, 'H'); b.gems(24, 27, 4); b.ent('check', 32); b.ent('pfish', 42); b.ent('pgull', 50, 3);
  b.ent('chest', 58); b.ent('check', 66); b.ent('pcrab', 74); b.ent('pfish', 86); b.plat(92, 95, 5, 'H'); b.gems(92, 95, 4); b.ent('check', 102);
  b.ent('octo', 133);
  b.ent('end', 146);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Капітан Восьминіг'), arena: { x0: 110, x1: 140, trigger: 113 } };
}
const OC_F = { idle: 0, idle2: 1, swipe: 2, throw: 3, ink: 4, dizzy: 5 };
EXT_ENTS.octo = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w11_octo', 0).setScale(CS).setDepth(8).setOrigin(0.5, 1110 / 1150);
  k.body.setAllowGravity(false); k.body.setSize(180, 420).setOffset(235, 130); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'octo', name: tr('КАПІТАН ВОСЬМИНІГ'), intro: tr('Капітан Восьминіг!'), hp: 16, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => octoUpdate(sc, k, dt, time);
  k.bossKill = () => { octoClear(sc); bossDown(sc, k, tr('Капітана переможено!')); };
  k.bossReset = () => { octoClear(sc); k.state = 'sleep'; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
  sc.events.once('shutdown', () => camReset(sc));
};
function octoClear(sc: LvScene) {
  if (sc.ocG) sc.ocG.clear(); for (const o of sc.ocFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.ocFx = []; camReset(sc);
  sc.mobs.getChildren().filter((m: GameMob) => m.type === 'pbarrel').forEach((m: GameMob) => m.destroy());
}
const ocFx = <T extends OcFx>(sc: LvScene, o: T): T & OcFx => { (sc.ocFx = sc.ocFx || []).push(o); return o; };
function octoUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, gy = GY9, x0 = A.x0 * TILE, x1 = A.x1 * TILE;
  if (!sc.ocG) sc.ocG = sc.add.graphics().setDepth(7);
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; k.setTint(0xffb8b8); sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  const g = sc.ocG, fast = k.ph2 ? 0.75 : 1; k.t -= dt;
  if (k.state !== 'dizzy') k.graceUntil = time + 60;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1200; k.cyc = 0; }
  if (k.state === 'idle') {
    const tx = Phaser.Math.Clamp(p.x + 300, x0 + 400, x1 - 160);
    k.setVelocity((tx - k.x) * 0.6, 0); k.setFrame(Math.floor(time / 400) % 2 ? OC_F.idle2 : OC_F.idle);
    if (k.t <= 0) {
      k.setVelocity(0, 0); const a = k.cyc++ % 4;
      if (a === 0) { k.state = 'swipe'; k.t = 1150 * fast; k.hit = false; const sd = Math.sign(p.x - k.x) || -1; k.zone = sd < 0 ? [k.x - prOff(640), k.x - prOff(80)] : [k.x + prOff(80), k.x + prOff(640)]; SFX.tone(500, 300, 0.3, 'sawtooth', 0.04); }
      else if (a === 1) { k.state = 'throw'; k.t = 1500 * fast; k.setFrame(OC_F.throw); for (let i = 0; i < (k.ph2 ? 2 : 1); i++) sc.time.delayedCall(350 + i * 550, () => { if (k.alive && sc.bossOn) { const sd = Math.sign(sc.player.x - k.x) || -1; rollBarrel(sc, k.x + sd * prOff(300), sd, 300); SFX.noise(0.15, 0.08, 900); } }); }
      else if (a === 2) octoInk(sc, k);
      else octoTilt(sc, k);
    }
  } else if (k.state === 'swipe') {
    // the red glow shows where the four sabres land; then the swing
    k.setVelocity(0, 0); g.clear(); const el = 1150 * fast - k.t, warn = 750 * fast, [za, zb] = k.zone;
    if (el < warn) { k.setFrame(OC_F.idle); g.fillStyle(0xff3a2a, 0.25 + 0.25 * Math.sin(time / 50)); g.fillRect(za, gy - 14, zb - za, 14); g.fillStyle(0xff3a2a, 0.12); g.fillRect(za, gy - 120, zb - za, 106); }
    else { k.setFrame(OC_F.swipe); if (!k.hit) { k.hit = true; SFX.play('swing'); sc.cameras.main.shake(120, 0.006); if (p.x > za && p.x < zb && p.body.bottom > gy - 160) sc.hurt(-1); } }
    if (k.t <= 0) { g.clear(); octoDizzy(sc, k); }
  } else if (k.state === 'throw' || k.state === 'ink' || k.state === 'tilt') {
    k.setVelocity(0, 0);
    if (k.state === 'tilt' && !sc.respawning) p.x -= 130 * dt / 1000;
    if (k.t <= 0) { if (k.state === 'tilt') { tiltCam(sc, 0); for (const o of sc.ocFx || []) if (o.tent) sc.tweens.add({ targets: o, y: o.y + 200, duration: 400 }); } octoDizzy(sc, k); }
  } else if (k.state === 'dizzy') {
    k.setVelocity(0, 0); k.setFrame(OC_F.dizzy);
    if (k.t <= 0) { k.state = 'idle'; k.t = 1100 * fast; }
  }
  if (k.state !== 'dizzy') k.graceUntil = time + 60;
}
function octoDizzy(sc: LvScene, k: GameMob) { k.state = 'dizzy'; k.t = k.ph2 ? 1700 : 2300; k.graceUntil = 0; SFX.play('check'); }
// an ink cloud (or two) sits over the arena for a while: it hides the view, it does not hurt
function octoInk(sc: LvScene, k: GameMob) {
  k.state = 'ink'; k.t = 1200; k.setFrame(OC_F.ink); SFX.tone(200, 110, 0.6, 'sine', 0.06);
  const cam = sc.cameras.main, w = sc.scale.width;
  for (let i = 0; i < (k.ph2 ? 2 : 1); i++) {
    const c = ocFx(sc, sc.add.image(cam.scrollX + w * (0.3 + i * 0.35 + Math.random() * 0.1), 180 + i * 90, 'w11_ink').setScale(CS * 1.6).setDepth(16).setAlpha(0));
    sc.tweens.add({ targets: c, alpha: 0.95, duration: 350, delay: 300 + i * 300, hold: 2600, yoyo: true, onComplete: () => c.destroy() });
  }
}
// tentacles from the sea grab the rail on the left: the deck tips that way and the hero slides
function octoTilt(sc: LvScene, k: GameMob) {
  k.state = 'tilt'; k.t = 2800; k.setFrame(OC_F.idle); SFX.noise(0.5, 0.1, 300);
  const x0 = sc.L.arena!.x0 * TILE;
  for (const dx of [60, 160]) { const t = ocFx(sc, sc.add.sprite(x0 + dx, WORLD_H + 200, 'w11_tent', 0).setOrigin(380 / 560, 510 / 520).setScale(CS * 1.2).setDepth(12)); t.tent = true; sc.tweens.add({ targets: t, y: GY9 + 40, duration: 450, ease: 'Back.out' }); }
  sc.time.delayedCall(450, () => { if (k.state === 'tilt') { tiltCam(sc, -1); rollBarrel(sc, sc.cameras.main.scrollX + sc.scale.width + 40, -1, 280); } });
}

// ================= registry: world 11 =================
const seaLevel = (o: Pick<LvLevel, 'build' | 'music'> & Partial<LvLevel>): LvLevel => ({ medal: [120, 170, 230], lazy: W11, tiles: DECK, bg: [['w11_deck', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: pirateChest, look: SEA_LOOK, ckTile: 'w11_crate', ...o });
defLevel(51, seaLevel({ name: tr('Палуба в шторм'), build: buildLevel51, mode: 'storm', music: 'music_level1', winText: tr('Шторм минув!') }));
defLevel(52, seaLevel({ name: tr('Морський бій'), build: buildLevel52, mode: 'battle', bg: [['w11_bsea', 0, 0]], medal: [70, 100, 140], music: 'music_level2', winText: tr('Флот потоплено!') }));
defLevel(53, seaLevel({ name: tr('Острів скарбів'), build: buildLevel53, mode: 'isle', tiles: ISLE, bg: [['w11_isle', 0, 0.25]], music: 'music_level3', winText: tr('Скарб знайдено!') }));
defLevel(54, seaLevel({ name: tr('Постріл з гармати'), build: buildLevel54, mode: 'launch', bg: [['w11_sea', 0, 0.2]], medal: [90, 130, 180], music: 'music_level4', winText: tr('Долетіли!') }));
defLevel(55, seaLevel({ name: tr('Капітан Восьминіг'), build: buildLevel55, music: 'music_level5', medal: [150, 210, 290], winText: tr('Море врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    airIcon2: Phaser.GameObjects.Image;
    arcG: Phaser.GameObjects.Graphics;
    cannons: Cannon[];
    digs: { x: number; y: number; im: Phaser.GameObjects.Sprite; loot: string | undefined; done: boolean; }[];
    eballs: EBall[];
    flagSpr: Phaser.GameObjects.Sprite;
    holdTint: Phaser.GameObjects.Rectangle;
    inCannon: Cannon | null;
    lastCannon: Cannon;
    ocFx: OcFx[];
    ocG: Phaser.GameObjects.Graphics;
    pballs: PBall[];
    pbubs: { im: Phaser.GameObjects.Sprite; back: number; }[];
    pladders: { x: number; y0: number; room: number | undefined; }[];
    rings: { x: number; y: number; im: Phaser.GameObjects.Sprite }[];
    ships: Ship[];
    sunkIcons: Phaser.GameObjects.Image[];
    tiltIcon: Phaser.GameObjects.Image;
    aimI: number;
    aimRep: number;
    aimT: number;
    canCd: number;
    charging: boolean;
    fireCd: number;
    flyBall: boolean;
    power: number;
    shipT: number;
    shotCd: number;
    sunk: number;
    tiltDir: number;
    tiltS: string;
    tiltT: number;
    trailT: number;
    wind: number;
    windT: number;
  }
  interface GameMob {
    carry: boolean;
    dcd: number;
    dive: null | { x: number; y: number; };
    rollV: number;
    up: boolean;
    zone: number[];
  }
}

// state this file keeps on the level scene and on mobs
declare module '../../engine/game' {
  interface Game {
    inHold: number;
  }
}
