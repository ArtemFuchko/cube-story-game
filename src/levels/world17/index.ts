// World 17 «Країна снів» (levels 81-85). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, shoot, updateShots, clearShots,
// bossBase, bossDown, makeTreasure). Mechanics: sleepy sheep carry Sava over wide pits (81), a fall through the dream
// where you only steer left and right (82), a moon button that swaps the dream and the waking platforms (83, new),
// a room that turns 90° every few seconds (84, new) and the boss Night Nightmare (85): hit a pillow, the feathers
// make him sneeze, and only then can he be hit. No word hints: only colours, icons and animation.
// Art is baked in the studio (2d-video engine/dreamlevel.js → assets/w17_*).
import { CS, H, MOBS, ROWS, RUN, SFX, TILE, WORLDS } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvLevel, LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, updateShots } from '../shared/combat';
import { makeTreasure } from '../world2/mechanics';
import type { GameMob } from '../../engine/game';
import type { GameHero } from '../../engine/game';

WORLDS.push({ name: tr('Країна снів') });
const W17 = ['w17_dream', 'w17_fall', 'w17_room', 'w17_cloudtop', 'w17_cloud', 'w17_quilttop', 'w17_quilt', 'w17_ledge', 'w17_star', 'w17_floortop', 'w17_floor', 'w17_drawer', 'w17_shelf',
  'w17_dplat', 'w17_rplat', 'w17_moonbtn', 'w17_turn', 'w17_fence', 'w17_bed', 'w17_sheep', 'w17_walker', 'w17_alarm', 'w17_wave', 'w17_bat', 'w17_blot', 'w17_thunder',
  'w17_pillow', 'w17_feather', 'w17_dstar', 'w17_boss', 'w17_peek'];
MODE_KEYS.push('sheepG', 'sheeps', 'fallD', 'fallV', 'fallObjs', 'fallCk', 'fallBed', 'fallDone', 'streaks', 'swState', 'swG', 'swParts', 'swBtns', 'rooms', 'roomG', 'roomBusy', 'nmFx', 'nmPeek', 'nmSlide');
const DREAM = { '#': ['w17_cloudtop', 'w17_cloud'], '=': 'w17_ledge', S: 'w17_quilt', D: 'w17_quilttop', H: 'w17_star', C: 'w17_cloud' };
const BEDROOM = { '#': ['w17_floortop', 'w17_floor'], '=': 'w17_shelf', S: 'w17_drawer', D: 'w17_floortop', H: 'w17_drawer', C: 'w17_drawer' };
const DREAM_LOOK = { tint: [0xffffff], haze: [0x1a1440, 0.22], lip: [0xd8c8ff, 0.9] };
const ROOM_LOOK = { tint: [0xffffff], haze: [0x1a1030, 0.2], lip: [0xffd8a0, 0.85] };
const frameT = (time: number, ms: number, n: number, from = 0) => from + Math.floor(time / ms) % n;
const solidAt = (sc: LvScene, x: number, y: number) => { const r = sc.L.grid[Math.floor(y / TILE)]; return !!r && isSolid(r[Math.floor(x / TILE)]); };
// a mob turns back at walls and at the edge of a pit
function walkTurn(sc: LvScene, m: GameMob) {
  if (m.body.blocked.left) m.dir = 1; else if (m.body.blocked.right) m.dir = -1;
  else if (m.body.blocked.down && !solidAt(sc, m.x + m.dir * (m.body.width / 2 + 8), m.body.bottom + 8)) m.dir = -m.dir;
}
// a flying projectile with its own sprite (the alarm's sound wave): the shared shot list moves it and checks the hit
function shotSprite(sc: LvScene, key: string, x: number, y: number, vx: number, vy: number, o: { scale?: number; anim?: string; g?: number; life?: number; hit?: number } = {}) {
  const img = sc.add.sprite(x, y, key, 0).setScale(o.scale || CS).setDepth(15).setFlipX(vx < 0);
  if (o.anim) img.play(o.anim);
  (sc.shots = sc.shots || []).push({ img, vx, vy, g: o.g || 0, life: o.life || 3000, r: o.hit || 26 });
  return img;
}

