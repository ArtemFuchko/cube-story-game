// Game scene: the generic mob update (walk, rise, hang), the mutant, webs, arrows and lava fire. The mobs that worlds share are in levels/shared/mobs.ts.
import { MOBS, ROWS, SFX, TILE, WORLD_H, mixin } from './core';
import type { LvScene } from '../levels/shared/types';
import { isSolid } from '../levels/shared/tiles';
import { txt } from '../ui/ui';
import { Game } from './game';
import type { GameArrow, GameMob } from './game';
declare module './game' {
interface Game {
  updateMobs(dt: number): void;
  walkMob(m: GameMob): void;
  updateMutant(m: GameMob, dt: number): void;
  ceilBelow(x: number): number;
  updateHanger(m: GameMob): void;
  splatWeb(w: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void;
  slowHero(): void;
  updateRiser(m: GameMob): void;
  breakArrow(a: GameArrow): void;
  updateFire(dt: number, time: number): void;
  guardBlock(m: GameMob, side: number): void;
  wakeArmor(m: GameMob): void;
}
}

mixin(Game, class {
  updateMobs(this: Game, dt: number) {
    const cam = this.cameras.main, vx0 = cam.scrollX - 200, vx1 = cam.scrollX + this.scale.width + 200;
    for (const m of this.mobs.getChildren()) {
      if (m.hidden) { this.updateRiser(m); continue; }
      if (m.hanging) { this.updateHanger(m); continue; }
      if (!m.alive || m.isBoss) continue;
      // a foe that fell into a pit counts as beaten, else the mob star could not be won
      if (m.y > WORLD_H + 40) { if (m.cid != null && MOBS[m.type] && MOBS[m.type].hp < 999) this.mobKills++; m.alive = false; m.body.enable = false; m.setVisible(false); continue; }
      const active = m.x > vx0 && m.x < vx1; if (!active) { m.setVelocityX(0); continue; }
      if (m.stun > 0) { m.stun -= dt; continue; }
      const M = MOBS[m.type];
      if (M && M.upd && M.upd(this, m, dt) !== false) continue;
      if (m.rising) { m.setVelocityX(0); continue; }
      this.walkMob(m);
    }
  }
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
  // the plain walk: turn at walls and ledges, chase the hero a bit when he is near
  walkMob(this: Game, m: GameMob) {
    const ahead = m.x + m.dir * (m.body.width / 2 + 6), foot = m.body.bottom + 6;
    const tx = Math.floor(ahead / TILE), ty = Math.floor(foot / TILE);
    const row = this.L.grid[ty], solidBelow = row && isSolid(row[tx]);
    if ((m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0) || (m.body.blocked.down && !solidBelow)) m.dir *= -1;
    // chase a bit when hero is near
    const dx = this.player.x - m.x, near = Math.abs(dx) < 260 && Math.abs(this.player.y - m.y) < 120 && solidBelow; if (near) m.dir = Math.sign(dx) || m.dir;
    m.setVelocityX(m.dir * (near && m.type === 'stray' ? 100 : m.speed)); m.setFlipX(m.dir < 0);
  }
  ceilBelow(this: Game, x: number) { const tx = Math.floor(x / TILE); let r = 0; while (r < ROWS && this.L.grid[r][tx] === 'C') r++; return r * TILE; }
  updateHanger(this: Game, m: GameMob) {
    const p = this.player, t = this.time.now, sx = Math.sin(t / 700 + m.sway) * 6;
    m.x = m.homeX + sx; m.thread!.clear(); m.thread!.lineStyle(3, 0xe8e8ff, 0.9); m.thread!.lineBetween(m.homeX, m.ceilY, m.x, m.y + 4);
    if (Math.abs(p.x - m.x) < 154 && p.y > m.y) {
      m.hanging = false; SFX.play('swing'); const th = m.thread!; this.tweens.add({ targets: th, alpha: 0, duration: 300, onComplete: () => th.destroy() });
      const M = MOBS.spider; m.setTexture('spider_walk', 0); m.setOrigin(0.5, (M.body[1] + M.body[3]) / this.textures.get('spider_walk').get(0).height);
      m.body.enable = true; m.body.setSize(M.body[2], M.body[3]).setOffset(M.body[0], M.body[1]); m.alive = true; m.y += 120; m.setVelocity(0, 80);
      m.dir = Math.sign(p.x - m.x) || 1; m.stun = 450; m.play('hspider_walk');
    }
  }
  splatWeb(this: Game, w: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody) { if (!w.active) return; w.body.enable = false; this.tweens.add({ targets: w, scale: w.scale * 1.6, alpha: 0, duration: 260, onComplete: () => w.destroy() }); }
  slowHero(this: Game) {
    const p = this.player; if (p.inv > 0 && p.slowT <= 0) return; if (p.slowT <= 0) this.banner(tr('Павутиння!'), 20);
    p.slowT = 2000; SFX.play('hurt');
  }
  updateRiser(this: Game, m: GameMob) {
    const p = this.player; if (Math.abs(p.x - m.x) > 260 || Math.abs(p.y - m.y) > 140) return;
    m.hidden = false; m.rising = true; m.setVisible(true); m.setFlipX(p.x < m.x); m.dir = p.x < m.x ? -1 : 1; m.play(MOBS[m.type].riseAnim!); const wet = m.type === 'drowned';
    if (m.mound) { this.tweens.add({ targets: m.mound, alpha: 0, duration: 500, onComplete: () => m.mound.destroy() }); }
    SFX.play('fall');
    for (let i = 0; i < 12; i++) { const c = wet ? this.add.circle(m.x + Phaser.Math.Between(-30, 30), m.y - 8, Phaser.Math.Between(4, 8), i % 2 ? 0xc8f0ff : 0x5ac0f0).setDepth(9) : this.add.rectangle(m.x + Phaser.Math.Between(-30, 30), m.y - 8, Phaser.Math.Between(8, 14), Phaser.Math.Between(8, 14), i % 2 ? 0x8a522c : 0xa5683c).setStrokeStyle(2, 0x2a1e2a).setDepth(9);
      this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-90, 90), y: c.y - Phaser.Math.Between(40, 120), angle: Phaser.Math.Between(-200, 200), duration: 380, ease: 'Quad.out',
        onComplete: () => this.tweens.add({ targets: c, y: m.y + 10, alpha: 0, duration: 300, ease: 'Quad.in', onComplete: () => c.destroy() }) }); }
    this.time.delayedCall(330, () => { if (!m.active) return; m.alive = true; m.body.enable = true; m.body.setVelocity(0, 0); });
    m.once('animationcomplete', () => { if (!m.active || !m.alive) return; m.rising = false; if (m.type === 'zriser') m.speed = 80; m.play(m.type + '_walk'); });
  }
  breakArrow(this: Game, a: GameArrow) { if (!a.active) return; this.tweens.killTweensOf(a); a.body.enable = false; this.tweens.add({ targets: a, alpha: 0, angle: a.angle + 160, y: a.y + 30, duration: 300, onComplete: () => a.destroy() }); }

  updateFire(this: Game, dt: number, time: number) {
    const p = this.player;
    for (const w of (this.miniShocks || [])) {
      if (!w.active) continue;
      const step = w.vx * dt / 1000; w.x += step; w.left -= Math.abs(step);
      if (time - (w.lastPuff || 0) > 90) { w.lastPuff = time; const c = this.add.image(w.x, w.y - 10, 'pebble', 1).setScale(0.45).setDepth(18); this.tweens.add({ targets: c, y: c.y - 36, alpha: 0, duration: 380, onComplete: () => c.destroy() }); }
      if (Math.abs(p.x - w.x) < 30 && p.body.bottom > w.y - 34 && !p.low) this.hurt(w.vx > 0 ? 1 : -1);
      const row = this.L.grid[Math.floor((w.y + 6) / TILE)];
      if (w.left <= 0 || !row || !isSolid(row[Math.floor(w.x / TILE)])) { w.active = false; this.tweens.add({ targets: w, alpha: 0, duration: 150, onComplete: () => w.destroy() }); }
    }
    if (this.miniShocks) this.miniShocks = this.miniShocks.filter(w => w.active);
    for (const a of this.arrows.getChildren()) if (a.fire && a.active && a.body.velocity.y > 0 && a.y > a.lavaY!) { this.tweens.killTweensOf(a); a.destroy(); }
    for (const sp of (this.fireSpawners || [])) {
      if (Math.abs(p.x - sp.x) > 560) { if (sp.bubble) { sp.bubble.destroy(); sp.bubble = null; } sp.state = 'idle'; continue; }
      sp.t -= dt;
      if (sp.state === 'idle' && sp.t <= 0) { sp.state = 'tell'; sp.t = 800; sp.bubble = this.add.sprite(sp.x, sp.y - 2, 'n4_bubble').setOrigin(0.5, 90 / 110).setScale(0.9).setDepth(6).play('bubble'); this.tweens.add({ targets: sp.bubble, scale: 1.2, yoyo: true, repeat: 3, duration: 100 }); }
      else if (sp.state === 'tell' && sp.t <= 0) {
        sp.bubble && sp.bubble.destroy(); sp.bubble = null; sp.state = 'idle'; sp.t = 2300 + Math.random() * 900;
        const a = this.arrows.create(sp.x, sp.y - 16, 'n4_fireball').setScale(0.5).setDepth(12).play('fireb'); a.body.setAllowGravity(true); a.body.setSize(70, 70);
        a.fire = true; a.lavaY = sp.y + 10; a.setVelocity(0, -820); SFX.play('swing');
        for (let i = 0; i < 6; i++) { const c = this.add.circle(sp.x + Phaser.Math.Between(-20, 20), sp.y - 6, Phaser.Math.Between(4, 7), i % 2 ? 0xffd23f : 0xff7a1a).setDepth(9); this.tweens.add({ targets: c, y: c.y - Phaser.Math.Between(30, 70), x: c.x + Phaser.Math.Between(-30, 30), alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
      }
    }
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
    m.setTexture('k5_armor_wake', 0); SFX.play('ready'); m.stun = 600;
    const ex = txt(this, m.x, m.body.y - 30, '!', 40, '#ff3a3a', 7).setDepth(20);
    this.tweens.add({ targets: ex, scale: 1.4, yoyo: true, duration: 150, repeat: 1, onComplete: () => this.tweens.add({ targets: ex, alpha: 0, duration: 200, onComplete: () => ex.destroy() }) });
    this.time.delayedCall(600, () => { if (!m.active || !m.alive) return; m.harmless = false; m.play('larmor_walk'); m.atkT = 300; });
  }
});

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module './game' {
  interface GameMob {
    atkCd: number;
    busy: boolean;
    calmT: number;
    hanging: boolean;
    jdir: number;
    rage: number;
    rising: boolean;
    telling: boolean;
  }
}
