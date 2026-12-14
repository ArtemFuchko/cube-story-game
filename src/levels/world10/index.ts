// World 10 «Динозаври» (levels 46-50). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, makeTreasure) and adds: geysers that throw the hero up to a higher tier, riding a diplodocus
// (the hero raises and lowers its neck), a T-Rex chase where every step sends a wave along the ground,
// carrying an egg to its nest (no sword while carrying), and the boss T-Rex King who is beaten with geysers.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/dinolevel.js → assets/w10_*).
import { CS, JUMP, MOBS, ROWS, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, stompCheck, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/mechanics';

WORLDS.push({ name: tr('Динозаври') });
const W10 = ['w10_sky', 'w10_mid', 'w10_lair', 'w10_sandtop', 'w10_sand', 'w10_fossil', 'w10_springtop', 'w10_spring', 'w10_vent', 'w10_ledge', 'w10_bone',
  'w10_gey', 'w10_diplo', 'w10_neck', 'w10_compy', 'w10_raptor', 'w10_ptero', 'w10_egg', 'w10_nest', 'w10_heart', 'w10_rex', 'w10_king', 'w10_wave', 'w10_rock'];
MODE_KEYS.push('geys', 'dip', 'dipNeck', 'dipX', 'neckV', 'neckKeys', 'rexImg', 'stompT', 'dnWaves', 'egg', 'nestX', 'nestImg', 'eggCd', 'eggHearts', 'kgFx');
const DINO = { '#': ['w10_sandtop', 'w10_sand'], '=': 'w10_ledge', S: 'w10_spring', D: 'w10_springtop', H: 'w10_bone', C: 'w10_fossil' };
const DINO_LOOK = { tint: [0xffffff, 0xffffff], haze: [0xe8a070, 0.06], lip: [0xffe6a8, 0.9] };
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
const dnOff = (d: number) => d * 0.5 * CS;
const GROUND_Y = 9 * TILE;

// ---------- mobs ----------
// compy: a small hopper; idles near home, hops at the hero when he comes close and snaps
MOBS.compy = { tex: 'w10_compy', body: [118, 150, 64, 70], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.hopT = Math.random() * 600; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 320 && Math.abs(p.y - m.y) < 160, ground = m.body.blocked.down;
    if (near) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.hopT -= dt;
    if (ground) { m.setVelocityX(0); if (m.hopT <= 0) { m.hopT = near ? 380 : 900; m.setVelocity(m.dir * (near ? 190 : 90), near ? -330 : -220); } }
    m.setFlipX(m.dir < 0);
    m.setFrame(near && Math.abs(dx) < 90 ? 3 : ground ? 0 : 1 + (Math.floor(sc.time.now / 120) % 2));
  } };
// raptor: walks near home; runs at the hero and leaps when close. On level 49 it goes for an egg lying on the ground,
// grabs it and runs away; a hit makes it drop the egg
MOBS.raptor = { tex: 'w10_raptor', body: [270, 240, 100, 110], hp: 2, speed: 0, rate: 12,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.leapCd = 600; },
  onHit(sc: LvScene, m: GameMob) { if (m.hasEgg) eggDrop(sc, m.x, m.y, 0); },
  upd(sc, m, dt) {
    const p = sc.player, e = sc.egg, ground = m.body.blocked.down; m.leapCd -= dt;
    if (m.y > WORLD_H + 40) { if (m.hasEgg) eggBack(sc); m.alive = false; m.destroy(); return; }
    let target: number | null = null, speed = 70;
    if (m.hasEgg) { m.dir = Math.sign(m.x - p.x) || 1; speed = 200; }
    else if (e && e.state === 'ground' && Math.abs(e.x - m.x) < 420 && Math.abs(e.y - m.y) < 120) { target = e.x; speed = 210; if (Math.abs(e.x - m.x) < 30) { e.state = 'raptor'; e.holder = m; m.hasEgg = true; SFX.tone(700, 300, 0.15, 'square', 0.05); } }
    else if (Math.abs(p.x - m.x) < 380 && Math.abs(p.y - m.y) < 150) { target = p.x; speed = 210; }
    if (target != null) m.dir = Math.sign(target - m.x) || m.dir;
    else if (!m.hasEgg) { if (m.x < m.homeX - 160) m.dir = 1; else if (m.x > m.homeX + 160) m.dir = -1; }
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (ground) {
      m.setVelocityX(m.dir * speed);
      if (!m.hasEgg && target === p.x && Math.abs(p.x - m.x) < 200 && m.leapCd <= 0) { m.leapCd = 1600; m.setVelocity(m.dir * 320, -500); SFX.tone(500, 900, 0.1, 'square', 0.04); }
    }
    m.setFlipX(m.dir < 0);
    m.setFrame(m.hasEgg ? 5 + (Math.floor(sc.time.now / 90) % 2) : !ground ? 4 : Math.abs(m.body.velocity.x) > 5 ? Math.floor(sc.time.now / (speed > 100 ? 70 : 130)) % 4 : 0);
  } };
