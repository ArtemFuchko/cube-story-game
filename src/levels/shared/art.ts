// Art that is streamed per level instead of at boot.
import { MOBS, assetUrl } from '../../engine/core';
import { LVL } from './types';

// ---------------- lazy art ----------------
export function loadArt(scene: Phaser.Scene, keys: string[], done?: () => void) {
  const man = scene.cache.json.get('man') || {}; let n = 0;
  for (const k of keys) {
    if (scene.textures.exists(k) || !man[k]) continue;
    const m = man[k]; n++;
    if (m.frames > 1) scene.load.spritesheet(k, assetUrl(`assets/${k}.png`), { frameWidth: m.fw, frameHeight: m.fh });
    else scene.load.image(k, assetUrl(`assets/${k}.png`));
  }
  if (done) { if (!n) done(); else { scene.load.once('complete', done); if (!scene.load.isLoading()) scene.load.start(); } }
}
export function worldAnims(scene: Phaser.Scene) {
  const A = (key: string, tex: string, rate: number, rep = -1, frames?: number[]) => { if (!scene.textures.exists(tex)) return; const ex = scene.anims.get(key); if (ex && ex.frames.length) return; if (ex) scene.anims.remove(key); scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep }); };
  for (const k in MOBS) A(k + '_walk', MOBS[k].tex, MOBS[k].rate || 8);
  A('w_phantom', 'w2_phantom', 8); A('w_stormking', 'w2_stormking', 7); A('w_jelly', 'w2_jelly', 6); A('w_cart', 'w3_cart', 8); A('w_bonfire', 'w2_bonfire', 8);
  A('w_dragon', 'w4_dragon', 7); A('w_ender', 'w4_ender', 6); A('w_ender_angry', 'w4_ender_angry', 10); A('w_wings', 'w4_wings', 8); A('w_wings_flap', 'w4_wings', 18, 0);
}
// the world map shows the selected level's backdrop: stream the page's backgrounds, then redraw
export function loadWorldArt(scene: Phaser.Scene, ids: number[], done?: () => void) {
  const keys: string[] = []; for (const id of ids) { const L = LVL[id]; if (!L || !L.art) continue; for (const b of L.bg) keys.push(b[0]); for (const k in L.tiles) ([] as string[]).concat(L.tiles[k]).forEach(t => keys.push(t)); }
  loadArt(scene, keys, done);
}
