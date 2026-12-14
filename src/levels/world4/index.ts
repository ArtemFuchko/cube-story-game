// World 4 «Небо і Енд» (levels 16-20). Art: assets/w4_*.
import { CS, GRAV, MOBS, ROWS, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { EDGE_INK, LOOK, isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/index';

// ================= world 4: Небо і Енд =================
WORLDS.push({ name: tr('Небо і Енд') });
MOBS.ender = { tex: 'w4_ender', body: [40, 100, 70, 220], hp: 3, speed: 50, rate: 6,
  // a pale violet outline, so the black body stays visible on the dark End sky (outdoors on a bright phone screen too)
  init(sc, m) { m.tpT = 2500 + Math.random() * 1500; m.setScale(CS * 1.1); if (m.preFX) m.preFX.addGlow(0xe8c8ff, 3, 0, false, 0.1, 10); },
  // a hit makes him angry, vanish and reappear behind the hero (a bit farther away), then charge again
  onHit(sc: LvScene, m: GameMob) { enderRage(m); if (m.hp > 0) enderTp(sc, m, -1); },
  upd(sc, m, dt) {
    if (m.tpping) { m.setVelocity(0, 0); return; }
    const p = sc.player, dx = p.x - m.x; m.tpT -= dt;
    if (!m.angry && Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 140) enderRage(m);
    if (Math.abs(dx) < 520 && m.tpT <= 0) { m.tpT = 3600; enderTp(sc, m, -1); return; }
    if (m.angry) {   // charge straight at the hero, 30% faster, but never off a ledge
      m.dir = Math.sign(dx) || m.dir; const ah = m.x + m.dir * 40, rw = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], ok = rw && isSolid(rw[Math.floor(ah / TILE)]);
      m.setVelocityX(ok && Math.abs(dx) > 12 ? m.dir * m.speed * 1.3 : 0); m.setFlipX(m.dir < 0); return;
    }
    const ahead = m.x + m.dir * 40, row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], solid = row && isSolid(row[Math.floor(ahead / TILE)]);
    if (Math.abs(dx) < 300) m.dir = Math.sign(dx) || m.dir; else if (!solid || m.body.blocked.left || m.body.blocked.right) m.dir *= -1;
    m.setVelocityX(solid ? m.dir * m.speed : 0); m.setFlipX(m.dir < 0);
  } };
