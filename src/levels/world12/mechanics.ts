// World 12 mechanics: the big book, placed bricks, the RC car with gates and buttons, the pogo spring.
import { CS, ROWS, RUN, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { isSolid } from '../shared/tiles';
import { stompCheck } from '../shared/combat';
import { txt } from '../../ui/ui';

MODE_KEYS.push('tbooks', 'brickN', 'brickC', 'ghost', 'ghostR', 'bagHud', 'bagBricks', 'tbags', 'rcs', 'rcOn', 'tgates', 'tbuttons', 'pogoS', 'beFx', 'beG');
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

declare module '../../engine/game' {
  interface Game {
    bagBricks: Phaser.GameObjects.Image[];
    bagHud: Phaser.GameObjects.Image;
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
}
