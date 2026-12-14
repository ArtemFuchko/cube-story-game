// Lava golem boss: level 4 of world 1, and world 3 turns him into the ice golem.
import { CS, GRAV, SFX, TILE, mixin } from '../../engine/core';
import { isSolid } from './tiles';
import { Game } from '../../engine/game';
import type { GameMob, GameRock, GameShock } from '../../engine/game';
declare module '../../engine/game' {
interface Game {
  spawnGolem(x: number, y: number): void;
  clearGolemFx(): void;
  floorTop(): number;
  onIslandNear(k: GameMob): boolean;
  smashIsland(): void;
  golemLandX(k: GameMob, dir: number): number | null;
  updateGolem(k: GameMob, dt: number, time: number): void;
  throwRock(k: GameMob, lead: number): void;
  rockSplash(x: number, gy: number): void;
  killGolem(k: GameMob): void;
}
  interface GameMob {
    smashCd: number;
  }
}

mixin(Game, class {
  // ---------- boss: Лавовий голем ----------
  spawnGolem(this: Game, x: number, y: number) {
    const k = this.king = this.mobs.create(x, y - 4, 'n4_golem_walk').setScale(CS * 1.3).setDepth(8);
    const fh = this.textures.get('n4_golem_walk').get(0).height, B = [235, 260, 130, 380];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'lavagolem'; k.bossName = tr('ЛАВОВИЙ ГОЛЕМ'); k.introName = tr('Лавовий голем!'); k.walkAnim = 'lgolem_walk'; k.type = 'lavagolem'; k.isBoss = true; k.alive = true;
    k.maxHp = k.hp = 30; k.stun = 0; k.state = 'sleep'; k.t = 0; k.cycles = 0; k.dir = -1;
    k.play('lgolem_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x;
    k.bossUpdate = (dt: number, time: number) => this.updateGolem(k, dt, time); k.bossKill = () => this.killGolem(k);
    // a golem caught mid-jump flies through blocks: without noCollide = false he falls under the map
    k.bossReset = () => { this.clearGolemFx(); if (k.alive) { k.noCollide = false; k.setScale(CS * 1.3); this.resetBossHome(k); } };
    this.shocks = []; this.summoned = []; this.rocks = []; this.golemFx = []; this.lavaSprites = []; this.lavaOn = false;
  }
  clearGolemFx(this: Game) {
    (this.rocks || []).forEach(r => r.destroy()); this.rocks = [];
    (this.golemFx || []).forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.golemFx = [];
    (this.lavaSprites || []).forEach(o => o.destroy()); this.lavaSprites = []; this.lavaOn = false;
    (this.floorTiles || []).forEach(t => t.clearTint());
  }
  floorTop(this: Game) { return 9 * TILE; }
  // hero standing on an island (raised platform in the arena) within the golem's reach
  onIslandNear(this: Game, k: GameMob) {
    const p = this.player, onG = p.body.blocked.down || p.body.touching.down;
    if (!onG || p.body.bottom > this.floorTop() - 20 || Math.abs(p.x - k.x) > 240) return false;
    const r = Math.floor((p.body.bottom + 4) / TILE), c = Math.floor(p.x / TILE), g = this.L.grid;
    return !!(g[r] && (g[r][c] === '=' || g[r][Math.floor((p.body.x + 4) / TILE)] === '=' || g[r][Math.floor((p.body.right - 4) / TILE)] === '='));
  }
  smashIsland(this: Game) {
    const p = this.player, g = this.L.grid, r = Math.floor((p.body.bottom + 4) / TILE);
    let c0 = Math.floor(p.x / TILE); if (g[r][c0] !== '=') c0 = g[r][c0 - 1] === '=' ? c0 - 1 : c0 + 1;
    let a = c0, b = c0; while (g[r][a - 1] === '=') a--; while (g[r][b + 1] === '=') b++;
    this.cameras.main.shake(320, 0.012); SFX.play('sava');
    for (let c = a; c <= b; c++) {
      const t = this.solids.getChildren().find(o => o.active && Math.abs(o.x - (c * TILE + TILE / 2)) < 2 && Math.abs(o.y - (r * TILE + TILE / 2)) < 2); if (!t) continue;
      g[r][c] = '.'; t.body.enable = false; t.setVisible(false); this.puff(t.x, t.y + 20);
      for (let i = 0; i < 3; i++) { const sh = this.add.rectangle(t.x, t.y, 14, 14, 0x8a8498).setDepth(9); this.tweens.add({ targets: sh, x: sh.x + Phaser.Math.Between(-50, 50), y: sh.y + 120, angle: 200, alpha: 0, duration: 600, onComplete: () => sh.destroy() }); }
      this.time.delayedCall(6000, () => { if (!t.active) return; g[r][c] = '='; t.body.enable = true; t.setVisible(true).setAlpha(0); this.tweens.add({ targets: t, alpha: 1, duration: 300 }); });
    }
  }
  // sprite x where the golem fits on the arena floor past the islands in front of him, or null
  golemLandX(this: Game, k: GameMob, dir: number) {
    const g = this.L.grid, A = this.L.arena!, bw = k.body.width, rTop = Math.floor((this.floorTop() - k.body.height) / TILE);
    const free = (c: number) => c >= A.x0 && c <= A.x1 && g.slice(rTop, 9).every((row: string[]) => !isSolid(row[c]));
    let c = Math.floor(k.body.center.x / TILE) + dir;
    while (c >= A.x0 && c <= A.x1 && free(c)) c += dir;
    for (; c >= A.x0 && c <= A.x1; c += dir) {
      if (!free(c)) continue;
      let e = c; while (free(e + dir)) e += dir;
      const lo = Math.min(c, e) * TILE, hi = (Math.max(c, e) + 1) * TILE;
      if (hi - lo >= bw + 1) return (dir > 0 ? lo + bw / 2 + 0.5 : hi - bw / 2 - 0.5) + (k.x - k.body.center.x);
      c = e;
    }
    return null;
  }
  updateGolem(this: Game, k: GameMob, dt: number, time: number) {
    const p = this.player, A = this.L.arena!, ph2 = k.hp <= k.maxHp / 2;
    if (ph2 && !k.ph2) { k.ph2 = true; k.walkAnim = 'lgolem_angry'; this.banner(tr('Голем розлютився!'), 26); }
    // rocks in flight
    for (const r of this.rocks) {
      if (!r.active) continue;
      r.vy += 1300 * dt / 1000; r.x += r.vx * dt / 1000; r.y += r.vy * dt / 1000; r.angle += 0.4 * dt;
      if (Math.abs(p.x - r.x) < 38 && Math.abs(p.y - 55 - r.y) < 62) { this.hurt(r.vx > 0 ? 1 : -1); this.rockSplash(r.x, this.groundBelow(r.x, r.y - 10)); r.destroy(); continue; }
      const gy = this.groundBelow(r.x, r.y - 20); if (r.vy > 0 && r.y >= gy - 12) { this.rockSplash(r.x, gy); r.destroy(); }
    }
    this.rocks = this.rocks.filter(r => r.active);
    for (const f of this.golemFx) if (f.splash && f.active && f.alpha > 0.35 && Math.abs(p.x - f.x) < 30 && p.body.bottom > f.y - 24 && p.body.bottom < f.y + 20) this.hurt(p.x < f.x ? -1 : 1);
    // lava floor
    if (this.lavaOn && p.body.bottom >= this.floorTop() - 3 && (p.body.blocked.down || p.body.touching.down) && p.x > A.x0 * TILE && p.x < A.x1 * TILE) this.hurt(p.x < k.x ? -1 : 1);
    k.t -= dt; const face = Math.sign(p.x - k.x) || k.dir;
    const flick = () => k.setTint(Math.floor(time / 90) % 2 ? 0xffa060 : 0xffffff);
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 2000; } }
    else if (k.state === 'walk' && (k.smashCd = Math.max(0, (k.smashCd || 0) - dt)) <= 0 && this.onIslandNear(k)) {
      // the hero hides on an island next to the golem: he winds up and smashes it (it grows back in 6 s)
      k.state = 'smashTell'; k.t = ph2 ? 600 : 750; k.setVelocityX(0); k.anims.stop(); k.setTexture('n4_golem_slam', 0); k.dir = face; k.setFlipX(face < 0); SFX.play('ready');
    }
    else if (k.state === 'smashTell') {
      k.setVelocityX(0); flick();
      if (k.t <= 0) { k.clearTint(); k.setFrame(1); this.smashIsland(); k.smashCd = 5000; k.state = 'recover'; k.t = 700; }
    }
    else if (k.state === 'jumpTell') {
      k.setVelocityX(0);
      if (k.t <= 0) {
        // islands are lower than the golem is tall, so he flies through them and lands by hand on the floor
        const T = Phaser.Math.Clamp(0.6 + Math.abs(k.jumpX - k.x) / 1400, 0.75, 1.1);
        this.tweens.killTweensOf(k); k.setScale(CS * 1.3); k.setTexture('n4_golem_walk', 0); k.noCollide = true;
        k.setVelocity((k.jumpX - k.x) / T, -GRAV * T / 2); SFX.play('swing'); this.puff(k.x, k.body.bottom);
        k.state = 'jump';
      }
    }
    else if (k.state === 'jump') {
      if (k.body.velocity.y > 0 && k.body.bottom >= this.floorTop()) {
        k.setVelocity(0, 0); k.x = k.jumpX; k.y -= k.body.bottom - this.floorTop(); k.noCollide = false;
        k.setTexture('n4_golem_slam', 1); this.cameras.main.shake(250, 0.01); SFX.play('hit');
        this.puff(k.x - 40, this.floorTop()); this.puff(k.x + 40, this.floorTop());
        k.state = 'recover'; k.t = 450;
      }
    }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      const far = Math.abs(p.x - k.x) > 110, stuck = k.dir < 0 ? (k.body.blocked.left || k.body.touching.left) : (k.body.blocked.right || k.body.touching.right);
      const jx = far && stuck ? this.golemLandX(k, k.dir) : null;
      if (jx !== null) {
        k.jumpX = jx; k.state = 'jumpTell'; k.t = 450; k.setVelocityX(0); k.anims.stop(); k.setTexture('n4_golem_slam', 0);
        this.tweens.add({ targets: k, scaleY: CS * 1.3 * 0.85, scaleX: CS * 1.3 * 1.08, duration: 380, ease: 'Quad.easeOut' });
        return;
      }
      k.setVelocityX(far ? k.dir * (ph2 ? 85 : 55) : 0);
      if (!k.anims.isPlaying || k.anims.currentAnim!.key !== k.walkAnim) k.play(k.walkAnim!);
      if (k.t <= 0) {
        k.cycles++; k.setVelocityX(0); k.anims.stop();
        if (ph2 && k.cycles % 3 === 0) { k.state = 'lavaTell'; k.t = 1000; k.setTexture('n4_golem_slam', 0); SFX.play('ready'); this.banner(k.lavaText || tr('Лава! Стрибай на острівці!'), 24); }
        else if (k.cycles % 2 === 1) { k.state = 'throwTell'; k.t = ph2 ? 650 : 800; k.setTexture('n4_golem_throw', 0); SFX.play('ready'); }
        else { k.state = 'slamTell'; k.t = ph2 ? 600 : 800; k.setTexture('n4_golem_slam', 0); SFX.play('ready'); }
      }
    } else if (k.state === 'throwTell') {
      k.setVelocityX(0); k.setFlipX(face < 0); flick();
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); SFX.play('swing');
        this.throwRock(k, 0); if (ph2) this.time.delayedCall(320, () => k.alive && this.bossOn && this.throwRock(k, (Math.sign(this.player.body.velocity.x) || 0) * 90));
        k.state = 'recover'; k.t = 700;
      }
    } else if (k.state === 'slamTell') {
      k.setVelocityX(0); flick();
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); this.cameras.main.shake(380, 0.012); SFX.play('sava');
        const gy = k.body.bottom, b = this.add.image(k.x, gy - 10, 'burst').setScale(0.4).setDepth(20).setTint(0xffb070); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() });
        for (const d of [-1, 1]) { const w = this.add.sprite(k.x + d * 80, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.75).setDepth(9).setTint(0xffb070).play('shockwave') as GameShock; w.setFlipX(d < 0); w.vx = d * (ph2 ? 300 : 250); w.active = true; this.shocks.push(w); }
        k.state = 'recover'; k.t = 750;
      }
    } else if (k.state === 'lavaTell') {
      k.setVelocityX(0); flick();
      const on = Math.floor(time / 110) % 2; (this.floorTiles || []).forEach(t => on ? t.setTint(0xff9040) : t.clearTint());
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); this.cameras.main.shake(300, 0.01); SFX.play('sava');
        (this.floorTiles || []).forEach(t => t.clearTint());
        this.lavaOn = true; this.lavaSprites = [];
        for (let x = A.x0; x <= A.x1; x++) { const s = this.add.sprite(x * TILE + TILE / 2, 9 * TILE + TILE / 2 - 6, 'n4_lava').setDisplaySize(TILE, TILE).setDepth(7).play('lava4').setAlpha(0); this.tweens.add({ targets: s, alpha: 1, duration: 200 }); this.lavaSprites.push(s); }
        k.state = 'lavaHold'; k.t = 4000;
      }
    } else if (k.state === 'lavaHold') {
      k.setVelocityX(0);
      if (k.t <= 0) { this.lavaSprites.forEach(s => this.tweens.add({ targets: s, alpha: 0, duration: 300, onComplete: () => s.destroy() })); this.lavaSprites = []; this.lavaOn = false; k.state = 'recover'; k.t = 500; }
    } else if (k.state === 'recover') { k.setVelocityX(0); if (k.t <= 0) { k.play(k.walkAnim!); k.state = 'walk'; k.t = ph2 ? 1700 : 2200; } }
  }
  throwRock(this: Game, k: GameMob, lead: number) {
    const p = this.player, x0 = k.x + (k.flipX ? -40 : 40), y0 = k.y - 290, T = 0.95;
    const tx = p.x + lead, ty = p.y - 30;
    const r = this.add.image(x0, y0, 'n4_rock').setScale(0.6).setDepth(12) as GameRock; r.vx = (tx - x0) / T; r.vy = (ty - y0 - 0.5 * 1300 * T * T) / T; this.rocks.push(r);
  }
  rockSplash(this: Game, x: number, gy: number) {
    SFX.play('hit'); this.cameras.main.shake(100, 0.005);
    for (let i = 0; i < 7; i++) { const c = this.add.rectangle(x + Phaser.Math.Between(-16, 16), gy - 14, Phaser.Math.Between(8, 14), Phaser.Math.Between(8, 14), i % 2 ? 0xff8a2a : 0x4a4048).setDepth(13); this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-60, 60), y: c.y - Phaser.Math.Between(20, 60), angle: 180, alpha: 0, duration: 450, onComplete: () => c.destroy() }); }
    const f = this.add.sprite(x, gy - 12, 'n4_fireball').setScale(0.38).setDepth(9).play('fireb') as Phaser.GameObjects.Sprite & { splash?: boolean }; f.splash = true; this.golemFx.push(f);
    this.tweens.add({ targets: f, alpha: 0, scale: 0.2, duration: 1000, onComplete: () => f.destroy() });
  }
  killGolem(this: Game, k: GameMob) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.body.enable = false; k.anims.stop(); k.clearTint(); k.setTexture('n4_golem_crack'); SFX.play('kill');
    this.clearGolemFx(); this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.cameras.main.shake(500, 0.016);
    this.tweens.add({ targets: k, alpha: 0.6, yoyo: true, repeat: 3, duration: 90 });
    this.time.delayedCall(650, () => {
      SFX.play('win'); this.cameras.main.flash(300, 255, 200, 120); this.cameras.main.shake(400, 0.02);
      for (let j = 0; j < 18; j++) { const sz = Phaser.Math.Between(16, 30), c = this.add.rectangle(k.x + Phaser.Math.Between(-50, 50), k.y - Phaser.Math.Between(30, 200), sz, sz, j % 3 ? 0x4a4048 : 0xff8a2a).setStrokeStyle(3, 0x1c1420).setDepth(19);
        this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-120, 120), y: k.y - sz / 2, angle: Phaser.Math.Between(-300, 300), duration: Phaser.Math.Between(500, 850), ease: 'Bounce.out', onComplete: () => this.tweens.add({ targets: c, alpha: 0, delay: 900, duration: 400, onComplete: () => c.destroy() }) }); }
      k.setAlpha(0); this.time.delayedCall(100, () => k.destroy());
      const d = this.dias.create(k.x, k.y - 60, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
      this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
    });
    this.endArena(); this.banner(tr('Перемога над големом!'), 32);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
});
