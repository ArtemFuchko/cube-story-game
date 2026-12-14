// World 13 foes: jelly bears, candy snakes, cupcake hoppers.
import { CS, MOBS, SFX, TILE } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import type { GameMob } from '../../engine/game';

const wallOrLedge = (sc: LvScene, m: GameMob) => {
  const ahead = m.x + m.dir * (m.body.width / 2 + 6), row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)];
  return (m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0) || (m.body.blocked.down && !(row && isSolid(row[Math.floor(ahead / TILE)])));
};
const nearHero = (sc: LvScene, m: GameMob, dx: number, dy: number) => Math.abs(sc.player.x - m.x) < dx && Math.abs(sc.player.y - m.y) < dy;
// jelly bear: walks around its home; when the hero is near it hops at him and squashes flat on landing
MOBS.jbear = { tex: 'w13_bear', body: [85, 95, 110, 175], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = 600 + Math.random() * 600; m.squashT = 0; m.air = false; },
  upd(sc, m, dt) {
    const ground = m.body.blocked.down, near = nearHero(sc, m, 340, 150);
    if (ground && m.air) { m.squashT = 200; sc.puff(m.x, m.y); }
    m.air = !ground; m.squashT -= dt; m.hopT -= dt;
    if (near) m.dir = Math.sign(sc.player.x - m.x) || m.dir;
    else if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
    if (ground && wallOrLedge(sc, m)) m.dir *= -1;
    if (ground && near && m.hopT <= 0) { m.hopT = 1300; m.setVelocity(m.dir * 210, -520); SFX.tone(500, 900, 0.1, 'sine', 0.04); }
    else if (ground) m.setVelocityX(m.squashT > 0 ? 0 : m.dir * (near ? 90 : 50));
    m.setFlipX(m.dir < 0);
    m.setFrame(m.squashT > 0 ? 4 : ground ? Math.floor(sc.time.now / 150) % 4 : 1);
  } };
// candy snake: crawls slowly; when the hero comes close it rears up (a warning), then lunges at him and rests
MOBS.csnake = { tex: 'w13_snake', body: [70, 255, 320, 85], hp: 3, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.st = 'crawl'; m.t = 600; },
  upd(sc, m, dt) {
    m.t -= dt; const ground = m.body.blocked.down;
    if (m.st === 'crawl') {
      if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
      if (ground && wallOrLedge(sc, m)) m.dir *= -1;
      m.setVelocityX(m.dir * 40); m.setFrame(Math.floor(sc.time.now / 200) % 3);
      if (m.t <= 0 && nearHero(sc, m, 320, 110)) { m.st = 'rear'; m.t = 600; m.dir = Math.sign(sc.player.x - m.x) || m.dir; SFX.tone(900, 600, 0.2, 'sawtooth', 0.03); }
    } else if (m.st === 'rear') {
      m.setVelocityX(0); m.setFrame(3);
      if (m.t <= 0) { m.st = 'lunge'; m.t = 450; m.setVelocityX(m.dir * 400); }
    } else {
      m.setFrame(4);
      if (m.t <= 0 || wallOrLedge(sc, m)) { m.st = 'crawl'; m.t = 1300; m.setVelocityX(0); }
    }
    m.setFlipX(m.dir < 0);
  } };
// cupcake hopper: stands still, crouches when the hero is near and jumps at him; a cream splat where it lands
MOBS.cupcake = { tex: 'w13_cup', body: [90, 285, 100, 155], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = 800; m.crouch = 0; m.air = false; },
  upd(sc, m, dt) {
    const ground = m.body.blocked.down;
    if (ground && m.air) {
      m.setAngle(0); m.setVelocityX(0); sc.puff(m.x, m.y);
      const s = sc.add.image(m.x, m.y + 2, 'w13_splat').setOrigin(0.5, 130 / 160).setScale(CS).setDepth(4);
      sc.tweens.add({ targets: s, alpha: 0, delay: 600, duration: 500, onComplete: () => s.destroy() });
    }
    m.air = !ground; m.hopT -= dt;
    if (!ground) { m.setFrame(0); m.setAngle(m.dir * 10); return; }
    if (m.crouch > 0) {
      m.crouch -= dt; m.setFrame(1);
      if (m.crouch <= 0) { m.setVelocity(m.dir * 220, -640); m.hopT = 1500; SFX.tone(400, 1000, 0.12, 'square', 0.03); }
      return;
    }
    m.setFrame(0);
    if (m.hopT <= 0 && nearHero(sc, m, 400, 200)) { m.crouch = 320; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setFlipX(m.dir < 0); }
  } };

declare module '../../engine/game' {
  interface GameMob {
    crouch: number;
  }
}