// angry Enderman: mouth open (glowing violet), stronger glow, runs at the hero
function enderRage(m: GameMob) {
  if (m.angry) return; m.angry = true; m.play('w_ender_angry');
  if (m.preFX) m.preFX.addGlow(0xc060ff, 5, 0, false, 0.1, 12); SFX.tone(200, 90, 0.25, 'sawtooth', 0.05);
}
// Enderman teleport: purple warning swirl where he will appear (~0.5 s), he fades out, then pops up there.
// side -1 = behind the hero (opposite to where the hero looks); falls back to the other side if that spot is a wall or a gap.
function enderSpot(sc: LvScene, x: number, nearY: number) {
  const gy = sc.groundBelow(x, nearY - 40), g = sc.L.grid, c = Math.floor(x / TILE), r = Math.round(gy / TILE);
  return gy && gy < WORLD_H && Math.abs(gy - nearY) < TILE * 1.5 && [1, 2, 3, 4].every(k => !isSolid((g[r - k] || [])[c])) ? gy : 0;
}
function enderTp(sc: LvScene, m: GameMob, side: number) {
  if (m.tpping || !m.alive) return;
  const p = sc.player, f = p.facing || 1;
  const dist = m.angry ? 220 : 140;   // an angry one lands a bit farther and runs in
  let nx = p.x + side * f * dist, gy = enderSpot(sc, nx, p.y);
  if (!gy) { nx = p.x - side * f * dist; gy = enderSpot(sc, nx, p.y); }
  if (!gy) return;
  m.tpping = true; m.harmless = true; m.setVelocity(0, 0);
  const warn: Phaser.GameObjects.Rectangle[] = []; for (let i = 0; i < 10; i++) { const c = sc.add.rectangle(nx + Phaser.Math.Between(-26, 26), gy - Phaser.Math.Between(10, 170), 10, 10, i % 2 ? 0xc060ff : 0xe0a0ff).setDepth(9).setAlpha(0); warn.push(c); sc.tweens.add({ targets: c, alpha: 1, y: c.y - 20, duration: 250, yoyo: true, repeat: 1, delay: i * 25 }); }
  const ring = sc.add.ellipse(nx, gy - 4, 90, 22, 0xc060ff, 0.5).setDepth(8); sc.tweens.add({ targets: ring, scaleX: 1.4, alpha: 0.2, yoyo: true, repeat: 1, duration: 230 });
  for (let i = 0; i < 6; i++) { const c = sc.add.rectangle(m.x + Phaser.Math.Between(-26, 26), m.y - Phaser.Math.Between(10, 170), 10, 10, 0xc060ff).setDepth(9); sc.tweens.add({ targets: c, alpha: 0, y: c.y - 40, duration: 450, onComplete: () => c.destroy() }); }
  sc.tweens.add({ targets: m, alpha: 0, duration: 200 }); SFX.tone(300, 900, 0.15, 'sine', 0.06);
  sc.time.delayedCall(500, () => {
    warn.forEach(c => c.destroy()); ring.destroy(); if (!m.active || !m.alive) return;
    m.setPosition(nx, gy - 4); m.dir = Math.sign(p.x - nx) || 1; m.setFlipX(m.dir < 0); m.stun = 350;
    sc.tweens.add({ targets: m, alpha: 1, duration: 150 }); m.tpping = false; m.harmless = false; SFX.tone(900, 300, 0.12, 'sine', 0.05);
  });
}
MOBS.mummy = { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 3, speed: 40, init(sc, m) { m.baseTint = 0xf2e2b8; m.setTint(m.baseTint); } };
MOBS.scorp = { tex: 'i2_crab_walk', body: [45, 45, 120, 75], hp: 2, speed: 120, init(sc, m) { m.baseTint = 0x7a5a2a; m.setTint(m.baseTint); m.dashT = 0; m.dashOn = true; },
  upd(sc, m, dt) { m.dashT -= dt; if (m.dashT <= 0) { m.dashOn = !m.dashOn; m.dashT = m.dashOn ? 700 : 500; } const dx = sc.player.x - m.x; if (Math.abs(dx) < 300) m.dir = Math.sign(dx) || m.dir; if (m.body.blocked.left || m.body.blocked.right) m.dir *= -1; m.setVelocityX(m.dashOn ? m.dir * m.speed : 0); m.setFlipX(m.dir < 0); } };
// moving platforms (cloud blocks): ride along, kept in step with the hero standing on them
EXT_ENTS.mplat = (sc, x, y, e) => {
  if (!sc.mplatG) { sc.mplatG = sc.physics.add.group({ allowGravity: false, immovable: true }); sc.physics.add.collider(sc.mobs, sc.mplatG); }   // the hero's collider is added by the mode (the hero does not exist yet)
  const w = e.w || 3, row = e.row, tex = sc.LV.platTex || 'w4_cloud';
  const c = sc.add.tileSprite(x - TILE / 2 + w * TILE / 2, row * TILE + TILE / 2, w * TILE, TILE, tex).setTileScale(TILE / 96).setDepth(3) as Phaser.GameObjects.TileSprite & { body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco: Phaser.GameObjects.Graphics };
  sc.mplatG.add(c); c.body.setAllowGravity(false); c.body.setImmovable(true); c.body.pushable = false;
  c.x0 = c.x - (e.dx || 0) * TILE * 0.5; c.x1 = c.x + (e.dx || 0) * TILE * 0.5; c.y0 = c.y - (e.dy || 0) * TILE * 0.5; c.y1 = c.y + (e.dy || 0) * TILE * 0.5; c.spd = e.spd || 80;
  c.body.setVelocity(e.dx ? c.spd : 0, e.dy ? c.spd : 0); (sc.mplats = sc.mplats || []).push(c);
  // the same edges as the static tiles: dark outline, the level's coloured lip on top and a soft shadow; without them a
  // dark platform on a dark sky (or a white cloud on a light one) was hard to see, outdoors above all
  const lk = LOOK[sc.levelId] || LOOK[0], W = w * TILE, d = sc.add.graphics().setDepth(3.5);
  d.fillStyle(0x000000, 0.25); d.fillRect(-W / 2, TILE / 2 + 2, W, 10);
  d.lineStyle(4, EDGE_INK, 1); d.strokeRect(-W / 2 - 1, -TILE / 2 - 1, W + 2, TILE + 2);
  d.fillStyle(lk.lip[0], lk.lip[1]); d.fillRect(-W / 2 + 1, -TILE / 2 + 1, W - 2, 5); d.fillStyle(0xffffff, 0.25); d.fillRect(-W / 2 + 1, -TILE / 2 + 6, W - 2, 3);
  c.deco = d; d.setPosition(c.x, c.y);
  if (!sc.mplatSync) { sc.mplatSync = () => { for (const m of sc.mplats || []) if (m.deco) m.deco.setPosition(m.x, m.y); }; sc.events.on('postupdate', sc.mplatSync); sc.events.once('shutdown', () => { sc.events.off('postupdate', sc.mplatSync!); sc.mplatSync = null; }); }
};
export function updatePlats(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const c of sc.mplats || []) {
    const v = c.body.velocity;
    // a platform also turns back when its front edge meets a solid tile, so it never slides into the ground
    const wall = (d: number) => { const r = sc.L.grid[Math.floor(c.y / TILE)], x = d > 0 ? c.body.right + 1 : c.body.left - 1; return r && isSolid(r[Math.floor(x / TILE)]); };
    if (v.x > 0 && (c.x > c.x1 || wall(1))) c.body.setVelocityX(-c.spd); else if (v.x < 0 && (c.x < c.x0 || wall(-1))) c.body.setVelocityX(c.spd);
    if (v.y > 0 && c.y > c.y1) c.body.setVelocityY(-c.spd); else if (v.y < 0 && c.y < c.y0) c.body.setVelocityY(c.spd);
    if (Math.abs(p.body.bottom - c.body.top) < 6 && p.body.right > c.body.left && p.body.left < c.body.right && p.body.velocity.y >= 0) { p.x += c.body.velocity.x * dt / 1000; if (c.body.velocity.y > 0) p.y += c.body.velocity.y * dt / 1000; }
  }
}

