// World 18 «Римляни» (levels 86-90). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, updatePlats, bossBase, bossDown, makeTreasure)
// and adds: aqueduct sluices that the sword opens and closes (water turns mill wheels, lifts go up, waterfalls stop),
// the testudo squad (hold ▼ to raise the shields against arrows, keep them forward against rams), a two-lane chariot race,
// roofs and tunnels with Roman foes, and the boss Bronze Colossus who gets stuck in the arena hatches.
// No word hints: only colours, icons and animation. Art is baked in the studio (2d-video engine/romelevel.js → assets/w18_*).
import { CS, JUMP, MOBS, ROWS, RUN, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvEntSpec, LvInput, LvLevel, LvScene } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, stompCheck } from '../shared/combat';
import { makeTreasure } from '../world2/mechanics';
import { updatePlats } from '../world4/mechanics';
import type { GameMob } from '../../engine/game';

WORLDS.push({ name: tr('Римляни') });
const W18 = ['w18_sky', 'w18_mid', 'w18_circus', 'w18_arena', 'w18_stonetop', 'w18_stone', 'w18_brick', 'w18_road', 'w18_rooftop',
  'w18_marble', 'w18_capital', 'w18_chantop', 'w18_chandry', 'w18_arch', 'w18_tufa', 'w18_grate', 'w18_asandtop', 'w18_asand', 'w18_hatch',
  'w18_hatchopen', 'w18_track', 'w18_finish', 'w18_sluice', 'w18_pour', 'w18_wheel', 'w18_lift', 'w18_legion', 'w18_shield', 'w18_arrow', 'w18_ram', 'w18_chariot',
  'w18_rivalb', 'w18_rivalg', 'w18_cones', 'w18_laurel', 'w18_amphora', 'w18_goose', 'w18_dummy', 'w18_catapult', 'w18_melon', 'w18_splat', 'w18_lion', 'w18_boss',
  'w18_disc', 'w18_wave'];
MODE_KEYS.push('aq', 'ts', 'rc', 'rcRiv', 'rmFx', 'rmAmph', 'csHatch');
const ROME = { '#': ['w18_stonetop', 'w18_stone'], '=': 'w18_marble', D: 'w18_capital', H: 'w18_brick', C: 'w18_arch', I: 'w18_chandry', G: 'w18_grate' };
const ROME_LOOK = { tint: [0xffffff, 0xffffff], haze: [0xf0d8b0, 0.05], lip: [0xfff0c8, 0.9] };
const RM_GY = 9 * TILE;
// a baked sprite with the origin the studio gave it (feet or centre), at the character scale
function rmSpr(sc: LvScene, x: number, y: number, key: string, f = 0, k = 1) {
  const m = (sc.cache.json.get('man') || {})[key] || { ox: 0.5, oy: 0.5 };
  return sc.add.sprite(x, y, key, f).setOrigin(m.ox, m.oy).setScale(CS * k);
}
// one swing of the sword hits a thing at (x, y) once
function rmHit(sc: LvScene, obj: object, x: number, y: number, rx = 64, ry = 90) {
  const p = sc.player; if (p.attacking <= 0 || !p.hitSet || p.hitSet.has(obj)) return false;
  if (Math.abs(p.x + (p.facing || 1) * 50 - x) < rx && Math.abs(p.y - 65 - y) < ry) { p.hitSet.add(obj); return true; }
  return false;
}
// the ordinary walk and jump, for the modes that read ▼ themselves (so it does not start a slide)
function rmWalk(sc: LvScene, c: LvInput, onGround: boolean, k = 1) {
  const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
  p.setVelocityX(vx * RUN * k * (p.attacking > 0 && onGround ? 0.35 : 1));
  if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
  if (c.jump && onGround && !sc.jumpHeld) { p.setVelocityY(-JUMP); sc.jumpHeld = true; SFX.play('jump'); sc.puff(p.x, p.y); }
  if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
}
const rmGem = (sc: LvScene, x: number, y: number) => { const d = sc.dias.create(x, y, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); };
function rmShards(sc: LvScene, x: number, y: number, col: number) {
  for (let i = 0; i < 5; i++) {
    const r = sc.add.rectangle(x + Phaser.Math.Between(-14, 14), y + Phaser.Math.Between(-14, 14), 12, 9, i % 2 ? col : 0x8a5e32).setStrokeStyle(3, 0x1c1420).setDepth(12);
    sc.tweens.add({ targets: r, x: r.x + Phaser.Math.Between(-80, 80), y: r.y - Phaser.Math.Between(20, 70), angle: Phaser.Math.Between(-200, 200), alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => r.destroy() });
  }
}

// ---------- foes ----------
// goose: waddles near home; when the hero comes close it honks, then runs at him and nips
MOBS.goose = { tex: 'w18_goose', body: [60, 100, 120, 100], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.st = 'walk'; m.t = 0; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 300 && Math.abs(p.y - m.y) < 120, now = sc.time.now; m.t -= dt;
    if (m.st === 'walk') {
      if (m.x < m.homeX - 110) m.dir = 1; else if (m.x > m.homeX + 110) m.dir = -1;
      if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
      m.setVelocityX(m.dir * 55); m.setFrame(Math.floor(now / 140) % 4);
      if (near && m.t <= 0) { m.st = 'honk'; m.t = 520; m.dir = Math.sign(dx) || m.dir; SFX.tone(520, 380, 0.12, 'square', 0.05); }
    } else if (m.st === 'honk') { m.setVelocityX(0); m.setFrame(4 + (Math.floor(now / 110) % 2)); if (m.t <= 0) { m.st = 'run'; m.t = 1300; } }
    else { if (m.body.blocked.left || m.body.blocked.right) m.t = 0; m.setVelocityX(m.dir * 230); m.setFrame(6 + (Math.floor(now / 80) % 2)); if (m.t <= 0) { m.st = 'walk'; m.t = 1000; } }
    m.setFlipX(m.dir < 0);
  } };
// training dummy: hops at the hero on its post and swings its wooden sword (a short wind-up first)
MOBS.dummy = { tex: 'w18_dummy', body: [60, 110, 90, 260], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.hopT = 400; m.st = 'idle'; m.t = 0; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 340 && Math.abs(p.y - m.y) < 140, ground = m.body.blocked.down; m.hopT -= dt; m.t -= dt;
    if (near) m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0);
    if (m.st === 'wind') { m.setVelocityX(0); m.setFrame(1); if (m.t <= 0) { m.st = 'hit'; m.t = 280; SFX.tone(900, 300, 0.08, 'square', 0.05);
      if (Math.abs(dx) < 110 && Math.sign(dx) === m.dir && Math.abs(p.y - m.y) < 100) sc.hurt(m.dir); } return; }
    if (m.st === 'hit') { m.setFrame(2); if (m.t <= 0) { m.st = 'idle'; m.hopT = 700; } return; }
    m.setFrame(0);
    if (ground) { m.setVelocityX(0); if (near && Math.abs(dx) < 100) { m.st = 'wind'; m.t = 700; } else if (near && m.hopT <= 0) { m.hopT = 650; m.setVelocity(m.dir * 140, -260); } }
  } };
