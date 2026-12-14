// World 5 foes: listeners and shriekers hear sound waves, lake jellies wake up near the hero.
import { MOBS } from '../../engine/core';
import type { GameMob } from '../../engine/game';

const calmFrame = (m: GameMob, time: number, alarm: boolean) => m.setFrame((alarm ? 2 : 0) + (Math.floor((time + m.ph) / 420) % 2));
MOBS.listener = { tex: 'w5_listener', body: [118, 134, 124, 106], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.harmless = true; m.anims.stop(); m.ph = Math.random() * 800; m.warnT = 0; m.ear = sc.add.image(m.x, m.y - 175, 'w5_ear').setScale(0.55).setDepth(60).setVisible(false); (sc.ears = sc.ears || []).push(m); },
  upd(sc, m, dt) { m.setVelocityX(0); const t = sc.time.now; m.warnT = Math.max(0, m.warnT - dt); calmFrame(m, t, m.warnT > 0);
    m.ear.setVisible(m.alive && m.warnT > 0).setPosition(m.x, m.y - 175 - Math.abs(Math.sin(t / 90)) * 8); if (!m.alive) m.ear.setVisible(false); } };
MOBS.shrieker = { tex: 'w5_shrieker', body: [98, 140, 124, 130], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.harmless = true; m.anims.stop(); m.ph = Math.random() * 800; m.shriekT = 0; },
  upd(sc, m, dt) { m.setVelocityX(0); m.shriekT = Math.max(0, m.shriekT - dt); calmFrame(m, sc.time.now, m.shriekT > 0); } };
// lake jelly: drifts around its home; when the hero swims close it wakes (red glow) and follows him a little way
MOBS.earjelly = { tex: 'w5_jelly', body: [60, 96, 110, 170], hp: 1, speed: 0, rate: 3,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setOrigin(0.5, 0.42); m.homeY = m.y - 40; m.ph = Math.random() * 6; m.anims.stop(); },
  upd(sc, m) { const p = sc.player, t = sc.time.now / 1000, near = Math.hypot(p.x - m.x, p.y - 60 - m.y) < 300;
    calmFrame(m, sc.time.now, near);
    const tx = near ? Phaser.Math.Clamp(p.x, m.homeX - 220, m.homeX + 220) : m.homeX + Math.sin(t * 0.6 + m.ph) * 30;
    const ty = near ? Phaser.Math.Clamp(p.y - 60, m.homeY - 160, m.homeY + 160) : m.homeY + Math.sin(t * 1.4 + m.ph) * 50;
    m.setVelocity((tx - m.x) * (near ? 0.9 : 2), (ty - m.y) * (near ? 0.9 : 2)); } };

declare module '../../engine/game' {
  interface Game {
    ears: GameMob[];
  }
  interface GameMob {
    shriekT: number;
  }
}
