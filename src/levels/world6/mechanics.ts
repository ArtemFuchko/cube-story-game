// World 6 mechanics: street props, puddles, traffic, manholes and the flooded sewer, skate ride, crane hooks.
import { CS, RUN, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { clearShots, splash, stompCheck, updateShots } from '../shared/combat';
import { topInset, txt } from '../../ui/ui';
import { updatePads } from '../world4/mechanics';

MODE_KEYS.push('puddles', 'slipT', 'slipDir', 'cars', 'lanes', 'bounceT', 'hydrants', 'floods', 'junk', 'surfaces', 'inFlood', 'onHook', 'hookCd', 'hooks');

const hush6 = (sc: LvScene, fn: () => void) => { const b = sc.banner; sc.banner = () => {}; try { return fn(); } finally { sc.banner = b; } };
// a backdrop for one stretch of the level: drawn above the level backdrop but below the tiles (same depth 0, display order)
const zoneImage = (sc: LvScene, key: string, a: number, e: number) => { const im = sc.add.image(a * TILE, 0, key).setOrigin(0).setDisplaySize((e - a + 1) * TILE, WORLD_H).setDepth(0);
  sc.children.sendToBack(im); ([] as LvScene['bg']).concat(sc.bg || []).slice().reverse().forEach(l => l && l.active && sc.children.sendToBack(l)); return im; };

// ---------- props ----------
EXT_ENTS.cone = (sc, x, y) => { sc.add.image(x, y + 2, 'w6_cone').setOrigin(0.5, 0.98).setScale(CS).setDepth(4); (sc.obstacles = sc.obstacles || []).push({ x, top: y - 70, w: 26, hit: false }); };
// a parked car: its roof (the cab, x-70..x+50) holds the hero; a hero who got above the car passed it and is not hurt
EXT_ENTS.parked = (sc, x, y, e) => {
  sc.add.image(x, y + 2, 'w6_car', e.kind || 0).setOrigin(0.66, 0.97).setScale(CS).setDepth(4).setFlipX(true);
  const roof = sc.solids.create(x - 10, y - 97, null!).setDisplaySize(120, 16).setVisible(false).refreshBody();
  Object.assign(roof.body.checkCollision, { down: false, left: false, right: false });   // solid from above only: a hero who hit the car rides on
  (sc.obstacles = sc.obstacles || []).push({ x, top: y - 100, w: 120, hit: false, roof: true });
};
// puddle: stepping in it makes the hero slide forward a little with a splash, like a short patch of ice
EXT_ENTS.puddle = (sc, x, y) => { (sc.puddles = sc.puddles || []).push({ x, y, cool: 0 }); const g = sc.add.graphics().setDepth(3); g.fillStyle(0x1c1420, 1); g.fillRect(x - 58, y - 6, 116, 8); g.fillRect(x - 40, y - 10, 80, 6);
  g.fillStyle(0x3a7ab0, 1); g.fillRect(x - 55, y - 4, 110, 4); g.fillRect(x - 37, y - 8, 74, 6); g.fillStyle(0x8ac8f0, 1); g.fillRect(x - 24, y - 7, 30, 2); };
// barrier: the post and arm are one picture; the arm itself is a row of invisible solid tiles (R) from the builder
EXT_ENTS.barrier = (sc, x, y) => sc.add.image(x - 20, y + 2, 'w6_barrier', 0).setOrigin(0.33, 0.98).setScale(CS).setDepth(3);

// hydrant: calm, then angry (a tell), then a water jet that pushes the hero back without hurting him
EXT_ENTS.hydrant = (sc, x, y, e) => {
  const im = sc.add.sprite(x, y + 2, 'w6_hydrant', 0).setOrigin(0.15, 0.98).setScale(CS).setDepth(4).setFlipX(e.dir! < 0);
  if (e.dir! < 0) im.setOrigin(0.85, 0.98);
  (sc.hydrants = sc.hydrants || []).push({ im, x, y, dir: e.dir || 1, t: e.delay || 0, st: 0 });
};
function updateHydrants(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const h of sc.hydrants || []) {
    h.t -= dt; if (h.t <= 0) { h.st = (h.st + 1) % 3; h.t = [1600, 700, 1400][h.st]; h.im.setFrame(h.st); if (h.st === 2) SFX.noise(0.3, 0.06, 2400); }
    if (h.st !== 2 || sc.respawning) continue;
    const near = h.dir > 0 ? p.x - h.x : h.x - p.x;
    if (near > 20 && near < 290 && p.body.bottom > h.y - 95 && p.body.y < h.y - 40) p.setVelocity(h.dir * 420, Math.min(p.body.velocity.y, -120));
  }
}
// manhole down (open, steam, a falling arrow icon) and the spot where it comes out; standing on it moves the hero there
EXT_ENTS.manhole = (sc, x, y, e) => {
  sc.add.sprite(x, y + 6, 'w6_manhole_open', 0).setOrigin(0.36, 0.87).setScale(CS).setDepth(3);
  (sc.pads = sc.pads || []).push({ x, y, to: e.to! });
  const a = sc.add.sprite(x, y - 70, 'w6_exit', 0).setScale(CS * 0.8).setDepth(3).setFlipY(true); sc.tweens.add({ targets: a, y: y - 56, yoyo: true, repeat: -1, duration: 420 });
};
EXT_ENTS.manholex = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; sc.add.image(x, y + 4, 'w6_manhole').setScale(CS).setDepth(3); };
// exit plate under a light shaft: chevrons rise, standing on it climbs out
EXT_ENTS.exitpad = (sc, x, y, e) => { sc.add.sprite(x, y + 4, 'w6_exit', 0).setOrigin(0.5, 0.97).setScale(CS).setDepth(3).play('w6_exit_up'); (sc.pads = sc.pads || []).push({ x, y, to: e.to! }); };