// ---------- mobs ----------
// sleepwalking sheep: walks blind with closed eyes and turns at edges; one hit wakes it, then it runs at Sava and butts
MOBS.sleepw = { tex: 'w17_walker', body: [110, 120, 190, 150], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.awake = false; },
  onHit(sc: LvScene, m: GameMob) { if (!m.awake) { m.awake = true; SFX.tone(500, 900, 0.12, 'square', 0.04); } },
  upd(sc, m) {
    const p = sc.player;
    if (m.awake && Math.abs(p.x - m.x) < 460 && Math.abs(p.y - m.y) < 140) m.dir = Math.sign(p.x - m.x) || m.dir;
    walkTurn(sc, m);
    m.setVelocityX(m.dir * (m.awake ? 160 : 55)); m.setFlipX(m.dir < 0);
    m.setFrame(m.awake ? frameT(sc.time.now, 110, 2, 4) : frameT(sc.time.now, 200, 4));
  } };
// grumpy alarm clock: walks to and fro; when Sava is in front it rings and sends a sound wave along the floor
MOBS.alarmc = { tex: 'w17_alarm', body: [100, 110, 125, 200], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.ring = 0; m.cd = 900; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x;
    m.cd -= dt;
    if (m.ring > 0) {
      m.ring -= dt; m.setVelocityX(0); m.setFrame(frameT(sc.time.now, 60, 2, 2));
      if (m.ring <= 0) { m.cd = 2200; SFX.tone(1400, 900, 0.2, 'square', 0.05); shotSprite(sc, 'w17_wave', m.x + m.dir * 50, m.y - 60, m.dir * 330, 0, { hit: 30, life: 1400 }); }
      return;
    }
    if (m.cd <= 0 && Math.abs(dx) < 300 && Math.abs(p.y - m.y) < 90) { m.dir = Math.sign(dx) || m.dir; m.ring = 700; m.setFlipX(m.dir < 0); SFX.tone(1800, 1800, 0.25, 'square', 0.03); return; }
    if (m.x < m.homeX - 110) m.dir = 1; else if (m.x > m.homeX + 110) m.dir = -1;
    walkTurn(sc, m);
    m.setVelocityX(m.dir * 45); m.setFlipX(m.dir < 0); m.setFrame(frameT(sc.time.now, 260, 2));
  } };
// night-light bat: flies around its home; when Sava is near, the lamp on its chest lights up and it dives at him
MOBS.nbat = { tex: 'w17_bat', body: [110, 80, 120, 100], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.st = 'fly'; m.t = 1200; m.homeY = m.y - 20; m.ph = Math.random() * 6; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000; m.t -= dt;
    if (m.st === 'fly') {
      m.setVelocity((m.homeX + Math.sin(t * 0.8 + m.ph) * 160 - m.x) * 1.5, (m.homeY + Math.sin(t * 2.2 + m.ph) * 24 - m.y) * 3);
      m.setFlipX(Math.cos(t * 0.8 + m.ph) < 0); m.setFrame(frameT(sc.time.now, 140, 2));
      if (m.t <= 0 && Math.abs(p.x - m.x) < 320 && p.y > m.y) { m.st = 'aim'; m.t = 450; m.tx = p.x; m.ty = p.y - 50; SFX.tone(900, 1400, 0.1, 'sine', 0.04); }
    } else if (m.st === 'aim') {
      m.setVelocity(0, 0); m.setFrame(2); m.setFlipX(m.tx < m.x);
      if (m.t <= 0) { m.st = 'dive'; m.t = 890; const d = Math.hypot(m.tx - m.x, m.ty - m.y) || 1; m.setVelocity((m.tx - m.x) / d * 360, (m.ty - m.y) / d * 360); }
    } else { m.setFrame(2); if (m.t <= 0) { m.st = 'fly'; m.t = 2400; } }
  } };
// shadow blot: a puddle that crawls to Sava; close up it stretches and jumps at him
MOBS.dblot = { tex: 'w17_blot', body: [70, 230, 220, 100], hp: 2, speed: 0, rate: 5,
  init(sc, m) { m.anims.stop(); m.cd = 800; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 420 && Math.abs(p.y - m.y) < 160, ground = m.body.blocked.down;
    m.cd -= dt;
    if (!ground) { m.setFrame(2); return; }
    if (near) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 120) m.dir = 1; else if (m.x > m.homeX + 120) m.dir = -1;
    walkTurn(sc, m);
    if (near && Math.abs(dx) < 180 && m.cd <= 0) { m.cd = 1500; m.setVelocity(m.dir * 230, -520); SFX.tone(200, 500, 0.12, 'sine', 0.05); m.setFrame(2); return; }
    m.setVelocityX(m.dir * (near ? 80 : 40)); m.setFlipX(m.dir < 0); m.setFrame(frameT(sc.time.now, 240, 2));
  } };
