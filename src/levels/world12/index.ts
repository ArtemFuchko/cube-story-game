// World 12 «Іграшкова кімната» (levels 56-60). Uses the helpers of levels/shared and of the earlier worlds (mk, defLevel, bossBase, bossDown, stompCheck)
// and adds: a big book that a sword hit opens into a bridge, bricks the hero places himself (a bag holds three), an RC car
// the hero drives under a gate onto its floor button, a pogo spring that always bounces (jump at the landing = high bounce),
// wind-up soldiers, beach balls, jacks-in-the-box, spinning tops and the boss Plush Bear on his toy chest.
// No word hints: only icons and animation. Art is baked in the studio (2d-video engine/toylevel.js → assets/w12_*).
import { CS, MOBS, ROWS, RUN, SFX, TILE, WORLDS, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene, LvLevel, LvLevelOpts } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { defLevel, mk } from '../shared/builder';
import { bossBase, bossDown, stompCheck } from '../shared/combat';
import { txt } from '../../ui/ui';
import type { GameMob } from '../../engine/game';
import { makeTreasure } from '../world2/mechanics';
import type { LevelBuilder } from '../shared/builder';

WORLDS.push({ name: tr('Іграшкова кімната') });
const W12 = ['w12_room', 'w12_lair', 'w12_floor', 'w12_floord', 'w12_book', 'w12_bookb', 'w12_bookg', 'w12_block', 'w12_box', 'w12_brickr', 'w12_brickb',
  'w12_bricky', 'w12_brickg', 'w12_bigbook', 'w12_bag', 'w12_car', 'w12_remote', 'w12_button', 'w12_gate', 'w12_pogo', 'w12_soldier', 'w12_ball',
  'w12_jack', 'w12_top', 'w12_bear', 'w12_pillow', 'w12_fluff'];
MODE_KEYS.push('tbooks', 'brickN', 'brickC', 'ghost', 'ghostR', 'bagHud', 'bagBricks', 'tbags', 'rcs', 'rcOn', 'tgates', 'tbuttons', 'pogoS', 'beFx', 'beG');
const TOY = { '#': ['w12_floor', 'w12_floord'], '=': 'w12_book', S: 'w12_block', C: 'w12_bookb', D: 'w12_bookg', H: 'w12_box', G: 'w12_block' };
const TOY_LOOK = { tint: [0xffffff], haze: [0x2e2846, 0.12], lip: [0xfff0c8, 0.9] };
const BRICKS = ['w12_brickr', 'w12_brickb', 'w12_bricky', 'w12_brickg'];
const GY12 = 9 * TILE;
// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
const tyOff = (d: number) => d * 0.5 * CS;

type ToySolid = Phaser.Types.Physics.Arcade.ImageWithStaticBody & { cell: number[] };
// a solid cell added while the level runs (brick, open book, shut gate); tex null = invisible
export function toySolid(sc: LvScene, c: number, r: number, tex: string | null): ToySolid | null {
  if (c < 0 || c >= sc.L.W || r < 0 || r >= ROWS || isSolid(sc.L.grid[r][c])) return null;
  sc.L.grid[r][c] = 'R';
  const t = sc.solids.create(c * TILE + TILE / 2, r * TILE + TILE / 2, tex || null!);   // Phaser takes a null texture as none
  t.setDisplaySize(TILE, TILE); if (tex) t.setDepth(2); else t.setVisible(false);   // display size, not body size: refreshBody fits the body to it
  t.refreshBody(); t.cell = [c, r]; if (r + 1 < ROWS && isSolid(sc.L.grid[r + 1][c])) t.body.checkCollision.down = false; return t;
}
// the hero jumps up along walls and brick stacks: the bottom of a block that has a block under it must not stop his head
export function innerEdges(sc: LvScene) {
  for (const t of sc.solids.getChildren()) { const c = Math.floor(t.x / TILE), r = Math.floor(t.y / TILE); if (t.body && r + 1 < ROWS && isSolid(sc.L.grid[r + 1][c])) t.body.checkCollision.down = false; }
}
// t stays any until world16 stops typing its cells as numbers; then ToySolid | null
export function dropSolid(sc: LvScene, t: ToySolid | null) { if (!t || !t.active) return; sc.L.grid[t.cell[1]][t.cell[0]] = '.'; t.destroy(); }
const heroNear = (sc: LvScene, x: number, dx: number) => Math.abs(sc.player.x - x) < dx;