MODES.bridge6 = {
  update(sc, dt) {
    const p = sc.player, onGround = p.body.blocked.down || p.body.touching.down; sc.slipT = Math.max(0, (sc.slipT || 0) - dt);
    for (const d of sc.puddles || []) {
      d.cool = Math.max(0, d.cool - dt);
      if (d.cool > 0 || !onGround || Math.abs(p.x - d.x) > 50 || Math.abs(p.body.bottom - d.y) > 12) continue;
      d.cool = 900; sc.slipT = 500; sc.slipDir = Math.sign(p.body.velocity.x) || p.facing || 1; splash(sc, p.x, d.y);
    }
    if (sc.slipT > 0 && !sc.respawning) p.setVelocityX(sc.slipDir * RUN * 1.3);
  },
  respawn(sc) { sc.slipT = 0; },
};

EXT_ENTS.lane = (sc, x, y, e) => { (sc.lanes = sc.lanes || []).push({ a: e.a! * TILE, e: e.e! * TILE, y, gap: e.gap!, t: 600 }); };
const CAR = { half: 125, roof: 104, hood: 70 };
function spawnCar(sc: LvScene, L: LvScene['lanes'][number]) {
  const kind = Phaser.Math.Between(0, 2), im = sc.add.sprite(L.e + 160, L.y + 2, 'w6_carlit', kind).setScale(CS).setDepth(9).setFlipX(true);
  im.setOrigin(0.66, 0.97);
  sc.time.delayedCall(900, () => im.active && im.setTexture('w6_car', kind));
  sc.tweens.add({ targets: im, scaleY: CS * 0.97, yoyo: true, repeat: -1, duration: 160 });
  (sc.cars = sc.cars || []).push({ im, L, v: Phaser.Math.Between(240, 320) * (sc.catchK || 1) });
}
MODES.traffic6 = {
  create(sc) { sc.cars = []; },
  update(sc, dt) {
    const p = sc.player; sc.bounceT = Math.max(0, (sc.bounceT || 0) - dt);
    for (const L of sc.lanes || []) {
      if (p.x < L.a - 200 || p.x > L.e) continue;
      L.t -= dt; if (L.t <= 0) { L.t = L.gap + Phaser.Math.Between(0, 800); spawnCar(sc, L); }
    }
    for (const c of sc.cars) {
      c.im.x -= c.v * dt / 1000;
      if (c.im.x < c.L.a - 160) { c.im.destroy(); c.dead = true; continue; }
      if (Math.abs(p.x - c.im.x) > CAR.half + 18 || sc.respawning || sc.bounceT > 0) continue;
      const top = c.L.y - (Math.abs(p.x - c.im.x) < CAR.half * 0.5 ? CAR.roof : CAR.hood);
      if (p.body.bottom < top - 4) continue;
      if (p.body.velocity.y > 0 && p.body.bottom < top + 22) { p.setVelocityY(-760); p.y = top - 1; sc.bounceT = 300; SFX.play('jump'); sc.puff(p.x, top); }
      else if (p.inv <= 0) { sc.hurt(-1); p.setVelocity(-260, -420); }
    }
    sc.cars = sc.cars.filter(c => !c.dead);
    updateHydrants(sc, dt); updateShots(sc, dt); stompCheck(sc, dt);
  },
  respawn(sc) { (sc.cars || []).forEach(c => c.im.destroy()); sc.cars = []; (sc.lanes || []).forEach(L => L.t = 1200); clearShots(sc); },
};