// mini catapult: stands still and lobs melons at the spot where the hero is; a shadow grows where one lands
MOBS.catapult = { tex: 'w18_catapult', body: [90, 150, 140, 120], hp: 2, speed: 0, rate: 4,
  init(sc, m) { m.anims.stop(); m.t = 1200 + Math.random() * 800; m.st = 'load'; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.setVelocityX(0); m.t -= dt; m.setFlipX(dx > 0);
    if (m.st === 'load') { m.setFrame(0); if (m.t <= 0 && Math.abs(dx) < 720 && Math.abs(dx) > 70) { m.st = 'wind'; m.t = 360; SFX.tone(240, 160, 0.2, 'sawtooth', 0.03); } }
    else if (m.st === 'wind') { m.setFrame(1); if (m.t <= 0) { m.st = 'shot'; m.t = 500; rmMelon(sc, m.x + (dx > 0 ? 40 : -40), m.y - 90, p.x); } }
    else { m.setFrame(2); if (m.t <= 0) { m.st = 'load'; m.t = 3200; } }
  } };
function rmMelon(sc: LvScene, x: number, y: number, tx: number) {
  const gy = sc.groundBelow(tx, sc.player.y - 40), T = 1.05, G = 1200, vx = (tx - x) / T, vy = (gy - 20 - y) / T - 0.5 * G * T;
  const im = rmSpr(sc, x, y, 'w18_melon').setDepth(13), sh = sc.add.rectangle(tx, gy - 4, 30, 10, 0x3a2a20, 0.3).setDepth(7);
  sc.tweens.add({ targets: sh, scaleX: 2.2, alpha: 0.7, duration: T * 1000 });
  (sc.rmFx = sc.rmFx || []).push({ kind: 'melon', im, sh, vx, vy, G, tx, gy, life: T * 1000 });
  SFX.tone(400, 700, 0.12, 'sine', 0.04);
}
// stone lion: a statue in the tunnels; it does not bite, it spits a jet of water that pushes the hero back
MOBS.lion = { tex: 'w18_lion', body: [20, 120, 250, 160], hp: 2, speed: 0, rate: 4,
  init(sc, m) {
    m.anims.stop(); m.harmless = true; m.st = 'idle'; m.t = 1200; m.face = (sc.spawnEnt && sc.spawnEnt.dir) || -1;
    if (m.face < 0) { m.setFlipX(true); const B = MOBS.lion.body; m.body.setOffset(530 - B[0] - B[2], B[1]); }
  },
  upd(sc, m, dt) {
    const p = sc.player; m.setVelocityX(0); m.t -= dt;
    if (m.st === 'idle') { m.setFrame(0); if (m.t <= 0) { m.st = 'spit'; m.t = 1500; SFX.noise(0.3, 0.05, 2400); } return; }
    m.setFrame(1 + (Math.floor(sc.time.now / 90) % 2));
    const mouth = m.x + m.face * 20, far = m.x + m.face * 210, lo = Math.min(mouth, far), hi = Math.max(mouth, far);
    if (p.x > lo && p.x < hi && Math.abs(p.y - 55 - (m.y - 78)) < 60) { p.x += m.face * 420 * dt / 1000; if (Math.random() < 0.2) sc.puff(p.x - m.face * 20, p.y - 60); }
    if (m.t <= 0) { m.st = 'idle'; m.t = 1900; }
  } };
// amphora: a sword hit breaks it, two gems roll out
EXT_ENTS.amph = (sc, x, y) => { const im = rmSpr(sc, x, y, 'w18_amphora', 0).setDepth(4); (sc.rmAmph = sc.rmAmph || []).push({ im, x, y, hit: false }); };
// the shared moving bits of levels 89-90: melons, splats, discs, sand waves; amphoras and grates the sword breaks
function rmUpdate(sc: LvScene, dt: number, time: number) {
  const p = sc.player;
  for (const a of sc.rmAmph || []) if (!a.hit && rmHit(sc, a, a.x, a.y - 50, 60, 80)) {
    a.hit = true; a.im.setFrame(1); SFX.noise(0.15, 0.1, 1800); rmShards(sc, a.x, a.y - 40, 0xb8703e);
    sc.time.delayedCall(160, () => { if (a.im.active) a.im.setFrame(2); }); rmGem(sc, a.x - 18, a.y - 70); rmGem(sc, a.x + 18, a.y - 90);
  }
  if (p.attacking > 0 && sc.tileAt) for (const key in sc.tileAt) {
    const [cx, cy] = key.split(',').map(Number); if (sc.L.grid[cy][cx] !== 'G') continue;
    if (!rmHit(sc, sc.tileAt[key], cx * TILE + TILE / 2, cy * TILE + TILE / 2, 70, 80)) continue;
    const t = sc.tileAt[key]; sc.L.grid[cy][cx] = '.'; delete sc.tileAt[key]; t.body.enable = false; rmShards(sc, t.x, t.y, 0x6a6e7a); SFX.noise(0.18, 0.12, 900);
    sc.tweens.add({ targets: t, y: t.y + 30, alpha: 0, duration: 300, onComplete: () => t.destroy() });
  }
  for (const f of sc.rmFx || []) {
    f.life -= dt;
    if (f.kind === 'melon') {
      f.vy += f.G * dt / 1000; f.im.x += f.vx * dt / 1000; f.im.y += f.vy * dt / 1000; f.im.angle += dt * 0.3;
      if (f.life <= 0) {
        f.im.destroy(); f.sh.destroy(); f.dead = true; SFX.noise(0.2, 0.1, 700);
        const s = rmSpr(sc, f.tx, f.gy, 'w18_splat').setDepth(7); sc.tweens.add({ targets: s, alpha: 0, delay: 500, duration: 300, onComplete: () => s.destroy() });
        if (Math.abs(p.x - f.tx) < 46 && Math.abs(p.body.bottom - f.gy) < 70) sc.hurt(p.x < f.tx ? -1 : 1);
      }
    } else if (f.kind === 'disc' || f.kind === 'wave') {
      f.im.x += f.vx * dt / 1000; if (f.kind === 'disc') f.im.angle += f.vx * dt / 260;
      const onGround = p.body.blocked.down || p.body.touching.down;
      if (Math.abs(p.x - f.im.x) < (f.kind === 'disc' ? 28 : 24) && p.body.bottom > RM_GY - (f.kind === 'disc' ? 44 : 10) && (f.kind === 'disc' || onGround)) sc.hurt(f.vx > 0 ? 1 : -1);
      if (f.im.x < f.x0 || f.im.x > f.x1 || f.life <= 0) { sc.puff(f.im.x, RM_GY); f.im.destroy(); f.dead = true; }
    }
  }
  sc.rmFx = (sc.rmFx || []).filter((f) => !f.dead);
}
function rmClearFx(sc: LvScene) { for (const f of sc.rmFx || []) { f.im.destroy(); if (f.sh) f.sh.destroy(); } sc.rmFx = []; }
MODES.rome = { update(sc, dt, time) { rmUpdate(sc, dt, time); }, respawn(sc) { rmClearFx(sc); } };

