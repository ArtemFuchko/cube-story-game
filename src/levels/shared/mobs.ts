// Mobs that worlds 1-4, 11 and 12 share: their MOBS entries and the update of each kind.
// The engine keeps the generic walk, rise and hang.
import { CS, MOBS, SFX, TILE, WORLD_H, mixin, txt } from '../../engine/core';
import { isSolid } from './tiles';
import { MODE_KEYS } from './types';
import type { LvScene } from './types';
import { Game } from '../../engine/game';
import type { GameMiniShock, GameMob } from '../../engine/game';

MODE_KEYS.push('miniShocks');
declare module '../../engine/game' {
interface Game {
  miniShocks: GameMiniShock[];
  guardBlock(m: GameMob, side: number): void;
  wakeArmor(m: GameMob): void;
  updateMutant(m: GameMob, dt: number): void;
  updateBat(m: GameMob, dt: number): void;
  updateSlime(m: GameMob, dt: number): boolean;
  updateJumper(m: GameMob, dt: number): boolean;
  updateGull(m: GameMob, dt: number): void;
  updatePirate(m: GameMob, dt: number): boolean;
  updateArcher(m: GameMob, dt: number): void;
  updateBrute(m: GameMob, dt: number): boolean;
  miniShock(x: number, gy: number, dir: number, dist: number): void;
  updateIfrit(m: GameMob, dt: number): void;
  updateGuard(m: GameMob, dt: number): boolean;
  updateGhost(m: GameMob, dt: number): void;
  updateArmorSleep(m: GameMob): void;
}
}

