// Кубічні історії: гра. Phaser 3, assets baked from the clip rigs (2d-video/tools/bake).
import type { LvScene } from '../levels/shared/types';
import type { GameMob } from './game';
export const tg = window.Telegram && window.Telegram.WebApp;
// the CrazyGames build (deploy/build-site.mjs --crazygames) sets it: no game server there, so online, records and Stars stay hidden
export const CG = window.CSG_PLATFORM === 'crazygames';
// CrazyGames on a computer with a mouse: buttons show their keyboard keys and the level starts with buttons, not the joystick
// (Telegram keeps its look: no keys shown)
export const PC = CG && (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } })();
try { tg!.ready(); tg!.expand(); if (tg!.disableVerticalSwipes) tg!.disableVerticalSwipes(); if (tg!.isVersionAtLeast && tg!.isVersionAtLeast('8.0') && tg!.requestFullscreen && (tg!.platform === 'ios' || tg!.platform === 'android' || /Android|iPhone|iPad/i.test(navigator.userAgent))) tg!.requestFullscreen(); } catch (e) {}

const VER = (document.currentScript && (document.currentScript as HTMLScriptElement).src.split('v=')[1]) || Date.now();
// asset URL: the deploy build (deploy/build-site.mjs) puts each file's content hash into window.ASSET_V, so a file
// keeps its URL and stays in the player's cache until it changes; a local run without the build falls back to VER.
// "hash:altHash" means the build also made a smaller copy: .webp of a PNG, .m4a of an MP3.
const ASSET_V: Record<string, string> = window.ASSET_V || {}, ASSET_ALT = { png: 'webp', mp3: 'm4a' };
// [smaller copy, original] when the build made one, else [original]
const assetUrls = (f: string) => {
  const [h, a] = (ASSET_V[f] || '').split(':'), main = f + '?v=' + (h || VER);
  return a ? [f.replace(/\.(\w+)$/, (m, e) => '.' + ASSET_ALT[e as keyof typeof ASSET_ALT]) + '?v=' + a, main] : [main];
};
export const assetUrl = (f: string) => { const u = assetUrls(f); return u.length > 1 && window.WEBP_OK ? u[0] : u[u.length - 1]; };
export const H = 540, TILE = 48, ROWS = 12, WORLD_H = ROWS * TILE;
export const FONT = 'Rubik, "Arial Black", Arial, sans-serif';
export function txt(scene: Phaser.Scene, x: number, y: number, s: string | undefined, size: number | string, color = '#ffffff', stroke = 8) {   // s may be undefined: Phaser shows it as empty text
  return scene.add.text(x, y, s as string, { fontFamily: FONT, fontSize: size, fontStyle: '900', color, stroke: '#1c1420', strokeThickness: stroke, align: 'center' }).setOrigin(0.5);
}
export const CS = 0.56;                       // character scale (baked texture -> world)
export const GRAV = 1500, JUMP = 820, RUN = 270;
export const LOW_H = 105, SLIDE_MS = 450, SLIDE_V = 520, SLIDE_V2 = 260, CRAWL_V = 110;
export const SUPER_MAX = 6, HEARTS = 5;
export const HEROES = [
  { id: 'sava', name: tr('Сава'), col: '#7fd0ff', superName: tr('Удар по землі') },
  { id: 'ilya', name: tr('Ілюша'), col: '#9fd8ff', superName: tr('Блискавки') },
  { id: 'alisa', name: tr('Аліса'), col: '#ff7fd0', superName: tr('Звукова хвиля') },
  { id: 'matvii', name: tr('Матвій'), col: '#ff8a2a', superName: tr('Турбо-ривок'), tall: 38 },
  { id: 'sasha', name: tr('Саша'), col: '#ff6a5a', superName: tr('Знак Зоро'), tall: 44 },
  { id: 'marik', name: tr('Марік'), col: '#ff9a3a', superName: tr('Гол!') },
  { id: 'sonya', name: tr('Соня'), col: '#3fe0cf', superName: tr('Денс-батл'), tall: 36 },
  { id: 'ira', name: tr('Іра'), col: '#ff7f9e', superName: tr('Тисяча сердець'), tall: 46 },
  { id: 'kira', name: tr('Кіра'), col: '#ff6ac0', superName: tr('Сальто'), tall: 36 },
];
// texture-space bodies: [x, y, w, h] inside one frame. upd runs each frame instead of the walk; it returns false when the mob walks after it too
// hit hooks, in the order they run. A melee hit (hitMob): block (true = the hit does not land), onStruck, then damage. damage: immune
// (true = no damage), onStruck, onHit, knock (replaces the default knockback), afterHit. wet: a riser comes out of water, not earth; riseSpeed: its speed after it rises; sureDrop: always drops a diamond;
// chaseSpeed: walk speed while it chases a near hero
// the Phaser game: scenes/main.ts creates it; undefined before that
export let game!: Phaser.Game;
export function setGame(g: Phaser.Game) { game = g; if (SFX.hold) g.sound.mute = true; }
export type MobSpec = { tex: string; body: number[]; hp: number; speed?: number; rise?: string; riseAnim?: string; wet?: boolean; riseSpeed?: number; chaseSpeed?: number; rate?: number; split?: string; init?(sc: LvScene, m: GameMob, x: number, y: number): void; upd?(sc: LvScene, m: GameMob, dt: number): boolean | void; onHit?(sc: LvScene, m: GameMob, dir: number): void; knock?(sc: LvScene, m: GameMob, dir: number): void; afterHit?(m: GameMob): void;
  block?(sc: LvScene, m: GameMob, via?: string): boolean; immune?(m: GameMob): boolean; onStruck?(sc: LvScene, m: GameMob): void; sureDrop?: boolean };
export const MOBS: { [k: string]: MobSpec } = {};
export const store = {
  get(k: string) { try { return localStorage.getItem('csg_' + k); } catch (e) { return null; } },
  set(k: string, v: string | number) { try { localStorage.setItem('csg_' + k, v as string); } catch (e) {} try { tg && tg.CloudStorage && tg.CloudStorage.setItem(k, String(v)); } catch (e) {} },
};

