// World 3 «Зима» (levels 11-15). Art: assets/w3_*.
import { CS, H, JUMP, MOBS, ROWS, RUN, SFX, TILE, WORLDS } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { W_LIGHT, clearShots, heroSpin, lightTexture, shoot, stompCheck, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import { makeTreasure } from '../world2/index';

// ================= world 3: Зима =================
WORLDS.push({ name: tr('Зима') });
MOBS.stray = { tex: 'skeleton_walk', body: [70, 170, 75, 175], hp: 2, speed: 60, init(sc, m) { m.baseTint = 0xbfe8ff; m.setTint(m.baseTint); } };
MOBS.iceslime = { tex: 'c3_slime', body: [45, 50, 125, 110], hp: 3, speed: 60, split: 'iceslimeS', init(sc, m) { m.baseTint = 0x9fe0ff; m.setTint(m.baseTint); m.hopT = 600; m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) { m.hopT -= dt; const on = m.body.blocked.down; if (on && m.hopT <= 0) { m.hopT = 900; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setVelocity(m.dir * 140, -504); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); } m.setFlipX(m.dir < 0); } };MOBS.iceslimeS = { tex: 'c3_slime', body: [45, 50, 125, 110], hp: 1, speed: 80, init(sc, m) { m.baseTint = 0x9fe0ff; m.setTint(m.baseTint); m.hopT = 300; m.setScale(CS * 0.6); m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) { m.hopT -= dt; const on = m.body.blocked.down; if (on && m.hopT <= 0) { m.hopT = 700; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setVelocity(m.dir * 150, -360); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); } m.setFlipX(m.dir < 0); } };
// rolling snowballs: a spawner throws one down the slope when the hero comes near
EXT_ENTS.snowroll = (sc, x, y) => { (sc.snowballs = sc.snowballs || []).push({ x, y, t: 0 }); };
function updateSnowRolls(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const s of sc.snowballs || []) { s.t -= dt; if (s.t <= 0 && s.x - p.x < 900 && s.x > p.x + 200) { s.t = 2600; shoot(sc, s.x, s.y - 26, -230, 0, { r: 24, col: 0xffffff, hit: 30, life: 6000 }); } }
}