// ---------------- foes ----------------
// wind-up soldier: marches; when the hero is in front, he thrusts the sabre
MOBS.tsoldier = { tex: 'w12_soldier', body: [145, 130, 90, 270], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.anims.stop(); m.atk = 0; m.cd = 800; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 330 && Math.abs(p.y - m.y) < 120;
    m.cd -= dt;
    if (m.atk > 0) {
      m.atk -= dt; m.setVelocityX(0); m.setFrame(m.atk > 250 ? 4 : 5);
      if (m.atk < 250 && !m.hit && Math.abs(dx) < 120 && Math.sign(dx) === m.dir && Math.abs(p.y - m.y) < 90) { m.hit = true; sc.hurt(m.dir); }
      if (m.atk <= 0 && m.combo) { m.combo = false; m.atk = 400; m.hit = false; m.cd = 1000; SFX.tone(700, 1100, 0.1, 'square', 0.04); }
      return;
    }
    if (near) m.dir = Math.sign(dx) || m.dir;
    else if (m.x < m.homeX - 150) m.dir = 1; else if (m.x > m.homeX + 150) m.dir = -1;
    const ahead = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], col = Math.floor((m.x + m.dir * 40) / TILE);
    if (m.body.blocked.down && (!ahead || !isSolid(ahead[col]))) m.dir *= -1;
    if (m.body.blocked.left) m.dir = 1; if (m.body.blocked.right) m.dir = -1;
    if (near && Math.abs(dx) < 120 && m.cd <= 0) { m.atk = 550; m.hit = false; m.combo = true; m.cd = 1000; SFX.tone(700, 1100, 0.1, 'square', 0.04); return; }
    m.setVelocityX(m.dir * (near ? 85 : 50)); m.setFlipX(m.dir < 0);
    m.setFrame(Math.floor(sc.time.now / 150) % 4);
  } };
// beach ball: bounces after the hero; a stomp or one hit pops it
MOBS.tball = { tex: 'w12_ball', body: [110, 92, 120, 128], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.onT = 0; m.dir = -1; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x;
    if (Math.abs(dx) < 420) m.dir = Math.sign(dx) || m.dir; else if (m.x < m.homeX - 140) m.dir = 1; else if (m.x > m.homeX + 140) m.dir = -1;
    if (m.body.blocked.down) {
      m.onT += dt; m.setVelocityX(0);
      if (m.onT > 140) { m.setVelocity(m.dir * 150, -520); m.onT = 0; SFX.tone(220, 380, 0.08, 'sine', 0.04); }
    } else m.onT = 0;
    m.setFlipX(m.dir < 0); m.setFrame(m.onT > 0 ? 2 : Math.floor(sc.time.now / 200) % 2);
  } };
// jack-in-the-box: a quiet box until the hero comes near, then the clown pops out and hits
MOBS.tjack = { tex: 'w12_jack', body: [120, 410, 110, 130], hp: 2, speed: 0, rate: 6,
  init(sc, m) { m.anims.stop(); m.open = 0; m.cd = 0; m.harmless = true; m.body.setImmovable(true); },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.setVelocityX(0); m.cd -= dt;
    if ((m.open as number) > 0) {
      (m.open as number) -= dt; m.setFrame(Math.floor(sc.time.now / 140) % 2 ? 2 : 3);
      if (!m.hit && Math.abs(dx) < 110 && p.y > m.y - 260) { m.hit = true; sc.hurt(Math.sign(dx) || 1); }
      if ((m.open as number) <= 0) { m.harmless = true; m.cd = 1300; }
      return;
    }
    m.setFrame(Math.abs(dx) < 300 ? Math.floor(sc.time.now / 70) % 2 : 0);   // the box shakes: something is inside
    m.setFlipX(dx < 0);
    if (Math.abs(dx) < 150 && Math.abs(p.y - m.y) < 140 && m.cd <= 0) { m.open = 1500; m.hit = false; m.harmless = false; SFX.tone(300, 1200, 0.2, 'square', 0.05); sc.puff(m.x, m.y - 60); }
  } };
// spinning top: dashes at the hero; while it spins, the sword bounces off. When it falls over, hit it
MOBS.ttop = { tex: 'w12_top', body: [120, 80, 160, 230], hp: 2, speed: 0, rate: 12,
  init(sc, m) { m.anims.stop(); m.st = 'spin'; m.t = 600; },
  upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x; m.t -= dt;
    if (m.st === 'fallen') { m.setVelocityX(0); m.setFrame(4); m.harmless = true; if (m.t <= 0) { m.st = 'spin'; m.t = 700; m.harmless = false; } return; }
    m.setFrame(Math.floor(sc.time.now / 50) % 4);
    if (m.st === 'spin') { m.setVelocityX(0); if (m.t <= 0 && Math.abs(dx) < 420) { m.st = 'dash'; m.t = 1300; m.dir = Math.sign(dx) || -1; SFX.tone(500, 900, 0.3, 'sawtooth', 0.03); } }
    else if (m.st === 'dash') {
      m.setVelocityX(m.dir * 260);
      if (m.t <= 0 || m.body.blocked.left || m.body.blocked.right) { m.st = 'fallen'; m.t = 1600; sc.puff(m.x, m.y); SFX.noise(0.15, 0.06, 900); }
    }
  },
  onHit(sc: LvScene, m: GameMob, dir: number) { if (m.st !== 'fallen') { m.hp += 1; sc.sparkle(m.x, m.y - 60); SFX.tone(1200, 900, 0.08, 'square', 0.05); } } };

