// World 19 mechanics: the lantern beam, ghost steps, the ghost walk out of the body, buttons and gates.
import { CS, H, ROWS, RUN, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvInput, LvScene } from '../shared/types';
import { W_LIGHT, clearShots, lightTexture, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import { COOP } from '../../online/coop';
import type { GameMob } from '../../engine/game';

MODE_KEYS.push('lanImg', 'beamG', 'beamA', 'beamO', 'gsteps', 'ghostOn', 'ghostT', 'ghostBody', 'ghostCandle', 'ghostZ', 'ghostTail', 'ghostG', 'ghostBack', 'gDownHeld', 'gbtns', 'hgates', 'hwFx');
// studio pixels of tile-sized props (doors, steps, gates) → world: a studio tile is 96 px, a game tile 48
export const HWS = TILE / 96;
const BEAM_LEN = 430, BEAM_SPREAD = 0.3, STEP_LIT_MS = 1400, GHOST_MS = 8000;

// ---------- the lantern and its beam ----------
// a finger that is not on the stick or a game button, or a mouse that moved lately, aims the lantern by hand
function aimPointer(sc: LvScene) {
  for (const ptr of sc.input.manager.pointers) {
    if (ptr === sc.stickPtr) continue;
    const mouse = !ptr.wasTouch && performance.now() - ptr.moveTime < 1500;
    if (!ptr.isDown && !mouse) continue;
    let onBtn = ptr.y < 70;
    for (const id in sc.btn) { const b = sc.btn[id]; if (b.visible && Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y) < b.r + 24) onBtn = true; }
    if (!onBtn) return ptr;
  }
  return null;
}
// without a hand aim the lantern turns by itself: to a bat that swoops, else to the next sleeping ghost ahead, else to any bat near
function autoAim(sc: LvScene, ox: number, oy: number, d: number) {
  let step: number[] | null = null, bat: number[] | null = null, sd = 1e9, bd = 1e9;
  for (const m of sc.mobs.getChildren()) if (m.type === 'hbat' && m.alive && m.st !== 'sleep') {
    const dx = m.x - ox, k = Math.hypot(dx, m.y - 30 - oy);
    if (m.st === 'dive' && k < 300) return [m.x, m.y - 30];
    if (dx * d > -20 && k < 330 && k < bd) { bd = k; bat = [m.x, m.y - 30]; }
  }
  for (const s of sc.gsteps || []) { const cx = s.x0 + TILE, dx = cx - ox; if (dx * d > 20 && Math.hypot(dx, s.y0 - oy) < BEAM_LEN - 40 && Math.abs(dx) < sd) { sd = Math.abs(dx); step = [cx, s.y0 + 8]; } }
  return step || bat;
}
export function inBeam(sc: LvScene, x: number, y: number) {
  if (!sc.beamO) return false;
  const dx = x - sc.beamO.x, dy = y - sc.beamO.y, d = Math.hypot(dx, dy);
  if (d > BEAM_LEN || d < 4) return false;
  return Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - sc.beamA)) < BEAM_SPREAD;
}
function lanternUpdate(sc: LvScene, time: number) {
  const p = sc.player, at = sc.ghostOn && sc.ghostBody ? sc.ghostBody : p, d = at.flipX ? -1 : 1;
  if (!sc.lanImg) sc.lanImg = sc.add.sprite(0, 0, 'w19_lantern', 0).setOrigin(0.5, 30 / 110).setScale(CS * 0.9).setDepth(11);
  if (!sc.beamG) sc.beamG = sc.add.graphics().setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
  const lx = at.x + d * 26, ly = at.y - 62;
  sc.lanImg.setPosition(lx, ly).setFrame(Math.floor(time / 130) % 2).setVisible(at.visible);
  const ox = lx, oy = ly + 24, ptr = aimPointer(sc);
  let want;
  if (ptr) { const w = ptr.positionToCamera(sc.cameras.main) as Phaser.Math.Vector2; want = Math.atan2(w.y - oy, w.x - ox); }
  else { const t = autoAim(sc, ox, oy, d); want = t ? Math.atan2(t[1] - oy, t[0] - ox) : d > 0 ? -0.35 : Math.PI + 0.35; }
  if (sc.beamA == null) sc.beamA = want;
  sc.beamA += Phaser.Math.Angle.Wrap(want - sc.beamA) * Math.min(1, (ptr ? 0.5 : 0.18));
  sc.beamO = { x: ox, y: oy };
  const g = sc.beamG; g.clear();
  for (const [k, a] of [[1, 0.13], [0.65, 0.12], [0.35, 0.12]]) {
    const s = BEAM_SPREAD * k, a0 = sc.beamA - s, a1 = sc.beamA + s;
    g.fillStyle(0xffc070, a); g.fillTriangle(ox, oy, ox + Math.cos(a0) * BEAM_LEN, oy + Math.sin(a0) * BEAM_LEN, ox + Math.cos(a1) * BEAM_LEN, oy + Math.sin(a1) * BEAM_LEN);
  }
  for (let i = 0; i < 6; i++) { const k = ((time / 2400 + i / 6) % 1) * BEAM_LEN, j = Math.sin(time / 300 + i * 2) * BEAM_SPREAD * 0.7; g.fillStyle(0xfff0c0, 0.5); g.fillRect(ox + Math.cos(sc.beamA + j) * k, oy + Math.sin(sc.beamA + j) * k, 3, 3); }
}