// ---------- 11: Санчата з гори (mode ride) ----------
function buildLevel11() {
  const b = mk(230), G = b.G;
  b.ground(0, 30); b.ent('start', 3); b.gems(8, 10, 7);
  b.ent('tree', 24); b.gems(23, 25, 5);
  b.ground(34, 60); b.ent('tree', 40); b.ent('stray', 47); b.ground(52, 55, '#', 8); b.gems(52, 55, 6); b.ent('snowroll', 58);
  b.ground(64, 90); b.ent('check', 65); b.ent('tree', 72); b.ent('tree', 80); b.gems(70, 74, 6); b.ent('iceslime', 86);
  b.ground(95, 98); b.ground(102, 130); b.ent('tree', 110); b.ent('snowroll', 124); b.ent('stray', 118); b.gems(104, 106, 6);
  b.ground(134, 160); b.ent('check', 135); b.ground(140, 146, '#', 8); b.ent('tree', 152); b.gems(141, 145, 5); b.ent('snowroll', 158);
  b.ground(164, 167); b.ground(171, 229); b.ent('tree', 178); b.ent('stray', 186); b.ent('tree', 194); b.gems(198, 202, 7); b.ent('snowroll', 206); b.ent('iceslime', 212);
  b.ent('end', 224);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сноуборд з гори') };
}
EXT_ENTS.tree = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(4);
  for (let k = 0; k < 3; k++) { const w = 46 - k * 10, yy = y - 20 - k * 30; g.fillStyle(0x1c1420, 1); g.fillTriangle(x - w - 4, yy + 4, x + w + 4, yy + 4, x, yy - 56); g.fillStyle(k % 2 ? 0x2a6a5a : 0x347a68, 1); g.fillTriangle(x - w, yy, x + w, yy, x, yy - 50); g.fillStyle(0xffffff, 1); g.fillTriangle(x - 12, yy - 38, x + 12, yy - 38, x, yy - 50); }
  g.fillStyle(0x1c1420, 1); g.fillRect(x - 9, y - 22, 18, 22); g.fillStyle(0x6a4a2a, 1); g.fillRect(x - 6, y - 20, 12, 20);
  (sc.obstacles = sc.obstacles || []).push({ x, top: y - 120, w: 30, hit: false });
};
MODES.ride = {
  create(sc) {
    sc.rideV = sc.LV.rideSpeed || 290; sc.rideWait = 1200;
    sc.vehicle = sc.add.sprite(0, 0, sc.LV.vehicle!).setDepth(11).setScale(sc.LV.vehicleScale || 0.8);
    if (sc.LV.vehicleAnim) sc.vehicle.play(sc.LV.vehicleAnim);
    sc.banner(sc.LV.rideText || tr('Поїхали!'), 30);
  },
  move(sc, c, dt, time, onGround) {
    const p = sc.player;
    if (sc.rideWait > 0) { sc.rideWait -= dt; p.setVelocityX(0); return true; }
    sc.duckT = Math.max(0, (sc.duckT || 0) - dt);   // after hitting a beam the hero stays ducked for a moment to slip under it
    if ((c.down || sc.duckT > 0) && onGround) { if (!p.low) sc.setLowBody(true); } else if (p.low && sc.headroomFree()) sc.setLowBody(false);
    p.setVelocityX(sc.won ? 0 : sc.rideV * (p.speedT > 0 ? 1.2 : 1) * (sc.catchK || 1));
    if (c.jump && !sc.jumpHeld && onGround && !p.low) { p.setVelocityY(-JUMP); SFX.play('jump'); }
    if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
    p.facing = 1; p.setFlipX(false);
    return true;
  },
  anim(sc, want, onGround) { if (!sc.player.low && onGround && /_(run|idle)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    const p = sc.player; sc.vehicle.setPosition(p.x + (sc.LV.vehicleDx || 0), p.y + (sc.LV.vehicleDy || 4));
    // a real crash only when a block is actually in front (tile seams on flat ground also report «blocked»)
    const g = sc.L.grid, cx = Math.floor((p.body.right + 6) / TILE), head = Math.floor((p.body.y + 4) / TILE), feet = Math.floor((p.body.bottom - 10) / TILE);
    let wall = false; for (let r = head; r <= feet; r++) if (g[r] && isSolid(g[r][cx])) wall = true;
    if (p.body.blocked.right && !wall) { p.y -= 2; p.setVelocityX(sc.rideV); }
    if (p.body.blocked.right && wall && !sc.won && sc.rideWait <= 0) {
      // crashed: under a low beam → duck through it, into a step → hop over it
      sc.hurt(-1);
      if (g[head] && isSolid(g[head][cx]) && !(g[feet] && isSolid(g[feet][cx]))) { sc.setLowBody(true); p.hurtT = 0; p.setVelocity(sc.rideV, 0); sc.duckT = 1200; } else p.setVelocity(60, -780);
    }
    for (const o of sc.obstacles || []) if (!o.hit && Math.abs(p.x - o.x) < o.w) { if (p.y > o.top) { o.hit = true; sc.hurt(-1); p.setVelocityY(-500); } else if (o.roof) o.hit = true; }
    updateSnowRolls(sc, dt); updateShots(sc, dt); stompCheck(sc, dt);
  },
  respawn(sc) { sc.rideWait = 900; clearShots(sc); (sc.obstacles || []).forEach(o => { if (o.x > sc.player.x) o.hit = false; }); },
};

// ---------- 12: Крижане озеро (mode ice) ----------
function buildLevel12() {
  const b = mk(180), G = b.G;
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 8, 7); b.ent('stray', 12);
  b.pool(15, 40, 'W', G + 1); b.plat(15, 40, G, 'I'); b.gems(20, 22, 7); b.ent('iceslime', 26); b.gems(33, 35, 7);
  b.ground(41, 52); b.ent('check', 42); b.ent('stray', 48); b.ent('chest', 51);
  b.pool(53, 80, 'W', G + 1); b.plat(53, 58, G, 'I'); b.plat(61, 63, 7, 'I'); b.plat(66, 69, 5, 'I'); b.gems(66, 69, 4); b.plat(72, 74, 7, 'I'); b.plat(77, 80, G, 'I'); b.ent('iceslime', 78, G);
  b.ground(81, 96); b.ent('check', 82); b.ent('stray', 88); b.plat(90, 93, 6, '#'); b.ent('chest', 92, 6); b.ent('iceslime', 95);
  b.pool(97, 130, 'W', G + 1); for (const [a, c, r] of [[97, 100, G], [103, 105, 8], [108, 110, 7], [113, 116, 8], [119, 121, 7], [124, 126, 8], [128, 130, G]]) b.plat(a, c, r, 'I');
  b.gems(108, 110, 6); b.gems(119, 121, 6); b.ent('stray', 114, 8);
  b.ground(131, 179); b.ent('check', 132); b.ent('iceslime', 138); b.ent('stray', 144); b.ent('chest', 150); b.ent('iceslime', 156); b.gems(160, 164, 7); b.ent('stray', 166);
  b.ent('end', 174);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижане озеро') };
}
MODES.ice = {
  create(sc) { sc.cracks = {}; sc.banner(tr('Слизько! Крига тріскає!'), 22); },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, dir = (c.right ? 1 : 0) - (c.left ? 1 : 0), vx = p.body.velocity.x;
    if (p.low || (c.down && onGround)) return false;   // slide / crawl: the normal controls handle it
    const k = onGround ? 1.7 : 3.2; let nv = vx + (dir * RUN * (p.speedT > 0 ? 1.5 : 1) - vx) * Math.min(1, k * dt / 1000); if (!dir && Math.abs(nv) < 6) nv = 0;
    if (p.attacking > 0 && onGround) nv *= 0.97;
    p.setVelocityX(nv); if (dir) { p.facing = dir; p.setFlipX(dir < 0); }
    if (c.jump && onGround && !sc.jumpHeld) { p.setVelocityY(-JUMP); SFX.play('jump'); sc.puff(p.x, p.y); }
    if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
    return true;
  },
  update(sc, dt, time) {
    const p = sc.player, onG = p.body.blocked.down || p.body.touching.down, grid = sc.L.grid;
    if (onG) {
      const r = Math.floor((p.body.bottom + 4) / TILE), c0 = Math.floor((p.body.x + 4) / TILE), c1 = Math.floor((p.body.right - 4) / TILE);
      for (let cx = c0; cx <= c1; cx++) if (grid[r] && grid[r][cx] === 'I') {
        const key = cx + ',' + r, cr = sc.cracks[key] = sc.cracks[key] || { t: 0, st: 0, cx, r };
        cr.t += dt; const tile = sc.tileAt[key];
        if (cr.st === 0 && cr.t > 700) { cr.st = 1; tile.setTexture('w3_icecrack').setDisplaySize(TILE, TILE); SFX.tone(900, 400, 0.08, 'square', 0.05); }
      }
    }
    for (const key in sc.cracks) {
      const cr = sc.cracks[key], tile = sc.tileAt[key]; if (cr.st === 0) continue;
      cr.t += dt;
      if (cr.st === 1 && cr.t > 1150) { cr.st = 2; cr.t = 0; tile.body.enable = false; tile.setVisible(false); grid[cr.r][cr.cx] = '.'; SFX.noise(0.15, 0.15, 2400); for (let i = 0; i < 4; i++) { const sh = sc.add.rectangle(tile.x, tile.y, 14, 14, 0xcff4ff).setDepth(9); sc.tweens.add({ targets: sh, x: sh.x + Phaser.Math.Between(-40, 40), y: sh.y + 80, alpha: 0, angle: 180, duration: 500, onComplete: () => sh.destroy() }); } }
      else if (cr.st === 2 && cr.t > 5000) { cr.st = 0; cr.t = 0; tile.body.enable = true; tile.setVisible(true).setTexture('w3_ice').setDisplaySize(TILE, TILE); grid[cr.r][cr.cx] = 'I'; }
    }
  },
};