// pillow (boss arena): can't be broken; a hit squashes it and sends the feathers at the Nightmare
MOBS.dpillow = { tex: 'w17_pillow', body: [30, 90, 220, 70], hp: 999, speed: 0,
  init(sc, m) { m.anims.stop(); m.harmless = true; m.body.setAllowGravity(false); m.body.moves = false; m.squashT = 0; },
  onHit(sc: LvScene, m: GameMob) { m.hp = 999; m.squashT = 220; nmPillow(sc, m); },
  upd(sc, m, dt) { m.squashT = Math.max(0, m.squashT - dt); m.setFrame(m.squashT > 0 ? 1 : 0); } };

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
function setSwap(sc: LvScene, st: string, quiet?: boolean) {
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

// ---------- 81-84 layouts ----------
function buildLevel81() {
  const b = mk(200), G = b.G;
  const pit = (a: number, e: number) => { for (let x = a; x <= e; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.'); };
  const tier = (a: number, e: number, top: number) => { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); };
  // gems over a pit sit on the rider's path: the same arc as the sheep hop (140 px up), centred on Sava riding it
  const arcGems = (a: number, e: number) => { const h0 = a * TILE - 130, h1 = (e + 1) * TILE + 90; for (let c = a + 1; c < e; c++) b.gems(c, c, Math.round((296 - 140 * Math.sin(Math.PI * (c * TILE + TILE / 2 - h0) / (h1 - h0)) - TILE / 2) / TILE)); };
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('sleepw', 15); tier(18, 23, 5); b.gems(18, 23, 4); b.ent('chest', 22, 5);
  b.ent('sheep', 29, G, { to: 50, pits: [[37, 44]] }); pit(37, 44); arcGems(37, 44);
  b.ent('check', 53); b.ent('nbat', 59, 5); b.ent('alarmc', 64); tier(68, 78, 5); b.gems(69, 77, 4); b.plat(72, 75, 2, '='); b.gems(72, 75, 1); b.ent('chest', 76, 5);
  b.ent('dblot', 82); b.ent('sheep', 87, G, { to: 112, pits: [[95, 103]] }); pit(95, 103); arcGems(95, 103);
  b.ent('check', 115); b.ent('sleepw', 120); b.ent('nbat', 126, 4); tier(130, 140, 6); b.plat(133, 137, 3, 'H'); b.gems(133, 137, 2); b.ent('alarmc', 136, 6);
  b.ent('sheep', 146, G, { to: 182, pits: [[154, 161], [170, 177]] }); pit(154, 161); pit(170, 177); arcGems(154, 161); arcGems(170, 177);
  b.ent('check', 185); b.ent('dblot', 189); b.gems(190, 193, 7); b.ent('end', 196);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Рахуємо овечок') };
}
function buildLevel82() {
  const b = mk(24);
  b.ent('start', 12, 4);
  const fall: { k: string; x: number; d: number }[] = [], depth = 9200;
  for (let d = 700; d < depth - 500; d += 560) {
    const i = d / 560 | 0, side = (i * 7) % 5;
    fall.push({ k: 'th', x: 3 + side * 4, d });
    if (i % 3 === 1) fall.push({ k: 'pl', x: 21 - side * 3, d: d + 260 });
    for (let g = 0; g < 3; g++) fall.push({ k: 'gem', x: (5 + side * 4 + 8) % 22 + 1, d: d + 180 + g * 70 });
  }
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Падіння крізь сон'), fall, depth };
}
function buildLevel83() {
  const b = mk(200), G = b.G;
  const pit = (a: number, e: number) => { for (let x = a; x <= e; x++) for (let y = G; y < ROWS; y++) b.set(x, y, '.'); };
  const dp = (x: number, row: number, w: number) => b.ent('swp', x, row, { set: 'd', w }), rp = (x: number, row: number, w: number) => b.ent('swp', x, row, { set: 'r', w });
  b.ground(0, 199); b.ent('start', 3); b.gems(6, 9, 7);
  // a pit with a dream bridge
  pit(16, 23); dp(16, 8, 8); b.gems(17, 22, 7); rp(18, 5, 3); b.gems(18, 20, 4);
  // a wall: only the waking shelves lead over it; the moon button stands before the stairs, another one after the wall
  b.ent('moonb', 28, 7); rp(30, 7, 2); rp(32, 5, 2); b.col(36, 3, 8, 'S'); b.gems(34, 37, 2); b.ent('chest', 34, 5);
  b.ent('moonb', 40, 7); b.ent('check', 42); b.ent('sleepw', 46);
  // a long pit: dream, button in the air (jump through it), waking, button, dream
  pit(52, 70); dp(52, 7, 3); b.ent('moonb', 56, 3); rp(57, 7, 3); b.ent('moonb', 61, 3); dp(62, 7, 3); b.ent('moonb', 66, 3); rp(67, 7, 4);
  b.gems(52, 54, 6); b.gems(57, 59, 6); b.gems(62, 64, 6); b.ent('moonb', 73, 7);
  b.ent('check', 76); b.ent('nbat', 80, 4); b.ent('alarmc', 84); b.plat(88, 92, 5, 'D'); b.plat(88, 92, 6, 'S'); b.ent('chest', 90, 5);
  // up the waking shelves to a high ledge, across on dream clouds
  b.ent('moonb', 96, 7); rp(98, 7, 2); rp(100, 5, 2); rp(102, 3, 3); b.gems(102, 104, 2); dp(106, 3, 3); b.ent('moonb', 105, 1);
  pit(108, 120); dp(109, 5, 3); dp(114, 6, 3); dp(119, 7, 2); b.gems(109, 111, 4); b.gems(114, 116, 5);
  b.ent('check', 124); b.ent('dblot', 128); b.ent('sleepw', 134);
  pit(140, 156); b.ent('moonb', 138, 7); rp(140, 8, 3); b.ent('moonb', 145, 4); dp(146, 8, 3); b.ent('moonb', 151, 4); rp(152, 8, 4); b.gems(146, 148, 7);
  b.ent('moonb', 159, 7); b.ent('check', 162); b.ent('nbat', 168, 4); b.ent('dblot', 174); b.ent('alarmc', 180);
  b.gems(184, 188, 7); b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сон і ява') };
}
function buildLevel84() {
  const b = mk(190);
  // the shell: walls of drawers, a low door on the left, a high door on the right (it needs the turned shelf)
  const room = (xl: number, cells: number[][]) => {
    const n = 7, xr = xl + n + 1;
    for (let x = xl; x <= xr; x++) b.set(x, 1, 'S');
    b.col(xl, 1, 5, 'S'); b.col(xr, 1, 2, 'S'); b.col(xr, 6, 8, 'S');
    b.ent('troom', xl, 2, { n, cells });
  };
  const col = (c: number, r0 = 0, r1 = 6) => { const out: number[][] = []; for (let r = r0; r <= r1; r++) out.push([c, r]); return out; };
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 9, 7); b.ent('sleepw', 14);
  room(20, col(4)); b.gems(30, 32, 7);
  b.ent('check', 34); b.ent('alarmc', 40); b.plat(44, 48, 5, '='); b.gems(44, 48, 4); b.ent('nbat', 52, 4); b.ent('chest', 55);
  room(60, [...col(4), [1, 6], [2, 6]]); b.gems(70, 72, 7);
  b.ent('check', 75); b.ent('dblot', 80); b.ent('sleepw', 88); b.plat(92, 96, 5, '='); b.ent('chest', 94, 5); b.gems(98, 101, 7);
  room(104, [...col(4, 1), [1, 3]]); b.gems(114, 116, 7);
  b.ent('check', 119); b.ent('nbat', 124, 4); b.ent('alarmc', 130); b.ent('dblot', 136);
  room(142, [...col(4), [5, 6], [6, 6]]); b.gems(152, 154, 7);
  b.ent('check', 157); b.ent('sleepw', 164); b.plat(168, 172, 5, '='); b.gems(168, 172, 4); b.ent('chest', 176);
  b.gems(180, 183, 7); b.ent('end', 186);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Кімната-обертайка') };
}

// ---------- 85: Нічний Кошмар (boss) ----------
// A blanket ghost in a night cap. In turn: throws alarm clocks, tilts the room (everything slides), hides in the
// wardrobe and swaps sleep and wake. Hitting a pillow sends feathers at him: he sneezes and only then can be hit.
// Three sneezes (three thirds of the bar) beat him.
function buildLevel85() {
  const b = mk(150);
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('sleepw', 18); b.ent('check', 26); b.plat(30, 34, 5, '='); b.ent('chest', 32, 5); b.ent('nbat', 40, 4); b.ent('alarmc', 46);
  b.ent('check', 56); b.ent('dblot', 64); b.gems(60, 64, 7); b.ent('chest', 74); b.ent('check', 90);
  b.ent('dpillow', 112); b.ent('dpillow', 131);
  b.ent('swp', 115, 6, { set: 'd', w: 3 }); b.ent('swp', 127, 6, { set: 'r', w: 3 }); b.ent('swp', 121, 4, { set: 'd', w: 2 });
  b.ent('nmare', 126);
  b.ent('end', 142);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Нічний Кошмар'), arena: { x0: 108, x1: 135, trigger: 110 } };
}
const NM_SCALE = CS * 0.9, NM_F = { idle: 0, idle2: 1, throw: 2, sneeze: 3, sneezeL: 4 };
EXT_ENTS.nmare = (sc, x, y) => {
  const k = sc.mobs.create(x, y - 10, 'w17_boss', 0).setScale(NM_SCALE).setOrigin(300 / 620, 540 / 560).setDepth(8);
  k.body.setAllowGravity(false); k.body.setSize(200, 230).setOffset(200, 290); k.anims.stop(); k.harmless = true; k.noCollide = true; k.setFlipX(true);
  bossBase(sc, k, { kind: 'nmare', name: tr('НІЧНИЙ КОШМАР'), intro: tr('Нічний Кошмар!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => nmUpdate(sc, k, dt, time);
  k.bossKill = () => { nmClear(sc); bossDown(sc, k, tr('Кошмар розвіявся!')); };
  k.bossReset = () => { nmClear(sc); k.state = 'sleep'; k.cyc = 0; k.setAlpha(1).setVisible(true); k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
};
function nmFx<T extends NmFx>(sc: LvScene, o: T) { (sc.nmFx = sc.nmFx || []).push(o); return o; }
function nmClear(sc: LvScene) {
  for (const o of sc.nmFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.nmFx = []; clearShots(sc);
  const cam = sc.cameras.main; sc.tweens.killTweensOf(cam); cam.setRotation(0); sc.nmSlide = 0;
  if (sc.swParts) setSwap(sc, 'd', true);
}
function nmThrow(sc: LvScene, k: GameMob, n: number, gap: number) {
  for (let i = 0; i < n; i++) sc.time.delayedCall(i * gap, () => {
    if (!k.alive || !sc.bossOn) return;
    const p = sc.player, T = 1.05, g = 900, x0 = k.x - 60 * (k.flipX ? 1 : -1), y0 = k.y - 230, tx = p.x + Phaser.Math.Between(-40, 40);
    shotSprite(sc, 'w17_alarm', x0, y0, (tx - x0) / T, ((p.y - 30 - y0) - 0.5 * g * T * T) / T, { scale: CS * 0.45, g, hit: 24, life: 2600 });
    SFX.tone(1600, 1200, 0.08, 'square', 0.03);
  });
}
function nmPillow(sc: LvScene, m: GameMob) {
  const k = sc.king; SFX.tone(400, 700, 0.12, 'sine', 0.05);
  for (let i = 0; i < 6; i++) {
    const f = nmFx(sc, sc.add.image(m.x + Phaser.Math.Between(-40, 40), m.y - 40, 'w17_feather').setScale(CS * 0.6).setDepth(14).setAngle(Phaser.Math.Between(0, 360)));
    const aim = k && k.alive && k.visible && sc.bossOn && k.state !== 'hide';
    sc.tweens.add({ targets: f, x: aim ? k.x + Phaser.Math.Between(-30, 30) : f.x + Phaser.Math.Between(-90, 90), y: aim ? k.y - 220 : f.y - Phaser.Math.Between(60, 140), angle: f.angle + 200, duration: 500 + i * 40, ease: 'Sine.out',
      onComplete: () => { f.destroy(); if (i === 5 && aim && k.alive && k.state !== 'hide' && k.state !== 'sneeze') nmSneeze(sc, k); } });
  }
}
function nmSneeze(sc: LvScene, k: GameMob) { k.state = 'sneeze'; k.t = 2600; k.hpMark = k.hp; k.setVelocity(0, 0); SFX.noise(0.3, 0.12, 2500); sc.cameras.main.shake(200, 0.004); }
function nmUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 90, x1 = A.x1 * TILE - 90, bob = Math.sin(time / 420) * 12, cam = sc.cameras.main;
  k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'float'; k.t = 1500; k.cyc = 0; }
  if (k.state !== 'sneeze') k.graceUntil = time + 60;
  if (sc.nmSlide) p.x = Phaser.Math.Clamp(p.x + sc.nmSlide * dt / 1000, A.x0 * TILE + 20, A.x1 * TILE - 20);
  if (sc.swParts) for (const q of sc.swParts) if (q.set !== sc.swState) q.img.setFrame(frameT(time, 300, 2, 1));
  const face = () => k.setFlipX(p.x < k.x);
  if (k.state === 'float') {
    const tx = Phaser.Math.Clamp(p.x + (p.x < k.x ? 230 : -230), x0, x1);
    k.setVelocity((tx - k.x) * 0.9, (k.homeY + bob - k.y) * 3); face(); k.setFrame(frameT(time, 420, 2));
    if (Math.abs(p.x - k.x) < 60 && p.y > k.y - 200) sc.hurt(p.x < k.x ? -1 : 1);
    const seen = k.x > cam.scrollX + 120 && k.x < cam.scrollX + sc.scale.width - 120;
    if (k.t <= 0 && seen) {
      k.setVelocity(0, 0); const a = k.cyc++ % 3;
      if (a === 0) { k.state = 'throw'; k.t = 1500; nmThrow(sc, k, 3, 330); }
      else if (a === 1) {
        k.state = 'tilt'; k.t = 3400; k.dir = p.x < (x0 + x1) / 2 ? -1 : 1;
        const ar = nmFx(sc, sc.add.sprite(k.x, k.y - 330, 'w17_turn', 0).setScale(CS * 1.2).setFlipX(k.dir < 0).setDepth(16));
        sc.tweens.add({ targets: ar, alpha: 0.4, yoyo: true, repeat: 4, duration: 110 });
        sc.time.delayedCall(1100, () => {
          if (!ar.active) return; ar.destroy(); if (k.state !== 'tilt') return;
          SFX.tone(220, 140, 0.5, 'sawtooth', 0.05); sc.nmSlide = k.dir * 170;
          sc.tweens.add({ targets: cam, rotation: k.dir * 0.13, duration: 400, ease: 'Sine.out', yoyo: true, hold: 1500, onComplete: () => { sc.nmSlide = 0; } });
          nmThrow(sc, k, 1, 0);
        });
      } else {
        k.state = 'hide'; k.t = 3600; SFX.tone(300, 120, 0.4, 'sine', 0.05);
        sc.tweens.add({ targets: k, alpha: 0, duration: 300 });
        const vx0 = Math.max(x0, cam.scrollX + 140), vx1 = Math.min(x1, cam.scrollX + sc.scale.width - 140), wx = p.x - vx0 < vx1 - p.x ? vx1 : vx0, pk = sc.nmPeek = nmFx(sc, sc.add.sprite(wx, 9 * TILE, 'w17_peek', 0).setOrigin(0.5, 980 / 1000).setScale(CS * 0.85).setDepth(4).setAlpha(0));
        sc.tweens.add({ targets: pk, alpha: 1, duration: 300 });
        sc.time.delayedCall(900, () => { if (k.state === 'hide' && sc.bossOn) { const b = sc.spawnMob('dblot', wx, 9 * TILE); sc.summoned.push(b); setSwap(sc, sc.swState === 'd' ? 'r' : 'd'); } });
        sc.time.delayedCall(2300, () => { if (k.state === 'hide' && sc.bossOn) setSwap(sc, sc.swState === 'd' ? 'r' : 'd'); });
      }
    }
  } else if (k.state === 'throw') {
    k.setVelocity(0, (k.homeY + bob - k.y) * 3); face(); k.setFrame(NM_F.throw);
    if (k.t <= 0) { k.state = 'float'; k.t = 1400; }
  } else if (k.state === 'tilt') {
    k.setVelocity(0, (k.homeY + bob - k.y) * 3); face(); k.setFrame(frameT(time, 300, 2));
    if (k.t <= 0) { k.state = 'float'; k.t = 1200; }
  } else if (k.state === 'hide') {
    k.setVelocity(0, 0); if (sc.nmPeek) sc.nmPeek.setFrame(frameT(time, 500, 2));
    if (k.t <= 0) {
      const pk = sc.nmPeek; sc.nmPeek = null; k.state = 'float'; k.t = 1600;
      if (pk) { k.setPosition(pk.x, k.homeY); sc.tweens.add({ targets: pk, alpha: 0, duration: 300, onComplete: () => pk.destroy() }); }
      sc.tweens.add({ targets: k, alpha: 1, duration: 300 }); sc.puff(k.x, k.y - 100);
    }
  } else if (k.state === 'sneeze') {
    // the facing-left sneeze is its own frame, so the «АПЧХИ!» in the art is never mirrored
    k.setVelocity(0, (k.homeY + 20 - k.y) * 3); k.setFlipX(false).setFrame(p.x < k.x ? NM_F.sneezeL : NM_F.sneeze);
    // one sneeze = one third of the bar, whatever hit him (a sword or a super move)
    if (k.hp < k.hpMark) {
      k.hp = Math.floor(k.hp / 3) * 3; if (k.hp >= k.hpMark) k.hp = k.hpMark - 3; sc.bossBar();
      if (k.hp <= 0) { sc.killBoss(k); return; }
      k.state = 'float'; k.t = 1300; k.graceUntil = time + 600;
    } else if (k.t <= 0) { k.state = 'float'; k.t = 1000; }
  }
}
MODES.dboss = {
  create(sc) { if (sc.swG) sc.physics.add.collider(sc.player, sc.swG); setSwap(sc, 'd', true); },
  update(sc, dt) { updateShots(sc, dt); },
  respawn(sc) { clearShots(sc); },
};

// ================= registry: world 17 =================
const dreamLevel = (o: Partial<LvLevel> & Pick<LvLevel, 'build' | 'music'>): LvLevel => ({ medal: [120, 170, 230], lazy: W17, tiles: DREAM, bg: [['w17_dream', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: DREAM_LOOK, ...o });
defLevel(81, dreamLevel({ name: tr('Рахуємо овечок'), build: buildLevel81, mode: 'sheep', music: 'music_level1', winText: tr('Усіх овечок пораховано!') }));
defLevel(82, dreamLevel({ name: tr('Падіння крізь сон'), build: buildLevel82, mode: 'dfall', medal: [45, 55, 75], bg: [['w17_fall', 0, 0]], music: 'music_level2', winText: tr('М’яке приземлення!') }));
defLevel(83, dreamLevel({ name: tr('Сон і ява'), build: buildLevel83, mode: 'dswap', swapBg: true, music: 'music_level3', winText: tr('Прокинувся!') }));
defLevel(84, dreamLevel({ name: tr('Кімната-обертайка'), build: buildLevel84, mode: 'droom', tiles: BEDROOM, bg: [['w17_room', 0, 0.2]], look: ROOM_LOOK, medal: [130, 180, 250], music: 'music_level4', winText: tr('Кімнату пройдено!') }));
defLevel(85, dreamLevel({ name: tr('Нічний Кошмар'), build: buildLevel85, mode: 'dboss', tiles: BEDROOM, bg: [['w17_room', 0, 0.2]], look: ROOM_LOOK, medal: [150, 210, 290], goal: 'portal', music: 'music_level5', winText: tr('Сни знову солодкі!') }));

type Sheep = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody & { homeX: number; gy: number; x1: number; st: string; idle: number; hops: number[][]; carry?: boolean; px?: number };
// physics.add.existing(z, true) gives the zone a static body
type SwZone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.StaticBody };
type Room = { n: number; x0: number; y0: number; cx: number; cy: number; cont: Phaser.GameObjects.Container; arrow: Phaser.GameObjects.Sprite; cells: number[][]; start: number[][]; t: number; bodies: Phaser.GameObjects.Zone[] };
type NmFx = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    fallBed: Phaser.GameObjects.Image;
    fallCk: number;
    fallD: number;
    fallObjs: { k: string; x: number; d: number; im: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; ph: number; hit: number; snd?: number }[];
    nmFx: NmFx[];
    nmPeek: Phaser.GameObjects.Sprite | null;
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
    nmSlide: number;
    swState: string;
  }
  interface GameMob {
    awake: boolean;
    hpMark: number;
    ring: number;
  }
}
