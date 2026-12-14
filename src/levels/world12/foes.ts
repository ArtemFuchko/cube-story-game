// World 12 foes: wind-up soldiers, beach balls, jacks-in-the-box and spinning tops.
import { MOBS, SFX, TILE } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import type { GameMob } from '../../engine/game';

// wind-up soldier: marches; when the hero is in front, he thrusts the sabre
MOBS.tsoldier = { tex: 'w12_soldier', body: [145, 130, 90, 270], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.atk = 0; m.cd = 800; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 330 && Math.abs(p.y - m.y) < 120;
    m.cd -= dt;
    if (m.atk > 0) {
      m.atk -= dt; m.setVelocityX(0); m.setFrame(m.atk > 250 ? 4 : 5);
      if (m.atk < 250 && !m.hit && Math.abs(dx) < 120 && Math.sign(dx) === m.dir && Math.abs(p.y - m.y) < 90) { m.hit = true; sc.hurt(m.dir); }
      if (m.atk <= 0 && m.combo) { m.combo = false; m.atk = 400; m.hit = false; m.cd = 1000; SFX.tone(700, 1100, 0.1, 'square', 0.04); }
      return;
    }
    if (near) m.dir = Math.sign(dx) || m.dir;
    else if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
    const ahead = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], col = Math.floor((m.x + m.dir * 40) / TILE);
    if (m.body.blocked.down && (!ahead || !isSolid(ahead[col]))) m.dir *= -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (near && Math.abs(dx) < 120 && m.cd <= 0) { m.atk = 550; m.hit = false; m.combo = true; m.cd = 1000; SFX.tone(700, 1100, 0.1, 'square', 0.04); return; }
    m.setVelocityX(m.dir * (near ? 85 : 50)); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / 150) % 4);
  } };
// beach ball: bounces after the hero; a stomp or one hit pops it
MOBS.tball = { tex: 'w12_ball', body: [110, 92, 120, 128], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.onT = 0; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x;
    if (Math.abs(dx) < 420) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 140) m.dir = 1; else if (m.x > m.homeX + 140) m.dir = -1;
    if (m.body.blocked.down) {
      m.onT += dt; m.setVelocityX(0);
      if (m.onT > 140) { m.setVelocity(m.dir * 150, -520); m.onT = 0; SFX.tone(220, 380, 0.08, 'sine', 0.04); }
    } else m.onT = 0;
    m.setFlipX(m.dir < 0); m.setFrame(m.onT > 0 ? 2 : Math.floor(sc.time.now / 200) % 2);
  } };
// jack-in-the-box: a quiet box until the hero comes near, then the clown pops out and hits
MOBS.tjack = { tex: 'w12_jack', body: [120, 410, 110, 130], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.open = 0; m.cd = 0; m.harmless = true; m.body.setImmovable(true); },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.setVelocityX(0); m.cd -= dt;
    if ((m.open as number) > 0) {
      (m.open as number) -= dt; m.setFrame(Math.floor(sc.time.now / 140) % 2 ? 2 : 3);
      if (!m.hit && Math.abs(dx) < 110 && p.y > m.y - 260) { m.hit = true; sc.hurt(Math.sign(dx) || 1); }
      if ((m.open as number) <= 0) { m.harmless = true; m.cd = 1300; }
      return;
    }
    m.setFrame(Math.abs(dx) < 300 ? Math.floor(sc.time.now / 70) % 2 : 0);   // the box shakes: something is inside
    m.setFlipX(dx < 0);
    if (Math.abs(dx) < 150 && Math.abs(p.y - m.y) < 140 && m.cd <= 0) { m.open = 1500; m.hit = false; m.harmless = false; SFX.tone(300, 1200, 0.2, 'square', 0.05); sc.puff(m.x, m.y - 60); }
  } };
// spinning top: dashes at the hero; while it spins, the sword bounces off. When it falls over, hit it
MOBS.ttop = { tex: 'w12_top', body: [120, 80, 160, 230], hp: 2, speed: 0, rate: 12,
  init(sc, m) { m.anims.stop(); m.st = 'spin'; m.t = 600; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.t -= dt;
    if (m.st === 'fallen') { m.setVelocityX(0); m.setFrame(4); m.harmless = true; if (m.t <= 0) { m.st = 'spin'; m.t = 700; m.harmless = false; } return; }
    m.setFrame(Math.floor(sc.time.now / 50) % 4);
    if (m.st === 'spin') { m.setVelocityX(0); if (m.t <= 0 && Math.abs(dx) < 420) { m.st = 'dash'; m.t = 1300; m.dir = Math.sign(dx) || -1; SFX.tone(500, 900, 0.3, 'sawtooth', 0.03); } }
    else if (m.st === 'dash') {
      m.setVelocityX(m.dir * 260);
      if (m.t <= 0 || m.body.blocked.left || m.body.blocked.right) { m.st = 'fallen'; m.t = 1600; sc.puff(m.x, m.y); SFX.noise(0.15, 0.06, 900); }
    }
  },
  onHit(sc: LvScene, m: GameMob, dir: number) { if (m.st !== 'fallen') { m.hp += 1; sc.sparkle(m.x, m.y - 60); SFX.tone(1200, 900, 0.08, 'square', 0.05); } } };

declare module '../../engine/game' {
  interface GameMob {
    onT: number;
  }
}
