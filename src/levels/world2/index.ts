// World 2 «Ніч» (levels 6-10). Art: 2d-video engine/worlds2.js → assets/w2_*.
import { CS, GRAV, H, JUMP, MOBS, RUN, SFX, SUPER_MAX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import { W_LIGHT, bossBase, bossDown, clearShots, lightTexture, lightning, mountUp, shoot, stompCheck, updateShots } from '../shared/combat';
import { topInset, txt } from '../../ui/ui';
import type { GameMob } from '../../engine/game';

// ================= world 2: Ніч =================
WORLDS.push({ name: tr('Ніч') });

// ---------- 6: Нічне зомбі-село (mode night) ----------
function buildLevel6() {
  const b = mk(170), G = b.G;
  b.ground(0, 16); b.ent('start', 3); b.gems(6, 8, 7); b.ent('lamp', 10, 7); b.ent('zombie', 14);
  b.ground(20, 38); b.ent('torch', 21); b.ent('house', 26); b.ent('zdoor', 27); b.plat(31, 34, 6); b.gems(32, 33, 5); b.ent('chest', 33, 6); b.ent('skeleton', 36);
  b.pool(39, 41, 'L');
  b.ground(42, 62); b.ent('torch', 43); b.ent('house', 48); b.ent('zdoor', 49); b.ent('zriser', 53); b.ent('jspider', 57); b.gems(59, 60, 7); b.ent('archer', 61, 6); b.plat(60, 62, 6);
  b.pool(63, 66, 'W'); b.plat(64, 65, 7); b.ent('d', 64, 6);
  b.ground(67, 90); b.ent('torch', 68); b.ent('lamp', 72, 6); b.ent('mutant', 76); b.ent('house', 80); b.ent('zdoor', 81); b.ent('chest', 85); b.ent('zriser', 88);
  b.ground(94, 118); b.plat(96, 98, 7); b.plat(100, 102, 5); b.gems(101, 102, 4); b.ent('torch', 95); b.ent('zombie', 99); b.ent('skeleton', 105); b.ent('house', 108); b.ent('zdoor', 109); b.ent('zriser', 113); b.ent('chest', 116);
  b.pool(119, 121, 'L');
  b.ground(122, 169); b.ent('torch', 123); b.ent('house', 128); b.ent('zdoor', 129); b.ent('mutant', 133); b.ent('zombie', 137); b.ent('archer', 141, 6); b.plat(140, 142, 6); b.ent('torch', 146);
  b.ent('zriser', 150); b.ent('zriser', 154); b.ent('skeleton', 157); b.gems(159, 161, 7); b.ent('end', 165);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Нічне село') };
}
EXT_ENTS.torch = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(2); g.fillStyle(0x1c1420, 1); g.fillRect(x - 7, y - 78, 14, 78); g.fillStyle(0x7a4a2a, 1); g.fillRect(x - 4, y - 76, 8, 74);
  const fl = sc.add.circle(x, y - 86, 12, 0xffb02a).setStrokeStyle(4, 0x1c1420).setDepth(3).setScale(0.5).setAlpha(0.5);
  const L = { x, y: y - 86, r: 60, lit: false }; (sc.lights2 = sc.lights2 || []).push(L);
  const f = { setFrame(n: number) { if (!n || L.lit) return; L.lit = true; L.r = 230; fl.setScale(1).setAlpha(1).setFillStyle(0xffd23f); sc.tweens.add({ targets: fl, scaleY: 1.3, yoyo: true, repeat: -1, duration: 220 }); } };
  sc.checks.push({ x, y, f, on: false });
};
EXT_ENTS.lamp = (sc, x, y) => { const c = sc.add.rectangle(x, y - 20, 22, 28, 0xffe27a).setStrokeStyle(4, 0x1c1420).setDepth(2); (sc.lights2 = sc.lights2 || []).push({ x, y: y - 20, r: 140, lit: true }); sc.tweens.add({ targets: c, alpha: 0.75, yoyo: true, repeat: -1, duration: 700 }); };
EXT_ENTS.house = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(1), w = 4 * TILE, h = 3 * TILE, x0 = x - w / 2;
  g.fillStyle(0x1c1420, 1); g.fillRect(x0 - 4, y - h - 4, w + 8, h + 4); g.fillStyle(0x6a5a50, 1); g.fillRect(x0, y - h, w, h);
  g.fillStyle(0x1c1420, 1); g.fillTriangle(x0 - 24, y - h + 2, x0 + w + 24, y - h + 2, x, y - h - 110); g.fillStyle(0x7a3a30, 1); g.fillTriangle(x0 - 14, y - h - 4, x0 + w + 14, y - h - 4, x, y - h - 96);
  for (const wx of [x0 + 22, x0 + w - 62]) { g.fillStyle(0x1c1420, 1); g.fillRect(wx - 4, y - h + 26, 48, 44); g.fillStyle(0xffd86a, 1); g.fillRect(wx, y - h + 30, 40, 36); (sc.lights2 = sc.lights2 || []).push({ x: wx + 20, y: y - h + 48, r: 90, lit: true }); }
};
EXT_ENTS.zdoor = (sc, x, y, e, ei) => {
  const d = sc.add.rectangle(x - 12, y - 46, 44, 92, 0x4a2a1a).setStrokeStyle(5, 0x1c1420).setDepth(2).setOrigin(0.5);
  (sc.doors = sc.doors || []).push({ x, y, d, done: false, ei: ei! });   // the level passes every entity its index
};
function makeBonfire(sc: LvScene, x: number, y: number) {
  const f = sc.add.sprite(x, y + 6, 'w2_bonfire').setOrigin(0.5, 1).setScale(0.62).setDepth(3).play('w_bonfire');
  (sc.lights2 = sc.lights2 || []).push({ x, y: y - 60, r: 300, lit: true });
  txt(sc, x, y - 190, tr('Багаття!'), 18, '#ffd23f', 5).setDepth(3);
  return f;
}
MODES.night = {
  create(sc) {
    lightTexture(sc); const w = sc.scale.width;
    sc.dark = sc.add.renderTexture(0, 0, w + 4, H).setOrigin(0).setScrollFactor(0).setDepth(50);
    sc.lightImg = sc.make.image({ key: W_LIGHT, add: false }).setOrigin(0.5);
    sc.nightAlpha = 0.88;
  },
  update(sc, dt, time) {
    const cam = sc.cameras.main, rt = sc.dark, p = sc.player, w = sc.scale.width; if (!rt) return;
    if (sc.won && !sc.dawn) { sc.dawn = true; sc.tweens.add({ targets: sc, nightAlpha: 0, duration: 1500 }); }
    rt.clear(); if (sc.nightAlpha <= 0.01) return; rt.fill(0x060a26, sc.nightAlpha);
    const li = sc.lightImg, put = (x: number, y: number, r: number) => { const sx = x - cam.scrollX, sy = y - cam.scrollY; if (sx < -r || sx > w + r) return; li.setScale(r * 2 / 256); rt.erase(li, sx, sy); };
    put(p.x, p.y - 60, 190 + Math.sin(time / 120) * 6);
    for (const L of sc.lights2 || []) put(L.x, L.y, L.r * (L.lit ? 1 + Math.sin(time / 90 + L.x) * 0.04 : 1));
    if (sc.partner && sc.partner.active) put(sc.partner.x, sc.partner.y - 60, 170);
    // zombies burst out of the houses as the hero comes near
    for (const d of sc.doors || []) if (!d.done && Math.abs(p.x - d.x) < 330) {
      d.done = true; sc.tweens.add({ targets: d.d, scaleX: 0.1, duration: 200 }); SFX.play('ready');
      const m = sc.spawnMob('zombie', d.x - 12, d.y); m.cid = 1000 + d.ei; m.setAlpha(0); m.stun = 500; sc.tweens.add({ targets: m, alpha: 1, duration: 300 });
    }
  },
};