// ---------------- 56: the big book (mode books) ----------------
// a book stands on its spine over a pit: too high to jump; a sword hit opens it into a bridge 5 tiles wide
EXT_ENTS.tbook = (sc, x, y, e) => {
  const spr = sc.add.sprite(x, GY12 + tyOff(52), 'w12_bigbook', 0).setOrigin(0.5, 500 / 530).setScale(CS).setDepth(3);
  const c = e.x, wall: (ToySolid | null)[] = []; for (let r = 1; r <= 9; r++) wall.push(toySolid(sc, c, r, null));
  const icon = txt(sc, x - 70, GY12 - 160, '⚔︎', 24, '#ffd23f', 5).setDepth(4);
  sc.tweens.add({ targets: icon, y: icon.y - 10, yoyo: true, repeat: -1, duration: 500 });
  (sc.tbooks = sc.tbooks || []).push({ x, c, spr, wall, icon, open: false });
};
function updateBooks(sc: LvScene) {
  const p = sc.player;
  for (const b of sc.tbooks || []) {
    if (b.open) continue;
    b.spr.setAngle(heroNear(sc, b.x, 260) ? Math.sin(sc.time.now / 90) * 1.2 : 0);
    if (p.attacking <= 0 || !heroNear(sc, b.x, 175) || p.y < GY12 - 300) continue;
    b.open = true; b.icon.destroy(); b.spr.setAngle(0); SFX.play('check'); sc.cameras.main.shake(200, 0.005);
    b.wall.forEach(t => dropSolid(sc, t));
    for (let c = b.c - 2; c <= b.c + 2; c++) toySolid(sc, c, 9, null);
    [1, 2, 3, 4].forEach((f, i) => sc.time.delayedCall(i * 90, () => b.spr.active && b.spr.setFrame(f)));
    sc.time.delayedCall(360, () => { sc.puff(b.x - 110, GY12); sc.puff(b.x + 110, GY12); });
  }
}
MODES.books = { create: innerEdges, update(sc) { updateBooks(sc); } };
export const pit = (b: LevelBuilder, a: number, z: number) => { for (let x = a; x <= z; x++) for (let y = b.G; y < ROWS; y++) b.set(x, y, '.'); };
function buildLevel56() {
  const b = mk(190), G = b.G;
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7);
  b.ent('tsoldier', 16); b.plat(20, 24, 5); b.gems(20, 24, 4); b.ent('tball', 28);
  pit(b, 33, 37); b.col(35, G + 1, ROWS - 1, 'S'); b.ent('tbook', 35); b.gems(33, 37, 7);
  b.ent('check', 41); b.ent('tjack', 47); b.plat(50, 53, 5, 'C'); b.ent('chest', 52, 5); b.plat(56, 59, 1, 'D'); b.gems(56, 59, 0);
  b.ent('tsoldier', 62); pit(b, 66, 68); b.gems(66, 68, 6); b.ent('tball', 73); b.plat(76, 80, 5); b.ent('ttop', 84);
  b.ent('check', 90); pit(b, 95, 99); b.col(97, G + 1, ROWS - 1, 'S'); b.ent('tbook', 97); b.gems(95, 99, 7);
  b.ent('tsoldier', 104); b.plat(108, 111, 5, 'C'); b.gems(108, 111, 4); b.ent('tjack', 115); b.ent('ttop', 122);
  b.ent('check', 128); b.plat(131, 134, 5); b.plat(137, 140, 1, 'D'); b.ent('chest', 139, 1); b.ent('tball', 136);
  pit(b, 145, 149); b.col(147, G + 1, ROWS - 1, 'S'); b.ent('tbook', 147); b.gems(145, 149, 7);
  b.ent('check', 153); b.ent('tsoldier', 160); b.ent('tsoldier', 166); b.gems(170, 174, 7); b.ent('ttop', 176);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Книжкова полиця') };
}

