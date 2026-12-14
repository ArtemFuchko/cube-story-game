// Game scene: hero attacks, slide, damage to mobs, super moves, chests.
import { CRAWL_V, CS, H, HEARTS, LOW_H, MOBS, ROWS, SFX, SLIDE_MS, SLIDE_V, SLIDE_V2, SUPER_MAX, TILE, flyRibbon, mixin, ribbonTex } from './core';
import { isSolid } from '../levels/shared/tiles';
import { txt } from '../ui/ui';
import { COOP } from '../online/coop';
import { Game } from './game';
import type { GameChest, GameHero, GameMob } from './game';
declare module './game' {
interface Game {
  swing(): void;
  hitScan(): void;
  hitMob(m: GameMob, dir: number, via?: string): void;
  setLowBody(low: boolean): void;
  headroomFree(): boolean;
  startSlide(): void;
  endLow(): void;
  updateLow(dt: number, time: number, left: boolean, right: boolean, onGround: boolean, sup: boolean): void;
  slideHit(): void;
  damage(m: GameMob, n: number, dir: number): void;
  kill(m: GameMob, dir: number): void;
  graceMob(m: GameMob, ms: number): void;
  graced(m: GameMob): boolean;
  doSuper(): void;
  zoroSlash(p: GameHero): void;
  turboDash(p: GameHero): void;
  superSweep(): void;
  saltoRibbon(p: GameHero): void;
  danceBattle(p: GameHero): void;
  heartStorm(p: GameHero): void;
  golKick(p: GameHero): void;
  openChest(c: GameChest): void;
}
}

