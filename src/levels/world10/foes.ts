// World 10 foes: compies, raptors (they steal the egg on level 49) and pterodactyls.
import { MOBS, SFX, WORLD_H } from '../../engine/core';
import type { LvScene } from '../shared/types';
import type { GameMob } from '../../engine/game';
import { eggBack, eggDrop } from './mechanics';

// compy: a small hopper; idles near home, hops at the hero when he comes close and snaps
MOBS.compy = { tex: 'w10_compy', body: [118, 150, 64, 70], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.hopT = Math.random() * 600; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 320 && Math.abs(p.y - m.y) < 160, ground = m.body.blocked.down;
    if (near) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.hopT -= dt;
    if (ground) { m.setVelocityX(0); if (m.hopT <= 0) { m.hopT = near ? 380 : 900; m.setVelocity(m.dir * (near ? 190 : 90), near ? -330 : -220); } }
    m.setFlipX(m.dir < 0);
    m.setFrame(near && Math.abs(dx) < 90 ? 3 : ground ? 0 : 1 + (Math.floor(sc.time.now / 120) % 2));
  } };
// raptor: walks near home; runs at the hero and leaps when close. On level 49 it goes for an egg lying on the ground,
// grabs it and runs away; a hit makes it drop the egg
MOBS.raptor = { tex: 'w10_raptor', body: [270, 240, 100, 110], hp: 2, speed: 0, rate: 12,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.leapCd = 600; },
  onHit(sc: LvScene, m: GameMob) { if (m.hasEgg) eggDrop(sc, m.x, m.y, 0); },
  upd(sc, m, dt) {
    const p = sc.player, e = sc.egg, ground = m.body.blocked.down; m.leapCd -= dt;
    if (m.y > WORLD_H + 40) { if (m.hasEgg) eggBack(sc); m.alive = false; m.destroy(); return; }
    let target: number | null = null, speed = 70;
    if (m.hasEgg) { m.dir = Math.sign(m.x - p.x) || 1; speed = 200; }
    else if (e && e.state === 'ground' && Math.abs(e.x - m.x) < 420 && Math.abs(e.y - m.y) < 120) { target = e.x; speed = 210; if (Math.abs(e.x - m.x) < 30) { e.state = 'raptor'; e.holder = m; m.hasEgg = true; SFX.tone(700, 300, 0.15, 'square', 0.05); } }
    else if (Math.abs(p.x - m.x) < 380 && Math.abs(p.y - m.y) < 150) { target = p.x; speed = 210; }
    if (target != null) m.dir = Math.sign(target - m.x) || m.dir;
    else if (!m.hasEgg) { if (m.x < m.homeX - 160) m.dir = 1; else if (m.x > m.homeX + 160) m.dir = -1; }
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (ground) {
      m.setVelocityX(m.dir * speed);
      if (!m.hasEgg && target === p.x && Math.abs(p.x - m.x) < 200 && m.leapCd <= 0) { m.leapCd = 1600; m.setVelocity(m.dir * 320, -500); SFX.tone(500, 900, 0.1, 'square', 0.04); }
    }
    m.setFlipX(m.dir < 0);
    m.setFrame(m.hasEgg ? 5 + (Math.floor(sc.time.now / 90) % 2) : !ground ? 4 : Math.abs(m.body.velocity.x) > 5 ? Math.floor(sc.time.now / (speed > 100 ? 70 : 130)) % 4 : 0);
  } };
// pterodactyl: glides around its home; when the hero is near it dives at the spot where he was, then climbs back
MOBS.ptero = { tex: 'w10_ptero', body: [240, 170, 90, 50], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'glide'; m.t = 1200; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'glide') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 160 - m.x) * 1.4, (m.homeY + Math.sin(t * 2.1 + m.ph) * 20 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 160) % 3);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 320) { m.st = 'dive'; m.t = 1140; const tx = p.x, ty = p.y - 50, d = Math.hypot(tx - m.x, ty - m.y) || 1; m.setVelocity((tx - m.x) / d * 340, (ty - m.y) / d * 340); m.setFlipX(tx < m.x); SFX.tone(1300, 700, 0.15, 'sine', 0.04); }
    } else { m.setFrame(3); if (m.t <= 0) { m.st = 'glide'; m.t = 3200; } }
  } };

declare module '../../engine/game' {
  interface GameMob {
    leapCd: number;
  }
}
