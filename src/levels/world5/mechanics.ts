// World 5 mechanics: sound waves from steps and landings, sneaking (▼), the quiet and lake modes.
import { ROWS, RUN, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvInput, LvScene } from '../shared/types';
import type { LevelBuilder } from '../shared/builder';
import { clearShots, heroSpin } from '../shared/combat';
import type { GameMob } from '../../engine/game';

MODE_KEYS.push('waves', 'waveG', 'stepT', 'airVy', 'quietCaught', 'ears', 'roarG');
const SILENT: { [k: string]: number } = { D: 1, H: 1 };
const WAVE = { step: 330, land: 430, v: 620, every: 380 };

// floor strip a..e at the ground row: ch on top (D moss, H rug), plain slate below
export function quietFloor(b: LevelBuilder, a: number, e: number, ch: string, top = b.G) { for (let x = a; x <= e; x++) { b.set(x, top, ch); for (let y = top + 1; y < ROWS; y++) b.set(x, y, 'C'); } }
// a tall bookshelf behind the hero (decor)
EXT_ENTS.shelf = (sc, x, y, e) => { for (let r = 1; r <= (e.h || 3); r++) sc.add.image(x, y - r * TILE + TILE / 2, 'w5_shelf').setDisplaySize(TILE * 1.4, TILE).setDepth(1).setTint(0xc8d4dc); };
EXT_ENTS.mossvent = (sc, x, y) => { sc.add.image(x, y + 2, 'w5_vent').setOrigin(0.5, 1).setScale(0.62).setDepth(2); (sc.vents = sc.vents || []).push({ x, y, t: 0 }); };

