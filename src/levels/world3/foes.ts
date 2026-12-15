// World 3 foes: strays, ice slimes and fortress guards.
import { CS, MOBS, TILE } from '../../engine/core';
import { isSolid } from '../shared/tiles';

MOBS.stray = { tex: 'skeleton_walk', body: [70, 170, 75, 175], hp: 2, speed: 60, chaseSpeed: 100, init(sc, m) { m.baseTint = 0xbfe8ff; m.setTint(m.baseTint); } };
MOBS.iceslime = { tex: 'cave_slime', body: [45, 50, 125, 110], hp: 3, speed: 60, split: 'iceslimeS', init(sc, m) { m.baseTint = 0x9fe0ff; m.setTint(m.baseTint); m.hopT = 600; m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) { m.hopT -= dt; const on = m.body.blocked.down; if (on && m.hopT <= 0) { m.hopT = 900; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setVelocity(m.dir * 140, -504); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); } m.setFlipX(m.dir < 0); } };MOBS.iceslimeS = { tex: 'cave_slime', body: [45, 50, 125, 110], hp: 1, speed: 80, init(sc, m) { m.baseTint = 0x9fe0ff; m.setTint(m.baseTint); m.hopT = 300; m.setScale(CS * 0.6); m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) { m.hopT -= dt; const on = m.body.blocked.down; if (on && m.hopT <= 0) { m.hopT = 700; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setVelocity(m.dir * 150, -360); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); } m.setFlipX(m.dir < 0); } };

MOBS.sguard = { tex: 'castle_guard_walk', body: [185, 175, 70, 205], hp: 2, speed: 42,
  init(sc, m) {
    m.cone = sc.add.graphics().setDepth(7); m.waitT = 0; (sc.guards = sc.guards || []).push(m);
    // patrol only over free floor: stop the route before a wall, a step or a gap
    const g = sc.L.grid, c0 = Math.floor(m.x / TILE), fr = Math.floor((m.y + 6) / TILE), R = (sc.spawnEnt && sc.spawnEnt.range) || m.range || 4;
    const free = (c: number) => g[fr] && isSolid(g[fr][c]) && !isSolid((g[fr - 1] || [])[c]) && !isSolid((g[fr - 2] || [])[c]);
    let a = c0, b = c0; while (a > c0 - R && free(a - 1)) a--; while (b < c0 + R && free(b + 1)) b++;
    m.minX = a * TILE + 30; m.maxX = (b + 1) * TILE - 30;
    m.warnT = 0; if (sc.guards.length === 1) m.speed *= 0.6;   // the first guard is slow: a calm place to learn
  },
  upd(sc, m, dt) {
    if (m.waitT > 0) { m.waitT -= dt; m.setVelocityX(0); m.anims.pause(); return; }
    m.anims.resume();
    const turn = () => { m.dir *= -1; m.waitT = 1300; m.setVelocityX(0); };
    if ((m.dir > 0 && m.x >= m.maxX) || (m.dir < 0 && m.x <= m.minX) || m.body.blocked.left || m.body.blocked.right) { if (m.body.blocked.right) m.dir = 1; if (m.body.blocked.left) m.dir = -1; turn(); return; }
    m.setVelocityX(m.dir * m.speed); m.setFlipX(m.dir < 0);
  } };

declare module '../../engine/game' {
  interface Game {
    guards: GameMob[];
  }
  interface GameMob {
    maxX: number;
    minX: number;
    waitT: number;
  }
}