// ---------- 16: Острови в небі (mode lowgrav) ----------
function buildLevel16() {
  const b = mk(200), G = b.G;
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7);
  b.ground(17, 24, '#', 8); b.gems(19, 22, 4); b.ent('ender', 22, 8);
  b.ent('mplat', 27, 7, { w: 3, dx: 6, spd: 90 }); b.ground(36, 46, '#', 7); b.ent('check', 37, 7); b.ent('chest', 44, 7);
  b.ground(52, 58, '#', 5); b.gems(53, 57, 3); b.ground(54, 60, '#', 10); b.ent('ender', 57, 10);
  b.ent('mplat', 64, 8, { w: 2, dy: 6, spd: 70 }); b.ground(69, 80, '#', 6); b.ent('phant', 74, 3); b.gems(71, 78, 4); b.ent('check', 70, 6);
  b.ent('mplat', 84, 6, { w: 3, dx: 8, spd: 110 }); b.ground(95, 104, '#', 8); b.ent('ender', 100, 8); b.ent('chest', 103, 8);
  b.ground(108, 112, '#', 6); b.ground(116, 120, '#', 4); b.gems(116, 120, 2); b.ground(116, 128, '#', 9); b.ent('check', 118, 9); b.ent('ender', 125, 9);
  b.ent('mplat', 131, 9, { w: 2, dx: 6, spd: 100 }); b.ent('mplat', 140, 6, { w: 2, dy: 5, spd: 80 }); b.ground(145, 160, '#', 7); b.ent('phant', 150, 3); b.ent('ender', 156, 7); b.gems(147, 150, 5);
  b.ground(165, 172, '#', 8); b.ent('check', 166, 8); b.ent('mplat', 176, 8, { w: 3, dx: 5, spd: 90 }); b.ground(184, 199, '#', 8); b.gems(186, 190, 6); b.ent('end', 195, 8);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Острови в небі') };
}
MODES.lowgrav = {
  create(sc) { if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.68); sc.banner(sc.LV.modeText || tr('Тут легко стрибати!'), 24); },
  update(sc, dt) { updatePlats(sc, dt); updateShots(sc, dt); updateDarts(sc, dt); updateLevers(sc); updatePads(sc, dt); },
};

