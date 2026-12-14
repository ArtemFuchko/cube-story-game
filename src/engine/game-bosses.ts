// Game scene: bosses of world 1 (king, queen, captain, golem, dark knight) and the boss arena.
import { CS, SFX, TILE, WORLD_H, mixin } from './core';
import { camUp, topInset, txt } from '../ui/ui';
import { Game } from './game';
import type { GameBall, GameMob, GameShock } from './game';
declare module './game' {
interface Game {
  spawnKing(x: number, y: number): void;
  startBoss(): void;
  bossBar(create?: boolean): void;
  updateBoss(dt: number, time: number): void;
  updateKing(k: GameMob, dt: number, time: number): void;
  resetBossHome(k: GameMob): void;
  kingSlam(): void;
  killKing(k: GameMob): void;
  endArena(): void;
  resetArena(): void;
  killBoss(k: GameMob): void;
  queenHang(k: GameMob, y: number): void;
  queenStand(k: GameMob): void;
  spawnQueen(x: number): void;
  clearQueenFx(): void;
  resetQueen(k: GameMob): void;
  updateQueen(k: GameMob, dt: number, time: number): void;
  queenSummon(k: GameMob): void;
  killQueen(k: GameMob): void;
  spawnCaptain(x: number, y: number): void;
  clearCaptainFx(): void;
  updateCaptain(k: GameMob, dt: number, time: number): void;
  captainLand(k: GameMob): void;
  dropBarrels(): void;
  killCaptain(k: GameMob): void;
  spawnDK(x: number, y: number): void;
  dkWave(k: GameMob, dirs: number[]): void;
  updateDK(k: GameMob, dt: number, time: number): void;
  killDK(k: GameMob): void;
}
}

