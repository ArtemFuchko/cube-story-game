// Game scene: the boss arena (start, HP bar, walls, reset). The bosses live in the worlds and levels/shared and set the hooks bossUpdate, bossKill, bossReset.
import { SFX, TILE, WORLD_H, mixin } from './core';
import { camUp, topInset, txt } from '../ui/ui';
import { Game } from './game';
import type { GameMob } from './game';
declare module './game' {
interface Game {
  startBoss(): void;
  bossBar(create?: boolean): void;
  updateBoss(dt: number, time: number): void;
  resetBossHome(k: GameMob): void;
  endArena(): void;
  resetArena(): void;
  killBoss(k: GameMob): void;
}
}

mixin(Game, class {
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
});
