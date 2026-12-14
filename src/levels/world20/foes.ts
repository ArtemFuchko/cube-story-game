// World 20 foes: frogs, octopuses, otters and pelicans.
import { MOBS, SFX } from '../../engine/core';

import { shoot } from '../shared/combat';
import { aqPoolAt, aqSurf } from './mechanics';

// ---------- foes ----------
// frog diver: sits, then jumps at the hero in a high arc; the landing splashes
MOBS.afrog = { tex: 'w20_frog', body: [140, 150, 150, 120], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.hopT = 700 + Math.random() * 900; m.air = false; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, onG = m.body.blocked.down || m.body.touching.down;
    if (m.air) { m.setFrame(2); if (onG && m.body.velocity.y >= 0) { m.air = false; m.setVelocityX(0); sc.puff(m.x, m.y); SFX.tone(160, 90, 0.1, 'sine', 0.05); } return; }
    m.setVelocityX(0); m.setFrame(Math.floor(sc.time.now / 400) % 2); m.hopT -= dt;
    if (m.hopT > 0 || !onG) return;
    const near = Math.abs(p.x - m.x) < 460 && Math.abs(p.y - m.y) < 200;
    m.dir = near ? Math.sign(p.x - m.x) || 1 : (m.x < m.homeX - 100 ? 1 : m.x > m.homeX + 100 ? -1 : -m.dir);
    m.setFlipX(m.dir < 0); m.setVelocity(m.dir * (near ? 230 : 150), near ? -620 : -480); m.air = true; m.hopT = near ? 1300 : 1900;
    SFX.tone(300, 600, 0.08, 'sine', 0.03);
  } };
// octopus with two pistols: turns to the hero and shoots a stream that shoves him back
MOBS.aocto = { tex: 'w20_octo', body: [125, 110, 100, 175], hp: 3, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.shootT = 1200 + Math.random() * 800; m.aim = 0; },
  upd(sc, m, dt) {
    const p = sc.player, d = Math.sign(p.x - m.x) || -1;
    m.setVelocityX(0); m.setFlipX(d < 0); m.shootT -= dt;
    if (m.aim > 0) { m.aim -= dt; m.setFrame(2); return; }
    m.setFrame(Math.floor(sc.time.now / 500) % 2);
    if (m.shootT > 0 || Math.abs(p.x - m.x) > 480 || Math.abs(p.y - m.y) > 150) return;
    m.shootT = 2400; m.aim = 450; SFX.noise(0.18, 0.05, 2200);
    (sc.aqPushes = sc.aqPushes || []).push({ x: m.x + d * 64, y: m.y - 46, d, dist: 0 });
  } };
// otter on a ring: floats with the waves and throws beach balls in an arc
MOBS.aotter = { tex: 'w20_otter', body: [80, 130, 120, 140], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.tossT = 1500 + Math.random() * 1000; m.toss = 0; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, P = aqPoolAt(sc, m.homeX);
    m.setVelocity(0, 0); m.x = m.homeX + Math.sin(t * 0.5 + m.ph) * 60;
    if (P) m.y = aqSurf(P, m.x, sc.time.now) + 12;
    m.tossT -= dt;
    if (m.toss > 0) { m.toss -= dt; m.setFrame(2); return; }
    m.setFrame(0);
    if (m.tossT > 0 || Math.abs(p.x - m.x) > 560) return;
    m.tossT = 2600; m.toss = 500;
    sc.time.delayedCall(250, () => {
      if (!m.alive) return;
      shoot(sc, m.x + 30, m.y - 130, Phaser.Math.Clamp((p.x - m.x) / 1.05, -380, 380), -480, { key: 'w20_ball', scale: 0.5, g: 900, life: 3000, hit: 22 });
      const s = sc.shots[sc.shots.length - 1]; s.spin = true; s.wet = true;
    });
  } };
// pelican lifeguard: flies over its patch; when the hero is under its beak it pours the water from its pouch
MOBS.apel = { tex: 'w20_pel', body: [130, 80, 180, 100], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.homeY = m.y; m.ph = Math.random() * 6; m.dropT = 0; m.pour = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, d = m.flipX ? -1 : 1;
    m.dropT -= dt;
    m.setVelocity((m.homeX + Math.sin(t * 0.6 + m.ph) * 240 - m.x) * 1.5, (m.homeY + Math.sin(t * 1.7 + m.ph) * 14 - m.y) * 3);
    if (m.pour > 0) {
      const was = m.pour; m.pour -= dt; m.setFrame(2);
      if (Math.floor(was / 120) !== Math.floor(m.pour / 120)) { shoot(sc, m.x + d * 66, m.y + 6, 0, 140, { r: 8, col: 0x8ae8f8, g: 1400, life: 1500, hit: 18 }); sc.shots[sc.shots.length - 1].wet = true; }
      return;
    }
    m.setFlipX(Math.cos(t * 0.6 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 140) % 2);
    if (m.dropT <= 0 && Math.abs(p.x - (m.x + d * 66)) < 50 && p.y > m.y) { m.pour = 700; m.dropT = 2600; SFX.noise(0.3, 0.05, 1800); }
  } };

declare module '../../engine/game' {
  interface GameMob {
    aim: number;
    pour: number;
    toss: number;
    tossT: number;
  }
}