// ---------- 86: the aqueduct (new mechanic) ----------
// a sword hit turns a sluice wheel: the gate goes up and water runs down its channel. Water turns a mill wheel, the wheel
// pulls a lift up; a waterfall pushes the hero back until its sluice is closed again. Water takes AQ_FLOW ms to run
// down and spin the wheel up, so the hero has time to step onto the lift before it rises.
const AQ_FLOW = 1500, AQ_LIFT_V = 80;
const aqState = (sc: LvScene) => sc.aq || (sc.aq = { open: {}, sl: [], wheels: [], lifts: [], falls: [], chans: [] });
EXT_ENTS.sluice = (sc, x, y, e) => {
  const A = aqState(sc), im = rmSpr(sc, x - 27, y, 'w18_sluice', e.open ? 2 : 0).setDepth(4);
  A.sl.push({ id: e.id!, x, y, im }); A.open[e.id!] = !!e.open;
  if (e.ch) A.chans.push({ id: e.id!, a: e.ch[0], b: e.ch[1], r: e.ch[2] });
};
EXT_ENTS.wheel = (sc, x, y, e) => {
  sc.add.rectangle(x, y - 36, 16, 72, 0x6e4a2a).setStrokeStyle(4, 0x1c1420).setDepth(2.9);
  aqState(sc).wheels.push({ id: e.id!, im: rmSpr(sc, x, y - 70, 'w18_wheel').setDepth(3) });
};
EXT_ENTS.alift = (sc, x, y, e) => {
  if (!sc.mplatG) { sc.mplatG = sc.physics.add.group({ allowGravity: false, immovable: true }); sc.physics.add.collider(sc.mobs, sc.mplatG); }
  const c = sc.add.rectangle(x, y + 8, 104, 16, 0x000000, 0) as AqLift;
  sc.physics.add.existing(c); sc.mplatG.add(c); c.body.setAllowGravity(false); c.body.setImmovable(true); c.body.pushable = false;
  c.yLow = y + 8; c.yTop = y + 8 - (e.h || 5) * TILE; c.im = rmSpr(sc, x, y, 'w18_lift').setDepth(3.5); c.rope = sc.add.graphics().setDepth(3.4);
  // a lift has no x0..spd fields: world 18 never runs updatePlats (world 4) over this list
  (sc.mplats = sc.mplats || []).push(c as unknown as LvScene['mplats'][number]); aqState(sc).lifts.push({ id: e.id!, c });
};
EXT_ENTS.afall = (sc, x, y, e) => {
  const top = (e.top || 0) * TILE, bot = y - (e.cut || 0), im = sc.add.sprite(x, top, 'w18_pour', 0).setOrigin(0.5, 0).setScale(CS, (bot - top) / 480).setDepth(e.push ? 12 : 3);
  aqState(sc).falls.push({ id: e.id!, inv: !!e.inv, push: e.push || 0, x, top, bot, im });
};
function aqSync(sc: LvScene) {
  const A = sc.aq; if (!A) return;
  for (const ch of A.chans) for (let x = ch.a; x <= ch.b; x++) { const t = sc.tileAt && sc.tileAt[x + ',' + ch.r]; if (t) t.setTexture(A.open[ch.id] ? 'w18_chantop' : 'w18_chandry').setDisplaySize(TILE, TILE); }
}
MODES.aqueduct = {
  create(sc) { if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); aqSync(sc); },
  update(sc, dt, time) {
    const A = sc.aq, p = sc.player; if (!A) return;
    for (const s of A.sl) if (time > (s.cd || 0) && rmHit(sc, s, s.x, s.y - 50, 60, 110)) {
      s.cd = time + 500;   // one swing turns it once: a double hit used to open and close it again at once
      const on = A.open[s.id] = !A.open[s.id]; SFX.tone(on ? 300 : 700, on ? 700 : 300, 0.25, 'square', 0.04); sc.sparkle(s.x, s.y - 140);
      s.im.setFrame(1); sc.time.delayedCall(180, () => { if (s.im.active) s.im.setFrame(on ? 2 : 0); }); aqSync(sc);
      for (const o of A.sl) if (o !== s && o.id === s.id) o.im.setFrame(on ? 2 : 0);
    }
    // flow 0..1: the water runs down and the wheel spins up after a sluice opens, and both slow down after it closes
    const flow = A.flow || (A.flow = {});
    for (const id in A.open) { const f = flow[id] ?? (A.open[id] ? 1 : 0); flow[id] = Phaser.Math.Clamp(f + (A.open[id] ? 1 : -2) * dt / AQ_FLOW, 0, 1); }
    for (const w of A.wheels) w.im.angle += dt * 0.12 * (flow[w.id] || 0);
    // once the wheel turns at full speed, a lift goes up, waits at the top, comes down, waits at the bottom, and again
    for (const L of A.lifts) {
      const c = L.c; L.wait = (L.wait || 0) - dt;
      if (!A.open[L.id] || flow[L.id] < 1) { L.goUp = false; L.run = false; }
      else if (!L.run) { L.run = true; L.goUp = true; L.atEnd = false; }   // every opening starts a new ride up
      else if (L.wait <= 0 && L.atEnd) { L.goUp = !L.goUp; L.atEnd = false; }
      const to = L.goUp ? c.yTop : c.yLow, d = to - c.y;
      const under = d > 0 && Math.abs(p.x - c.x) < 76 && p.body.top > c.y && p.body.top < c.y + 40;   // never comes down on the hero's head
      const rider = Math.abs(p.body.bottom - c.body.top) < 8 && Math.abs(p.x - c.x) < 60 && p.body.velocity.y >= 0;
      // the lift is moved by position and carries its rider the same step: a speed on an immovable body ran ahead of
      // or behind the frame on fast screens, and the hero shook on it
      let step = 0;
      if (Math.abs(d) < 2 || under) { if (!under) { step = d; if (!L.atEnd) { L.atEnd = true; L.wait = 1300; } } }
      else { step = Math.sign(d) * Math.min(Math.abs(d), AQ_LIFT_V * dt / 1000); L.atEnd = false; }
      c.body.setVelocity(0, 0); c.y += step; c.body.updateFromGameObject();
      if (rider && step) { p.y += step; p.body.updateFromGameObject(); }
      c.im.setPosition(c.x, c.y - 8); c.rope.clear().lineStyle(6, 0xc8a46a, 1); for (const rx of [-44, 44]) c.rope.lineBetween(c.x + rx, 0, c.x + rx, c.y - 8);
    }
    for (const f of A.falls) {
      const k = f.inv ? 1 - (flow[f.id] ?? 0) : (flow[f.id] ?? 0), on = k >= 1;
      f.im.setVisible(k > 0.02).setFrame(Math.floor(time / 120) % 2).setScale(CS, (f.bot - f.top) / 480 * k);   // the water grows down from the channel
      if (on && f.push && Math.abs(p.x - f.x) < 36 && p.y > f.top && !sc.respawning) {
        p.x += f.push * 420 * dt / 1000; p.setVelocityY(Math.max(p.body.velocity.y, 160));
        if (time - (f.snd || 0) > 200) { f.snd = time; sc.puff(p.x, p.y - 70); }
      }
    }
    updatePlats(sc, dt);
  },
};