// ---------- 13: Вагонетка в шахті (mode ride) ----------
function buildLevel13() {
  const b = mk(240), G = b.G;
  b.ceil(0, 239, 0);
  b.ground(0, 30, '='); b.ground(0, 30, '#', G + 1); b.ent('start', 3); b.gems(8, 12, 7); b.ceil(20, 23, 6); b.gems(20, 23, 8);
  b.ground(34, 52, '='); b.ground(34, 52, '#', G + 1); b.ent('bat', 42, 4); b.gems(44, 46, 6);
  b.ground(55, 62, '#', 7); b.plat(55, 62, 7, '='); b.gems(56, 61, 5); b.ground(63, 80, '='); b.ground(63, 80, '#', G + 1); b.ent('check', 66); b.ceil(72, 76, 6); b.gems(72, 76, 8);
  b.ground(84, 100, '='); b.ground(84, 100, '#', G + 1); b.ent('spider', 92); b.ent('bat', 97, 3);
  b.ground(103, 110, '#', 6); b.plat(103, 110, 6, '='); b.gems(104, 109, 4); b.ground(111, 130, '='); b.ground(111, 130, '#', G + 1); b.ent('check', 114); b.ceil(120, 125, 6); b.ent('slime', 128);
  b.ground(134, 140, '='); b.ground(134, 140, '#', G + 1); b.ground(144, 150, '='); b.ground(144, 150, '#', G + 1); b.ground(154, 175, '='); b.ground(154, 175, '#', G + 1); b.ent('check', 156); b.ent('golem', 166); b.ceil(170, 173, 6);
  b.ground(179, 239, '='); b.ground(179, 239, '#', G + 1); b.ent('bat', 186, 4); b.gems(190, 196, 7); b.ceil(200, 205, 6); b.gems(200, 205, 8); b.ent('spider', 212);
  b.ent('end', 232);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вагонетка в шахті') };
}

