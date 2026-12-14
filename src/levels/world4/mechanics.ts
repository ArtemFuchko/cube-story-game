// World 4 mechanics: moving platforms, darts, levers and gates, teleport pads, wings and towers; the lowgrav and glide modes.
import { GRAV, ROWS, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { EDGE_INK, LOOK, isSolid } from '../shared/tiles';
import { updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';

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

MODES.lowgrav = {
  create(sc) { if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.68); sc.banner(sc.LV.modeText || tr('Тут легко стрибати!'), 24); },
  update(sc, dt) { updatePlats(sc, dt); updateShots(sc, dt); updateDarts(sc, dt); updateLevers(sc); updatePads(sc, dt); },
};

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
  sc.add.rectangle(x, y - 10, 34, 20, 0x5a5a66).setStrokeStyle(4, 0x1c1420).setDepth(3);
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

EXT_ENTS.pad = (sc, x, y, e) => { const im = sc.add.image(x, y - 6, 'w4_pad').setDisplaySize(TILE * 1.4, 18).setDepth(3); (sc.pads = sc.pads || []).push({ x, y, to: e.to!, im }); const r = sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.25).setDepth(3); sc.tweens.add({ targets: r, alpha: 0.05, scaleX: 1.3, yoyo: true, repeat: -1, duration: 600 }); };
EXT_ENTS.padx = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.18).setDepth(3); };
export function updatePads(sc: LvScene, dt: number) {
  const p = sc.player; sc.padCd = Math.max(0, (sc.padCd || 0) - dt);
  for (const d of sc.pads || []) {
    if (sc.padCd > 0 || Math.abs(p.x - d.x) > 34 || Math.abs(p.y - d.y) > 14) continue;
    const to = sc.padTo && sc.padTo[d.to]; if (!to) continue;
    sc.padCd = 900; SFX.tone(400, 1200, 0.2, 'sine', 0.08); sc.cameras.main.flash(150, 200, 120, 255);
    p.setPosition(to.x, to.y - 10); p.setVelocity(0, 0); sc.cameras.main.centerOn(to.x, sc.cameras.main.midPoint.y);
  }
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
}
