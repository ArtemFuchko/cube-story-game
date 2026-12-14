// World 17 mechanics: sleepy sheep, the dream fall, the moon swap button, the turning room and the boss mode.
import { CS, H, RUN, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { clearShots, updateShots } from '../shared/combat';
import type { GameHero } from '../../engine/game';

MODE_KEYS.push('sheepG', 'sheeps', 'fallD', 'fallV', 'fallObjs', 'fallCk', 'fallBed', 'fallDone', 'streaks', 'swState', 'swG', 'swParts', 'swBtns', 'rooms', 'roomG', 'roomBusy', 'nmFx', 'nmPeek', 'nmSlide');
export const frameT = (time: number, ms: number, n: number, from = 0) => from + Math.floor(time / ms) % n;
// a flying projectile with its own sprite (the alarm's sound wave): the shared shot list moves it and checks the hit
export function shotSprite(sc: LvScene, key: string, x: number, y: number, vx: number, vy: number, o: { scale?: number; anim?: string; g?: number; life?: number; hit?: number } = {}) {
  const img = sc.add.sprite(x, y, key, 0).setScale(o.scale || CS).setDepth(15).setFlipX(vx < 0);
  if (o.anim) img.play(o.anim);
  (sc.shots = sc.shots || []).push({ img, vx, vy, g: o.g || 0, life: o.life || 3000, r: o.hit || 26 });
  return img;
}

// ---------- 81: sleepy sheep carry Sava over pits too wide to jump ----------
// e.to = the column where the sheep stops; e.pits = [[a, b], ...] pit columns it hops over (a fence stands before each)
EXT_ENTS.sheep = (sc, x, y, e) => {
  if (!sc.sheepG) sc.sheepG = sc.physics.add.group({ allowGravity: false, immovable: true });
  const s = sc.physics.add.sprite(x, y, 'w17_sheep', 0).setScale(CS).setOrigin(140 / 320, 220 / 230).setDepth(6) as Sheep;
  sc.sheepG.add(s); s.body.setAllowGravity(false); s.body.setImmovable(true); s.body.pushable = false;
  s.body.setSize(170, 30).setOffset(50, 76); s.body.checkCollision.down = s.body.checkCollision.left = s.body.checkCollision.right = false;
  s.homeX = x; s.gy = y; s.x1 = (e.to as number) * TILE + TILE / 2; s.st = 'wait'; s.idle = 0;
  s.hops = (e.pits || []).map(([a, b]: number[]) => [a * TILE - 130, (b + 1) * TILE + 90]);
  for (const [a] of e.pits || []) sc.add.image((a - 1) * TILE + TILE / 2, y, 'w17_fence').setOrigin(0.5, 135 / 140).setScale(CS).setDepth(2);
  (sc.sheeps = sc.sheeps || []).push(s);
};
function sheepReset(s: Sheep) { s.st = 'wait'; s.idle = 0; s.carry = false; s.px = s.homeX; s.setPosition(s.homeX, s.gy); s.body.reset(s.homeX, s.gy); s.setVelocity(0, 0); s.setFlipX(false); }
function sheepUpdate(sc: LvScene, dt: number, time: number) {
  const p = sc.player;
  for (const s of sc.sheeps || []) {
    const b = s.body, rider = (p.body.touching.down || p.body.blocked.down) && Math.abs(p.body.bottom - b.top) < 8 && p.x > b.left - 10 && p.x < b.right + 10;
    const hop = s.hops.find(([a, c]: number[]) => s.x > a && s.x < c);
    // Arcade does not carry a rider on a moving body: move Sava by the sheep's last step; in the air arc he sticks to the back
    const dx = s.x - (s.px ?? s.x); s.px = s.x;
    s.carry = rider || (s.carry && !!hop && Math.abs(p.body.bottom - b.top) < 40 && p.body.velocity.y > -300);
    if (s.carry) { p.x += dx; if (hop && !rider) { p.y = b.top; p.setVelocityY(0); } }
    let vx = 0;
    if (s.st === 'wait' && rider) { s.st = 'go'; SFX.tone(500, 300, 0.25, 'sine', 0.05); }
    if (s.st === 'go') {
      s.idle = rider || hop ? 0 : s.idle + dt;
      if (s.idle > 1200) s.st = 'back';
      vx = 170; if (s.x >= s.x1) { s.st = 'done'; vx = 0; }
    } else if (s.st === 'back') {
      if (rider) s.st = 'go'; else { vx = -170; if (s.x <= s.homeX) { s.st = 'wait'; vx = 0; } }
    }
    // over a pit the sheep flies in an arc
    const ty = hop ? s.gy - 140 * Math.sin(Math.PI * Phaser.Math.Clamp((s.x - hop[0]) / (hop[1] - hop[0]), 0, 1)) : s.gy;
    // y is set, not driven by speed: a y speed sized to the frame overshot whenever a frame ran more or fewer physics
    // steps than its length, and the standing sheep shook up and down
    s.setVelocity(vx, 0); s.y = ty;
    s.setFlipX(vx < 0);
    s.setFrame(hop ? 4 : vx ? frameT(time, 120, 4) : 0);
  }
}
MODES.sheep = {
  create(sc) { if (sc.sheepG) sc.physics.add.collider(sc.player, sc.sheepG); },
  update(sc, dt, time) { updateShots(sc, dt); sheepUpdate(sc, dt, time); },
  anim(sc, want) { if ((sc.sheeps || []).some((s) => s.carry) && /_(up|down)$/.test(want)) return sc.ak + '_idle'; },
  respawn(sc) { clearShots(sc); for (const s of sc.sheeps || []) if (s.st !== 'done' || sc.spawn.x < s.x1 - TILE) sheepReset(s); },
};

// ---------- 82: the fall through the dream. Sava falls, the world rushes up; only left and right ----------
// L.fall = [{ k: 'th' | 'pl' | 'gem', x: column, d: depth in px }]; the bed waits at L.depth
const FALL_Y = 170, FALL_V = 260;
MODES.dfall = {
  create(sc) {
    const p = sc.player, L = sc.L; p.body.setAllowGravity(false);
    sc.fallD = 0; sc.fallV = FALL_V; sc.fallCk = 0; sc.fallDone = false;
    sc.fallObjs = L.fall!.map((o) => {
      const x = o.x * TILE + TILE / 2;
      const im = o.k === 'th' ? sc.add.sprite(x, -400, 'w17_thunder', 0).setScale(CS * 0.9).setDepth(6)
        : o.k === 'pl' ? sc.add.sprite(x, -400, 'w17_pillow', 0).setScale(CS).setOrigin(0.5, 120 / 230).setDepth(6)
        : sc.add.image(x, -400, 'diamond').setScale(0.42).setDepth(6);
      return { ...o, x, im, ph: (o.d * 7) % 2600, hit: 0 };
    });
    sc.totalGems = sc.fallObjs.filter((o) => o.k === 'gem').length;
    sc.fallBed = sc.add.image(L.W * TILE / 2, -600, 'w17_bed').setOrigin(0.5, 500 / 520).setScale(CS * 1.3).setDepth(6);
    sc.streaks = []; for (let i = 0; i < 16; i++) sc.streaks.push(sc.add.rectangle(Phaser.Math.Between(0, 1400), Phaser.Math.Between(0, H), 5, 60 + (i % 4) * 26, 0xd8d0ff, 0.22).setScrollFactor(0).setDepth(1));
  },
  move(sc, c) {
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    p.setVelocityX(vx * RUN * 1.1); if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    return true;
  },
  attack() { return true; },
  anim(sc, want) { if (!/_hurt$/.test(want)) return sc.ak + (sc.fallDone ? '_idle' : '_down'); },
  update(sc, dt, time) {
    const p = sc.player, L = sc.L; if (sc.won) return;
    p.x = Phaser.Math.Clamp(p.x, 40, L.W * TILE - 40);
    if (sc.fallDone) { p.setVelocity(0, 0); return; }
    // the pillow bounce makes the speed negative for a moment, then it comes back
    sc.fallV += (FALL_V - sc.fallV) * Math.min(1, dt / 500);
    sc.fallD += sc.fallV * dt / 1000;
    p.setVelocityY((FALL_Y + Math.sin(time / 300) * 6 - p.y) * 6);
    for (const s of sc.streaks) { s.y -= sc.fallV * 2.2 * dt / 1000; if (s.y < -80) { s.y = H + 40; s.x = Phaser.Math.Between(0, sc.scale.width); } }
    if (sc.fallCk < L.depth! * 0.33 && sc.fallD > L.depth! * 0.33 || sc.fallCk < L.depth! * 0.66 && sc.fallD > L.depth! * 0.66) { sc.fallCk = sc.fallD; SFX.play('check'); sc.hearts = Math.max(sc.hearts, 3); sc.hud(); sc.sparkle(p.x, p.y - 50); }
    const py = p.y - 50;
    for (const o of sc.fallObjs) {
      if (!o.im.active) continue;
      const y = FALL_Y + o.d - sc.fallD; o.im.setPosition(o.x, y).setVisible(y > -200 && y < H + 200);
      if (o.k === 'gem') { if (Math.abs(o.x - p.x) < 40 && Math.abs(y - py) < 55) { o.im.destroy(); sc.gems++; sc.hud(); sc.sparkle(o.x, y); SFX.play('gem'); } continue; }
      if (o.k === 'pl') {
        o.hit = Math.max(0, o.hit - dt); o.im.setFrame(o.hit > 0 ? 1 : 0);
        if (!o.hit && Math.abs(o.x - p.x) < 80 && Math.abs(y - p.y) < 40) { o.hit = 400; sc.fallV = -260; p.setVelocityX(Math.sign(p.x - o.x || 1) * 300); SFX.tone(300, 600, 0.15, 'sine', 0.05); sc.puff(p.x, p.y); }
        continue;
      }
      // thunder cloud: asleep most of the time; the bolt under it (and the cloud itself) hurts only while it zaps
      const zap = (time + o.ph) % 2600 > 1700; o.im.setFrame(zap ? 1 : 0);
      if (zap && Math.abs(o.x - p.x) < 60 && py > y - 50 && py < y + 150) sc.hurt(p.x < o.x ? -1 : 1);
      if (zap && time - (o.snd || 0) > 900 && y > 0 && y < H) { o.snd = time; SFX.noise(0.15, 0.06, 1200); }
    }
    const by = FALL_Y + L.depth! - sc.fallD + 40; sc.fallBed.setPosition(L.W * TILE / 2, by);
    if (by - 50 < p.y) {
      sc.fallDone = true; p.setVelocity(0, 0); p.y = by - 50; p.x = Phaser.Math.Clamp(p.x, sc.fallBed.x - 120, sc.fallBed.x + 120);
      sc.goal = sc.fallBed; SFX.tone(400, 200, 0.3, 'sine', 0.06); sc.puff(p.x, p.y); sc.time.delayedCall(500, () => !sc.won && sc.win());
    }
  },
  respawn(sc) { const p = sc.player; p.body.setAllowGravity(false); sc.fallD = sc.fallCk; sc.fallV = FALL_V; p.setPosition(sc.L.W * TILE / 2, FALL_Y); },
};

// ---------- 83: sleep and wake (new mechanic). The moon button swaps the world ----------
// dream platforms (violet) are solid while Sava sleeps, waking shelves (wood) while he is awake; the other set is a
// see-through dashed ghost. Platforms are one-way (land on them from above).
EXT_ENTS.swp = (sc, x, y, e) => {
  if (!sc.swG) { sc.swG = sc.physics.add.staticGroup(); sc.swParts = []; }
  for (let i = 0; i < (e.w || 1); i++) {
    const cx = x + i * TILE, img = sc.add.sprite(cx, e.row * TILE + TILE / 2, e.set === 'r' ? 'w17_rplat' : 'w17_dplat', 0).setDisplaySize(TILE, TILE).setDepth(3);
    const z = sc.add.zone(cx, e.row * TILE + 11, TILE, 20) as SwZone; sc.physics.add.existing(z, true); sc.swG.add(z);
    z.body.checkCollision.down = z.body.checkCollision.left = z.body.checkCollision.right = false;
    sc.swParts.push({ img, z, set: e.set || 'd' });
  }
};
EXT_ENTS.moonb = (sc, x, y, e) => {
  const im = sc.add.sprite(x, e.row * TILE + TILE / 2, 'w17_moonbtn', 0).setScale(CS * 0.75).setDepth(7);
  sc.tweens.add({ targets: im, y: im.y - 6, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
  (sc.swBtns = sc.swBtns || []).push({ im, armed: true });
};
export function setSwap(sc: LvScene, st: string, quiet?: boolean) {
  sc.swState = st;
  for (const q of sc.swParts || []) { const on = q.set === st; q.z.body.enable = on; q.img.setFrame(on ? 0 : 1).setAlpha(on ? 1 : 0.85); }
  if (sc.LV.swapBg && sc.bg[0]) sc.bg[0].setTexture(st === 'd' ? 'w17_dream' : 'w17_room');
  if (quiet) return;
  sc.cameras.main.flash(180, st === 'd' ? 200 : 255, st === 'd' ? 160 : 220, st === 'd' ? 255 : 140);
  if (st === 'd') SFX.tone(700, 300, 0.35, 'sine', 0.06); else SFX.tone(300, 900, 0.25, 'triangle', 0.06);
}
function swapUpdate(sc: LvScene, time: number) {
  const p = sc.player;
  for (const q of sc.swParts || []) if (q.set !== sc.swState) q.img.setFrame(frameT(time, 300, 2, 1));
  for (const b of sc.swBtns || []) {
    b.im.setFrame(frameT(time, 400, 2, sc.swState === 'd' ? 0 : 2));
    const dx = Math.abs(p.x - b.im.x), touch = dx < 50 && b.im.y > p.y - 109 - 40 && b.im.y < p.y + 60;
    if (b.armed && touch && !sc.respawning) { b.armed = false; setSwap(sc, sc.swState === 'd' ? 'r' : 'd'); sc.sparkle(b.im.x, b.im.y); }
    else if (!b.armed && (dx > 90 || b.im.y < p.y - 200 || b.im.y > p.y + 90)) b.armed = true;
  }
}
MODES.dswap = {
  create(sc) { if (sc.swG) sc.physics.add.collider(sc.player, sc.swG); setSwap(sc, 'd', true); },
  update(sc, dt, time) { updateShots(sc, dt); swapUpdate(sc, time); },
  respawn(sc) { clearShots(sc); setSwap(sc, 'd', true); for (const b of sc.swBtns || []) b.armed = true; },
};

// ---------- 84: the turning room (new mechanic). A blinking arrow warns, then the room's furniture turns 90° ----------
// The walls with the doors stay; what is inside turns around the room's centre, and Sava turns with it.
// e.x = the left wall column, e.row = the first inner row, e.n = inner size, e.cells = [[c, r], ...] inner blocks
const ROOM_T = 5200, ROOM_WARN = 1600, ROOM_TURN = 550;
EXT_ENTS.troom = (sc, x, y, e) => {
  if (!sc.roomG) sc.roomG = sc.physics.add.staticGroup();
  const n = e.n!, x0 = (e.x + 1) * TILE, y0 = e.row * TILE, cx = x0 + n * TILE / 2, cy = y0 + n * TILE / 2;
  const cont = sc.add.container(cx, cy).setDepth(3), arrow = sc.add.sprite(cx, cy, 'w17_turn', 0).setScale(CS * 1.2).setDepth(16).setVisible(false);
  const room = { n, x0, y0, cx, cy, cont, arrow, cells: e.cells!.map((c) => [...c]), start: e.cells!.map((c) => [...c]), t: 0, bodies: [] };
  roomBuild(sc, room); (sc.rooms = sc.rooms || []).push(room);
};
function roomBuild(sc: LvScene, room: Room) {
  room.cont.removeAll(true); room.bodies.forEach((z) => z.destroy()); room.bodies = [];
  const h = room.n * TILE / 2;
  for (const [c, r] of room.cells) {
    room.cont.add(sc.add.image(c * TILE + TILE / 2 - h, r * TILE + TILE / 2 - h, 'w17_drawer').setDisplaySize(TILE, TILE));
    const z = sc.add.zone(room.x0 + c * TILE + TILE / 2, room.y0 + r * TILE + TILE / 2, TILE, TILE); sc.physics.add.existing(z, true); sc.roomG.add(z); room.bodies.push(z);
  }
}
function roomTurn(sc: LvScene, room: Room) {
  const p = sc.player, inside = p.x > room.x0 && p.x < room.x0 + room.n * TILE && p.y > room.y0 && p.y < room.y0 + room.n * TILE + 4;
  const bh = p.body.height, sx = p.x - room.cx, sy = p.y - bh / 2 - room.cy;
  sc.roomBusy = room; room.arrow.setVisible(false); SFX.tone(220, 140, 0.5, 'sawtooth', 0.04); sc.cameras.main.shake(ROOM_TURN, 0.004);
  if (inside) { p.body.enable = false; p.setVelocity(0, 0); }
  sc.tweens.addCounter({ from: 0, to: 1, duration: ROOM_TURN, ease: 'Sine.inOut',
    onUpdate: (tw) => {
      const k = tw.getValue(), a = k * Math.PI / 2; room.cont.setRotation(a);
      if (inside) { p.setPosition(room.cx + sx * Math.cos(a) - sy * Math.sin(a), room.cy + sx * Math.sin(a) + sy * Math.cos(a) + bh / 2); p.setAngle(k * 90); }
    },
    onComplete: () => {
      room.cells = room.cells.map(([c, r]: number[]) => [room.n - 1 - r, c]); room.cont.setRotation(0); roomBuild(sc, room);
      if (inside) { p.setAngle(0); roomFree(room, p); p.body.enable = true; p.body.reset(p.x, p.y); p.setVelocity(0, 0); }
      sc.roomBusy = null; SFX.noise(0.18, 0.08, 500);
    } });
}
// after the turn Sava may stand inside a block: lift him onto it, keep him inside the walls
function roomFree(room: Room, p: GameHero) {
  const hw = 17, bh = 109, L = room.x0, R = room.x0 + room.n * TILE, T = room.y0;
  p.x = Phaser.Math.Clamp(p.x, L + hw + 1, R - hw - 1);
  for (let k = 0; k < 8; k++) {
    const hit = room.cells.find(([c, r]: number[]) => { const x = L + c * TILE, y = T + r * TILE; return p.x + hw > x && p.x - hw < x + TILE && p.y > y && p.y - bh < y + TILE; });
    if (!hit) break; p.y = T + hit[1] * TILE - 1;
  }
  if (p.y - bh < T) p.y = T + bh + 1;
}
MODES.droom = {
  create(sc) { if (sc.roomG) sc.physics.add.collider(sc.player, sc.roomG); },
  update(sc, dt, time) {
    const p = sc.player; updateShots(sc, dt);
    if (sc.roomBusy) return;
    for (const room of sc.rooms || []) {
      const near = p.x > room.x0 - 3 * TILE && p.x < room.x0 + room.n * TILE + TILE;
      if (!near) { room.t = 0; room.arrow.setVisible(false); continue; }
      room.t += dt;
      room.arrow.setVisible(room.t > ROOM_T - ROOM_WARN).setFrame(frameT(time, 120, 2)).setAlpha(Math.floor(time / 160) % 2 ? 1 : 0.55);
      if (room.t >= ROOM_T) { room.t = 0; roomTurn(sc, room); }
    }
  },
  anim(sc, want) { if (sc.roomBusy && !sc.player.body.enable) return sc.ak + '_down'; },
  respawn(sc) {
    clearShots(sc); const p = sc.player; p.setAngle(0); p.body.enable = true;
    for (const room of sc.rooms || []) { room.t = 0; room.arrow.setVisible(false); }
  },
};
export function nmFx<T extends NmFx>(sc: LvScene, o: T) { (sc.nmFx = sc.nmFx || []).push(o); return o; }
MODES.dboss = {
  create(sc) { if (sc.swG) sc.physics.add.collider(sc.player, sc.swG); setSwap(sc, 'd', true); },
  update(sc, dt) { updateShots(sc, dt); },
  respawn(sc) { clearShots(sc); },
};

type Sheep = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody & { homeX: number; gy: number; x1: number; st: string; idle: number; hops: number[][]; carry?: boolean; px?: number };
// physics.add.existing(z, true) gives the zone a static body
type SwZone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.StaticBody };
type Room = { n: number; x0: number; y0: number; cx: number; cy: number; cont: Phaser.GameObjects.Container; arrow: Phaser.GameObjects.Sprite; cells: number[][]; start: number[][]; t: number; bodies: Phaser.GameObjects.Zone[] };
type NmFx = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

declare module '../../engine/game' {
  interface Game {
    fallBed: Phaser.GameObjects.Image;
    fallCk: number;
    fallD: number;
    fallObjs: { k: string; x: number; d: number; im: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; ph: number; hit: number; snd?: number }[];
    nmFx: NmFx[];
    roomBusy: Room | null;
    roomG: Phaser.Physics.Arcade.StaticGroup;
    rooms: Room[];
    sheepG: Phaser.Physics.Arcade.Group;
    sheeps: Sheep[];
    streaks: Phaser.GameObjects.Rectangle[];
    swBtns: { im: Phaser.GameObjects.Sprite; armed: boolean; }[];
    swG: Phaser.Physics.Arcade.StaticGroup;
    swParts: { img: Phaser.GameObjects.Sprite; z: SwZone; set: string }[];
    fallDone: boolean;
    fallV: number;
    swState: string;
  }
}
