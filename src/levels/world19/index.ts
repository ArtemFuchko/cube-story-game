// World 19 «Хелоуін» (levels 91-95). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, lightTexture) and adds two mechanics:
//  - the pumpkin lantern: touch the screen (or move the mouse) to aim its beam; sleeping ghosts in the beam wake up
//    and become steps for a moment, bats in the beam fall asleep;
//  - out of the body: ▼ sends the ghost out; it flies through stone and gates, enemies can't touch it, it presses the
//    blue ghost buttons that lift the gates; a candle over the sleeping body melts, then the ghost flies back.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/halloweenlevel.js → assets/w19_*).
import { CS, H, MOBS, ROWS, RUN, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvInput, LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import { W_LIGHT, bossBase, bossDown, clearShots, lightTexture, shoot, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import { COOP } from '../../online/coop';
import { makeTreasure } from '../world2/mechanics';
import type { LevelBuilder } from '../shared/builder';
import type { GameMob } from '../../engine/game';

WORLDS.push({ name: tr('Хелоуін') });
const W19 = ['w19_sky', 'w19_house', 'w19_soiltop', 'w19_soil', 'w19_ledge', 'w19_hay', 'w19_pbox', 'w19_stone', 'w19_boardtop', 'w19_board', 'w19_bricktop', 'w19_brick', 'w19_beam',
  'w19_door', 'w19_candy', 'w19_lantern', 'w19_gstep', 'w19_candle', 'w19_gbtn', 'w19_gate', 'w19_scare', 'w19_bat', 'w19_spider', 'w19_skel',
  'w19_king', 'w19_rollp', 'w19_vine', 'w19_vwarn'];
MODE_KEYS.push('lanImg', 'beamG', 'beamA', 'beamO', 'gsteps', 'ghostOn', 'ghostT', 'ghostBody', 'ghostCandle', 'ghostZ', 'ghostTail', 'ghostG', 'ghostBack', 'gDownHeld', 'gbtns', 'hgates', 'hwFx');
const PUMPKIN = { '#': ['w19_soiltop', 'w19_soil'], '=': 'w19_ledge', S: 'w19_stone', D: 'w19_soiltop', H: 'w19_hay', C: 'w19_soil' };
const HOUSE = { '#': ['w19_bricktop', 'w19_brick'], '=': 'w19_beam', S: 'w19_brick', D: 'w19_boardtop', H: 'w19_pbox', C: 'w19_board' };
const HW_LOOK = { tint: [0xffffff, 0xe8e0ff], haze: [0x1a1030, 0.22], lip: [0xffc870, 0.85] };
// studio pixels of tile-sized props (doors, steps, gates) → world: a studio tile is 96 px, a game tile 48
const HWS = TILE / 96;
const BEAM_LEN = 430, BEAM_SPREAD = 0.3, STEP_LIT_MS = 1400, GHOST_MS = 8000;

// ---------- mobs ----------
// pumpkin-head scarecrow: walks around its home; when the hero comes close it gets angry and runs at him
MOBS.scare = { tex: 'w19_scare', body: [125, 150, 70, 180], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; },
  upd(sc, m) {
    const p = sc.player, near = !sc.ghostOn && Math.abs(p.x - m.x) < 300 && Math.abs(p.y - m.y) < 120;
    if (near) m.dir = Math.sign(p.x - m.x) || m.dir;
    else if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.setVelocityX(m.dir * (near ? 135 : 55)); m.setFlipX(m.dir < 0);
    m.setFrame(near ? 4 + (Math.floor(sc.time.now / 120) % 2) : Math.floor(sc.time.now / 160) % 4);
  } };
// candy bat: flies in a wave around its home and swoops at the hero; in the lantern beam it falls asleep
MOBS.hbat = { tex: 'w19_bat', body: [110, 110, 90, 70], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'fly'; m.t = 1200; m.homeY = m.y - 20; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (inBeam(sc, m.x, m.y - 30)) { if (m.st !== 'sleep') SFX.tone(600, 300, 0.2, 'sine', 0.04); m.st = 'sleep'; m.t = 2500; }
    if (m.st === 'sleep') {
      m.harmless = true; m.setVelocity(0, 0); m.setFrame(3);
      if (m.t <= 0) { m.st = 'fly'; m.harmless = false; m.t = 1500; }
      return;
    }
    if (m.st === 'fly') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 170 - m.x) * 1.4, (m.homeY + Math.sin(t * 2.2 + m.ph) * 34 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(Math.floor(sc.time.now / 110) % 2);
      if (m.t <= 0 && !sc.ghostOn && Math.abs(p.x - m.x) < 320) { m.st = 'dive'; m.t = 800; const tx = p.x, ty = p.y - 50, d = Math.hypot(tx - m.x, ty - m.y) || 1; m.setVelocity((tx - m.x) / d * 400, (ty - m.y) / d * 400); m.setFlipX(tx < m.x); SFX.tone(1100, 700, 0.1, 'square', 0.03); }
    } else { m.setFrame(2); if (m.t <= 0) { m.st = 'fly'; m.t = 2000; } }
  } };
