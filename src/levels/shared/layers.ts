// Props that live on a parallax background layer.
import type { LvScene } from './types';

// A prop that lives on a parallax layer scrolls with it and repeats every layer width (960), like the layer does.
// Each prop gets one copy per screen width so wide screens show it too. layer = index in LVL[].bg; upd(p, sx, dt) moves a prop, sx = its screen x.
const W1_LAYER = 960;
export function layerProps<T extends { x: number; y: number }>(sc: LvScene, layer: number, list: T[], tex: string, upd: (p: T & { dx: number; dy: number; sprites: Phaser.GameObjects.Sprite[] }, sx: number, dt: number) => void) {
  const par = sc.LV.bg[layer][2], n = Math.ceil(sc.scale.width / W1_LAYER) + 1, cam = sc.cameras.main;
  const props = list.map(o => ({ ...o, dx: 0, dy: 0, sprites: Array.from({ length: n }, () => sc.add.sprite(0, o.y, tex, 0).setScrollFactor(0)) }));
  return (dt: number) => props.forEach(p => {
    const sx = (((p.x - cam.scrollX * par) % W1_LAYER) + W1_LAYER) % W1_LAYER;
    upd(p, sx, dt);
    p.sprites.forEach((s, k) => s.setPosition(sx + p.dx + (k - 1) * W1_LAYER, p.y + p.dy));
  });
}
export const heroSx = (sc: LvScene) => sc.player ? sc.player.x - sc.cameras.main.scrollX : -9999;
