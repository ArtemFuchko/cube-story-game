// World 8 foes: robot dogs, drones, laser turrets, sky traffic.
import { CS, MOBS, SFX, TILE } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { shoot } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { cyOff } from './mechanics';

// robot dog: trots back and forth; sees the hero close on its level -> red eyes, barks and runs at him
MOBS.robodog = { tex: 'w8_dog', body: [50, 108, 170, 142], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.angryT = 0; m.barkT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now, near = Math.abs(p.x - m.x) < 380 && Math.abs(p.body.bottom - m.body.bottom) < 90;
    if (near && m.angryT <= 0) { m.barkT = 400; SFX.tone(520, 380, 0.08, 'square', 0.05); }
    m.angryT = near ? 900 : Math.max(0, m.angryT - dt); m.barkT = Math.max(0, m.barkT - dt);
    if (m.angryT > 0) m.dir = Math.sign(p.x - m.x) || m.dir;
    else if (m.x < m.homeX - 220) m.dir = 1; else if (m.x > m.homeX + 220) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.setVelocityX(m.dir * (m.angryT > 0 ? 200 : 70)); m.setFlipX(m.dir < 0);
    m.setFrame(m.angryT > 0 ? (m.barkT > 0 ? 5 : 4 + (Math.floor(t / 120) % 2)) : Math.floor(t / 130) % 4);
  } };
// drone: hovers around its home; when the hero walks under it the eye turns red, then it drops an energy ball
MOBS.cydrone = { tex: 'w8_drone', body: [89, 59, 160, 82], hp: 1, speed: 0, rate: 12,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.cd = 800; m.alertT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, under = Math.abs(p.x - m.x) < 192 && p.y > m.y;
    m.cd -= dt;
    if (under && m.alertT <= 0 && m.cd <= 0) { m.alertT = 650; SFX.tone(900, 1400, 0.1, 'square', 0.04); }
    if (m.alertT > 0) { m.alertT -= dt; if (m.alertT <= 0) { m.cd = 1300; shoot(sc, m.x, m.y + 30, 0, 60, { key: 'w8_ball', scale: CS * 0.8, g: 700, hit: 22, life: 2500 }); } }
    const tx = m.alertT > 0 ? Phaser.Math.Clamp(p.x, m.homeX - 300, m.homeX + 300) : m.homeX + Math.sin(t * 0.8 + m.ph) * 160;
    m.setVelocity((tx - m.x) * 1.6, (m.homeY + Math.sin(t * 2.4 + m.ph) * 20 - m.y) * 3);
    m.setFlipX(tx < m.x);
    m.setFrame(m.alertT > 0 ? (m.alertT < 250 ? 3 : 2) : Math.floor(sc.time.now / 60) % 2);
  } };
// laser turret: waits (cyan), charges (yellow lens, rings), fires a low red beam for a moment — jump over it
MOBS.turret = { tex: 'w8_turret', body: [12, 20, 146, 175], hp: 3, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.harmless = true; m.st = 0; m.t = 1200 + Math.random() * 600; m.beam = null; m.fdir = -1; m.setFlipX(true); },
  upd(sc, m, dt) {
    m.setVelocityX(0); m.t -= dt; const d = m.fdir, lx = m.x + d * cyOff(184 * 1.4), ly = m.y + cyOff(-170 * 1.4), len = 7 * TILE;
    if (m.t <= 0) { m.st = ((m.st as number) + 1) % 3; m.t = [1500, 700, 650][m.st]; if (m.st === 1) SFX.tone(300, 900, 0.5, 'sawtooth', 0.03); if (m.st === 2) SFX.noise(0.2, 0.12, 2400); }
    m.setFrame(m.st);
    if (m.st === 2) {
      if (!m.beam) m.beam = sc.add.image(lx, ly, 'w8_beam').setOrigin(0, 0.5).setDepth(9);
      m.beam.setPosition(lx, ly).setDisplaySize(len, 30).setFlipX(d < 0).setOrigin(d < 0 ? 1 : 0, 0.5).setFrame(Math.floor(sc.time.now / 50) % 2);
      const p = sc.player, x0 = Math.min(lx, lx + d * len), x1 = Math.max(lx, lx + d * len);
      if (p.x > x0 && p.x < x1 && p.body.bottom > ly - 6 && p.body.y < ly + 6) sc.hurt(d);
    } else if (m.beam) { m.beam.destroy(); m.beam = null; }
  },
  onHit(sc: LvScene, m: GameMob) { if (m.hp <= 1 && m.beam) { m.beam.destroy(); m.beam = null; } } };
// traffic in the sky (level 37): a taxi or a pod flies left through the lane; touching it hurts
const trafficUpd = (sc: LvScene, m: GameMob) => { const t = sc.time.now / 1000; m.setVelocity(-(m.v || 160), Math.sin(t * 2 + m.ph) * 18); m.setFrame(Math.floor(sc.time.now / 80) % 2); };
const trafficInit = (sc: LvScene, m: GameMob) => { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.setFlipX(true); m.ph = Math.random() * 6; m.hp = 999; };
MOBS.taxi = { tex: 'w8_car', body: [20, 45, 345, 130], hp: 999, speed: 0, init: trafficInit, upd: trafficUpd };
MOBS.pod = { tex: 'w8_pod', body: [20, 45, 345, 130], hp: 999, speed: 0, init: trafficInit, upd: trafficUpd };

declare module '../../engine/game' {
  interface GameMob {
    angryT: number;
    barkT: number;
    fdir: number;
  }
}
