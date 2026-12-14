// World 16 foes: seals in ski goggles, arctic foxes and snowy owls.
import { MOBS, SFX } from '../../engine/core';
import type { LvScene } from '../shared/types';
import type { GameMob } from '../../engine/game';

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
