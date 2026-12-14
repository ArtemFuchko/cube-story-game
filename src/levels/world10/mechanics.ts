// World 10 mechanics: geysers and ground waves, riding the diplodocus, the T-Rex chase, carrying the egg to the nest.
import { CS, JUMP, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { clearShots, stompCheck, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';

MODE_KEYS.push('geys', 'dip', 'dipNeck', 'dipX', 'neckV', 'neckKeys', 'rexImg', 'stompT', 'dnWaves', 'egg', 'nestX', 'nestImg', 'eggCd', 'eggHearts', 'kgFx');
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
const dnOff = (d: number) => d * 0.5 * CS;
export const GROUND_Y = 9 * TILE;

// ---------- geysers (levels 46, 50) ----------
// the cycle: calm, boiling (warning), blast. The blast column lifts the hero to its top (h rows), so he can reach a higher tier.
const GEY_P = 3400, GEY_FULL = dnOff(6.4 * 192), GEY_FH = 850;
EXT_ENTS.gey = (sc, x, y, e) => {
  sc.add.image(x, y + TILE / 2, 'w10_vent').setDisplaySize(TILE, TILE).setDepth(2);
  const im = sc.add.sprite(x, y, 'w10_gey', 0).setOrigin(0.5, 1640 / 1700).setScale(CS).setDepth(6);
  (sc.geys = sc.geys || []).push({ x, y, h: (e.h || 6) * TILE, off: (e.ph || 0) * GEY_P, im, top: y, on: false });
};
function updateGeysers(sc: LvScene, time: number) {
  const p = sc.player;
  for (const g of sc.geys || []) {
    const ph = ((time + g.off) % GEY_P) / GEY_P, warn = ph >= 0.45 && ph < 0.65;
    g.on = ph >= 0.65;
    if (!g.on) {
      g.im.setFrame((warn ? 2 : 0) + (Math.floor(time / (warn ? 70 : 300)) % 2)).setPosition(g.x, g.y).setCrop();
      if (warn && time - (g.snd || 0) > 260) { g.snd = time; if (Math.abs(p.x - g.x) < 500) SFX.noise(0.06, 0.02, 1600); }
      continue;
    }
    const k = Math.min(1, (ph - 0.65) / 0.06) * (ph > 0.93 ? (1 - ph) / 0.07 : 1), hh = g.h * k, drop = GEY_FULL - hh;
    g.top = g.y - hh;
    g.im.setFrame(4 + (Math.floor(time / 90) % 2)).setPosition(g.x, g.y + drop).setCrop(0, 0, 450, GEY_FH - drop / CS);
    if (!g.burst) { g.burst = true; SFX.noise(0.3, 0.08, 500); }
    // the hero inside the column is pushed up to its top
    if (Math.abs(p.x - g.x) < 42 && p.body.bottom > g.top - 4 && p.body.bottom < g.y + 6 && !sc.respawning) {
      p.setVelocityY(Math.max(-760, Math.min(p.body.velocity.y, (g.top - p.body.bottom) * 9)));
      g.lift = true;
    } else g.lift = false;
  }
  for (const g of sc.geys || []) if (!g.on) g.burst = false;
}
const inGeyser = (sc: LvScene) => (sc.geys || []).some(g => g.on && g.lift);
// the ground wave of a stomp: rolls along the floor, hurts the hero if he stands on the ground row; stops at a pit
export function addWave(sc: LvScene, x: number, dir: number, v = 400) {
  const im = sc.add.sprite(x, GROUND_Y + 2, 'w10_wave', 0).setOrigin(0.5, 280 / 300).setScale(CS * 1.3).setFlipX(dir < 0).setDepth(12);
  (sc.dnWaves = sc.dnWaves || []).push({ im, dir, v, life: 4000 });
}
function updateWaves(sc: LvScene, dt: number, time: number) {
  const p = sc.player, onGround = p.body.blocked.down || p.body.touching.down;
  for (const w of sc.dnWaves || []) {
    w.life -= dt; w.im.x += w.dir * w.v * dt / 1000; w.im.setFrame(Math.floor(time / 100) % 2);
    const c = Math.floor(w.im.x / TILE), row = sc.L.grid[9];
    if (!row || !isSolid(row[c])) w.life = 0;
    if (Math.abs(p.x - w.im.x) < 40 && onGround && p.body.bottom > GROUND_Y - 8 && !inGeyser(sc)) sc.hurt(w.dir);
    if (w.life <= 0) { sc.puff(w.im.x, GROUND_Y); w.im.destroy(); }
  }
  sc.dnWaves = (sc.dnWaves || []).filter((w) => w.life > 0);
}
export function clearWaves(sc: LvScene) { (sc.dnWaves || []).forEach((w) => w.im.destroy()); sc.dnWaves = []; }
MODES.geyser = {
  move(sc, c) {
    // jump off the top of a column like off the ground
    if (c.jump && !sc.jumpHeld && inGeyser(sc)) { sc.player.setVelocityY(-JUMP); sc.jumpHeld = true; SFX.play('jump'); }
    return false;
  },
  update(sc, dt, time) { updateGeysers(sc, time); updateWaves(sc, dt, time); if (!sc.bossOn) updateShots(sc, dt); },
  respawn(sc) { clearShots(sc); clearWaves(sc); },
};

// ---------- 47: riding the diplodocus (new mechanic) ----------
// it walks right by itself; the hero stands on its head. Jump (hold) raises the neck, down (hold) lowers it.
// Rock arches hang from the top: hit one with the head and you lose a heart. Gems hang high and low.
const DIP_S = 1.4, DIP_V = 150, NECK_N = 6;
const NECK_TIP = Array.from({ length: NECK_N + 1 }, (_, i) => {
  const neck = i / NECK_N, a0 = -0.25 + neck * 1.55; let px = 150, py = -330;
  for (let k = 1; k <= 7; k++) { const a = a0 * (1 - (k / 7) * 0.55); px += Math.cos(a) * 78; py -= Math.sin(a) * 78; }
  return [dnOff((px + 46) * DIP_S), dnOff((py - 46) * DIP_S)];
});
const neckTipAt = (v: number) => { const f = Math.min(NECK_N, Math.round(v * NECK_N)); return NECK_TIP[f]; };
MODES.neck = {
  ahead: true,
  create(sc) {
    const p = sc.player; sc.neckV = 0.25; sc.dipX = p.x - NECK_TIP[2][0];
    sc.dip = sc.add.sprite(sc.dipX, GROUND_Y, 'w10_diplo', 0).setOrigin(1290 / 1720, 720 / 760).setScale(CS).setDepth(7);
    sc.dipNeck = sc.add.sprite(sc.dipX, GROUND_Y, 'w10_neck', 2).setOrigin(40 / 1300, 1300 / 1340).setScale(CS).setDepth(7);
    if (sc.input.keyboard) sc.neckKeys = sc.input.keyboard.addKeys('DOWN,S') as LvScene['neckKeys'];
    p.body.moves = false; MODES.neck.pin!(sc);
  },
  pin(sc: LvScene) {
    const p = sc.player, [tx, ty] = neckTipAt(sc.neckV);
    sc.dip.setPosition(sc.dipX, GROUND_Y).setFrame(Math.floor(sc.dipX / 30) % 4);
    sc.dipNeck.setPosition(sc.dipX, GROUND_Y).setFrame(Math.round(sc.neckV * NECK_N));
    p.setPosition(sc.dipX + tx, GROUND_Y + ty); p.setVelocity(0, 0); p.facing = 1; p.setFlipX(false);
  },
  move(sc, c, dt) {
    const K = sc.neckKeys, down = c.down || (K && (K.DOWN.isDown || K.S.isDown)), d = (c.jump ? 1 : 0) - (down ? 1 : 0);
    sc.neckV = Phaser.Math.Clamp(sc.neckV + d * dt / 900, 0, 1);
    return true;
  },
  anim(sc, want) { if (/_(run|up|down|crawl|slide)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt) {
    const p = sc.player; if (!sc.won) sc.dipX += DIP_V * dt / 1000;
    MODES.neck.pin!(sc); updateShots(sc, dt);
    // the head and the body of the hero against the rock arches
    if (p.inv <= 0 && !sc.respawning) {
      const g = sc.L.grid, c0 = Math.floor((p.x - 16) / TILE), c1 = Math.floor((p.x + 16) / TILE), r0 = Math.floor((p.y - 100) / TILE), r1 = Math.floor((p.y - 10) / TILE);
      let hit = false; for (let r = Math.max(0, r0); r <= r1 && !hit; r++) for (let cc = c0; cc <= c1; cc++) if (g[r] && isSolid(g[r][cc])) { hit = true; break; }
      if (hit) { sc.hurt(-1); sc.puff(p.x, p.y - 90); }
    }
  },
  respawn(sc) { clearShots(sc); sc.neckV = 0.25; sc.dipX = sc.spawn.x - NECK_TIP[2][0]; sc.player.body.moves = false; MODES.neck.pin!(sc); },
};

// ---------- 48: T-Rex chase (new mechanic) ----------
// the camera scrolls by itself, the T-Rex walks behind; every step shakes the ground and sends a wave along the floor.
// Jump over the wave or stand on a ledge when it passes.
const STOMP_MS = 1400;
MODES.stomp = {
  create(sc) {
    sc.cameras.main.stopFollow(); sc.chaseX = 0; sc.chaseV = sc.LV.chaseSpeed || 150; sc.chaseWait = 1600; sc.stompT = STOMP_MS;
    sc.rexImg = sc.add.sprite(-60, GROUND_Y, 'w10_rex', 5).setOrigin(880 / 1600, 970 / 1000).setScale(CS).setDepth(12);
    SFX.tone(160, 80, 0.7, 'sawtooth', 0.06); sc.cameras.main.shake(400, 0.008);
  },
  update(sc, dt, time) {
    const cam = sc.cameras.main, p = sc.player, w = sc.scale.width, maxX = sc.L.W * TILE - w;
    if (!sc.won) { if (sc.chaseWait > 0) sc.chaseWait -= dt; else sc.chaseX = Math.min(maxX, sc.chaseX + sc.chaseV * dt / 1000); }
    cam.scrollX = sc.chaseX;
    const rx = sc.chaseX + 10; sc.rexImg.x = rx;
    if (sc.chaseWait > 0) sc.rexImg.setFrame(5);
    else if (!sc.won) {
      sc.stompT -= dt;
      if (sc.stompT <= 0) { sc.stompT = STOMP_MS; sc.cameras.main.shake(140, 0.007); SFX.noise(0.2, 0.12, 300); addWave(sc, rx + dnOff(200), 1, 420); sc.rexImg.setFrame(4); sc.puff(rx + dnOff(200), GROUND_Y); }
      else if (sc.stompT < STOMP_MS - 220) sc.rexImg.setFrame(Math.floor(time / 160) % 4);
    }
    updateWaves(sc, dt, time); updateShots(sc, dt);
    if (sc.won) return;
    if (p.x < sc.chaseX + 160 && !sc.respawning) { sc.hurt(1); sc.rexImg.setFrame(5); p.x = sc.chaseX + 220; p.setVelocityX(320); }
    if (p.x > sc.chaseX + w - 50) p.x = sc.chaseX + w - 50;
    stompCheck(sc, dt);
  },
  respawn(sc) { clearShots(sc); clearWaves(sc); sc.chaseX = Math.max(0, sc.spawn.x - 300); sc.chaseWait = 1200; sc.stompT = STOMP_MS; },
};

// ---------- 49: carry the egg home (new mechanic) ----------
// touch the egg to pick it up; while you carry it there is no sword: press attack to put it down and fight.
// A hit knocks the egg out of your hands; a raptor grabs an egg lying on the ground and runs; hit it and it drops the egg.
// Bring the egg to the nest at the end.
EXT_ENTS.egg = (sc, x, y) => {
  const im = sc.add.sprite(x, y, 'w10_egg', 0).setOrigin(0.5, 200 / 220).setScale(CS * 0.85).setDepth(11);
  sc.egg = { im, x, y, state: 'ground', holder: null };
};
export function eggDrop(sc: LvScene, x: number, y: number, dir: number) {
  const e = sc.egg; if (!e) return; if (e.holder) e.holder.hasEgg = false; e.holder = null;
  const nx = x + dir * 50, gy = sc.groundBelow(nx, y - 60);
  if (gy === y - 60 || gy >= WORLD_H) { eggBack(sc); return; }   // no ground under it: back to the hands
  e.state = 'ground'; e.x = nx; e.y = gy; sc.eggCd = 600;
  sc.tweens.add({ targets: e.im, x: nx, y: gy, duration: 260, ease: 'Quad.in' });
}
export function eggBack(sc: LvScene) { const e = sc.egg; if (!e) return; if (e.holder) e.holder.hasEgg = false; e.holder = null; e.state = 'hand'; sc.sparkle(sc.player.x, sc.player.y - 110); }
MODES.egg = {
  create(sc) { sc.nestX = sc.endX; sc.endX = 1e9; sc.eggCd = 0; sc.eggHearts = sc.hearts; },
  // with the egg in the hands attack puts it down instead of a swing (the held flag stops the game's swing this frame)
  move(sc, c) {
    const e = sc.egg; if (!e || e.state !== 'hand' || !c.attack || sc.attackHeld) return false;
    const p = sc.player; sc.attackHeld = true; eggDrop(sc, p.x, p.y, p.facing || 1); SFX.tone(500, 400, 0.08, 'sine', 0.05); return false;
  },
  update(sc, dt, time) {
    const p = sc.player, e = sc.egg; updateShots(sc, dt); if (!e) return;
    sc.eggCd = Math.max(0, sc.eggCd - dt);
    if (sc.hearts < sc.eggHearts && e.state === 'hand') eggDrop(sc, p.x, p.y, -(p.facing || 1));
    sc.eggHearts = sc.hearts;
    if (e.state === 'ground' && sc.eggCd <= 0 && Math.abs(p.x - e.x) < 44 && Math.abs(p.body.bottom - e.y) < 70) { e.state = 'hand'; SFX.play('check'); }
    if (e.state === 'hand') { sc.tweens.killTweensOf(e.im); e.x = p.x; e.y = p.y - 104; e.im.setPosition(e.x, e.y + Math.sin(time / 150) * 2).setVisible(p.visible); }
    else if (e.state === 'raptor' && e.holder) { const m = e.holder; if (!m.active || !m.alive) { eggDrop(sc, m.x || e.x, e.y, 0); return; } e.x = m.x; e.y = m.y; e.im.setPosition(e.x, e.y).setVisible(false); }   // the raptor sprite draws the egg in its jaws
    if (e.state === 'ground') e.im.setVisible(true).setFrame(Math.floor(time / 400) % 2);
    // home: the egg goes into the nest, hearts rise, the level is won
    if (e.state === 'hand' && Math.abs(p.x - sc.nestX) < 70 && !sc.won) {
      e.state = 'nest'; e.im.setVisible(false); if (sc.nestImg) sc.nestImg.setFrame(1);
      for (let i = 0; i < 5; i++) { const h = sc.add.image(sc.nestX + (i - 2) * 26, sc.nestImg.y - 40, 'w10_heart').setScale(CS * 0.7).setDepth(12); sc.tweens.add({ targets: h, y: h.y - 90 - i * 10, alpha: 0, delay: i * 90, duration: 900, onComplete: () => h.destroy() }); }
      sc.endX = p.x;
    }
  },
  respawn(sc) { clearShots(sc); const e = sc.egg; if (e && e.state !== 'nest') eggBack(sc); sc.eggHearts = sc.hearts; },
};
export const makeNest = (sc: LvScene, x: number, y: number) => { const n = sc.add.sprite(x, y, 'w10_nest', 0).setOrigin(0.5, 280 / 300).setScale(CS).setDepth(3); sc.nestImg = n; return n; };

declare module '../../engine/game' {
  interface Game {
    dip: Phaser.GameObjects.Sprite;
    dipNeck: Phaser.GameObjects.Sprite;
    dnWaves: { im: Phaser.GameObjects.Sprite; dir: number; v: number; life: number; }[];
    egg: { im: Phaser.GameObjects.Sprite; x: number; y: number; state: string; holder: GameMob | null };
    geys: { x: number; y: number; h: number; off: number; im: Phaser.GameObjects.Sprite; top: number; on: boolean; snd?: number; burst?: boolean; lift?: boolean }[];
    neckKeys: { DOWN: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key };
    nestImg: Phaser.GameObjects.Sprite;
    rexImg: Phaser.GameObjects.Sprite;
    dipX: number;
    eggCd: number;
    eggHearts: number;
    neckV: number;
    nestX: number;
    stompT: number;
  }
}
