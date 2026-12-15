// Shared level bits: light, floating checkpoint, stomp, projectiles, lightning, boss helpers.
import { SFX, SUPER_MAX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS } from './types';
import type { LvScene } from './types';
import type { GameMob } from '../../engine/game';

// one turn of the hero when a guard catches him: the sprite origin is at the feet, so the turn goes around the body centre
export function heroSpin(sc: LvScene) {
  const p = sc.player, oy = p.originY, dy = (oy - 0.6) * p.height * p.scaleY;
  p.setOrigin(p.originX, 0.6).setY(p.y - dy);
  sc.tweens.add({ targets: p, angle: 360, duration: 420, onComplete: () => { p.setAngle(0).setOrigin(p.originX, oy).setY(p.y + dy); } });
}

// ---------------- shared bits ----------------
export const W_LIGHT = 'w_light';
export function lightTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(W_LIGHT)) return;
  const c = scene.textures.createCanvas(W_LIGHT, 256, 256)!, x = c.getContext(), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256); c.refresh();
}
// a floating checkpoint (no ground under it): a flag on a small block, used by the swim/fly/surf levels
EXT_ENTS.airck = (sc, x, y, e) => {
  const yy = (e.row) * TILE;
  sc.add.image(x, yy + TILE / 2, sc.LV.ckTile || 'lava_basalt').setDisplaySize(TILE, TILE).setDepth(2);
  const f = sc.add.sprite(x, yy, 'flag', 0).setOrigin(80 / 150, 250 / 260).setScale(0.42).setDepth(2);
  sc.checks.push({ x, y: yy, f, on: false });
};
// stomp: landing on a mob from above defeats it (chase levels)
export function stompCheck(sc: LvScene, dt: number) {
  const p = sc.player, vy = p.body.velocity.y; if (vy < 80 || p.inv > 0) return;
  const nb = p.body.bottom + vy * dt / 1000 + 4;
  for (const m of sc.mobs.getChildren()) {
    if (!m.alive || m.isBoss || !m.body || m.harmless) continue;
    const b = m.body; if (p.body.right < b.x + 6 || p.body.x > b.right - 6) continue;
    if (p.body.bottom <= b.y + 14 && nb >= b.y) { sc.kill(m, p.facing || 1); p.setVelocityY(-560); p.inv = 220; sc.puff(p.x, p.y); SFX.play('jump'); sc.charge = Math.min(SUPER_MAX, sc.charge + 1); sc.hud(); return; }
  }
}
// projectiles shared by the new bosses and mobs: { img, vx, vy, g (gravity), life }
export function shoot(sc: LvScene, x: number, y: number, vx: number, vy: number, opts: { key?: string; scale?: number; r?: number; col?: number; anim?: string; g?: number; life?: number; hit?: number } = {}) {
  const img = opts.key ? sc.add.sprite(x, y, opts.key).setScale(opts.scale || 0.5) : sc.add.circle(x, y, opts.r || 14, opts.col || 0xfff07a).setStrokeStyle(4, 0x1c1420);
  if (opts.anim) (img as Phaser.GameObjects.Sprite).play(opts.anim);
  // a circle shot is typed as a sprite: only shots made with a key get sprite-only calls (setFlipX) later
  img.setDepth(15); (sc.shots = sc.shots || []).push({ img: img as Phaser.GameObjects.Sprite, vx, vy, g: opts.g || 0, life: opts.life || 4000, r: opts.hit || 26 });
}
export function updateShots(sc: LvScene, dt: number) {
  const p = sc.player; if (!sc.shots) return;
  for (const s of sc.shots) {
    s.life -= dt; s.vy += s.g * dt / 1000; s.img.x += s.vx * dt / 1000; s.img.y += s.vy * dt / 1000;
    if (Math.abs(s.img.x - p.x) < s.r && Math.abs(s.img.y - (p.y - 50)) < s.r + 30) { s.life = 0; sc.hurt(s.vx > 0 ? 1 : -1); }
    if (s.life <= 0 || s.img.y > WORLD_H + 80) s.img.destroy();
  }
  sc.shots = sc.shots.filter(s => s.life > 0 && s.img.active);
}
export function clearShots(sc: LvScene) { (sc.shots || []).forEach(s => s.img.destroy()); sc.shots = []; }
// lightning bolt from the sky at world x: warning column, then the strike
export function lightning(sc: LvScene, x: number, warn = 900) {
  const top = 0, col = sc.add.rectangle(x, WORLD_H / 2, 60, WORLD_H, 0xfff6a0, 0.0).setDepth(14);
  sc.tweens.add({ targets: col, fillAlpha: 0.28, yoyo: true, repeat: 2, duration: warn / 6 });
  sc.time.delayedCall(warn, () => {
    col.destroy(); if (!sc.scene.isActive() || sc.won) return;
    // a forked bolt: the main zigzag down the column plus short side branches left and right (only the main column hurts)
    const g = sc.add.graphics().setDepth(16), main = [[x, top]];
    let px = x, py = top; while (py < WORLD_H) { px = x + Phaser.Math.Between(-26, 26); py += Phaser.Math.Between(40, 70); main.push([px, py]); }
    const branches: number[][][] = [];
    main.forEach((pt, i) => { if (i < 1 || i > main.length - 3 || Math.random() > 0.5) return; const dir = Math.random() < 0.5 ? -1 : 1, br = [pt]; let bx = pt[0], by = pt[1]; const n = Phaser.Math.Between(2, 4);
      for (let k = 0; k < n; k++) { bx += dir * Phaser.Math.Between(22, 46); by += Phaser.Math.Between(16, 40); br.push([bx, by]); if (k === 1 && Math.random() < 0.5) branches.push([[bx, by], [bx + dir * 30, by + 18], [bx + dir * 44, by + 44]]); }
      branches.push(br); });
    const path = (pts: number[][], w: number, col: number, a: number) => { g.lineStyle(w, col, a); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.strokePath(); };
    path(main, 26, 0xfff6a0, 0.25); for (const b of branches) path(b, 12, 0xfff6a0, 0.2);   // soft glow
    for (const b of branches) path(b, 6, 0xfff6a0, 1);
    path(main, 12, 0xfff6a0, 1); path(main, 5, 0xffffff, 1); for (const b of branches) path(b, 2, 0xffffff, 1);
    SFX.noise(0.25, 0.25, 900); sc.cameras.main.flash(90, 255, 250, 200);
    sc.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    if (Math.abs(sc.player.x - x) < 46) sc.hurt(sc.player.x < x ? -1 : 1);
  });
}
// boss helpers: bossBase sets the fields that every boss has, from its data (kind, name, intro, hp, pillars, walk animation)
export function bossBase(sc: LvScene, k: GameMob, o: { kind: string; name: string; intro: string; hp: number; noPillars: boolean; anim: string | null }) {
  sc.king = k; k.isBoss = true; k.alive = true; k.kind = o.kind; k.type = o.kind; k.bossName = o.name; k.introName = o.intro;
  k.maxHp = k.hp = o.hp; k.stun = 0; k.state = 'sleep'; k.t = 0; k.dir = -1; k.noPillars = !!o.noPillars; k.walkAnim = o.anim; k.homeX = k.x; k.homeY = k.y;
  sc.shocks = sc.shocks || []; sc.summoned = sc.summoned || [];
}
export function bossDown(sc: LvScene, k: GameMob, text: string) {
  k.alive = false; k.body.enable = false; clearShots(sc); sc.tweens.killTweensOf(k);
  SFX.play('kill'); sc.cameras.main.shake(400, 0.01); sc.banner(text, 32);
  sc.tweens.add({ targets: k, alpha: 0, y: k.y + 120, angle: 20, duration: 1200, onComplete: () => k.destroy() });
  for (let i = 0; i < 8; i++) { const d = sc.dias.create(k.x + Phaser.Math.Between(-120, 120), Math.min(k.y, 380) - Phaser.Math.Between(0, 60), 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); }
  sc.bossUI && sc.bossUI.setVisible(false); sc.endArena();
}
// a splash of drops
export function splash(sc: LvScene, x: number, y: number) { for (let i = 0; i < 6; i++) { const c = sc.add.circle(x + Phaser.Math.Between(-14, 14), y, Phaser.Math.Between(4, 8), 0xd8f4ff).setDepth(9); sc.tweens.add({ targets: c, y: y - Phaser.Math.Between(20, 50), x: c.x + Phaser.Math.Between(-20, 20), alpha: 0, duration: 450, onComplete: () => c.destroy() }); } SFX.noise(0.18, 0.06, 1500); }
// the hero mounts the flying ride (MODES.fly; co-op restarts it)
export function mountUp(sc: LvScene, quiet?: boolean) {
  const p = sc.player; sc.flying = true; p.body.setAllowGravity(false); sc.tweens.killTweensOf(sc.mount);
  // take off: lift clear of the ground blocks first, so the Phantom never gets stuck in them
  if (!sc.gliding) { p.y = Math.min(p.y, 330); p.setVelocity(0, 0); sc.mount.setScale(0.78); }
  sc.cameras.main.stopFollow(); sc.flyX = sc.cameras.main.scrollX; sc.bossSeen = false;
  if (!quiet) { sc.banner(tr('Летимо!'), 30); SFX.play('check'); }
}

// fields this file keeps on the level scene (Game)
declare module '../../engine/game' {
  interface Game {
    shots: { img: Phaser.GameObjects.Sprite; vx: number; vy: number; g: number; life: number; r: number; spin?: boolean; wet?: boolean }[];
  }
}
