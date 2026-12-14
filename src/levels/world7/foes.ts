// World 7 foes: monkeys, frogs, snakes, parrots and fire lizards.
import { MOBS, SFX, TILE, WORLD_H } from '../../engine/core';
import type { LvEntSpec } from '../shared/types';
import { shoot } from '../shared/combat';
import type { GameMob } from '../../engine/game';

// ---------- mobs (art faces +x) ----------
const hold = (m: GameMob, dt: number) => { if (m.stun > 0) { m.stun -= dt; return true; } return false; };
// monkey: sits on a branch, lobs coconuts at Sava in an arc
MOBS.monkey = { tex: 'w7_monkey', body: [95, 100, 110, 150], hp: 2, speed: 0, rate: 5,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.throwT = 900 + Math.random() * 900; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = p.x - m.x; m.setVelocityX(0); m.setFlipX(d < 0);
    m.throwT -= dt; const near = Math.abs(d) < 560 && Math.abs(p.y - m.y) < 360;
    m.setFrame(near && m.throwT < 450 ? 2 : Math.floor((sc.time.now + m.homeX) / 400) % 2);
    // the same arc as before, flown 20% faster: speeds x1.2, gravity x1.44
    if (m.throwT <= 0) { m.throwT = 1600; if (near && Math.abs(d) > 30) { shoot(sc, m.x + Math.sign(d) * 20, m.y - 95, Phaser.Math.Clamp(d / 0.95, -430, 430) * 1.2, (-430 + (p.y - m.y) * 0.5) * 1.2, { key: 'w7_coconut', scale: 0.62, g: 900 * 1.44, hit: 22, life: 3000 }); SFX.tone(500, 260, 0.08, 'triangle', 0.04); } }
  } };
// frog: sits, then hops at Sava
MOBS.frog = { tex: 'w7_frog', body: [110, 110, 130, 100], hp: 2, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.hopT = 700 + Math.random() * 900; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = p.x - m.x, onG = m.body.blocked.down;
    if (!onG) { m.setFrame(1); return; }
    m.setFrame(0); m.setVelocityX(0); m.hopT -= dt;
    if (m.hopT <= 0) { m.hopT = 1300; if (Math.abs(d) < 520) { m.setFlipX(d < 0); m.setVelocity(Math.sign(d) * 210, -640); SFX.tone(260, 520, 0.08, 'square', 0.03); } }
  } };
// snake: hangs on a liana from a branch (entity row = the branch), lunges when Sava walks under it. dir sets which way it lunges
MOBS.snake = { tex: 'w7_snake', body: [60, 150, 150, 110], hp: 1, speed: 0, rate: 2,
  init(sc, m) {
    const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.setFrame(0); m.sdir = e.dir || 1; m.strikeT = 0; m.cd = 0;
    m.setFlipX(m.sdir < 0); m.setOrigin(m.sdir < 0 ? 190 / 280 : 90 / 280, 0); m.y = e.row! * TILE; if (m.sdir < 0) m.body.setOffset(70, 150);
  },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = (p.x - m.x) * m.sdir; m.setVelocity(0, 0);
    m.strikeT = Math.max(0, m.strikeT - dt); m.cd = Math.max(0, m.cd - dt);
    if (!m.strikeT && !m.cd && d > -20 && d < 190 && p.y > m.y + 60) { m.strikeT = 700; m.cd = 1700; SFX.tone(900, 300, 0.1, 'sawtooth', 0.03); }
    m.setFrame(m.strikeT ? 1 : 0);
  } };
// parrot: circles above its spot, dives at Sava, flies back up
MOBS.parrot = { tex: 'w7_parrot', body: [140, 110, 130, 90], hp: 1, speed: 0, rate: 7,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.homeY = m.y; m.ps = 'fly'; m.cd = 1500; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, t = sc.time.now / 1000; m.cd -= dt;
    if (m.ps === 'fly') {
      m.anims.stop(); m.setFrame(Math.floor((sc.time.now + m.homeX) / 120) % 2);
      const tx = m.homeX + Math.sin(t * 0.9 + m.ph) * 130; m.setVelocity((tx - m.x) * 2.5, (m.homeY - m.y) * 2.5); m.setFlipX(m.body.velocity.x < 0);
      if (m.cd <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 80) { m.ps = 'dive'; m.tx = p.x; m.ty = p.y - 40; m.anims.stop(); m.setFrame(2); SFX.tone(1200, 700, 0.12, 'square', 0.03); }
    } else if (m.ps === 'dive') {
      const dx = m.tx - m.x, dy = m.ty - m.y, L = Math.hypot(dx, dy) || 1; m.setVelocity(dx / L * 430, dy / L * 430); m.setFlipX(dx < 0);
      if (L < 24 || m.y > WORLD_H - 2 * TILE) { m.ps = 'up'; }
    } else { m.setVelocity(0, -260); if (m.y <= m.homeY) { m.ps = 'fly'; m.second = !m.second; m.cd = m.second ? 0 : 2200; } }
  } };
// fire lizard: paces near its spot, stops and spits a fireball along the ground
MOBS.lizard = { tex: 'w7_lizard', body: [150, 80, 160, 70], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.spitT = 1500 + Math.random() * 1200; m.pdir = -1; },
  upd(sc, m, dt) {
    if (hold(m, dt)) return; const p = sc.player, d = p.x - m.x; m.spitT -= dt;
    if (m.spitT < 450 && Math.abs(d) < 520 && Math.abs(p.y - m.y) < 120) {
      m.setVelocityX(0); m.anims.stop(); m.setFrame(2); m.setFlipX(d < 0);
      if (m.spitT <= 0) {
        m.spitT = 3400; const dir = Math.sign(d) || 1;
        const spit = () => { shoot(sc, m.x + dir * 80, m.y - 30, dir * 330, 0, { key: 'w7_fireball', scale: 0.6, hit: 22, life: 2400 }); sc.shots[sc.shots.length - 1].img.setFlipX(dir > 0); SFX.noise(0.12, 0.08, 700); };
        spit(); sc.time.delayedCall(250, () => { if (m.active && m.alive) spit(); });
      }
      return;
    }
    if (m.spitT <= 0) m.spitT = 3400;
    m.anims.stop(); m.setFrame(Math.floor((sc.time.now + m.homeX) / 160) % 2);
    if (Math.abs(m.x - m.homeX) > 110) m.pdir = m.x > m.homeX ? -1 : 1;
    m.setVelocityX(m.pdir * 55); m.setFlipX(m.pdir < 0);
  } };

declare module '../../engine/game' {
  interface GameMob {
    pdir: number;
    ps: string;
    second: boolean;
    spitT: number;
  }
}