// ---------------- 57: bricks (mode bricks) ----------------
// the bag on the floor fills the hero's bag up to three bricks
EXT_ENTS.tbag = (sc, x, y) => {
  const spr = sc.add.sprite(x, y, 'w12_bag', 0).setOrigin(0.5, 160 / 170).setScale(CS).setDepth(3);
  sc.tweens.add({ targets: spr, scaleY: CS * 1.06, yoyo: true, repeat: -1, duration: 450 });
  (sc.tbags = sc.tbags || []).push({ x, y, spr });
};
function brickHud(sc: LvScene) {
  if (!sc.bagHud) {
    sc.bagHud = sc.add.image(52, 150, 'w12_bag', 0).setScale(CS * 0.7).setScrollFactor(0).setDepth(100);
    sc.bagBricks = [0, 1, 2].map(i => sc.add.image(30 + i * 22, 112, BRICKS[i]).setDisplaySize(20, 20).setScrollFactor(0).setDepth(101));
  }
  sc.bagBricks.forEach((im, i) => im.setVisible(i < sc.brickN));
}
// the cell where the next brick goes: in front of the hero, on the floor or on top of other blocks; over a hole it
// sticks to the block beside it (a bridge)
function brickCell(sc: LvScene) {
  const p = sc.player, f = p.facing || 1, g = sc.L.grid, c = Math.floor((p.x + f * TILE * 0.9) / TILE), r0 = Math.floor((p.body.bottom + 4) / TILE);
  if (c < 0 || c >= sc.L.W || r0 >= ROWS || r0 < 2) return null;
  let r;
  if (!isSolid(g[r0][c])) { r = r0; if (!isSolid(g[r0][c - f])) return null; }
  else { r = r0 - 1; while (r > r0 - 4 && isSolid(g[r][c])) r--; if (isSolid(g[r][c])) return null; }
  if (r < 1) return null;
  const b = p.body, x0 = c * TILE, y0 = r * TILE;
  if (b.right > x0 + 2 && b.x < x0 + TILE - 2 && b.bottom > y0 + 2 && b.y < y0 + TILE - 2) return null;
  for (const m of sc.mobs.getChildren()) if (m.alive && m.body && m.body.right > x0 && m.body.x < x0 + TILE && m.body.bottom > y0 && m.body.y < y0 + TILE) return null;
  return { c, r };
}
function placeBrick(sc: LvScene, cell: { c: number; r: number; }) {
  const tex = BRICKS[(sc.brickC = (sc.brickC || 0) + 1) % 4], t = toySolid(sc, cell.c, cell.r, tex); if (!t) return;
  sc.brickN--; brickHud(sc);
  const y = t.y; t.y -= 40; t.setAlpha(0.4); sc.tweens.add({ targets: t, y, alpha: 1, duration: 140, ease: 'Quad.in', onComplete: () => { sc.puff(t.x, t.y + TILE / 2); } });
  SFX.tone(900, 500, 0.06, 'square', 0.05);
}
function updateBricks(sc: LvScene, time: number) {
  const p = sc.player;
  for (const b of sc.tbags || []) if (sc.brickN < 3 && Math.abs(p.x - b.x) < 40 && Math.abs(p.y - b.y) < 60) { sc.brickN = 3; brickHud(sc); SFX.play('gem'); sc.sparkle(b.x, b.y - 40); }
  if (!sc.ghost) {
    sc.ghost = sc.add.image(0, 0, BRICKS[2]).setDisplaySize(TILE, TILE).setAlpha(0.45).setDepth(4);
    sc.ghostR = sc.add.rectangle(0, 0, TILE + 6, TILE + 6).setStrokeStyle(3, 0xffffff, 0.9).setDepth(4);
  }
  const cell = sc.brickN > 0 && (p.body.blocked.down || p.body.touching.down) ? brickCell(sc) : null;
  sc.ghost.setVisible(!!cell); sc.ghostR.setVisible(!!cell);
  if (cell) {
    const x = cell.c * TILE + TILE / 2, y = cell.r * TILE + TILE / 2;
    sc.ghost.setTexture(BRICKS[((sc.brickC || 0) + 1) % 4]).setDisplaySize(TILE, TILE).setPosition(x, y).setAlpha(0.35 + 0.15 * Math.sin(time / 120)); sc.ghostR.setPosition(x, y);
  }
  return cell;
}
// the attack button places a brick when the ghost shows and no foe is close; otherwise it is the sword
MODES.bricks = {
  create(sc) { innerEdges(sc); sc.brickN = 3; brickHud(sc); },
  move(sc, inp, dt, time, onGround) {
    const p = sc.player, cell = updateBricks(sc, time);
    const foe = sc.mobs.getChildren().some(m => m.alive && !m.isBoss && Math.abs(m.x - p.x) < 170 && Math.abs(m.y - p.y) < 150);
    if (cell && !foe && onGround && ((inp.attack && !sc.attackHeld) || (inp.down && !sc.downHeld))) { placeBrick(sc, cell); sc.attackHeld = true; sc.downHeld = true; }
    return false;
  },
  respawn(sc) { sc.brickN = Math.max(sc.brickN, 3); brickHud(sc); },
};
export const wallUp = (b: LevelBuilder, x: number, h: number, w = 1) => { for (let c = x; c < x + w; c++) b.col(c, b.G - h, b.G - 1, 'S'); };
function buildLevel57() {
  const b = mk(190);
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('tbag', 10);
  wallUp(b, 16, 6, 2); b.gems(16, 17, 2); b.ent('tsoldier', 24);
  b.ent('tbag', 29); pit(b, 33, 40); b.gems(34, 39, 7); b.ent('check', 44);
  b.ent('tbag', 48); wallUp(b, 52, 6, 3); b.ent('chest', 53, 3); b.ent('tball', 60);
  b.ent('tbag', 64); wallUp(b, 68, 5); wallUp(b, 72, 7, 2); b.gems(72, 73, 1); b.ent('check', 78);
  b.ent('tsoldier', 84); b.ent('tbag', 90); pit(b, 94, 101); b.gems(95, 100, 6); b.ent('tjack', 106);
  b.ent('check', 111); b.ent('tbag', 114); wallUp(b, 118, 6, 2); b.ent('ttop', 126); b.ent('tbag', 131);
  pit(b, 135, 142); b.ent('check', 147); b.ent('tbag', 150); wallUp(b, 154, 7, 3); b.ent('chest', 155, 2);
  b.ent('tsoldier', 164); b.ent('tball', 170); b.gems(174, 178, 7);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Конструктор') };
}

