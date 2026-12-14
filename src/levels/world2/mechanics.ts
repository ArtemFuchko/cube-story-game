// World 2 mechanics: night with lights and zombie houses, swim with air, spider chase, lava surf, flying on the Phantom.
import { CS, GRAV, H, JUMP, RUN, SFX, SUPER_MAX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { W_LIGHT, clearShots, lightTexture, lightning, mountUp, stompCheck, updateShots } from '../shared/combat';
import { topInset, txt } from '../../ui/ui';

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
export function makeBonfire(sc: LvScene, x: number, y: number) {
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

MODES.chase = {
  create(sc) {
    const cam = sc.cameras.main; cam.stopFollow(); sc.chaseX = 0; sc.chaseV = sc.LV.chaseSpeed || 165;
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

EXT_ENTS.tcloud = (sc, x, y) => {
  const c = sc.add.container(x, y).setDepth(6); for (let k = 0; k < 4; k++) c.add(sc.add.ellipse((k - 1.5) * 40, (k % 2) * -14, 90, 60, k % 2 ? 0x46446e : 0x3a3860).setStrokeStyle(4, 0x1c1420));
  const z = sc.add.graphics(); c.add(z); (sc.tclouds = sc.tclouds || []).push({ x, y, c, z, t: Math.random() * 1500 });
};
EXT_ENTS.phantom = (sc, x, y) => {
  const s = sc.add.sprite(x, y - 70, 'w2_phantom').setScale(0.5).setDepth(9).play('w_phantom'); sc.mount = s; sc.tweens.add({ targets: s, y: s.y - 14, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  txt(sc, x, y - 190, tr('Сідай на Фантома!'), 18, '#9ff6ff', 5).setDepth(3);
};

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
    shore: number;
    stormT: number;
    surfV: number;
    surfVY: number;
    surfY: number;
  }
}
