// World 9 mechanics: Sava's rocket, the moon, the jetpack and the gravity pads of the station.
import { CS, GRAV, JUMP, RUN, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { clearShots, mountUp, updateShots } from '../shared/combat';

MODE_KEYS.push('gpads', 'flipG', 'flipCd', 'fuel', 'fuelIcon', 'jetImg', 'jetOn', 'fuelOrbs', 'krG', 'krFx');
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
export const spOff = (d: number) => d * 0.5 * CS;

// ---------- 41: Sava's rocket (the fly mode without lightning; the rocket can't shoot) ----------
EXT_ENTS.rocket = (sc, x, y) => {
  const s = sc.add.sprite(x, y - 60, 'w9_rocket', 0).setScale(CS).setOrigin(860 / 1400, 260 / 560).setDepth(9); sc.mount = s;
  sc.tweens.add({ targets: s, y: s.y - 10, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
};
// the hero's feet sit at (94, 92) of the rocket's studio drawing; the hull and the wing hide his legs, the clear cockpit shows his head
// len: the rocket is drawn 18% shorter than baked; its origin is mirrored with the flip so the seat stays under the hero
const ROCKET_SEAT = { c: 0.72, dx: -spOff(188), dy: -spOff(184), len: 0.82 };
MODES.rocket = {
  create(sc) { MODES.fly.create!(sc); },
  move(sc, c, dt, time, onGround) { return MODES.fly.move!(sc, c, dt, time, onGround); },
  anim(sc, want) { if (sc.flying && /_(run|idle|up|down|crawl|slide|attack)$/.test(want)) return sc.ak + '_idle'; },
  attack(sc) { return !!sc.flying; },
  update(sc, dt, time) {
    const p = sc.player;
    if (!sc.flying && sc.mount && Math.abs(p.x - sc.mount.x) < 120 && Math.abs(p.y - sc.mount.y) < 130) mountUp(sc, true);
    sc.flourishT = 1e9;
    MODES.fly.update!(sc, dt, time);
    if (sc.flying) {
      const fr = p.frame, d = p.flipX ? -1 : 1; p.setCrop(0, 0, fr.width, fr.height * ROCKET_SEAT.c);
      const S = ROCKET_SEAT, ox = 860 / 1400;
      sc.mount.setScale(CS * S.len, CS).setOrigin(d < 0 ? 1 - ox : ox, 260 / 560).setPosition(p.x + S.dx * S.len * d, p.y + S.dy).setFlipX(p.flipX).setDepth(11).setFrame(Math.floor(time / 80) % 2);
    }
  },
  respawn(sc) { MODES.fly.respawn!(sc); },
};

// ---------- 42: the moon (low gravity, no banner) ----------
MODES.moon = {
  create(sc) { sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.62); },
  update(sc, dt) { if (!sc.bossOn) updateShots(sc, dt); },
  respawn(sc) { clearShots(sc); },
};

// ---------- 43: jetpack (new mechanic) ----------
// hold jump in the air: the pack lifts the hero while there is fuel; the icon top-left shows 4 bars;
// standing on a platform refills it slowly, a green orb fills it at once (and comes back later)
const FUEL_MAX = 100, FUEL_USE = 30, FUEL_REFILL = 70, JET_PUSH = 1900, JET_MAXUP = 300;
EXT_ENTS.orb = (sc, x, y) => {
  const im = sc.add.sprite(x, y - TILE / 2, 'w9_orb', 0).setScale(CS * 0.7).setDepth(6);
  sc.tweens.add({ targets: im, y: im.y - 8, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
  (sc.fuelOrbs = sc.fuelOrbs || []).push({ im, back: 0 });
};
function jetUi(sc: LvScene) {
  if (!sc.jetImg) sc.jetImg = sc.add.sprite(0, 0, 'w9_jet', 0).setOrigin(80 / 160, 130 / 360).setScale(CS).setDepth(9);
  if (!sc.fuelIcon) sc.fuelIcon = sc.add.sprite(36, 150, 'w9_fuel', 4).setScrollFactor(0).setScale(0.62).setDepth(60);
}
MODES.jet = {
  create(sc) { sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.55); sc.fuel = FUEL_MAX; jetUi(sc); },
  move(sc, c, dt, time, onGround) {
    const p = sc.player; sc.jetOn = false;
    if (onGround) { sc.fuel = Math.min(FUEL_MAX, sc.fuel + FUEL_REFILL * dt / 1000); return false; }
    // the first press is a normal jump (handled by the game); holding it after that lights the pack
    if (c.jump && sc.fuel > 0) {
      sc.jetOn = true; sc.fuel = Math.max(0, sc.fuel - FUEL_USE * dt / 1000);
      p.setVelocityY(Math.max(-JET_MAXUP, p.body.velocity.y - JET_PUSH * dt / 1000));
      if (p.y < 150) p.setVelocityY(Math.max(0, p.body.velocity.y));   // the head stays below the HUD
      if (time - (sc.jetSnd || 0) > 160) { sc.jetSnd = time; SFX.noise(0.08, 0.03, 900); }
    }
    return false;
  },
  update(sc, dt, time) {
    const p = sc.player; jetUi(sc); if (!sc.bossOn) updateShots(sc, dt);
    const d = p.flipX ? -1 : 1;
    sc.jetImg.setPosition(p.x - d * spOff(60), p.y - spOff(240)).setFlipX(p.flipX).setFrame(sc.jetOn ? 1 + (Math.floor(time / 60) % 2) : 0).setVisible(p.visible);
    const bars = Math.ceil(sc.fuel / (FUEL_MAX / 4) - 0.01);
    sc.fuelIcon.setFrame(Phaser.Math.Clamp(bars, 0, 4)).setAlpha(bars <= 1 && Math.floor(time / 150) % 2 ? 0.45 : 1);
    for (const o of sc.fuelOrbs || []) {
      if (o.back > 0) { o.back -= dt; if (o.back <= 0) { o.im.setVisible(true).setAlpha(0.2); sc.tweens.add({ targets: o.im, alpha: 1, duration: 300 }); } continue; }
      o.im.setFrame(Math.floor(time / 200) % 2);
      if (Math.abs(p.x - o.im.x) < 46 && Math.abs(p.y - 50 - o.im.y) < 60) { sc.fuel = FUEL_MAX; o.back = 5000; o.im.setVisible(false); SFX.play('check'); sc.sparkle(o.im.x, o.im.y); }
    }
  },
  respawn(sc) { clearShots(sc); sc.fuel = FUEL_MAX; },
};

// ---------- 44: gravity pads on the station (new mechanic) ----------
// a floor pad (arrow up) sends the hero to the ceiling, a ceiling pad (arrow down) brings him back.
// Upside down: the sprite turns 180° around the feet, the body box moves below the feet, gravity points up.
EXT_ENTS.gpad = (sc, x, y, e) => {
  const up = !e.ceil, py = up ? y : (e.row) * TILE;
  const im = sc.add.sprite(x, py, 'w9_grav', 0).setScale(CS).setOrigin(0.5, up ? 1 : 0).setFlipY(!up).setDepth(3);
  (sc.gpads = sc.gpads || []).push({ x, y: py, up, im });
};
const P_OFF = [175, 140], P_FLIP_OFF = [175, 335];
function setFlip(sc: LvScene, on: boolean) {
  const p = sc.player; sc.flipG = on; sc.flipCd = 600;
  p.body.setGravityY(on ? -2 * sc.physics.world.gravity.y : 0);
  p.setAngle(on ? 180 : 0); p.body.setOffset(...(on ? P_FLIP_OFF : P_OFF) as [number, number]);
  p.setFlipX(on ? (p.facing || 1) > 0 : (p.facing || 1) < 0);
  p.y += on ? -p.body.height : p.body.height; p.setVelocityY(on ? -120 : 120);
}
MODES.station = {
  create(sc) { sc.flipG = false; sc.flipCd = 0; },
  move(sc, c, dt, time) {
    if (!sc.flipG) return false;
    const p = sc.player, onCeil = p.body.blocked.up || p.body.touching.up, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    p.setVelocityX(vx * RUN);
    if (vx) { p.facing = vx; p.setFlipX(vx > 0); }
    if (c.jump && onCeil && !sc.jumpHeld) { p.setVelocityY(JUMP); sc.jumpHeld = true; SFX.play('jump'); }
    if (!c.jump && p.body.velocity.y > 200) p.setVelocityY(p.body.velocity.y * 0.85);
    return true;
  },
  // upside down the sword would swing at the empty corridor below the feet, so there is no swing
  attack(sc) { return !!sc.flipG; },
  anim(sc, want) {
    if (!sc.flipG || /_hurt$/.test(want)) return;
    const p = sc.player, onCeil = p.body.blocked.up || p.body.touching.up;
    if (!onCeil) return p.body.velocity.y > 0 ? sc.ak + '_up' : sc.ak + '_down';
    return Math.abs(p.body.velocity.x) > 10 ? sc.ak + '_run' : sc.ak + '_idle';
  },
  update(sc, dt, time) {
    const p = sc.player; if (!sc.bossOn) updateShots(sc, dt);
    sc.flipCd = Math.max(0, (sc.flipCd || 0) - dt);
    for (const g of sc.gpads || []) g.im.setFrame(Math.floor(time / 300) % 2);
    if (sc.flipCd <= 0 && !sc.respawning) for (const g of sc.gpads || []) {
      if (Math.abs(p.x - g.x) > 34) continue;
      if (g.up && !sc.flipG && (p.body.blocked.down || p.body.touching.down) && Math.abs(p.body.bottom - g.y) < 12) { setFlip(sc, true); SFX.tone(400, 1100, 0.25, 'sine', 0.06); sc.cameras.main.flash(150, 169, 140, 255); break; }
      if (!g.up && sc.flipG && (p.body.blocked.up || p.body.touching.up) && Math.abs(p.body.top - g.y) < 12) { setFlip(sc, false); SFX.tone(1100, 400, 0.25, 'sine', 0.06); sc.cameras.main.flash(150, 169, 140, 255); break; }
    }
    // falling up out of a hole in the ceiling is the same as falling into a pit
    if (sc.flipG && p.y < -80 && !sc.respawning) sc.fallOut(false);
  },
  respawn(sc) { clearShots(sc); if (sc.flipG) { setFlip(sc, false); sc.player.setPosition(sc.spawn.x, sc.spawn.y - 20); sc.player.setVelocity(0, 0); } },
};

declare module '../../engine/game' {
  interface Game {
    fuelIcon: Phaser.GameObjects.Sprite;
    fuelOrbs: { im: Phaser.GameObjects.Sprite; back: number; }[];
    gpads: { x: number; y: number; up: boolean; im: Phaser.GameObjects.Sprite; }[];
    jetImg: Phaser.GameObjects.Sprite;
    flipCd: number;
    flipG: boolean;
    fuel: number;
    jetOn: boolean;
    jetSnd: number;
  }
}
