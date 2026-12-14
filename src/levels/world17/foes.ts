// World 17 foes: sleepwalkers, alarm clocks, night bats, ink blots and the sneeze pillow.
import { CS, MOBS, SFX, TILE } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import type { GameMob } from '../../engine/game';
import { frameT, shotSprite, nmFx } from './mechanics';

const solidAt = (sc: LvScene, x: number, y: number) => { const r = sc.L.grid[Math.floor(y / TILE)]; return !!r && isSolid(r[Math.floor(x / TILE)]); };
// a mob turns back at walls and at the edge of a pit
function walkTurn(sc: LvScene, m: GameMob) {
  if (m.body.blocked.left) m.dir = 1; else if (m.body.blocked.right) m.dir = -1;
  else if (m.body.blocked.down && !solidAt(sc, m.x + m.dir * (m.body.width / 2 + 8), m.body.bottom + 8)) m.dir = -m.dir;
}

// sleepwalking sheep: walks blind with closed eyes and turns at edges; one hit wakes it, then it runs at Sava and butts
MOBS.sleepw = { tex: 'w17_walker', body: [110, 120, 190, 150], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.awake = false; },
  onHit(sc: LvScene, m: GameMob) { if (!m.awake) { m.awake = true; SFX.tone(500, 900, 0.12, 'square', 0.04); } },
  upd(sc, m) {
    const p = sc.player;
    if (m.awake && Math.abs(p.x - m.x) < 460 && Math.abs(p.y - m.y) < 140) m.dir = Math.sign(p.x - m.x) || m.dir;
    walkTurn(sc, m);
    m.setVelocityX(m.dir * (m.awake ? 160 : 55)); m.setFlipX(m.dir < 0);
    m.setFrame(m.awake ? frameT(sc.time.now, 110, 2, 4) : frameT(sc.time.now, 200, 4));
  } };
// grumpy alarm clock: walks to and fro; when Sava is in front it rings and sends a sound wave along the floor
MOBS.alarmc = { tex: 'w17_alarm', body: [100, 110, 125, 200], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.ring = 0; m.cd = 900; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x;
    m.cd -= dt;
    if (m.ring > 0) {
      m.ring -= dt; m.setVelocityX(0); m.setFrame(frameT(sc.time.now, 60, 2, 2));
      if (m.ring <= 0) { m.cd = 2200; SFX.tone(1400, 900, 0.2, 'square', 0.05); shotSprite(sc, 'w17_wave', m.x + m.dir * 50, m.y - 60, m.dir * 330, 0, { hit: 30, life: 1400 }); }
      return;
    }
    if (m.cd <= 0 && Math.abs(dx) < 300 && Math.abs(p.y - m.y) < 90) { m.dir = Math.sign(dx) || m.dir; m.ring = 700; m.setFlipX(m.dir < 0); SFX.tone(1800, 1800, 0.25, 'square', 0.03); return; }
    if (m.x < m.homeX - 110) m.dir = 1; else if (m.x > m.homeX + 110) m.dir = -1;
    walkTurn(sc, m);
    m.setVelocityX(m.dir * 45); m.setFlipX(m.dir < 0); m.setFrame(frameT(sc.time.now, 260, 2));
  } };
// night-light bat: flies around its home; when Sava is near, the lamp on its chest lights up and it dives at him
MOBS.nbat = { tex: 'w17_bat', body: [110, 80, 120, 100], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'fly'; m.t = 1200; m.homeY = m.y - 20; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'fly') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 160 - m.x) * 1.5, (m.homeY + Math.sin(t * 2.2 + m.ph) * 24 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(frameT(sc.time.now, 140, 2));
      if (m.t <= 0 && Math.abs(p.x - m.x) < 320 && p.y > m.y) { m.st = 'aim'; m.t = 450; m.tx = p.x; m.ty = p.y - 50; SFX.tone(900, 1400, 0.1, 'sine', 0.04); }
    } else if (m.st === 'aim') {
      m.setVelocity(0, 0); m.setFrame(2); m.setFlipX(m.tx < m.x);
      if (m.t <= 0) { m.st = 'dive'; m.t = 890; const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1; m.setVelocity((m.tx - m.x) / d * 360, (m.ty - m.y) / d * 360); }
    } else { m.setFrame(2); if (m.t <= 0) { m.st = 'fly'; m.t = 2400; } }
  } };
// shadow blot: a puddle that crawls to Sava; close up it stretches and jumps at him
MOBS.dblot = { tex: 'w17_blot', body: [70, 230, 220, 100], hp: 2, speed: 0, rate: 5,
  init(sc, m) { m.anims.stop(); m.cd = 800; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 420 && Math.abs(p.y - m.y) < 160, ground = m.body.blocked.down;
    m.cd -= dt;
    if (!ground) { m.setFrame(2); return; }
    if (near) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    walkTurn(sc, m);
    if (near && Math.abs(dx) < 180 && m.cd <= 0) { m.cd = 1500; m.setVelocity(m.dir * 230, -520); SFX.tone(200, 500, 0.12, 'sine', 0.05); m.setFrame(2); return; }
    m.setVelocityX(m.dir * (near ? 80 : 40)); m.setFlipX(m.dir < 0); m.setFrame(frameT(sc.time.now, 240, 2));
  } };
// pillow (boss arena): can't be broken; a hit squashes it and sends the feathers at the Nightmare
MOBS.dpillow = { tex: 'w17_pillow', body: [30, 90, 220, 70], hp: 999, speed: 0,
  init(sc, m) { m.anims.stop(); m.harmless = true; m.body.setAllowGravity(false); m.body.moves = false; m.squashT = 0; },
  onHit(sc: LvScene, m: GameMob) { m.hp = 999; m.squashT = 220; nmPillow(sc, m); },
  upd(sc, m, dt) { m.squashT = Math.max(0, m.squashT - dt); m.setFrame(m.squashT > 0 ? 1 : 0); } };
function nmPillow(sc: LvScene, m: GameMob) {
  const k = sc.king; SFX.tone(400, 700, 0.12, 'sine', 0.05);
  for (let i = 0; i < 6; i++) {
    const f = nmFx(sc, sc.add.image(m.x + Phaser.Math.Between(-40, 40), m.y - 40, 'w17_feather').setScale(CS * 0.6).setDepth(14).setAngle(Phaser.Math.Between(0, 360)));
    const aim = k && k.alive && k.visible && sc.bossOn && k.state !== 'hide';
    sc.tweens.add({ targets: f, x: aim ? k.x + Phaser.Math.Between(-30, 30) : f.x + Phaser.Math.Between(-90, 90), y: aim ? k.y - 220 : f.y - Phaser.Math.Between(60, 140), angle: f.angle + 200, duration: 500 + i * 40, ease: 'Sine.out',
      onComplete: () => { f.destroy(); if (i === 5 && aim && k.alive && k.state !== 'hide' && k.state !== 'sneeze') nmSneeze(sc, k); } });
  }
}
function nmSneeze(sc: LvScene, k: GameMob) { k.state = 'sneeze'; k.t = 2600; k.hpMark = k.hp; k.setVelocity(0, 0); SFX.noise(0.3, 0.12, 2500); sc.cameras.main.shake(200, 0.004); }

declare module '../../engine/game' {
  interface GameMob {
    awake: boolean;
    hpMark: number;
    ring: number;
  }
}
