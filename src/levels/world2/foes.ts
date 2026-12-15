// World 2 foes: lake jellies, lava striders and magma golems, the surf rock, flying phantoms.
import { CS, MOBS, SFX, TILE } from '../../engine/core';
import { shoot } from '../shared/combat';

MOBS.jelly = { tex: 'w2_jelly', body: [40, 30, 70, 80], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setOrigin(0.5, 0.5); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.play('w_jelly'); },
  upd(sc, m) { const t = sc.time.now / 1000; m.y = m.homeY + Math.sin(t * 1.4 + m.ph) * 50; m.x = m.homeX + Math.sin(t * 0.6 + m.ph) * 30; m.setVelocity(0, 0); } };

MOBS.surfrock = { tex: 'lava_rock', body: [10, 10, 80, 80], hp: 1, speed: 0,
  init(sc, m) { m.harmless = true; m.setOrigin(0.5, 1).setScale(1.1); m.body.setSize(80, 80).setOffset(10, 10); m.anims.stop(); sc.surfRock = m; sc.rockHome = { x: m.x, y: m.y }; }, upd(sc, m) { m.setVelocityX(0); } };
MOBS.strider = { tex: 'w2_strider', body: [30, 20, 90, 140], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setDepth(6); m.setScale(CS * 1.4); m.rider = sc.add.sprite(m.x, m.y, 'lava_pigw_walk').setScale(CS * 0.85).setDepth(6).play('pigw_walk'); m.surfY = 10 * TILE + 34; m.y = m.surfY; },
  upd(sc, m) { const near = Math.abs(sc.player.x - m.x) < 700; m.setVelocity(near ? -70 : 0, 0); m.y = m.surfY; m.setFlipX(false); } };
MOBS.mgolem = { tex: 'w2_mgolem', body: [50, 20, 110, 120], hp: 3, speed: 0, rate: 5,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setDepth(4).setScale(CS * 1.6); m.y = 10 * TILE + 60; m.throwT = 1200 + Math.random() * 1000; },
  upd(sc, m, dt) {
    m.setVelocity(0, 0); const p = sc.player, dx = p.x - m.x; m.setFlipX(dx > 0);
    if (Math.abs(dx) < 650 && dx < 200) { m.throwT -= dt; if (m.throwT <= 0) { m.throwT = 2300; const T = 1.1, vx = (p.x + 120 - m.x) / T, vy = (p.y - 80 - (m.y - 150) - 0.5 * 900 * T * T) / T; shoot(sc, m.x, m.y - 150, vx, vy, { key: 'lava_fireball', anim: 'fireb', scale: 0.45, g: 900, life: 2600, hit: 30 }); SFX.play('swing'); } }
  } };

MOBS.phant = { tex: 'w2_phantom', body: [260, 160, 200, 80], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setScale(0.42).setOrigin(0.5, 0.6); m.play('w_phantom'); m.homeY = m.y - 20; m.ph = Math.random() * 6; m.setFlipX(true); },
  upd(sc, m, dt) { const p = sc.player, t = sc.time.now / 1000; if (Math.abs(p.x - m.x) > 900) { m.setVelocity(0, 0); return; } m.setVelocity(-90, (p.y - 60 - m.y) * 0.9 + Math.sin(t * 3 + m.ph) * 60); m.setFlipX(true); } };

declare module '../../engine/game' {
  interface Game {
    rockHome: { x: number; y: number; };
    surfRock: GameMob;
  }
  interface GameMob {
    surfY: number;
  }
}