// ---------- 87: the testudo (new mechanic) ----------
// three legionaries march behind the hero and copy his shield. Hold ▼: shields up, arrows from the towers bounce off.
// Let go: shields forward, a rolling ram breaks against them. Arrows on shields forward hurt, a ram on shields up hurts.
EXT_ENTS.tower = (sc, x, y) => {
  // a brick tower behind the road (not solid) with an archer dummy on top; it shoots in an arc while the hero is near
  for (let r = y / TILE; r < 9; r++) sc.add.image(x, r * TILE + TILE / 2, r === y / TILE ? 'w18_capital' : 'w18_brick').setDisplaySize(TILE, TILE).setDepth(1).setTint(0xd8d0c8);
  const im = rmSpr(sc, x, y, 'w18_dummy', 0, 0.8).setDepth(3).setFlipX(true);
  (sc.ts0 = sc.ts0 || []).push({ x, y, im, t: 600 });
};
EXT_ENTS.ram = (sc, x, y) => { const im = rmSpr(sc, x, y, 'w18_ram', 0).setDepth(9); (sc.ts1 = sc.ts1 || []).push({ x0: x, im, st: 'wait', dead: false }); };
const TS_G = 900;
MODES.testudo = {
  create(sc) {
    const p = sc.player, T: Testudo = sc.ts = { up: false, hist: [], legs: [], arrows: [], towers: sc.ts0 || [], rams: sc.ts1 || [] };
    for (let i = 0; i < 3; i++) T.legs.push(rmSpr(sc, p.x - 40 * (i + 1), p.y, 'w18_legion', 0, 0.9).setDepth(9 - i * 0.1));
    T.shield = rmSpr(sc, p.x, p.y, 'w18_shield', 0, 0.9).setDepth(11);
    if (sc.input.keyboard) T.keys = sc.input.keyboard.addKeys('DOWN,S') as Testudo['keys'];   // the game sees a held ▼ key only once
    for (let i = 0; i < 40; i++) T.hist.push({ x: p.x - 180 + i * 4.5, y: p.y, f: 1 });
  },
  move(sc, c, dt, time, onGround) { const K = sc.ts.keys; sc.ts.up = !!(c.down || (K && (K.DOWN.isDown || K.S.isDown))); rmWalk(sc, c, onGround, sc.ts.up ? 0.6 : 1); return true; },
  update(sc, dt, time) {
    const T = sc.ts, p = sc.player; if (!T) return;
    // the squad walks in the hero's footsteps
    const last = T.hist[T.hist.length - 1]; let moved = false;
    if (Math.abs(last.x - p.x) > 2 || Math.abs(last.y - p.y) > 2) { T.hist.push({ x: p.x, y: p.y, f: p.facing || 1 }); if (T.hist.length > 80) T.hist.shift(); moved = true; }
    T.legs.forEach((l, i) => {
      const h = T.hist[Math.max(0, T.hist.length - 1 - (i + 1) * 12)];
      l.setPosition(h.x, h.y).setFlipX(h.f < 0).setFrame((T.up ? 4 : 0) + (moved ? (Math.floor(time / 120) + i) % 4 : 0));
    });
    const f = p.facing || 1;
    T.shield!.setVisible(p.visible).setFrame(T.up ? 1 : 0).setPosition(T.up ? p.x : p.x + f * 30, T.up ? p.y - 122 : p.y - 58);
    // towers: an archer shoots while the hero is within reach
    for (const tw of T.towers) {
      tw.t -= dt; const dx = p.x - tw.x;
      if (tw.t <= 0 && Math.abs(dx) < 560) {
        tw.t = 900 + Math.random() * 500; tw.im.setFrame(2); sc.time.delayedCall(200, () => tw.im.active && tw.im.setFrame(0));
        const tx = p.x + (p.body.velocity.x * 0.6) + Phaser.Math.Between(-40, 40), ty = p.y - 70, Tt = 1.1, x0 = tw.x, y0 = tw.y - 60;
        const a = { im: rmSpr(sc, x0, y0, 'w18_arrow').setDepth(13), vx: (tx - x0) / Tt, vy: (ty - y0) / Tt - 0.5 * TS_G * Tt, st: 'fly', life: 3000 };
        T.arrows.push(a); SFX.tone(1400, 900, 0.06, 'triangle', 0.03);
      }
    }
    for (const a of T.arrows) {
      a.life -= dt; a.vy += TS_G * dt / 1000; a.im.x += a.vx * dt / 1000; a.im.y += a.vy * dt / 1000;
      if (a.st === 'fly') {
        a.im.setRotation(Math.atan2(a.vy, a.vx));
        const ax = a.im.x + Math.cos(a.im.rotation) * 30, ay = a.im.y + Math.sin(a.im.rotation) * 30;
        if (T.up && Math.abs(ax - p.x) < 60 && Math.abs(ay - (p.y - 130)) < 30 && a.vy > 0) { a.st = 'bounce'; a.vx = Phaser.Math.Between(-220, 220); a.vy = -320; sc.sparkle(ax, ay); SFX.tone(1800, 2400, 0.05, 'square', 0.04); }
        else if (Math.abs(ax - p.x) < 22 && ay > p.y - 120 && ay < p.y && a.vy > 0) { a.life = 0; sc.hurt(a.vx > 0 ? 1 : -1); }
        else if (ay >= sc.groundBelow(ax, ay - 10) && a.vy > 0) { a.st = 'stuck'; a.vx = a.vy = 0; a.life = 500; }
      } else if (a.st === 'bounce') { a.im.angle += dt * 1.2; a.im.alpha = Math.max(0, a.im.alpha - dt / 700); }
      else { a.vx = a.vy = 0; a.im.alpha = Math.max(0, a.life / 500); }
      if (a.life <= 0 || a.im.alpha <= 0 || a.im.y > WORLD_H) { a.im.destroy(); a.dead = true; }
    }
    T.arrows = T.arrows.filter((a) => !a.dead);
    // rams roll in from the right; shields forward and facing them stops them
    for (const r of T.rams) {
      if (r.dead) continue;
      if (r.st === 'wait') { if (r.im.x - p.x < 640) { r.st = 'roll'; SFX.tone(140, 90, 0.4, 'sawtooth', 0.05); } else continue; }
      r.im.x -= 210 * dt / 1000; r.im.setFrame(Math.floor(time / 140) % 2);
      const front = r.im.x - 92;
      if (front < p.x + 22 && r.im.x + 90 > p.x - 22 && p.body.bottom > RM_GY - 75 && !sc.respawning) {
        r.dead = true; sc.cameras.main.shake(200, 0.01); SFX.noise(0.3, 0.15, 500); rmShards(sc, front + 20, r.im.y - 40, 0xb07e46); sc.puff(front, r.im.y);
        sc.tweens.add({ targets: r.im, alpha: 0, angle: 10, y: r.im.y + 20, duration: 400 });
        if (!T.up && (p.facing || 1) > 0) { p.x -= 40; rmGem(sc, front + 30, r.im.y - 60); sc.sparkle(p.x + 40, p.y - 70); } else sc.hurt(-1);
      }
      if (r.im.x < -200) r.dead = true;
    }
    stompCheck(sc, dt);
  },
  respawn(sc) {
    const T = sc.ts, p = sc.player; if (!T) return;
    for (const a of T.arrows) a.im.destroy(); T.arrows = [];
    T.hist = []; for (let i = 0; i < 40; i++) T.hist.push({ x: p.x - 180 + i * 4.5, y: p.y, f: 1 });
    for (const r of T.rams) if (r.st === 'roll' && !r.dead || r.dead && r.x0 > p.x) { r.dead = false; r.st = 'wait'; r.im.setPosition(r.x0, r.im.y).setAlpha(1).setAngle(0); }
  },
};

