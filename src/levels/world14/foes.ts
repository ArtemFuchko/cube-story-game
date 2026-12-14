// World 14 foes: bandits, cacti, rattlesnakes and vultures.
import { CS, MOBS, SFX, WORLD_H } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { shoot } from '../shared/combat';
import type { GameMob } from '../../engine/game';

// a cork from a pop-gun: the foes' shot (hurts) and the hero's in the mini-games (only flies)
const wsCorkShot = (sc: LvScene, m: GameMob, dir: number, dy: number) => shoot(sc, m.x + dir * 64, m.y + dy, dir * 340, 0, { key: 'w14_cork', scale: CS, hit: 20 });
// bandit: walks near home; when he sees the hero on his level he stops and shoots corks
MOBS.wsBandit = { tex: 'w14_bandit', body: [125, 90, 50, 212], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.shotT = 900 + Math.random() * 700; m.shotF = 0; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.alive = false; m.destroy(); return; }
    if (m.stun > 0) { m.stun -= dt; m.setFrame(5); if (m.stun <= 0) m.harmless = false; return; }
    const p = sc.player, dx = p.x - m.x, see = Math.abs(dx) < 460 && Math.abs(p.body.bottom - m.body.bottom) < 70;
    m.shotT -= dt; m.shotF -= dt;
    if (see) {
      m.dir = Math.sign(dx) || m.dir; m.setVelocityX(0);
      if (m.shotT <= 0) { m.shotT = 1400; m.shotF = 260; wsCorkShot(sc, m, m.dir, -68); }
      m.setFrame(m.shotF > 0 ? 4 : 0);
    } else {
      if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
      if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
      m.setVelocityX(m.dir * 60); m.setFrame(Math.floor(sc.time.now / 140) % 4);
    }
    m.setFlipX(m.dir < 0);
  } };
// cactus: hops after the hero and throws three needles in an arc
MOBS.wsCactus = { tex: 'w14_cact', body: [140, 70, 60, 203], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = Math.random() * 800; m.shotT = 1500; m.shotF = 0; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.alive = false; m.destroy(); return; }
    if (m.stun > 0) { m.stun -= dt; if (m.stun <= 0) m.harmless = false; return; }
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 380 && Math.abs(p.y - m.y) < 140, ground = m.body.blocked.down;
    m.hopT -= dt; m.shotT -= dt; m.shotF -= dt;
    if (near) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    if (ground) { m.setVelocityX(0); if (m.hopT <= 0) { m.hopT = near ? 800 : 1300; m.setVelocity(m.dir * (near ? 110 : 60), -260); } }
    if (near && m.shotT <= 0) {
      m.shotT = 2600; m.shotF = 320; SFX.tone(800, 1400, 0.1, 'square', 0.04);
      for (const k of [-1, 0, 1]) shoot(sc, m.x + m.dir * 30, m.y - 90, m.dir * (220 + k * 70), -330 + Math.abs(k) * 60, { r: 7, col: 0xc8f07a, g: 700, life: 2500 });
    }
    m.setFlipX(m.dir < 0); m.setFrame(m.shotF > 0 ? 2 : ground ? 0 : 1);
  } };
// rattlesnake: sits still and rattles; strikes forward when the hero comes close
MOBS.wsSnake = { tex: 'w14_snake', body: [110, 130, 150, 73], hp: 1, speed: 0, rate: 5,
  init(sc, m) { m.anims.stop(); m.cd = 0; m.strikeT = 0; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.alive = false; m.destroy(); return; }
    if (m.stun > 0) { m.stun -= dt; if (m.stun <= 0) m.harmless = false; return; }
    const p = sc.player, dx = p.x - m.x; m.cd -= dt; m.strikeT -= dt;
    if (m.body.blocked.down) m.setVelocityX(0);
    if (Math.abs(dx) < 320) m.dir = Math.sign(dx) || m.dir;
    if (m.cd <= 0 && Math.abs(dx) < 190 && Math.abs(p.body.bottom - m.body.bottom) < 60) { m.cd = 1500; m.strikeT = 380; SFX.noise(0.15, 0.05, 4000); }
    if (m.strikeT > 0 && Math.abs(p.x - (m.x + m.dir * 120)) < 50 && Math.abs(p.body.bottom - m.body.bottom) < 70) sc.hurt(m.dir);
    if (Math.abs(dx) < 400 && sc.time.now - (m.rattle || 0) > 700) { m.rattle = sc.time.now; SFX.noise(0.05, 0.015, 6000); }
    m.setFlipX(m.dir < 0); m.setFrame(m.strikeT > 0 ? 2 : Math.floor(sc.time.now / 90) % 2);
  } };
// vulture: glides around its home; dives at the spot where the hero was, then climbs back
MOBS.wsVulture = { tex: 'w14_vulture', body: [140, 100, 140, 110], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'glide'; m.t = 1500; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.stun > 0) { m.stun -= dt; m.setVelocity(0, 0); if (m.stun <= 0) m.harmless = false; return; }
    if (m.st === 'glide') {
      m.setVelocity((m.homeX + Math.sin(t * 0.7 + m.ph) * 170 - m.x) * 1.4, (m.homeY + Math.sin(t * 2 + m.ph) * 22 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.7 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 200) % 2);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 330) { m.st = 'dive'; m.t = 900; const tx = p.x, ty = p.y - 50, d = Math.hypot(tx - m.x, ty - m.y) || 1; m.setVelocity((tx - m.x) / d * 420, (ty - m.y) / d * 420); m.setFlipX(tx < m.x); SFX.tone(1100, 600, 0.15, 'sine', 0.04); }
    } else { m.setFrame(2); if (m.t <= 0) { m.st = 'glide'; m.t = 2600; } }
  } };

declare module '../../engine/game' {
  interface GameMob {
    rattle: number;
    shotF: number;
    shotT: number;
  }
}