// ---------- 14: Тиха фортеця (mode stealth) ----------
function buildLevel14() {
  const b = mk(190), G = b.G;
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7);
  b.ent('hide', 14); b.ent('sguard', 22, G, { range: 4 }); b.ent('hide', 30); b.gems(25, 27, 7);
  b.plat(34, 38, 6); b.ent('chest', 36, 6); b.ent('check', 42); b.ent('hide', 48); b.ent('sguard', 56, G, { range: 5 }); b.ent('hide', 63);
  b.plat(66, 70, 6); b.gems(66, 70, 5); b.ent('sguard', 74, G, { range: 3 }); b.ent('hide', 80); b.ent('check', 84);
  b.ent('hide', 90); b.ent('sguard', 98, G, { range: 5 }); b.ent('sguard', 104, G, { range: 3 }); b.ent('hide', 108); b.gems(110, 112, 7); b.ent('chest', 114);
  b.ent('check', 118); b.plat(122, 126, 6); b.ent('sguard', 124, 6, { range: 2 }); b.ent('hide', 130); b.ent('sguard', 138, G, { range: 5 }); b.ent('hide', 145);
  b.ent('check', 150); b.ent('sguard', 158, G, { range: 4 }); b.ent('hide', 165); b.ent('sguard', 172, G, { range: 4 }); b.ent('hide', 178); b.gems(180, 182, 7);
  b.ent('end', 186);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тиха фортеця') };
}
MOBS.sguard = { tex: 'k5_guard_walk', body: [185, 175, 70, 205], hp: 2, speed: 42,
  init(sc, m) {
    m.cone = sc.add.graphics().setDepth(7); m.waitT = 0; (sc.guards = sc.guards || []).push(m);
    // patrol only over free floor: stop the route before a wall, a step or a gap
    const g = sc.L.grid, c0 = Math.floor(m.x / TILE), fr = Math.floor((m.y + 6) / TILE), R = (sc.spawnEnt && sc.spawnEnt.range) || m.range || 4;
    const free = (c: number) => g[fr] && isSolid(g[fr][c]) && !isSolid((g[fr - 1] || [])[c]) && !isSolid((g[fr - 2] || [])[c]);
    let a = c0, b = c0; while (a > c0 - R && free(a - 1)) a--; while (b < c0 + R && free(b + 1)) b++;
    m.minX = a * TILE + 30; m.maxX = (b + 1) * TILE - 30;
    m.warnT = 0; if (sc.guards.length === 1) m.speed *= 0.6;   // the first guard is slow: a calm place to learn
  },
  upd(sc, m, dt) {
    if (m.waitT > 0) { m.waitT -= dt; m.setVelocityX(0); m.anims.pause(); return; }
    m.anims.resume();
    const turn = () => { m.dir *= -1; m.waitT = 1300; m.setVelocityX(0); };
    if ((m.dir > 0 && m.x >= m.maxX) || (m.dir < 0 && m.x <= m.minX) || m.body.blocked.left || m.body.blocked.right) { if (m.body.blocked.right) m.dir = 1; if (m.body.blocked.left) m.dir = -1; turn(); return; }
    m.setVelocityX(m.dir * m.speed); m.setFlipX(m.dir < 0);
  } };
