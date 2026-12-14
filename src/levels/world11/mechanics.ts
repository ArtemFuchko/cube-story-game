// World 11 mechanics: the tipping deck and the flooded hold, the sea battle, digging for treasure, the hero fired from a cannon.
import { CS, H, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { splash, stompCheck } from '../shared/combat';
import { camUp, topInset } from '../../ui/ui';
import type { GameHero } from '../../engine/game';
import { bubbleAt } from '../world2/mechanics';

MODE_KEYS.push('tiltS', 'tiltT', 'tiltDir', 'inHold', 'pbubs', 'pladders', 'holdTint', 'tiltIcon', 'airIcon2', 'cannon', 'aimI', 'aimRep', 'power', 'charging',
  'pballs', 'ships', 'eballs', 'sunk', 'sunkIcons', 'wind', 'windT', 'flagSpr', 'arcG', 'shipT', 'fireCd', 'shotCd', 'inCannon', 'flyBall', 'canCd', 'cannons',
  'rings', 'trailT', 'aimT', 'digs', 'ocFx', 'ocG', 'lastCannon');
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
export const prOff = (d: number) => d * 0.5 * CS;
export const GY9 = 9 * TILE;

// the deck tips: rotate the camera a little and zoom in, so the corners never show the empty space
export function tiltCam(sc: LvScene, dir: number) {
  const cam = sc.cameras.main; sc.tweens.killTweensOf(cam);
  sc.tweens.add({ targets: cam, rotation: dir * 0.045, zoom: dir ? 1.09 : 1, duration: dir ? 450 : 350, ease: 'Sine.inOut' });
}
export function camReset(sc: LvScene) { const cam = sc.cameras.main; if (!cam) return;   // on scene shutdown the camera is already gone
  sc.tweens.killTweensOf(cam); cam.setRotation(0); cam.setZoom(1); }
// a barrel that rolls along the deck: a mob, so a sword hit breaks it and touching it hurts
export function rollBarrel(sc: LvScene, x: number, dir: number, v = 240) {
  const m = sc.spawnMob('pbarrel', x, GY9 - 2); if (!m) return null;
  m.dir = dir; m.rollV = v; return m;
}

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
    inHold: number;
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
    rollV: number;
  }
}
