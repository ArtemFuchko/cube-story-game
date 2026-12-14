// World 3 mechanics: rolling snowballs, ride (snowboard, mine cart), ice that cracks, stealth with hide spots.
import { H, JUMP, RUN, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { W_LIGHT, clearShots, heroSpin, lightTexture, shoot, stompCheck, updateShots } from '../shared/combat';

// rolling snowballs: a spawner throws one down the slope when the hero comes near
EXT_ENTS.snowroll = (sc, x, y) => { (sc.snowballs = sc.snowballs || []).push({ x, y, t: 0 }); };
function updateSnowRolls(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const s of sc.snowballs || []) { s.t -= dt; if (s.t <= 0 && s.x - p.x < 900 && s.x > p.x + 200) { s.t = 2600; shoot(sc, s.x, s.y - 26, -230, 0, { r: 24, col: 0xffffff, hit: 30, life: 6000 }); } }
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

declare module '../../engine/game' {
  interface Game {
    coneG: Phaser.GameObjects.Graphics;
    cracks: { [key: string]: { t: number; st: number; cx: number; r: number } };
    hides: { x: number; w: number; y: number; g: Phaser.GameObjects.Graphics }[];
    snowballs: { x: number; y: number; t: number; }[];
    stealthG: Phaser.GameObjects.Graphics;
    wasHidden: boolean;
    seen: number;
  }
  interface GameMob {
    caughtMe: boolean;
  }
}