// ---------- 88: the chariot race (new mechanic) ----------
// the chariot drives by itself on three wide lanes. Jump = one lane farther, ▼ = one lane nearer, attack = the whip (a short burst of speed, then
// it needs time). A rival ahead in your lane slows you down. Whip at the turning cones and you skid. Finish first.
const RC_LANE = [RM_GY + 90, RM_GY, RM_GY - 90], RC_LW = 90, RC_V = 320, RC_FAST = 500;
const rcDepth = (y: number) => 9 + (y - RC_LANE[2]) / 100;
EXT_ENTS.rival = (sc, x, y, e) => {
  const im = rmSpr(sc, x, RC_LANE[e.lane || 0], e.team === 'g' ? 'w18_rivalg' : 'w18_rivalb', 0).setDepth(rcDepth(RC_LANE[e.lane || 0]));
  (sc.rcRiv = sc.rcRiv || []).push({ im, x0: x, lane0: e.lane || 0, v0: e.v || 310, ph: Math.random() * 6 });
};
EXT_ENTS.cones = (sc, x, y, e) => {
  const w = (e.w || 8) * TILE;
  sc.add.rectangle(x + w / 2, RM_GY - 2, w, 6, 0xe8a040, 0.8).setDepth(2);
  for (const cx of [x, x + w]) rmSpr(sc, cx, RM_GY - 34, 'w18_cones').setDepth(2);
  (sc.rcCones = sc.rcCones || []).push([x, x + w]);
};
function rcReset(sc: LvScene) {
  const R = sc.rc, p = sc.player;
  Object.assign(R, { x: R.x0, v: 0, lane: 0, y: RC_LANE[0], boostT: 0, cd: 0, skidT: 0, slowT: 0, waitT: 1600, done: false });
  for (const r of R.riv) Object.assign(r, { x: r.x0, lane: r.lane0, y: RC_LANE[r.lane0], v: 0, cd: 2500, shakeT: 0, slowT: 0 });
  sc.banner('3', 40); sc.time.delayedCall(530, () => sc.rc && !sc.rc.done && sc.banner('2', 40)); sc.time.delayedCall(1060, () => sc.rc && !sc.rc.done && sc.banner('1', 40));
  if (R.wreath) { R.wreath.destroy(); R.wreath = null; } p.setVisible(true);
}
MODES.race = {
  ahead: true,
  create(sc) {
    // the lanes, speeds and timers come with rcReset below
    const p = sc.player, R = sc.rc = { x0: p.x, end: sc.endX, riv: sc.rcRiv || [], cones: sc.rcCones || [] } as Race;
    sc.endX = 1e9; p.body.moves = false; p.facing = 1; p.setFlipX(false);
    R.car = rmSpr(sc, p.x, RC_LANE[0], 'w18_chariot', 0).setDepth(11);
    // the sand track with a white line between the lanes; the hero's lane is lit
    const W = sc.L.W * TILE, top = RC_LANE[2] - RC_LW + 10, tg = sc.add.graphics().setDepth(1.5);
    tg.fillStyle(0xd9b77a, 1).fillRect(0, top, W, WORLD_H - top);
    tg.fillStyle(0xffffff, 0.85); for (let i = 0; i < 2; i++) for (let x = 0; x < W; x += 80) tg.fillRect(x, RC_LANE[i] - RC_LW + 10, 46, 5);
    R.laneHi = sc.add.rectangle(0, 0, 10, RC_LW - 6, 0xfff2a8, 0.35).setOrigin(0, 1).setDepth(1.6);
    R.whip = sc.add.graphics().setDepth(12);
    rcReset(sc); MODES.race.pin!(sc);
  },
  pin(sc: LvScene) {
    const R = sc.rc, p = sc.player, d = rcDepth(R.y), cam = sc.cameras.main;
    R.car.setPosition(R.x, R.y).setDepth(d);
    p.setPosition(R.x - 6, R.y - 26).setVelocity(0, 0).setDepth(d - 0.05);
    R.laneHi.setPosition(cam.worldView.x, RC_LANE[R.lane] + 7).setSize(cam.worldView.width, RC_LW - 6);
    for (const r of R.riv) r.im.setPosition(r.x + (r.shakeT > 0 ? Math.sin(sc.time.now / 30) * 4 : 0), r.y).setDepth(rcDepth(r.y) + 0.02);
  },
  move(sc, c) {
    const R = sc.rc; if (R.done || R.waitT > 0 || R.skidT > 0) return true;
    // one lane per press: a held button does not run through all lanes at once
    if (c.jump && !R.upHeld && R.lane < 2) { R.lane++; SFX.tone(500, 800, 0.08, 'sine', 0.04); }
    if (c.down && !R.downHeld && R.lane > 0) { R.lane--; SFX.tone(800, 500, 0.08, 'sine', 0.04); }
    R.upHeld = c.jump; R.downHeld = c.down;
    return true;
  },
  attack(sc) {
    const R = sc.rc; if (R.done || R.waitT > 0 || R.cd > 0 || R.skidT > 0) return true;
    R.boostT = 900; R.cd = 2400; SFX.tone(2200, 600, 0.12, 'square', 0.05);
    const g = R.whip; g.clear().lineStyle(5, 0x5e3a1e, 1); g.beginPath(); g.moveTo(R.x + 10, R.y - 110);
    for (let i = 1; i <= 6; i++) g.lineTo(R.x + 10 + i * 26, R.y - 110 - Math.sin(i * 0.9) * 26); g.strokePath(); g.setAlpha(1);
    sc.tweens.add({ targets: g, alpha: 0, duration: 300 });
    return true;
  },
  anim(sc) { return sc.ak + '_idle'; },
  update(sc, dt, time) {
    const R = sc.rc, p = sc.player; if (!R) return;
    const s = dt / 1000, inCones = (x: number) => R.cones.some(([a, b]: number[]) => x > a && x < b);
    if (R.waitT > 0) { R.waitT -= dt; if (R.waitT <= 0) { sc.banner(tr('Руш!'), 40); SFX.play('ready'); } MODES.race.pin!(sc); return; }
    R.boostT -= dt; R.cd -= dt; R.skidT -= dt; R.slowT -= dt;
    if (R.boostT > 0 && inCones(R.x) && R.skidT <= 0) { R.skidT = 1000; R.boostT = 0; SFX.noise(0.4, 0.1, 1200); sc.cameras.main.shake(200, 0.006); }
    const want = R.done ? 0 : R.skidT > 0 ? 130 : R.slowT > 0 ? 190 : R.boostT > 0 ? RC_FAST : RC_V;
    R.v += Phaser.Math.Clamp(want - R.v, -900 * s, 600 * s); R.x += R.v * s;
    R.y += Phaser.Math.Clamp(RC_LANE[R.lane] - R.y, -420 * s, 420 * s);
    R.car.setFrame(Math.floor(R.x / 40) % 4).setAngle(R.skidT > 0 ? Math.sin(time / 50) * 8 : 0);
    if (R.skidT > 0 && Math.floor(time / 90) % 2) sc.puff(R.x - 30, R.y);
    for (const r of R.riv) {
      r.cd -= dt; r.shakeT -= dt; r.slowT -= dt;
      const rw = R.done ? 0 : r.slowT > 0 ? 200 : inCones(r.x) ? r.v0 - 70 : r.v0 + Math.sin(time / 900 + r.ph) * 15;
      r.v += Phaser.Math.Clamp(rw - r.v, -900 * s, 500 * s); r.x += r.v * s;
      // a rival just ahead in the other lane shakes, then moves over to block
      const d = r.x - R.x;
      if (r.cd <= 0 && r.shakeT <= 0 && r.lane !== R.lane && d > 280 && d < 420 && Math.random() < 0.02) { r.shakeT = 600; r.cd = 6000; }
      if (r.shakeT > 0 && r.shakeT - dt <= 0 && r.cd > 5000) r.lane = R.lane;
      r.y += Phaser.Math.Clamp(RC_LANE[r.lane] - r.y, -320 * s, 320 * s);
      r.im.setFrame(Math.floor(r.x / 40) % 4);
      if (Math.abs(r.y - R.y) < 30 && Math.abs(d) < 250) {
        if (d > 0) { R.slowT = 600; R.boostT = 0; R.bumps = (R.bumps || 0) + 1; R.x = Math.min(R.x, r.x - 252); R.v = Math.min(R.v, r.v - 30); sc.cameras.main.shake(120, 0.006); SFX.noise(0.15, 0.12, 600); sc.puff(R.x + 230, R.y - 40); }
        else { r.slowT = 800; r.x = Math.min(r.x, R.x - 252); r.v = Math.min(r.v, R.v - 30); }
      }
    }
    MODES.race.pin!(sc);
    if (!R.done && R.x >= R.end) {
      R.done = true; const place = 1 + R.riv.filter((r) => r.x > R.x).length;
      if (place === 1) { R.wreath = rmSpr(sc, p.x, p.y - 150, 'w18_laurel').setDepth(14); sc.tweens.add({ targets: R.wreath, y: p.y - 130, scale: CS * 1.2, duration: 500, ease: 'Back.out' }); SFX.play('check'); sc.time.delayedCall(700, () => { sc.endX = p.x; }); }
      else { sc.banner(tr('Спробуй ще раз!'), 30); SFX.play('hurt'); sc.time.delayedCall(1500, () => { if (sc.rc) rcReset(sc); }); }
    }
  },
  respawn(sc) { sc.player.body.moves = false; },
};
const makeFinish = (sc: LvScene, x: number, y: number) => {
  for (let r = 9; r < ROWS; r++) sc.add.image(x, r * TILE + TILE / 2, 'w18_finish').setDisplaySize(TILE, TILE).setDepth(2);
  sc.add.rectangle(x, y - 120, 10, 240, 0xd8c8a8).setStrokeStyle(4, 0x1c1420).setDepth(2);
  return rmSpr(sc, x, y - 250, 'w18_laurel', 0, 1.4).setDepth(2);
};