// sleeping ghost step: 2 tiles wide; solid only while lit (and a little after: it blinks before it fades)
EXT_ENTS.gstep = (sc, x, y, e) => {
  const x0 = e.x * TILE, y0 = e.row * TILE;
  const im = sc.add.sprite(x0, y0, 'w19_gstep', 0).setOrigin(10 / 210, 30 / 85).setScale(HWS).setDepth(4);
  const z = sc.add.zone(x0 + TILE, y0 + 10, TILE * 2, 20); sc.physics.add.existing(z, true);
  (sc.gsteps = sc.gsteps || []).push({ x0, y0, im, z, litT: 0 });
};
const onStep = (sc: LvScene, s: LvScene['gsteps'][number]) => { const b = sc.player.body; return b.touching.down && Math.abs(b.bottom - s.y0) < 6 && b.right > s.x0 && b.x < s.x0 + TILE * 2; };
function stepsUpdate(sc: LvScene, dt: number, time: number) {
  for (const s of sc.gsteps || []) {
    if (inBeam(sc, s.x0 + TILE * 0.2, s.y0 + 12) || inBeam(sc, s.x0 + TILE, s.y0 + 12) || inBeam(sc, s.x0 + TILE * 1.8, s.y0 + 12)) {
      if (s.litT <= 0) { SFX.tone(500, 900, 0.12, 'sine', 0.03); sc.sparkle(s.x0 + TILE, s.y0); }
      s.litT = STEP_LIT_MS;
    } else if (onStep(sc, s)) s.litT = Math.max(s.litT, 600);
    else s.litT = Math.max(0, s.litT - dt);
    const lit = s.litT > 0;
    s.im.setFrame(lit ? 1 + (Math.floor(time / 500) % 2) : 0).setAlpha(lit && s.litT < 500 && Math.floor(time / 90) % 2 ? 0.45 : 1);
    s.im.y = s.y0 + (lit ? Math.sin(time / 300 + s.x0) * 2 : 0);
  }
}

