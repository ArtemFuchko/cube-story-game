// World 9 foes: baby saucers, little meteors, moon crabs, star rays, drifting asteroids and junk.
import { CS, MOBS, SFX } from '../../engine/core';
import type { LvEntSpec, LvScene } from '../shared/types';
import { shoot } from '../shared/combat';
import type { GameMob } from '../../engine/game';

// baby saucer: hovers around its home; when the hero is below, the eye turns red and it drops a pink light ball
MOBS.ufo = { tex: 'w9_ufo', body: [110, 60, 230, 120], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.cd = 900; m.alertT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, under = Math.abs(p.x - m.x) < 288 && Math.abs(p.y - m.y) > 60;
    m.cd -= dt;
    if (under && m.alertT <= 0 && m.cd <= 0) { m.alertT = 600; SFX.tone(700, 1300, 0.1, 'sine', 0.04); }
    if (m.alertT > 0) { m.alertT -= dt; if (m.alertT <= 0) { m.cd = 2400; for (const vx of [-70, 70]) shoot(sc, m.x, m.y + 30, vx, sc.flipG ? -60 : 60, { key: 'w9_lball', scale: CS * 0.8, g: sc.flipG ? -700 : 700, hit: 22, life: 2500 }); } }
    const tx = m.alertT > 0 ? Phaser.Math.Clamp(p.x, m.homeX - 260, m.homeX + 260) : m.homeX + Math.sin(t * 0.9 + m.ph) * 150;
    m.setVelocity((tx - m.x) * 1.6, (m.homeY + Math.sin(t * 2.6 + m.ph) * 18 - m.y) * 3);
    m.setFlipX(tx < m.x);
    m.setFrame(m.alertT > 0 ? 2 + (Math.floor(sc.time.now / 90) % 2) : Math.floor(sc.time.now / 200) % 2);
  } };
// little meteor: rolls toward the hero when he is near and hops now and then
MOBS.meteor = { tex: 'w9_meteor', body: [158, 170, 104, 100], hp: 2, speed: 0, rate: 10,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.hopT = 800 + Math.random() * 800; },
  upd(sc, m, dt) {
    const p = sc.player, near = Math.abs(p.x - m.x) < 420 && Math.abs(p.y - m.y) < 140, ground = m.body.blocked.down;
    if (near) m.dir = Math.sign(p.x - m.x) || m.dir;
    else if (m.x < m.homeX - 200) m.dir = 1; else if (m.x > m.homeX + 200) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.setVelocityX(m.dir * (near ? 150 : 60)); m.setFlipX(m.dir < 0);
    m.hopT -= dt; if (ground && m.hopT <= 0) { m.hopT = 1100 + Math.random() * 700; m.setVelocityY(-430); sc.puff(m.x, m.y); }
    m.setFrame(Math.floor(sc.time.now / (near ? 80 : 140)) % 4);
  } };
// moon crab: sits in its crater with only the eyes out (can't be hit); pops out when the hero comes close, runs at him sideways and snaps
MOBS.mcrab = { tex: 'w9_crab', body: [110, 168, 180, 102], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.hid = true; m.snapT = 0; m.harmless = true; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, close = Math.abs(dx) < 260 && Math.abs(p.y - m.y) < 120;
    if (m.hid) {
      m.setVelocityX(0); m.setFrame(0); m.graceUntil = sc.time.now + 100;
      if (close) { m.hid = false; m.harmless = false; m.setVelocityY(-260); SFX.tone(300, 700, 0.12, 'square', 0.04); }
      return;
    }
    if (Math.abs(dx) > 520 && Math.abs(m.x - m.homeX) < 60) { m.hid = true; m.harmless = true; return; }
    m.snapT = Math.max(0, m.snapT - dt);
    if (Math.abs(dx) < 110 && m.snapT <= 0) { m.snapT = 700; SFX.tone(900, 500, 0.06, 'square', 0.04); }
    const target = Math.abs(dx) > 520 ? m.homeX : p.x;
    m.setVelocityX(Phaser.Math.Clamp((target - m.x) * 2, -110, 110));
    m.setFrame(m.snapT > 350 ? 3 : 1 + (Math.floor(sc.time.now / 110) % 2));
  } };
// star ray: glides around its home; when the hero is near it flashes white, then dives at the spot where he was and glides back
MOBS.ray = { tex: 'w9_ray', body: [190, 110, 200, 60], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'glide'; m.t = 1000; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'glide') {
      m.setVelocity((m.homeX + Math.sin(t * 0.7 + m.ph) * 180 - m.x) * 1.4, (m.homeY + Math.sin(t * 1.9 + m.ph) * 26 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.7 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 260) % 2);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 340) { m.st = 'flash'; m.t = 700; m.tx = p.x; m.ty = p.y - 50; SFX.tone(1200, 1600, 0.08, 'sine', 0.04); }
    } else if (m.st === 'flash') {
      m.setVelocity(0, 0); m.setFrame(2); m.setTintFill(Math.floor(sc.time.now / 70) % 2 ? 0xffffff : 0xbfefff);
      if (m.t <= 0) { m.clearTint(); m.st = 'dive'; m.t = 900; const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1; m.setVelocity((m.tx - m.x) / d * 450, (m.ty - m.y) / d * 450); m.setFlipX(m.tx < m.x); }
    } else if (m.st === 'dive') { m.setFrame(2); if (m.t <= 0) { m.st = 'glide'; m.t = 2200; } }
  } };
// asteroids and junk (level 41): drift left and spin; touching one hurts, they can't be broken
const rockInit = (sc: LvScene, m: GameMob) => { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.hp = 999; m.ph = Math.random() * 6; m.spin = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 60); const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); if (e.big) m.setScale(CS * e.big); m.v = e.v || 120; };
const rockUpd = (sc: LvScene, m: GameMob, dt: number) => { const t = sc.time.now / 1000; m.setVelocity(-m.v, Math.sin(t * 1.5 + m.ph) * 24); m.angle += m.spin * dt / 1000; };
MOBS.aster = { tex: 'w9_aster', body: [24, 24, 92, 92], hp: 999, speed: 0, init: rockInit, upd: rockUpd };
MOBS.aster2 = { tex: 'w9_aster2', body: [24, 24, 92, 92], hp: 999, speed: 0, init: rockInit, upd: rockUpd };
MOBS.sjunk = { tex: 'w9_junk', body: [40, 20, 150, 80], hp: 999, speed: 0, init: rockInit, upd: rockUpd };

declare module '../../engine/game' {
  interface GameMob {
    hid: boolean;
    snapT: number;
    spin: number;
  }
}
