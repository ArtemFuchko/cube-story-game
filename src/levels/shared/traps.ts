// Darts, levers with gates, and teleport pads: worlds 4, 6 and 7 use them.
import { ROWS, SFX, TILE, txt } from '../../engine/core';
import { EXT_ENTS } from './types';
import type { LvScene } from './types';

EXT_ENTS.dart = (sc, x, y, e) => {
  const yy = e.row * TILE + TILE / 2; sc.add.rectangle(x, yy, 26, 26, 0x5a3a1a).setStrokeStyle(4, 0x1c1420).setDepth(3);
  (sc.darts = sc.darts || []).push({ x, y: yy, dir: e.dir || -1, t: e.delay || 0, at: (e.at || 0) * TILE });
};
export function updateDarts(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const d of sc.darts || []) {
    d.t -= dt; if (d.t > 0 || Math.abs(p.x - d.x) > 700) continue; d.t = 1900;
    const a = sc.arrows.create(d.x + d.dir * 20, d.y, 'arrow').setScale(0.85).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(60, 14);
    if (a.preFX) a.preFX.addGlow(0xffe65a, 4, 0, false, 0.1, 12);   // a bright outline: dark darts were hard to see on dark walls
    a.setRotation(d.dir < 0 ? Math.PI : 0); a.setVelocity(d.dir * 380, 0); SFX.tone(700, 300, 0.06, 'square', 0.04);
    sc.time.delayedCall(2400, () => a.active && a.destroy());
  }
}
EXT_ENTS.gate = (sc, x, y, e) => { (sc.gates = sc.gates || {})[e.id!] = Math.floor(x / TILE); };
EXT_ENTS.lever = (sc, x, y, e) => {
  sc.add.rectangle(x, y - 10, 34, 20, 0x5a5a66).setStrokeStyle(4, 0x1c1420).setDepth(3);
  const h = sc.add.rectangle(x, y - 20, 8, 46, 0x8a5a2a).setStrokeStyle(3, 0x1c1420).setOrigin(0.5, 1).setAngle(-35).setDepth(3);
  const k = sc.add.circle(0, 0, 9, 0xff4a4a).setStrokeStyle(3, 0x1c1420).setDepth(4);
  const L: { x: number; y: number; h: Phaser.GameObjects.Rectangle; k: Phaser.GameObjects.Arc; on: boolean; id: number; put?: () => void } = { x, y, h, k, on: false, id: (sc.levers || []).length + 1 }; (sc.levers = sc.levers || []).push(L);
  const put = () => { const a = Phaser.Math.DegToRad(L.h.angle - 90); k.setPosition(x + Math.cos(a) * 46, y - 20 + Math.sin(a) * 46); }; put(); L.put = put;
  txt(sc, x, y - 90, '⚔︎', 20, '#ffd23f', 5).setDepth(3).setName('lvhint' + L.id);
};
export function updateLevers(sc: LvScene) {
  const p = sc.player;
  for (const L of sc.levers || []) {
    if (L.on || p.attacking <= 0 || Math.abs(p.x - L.x) > 90 || Math.abs(p.y - L.y) > 80) continue;
    L.on = true; L.h.setAngle(35); L.k.setFillStyle(0x7ddc5a); L.put!(); SFX.play('check');
    const cx = sc.gates && sc.gates[L.id]; if (cx == null) continue;
    for (let r = 0; r < ROWS; r++) { const key = cx + ',' + r, t = sc.tileAt && sc.tileAt[key]; if (t) { sc.L.grid[r][cx] = '.'; t.body.enable = false; sc.tweens.add({ targets: t, y: t.y - 140, alpha: 0, delay: r * 40, duration: 500, onComplete: () => t.destroy() }); delete sc.tileAt[key]; } }
    sc.banner(tr('Двері відчинено!'), 24); sc.cameras.main.shake(250, 0.005);
  }
}

EXT_ENTS.pad = (sc, x, y, e) => { const im = sc.add.image(x, y - 6, 'w4_pad').setDisplaySize(TILE * 1.4, 18).setDepth(3); (sc.pads = sc.pads || []).push({ x, y, to: e.to!, im }); const r = sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.25).setDepth(3); sc.tweens.add({ targets: r, alpha: 0.05, scaleX: 1.3, yoyo: true, repeat: -1, duration: 600 }); };
EXT_ENTS.padx = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id!] = { x, y }; sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.18).setDepth(3); };
export function updatePads(sc: LvScene, dt: number) {
  const p = sc.player; sc.padCd = Math.max(0, (sc.padCd || 0) - dt);
  for (const d of sc.pads || []) {
    if (sc.padCd > 0 || Math.abs(p.x - d.x) > 34 || Math.abs(p.y - d.y) > 14) continue;
    const to = sc.padTo && sc.padTo[d.to]; if (!to) continue;
    sc.padCd = 900; SFX.tone(400, 1200, 0.2, 'sine', 0.08); sc.cameras.main.flash(150, 200, 120, 255);
    p.setPosition(to.x, to.y - 10); p.setVelocity(0, 0); sc.cameras.main.centerOn(to.x, sc.cameras.main.midPoint.y);
  }
}

declare module '../../engine/game' {
  interface Game {
    darts: { x: number; y: number; dir: number; t: number; at: number; }[];
    gates: { [id: string]: number };
    levers: { x: number; y: number; h: Phaser.GameObjects.Rectangle; k: Phaser.GameObjects.Arc; on: boolean; id: number; put?: () => void }[];
    padTo: { [id: string]: { x: number; y: number } };
    pads: { x: number; y: number; to: string | number; im?: Phaser.GameObjects.Image }[];
  }
}