EXT_ENTS.zone = (sc, x, y, e) => zoneImage(sc, e.key!, e.a!, e.e!);
EXT_ENTS.spot = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; };
EXT_ENTS.flood = (sc, x, y, e) => { (sc.floods = sc.floods || []).push({ a: e.a! * TILE, e: (e.e! + 1) * TILE }); sc.add.rectangle(e.a! * TILE, 0, (e.e! - e.a! + 1) * TILE, WORLD_H, 0x2a8a90, 0.16).setOrigin(0).setDepth(48); };
EXT_ENTS.airpipe = (sc, x, y) => { sc.add.image(x, y + 2, 'w6_airpipe').setOrigin(0.5, 0.96).setScale(CS).setDepth(2); (sc.vents = sc.vents || []).push({ x, y: y - 50, t: 0 }); };
EXT_ENTS.junk = (sc, x, y, e) => {
  const yy = e.row * TILE + TILE / 2, im = sc.add.image(x, yy, e.k!).setScale(e.k === 'w6_cone' ? CS * 1.2 : CS * 0.7).setDepth(6).setRotation(e.rot || 0);
  (sc.junk = sc.junk || []).push({ im, x, y: yy, ph: Math.random() * 6, r: e.k === 'w6_bag' ? 44 : 34 });
};
EXT_ENTS.surface = (sc, x, y, e) => {
  (sc.surfaces = sc.surfaces || []).push({ x, to: e.to! });
  const g = sc.add.graphics().setDepth(2); g.fillStyle(0xfff6c8, 0.22); g.fillTriangle(x - 40, 0, x + 40, 0, x, 6 * TILE); g.fillStyle(0xfff6c8, 0.5); g.fillRect(x - 46, 0, 92, 10);
  const a = sc.add.sprite(x, 2.4 * TILE, 'w6_exit', 0).setScale(CS).setDepth(3).play('w6_exit_up'); sc.tweens.add({ targets: a, y: a.y - 12, yoyo: true, repeat: -1, duration: 500 });
};
const inFlood = (sc: LvScene, x: number) => (sc.floods || []).some((f) => x > f.a && x < f.e);
MODES.sewer = {
  create(sc) {
    sc.air = 100; sc.airHurtT = 0; sc.strokeT = 0; sc.inFlood = false;
    const top = topInset(); sc.airG = sc.add.graphics().setScrollFactor(0).setDepth(101); sc.airY = 58 + top;
    sc.airIcon = txt(sc, 26, sc.airY, '◯', 18, '#c8ffff', 4).setScrollFactor(0).setDepth(101).setVisible(false);
  },
  move(sc, c, dt, time, onGround) {
    const now = inFlood(sc, sc.player.x);
    if (now !== sc.inFlood) { sc.inFlood = now; sc.player.body.setAllowGravity(!now); if (now) sc.air = 100; sc.airIcon.setVisible(now); if (!now) sc.airG.clear(); }
    return now ? MODES.swim.move!(sc, c, dt, time, onGround) : false;
  },
  update(sc, dt, time) {
    const p = sc.player; updatePads(sc, dt); updateShots(sc, dt);
    const t = time / 1000;
    for (const j of sc.junk || []) {
      j.im.x = j.x + Math.sin(t * 0.5 + j.ph) * 40; j.im.y = j.y + Math.sin(t * 0.9 + j.ph) * 26; j.im.rotation += 0.0004 * dt;
      if (!sc.respawning && p.inv <= 0 && Math.abs(p.x - j.im.x) < j.r && Math.abs(p.y - 55 - j.im.y) < j.r + 24) sc.hurt(p.x < j.im.x ? -1 : 1);
    }
    for (const s of sc.surfaces || []) {
      if (sc.padCd > 0 || Math.abs(p.x - s.x) > 60 || p.y > 3.6 * TILE) continue;
      const to = sc.padTo && sc.padTo[s.to]; if (!to) continue;
      sc.padCd = 900; SFX.tone(400, 1200, 0.2, 'sine', 0.08); sc.cameras.main.flash(150, 220, 255, 240);
      p.setPosition(to.x, to.y - 10); p.setVelocity(0, -300); sc.cameras.main.centerOn(to.x, sc.cameras.main.midPoint.y);
    }
    if (!sc.inFlood || sc.won) return;
    hush6(sc, () => MODES.swim.update!(sc, dt, time));
  },
  respawn(sc) { sc.air = 100; clearShots(sc); },
};