// pterodactyl: glides around its home; when the hero is near it dives at the spot where he was, then climbs back
MOBS.ptero = { tex: 'w10_ptero', body: [240, 170, 90, 50], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'glide'; m.t = 1200; m.homeY = m.y; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'glide') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 160 - m.x) * 1.4, (m.homeY + Math.sin(t * 2.1 + m.ph) * 20 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 160) % 3);
      if (m.t <= 0 && Math.abs(p.x - m.x) < 320) { m.st = 'dive'; m.t = 1140; const tx = p.x, ty = p.y - 50, d = Math.hypot(tx - m.x, ty - m.y) || 1; m.setVelocity((tx - m.x) / d * 340, (ty - m.y) / d * 340); m.setFlipX(tx < m.x); SFX.tone(1300, 700, 0.15, 'sine', 0.04); }
    } else { m.setFrame(3); if (m.t <= 0) { m.st = 'glide'; m.t = 3200; } }
  } };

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
function addWave(sc: LvScene, x: number, dir: number, v = 400) {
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
function clearWaves(sc: LvScene) { (sc.dnWaves || []).forEach((w) => w.im.destroy()); sc.dnWaves = []; }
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
function eggDrop(sc: LvScene, x: number, y: number, dir: number) {
  const e = sc.egg; if (!e) return; if (e.holder) e.holder.hasEgg = false; e.holder = null;
  const nx = x + dir * 50, gy = sc.groundBelow(nx, y - 60);
  if (gy === y - 60 || gy >= WORLD_H) { eggBack(sc); return; }   // no ground under it: back to the hands
  e.state = 'ground'; e.x = nx; e.y = gy; sc.eggCd = 600;
  sc.tweens.add({ targets: e.im, x: nx, y: gy, duration: 260, ease: 'Quad.in' });
}
function eggBack(sc: LvScene) { const e = sc.egg; if (!e) return; if (e.holder) e.holder.hasEgg = false; e.holder = null; e.state = 'hand'; sc.sparkle(sc.player.x, sc.player.y - 110); }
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
const makeNest = (sc: LvScene, x: number, y: number) => { const n = sc.add.sprite(x, y, 'w10_nest', 0).setOrigin(0.5, 280 / 300).setScale(CS).setDepth(3); sc.nestImg = n; return n; };

// ---------- 46: Долина гейзерів (two tiers; geysers throw the hero to the top one) ----------
function buildLevel46() {
  const b = mk(200), G = b.G;
  const tier = (a: number, e: number) => { b.plat(a, e, 3, '#'); b.plat(a, e, 4, '#'); };
  const spring = (a: number, e: number) => { b.ground(a, e, 'D', G); for (let x = a; x <= e; x++) for (let y = G + 1; y < ROWS; y++) b.set(x, y, 'S'); };
  b.ground(0, 14); b.ent('start', 3); b.gems(5, 8, 7); b.ent('compy', 12);
  spring(15, 22); b.ent('gey', 18, G, { h: 4.5 }); b.gems(18, 18, 3); b.plat(21, 24, 5, '='); b.gems(21, 24, 4);
  b.ground(23, 40); b.ent('check', 26); b.ent('raptor', 33); b.plat(36, 38, 5, '='); b.ent('chest', 37, 5);
  spring(41, 48); b.ent('gey', 44, G, { h: 6.5 }); tier(46, 60); b.gems(48, 58, 2); b.ent('compy', 52, 3); b.ent('ptero', 56, 1);
  b.ground(49, 70); b.ent('compy', 55); b.ent('compy', 58); b.ent('check', 64); b.ent('chest', 59, 3);
  spring(71, 76); b.ent('gey', 73, G, { h: 6.5, ph: 0.4 }); b.ground(77, 96); tier(75, 86); b.gems(76, 85, 2); b.plat(88, 90, 5, 'H'); b.ent('raptor', 82, 3);
  b.ent('ptero', 92, 3); b.ent('check', 94); b.ent('raptor', 90);
  spring(97, 104); b.ent('gey', 99, G, { h: 4.5 }); b.ent('gey', 103, G, { h: 6.5, ph: 0.5 }); b.gems(99, 99, 4);
  b.ground(105, 140); tier(106, 120); b.ent('chest', 118, 3); b.gems(107, 116, 2); b.ent('compy', 110); b.ent('compy', 113); b.ent('raptor', 125); b.ent('check', 128);
  b.plat(132, 134, 5, '='); b.gems(132, 134, 4); b.ent('ptero', 137, 3);
  spring(141, 150); b.ent('gey', 144, G, { h: 6.5 }); b.ent('gey', 148, G, { h: 4.5, ph: 0.5 }); b.plat(152, 156, 3, 'H'); b.gems(152, 156, 2);
  b.ground(151, 199); b.ent('raptor', 160); b.ent('check', 165); b.ent('compy', 170); b.ent('compy', 173); b.gems(178, 182, 7); b.ent('end', 192);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Долина гейзерів') };
}

// ---------- 47: Шия диплодока (ride the diplodocus, raise and lower its neck) ----------
// rows: arches hang from row 0; ceil(a, e, 3) = keep the neck low, ceil(a, e, 1) = keep it in the middle
function buildLevel47() {
  const b = mk(240);
  b.ground(0, 239); b.ent('start', 6);
  const arch = (a: number, e: number, to: number) => b.ceil(a, e, to, 'C');
  b.gems(14, 18, 5); b.gems(24, 28, 2); arch(34, 37, 3); b.gems(34, 37, 5);
  b.gems(44, 48, 1); b.ent('ptero', 54, 3); arch(60, 63, 1); b.gems(60, 63, 4); b.ent('check', 66);
  b.gems(70, 73, 2); arch(78, 80, 3); arch(86, 88, 3); b.gems(81, 85, 1); b.ent('ptero', 94, 2);
  b.gems(98, 102, 5); arch(106, 110, 2); b.ent('check', 112); b.gems(116, 120, 1); b.ent('ptero', 124, 4);
  arch(130, 132, 3); arch(136, 138, 1); arch(142, 144, 3); b.gems(130, 144, 6); b.ent('check', 150);
  b.gems(154, 158, 2); b.ent('ptero', 162, 2); b.ent('ptero', 168, 4); arch(174, 178, 3); b.gems(174, 178, 5);
  b.gems(184, 188, 1); arch(192, 195, 1); b.ent('check', 198); arch(204, 206, 3); arch(210, 212, 2); b.gems(214, 220, 2);
  b.ent('end', 232);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Шия диплодока') };
}

// ---------- 48: Тупіт Ті-Рекса (the T-Rex chases; jump over the waves from its steps) ----------
function buildLevel48() {
  const b = mk(230);
  b.ground(0, 30); b.ent('start', 6); b.gems(10, 13, 7); b.plat(18, 20, 6, '='); b.gems(18, 20, 5); b.ent('compy', 26);
  b.ground(33, 60); b.plat(38, 41, 6, '='); b.ent('compy', 44); b.ent('compy', 46); b.gems(50, 53, 7); b.ent('check', 56);
  b.ground(64, 92); b.plat(68, 70, 6, 'H'); b.plat(74, 76, 4, 'H'); b.gems(74, 76, 3); b.ent('ptero', 82, 4); b.ent('raptor', 88);
  b.ground(95, 98); b.ground(102, 128); b.ent('check', 104); b.plat(110, 113, 6, '='); b.ent('chest', 111, 6); b.ent('compy', 118); b.gems(122, 125, 7);
  b.ground(132, 160); b.plat(136, 138, 6, 'H'); b.plat(144, 147, 5, '='); b.gems(144, 147, 4); b.ent('ptero', 150, 3); b.ent('check', 154);
  b.ground(164, 229); b.ent('raptor', 170); b.plat(176, 178, 6, '='); b.ent('compy', 184); b.ent('compy', 186); b.gems(190, 196, 7); b.ent('check', 200); b.ent('end', 222);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тупіт Ті-Рекса') };
}

// ---------- 49: Яйце додому (carry the egg to the nest) ----------
function buildLevel49() {
  const b = mk(200);
  b.ground(0, 199); b.ent('start', 3); b.ent('egg', 6);
  b.gems(10, 13, 7); b.ent('compy', 18); b.plat(22, 25, 6, '='); b.gems(22, 25, 5); b.ent('raptor', 32); b.ent('check', 38);
  b.ground(42, 44, '.'); b.plat(46, 49, 6, 'H'); b.ent('ptero', 52, 3); b.ent('compy', 56); b.ent('compy', 59); b.ent('raptor', 66); b.ent('check', 72);
  b.plat(76, 80, 6, '='); b.ent('chest', 78, 6); b.ent('raptor', 86); b.gems(90, 94, 7); b.ent('ptero', 96, 3); b.ent('check', 104);
  b.ground(108, 110, '.'); b.ent('compy', 114); b.ent('raptor', 120); b.ent('raptor', 128); b.plat(124, 126, 6, '='); b.ent('check', 136);
  b.ent('ptero', 142, 3); b.ent('compy', 148); b.ent('compy', 150); b.ent('raptor', 158); b.ent('check', 166); b.gems(170, 175, 7); b.ent('raptor', 178);
  b.ent('end', 190);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Яйце додому') };
}

// ---------- 50: Логово Ті-Рекса (boss T-Rex King) ----------
// He walks at the hero and stomps (waves both ways), roars and drops rocks (shadows show where).
// Swords bounce off him, until a geyser blasts under his feet: then he is dizzy for a while and takes hits.
function buildLevel50() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('compy', 16); b.ent('compy', 18); b.ent('check', 24); b.plat(28, 31, 6, '='); b.ent('chest', 29, 6); b.ent('raptor', 38);
  b.ent('ptero', 46, 3); b.ent('check', 54); b.ent('raptor', 62); b.gems(66, 70, 7); b.ent('raptor', 76); b.ent('check', 88);
  for (const x of [108, 118, 128]) b.ent('gey', x, G, { h: 3, ph: (x - 108) / 30 });
  b.ent('trex', 126);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Логово Ті-Рекса'), arena: { x0: 100, x1: 136, trigger: 102 } };
}
const KG_F = { walk0: 0, walk1: 1, stomp: 2, roar: 3, dizzy: 4 };
EXT_ENTS.trex = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w10_king', 0).setScale(CS).setDepth(8);
  k.setOrigin(880 / 1600, 970 / 1000); k.body.setSize(200, 270).setOffset(340, 215); k.anims.stop(); k.setFlipX(true);
  bossBase(sc, k, { kind: 'trex', name: tr('КОРОЛЬ ТІ-РЕКС'), intro: tr('Король Ті-Рекс!'), hp: 14, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => trexUpdate(sc, k, dt, time);
  k.bossKill = () => { trexClear(sc); bossDown(sc, k, tr('Короля переможено!')); };
  k.bossReset = () => { trexClear(sc); clearShots(sc); clearWaves(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.harmless = false; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); };
};
function trexClear(sc: LvScene) { for (const o of sc.kgFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.kgFx = []; }
function trexUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 80, x1 = A.x1 * TILE - 80;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; k.dizzyCd = Math.max(0, (k.dizzyCd || 0) - dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1600; k.cyc = 0; k.setFrame(KG_F.roar); }
  // a geyser under his feet: dizzy, loses two hearts and can be hit for a while
  if (k.state !== 'dizzy' && k.dizzyCd <= 0) for (const g of sc.geys || []) if (g.on && Math.abs(g.x - k.x) < 70) {
    k.state = 'dizzy'; k.t = k.ph2 ? 2400 : 3000; k.harmless = true; k.setVelocity(0, -380); k.hp -= 2; sc.bossBar(); SFX.play('hit'); sc.cameras.main.shake(200, 0.008);
    if (k.hp <= 0) { sc.killBoss(k); return; } break;
  }
  if (k.state === 'dizzy') {
    k.setVelocityX(0); k.setFrame(KG_F.dizzy);
    if (k.t <= 0) { k.state = 'walk'; k.t = 1200; k.harmless = false; k.dizzyCd = 1800; }
    return;
  }
  k.graceUntil = time + 60;
  const face = Math.sign(p.x - k.x) || 1;
  if (k.state === 'walk') {
    k.setFlipX(face < 0); const v = k.ph2 ? 95 : 70;
    k.setVelocityX(k.x < x0 && face < 0 || k.x > x1 && face > 0 ? 0 : face * v);
    k.setFrame(Math.floor(time / 260) % 2);
    if (k.t <= 0) { const a = k.cyc++ % 3; if (a < 2) { k.state = 'stomp'; k.t = 700; } else { k.state = 'roar'; k.t = 1400; trexRocks(sc, k); } k.setVelocityX(0); }
  } else if (k.state === 'stomp') {
    k.setVelocityX(0); k.setFrame(KG_F.stomp);
    if (k.t <= 0) { sc.cameras.main.shake(180, 0.009); SFX.noise(0.25, 0.14, 300); sc.puff(k.x, GROUND_Y); addWave(sc, k.x - 40, -1, 380); addWave(sc, k.x + 40, 1, 380); k.state = 'walk'; k.t = k.ph2 ? 1600 : 2200; }
  } else if (k.state === 'roar') {
    k.setVelocityX(0); k.setFrame(KG_F.roar);
    if (k.t <= 0) { k.state = 'walk'; k.t = 1800; }
  }
}
// rocks fall from the cave roof; a dark shadow on the floor grows first where each one lands
function trexRocks(sc: LvScene, k: GameMob) {
  SFX.tone(200, 90, 0.6, 'sawtooth', 0.06); sc.cameras.main.shake(400, 0.006);
  const A = sc.L.arena!, n = k.ph2 ? 6 : 4, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, A.x1 * TILE - 60));
  xs.forEach((x, i) => {
    const sh = sc.add.rectangle(x, GROUND_Y - 6, 40, 12, 0x3a1a10, 0.5).setDepth(7); (sc.kgFx = sc.kgFx || []).push(sh);
    sc.tweens.add({ targets: sh, scaleX: 2.4, alpha: 0.9, duration: 1000, delay: i * 200 });
    sc.time.delayedCall(1000 + i * 200, () => {
      if (!sh.active) return;
      const r = sc.add.image(x, -40, 'w10_rock').setScale(CS * 0.8).setDepth(13); sc.kgFx.push(r);
      sc.tweens.add({ targets: r, y: GROUND_Y - 26, angle: 200, duration: 380, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.2, 0.1, 900); sc.puff(x, GROUND_Y); sh.destroy(); r.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 42 && p.body.bottom > GROUND_Y - 110) sc.hurt(p.x < x ? -1 : 1);
      } });
    });
  });
}