// ---------------- 58: the RC car (mode rc) ----------------
// a remote on a stand and its car. Touch the remote: the hero stands still and the arrows drive the car; the car
// fits under the gate (the hero does not), and its floor button behind the gate lifts the gate
EXT_ENTS.trc = (sc, x, y, e) => {
  const stand = sc.add.sprite(x, y, 'w12_remote', 0).setOrigin(0.5, 150 / 160).setScale(CS * 0.8).setDepth(3);
  sc.tweens.add({ targets: stand, y: y - 5, yoyo: true, repeat: -1, duration: 600 });
  const car = sc.physics.add.sprite(x + TILE * 2, y - 120 * CS * 0.55 - 2, 'w12_car', 0).setScale(CS * 0.55).setDepth(9);
  car.body.setSize(240, 140).setOffset(140, 110); sc.physics.add.collider(car, sc.solids);
  (sc.rcs = sc.rcs || []).push({ x, y, stand, car, homeX: car.x, homeY: car.y, id: e.id, done: false });
};
EXT_ENTS.tbutton = (sc, x, y, e) => {
  const spr = sc.add.sprite(x, y, 'w12_button', 0).setOrigin(0.5, 45 / 50).setScale(CS).setDepth(3);
  (sc.tbuttons = sc.tbuttons || []).push({ x, y, spr, id: e.id as number, on: false });   // level data gives buttons and gates number ids
};
// the gate stands one row above the floor (a toy fence): the car drives under it. Blocks above it reach the ceiling
EXT_ENTS.tgate = (sc, x, y, e) => {
  const spr = sc.add.sprite(x, y - TILE, 'w12_gate', 0).setOrigin(121 / 220, 320 / 330).setScale(CS).setDepth(4);
  const cells: (ToySolid | null)[] = []; for (let r = 1; r <= 7; r++) cells.push(toySolid(sc, e.x, r, null));
  (sc.tgates = sc.tgates || {})[e.id!] = { spr, cells };
};
function rcEnd(sc: LvScene, rc: NonNullable<LvScene['rcOn']>, back: boolean) {
  sc.rcOn = null; const p = sc.player; rc.car.setVelocityX(0); rc.car.setFrame(0); sc.cameras.main.startFollow(p, true, 0.12, 0.1, 0, 60); rc.stand.setFrame(0);
  if (back) { rc.car.setPosition(rc.homeX, rc.homeY); rc.car.setVelocity(0, 0); }
}
function openGate(sc: LvScene, id: number) {
  const gt = sc.tgates && sc.tgates[id]; if (!gt) return;
  gt.cells.forEach(t => dropSolid(sc, t)); [1, 2, 3].forEach((f, i) => sc.time.delayedCall(i * 120, () => gt.spr.active && gt.spr.setFrame(f)));
  SFX.play('check'); sc.cameras.main.shake(200, 0.004);
}
MODES.rc = {
  create: innerEdges,
  move(sc, inp, dt, time, onGround) {
    const p = sc.player;
    if (!sc.rcOn) {
      for (const rc of sc.rcs || []) if (!rc.done && onGround && Math.abs(p.x - rc.x) < 40 && Math.abs(p.y - rc.y) < 60 && !sc.respawning) {
        sc.rcOn = rc; rc.stand.setFrame(1); sc.cameras.main.startFollow(rc.car, true, 0.12, 0.1, 0, 60); SFX.tone(600, 900, 0.12, 'square', 0.05);
      }
      if (!sc.rcOn) return false;
    }
    const rc = sc.rcOn, car = rc.car, vx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    p.setVelocityX(0); car.setVelocityX(vx * 300); if (vx) car.setFlipX(vx < 0);
    if (inp.jump && !sc.jumpHeld && car.body.blocked.down) { car.setVelocityY(-520); SFX.play('jump'); }
    car.setFrame(vx ? 1 + Math.floor(time / 80) % 3 : 0);
    rc.stand.setFrame(Math.floor(time / 200) % 2);
    if (car.y > WORLD_H + 40) { sc.puff(rc.homeX, rc.homeY); rcEnd(sc, rc, true); }
    for (const bt of sc.tbuttons || []) if (!bt.on && bt.id === rc.id && Math.abs(car.x - bt.x) < 36 && car.body.blocked.down) {
      bt.on = true; bt.spr.setFrame(1); rc.done = true; openGate(sc, bt.id); sc.time.delayedCall(500, () => { if (sc.rcOn === rc) rcEnd(sc, rc, false); });
    }
    return true;
  },
  attack(sc) { if (sc.rcOn) { rcEnd(sc, sc.rcOn, !sc.rcOn.done); return true; } return false; },
  anim(sc, want) { if (sc.rcOn) return sc.ak + '_idle'; return want; },
  respawn(sc) { if (sc.rcOn) rcEnd(sc, sc.rcOn, true); },
};
function buildLevel58() {
  const b = mk(190), G = b.G;
  const gate = (x: number, id: number) => { b.col(x, 0, G - 5, 'C'); b.ent('tgate', x, G, { id }); };
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('tsoldier', 15);
  b.ent('trc', 22, G, { id: 1 }); gate(28, 1); b.ent('tbutton', 32, G, { id: 1 }); b.gems(30, 34, 7);
  b.ent('check', 37); b.ent('tball', 44); b.plat(48, 51, 5); b.gems(48, 51, 4); b.ent('tjack', 55);
  b.ent('check', 60); b.ent('trc', 64, G, { id: 2 }); b.set(69, G - 1, 'S'); gate(73, 2); b.set(76, G - 1, 'S'); b.ent('tbutton', 79, G, { id: 2 });
  b.ent('ttop', 86); b.ent('check', 92); b.ent('tsoldier', 98); b.plat(102, 105, 5, 'C'); b.ent('chest', 104, 5);
  b.ent('trc', 110, G, { id: 3 }); pit(b, 114, 115); gate(119, 3); b.ent('tbutton', 124, G, { id: 3 }); b.gems(121, 126, 7);
  b.ent('check', 129); b.ent('tball', 136); b.ent('tsoldier', 144); b.ent('tjack', 152);
  b.ent('trc', 158, G, { id: 4 }); gate(164, 4); b.set(167, G - 1, 'S'); b.set(168, G - 1, 'S'); b.ent('tbutton', 171, G, { id: 4 });
  b.ent('ttop', 176); b.gems(178, 181, 7); b.ent('end', 185);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Машинка на пульті') };
}