// spider on a thread: hangs high, drops down when the hero walks under it, climbs back up
MOBS.hspid = { tex: 'w19_spider', body: [110, 60, 80, 80], hp: 1, speed: 0, rate: 6,
  init(sc, m) {
    m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop();
    const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); m.topY = e.topY != null ? e.topY : m.y - TILE * 6; m.lowY = m.y; m.highY = m.topY + TILE * 2; m.y = m.highY; m.drop = 0;
    m.thread = sc.add.graphics().setDepth(7);
  },
  upd(sc, m, dt) {
    const p = sc.player, under = !sc.ghostOn && Math.abs(p.x - m.x) < 110;
    m.drop = Phaser.Math.Clamp(m.drop + (under ? 1 : -0.5) * dt / 600, 0, 1);
    m.setVelocity(0, (m.highY + (m.lowY - m.highY) * m.drop - m.y) * 6);
    m.setFrame(under ? 2 : Math.floor(sc.time.now / 200) % 2);
    m.thread!.clear(); m.thread!.lineStyle(2, 0xe8e8ff, 0.8); m.thread!.lineBetween(m.x, m.topY, m.x, m.y - 70);
  } };
// dancing skeleton: dances toward the hero; the first hit drops it into a pile of bones, it gets up again
MOBS.skel = { tex: 'w19_skel', body: [125, 150, 50, 170], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.pileT = 0; },
  onHit(sc: LvScene, m: GameMob) { if (m.hp > 0) { m.pileT = 1600; m.harmless = true; } },
  upd(sc, m, dt) {
    if (m.pileT > 0) { m.pileT -= dt; m.setVelocityX(0); m.setFrame(4); if (m.pileT <= 0) { m.harmless = false; sc.puff(m.x, m.y); } return; }
    const p = sc.player, near = !sc.ghostOn && Math.abs(p.x - m.x) < 380 && Math.abs(p.y - m.y) < 140;
    m.dir = near ? Math.sign(p.x - m.x) || 1 : (m.x < m.homeX - 120 ? 1 : m.x > m.homeX + 120 ? -1 : m.dir || 1);
    m.setVelocityX(m.dir * (near ? 80 : 45)); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / 140) % 4);
  } };