// ---------- 90: the Bronze Colossus ----------
// he walks at the hero, throws a bronze disc that rolls along the sand (jump it) and stomps (sand waves both ways).
// Arena hatches shake, then open. A hatch hurts the hero, but if the Colossus steps on an open one he gets stuck
// for a while: then one sword hit counts. Three hits win.
EXT_ENTS.hatch = (sc, x, y) => { const im = sc.add.image(x, y + TILE / 2, 'w18_hatch').setDisplaySize(TILE, TILE).setDepth(2.5); (sc.csHatch = sc.csHatch || []).push({ x, im, st: 'shut', t: 0 }); };
const CS_K = CS * 0.62;
EXT_ENTS.colossus = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 4, 'w18_boss', 0).setScale(CS_K).setDepth(8);
  k.setOrigin(0.5, 900 / 920); k.body.setSize(260, 620).setOffset(170, 280); k.anims.stop(); k.body.setAllowGravity(false); k.body.moves = false;
  bossBase(sc, k, { kind: 'colossus', name: tr('БРОНЗОВИЙ КОЛОС'), intro: tr('Бронзовий Колос!'), hp: 3, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => csUpdate(sc, k, dt, time);
  k.bossKill = () => { csShut(sc); rmClearFx(sc); bossDown(sc, k, tr('Колоса переможено!')); };
  k.bossReset = () => { csShut(sc); rmClearFx(sc); k.state = 'sleep'; k.cyc = 0; k.harmless = false; k.setPosition(k.homeX, k.homeY); k.setFrame(0).setFlipX(false); k.hatchT = 2000; };
};
function csShut(sc: LvScene) { for (const h of sc.csHatch || []) { h.st = 'shut'; h.t = 0; h.im.setTexture('w18_hatch').setDisplaySize(TILE, TILE).setY(RM_GY + TILE / 2); } }
function csHatches(sc: LvScene, k: GameMob, dt: number, time: number) {
  const H = sc.csHatch || [], p = sc.player;
  k.hatchT = (k.hatchT == null ? 2000 : k.hatchT) - dt;
  if (k.hatchT <= 0 && !H.some((h) => h.st !== 'shut')) {
    // pick the hatch where the Colossus will be in about two seconds: he walks at the hero
    const dir = Math.sign(p.x - k.x) || 1, aim = k.x + dir * 150, ahead = H.filter((h) => (h.x - k.x) * dir > 60);
    const h = (ahead.length ? ahead : H).slice().sort((a, b) => Math.abs(a.x - aim) - Math.abs(b.x - aim))[0];
    if (h) { h.st = 'warn'; h.t = 1100; }
  }
  for (const h of H) {
    h.t -= dt;
    if (h.st === 'warn') { h.im.setY(RM_GY + TILE / 2 + Math.sin(time / 30) * 2); if (time - (h.puffT || 0) > 160) { h.puffT = time; sc.puff(h.x + Phaser.Math.Between(-16, 16), RM_GY); }
      if (h.t <= 0) { h.st = 'open'; h.t = 3400; h.im.setTexture('w18_hatchopen').setDisplaySize(TILE, TILE).setY(RM_GY + TILE / 2); SFX.tone(300, 120, 0.25, 'sawtooth', 0.05); } }
    else if (h.st === 'open') {
      if (Math.abs(p.x - h.x) < 20 && p.body.bottom > RM_GY - 6 && p.body.velocity.y >= 0 && p.inv <= 0) { sc.hurt(p.x < h.x ? -1 : 1); p.setVelocityY(-620); }
      if (h.t <= 0 && k.state !== 'stuck') { h.st = 'shut'; h.im.setTexture('w18_hatch').setDisplaySize(TILE, TILE); k.hatchT = k.hp <= 1 ? 1000 : 1600; }
    }
  }
}
function csUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 70, x1 = A.x1 * TILE - 70;
  k.t -= dt; csHatches(sc, k, dt, time);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1800; k.cyc = 0; }
  if (k.state === 'stuck') {
    k.setFrame(4); k.harmless = true;
    if (k.hp < k.stuckHp || k.t <= 0) {
      if (k.hp <= 0) return;
      k.state = 'rise'; k.t = 600; sc.cameras.main.shake(250, 0.01); SFX.tone(120, 300, 0.4, 'sawtooth', 0.06);
      for (const h of sc.csHatch) if (h.st === 'open') h.t = 0;
    } else k.graceUntil = k.hp < k.stuckHp ? time + 60 : 0;
    return;
  }
  k.graceUntil = time + 60;
  if (k.state === 'rise') { k.setFrame(0); if (k.t <= 0) { k.state = 'walk'; k.t = 1400; k.harmless = false; } return; }
  // an open hatch under his feet: he sinks to the waist
  if (k.state === 'walk') for (const h of sc.csHatch) if (h.st === 'open' && Math.abs(h.x - k.x) < 34) {
    k.state = 'stuck'; k.t = 3200; k.stuckHp = k.hp; k.x = h.x; k.harmless = true; sc.cameras.main.shake(300, 0.012); SFX.noise(0.4, 0.15, 400); sc.puff(k.x - 30, RM_GY); sc.puff(k.x + 30, RM_GY); return;
  }
  const face = Math.sign(p.x - k.x) || 1, fast = k.hp <= 1;
  if (k.state === 'walk') {
    k.setFlipX(face < 0); const v = fast ? 105 : 85, nx = k.x + face * v * dt / 1000;
    if (nx > x0 && nx < x1 && Math.abs(p.x - k.x) > 40) k.x = nx;
    k.setFrame(Math.floor(time / 300) % 2);
    if (time - (k.stepT || 0) > 600) { k.stepT = time; sc.cameras.main.shake(80, 0.003); }
    // he keeps walking while a hatch in front of him is about to open or is open
    const lure = sc.csHatch.some((h) => h.st !== 'shut' && (h.x - k.x) * face > 0 && Math.abs(h.x - k.x) < 300);
    if (k.t <= 0 && !lure) { k.state = k.cyc++ % 2 ? 'stomp' : 'throw'; k.t = 650; }
  } else if (k.state === 'throw') {
    k.setFrame(2);
    if (k.t <= 0) {
      const im = rmSpr(sc, k.x + face * 60, RM_GY, 'w18_disc', 0, 0.8).setDepth(12);
      (sc.rmFx = sc.rmFx || []).push({ kind: 'disc', im, vx: face * (fast ? 340 : 290), x0: A.x0 * TILE, x1: A.x1 * TILE, life: 6000 });
      SFX.tone(600, 200, 0.2, 'square', 0.04); k.state = 'walk'; k.t = fast ? 1400 : 2000;
    }
  } else if (k.state === 'stomp') {
    k.setFrame(3);
    if (k.t <= 0) {
      sc.cameras.main.shake(200, 0.01); SFX.noise(0.3, 0.15, 300); sc.puff(k.x, RM_GY);
      for (const d of [-1, 1]) { const im = rmSpr(sc, k.x + d * 60, RM_GY, 'w18_wave', 0, 2).setDepth(12).setFlipX(d < 0); sc.rmFx.push({ kind: 'wave', im, vx: d * 360, x0: A.x0 * TILE, x1: A.x1 * TILE, life: 4000 }); }
      k.state = 'walk'; k.t = fast ? 1400 : 2000;
    }
  }
}

