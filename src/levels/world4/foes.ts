// World 4 foes: enderman (teleports behind the hero), mummy, scorpion.
import { CS, MOBS, SFX, TILE, WORLD_H } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import type { GameMob } from '../../engine/game';

MOBS.ender = { tex: 'w4_ender', body: [40, 100, 70, 220], hp: 3, speed: 50, rate: 6,
  // a pale violet outline, so the black body stays visible on the dark End sky (outdoors on a bright phone screen too)
  init(sc, m) { m.tpT = 2500 + Math.random() * 1500; m.setScale(CS * 1.1); if (m.preFX) m.preFX.addGlow(0xe8c8ff, 3, 0, false, 0.1, 10); },
  // a hit makes him angry, vanish and reappear behind the hero (a bit farther away), then charge again
  onHit(sc: LvScene, m: GameMob) { enderRage(m); if (m.hp > 0) enderTp(sc, m, -1); },
  upd(sc, m, dt) {
    if (m.tpping) { m.setVelocity(0, 0); return; }
    const p = sc.player, dx = p.x - m.x; m.tpT -= dt;
    if (!m.angry && Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 140) enderRage(m);
    if (Math.abs(dx) < 520 && m.tpT <= 0) { m.tpT = 3600; enderTp(sc, m, -1); return; }
    if (m.angry) {   // charge straight at the hero, 30% faster, but never off a ledge
      m.dir = Math.sign(dx) || m.dir; const ah = m.x + m.dir * 40, rw = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], ok = rw && isSolid(rw[Math.floor(ah / TILE)]);
      m.setVelocityX(ok && Math.abs(dx) > 12 ? m.dir * m.speed * 1.3 : 0); m.setFlipX(m.dir < 0); return;
    }
    const ahead = m.x + m.dir * 40, row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], solid = row && isSolid(row[Math.floor(ahead / TILE)]);
    if (Math.abs(dx) < 300) m.dir = Math.sign(dx) || m.dir; else if (!solid || m.body.blocked.left || m.body.blocked.right) m.dir *= -1;
    m.setVelocityX(solid ? m.dir * m.speed : 0); m.setFlipX(m.dir < 0);
  } };
// angry Enderman: mouth open (glowing violet), stronger glow, runs at the hero
function enderRage(m: GameMob) {
  if (m.angry) return; m.angry = true; m.play('w_ender_angry');
  if (m.preFX) m.preFX.addGlow(0xc060ff, 5, 0, false, 0.1, 12); SFX.tone(200, 90, 0.25, 'sawtooth', 0.05);
}
// Enderman teleport: purple warning swirl where he will appear (~0.5 s), he fades out, then pops up there.
// side -1 = behind the hero (opposite to where the hero looks); falls back to the other side if that spot is a wall or a gap.
function enderSpot(sc: LvScene, x: number, nearY: number) {
  const gy = sc.groundBelow(x, nearY - 40), g = sc.L.grid, c = Math.floor(x / TILE), r = Math.round(gy / TILE);
  return gy && gy < WORLD_H && Math.abs(gy - nearY) < TILE * 1.5 && [1, 2, 3, 4].every(k => !isSolid((g[r - k] || [])[c])) ? gy : 0;
}
function enderTp(sc: LvScene, m: GameMob, side: number) {
  if (m.tpping || !m.alive) return;
  const p = sc.player, f = p.facing || 1;
  const dist = m.angry ? 220 : 140;   // an angry one lands a bit farther and runs in
  let nx = p.x + side * f * dist, gy = enderSpot(sc, nx, p.y);
  if (!gy) { nx = p.x - side * f * dist; gy = enderSpot(sc, nx, p.y); }
  if (!gy) return;
  m.tpping = true; m.harmless = true; m.setVelocity(0, 0);
  const warn: Phaser.GameObjects.Rectangle[] = []; for (let i = 0; i < 10; i++) { const c = sc.add.rectangle(nx + Phaser.Math.Between(-26, 26), gy - Phaser.Math.Between(10, 170), 10, 10, i % 2 ? 0xc060ff : 0xe0a0ff).setDepth(9).setAlpha(0); warn.push(c); sc.tweens.add({ targets: c, alpha: 1, y: c.y - 20, duration: 250, yoyo: true, repeat: 1, delay: i * 25 }); }
  const ring = sc.add.ellipse(nx, gy - 4, 90, 22, 0xc060ff, 0.5).setDepth(8); sc.tweens.add({ targets: ring, scaleX: 1.4, alpha: 0.2, yoyo: true, repeat: 1, duration: 230 });
  for (let i = 0; i < 6; i++) { const c = sc.add.rectangle(m.x + Phaser.Math.Between(-26, 26), m.y - Phaser.Math.Between(10, 170), 10, 10, 0xc060ff).setDepth(9); sc.tweens.add({ targets: c, alpha: 0, y: c.y - 40, duration: 450, onComplete: () => c.destroy() }); }
  sc.tweens.add({ targets: m, alpha: 0, duration: 200 }); SFX.tone(300, 900, 0.15, 'sine', 0.06);
  sc.time.delayedCall(500, () => {
    warn.forEach(c => c.destroy()); ring.destroy(); if (!m.active || !m.alive) return;
    m.setPosition(nx, gy - 4); m.dir = Math.sign(p.x - nx) || 1; m.setFlipX(m.dir < 0); m.stun = 350;
    sc.tweens.add({ targets: m, alpha: 1, duration: 150 }); m.tpping = false; m.harmless = false; SFX.tone(900, 300, 0.12, 'sine', 0.05);
  });
}
MOBS.mummy = { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 3, speed: 40, init(sc, m) { m.baseTint = 0xf2e2b8; m.setTint(m.baseTint); } };
MOBS.scorp = { tex: 'isle_crab_walk', body: [45, 45, 120, 75], hp: 2, speed: 120, init(sc, m) { m.baseTint = 0x7a5a2a; m.setTint(m.baseTint); m.dashT = 0; m.dashOn = true; },
  upd(sc, m, dt) { m.dashT -= dt; if (m.dashT <= 0) { m.dashOn = !m.dashOn; m.dashT = m.dashOn ? 700 : 500; } const dx = sc.player.x - m.x; if (Math.abs(dx) < 300) m.dir = Math.sign(dx) || m.dir; if (m.body.blocked.left || m.body.blocked.right) m.dir *= -1; m.setVelocityX(m.dashOn ? m.dir * m.speed : 0); m.setFlipX(m.dir < 0); } };

declare module '../../engine/game' {
  interface GameMob {
    tpT: number;
  }
}
