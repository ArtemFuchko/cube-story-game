// World 11 boss: Captain Octopus.
import { CS, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS } from '../shared/types';
import type { LvScene } from '../shared/types';
import { bossBase, bossDown } from '../shared/combat';
import type { GameMob } from '../../engine/game';
import { camReset, GY9, prOff, rollBarrel, tiltCam } from './mechanics';

type OcFx = (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite) & { tent?: boolean };
const OC_F = { idle: 0, idle2: 1, swipe: 2, throw: 3, ink: 4, dizzy: 5 };
EXT_ENTS.octo = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w11_octo', 0).setScale(CS).setDepth(8).setOrigin(0.5, 1110 / 1150);
  k.body.setAllowGravity(false); k.body.setSize(180, 420).setOffset(235, 130); k.anims.stop(); k.harmless = true; k.noCollide = true;
  bossBase(sc, k, { kind: 'octo', name: tr('КАПІТАН ВОСЬМИНІГ'), intro: tr('Капітан Восьминіг!'), hp: 16, noPillars: true, anim: null });
  k.bossUpdate = (dt: number, time: number) => octoUpdate(sc, k, dt, time);
  k.bossKill = () => { octoClear(sc); bossDown(sc, k, tr('Капітана переможено!')); };
  k.bossReset = () => { octoClear(sc); k.state = 'sleep'; k.cyc = 0; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.setFrame(0); };
  sc.events.once('shutdown', () => camReset(sc));
};
function octoClear(sc: LvScene) {
  if (sc.ocG) sc.ocG.clear(); for (const o of sc.ocFx || []) { sc.tweens.killTweensOf(o); o.destroy(); } sc.ocFx = []; camReset(sc);
  sc.mobs.getChildren().filter((m: GameMob) => m.type === 'pbarrel').forEach((m: GameMob) => m.destroy());
}
const ocFx = <T extends OcFx>(sc: LvScene, o: T): T & OcFx => { (sc.ocFx = sc.ocFx || []).push(o); return o; };
function octoUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena!, gy = GY9, x0 = A.x0 * TILE, x1 = A.x1 * TILE;
  if (!sc.ocG) sc.ocG = sc.add.graphics().setDepth(7);
  if (k.hp <= k.maxHp / 2 && !k.ph2) { k.ph2 = true; k.setTint(0xffb8b8); sc.cameras.main.shake(300, 0.01); SFX.play('ready'); }
  const g = sc.ocG, fast = k.ph2 ? 0.75 : 1; k.t -= dt;
  if (k.state !== 'dizzy') k.graceUntil = time + 60;
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'idle'; k.t = 1200; k.cyc = 0; }
  if (k.state === 'idle') {
    const tx = Phaser.Math.Clamp(p.x + 300, x0 + 400, x1 - 160);
    k.setVelocity((tx - k.x) * 0.6, 0); k.setFrame(Math.floor(time / 400) % 2 ? OC_F.idle2 : OC_F.idle);
    if (k.t <= 0) {
      k.setVelocity(0, 0); const a = k.cyc++ % 4;
      if (a === 0) { k.state = 'swipe'; k.t = 1150 * fast; k.hit = false; const sd = Math.sign(p.x - k.x) || -1; k.zone = sd < 0 ? [k.x - prOff(640), k.x - prOff(80)] : [k.x + prOff(80), k.x + prOff(640)]; SFX.tone(500, 300, 0.3, 'sawtooth', 0.04); }
      else if (a === 1) { k.state = 'throw'; k.t = 1500 * fast; k.setFrame(OC_F.throw); for (let i = 0; i < (k.ph2 ? 2 : 1); i++) sc.time.delayedCall(350 + i * 550, () => { if (k.alive && sc.bossOn) { const sd = Math.sign(sc.player.x - k.x) || -1; rollBarrel(sc, k.x + sd * prOff(300), sd, 300); SFX.noise(0.15, 0.08, 900); } }); }
      else if (a === 2) octoInk(sc, k);
      else octoTilt(sc, k);
    }
  } else if (k.state === 'swipe') {
    // the red glow shows where the four sabres land; then the swing
    k.setVelocity(0, 0); g.clear(); const el = 1150 * fast - k.t, warn = 750 * fast, [za, zb] = k.zone;
    if (el < warn) { k.setFrame(OC_F.idle); g.fillStyle(0xff3a2a, 0.25 + 0.25 * Math.sin(time / 50)); g.fillRect(za, gy - 14, zb - za, 14); g.fillStyle(0xff3a2a, 0.12); g.fillRect(za, gy - 120, zb - za, 106); }
    else { k.setFrame(OC_F.swipe); if (!k.hit) { k.hit = true; SFX.play('swing'); sc.cameras.main.shake(120, 0.006); if (p.x > za && p.x < zb && p.body.bottom > gy - 160) sc.hurt(-1); } }
    if (k.t <= 0) { g.clear(); octoDizzy(sc, k); }
  } else if (k.state === 'throw' || k.state === 'ink' || k.state === 'tilt') {
    k.setVelocity(0, 0);
    if (k.state === 'tilt' && !sc.respawning) p.x -= 130 * dt / 1000;
    if (k.t <= 0) { if (k.state === 'tilt') { tiltCam(sc, 0); for (const o of sc.ocFx || []) if (o.tent) sc.tweens.add({ targets: o, y: o.y + 200, duration: 400 }); } octoDizzy(sc, k); }
  } else if (k.state === 'dizzy') {
    k.setVelocity(0, 0); k.setFrame(OC_F.dizzy);
    if (k.t <= 0) { k.state = 'idle'; k.t = 1100 * fast; }
  }
  if (k.state !== 'dizzy') k.graceUntil = time + 60;
}
function octoDizzy(sc: LvScene, k: GameMob) { k.state = 'dizzy'; k.t = k.ph2 ? 1700 : 2300; k.graceUntil = 0; SFX.play('check'); }
// an ink cloud (or two) sits over the arena for a while: it hides the view, it does not hurt
function octoInk(sc: LvScene, k: GameMob) {
  k.state = 'ink'; k.t = 1200; k.setFrame(OC_F.ink); SFX.tone(200, 110, 0.6, 'sine', 0.06);
  const cam = sc.cameras.main, w = sc.scale.width;
  for (let i = 0; i < (k.ph2 ? 2 : 1); i++) {
    const c = ocFx(sc, sc.add.image(cam.scrollX + w * (0.3 + i * 0.35 + Math.random() * 0.1), 180 + i * 90, 'w11_ink').setScale(CS * 1.6).setDepth(16).setAlpha(0));
    sc.tweens.add({ targets: c, alpha: 0.95, duration: 350, delay: 300 + i * 300, hold: 2600, yoyo: true, onComplete: () => c.destroy() });
  }
}
// tentacles from the sea grab the rail on the left: the deck tips that way and the hero slides
function octoTilt(sc: LvScene, k: GameMob) {
  k.state = 'tilt'; k.t = 2800; k.setFrame(OC_F.idle); SFX.noise(0.5, 0.1, 300);
  const x0 = sc.L.arena!.x0 * TILE;
  for (const dx of [60, 160]) { const t = ocFx(sc, sc.add.sprite(x0 + dx, WORLD_H + 200, 'w11_tent', 0).setOrigin(380 / 560, 510 / 520).setScale(CS * 1.2).setDepth(12)); t.tent = true; sc.tweens.add({ targets: t, y: GY9 + 40, duration: 450, ease: 'Back.out' }); }
  sc.time.delayedCall(450, () => { if (k.state === 'tilt') { tiltCam(sc, -1); rollBarrel(sc, sc.cameras.main.scrollX + sc.scale.width + 40, -1, 280); } });
}

declare module '../../engine/game' {
  interface Game {
    ocFx: OcFx[];
    ocG: Phaser.GameObjects.Graphics;
  }
  interface GameMob {
    zone: number[];
  }
}
