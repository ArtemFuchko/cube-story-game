// World 18 foes: geese, training dummies, catapults and lions.
import { MOBS, SFX } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { rmSpr } from './mechanics';
import type { RmFx } from './mechanics';

// ---------- foes ----------
// goose: waddles near home; when the hero comes close it honks, then runs at him and nips
MOBS.goose = { tex: 'w18_goose', body: [60, 100, 120, 100], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.st = 'walk'; m.t = 0; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 300 && Math.abs(p.y - m.y) < 120, now = sc.time.now; m.t -= dt;
    if (m.st === 'walk') {
      if (m.x < m.homeX - 110) m.dir = 1; else if (m.x > m.homeX + 110) m.dir = -1;
      if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
      m.setVelocityX(m.dir * 55); m.setFrame(Math.floor(now / 140) % 4);
      if (near && m.t <= 0) { m.st = 'honk'; m.t = 520; m.dir = Math.sign(dx) || m.dir; SFX.tone(520, 380, 0.12, 'square', 0.05); }
    } else if (m.st === 'honk') { m.setVelocityX(0); m.setFrame(4 + (Math.floor(now / 110) % 2)); if (m.t <= 0) { m.st = 'run'; m.t = 1300; } }
    else { if (m.body.blocked.left || m.body.blocked.right) m.t = 0; m.setVelocityX(m.dir * 230); m.setFrame(6 + (Math.floor(now / 80) % 2)); if (m.t <= 0) { m.st = 'walk'; m.t = 1000; } }
    m.setFlipX(m.dir < 0);
  } };
// training dummy: hops at the hero on its post and swings its wooden sword (a short wind-up first)
MOBS.dummy = { tex: 'w18_dummy', body: [60, 110, 90, 260], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = 400; m.st = 'idle'; m.t = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 340 && Math.abs(p.y - m.y) < 140, ground = m.body.blocked.down; m.hopT -= dt; m.t -= dt;
    if (near) m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0);
    if (m.st === 'wind') { m.setVelocityX(0); m.setFrame(1); if (m.t <= 0) { m.st = 'hit'; m.t = 280; SFX.tone(900, 300, 0.08, 'square', 0.05);
      if (Math.abs(dx) < 110 && Math.sign(dx) === m.dir && Math.abs(p.y - m.y) < 100) sc.hurt(m.dir); } return; }
    if (m.st === 'hit') { m.setFrame(2); if (m.t <= 0) { m.st = 'idle'; m.hopT = 700; } return; }
    m.setFrame(0);
    if (ground) { m.setVelocityX(0); if (near && Math.abs(dx) < 100) { m.st = 'wind'; m.t = 700; } else if (near && m.hopT <= 0) { m.hopT = 650; m.setVelocity(m.dir * 140, -260); } }
  } };
// mini catapult: stands still and lobs melons at the spot where the hero is; a shadow grows where one lands
MOBS.catapult = { tex: 'w18_catapult', body: [90, 150, 140, 120], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.t = 1200 + Math.random() * 800; m.st = 'load'; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.setVelocityX(0); m.t -= dt; m.setFlipX(dx > 0);
    if (m.st === 'load') { m.setFrame(0); if (m.t <= 0 && Math.abs(dx) < 720 && Math.abs(dx) > 70) { m.st = 'wind'; m.t = 360; SFX.tone(240, 160, 0.2, 'sawtooth', 0.03); } }
    else if (m.st === 'wind') { m.setFrame(1); if (m.t <= 0) { m.st = 'shot'; m.t = 500; rmMelon(sc, m.x + (dx > 0 ? 40 : -40), m.y - 90, p.x); } }
    else { m.setFrame(2); if (m.t <= 0) { m.st = 'load'; m.t = 3200; } }
  } };
function rmMelon(sc: LvScene, x: number, y: number, tx: number) {
  const gy = sc.groundBelow(tx, sc.player.y - 40), T = 1.05, G = 1200, vx = (tx - x) / T, vy = (gy - 20 - y) / T - 0.5 * G * T;
  const im = rmSpr(sc, x, y, 'w18_melon').setDepth(13), sh = sc.add.rectangle(tx, gy - 4, 30, 10, 0x3a2a20, 0.3).setDepth(7);
  sc.tweens.add({ targets: sh, scaleX: 2.2, alpha: 0.7, duration: T * 1000 });
  (sc.rmFx = sc.rmFx || []).push({ kind: 'melon', im, sh, vx, vy, G, tx, gy, life: T * 1000 });
  SFX.tone(400, 700, 0.12, 'sine', 0.04);
}
// stone lion: a statue in the tunnels; it does not bite, it spits a jet of water that pushes the hero back
MOBS.lion = { tex: 'w18_lion', body: [20, 120, 250, 160], hp: 2, speed: 0, rate: 4,
  init(sc, m) {
    m.anims.stop(); m.harmless = true; m.st = 'idle'; m.t = 1200; m.face = (sc.spawnEnt && sc.spawnEnt.dir) || -1;
    if (m.face < 0) { m.setFlipX(true); const B = MOBS.lion.body; m.body.setOffset(530 - B[0] - B[2], B[1]); }
  },
  upd(sc, m, dt) {
    const p = sc.player; m.setVelocityX(0); m.t -= dt;
    if (m.st === 'idle') { m.setFrame(0); if (m.t <= 0) { m.st = 'spit'; m.t = 1500; SFX.noise(0.3, 0.05, 2400); } return; }
    m.setFrame(1 + (Math.floor(sc.time.now / 90) % 2));
    const mouth = m.x + m.face * 20, far = m.x + m.face * 210, lo = Math.min(mouth, far), hi = Math.max(mouth, far);
    if (p.x > lo && p.x < hi && Math.abs(p.y - 55 - (m.y - 78)) < 60) { p.x += m.face * 420 * dt / 1000; if (Math.random() < 0.2) sc.puff(p.x - m.face * 20, p.y - 60); }
    if (m.t <= 0) { m.st = 'idle'; m.t = 1900; }
  } };

declare module '../../engine/game' {
  interface Game {
    rmFx: RmFx[];
  }
}
