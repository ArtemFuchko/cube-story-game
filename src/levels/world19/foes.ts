// World 19 foes: scarecrows, bats, spiders, skeletons and trick-or-treat doors.
import { MOBS, SFX, TILE } from '../../engine/core';
import type { LvEntSpec, LvScene } from '../shared/types';
import type { GameMob } from '../../engine/game';
import { inBeam, HWS } from './mechanics';

// pumpkin-head scarecrow: walks around its home; when the hero comes close it gets angry and runs at him
MOBS.scare = { tex: 'w19_scare', body: [125, 150, 70, 180], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; },
  upd(sc, m) {
    const p = sc.player, near = !sc.ghostOn && Math.abs(p.x - m.x) < 300 && Math.abs(p.y - m.y) < 120;
    if (near) m.dir = Math.sign(p.x - m.x) || m.dir;
    else if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.setVelocityX(m.dir * (near ? 135 : 55)); m.setFlipX(m.dir < 0);
    m.setFrame(near ? 4 + (Math.floor(sc.time.now / 120) % 2) : Math.floor(sc.time.now / 160) % 4);
  } };
// candy bat: flies in a wave around its home and swoops at the hero; in the lantern beam it falls asleep
MOBS.hbat = { tex: 'w19_bat', body: [110, 110, 90, 70], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'fly'; m.t = 1200; m.homeY = m.y - 20; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (inBeam(sc, m.x, m.y - 30)) { if (m.st !== 'sleep') SFX.tone(600, 300, 0.2, 'sine', 0.04); m.st = 'sleep'; m.t = 2500; }
    if (m.st === 'sleep') {
      m.harmless = true; m.setVelocity(0, 0); m.setFrame(3);
      if (m.t <= 0) { m.st = 'fly'; m.harmless = false; m.t = 1500; }
      return;
    }
    if (m.st === 'fly') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 170 - m.x) * 1.4, (m.homeY + Math.sin(t * 2.2 + m.ph) * 34 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 110) % 2);
      if (m.t <= 0 && !sc.ghostOn && Math.abs(p.x - m.x) < 320) { m.st = 'dive'; m.t = 800; const tx = p.x, ty = p.y - 50, d = Math.hypot(tx - m.x, ty - m.y) || 1; m.setVelocity((tx - m.x) / d * 400, (ty - m.y) / d * 400); m.setFlipX(tx < m.x); SFX.tone(1100, 700, 0.1, 'square', 0.03); }
    } else { m.setFrame(2); if (m.t <= 0) { m.st = 'fly'; m.t = 2000; } }
  } };
// spider on a thread: hangs high, drops down when the hero walks under it, climbs back up
MOBS.hspid = { tex: 'w19_spider', body: [110, 60, 80, 80], hp: 1, speed: 0, rate: 6,
  init(sc, m) {
    m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop();
    const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); m.topY = e.topY != null ? e.topY : m.y - TILE * 6; m.lowY = m.y; m.highY = m.topY + TILE * 2; m.y = m.highY; m.drop = 0;
    m.thread = sc.add.graphics().setDepth(7);
  },
  upd(sc, m, dt) {
    const p = sc.player, under = !sc.ghostOn && Math.abs(p.x - m.x) < 110;
    m.drop = Phaser.Math.Clamp(m.drop + (under ? 1 : -0.5) * dt / 600, 0, 1);
    m.setVelocity(0, (m.highY + (m.lowY - m.highY) * m.drop - m.y) * 6);
    m.setFrame(under ? 2 : Math.floor(sc.time.now / 200) % 2);
    m.thread!.clear(); m.thread!.lineStyle(2, 0xe8e8ff, 0.8); m.thread!.lineBetween(m.x, m.topY, m.x, m.y - 70);
  } };
// dancing skeleton: dances toward the hero; the first hit drops it into a pile of bones, it gets up again
MOBS.skel = { tex: 'w19_skel', body: [125, 150, 50, 170], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.pileT = 0; },
  onHit(sc: LvScene, m: GameMob) { if (m.hp > 0) { m.pileT = 1600; m.harmless = true; } },
  upd(sc, m, dt) {
    if (m.pileT > 0) { m.pileT -= dt; m.setVelocityX(0); m.setFrame(4); if (m.pileT <= 0) { m.harmless = false; sc.puff(m.x, m.y); } return; }
    const p = sc.player, near = !sc.ghostOn && Math.abs(p.x - m.x) < 380 && Math.abs(p.y - m.y) < 140;
    m.dir = near ? Math.sign(p.x - m.x) || 1 : (m.x < m.homeX - 120 ? 1 : m.x > m.homeX + 120 ? -1 : m.dir || 1);
    m.setVelocityX(m.dir * (near ? 80 : 45)); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / 140) % 4);
  } };

// ---------- 91: trick or treat. A door is a mob that can't be hurt: a hit knocks, the door opens: candies or a spider ----------
MOBS.hdoor = { tex: 'w19_door', body: [108, 250, 124, 200], hp: 99, speed: 0,
  init(sc, m) {
    const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); m.v = e.v || 0; m.trick = !!e.trick; m.open = false; m.knockT = 0;
    m.body.setAllowGravity(false); m.noCollide = true; m.harmless = true; m.anims.stop(); m.setScale(HWS).setOrigin(0.5, 450 / 460).setDepth(3); m.homeY = m.y + 4; m.setFrame(m.v * 4);
  },
  onHit(sc: LvScene, m: GameMob) {
    m.hp = 99; if (m.open || m.knockT > 0) return;
    m.knockT = 500; SFX.tone(220, 160, 0.08, 'square', 0.06); sc.time.delayedCall(170, () => SFX.tone(220, 160, 0.08, 'square', 0.06));
  },
  upd(sc, m, dt) {
    m.setVelocity(0, 0); m.setPosition(m.homeX, m.homeY);
    if (m.open) { m.setFrame(m.v * 4 + 3); return; }
    if (m.knockT <= 0) { m.setFrame(m.v * 4); return; }
    m.knockT -= dt; m.setFrame(m.v * 4 + 1 + (Math.floor(sc.time.now / 60) % 2));
    if (m.knockT > 0) return;
    m.open = true; m.body.enable = false; SFX.play('check');
    if (m.trick) {
      sc.spawnEnt = { topY: m.y - 210 * HWS * 2 } as LvEntSpec; const s = sc.spawnMob('hspid', m.x + 10, m.y - 8); sc.spawnEnt = null; s.drop = 1;
    } else for (let i = 0; i < 4; i++) {
      // a static body doesn't follow a tween: move it once the candy has landed
      const d = sc.dias.create(m.x, m.y - 90, 'w19_candy', i).setScale(0.42); d.body.setCircle(30, 20, 0);
      sc.tweens.add({ targets: d, x: m.x - 75 + i * 50, duration: 420, delay: i * 80 });
      sc.tweens.add({ targets: d, y: m.y - 16, duration: 420, delay: i * 80, ease: 'Bounce.out', onComplete: () => d.active && d.refreshBody() });
    }
  } };

declare module '../../engine/game' {
  interface GameMob {
    drop: number;
    knockT: number;
    lowY: number;
    pileT: number;
    trick: boolean;
  }
}