// ---------- 17: Піраміда (mode lowgrav with normal gravity: traps, levers, gates) ----------
function buildLevel17() {
  const b = mk(190), G = b.G;
  b.ceil(0, 189, 1, 'S');
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('scorp', 14);
  b.ent('dart', 22, 7, { dir: -1, at: 30 }); b.ent('mummy', 26); b.gems(24, 26, 8);
  b.ground(31, 33, 'K', G); b.ent('lever', 37); b.col(41, 2, 8, 'G'); b.ent('gate', 41, G, { id: 1 });
  b.ent('check', 44); b.plat(48, 51, 6, 'S'); b.ent('chest', 50, 6); b.ent('scorp', 54); b.ground(57, 59, 'K', G); b.ent('mummy', 64);
  b.ent('dart', 70, 6, { dir: -1, at: 78 }); b.ent('dart', 70, 8, { dir: -1, at: 78, delay: 900 }); b.gems(72, 76, 7);
  b.ent('lever', 80, 6); b.plat(79, 81, 6, 'S'); b.col(84, 2, 8, 'G'); b.ent('gate', 84, G, { id: 2 });
  b.ent('check', 87); b.ground(91, 94, 'K', G); b.plat(91, 94, 6, 'S'); b.gems(91, 94, 5); b.ent('mummy', 99); b.ent('scorp', 104);
  b.ceil(108, 116, 6, 'S'); b.gems(109, 115, 8); b.ent('dart', 118, 7, { dir: -1, at: 128 }); b.ent('mummy', 122);
  b.ent('check', 130); b.ground(134, 137, 'K', G); b.ent('lever', 140); b.col(145, 2, 8, 'G'); b.ent('gate', 145, G, { id: 3 }); b.ent('scorp', 150); b.ent('mummy', 156);
  b.ground(160, 162, 'K', G); b.plat(160, 162, 6, 'S'); b.ent('chest', 168); b.gems(172, 176, 7); b.ent('mummy', 178);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Піраміда') };
}
EXT_ENTS.dart = (sc, x, y, e) => {
  const yy = e.row * TILE + TILE / 2; sc.add.rectangle(x, yy, 26, 26, 0x5a3a1a).setStrokeStyle(4, 0x1c1420).setDepth(3);
  (sc.darts = sc.darts || []).push({ x, y: yy, dir: e.dir || -1, t: e.delay || 0, at: (e.at || 0) * TILE });
};
export function updateDarts(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const d of sc.darts || []) {
    d.t -= dt; if (d.t > 0 || Math.abs(p.x - d.x) > 700) continue; d.t = 1900;
    const a = sc.arrows.create(d.x + d.dir * 20, d.y, 'arrow').setScale(0.85).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(60, 14);
    if (a.preFX) a.preFX.addGlow(0xffe65a, 4, 0, false, 0.1, 12);   // a bright outline: dark darts were hard to see on dark walls
    a.setRotation(d.dir < 0 ? Math.PI : 0); a.setVelocity(d.dir * 380, 0); SFX.tone(700, 300, 0.06, 'square', 0.04);
    sc.time.delayedCall(2400, () => a.active && a.destroy());
  }
}
EXT_ENTS.gate = (sc, x, y, e) => { (sc.gates = sc.gates || {})[e.id!] = Math.floor(x / TILE); };
EXT_ENTS.lever = (sc, x, y, e) => {
  const base = sc.add.rectangle(x, y - 10, 34, 20, 0x5a5a66).setStrokeStyle(4, 0x1c1420).setDepth(3);
  const h = sc.add.rectangle(x, y - 20, 8, 46, 0x8a5a2a).setStrokeStyle(3, 0x1c1420).setOrigin(0.5, 1).setAngle(-35).setDepth(3);
  const k = sc.add.circle(0, 0, 9, 0xff4a4a).setStrokeStyle(3, 0x1c1420).setDepth(4);
  const L: { x: number; y: number; h: Phaser.GameObjects.Rectangle; k: Phaser.GameObjects.Arc; on: boolean; id: number; put?: () => void } = { x, y, h, k, on: false, id: (sc.levers || []).length + 1 }; (sc.levers = sc.levers || []).push(L);
  const put = () => { const a = Phaser.Math.DegToRad(L.h.angle - 90); k.setPosition(x + Math.cos(a) * 46, y - 20 + Math.sin(a) * 46); }; put(); L.put = put;
  txt(sc, x, y - 90, '⚔︎', 20, '#ffd23f', 5).setDepth(3).setName('lvhint' + L.id);
};
export function updateLevers(sc: LvScene) {
  const p = sc.player;
  for (const L of sc.levers || []) {
    if (L.on || p.attacking <= 0 || Math.abs(p.x - L.x) > 90 || Math.abs(p.y - L.y) > 80) continue;
    L.on = true; L.h.setAngle(35); L.k.setFillStyle(0x7ddc5a); L.put!(); SFX.play('check');
    const cx = sc.gates && sc.gates[L.id]; if (cx == null) continue;
    for (let r = 0; r < ROWS; r++) { const key = cx + ',' + r, t = sc.tileAt && sc.tileAt[key]; if (t) { sc.L.grid[r][cx] = '.'; t.body.enable = false; sc.tweens.add({ targets: t, y: t.y - 140, alpha: 0, delay: r * 40, duration: 500, onComplete: () => t.destroy() }); delete sc.tileAt[key]; } }
    sc.banner(tr('Двері відчинено!'), 24); sc.cameras.main.shake(250, 0.005);
  }
}