// ---------- 7: Підводний острів (mode swim) ----------
function buildLevel7() {
  const b = mk(180, 10);
  b.ground(0, 179, '#', 10);
  b.ent('start', 3, 10); b.gems(6, 9, 6); b.ent('vent', 12, 10); b.ent('crab', 16, 10);
  b.col(20, 0, 4); b.col(20, 8, 9); b.gems(20, 20, 6); b.ent('jelly', 24, 5); b.ent('chest', 27, 10);
  b.ceil(30, 40, 3, 'S'); b.ground(30, 40, '#', 8); b.gems(32, 38, 6); b.ent('drowned', 44, 10); b.ent('vent', 47, 10);
  b.col(52, 0, 6); b.ent('jelly', 56, 7); b.ent('jelly', 60, 3); b.gems(58, 58, 8); b.ent('airck', 63, 6);
  b.ground(66, 72, '#', 7); b.ent('crab', 69, 7); b.ent('chest', 71, 7); b.ent('vent', 76, 10); b.col(80, 4, 9); b.gems(80, 80, 2);
  b.ent('jelly', 84, 4); b.ent('jelly', 88, 8); b.ent('drowned', 90, 10); b.ceil(93, 104, 5, 'S'); b.gems(95, 102, 8); b.ent('vent', 99, 10);
  b.ent('airck', 108, 4); b.col(112, 0, 3); b.col(112, 7, 9); b.ent('jelly', 116, 5); b.ent('crab', 118, 10); b.ent('jelly', 122, 3); b.ent('chest', 124, 10); b.ent('vent', 127, 10);
  b.col(131, 0, 5); b.col(136, 5, 9); b.gems(133, 134, 8); b.ent('drowned', 140, 10); b.ent('jelly', 144, 6); b.ent('jelly', 148, 2); b.ent('vent', 151, 10);
  b.ent('airck', 155, 5); b.ceil(158, 168, 4, 'S'); b.ground(158, 168, '#', 8); b.gems(159, 167, 6); b.ent('jelly', 172, 5); b.ent('end', 176, 10);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Підводний острів') };
}
MOBS.jelly = { tex: 'w2_jelly', body: [40, 30, 70, 80], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setOrigin(0.5, 0.5); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.play('w_jelly'); },
  upd(sc, m) { const t = sc.time.now / 1000; m.y = m.homeY + Math.sin(t * 1.4 + m.ph) * 50; m.x = m.homeX + Math.sin(t * 0.6 + m.ph) * 30; m.setVelocity(0, 0); } };
