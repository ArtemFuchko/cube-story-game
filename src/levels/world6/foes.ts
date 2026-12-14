// World 6 foes: rats, sludge slimes, pigeons that drop nuts, trash cans that bite.
import { CS, MOBS, SFX } from '../../engine/core';
import { shoot } from '../shared/combat';

MOBS.rat = { tex: 'w6_rat', body: [40, 30, 100, 56], hp: 1, speed: 150, rate: 12 };
MOBS.bigrat = { tex: 'w6_bigrat', body: [60, 30, 180, 99], hp: 3, speed: 70, rate: 8 };
MOBS.sludge = { ...MOBS.iceslime, tex: 'w6_sludge', body: [20, 20, 180, 165], hp: 2, split: 'sludgeS', init(sc, m) { m.hopT = 600; m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) {
    m.hopT -= dt; const on = m.body.blocked.down, p = sc.player;
    if (!on) m.air = true;
    else if (m.air) { m.air = false; if (Math.abs(p.x - m.x) < 72 && Math.abs(p.body.bottom - m.body.bottom) < 48 && !sc.graced(m)) sc.hurt(Math.sign(p.x - m.x) || 1); }
    if (on && m.hopT <= 0) { m.hopT = 1400; m.dir = Math.sign(p.x - m.x) || m.dir; m.setVelocity(m.dir * 140, -460); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); }
    m.setFlipX(m.dir < 0);
  } };
MOBS.sludgeS = { ...MOBS.iceslimeS, tex: 'w6_sludge', body: [20, 20, 180, 165], init(sc, m) { m.hopT = 300; m.setScale(CS * 0.55); m.anims.stop(); m.setFrame(0); } };
// pigeon: flies to and fro over its home, drops a nut when it passes over the hero, then flies off to fetch another
MOBS.pigeon = { tex: 'w6_pigeon', body: [50, 40, 110, 125], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.homeY = m.y; m.ph = Math.random() * 6; m.dir = -1; m.nutT = 0; m.loaded = true; m.anims.stop(); },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now; m.nutT -= dt;
    if (Math.abs(m.x - m.homeX) > 260) m.dir = Math.sign(m.homeX - m.x);
    m.setVelocity(m.dir * 120, Math.sin(t / 300 + m.ph) * 30); m.setFlipX(m.dir < 0);
    if (m.loaded && m.nutT <= 0 && Math.abs(p.x - m.x) < 26 && p.y > m.y) {
      m.loaded = false; m.nutT = 2200; shoot(sc, m.x, m.y + 6, m.dir * 30, 60, { key: 'w6_nut', scale: 0.6, g: 900, hit: 22, life: 3000 }); SFX.tone(900, 500, 0.08, 'square', 0.04);
    }
    if (!m.loaded && m.nutT <= 1200) m.loaded = true;
    m.setFrame(m.loaded ? 2 : Math.floor(t / 110) % 2);
  } };
// trash can: wakes when the hero comes close, hops at him and bites (lid opens), then falls over and rests
MOBS.bin = { tex: 'w6_bin', body: [60, 115, 150, 177], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.setFrame(0); m.bstate = 'wait'; m.bT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, on = m.body.blocked.down; m.bT -= dt;
    if (m.bstate === 'wait') { m.setVelocityX(0); m.setFrame(Math.abs(dx) < 340 ? 1 : 0); if (Math.abs(dx) < 340 && Math.abs(p.y - m.y) < 120 && m.bT <= 0) { m.bstate = 'hop'; m.bT = 0; } }
    else if (m.bstate === 'hop') {
      if (on && m.bT <= 0) { m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0); m.setVelocity(m.dir * 160, -380); m.bT = 700; m.setFrame(2); SFX.tone(220, 160, 0.06, 'square', 0.04); }
      else if (on) { m.setVelocityX(0); m.setFrame(1); }
      if (on && Math.abs(dx) < 70 && m.bT > 0 && m.bT < 500) { m.bstate = 'rest'; m.bT = 1500; m.setFrame(3); m.setVelocityX(0); }
      if (Math.abs(dx) > 520) m.bstate = 'wait';
    } else if (m.bstate === 'rest') { m.setVelocityX(0); m.setFrame(3); m.harmless = true; if (m.bT <= 0) { m.harmless = false; m.bstate = 'wait'; m.bT = 600; } }
  } };

declare module '../../engine/game' {
  interface GameMob {
    loaded: boolean;
    nutT: number;
  }
}