// ---------------- 59: the pogo spring (mode pogo) ----------------
// the hero always bounces; a jump pressed at the landing gives a high bounce (5 rows), else a low one (2.5 rows)
const POGO_H = 120;
MODES.pogo = {
  create(sc) {
    innerEdges(sc); const p = sc.player; p.body.setSize(60, 195 + POGO_H).setOffset(175, 140);
    sc.pogoS = sc.add.sprite(p.x, p.y, 'w12_pogo', 0).setOrigin(0.5, 145 / 150).setScale(CS).setDepth(9);
  },
  move(sc, inp, dt, time, onGround) {
    const p = sc.player, vx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    p.setVelocityX(vx * RUN); if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    if (onGround && p.body.velocity.y >= 0) { const hi = inp.jump; p.setVelocityY(hi ? -900 : -600); SFX.tone(hi ? 300 : 220, hi ? 900 : 500, 0.12, 'sine', 0.05); sc.puff(p.x, p.body.bottom); }
    stompCheck(sc, dt);
    return true;
  },
  anim(sc, want) { const p = sc.player; return p.attacking > 0 || p.hurtT > 0 ? want : sc.ak + '_idle'; },
  update(sc) { const p = sc.player; if (!sc.pogoS) return; const vy = p.body.velocity.y; sc.pogoS.setPosition(p.x, p.body.bottom).setFrame(vy < -300 ? 2 : vy > 200 ? 1 : 0).setAlpha(p.alpha); },
};
function buildLevel59() {
  const b = mk(190);
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 10, 6);
  wallUp(b, 15, 2); b.ent('tball', 21); wallUp(b, 26, 5); b.gems(26, 26, 2); pit(b, 31, 35); b.gems(31, 35, 5);
  b.ent('check', 39); b.ent('ttop', 45); wallUp(b, 50, 2, 2); wallUp(b, 55, 5, 2); b.ent('chest', 56, 4);
  b.ent('tball', 62); pit(b, 66, 71); b.gems(66, 71, 4); b.ent('check', 75); b.ent('tsoldier', 81);
  wallUp(b, 86, 3); wallUp(b, 89, 5); pit(b, 92, 96); b.ent('tball', 101); b.ent('check', 106);
  b.gems(110, 113, 4); wallUp(b, 118, 5, 3); b.ent('ttop', 125); pit(b, 130, 135); b.gems(130, 135, 4);
  b.ent('check', 139); b.ent('tball', 144); b.ent('tsoldier', 150); wallUp(b, 155, 2); wallUp(b, 158, 5); b.ent('chest', 158, 4);
  pit(b, 163, 168); b.ent('tball', 172); b.gems(175, 179, 6); b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Пружинка-стрибунець') };
}