// ---------- sound waves ----------
function waveAt(sc: LvScene, x: number, y: number, big: boolean) {
  (sc.waves = sc.waves || []).push({ x, y, r: 10, max: big ? WAVE.land : WAVE.step, heard: new Set() });
  SFX.tone(big ? 140 : 220, big ? 90 : 160, big ? 0.12 : 0.05, 'triangle', big ? 0.07 : 0.03);
  const k = sc.king; if (k && k.hearAt && sc.bossOn) k.hearAt(x);
}
function caughtByNoise(sc: LvScene, who: GameMob) {
  if (sc.quietCaught || sc.respawning) return; sc.quietCaught = true;
  SFX.play('ready'); sc.cameras.main.flash(200, 120, 230, 255); sc.cameras.main.shake(260, 0.008);
  heroSpin(sc);
  sc.time.delayedCall(450, () => { sc.quietCaught = false; if (sc.player.active) sc.fallOut(false); });
}
function hearWave(sc: LvScene, m: GameMob, w: { x: number; y: number; r: number; max: number; heard: Set<unknown>; }) {
  if (!m.alive || w.heard.has(m)) return; w.heard.add(m);
  if (m.type === 'shrieker') { m.shriekT = 1400; shriekFx(sc, m); caughtByNoise(sc, m); return; }
  if (m.type === 'listener') { if (m.warnT > 0) { m.warnT = 1600; caughtByNoise(sc, m); } else { m.warnT = 1500; SFX.tone(900, 1300, 0.12, 'square', 0.05); } }
}
function shriekFx(sc: LvScene, m: GameMob) {
  SFX.noise(0.35, 0.18, 1600);
  for (let i = 0; i < 3; i++) { const r = sc.add.rectangle(m.x, m.y - 110, 60, 30).setStrokeStyle(8, 0xe8e2d0).setDepth(14);
    sc.tweens.add({ targets: r, scaleX: 6, scaleY: 5, y: m.y - 200, alpha: 0, delay: i * 160, duration: 700, onComplete: () => r.destroy() }); }
}
function quietWaves(sc: LvScene, dt: number, onGround: boolean) {   // not updateWaves: levels/world10 has a function with that name
  const p = sc.player, g = sc.waveG; if (!g) return;
  const row = sc.L.grid[Math.floor((p.body.bottom + 4) / TILE)] || [], under = row[Math.floor(p.x / TILE)];
  const silent = SILENT[under] || p.low === 'crawl' || sc.respawning;
  sc.stepT = Math.max(0, (sc.stepT || 0) - dt);
  if (onGround && !silent && Math.abs(p.body.velocity.x) > 40 && sc.stepT <= 0) { sc.stepT = WAVE.every; waveAt(sc, p.x, p.body.bottom, false); }
  if (onGround && (sc.airVy || 0) > 560 && !silent) waveAt(sc, p.x, p.body.bottom, true);
  sc.airVy = onGround ? 0 : Math.max(sc.airVy || 0, p.body.velocity.y);
  g.clear();
  for (const w of sc.waves || []) {
    w.r += WAVE.v * dt / 1000; const k = 1 - w.r / w.max, h = w.r * 0.55;
    g.lineStyle(10, 0x0c1418, 0.6 * k); g.beginPath(); g.moveTo(w.x - w.r, w.y); g.lineTo(w.x - w.r, w.y - h); g.lineTo(w.x - w.r * 0.5, w.y - h * 1.25); g.lineTo(w.x + w.r * 0.5, w.y - h * 1.25); g.lineTo(w.x + w.r, w.y - h); g.lineTo(w.x + w.r, w.y); g.strokePath();
    g.lineStyle(5, 0x3ff0ff, k); g.strokePath();
    for (const m of sc.mobs.getChildren()) if (m.alive && !m.isBoss && Math.hypot(m.x - w.x, (m.y - 40) - w.y) < w.r + 30) hearWave(sc, m, w);
  }
  sc.waves = (sc.waves || []).filter((w) => w.r < w.max);
}
// holding ▼ on the ground sneaks: crawling, slow and silent (no slide in this world, a slide would be loud)
function sneakMove(sc: LvScene, c: LvInput, onGround: boolean) {
  const p = sc.player; if (p.low === 'slide') return false;
  if (c.down && onGround) {
    if (!p.low) { sc.setLowBody(true); p.low = 'crawl'; }
    const vx = (c.right ? 1 : 0) - (c.left ? 1 : 0); p.setVelocityX(vx * RUN * 0.42); if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    return true;
  }
  if (p.low === 'crawl' && sc.headroomFree()) sc.setLowBody(false);
  return false;
}
MODES.quiet = {
  create(sc) { sc.waves = []; sc.waveG = sc.add.graphics().setDepth(13); sc.stepT = 0; sc.airVy = 0; sc.quietCaught = false; },
  move(sc, c, dt, time, onGround) { return sneakMove(sc, c, onGround); },
  update(sc, dt, time) { const p = sc.player; quietWaves(sc, dt, p.body.blocked.down || p.body.touching.down); for (const m of sc.ears || []) if (!m.active || !m.alive) m.ear.setVisible(false); },
  respawn(sc) { sc.waves = []; sc.quietCaught = false; clearShots(sc); for (const m of sc.mobs.getChildren()) { m.warnT = 0; m.shriekT = 0; } },
};
// the lake is the swim mode without its word banners
const muted = (sc: LvScene, fn: () => void) => { const b = sc.banner; sc.banner = () => {}; try { return fn(); } finally { sc.banner = b; } };
MODES.lake = {
  create(sc) { muted(sc, () => MODES.swim.create!(sc)); },
  move(sc, c, dt, time, onGround) { return MODES.swim.move!(sc, c, dt, time, onGround); },
  update(sc, dt, time) { muted(sc, () => MODES.swim.update!(sc, dt, time)); },
  respawn(sc) { MODES.swim.respawn!(sc); },
};

declare module '../../engine/game' {
  interface Game {
    waveG: Phaser.GameObjects.Graphics;
    waves: { x: number; y: number; r: number; max: number; heard: Set<unknown>; }[];
    airVy: number;
    quietCaught: boolean;
    stepT: number;
  }
}