// ---------- 86: Акведук ----------
function buildLevel86() {
  const b = mk(200), G = b.G;
  b.ground(0, 199);
  b.ent('start', 3); b.gems(6, 9, 7); b.ent('goose', 14);
  // 1: open the sluice, the water turns the wheel, the lift takes you up the wall
  b.plat(21, 27, 2, 'I'); b.ent('sluice', 20, G, { id: 'a', ch: [21, 27, 2] }); b.ent('afall', 27, G, { id: 'a', top: 3, cut: 140 }); b.ent('wheel', 27, G, { id: 'a' });
  b.ent('alift', 30, G, { id: 'a', h: 5 }); b.ground(32, 44, '#', 4); b.gems(34, 41, 3); b.ent('check', 35, 4); b.ent('dummy', 41, 4); b.ent('chest', 43, 4);
  // 2: a waterfall pushes you back; its sluice waits on the ledge
  b.plat(52, 66, 1, 'I'); b.plat(52, 55, 6, '='); b.ent('sluice', 54, 6, { id: 'b', open: true, ch: [52, 66, 1] });
  b.ent('afall', 60, G, { id: 'b', top: 2, push: -1 }); b.gems(59, 62, 8); b.ent('goose', 66); b.ent('check', 70);
  // 3: up the high wall with the lift, then close the waterfall on top
  b.plat(78, 86, 1, 'I'); b.ent('sluice', 80, G, { id: 'c', ch: [78, 85, 1] }); b.ent('afall', 85, G, { id: 'c', top: 2, cut: 140 }); b.ent('wheel', 85, G, { id: 'c' });
  b.ent('alift', 88, G, { id: 'c', h: 6 }); b.ground(90, 104, '#', 3); b.ent('check', 91, 3);
  b.ent('sluice', 94, 3, { id: 'd', open: true }); b.ent('afall', 99, 3, { id: 'd', top: 0, push: -1 });
  b.gems(98, 100, 2); b.ent('dummy', 102, 3);
  b.ent('goose', 110); b.ent('goose', 114); b.gems(108, 112, 7); b.ent('check', 118);
  // 4: a pool with stepping stones; a waterfall over the middle stone until its sluice is closed
  b.ground(124, 140, '.'); b.pool(124, 140, 'W', 10); b.plat(127, 128, 7, '='); b.plat(131, 133, 7, '='); b.plat(136, 137, 7, '=');
  b.plat(126, 138, 0, 'I'); b.ent('sluice', 121, G, { id: 'e', open: true, ch: [126, 138, 0] }); b.ent('afall', 132, 7, { id: 'e', top: 1, push: -1 }); b.gems(131, 133, 5);
  b.ent('check', 144); b.ent('dummy', 150); b.ent('goose', 156); b.plat(158, 161, 6, '='); b.ent('chest', 159, 6); b.gems(164, 170, 7);
  // 5: the last climb to the treasure
  b.plat(172, 178, 1, 'I'); b.ent('sluice', 172, G, { id: 'f', ch: [172, 178, 1] }); b.ent('afall', 178, G, { id: 'f', top: 2, cut: 140 }); b.ent('wheel', 178, G, { id: 'f' });
  b.ent('alift', 181, G, { id: 'f', h: 4 }); b.ground(183, 199, '#', 5); b.gems(185, 189, 4); b.ent('end', 193, 5);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Акведук') };
}

// ---------- 87: Стрій «Черепаха» ----------
// towers stand behind the road; low roofs over the ram lanes so the rams can't be jumped
function buildLevel87() {
  const b = mk(210);
  b.ground(0, 209); b.ent('start', 4); b.gems(8, 12, 7);
  const tower = (x: number, top = 4) => b.ent('tower', x, top);
  const roof = (a: number, e: number) => b.ceil(a, e, 5, 'C');
  b.ent('dummy', 18); tower(30); b.gems(24, 34, 8); b.ent('check', 38);
  roof(44, 60); b.ent('ram', 62); b.gems(46, 58, 8); b.ent('check', 64);
  tower(78); tower(88, 3); b.gems(76, 90, 8); b.ent('dummy', 94); b.ent('check', 98);
  roof(104, 118); b.ent('ram', 120); b.ent('ram', 140); b.gems(106, 116, 8); b.ent('check', 124);
  tower(132); b.plat(134, 137, 6, '='); b.ent('chest', 135, 6); b.ent('check', 146);
  tower(156); roof(160, 172); tower(176, 3); b.ent('ram', 174); b.gems(150, 180, 8); b.ent('dummy', 166);
  b.ent('check', 188); b.ent('dummy', 194); b.gems(196, 200, 7); b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Стрій «Черепаха»') };
}

// ---------- 88: Перегони колісниць ----------
function buildLevel88() {
  const b = mk(280);
  b.ground(0, 279); b.ent('start', 4);
  b.ent('rival', 16, 9, { team: 'b', lane: 0, v: 300 }); b.ent('rival', 28, 9, { team: 'g', lane: 1, v: 306 });
  // gems hang at the hero's chest in one lane (0 near, 1 middle, 2 far): the hero is taller than a lane, so higher or lower they are caught from the next lane too
  const lg = (a: number, e: number, l: number) => b.gems(a, e, (RC_LANE[l] - 70) / TILE - 0.5);
  lg(30, 40, 1); lg(50, 60, 2); b.ent('cones', 70, 9, { w: 10 }); lg(90, 100, 0); lg(110, 118, 2);
  b.ent('cones', 135, 9, { w: 10 }); lg(150, 160, 1); lg(165, 175, 0); b.ent('cones', 195, 9, { w: 12 }); lg(215, 225, 2); lg(232, 242, 1);
  b.ent('end', 262);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Перегони колісниць') };
}

