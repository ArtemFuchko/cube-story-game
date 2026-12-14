// World 8 mechanics: holo-bridges, lab terminals and doors, laser barriers, the flying car.
import { CS, ROWS, SFX, TILE } from '../../engine/core';
import { EXT_ENTS, MODES, MODE_KEYS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { clearShots, mountUp, updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';

MODE_KEYS.push('holos', 'terms', 'labDoors', 'barriers', 'megaG');

// baked cells are half size; world offset of a point drawn at (dx, dy) in the studio cell = d * 0.5 * CS
export const cyOff = (d: number) => d * 0.5 * CS;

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

declare module '../../engine/game' {
  interface Game {
    barriers: { x: number; y: number; top: number; lo: Phaser.GameObjects.Sprite; hi: Phaser.GameObjects.Sprite; beam: Phaser.GameObjects.Image; per: number; ph: number; }[];
    holos: { tiles: Phaser.Types.Physics.Arcade.ImageWithStaticBody[]; per: number; ph: number; st: number }[];
    labDoors: { [id: string]: { col: number; im: Phaser.GameObjects.Sprite } };
    terms: { x: number; y: number; im: Phaser.GameObjects.Sprite; hint: Phaser.GameObjects.Text; id: string | number; st: number }[];
  }
}