// ---------------- 60: boss Plush Bear (mode bricks) ----------------
// he sits on a tall toy chest and throws pillows (a shadow grows where each lands). After a volley he gets tired and his
// belly seam opens: build a brick step, climb the chest and hit the seam. Stuffing flies out at each hit
function buildLevel60() {
  const b = mk(150), G = b.G;
  b.ground(0, 149); b.ent('start', 3); b.gems(6, 9, 7); b.ent('tbag', 12);
  b.ent('tsoldier', 20); b.ent('tjack', 30); b.plat(34, 37, 5, 'C'); b.gems(34, 37, 4); b.ent('check', 42);
  b.ent('ttop', 50); b.ent('tball', 60); b.ent('tsoldier', 70); b.ent('check', 80); b.ent('tball', 90); b.ent('tsoldier', 98);
  b.ent('check', 104); b.ent('tbag', 108);
  // the arena floor is one row lower: the chest is 5 rows over it (one jump does not reach its top), the bear fits the screen
  for (let c = 110; c <= 139; c++) b.set(c, G, '.');
  for (let c = 131; c <= 136; c++) b.col(c, G - 4, G, 'H');
  b.ent('tbag', 116, G + 1); b.ent('tbag', 126, G + 1); b.ent('tbag', 138, G + 1); b.ent('tbear', 133.5, G - 4);
  b.ent('end', 145);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Плюшевий Ведмідь'), arena: { x0: 110, x1: 139, trigger: 113 } };
}
const BE_F = { idle: 0, idle2: 1, throw: 2, ripped: 3 };
const BEAR_S = CS * 0.72;
EXT_ENTS.tbear = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w12_bear', 0).setScale(BEAR_S).setDepth(6).setOrigin(0.5, 630 / 650);
  k.body.setAllowGravity(false); k.body.setSize(90, 143).setOffset(230, 372); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'tbear', name: tr('ПЛЮШЕВИЙ ВЕДМІДЬ'), intro: tr('Плюшевий Ведмідь!'), hp: 9, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => bearUpdate(sc, k, dt, time);
  k.bossKill = () => { bearClear(sc); for (let i = 0; i < 8; i++) bearFluff(sc, k); bossDown(sc, k, tr('Ведмедя переможено!')); };
  k.bossReset = () => { bearClear(sc); k.state = 'sleep'; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setFrame(0); };
};
const beFx = <T extends Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image>(sc: LvScene, o: T) => { (sc.beFx = sc.beFx || []).push(o); return o; };
function bearClear(sc: LvScene) { for (const o of sc.beFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.beFx = []; }
const bearBase = (k: GameMob) => (k.hp > 6 ? 0 : k.hp > 3 ? 4 : 8);
function bearFluff(sc: LvScene, k: GameMob) {
  const f = sc.add.image(k.x, k.y - 40, 'w12_fluff', Phaser.Math.Between(0, 1)).setScale(CS * 0.35).setDepth(15);
  sc.tweens.add({ targets: f, x: f.x + Phaser.Math.Between(-160, 160), y: f.y - Phaser.Math.Between(40, 140), alpha: 0, angle: Phaser.Math.Between(-90, 90), duration: 900, onComplete: () => f.destroy() });
}
function bearUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const fast = k.hp <= 4 ? 0.75 : 1; k.t -= dt;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1200; k.cyc = 0; }
  if (k.lastHp !== undefined && k.hp < k.lastHp) { for (let i = 0; i < 3; i++) bearFluff(sc, k); }
  k.lastHp = k.hp;
  const base = bearBase(k);
  if (k.state === 'idle') {
    k.setFrame(base + (Math.floor(time / 450) % 2 ? BE_F.idle2 : BE_F.idle));
    if (k.t <= 0) { k.state = 'throw'; k.t = 2000 * fast; k.setFrame(base + BE_F.throw); bearPillows(sc, k); k.cyc++; }
  } else if (k.state === 'throw') {
    k.setFrame(base + BE_F.throw);
    if (k.t <= 0) { if (k.cyc % 2 === 0) { k.state = 'tired'; k.t = 3200; SFX.play('check'); } else { k.state = 'idle'; k.t = 700 * fast; } }
  } else if (k.state === 'tired') {
    k.setFrame(base + BE_F.ripped);
    if (time % 400 < dt) bearFluff(sc, k);
    if (k.t <= 0) { k.state = 'idle'; k.t = 900 * fast; }
  }
  if (k.state !== 'tired') k.graceUntil = time + 60;
}
// pillows fall: the first one over the hero, the rest at random spots in the arena; a shadow grows first
function bearPillows(sc: LvScene, k: GameMob) {
  SFX.tone(260, 160, 0.3, 'sine', 0.06);
  const A = sc.L.arena!, n = k.hp <= 4 ? 4 : 3, xs = [sc.player.x];
  while (xs.length < n) xs.push(Phaser.Math.Between(A.x0 * TILE + 60, (A.x1 - 9) * TILE));
  xs.forEach((x, i) => {
    const gy = sc.groundBelow(x, 0), sh = beFx(sc, sc.add.rectangle(x, gy - 6, 40, 12, 0x2a1a3a, 0.45).setDepth(7));
    sc.tweens.add({ targets: sh, scaleX: 2.4, alpha: 0.85, duration: 950, delay: i * 200 });
    sc.time.delayedCall(950 + i * 200, () => {
      if (!sh.active) return;
      const pl = beFx(sc, sc.add.image(x, -60, 'w12_pillow').setScale(CS * 0.6).setDepth(13).setAngle(Phaser.Math.Between(-20, 20)));
      sc.tweens.add({ targets: pl, y: gy - 30, duration: 380, ease: 'Quad.in', onComplete: () => {
        SFX.noise(0.18, 0.08, 500); sc.puff(x, gy); sh.destroy();
        const p = sc.player; if (Math.abs(p.x - x) < 50 && p.body.bottom > gy - 130 && p.body.bottom < gy + 10) sc.hurt(p.x < x ? -1 : 1);
        sc.tweens.add({ targets: pl, alpha: 0, scaleY: CS * 0.4, duration: 300, onComplete: () => pl.destroy() });
      } });
    });
  });
}