// ---------- 89: Дахи й підземні ходи ----------
// street (road), houses (brick walls under a tiled roof: D, since K is the spike tile and hurts), tunnels (a vault overhead, a grate at the door: break it)
function buildLevel89() {
  const b = mk(210), G = b.G;
  b.ground(0, 209);
  const house = (a: number, e: number, top: number) => { for (let x = a; x <= e; x++) { b.set(x, top, 'D'); for (let r = top + 1; r < G; r++) b.set(x, r, 'H'); } };
  const tunnel = (a: number, e: number) => b.ceil(a, e, 5, 'C');
  const grate = (x: number) => { for (let r = 6; r < G; r++) b.set(x, r, 'G'); };
  b.ent('start', 3); b.ent('amph', 8); b.gems(10, 13, 7); b.ent('goose', 16);
  house(20, 32, 5); b.ent('dummy', 27, 5); b.gems(22, 25, 4); b.ent('catapult', 31, 5);
  b.ent('goose', 36); b.plat(38, 39, 6, '='); house(41, 58, 3); b.gems(43, 47, 2); b.ent('dummy', 50, 3); b.ent('catapult', 56, 3); b.ent('check', 44, 3);
  tunnel(62, 88); grate(62); b.ent('amph', 66); b.ent('lion', 80, G, { dir: -1 }); b.gems(68, 76, 8); b.ent('amph', 84); b.ent('check', 91);
  b.ent('goose', 96); b.ent('goose', 99); house(102, 112, 5); b.ent('catapult', 110, 5); b.ent('amph', 105, 5); b.gems(114, 118, 7);
  tunnel(122, 160); grate(122); b.ent('check', 126); b.ent('lion', 136, G, { dir: -1 }); b.ent('amph', 130); grate(141); b.ent('dummy', 146); b.ent('lion', 156, G, { dir: -1 }); b.gems(143, 152, 8); b.ent('amph', 150);
  b.ent('check', 164); house(168, 176, 5); b.ent('catapult', 174, 5); house(180, 190, 4); b.ent('dummy', 185, 4); b.gems(181, 189, 3); b.ent('chest', 188, 4);
  b.ent('goose', 194); b.ent('amph', 198); b.ent('end', 203);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Дахи й підземні ходи') };
}

// ---------- 90: Бронзовий Колос ----------
function buildLevel90() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('goose', 16); b.ent('amph', 22); b.ent('dummy', 30); b.ent('check', 36); b.plat(40, 43, 6, '='); b.ent('chest', 41, 6);
  b.ent('catapult', 52); b.ent('goose', 58); b.ent('amph', 64); b.ent('dummy', 72); b.gems(76, 80, 7); b.ent('check', 88);
  b.plat(103, 105, 6, '='); b.plat(131, 133, 6, '=');
  for (const x of [109, 115, 121, 127]) b.ent('hatch', x);
  b.ent('colossus', 126);
  b.ent('end', 142);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Бронзовий Колос'), arena: { x0: 100, x1: 136, trigger: 102 } };
}

// ================= registry: world 18 =================
const ROOF_T = { ...ROME, '#': ['w18_road', 'w18_stone'], D: 'w18_rooftop', C: 'w18_tufa', G: 'w18_grate' };
const romeLevel = (o: Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>): LvLevel => ({ medal: [120, 170, 230], lazy: W18, tiles: ROME, bg: [['w18_sky', 0, 0.05], ['w18_mid', 0, 0.3]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: ROME_LOOK, mode: 'rome', ...o });
defLevel(86, romeLevel({ name: tr('Акведук'), build: buildLevel86, mode: 'aqueduct', music: 'music_level1', winText: tr('Вода тече!') }));
defLevel(87, romeLevel({ name: tr('Стрій «Черепаха»'), build: buildLevel87, mode: 'testudo', tiles: { ...ROME, '#': ['w18_road', 'w18_stone'] }, music: 'music_level2', winText: tr('Стрій пройшов!') }));
defLevel(88, romeLevel({ name: tr('Перегони колісниць'), build: buildLevel88, mode: 'race', medal: [45, 60, 90], tiles: { ...ROME, '#': ['w18_track', 'w18_stone'] }, bg: [['w18_circus', 0, 0.3]], makeGoal: makeFinish, music: 'music_level3', winText: tr('Перше місце!') }));
defLevel(89, romeLevel({ name: tr('Дахи й підземні ходи'), build: buildLevel89, tiles: ROOF_T, music: 'music_level4', winText: tr('Рим пройдено!') }));
defLevel(90, romeLevel({ name: tr('Бронзовий Колос'), build: buildLevel90, tiles: { ...ROME, '#': ['w18_asandtop', 'w18_asand'] }, bg: [['w18_sky', 0, 0.05], ['w18_arena', 0, 0.3]], music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Рим врятовано!') }));

type AqId = NonNullable<LvEntSpec['id']>;
// physics.add.existing(c) gives the lift a dynamic body
type AqLift = Phaser.GameObjects.Rectangle & { body: Phaser.Physics.Arcade.Body; yLow: number; yTop: number; im: Phaser.GameObjects.Sprite; rope: Phaser.GameObjects.Graphics };
type Aqueduct = {
  open: { [id: string]: boolean }; flow?: { [id: string]: number };
  sl: { id: AqId; x: number; y: number; im: Phaser.GameObjects.Sprite; cd?: number }[];
  wheels: { id: AqId; im: Phaser.GameObjects.Sprite }[];
  lifts: { id: AqId; c: AqLift; wait?: number; goUp?: boolean; run?: boolean; atEnd?: boolean }[];
  falls: { id: AqId; inv: boolean; push: number; x: number; top: number; bot: number; im: Phaser.GameObjects.Sprite; snd?: number }[];
  chans: { id: AqId; a: number; b: number; r: number }[];
};
type Testudo = {
  up: boolean; hist: { x: number; y: number; f: number }[]; legs: Phaser.GameObjects.Sprite[];
  arrows: { im: Phaser.GameObjects.Sprite; vx: number; vy: number; st: string; life: number; dead?: boolean }[];
  towers: LvScene['ts0']; rams: LvScene['ts1']; shield?: Phaser.GameObjects.Sprite; keys?: { DOWN: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key };
};
type Race = {
  x0: number; end: number; cones: number[][]; car: Phaser.GameObjects.Sprite; laneHi: Phaser.GameObjects.Rectangle; whip: Phaser.GameObjects.Graphics;
  riv: (LvScene['rcRiv'][number] & { x: number; lane: number; y: number; v: number; cd: number; shakeT: number; slowT: number })[];
  x: number; v: number; lane: number; y: number; boostT: number; cd: number; skidT: number; slowT: number; waitT: number; done: boolean;
  wreath?: Phaser.GameObjects.Sprite | null; upHeld?: boolean; downHeld?: boolean; bumps?: number;
};
type RmFx = { kind: 'melon'; im: Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Rectangle; vx: number; vy: number; G: number; tx: number; gy: number; life: number; dead?: boolean }
  | { kind: 'disc' | 'wave'; im: Phaser.GameObjects.Sprite; sh?: undefined; vx: number; x0: number; x1: number; life: number; dead?: boolean };

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    aq: Aqueduct;
    csHatch: { x: number; im: Phaser.GameObjects.Image; st: string; t: number; puffT?: number }[];
    rc: Race;
    rcCones: number[][];
    rcRiv: { im: Phaser.GameObjects.Sprite; x0: number; lane0: number; v0: number; ph: number; }[];
    rmAmph: { im: Phaser.GameObjects.Sprite; x: number; y: number; hit: boolean }[];
    rmFx: RmFx[];
    ts: Testudo;
    ts0: { x: number; y: number; im: Phaser.GameObjects.Sprite; t: number; }[];
    ts1: { x0: number; im: Phaser.GameObjects.Sprite; st: string; dead: boolean; }[];
  }
  interface GameMob {
    hatchT: number;
    stepT: number;
    stuckHp: number;
  }
}