// hiding bush: a pile of leaf cubes (Minecraft-like leaves), in front of the hero so it really covers them
EXT_ENTS.hide = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(12), C = 44, w = 70;
  const cubes = [[-1.5, 0], [-0.5, 0], [0.5, 0], [-1, 1], [0, 1], [1, 1]];   // [column, row from the ground]: 2 rows, the hidden hero's head shows
  for (const [cx, r] of cubes) {
    const bx = x + cx * C - C / 2, by = y - (r + 1) * C;
    g.fillStyle(0x1c1420, 1); g.fillRect(bx - 3, by - 3, C + 6, C + 6);
    g.fillStyle(0x2f7a32, 1); g.fillRect(bx, by, C, C);
    // leaf speckles: lighter and darker squares
    const h = (k: number) => ((Math.sin((bx + k * 37) * 12.9898 + (by + k * 11) * 78.233) * 43758.5453) % 1 + 1) % 1;
    for (let k = 0; k < 7; k++) { g.fillStyle(k % 2 ? 0x4fa84a : 0x22602a, 1); g.fillRect(bx + 4 + Math.floor(h(k) * 4) * 9, by + 4 + Math.floor(h(k + 9) * 4) * 9, 9, 9); }
    g.fillStyle(0x6ac85a, 0.8); g.fillRect(bx, by, C, 5);
  }
  (sc.hides = sc.hides || []).push({ x, w, y, g });
};
MODES.stealth = {
  // no words, only signs (players from 5 years old):
  //  hide spots glow green, a bouncing ⬇ marks the next one; hidden = bush rustles, hero see-through, a closed eye over him
  //  watchers: calm (yellow beam) → «?» + orange beam + ding, half a second to get away → «!» red, the hero spins back to the flag
  // reusable for later stealth levels in other styles (watchers: guards / cameras / searchlights, hide spots: bushes / barrels)
  create(sc) {
    sc.seen = 0; lightTexture(sc); const w = sc.scale.width;
    sc.dark = sc.add.renderTexture(0, 0, w + 4, H).setOrigin(0).setScrollFactor(0).setDepth(50);
    sc.lightImg = sc.make.image({ key: W_LIGHT, add: false }).setOrigin(0.5);
    sc.coneG = sc.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options);
    sc.stealthG = sc.add.graphics().setDepth(60);   // icons: arrow, closed eye, «?», «!»
  },
  update(sc, dt, time) {
    const p = sc.player, cam = sc.cameras.main, rt = sc.dark, w = sc.scale.width, G = sc.stealthG; sc.seen = Math.max(0, sc.seen - dt);
    const hidden = (sc.hides || []).some(h => Math.abs(p.x - h.x) < h.w - 6) && (p.body.blocked.down || p.body.touching.down);
    p.setAlpha(hidden ? 0.45 : p.alpha);
    if (hidden && !sc.wasHidden) SFX.tone(500, 800, 0.08, 'sine', 0.04);
    sc.wasHidden = hidden;
    G.clear();
    // hide spots: soft green glow; the hidden one rustles; a bouncing arrow over the next one ahead
    let next: LvScene['hides'][number] | null = null;
    for (const h of sc.hides || []) {
      const inIt = hidden && Math.abs(p.x - h.x) < h.w - 6;
      h.g.x = inIt ? Math.sin(time / 45) * 2.5 : 0;
      G.fillStyle(0x7dff6a, 0.12 + 0.08 * Math.sin(time / 260)); G.fillEllipse(h.x, h.y - 44, 190, 120);
      if (!next && h.x > p.x - 20 && h.x - p.x < 700) next = h;
    }
    if (next && !hidden) { const ay = next.y - 150 + Math.sin(time / 160) * 10, ax = next.x;
      G.fillStyle(0x1c1420, 1); G.fillTriangle(ax - 26, ay - 6, ax + 26, ay - 6, ax, ay + 26); G.fillRect(ax - 12, ay - 36, 24, 34);
      G.fillStyle(0x7dff6a, 1); G.fillTriangle(ax - 19, ay - 2, ax + 19, ay - 2, ax, ay + 18); G.fillRect(ax - 7, ay - 31, 14, 31); }
    if (hidden) { const ex = p.x, ey = p.y - 205;   // closed eye
      G.fillStyle(0x1c1420, 0.85); G.fillCircle(ex, ey, 26);
      G.lineStyle(6, 0x9ff09a, 1); G.beginPath(); G.arc(ex, ey - 6, 16, 0.25, Math.PI - 0.25, false); G.strokePath();
      for (const k of [-1, 0, 1]) G.lineBetween(ex + k * 10, ey + 8, ex + k * 13, ey + 16); }
    // darkness with the lights cut out
    if (rt) {
      rt.clear(); rt.fill(0x081030, 0.62);
      const li = sc.lightImg, put = (x: number, y: number, r: number) => { const sx = x - cam.scrollX, sy = y - cam.scrollY; if (sx < -r || sx > w + r) return; li.setScale(r * 2 / 256); rt.erase(li, sx, sy); };
      put(p.x, p.y - 60, 170);
      for (const h of sc.hides || []) put(h.x, h.y - 40, 90);
      if (sc.partner && sc.partner.active) put(sc.partner.x, sc.partner.y - 60, 150);
      const cg = sc.coneG; cg.clear();
      for (const m of sc.guards || []) { if (!m.alive || !m.active) continue; put(m.x, m.y - 80, 100);
        const dir = m.flipX ? -1 : 1, x0 = m.x + dir * 24 - cam.scrollX, y0 = m.y - 96 - cam.scrollY;
        cg.fillStyle(0xffffff, 1); cg.fillTriangle(x0, y0, x0 + dir * 270, y0 - 110, x0 + dir * 270, y0 + 96); }
      rt.erase(cg, 0, 0);
    }
    for (const m of sc.guards || []) {
      m.cone.clear(); if (!m.alive || !m.active) continue;
      m.cone.setDepth(51);
      const dir = m.flipX ? -1 : 1, x0 = m.x + dir * 24, y0 = m.y - 96, L = 270;
      const dx = (p.x - x0) * dir, py = p.y - 60;
      const inBeam = !hidden && !sc.respawning && p.inv <= 0 && dx > 0 && dx < L && py > y0 - 110 * dx / L - 10 && py < y0 + 96 * dx / L + 10;
      // calm → warning («?», half a second to get away) → caught («!»)
      if (inBeam && sc.seen <= 0) { if (m.warnT <= 0) SFX.tone(900, 1300, 0.12, 'square', 0.05); m.warnT += dt; } else m.warnT = 0;
      const warn = m.warnT > 0, caught = sc.seen > 0 && m.caughtMe;
      const col = caught ? 0xff4a3a : warn ? 0xffa030 : 0xfff0a0, core = caught ? 0xff8a7a : warn ? 0xffc070 : 0xfff6c0;
      m.cone.fillStyle(col, 0.28); m.cone.fillTriangle(x0, y0, x0 + dir * L, y0 - 110, x0 + dir * L, y0 + 96);
      m.cone.fillStyle(core, 0.3); m.cone.fillTriangle(x0, y0, x0 + dir * L, y0 - 60, x0 + dir * L, y0 + 46);
      m.cone.fillStyle(0xffffff, 1); m.cone.fillCircle(x0, y0, 9); m.cone.fillStyle(0xffd23f, 1); m.cone.fillCircle(x0, y0, 6);
      if (warn || caught) { const ix = m.x, iy = m.y - 250 - (caught ? 0 : Math.abs(Math.sin(time / 90)) * 8), c2 = caught ? 0xff3d5a : 0xffa030;
        G.fillStyle(0x1c1420, 1); G.fillCircle(ix, iy, 30); G.fillStyle(c2, 1); G.fillCircle(ix, iy, 25); G.fillStyle(0xffffff, 1);
        if (caught) { G.fillRect(ix - 5, iy - 16, 10, 20); G.fillCircle(ix, iy + 12, 5); }
        else { G.lineStyle(7, 0xffffff, 1); G.beginPath(); G.arc(ix, iy - 6, 9, Math.PI, Math.PI * 2.4, false); G.strokePath(); G.fillRect(ix - 3.5, iy + 4, 7, 6); G.fillCircle(ix, iy + 15, 4.5); } }
      if (m.warnT > 500) {
        m.warnT = 0; sc.guards.forEach(o => o.caughtMe = false); m.caughtMe = true;
        sc.seen = 2500; m.waitT = 900; SFX.play('ready'); sc.cameras.main.flash(200, 255, 80, 60);
        heroSpin(sc);
        sc.time.delayedCall(450, () => sc.player.active && sc.fallOut(false));
      }
    }
  },
};

