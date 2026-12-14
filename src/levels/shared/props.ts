// Small props that many worlds use: swim bubbles, and the treasure chest that most worlds have as the level goal.
import { txt } from '../../engine/core';
import type { LvScene } from './types';

export function bubbleAt(sc: LvScene, x: number, y: number, big?: number | boolean) {
  const c = sc.add.circle(x, y, big ? Phaser.Math.Between(7, 12) : Phaser.Math.Between(4, 7)).setStrokeStyle(3, 0xd8ffff, 0.9).setDepth(9);
  sc.tweens.add({ targets: c, y: y - (big ? 420 : 160), x: x + Phaser.Math.Between(-20, 20), alpha: 0.2, duration: big ? 1800 : 1100, onComplete: () => c.destroy() });
}
export function makeTreasure(sc: LvScene, x: number, y: number) {
  const c = sc.add.image(x, y - 34, 'chest1').setScale(1.8).setDepth(3);
  sc.tweens.add({ targets: c, y: c.y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  txt(sc, x, y - 150, tr('Скарб!'), 18, '#ffd23f', 5).setDepth(3);
  return c;
}