// ================= registry: world 10 =================
const dinoLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W10, tiles: DINO, bg: [['w10_sky', 0, 0.05], ['w10_mid', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: DINO_LOOK, mode: 'geyser', ...o });
defLevel(46, dinoLevel({ name: tr('Долина гейзерів'), build: buildLevel46, music: 'music_level1', winText: tr('Долину пройдено!') }));
defLevel(47, dinoLevel({ name: tr('Шия диплодока'), build: buildLevel47, mode: 'neck', medal: [95, 105, 130], music: 'music_level2', winText: tr('Доїхали!') }));
defLevel(48, dinoLevel({ name: tr('Тупіт Ті-Рекса'), build: buildLevel48, mode: 'stomp', medal: [90, 105, 130], chaseSpeed: 150, music: 'music_level3', winText: tr('Ті-Рекс відстав!') }));
defLevel(49, dinoLevel({ name: tr('Яйце додому'), build: buildLevel49, mode: 'egg', makeGoal: makeNest, music: 'music_level4', winText: tr('Яйце вдома!') }));
defLevel(50, dinoLevel({ name: tr('Логово Ті-Рекса'), build: buildLevel50, bg: [['w10_sky', 0, 0.05], ['w10_lair', 0, 0.3]], music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Динозаврів врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    dip: Phaser.GameObjects.Sprite;
    dipNeck: Phaser.GameObjects.Sprite;
    dnWaves: { im: Phaser.GameObjects.Sprite; dir: number; v: number; life: number; }[];
    egg: { im: Phaser.GameObjects.Sprite; x: number; y: number; state: string; holder: GameMob | null };
    geys: { x: number; y: number; h: number; off: number; im: Phaser.GameObjects.Sprite; top: number; on: boolean; snd?: number; burst?: boolean; lift?: boolean }[];
    kgFx: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image)[];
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
  interface GameMob {
    dizzyCd: number;
    leapCd: number;
  }
}