mixin(Game, class {
  swing(this: Game) { SFX.play({ marik: 'punch', sonya: 'kick', ira: 'bag', kira: 'kick' }[this.heroId] || 'swing'); const p = this.player; p.attacking = p.atkDur = 260; p.scanned = false; p.hitSet = new Set(); p.play(this.ak + '_attack', true); }
  hitScan(this: Game) {
    const p = this.player, reach = 100;
    const r = new Phaser.Geom.Rectangle(p.facing > 0 ? p.x - 10 : p.x - reach, p.y - 130, reach + 10, 130);
    for (const c of this.chests.getChildren()) if (!c.opened && Phaser.Geom.Intersects.RectangleToRectangle(r, c.getBounds())) this.openChest(c);
    for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Phaser.Geom.Intersects.RectangleToRectangle(r, a.getBounds())) { this.sparkle(a.x, a.y); SFX.play('hit'); this.breakArrow(a); }
    for (const m of this.mobs.getChildren()) {
      if (!m.alive || p.hitSet.has(m) || this.graced(m)) continue;
      const b = m.body; if (Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height))) {
        p.hitSet.add(m); this.hitMob(m, p.facing);
      }
    }
  }
  hitMob(this: Game, m: GameMob, dir: number, via?: string) {
    const p = this.player;
    if (m.type === 'ghost' && m.faded) { SFX.tone(300, 600, 0.12, 'sine', 0.06); return; }
    if (m.type === 'guard' && via !== 'slide' && !m.recover) {
      const side = Math.sign(p.x - m.x) || 1, fromAbove = p.body.bottom < m.body.y + 26;
      if (side === (m.dir || 1) && !fromAbove) { this.guardBlock(m, side); return; }
    }
    if (m.type === 'larmor' && m.asleep) this.wakeArmor(m);
    this.damage(m, 1, dir); this.charge = Math.min(SUPER_MAX, this.charge + 1); this.hud();
    if (this.charge === SUPER_MAX) { SFX.play('ready'); this.tweens.add({ targets: this.btn.super, scale: 1.25, yoyo: true, duration: 160, repeat: 2 }); }
  }
  // ---------- slide (підкат) and crawl ----------
  setLowBody(this: Game, low: boolean) {
    const p = this.player;
    if (low) { p.body.setSize(60, LOW_H).setOffset(175, 335 - LOW_H); p.low = p.low || 'slide'; }
    else { p.body.setSize(60, 195).setOffset(175, 140); p.low = null; }
  }
  headroomFree(this: Game) {
    const p = this.player, b = p.body, top = b.bottom - 195 * CS + 2, bot = b.bottom - 2;
    const c0 = Math.floor((b.x + 2) / TILE), c1 = Math.floor((b.right - 2) / TILE);
    for (let r = Math.floor(top / TILE); r <= Math.floor(bot / TILE); r++) {
      if (r < 0 || r >= ROWS) continue; const row = this.L.grid[r];
      for (let c = c0; c <= c1; c++) if (isSolid(row[c])) return false;
    }
    return true;
  }
  startSlide(this: Game) {
    const p = this.player; this.setLowBody(true); p.low = 'slide'; p.slideT = SLIDE_MS; p.extX = null; p.hitSet = new Set();
    p.play(this.ak + '_slide', true); SFX.play('swing'); this.puff(p.x, p.y);
  }
  endLow(this: Game) { const p = this.player, wasSlide = p.low === 'slide'; this.setLowBody(false); if (wasSlide) p.slideCd = 600; else p.slideCd = 250; }
  updateLow(this: Game, dt: number, time: number, left: boolean, right: boolean, onGround: boolean, sup: boolean) {
    const p = this.player, f = p.facing;
    if (sup && !this.superHeld && this.charge >= SUPER_MAX && this.headroomFree()) { this.endLow(); this.doSuper(); return; }
    if (p.low === 'slide') {
      this.slideHit();
      if (time - (this.lastDust || 0) > 70 && onGround) { this.lastDust = time; const c = this.add.circle(p.x - f * 30, p.y - 6, 8, 0xe8d8b0, 0.85).setDepth(9); this.tweens.add({ targets: c, x: c.x - f * 40, y: c.y - 10, alpha: 0, scale: 1.9, duration: 360, onComplete: () => c.destroy() }); }
      if (p.slideT > 0) { p.slideT -= dt; p.setVelocityX(f * SLIDE_V); return; }
      if (this.headroomFree()) { this.endLow(); return; }
      // still under blocks: keep sliding slower, then crawl
      if (p.extX == null) p.extX = p.x;
      const blocked = (f > 0 && p.body.blocked.right) || (f < 0 && p.body.blocked.left);
      if (blocked || Math.abs(p.x - p.extX) > TILE * 2.5) { p.low = 'crawl'; p.setVelocityX(0); return; }
      p.setVelocityX(f * SLIDE_V2); return;
    }
    // crawl
    if (this.headroomFree()) { this.endLow(); return; }
    const vx = (right ? 1 : 0) - (left ? 1 : 0);
    if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    p.setVelocityX(vx * CRAWL_V);
  }
  slideHit(this: Game) {
    const p = this.player, f = p.facing;
    const r = new Phaser.Geom.Rectangle(f > 0 ? p.x - 20 : p.x - 95, p.y - 75, 115, 75);
    for (const c of this.chests.getChildren()) if (!c.opened && Phaser.Geom.Intersects.RectangleToRectangle(r, c.getBounds())) this.openChest(c);
    for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Phaser.Geom.Intersects.RectangleToRectangle(r, a.getBounds())) { this.sparkle(a.x, a.y); SFX.play('hit'); this.breakArrow(a); }
    for (const m of this.mobs.getChildren()) {
      if (!m.alive || m.hidden || p.hitSet.has(m) || this.graced(m)) continue;
      const b = m.body; if (b && b.enable !== false && Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height))) { p.hitSet.add(m); this.hitMob(m, f, 'slide'); }
    }
  }
  damage(this: Game, m: GameMob, n: number, dir: number) {
    if (m.tpping) return;   // Enderman mid-teleport can't be hit
    if (m.type === 'ghost' && m.faded) return;
    if (this.graced(m)) return;
    if (m.type === 'larmor' && m.asleep) this.wakeArmor(m);
    SFX.play('hit');
    if (m.isBoss) { if (!m.alive || !this.bossOn) return; m.hp -= n; if (this.coop && !this.remoteHit) COOP.send({ k: 'bd', n }); this.bossBar(); m.setTintFill(0xffffff); this.time.delayedCall(110, () => { if (!m.active) return; m.clearTint(); if (m.baseTint) m.setTint(m.baseTint); }); const s = this.add.image(this.player.x + this.player.facing * 50, this.player.y - 70, 'burst').setScale(0.3).setDepth(20); if (n > 1) s.setPosition(m.x, m.body.y + 80); this.tweens.add({ targets: s, scale: 0.6, alpha: 0, duration: 220, onComplete: () => s.destroy() }); if (m.state === 'walk') m.x += dir * 6; if (m.hp <= 0) this.killBoss(m); return; }
    m.hp -= n; m.stun = 260; if (MOBS[m.type] && MOBS[m.type].onHit) MOBS[m.type].onHit!(this, m, dir); if (m.type === 'gull' || m.type === 'ifrit') { m.setVelocity(0, 0); m.x += dir * 16; if (m.type === 'ifrit') m.homeX += dir * 16; } else if (m.type === 'archer') { m.setVelocity(0, -120); m.drawing = false; m.shootT = Math.max(m.shootT, 900); } else if (m.type === 'bat') { this.tweens.killTweensOf(m); m.setVelocity(0, 0); m.x += dir * 20; m.bstate = 'fly'; m.homeY = Math.min(m.homeY, m.y); m.bT = 1500; m.clearTint(); } else if (m.type === 'golem' || m.type === 'guard') m.setVelocity(dir * 60, -80); else if (m.type === 'mutant') { m.setVelocityX(0); m.stun = 60; } else if (m.type === 'ghost') { this.tweens.killTweensOf(m); m.setVelocity(0, 0); m.x += dir * 20; m.gstate = 'back'; m.gT = 600; } else m.setVelocity(dir * 180, -220);
    if (m.jstate) { m.jstate = 'rest'; m.jT = 700; m.setScale(CS); m.setAngle(0); } m.setTintFill(0xffffff); this.time.delayedCall(110, () => { if (!m.active) return; m.clearTint(); if (m.baseTint) m.setTint(m.baseTint); });
    const bx = m.x, by = m.body.y + m.body.height * 0.4; const s = this.add.image(bx, by, 'burst').setScale(0.25).setDepth(20); this.tweens.add({ targets: s, scale: 0.5, alpha: 0, duration: 220, onComplete: () => s.destroy() });
    if (m.type === 'brute' && m.raising) m.stun = 0;
    if (m.hp <= 0) this.kill(m, dir);
  }
  kill(this: Game, m: GameMob, dir: number) {
    if (this.coop && m.cid != null && !this.remoteHit) COOP.send({ k: 'kill', i: m.cid, d: dir });
    SFX.play('kill'); this.tweens.killTweensOf(m); if (m.shadowG) m.shadowG.destroy(); m.swinging = false;
    if (m.cid != null && m.alive && MOBS[m.type] && MOBS[m.type].hp < 999) this.mobKills++;   // level foes only: no split slimes, no obstacles
    m.alive = false; m.body.enable = false; m.anims.stop();
    this.tweens.add({ targets: m, angle: 90 * dir, alpha: 0, y: m.y - 30, duration: 450, onComplete: () => m.destroy() });
    const split = m.type === 'slime' ? 'slimeS' : MOBS[m.type] && MOBS[m.type].split;   // big slimes break into two small ones
    if (split) for (const d of [-1, 1]) { const s2 = this.spawnMob(split, m.x + d * 20, m.body ? m.body.bottom + 4 : m.y); s2.setVelocity(d * 160, -340); s2.dir = d; s2.stun = 300; this.graceMob(s2, 600); }
    if (m.thread) { m.thread.destroy(); m.thread = null; }
    if (Math.random() < 0.5 || m.type === 'mutant') { const d = this.dias.create(m.x, m.y - 40, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); }
  }
  // short spawn grace (split slimes): untouchable and harmless, blinking while it lasts
  graceMob(this: Game, m: GameMob, ms: number) { m.graceUntil = this.time.now + ms; m.setAlpha(0.45); this.tweens.add({ targets: m, alpha: 1, duration: 100, yoyo: true, repeat: Math.floor(ms / 200) - 1, onComplete: () => m.active && m.setAlpha(1) }); }
  graced(this: Game, m: GameMob) { return m.graceUntil > this.time.now; }
  doSuper(this: Game) {
    const p = this.player, cam = this.cameras.main, id = this.heroId; this.charge = 0; this.hud(); this.time.delayedCall(id === 'alisa' || id === 'sasha' || id === 'marik' || id === 'sonya' || id === 'ira' || id === 'kira' || id === 'matvii' ? 120 : 250, () => SFX.play(id));
    p.superT = id === 'matvii' ? 900 : 650; p.setVelocity(0, id === 'sava' ? 900 : Math.min(0, p.body.velocity.y)); p.play(this.ak + '_super', true);
    const inView = () => this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + this.scale.width + 20);
    if (id === 'sava') {
      this.time.delayedCall(260, () => {
        cam.shake(450, 0.014);
        const gy = this.groundBelow(p.x, p.y - 20), gfx = this.add.graphics().setDepth(6);
        gfx.lineStyle(4, 0x1c1420, 1);
        const solidAt = (x: number) => { const r = this.L.grid[Math.floor(gy / TILE)]; const c = r && r[Math.floor(x / TILE)]; return isSolid(c); };
        for (const dir of [-1, 1]) for (const off of [6, 18]) { let x = p.x, y = gy + off; gfx.beginPath(); gfx.moveTo(x, y); for (let i = 0; i < 22; i++) { x += dir * Phaser.Math.Between(22, 40); y = gy + off + Phaser.Math.Between(-8, 8); if (solidAt(x)) gfx.lineTo(x, y); else gfx.moveTo(x, y); } gfx.strokePath(); }
        this.tweens.add({ targets: gfx, alpha: 0, delay: 700, duration: 500, onComplete: () => gfx.destroy() });
        const b = this.add.image(p.x + p.facing * 30, gy, 'burst').setScale(0.3).setDepth(20); this.tweens.add({ targets: b, scale: 0.8, alpha: 0, duration: 380, onComplete: () => b.destroy() });
        for (let i = 0; i < 36; i++) {
          const s = this.add.image(p.x, gy - 6, 'pebble', i % 2).setScale(Phaser.Math.FloatBetween(0.4, 1.1)).setDepth(19);
          const an = Phaser.Math.FloatBetween(Math.PI * 1.05, Math.PI * 1.95), d = Phaser.Math.Between(80, 520);
          this.tweens.add({ targets: s, x: p.x + Math.cos(an) * d * 1.3, y: gy + Math.sin(an) * d * 0.55, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(400, 700), ease: 'Quad.out',
            onComplete: () => this.tweens.add({ targets: s, y: gy + 20, alpha: 0, duration: 350, ease: 'Quad.in', onComplete: () => s.destroy() }) });
        }
        inView().forEach(m => this.damage(m, 3, m.x > p.x ? 1 : -1));
      });
    } else if (id === 'ilya') {
      const dark = this.add.rectangle(0, 0, this.scale.width, H, 0x0a0a2a, 0).setOrigin(0).setScrollFactor(0).setDepth(15);
      this.tweens.add({ targets: dark, fillAlpha: 0.55, duration: 200, yoyo: true, hold: 500, onComplete: () => dark.destroy() });
      this.time.delayedCall(260, () => {
        const flash = this.add.rectangle(0, 0, this.scale.width, H, 0xe0ecff, 0.7).setOrigin(0).setScrollFactor(0).setDepth(30);
        this.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
        inView().forEach((m, i) => {
          const top = cam.scrollY - 20, bot = m.body.bottom, bolt = this.add.sprite(m.x, bot, 'bolt').setOrigin(0.5, 1).setDepth(21).play('bolt');
          bolt.setScale(0.6, (bot - top) / 550);
          this.tweens.add({ targets: bolt, alpha: 0, delay: 300, duration: 200, onComplete: () => bolt.destroy() });
          this.damage(m, 3, m.x > p.x ? 1 : -1);
        });
      });
    } else if (id === 'sasha') {
      this.zoroSlash(p);
    } else if (id === 'marik') {
      this.golKick(p);
    } else if (id === 'sonya') {
      this.danceBattle(p);
    } else if (id === 'ira') {
      this.heartStorm(p);
    } else if (id === 'kira') {
      this.saltoRibbon(p);
    } else if (id === 'matvii') {
      this.turboDash(p);
    } else {
      this.time.delayedCall(150, () => {
        for (let k = 0; k < 3; k++) {
          const w = this.add.sprite(p.x + p.facing * 20, p.y - 110, 'waves').play('waves').setScale(0.15).setDepth(21).setBlendMode('ADD');
          this.tweens.add({ targets: w, scale: 2.2, alpha: 0, delay: k * 140, duration: 700, onComplete: () => w.destroy() });
        }
        this.time.delayedCall(220, () => inView().forEach(m => this.damage(m, 3, m.x > p.x ? 1 : -1)));
      });
    }
  }
  // «Знак Зоро»: a shining crescent wave flies forward across the screen; like the other supers it hits every enemy in view for 3 (bosses too)
  zoroSlash(this: Game, p: GameHero) {
    const f = p.facing || 1, cam = this.cameras.main, vw = this.scale.width, y = p.y - 110, x0 = p.x + f * 40;
    const xEnd = f > 0 ? cam.scrollX + vw + 160 : cam.scrollX - 160, dur = Math.max(380, Math.abs(xEnd - x0) * 0.75);
    const wave = this.add.graphics().setDepth(21).setBlendMode('ADD');
    const arc = (r: number, w: number, col: number, a: number) => { wave.lineStyle(w, col, a); wave.beginPath(); wave.arc(0, 0, r, -1.15, 1.15, false); wave.strokePath(); };
    arc(118, 46, 0xffc23a, 0.25); arc(118, 26, 0xffb020, 0.6); arc(116, 14, 0xffe27a, 1); arc(114, 5, 0xffffff, 1);
    arc(84, 10, 0xffe27a, 0.55); arc(84, 3, 0xffffff, 0.8);
    wave.setPosition(x0, y).setScale(0.35 * f, 0.35);
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = (m: GameMob) => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, f); this.sparkle(m.x, m.y - 40); };
    targets.filter(m => (m.x - x0) * f < 0).forEach(m => this.time.delayedCall(120, () => strike(m))); // enemies behind get the shockwave
    let last = 0;
    this.tweens.add({ targets: wave, x: xEnd, scaleX: 1.15 * f, scaleY: 1.15, duration: dur, delay: 120, ease: 'Sine.in',
      onUpdate: () => {
        for (const m of targets) if ((m.x - wave.x) * f <= 0) strike(m);
        for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Math.abs(a.x - wave.x) < 60 && Math.abs(a.y - y) < 160) this.breakArrow(a);
        for (const c of this.chests.getChildren()) if (!c.opened && !c.secret && Math.abs(c.x - wave.x) < 50) this.openChest(c);
        const now = this.time.now; if (now - last > 45) { last = now; const sp = this.add.star(wave.x - f * 30, y + Phaser.Math.Between(-90, 90), 4, 3, 10, Phaser.Math.RND.pick([0xffffff, 0xffe27a, 0xffc23a])).setDepth(20).setBlendMode('ADD'); this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, angle: 180, duration: 420, onComplete: () => sp.destroy() }); }
      },
      onComplete: () => { targets.forEach(strike); this.tweens.add({ targets: wave, alpha: 0, duration: 150, onComplete: () => wave.destroy() }); } });
    this.cameras.main.shake(180, 0.006);
  }
  // shared by the screen-wide supers: break the arrows and open the (non-secret) chests in view
  // Матвій «Турбо-ривок»: a lightning copy of him on the scooter races to the screen edge, comes back in from the other edge
  // to where he stands, and leaves a neon trail; every enemy in view it passes flies up (3 damage, like the other supers)
  turboDash(this: Game, p: GameHero) {
    const f = p.facing || 1, cam = this.cameras.main, vw = this.scale.width, y = p.y, key = this.ak + '_super';
    const edgeA = f > 0 ? cam.scrollX + vw + 140 : cam.scrollX - 140, edgeB = f > 0 ? cam.scrollX - 140 : cam.scrollX + vw + 140;
    const ghost = this.add.sprite(p.x, y, key).setOrigin(p.originX, p.originY).setScale(p.scaleX, p.scaleY).setFlipX(p.flipX).setDepth(p.depth + 1).play(key);
    p.dash = true;
    const trail = this.add.graphics().setDepth(p.depth).setBlendMode('ADD'), legs = [[p.x, p.x]];
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = (m: GameMob) => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, f); this.sparkle(m.x, m.y - 40); if (m.active && m.body && !m.isBoss && m.alive) m.setVelocityY(-520); };
    const draw = () => {
      trail.clear(); const leg = legs[legs.length - 1]; leg[1] = ghost.x;
      for (const [a, b] of legs) for (const [dy, w, col, al] of [[-62, 16, 0x3fe8ff, 0.8], [-44, 12, 0xff4fd8, 0.75], [-54, 4, 0xffffff, 1], [-28, 8, 0x3fe8ff, 0.7]]) {
        trail.lineStyle(w, col, al); trail.beginPath(); trail.moveTo(a, y + dy); trail.lineTo(b, y + dy); trail.strokePath(); }
      for (const m of targets) if (Math.abs(m.x - ghost.x) < 40) strike(m);
      if (Math.random() < 0.6) { const sp = this.add.star(ghost.x - f * 30, y - Phaser.Math.Between(20, 110), 4, 3, 10, Phaser.Math.RND.pick([0xffffff, 0x3fe8ff, 0xffe680])).setDepth(20).setBlendMode('ADD'); this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, angle: 180, duration: 380, onComplete: () => sp.destroy() }); }
    };
    this.cameras.main.shake(160, 0.005);
    this.tweens.add({ targets: ghost, x: edgeA, duration: 340, delay: 120, ease: 'Quad.in', onUpdate: draw, onComplete: () => {
      ghost.x = edgeB; legs.push([edgeB, edgeB]);
      this.tweens.add({ targets: ghost, x: p.x, duration: 320, ease: 'Quad.out', onUpdate: draw, onComplete: () => {
        targets.forEach(strike); ghost.destroy(); p.dash = false; this.superSweep();
        this.tweens.add({ targets: trail, alpha: 0, duration: 300, onComplete: () => trail.destroy() });
      } });
    } });
  }
  superSweep(this: Game) {
    const cam = this.cameras.main, x0 = cam.scrollX - 20, x1 = cam.scrollX + this.scale.width + 20;
    for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && a.x > x0 && a.x < x1) { this.sparkle(a.x, a.y); this.breakArrow(a); }
    for (const c of this.chests.getChildren()) if (!c.opened && !c.secret && c.x > x0 && c.x < x1) this.openChest(c);
  }
  // «Денс-батл»: Соня spins a windmill next to a boombox; neon rings pulse out along the ground on the beat and cover the whole screen;
  // like the other supers it hits every enemy in view for 3 (bosses too)
  // Кіра «Сальто»: she flips up in the air and painted ribbons burst out of her in every direction (like Іра's hearts);
  // a ribbon homes in on every enemy in view for 3, like the other supers
  saltoRibbon(this: Game, p: GameHero) {
    const cam = this.cameras.main, vw = this.scale.width, gy = p.y; ribbonTex(this);
    if (p.body.blocked.down) p.setVelocityY(-560);   // the hop for the somersault (the frames show the tucked spin and the landing)
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = (m: GameMob) => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, m.x > p.x ? 1 : -1); this.sparkle(m.x, m.y - 40); };
    // at the top of the flip the painted ribbons burst out of her in every direction and fill the screen
    this.time.delayedCall(260, () => {
      const x0 = p.x, y0 = p.y - 110;
      cam.shake(160, 0.006);
      for (let i = 0; i < 70; i++) {
        const an = i / 70 * Math.PI * 2 + Phaser.Math.FloatBetween(-0.05, 0.05), d = Phaser.Math.Between(180, vw * 0.75);
        flyRibbon(this, x0, y0, x0 + Math.cos(an) * d, y0 + Math.sin(an) * d * 0.7, i * 3, Phaser.Math.Between(480, 760));
      }
      targets.forEach((m, i) => {   // a ribbon homes in on every enemy
        const r = this.add.image(x0, y0, 'paint_rib' + (i % 6)).setScale(0.4).setDepth(22);
        this.tweens.add({ targets: r, x: m.x, y: m.y - 50, scale: 1.3, angle: 540, delay: 60 + i * 30, duration: 380, ease: 'Sine.in', onComplete: () => {
          strike(m); const bu = this.add.image(r.x, r.y, 'burst').setScale(0.25).setDepth(22).setTint(0xffb0dc); this.tweens.add({ targets: bu, scale: 0.6, alpha: 0, duration: 300, onComplete: () => bu.destroy() });
          this.tweens.add({ targets: r, scale: 0, alpha: 0, duration: 200, onComplete: () => r.destroy() }); } });
      });
      this.superSweep();
    });
    this.time.delayedCall(1000, () => targets.forEach(strike));
  }
  danceBattle(this: Game, p: GameHero) {
    const cam = this.cameras.main, vw = this.scale.width, gy = p.y, f = p.facing || 1, beat = 180, R = vw * 1.15;
    const bb = this.add.image(p.x - f * 70, gy + 2, 'boombox').setOrigin(0.5, 0.95).setScale(0).setDepth(19);
    this.tweens.add({ targets: bb, scale: 0.5, duration: 160, ease: 'Back.out' });
    for (let k = 0; k < 4; k++) this.time.delayedCall(160 + k * beat, () => { if (bb.active) this.tweens.add({ targets: bb, scaleX: 0.56, scaleY: 0.44, yoyo: true, duration: 70 }); });
    this.time.delayedCall(160 + 4 * beat + 300, () => bb.active && this.tweens.add({ targets: bb, alpha: 0, scale: 0.2, duration: 220, onComplete: () => bb.destroy() }));
    const cols = [0x1fe6d6, 0xb6ff3a, 0xffd23f, 0x1fe6d6];
    for (let k = 0; k < 4; k++) {
      const ring = this.add.graphics().setDepth(20).setBlendMode('ADD');
      this.tweens.addCounter({ from: 0, to: 1, delay: 160 + k * beat, duration: 900, ease: 'Sine.out', onUpdate: tw => {
        const v = tw.getValue(), r = 40 + v * R, a = 1 - v; ring.clear();
        ring.lineStyle(26 * (1 - v) + 6, cols[k], 0.9 * a); ring.strokeEllipse(p.x, gy - 8, r * 2, r * 0.36);
        ring.lineStyle(4, 0xffffff, 0.9 * a); ring.strokeEllipse(p.x, gy - 8, r * 2, r * 0.36);
        ring.lineStyle(10 * (1 - v) + 3, cols[k], 0.5 * a); ring.strokeCircle(p.x, gy - 110, r * 0.55);
      }, onComplete: () => ring.destroy() });
      this.time.delayedCall(160 + k * beat, () => cam.shake(90, 0.004));
    }
    for (let i = 0; i < 8; i++) {
      const n = txt(this, p.x + Phaser.Math.Between(-60, 60), gy - 140, Phaser.Math.RND.pick(['♪', '♫']), Phaser.Math.Between(30, 44), Phaser.Math.RND.pick(['#1fe6d6', '#b6ff3a', '#ffd23f']), 6).setDepth(21);
      this.tweens.add({ targets: n, x: n.x + Phaser.Math.Between(-320, 320), y: gy - Phaser.Math.Between(220, 380), angle: Phaser.Math.Between(-30, 30), alpha: 0, delay: 120 + i * 70, duration: 900, onComplete: () => n.destroy() });
    }
    this.time.delayedCall(380, () => {
      this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20).forEach(m => { this.damage(m, 3, m.x > p.x ? 1 : -1); this.sparkle(m.x, m.y - 40); });
      this.superSweep();
    });
  }
  // «Тисяча сердець»: Іра flings her coat open and a storm of hearts flies out over the whole screen;
  // like the other supers it hits every enemy in view for 3 (bosses too)
  heartStorm(this: Game, p: GameHero) {
    const cam = this.cameras.main, vw = this.scale.width, x0 = p.x, y0 = p.y - 120;
    const pink = this.add.rectangle(0, 0, vw, H, 0xff7fae, 0).setOrigin(0).setScrollFactor(0).setDepth(15);
    this.tweens.add({ targets: pink, fillAlpha: 0.28, duration: 180, yoyo: true, hold: 520, onComplete: () => pink.destroy() });
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = (m: GameMob) => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, m.x > p.x ? 1 : -1); this.sparkle(m.x, m.y - 40); };
    for (let i = 0; i < 90; i++) {
      const h = this.add.image(x0, y0, 'love_heart', i % 3).setScale(0.2).setDepth(21);
      const tx = cam.scrollX + Phaser.Math.Between(-40, vw + 40), ty = cam.scrollY + Phaser.Math.Between(20, H - 40);
      this.tweens.add({ targets: h, x: tx, y: ty, scale: Phaser.Math.FloatBetween(0.45, 1.05), angle: Phaser.Math.Between(-40, 40), delay: 100 + i * 5, duration: Phaser.Math.Between(420, 760), ease: 'Cubic.out',
        onComplete: () => this.tweens.add({ targets: h, y: h.y - 60, alpha: 0, duration: 500, delay: Phaser.Math.Between(0, 300), onComplete: () => h.destroy() }) });
    }
    targets.forEach((m, i) => {   // a big heart homes in on every enemy
      const h = this.add.image(x0, y0, 'love_heart', 0).setScale(0.4).setDepth(22);
      this.tweens.add({ targets: h, x: m.x, y: m.y - 50, scale: 1.3, delay: 140 + i * 30, duration: 380, ease: 'Sine.in', onComplete: () => {
        strike(m); const bu = this.add.image(h.x, h.y, 'burst').setScale(0.25).setDepth(22).setTint(0xffb0c8); this.tweens.add({ targets: bu, scale: 0.6, alpha: 0, duration: 300, onComplete: () => bu.destroy() });
        this.tweens.add({ targets: h, scale: 0, alpha: 0, duration: 200, onComplete: () => h.destroy() }); } });
    });
    this.time.delayedCall(260, () => this.superSweep());
    this.time.delayedCall(900, () => targets.forEach(strike));
  }
  // «Гол!»: a blazing football kicked forward bounces from head to head across the screen; like the other supers it hits every enemy in view for 3 (bosses too)
  golKick(this: Game, p: GameHero) {
    const f = p.facing || 1, cam = this.cameras.main, vw = this.scale.width, L = Phaser.Math.Linear;
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = (m: GameMob) => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, f); this.sparkle(m.x, m.y - 40); };
    const ahead = targets.filter(m => (m.x - p.x) * f >= -10).sort((a, b) => (a.x - b.x) * f);
    targets.filter(m => !ahead.includes(m)).forEach(m => this.time.delayedCall(200, () => strike(m)));   // enemies behind get the shockwave of the kick
    const ball = this.add.sprite(p.x + f * 46, p.y - 22, 'football_fire').play('fball').setOrigin(400 / 520, 0.5).setScale(0.5).setDepth(21).setVisible(false);
    const xEnd = f > 0 ? cam.scrollX + vw + 200 : cam.scrollX - 200;
    let last = 0;
    const side = () => {
      for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Math.abs(a.x - ball.x) < 60 && Math.abs(a.y - ball.y) < 70) this.breakArrow(a);
      for (const c of this.chests.getChildren()) if (!c.opened && !c.secret && Math.abs(c.x - ball.x) < 50 && Math.abs(c.y - ball.y) < 120) this.openChest(c);
      for (const m of ahead) if (m.alive && Math.abs(m.x - ball.x) < 40 && m.body && ball.y > m.body.y - 30 && ball.y < m.body.bottom) strike(m);
      const now = this.time.now; if (now - last > 50) { last = now; const sp = this.add.star(ball.x - Math.cos(ball.rotation) * 30, ball.y - Math.sin(ball.rotation) * 30, 4, 3, 9, Phaser.Math.RND.pick([0xffe14a, 0xff9a1e, 0xffffff])).setDepth(20).setBlendMode('ADD'); this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, angle: 180, duration: 380, onComplete: () => sp.destroy() }); }
    };
    const hop = (i: number) => {
      if (!ball.active) return;
      const m = ahead[i]; if (m && (!m.alive || hit.has(m))) return hop(i + 1);
      const a = { x: ball.x, y: ball.y }, b = m ? { x: m.x, y: (m.body ? m.body.y : m.y - 80) + 14 } : { x: xEnd, y: a.y - 150 };
      const d = Math.hypot(b.x - a.x, b.y - a.y), peak = Math.min(a.y, b.y) - Math.min(150, 30 + d * 0.3), c = 2 * peak - (a.y + b.y) / 2;
      this.tweens.addCounter({ from: 0, to: 1, duration: m ? 180 + d * 0.55 : 220 + d * 0.5, onUpdate: tw => {
        if (!ball.active) return; const k = tw.getValue();
        ball.x = L(a.x, b.x, k); ball.y = (1 - k) * (1 - k) * a.y + 2 * k * (1 - k) * c + k * k * b.y;
        ball.rotation = Math.atan2(2 * (1 - k) * (c - a.y) + 2 * k * (b.y - c), b.x - a.x); side();
      }, onComplete: () => {
        if (!ball.active) return;
        if (!m) { targets.forEach(strike); ball.destroy(); return; }
        strike(m); const bu = this.add.image(ball.x, ball.y, 'burst').setScale(0.25).setDepth(22); this.tweens.add({ targets: bu, scale: 0.6, alpha: 0, duration: 300, onComplete: () => bu.destroy() });
        SFX.play('hit'); this.cameras.main.shake(90, 0.004); hop(i + 1);
      } });
    };
    this.time.delayedCall(200, () => { ball.setVisible(true).setPosition(p.x + f * 46, p.y - 22); this.cameras.main.shake(120, 0.005); hop(0); });
    this.time.delayedCall(6000, () => { if (ball.active) { targets.forEach(strike); ball.destroy(); } });
  }
  openChest(this: Game, c: GameChest) {

    if (this.coop && !this.remoteHit && c.eid != null && !c.opened) COOP.send({ k: 'ch', i: c.eid });
    if (c.opened) return; if (c.secret) return this.openSecret(c); c.opened = true; c.setTexture('chest1'); SFX.play('check'); SFX.play('gem');
    this.sparkle(c.x, c.y - 20); this.tweens.add({ targets: c, scale: 0.9, yoyo: true, duration: 140 });
    const p = this.player, opts = ['shield', 'speed']; if (this.hearts < HEARTS) opts.push('heart', 'heart');
    const k = Phaser.Utils.Array.GetRandom(opts);
    const icon = { heart: ['heart', 0.6], shield: ['diamond', 0.5], speed: ['pebble', 1.2] }[k] as [string, number];
    const fx = this.add.image(c.x, c.y - 30, icon[0], 0).setScale(icon[1]).setDepth(22); this.tweens.add({ targets: fx, y: c.y - 110, alpha: 0, duration: 900, onComplete: () => fx.destroy() });
    if (k === 'heart') { this.hearts = Math.min(HEARTS, this.hearts + 1); this.hud(); this.banner(tr('+1 сердечко!'), 28); }
    else if (k === 'shield') { p.shieldT = 8000; this.shieldRing.setVisible(true); this.banner(tr('Щит!'), 32); }
    else { p.speedT = 8000; this.banner(tr('Швидкість!'), 32); }
  }
});