EXT_ENTS.vent = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(2); g.fillStyle(0x1c1420, 1); g.fillRect(x - 30, y - 18, 60, 18); g.fillStyle(0xff7a1a, 1); g.fillRect(x - 24, y - 14, 48, 10);
  (sc.vents = sc.vents || []).push({ x, y, t: 0 });
};
MODES.swim = {
  create(sc) {
    const p = sc.player; p.body.setAllowGravity(false); sc.air = 100; sc.airHurtT = 0; sc.strokeT = 0;
    sc.add.rectangle(-200, 0, 6000, H, 0x2a8ad0, 0.16).setOrigin(0).setScrollFactor(0).setDepth(48);
    const top = topInset(); sc.airG = sc.add.graphics().setScrollFactor(0).setDepth(101); sc.airY = 58 + top;
    sc.airIcon = txt(sc, 26, sc.airY, '◯', 18, '#c8ffff', 4).setScrollFactor(0).setDepth(101);
    sc.mobs.getChildren().forEach(m => { if (m.type === 'drowned' || m.type === 'crab') m.body.setGravityY(-GRAV * 0.4); });
    sc.banner(tr('Шукай бульбашки повітря!'), 22);
  },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    sc.strokeT -= dt;
    let vy = p.body.velocity.y + 300 * dt / 1000; vy = Math.min(vy, 150);
    if (c.jump && sc.strokeT <= 0) { vy = -340; sc.strokeT = sc.jumpHeld ? 380 : 160; SFX.tone(500, 800, 0.08, 'sine', 0.05); bubbleAt(sc, p.x, p.y - 80); }
    if (c.down) vy = 260;
    if (p.y < 110) { p.y = 110; if (vy < 0) vy = 0; }
    p.setVelocity(vx * RUN * 0.8, vy);
    if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    return true;
  },
  update(sc, dt, time) {
    const p = sc.player; if (sc.won) return;
    let refill = false;
    for (const v of sc.vents || []) {
      v.t -= dt; if (v.t <= 0 && Math.abs(v.x - p.x) < 900) { v.t = 260; bubbleAt(sc, v.x + Phaser.Math.Between(-16, 16), v.y - 20, true); }
      if (Math.abs(p.x - v.x) < 46 && p.y < v.y + 4) refill = true;
    }
    sc.air = Phaser.Math.Clamp(sc.air + (refill ? 45 : -4.2) * dt / 1000, 0, 100);
    if (sc.air <= 0) { sc.airHurtT -= dt; if (sc.airHurtT <= 0) { sc.airHurtT = 1600; sc.hurt(0); sc.banner(tr('Повітря! До бульбашок!'), 20); } }
    if (time % 900 < dt) bubbleAt(sc, p.x + p.facing * 20, p.y - 100);
    const g = sc.airG, k = sc.air / 100, x = 46, y = sc.airY; g.clear();
    g.fillStyle(0x1c1420, 0.8); g.fillRoundedRect(x - 4, y - 10, 168, 20, 8); g.fillStyle(k < 0.25 ? 0xff6a5a : 0x7af6ff, 1); g.fillRoundedRect(x, y - 6, 160 * k, 12, 5);
    sc.airIcon.setAlpha(k < 0.25 && Math.floor(time / 200) % 2 ? 0.3 : 1);
  },
  respawn(sc) { sc.air = 100; },
};
export function bubbleAt(sc: LvScene, x: number, y: number, big?: number | boolean) {
  const c = sc.add.circle(x, y, big ? Phaser.Math.Between(7, 12) : Phaser.Math.Between(4, 7)).setStrokeStyle(3, 0xd8ffff, 0.9).setDepth(9);
  sc.tweens.add({ targets: c, y: y - (big ? 420 : 160), x: x + Phaser.Math.Between(-20, 20), alpha: 0.2, duration: big ? 1800 : 1100, onComplete: () => c.destroy() });
}
export function makeTreasure(sc: LvScene, x: number, y: number) {
  const c = sc.add.image(x, y - 34, 'chest1').setScale(1.8).setDepth(3);
  sc.tweens.add({ targets: c, y: c.y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  txt(sc, x, y - 150, tr('Скарб!'), 18, '#ffd23f', 5).setDepth(3);
  return c;
}

// ---------- 8: Павуча втеча (mode chase) ----------
function buildLevel8() {
  const b = mk(210), G = b.G;
  b.ceil(0, 209, 0);
  b.ground(0, 16); b.ent('start', 5); b.gems(9, 11, 7);
  b.ground(19, 34); b.ent('slime', 26); b.gems(22, 23, 7); b.ceil(29, 32, 6); b.gems(30, 31, 8);
  b.ground(37, 52); b.ent('jspider', 42); b.plat(46, 47, 7, 'S'); b.ent('d', 47, 6); b.ent('check', 50);
  b.ground(55, 59); b.ground(62, 80); b.ent('spider', 66); b.ent('hspider', 70); b.ceil(73, 77, 6); b.gems(74, 76, 8); b.ent('slime', 79);
  b.ground(84, 100); b.plat(87, 88, 7, 'S'); b.plat(90, 91, 5, 'S'); b.gems(90, 91, 4); b.ent('jspider', 95); b.ent('check', 99);
  b.ground(103, 106); b.ground(109, 112); b.ground(115, 132); b.ent('spider', 119); b.ent('spider', 123); b.ceil(126, 130, 6); b.ent('d', 128, 8);
  b.ground(136, 150); b.ent('golem', 141); b.plat(144, 146, 6, 'S'); b.gems(144, 146, 5); b.ent('check', 149);
  b.ground(153, 158); b.ground(161, 178); b.ent('hspider', 165); b.ent('jspider', 170); b.ceil(173, 176, 6); b.ent('slime', 177);
  b.ground(181, 209); b.gems(184, 187, 7); b.ent('end', 203);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Павуча втеча') };
}
MODES.chase = {
  create(sc) {
    const cam = sc.cameras.main, w = sc.scale.width; cam.stopFollow(); sc.chaseX = 0; sc.chaseV = sc.LV.chaseSpeed || 165;
    const sw = sc.swarm = sc.add.container(0, 0).setDepth(30);
    const sh = sc.add.graphics(); for (let i = 0; i < 12; i++) { sh.fillStyle(0x0c0614, 0.8 - i * 0.065); sh.fillRect(i * 12, 0, 12, WORLD_H); } sw.add(sh);
    for (let i = 0; i < 7; i++) {
      const s = sc.add.sprite(30 + (i % 2) * 36, 60 + i * 78, sc.LV.swarmTex || 'spider_walk').setScale(CS * (0.8 + (i % 3) * 0.15)).play(sc.LV.swarmAnim || 'spider_walk');
      s.anims.setProgress(i / 7); if (sc.LV.swarmTint) s.setTint(sc.LV.swarmTint); sw.add(s);
    }
    sc.banner(sc.LV.chaseText || tr('Тікай! Павуки позаду!'), 26);
    sc.chaseWait = 1200;
  },
  update(sc, dt, time) {
    const cam = sc.cameras.main, p = sc.player, w = sc.scale.width, maxX = sc.L.W * TILE - w;
    if (!sc.won) { if (sc.chaseWait > 0) sc.chaseWait -= dt; else sc.chaseX = Math.min(maxX, sc.chaseX + sc.chaseV * dt / 1000); }
    cam.scrollX = sc.chaseX; sc.swarm.x = sc.chaseX; (sc.swarm.list as (Phaser.GameObjects.Graphics | Phaser.GameObjects.Sprite)[]).forEach((s, i) => { if (s.y != null && i) s.y = 60 + (i - 1) * 78 + Math.sin(time / 200 + i) * 8; });
    if (sc.won) return;
    if (p.x < sc.chaseX + 100 && !sc.respawning) { sc.hurt(1); p.x = sc.chaseX + 150; p.setVelocityX(320); }
    if (p.x > sc.chaseX + w - 50) p.x = sc.chaseX + w - 50;
    stompCheck(sc, dt);
  },
  respawn(sc) { sc.chaseX = Math.max(0, sc.spawn.x - 260); sc.chaseWait = 1000; },
};

// ---------- 9: Лавовий серфінг (mode surf) ----------
function buildLevel9() {
  const b = mk(170), G = b.G;
  b.ground(0, 13); b.ent('start', 3); b.gems(5, 7, 7); b.ent('surfrock', 11);
  b.pool(14, 155, 'L', G + 1);
  const pil = [24, 37, 52, 69, 83, 101, 118, 134, 146];
  for (const x of pil) b.ent('pillar', x, G, { h: x % 3 ? 2 : 1 });
  for (const [x, r] of [[20, 7], [30, 5], [44, 6], [58, 5], [75, 7], [91, 5], [108, 6], [125, 5], [140, 6]]) b.gems(x, x + 1, r);
  for (const x of [33, 62, 95, 128]) b.ent('strider', x, G);
  for (const x of [47, 79, 113, 150]) b.ent('mgolem', x, G);
  for (const x of [41, 88, 121]) b.ent('fireb', x, G);
  for (const x of [56, 104]) b.ent('airck', x, G - 2);
  b.ground(156, 169); b.ent('end', 165);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Лавовий серфінг') };
}
MOBS.surfrock = { tex: 'n4_rock', body: [10, 10, 80, 80], hp: 1, speed: 0,
  init(sc, m) { m.harmless = true; m.setOrigin(0.5, 1).setScale(1.1); m.body.setSize(80, 80).setOffset(10, 10); m.anims.stop(); sc.surfRock = m; sc.rockHome = { x: m.x, y: m.y }; }, upd(sc, m) { m.setVelocityX(0); } };
MOBS.strider = { tex: 'w2_strider', body: [30, 20, 90, 140], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setDepth(6); m.setScale(CS * 1.4); m.rider = sc.add.sprite(m.x, m.y, 'n4_pigw_walk').setScale(CS * 0.85).setDepth(6).play('pigw_walk'); m.surfY = 10 * TILE + 34; m.y = m.surfY; },
  upd(sc, m) { const near = Math.abs(sc.player.x - m.x) < 700; m.setVelocity(near ? -70 : 0, 0); m.y = m.surfY; m.setFlipX(false); } };
MOBS.mgolem = { tex: 'w2_mgolem', body: [50, 20, 110, 120], hp: 3, speed: 0, rate: 5,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setDepth(4).setScale(CS * 1.6); m.y = 10 * TILE + 60; m.throwT = 1200 + Math.random() * 1000; },
  upd(sc, m, dt) {
    m.setVelocity(0, 0); const p = sc.player, dx = p.x - m.x; m.setFlipX(dx > 0);
    if (Math.abs(dx) < 650 && dx < 200) { m.throwT -= dt; if (m.throwT <= 0) { m.throwT = 2300; const T = 1.1, vx = (p.x + 120 - m.x) / T, vy = (p.y - 80 - (m.y - 150) - 0.5 * 900 * T * T) / T; shoot(sc, m.x, m.y - 150, vx, vy, { key: 'n4_fireball', anim: 'fireb', scale: 0.45, g: 900, life: 2600, hit: 30 }); SFX.play('swing'); } }
  } };