Object.assign(MOBS, {
  zombie: { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 3, speed: 45 },
  skeleton: { tex: 'skeleton_walk', body: [70, 170, 75, 175], hp: 1, speed: 90 },
  spider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 1, speed: 110 },
  // the big mutant is a tank: hits don't push him back; near the hero he stops for a moment, gets angry (red, flailing arms) and charges 30% faster
  mutant: { tex: 'mutant_walk', body: [140, 140, 105, 308], hp: 5, speed: 45, upd(sc, m, dt) { sc.updateMutant(m, dt); }, sureDrop: true, knock(sc, m) { m.setVelocityX(0); m.stun = 60; } },
  zriser: { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 2, speed: 55, rise: 'zriser_rise', riseSpeed: 80, riseAnim: 'zriser_rise' },
  jspider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 2, speed: 70, init(sc, m) { m.jstate = 'walk'; m.jT = 0; }, upd: (sc, m, dt) => !!sc.updateJumper(m, dt) },
  archer: { tex: 'archer_shoot', body: [118, 170, 70, 175], hp: 2, speed: 0, init(sc, m) { m.shootT = 1200 + Math.random() * 800; m.body.setAllowGravity(true); }, upd(sc, m, dt) { sc.updateArcher(m, dt); }, knock(sc, m) { m.setVelocity(0, -120); m.drawing = false; m.shootT = Math.max(m.shootT, 900); } },
  // the crab walks in dashes: run, stop, run
  crab: { tex: 'isle_crab_walk', body: [45, 45, 120, 75], hp: 1, speed: 170, init(sc, m) { m.dashT = Math.random() * 500; m.dashOn = true; }, upd(sc, m, dt) {
    m.dashT -= dt; if (m.dashT <= 0) { m.dashOn = !m.dashOn; m.dashT = m.dashOn ? 650 : 450; if (m.dashOn) m.anims.resume(); else m.anims.pause(); } m.speed = m.dashOn ? 170 : 0;
    return false;
  } },
  drowned: { tex: 'isle_drowned_walk', body: [120, 140, 75, 205], hp: 2, speed: 55, rise: 'isle_drowned_rise', wet: true, riseAnim: 'drowned_rise' },
  gull: { tex: 'isle_gull_fly', body: [80, 90, 90, 55], hp: 1, speed: 0, init(sc, m, x, y) { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.gstate = 'fly'; m.gT = 1500; m.ph = Math.random() * 6; }, upd(sc, m, dt) { sc.updateGull(m, dt); }, knock(sc, m, dir) { m.setVelocity(0, 0); m.x += dir * 16; } },
  bat: { tex: 'cave_bat', body: [75, 55, 95, 60], hp: 1, speed: 0, init(sc, m, x, y) { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y; m.bstate = 'fly'; m.bT = 1200 + Math.random() * 800; m.ph = Math.random() * 6; }, upd(sc, m, dt) { sc.updateBat(m, dt); }, knock(sc, m, dir) { sc.tweens.killTweensOf(m); m.setVelocity(0, 0); m.x += dir * 20; m.bstate = 'fly'; m.homeY = Math.min(m.homeY, m.y); m.bT = 1500; m.clearTint(); } },
  slime: { tex: 'cave_slime', body: [45, 50, 125, 110], hp: 2, speed: 60, init(sc, m) { m.hopT = 600 + Math.random() * 600; m.anims.stop(); m.setFrame(0); }, upd: (sc, m, dt) => !!sc.updateSlime(m, dt), split: 'slimeS' },
  slimeS: { tex: 'cave_slime', body: [45, 50, 125, 110], hp: 1, speed: 80, init(sc, m) { m.hopT = 600 + Math.random() * 600; m.anims.stop(); m.setFrame(0); m.setScale(CS * 0.6); m.hopT = 300; }, upd: (sc, m, dt) => !!sc.updateSlime(m, dt) },
  golem: { tex: 'cave_golem', body: [60, 45, 100, 165], hp: 4, speed: 35, init(sc, m) { m.anims.timeScale = 0.6; }, knock(sc, m, dir) { m.setVelocity(dir * 60, -80); } },
  hspider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 1, speed: 130, init(sc, m, x, y) { const cy = sc.ceilBelow(x); m.hanging = true; m.alive = false; m.body.enable = false; m.anims.stop(); m.setTexture('cave_hspider'); m.setOrigin(0.5, 10 / 210); m.setPosition(x, cy + 70); m.ceilY = cy; m.thread = sc.add.graphics().setDepth(7); m.sway = Math.random() * 6; } },
  pirate: { tex: 'isle_pirate_walk', body: [118, 165, 70, 175], hp: 2, speed: 65, init(sc, m) { m.atkT = 600; m.swingTex = 'isle_pirate_swing'; m.walkKey = 'pirate_walk'; m.tellMs = 400; }, upd: (sc, m, dt) => !!sc.updatePirate(m, dt) },
  pigw: { tex: 'lava_pigw_walk', body: [135, 215, 70, 180], hp: 2, speed: 62, init(sc, m) { m.atkT = 600; m.swingTex = 'lava_pigw_swing'; m.walkKey = 'pigw_walk'; m.tellMs = 300; m.atkR = 163; m.atkCd = 1000; }, upd: (sc, m, dt) => !!sc.updatePirate(m, dt) },
  brute: { tex: 'lava_brute_walk', body: [165, 270, 80, 215], hp: 5, speed: 34, init(sc, m) { m.atkT = 900; }, upd: (sc, m, dt) => !!sc.updateBrute(m, dt), afterHit(m) { if (m.raising) m.stun = 0; } },
  ifrit: { tex: 'lava_ifrit', body: [110, 130, 80, 140], hp: 2, speed: 0, init(sc, m, x, y) { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.shootT = 1500 + Math.random() * 800; m.ph = Math.random() * 6; }, upd(sc, m, dt) { sc.updateIfrit(m, dt); }, knock(sc, m, dir) { m.setVelocity(0, 0); m.x += dir * 16; m.homeX += dir * 16; } },
  guard: { tex: 'castle_guard_walk', body: [185, 175, 70, 205], hp: 3, speed: 40, init(sc, m) { m.atkT = 900; }, upd: (sc, m, dt) => !!sc.updateGuard(m, dt), block(sc, m, via) { if (via === 'slide' || m.recover) return false; const p = sc.player, side = Math.sign(p.x - m.x) || 1, fromAbove = p.body.bottom < m.body.y + 26; if (side === (m.dir || 1) && !fromAbove) { sc.guardBlock(m, side); return true; } return false; }, knock(sc, m, dir) { m.setVelocity(dir * 60, -80); } },
  sknight: { tex: 'castle_sknight_walk', body: [125, 180, 70, 185], hp: 4, speed: 60, init(sc, m) { m.atkT = 600; m.swingTex = 'castle_sknight_swing'; m.walkKey = 'sknight_walk'; m.tellMs = 600; m.atkCd = 1800; }, upd: (sc, m, dt) => !!sc.updatePirate(m, dt) },
  ghost: { tex: 'castle_ghost', body: [170, 150, 100, 170], hp: 2, speed: 0, init(sc, m, x, y) { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.gstate = 'float'; m.gT = 1600 + Math.random() * 800; m.atkCd = 1200; m.ph = Math.random() * 6; m.setAlpha(0.85); }, upd(sc, m, dt) { sc.updateGhost(m, dt); }, immune: (m) => !!m.faded, block(sc, m) { if (!m.faded) return false; SFX.tone(300, 600, 0.12, 'sine', 0.06); return true; }, knock(sc, m, dir) { sc.tweens.killTweensOf(m); m.setVelocity(0, 0); m.x += dir * 20; m.gstate = 'back'; m.gT = 600; } },
  larmor: { tex: 'castle_armor_walk', body: [180, 175, 75, 205], hp: 3, speed: 55, init(sc, m) { m.atkT = 500; m.swingTex = 'castle_armor_swing'; m.walkKey = 'larmor_walk'; m.tellMs = 450; m.asleep = true; m.harmless = true; m.anims.stop(); m.setTexture('castle_armor_stand', 0); m.setFlipX(true); }, upd(sc, m, dt) {
    if (!m.asleep) return !!sc.updatePirate(m, dt);
    sc.updateArmorSleep(m);
  }, onStruck(sc, m) { if (m.asleep) sc.wakeArmor(m); } },
} satisfies typeof MOBS);