// ---------- out of the body ----------
EXT_ENTS.gbtn = (sc, x, y, e) => {
  const im = sc.add.sprite(x, y, 'w19_gbtn', 0).setOrigin(0.5, 130 / 140 * 1).setScale(HWS * 1.2).setDepth(3);
  (sc.gbtns = sc.gbtns || []).push({ x, y, im, id: e.id || 1, on: false });
};
// a gate of bars, 3 rows tall, with stone above it: the body can't pass until the ghost presses its button
EXT_ENTS.hgate = (sc, x, y, e) => {
  const x0 = e.x * TILE, im = sc.add.image(x0, y, 'w19_gate').setOrigin(0, 330 / 340).setScale(HWS).setDepth(4);
  const z = sc.add.zone(x0 + TILE / 2, y - TILE * 1.5, TILE, TILE * 3); sc.physics.add.existing(z, true);
  const gt = { im, z, id: e.id || 1, open: false };
  sc.physics.add.collider(sc.mobs, z, null!, m => !(m as GameMob).noCollide && !gt.open);
  (sc.hgates = sc.hgates || []).push(gt);
};
function ghostOut(sc: LvScene) {
  const p = sc.player;
  sc.ghostOn = true; sc.ghostT = GHOST_MS; sc.ghostBack = false;
  sc.ghostBody = sc.add.sprite(p.x, p.y, sc.ak + '_crawl', 0).setOrigin(0.5, 335 / 350).setScale(CS).setFlipX(p.flipX).setDepth(9);
  sc.ghostCandle = sc.add.sprite(p.x - (p.flipX ? -1 : 1) * 62, p.y, 'w19_candle', 0).setOrigin(0.5, 1).setScale(CS * 0.7).setDepth(9);
  sc.ghostZ = txt(sc, p.x + 20, p.y - 70, 'z', 20, '#d8d0ff', 4).setDepth(9);
  if (!sc.ghostTail) sc.ghostTail = sc.add.graphics().setDepth(10);
  if (!sc.ghostG) sc.ghostG = sc.add.graphics().setDepth(8);
  p.body.setAllowGravity(false); p.body.checkCollision.none = true; p.setVelocity(0, -160);
  p.setTint(0x9fd0ff); SFX.tone(300, 900, 0.35, 'sine', 0.06); sc.cameras.main.flash(120, 140, 200, 255);
}
export function ghostIn(sc: LvScene) {
  const p = sc.player, b = sc.ghostBody!; if (!sc.ghostOn || sc.ghostBack) return;
  sc.ghostBack = true; p.setVelocity(0, 0); SFX.tone(900, 300, 0.3, 'sine', 0.05);
  sc.tweens.add({ targets: p, x: b.x, y: b.y, duration: 350, ease: 'Sine.inOut', onComplete: () => ghostDone(sc) });
}
function ghostDone(sc: LvScene) {
  const p = sc.player;
  if (sc.ghostBody) p.setPosition(sc.ghostBody.x, sc.ghostBody.y);
  sc.ghostOn = false; sc.ghostBack = false;
  p.body.setAllowGravity(true); p.body.checkCollision.none = false; p.clearTint(); p.setCrop(); p.setAlpha(1); p.setVelocity(0, 0);
  for (const k of ['ghostBody', 'ghostCandle', 'ghostZ'] as const) { if (sc[k]) sc[k].destroy(); sc[k] = null; }
  if (sc.ghostTail) sc.ghostTail.clear(); if (sc.ghostG) sc.ghostG.clear();
}
// the ghost may not sink below the ground of its column (stone and gates it passes, the earth it doesn't)
function groundTop(sc: LvScene, x: number) {
  const c = Phaser.Math.Clamp(Math.floor(x / TILE), 0, sc.L.W - 1);
  for (let r = 1; r < ROWS; r++) if (sc.L.grid[r][c] === '#') return r * TILE;
  return WORLD_H - TILE;
}
function ghostMove(sc: LvScene, c: LvInput, dt: number) {
  const p = sc.player; if (sc.ghostBack) return;
  const vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
  p.setVelocityX(vx * RUN * 0.95); if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
  p.setVelocityY(c.jump ? -230 : 70);
  const top = 110, bottom = groundTop(sc, p.x) - 26;
  if (p.y < top) { p.y = top; p.setVelocityY(Math.max(0, p.body.velocity.y)); }
  if (p.y > bottom) { p.y = bottom; p.setVelocityY(Math.min(0, p.body.velocity.y)); }
  p.x = Phaser.Math.Clamp(p.x, 30, sc.L.W * TILE - 30);
  if (sc.bossOn && sc.L.arena) p.x = Phaser.Math.Clamp(p.x, sc.L.arena.x0 * TILE + 20, sc.L.arena.x1 * TILE - 20);
}
function ghostUpdate(sc: LvScene, dt: number, time: number) {
  const p = sc.player;
  for (const b of sc.gbtns || []) {
    b.im.setFrame(b.on ? 1 : 0);
    if (b.on || !sc.ghostOn || Math.abs(p.x - b.x) > 34 || Math.abs(p.y - b.y) > 90) continue;
    b.on = true; SFX.play('check'); sc.sparkle(b.x, b.y - 20);
    for (const g of sc.hgates || []) if (g.id === b.id && !g.open) { g.open = true; sc.tweens.add({ targets: g.im, y: g.im.y - TILE * 2.6, alpha: 0.35, duration: 700, ease: 'Sine.inOut' }); sc.cameras.main.shake(200, 0.004); }
  }
  if (!sc.ghostOn) return;
  // the ghost picks up gems too: its body has no collisions, so the usual overlap misses them, and some hang where only the ghost can fly
  for (const d of sc.dias.getChildren()) if (d.active && Math.abs(d.x - p.x) < 34 && Math.abs(d.y - (p.y - 50)) < 50) { if (sc.coop && d.eid != null) COOP.send({ k: 'g', i: d.eid }); d.destroy(); sc.gems += d.value || 1; sc.hud(); sc.sparkle(d.x, d.y); SFX.play('gem'); }
  p.inv = 200; p.setAlpha(0.72);
  const fr = p.frame, cut = fr.height * 0.76; p.setCrop(0, 0, fr.width, cut);
  // a wavy sheet under the cropped body: wide at the waist, its tip trails behind
  const d = p.flipX ? -1 : 1, tg = sc.ghostTail, wy = p.y - (fr.height * p.originY - cut) * p.scaleY - 4, wv = Math.sin(time / 160) * 5, pts: number[][] = [];
  for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push([p.x - 22 + 44 * k, wy]); }
  pts.push([p.x + 22 - d * 4, wy + 22], [p.x + d * 2, wy + 34 + wv], [p.x - d * 16, wy + 30 - wv], [p.x - d * 30, wy + 46 + wv], [p.x - d * 24, wy + 20], [p.x - 22, wy + 14]);
  tg.clear(); tg.fillStyle(0xd8ecff, 0.8); tg.lineStyle(3, 0x1c1420, 0.8);
  tg.beginPath(); tg.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) tg.lineTo(q[0], q[1]); tg.closePath(); tg.fillPath(); tg.strokePath();
  if (!sc.ghostBack) sc.ghostT -= dt;
  const k = Math.max(0, sc.ghostT / GHOST_MS);
  sc.ghostCandle!.setFrame(Math.min(4, Math.floor((1 - k) * 5))).setAlpha(k < 0.2 && Math.floor(time / 120) % 2 ? 0.5 : 1);
  sc.ghostZ!.y = sc.ghostBody!.y - 70 + Math.sin(time / 300) * 6;
  const g = sc.ghostG; g.clear(); g.lineStyle(4, 0x8ac8ff, 0.5);
  const bx = sc.ghostBody!.x, by = sc.ghostBody!.y - 50, gx = p.x, gy = p.y - 60, mx = (bx + gx) / 2, my = Math.max(by, gy) + 40;
  g.beginPath(); g.moveTo(bx, by);
  for (let i = 1; i <= 16; i++) { const t = i / 16, x = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * mx + t * t * gx, y = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * my + t * t * gy; g.lineTo(x, y); }
  g.strokePath();
  if (sc.ghostT <= 0) ghostIn(sc);
}