EXT_ENTS.pillar = (sc, x, y, e) => {
  const h = e.h || 2, top = y - h * TILE;
  for (let i = 0; i < h + 1; i++) sc.add.image(x, top + i * TILE + TILE / 2, 'n4_basalt').setDisplaySize(TILE, TILE).setDepth(4);
  (sc.pillars2 = sc.pillars2 || []).push({ x, top, h, hit: false });
};
MODES.surf = {
  create(sc) {
    sc.lavaStart = 14 * TILE; sc.shore = 156 * TILE; sc.riding = false; sc.boardOn = false; sc.surfY = 10 * TILE + 6; sc.surfV = 0;
    sc.board = sc.add.image(0, 0, 'w2_surf').setScale(1).setDepth(9).setVisible(false);
    sc.banner(tr('Вдар камінь, щоб зіштовхнути його в лаву!'), 20);
  },
  move(sc, c, dt, time, onGround) {
    if (!sc.riding) return false;
    const p = sc.player;
    sc.surfVY += GRAV * dt / 1000;
    if (c.jump && !sc.jumpHeld && sc.onBoard) { sc.surfVY = -JUMP * 0.95; sc.onBoard = false; SFX.play('jump'); }
    if (!c.jump && sc.surfVY < -200) sc.surfVY *= 0.85;
    p.setVelocity(sc.surfV * (sc.catchK || 1) + ((c.right ? 1 : 0) - (c.left ? 1 : 0)) * 90, sc.surfVY);
    if (p.y >= sc.surfY && sc.surfVY >= 0) { p.y = sc.surfY; sc.surfVY = 0; sc.onBoard = true; p.setVelocityY(0); }
    p.facing = 1; p.setFlipX(false);
    return true;
  },
  anim(sc, want) { if (sc.riding && sc.onBoard && /_(run|idle|up|down)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    const p = sc.player;
    // the rock got knocked: it slides into the lava and becomes the board
    if (!sc.boardOn && sc.surfRock && !sc.surfRock.alive) {
      sc.boardOn = true; sc.board.setVisible(true).setPosition(sc.lavaStart + 60, sc.surfY - 60).setAngle(-30);
      sc.tweens.add({ targets: sc.board, y: sc.surfY + 14, angle: 0, duration: 500, ease: 'Bounce.out' }); SFX.play('check'); sc.banner(tr('Стрибай на камінь!'), 24);
      sc.rockBackT = 5000;
    }
    // a new rock appears 5 s after the old one was knocked down (in case the ride did not start)
    if (sc.boardOn && !sc.riding && sc.surfRock && !sc.surfRock.alive && (sc.rockBackT -= dt) <= 0) newSurfRock(sc);
    if (sc.boardOn && !sc.riding && !sc.won) {
      if (Math.abs(p.x - sc.board.x) < 80 && p.y > sc.surfY - 60 && p.y < sc.surfY + 30 && p.body.velocity.y >= 0) startSurf(sc);
    }
    if (sc.riding) {
      sc.board.setPosition(p.x, sc.surfY + 14 + Math.sin(time / 120) * 2);
      if (time % 60 < dt) { const c = sc.add.circle(sc.board.x - 80, sc.surfY + 16, Phaser.Math.Between(5, 10), 0xffb02a, 0.9).setDepth(8); sc.tweens.add({ targets: c, x: c.x - 40, y: c.y - 20, alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
      for (const pl of sc.pillars2 || []) if (!pl.hit && Math.abs(p.x - pl.x) < 40 && p.y > pl.top + 10) { pl.hit = true; sc.hurt(-1); sc.cameras.main.shake(150, 0.01); }
      if (p.x > sc.shore + 20) endSurf(sc);
    }
    for (const m of sc.mobs.getChildren()) if (m.rider) { if (!m.active || !m.alive) { sc.tweens.add({ targets: m.rider, alpha: 0, y: m.rider.y - 40, duration: 300 }); m.rider = null; } else m.rider.setPosition(m.x + 4, m.y - 150).setFlipX(true); }
    updateShots(sc, dt);
  },
  respawn(sc) {
    clearShots(sc);
    if (sc.spawn.x <= sc.lavaStart && sc.surfRock && !sc.surfRock.alive) { if (sc.riding) endSurf(sc); newSurfRock(sc); }
    if (sc.spawn.x > sc.lavaStart && sc.spawn.x < sc.shore) { sc.player.setPosition(sc.spawn.x, sc.surfY); startSurf(sc); }
    else if (sc.riding) endSurf(sc);
    (sc.pillars2 || []).forEach((pl) => { if (pl.x > sc.player.x) pl.hit = false; });
  },
};
function newSurfRock(sc: LvScene) {
  sc.boardOn = false; sc.board.setVisible(false); const h = sc.rockHome;
  const m = sc.spawnMob('surfrock', h.x, h.y); m.setAlpha(0); sc.tweens.add({ targets: m, alpha: 1, duration: 300 }); sc.puff(h.x, h.y);
}
function startSurf(sc: LvScene) {
  sc.riding = true; sc.onBoard = true; sc.surfVY = 0; sc.surfV = 250; sc.board.setVisible(true);
  sc.player.body.setAllowGravity(false); sc.hazards.getChildren().forEach(h => (h.body as Phaser.Physics.Arcade.StaticBody).enable = false);
  sc.banner(tr('Серфінг!'), 30);
}
function endSurf(sc: LvScene) {
  sc.riding = false; sc.surfV = 0; sc.player.body.setAllowGravity(true); sc.board.setVisible(false);
  sc.hazards.getChildren().forEach(h => (h.body as Phaser.Physics.Arcade.StaticBody).enable = true);
}

// ---------- 10: Політ на Фантомі + Грозовий Король (mode fly) ----------
function buildLevel10() {
  const b = mk(240), G = b.G;
  b.ground(0, 12, '#'); b.ent('start', 3); b.gems(5, 7, 7); b.ent('phantom', 10, G);
  for (const [x, r] of [[20, 4], [28, 7], [36, 3], [46, 6], [58, 2], [66, 8], [80, 5], [92, 3], [104, 7], [118, 4], [130, 6], [146, 3], [160, 7], [172, 5], [186, 4]]) b.gems(x, x + 2, r);
  for (const [x, r] of [[25, 5], [40, 3], [54, 7], [70, 4], [86, 6], [99, 2], [112, 5], [124, 8], [138, 4], [152, 6], [166, 3], [180, 7]]) b.ent('phant', x, r);
  for (const [x, r] of [[33, 2], [61, 8], [76, 1], [95, 7], [109, 3], [134, 8], [157, 2], [176, 8]]) b.ent('tcloud', x, r);
  for (const x of [64, 128]) b.ent('airck', x, 7);
  b.ent('stormking', 225, 5);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Політ на Фантомі'), arena: { x0: 204, x1: 232, trigger: 208 } };
}
MOBS.phant = { tex: 'w2_phantom', body: [260, 160, 200, 80], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setScale(0.42).setOrigin(0.5, 0.6); m.play('w_phantom'); m.homeY = m.y - 20; m.ph = Math.random() * 6; m.setFlipX(true); },
  upd(sc, m, dt) { const p = sc.player, t = sc.time.now / 1000; if (Math.abs(p.x - m.x) > 900) { m.setVelocity(0, 0); return; } m.setVelocity(-90, (p.y - 60 - m.y) * 0.9 + Math.sin(t * 3 + m.ph) * 60); m.setFlipX(true); } };
EXT_ENTS.tcloud = (sc, x, y) => {
  const c = sc.add.container(x, y).setDepth(6); for (let k = 0; k < 4; k++) c.add(sc.add.ellipse((k - 1.5) * 40, (k % 2) * -14, 90, 60, k % 2 ? 0x46446e : 0x3a3860).setStrokeStyle(4, 0x1c1420));
  const z = sc.add.graphics(); c.add(z); (sc.tclouds = sc.tclouds || []).push({ x, y, c, z, t: Math.random() * 1500 });
};
EXT_ENTS.phantom = (sc, x, y) => {
  const s = sc.add.sprite(x, y - 70, 'w2_phantom').setScale(0.5).setDepth(9).play('w_phantom'); sc.mount = s; sc.tweens.add({ targets: s, y: s.y - 14, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  txt(sc, x, y - 190, tr('Сідай на Фантома!'), 18, '#9ff6ff', 5).setDepth(3);
};
EXT_ENTS.stormking = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w2_stormking').setScale(0.62).setDepth(12).setOrigin(0.5, 0.65);
  k.body.setAllowGravity(false); k.noCollide = true; k.body.setSize(300, 140).setOffset(110, 150); k.play('w_stormking');
  bossBase(sc, k, { kind: 'storm', name: tr('ГРОЗОВИЙ КОРОЛЬ'), intro: tr('Грозовий Король!'), hp: 26, noPillars: true, anim: 'w_stormking' });
  k.bossUpdate = (dt: number, time: number) => stormKingUpdate(sc, k, dt, time);
  k.bossKill = () => { bossDown(sc, k, tr('Перемога над Грозовим Королем!')); };
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.clearTint(); k.setVisible(true).setAlpha(1); k.body.enable = true; };
};
function stormKingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, ph2 = k.hp <= k.maxHp / 2;
  if (ph2 && !k.ph2) { k.ph2 = true; sc.banner(tr('Король розлютився!'), 26); }
  k.t -= dt; updateShots(sc, dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'float'; k.t = 1600; k.cyc = 0; }
  if (k.state === 'float') {
    const cam = sc.cameras.main, tx = Math.min(A.x1 * TILE - 180, cam.scrollX + sc.scale.width - 170), ty = Phaser.Math.Clamp(p.y - 40, 110, WORLD_H - 140);   // hover at the right edge of the visible screen (phones are narrower than the arena)
    k.setVelocity((tx - k.x) * 1.5, (ty - k.y) * 1.2 + Math.sin(time / 300) * 40);
    if (k.t <= 0) {
      k.cyc++; const aim = Math.atan2(p.y - 60 - k.y, p.x - k.x);
      if (k.cyc % 3 === 0) { k.state = 'storm'; k.t = 1400; for (let i = -1; i <= 1; i++) lightning(sc, p.x + i * 130, 900 + Math.abs(i) * 200); sc.banner(tr('Блискавки!'), 22); }
      else if (ph2 && k.cyc % 3 === 1) { k.state = 'dive'; k.t = 900; k.tx = p.x; k.ty = p.y - 60; SFX.play('ready'); k.setTint(0xfff07a); }
      else { k.t = ph2 ? 1100 : 1500; for (const da of ph2 ? [-0.25, 0, 0.25] : [0]) shoot(sc, k.x - 60, k.y, Math.cos(aim + da) * 330, Math.sin(aim + da) * 330, { r: 16, col: 0xfff07a, hit: 22 }); SFX.play('swing'); }
    }
  } else if (k.state === 'storm') { k.setVelocity(0, Math.sin(time / 200) * 40); if (k.t <= 0) { k.state = 'float'; k.t = 1200; } }
  else if (k.state === 'dive') {
    if (k.t > 500) k.setVelocity(0, 0); else k.setVelocity((k.tx - k.x) * 4, (k.ty - k.y) * 4);
    if (k.t <= 0) { k.clearTint(); k.state = 'float'; k.t = 1400; }
  }
  k.setFlipX(p.x > k.x);
  // never leave the arena (stays on screen)
  const cm = sc.cameras.main; k.x = Phaser.Math.Clamp(k.x, Math.max(A.x0 * TILE + 120, cm.scrollX + 100), Math.min(A.x1 * TILE - 80, cm.scrollX + sc.scale.width - 90)); k.y = Phaser.Math.Clamp(k.y, 90, WORLD_H - 90);
}
MODES.fly = {
  create(sc) { sc.flying = false; sc.flyV = sc.LV.flySpeed || 190; sc.flyX = 0; },
  move(sc, c, dt) {
    if (!sc.flying) return false;
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0), vy = (c.down ? 1 : 0) - (c.jump ? 1 : 0);
    const base = sc.bossOn || sc.won || sc.bossSeen ? 0 : sc.flyV * (sc.catchK || 1);   // catchK: co-op catch-up
    p.setVelocity(base + vx * 240, vy * 270);
    if (p.y < 110) { p.y = 110; if (vy < 0) p.setVelocityY(0); } if (p.y > WORLD_H - 40) { p.y = WORLD_H - 40; if (vy > 0) p.setVelocityY(0); }
    if (vx) { p.facing = vx; p.setFlipX(vx < 0); } else if (!sc.bossOn) { p.facing = 1; p.setFlipX(false); }
    return true;
  },
  anim(sc, want) {
    if (!sc.flying) return;
    if (!sc.gliding && sc.flourishUntil > sc.time.now && !/_hurt$/.test(want)) return sc.ak + '_attack';
    if (/_(run|idle|up|down|crawl|slide)$/.test(want)) return sc.ak + '_idle';
  },
  // riding the Phantom the attack button makes it shoot small white orbs (same damage as a hit), so you fight from afar
  attack(sc) {
    if (!sc.flying || sc.gliding) return false;
    if ((sc.orbCd || 0) > sc.time.now) return true; sc.orbCd = sc.time.now + 260;
    const p = sc.player, d = p.facing || 1, o = sc.add.circle(sc.mount.x + d * 150, sc.mount.y + 6, 11, 0xffffff).setStrokeStyle(4, 0x9ff6ff).setDepth(15);
    (sc.orbs = sc.orbs || []).push({ o, vx: d * 720, life: 1300 }); SFX.play('swing');
    return true;
  },
  update(sc, dt, time) {
    const p = sc.player, cam = sc.cameras.main, w = sc.scale.width;
    for (const b of sc.orbs || []) {
      b.life -= dt; b.o.x += b.vx * dt / 1000;
      for (const m of sc.mobs.getChildren()) {
        if (!m.alive || !m.body || !m.body.enable || b.life <= 0) continue;
        if (b.o.x > m.body.x - 8 && b.o.x < m.body.right + 8 && b.o.y > m.body.y - 8 && b.o.y < m.body.bottom + 8) { if (!m.isBoss || sc.bossOn) { sc.damage(m, 1, Math.sign(b.vx)); sc.sparkle(b.o.x, b.o.y); sc.charge = Math.min(SUPER_MAX, sc.charge + (m.isBoss ? 0.5 : 1)); sc.hud(); } b.life = 0; }
      }
      if (b.life <= 0) b.o.destroy();
    }
    if (sc.orbs) sc.orbs = sc.orbs.filter((b) => b.life > 0);
    if (!sc.flying && sc.mount && Math.abs(p.x - sc.mount.x) < 70 && Math.abs(p.y - (sc.mount.y + 30)) < 90) mountUp(sc);
    if (sc.flying) {
      // the hero sits in the Phantom: legs cropped off, the Phantom's body drawn in front of the hips
      if (!sc.gliding) {
        if (p.low) sc.setLowBody(false);
        const fr = p.frame, SE = { c: 0.72, dx: 0, dy: -66 }; p.setCrop(0, 0, fr.width, fr.height * SE.c);
        sc.mount.setPosition(p.x + SE.dx * (p.flipX ? -1 : 1), p.y + SE.dy).setFlipX(p.flipX).setDepth(11);
        // a little show while riding: now and then the hero does their move (sword wave, trident up, a sip of coffee…), no effect on the game
        sc.flourishT = (sc.flourishT == null ? 3000 : sc.flourishT) - dt;
        if (sc.flourishT <= 0 && p.hurtT <= 0) { sc.flourishT = Phaser.Math.Between(3500, 6000); sc.flourishUntil = time + 520; p.play(sc.ak + '_attack', true); }
      } else sc.mount.setPosition(p.x - 14 * (p.flipX ? -1 : 1), p.y - 6).setFlipX(p.flipX).setDepth(11);
      if (sc.bossOn && !sc.bossSeen) { sc.bossSeen = true; cam.startFollow(p, true, 0.12, 0.1, 0, 60); }
      if (!sc.bossOn && !sc.won && !sc.bossSeen) {
        sc.flyX = Math.min(sc.L.W * TILE - w, Math.max(sc.flyX, Math.min(sc.flyX + sc.flyV * (sc.catchK || 1) * dt / 1000, p.x - 140)));
        cam.scrollX = sc.flyX;
        if (p.x < sc.flyX + 50) p.x = sc.flyX + 50; if (p.x > sc.flyX + w - 70) p.x = sc.flyX + w - 70;
        sc.stormT = (sc.stormT || 2200) - dt; if (sc.stormT <= 0 && sc.LV.storm !== false) { sc.stormT = Phaser.Math.Between(1700, 2600); lightning(sc, sc.flyX + w * Phaser.Math.FloatBetween(0.45, 0.9)); }
      }
    }
    for (const t of sc.tclouds || []) {
      t.t -= dt; const on = t.t < 500; if (t.t <= 0) t.t = 2200;
      t.z.clear(); if (on) { t.z.lineStyle(6, 0xfff6a0, 1); t.z.beginPath(); t.z.moveTo(-30, 20); t.z.lineTo(-6, 50); t.z.lineTo(-24, 70); t.z.lineTo(10, 110); t.z.strokePath(); }
      if (Math.abs(p.x - t.x) < 80 && Math.abs(p.y - 50 - t.y) < 60 + (on ? 50 : 0)) sc.hurt(p.x < t.x ? -1 : 1);
    }
    if (!sc.bossOn) updateShots(sc, dt);
  },
  respawn(sc) { clearShots(sc); if (sc.mount && sc.spawn.x > 14 * TILE) { sc.player.setPosition(sc.spawn.x, 260); mountUp(sc, true); sc.flyX = Math.max(0, sc.spawn.x - 200); } },
};

defLevel(6, { name: tr('Нічне село'), build: buildLevel6, mode: 'night', medal: [110, 160, 220],
  bg: [['w2_nsky', 0, 0.03], ['bg_hills', 0, 0.2], ['bg_village', -70, 0.45]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level1', goal: 'custom', makeGoal: makeBonfire, winText: tr('Ніч минула!'),
  look: { tint: [0xffffff, 0x4a5888, 0x3a4878], haze: [0x0a0c30, 0.3], lip: [0xb8d8ff, 0.8] } });
defLevel(7, { name: tr('Підводний острів'), build: buildLevel7, mode: 'swim', medal: [120, 170, 230],
  bg: [['w2_sea', 0, 0.03], ['w2_kelp', 0, 0.3]], tiles: { '#': ['i2_sandtop', 'i2_sand'], '=': 'i2_rock', S: 'i2_rock', D: 'i2_sand', H: 'i2_sand', C: 'i2_rock' },
  water: ['i2_water', 'water2'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Скарб знайдено!'), ckTile: 'i2_rock',
  look: { tint: [0xffffff, 0xd8f0ff], haze: [0x0a3a70, 0.18], lip: [0xfff4c0, 0.9] } });
defLevel(8, { name: tr('Павуча втеча'), build: buildLevel8, mode: 'chase', medal: [70, 85, 110],
  bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'c3_scaffold', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
  water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Павуки відстали!'), lazy: [],
  look: { tint: [0x8a8e9c, 0x6a6e80], haze: [0x05060c, 0.34], lip: [0xb8f07a, 0.95] } });
defLevel(9, { name: tr('Лавовий серфінг'), build: buildLevel9, mode: 'surf', medal: [75, 95, 130],
  bg: [['n4_sky', 0, 0.03], ['n4_far', 0, 0.12], ['n4_mid', 0, 0.35]], tiles: { '#': ['n4_racktop', 'n4_rack'], '=': 'n4_basalt', S: 'n4_brick', D: 'n4_racktop', H: 'n4_rack' },
  lava: ['n4_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Лаву подолано!'),
  look: { tint: [0xb08a80, 0x9a6a60, 0x7a4a46], haze: [0x2a0604, 0.34], lip: [0xffc070, 0.95] } });
defLevel(10, { name: tr('Політ на Фантомі'), build: buildLevel10, mode: 'fly', medal: [100, 140, 190],
  bg: [['w2_storm', 0, 0.03], ['w2_clouds', 0, 0.3]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_stone', S: 'k5_stone', D: 'k5_stone', H: 'k5_stone' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'custom', winText: tr('Гроза минула!'), ckTile: 'k5_stone',
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'n4_portal').setOrigin(0.5, 0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xb8f0ff); txt(sc, x, 120, tr('Додому!'), 18, '#9ff6ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xc8c8e0], haze: [0x1a1838, 0.12], lip: [0xe4ecff, 0.95] } });

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    air: number;
    airG: Phaser.GameObjects.Graphics;
    airIcon: Phaser.GameObjects.Text;
    airY: number;
    board: Phaser.GameObjects.Image;
    dark: Phaser.GameObjects.RenderTexture;
    doors: { x: number; y: number; d: Phaser.GameObjects.Rectangle; done: boolean; ei: number }[];
    lightImg: Phaser.GameObjects.Image;
    lights2: { x: number; y: number; r: number; lit: boolean; }[];
    orbs: { o: Phaser.GameObjects.Arc; vx: number; life: number; }[];
    pillars2: { x: number; top: number; h: number; hit: boolean; }[];
    swarm: Phaser.GameObjects.Container;
    tclouds: { x: number; y: number; c: Phaser.GameObjects.Container; z: Phaser.GameObjects.Graphics; t: number; }[];
    vents: { x: number; y: number; t: number; }[];
    boardOn: boolean;
    dawn: boolean;
    flourishUntil: number;
    lavaStart: number;
    nightAlpha: number;
    onBoard: boolean;
    orbCd: number;
    rockBackT: number;
    rockHome: { x: number; y: number; };
    shore: number;
    stormT: number;
    surfRock: GameMob;
    surfV: number;
    surfVY: number;
    surfY: number;
  }
  interface GameMob {
    surfY: number;
  }
}