mixin(Game, class {
  updateMutant(this: Game, m: GameMob, dt: number) {
    const sc = this as LvScene;
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 270 && Math.abs(p.y - m.y) < 160, far = Math.abs(dx) > 480;
    const row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], ground = (c: number) => row && isSolid(row[Math.floor(c / TILE)]);
    if (m.rage > 0) { m.rage -= dt; m.setVelocityX(0); m.x += Math.sin(sc.time.now / 25) * 1.5; if (m.rage <= 0) { m.angry = true; m.play('mutant_angry'); } return; }
    if (!m.angry && near && !m.calmT) { m.rage = 500; m.anims.pause(); if (m.preFX) { if (!m.rageFx) m.rageFx = m.preFX.addGlow(0xff3a2a, 6, 0, false, 0.1, 12); } else m.setTint(0xff8a7a); SFX.play('ready'); m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0);
      const mk = txt(sc, m.x + 30, m.body.y - 20, '💢', 30, '#ff4a3a', 0).setDepth(14); sc.tweens.add({ targets: mk, y: mk.y - 30, alpha: 0, delay: 500, duration: 500, onComplete: () => mk.destroy() }); return; }
    if (m.angry && far) { m.angry = false; m.clearTint(); if (m.rageFx) { m.preFX!.remove(m.rageFx); m.rageFx = null; } m.play('mutant_walk'); m.calmT = 1500; }
    if (m.calmT) { m.calmT = Math.max(0, m.calmT - dt); }
    if (m.angry) { m.dir = Math.sign(dx) || m.dir; if (!m.preFX && !m.isTinted) m.setTint(0xff8a7a); if (Math.abs(dx) < 135 && Math.abs(p.y - m.y) < 120 && p.inv <= 0 && !sc.graced(m)) sc.hurt(Math.sign(dx) || 1); }   // the flailing arms reach further than the body
    const ahead = m.x + m.dir * 50;
    if (!ground(ahead) || m.body.blocked.left || m.body.blocked.right) { if (m.angry) { m.setVelocityX(0); m.setFlipX(m.dir < 0); return; } m.dir *= -1; }
    m.setVelocityX(m.dir * m.speed * (m.angry ? 1.3 : 1)); m.setFlipX(m.dir < 0);
  }
  updateBat(this: Game, m: GameMob, dt: number) {
    const p = this.player, t = this.time.now;
    if (m.bstate !== 'fly') return;
    const nx = m.homeX + Math.sin(t / 900 + m.ph) * 110; m.setFlipX(nx < m.x); m.x = nx; m.y = m.homeY + Math.sin(t / 260 + m.ph) * 26; m.setVelocity(0, 0);
    m.bT -= dt;
    if (m.bT <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 40) {
      m.bstate = 'tell'; const tx = p.x, ty = p.y - 50, dir = Math.sign(tx - m.x) || 1; m.setFlipX(dir < 0);
      m.anims.timeScale = 2.5; this.tweens.add({ targets: m, y: m.y - 18, duration: 380, yoyo: true }); m.setTint(0xff9090);
      this.time.delayedCall(450, () => {
        if (!m.active || !m.alive) return; m.clearTint(); SFX.play('swing'); m.bstate = 'swoop';
        this.tweens.add({ targets: m, x: tx, y: ty, duration: Math.max(150, Math.hypot(tx - m.x, ty - m.y) / 0.43), ease: 'Quad.in', onComplete: () => {
          if (!m.active || !m.alive) return;
          this.tweens.add({ targets: m, x: tx + dir * 200, y: m.homeY, duration: 650, ease: 'Quad.out', onComplete: () => { if (!m.active || !m.alive) return; m.anims.timeScale = 1; m.homeX = m.x - Math.sin(this.time.now / 900 + m.ph) * 110; m.bstate = 'fly'; m.bT = 1500; } });
        } });
      });
    }
  }
  updateSlime(this: Game, m: GameMob, dt: number) {
    const onG = m.body.blocked.down; m.hopT -= dt;
    if (!onG) return true;
    m.setVelocityX(0); if ((m.frame.name as string | number) !== 0 && m.hopT > 150) m.setFrame(0);
    if (m.hopT <= 150 && m.hopT > 0) { m.setFrame(1); return true; }
    if (m.hopT <= 0) {
      const p = this.player, dx = p.x - m.x; if (Math.abs(dx) < 380) m.dir = Math.sign(dx) || m.dir;
      const ahead = m.x + m.dir * 60, row = this.L.grid[Math.floor((m.body.bottom + 6) / TILE)], col = Math.floor(ahead / TILE);
      if (!(row && isSolid(row[col]))) m.dir *= -1;
      m.setVelocity(m.dir * (m.type === 'slimeS' ? 150 : 120), m.type === 'slimeS' ? -360 : -420); m.setFlipX(m.dir < 0); m.setFrame(0);
      m.hopT = (m.type === 'slimeS' ? 700 : 1000) + Math.random() * 400; SFX.play('jump');
    }
    return true;
  }
  updateJumper(this: Game, m: GameMob, dt: number) {
    const p = this.player, dx = p.x - m.x, onG = m.body.blocked.down;
    m.jT -= dt;
    if (m.jstate === 'walk') {
      if (onG && Math.abs(dx) < 384 && Math.abs(p.y - m.y) < 100) {
        m.jstate = 'crouch'; m.jT = 400; m.jdir = Math.sign(dx) || 1; m.setVelocityX(0); m.setFlipX(m.jdir < 0); m.anims.pause();
        this.tweens.add({ targets: m, scaleY: CS * 0.8, scaleX: CS * 1.12, duration: 120 });
        m.shake = this.tweens.add({ targets: m, x: m.x + 3, yoyo: true, repeat: 4, duration: 40 });
        return true;
      }
      return false;
    }
    if (m.jstate === 'crouch') { m.setVelocityX(0); if (m.jT <= 0) { m.jstate = 'air'; m.jT = 150; m.setScale(CS); m.setVelocity(m.jdir * 300, -560); m.setAngle(-18 * m.jdir); m.anims.resume(); SFX.play('jump'); } return true; }
    if (m.jstate === 'air') { if (m.jT <= 0 && onG) { m.jstate = 'rest'; m.jT = 1200; m.setAngle(0); m.setVelocityX(0); this.puff(m.x, m.y); } else m.setAngle(Phaser.Math.Clamp(m.body.velocity.y / 30, -25, 25) * m.jdir); if (m.y > WORLD_H + 100) { m.alive = false; m.destroy(); } return true; }
    if (m.jstate === 'rest') { m.setVelocityX(0); if (m.jT <= 0) m.jstate = 'walk'; return true; }
    return false;
  }
  updateGull(this: Game, m: GameMob, dt: number) {
    const p = this.player, t = this.time.now;
    if (m.gstate !== 'fly') return;
    const nx = m.homeX + Math.sin(t / 1100 + m.ph) * 140; m.setFlipX(nx < m.x); m.x = nx; m.y = m.homeY + Math.sin(t / 380 + m.ph) * 8; m.setVelocity(0, 0);
    m.gT -= dt;
    if (m.gT <= 0 && Math.abs(p.x - m.x) < 320 && p.y > m.y + 60) {
      m.gstate = 'tell'; const tx = p.x, gy = this.groundBelow(tx, m.y + 40), dir = Math.sign(tx - m.x) || 1;
      m.anims.timeScale = 2.5; m.setFlipX(dir < 0);
      const sh = m.shadowG = this.add.ellipse(tx, gy - 2, 70, 14, 0x1c1420, 0.4).setDepth(6).setScale(0.3);
      this.tweens.add({ targets: sh, scale: 1, duration: 800 }); SFX.play('ready');
      this.time.delayedCall(800, () => {
        if (!m.active || !m.alive) { sh.destroy(); return; }
        m.gstate = 'dive'; m.anims.stop(); m.setTexture('isle_gull_dive'); SFX.play('swing');
        this.tweens.add({ targets: m, x: tx, y: gy - 30, duration: 520, ease: 'Quad.in', onComplete: () => {
          sh.destroy(); if (!m.active || !m.alive) return; m.anims.timeScale = 1; m.play('gull_walk');
          this.tweens.add({ targets: m, x: tx + dir * 220, y: m.homeY, duration: 700, ease: 'Quad.out', onComplete: () => { if (!m.active || !m.alive) return; m.homeX = m.x - Math.sin(this.time.now / 1100 + m.ph) * 140; m.gstate = 'fly'; m.gT = 2200; } });
        } });
      });
    }
  }
  updatePirate(this: Game, m: GameMob, dt: number) {
    const p = this.player, dx = p.x - m.x; m.atkT -= dt;
    if (m.swinging) { m.setVelocityX(0); return true; }
    if (m.atkT <= 0 && Math.abs(dx) < (m.atkR || 130) && Math.abs(p.y - m.y) < 90) {
      m.swinging = true; m.setVelocityX(0); m.anims.stop(); m.setTexture(m.swingTex, 0); m.dir = Math.sign(dx) || 1; m.setFlipX(m.dir < 0);
      this.time.delayedCall(m.tellMs || 400, () => {
        if (!m.active || !m.alive) return; m.setFrame(1); SFX.play('swing');
        const d = this.player.x - m.x; if (Math.sign(d) === m.dir && Math.abs(d) < (m.atkR || 130) + 10 && Math.abs(this.player.y - m.y) < 100) this.hurt(m.dir);
        this.time.delayedCall(300, () => { if (!m.active || !m.alive) return; m.swinging = false; m.atkT = m.atkCd || 1300; m.play(m.walkKey); });
      });
      return true;
    }
    return false;
  }
  updateArcher(this: Game, m: GameMob, dt: number) {
    const p = this.player, dx = p.x - m.x; m.setVelocityX(0); m.setFlipX(dx < 0);
    if (m.drawing) return;
    m.shootT -= dt;
    if (m.shootT <= 0 && Math.abs(dx) < 600 && Math.abs(dx) > 40 && Math.abs(p.y - m.y) < 320) {
      m.drawing = true; m.play('archer_draw');
      this.time.delayedCall(500, () => {
        m.drawing = false; m.shootT = 2200; if (!m.active || !m.alive) return; m.play('archer_walk');
        const dir = p.x < m.x ? -1 : 1, sx = m.x + dir * 50, sy = m.y - 60, tx = p.x, ty = p.y - 60, an = Math.atan2(ty - sy, tx - sx);
        const a = this.arrows.create(sx, sy, 'arrow').setScale(0.6).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(60, 14);
        a.setRotation(an); a.setVelocity(Math.cos(an) * 360, Math.sin(an) * 360); SFX.play('swing');
        this.time.delayedCall(2600, () => a.active && a.destroy());
      });
    }
  }
  // ---------- level 4 foes: brute, ifrit, lava fireballs ----------
  updateBrute(this: Game, m: GameMob, dt: number) {
    const p = this.player, dx = p.x - m.x; m.atkT -= dt;
    if (m.raising) { m.setVelocityX(0); return true; }
    if (m.atkT <= 0 && Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 100) {
      m.raising = true; m.setVelocityX(0); m.anims.stop(); m.setTexture('lava_brute_slam', 0); m.dir = Math.sign(dx) || 1; m.setFlipX(m.dir < 0); SFX.play('ready');
      this.tweens.add({ targets: m, x: m.x + 2, yoyo: true, repeat: 7, duration: 50 });
      this.time.delayedCall(800, () => {
        if (!m.active || !m.alive) return;
        m.setFrame(1); SFX.play('sava'); this.cameras.main.shake(200, 0.007);
        const gy = m.body.bottom; this.puff(m.x + m.dir * 70, gy);
        for (const d of [-1, 1]) this.miniShock(m.x + d * 50, gy, d, 200);
        const d2 = this.player.x - m.x; if (Math.sign(d2) === m.dir && Math.abs(d2) < 125 && Math.abs(this.player.y - m.y) < 100) this.hurt(m.dir);
        this.time.delayedCall(450, () => { if (!m.active || !m.alive) return; m.raising = false; m.atkT = 1900; m.play('brute_walk'); });
      });
      return true;
    }
    return false;
  }
  miniShock(this: Game, x: number, gy: number, dir: number, dist: number) {
    const w = this.add.sprite(x, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.5).setDepth(9).setTint(0xffb070).play('shockwave') as GameMiniShock;
    w.setFlipX(dir < 0); w.vx = dir * 280; w.left = dist; (this.miniShocks = this.miniShocks || []).push(w); this.addTicker(tickMiniShocks);
  }
  updateIfrit(this: Game, m: GameMob, dt: number) {
    const p = this.player, t = this.time.now, dx = p.x - m.x, near = Math.abs(dx) < 620;
    const tx = near ? Phaser.Math.Clamp(p.x + (m.x < p.x ? -250 : 250), m.homeX - 280, m.homeX + 280) : m.homeX + Math.sin(t / 1300 + m.ph) * 120;
    m.x += (tx - m.x) * Math.min(1, dt / 700); m.y = m.homeY + Math.sin(t / 420 + m.ph) * 12; m.setVelocity(0, 0); m.setFlipX(dx < 0);
    if (m.telling) return;
    m.shootT -= dt;
    if (m.shootT <= 0 && near && Math.abs(dx) > 60) {
      m.telling = true; m.play('ifrit_tell'); SFX.play('ready');
      this.time.delayedCall(500, () => {
        m.telling = false; m.shootT = 2400 + Math.random() * 600; if (!m.active || !m.alive) return; m.play('ifrit_walk');
        const n = Math.random() < 0.5 ? 1 : 2;
        for (let i = 0; i < n; i++) this.time.delayedCall(i * 260, () => {
          if (!m.active || !m.alive) return;
          const pl = this.player, sx = m.x + (pl.x < m.x ? -40 : 40), sy = m.y - 90, an = Math.atan2(pl.y - 60 - sy, pl.x - sx);
          const a = this.arrows.create(sx, sy, 'lava_sfire').setScale(0.8).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(40, 30);
          a.setRotation(an); a.setVelocity(Math.cos(an) * 300, Math.sin(an) * 300); SFX.play('swing');
          this.time.delayedCall(3000, () => a.active && a.destroy());
        });
      });
    }
  }
  updateGuard(this: Game, m: GameMob, dt: number) {
    const p = this.player, dx = p.x - m.x; m.atkT -= dt;
    if (m.busy) { m.setVelocityX(0); return true; }
    if (Math.abs(dx) < 420 && Math.abs(p.y - m.y) < 140) { m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0); }
    if (m.atkT <= 0 && Math.abs(dx) < 170 && Math.abs(p.y - m.y) < 100) {
      m.busy = true; m.setVelocityX(0); m.anims.stop(); m.setTexture('castle_guard_thrust', 0); SFX.play('ready');
      this.time.delayedCall(500, () => {
        if (!m.active || !m.alive) return; m.setFrame(1); SFX.play('swing'); m.x += m.dir * 10;
        const d = this.player.x - m.x; if (Math.sign(d) === m.dir && Math.abs(d) < 180 && Math.abs(this.player.y - m.y) < 100) this.hurt(m.dir);
        m.recover = true; m.setTint(0xc8c0ff);
        this.time.delayedCall(800, () => { if (!m.active || !m.alive) return; m.recover = false; m.clearTint(); m.busy = false; m.atkT = 1400; m.play('guard_walk'); });
      });
      return true;
    }
    if (Math.abs(dx) < 130) { m.setVelocityX(0); return true; }
    return false;
  }
  updateGhost(this: Game, m: GameMob, dt: number) {
    const p = this.player, t = this.time.now, dx = p.x - m.x; m.gT -= dt; m.atkCd -= dt;
    if (m.gstate === 'tell' || m.gstate === 'dash') return;
    if (m.gstate === 'back') { if (m.gT <= 0) m.gstate = 'float'; return; }
    const tx = Math.abs(dx) < 600 ? Phaser.Math.Clamp(p.x - Math.sign(dx || 1) * 160, m.homeX - 320, m.homeX + 320) : m.homeX;
    m.x += (tx - m.x) * Math.min(1, dt / 900); m.y = m.homeY + Math.sin(t / 500 + m.ph) * 14; m.setVelocity(0, 0); m.setFlipX(dx < 0);
    if (m.gT <= 0) {
      m.faded = !m.faded; m.harmless = m.faded; m.gT = m.faded ? 1300 : 2000;
      this.tweens.add({ targets: m, alpha: m.faded ? 0.18 : 0.85, duration: 260 });
    }
    if (!m.faded && m.atkCd <= 0 && Math.abs(dx) < 380 && Math.abs(p.y - m.y) < 220) {
      m.gstate = 'tell'; m.anims.stop(); m.setTexture('castle_ghost_tell', 0); SFX.play('ready');
      this.tweens.add({ targets: m, alpha: 1, duration: 120 }); m.setTint(0xffffff);
      this.time.delayedCall(500, () => {
        if (!m.active || !m.alive) return; m.clearTint(); m.setFrame(1); m.gstate = 'dash'; SFX.play('swing');
        const ex = this.player.x, ey = Math.min(this.player.y - 30, 9 * TILE - 20);
        this.tweens.add({ targets: m, x: ex, y: ey, duration: 420, ease: 'Quad.in', onComplete: () => {
          if (!m.active || !m.alive) return;
          this.tweens.add({ targets: m, x: m.homeX + Phaser.Math.Between(-120, 120), y: m.homeY, duration: 700, ease: 'Sine.out', onComplete: () => { if (!m.active || !m.alive) return; m.gstate = 'float'; m.atkCd = 2200; m.gT = 900; m.play('ghost_walk'); } });
        } });
      });
    }
  }
  updateArmorSleep(this: Game, m: GameMob) {
    const p = this.player; m.setVelocityX(0);
    if (Math.abs(p.x - m.x) < 200 && Math.abs(p.y - m.y) < 150) this.wakeArmor(m);
  }
  // ---------- level 5 foes ----------
  guardBlock(this: Game, m: GameMob, side: number) {
    const p = this.player; SFX.tone(1400, 900, 0.09, 'square', 0.08); SFX.noise(0.06, 0.15, 6000);
    const sx = m.x + side * 34, sy = m.body.y + m.body.height * 0.45;
    for (let i = 0; i < 7; i++) { const c = this.add.star(sx, sy, 4, 2, 7, 0xffffff).setDepth(20); const a = (side > 0 ? 0 : Math.PI) + Phaser.Math.FloatBetween(-0.9, 0.9); this.tweens.add({ targets: c, x: sx + Math.cos(a) * 46, y: sy + Math.sin(a) * 46, alpha: 0, duration: 260, onComplete: () => c.destroy() }); }
    p.setVelocityX(side * 240); p.attacking = 0;
    if (!m.blockTxt || !m.blockTxt.active) { m.blockTxt = txt(this, m.x, m.body.y - 18, tr('Бий ззаду!'), 16, '#bfe8ff', 5).setDepth(20); this.tweens.add({ targets: m.blockTxt, y: m.blockTxt.y - 26, alpha: 0, delay: 500, duration: 500, onComplete: () => m.blockTxt && m.blockTxt.destroy() }); }
  }
  wakeArmor(this: Game, m: GameMob) {
    if (!m.asleep) return; m.asleep = false; m.dir = Math.sign(this.player.x - m.x) || 1; m.setFlipX(m.dir < 0);
    m.setTexture('castle_armor_wake', 0); SFX.play('ready'); m.stun = 600;
    const ex = txt(this, m.x, m.body.y - 30, '!', 40, '#ff3a3a', 7).setDepth(20);
    this.tweens.add({ targets: ex, scale: 1.4, yoyo: true, duration: 150, repeat: 1, onComplete: () => this.tweens.add({ targets: ex, alpha: 0, duration: 200, onComplete: () => ex.destroy() }) });
    this.time.delayedCall(600, () => { if (!m.active || !m.alive) return; m.harmless = false; m.play('larmor_walk'); m.atkT = 300; });
  }
});

// the small shock waves of the brute run along the floor until they reach their distance or a gap
function tickMiniShocks(sc: LvScene, dt: number, time: number) {
  const p = sc.player;
  for (const w of (sc.miniShocks || [])) {
    if (!w.active) continue;
    const step = w.vx * dt / 1000; w.x += step; w.left -= Math.abs(step);
    if (time - (w.lastPuff || 0) > 90) { w.lastPuff = time; const c = sc.add.image(w.x, w.y - 10, 'pebble', 1).setScale(0.45).setDepth(18); sc.tweens.add({ targets: c, y: c.y - 36, alpha: 0, duration: 380, onComplete: () => c.destroy() }); }
    if (Math.abs(p.x - w.x) < 30 && p.body.bottom > w.y - 34 && !p.low) sc.hurt(w.vx > 0 ? 1 : -1);
    const row = sc.L.grid[Math.floor((w.y + 6) / TILE)];
    if (w.left <= 0 || !row || !isSolid(row[Math.floor(w.x / TILE)])) { w.active = false; sc.tweens.add({ targets: w, alpha: 0, duration: 150, onComplete: () => w.destroy() }); }
  }
  if (sc.miniShocks) sc.miniShocks = sc.miniShocks.filter(w => w.active);
}