// ---------------- progress: unlocked levels, stars, diamond wallet ----------------
export const LEVELS = [
  { id: 1, name: tr('Зомбі-село'), ready: true }, { id: 2, name: tr('Острів'), ready: true }, { id: 3, name: tr('Печера'), ready: true }, { id: 4, name: tr('Незер'), ready: true }, { id: 5, name: tr('Замок'), ready: true },
];
// worlds = pages of the map (5 levels each); levels/world2..world20 add the other worlds
export const WORLDS = [{ name: tr('Пригода') }];
// copies the methods of a class body onto C.prototype, as class methods (not enumerable): lets one scene live in several files
export function mixin(C: { prototype: object }, M: { prototype: object }) { for (const k of Object.getOwnPropertyNames(M.prototype)) if (k !== 'constructor') Object.defineProperty(C.prototype, k, Object.getOwnPropertyDescriptor(M.prototype, k)!); }
export const fitW = <T extends { width: number; setScale(s: number): unknown }>(t: T, maxW: number): T => { if (t.width > maxW) t.setScale(maxW / t.width); return t; };
// saved progress; gemSkins and giftSkins hold 1 for each skin pre the player has
export type Prog = { unlocked: number; stars: Record<string, number>; wallet: number; times: Record<string, number>; medals: Record<string, number>; secretSkins: boolean; skins: Record<string, string>; skinsT: number; gemsSpent: number; gemSkins: Record<string, number>; giftSkins: Record<string, number>; arenaWins?: number };
export const PROG: Prog = { unlocked: 1, stars: {}, wallet: 0, times: {}, medals: {}, secretSkins: false, skins: {}, skinsT: 0, gemsSpent: 0, gemSkins: {}, giftSkins: {} };
// medal tiers: 3 = gold, 2 = silver, 1 = bronze (seconds, per-level override via LEVELS[].medalTimes)
export const MEDAL_TIMES = [120, 180, 240];
export const MEDALS = { 3: { key: 'medal_gold', name: tr('Золотий годинник!') }, 2: { key: 'medal_silver', name: tr('Срібний годинник!') }, 1: { key: 'medal_bronze', name: tr('Бронзовий годинник!') } };
export const medalTier = (ms: number, mt = MEDAL_TIMES) => ms <= mt[0] * 1000 ? 3 : ms <= mt[1] * 1000 ? 2 : ms <= mt[2] * 1000 ? 1 : 0;
// o comes from local storage or Telegram cloud storage, so nothing in it is trusted: Number() and the object checks clean it
function mergeProg(o: unknown) {
  if (!o || typeof o !== 'object') return;
  const sv = o as { [K in keyof Prog]?: unknown }, rec = (v: unknown) => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
  PROG.unlocked = Math.max(PROG.unlocked, Number(sv.unlocked) || 1);
  // wallet = balance; merge by «earned» (balance + spent) so an older copy with more diamonds cannot undo a purchase
  const inSpent = Math.max(0, Number(sv.gemsSpent) || 0), spent = Math.max(PROG.gemsSpent || 0, inSpent);
  PROG.wallet = Math.max(0, Math.max(PROG.wallet + (PROG.gemsSpent || 0), (Number(sv.wallet) || 0) + inSpent) - spent); PROG.gemsSpent = spent;
  for (const [k, v] of Object.entries(rec(sv.gemSkins))) if (v) PROG.gemSkins[k] = 1;
  for (const [k, v] of Object.entries(rec(sv.giftSkins))) if (v) PROG.giftSkins[k] = 1;
  PROG.secretSkins = PROG.secretSkins || !!sv.secretSkins;
  PROG.arenaWins = Math.max(PROG.arenaWins || 0, Number(sv.arenaWins) || 0);
  if (sv.skins && typeof sv.skins === 'object' && (Number(sv.skinsT) || 0) >= (PROG.skinsT || 0)) { PROG.skins = { ...(sv.skins as Record<string, string>) }; PROG.skinsT = Number(sv.skinsT) || 0; }
  const times = rec(sv.times);
  for (const [k, v] of Object.entries(rec(sv.stars))) PROG.stars[k] = Math.max(PROG.stars[k] || 0, Number(v) || 0);
  for (const [k, tv] of Object.entries(times)) { const v = Number(tv) || 0; if (v > 0 && (!PROG.times[k] || v < PROG.times[k])) PROG.times[k] = v; }
  for (const [k, mv] of Object.entries(rec(sv.medals))) {
    let v = mv;
    // old saves stored a boolean/1 medal: keep it as gold only if the best time really is under 2:00, else recompute from time
    if (v === true || v === 1) { const t = Number(times[k] || PROG.times[k] || 0); v = t ? medalTier(t) : 0; }
    PROG.medals[k] = Math.max(PROG.medals[k] || 0, Number(v) || 0);
  }
  for (const k in PROG.times) PROG.medals[k] = Math.max(PROG.medals[k] || 0, medalTier(PROG.times[k]));
}
export const fmtTime = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const MEDAL_COLS = { medal_gold: [0xd8960e, 0xffd23f, 0xfff3c0], medal_silver: [0x8a909c, 0xd6dce6, 0xf6f8fc], medal_bronze: [0x8a4a1e, 0xc9783a, 0xf5d2b0] };
export function makeMedalTexture(scene: Phaser.Scene) { for (const k in MEDAL_COLS) makeMedal(scene, k, MEDAL_COLS[k as keyof typeof MEDAL_COLS]); }
function makeMedal(scene: Phaser.Scene, key: string, [dark, mid, face]: number[]) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false } as Phaser.Types.GameObjects.Graphics.Options), S = 96, c = S / 2;
  g.fillStyle(0x1c1420, 1); g.fillRect(c - 12, 2, 24, 12); g.fillRect(c - 30, 10, 14, 10); g.fillRect(c + 16, 10, 14, 10);
  g.fillStyle(mid, 1); g.fillRect(c - 8, 5, 16, 7);
  g.fillStyle(0x1c1420, 1); g.fillCircle(c, c + 6, 40);
  g.fillStyle(dark, 1); g.fillCircle(c, c + 6, 35);
  g.fillStyle(mid, 1); g.fillCircle(c, c + 6, 29);
  g.fillStyle(face, 1); g.fillCircle(c, c + 6, 22);
  g.fillStyle(0x1c1420, 1); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(c + Math.cos(a) * 18 - 2, c + 6 + Math.sin(a) * 18 - 2, 4, 4); }
  g.lineStyle(5, 0x1c1420, 1); g.lineBetween(c, c + 6, c, c - 9); g.lineBetween(c, c + 6, c + 11, c + 11);
  g.fillStyle(0xe8403a, 1); g.fillCircle(c, c + 6, 4);
  g.fillStyle(0xffffff, 0.8); g.fillRect(c - 24, c - 10, 6, 6);
  g.generateTexture(key, S, S); g.destroy();
}
// Кіра's super: painted gymnastics ribbons (wavy bands, ink outline, a light stripe), 6 colours, the last one rainbow
export function ribbonTex(scene: Phaser.Scene) {
  if (scene.textures.exists('paint_rib0')) return;
  const W = 150, Hh = 56, INK = 0x1c1420, cols = [[0xff4fa8, 0xffb0dc], [0x26d6e0, 0xb8f6ff], [0xffd23f, 0xfff2a8], [0x9a5cff, 0xd8c0ff], [0xff8a2a, 0xffd0a0], null];
  const rain = [0xff4f6a, 0xff9a2a, 0xffd23f, 0x4fd66a, 0x26b6ff, 0x9a5cff];
  const N = 40, mid = (t: number) => ({ x: 10 + t * (W - 20), y: Hh / 2 + Math.sin(t * Math.PI * 2.5) * 13 });
  const band = (g: Phaser.GameObjects.Graphics, t0: number, t1: number, half: number, col: number) => {   // a filled piece of the band between t0 and t1
    const top: { x: number; y: number }[] = [], bot: { x: number; y: number }[] = [];
    for (let k = 0; k <= 8; k++) { const t = t0 + (t1 - t0) * k / 8, a = mid(t), b = mid(Math.min(1, t + 0.01)), c0 = mid(Math.max(0, t - 0.01));
      const dx = b.x - c0.x, dy = b.y - c0.y, l = Math.hypot(dx, dy) || 1, w = half * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
      top.push({ x: a.x - dy / l * w, y: a.y + dx / l * w }); bot.unshift({ x: a.x + dy / l * w, y: a.y - dx / l * w }); }
    g.fillStyle(col, 1); g.fillPoints(top.concat(bot), true);
  };
  cols.forEach((cc, i) => {
    const g = scene.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options);
    for (let k = 0; k < N; k++) band(g, k / N, (k + 1.3) / N, 12, INK);
    for (let k = 0; k < N; k++) band(g, k / N, (k + 1.3) / N, 8.5, cc ? cc[0] : rain[Math.floor(k / N * rain.length)]);
    for (let k = 0; k < N; k++) band(g, k / N, (k + 1.3) / N, 2.6, cc ? cc[1] : 0xffffff);
    g.generateTexture('paint_rib' + i, W, Hh); g.destroy();
  });
}
// one painted ribbon flying from (x0,y0) to (tx,ty), spinning and fluttering, then fading
export function flyRibbon(scene: Phaser.Scene, x0: number, y0: number, tx: number, ty: number, delay: number, dur: number, depth?: number) {
  const r = scene.add.image(x0, y0, 'paint_rib' + Phaser.Math.Between(0, 5)).setScale(0.25).setDepth(depth || 21).setAngle(Phaser.Math.Between(0, 360));
  const sc = Phaser.Math.FloatBetween(0.7, 1.15), spin = Phaser.Math.RND.pick([-1, 1]) * Phaser.Math.Between(200, 420);
  scene.tweens.add({ targets: r, x: tx, y: ty, scaleX: sc, angle: r.angle + spin, delay, duration: dur, ease: 'Cubic.out' });
  scene.tweens.add({ targets: r, scaleY: { from: 0.25, to: sc }, delay, duration: dur * 0.5, ease: 'Sine.out', onComplete: () => r.active && scene.tweens.add({ targets: r, scaleY: -sc * 0.6, yoyo: true, repeat: 2, duration: 140 }) });
  scene.tweens.add({ targets: r, alpha: 0, y: ty + 40, delay: delay + dur + Phaser.Math.Between(0, 250), duration: 450, onComplete: () => r.destroy() });
  return r;
}
export function saveProg() { store.set('progress', JSON.stringify(PROG)); }

