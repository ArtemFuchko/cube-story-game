// World 3 boss: the Ice Golem (the lava golem in ice colours).
import '../shared/golem';
import { EXT_ENTS } from '../shared/types';

EXT_ENTS.icegolem = (sc, x, y) => {
  sc.spawnGolem(x, y); const k = sc.king!, ICE = 0xa8e8ff;
  k.bossName = tr('КРИЖАНИЙ ГОЛЕМ'); k.introName = tr('Крижаний Голем!'); k.lavaText = tr('Лід! Стрибай на острівці!');
  // lava golem art turned to ice: hue shift (WebGL), plain tint as the fallback
  if (k.preFX) { const cm = k.preFX.addColorMatrix(); cm.hue(175); cm.brightness(1.7, true); k.preFX.addGlow(0xbff4ff, 3, 0, false, 0.1, 10); } else { k.baseTint = ICE; k.setTint(ICE); }
  k.bossUpdate = (dt: number, time: number) => { sc.updateGolem(k, dt, time); if (k.alive && k.baseTint && !k.isTinted) k.setTint(ICE); (sc.lavaSprites || []).forEach((s) => s.setTint(0x9fe8ff)); (sc.rocks || []).forEach((r) => r.setTint(0xd8f8ff)); };
};
