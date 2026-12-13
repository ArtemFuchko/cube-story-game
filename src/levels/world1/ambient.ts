// World 1: ambient things on the background layers.
import { ROWS, TILE } from '../../engine/core';
import type { LvScene } from '../shared/types';
import { heroSx, layerProps } from '../shared/layers';

// ---------------- ambient things of levels 1-5: cosmetic and local, a coop partner does not need them ----------------
// level 1: chickens run to and fro along the village behind the fence, with short stops
export function w1Chickens(sc: LvScene) {
  const list = [60, 210, 470, 700, 860].map((x, i) => ({ x, y: 393, sp: 34 + i * 7, dir: i % 2 ? -1 : 1, t: i * 0.4 }));
  return layerProps(sc, 2, list, 'l1_chicken', (p, sx, dt) => {
    p.t += dt / 1000;
    const run = p.t % 4 < 2.6;
    if (run) p.dx += p.dir * p.sp * dt / 1000;
    if (Math.abs(p.dx) > 70) { p.dx = Math.sign(p.dx) * 70; p.dir = -p.dir; }
    p.sprites.forEach(s => s.setOrigin(0.5, 0.95).setFlipX(p.dir < 0).setFrame(run && Math.floor(p.t * 8) % 2 ? 1 : 0));
  });
}
// level 2: small beach crabs on the sand run away from the hero, dig in, and come back once the hero is far away
export function w1Crabs(sc: LvScene) {
  const L = sc.L, G = 9, solidAt = (c: number) => L.grid[G] && L.grid[G][c] === '#' && L.grid[G - 1][c] === '.';
  const crabs: { home: number; x: number; st: string; t: number; dir?: number; s: Phaser.GameObjects.Sprite }[] = [];
  for (let c = 12; c < L.W - 6; c += 17) if (solidAt(c) && solidAt(c - 1) && solidAt(c + 1)) {
    const home = c * TILE + TILE / 2;
    crabs.push({ home, x: home, st: 'idle', t: Math.random() * 3, s: sc.add.sprite(home, G * TILE, 'l2_crab', 0).setOrigin(0.5, 140 / 160).setDepth(1) });
  }
  return (dt: number) => {
    const hx = sc.player ? sc.player.x : -9999, k = dt / 1000;
    for (const cr of crabs) {
      cr.t += k;
      if (cr.st === 'idle') {
        cr.s.setFrame(Math.floor(cr.t * 2) % 4 === 0 ? 1 : 0);
        if (Math.abs(hx - cr.x) < 140) { cr.st = 'run'; cr.dir = cr.x >= hx ? 1 : -1; cr.t = 0; }
      } else if (cr.st === 'run') {
        const nx = cr.x + cr.dir! * 170 * k;
        if (cr.t > 0.8 || !solidAt(Math.floor((nx + cr.dir! * 20) / TILE))) { cr.st = 'dig'; cr.t = 0; } else cr.x = nx;
        cr.s.setFrame(Math.floor(cr.t * 12) % 2);
      } else if (cr.st === 'dig') {
        const f = 2 + Math.floor(cr.t / 0.12);
        if (f > 4) { cr.st = 'gone'; cr.s.setVisible(false); } else cr.s.setFrame(f);
      } else if (Math.abs(hx - cr.home) > 700) { cr.st = 'idle'; cr.x = cr.home; cr.s.setVisible(true).setFrame(0); }
      cr.s.setX(cr.x).setFlipX(cr.st === 'run' && cr.dir! < 0);
    }
  };
}
// level 3: bats hang under the stalactites of the crystal layer; when the hero runs under one it flies up and away,
// and hangs back a few seconds later
export function w1Bats(sc: LvScene) {
  const list = [60, 230, 395, 560, 800].map((x, i) => ({ x, y: 112 + (i % 3) * 6, st: 'hang', t: 0, side: i % 2 ? 1 : -1 }));
  return layerProps(sc, 1, list, 'l3_bat', (p, sx, dt) => {
    const k = dt / 1000;
    if (p.st === 'hang') { if (Math.abs(heroSx(sc) - sx) < 80) { p.st = 'fly'; p.t = 0; } }
    else {
      p.t += k;
      if (p.st === 'fly') { p.dx += p.side * 120 * k; p.dy -= (60 + p.t * 120) * k; if (p.t > 1.6) p.st = 'away'; }
      if (p.t > 6) { p.st = 'hang'; p.dx = 0; p.dy = 0; }
    }
    const fly = p.st === 'fly';
    p.sprites.forEach(s => s.setVisible(p.st !== 'away').setFlipX(p.side < 0).setFrame(fly ? 1 + Math.floor(p.t * 14) % 3 : 0));
  });
}
// level 4: over the visible lava, bubbles swell and pop and sparks fly up and fade
export function w1LavaFx(sc: LvScene) {
  const L = sc.L, tops: number[][] = [];
  for (let y = 1; y < ROWS; y++) for (let x = 0; x < L.W; x++) if (L.grid[y][x] === 'L' && L.grid[y - 1][x] !== 'L') tops.push([x * TILE, y * TILE]);
  if (!tops.length) return null;
  let wait = 0;
  return (dt: number) => {
    wait -= dt; if (wait > 0) return; wait = 180;
    const cam = sc.cameras.main, seen = tops.filter(([x]) => x > cam.scrollX - TILE && x < cam.scrollX + sc.scale.width);
    if (!seen.length) return;
    const [x, y] = seen[Math.floor(Math.random() * seen.length)], px = x + 8 + Math.random() * (TILE - 16);
    if (Math.random() < 0.45) {
      const b = sc.add.image(px, y + 16, 'l4_bubble').setOrigin(0.5, 0.75).setScale(0.3).setDepth(6);
      sc.tweens.add({ targets: b, scale: 0.6 + Math.random() * 0.4, duration: 600, onComplete: () => sc.tweens.add({ targets: b, alpha: 0, scale: b.scale * 1.4, duration: 120, onComplete: () => b.destroy() }) });
    } else {
      const s = sc.add.image(px, y + 8, 'l4_spark').setScale(0.5 + Math.random() * 0.6).setDepth(6);
      sc.tweens.add({ targets: s, y: y - 50 - Math.random() * 80, x: px + (Math.random() - 0.5) * 50, alpha: 0, duration: 1000 + Math.random() * 700, onComplete: () => s.destroy() });
    }
  };
}
// level 5: torch flames on the arcade columns flicker; the holders are in the l5_near layer art
export function w1Torches(sc: LvScene) {
  const list = [0, 240, 480, 720].map(x => ({ x, y: 212, f: 0, next: 0 }));
  return layerProps(sc, 2, list, 'l5_torch', (p, sx, dt) => {
    p.next -= dt;
    if (p.next <= 0) { p.f = (p.f + 1 + Math.floor(Math.random() * 2)) % 3; p.next = 80 + Math.random() * 90; }
    p.sprites.forEach(s => s.setOrigin(0.5, 280 / 440).setFrame(p.f));
  });
}