// ---------- 18: Вежа порталів (teleport pads + moving platforms) ----------
function buildLevel18() {
  const b = mk(200), G = b.G;
  b.ceil(0, 199, 0, 'S');
  b.ground(0, 22); b.ent('start', 3); b.gems(6, 8, 7); b.ent('ghost', 14, 6); b.col(23, 1, 9); b.ent('pad', 20, G, { to: 'a' });
  b.ground(24, 44); b.ent('padx', 26, G, { id: 'a' }); b.ent('check', 28); b.ent('ender', 34); b.plat(37, 40, 6); b.gems(37, 40, 5); b.ent('sknight', 42);
  b.ground(45, 47); b.ent('mplat', 50, 8, { w: 2, dx: 5, spd: 90, row: 8 }); b.ground(56, 74); b.ent('ghost', 62, 6); b.ent('chest', 66); b.col(75, 1, 9); b.ent('pad', 72, G, { to: 'b' });
  b.ground(76, 100); b.ent('padx', 78, G, { id: 'b' }); b.ent('check', 80); b.ent('ender', 86); b.ent('sknight', 93); b.gems(88, 91, 7);
  b.ent('mplat', 103, 7, { w: 2, dy: 5, spd: 70 }); b.ground(108, 126, '#', 6); b.ground(108, 126, '#', 6); b.ent('ghost', 116, 3); b.gems(110, 114, 5); b.ent('pad', 124, 6, { to: 'c' });
  b.ground(128, 150); b.col(127, 1, 9); b.ent('padx', 130, G, { id: 'c' }); b.ent('check', 132); b.ent('ender', 138); b.plat(141, 144, 6); b.ent('chest', 143, 6); b.ent('sknight', 147);
  b.ent('mplat', 154, 8, { w: 3, dx: 7, spd: 110 }); b.ground(163, 199); b.ent('check', 164); b.ent('ghost', 172, 6); b.ent('ender', 178); b.gems(182, 186, 7);
  b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вежа порталів') };
}
EXT_ENTS.pad = (sc, x, y, e) => { const im = sc.add.image(x, y - 6, 'w4_pad').setDisplaySize(TILE * 1.4, 18).setDepth(3); (sc.pads = sc.pads || []).push({ x, y, to: e.to!, im }); const r = sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.25).setDepth(3); sc.tweens.add({ targets: r, alpha: 0.05, scaleX: 1.3, yoyo: true, repeat: -1, duration: 600 }); };
EXT_ENTS.padx = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; const r = sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.18).setDepth(3); };
export function updatePads(sc: LvScene, dt: number) {
  const p = sc.player; sc.padCd = Math.max(0, (sc.padCd || 0) - dt);
  for (const d of sc.pads || []) {
    if (sc.padCd > 0 || Math.abs(p.x - d.x) > 34 || Math.abs(p.y - d.y) > 14) continue;
    const to = sc.padTo && sc.padTo[d.to]; if (!to) continue;
    sc.padCd = 900; SFX.tone(400, 1200, 0.2, 'sine', 0.08); sc.cameras.main.flash(150, 200, 120, 255);
    p.setPosition(to.x, to.y - 10); p.setVelocity(0, 0); sc.cameras.main.centerOn(to.x, sc.cameras.main.midPoint.y);
  }
}