// ---------- the world mode: plain, lantern, ghost or both (LV.lantern, LV.ghost); dark for the boss ----------
MODES.hallow = {
  create(sc) {
    sc.ghostOn = false; sc.beamA = null!;   // no aim yet: the first lantern frame sets it
    // the player is made after the entities, so its colliders with steps and gates are added here
    for (const st of sc.gsteps || []) sc.physics.add.collider(sc.player, st.z, null!, () => st.litT > 0 && !sc.ghostOn && sc.player.body.velocity.y >= -10 && sc.player.body.bottom <= st.y0 + 16);
    for (const gt of sc.hgates || []) sc.physics.add.collider(sc.player, gt.z, null!, () => !sc.ghostOn && !gt.open);
    if (sc.LV.dark) { lightTexture(sc); const w = sc.scale.width; sc.dark = sc.add.renderTexture(0, 0, w + 4, H).setOrigin(0).setScrollFactor(0).setDepth(50); sc.lightImg = sc.make.image({ key: W_LIGHT, add: false }).setOrigin(0.5); sc.coneG = sc.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options); }
  },
  move(sc, c, dt, time, onGround) {
    const edge = c.down && !sc.gDownHeld; sc.gDownHeld = c.down;
    if (!sc.LV.ghost) return false;
    if (sc.ghostOn) { if (edge && !sc.ghostBack) ghostIn(sc); else ghostMove(sc, c, dt); return true; }
    if (edge && onGround && !sc.respawning) { ghostOut(sc); return true; }
    return false;
  },
  attack(sc) { return !!sc.ghostOn; },
  anim(sc, want) { if (sc.ghostOn && !/_hurt$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    if (!sc.bossOn) updateShots(sc, dt);
    for (const s of sc.shots || []) if (s.spin) s.img.angle += s.vx * dt / 120;
    if (sc.LV.lantern) { lanternUpdate(sc, time); stepsUpdate(sc, dt, time); }
    if (sc.LV.ghost) ghostUpdate(sc, dt, time);
    if (sc.dark) {
      const cam = sc.cameras.main, rt = sc.dark, p = sc.player, put = (x: number, y: number, r: number) => { sc.lightImg.setScale(r * 2 / 256); rt.erase(sc.lightImg, x - cam.scrollX, y - cam.scrollY); };
      rt.clear(); rt.fill(0x080616, sc.won ? 0 : 0.8);
      put(p.x, p.y - 60, 120); if (sc.ghostBody) put(sc.ghostBody.x, sc.ghostBody.y - 60, 90);
      if (sc.beamO) {
        const cg = sc.coneG, o = sc.beamO, a0 = sc.beamA - BEAM_SPREAD, a1 = sc.beamA + BEAM_SPREAD, L = BEAM_LEN + 40;
        cg.clear(); cg.fillStyle(0xffffff, 1); cg.fillTriangle(o.x - cam.scrollX, o.y - cam.scrollY, o.x - cam.scrollX + Math.cos(a0) * L, o.y - cam.scrollY + Math.sin(a0) * L, o.x - cam.scrollX + Math.cos(a1) * L, o.y - cam.scrollY + Math.sin(a1) * L);
        rt.erase(cg, 0, 0);
      }
    }
  },
  respawn(sc) {
    clearShots(sc);
    if (sc.ghostOn) { sc.tweens.killTweensOf(sc.player); ghostDone(sc); }
    for (const s of sc.gsteps || []) s.litT = 0;
  },
};

declare module '../../engine/game' {
  interface Game {
    beamA: number;
    beamG: Phaser.GameObjects.Graphics;
    beamO: { x: number; y: number; };
    gbtns: { x: number; y: number; im: Phaser.GameObjects.Sprite; id: string | number; on: boolean; }[];
    ghostBody: Phaser.GameObjects.Sprite | null;
    ghostCandle: Phaser.GameObjects.Sprite | null;
    ghostG: Phaser.GameObjects.Graphics;
    ghostTail: Phaser.GameObjects.Graphics;
    ghostZ: Phaser.GameObjects.Text | null;
    gsteps: { x0: number; y0: number; im: Phaser.GameObjects.Sprite; z: Phaser.GameObjects.Zone; litT: number; }[];
    hgates: { im: Phaser.GameObjects.Image; z: Phaser.GameObjects.Zone; id: string | number; open: boolean; }[];
    lanImg: Phaser.GameObjects.Sprite;
    gDownHeld: boolean;
    ghostBack: boolean;
    ghostOn: boolean;
    ghostT: number;
  }
}