// ---------- 15: Крижаний Голем (boss) ----------
function buildLevel15() {
  const b = mk(150), G = b.G;
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 8, 7); b.ent('stray', 12);
  b.pool(15, 18, 'W'); b.plat(16, 17, 7, 'I'); b.ent('d', 16, 6);
  b.ground(19, 36); b.ent('chest', 22); b.ent('iceslime', 26); b.plat(29, 33, 6, 'I'); b.gems(30, 32, 5); b.ent('stray', 35);
  b.pool(37, 40, 'W'); b.plat(38, 39, 7, 'I');
  b.ground(41, 58); b.ent('check', 42); b.gems(46, 47, 7); b.ent('stray', 50); b.plat(53, 55, 6); b.ent('chest', 54, 6);
  b.pool(59, 70, 'W'); b.plat(59, 62, 8, 'I'); b.plat(66, 70, 8, 'I'); b.ent('iceslime', 68, 8); b.gems(63, 64, 6);
  b.ground(71, 90); b.ent('check', 72); b.ent('stray', 78); b.plat(81, 84, 6, 'I'); b.gems(82, 83, 5); b.ent('iceslime', 86); b.ent('chest', 89);
  b.pool(91, 94, 'W'); b.plat(92, 93, 7, 'I');
  b.ground(95, 118); b.ent('stray', 100); b.gems(103, 104, 7); b.ent('iceslime', 108); b.ent('stray', 112); b.ent('check', 116);
  b.ground(119, 143, 'D'); for (let x = 119; x <= 143; x++) for (let y = G + 1; y < ROWS; y++) b.set(x, y, 'H');
  b.plat(123, 124, 7); b.plat(129, 131, 7); b.plat(137, 138, 7); b.plat(126, 127, 5); b.plat(134, 135, 5); b.plat(130, 131, 3);
  b.ent('icegolem', 134);
  b.ground(144, 149); b.ent('end', 147);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижаний Голем'), arena: { x0: 119, x1: 143, trigger: 121 } };
}
EXT_ENTS.icegolem = (sc, x, y) => {
  sc.spawnGolem(x, y); const k = sc.king!, ICE = 0xa8e8ff;
  k.bossName = tr('КРИЖАНИЙ ГОЛЕМ'); k.introName = tr('Крижаний Голем!'); k.lavaText = tr('Лід! Стрибай на острівці!');
  // lava golem art turned to ice: hue shift (WebGL), plain tint as the fallback
  if (k.preFX) { const cm = k.preFX.addColorMatrix(); cm.hue(175); cm.brightness(1.7, true); k.preFX.addGlow(0xbff4ff, 3, 0, false, 0.1, 10); } else { k.baseTint = ICE; k.setTint(ICE); }
  k.bossUpdate = (dt: number, time: number) => { sc.updateGolem(k, dt, time); if (k.alive && k.baseTint && !k.isTinted) k.setTint(ICE); (sc.lavaSprites || []).forEach((s) => s.setTint(0x9fe8ff)); (sc.rocks || []).forEach((r) => r.setTint(0xd8f8ff)); };
};

