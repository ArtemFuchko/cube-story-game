// World 4 mechanics: wings and towers; the lowgrav and glide modes. Platforms, darts, levers and pads are in levels/shared.
import { GRAV, SFX, TILE, WORLD_H } from '../../engine/core';
import { EXT_ENTS, MODES } from '../shared/types';
import type { LvScene } from '../shared/types';
import { updateShots } from '../shared/combat';
import { txt } from '../../ui/ui';
import { updatePlats } from '../shared/platforms';
import { updateDarts, updateLevers, updatePads } from '../shared/traps';

MODES.lowgrav = {
  create(sc) { if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.68); sc.banner(sc.LV.modeText || tr('Тут легко стрибати!'), 24); },
  update(sc, dt) { updatePlats(sc, dt); updateShots(sc, dt); updateDarts(sc, dt); updateLevers(sc); updatePads(sc, dt); },
};

EXT_ENTS.wingsup = (sc, x, y) => { const w = sc.add.sprite(x, y - 60, 'w4_wings').setOrigin(330 / 460, 50 / 400).setScale(0.6).setDepth(9).play('w_wings'); sc.mount = w; sc.tweens.add({ targets: w, y: w.y - 12, yoyo: true, repeat: -1, duration: 600 }); txt(sc, x, y - 150, tr('Одягни крила!'), 18, '#e0d8ff', 5).setDepth(3); };
EXT_ENTS.tower = (sc, x, y, e) => {
  const gapTop = e.row * TILE - TILE / 2, gapBot = gapTop + (e.gap || 3) * TILE, cx = x;
  for (let yy = 0; yy < gapTop; yy += TILE) sc.add.image(cx, yy + TILE / 2, 'w4_obsidian').setDisplaySize(TILE * 1.5, TILE).setDepth(4);
  for (let yy = gapBot; yy < WORLD_H; yy += TILE) sc.add.image(cx, yy + TILE / 2, 'w4_obsidian').setDisplaySize(TILE * 1.5, TILE).setDepth(4);
  (sc.towers = sc.towers || []).push({ x: cx, top: gapTop, bot: gapBot, hit: false });
};
function updateTowers(sc: LvScene) {
  const p = sc.player, py0 = p.y - 92, py1 = p.y - 22;   // a forgiving hitbox: only the hero's core counts
  for (const t of sc.towers || []) { if (Math.abs(p.x - t.x) > 40) continue; if ((py0 < t.top || py1 > t.bot) && p.inv <= 0) { sc.hurt(p.y - 60 < (t.top + t.bot) / 2 ? 1 : 1); p.setVelocityY(p.y - 60 < (t.top + t.bot) / 2 ? 200 : -200); } }
}
const WING = { dx: -6, dy: -102 };
const c2glide = (sc: LvScene) => (sc.player.body.velocity.y > 120 ? 2 : 1);   // falling = wings a bit wider
MODES.glide = {
  create(sc) { MODES.fly.create!(sc); sc.gliding = true; sc.flyV = 170; },
  move(sc, c, dt, time) {
    if (!sc.flying) return false;
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    let vy = p.body.velocity.y + 620 * dt / 1000; if (c.jump && !sc.jumpHeld) { vy = -330; SFX.tone(400, 700, 0.06, 'sine', 0.05); if (sc.mount) sc.mount.play('w_wings_flap', true); } if (c.down) vy = Math.max(vy, 260);
    vy = Math.min(vy, 280);
    p.setVelocity(sc.won ? 0 : sc.flyV * (sc.catchK || 1) + vx * 200, vy);
    if (p.y < 110) { p.y = 110; if (vy < 0) p.setVelocityY(0); } if (p.y > WORLD_H - 30) { p.y = WORLD_H - 30; p.setVelocityY(-200); if (!sc.won) sc.hurt(1); }
    p.facing = 1; p.setFlipX(false); return true;
  },
  anim: MODES.fly.anim,
  update(sc, dt, time) {
    MODES.fly.update!(sc, dt, time);
    // glide pose between flaps: wings held half-open, down and back
    if (sc.flying && sc.mount && (!sc.mount.anims.isPlaying || sc.mount.anims.currentAnim!.key !== 'w_wings_flap')) sc.mount.setFrame(c2glide(sc));
    if (sc.flying && sc.mount) { sc.mount.setPosition(sc.player.x + WING.dx, sc.player.y + WING.dy).setFlipX(false).setDepth(9); }   // pivot = the hero's shoulders, behind the back
    updateTowers(sc);
  },
  respawn(sc) { MODES.fly.respawn!(sc); },
};

declare module '../../engine/game' {
  interface Game {
    towers: { x: number; top: number; bot: number; hit: boolean; }[];
  }
}
