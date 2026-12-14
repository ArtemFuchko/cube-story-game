// World 8 «Кіберпанк» (levels 36-40): the city of tomorrow among glass towers. Uses the helpers of levels/shared
// (mk, defLevel, loadArt, shoot, updateShots, clearShots, bossBase, bossDown, MODES.fly) and adds one new mechanic,
// holo-bridges: glowing tiles that appear and vanish in rhythm (cyan = stand on it, yellow + flicker = about to go,
// dotted = gone). Also robot dogs, drones, laser turrets, lab terminals that open doors, laser barriers, Sava's
// flying car and the boss Mega-Robot. No word hints: only colours, icons and animation.
// Art is baked in the studio (2d-video engine/cyberlevel.js → assets/w8_*).
import { CS, MOBS, ROWS, SFX, TILE, WORLDS } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, clearShots, mountUp, shoot, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/index';
import type { LevelBuilder } from '../shared/builder';

WORLDS.push({ name: tr('Кіберпанк') });
const W8 = ['w8_city', 'w8_sky', 'w8_street', 'w8_streetdeep', 'w8_metaltop', 'w8_metal', 'w8_glasstop', 'w8_glass', 'w8_ledge', 'w8_vent', 'w8_crate',
  'w8_holo', 'w8_emit', 'w8_dog', 'w8_drone', 'w8_ball', 'w8_turret', 'w8_beam', 'w8_post', 'w8_terminal', 'w8_door', 'w8_car', 'w8_pod', 'w8_mycar', 'w8_mega', 'w8_fist'];
MODE_KEYS.push('holos', 'terms', 'labDoors', 'barriers', 'megaG');
// H = crate steps, C = lab walls and ceiling, I = holo-bridge tiles, G = lab door column (no K: it is the spike tile in engine/game.ts)
const CYBER = { '#': ['w8_street', 'w8_streetdeep'], '=': 'w8_ledge', S: 'w8_glass', D: 'w8_glasstop', H: 'w8_crate', C: 'w8_metal', I: 'w8_holo', G: 'w8_metal' };
const LAB = { ...CYBER, '#': ['w8_metaltop', 'w8_metal'] };
const CYBER_BG: LvLevel['bg'] = [['w8_city', 0, 0.25]];
const CYBER_LOOK = { tint: [0xffffff, 0xeef0ff], haze: [0x2a1e5a, 0.3], lip: [0x3ef0ff, 0.95] };
const CY_RED = 0xff4a4a, CY_CYAN = 0x3ef0ff;
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
const cyOff = (d: number) => d * 0.5 * CS;

// a rooftop: glass block column a..e from row top down, glass roof on top
function cyRoof(b: LevelBuilder, a: number, e: number, top: number) { b.ground(a, e, 'S', top); b.plat(a, e, top, 'D'); }
// an upper-tier roof slab over the street (the street stays open below it)
function cyDeck(b: LevelBuilder, a: number, e: number, top: number) { b.plat(a, e, top, 'D'); b.plat(a, e, top + 1, 'S'); }

// ---------- mobs ----------
// robot dog: trots back and forth; sees the hero close on its level -> red eyes, barks and runs at him
MOBS.robodog = { tex: 'w8_dog', body: [50, 108, 170, 142], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.dir = -1; m.angryT = 0; m.barkT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now, near = Math.abs(p.x - m.x) < 380 && Math.abs(p.body.bottom - m.body.bottom) < 90;
    if (near && m.angryT <= 0) { m.barkT = 400; SFX.tone(520, 380, 0.08, 'square', 0.05); }
    m.angryT = near ? 900 : Math.max(0, m.angryT - dt); m.barkT = Math.max(0, m.barkT - dt);
    if (m.angryT > 0) m.dir = Math.sign(p.x - m.x) || m.dir;
    else if (m.x < m.homeX - 220) m.dir = 1; else if (m.x > m.homeX + 220) m.dir = -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    m.setVelocityX(m.dir * (m.angryT > 0 ? 200 : 70)); m.setFlipX(m.dir < 0);
    m.setFrame(m.angryT > 0 ? (m.barkT > 0 ? 5 : 4 + (Math.floor(t / 120) % 2)) : Math.floor(t / 130) % 4);
  } };