// ================= registry: world 12 =================
const toyLevel = (o: LvLevelOpts): LvLevel => ({ medal: [120, 170, 230], lazy: W12, tiles: TOY, bg: [['w12_room', 0, 0.25]], water: ['tile_water', 'water'], goal: 'custom', makeGoal: makeTreasure, look: TOY_LOOK, ckTile: 'w12_block', ...o });
defLevel(56, toyLevel({ name: tr('Книжкова полиця'), build: buildLevel56, mode: 'books', music: 'music_level1', winText: tr('Полицю пройдено!') }));
defLevel(57, toyLevel({ name: tr('Конструктор'), build: buildLevel57, mode: 'bricks', music: 'music_level2', winText: tr('Збудовано!') }));
defLevel(58, toyLevel({ name: tr('Машинка на пульті'), build: buildLevel58, mode: 'rc', music: 'music_level3', winText: tr('Приїхали!') }));
defLevel(59, toyLevel({ name: tr('Пружинка-стрибунець'), build: buildLevel59, mode: 'pogo', medal: [90, 130, 180], music: 'music_level4', winText: tr('Допригали!') }));
defLevel(60, toyLevel({ name: tr('Плюшевий Ведмідь'), build: buildLevel60, mode: 'bricks', bg: [['w12_lair', 0, 0.25]], medal: [150, 210, 290], music: 'music_level5', winText: tr('Кімнату врятовано!') }));

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../../engine/game' {
  interface Game {
    bagBricks: Phaser.GameObjects.Image[];
    bagHud: Phaser.GameObjects.Image;
    beFx: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image)[];
    brickC: number;
    ghost: Phaser.GameObjects.Image;
    ghostR: Phaser.GameObjects.Rectangle;
    pogoS: Phaser.GameObjects.Sprite;
    rcOn: ({ x: number; y: number; stand: Phaser.GameObjects.Sprite; car: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody; homeX: number; homeY: number; id: string | number | undefined; done: boolean; } & { done: boolean }) | null;
    rcs: { x: number; y: number; stand: Phaser.GameObjects.Sprite; car: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody; homeX: number; homeY: number; id: string | number | undefined; done: boolean; }[];
    tbags: { x: number; y: number; spr: Phaser.GameObjects.Sprite; }[];
    tbooks: { x: number; c: number; spr: Phaser.GameObjects.Sprite; wall: (ToySolid | null)[]; icon: Phaser.GameObjects.Text; open: boolean }[];
    tbuttons: { x: number; y: number; spr: Phaser.GameObjects.Sprite; id: number; on: boolean }[];
    tgates: { [id: string]: { spr: Phaser.GameObjects.Sprite; cells: (ToySolid | null)[] } };
    brickN: number;
  }
  interface GameMob {
    onT: number;
  }
}