// ================= registry =================
const W3 = ['w3_board', 'w3_sky', 'w3_pines', 'w3_snowtop', 'w3_snow', 'w3_ice', 'w3_icecrack', 'w3_rail', 'w3_sled', 'w3_cart'];
const SNOW = { '#': ['w3_snowtop', 'w3_snow'], '=': 'w3_ice', S: 'tile_stone', D: 'w3_snowtop', H: 'w3_snow', I: 'w3_ice', C: 'tile_stone' };
const WINTER_LOOK = { tint: [0xffffff, 0xeef4ff], haze: [0xe8f4ff, 0.14], lip: [0xffffff, 0.95] };
defLevel(11, { name: tr('Сноуборд з гори'), build: buildLevel11, mode: 'ride', medal: [60, 75, 100], lazy: W3, vehicle: 'w3_board', vehicleScale: 0.72, vehicleDy: -2, rideSpeed: 300,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: SNOW, water: ['tile_water', 'water'], music: 'music_level1', goal: 'custom', makeGoal: makeTreasure, winText: tr('З гори з вітерцем!'), look: WINTER_LOOK });
defLevel(12, { name: tr('Крижане озеро'), build: buildLevel12, mode: 'ice', medal: [110, 160, 220], lazy: W3,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: SNOW, water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Озеро пройдено!'), look: WINTER_LOOK });
defLevel(13, { name: tr('Вагонетка в шахті'), build: buildLevel13, mode: 'ride', medal: [65, 80, 110], lazy: W3, vehicle: 'w3_cart', vehicleAnim: 'w_cart', vehicleScale: 0.62, vehicleDy: 8, rideSpeed: 320, rideText: tr('Тримайся! Пригинайся під балками ▼'),
  bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'w3_rail', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
  water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Шахту пройдено!'), look: { tint: [0x9a8a7c, 0x7a6a5e], haze: [0x0c0804, 0.3], lip: [0xffd890, 0.9] } });
defLevel(14, { name: tr('Тиха фортеця'), build: buildLevel14, mode: 'stealth', medal: [120, 170, 240], lazy: W3,
  bg: [['k5_sky', 0, 0.03], ['k5_hall', 0, 0.25]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_balcony', S: 'k5_stone', D: 'k5_carpet', H: 'k5_stone', C: 'k5_stone', K: 'k5_spikes' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'custom', winText: tr('Тебе ніхто не помітив!'),
  makeGoal(sc: LvScene, x: number, y: number) { const c = sc.add.image(x, y - 40, 'zcrown').setScale(1.1).setDepth(3); sc.tweens.add({ targets: c, y: c.y - 10, yoyo: true, repeat: -1, duration: 700 }); txt(sc, x, y - 140, tr('Корона!'), 18, '#ffd23f', 5).setDepth(3); return c; },
  look: { tint: [0x6a70a0, 0x4a5080], haze: [0x060a24, 0.42], lip: [0xc8d0ff, 0.9] } });
defLevel(15, { name: tr('Крижаний Голем'), build: buildLevel15, mode: 'ice', medal: [150, 210, 290], lazy: W3,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: { ...SNOW, D: 'w3_ice', H: 'w3_snow' }, water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Зима переможена!'), look: WINTER_LOOK });

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    coneG: Phaser.GameObjects.Graphics;
    cracks: { [key: string]: { t: number; st: number; cx: number; r: number } };
    guards: GameMob[];
    hides: { x: number; w: number; y: number; g: Phaser.GameObjects.Graphics }[];
    snowballs: { x: number; y: number; t: number; }[];
    stealthG: Phaser.GameObjects.Graphics;
    wasHidden: boolean;
    seen: number;
  }
  interface GameMob {
    caughtMe: boolean;
    maxX: number;
    minX: number;
    waitT: number;
  }
}