// drone: hovers around its home; when the hero walks under it the eye turns red, then it drops an energy ball
MOBS.cydrone = { tex: 'w8_drone', body: [89, 59, 160, 82], hp: 1, speed: 0, rate: 12,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.cd = 800; m.alertT = 0; },
  upd(sc, m, dt) {
    const p = sc.player, t = sc.time.now / 1000, under = Math.abs(p.x - m.x) < 192 && p.y > m.y;
    m.cd -= dt;
    if (under && m.alertT <= 0 && m.cd <= 0) { m.alertT = 650; SFX.tone(900, 1400, 0.1, 'square', 0.04); }
    if (m.alertT > 0) { m.alertT -= dt; if (m.alertT <= 0) { m.cd = 1300; shoot(sc, m.x, m.y + 30, 0, 60, { key: 'w8_ball', scale: CS * 0.8, g: 700, hit: 22, life: 2500 }); } }
    const tx = m.alertT > 0 ? Phaser.Math.Clamp(p.x, m.homeX - 300, m.homeX + 300) : m.homeX + Math.sin(t * 0.8 + m.ph) * 160;
    m.setVelocity((tx - m.x) * 1.6, (m.homeY + Math.sin(t * 2.4 + m.ph) * 20 - m.y) * 3);
    m.setFlipX(tx < m.x);
    m.setFrame(m.alertT > 0 ? (m.alertT < 250 ? 3 : 2) : Math.floor(sc.time.now / 60) % 2);
  } };
// laser turret: waits (cyan), charges (yellow lens, rings), fires a low red beam for a moment — jump over it
MOBS.turret = { tex: 'w8_turret', body: [12, 20, 146, 175], hp: 3, speed: 0, rate: 3,
  init(sc, m) { m.anims.stop(); m.harmless = true; m.st = 0; m.t = 1200 + Math.random() * 600; m.beam = null; m.fdir = -1; m.setFlipX(true); },
  upd(sc, m, dt) {
    m.setVelocityX(0); m.t -= dt; const d = m.fdir, lx = m.x + d * cyOff(184 * 1.4), ly = m.y + cyOff(-170 * 1.4), len = 7 * TILE;
    if (m.t <= 0) { m.st = ((m.st as number) + 1) % 3; m.t = [1500, 700, 650][m.st]; if (m.st === 1) SFX.tone(300, 900, 0.5, 'sawtooth', 0.03); if (m.st === 2) SFX.noise(0.2, 0.12, 2400); }
    m.setFrame(m.st);
    if (m.st === 2) {
      if (!m.beam) m.beam = sc.add.image(lx, ly, 'w8_beam').setOrigin(0, 0.5).setDepth(9);
      m.beam.setPosition(lx, ly).setDisplaySize(len, 30).setFlipX(d < 0).setOrigin(d < 0 ? 1 : 0, 0.5).setFrame(Math.floor(sc.time.now / 50) % 2);
      const p = sc.player, x0 = Math.min(lx, lx + d * len), x1 = Math.max(lx, lx + d * len);
      if (p.x > x0 && p.x < x1 && p.body.bottom > ly - 6 && p.body.y < ly + 6) sc.hurt(d);
    } else if (m.beam) { m.beam.destroy(); m.beam = null; }
  },
  onHit(sc: LvScene, m: GameMob) { if (m.hp <= 1 && m.beam) { m.beam.destroy(); m.beam = null; } } };
// traffic in the sky (level 37): a taxi or a pod flies left through the lane; touching it hurts
const trafficUpd = (sc: LvScene, m: GameMob) => { const t = sc.time.now / 1000; m.setVelocity(-(m.v || 160), Math.sin(t * 2 + m.ph) * 18); m.setFrame(Math.floor(sc.time.now / 80) % 2); };
const trafficInit = (sc: LvScene, m: GameMob) => { m.body.setAllowGravity(false); m.noCollide = true; m.anims.stop(); m.setFlipX(true); m.ph = Math.random() * 6; m.hp = 999; };
MOBS.taxi = { tex: 'w8_car', body: [20, 45, 345, 130], hp: 999, speed: 0, init: trafficInit, upd: trafficUpd };
MOBS.pod = { tex: 'w8_pod', body: [20, 45, 345, 130], hp: 999, speed: 0, init: trafficInit, upd: trafficUpd };