// ---------- 91: trick or treat. A door is a mob that can't be hurt: a hit knocks, the door opens: candies or a spider ----------
MOBS.hdoor = { tex: 'w19_door', body: [108, 250, 124, 200], hp: 99, speed: 0,
  init(sc, m) {
    const e = sc.spawnEnt || ({} as Partial<LvEntSpec>); m.v = e.v || 0; m.trick = !!e.trick; m.open = false; m.knockT = 0;
    m.body.setAllowGravity(false); m.noCollide = true; m.harmless = true; m.anims.stop(); m.setScale(HWS).setOrigin(0.5, 450 / 460).setDepth(3); m.homeY = m.y + 4; m.setFrame(m.v * 4);
  },
  onHit(sc: LvScene, m: GameMob) {
    m.hp = 99; if (m.open || m.knockT > 0) return;
    m.knockT = 500; SFX.tone(220, 160, 0.08, 'square', 0.06); sc.time.delayedCall(170, () => SFX.tone(220, 160, 0.08, 'square', 0.06));
  },
  upd(sc, m, dt) {
    m.setVelocity(0, 0); m.setPosition(m.homeX, m.homeY);
    if (m.open) { m.setFrame(m.v * 4 + 3); return; }
    if (m.knockT <= 0) { m.setFrame(m.v * 4); return; }
    m.knockT -= dt; m.setFrame(m.v * 4 + 1 + (Math.floor(sc.time.now / 60) % 2));
    if (m.knockT > 0) return;
    m.open = true; m.body.enable = false; SFX.play('check');
    if (m.trick) {
      sc.spawnEnt = { topY: m.y - 210 * HWS * 2 } as LvEntSpec; const s = sc.spawnMob('hspid', m.x + 10, m.y - 8); sc.spawnEnt = null; s.drop = 1;
    } else for (let i = 0; i < 4; i++) {
      // a static body doesn't follow a tween: move it once the candy has landed
      const d = sc.dias.create(m.x, m.y - 90, 'w19_candy', i).setScale(0.42); d.body.setCircle(30, 20, 0);
      sc.tweens.add({ targets: d, x: m.x - 75 + i * 50, duration: 420, delay: i * 80 });
      sc.tweens.add({ targets: d, y: m.y - 16, duration: 420, delay: i * 80, ease: 'Bounce.out', onComplete: () => d.active && d.refreshBody() });
    }
  } };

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
function inBeam(sc: LvScene, x: number, y: number) {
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
function ghostIn(sc: LvScene) {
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

// ---------- 91: Цукерка чи капость (a street of little houses: hit the doors to knock) ----------
function buildLevel91() {
  const b = mk(190), G = b.G;
  const door = (x: number, v: number, trick?: number) => b.ent('hdoor', x, G, { v, trick });
  b.ground(0, 40); b.ent('start', 3); b.gems(6, 9, 7); door(12, 0);
  b.ent('scare', 20); b.plat(22, 25, 5); b.gems(22, 25, 4); door(30, 1, 1); b.ent('check', 35); b.ent('hbat', 38, 4);
  b.ground(44, 96); door(48, 2); b.plat(52, 53, 8, 'H'); b.plat(53, 53, 7, 'H'); b.ent('chest', 56); door(62, 0, 1); b.ent('scare', 68); b.ent('check', 72);
  b.plat(76, 79, 5); b.ent('hbat', 78, 3); door(84, 1); b.ent('hspid', 90, G, { topY: 2 * TILE }); door(94, 2, 1);
  b.ground(100, 150); b.ent('check', 102); door(106, 0); b.ent('scare', 112); b.plat(116, 119, 5); b.gems(116, 119, 4); b.ent('chest', 118, 5);
  door(124, 1, 1); b.ent('hbat', 130, 4); door(136, 2); b.ent('scare', 142); b.plat(146, 146, 8, 'H'); b.plat(147, 147, 8, 'H'); b.plat(147, 147, 7, 'H');
  b.ground(154, 189); b.ent('check', 156); door(160, 0); b.ent('hspid', 166, G, { topY: 2 * TILE }); door(172, 1); b.gems(176, 180, 7); b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Цукерка чи капость') };
}

// ---------- 92: Ліхтар-гарбуз (wide pits and tall walls: only lit ghosts make a way) ----------
function buildLevel92() {
  const b = mk(200), G = b.G;
  const step = (x: number, row: number) => b.ent('gstep', x, row);
  b.ground(0, 18); b.ent('start', 3); b.gems(6, 9, 7);
  // pit 1: two steps at the same height, just aim ahead
  step(21, 8); step(25, 8); b.gems(21, 26, 7);
  b.ground(29, 50); b.ent('check', 31); b.ent('scare', 38);
  // a wall too tall to jump: a staircase of ghosts up, and down the other side
  b.col(46, 3, G - 1, 'S'); b.col(47, 3, G - 1, 'S'); step(41, 6); step(43, 3); b.gems(43, 44, 2);
  b.ent('hbat', 54, 4);
  // pit 2: three steps going up and down, the beam must move with the hero
  step(53, 7); step(57, 5); step(61, 7); b.gems(57, 58, 4);
  b.ground(65, 92); b.ent('check', 67); b.ent('chest', 72); b.plat(76, 79, 5); b.ent('hbat', 82, 4); b.ent('scare', 88);
  // a ledge high up with candies, only by the ghosts
  step(90, 6); b.plat(93, 97, 3); b.gems(93, 97, 2); b.ent('chest', 96, 3);
  b.ground(98, 99);
  // pit 3: long, four steps, a bat over it falls asleep in the beam
  step(102, 8); step(106, 7); step(110, 8); step(114, 7); b.ent('hbat', 110, 3);
  b.ground(118, 150); b.ent('check', 120); b.ent('scare', 128); b.col(136, 2, G - 1, 'S'); b.col(137, 2, G - 1, 'S'); step(130, 6); step(133, 3); b.gems(133, 134, 2);
  b.ent('hbat', 144, 4);
  step(153, 8); step(157, 6); step(161, 8); b.gems(157, 158, 5);
  b.ground(165, 199); b.ent('check', 167); b.ent('scare', 176); b.gems(182, 186, 7); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Ліхтар-гарбуз') };
}

// ---------- 93: Вийди з тіла (gates of bars: the ghost flies past and presses the blue button) ----------
// a gate: bars on rows G-3..G-1 with stone above them up to the top, so the body can't jump over
function gateAt(b: LevelBuilder, x: number, id: number) { b.col(x, 0, b.G - 4, 'S'); b.ent('hgate', x, b.G, { id }); }
function buildLevel93() {
  const b = mk(200), G = b.G;
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  gateAt(b, 16, 1); b.ent('gbtn', 19, G, { id: 1 }); b.gems(18, 22, 7);
  b.ent('check', 26); b.ent('scare', 32);
  // the button sits in a stone room: only the ghost gets in; the room is 4 rows tall, so the body jumps over it
  gateAt(b, 40, 2); b.col(44, 5, G - 1, 'S'); b.col(48, 5, G - 1, 'S'); b.plat(45, 47, 5, 'S'); b.ent('gbtn', 46, G, { id: 2 });
  b.ent('check', 52); b.ent('skel', 58); b.ent('hbat', 62, 4);
  // the button is up on a high ledge
  gateAt(b, 68, 3); b.plat(71, 74, 3); b.ent('gbtn', 72, 3, { id: 3 }); b.gems(71, 74, 2);
  b.ent('check', 78); b.ent('scare', 84); b.ent('chest', 88);
  // two gates, one button far ahead: fly fast before the candle melts
  gateAt(b, 94, 4); gateAt(b, 98, 4); b.ent('gbtn', 106, G, { id: 4 }); b.ent('skel', 103);
  b.ent('check', 110); b.ent('hspid', 116, G, { topY: TILE });
  gateAt(b, 122, 5); b.col(124, 0, G - 4, 'S'); b.col(125, 0, G - 4, 'S'); b.ent('gbtn', 127, G, { id: 5 });
  // the second wall has its own gate: the button for it is behind the first one
  gateAt(b, 126, 6); b.ent('gbtn', 121, 4, { id: 6 }); b.plat(120, 121, 4, 'S');
  b.ent('check', 132); b.ent('scare', 138); b.ent('skel', 146); b.ent('chest', 150);
  gateAt(b, 156, 7); b.col(160, 0, G - 4, 'S'); gateAt(b, 161, 8); b.ent('gbtn', 158, G, { id: 7 }); b.ent('gbtn', 165, 5, { id: 8 }); b.plat(164, 166, 5);
  b.ent('check', 170); b.gems(176, 182, 7); b.ent('hbat', 180, 4); b.ent('end', 192);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вийди з тіла') };
}

// ---------- 94: Горище і підвал (two tiers inside the house: the attic floor on row 4, the cellar below) ----------
function buildLevel94() {
  const b = mk(200), G = b.G, A = 4;
  // the attic floor (rows 4-5) is right above the cellar gates, so they need no stone over them
  const attic = (a: number, e: number) => { b.plat(a, e, A, 'D'); b.plat(a, e, A + 1, 'C'); };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  attic(10, 40); b.plat(6, 8, 7); b.ent('skel', 20); b.ent('hspid', 30, G, { topY: (A + 2) * TILE }); b.gems(22, 26, 7);
  b.ent('scare', 24, A); b.gems(14, 18, A - 1); b.ent('chest', 36, A);
  // attic gap: a lit ghost bridges it; the cellar below has a gate whose button is up in the attic
  b.ent('gstep', 41, A); b.ent('gstep', 43, A);
  attic(45, 80); b.ent('check', 47, A); b.ent('hbat', 56, 2); b.ent('hgate', 50, G, { id: 1 }); b.ent('gbtn', 60, A, { id: 1 });
  b.ent('skel', 66); b.ent('check', 70); b.gems(72, 76, 7);
  b.col(82, A + 2, G - 1, 'S'); b.col(83, A + 2, G - 1, 'S'); b.ent('gstep', 81, A); b.ent('gstep', 84, A - 1);
  attic(86, 120); b.ent('scare', 96, A); b.ent('chest', 104, A); b.ent('hbat', 110, 1);
  b.ent('hgate', 92, G, { id: 2 }); b.ent('gbtn', 99, G, { id: 2 }); b.ent('skel', 100); b.gems(94, 98, 7); b.ent('check', 106);
  b.ent('gstep', 121, A); b.ent('gstep', 124, A - 2); b.plat(127, 131, A - 2, '='); b.gems(127, 131, A - 3);
  attic(132, 170); b.ent('check', 134); b.ent('hspid', 140, G, { topY: (A + 2) * TILE }); b.ent('hgate', 146, G, { id: 3 }); b.ent('gbtn', 152, A, { id: 3 });
  b.ent('skel', 158); b.ent('scare', 160, A); b.ent('chest', 166, A); b.ent('check', 172);
  b.gems(176, 182, 7); b.ent('hbat', 184, 6); b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Горище і підвал') };
}

// ---------- 95: Гарбузовий Король (boss) ----------
// The arena is dark: only the lantern beam and a small glow around the hero show the king. He rolls pumpkins,
// makes vines whip up from the floor (a sprout shows where first) and at half health calls bats.
// A blue candle burns on his crown: while it burns he can't be hurt. The ghost blows it out: the king is dizzy, hit him.
function buildLevel95() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('scare', 18); b.ent('check', 26); b.plat(30, 33, 5); b.ent('chest', 31, 5); b.ent('hbat', 40, 4); b.ent('skel', 46);
  b.ent('check', 56); b.ent('gstep', 62, 6); b.plat(66, 69, 3); b.gems(66, 69, 2); b.ent('scare', 74); b.ent('chest', 82); b.ent('check', 90);
  b.ent('pking', 124);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Гарбузовий Король'), arena: { x0: 104, x1: 136, trigger: 106 } };
}
const PK_S = CS * 0.85;
EXT_ENTS.pking = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w19_king', 0).setScale(PK_S).setOrigin(0.5, 710 / 730).setDepth(8);
  k.body.setSize(300, 300).setOffset(200, 405); k.anims.stop(); k.harmless = true;
  bossBase(sc, k, { kind: 'pking', name: tr('ГАРБУЗОВИЙ КОРОЛЬ'), intro: tr('Гарбузовий Король!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => pkingUpdate(sc, k, dt, time);
  k.bossKill = () => { pkingClear(sc); bossDown(sc, k, tr('Короля переможено!')); };
  k.bossReset = () => { pkingClear(sc); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.dizzy = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
};
function pkingClear(sc: LvScene) { for (const o of sc.hwFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.hwFx = []; }
function hwFx(sc: LvScene, o: Phaser.GameObjects.Sprite) { (sc.hwFx = sc.hwFx || []).push(o); return o; }
function pkingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, gy = 9 * TILE;
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1600; k.cyc = 0; }
  // the candle: the ghost's head close to it blows it out
  const cx = k.x, cy = k.y - 360 * PK_S;
  if (!k.dizzy && sc.ghostOn && Math.abs(p.x - cx) < 70 && Math.abs(p.y - 60 - cy) < 90) {
    k.dizzy = 3600; k.dizzyHp = k.hp; k.state = 'dizzy'; k.setVelocity(0, 0); SFX.tone(800, 200, 0.4, 'sine', 0.06); sc.sparkle(cx, cy); ghostIn(sc);
  }
  if (k.dizzy > 0) {
    // three hits per blown candle, then he wakes up
    k.dizzy -= dt; if (k.hp <= k.dizzyHp - 3) k.dizzy = 0; k.setVelocityX(0); k.setFrame(3); k.x += Math.sin(time / 90) * 0.6;
    if (k.dizzy <= 0) { k.dizzy = 0; k.graceUntil = sc.time.now + 60; k.state = 'walk'; k.t = 1200; SFX.tone(300, 600, 0.3, 'sine', 0.05); }
    return;
  }
  k.graceUntil = sc.time.now + 60;
  const face = Math.sign(p.x - k.x) || -1;
  if (k.state === 'walk') {
    const tx = Phaser.Math.Clamp(p.x - face * 220, A.x0 * TILE + 140, A.x1 * TILE - 140);
    k.setVelocityX(Phaser.Math.Clamp((tx - k.x) * 1.2, -70, 70)); k.setFlipX(face > 0);
    k.setFrame(Math.floor(time / 450) % 2);
    if (k.t <= 0) {
      k.setVelocityX(0); const a = k.cyc++ % 3;
      if (a === 0 || a === 2) { k.state = 'throw'; k.t = 900; k.thrown = false; }
      else { k.state = 'vine'; k.t = k.ph2 ? 1700 : 1500; pkingVine(sc, k, p.x); if (k.ph2) pkingVine(sc, k, Phaser.Math.Clamp(p.x + face * 160, A.x0 * TILE + 40, A.x1 * TILE - 40), 300); }
      if (k.ph2 && a === 2 && sc.summoned.filter((m) => m.active && m.alive).length < 2) for (const d of [-1, 1]) { const m = sc.spawnMob('hbat', k.x + d * 120, gy - 5 * TILE); sc.summoned.push(m); }
    }
  } else if (k.state === 'throw') {
    k.setFrame(2); k.setVelocityX(0);
    if (!k.thrown && k.t < 500) {
      k.thrown = true; SFX.noise(0.15, 0.08, 500);
      const n = k.ph2 ? 2 : 1;
      for (let i = 0; i < n; i++) sc.time.delayedCall(i * 450, () => { if (!k.alive) return; shoot(sc, k.x + face * 90, gy - 22, face * (k.ph2 ? 240 : 200), 0, { key: 'w19_rollp', scale: CS * 0.8, life: 4000, hit: 24 }); sc.shots[sc.shots.length - 1].spin = true; });
    }
    if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 1300 : 1700; }
  } else if (k.state === 'vine') {
    k.setVelocityX(0); k.setFrame(Math.floor(time / 300) % 2);
    if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 1200 : 1600; }
  }
  // pumpkins stop at the arena walls
  for (const s of sc.shots || []) if (s.img.x < A.x0 * TILE + 10 || s.img.x > A.x1 * TILE - 10) s.life = 0;
}
// a sprout warns, then a vine whips up out of the floor
function pkingVine(sc: LvScene, k: GameMob, x: number, delay = 0) {
  const gy = 9 * TILE;
  sc.time.delayedCall(delay, () => {
    if (!k.alive) return;
    const w = hwFx(sc, sc.add.sprite(x, gy, 'w19_vwarn', 0).setOrigin(0.5, 180 / 200 * 1).setScale(CS).setDepth(7));
    sc.tweens.add({ targets: w, scaleY: CS * 1.2, yoyo: true, repeat: 3, duration: 110, onRepeat: () => w.setFrame(1) });
    sc.time.delayedCall(k.ph2 ? 700 : 900, () => {
      if (!w.active) return; w.destroy();
      const v = hwFx(sc, sc.add.sprite(x, gy + 200, 'w19_vine', 0).setOrigin(40 / 110, 350 / 360).setScale(CS).setDepth(13));
      SFX.noise(0.2, 0.1, 900); sc.cameras.main.shake(120, 0.004);
      sc.tweens.add({ targets: v, y: gy + 6, duration: 140, ease: 'Quad.out', onComplete: () => {
        const p = sc.player; if (Math.abs(p.x - x) < 40 && p.body.bottom > gy - 190) sc.hurt(p.x < x ? -1 : 1);
        v.setFrame(1); sc.tweens.add({ targets: v, y: gy + 220, delay: 450, duration: 260, onComplete: () => v.destroy() });
      } });
    });
  });
}

// ================= registry: world 19 =================
const hwLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W19, tiles: PUMPKIN, bg: [['w19_sky', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: HW_LOOK, mode: 'hallow', ...o });
defLevel(91, hwLevel({ name: tr('Цукерка чи капость'), build: buildLevel91, music: 'music_level1', winText: tr('Цукерок повне відерце!') }));
defLevel(92, hwLevel({ name: tr('Ліхтар-гарбуз'), build: buildLevel92, lantern: true, music: 'music_level2', winText: tr('Привиди допомогли!') }));
defLevel(93, hwLevel({ name: tr('Вийди з тіла'), build: buildLevel93, ghost: true, music: 'music_level3', winText: tr('Усі грати відкрито!') }));
defLevel(94, hwLevel({ name: tr('Горище і підвал'), build: buildLevel94, lantern: true, ghost: true, tiles: HOUSE, bg: [['w19_house', 0, 0.3]], music: 'music_level4', winText: tr('Будинок пройдено!') }));
defLevel(95, hwLevel({ name: tr('Гарбузовий Король'), build: buildLevel95, lantern: true, ghost: true, dark: true, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Хелоуін врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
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
    hwFx: Phaser.GameObjects.Sprite[];
    lanImg: Phaser.GameObjects.Sprite;
    gDownHeld: boolean;
    ghostBack: boolean;
    ghostOn: boolean;
    ghostT: number;
  }
  interface GameMob {
    dizzy: number;
    dizzyHp: number;
    drop: number;
    knockT: number;
    lowY: number;
    pileT: number;
    thrown: boolean;
    trick: boolean;
  }
}
