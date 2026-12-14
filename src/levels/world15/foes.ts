// World 15 foes: grumpy stumps, spore mushrooms, angry fireflies and thorn vines.
import { CS, MOBS, SFX } from '../../engine/core';
import { shoot } from '../shared/combat';

// ---------- mobs (side views face +x, so flipX means «looks left») ----------
// grumpy stump: walks around its home; when the hero is close on the same floor its eyes go red and it charges, then puffs
MOBS.stump = { tex: 'w15_stump', body: [75, 120, 120, 145], hp: 3, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.st = 'walk'; m.t = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 330 && Math.abs(p.y - m.y) < 90; m.t -= dt;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (m.st === 'walk') {
      if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
      m.setVelocityX(m.dir * 55); m.setFrame(Math.floor(sc.time.now / 200) % 2);
      if (near && m.t <= 0) { m.st = 'charge'; m.t = 1100; m.dir = Math.sign(dx) || m.dir; SFX.tone(220, 140, 0.18, 'square', 0.05); }
    } else if (m.st === 'charge') {
      m.setVelocityX(m.dir * 230); m.setFrame(2 + Math.floor(sc.time.now / 90) % 2);
      if (m.t <= 0 || m.body.blocked.left || m.body.blocked.right) { m.st = 'walk'; m.t = 1300; sc.puff(m.x, m.y); }
    }
    m.setFlipX(m.dir < 0);
  } };
// spore mushroom: sits still; when the hero is in range it squashes and puffs a slow green cloud at him
MOBS.shroom = { tex: 'w15_shroom', body: [95, 150, 95, 115], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.t = 1200 + Math.random() * 600; m.puffT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.setVelocityX(0); m.t -= dt; m.puffT -= dt;
    if (Math.abs(dx) < 520 && Math.abs(p.y - m.y) < 200) m.setFlipX(dx < 0);
    if (m.t <= 0 && Math.abs(dx) < 336 && Math.abs(p.y - m.y) < 200) {
      m.t = 1800; m.puffT = 350; const d = m.flipX ? -1 : 1; SFX.tone(260, 120, 0.2, 'sine', 0.05);
      shoot(sc, m.x + d * 40, m.y - 60, d * 140, 0, { key: 'w15_spore', scale: CS * 0.68, hit: 18, life: 2800 });
    }
    m.setFrame(m.puffT > 0 ? 2 : Math.floor(sc.time.now / 500) % 2);
  } };
// angry firefly: hovers around its home; near the hero it blinks, then dives at the spot where he stood and floats back
MOBS.ffly = { tex: 'w15_fly', body: [130, 60, 110, 80], hp: 1, speed: 0, rate: 12,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'hover'; m.t = 900; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'hover') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 140 - m.x) * 1.5, (m.homeY + Math.sin(t * 2.2 + m.ph) * 20 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 60) % 2);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 320 && p.y > m.y) { m.st = 'blink'; m.t = 700; m.tx = p.x; m.ty = p.y - 40; SFX.tone(1300, 1700, 0.08, 'sine', 0.04); }
    } else if (m.st === 'blink') {
      m.setVelocity(0, 0); m.setFrame(2); m.setTintFill(Math.floor(sc.time.now / 70) % 2 ? 0xffffff : 0xfff07a);
      if (m.t <= 0) { m.clearTint(); m.st = 'dive'; m.t = 800; const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1; m.setVelocity((m.tx - m.x) / d * 450, (m.ty - m.y) / d * 450); m.setFlipX(m.tx < m.x); }
    } else if (m.st === 'dive') { m.setFrame(2); if (m.t <= 0) { m.st = 'hover'; m.t = 2000; } }
  } };
// thorn vine: hides in its root (only two thorns show, it can't be hit); rises when the hero comes close and lashes at him
MOBS.vine = { tex: 'w15_vine', body: [80, 80, 60, 270], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.st = 'hid'; m.t = 0; m.harmless = true; m.body.setAllowGravity(false); m.setVelocity(0, 0); },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, close = Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 160; m.t -= dt; m.setVelocity(0, 0);
    if (m.st === 'hid') {
      m.setFrame(0); m.graceUntil = sc.time.now + 100;
      if (close && m.t <= 0) { m.st = 'up'; m.t = 2200; m.harmless = false; SFX.tone(300, 700, 0.12, 'square', 0.04); }
      return;
    }
    m.setFlipX(dx < 0);
    if (m.st === 'up') { m.setFrame(1 + Math.floor(sc.time.now / 300) % 2); if (Math.abs(dx) < 150 && m.t < 1800) { m.st = 'lash'; m.lt = 500; SFX.tone(900, 400, 0.08, 'square', 0.04); } }
    else if (m.st === 'lash') { m.setFrame(3); m.lt -= dt; if (m.lt <= 0) m.st = 'up'; }
    if (m.t <= 0) { m.st = 'hid'; m.t = 1400; m.harmless = true; }
  } };

declare module '../../engine/game' {
  interface GameMob {
    lt: number;
    puffT: number;
  }
}
