// The standard level end markers (GOALS): a cave exit, a portal home, a raft and the chicken to save (the default).
import { txt } from '../../engine/core';
import { GOALS } from './types';

Object.assign(GOALS, {
  exit(sc, x, y) { const g = sc.add.sprite(x, y + 4, 'cave_exit').setOrigin(0.5, 630 / 640).setScale(0.9).play('exit').setDepth(1); txt(sc, x, y - 300, tr('Вихід на поверхню!'), 18, '#ffd23f', 5).setDepth(3); return g; },
  portal(sc, x, y) { const g = sc.add.sprite(x, y + 4, 'lava_portal').setOrigin(0.5, 740 / 760).setScale(0.62).play('portal').setDepth(3); txt(sc, x, y - 270, tr('Портал додому!'), 18, '#e0b8ff', 5).setDepth(3); return g; },
  raft(sc, x, y) { const g = sc.add.sprite(x, y + 4, 'raft').setOrigin(0.5, 400 / 440).setScale(0.75).play('raft').setDepth(3); txt(sc, x, y - 190, tr('Пливи додому!'), 18, '#ffd23f', 5).setDepth(3); return g; },
  chicken(sc, x, y) { const g = sc.chicken = sc.add.sprite(x, y + 2, 'chicken').setOrigin(0.5, 280 / 300).setScale(0.55).play('chicken').setDepth(3); txt(sc, x, y - 100, tr('Врятуй курочку!'), 18, '#ffd23f', 5).setDepth(3); return g; },
} satisfies typeof GOALS);