// ---------- 19: Політ на крилах (fly mode, glide) ----------
function buildLevel19() {
  const b = mk(230), G = b.G;
  b.ground(0, 10, '#'); b.ent('start', 3); b.gems(5, 7, 7); b.ent('wingsup', 8);
  const towers = [[22, 3], [32, 6], [42, 2], [52, 5], [62, 7], [72, 3], [84, 5], [94, 2], [104, 6], [114, 4], [126, 3], [136, 6], [146, 2], [158, 5], [168, 7], [178, 3], [190, 5], [200, 4]];
  for (const [x, gap] of towers) { b.ent('tower', x, Math.min(gap, 6), { gap: 4 }); b.gems(x, x, Math.min(gap, 6) + 1); }   // gap of 4 blocks
  for (const x of [57, 120, 174]) b.ent('airck', x, 8);
  b.ent('phant', 67, 4); b.ent('phant', 109, 6); b.ent('phant', 152, 3); b.ent('phant', 184, 5);
  b.ent('end', 222, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Політ на крилах') };
}
EXT_ENTS.wingsup = (sc, x, y) => { const w = sc.add.sprite(x, y - 60, 'w4_wings').setOrigin(330 / 460, 50 / 400).setScale(0.6).setDepth(9).play('w_wings'); sc.mount = w; sc.tweens.add({ targets: w, y: w.y - 12, yoyo: true, repeat: -1, duration: 600 }); txt(sc, x, y - 150, tr('Одягни крила!'), 18, '#e0d8ff', 5).setDepth(3); };
EXT_ENTS.tower = (sc, x, y, e) => {
  const gapTop = e.row * TILE - TILE / 2, gapBot = gapTop + (e.gap || 3) * TILE, cx = x;
  for (let yy = 0; yy < gapTop; yy += TILE) sc.add.image(cx, yy + TILE / 2, 'w4_obsidian').setDisplaySize(TILE * 1.5, TILE).setDepth(4);
  for (let yy = gapBot; yy < WORLD_H; yy += TILE) sc.add.image(cx, yy + TILE / 2, 'w4_obsidian').setDisplaySize(TILE * 1.5, TILE).setDepth(4);
  (sc.towers = sc.towers || []).push({ x: cx, top: gapTop, bot: gapBot, hit: false });
};
function updateTowers(sc: LvScene) {
  const p = sc.player, py0 = p.y - 92, py1 = p.y - 22;   // a forgiving hitbox: only the hero's core counts
  for (const t of sc.towers || []) { if (Math.abs(p.x - t.x) > 40) continue; if ((py0 < t.top || py1 > t.bot) && p.inv <= 0) { sc.hurt(p.y - 60 < (t.top + t.bot) / 2 ? 1 : 1); p.setVelocityY(p.y - 60 < (t.top + t.bot) / 2 ? 200 : -200); } }
}
const WING = { dx: -6, dy: -102 };
const c2glide = (sc: LvScene) => (sc.player.body.velocity.y > 120 ? 2 : 1);   // falling = wings a bit wider
MODES.glide = {
  create(sc) { MODES.fly.create!(sc); sc.gliding = true; sc.flyV = 170; },
  move(sc, c, dt, time) {
    if (!sc.flying) return false;
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    let vy = p.body.velocity.y + 620 * dt / 1000; if (c.jump && !sc.jumpHeld) { vy = -330; SFX.tone(400, 700, 0.06, 'sine', 0.05); if (sc.mount) sc.mount.play('w_wings_flap', true); } if (c.down) vy = Math.max(vy, 260);
    vy = Math.min(vy, 280);
    p.setVelocity(sc.won ? 0 : sc.flyV * (sc.catchK || 1) + vx * 200, vy);
    if (p.y < 110) { p.y = 110; if (vy < 0) p.setVelocityY(0); } if (p.y > WORLD_H - 30) { p.y = WORLD_H - 30; p.setVelocityY(-200); if (!sc.won) sc.hurt(1); }
    p.facing = 1; p.setFlipX(false); return true;
  },
  anim: MODES.fly.anim,
  update(sc, dt, time) {
    MODES.fly.update!(sc, dt, time);
    // glide pose between flaps: wings held half-open, down and back
    if (sc.flying && sc.mount && (!sc.mount.anims.isPlaying || sc.mount.anims.currentAnim!.key !== 'w_wings_flap')) sc.mount.setFrame(c2glide(sc));
    if (sc.flying && sc.mount) { sc.mount.setPosition(sc.player.x + WING.dx, sc.player.y + WING.dy).setFlipX(false).setDepth(9); }   // pivot = the hero's shoulders, behind the back
    updateTowers(sc);
  },
  respawn(sc) { MODES.fly.respawn!(sc); },
};

// ---------- 20: Тіньовий Дракон (boss) ----------
function buildLevel20() {
  const b = mk(160), G = b.G;
  b.ground(0, 16, '#'); b.ent('start', 3); b.gems(6, 8, 7); b.ent('ender', 13);
  b.ground(20, 30, '#', 8); b.ent('ender', 26, 8); b.gems(22, 24, 6); b.ground(34, 44, '#', 7); b.ent('check', 35, 7); b.ent('chest', 42, 7);
  b.ent('mplat', 47, 7, { w: 2, dx: 5, spd: 90 }); b.ground(55, 70); b.ent('ender', 62); b.gems(58, 60, 7); b.ground(74, 90); b.ent('check', 75); b.ent('ender', 84); b.ent('chest', 88);
  b.ground(94, 104, '#', 8); b.gems(96, 100, 6); b.ent('check', 102, 8); b.ground(105, 159);
  for (const x of [114, 126, 138]) b.col(x, 6, 8, 'S');
  b.ent('dragon', 132, 4);
  b.ent('end', 156);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тіньовий Дракон'), arena: { x0: 106, x1: 150, trigger: 108 } };
}
EXT_ENTS.dragon = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w4_dragon').setScale(0.62).setDepth(12).setOrigin(0.5, 0.6); if (k.preFX) k.preFX.addGlow(0xd080ff, 4, 0, false, 0.1, 12);
  k.body.setAllowGravity(false); k.noCollide = true; k.body.setSize(520, 200).setOffset(180, 200); k.play('w_dragon'); k.setFlipX(true);
  bossBase(sc, k, { kind: 'dragon', name: tr('ТІНЬОВИЙ ДРАКОН'), intro: tr('Тіньовий Дракон!'), hp: 34, noPillars: true, anim: 'w_dragon' });
  k.bossUpdate = (dt: number, time: number) => dragonUpdate(sc, k, dt, time);
  k.bossKill = () => bossDown(sc, k, tr('Перемога над Тіньовим Драконом!'));
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.harmless = false; k.setTexture('w4_dragon'); k.play('w_dragon'); };
};
function dragonUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120, ph2 = k.hp <= k.maxHp / 2, gy = 9 * TILE;
  if (ph2 && !k.ph2) { k.ph2 = true; sc.banner(tr('Дракон розлютився!'), 26); }
  k.t -= dt; updateShots(sc, dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'sweep'; k.t = 4200; k.vx = -1; k.dropT = 600; }
  if (k.state === 'sweep') {
    k.harmless = true;
    if (k.x < x0) k.vx = 1; if (k.x > x1) k.vx = -1;
    k.setVelocity(k.vx * (ph2 ? 260 : 200), (150 - k.y) * 2 + Math.sin(time / 260) * 30); k.setFlipX(k.vx < 0);
    k.dropT -= dt; if (k.dropT <= 0) { k.dropT = ph2 ? 600 : 850; shoot(sc, k.x, k.y + 40, 0, 120, { r: 16, col: 0xb040ff, g: 700, hit: 26, life: 3000 }); }
    if (k.t <= 0) { k.state = 'dive'; k.t = 900; k.tx = Phaser.Math.Clamp(p.x + (p.x < (x0 + x1) / 2 ? 260 : -260), x0, x1); SFX.play('ready'); }
  } else if (k.state === 'dive') {
    k.harmless = false; k.setVelocity((k.tx - k.x) * 3, (gy - 92 - k.y) * 3);
    if (k.t <= 0 || Math.abs(k.y - (gy - 92)) < 12) { k.state = 'land'; k.t = ph2 ? 2600 : 3200; k.setVelocity(0, 0); k.y = gy - 92; k.setTexture('w4_dragon_land', 0); sc.cameras.main.shake(250, 0.01); SFX.play('fall'); k.breath = 900; k.setFlipX(p.x < k.x); }
  } else if (k.state === 'land') {
    k.harmless = false; k.breath -= dt; k.setFlipX(p.x < k.x);
    if (k.breath <= 0) { k.breath = 1300; k.setFrame(1); const d = k.flipX ? -1 : 1; for (let i = 0; i < (ph2 ? 3 : 2); i++) sc.time.delayedCall(i * 180, () => k.active && k.alive && shoot(sc, k.x + d * 180, gy - 40, d * 380, 0, { r: 20, col: 0x9a30ff, hit: 30, life: 2000 })); sc.time.delayedCall(500, () => k.active && k.setFrame(0)); }
    if (k.t <= 0) { k.state = 'rise'; k.t = 900; k.setTexture('w4_dragon'); k.play('w_dragon'); }
  } else if (k.state === 'rise') { k.setVelocity(0, -260); if (k.t <= 0) { k.state = 'sweep'; k.t = ph2 ? 3400 : 4200; k.vx = p.x < k.x ? 1 : -1; } }
}

