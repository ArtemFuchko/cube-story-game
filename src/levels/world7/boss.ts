// World 7 boss: the Stone Totem.
import { SFX, TILE } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown, clearShots, shoot, updateShots } from '../shared/combat';
import type { GameMob } from '../../engine/game';

// three heads: the top one attacks (fire spit, leaf boomerang or a stomp), then the totem crouches and the top head can be hit.
// Every 4 hits break a head; with fewer heads it is angrier and faster.
const TOTEM: { perHead: number; scale: number; bodyW: number; h: { [k: number]: number[] } } = { perHead: 4, scale: 0.5, bodyW: 240, h: { 3: [470, 390], 2: [342, 275], 1: [210, 160] } };

EXT_ENTS.totem = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w7_totem', 0).setScale(TOTEM.scale).setDepth(8);
  k.setOrigin(0.5, 620 / 630); k.body.setAllowGravity(false); k.setImmovable(true);
  bossBase(sc, k, { kind: 'totem', name: tr('КАМ’ЯНИЙ ТОТЕМ'), intro: tr('Кам’яний Тотем!'), hp: TOTEM.perHead * 3, noPillars: true, anim: null });
  k.anims.stop(); k.setFrame(0); totemBody(k, 3, 0); k.graceUntil = Infinity; k.harmless = true; sc.leaves = [];
  k.bossUpdate = (dt: number, time: number) => totemUpdate(sc, k, dt, time);
  k.bossKill = () => { clearLeaves(sc); bossDown(sc, k, tr('Тотем розсипався!')); };
  k.bossReset = () => { clearShots(sc); clearLeaves(sc); k.hp = k.maxHp; k.state = 'sleep'; k.t = 0; k.setPosition(k.homeX, k.homeY); k.setFrame(0); totemBody(k, 3, 0); k.graceUntil = Infinity; };
};
const totemHeads = (k: GameMob) => Math.max(1, Math.ceil(k.hp / TOTEM.perHead));
function totemBody(k: GameMob, heads: number, crouch: number | boolean) { const h = TOTEM.h[heads][crouch ? 1 : 0]; k.body.setSize(TOTEM.bodyW, h).setOffset(100, 620 - h); }
function totemFrame(k: GameMob, heads: number, pose: number) { k.setFrame((3 - heads) * 3 + pose); totemBody(k, heads, pose === 1); }
function clearLeaves(sc: LvScene) { (sc.leaves || []).forEach(l => l.img.destroy()); sc.leaves = []; }
function totemUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, heads = totemHeads(k), angry = heads < 3, sp = angry ? (heads === 1 ? 1.6 : 1.3) : 1, gy = 9 * TILE, dir = p.x < k.x ? -1 : 1;
  k.t -= dt * sp; updateShots(sc, dt);
  // a broken head: stone chunks fly off, the stack drops
  if (k.lastHeads && heads < k.lastHeads) { sc.cameras.main.shake(380, 0.014); SFX.play('kill'); for (let i = 0; i < 8; i++) { const c = sc.add.image(k.x, k.y - TOTEM.h[heads][0] * TOTEM.scale - 40, 'w7_rock').setScale(0.4).setDepth(16); sc.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-220, 220), y: gy - 10, angle: 300, duration: 700, ease: 'Quad.in', onComplete: () => c.destroy() }); } k.state = 'idle'; k.t = 900; }
  k.lastHeads = heads;
  for (const l of sc.leaves) {
    l.vx += l.ax * dt / 1000; l.img.x += l.vx * dt / 1000; l.img.angle += dt * 0.9;
    if (Math.abs(l.img.x - p.x) < 40 && Math.abs(l.img.y - (p.y - 50)) < 50) sc.hurt(l.vx > 0 ? 1 : -1);
    if (Math.sign(l.vx) !== l.out && Math.abs(l.img.x - k.x) < 40) l.done = true;
  }
  sc.leaves = sc.leaves.filter(l => { if (l.done) l.img.destroy(); return !l.done; });
  const topKind = heads === 3 ? 'fire' : heads === 2 ? 'leaf' : 'stomp';
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1200; }
  if (k.state === 'idle') { totemFrame(k, heads, 0); k.graceUntil = Infinity; if (k.t <= 0) { k.state = 'attack'; k.t = 900; k.shotN = 0; } }
  else if (k.state === 'attack') {
    totemFrame(k, heads, topKind === 'stomp' ? 0 : 2);
    if (topKind === 'fire' && k.t < 700 - k.shotN * 220 && k.shotN < 3) { k.shotN++; const hy = k.y - TOTEM.h[3][0] * TOTEM.scale + 50, tx = p.x + (k.shotN - 2) * 70; shoot(sc, k.x, hy, (tx - k.x) / 1.1, -420, { key: 'w7_fireball', scale: 0.6, g: 760, hit: 24, life: 3000 }); SFX.noise(0.15, 0.12, 600); }
    if (topKind === 'leaf' && k.shotN === 0 && k.t < 600) { k.shotN = 1; const img = sc.add.image(k.x, k.y - TOTEM.h[2][0] * TOTEM.scale + 70, 'w7_leaf').setScale(0.7).setDepth(15); sc.leaves.push({ img, vx: dir * 560, ax: -dir * 520, out: dir }); SFX.tone(600, 900, 0.15, 'triangle', 0.05); }
    if (k.t <= 0) { k.state = 'crouch'; k.t = 1700; k.stomped = false; }
  } else if (k.state === 'crouch') {
    totemFrame(k, heads, 1); k.graceUntil = 0;
    if (!k.stomped) { k.stomped = true; sc.cameras.main.shake(260, 0.012); SFX.play('fall');
      for (const d of [-1, 1]) { const w = sc.add.image(k.x + d * 110, gy - 16, 'w7_rock').setScale(0.42).setDepth(15) as Phaser.GameObjects.Image & { vx: number }; w.vx = d * (topKind === 'stomp' ? 380 : 300); w.active = true; sc.shocks.push(w); } }
    if (k.t <= 0) { k.state = 'idle'; k.t = 1100; }
  }
}

declare module '../../engine/game' {
  interface Game {
    leaves: { img: Phaser.GameObjects.Image; vx: number; ax: number; out: number; done?: boolean }[];
  }
  interface GameMob {
    lastHeads: number;
    shotN: number;
    stomped: boolean;
  }
}
