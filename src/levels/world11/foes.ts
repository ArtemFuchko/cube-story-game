// World 11 foes: crab fencers, fish sailors with a hook, gulls that drop crabs, rolling barrels.
import { MOBS, SFX, TILE, WORLD_H } from '../../engine/core';
import { isSolid } from '../shared/tiles';

// crab fencer: walks sideways, comes at the hero and lunges with both cutlasses
MOBS.pcrab = { tex: 'w11_crab', body: [110, 150, 100, 90], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.atk = 0; m.cd = 600; },
  upd(sc, m, dt) {
    if (m.y > WORLD_H + 40) { m.destroy(); return; }
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 320 && Math.abs(p.y - m.y) < 120;
    m.cd -= dt;
    if (m.atk > 0) {
      m.atk -= dt; m.setVelocityX(0); m.setFrame(m.atk > 200 ? 4 : 5);
      if (m.atk < 250 && !m.hit && Math.abs(dx) < 100 && Math.sign(dx) === m.dir && Math.abs(p.y - m.y) < 90) { m.hit = true; sc.hurt(m.dir); }
      return;
    }
    if (near) m.dir = Math.sign(dx) || m.dir;
    else if (m.x < m.homeX - 160) m.dir = 1; else if (m.x > m.homeX + 160) m.dir = -1;
    const ahead = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], col = Math.floor((m.x + m.dir * 40) / TILE);
    if (m.body.blocked.down && (!ahead || !isSolid(ahead[col]))) m.dir *= -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (near && Math.abs(dx) < 96 && m.cd <= 0) { m.atk = 450; m.hit = false; m.cd = 1300; SFX.play('swing'); return; }
    m.setVelocityX(m.dir * (near ? 90 : 60)); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / (near ? 90 : 140)) % 4);
  } };
// fish sailor: walks slowly; when the hero is in front, swings the boat hook and pulls him in
MOBS.pfish = { tex: 'w11_fish', body: [120, 100, 60, 270], hp: 3, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.atk = 0; m.cd = 900; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 360 && Math.abs(p.y - m.y) < 140;
    m.cd -= dt;
    if (m.atk > 0) {
      m.atk -= dt; m.setVelocityX(0); m.setFrame(m.atk > 300 ? 4 : 5);
      if (m.atk <= 300 && !m.hit && Math.sign(dx) === m.dir && Math.abs(dx) < 170 && Math.abs(p.y - m.y) < 110) {
        m.hit = true; p.setVelocity(-m.dir * 320, -200); sc.time.delayedCall(180, () => { if (m.alive && Math.abs(p.x - m.x) < 120) sc.hurt(m.dir); });
      }
      return;
    }
    if (near) m.dir = Math.sign(dx) || m.dir;
    else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (near && Math.abs(dx) < 170 && m.cd <= 0) { m.atk = 650; m.hit = false; m.cd = 1700; SFX.tone(300, 520, 0.12, 'square', 0.04); return; }
    m.setVelocityX(m.dir * 45); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / 160) % 4);
  } };
// gull: flies over its home with a crab in the feet; above the hero it lets the crab go
MOBS.pgull = { tex: 'w11_gull', body: [100, 90, 90, 60], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.body.setAllowGravity(false); m.noCollide = true; m.carry = true; m.homeY = m.y - 30; m.ph = Math.random() * 6; },
  upd(sc, m) {
    const p = sc.player, t = sc.time.now / 1000;
    // after the drop it dives at the hero (380 px/s), climbs back and rests 2.6 s
    if (!m.carry) {
      m.dcd = (m.dcd == null ? 1500 : m.dcd) - sc.game.loop.delta;
      if (m.dive) {
        const dx = m.dive.x - m.x, dy = m.dive.y - m.y, L = Math.hypot(dx, dy) || 1; m.setVelocity(dx / L * 380, dy / L * 380); m.setFlipX(dx < 0); m.setFrame(4);
        if (L < 24 || m.y > WORLD_H - 2 * TILE) { m.dive = null; m.up = true; }
        return;
      }
      if (m.up) { m.setVelocity(0, -260); if (m.y > m.homeY) return; m.up = false; m.dcd = 2600; }
      if (m.dcd <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 60) { m.dive = { x: p.x, y: p.y - 50 }; SFX.play('swing'); return; }
    }
    const tx = m.carry && Math.abs(p.x - m.x) < 420 ? p.x : m.homeX + Math.sin(t * 0.7 + m.ph) * 220;
    m.setVelocity(Phaser.Math.Clamp((tx - m.x) * 1.4, -230, 230), (m.homeY + Math.sin(t * 2.4 + m.ph) * 16 - m.y) * 3);
    m.setFlipX(tx < m.x - 4);
    if (m.carry && Math.abs(p.x - m.x) < 40 && p.y > m.y + 60) {
      m.carry = false; SFX.tone(900, 400, 0.18, 'square', 0.04);
      const c = sc.spawnMob('pcrab', m.x, m.y + 70); if (c) { c.setVelocity(0, 100); c.cd = 900; }
    }
    m.setFrame((m.carry ? 0 : 4) + Math.floor(sc.time.now / 120) % (m.carry ? 4 : 2));
  } };
MOBS.pbarrel = { tex: 'w11_barrel', body: [16, 12, 68, 83], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.rollV = 240; },
  upd(sc, m) {
    m.setVelocityX(m.dir * m.rollV); m.setFrame(Math.floor(sc.time.now / 70) % 4);
    if ((m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0)) { sc.puff(m.x, m.y); m.destroy(); return; }
    if (m.y > WORLD_H + 40) m.destroy();
  } };

declare module '../../engine/game' {
  interface GameMob {
    carry: boolean;
    dcd: number;
    dive: null | { x: number; y: number; };
    up: boolean;
  }
}