// ================= registry =================
const W4 = ['w4_ender_angry', 'w4_sky', 'w4_isles', 'w4_desert', 'w4_dunes', 'w4_tower', 'w4_void', 'w4_sandtop', 'w4_sandbrick', 'w4_hiero', 'w4_endtop', 'w4_end', 'w4_obsidian', 'w4_cloud', 'w4_pad', 'w4_ender', 'w4_wings', 'w4_dragon', 'w4_dragon_land', 'w2_phantom'];
defLevel(16, { name: tr('Острови в небі'), build: buildLevel16, mode: 'lowgrav', medal: [110, 160, 220], lazy: W4,
  bg: [['w4_sky', 0, 0.03], ['w4_isles', 0, 0.25]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'w4_cloud', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Острови пройдено!'), look: { tint: [0xffffff, 0xf0f8ff], haze: [0xffffff, 0.1], lip: [0xd8ff9a, 0.9] } });
defLevel(17, { name: tr('Піраміда'), build: buildLevel17, mode: 'lowgrav', grav: 1, modeText: tr('Обережно, пастки! Важелі відчиняють двері'), medal: [120, 170, 230], lazy: W4,
  bg: [['w4_desert', 0, 0.03], ['w4_dunes', 0, 0.25]], tiles: { '#': ['w4_sandtop', 'w4_sandbrick'], '=': 'w4_sandbrick', S: 'w4_hiero', D: 'w4_sandbrick', H: 'w4_sandbrick', C: 'w4_sandbrick', K: 'k5_spikes', G: 'w4_hiero' },
  water: ['tile_water', 'water'], music: 'music_level3', goal: 'custom', makeGoal: makeTreasure, winText: tr('Скарб фараона твій!'), look: { tint: [0xffffff, 0xf8eed8], haze: [0xfff0c8, 0.12], lip: [0xfff4c0, 0.9] } });
defLevel(18, { name: tr('Вежа порталів'), build: buildLevel18, mode: 'lowgrav', grav: 1, modeText: tr('Стань на портал!'), medal: [110, 160, 220], lazy: W4, platTex: 'w4_obsidian',
  bg: [['w4_tower', 0, 0.05]], tiles: { '#': ['w4_obsidian', 'w4_obsidian'], '=': 'w4_obsidian', S: 'w4_obsidian', D: 'w4_obsidian', H: 'w4_obsidian', C: 'w4_obsidian' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'portal', winText: tr('Вежу пройдено!'), look: { tint: [0xffffff], haze: [0x10061c, 0.2], lip: [0xe0a0ff, 0.95] } });
defLevel(19, { name: tr('Політ на крилах'), build: buildLevel19, mode: 'glide', storm: false, medal: [90, 120, 160], lazy: W4, ckTile: 'w4_obsidian',
  bg: [['w4_sky', 0, 0.03], ['w4_isles', 0, 0.25]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'w4_cloud', S: 'w4_obsidian', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', winText: tr('Ти долетів!'),
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'n4_portal').setOrigin(0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xe0b0ff); txt(sc, x, 120, tr('До Енду!'), 18, '#e0b8ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xf0f8ff], haze: [0xffffff, 0.1], lip: [0xd8ff9a, 0.9] } });
defLevel(20, { name: tr('Тіньовий Дракон'), build: buildLevel20, mode: 'lowgrav', grav: 0.85, modeText: tr('Енд! Тут живе Тіньовий Дракон'), medal: [150, 210, 290], lazy: W4, platTex: 'w4_end',
  bg: [['w4_void', 0, 0.05]], tiles: { '#': ['w4_endtop', 'w4_end'], '=': 'w4_end', S: 'w4_obsidian', D: 'w4_endtop', H: 'w4_end' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'portal', winText: tr('Енд звільнено!'), look: { tint: [0xffffff], haze: [0x8a6ab8, 0.32], lip: [0xfffbd0, 0.95] } });   // a lighter violet haze: the void was too dark for the enders

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    darts: { x: number; y: number; dir: number; t: number; at: number; }[];
    gates: { [id: string]: number };
    levers: { x: number; y: number; h: Phaser.GameObjects.Rectangle; k: Phaser.GameObjects.Arc; on: boolean; id: number; put?: () => void }[];
    mplatG: Phaser.Physics.Arcade.Group;
    // any until world15 passes it to events.off with a ! (as here); then (() => void) | null
    mplatSync: (() => void) | null;
    // a moving platform: deco is the drawing that follows it
    mplats: { x: number; y: number; body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco?: { setPosition(x: number, y: number): unknown } }[];
    towers: { x: number; top: number; bot: number; hit: boolean; }[];
  }
  interface GameMob {
    breath: number;
    tpT: number;
    vx: number;
  }
}