// ---------------- skins ----------------
// each skin is a texture/anim prefix with exactly the same frames as the base hero (baked in 2d-video/tools/bake/defs.js)
// order = wardrobe order = ascending price (server/shop.go shopCatalog). secret: also free after the finale; paid: shop only
// world: the skin of that world; the hero who first beats the boss of the world before gets it as a gift (worldGift)
// gems: diamond price (Stars x 60), used until the server catalog loads; generated from server/shop.go and 2d-video engine/skins4.js
export type Skin = { id: string; pre: string; name: string; paid?: boolean; world?: number; gems?: number; secret?: boolean };
export const SKINS: { [hero: string]: Skin[] } = {
  sava: [{ id: 'base', pre: 'sava', name: tr('Звичайний') }, { id: 'night', pre: 'sava_night', name: tr('Сава-Нічний вартовий'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'sava_winter', name: tr('Сава-Сніжок'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'sava_end', name: tr('Сава-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'sava_quiet', name: tr('Сава-Сторож тиші'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'sava_city', name: tr('Сава-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'lava', pre: 'sava_lava', name: tr('Сава-Вождь вулкана'), paid: true, world: 7, gems: 300 }, { id: 'home', pre: 'sava_home', name: tr('Сава-Єнот'), paid: true, gems: 600 }, { id: 'anime', pre: 'sava_anime', name: tr('Сава-Самурай'), paid: true, gems: 600 }, { id: 'dino', pre: 'sava_dino', name: tr('Сава з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'sava_pirate', name: tr('Сава-Пірат'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'sava_toy', name: tr('Сава-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'sava_candy', name: tr('Сава-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'sava_west', name: tr('Сава-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'sava_forest', name: tr('Сава-Лісовик'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'sava_arctic', name: tr('Сава-Полярник'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'sava_dream', name: tr('Сава-Сонько'), paid: true, world: 17, gems: 600 }, { id: 'techno', pre: 'sava_techno', name: tr('Кібер-Сава'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'sava_space', name: tr('Сава-Астронавт'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'sava_halloween', name: tr('Сава-Чарівник'), paid: true, world: 19, gems: 900 }, { id: 'gold', pre: 'sava_gold', name: tr('Золотий лицар'), secret: true, gems: 1200 }, { id: 'rome', pre: 'sava_rome', name: tr('Сава-Легіонер'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'sava_aquapark', name: tr('Сава-Плавець'), paid: true, world: 20, gems: 1200 }],
  ilya: [{ id: 'base', pre: 'ilya', name: tr('Звичайний') }, { id: 'night', pre: 'ilya_night', name: tr('Ілюша-Нічний вартовий'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'ilya_winter', name: tr('Ілюша-Сніжок'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'ilya_end', name: tr('Ілюша-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'ilya_quiet', name: tr('Ілюша-Тінь глибин'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'ilya_city', name: tr('Ілюша-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'ilya_jungle', name: tr('Ілюша-Дослідник'), paid: true, world: 7, gems: 300 }, { id: 'anime', pre: 'ilya_anime', name: tr('Ілюша-Шінобі'), paid: true, gems: 600 }, { id: 'techno', pre: 'ilya_techno', name: tr('Кібер-Ілюша'), paid: true, gems: 600 }, { id: 'dino', pre: 'ilya_dino', name: tr('Ілюша з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'ilya_pirate', name: tr('Ілюша-Пірат'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'ilya_toy', name: tr('Ілюша-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'ilya_candy', name: tr('Ілюша-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'ilya_west', name: tr('Ілюша-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'ilya_forest', name: tr('Ілюша-Лісовик'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'ilya_arctic', name: tr('Ілюша-Полярник'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'ilya_dream', name: tr('Ілюша-Сонько'), paid: true, world: 17, gems: 600 }, { id: 'holo', pre: 'ilya_holo', name: tr('Голо-Ілюша'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'ilya_space', name: tr('Ілюша-Комета'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'ilya_halloween', name: tr('Ілюша-Чарівник'), paid: true, world: 19, gems: 900 }, { id: 'light', pre: 'ilya_light', name: tr('Світлий плащ'), secret: true, gems: 1200 }, { id: 'rome', pre: 'ilya_rome', name: tr('Ілюша-Легіонер'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'ilya_aquapark', name: tr('Ілюша-Плавець'), paid: true, world: 20, gems: 1200 }],
  alisa: [{ id: 'base', pre: 'alisa', name: tr('Звичайний') }, { id: 'night', pre: 'alisa_night', name: tr('Аліса-Нічна вартова'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'alisa_winter', name: tr('Аліса-Сніжинка'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'alisa_end', name: tr('Аліса-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'alisa_quiet', name: tr('Аліса-Тиха нота'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'alisa_city', name: tr('Аліса-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'alisa_jungle', name: tr('Аліса-Дослідниця'), paid: true, world: 7, gems: 300 }, { id: 'anime', pre: 'alisa_anime', name: tr('Аліса-Чарівниця'), paid: true, gems: 600 }, { id: 'techno', pre: 'alisa_techno', name: tr('Неон-Аліса'), paid: true, gems: 600 }, { id: 'dino', pre: 'alisa_dino', name: tr('Аліса з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'alisa_pirate', name: tr('Аліса-Піратка'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'alisa_toy', name: tr('Аліса-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'alisa_candy', name: tr('Аліса-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'alisa_west', name: tr('Аліса-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'alisa_forest', name: tr('Аліса-Лісовичка'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'alisa_arctic', name: tr('Аліса-Полярниця'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'alisa_dream', name: tr('Аліса-Сонька'), paid: true, world: 17, gems: 600 }, { id: 'holo', pre: 'alisa_holo', name: tr('Голо-Аліса'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'alisa_space', name: tr('Аліса-Астронавт'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'alisa_halloween', name: tr('Аліса-Відьмочка'), paid: true, world: 19, gems: 900 }, { id: 'star', pre: 'alisa_star', name: tr('Зоряна сцена'), secret: true, gems: 1200 }, { id: 'rome', pre: 'alisa_rome', name: tr('Аліса-Легіонерка'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'alisa_aquapark', name: tr('Аліса-Плавчиня'), paid: true, world: 20, gems: 1200 }],
  sasha: [{ id: 'base', pre: 'sasha', name: tr('Звичайний') }, { id: 'night', pre: 'sasha_night', name: tr('Саша-Нічний вартовий'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'sasha_winter', name: tr('Саша-Сніжок'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'sasha_end', name: tr('Саша-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'sasha_quiet', name: tr('Саша-Тихий крок'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'sasha_city', name: tr('Саша-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'sasha_jungle', name: tr('Саша-Дослідник'), paid: true, world: 7, gems: 300 }, { id: 'anime', pre: 'sasha_anime', name: tr('Аніме-Зоро'), paid: true, gems: 600 }, { id: 'dino', pre: 'sasha_dino', name: tr('Саша з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'sasha_pirate', name: tr('Саша-Пірат'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'sasha_toy', name: tr('Саша-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'sasha_candy', name: tr('Саша-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'sasha_west', name: tr('Саша-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'sasha_forest', name: tr('Саша-Лісовик'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'sasha_arctic', name: tr('Саша-Полярник'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'sasha_dream', name: tr('Саша-Сонько'), paid: true, world: 17, gems: 600 }, { id: 'techno', pre: 'sasha_techno', name: tr('Кібер-Зоро'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'sasha_space', name: tr('Космо-Ковбой Саша'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'sasha_halloween', name: tr('Саша-Чарівник'), paid: true, world: 19, gems: 900 }, { id: 'rome', pre: 'sasha_rome', name: tr('Саша-Легіонер'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'sasha_aquapark', name: tr('Саша-Плавець'), paid: true, world: 20, gems: 1200 }],
  marik: [{ id: 'base', pre: 'marik', name: tr('Звичайний') }, { id: 'night', pre: 'marik_night', name: tr('Марік-Нічний вартовий'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'marik_winter', name: tr('Марік-Сніжок'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'marik_end', name: tr('Марік-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'marik_quiet', name: tr('Марік-Тихий удар'), paid: true, world: 5, gems: 300 }, { id: 'skate', pre: 'marik_skate', name: tr('Марік-Скейтер'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'marik_jungle', name: tr('Марік-Дослідник'), paid: true, world: 7, gems: 300 }, { id: 'anime', pre: 'marik_anime', name: tr('Марік-Сьонен'), paid: true, gems: 600 }, { id: 'dino', pre: 'marik_dino', name: tr('Марік з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'marik_pirate', name: tr('Марік-Пірат'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'marik_toy', name: tr('Марік-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'marik_candy', name: tr('Марік-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'marik_west', name: tr('Марік-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'marik_forest', name: tr('Марік-Лісовик'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'marik_arctic', name: tr('Марік-Полярник'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'marik_dream', name: tr('Марік-Сонько'), paid: true, world: 17, gems: 600 }, { id: 'techno', pre: 'marik_techno', name: tr('Кібер-Марік'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'marik_space', name: tr('Марік-Астронавт'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'marik_halloween', name: tr('Марік-Чарівник'), paid: true, world: 19, gems: 900 }, { id: 'rome', pre: 'marik_rome', name: tr('Марік-Легіонер'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'marik_aquapark', name: tr('Марік-Плавець'), paid: true, world: 20, gems: 1200 }],
  kira: [{ id: 'base', pre: 'kira', name: tr('Звичайний') }, { id: 'night', pre: 'kira_night', name: tr('Кіра-Нічна вартова'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'kira_winter', name: tr('Кіра-Сніжинка'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'kira_end', name: tr('Кіра-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'kira_quiet', name: tr('Кіра-Тиха стрічка'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'kira_city', name: tr('Кіра-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'kira_jungle', name: tr('Кіра-Дослідниця'), paid: true, world: 7, gems: 300 }, { id: 'dino', pre: 'kira_dino', name: tr('Кіра з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'kira_pirate', name: tr('Кіра-Піратка'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'kira_toy', name: tr('Кіра-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'kira_candy', name: tr('Кіра-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'kira_west', name: tr('Кіра-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'kira_forest', name: tr('Кіра-Лісовичка'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'kira_arctic', name: tr('Кіра-Полярниця'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'kira_dream', name: tr('Кіра-Сонька'), paid: true, world: 17, gems: 600 }, { id: 'cyber', pre: 'kira_cyber', name: tr('Голо-Кіра'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'kira_space', name: tr('Кіра-Астронавтка'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'kira_halloween', name: tr('Кіра-Відьмочка'), paid: true, world: 19, gems: 900 }, { id: 'rome', pre: 'kira_rome', name: tr('Кіра-Легіонерка'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'kira_aquapark', name: tr('Кіра-Плавчиня'), paid: true, world: 20, gems: 1200 }],
  matvii: [{ id: 'base', pre: 'matvii', name: tr('Звичайний') }, { id: 'night', pre: 'matvii_night', name: tr('Матвій-Нічний вартовий'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'matvii_winter', name: tr('Матвій-Сніжок'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'matvii_end', name: tr('Матвій-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'matvii_quiet', name: tr('Матвій-Тихий самокат'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'matvii_city', name: tr('Матвій-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'matvii_jungle', name: tr('Матвій-Дослідник'), paid: true, world: 7, gems: 300 }, { id: 'dino', pre: 'matvii_dino', name: tr('Матвій з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'matvii_pirate', name: tr('Матвій-Пірат'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'matvii_toy', name: tr('Матвій-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'matvii_candy', name: tr('Матвій-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'matvii_west', name: tr('Матвій-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'matvii_forest', name: tr('Матвій-Лісовик'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'matvii_arctic', name: tr('Матвій-Полярник'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'matvii_dream', name: tr('Матвій-Сонько'), paid: true, world: 17, gems: 600 }, { id: 'cyber', pre: 'matvii_cyber', name: tr('Голо-Матвій'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'matvii_space', name: tr('Матвій-Астронавт'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'matvii_halloween', name: tr('Матвій-Чарівник'), paid: true, world: 19, gems: 900 }, { id: 'rome', pre: 'matvii_rome', name: tr('Матвій-Легіонер'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'matvii_aquapark', name: tr('Матвій-Плавець'), paid: true, world: 20, gems: 1200 }],
  sonya: [{ id: 'base', pre: 'sonya', name: tr('Звичайний') }, { id: 'night', pre: 'sonya_night', name: tr('Соня-Нічна вартова'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'sonya_winter', name: tr('Соня-Сніжинка'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'sonya_end', name: tr('Соня-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'sonya_quiet', name: tr('Соня-Тихий біт'), paid: true, world: 5, gems: 300 }, { id: 'build', pre: 'sonya_build', name: tr('Соня-Будівельниця'), paid: true, world: 6, gems: 300 }, { id: 'jungle', pre: 'sonya_jungle', name: tr('Соня-Дослідниця'), paid: true, world: 7, gems: 300 }, { id: 'anime', pre: 'sonya_anime', name: tr('Соня-Айдол'), paid: true, gems: 600 }, { id: 'dino', pre: 'sonya_dino', name: tr('Соня з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'sonya_pirate', name: tr('Соня-Піратка'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'sonya_toy', name: tr('Соня-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'sonya_candy', name: tr('Соня-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'sonya_west', name: tr('Соня-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'sonya_forest', name: tr('Соня-Лісовичка'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'sonya_arctic', name: tr('Соня-Полярниця'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'sonya_dream', name: tr('Соня-Сонька'), paid: true, world: 17, gems: 600 }, { id: 'techno', pre: 'sonya_techno', name: tr('Неон-Соня'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'sonya_space', name: tr('Соня-Комета'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'sonya_halloween', name: tr('Соня-Відьмочка'), paid: true, world: 19, gems: 900 }, { id: 'rome', pre: 'sonya_rome', name: tr('Соня-Легіонерка'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'sonya_aquapark', name: tr('Соня-Плавчиня'), paid: true, world: 20, gems: 1200 }],
  ira: [{ id: 'base', pre: 'ira', name: tr('Звичайний') }, { id: 'night', pre: 'ira_night', name: tr('Іра-Нічна вартова'), paid: true, world: 2, gems: 300 }, { id: 'winter', pre: 'ira_winter', name: tr('Іра-Сніжинка'), paid: true, world: 3, gems: 300 }, { id: 'end', pre: 'ira_end', name: tr('Іра-Ендер'), paid: true, world: 4, gems: 300 }, { id: 'quiet', pre: 'ira_quiet', name: tr('Іра-Тиха кава'), paid: true, world: 5, gems: 300 }, { id: 'city', pre: 'ira_city', name: tr('Іра-Графіті'), paid: true, world: 6, gems: 300 }, { id: 'tropic', pre: 'ira_tropic', name: tr('Іра-Тропічна'), paid: true, world: 7, gems: 300 }, { id: 'anime', pre: 'ira_anime', name: tr('Іра-Сакура'), paid: true, gems: 600 }, { id: 'dino', pre: 'ira_dino', name: tr('Іра з печери'), paid: true, world: 10, gems: 600 }, { id: 'pirate', pre: 'ira_pirate', name: tr('Іра-Піратка'), paid: true, world: 11, gems: 600 }, { id: 'toy', pre: 'ira_toy', name: tr('Іра-Іграшка'), paid: true, world: 12, gems: 600 }, { id: 'candy', pre: 'ira_candy', name: tr('Іра-Цукерка'), paid: true, world: 13, gems: 600 }, { id: 'west', pre: 'ira_west', name: tr('Іра-Шериф'), paid: true, world: 14, gems: 600 }, { id: 'forest', pre: 'ira_forest', name: tr('Іра-Лісовичка'), paid: true, world: 15, gems: 600 }, { id: 'arctic', pre: 'ira_arctic', name: tr('Іра-Полярниця'), paid: true, world: 16, gems: 600 }, { id: 'dream', pre: 'ira_dream', name: tr('Іра-Сонька'), paid: true, world: 17, gems: 600 }, { id: 'techno', pre: 'ira_techno', name: tr('Кібер-Іра'), paid: true, world: 8, gems: 900 }, { id: 'space', pre: 'ira_space', name: tr('Іра-Астронавт'), paid: true, world: 9, gems: 900 }, { id: 'halloween', pre: 'ira_halloween', name: tr('Іра-Відьмочка'), paid: true, world: 19, gems: 900 }, { id: 'rome', pre: 'ira_rome', name: tr('Іра-Легіонерка'), paid: true, world: 18, gems: 1200 }, { id: 'aquapark', pre: 'ira_aquapark', name: tr('Іра-Плавчиня'), paid: true, world: 20, gems: 1200 }],
};
export const SKIN_PRE_RE = new RegExp('^(' + Object.values(SKINS).flat().filter(k => k.id !== 'base').map(k => k.pre).join('|') + ')_');
export const SECRET_PRE = { sava: 'sava_gold', ilya: 'ilya_light', alisa: 'alisa_star' };
export const skinOpen = (sk: { pre: string; paid?: boolean; secret?: boolean }) => (!sk.secret && !sk.paid) || (sk.secret && PROG.secretSkins) || SHOP.owned.has(sk.pre) || !!PROG.gemSkins[sk.pre] || !!PROG.giftSkins[sk.pre];   // secret: finale unlocks; any: bought, unlocked for diamonds or a boss gift
export function skinPre(hero: string) { const sk = (SKINS[hero] || []).find(k => k.id === (PROG.skins[hero] || 'base')); return sk && skinOpen(sk) ? sk.pre : hero; }
export function setSkin(hero: string, id: string) { PROG.skins[hero] = id; PROG.skinsT = Date.now(); saveProg(); }
// beating the boss of `world` gives the hero the skin of the next world, once; the skin is put on at once (equip)
export function worldGift(hero: string, world: number, equip: boolean, after: Promise<unknown> = Promise.resolve()) {
  const sk = (SKINS[hero] || []).find(k => k.world === world + 1);
  if (!sk || skinOpen(sk)) return null;
  PROG.giftSkins[sk.pre] = 1;
  if (equip) setSkin(hero, sk.id); else saveProg();
  after.then(() => SHOP.gift(sk.pre));   // after: the boss result, which the server checks before it records the gift
  return sk;
}
const HERO_ANIMS = ['idle', 'run', 'jump', 'attack', 'hurt', 'super', 'slide', 'crawl'];
export function makeHeroAnims(scene: Phaser.Scene, pre: string) {
  const an = scene.anims, A = (key: string, tex: string, rate: number, rep = -1, frames?: number[]) => { if (!an.exists(key) && scene.textures.exists(tex)) an.create({ key, frames: an.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep }); };
  A(pre + '_idle', pre + '_idle', 5); A(pre + '_run', pre + '_run', 14);
  A(pre + '_up', pre + '_jump', 1, 0, [0]); A(pre + '_down', pre + '_jump', 1, 0, [1]);
  A(pre + '_attack', pre + '_attack', 18, 0); A(pre + '_hurt', pre + '_hurt', 1, 0);
  A(pre + '_super', pre + '_super', 5, 0);
  A(pre + '_slide', pre + '_slide', 10, 0); A(pre + '_crawl', pre + '_crawl', 7);
}
type SheetMeta = { fw: number; fh: number; frames?: number; pk?: string; py?: number };
// a sheet from assets/manifest.json; cb runs once its texture exists. The site build (deploy/build-site.mjs) packs the 8 sheets
// of a skin into one file (pk, the sheet at row py): that file loads once and each sheet is cut out of it under its old key.
export function loadSheet(scene: Phaser.Scene, k: string, m: SheetMeta, cb?: () => void) {
  const cfg = { frameWidth: m.fw, frameHeight: m.fh, endFrame: m.frames ? m.frames - 1 : -1 }, ld = scene.load;
  if (!m.pk) { ld.spritesheet(k, assetUrl(`assets/${k}.png`), cfg); if (cb) ld.once('filecomplete-spritesheet-' + k, cb); return; }
  const pk = m.pk, cut = () => {
    const t = scene.textures.get(pk);
    if (!t.has(k)) t.add(k, 0, 0, m.py || 0, m.fw * (m.frames || 1), m.fh);
    if (!scene.textures.exists(k)) scene.textures.addSpriteSheetFromAtlas(k, { atlas: pk, frame: k, ...cfg });
    if (cb) cb();
  };
  if (scene.textures.exists(pk)) { cut(); return; }
  ld.once('filecomplete-image-' + pk, cut);
  ld.image(pk, assetUrl(`assets/${pk}.png`));   // the loader skips a key that is already queued
}
// a still of a skin (idle frame 0 at half size) from the skin_prev sheet the site build makes (deploy/build-site.mjs), so the
// wardrobe and the map badges do not load whole skins; false where there is no such sheet (the source tree)
export function skinStill(scene: Phaser.Scene, pre: string, cb: (key: string, frame: number) => void) {
  const m = (scene.cache.json.get('man') || {}).skin_prev; if (!m || m.idx[pre] == null) return false;
  const go = () => cb('skin_prev', m.idx[pre]);
  // the texture event, not the loader's: a scene restart (the map pages) drops the loader's listeners
  if (scene.textures.exists('skin_prev')) go(); else { scene.textures.once('addtexture-skin_prev', go); loadSheet(scene, 'skin_prev', m); if (!scene.load.isLoading()) scene.load.start(); }
  return true;
}
export const skinReady = (scene: Phaser.Scene, pre: string) => HERO_ANIMS.every(a => scene.textures.exists(pre + '_' + a));
// lazily stream a skin's sheets after start (first load stays small); cb runs once the textures + anims exist
const SKIN_WAIT: { [pre: string]: ((pre: string) => void)[] & { loading?: boolean } } = {};
export function ensureSkin(scene: Phaser.Scene, pre: string, cb?: (pre: string) => void) {
  if (skinReady(scene, pre)) { makeHeroAnims(scene, pre); cb && cb(pre); return true; }
  (SKIN_WAIT[pre] = SKIN_WAIT[pre] || []).push(cb || (() => {}));
  if (SKIN_WAIT[pre].loading) return false;
  SKIN_WAIT[pre].loading = true;
  const man = scene.cache.json.get('man') || {}, ld = scene.load;
  const done = () => { if (!skinReady(scene, pre)) return; ld.off('filecomplete', onFile); makeHeroAnims(scene, pre); const cbs = SKIN_WAIT[pre] || []; delete SKIN_WAIT[pre]; cbs.forEach((f: (pre: string) => void) => { try { f(pre); } catch (e) {} }); };
  const onFile = () => done();
  ld.on('filecomplete', onFile);
  ld.once('complete', () => { if (SKIN_WAIT[pre]) { SKIN_WAIT[pre].loading = false; done(); } });
  for (const a of HERO_ANIMS) { const k = pre + '_' + a, m = man[k]; if (m && !scene.textures.exists(k)) loadSheet(scene, k, m, done); }
  if (!ld.isLoading()) ld.start();
  return false;
}
// a hero sprite that shows the base skin immediately and swaps to the wanted skin as soon as it is loaded
export function heroSprite(scene: Phaser.Scene, x: number, y: number, hero: string, pre: string, scale: number, anim = '_idle') {
  const s: Phaser.GameObjects.Sprite & { heroPre?: string } = scene.add.sprite(x, y, hero + '_idle').setOrigin(0.5, 335 / 350).setScale(scale).play(hero + anim);
  s.heroPre = hero;
  if (pre !== hero) ensureSkin(scene, pre, () => { if (s.active) { s.heroPre = pre; s.setTexture(pre + '_idle'); s.play(pre + anim); } });
  return s;
}
export function makeHangerTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('hanger')) return;
  // round badge with a soft hanger (approved variant 3), drawn at 2x for crisp phones
  const S = 112, c = S / 2, g = scene.make.graphics({ x: 0, y: 0, add: false } as Phaser.Types.GameObjects.Graphics.Options), INK = 0x1c1420;
  g.fillStyle(INK, 1); g.fillCircle(c, c, 54);
  g.fillStyle(0xffefaa, 1); g.fillCircle(c, c, 47);
  g.fillStyle(0xffd65a, 1); g.fillCircle(c, c + 2, 42);
  const bez = (p0: number[], p1: number[], p2: number[], n = 16) => { const o: Phaser.Math.Vector2[] = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push(new Phaser.Math.Vector2((1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])); } return o; };
  const top = [c, c - 14];
  const L = bez(top, [c - 18, c - 6], [c - 38, c + 12]), R = bez(top, [c + 18, c - 6], [c + 38, c + 12]), B = bez([c - 40, c + 15], [c, c + 22], [c + 40, c + 15]);
  // hook: stem up into a curl that goes over the top to the right and down, opening facing left
  const hookPts = [new Phaser.Math.Vector2(c, c - 14)]; for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 - i * Math.PI * 1.55 / 20; hookPts.push(new Phaser.Math.Vector2(c + 9 * Math.cos(a), c - 31 + 9 * Math.sin(a))); }
  const stroke = (pts: Phaser.Math.Vector2[], w: number, col: number) => { g.lineStyle(w, col, 1); g.strokePoints(pts, false); g.fillStyle(col, 1); g.fillCircle(pts[0].x, pts[0].y, w / 2); g.fillCircle(pts[pts.length - 1].x, pts[pts.length - 1].y, w / 2); for (const p of pts) g.fillCircle(p.x, p.y, w / 2 - 0.5); };
  stroke(hookPts, 9, INK); stroke(hookPts, 4.5, 0xff8cd2);
  for (const [w, col] of [[13, INK], [7, 0xffffff]]) { stroke(L, w, col); stroke(R, w, col); stroke(B, w, col); }
  g.fillStyle(INK, 1); g.fillCircle(c, c - 14, 6); g.fillStyle(0xff8cd2, 1); g.fillCircle(c, c - 14, 4);
  g.generateTexture('hanger', S, S); g.destroy();
}
export function makeLockTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('lock')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false } as Phaser.Types.GameObjects.Graphics.Options);
  g.fillStyle(0x1c1420, 1); g.fillRect(10, 2, 28, 26); g.fillStyle(0xc9c9d6, 1); g.fillRect(15, 7, 18, 18); g.fillStyle(0x1c1420, 1); g.fillRect(19, 11, 10, 16);
  g.fillStyle(0x1c1420, 1); g.fillRect(4, 22, 40, 30); g.fillStyle(0xffd23f, 1); g.fillRect(8, 26, 32, 22); g.fillStyle(0x1c1420, 1); g.fillRect(21, 31, 6, 11);
  g.generateTexture('lock', 48, 54); g.destroy();
}
// cb(sure): sure = false when the Telegram cloud copy did not answer in time (it may still bring progress)
export function loadProg(cb: (sure: boolean) => void) {
  try { mergeProg(JSON.parse(store.get('progress') || 'null')); } catch (e) {}
  let done = false; const fin = (sure = true) => { if (!done) { done = true; cb(sure); } };
  setTimeout(() => fin(false), 1500);
  try {
    if (tg && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9')) {
      tg.CloudStorage.getItem('progress', (err: unknown, val: string) => { try { if (!err && val) mergeProg(JSON.parse(val)); } catch (e) {} API.hello(!err); fin(); });
    } else { API.hello(true); fin(); }
  } catch (e) { API.hello(false); fin(); }
}
// ---------------- leaderboard server (see server/README.md) ----------------
// Empty = no server yet: the leaderboard stays hidden and the map shows «Таблиця рекордів скоро».
const API_SERVER = 'https://176-103-48-121.sslip.io';   // ← адреса сервера рекордів, напр. 'https://api.твій-домен.com'
export const API_URL = CG ? '' : (window.CSG_API_URL || API_SERVER).replace(/\/$/, '');
export const ME = (() => { try { return (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || null; } catch (e) { return null; } })();
// the real player's first name from Telegram, shown over the heroes in the menu («Гравець» in a plain browser)
export const API = {
  on: () => !!API_URL,
  async call<P extends keyof ApiRes>(path: P | `${P}?${string}`, opts: RequestInit = {}): Promise<ApiRes[P]> {
    const r = await fetch(API_URL + path, { ...opts, headers: { 'Content-Type': 'application/json', 'X-Init-Data': (tg && tg.initData) || '', ...(opts.headers || {}) } });
    if (!r.ok) throw new Error('api ' + r.status);
    return r.json();
  },
  // the server keeps the diamond wallet (server/wallet.go): the first hello brings the device balance, later answers replace it
  // withWallet=false: the progress did not load, so its balance must not open the server wallet
  hello(withWallet = true) { if (this.on()) this.call('/api/hello', { method: 'POST', body: withWallet ? JSON.stringify({ wallet: PROG.wallet, gems: Object.keys(PROG.gemSkins) }) : '{}' }).then(r => setWallet(r.wallet)).catch(() => {}); },
  submit(level: number | string, timeMS: number, diamonds: number, stars: number) {
    if (!this.on()) return Promise.resolve(null);
    return this.call('/api/score', { method: 'POST', body: JSON.stringify({ level, time_ms: Math.round(timeMS), diamonds, stars }) }).then(r => { setWallet(r && r.wallet); return r; }).catch(() => null);
  },
  board(level: number | string, scope: string) { return this.call<'/api/leaderboard'>(`/api/leaderboard?level=${level}&scope=${scope}`); },
  abs(u: string | undefined) { return !u ? '' : /^https?:/.test(u) ? u : API_URL + u; },
};
function setWallet(w: unknown) { if (typeof w === 'number' && w !== PROG.wallet) { PROG.wallet = w; saveProg(); } }
// ---------------- skin shop for Telegram Stars (server/shop.go: catalog, prices, purchases) ----------------
// The server is the source of truth: `owned` is replaced on every sync (refunds revoke), the local copy is only a cache.
export const SHOP = {
  items: {} as { [id: string]: ShopItem },
  owned: new Set((() => { try { return JSON.parse(store.get('bought') || '[]'); } catch (e) { return []; } })()),
  on() { try { return API.on() && !!ME && !!tg!.openInvoice && tg!.isVersionAtLeast!('6.1'); } catch (e) { return false; } },
  price(id: string) { const it = this.items[id]; return (it && it.price) || 0; },
  canBuy(id: string) { return this.on() && this.price(id) > 0 && !this.owned.has(id); },
  gemPrice(sk: { pre: string; gems?: number }) { const it = this.items[sk.pre]; return it ? (it.gems || 0) : (sk.gems || 0); },
  // diamond unlocks: the server takes the diamonds from its wallet and records the unlock (survives reinstall, syncs devices)
  gemUnlock(id: string) { return this.unlock('/api/shop/gems', id); },
  // boss gifts: recorded on the server so a reinstall or another device keeps them
  gift(id: string) { return this.unlock('/api/shop/gift', id); },
  unlock(path: '/api/shop/gems' | '/api/shop/gift', id: string) {
    if (!API.on() || !ME) return Promise.resolve(false);
    return API.call(path, { method: 'POST', body: JSON.stringify({ item: id }) })
      .then(r => { if (r && r.owned) { this.owned = new Set(r.owned); store.set('bought', JSON.stringify([...this.owned])); } return true; })
      .catch(e => { if (e.message === 'api 402') { delete PROG.gemSkins[id]; saveProg(); API.hello(false); } return false; });   // the server wallet had too few: undo the local unlock
  },
  async sync() {
    if (!API.on() || !ME) return false;
    try {
      const r = await API.call('/api/shop/owned'), before = [...this.owned].sort().join();
      this.items = {}; for (const it of r.items || []) this.items[it.id] = it;
      this.owned = new Set(r.owned || []); store.set('bought', JSON.stringify([...this.owned]));
      for (const id in PROG.gemSkins) if (!this.owned.has(id) && this.items[id] && this.items[id].gems) this.gemUnlock(id);   // retry unlocks made offline
      for (const id in PROG.giftSkins) if (!this.owned.has(id) && this.items[id] && this.items[id].world) this.gift(id);
      return before !== [...this.owned].sort().join();
    } catch (e) { return false; }
  },
  // done(result): 'paid' | 'slow' (paid, server not confirmed yet) | 'cancelled' | 'failed' | 'error'
  buy(id: string, done: (result: string) => void) {
    const confirm = () => { let n = 0; const poll = () => this.sync().then(() => { if (this.owned.has(id)) done('paid'); else if (++n < 15) setTimeout(poll, 1000); else done('slow'); }); poll(); };
    API.call('/api/shop/invoice', { method: 'POST', body: JSON.stringify({ item: id }) }).then(r => {
      tg!.openInvoice!(r.link, (st: string) => st === 'paid' || st === 'pending' ? confirm() : done(st === 'cancelled' ? 'cancelled' : 'failed'));
    }).catch(e => /409/.test(e.message) ? confirm() : done('error'));
  },
};
SHOP.sync().then(changed => {   // refresh the menu if purchases or prices arrived after it was drawn
  // before scenes/main.ts runs, game is not set yet
  const m = (typeof game !== 'undefined' && game instanceof Phaser.Game && game.scene.getScene('menu')) as false | (Phaser.Scene & { wardrobe?: unknown; buying?: boolean; openWardrobe(hero: string): void; wardrobeHero: string; idx: number });
  if (!m || !m.scene.isActive()) return;
  if (m.wardrobe) { if (!m.buying) m.openWardrobe(m.wardrobeHero); } else if (changed) m.scene.restart({ idx: m.idx });
});
// ---------------- own analytics (server/events.go, page /stats) ----------------
// an analytics event for server/events.go; push adds sid and sms
type StatEvent = { type: string; sid?: string; sms?: number; [k: string]: unknown };
export const STATS = {
  sid: (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 24), aid: 0, cur: null as LvScene | null, q: [] as StatEvent[],
  active: 0, mark: Date.now(), visible: true,
  sms() { return Math.round(this.active + (this.visible ? Date.now() - this.mark : 0)); },
  push(e: StatEvent, beacon?: boolean) { if (!API.on()) return; e.sid = this.sid; e.sms = this.sms(); this.q.push(e); this.flush(beacon); },
  flush(beacon?: boolean) {
    if (!this.q.length) return;
    const body = JSON.stringify({ init: (tg && tg.initData) || '', events: this.q.splice(0, 30) }), url = API_URL + '/api/event';
    try { if (beacon && navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {}); } catch (e) {}
  },
  snapOf(sc: LvScene) { const prog = sc.endX > 0 ? Math.round(Math.min(1, (sc.maxX || 0) / sc.endX) * 100) : 0; return { ms: Math.round(sc.elapsed || 0), progress: Math.max(0, Math.min(100, prog)), deaths: sc.deaths || 0 }; },
  levelStart(sc: LvScene) { this.cur = sc; sc.statAid = ++this.aid; this.push({ type: 'level_start', aid: sc.statAid, level: sc.levelId, hero: sc.heroId, ...(sc.coop ? { mode: 'coop' } : {}) }); },
  levelEnd(sc: LvScene, result: string) {
    if (this.cur !== sc || !sc.statAid) return; this.cur = null;
    this.push({ type: 'level_end', aid: sc.statAid, level: sc.levelId, hero: sc.heroId, result, ...(sc.coop ? { mode: 'coop' } : {}), ...this.snapOf(sc) }); sc.statAid = 0;
  },
  snap(beacon: boolean) { const sc = this.cur, e = { type: 'snap' }; if (sc && sc.statAid) Object.assign(e, { aid: sc.statAid, level: sc.levelId }, this.snapOf(sc)); this.push(e, beacon); },
};
STATS.push({ type: 'session_start', plat: String((tg && tg.platform) || '').toLowerCase().replace(/[^a-z_]/g, '').slice(0, 16), lang: (window.LANG && LANG.code) || '' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (STATS.visible) { STATS.active += Date.now() - STATS.mark; STATS.visible = false; } STATS.snap(true); }
  else if (!STATS.visible) { STATS.visible = true; STATS.mark = Date.now(); }
});
window.addEventListener('pagehide', () => STATS.snap(true));
setInterval(() => { if (STATS.visible && STATS.cur) STATS.snap(false); }, 60000); // heartbeat while a level is being played

// ---------------- sound: synthesized chiptune sfx + optional music ----------------
export const SFX = {
  ctx: null as AudioContext | null, on: store.get('sound') !== '0', music: null as Phaser.Sound.BaseSound | null,
  hold: false,   // the platform asked for silence (CrazyGames mute setting): unlock() must not wake the sound
  unlock() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended' && !this.hold) this.ctx.resume(); } catch (e) {} },
  setHold(on: boolean) { this.hold = on; try { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); } catch (e) {} if (game) game.sound.mute = on; },
  tone(f0: number, f1: number, dur: number, type: OscillatorType = 'square', vol = 0.12, delay = 0) {
    if (!this.on || this.hold || !this.ctx) return; const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur: number, vol = 0.2, f = 1200, delay = 0) {
    if (!this.on || this.hold || !this.ctx) return; const c = this.ctx, t = c.currentTime + delay, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; fl.type = 'lowpass'; fl.frequency.value = f; g.gain.value = vol;
    s.connect(fl).connect(g).connect(c.destination); s.start(t);
  },
  play(k: string) {
    switch (k) {
      case 'jump': this.tone(300, 720, 0.16, 'square', 0.08); break;
      case 'swing': this.noise(0.09, 0.12, 3000); break;
      case 'hit': this.noise(0.12, 0.3, 900); this.tone(220, 90, 0.12, 'square', 0.08); break;
      case 'kill': this.tone(400, 60, 0.3, 'sawtooth', 0.08); break;
      case 'gem': this.tone(1320, 1320, 0.07, 'square', 0.07); this.tone(1980, 1980, 0.12, 'square', 0.07, 0.07); break;
      case 'hurt': this.tone(500, 120, 0.3, 'sawtooth', 0.1); break;
      case 'fall': this.tone(700, 80, 0.5, 'triangle', 0.14); break;
      case 'check': [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.12, 'square', 0.07, i * 0.09)); break;
      case 'ready': this.tone(880, 1760, 0.2, 'triangle', 0.1); break;
      case 'sava': this.noise(0.6, 0.5, 300); this.tone(120, 40, 0.5, 'sine', 0.35); break;
      case 'ilya': this.noise(0.5, 0.45, 5000); this.tone(1800, 200, 0.35, 'sawtooth', 0.06); break;
      case 'punch': this.noise(0.08, 0.28, 700); this.tone(180, 70, 0.09, 'square', 0.07); break;
      case 'marik': this.noise(0.1, 0.5, 500); this.tone(140, 50, 0.16, 'sine', 0.3); this.noise(0.45, 0.22, 2600, 0.08); [0.22, 0.42, 0.6].forEach((d, i) => this.tone(330 - i * 40, 160, 0.08, 'square', 0.06, d)); break;
      case 'sasha': [0, 0.11, 0.22].forEach(d => { this.noise(0.12, 0.35, 4200, d); this.tone(1500, 2600, 0.1, 'sawtooth', 0.05, d); }); this.tone(1760, 2640, 0.3, 'triangle', 0.08, 0.32); break;
      case 'kick': this.noise(0.12, 0.16, 2400); this.noise(0.07, 0.26, 600, 0.06); this.tone(160, 70, 0.08, 'sine', 0.12, 0.06); break;
      case 'bag': this.noise(0.14, 0.14, 1800); this.noise(0.1, 0.3, 450, 0.08); this.tone(240, 110, 0.1, 'triangle', 0.08, 0.08); break;
      case 'sonya': [0, 0.18, 0.36, 0.54].forEach((d, i) => { this.tone(150, 45, 0.16, 'sine', 0.32, d); if (i % 2) this.noise(0.1, 0.22, 5200, d); }); [392, 494, 587, 784].forEach((f, i) => this.tone(f, f, 0.12, 'square', 0.05, 0.09 + i * 0.18)); break;
      case 'matvii': this.tone(160, 1800, 0.45, 'sawtooth', 0.07); this.tone(320, 2400, 0.4, 'square', 0.04, 0.05); [0, 0.1, 0.2, 0.3].forEach(d => this.noise(0.06, 0.18, 6000, d)); [880, 1175, 1568].forEach((f, i) => this.tone(f, f * 1.5, 0.12, 'triangle', 0.08, 0.42 + i * 0.07)); break;
      case 'kira': [0, 0.14, 0.28].forEach((d, i) => { this.noise(0.12, 0.2, 3200, d); this.tone(500 + i * 160, 900 + i * 200, 0.12, 'sine', 0.1, d); }); [659, 880, 1047, 1319].forEach((f, i) => this.tone(f, f * 1.02, 0.22, 'triangle', 0.08, 0.45 + i * 0.06)); break;
      case 'ira': [784, 988, 1175, 1319, 1568, 1976].forEach((f, i) => this.tone(f, f * 1.02, 0.25, 'triangle', 0.07, i * 0.05)); this.tone(330, 660, 0.35, 'sine', 0.12); break;
      case 'alisa': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f * 1.01, 0.22, 'triangle', 0.1, i * 0.07)); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, 0.18, 'square', 0.08, i * 0.13)); break;
      case 'click': this.tone(660, 660, 0.05, 'square', 0.06); break;
    }
  },
  // music is streamed lazily after the game has started, so it never slows down the first load
  failed: {} as { [k: string]: boolean }, loading: {} as { [k: string]: Phaser.Scene | null }, wanted: null as string | null, cur: null as string | null, last: null as string | null,
  playMusic(scene: Phaser.Scene, key: string) {
    this.wanted = key; if (!this.on) return;
    if (this.cur === key && this.music && this.music.isPlaying) return;
    const start = () => {
      if (this.wanted !== key || !this.on) return;
      try { if (this.music) { this.music.stop(); this.music.destroy(); } } catch (e) {}
      // a decoded track takes ~50 MB of memory: drop the old one, it loads again if a level needs it
      if (this.last && this.last !== key) try { scene.cache.audio.remove(this.last); } catch (e) {}
      this.last = key;
      try { this.music = scene.sound.add(key, { loop: true, volume: 0.32 }); this.music!.play(); this.cur = key; } catch (e) {}
    };
    if (scene.cache.audio.exists(key)) return start();
    if (this.failed[key]) return;
    const owner = this.loading[key]; if (owner && owner !== scene && owner.sys && owner.sys.isActive()) return;
    if (owner === scene) return;
    this.loading[key] = scene;
    const ld = scene.load, file = key.replace('music_', '');
    ld.audio(key, assetUrls(`music/${file}.mp3`));
    ld.once('filecomplete-audio-' + key, () => { this.loading[key] = null; start(); });
    ld.once('loaderror', (f: Phaser.Loader.File) => { if (f && f.key === key) { this.failed[key] = true; this.loading[key] = null; } });
    if (!ld.isLoading()) ld.start();
  },
  stopMusic() { try { if (this.music) { this.music.stop(); this.music.destroy(); } } catch (e) {} this.music = null; this.cur = null; },
  toggle() { this.on = !this.on; store.set('sound', this.on ? '1' : '0'); if (!this.on) this.stopMusic(); },
};
['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, () => SFX.unlock(), { passive: true }));

// ---------------- CrazyGames SDK: loading, gameplay start / stop, the platform mute ----------------
// calls made before the SDK answers are kept and sent once it does; outside CrazyGames (and on a failed init) nothing is sent
let cgSdk: CgSdk | null = null, cgLoading = false, cgPlaying = false;
export const CGSDK = {
  loading(on: boolean) { cgLoading = on; try { if (cgSdk) on ? cgSdk.game.loadingStart() : cgSdk.game.loadingStop(); } catch (e) {} },
  gameplay(on: boolean) { if (on === cgPlaying) return; cgPlaying = on; try { if (cgSdk) on ? cgSdk.game.gameplayStart() : cgSdk.game.gameplayStop(); } catch (e) {} },
};
if (CG && window.CG_SDK) window.CG_SDK.then(sdk => {
  if (!sdk || (sdk.environment !== 'crazygames' && sdk.environment !== 'local')) return;
  cgSdk = sdk;
  if (cgLoading) CGSDK.loading(true); if (cgPlaying) { cgPlaying = false; CGSDK.gameplay(true); }
  try { SFX.setHold(!!sdk.game.settings.muteAudio); sdk.game.addSettingsChangeListener(st => SFX.setHold(!!st.muteAudio)); } catch (e) {}
});

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module './game' {
  interface Game {
    statAid: number;
  }
}