mixin(Game, class {
  // ---------- boss: Зомбі-король ----------
  spawnKing(this: Game, x: number, y: number) {
    const k = this.king = this.mobs.create(x, y - 4, 'zking_walk').setScale(CS).setDepth(8);
    const fh = this.textures.get('zking_walk').get(0).height, B = [180, 90, 105, 368];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'king'; k.bossName = tr('ЗОМБІ-КОРОЛЬ'); k.walkAnim = 'zking_walk'; k.type = 'king'; k.isBoss = true; k.alive = true; k.maxHp = k.hp = 24; k.stun = 0; k.state = 'sleep'; k.t = 0; k.slams = 0; k.dir = -1;
    k.play('zking_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x; k.introName = tr('Зомбі-король!');
    k.bossUpdate = (dt: number, time: number) => this.updateKing(k, dt, time); k.bossKill = () => this.killKing(k); k.bossReset = () => { if (k.alive) this.resetBossHome(k); };
    this.shocks = []; this.summoned = [];
  }
  startBoss(this: Game) {
    const A = this.L.arena!, k = this.king; if (!k || !k.alive || this.bossOn) return;
    this.bossOn = true; k.state = 'intro'; k.t = 900; k.anims.resume();
    const x0 = A.x0 * TILE, x1 = A.x1 * TILE;
    this.arenaWalls = this.physics.add.staticGroup();
    for (const wx of [x0 - 10, x1 + 10]) { const z = this.add.zone(wx, WORLD_H / 2, 20, WORLD_H * 2); this.physics.add.existing(z, true); this.arenaWalls.add(z); }
    this.wallCol = [this.physics.add.collider(this.player, this.arenaWalls), this.physics.add.collider(this.mobs, this.arenaWalls)];
    this.pillars = [];
    if (!k.noPillars) for (const wx of [x0 - TILE / 2, x1 + TILE / 2]) for (let r = 0; r < 4; r++) {
      const im = this.add.image(wx, 9 * TILE - TILE / 2 - r * TILE, 'tile_stone').setDisplaySize(TILE, TILE).setDepth(7).setAlpha(0);
      this.tweens.add({ targets: im, alpha: 1, delay: r * 80, duration: 200 }); this.pillars.push(im);
    }
    const w = this.scale.width, bw = Math.max(w, x1 - x0), cx = (x0 + x1) / 2;
    this.cameras.main.setBounds(cx - bw / 2, 0, bw, WORLD_H);
    this.banner(k.introName!, 40);
    this.cameras.main.shake(300, 0.006); SFX.play('sava');
    this.bossBar(true);
  }
  bossBar(this: Game, create?: boolean) {
    const w = this.scale.width, k = this.king!, top = topInset(), bw = Math.min(520, w * 0.5), x = w / 2 - bw / 2, y = 62 + top;
    if (create || !this.bossUI) {
      this.bossUI && this.bossUI.destroy();
      this.bossUI = this.add.container(0, 0).setScrollFactor(0).setDepth(105);
      this.bossG = this.add.graphics(); this.bossName = txt(this, w / 2, y - 18, k.bossName || tr('БОС'), 22, '#ffffff', 6);
      this.bossUI.add([this.bossG, this.bossName]);
    }
    const g = this.bossG, kk = Math.max(0, k.hp / k.maxHp); g.clear();
    g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - 5, y - 5, bw + 10, 28, 10);
    g.fillStyle(0x5a1e2a, 1); g.fillRoundedRect(x, y, bw, 18, 7);
    if (kk > 0) { const [full, low] = k.barCol || [0xff3d5a, 0xff7a2a]; g.fillStyle(kk < 0.5 ? low : full, 1); g.fillRoundedRect(x, y, Math.max(14, bw * kk), 18, 7); }
    this.bossName.setPosition(w / 2, y - 18);
  }
  updateBoss(this: Game, dt: number, time: number) {
    const k = this.king; if (!k) return;
    const p = this.player, A = this.L.arena!;
    if (!this.bossOn && k.alive && p.x > A.trigger * TILE && !this.won) this.startBoss();
    // shockwaves
    for (const w of this.shocks) {
      if (!w.active) continue;
      w.x += w.vx * dt / 1000;
      if (w.x < A.x0 * TILE + 10 || w.x > A.x1 * TILE - 10) { this.tweens.add({ targets: w, alpha: 0, duration: 150, onComplete: () => w.destroy() }); w.active = false; continue; }
      if (time - (w.lastPuff || 0) > 90) { w.lastPuff = time; const c = this.add.image(w.x, w.y - 10, 'pebble', 1).setScale(0.5).setDepth(18); this.tweens.add({ targets: c, y: c.y - 40, x: c.x - Math.sign(w.vx) * 20, alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
      if (Math.abs(p.x - w.x) < 34 && p.body.bottom > w.y - 40) this.hurt(w.vx > 0 ? 1 : -1);
    }
    this.shocks = this.shocks.filter(w => w.active);
    if (!this.bossOn || !k.alive) return;
    k.bossUpdate(dt, time);
  }
  updateKing(this: Game, k: GameMob, dt: number, time: number) {
    const p = this.player, ph2 = k.hp <= k.maxHp / 2;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Король розлютився!'), 26); }
    k.t -= dt; const face = Math.sign(p.x - k.x) || k.dir;
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 2500; } }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      k.setVelocityX(Math.abs(p.x - k.x) > 60 ? k.dir * (ph2 ? 105 : 70) : 0);
      if (k.anims.currentAnim!.key !== 'zking_walk') k.play('zking_walk');
      if (k.t <= 0) { k.state = 'tell'; k.t = ph2 ? 600 : 800; k.setVelocityX(0); k.play('zking_raise'); SFX.play('ready'); }
    } else if (k.state === 'tell') {
      k.setVelocityX(0); k.setTint(Math.floor(time / 90) % 2 ? 0xff8080 : 0xffffff);
      if (k.t <= 0) { k.clearTint(); k.state = 'slam'; k.t = 750; k.play('zking_slam'); this.time.delayedCall(120, () => this.kingSlam()); }
    } else if (k.state === 'slam') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = ph2 ? 2000 : 2500; } }
  }
  kingSlam(this: Game) {
    const k = this.king!; if (!k.alive || !this.bossOn) return;
    k.slams++; this.cameras.main.shake(380, 0.012); SFX.play('sava');
    const gy = k.body.bottom;
    const b = this.add.image(k.x + (k.flipX ? -60 : 60), gy - 10, 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 0.9, alpha: 0, duration: 350, onComplete: () => b.destroy() });
    for (const d of [-1, 1]) {
      const w = this.add.sprite(k.x + d * 70, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.75).setDepth(9).play('shockwave') as GameShock;
      w.setFlipX(d < 0); w.vx = d * (k.ph2 ? 300 : 250); w.active = true; this.shocks.push(w);
    }
    if (k.slams % 2 === 0) {
      this.summoned = this.summoned.filter(m => m.active && m.alive);
      const A = this.L.arena!;
      for (const cx of [A.x0 + 1.5, A.x1 - 1.5]) {
        if (this.summoned.length >= 3) break;
        const x = cx * TILE, m = this.spawnMob('zombie', x, 9 * TILE); m.stun = 900; m.dir = Math.sign(this.player.x - x) || 1; m.summoned = true;
        m.y += 70; m.body.enable = false; m.setAlpha(0.2);
        this.tweens.add({ targets: m, y: m.y - 70, alpha: 1, duration: 700, ease: 'Quad.out', onComplete: () => { if (m.active) m.body.enable = true; } });
        for (let i = 0; i < 8; i++) { const c = this.add.image(x + Phaser.Math.Between(-30, 30), 9 * TILE - 4, 'pebble', i % 2).setScale(0.6).setDepth(19); this.tweens.add({ targets: c, y: c.y - Phaser.Math.Between(40, 90), x: c.x + Phaser.Math.Between(-40, 40), alpha: 0, duration: 600, onComplete: () => c.destroy() }); }
        this.summoned.push(m);
      }
    }
  }
  killKing(this: Game, k: GameMob) {
    k.alive = false; k.state = 'dead'; k.body.enable = false; k.anims.stop(); k.setTexture('zking_dead'); SFX.play('kill'); SFX.play('win');
    this.cameras.main.shake(500, 0.016); this.cameras.main.flash(300, 255, 240, 200);
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => { const b = this.add.image(k.x + Phaser.Math.Between(-60, 60), k.y - Phaser.Math.Between(40, 200), 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() }); });
    const cr = this.add.image(k.x, k.y - 215, 'zcrown').setScale(0.7).setDepth(21);
    this.tweens.add({ targets: cr, y: k.y - 330, angle: 200, duration: 450, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: cr, y: k.y - 14, x: cr.x + 60, angle: 360, duration: 700, ease: 'Bounce.out' }) });
    this.tweens.add({ targets: k, alpha: 0, angle: k.flipX ? 12 : -12, delay: 500, duration: 900, onComplete: () => k.destroy() });
    this.summoned.forEach(m => m.active && m.alive && this.kill(m, 1));
    this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.time.delayedCall(700, () => {
      const d = this.dias.create(k.x, k.y - 60, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
      this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
    });
    this.endArena(); this.banner(tr('Перемога над королем!'), 34);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
  endArena(this: Game) {
    this.bossOn = false;
    if (this.wallCol) this.wallCol.forEach(c => this.physics.world.removeCollider(c)); this.wallCol = null;
    if (this.arenaWalls) { this.arenaWalls.clear(true, true); this.arenaWalls = null; }
    (this.pillars || []).forEach((im, i) => this.tweens.add({ targets: im, y: im.y + 30, alpha: 0, angle: Phaser.Math.Between(-30, 30), delay: i * 50, duration: 350, onComplete: () => im.destroy() })); this.pillars = [];
    this.cameras.main.setBounds(0, -camUp(), this.L.W * TILE, WORLD_H + camUp());
    SFX.playMusic(this, this.LV.music);
  }
  resetArena(this: Game) {
    const k = this.king; this.endArena();
    this.summoned.forEach(m => m.active && m.destroy()); this.summoned = [];
    this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.bossUI && this.bossUI.setVisible(false); this.bossUI && this.bossUI.destroy(); this.bossUI = null;
    if (k) k.bossReset();
  }
  resetBossHome(this: Game, k: GameMob) {
    this.tweens.killTweensOf(k); k.body.setAllowGravity(true); k.state = 'sleep'; k.clearTint(); k.setVelocity(0, 0); k.setPosition(k.homeX, 9 * TILE - 4); k.play(k.walkAnim!); k.anims.pause(); k.setFlipX(true);
  }
  killBoss(this: Game, k: GameMob) { k.bossKill(); }
  // ---------- boss: Павучиха ----------
  queenHang(this: Game, k: GameMob, y: number) {
    k.hangMode = true; k.body.setAllowGravity(false); k.setVelocity(0, 0); k.setTexture('c3_queen_hang', 0); k.setOrigin(0.5, 15 / 380); k.play('queen_hang');
    k.body.setSize(220, 170).setOffset(180, 20); if (y != null) k.y = y;
  }
  queenStand(this: Game, k: GameMob) {
    k.hangMode = false; k.setTexture('c3_queen_walk', 0); k.setOrigin(0.5, 365 / 380); k.body.setSize(200, 165).setOffset(220, 200); k.body.setAllowGravity(true); k.y = 9 * TILE - 2; k.play('queen_walk');
  }
  spawnQueen(this: Game, x: number) {
    const k = this.king = this.mobs.create(x, 0, 'c3_queen_hang').setScale(0.95).setDepth(8);
    k.kind = 'queen'; k.bossName = tr('ПАВУЧИХА'); k.walkAnim = 'queen_hang'; k.type = 'queen'; k.isBoss = true; k.alive = true; k.maxHp = k.hp = 28; k.stun = 0; k.state = 'sleep'; k.t = 0; k.cycles = 0; k.volleys = 0; k.dir = -1; k.homeX = x;
    k.ceilY = this.ceilBelow(x); k.hangY = k.ceilY + 80; this.queenHang(k, k.hangY); k.thread = this.add.graphics().setDepth(7); k.introName = tr('Павучиха!');
    k.bossUpdate = (dt: number, time: number) => this.updateQueen(k, dt, time); k.bossKill = () => this.killQueen(k); k.bossReset = () => { if (k.alive) this.resetQueen(k); };
    this.shocks = []; this.summoned = []; this.qFx = [];
  }
  clearQueenFx(this: Game) {
    (this.qFx || []).forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.qFx = [];
    this.webs && this.webs.clear(true, true);
    const k = this.king; if (k && k.stars) { (k.stars as Phaser.GameObjects.Container).destroy(); k.stars = null; }
  }
  resetQueen(this: Game, k: GameMob) {
    this.clearQueenFx(); this.tweens.killTweensOf(k); k.clearTint(); k.harmless = false; k.state = 'sleep'; k.volleys = 0; k.x = k.homeX; this.queenHang(k, k.hangY); k.anims.pause();
  }
  updateQueen(this: Game, k: GameMob, dt: number, time: number) {
    const p = this.player, A = this.L.arena!, ph2 = k.hp <= k.maxHp / 2, x0 = (A.x0 + 2) * TILE, x1 = (A.x1 - 2) * TILE;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Павучиха розлютилась!'), 26); }
    k.thread!.clear(); if (k.hangMode) { k.thread!.lineStyle(4, 0xe8e8ff, 0.9); k.thread!.lineBetween(k.x, k.ceilY, k.x, k.y + 10); }
    if (k.stars) { (k.stars as Phaser.GameObjects.Container).setPosition(k.x, k.y - 200); (k.stars as Phaser.GameObjects.Container).rotation += dt / 300; }
    k.t -= dt;
    const faceHang = () => k.setFlipX(p.x > k.x);
    if (k.state === 'intro') { k.anims.resume(); if (k.t <= 0) { k.state = 'hang'; k.t = 1200; } }
    else if (k.state === 'hang') {
      faceHang(); const tx = Phaser.Math.Clamp(p.x, x0, x1), sp = (ph2 ? 120 : 80) * dt / 1000;
      k.x += Phaser.Math.Clamp(tx - k.x, -sp, sp);
      if (k.t <= 0) { k.state = 'tell'; k.t = ph2 ? 550 : 700; k.play('queen_tell'); SFX.play('ready'); }
    } else if (k.state === 'tell') {
      faceHang();
      if (k.t <= 0) {
        k.play('queen_hang'); const n = ph2 ? 4 : 3, mx = k.x + (k.flipX ? 65 : -65), my = k.y + 64, base = Math.atan2(p.y - 60 - my, p.x - mx);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.28, w = this.webs.create(mx, my, 'c3_web').setScale(0.8).setDepth(12);
          w.body.setAllowGravity(false); w.body.setCircle(22, 8, 8); w.setVelocity(Math.cos(a) * 300, Math.sin(a) * 300); this.time.delayedCall(3500, () => w.active && w.destroy());
        }
        SFX.play('swing'); k.volleys++;
        if (k.volleys >= 2) { k.state = 'predrop'; k.t = 450; } else { k.state = 'hang'; k.t = ph2 ? 1000 : 1300; }
      }
    } else if (k.state === 'predrop') {
      if (k.t <= 0) {
        k.state = 'drop'; k.volleys = 0; k.anims.stop(); SFX.play('fall'); k.harmless = true;
        this.tweens.add({ targets: k, y: 9 * TILE - 185, duration: 420, ease: 'Quad.in', onComplete: () => {
          if (!k.alive) return; this.queenStand(k); k.anims.stop(); k.setFlipX(p.x < k.x); this.cameras.main.shake(260, 0.012); this.puff(k.x - 60, k.y); this.puff(k.x + 60, k.y);
          k.state = 'dazed'; k.t = ph2 ? 2500 : 3000; k.harmless = true; k.setTint(0xd8c8ff);
          const st = k.stars = this.add.container(k.x, k.y - 200).setDepth(20); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; st.add(this.add.star(Math.cos(a) * 60, Math.sin(a) * 18, 5, 7, 16, 0xffe27a).setStrokeStyle(3, 0x1c1420)); }
          this.banner(tr('БИЙ!'), 30);
        } });
      }
    } else if (k.state === 'dazed') {
      if (k.t <= 0) {
        k.clearTint(); if (k.stars) { (k.stars as Phaser.GameObjects.Container).destroy(); k.stars = null; }
        k.state = 'climb'; k.cycles++; this.queenHang(k, 9 * TILE - 185); faceHang(); SFX.play('jump');
        this.tweens.add({ targets: k, y: k.hangY, duration: 650, ease: 'Quad.out', onComplete: () => { if (!k.alive) return; k.harmless = false; k.state = 'hang'; k.t = ph2 ? 900 : 1200; } });
        if (k.cycles % 2 === 0) this.queenSummon(k);
      }
    }
  }
  queenSummon(this: Game, k: GameMob) {
    this.summoned = this.summoned.filter(m => m.active && m.alive);
    const fl = this.add.circle(k.x, 9 * TILE - 80, 30, 0xc84aff, 0.7).setDepth(19); this.qFx.push(fl);
    this.tweens.add({ targets: fl, scale: 6, alpha: 0, duration: 500, onComplete: () => fl.destroy() }); SFX.play('ilya');
    for (let i = 0; i < 3 && this.summoned.length < 4; i++) {
      const x = k.x + (i - 1) * 70, m = this.spawnMob('spider', x, 9 * TILE); m.setScale(CS * 0.7); m.stun = 500; m.dir = Math.sign(this.player.x - x) || 1; m.summoned = true; m.setVelocity((i - 1) * 140, -260);
      this.summoned.push(m);
    }
  }
  killQueen(this: Game, k: GameMob) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.harmless = true; k.body.enable = false; k.clearTint(); SFX.play('kill'); SFX.play('win');
    this.cameras.main.shake(500, 0.016); this.cameras.main.flash(300, 240, 220, 255);
    this.clearQueenFx(); k.thread!.clear();
    this.summoned.forEach(m => m.active && m.alive && this.kill(m, 1));
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => { const b = this.add.image(k.x + Phaser.Math.Between(-80, 80), k.y - Phaser.Math.Between(20, 140), 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() }); });
    const curl = () => {
      k.anims.stop(); k.setTexture('c3_queen_walk', 0); k.setOrigin(0.5, 365 / 380); k.y = 9 * TILE - 2; k.setFlipY(true); k.setOrigin(0.5, 0.55);
      this.tweens.add({ targets: k, scaleY: 0.5, scaleX: 0.75, angle: k.flipX ? -10 : 10, duration: 400, ease: 'Quad.out' });
      this.tweens.add({ targets: k, alpha: 0, delay: 600, duration: 900, onComplete: () => k.destroy() });
      this.time.delayedCall(500, () => {
        const d = this.dias.create(k.x, 9 * TILE - 70, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
        this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
      });
    };
    if (k.hangMode) { k.anims.stop(); this.tweens.add({ targets: k, y: 9 * TILE - 185, duration: 380, ease: 'Quad.in', onComplete: () => { this.cameras.main.shake(200, 0.01); curl(); } }); }
    else curl();
    this.endArena(); this.banner(tr('Перемога над павучихою!'), 30);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
  // ---------- boss: Капітан-скелет ----------
  spawnCaptain(this: Game, x: number, y: number) {
    const k = this.king = this.mobs.create(x, y - 4, 'i2_cap_walk').setScale(CS).setDepth(8);
    const fh = this.textures.get('i2_cap_walk').get(0).height, B = [205, 150, 110, 330];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'captain'; k.bossName = tr('КАПІТАН-СКЕЛЕТ'); k.walkAnim = 'cap_walk'; k.type = 'captain'; k.isBoss = true; k.alive = true; k.maxHp = k.hp = 26; k.stun = 0; k.state = 'sleep'; k.t = 0; k.cycles = 0; k.dir = -1;
    k.play('cap_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x; k.introName = tr('Капітан-скелет!');
    k.bossUpdate = (dt: number, time: number) => this.updateCaptain(k, dt, time); k.bossKill = () => this.killCaptain(k); k.bossReset = () => { this.clearCaptainFx(); if (k.alive) this.resetBossHome(k); };
    const A = this.L.arena!;
    this.cannon = this.add.sprite((A.x1 - 1.3) * TILE, 9 * TILE, 'i2_cannon', 0).setOrigin(0.5, 236 / 260).setScale(0.8).setFlipX(true).setDepth(6);
    this.shocks = []; this.summoned = []; this.balls = []; this.capFx = [];
  }
  clearCaptainFx(this: Game) {
    (this.balls || []).forEach(b => b.destroy()); this.balls = [];
    (this.capFx || []).forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.capFx = [];
    if (this.cannon) { this.tweens.killTweensOf(this.cannon); this.cannon.setFrame(0).setScale(0.8); }
  }
  updateCaptain(this: Game, k: GameMob, dt: number, time: number) {
    const p = this.player, A = this.L.arena!, deckY = 9 * TILE, ph2 = k.hp <= k.maxHp / 2;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Капітан розлютився!'), 26); }
    // cannon balls roll and bounce along the deck
    for (const b of this.balls) {
      if (!b.active) continue;
      b.x += b.vx * dt / 1000; b.bt += dt; b.y = deckY - 16 - Math.abs(Math.sin(b.bt / 170)) * 26; b.angle += b.vx * dt / 1000 * 2.2;
      if (b.x < A.x0 * TILE + 16) { this.puff(b.x, deckY); b.destroy(); continue; }
      if (Math.abs(p.x - b.x) < 30 && p.body.bottom > b.y - 12) this.hurt(b.vx > 0 ? 1 : -1);
    }
    this.balls = this.balls.filter(b => b.active);
    k.t -= dt; const face = Math.sign(p.x - k.x) || k.dir;
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 2000; } }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      k.setVelocityX(Math.abs(p.x - k.x) > 90 ? k.dir * (ph2 ? 115 : 80) : 0);
      if (!k.anims.isPlaying || k.anims.currentAnim!.key !== 'cap_walk') k.play('cap_walk');
      if (k.t <= 0) {
        k.cycles++; k.setVelocityX(0);
        if (k.cycles % 2 === 1) { k.state = 'cannon'; k.t = ph2 ? 600 : 800; k.anims.stop(); k.setTexture('i2_cap_walk', 0); this.cannon.setFrame(1); SFX.play('ready');
          this.tweens.add({ targets: this.cannon, scale: 0.86, yoyo: true, repeat: -1, duration: 90 }); }
        else { k.state = 'tell'; k.t = ph2 ? 420 : 560; k.play('cap_tell'); SFX.play('ready'); }
      }
    } else if (k.state === 'cannon') {
      k.setVelocityX(0);
      if (k.t <= 0) {
        this.tweens.killTweensOf(this.cannon); this.cannon.setFrame(0).setScale(0.8);
        const mx = this.cannon.x - 70, b = this.add.image(mx, deckY - 16, 'i2_ball').setScale(0.8).setDepth(12) as GameBall; b.vx = -(ph2 ? 400 : 320); b.bt = 0; this.balls.push(b);
        for (let i = 0; i < 6; i++) { const c = this.add.circle(mx - 10, deckY - 40 + Phaser.Math.Between(-12, 12), Phaser.Math.Between(10, 18), 0xe8e8f0, 0.85).setDepth(13); this.tweens.add({ targets: c, x: c.x - Phaser.Math.Between(20, 60), y: c.y - Phaser.Math.Between(10, 40), alpha: 0, scale: 2, duration: 600, onComplete: () => c.destroy() }); }
        this.cameras.main.shake(200, 0.008); SFX.play('sava');
        k.state = 'walk'; k.t = ph2 ? 1500 : 1900;
      }
    } else if (k.state === 'tell') {
      k.setVelocityX(0); k.setFlipX(face < 0); k.setTint(Math.floor(time / 90) % 2 ? 0xff9090 : 0xffffff);
      if (k.t <= 0) {
        k.clearTint(); k.state = 'air'; k.dir = face; k.anims.stop(); k.setTexture('i2_cap_swing', 0);
        const tx = Phaser.Math.Clamp(p.x - k.dir * 70, (A.x0 + 1.5) * TILE, (A.x1 - 1.5) * TILE), y0 = k.y;
        k.body.setAllowGravity(false); k.setVelocity(0, 0); SFX.play('jump');
        this.tweens.add({ targets: k, x: tx, duration: 640, ease: 'Linear' });
        this.tweens.add({ targets: k, y: y0 - 190, duration: 320, ease: 'Quad.out', yoyo: true, onComplete: () => { if (k.alive) this.captainLand(k); } });
      }
    } else if (k.state === 'recover') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = ph2 ? 1600 : 2100; } }
  }
  captainLand(this: Game, k: GameMob) {
    const p = this.player, ph2 = k.hp <= k.maxHp / 2;
    k.body.setAllowGravity(true); k.setVelocity(0, 0); this.cameras.main.shake(220, 0.01); this.puff(k.x, k.y);
    k.setFrame(1); SFX.play('swing');
    const d = p.x - k.x; if (Math.abs(d) < 160 && Math.abs(p.y - k.y) < 130) this.hurt(Math.sign(d) || k.dir);
    k.state = 'recover'; k.t = ph2 ? 500 : 750;
    this.time.delayedCall(250, () => { if (k.alive && this.bossOn) { k.play('cap_walk'); this.dropBarrels(); } });
  }
  dropBarrels(this: Game) {
    const p = this.player, A = this.L.arena!, deckY = 9 * TILE;
    this.capFx = this.capFx.filter(o => o.active);
    const xs = [p.x - 170, p.x, p.x + 170].map(x => Phaser.Math.Clamp(x, (A.x0 + 0.8) * TILE, (A.x1 - 0.8) * TILE));
    xs.forEach((x, i) => {
      const sh = this.add.ellipse(x, deckY - 2, 80, 16, 0x1c1420, 0.45).setDepth(6).setScale(0.2); this.capFx.push(sh);
      this.tweens.add({ targets: sh, scale: 1, duration: 800 });
      this.time.delayedCall(800, () => {
        if (!this.bossOn || !sh.active) return;
        const b = this.add.image(x, this.cameras.main.scrollY - 60, 'i2_barrel').setScale(0.8).setDepth(12); this.capFx.push(b);
        this.tweens.add({ targets: b, y: deckY - 34, angle: Phaser.Math.Between(-40, 40), duration: 320, ease: 'Quad.in', onComplete: () => {
          if (!b.active) return; SFX.play('hit'); this.cameras.main.shake(100, 0.005);
          const pl = this.player; if (Math.abs(pl.x - x) < 48 && pl.body.bottom > deckY - 100) this.hurt(pl.x < x ? -1 : 1);
          for (let j = 0; j < 7; j++) { const c = this.add.rectangle(x + Phaser.Math.Between(-20, 20), deckY - 30, Phaser.Math.Between(8, 16), Phaser.Math.Between(6, 12), j % 2 ? 0xa5683c : 0x4a4a56).setDepth(13); this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-70, 70), y: c.y - Phaser.Math.Between(20, 70), angle: 200, alpha: 0, duration: 500, onComplete: () => c.destroy() }); }
          b.destroy(); sh.destroy();
        } });
      });
    });
  }
  killCaptain(this: Game, k: GameMob) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.body.enable = false; k.anims.stop(); k.clearTint(); k.setTexture('i2_cap_dead'); SFX.play('kill'); SFX.play('win');
    this.cameras.main.shake(500, 0.016); this.cameras.main.flash(300, 255, 240, 200);
    this.clearCaptainFx();
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => { const b = this.add.image(k.x + Phaser.Math.Between(-60, 60), k.y - Phaser.Math.Between(40, 180), 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() }); });
    const hat = this.add.image(k.x, k.y - 185, 'i2_cap_hat').setScale(0.6).setDepth(21);
    this.tweens.add({ targets: hat, y: k.y - 320, angle: k.flipX ? -220 : 220, duration: 450, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: hat, y: k.y - 18, x: hat.x + (k.flipX ? -70 : 70), angle: k.flipX ? -360 : 360, duration: 700, ease: 'Bounce.out' }) });
    this.time.delayedCall(450, () => {
      for (let j = 0; j < 12; j++) { const c = this.add.rectangle(k.x + Phaser.Math.Between(-30, 30), k.y - Phaser.Math.Between(20, 160), Phaser.Math.Between(8, 12), Phaser.Math.Between(18, 34), 0xf4f0e2).setStrokeStyle(2, 0x1c1420).setDepth(19);
        this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-90, 90), y: k.y - 6, angle: Phaser.Math.Between(-300, 300), duration: Phaser.Math.Between(500, 800), ease: 'Bounce.out', onComplete: () => this.tweens.add({ targets: c, alpha: 0, delay: 900, duration: 400, onComplete: () => c.destroy() }) }); }
    });
    this.tweens.add({ targets: k, alpha: 0, scaleY: CS * 0.3, delay: 450, duration: 500, onComplete: () => k.destroy() });
    this.time.delayedCall(700, () => {
      const d = this.dias.create(k.x, k.y - 60, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
      this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
    });
    this.endArena(); this.banner(tr('Перемога над капітаном!'), 32);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }

  // ---------- boss: Темний лицар ----------
  // he spawns under a hanging platform and stood stuck in it: he walks through anything above his feet, the arena walls hold him
  spawnDK(this: Game, x: number, y: number) {
    const k = this.king = this.mobs.create(x, y - 4, 'k5_dk_walk').setScale(CS).setDepth(8);
    const fh = this.textures.get('k5_dk_walk').get(0).height, B = [255, 160, 95, 315];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'dknight'; k.bossName = tr('ТЕМНИЙ ЛИЦАР'); k.introName = tr('Темний лицар!'); k.walkAnim = 'dk_walk'; k.type = 'dknight'; k.isBoss = true; k.alive = true;
    k.maxHp = k.hp = 34; k.passPlats = true; k.stun = 0; k.state = 'sleep'; k.t = 0; k.dir = -1; k.combo = 0;
    k.play('dk_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x; k.barCol = [0x9a3aff, 0xd05aff];
    k.bossUpdate = (dt: number, time: number) => this.updateDK(k, dt, time); k.bossKill = () => this.killDK(k);
    k.bossReset = () => { this.tweens.killTweensOf(k); k.setAngle(0); k.combo = 0; k.ph2 = k.hp <= k.maxHp / 2; if (k.alive) this.resetBossHome(k); };
    this.shocks = []; this.summoned = [];
  }
  dkWave(this: Game, k: GameMob, dirs: number[]) {
    const gy = k.body.bottom; this.cameras.main.shake(300, 0.01); SFX.play('ilya');
    const b = this.add.image(k.x, gy - 30, 'burst').setScale(0.5).setDepth(20).setTint(0xb06aff); this.tweens.add({ targets: b, scale: 1.1, alpha: 0, duration: 380, onComplete: () => b.destroy() });
    for (const d of dirs) {
      const w = this.add.sprite(k.x + d * 60, gy + 2, 'k5_wave').setOrigin(0.5, 145 / 150).setScale(1.0, 1.3).setDepth(9).play('k5wave') as GameShock;
      w.setFlipX(d < 0); w.vx = d * (k.ph2 ? 330 : 280); w.active = true; this.shocks.push(w);
    }
  }
  updateDK(this: Game, k: GameMob, dt: number, time: number) {
    const p = this.player, A = this.L.arena!, ph2 = k.hp <= k.maxHp / 2, dx = p.x - k.x;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Лицар розлютився!'), 26); }
    k.t -= dt; const face = Math.sign(dx) || k.dir;
    const onG = k.body.blocked.down || k.body.touching.down;
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 1800; } }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      k.setVelocityX(Math.abs(dx) > 110 ? k.dir * (ph2 ? 125 : 85) : 0);
      if (!k.anims.isPlaying || k.anims.currentAnim!.key !== 'dk_walk') k.play('dk_walk');
      if (k.t <= 0 || (Math.abs(dx) < 140 && Math.abs(p.y - k.y) < 120 && k.t < 1200)) { k.combo = ph2 ? 4 : 3; k.cstep = 0; k.state = 'cTell'; k.t = ph2 ? 230 : 320; k.setVelocityX(0); k.anims.stop(); k.setTexture('k5_dk_swing', 0); SFX.play('ready'); }
    } else if (k.state === 'cTell') {
      k.setVelocityX(0); k.setTint(Math.floor(time / 70) % 2 ? 0xff7070 : 0xffffff);
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); SFX.play('swing'); k.x += k.dir * 22;
        const d = this.player.x - k.x; if (Math.sign(d) === k.dir && Math.abs(d) < 185 && Math.abs(this.player.y - k.y) < 130) this.hurt(k.dir);
        k.state = 'cGap'; k.t = ph2 ? 230 : 300;
      }
    } else if (k.state === 'cGap') {
      k.setVelocityX(0);
      if (k.t <= 0) {
        k.cstep++;
        if (k.cstep < (k.combo as number)) { k.dir = face; k.setFlipX(k.dir < 0); k.setFrame(0); k.state = 'cTell'; k.t = ph2 ? 200 : 260; }
        else { k.state = 'jump'; k.t = 450; k.setTexture('k5_dk_jump', 0); const away = -face, room = away > 0 ? A.x1 * TILE - 70 - k.x : k.x - A.x0 * TILE - 70; k.setVelocity(away * Math.min(360, Math.max(80, room * 1.4)), -560); SFX.play('jump'); }
      }
    } else if (k.state === 'jump') {
      if (k.t <= 0 && onG) { k.setVelocityX(0); k.state = 'aura'; k.t = 1000; k.dir = face; k.setFlipX(k.dir < 0); k.play('dk_aura'); SFX.play('ready'); this.banner(tr('СТРИБАЙ!'), 34); }
    } else if (k.state === 'aura') {
      k.setVelocityX(0); k.setTint(Math.floor(time / 90) % 2 ? 0xd0a0ff : 0xffffff);
      if (k.t <= 0) {
        k.clearTint(); this.dkWave(k, [-1, 1]);
        if (ph2) this.time.delayedCall(750, () => { if (k.alive && this.bossOn && k.state === 'waves') this.dkWave(k, [-1, 1]); });
        k.state = 'waves'; k.t = ph2 ? 1300 : 800;
      }
    } else if (k.state === 'waves') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = ph2 ? 1400 : 1900; k.play('dk_walk'); } }
  }
  killDK(this: Game, k: GameMob) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.anims.stop(); k.clearTint(); k.setVelocity(0, 0); k.setTexture('k5_dk_kneel'); SFX.play('kill');
    k.body.setAllowGravity(false); k.body.enable = false;
    this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.cameras.main.shake(500, 0.014); this.cameras.main.flash(300, 200, 160, 255);
    this.tweens.addCounter({ from: 255, to: 120, duration: 1400, onUpdate: tw => { const v = Math.round(tw.getValue()); if (k.active) k.setTint(Phaser.Display.Color.GetColor(v, v - 10, v + 20)); } });
    this.endArena(); this.banner(tr('Перемога над лицарем!'), 32);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
    const A = this.L.arena!, cx = ((A.x0 + A.x1) / 2) * TILE;
    this.time.delayedCall(1300, () => {
      const glow = this.add.circle(cx, 9 * TILE - 40, 70, 0xffd23f, 0.35).setDepth(3);
      this.tweens.add({ targets: glow, scale: 1.4, alpha: 0.15, yoyo: true, repeat: -1, duration: 700 });
      const c = this.chests.create(cx, 9 * TILE - 400, 'chest0').setScale(1.05).setDepth(4); c.secret = true; c.opened = false; c.glow = glow;
      this.tweens.add({ targets: c, y: 9 * TILE - 38, duration: 600, ease: 'Bounce.out', onUpdate: () => c.refreshBody() });
      this.sparkle(cx, 9 * TILE - 60); SFX.play('check'); this.banner(tr('Відкрий скриню!'), 24);
    });
  }
});

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module './game' {
  interface GameMob {
    hangMode: boolean;
    smashCd: number;
    volleys: number;
  }
}