// ---------- holo-bridges (new mechanic) ----------
// b.plat(a, e, row, 'I') lays the tiles; ent('holo', a, row, { e, per, ph }) sets the rhythm. 0..55% solid, ..78% warning, rest gone.
EXT_ENTS.holo = (sc, x, y, e) => {
  const a = Math.floor(x / TILE), z = e.e!, row = e.row, tiles: Phaser.Types.Physics.Arcade.ImageWithStaticBody[] = [];
  for (let c = a; c <= z; c++) { const t = sc.tileAt && sc.tileAt[c + ',' + row]; if (t) tiles.push(t); }
  for (const c of [a - 0.5, z + 1.5]) sc.add.image(c * TILE, row * TILE + TILE * 0.62, 'w8_emit', 0).setOrigin(0.5, 1).setScale(CS * 0.9).setDepth(3);
  (sc.holos = sc.holos || []).push({ tiles, per: e.per || 3600, ph: e.ph || 0, st: -1 });
};
function updateHolos(sc: LvScene, time: number) {
  for (const h of sc.holos || []) {
    const k = ((time + h.ph) % h.per) / h.per, st = k < 0.55 ? 0 : k < 0.78 ? 1 : 2;
    const flick = st === 1 ? (Math.floor(time / 90) % 2 ? 1 : 0.55) : 1;
    for (const t of h.tiles) t.setAlpha(flick);
    if (st === h.st) continue; h.st = st;
    for (const t of h.tiles) { t.setFrame(st); t.body.enable = st !== 2; }
    if (st === 0) SFX.tone(600, 900, 0.08, 'sine', 0.03); else if (st === 2) SFX.tone(500, 200, 0.1, 'sine', 0.03);
  }
}