MODES.ride6 = {
  create(sc) { hush6(sc, () => MODES.ride.create!(sc)); },
  move(sc, c, dt, time, onGround) { return MODES.ride.move!(sc, c, dt, time, onGround); },
  anim(sc, want, onGround) { return MODES.ride.anim!(sc, want, onGround); },
  update(sc, dt, time) { MODES.ride.update!(sc, dt, time); },
  respawn(sc) { MODES.ride.respawn!(sc); },
};

const HOOK = { bar: 88, v: 130 };
EXT_ENTS.hook = (sc, x, y, e) => {
  const im = sc.add.image(x, e.row * TILE - HOOK.bar, 'w6_hook').setOrigin(0.5, 0).setScale(CS).setDepth(10);
  const cable = sc.add.graphics().setDepth(9);
  (sc.hooks = sc.hooks || []).push({ im, cable, a: e.a! * TILE + TILE / 2, e: e.e! * TILE + TILE / 2, dir: 1, wait: 0, y: e.row * TILE });
};
function updateHooks(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const h of (sc.hooks || []) as CraneHook[]) {
    const was = h.im.x;
    if (h.wait > 0) h.wait -= dt; else { h.im.x += h.dir * HOOK.v * dt / 1000; if ((h.dir > 0 && h.im.x >= h.e) || (h.dir < 0 && h.im.x <= h.a)) { h.im.x = Phaser.Math.Clamp(h.im.x, h.a, h.e); h.dir *= -1; h.wait = 700; } }
    h.cable.clear(); h.cable.lineStyle(8, 0x1c1420, 1); h.cable.lineBetween(h.im.x, 0, h.im.x, h.im.y + 4); h.cable.lineStyle(3, 0x8a8a96, 1); h.cable.lineBetween(h.im.x, 0, h.im.x, h.im.y + 4);
    if (sc.onHook === h) { p.setPosition(h.im.x, h.y + 110); p.setVelocity((h.im.x - was) * 1000 / Math.max(dt, 1), 0); continue; }
    if (!sc.onHook && (sc.hookCd || 0) <= 0 && !sc.respawning && Math.abs(p.x - h.im.x) < 46 && p.y - 150 < h.y + 20 && p.y - 150 > h.y - 70) { sc.onHook = h; p.body.setAllowGravity(false); SFX.play('check'); }
  }
  sc.hookCd = Math.max(0, (sc.hookCd || 0) - dt);
}
function dropHook(sc: LvScene, jump: boolean) { const p = sc.player; if (!sc.onHook) return; sc.onHook = null; sc.hookCd = 500; p.body.setAllowGravity(true); if (jump) { p.setVelocityY(-520); SFX.play('jump'); } }
MODES.crane6 = {
  create(sc) { sc.onHook = null; sc.hookCd = 0; },
  move(sc, c) { if (!sc.onHook) return false; if (c.jump && !sc.jumpHeld) dropHook(sc, true); sc.player.facing = 1; return true; },
  anim(sc) { if (sc.onHook) return sc.ak + '_idle'; },
  update(sc, dt) { updateHooks(sc, dt); updatePads(sc, dt); if (!sc.bossOn) updateShots(sc, dt); },
  respawn(sc) { dropHook(sc, false); clearShots(sc); },
};

type CraneHook = { im: Phaser.GameObjects.Image; cable: Phaser.GameObjects.Graphics; a: number; e: number; dir: number; wait: number; y: number };

declare module '../../engine/game' {
  interface Game {
    cars: { im: Phaser.GameObjects.Sprite; L: Game['lanes'][number]; v: number; dead?: boolean }[];
    floods: { a: number; e: number; }[];
    // any: world14 keeps other objects under the same name (lasso hooks); one shape for both needs world14 typed first
    // world 6 crane hooks and world 14 lasso hooks share the field; each world reads only its own kind
    hooks: (CraneHook | { x: number; y: number; im: Phaser.GameObjects.Image; tx: number; ty: number })[];
    hydrants: { im: Phaser.GameObjects.Sprite; x: number; y: number; dir: number; t: number; st: number; }[];
    inFlood: boolean;
    junk: { im: Phaser.GameObjects.Image; x: number; y: number; ph: number; r: number; }[];
    lanes: { a: number; e: number; y: number; gap: number; t: number }[];
    obstacles: { x: number; top: number; w: number; hit: boolean; roof?: boolean }[];
    onHook: CraneHook | null;
    padTo: { [id: string]: { x: number; y: number } };
    pads: { x: number; y: number; to: string | number; im?: Phaser.GameObjects.Image }[];
    puddles: { x: number; y: number; cool: number; }[];
    slipDir: number;
    surfaces: { x: number; to: string | number }[];
    bounceT: number;
    hookCd: number;
    slipT: number;
  }
}