// ---------- lab: terminals open doors, laser barriers ----------
// labdoor id: a door sprite over the gate column (G tiles, 4 rows above the floor), wall S above it up to the ceiling
EXT_ENTS.labdoor = (sc, x, y, e) => {
  const im = sc.add.sprite(x, y, 'w8_door', 0).setOrigin(0.5, 1).setScale(CS * 0.9).setDepth(6);
  (sc.labDoors = sc.labDoors || {})[e.id!] = { col: Math.floor(x / TILE), im };
};
EXT_ENTS.terminal = (sc, x, y, e) => {
  const im = sc.add.sprite(x, y, 'w8_terminal', 0).setOrigin(0.5, 1).setScale(CS).setDepth(3);
  const hint = txt(sc, x, y - 150, '⚔︎', 20, '#ffd23f', 5).setDepth(3);
  sc.tweens.add({ targets: hint, y: hint.y - 10, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
  (sc.terms = sc.terms || []).push({ x, y, im, hint, id: e.id!, st: 0 });
};
function updateTerminals(sc: LvScene) {
  const p = sc.player;
  for (const T of sc.terms || []) {
    if (T.st || p.attacking <= 0 || Math.abs(p.x - T.x) > 90 || Math.abs(p.y - T.y) > 90) continue;
    T.st = 1; T.im.setFrame(1); T.hint.destroy(); SFX.play('hit'); sc.cameras.main.shake(120, 0.004);
    sc.time.delayedCall(350, () => {
      if (!T.im.active) return; T.im.setFrame(2); SFX.play('check');
      const D = sc.labDoors && sc.labDoors[T.id]; if (!D) return; D.im.setFrame(1);
      for (let r = 0; r < ROWS; r++) { const key = D.col + ',' + r, t = sc.tileAt && sc.tileAt[key]; if (t) { sc.L.grid[r][D.col] = '.'; t.body.enable = false; t.setVisible(false); delete sc.tileAt[key]; } }
    });
  }
}
// barrier: vertical red laser from the floor emitter to the ceiling emitter (rows top..floor); on/off in rhythm, blinks before it comes on
EXT_ENTS.barrier = (sc, x, y, e) => {
  const top = (e.top || 2) * TILE;
  const lo = sc.add.sprite(x, y, 'w8_post', 0).setOrigin(0.5, 1).setScale(CS).setDepth(4);
  const hi = sc.add.sprite(x, top, 'w8_post', 0).setOrigin(0.5, 1).setScale(CS).setFlipY(true).setDepth(4);
  const beam = sc.add.image(x, top + 20, 'w8_beam').setOrigin(0, 0.5).setAngle(90).setDisplaySize(y - top - 40, 26).setDepth(9);
  (sc.barriers = sc.barriers || []).push({ x, y, top, lo, hi, beam, per: e.per || 3000, ph: e.ph || 0 });
};
function updateBarriers(sc: LvScene, time: number) {
  const p = sc.player;
  for (const B of sc.barriers || []) {
    const k = ((time + B.ph) % B.per) / B.per, on = k < 0.5, warn = !on && k > 0.85;
    B.beam.setVisible(on || (warn && Math.floor(time / 80) % 2 === 0)).setAlpha(on ? 1 : 0.35).setFrame(Math.floor(time / 50) % 2);
    B.lo.setFrame(on || warn ? 0 : 1); B.hi.setFrame(on || warn ? 0 : 1);
    if (on && Math.abs(p.x - B.x) < 20 && p.body.bottom > B.top && p.body.y < B.y) sc.hurt(p.x < B.x ? -1 : 1);
  }
}

// one mode for the whole world: shots, holo-bridges, terminals, barriers (and the car flight on top of it in level 37)
MODES.cyber = {
  create(sc) { sc.holos = sc.holos || []; },
  update(sc, dt, time) { if (!sc.bossOn) updateShots(sc, dt); updateHolos(sc, time); updateTerminals(sc); updateBarriers(sc, time); },
  respawn(sc) { clearShots(sc); },
};

// ---------- 37: Sava's flying car (the fly mode, without lightning, without shooting) ----------
EXT_ENTS.mycar = (sc, x, y) => {
  const s = sc.add.sprite(x, y - 30, 'w8_mycar', 0).setScale(CS).setOrigin(0.5, 195 / 230).setDepth(9); sc.mount = s;
  sc.tweens.add({ targets: s, y: s.y - 10, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
};
const CAR_SEAT = { c: 0.7, dx: 10, dy: -12 };
MODES.carfly = {
  create(sc) { MODES.fly.create!(sc); },
  move(sc, c, dt, time, onGround) { return MODES.fly.move!(sc, c, dt, time, onGround); },
  anim(sc, want) { if (sc.flying && /_(run|idle|up|down|crawl|slide|attack)$/.test(want)) return sc.ak + '_idle'; },
  attack(sc) { return !!sc.flying; },
  update(sc, dt, time) {
    const p = sc.player;
    if (!sc.flying && sc.mount && Math.abs(p.x - sc.mount.x) < 90 && Math.abs(p.y - sc.mount.y) < 110) mountUp(sc, true);
    sc.flourishT = 1e9;
    MODES.fly.update!(sc, dt, time);
    if (sc.flying) {
      const fr = p.frame; p.setCrop(0, 0, fr.width, fr.height * CAR_SEAT.c);
      sc.mount.setScale(CS).setPosition(p.x + CAR_SEAT.dx * (p.flipX ? -1 : 1), p.y + CAR_SEAT.dy).setFlipX(p.flipX).setDepth(11).setFrame(Math.floor(time / 80) % 2);
    }
    updateHolos(sc, time);
  },
  respawn(sc) { MODES.fly.respawn!(sc); },
};

// ---------- 36: Вулиці майбутнього (two tiers: street with robot dogs below, rooftops with diamonds and drones above) ----------
function buildLevel36() {
  const b = mk(210), G = b.G;
  b.ground(0, 209); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('robodog', 18); b.ent('check', 26); b.plat(14, 16, 5, 'H'); b.ent('chest', 15, 5);
  // rooftops: climb by crates and ledges, walk along the glass roofs, drones over them
  b.plat(30, 31, 7, 'H'); b.plat(33, 36, 5); cyDeck(b, 38, 50, 4); b.gems(39, 49, 3); b.ent('cydrone', 46, 2);
  b.ent('robodog', 42); b.ent('robodog', 52); b.plat(52, 55, 5); cyDeck(b, 57, 66, 4); b.ent('chest', 63, 4);
  b.ent('check', 70); b.ent('robodog', 78); b.ent('robodog', 86);
  b.plat(74, 75, 7, 'H'); b.plat(77, 80, 5); cyDeck(b, 82, 98, 4); b.gems(83, 97, 3); b.ent('cydrone', 88, 2); b.ent('cydrone', 95, 2);
  b.ent('check', 104); b.ent('robodog', 110); b.ent('robodog', 116); b.gems(106, 109, 7);
  b.plat(112, 115, 5); cyDeck(b, 118, 128, 4); b.ent('chest', 124, 4); b.plat(130, 134, 5); cyDeck(b, 136, 150, 4); b.gems(137, 149, 3); b.ent('cydrone', 143, 2);
  b.ent('robodog', 132); b.ent('robodog', 146); b.ent('check', 156);
  b.plat(160, 161, 7, 'H'); b.plat(163, 167, 5); cyDeck(b, 169, 186, 4); b.gems(170, 185, 3); b.ent('cydrone', 175, 2); b.ent('cydrone', 182, 2);
  b.ent('robodog', 172); b.ent('robodog', 180); b.ent('chest', 190); b.gems(194, 198, 7);
  b.ent('end', 204);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вулиці майбутнього') };
}

// ---------- 37: Летюча машина (fly between the towers in a stream of flying cars) ----------
function buildLevel37() {
  const b = mk(240), G = b.G;
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7); b.ent('mycar', 10, G);
  for (const [x, r] of [[18, 5], [26, 3], [34, 7], [44, 4], [54, 6], [64, 2], [74, 7], [86, 4], [96, 6], [108, 3], [120, 7], [132, 5], [144, 2], [156, 6], [168, 4], [180, 7], [192, 3], [204, 5], [216, 6]]) b.gems(x, x + 2, r);
  const lanes: [number, number, string][] = [[24, 6, 'taxi'], [32, 3, 'pod'], [40, 8, 'taxi'], [50, 5, 'pod'], [58, 2, 'taxi'], [66, 7, 'pod'], [76, 4, 'taxi'], [84, 8, 'pod'], [92, 2, 'taxi'], [100, 6, 'pod'], [110, 4, 'taxi'], [118, 8, 'pod'],
    [126, 3, 'taxi'], [134, 6, 'pod'], [142, 8, 'taxi'], [150, 4, 'pod'], [158, 2, 'taxi'], [166, 7, 'pod'], [174, 5, 'taxi'], [182, 3, 'pod'], [190, 8, 'taxi'], [198, 5, 'pod'], [206, 2, 'taxi'], [214, 7, 'pod'], [222, 4, 'taxi']];
  for (const [x, r, k] of lanes) b.ent(k, x, r);
  for (const x of [80, 160]) b.ent('airck', x, 7);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Летюча машина') };
}

// ---------- 38: Голо-мости (rooftops over the street far below, bridges of light that come and go) ----------
function buildLevel38() {
  const b = mk(200), G = b.G, R = 6;
  const roof = (a: number, e: number) => cyRoof(b, a, e, R);
  const holo = (a: number, e: number, per: number, ph: number, row = R) => { b.plat(a, e, row, 'I'); b.ent('holo', a, row, { e, per, ph }); };
  roof(0, 10); b.ent('start', 3, R); b.gems(5, 8, R - 2);
  holo(12, 17, 3600, 0); roof(19, 26); b.ent('check', 22, R); b.gems(13, 16, R - 2);
  holo(28, 34, 3600, 1200); roof(36, 41); b.ent('chest', 39, R);
  holo(43, 46, 3000, 0); holo(48, 51, 3000, 1500); roof(53, 58); b.ent('check', 55, R); b.gems(43, 51, R - 2);
  holo(60, 66, 3400, 600, R - 1); b.ent('cydrone', 63, 2); roof(68, 74); b.ent('chest', 72, R);
  holo(76, 79, 2800, 0); holo(81, 84, 2800, 1400); holo(86, 89, 2800, 0); roof(91, 97); b.ent('check', 93, R); b.gems(76, 89, R - 2);
  holo(99, 104, 3200, 0, R - 2); roof(106, 110); b.ent('robodog', 108, R);
  holo(112, 118, 3000, 900); b.ent('cydrone', 115, 2); roof(120, 126); b.ent('check', 122, R); b.ent('chest', 125, R);
  holo(128, 131, 2600, 0); holo(133, 136, 2600, 1300); holo(138, 141, 2600, 0); holo(143, 146, 2600, 1300); roof(148, 154); b.ent('check', 150, R); b.gems(128, 146, R - 2);
  holo(156, 162, 3000, 0, R - 1); b.ent('cydrone', 159, 2); roof(164, 170); b.ent('chest', 168, R);
  holo(172, 178, 2800, 700); roof(180, 199); b.gems(182, 186, R - 2); b.ent('end', 194, R);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Голо-мости') };
}

// ---------- 39: Хакерська лабораторія (hit a terminal to open its door, laser barriers blink on and off, turrets) ----------
function buildLevel39() {
  const b = mk(200), G = b.G;
  b.ceil(0, 199, 1, 'C'); b.ground(0, 199);
  const door = (x: number, id: number) => { b.col(x, 2, G - 5, 'C'); b.col(x, G - 4, G - 1, 'G'); b.ent('labdoor', x, G, { id }); };
  b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('robodog', 16); b.ent('terminal', 22, G, { id: 1 }); door(28, 1); b.ent('check', 31);
  b.ent('barrier', 36, G, { per: 3000 }); b.gems(38, 41, 7); b.ent('barrier', 44, G, { per: 3000, ph: 1500 }); b.plat(47, 50, 5, 'H'); b.ent('chest', 48, 5);
  b.ent('turret', 58, G); b.ent('robodog', 64); b.ent('terminal', 68, G, { id: 2 }); door(74, 2); b.ent('check', 77);
  b.ent('barrier', 82, G, { per: 2600 }); b.ent('barrier', 88, G, { per: 2600, ph: 1300 }); b.ent('barrier', 94, G, { per: 2600 }); b.gems(83, 93, 7);
  b.ent('check', 99); b.ent('turret', 108, G); b.plat(103, 106, 5, 'H'); b.gems(103, 106, 4); b.ent('robodog', 114); b.ent('turret', 122, G);
  b.ent('terminal', 126, G, { id: 3 }); b.plat(118, 120, 5, 'H'); b.ent('chest', 119, 5); door(132, 3); b.ent('check', 135);
  b.ent('barrier', 140, G, { per: 2400 }); b.ent('robodog', 146); b.ent('barrier', 152, G, { per: 2400, ph: 1200 }); b.ent('turret', 162, G);
  b.ent('cydrone', 168, 4); b.ent('terminal', 172, G, { id: 4 }); door(178, 4); b.ent('chest', 184); b.gems(186, 190, 7);
  b.ent('end', 195);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Хакерська лабораторія') };
}

// ---------- 40: Мега-Робот (boss) ----------
// Attacks in turn: a laser gaze that runs along the floor (jump over it), a rocket fist that flies in an arc and comes
// back, two or three drones. After each attack the battery on its back opens (yellow, bolt): only then does it take
// hits. Half health: red visor, the laser and the fist come in pairs.
function buildLevel40() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7);
  b.ent('robodog', 18); b.ent('check', 26); b.plat(30, 33, 5, 'H'); b.ent('chest', 31, 5); b.ent('cydrone', 40, 4); b.ent('robodog', 46);
  b.ent('check', 56); b.ent('turret', 66, G); b.gems(60, 64, 7); b.ent('robodog', 74); b.ent('chest', 82); b.ent('check', 90);
  b.ent('mega', 126);
  b.ent('end', 140);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Мега-Робот'), arena: { x0: 108, x1: 132, trigger: 110 } };
}
const MEGA_F = { calm: 0, calm2: 1, laser: 2, fist: 3, open: 4 };
const MEGA_K = 0.8;   // drawn 20% smaller than baked: at full size his head was under the HUD
EXT_ENTS.mega = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w8_mega', 0).setScale(CS * MEGA_K).setDepth(8);
  k.setOrigin(195 / 350, 690 / 700); k.body.setSize(199, 655).setOffset(90, 35); k.anims.stop(); k.setFlipX(true);
  bossBase(sc, k, { kind: 'mega', name: tr('МЕГА-РОБОТ'), intro: tr('Мега-Робот!'), hp: 24, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => megaUpdate(sc, k, dt, time);
  k.bossKill = () => { megaClear(sc, k); bossDown(sc, k, tr('Мега-Робот вимкнувся!')); };
  k.bossReset = () => { megaClear(sc, k); clearShots(sc); k.state = 'sleep'; k.ph2 = false; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); k.setFlipX(true); };
};
function megaClear(sc: LvScene, k: GameMob) { if (sc.megaG) sc.megaG.clear(); if (k.fist) { sc.tweens.killTweensOf(k.fist); k.fist.destroy(); k.fist = null; } }
const megaFrame = (k: GameMob, f: number) => k.setFrame(k.ph2 && f !== MEGA_F.open ? ({ 0: 5, 1: 5, 2: 6, 3: 7 } as Record<number, number>)[f] : f);
function megaUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, x0 = A.x0 * TILE + 140, x1 = A.x1 * TILE - 140, gy = 9 * TILE, face = k.flipX ? -1 : 1;
  if (!sc.megaG) sc.megaG = sc.add.graphics().setDepth(14);
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  k.t -= dt; updateShots(sc, dt);
  // the battery is shut: hits only clang (no damage) until it opens after an attack
  if (k.state !== 'open') k.graceUntil = time + 60;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'walk'; k.t = 1400; k.cyc = 0; k.pair = 0; }
  if (k.state === 'walk') {
    const d = p.x - k.x; if (Math.abs(d) > 30) k.setFlipX(d < 0);
    k.setVelocityX(Phaser.Math.Clamp(Math.sign(d) * (k.ph2 ? 110 : 75) * (Math.abs(d) > 260 || k.t <= 0 ? 1 : 0), (x0 - k.x) * 3, (x1 - k.x) * 3));
    megaFrame(k, Math.floor(time / 300) % 2 ? MEGA_F.calm2 : MEGA_F.calm);
    const cm = sc.cameras.main, seen = k.x > cm.scrollX + 120 && k.x < cm.scrollX + sc.scale.width - 120;   // attack only when on screen (phones are narrower than the arena)
    if (k.t <= 0 && seen) {
      k.setVelocityX(0); const a = k.cyc++ % 3;
      if (a === 0) { k.state = 'laser'; k.t = 2100; k.lx = null; SFX.tone(400, 1200, 0.5, 'sawtooth', 0.04); }
      else if (a === 1) megaFistGo(sc, k);
      else { k.state = 'call'; k.t = 1500; SFX.play('ready'); for (let i = 0; i < (k.ph2 ? 3 : 2); i++) { const m = sc.spawnMob('cydrone', k.x + (i - 1) * 140, 4 * TILE); sc.graceMob(m, 500); } }
    }
  } else if (k.state === 'laser') {
    // visor glows (0.5 s), then the beam hits the floor in front and runs along it away from the boss
    k.setVelocityX(0); megaFrame(k, MEGA_F.laser); const g = sc.megaG; g.clear();
    const vx = k.x + face * cyOff(110 * 1.1 * MEGA_K), vy = k.y + cyOff(-1103 * 1.1 * MEGA_K), el = 2100 - k.t;
    if (el > 500) {
      const run = (el - 500) / 1600, hx = k.x + face * (90 + run * 760);
      g.lineStyle(26, CY_RED, 0.3); g.beginPath(); g.moveTo(vx, vy); g.lineTo(hx, gy - 6); g.strokePath();
      g.lineStyle(12, CY_RED, 1); g.beginPath(); g.moveTo(vx, vy); g.lineTo(hx, gy - 6); g.strokePath();
      g.lineStyle(4, 0xffffff, 1); g.beginPath(); g.moveTo(vx, vy); g.lineTo(hx, gy - 6); g.strokePath();
      g.fillStyle(0xffb02a, 0.8); g.fillCircle(hx, gy - 6, 16 + Math.sin(time / 30) * 4);
      if (Math.abs(p.x - hx) < 28 && p.body.bottom > gy - 14) sc.hurt(face);
    } else { g.fillStyle(CY_RED, 0.25 + 0.2 * Math.sin(time / 40)); g.fillCircle(vx, vy, 26); }
    if (k.t <= 0) { g.clear(); megaAfter(sc, k, 'laser'); }
  } else if (k.state === 'fist') { k.setVelocityX(0); megaFrame(k, MEGA_F.fist);
    if (k.fist && Math.abs(p.x - k.fist.x) < 50 && Math.abs(p.y - 50 - k.fist.y) < 50) sc.hurt(p.x < k.fist.x ? -1 : 1);
    if (k.t <= 0) { megaClear(sc, k); megaAfter(sc, k, 'fist'); }
  } else if (k.state === 'call') { k.setVelocityX(0); megaFrame(k, MEGA_F.calm); if (k.t <= 0) megaAfter(sc, k, 'call'); }
  else if (k.state === 'open') { k.setVelocityX(0); k.setFrame(MEGA_F.open); if (k.t <= 0) { k.state = 'walk'; k.t = k.ph2 ? 900 : 1300; } }
  if (k.state !== 'open') k.graceUntil = time + 60;
}
// phase 2: laser and fist come in pairs (the second one right after the first, then the battery opens)
function megaAfter(sc: LvScene, k: GameMob, what: string) {
  if (k.ph2 && what !== 'call' && !k.pair) { k.pair = 1; if (what === 'laser') megaFistGo(sc, k); else { k.state = 'laser'; k.t = 2100; } return; }
  k.pair = 0; k.state = 'open'; k.t = k.ph2 ? 1700 : 2300; SFX.play('check');
}
function megaFistGo(sc: LvScene, k: GameMob) {
  const p = sc.player, face = p.x < k.x ? -1 : 1; k.setFlipX(face < 0); k.state = 'fist'; k.t = 2000; SFX.play('swing');
  const sx = k.x + face * cyOff(176 * 1.1 * MEGA_K), sy = k.y + cyOff(-830 * 1.1 * MEGA_K), tx = Phaser.Math.Clamp(p.x, sc.L.arena!.x0 * TILE + 60, sc.L.arena!.x1 * TILE - 60), ty = 9 * TILE - 50;
  const f = k.fist = sc.add.sprite(sx, sy, 'w8_fist', 0).setOrigin(150 / 230, 0.5).setScale(CS).setDepth(13).setFlipX(face < 0);
  const o = { u: 0 }, arc = (u: number, ax: number, ay: number, bx: number, by: number) => [ax + (bx - ax) * u, ay + (by - ay) * u - Math.sin(u * Math.PI) * 170];
  sc.tweens.add({ targets: o, u: 1, duration: 900, ease: 'Sine.inOut', onUpdate: () => { const [x, y] = arc(o.u, sx, sy, tx, ty); f.setPosition(x, y).setFrame(Math.floor(sc.time.now / 60) % 2); },
    onComplete: () => { if (!f.active) return; f.setFlipX(face > 0); const o2 = { u: 0 }; sc.tweens.add({ targets: o2, u: 1, duration: 900, ease: 'Sine.inOut', onUpdate: () => { const [x, y] = arc(o2.u, tx, ty, k.x + face * cyOff(176 * 1.1 * MEGA_K), sy); f.setPosition(x, y); } }); } });
}

// ================= registry: world 8 =================
const cyberLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W8, bg: CYBER_BG, tiles: CYBER, water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: CYBER_LOOK, mode: 'cyber', ...o });
defLevel(36, cyberLevel({ name: tr('Вулиці майбутнього'), build: buildLevel36, music: 'music_level1', winText: tr('Вулиці пройдено!') }));
defLevel(37, cyberLevel({ name: tr('Летюча машина'), build: buildLevel37, mode: 'carfly', storm: false, flySpeed: 200, medal: [100, 140, 190], ckTile: 'w8_crate', music: 'music_level2', winText: tr('Долетіли!') }));
defLevel(38, cyberLevel({ name: tr('Голо-мости'), build: buildLevel38, music: 'music_level3', winText: tr('Голо-мости пройдено!') }));
defLevel(39, cyberLevel({ name: tr('Хакерська лабораторія'), build: buildLevel39, tiles: LAB, music: 'music_level4', winText: tr('Усі двері відчинено!') }));
defLevel(40, cyberLevel({ name: tr('Мега-Робот'), build: buildLevel40, tiles: LAB, music: 'music_level5', medal: [150, 210, 290], goal: 'portal', winText: tr('Місто майбутнього врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    barriers: { x: number; y: number; top: number; lo: Phaser.GameObjects.Sprite; hi: Phaser.GameObjects.Sprite; beam: Phaser.GameObjects.Image; per: number; ph: number; }[];
    holos: { tiles: Phaser.Types.Physics.Arcade.ImageWithStaticBody[]; per: number; ph: number; st: number }[];
    labDoors: { [id: string]: { col: number; im: Phaser.GameObjects.Sprite } };
    megaG: Phaser.GameObjects.Graphics;
    terms: { x: number; y: number; im: Phaser.GameObjects.Sprite; hint: Phaser.GameObjects.Text; id: string | number; st: number }[];
  }
  interface GameMob {
    angryT: number;
    barkT: number;
    fdir: number;
  }
}

// state this file keeps on the level scene and on mobs
declare module '../../engine/game' {
  interface GameMob {
    lx: null;
  }
}
