// Кубічні історії: гра. Phaser 3, assets baked from the clip rigs (2d-video/tools/bake).
'use strict';
const tg = window.Telegram && window.Telegram.WebApp;
try { tg.ready(); tg.expand(); if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); if (tg.isVersionAtLeast && tg.isVersionAtLeast('8.0') && tg.requestFullscreen && (tg.platform === 'ios' || tg.platform === 'android' || /Android|iPhone|iPad/i.test(navigator.userAgent))) tg.requestFullscreen(); } catch (e) {}

const VER = (document.currentScript && document.currentScript.src.split('v=')[1]) || Date.now();
const H = 540, TILE = 48, ROWS = 12, WORLD_H = ROWS * TILE;
const FONT = 'Rubik, "Arial Black", Arial, sans-serif';
const CS = 0.56;                       // character scale (baked texture -> world)
const GRAV = 1500, JUMP = 820, RUN = 270;
const LOW_H = 105, SLIDE_MS = 450, SLIDE_V = 520, SLIDE_V2 = 260, CRAWL_V = 110;
const SUPER_MAX = 6, HEARTS = 5;
const HEROES = [
  { id: 'marik', name: tr('Марік'), col: '#ff9a3a', superName: tr('Гол!') },
  { id: 'sava', name: tr('Сава'), col: '#7fd0ff', superName: tr('Удар по землі') },
  { id: 'ilya', name: tr('Ілюша'), col: '#9fd8ff', superName: tr('Блискавки') },
  { id: 'alisa', name: tr('Аліса'), col: '#ff7fd0', superName: tr('Звукова хвиля') },
  { id: 'matvii', name: tr('Матвій'), col: '#ff8a2a', superName: tr('Турбо-ривок'), tall: 38 },
  { id: 'sasha', name: tr('Саша'), col: '#ff6a5a', superName: tr('Знак Зоро'), tall: 44 },
  { id: 'sonya', name: tr('Соня'), col: '#3fe0cf', superName: tr('Денс-батл'), tall: 36 },
  { id: 'ira', name: tr('Іра'), col: '#ff7f9e', superName: tr('Тисяча сердець'), tall: 46 },
  { id: 'kira', name: tr('Кіра'), col: '#ff6ac0', superName: tr('Сальто'), tall: 36 },
];
// texture-space bodies: [x, y, w, h] inside one frame
const MOBS = {
  zombie: { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 2, speed: 55 },
  skeleton: { tex: 'skeleton_walk', body: [70, 170, 75, 175], hp: 2, speed: 75 },
  spider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 1, speed: 110 },
  // the big mutant is a tank: hits don't push him back; near the hero he stops for a moment, gets angry (red, flailing arms) and charges 30% faster
  mutant: { tex: 'mutant_walk', body: [140, 140, 105, 308], hp: 5, speed: 45, upd(sc, m, dt) {
    const p = sc.player, dx = p.x - m.x, near = Math.abs(dx) < 270 && Math.abs(p.y - m.y) < 160, far = Math.abs(dx) > 480;
    const row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], ground = c => row && isSolid(row[Math.floor(c / TILE)]);
    if (m.rage > 0) { m.rage -= dt; m.setVelocityX(0); m.x += Math.sin(sc.time.now / 25) * 1.5; if (m.rage <= 0) { m.angry = true; m.play('mutant_angry'); } return; }
    if (!m.angry && near && !m.calmT) { m.rage = 500; m.anims.pause(); if (m.preFX) { if (!m.rageFx) m.rageFx = m.preFX.addGlow(0xff3a2a, 6, 0, false, 0.1, 12); } else m.setTint(0xff8a7a); SFX.play('ready'); m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0);
      const mk = txt(sc, m.x + 30, m.body.y - 20, '💢', 30, '#ff4a3a', 0).setDepth(14); sc.tweens.add({ targets: mk, y: mk.y - 30, alpha: 0, delay: 500, duration: 500, onComplete: () => mk.destroy() }); return; }
    if (m.angry && far) { m.angry = false; m.clearTint(); if (m.rageFx) { m.preFX.remove(m.rageFx); m.rageFx = null; } m.play('mutant_walk'); m.calmT = 1500; }
    if (m.calmT) { m.calmT = Math.max(0, m.calmT - dt); }
    if (m.angry) { m.dir = Math.sign(dx) || m.dir; if (!m.preFX && !m.isTinted) m.setTint(0xff8a7a); if (Math.abs(dx) < 135 && Math.abs(p.y - m.y) < 120 && p.inv <= 0 && !sc.graced(m)) sc.hurt(Math.sign(dx) || 1); }   // the flailing arms reach further than the body
    const ahead = m.x + m.dir * 50;
    if (!ground(ahead) || m.body.blocked.left || m.body.blocked.right) { if (m.angry) { m.setVelocityX(0); m.setFlipX(m.dir < 0); return; } m.dir *= -1; }
    m.setVelocityX(m.dir * m.speed * (m.angry ? 1.3 : 1)); m.setFlipX(m.dir < 0);
  } },
  zriser: { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 2, speed: 55, rise: 'zriser_rise', riseAnim: 'zriser_rise' },
  jspider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 1, speed: 70 },
  archer: { tex: 'archer_shoot', body: [118, 170, 70, 175], hp: 2, speed: 0 },
  crab: { tex: 'i2_crab_walk', body: [45, 45, 120, 75], hp: 1, speed: 170 },
  drowned: { tex: 'i2_drowned_walk', body: [120, 140, 75, 205], hp: 2, speed: 55, rise: 'i2_drowned_rise', riseAnim: 'drowned_rise' },
  gull: { tex: 'i2_gull_fly', body: [80, 90, 90, 55], hp: 1, speed: 0 },
  bat: { tex: 'c3_bat', body: [75, 55, 95, 60], hp: 1, speed: 0 },
  slime: { tex: 'c3_slime', body: [45, 50, 125, 110], hp: 2, speed: 60 },
  slimeS: { tex: 'c3_slime', body: [45, 50, 125, 110], hp: 1, speed: 80 },
  golem: { tex: 'c3_golem', body: [60, 45, 100, 165], hp: 4, speed: 35 },
  hspider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 1, speed: 100 },
  pirate: { tex: 'i2_pirate_walk', body: [118, 165, 70, 175], hp: 2, speed: 65 },
  pigw: { tex: 'n4_pigw_walk', body: [135, 215, 70, 180], hp: 2, speed: 62 },
  brute: { tex: 'n4_brute_walk', body: [165, 270, 80, 215], hp: 5, speed: 34 },
  ifrit: { tex: 'n4_ifrit', body: [110, 130, 80, 140], hp: 2, speed: 0 },
  guard: { tex: 'k5_guard_walk', body: [185, 175, 70, 205], hp: 3, speed: 40 },
  sknight: { tex: 'k5_sknight_walk', body: [125, 180, 70, 185], hp: 3, speed: 60 },
  ghost: { tex: 'k5_ghost', body: [170, 150, 100, 170], hp: 2, speed: 0 },
  larmor: { tex: 'k5_armor_walk', body: [180, 175, 75, 205], hp: 3, speed: 55 },
};
const store = {
  get(k) { try { return localStorage.getItem('csg_' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('csg_' + k, v); } catch (e) {} try { tg && tg.CloudStorage && tg.CloudStorage.setItem(k, String(v)); } catch (e) {} },
};

// ---------------- progress: unlocked levels, stars, diamond wallet ----------------
const LEVELS = [
  { id: 1, name: tr('Зомбі-село'), ready: true }, { id: 2, name: tr('Острів'), ready: true }, { id: 3, name: tr('Печера'), ready: true }, { id: 4, name: tr('Незер'), ready: true }, { id: 5, name: tr('Замок'), ready: true },
];
// worlds = pages of the map (5 levels each); levels2.js adds worlds 2-4
const WORLDS = [{ name: tr('Пригода') }];
const fitW = (t, maxW) => { if (t.width > maxW) t.setScale(maxW / t.width); return t; };
const PROG = { unlocked: 1, stars: {}, wallet: 0, times: {}, medals: {}, secretSkins: false, skins: {}, skinsT: 0, gemsSpent: 0, gemSkins: {} };
// medal tiers: 3 = gold, 2 = silver, 1 = bronze (seconds, per-level override via LEVELS[].medalTimes)
const MEDAL_TIMES = [120, 180, 240];
const MEDALS = { 3: { key: 'medal_gold', name: tr('Золотий годинник!') }, 2: { key: 'medal_silver', name: tr('Срібний годинник!') }, 1: { key: 'medal_bronze', name: tr('Бронзовий годинник!') } };
const medalTier = (ms, mt = MEDAL_TIMES) => ms <= mt[0] * 1000 ? 3 : ms <= mt[1] * 1000 ? 2 : ms <= mt[2] * 1000 ? 1 : 0;
function mergeProg(o) {
  if (!o || typeof o !== 'object') return;
  PROG.unlocked = Math.max(PROG.unlocked, +o.unlocked || 1);
  // wallet = balance; merge by «earned» (balance + spent) so an older copy with more diamonds cannot undo a purchase
  const inSpent = Math.max(0, +o.gemsSpent || 0), spent = Math.max(PROG.gemsSpent || 0, inSpent);
  PROG.wallet = Math.max(0, Math.max(PROG.wallet + (PROG.gemsSpent || 0), (+o.wallet || 0) + inSpent) - spent); PROG.gemsSpent = spent;
  if (o.gemSkins && typeof o.gemSkins === 'object') for (const k in o.gemSkins) if (o.gemSkins[k]) PROG.gemSkins[k] = 1;
  PROG.secretSkins = PROG.secretSkins || !!o.secretSkins;
  PROG.arenaWins = Math.max(PROG.arenaWins || 0, +o.arenaWins || 0);
  if (o.skins && typeof o.skins === 'object' && (+o.skinsT || 0) >= (PROG.skinsT || 0)) { PROG.skins = { ...o.skins }; PROG.skinsT = +o.skinsT || 0; }
  for (const k in (o.stars || {})) PROG.stars[k] = Math.max(PROG.stars[k] || 0, +o.stars[k] || 0);
  for (const k in (o.times || {})) { const v = +o.times[k] || 0; if (v > 0 && (!PROG.times[k] || v < PROG.times[k])) PROG.times[k] = v; }
  for (const k in (o.medals || {})) {
    let v = o.medals[k];
    // old saves stored a boolean/1 medal: keep it as gold only if the best time really is under 2:00, else recompute from time
    if (v === true || v === 1) { const t = +((o.times || {})[k] || PROG.times[k] || 0); v = t ? medalTier(t) : 0; }
    PROG.medals[k] = Math.max(PROG.medals[k] || 0, +v || 0);
  }
  for (const k in PROG.times) PROG.medals[k] = Math.max(PROG.medals[k] || 0, medalTier(PROG.times[k]));
}
const fmtTime = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const MEDAL_COLS = { medal_gold: [0xd8960e, 0xffd23f, 0xfff3c0], medal_silver: [0x8a909c, 0xd6dce6, 0xf6f8fc], medal_bronze: [0x8a4a1e, 0xc9783a, 0xf5d2b0] };
function makeMedalTexture(scene) { for (const k in MEDAL_COLS) makeMedal(scene, k, MEDAL_COLS[k]); }
function makeMedal(scene, key, [dark, mid, face]) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false }), S = 96, c = S / 2;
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
function ribbonTex(scene) {
  if (scene.textures.exists('paint_rib0')) return;
  const W = 150, Hh = 56, INK = 0x1c1420, cols = [[0xff4fa8, 0xffb0dc], [0x26d6e0, 0xb8f6ff], [0xffd23f, 0xfff2a8], [0x9a5cff, 0xd8c0ff], [0xff8a2a, 0xffd0a0], null];
  const rain = [0xff4f6a, 0xff9a2a, 0xffd23f, 0x4fd66a, 0x26b6ff, 0x9a5cff];
  const N = 40, mid = t => ({ x: 10 + t * (W - 20), y: Hh / 2 + Math.sin(t * Math.PI * 2.5) * 13 });
  const band = (g, t0, t1, half, col) => {   // a filled piece of the band between t0 and t1
    const top = [], bot = [];
    for (let k = 0; k <= 8; k++) { const t = t0 + (t1 - t0) * k / 8, a = mid(t), b = mid(Math.min(1, t + 0.01)), c0 = mid(Math.max(0, t - 0.01));
      const dx = b.x - c0.x, dy = b.y - c0.y, l = Math.hypot(dx, dy) || 1, w = half * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
      top.push({ x: a.x - dy / l * w, y: a.y + dx / l * w }); bot.unshift({ x: a.x + dy / l * w, y: a.y - dx / l * w }); }
    g.fillStyle(col, 1); g.fillPoints(top.concat(bot), true);
  };
  cols.forEach((cc, i) => {
    const g = scene.make.graphics({ add: false });
    for (let k = 0; k < N; k++) band(g, k / N, (k + 1.3) / N, 12, INK);
    for (let k = 0; k < N; k++) band(g, k / N, (k + 1.3) / N, 8.5, cc ? cc[0] : rain[Math.floor(k / N * rain.length)]);
    for (let k = 0; k < N; k++) band(g, k / N, (k + 1.3) / N, 2.6, cc ? cc[1] : 0xffffff);
    g.generateTexture('paint_rib' + i, W, Hh); g.destroy();
  });
}
// one painted ribbon flying from (x0,y0) to (tx,ty), spinning and fluttering, then fading
function flyRibbon(scene, x0, y0, tx, ty, delay, dur, depth) {
  const r = scene.add.image(x0, y0, 'paint_rib' + Phaser.Math.Between(0, 5)).setScale(0.25).setDepth(depth || 21).setAngle(Phaser.Math.Between(0, 360));
  const sc = Phaser.Math.FloatBetween(0.7, 1.15), spin = Phaser.Math.RND.pick([-1, 1]) * Phaser.Math.Between(200, 420);
  scene.tweens.add({ targets: r, x: tx, y: ty, scaleX: sc, angle: r.angle + spin, delay, duration: dur, ease: 'Cubic.out' });
  scene.tweens.add({ targets: r, scaleY: { from: 0.25, to: sc }, delay, duration: dur * 0.5, ease: 'Sine.out', onComplete: () => r.active && scene.tweens.add({ targets: r, scaleY: -sc * 0.6, yoyo: true, repeat: 2, duration: 140 }) });
  scene.tweens.add({ targets: r, alpha: 0, y: ty + 40, delay: delay + dur + Phaser.Math.Between(0, 250), duration: 450, onComplete: () => r.destroy() });
  return r;
}
function saveProg() { store.set('progress', JSON.stringify(PROG)); }

// ---------------- skins ----------------
// each skin is a texture/anim prefix with exactly the same frames as the base hero (baked in 2d-video/tools/bake/defs.js)
// order = wardrobe order = ascending price (server/shop.go shopCatalog). secret: also free after the finale; paid: shop only
// gems: can also be unlocked for this many diamonds (server/shop.go SkinGemPrice; the server catalog value wins once synced)
const GEM_PRICE = 300;
const SKINS = {
  sava: [{ id: 'base', pre: 'sava', name: tr('Звичайний') }, { id: 'gold', pre: 'sava_gold', name: tr('Золотий лицар'), secret: true, gems: GEM_PRICE }, { id: 'home', pre: 'sava_home', name: tr('Сава-Єнот'), paid: true, gems: GEM_PRICE },
    { id: 'anime', pre: 'sava_anime', name: tr('Сава-Самурай'), paid: true }, { id: 'techno', pre: 'sava_techno', name: tr('Кібер-Сава'), paid: true }, { id: 'space', pre: 'sava_space', name: tr('Сава-Астронавт'), paid: true },
    { id: 'quiet', pre: 'sava_quiet', name: tr('Сава-Сторож тиші'), paid: true }, { id: 'lava', pre: 'sava_lava', name: tr('Сава-Вождь вулкана'), paid: true }],
  ilya: [{ id: 'base', pre: 'ilya', name: tr('Звичайний') }, { id: 'light', pre: 'ilya_light', name: tr('Світлий плащ'), secret: true, gems: GEM_PRICE },
    { id: 'anime', pre: 'ilya_anime', name: tr('Ілюша-Шінобі'), paid: true }, { id: 'techno', pre: 'ilya_techno', name: tr('Кібер-Ілюша'), paid: true }, { id: 'space', pre: 'ilya_space', name: tr('Ілюша-Комета'), paid: true },
    { id: 'quiet', pre: 'ilya_quiet', name: tr('Ілюша-Тінь глибин'), paid: true }, { id: 'holo', pre: 'ilya_holo', name: tr('Голо-Ілюша'), paid: true }],
  alisa: [{ id: 'base', pre: 'alisa', name: tr('Звичайний') }, { id: 'star', pre: 'alisa_star', name: tr('Зоряна сцена'), secret: true, gems: GEM_PRICE },
    { id: 'anime', pre: 'alisa_anime', name: tr('Аліса-Чарівниця'), paid: true }, { id: 'techno', pre: 'alisa_techno', name: tr('Неон-Аліса'), paid: true }, { id: 'space', pre: 'alisa_space', name: tr('Аліса-Астронавт'), paid: true },
    { id: 'holo', pre: 'alisa_holo', name: tr('Голо-Аліса'), paid: true }],
  sasha: [{ id: 'base', pre: 'sasha', name: tr('Звичайний') },
    { id: 'anime', pre: 'sasha_anime', name: tr('Аніме-Зоро'), paid: true, gems: GEM_PRICE }, { id: 'techno', pre: 'sasha_techno', name: tr('Кібер-Зоро'), paid: true }, { id: 'space', pre: 'sasha_space', name: tr('Космо-Ковбой Саша'), paid: true }],
  marik: [{ id: 'base', pre: 'marik', name: tr('Звичайний') },
    { id: 'anime', pre: 'marik_anime', name: tr('Марік-Сьонен'), paid: true }, { id: 'techno', pre: 'marik_techno', name: tr('Кібер-Марік'), paid: true }, { id: 'space', pre: 'marik_space', name: tr('Марік-Астронавт'), paid: true },
    { id: 'skate', pre: 'marik_skate', name: tr('Марік-Скейтер'), paid: true }],
  kira: [{ id: 'base', pre: 'kira', name: tr('Звичайний') }],
  matvii: [{ id: 'base', pre: 'matvii', name: tr('Звичайний') }],
  sonya: [{ id: 'base', pre: 'sonya', name: tr('Звичайний') },
    { id: 'anime', pre: 'sonya_anime', name: tr('Соня-Айдол'), paid: true }, { id: 'techno', pre: 'sonya_techno', name: tr('Неон-Соня'), paid: true }, { id: 'space', pre: 'sonya_space', name: tr('Соня-Комета'), paid: true },
    { id: 'build', pre: 'sonya_build', name: tr('Соня-Будівельниця'), paid: true }],
  ira: [{ id: 'base', pre: 'ira', name: tr('Звичайний') },
    { id: 'anime', pre: 'ira_anime', name: tr('Іра-Сакура'), paid: true }, { id: 'techno', pre: 'ira_techno', name: tr('Кібер-Іра'), paid: true }, { id: 'space', pre: 'ira_space', name: tr('Іра-Астронавт'), paid: true },
    { id: 'tropic', pre: 'ira_tropic', name: tr('Іра-Тропічна'), paid: true }],
};
const SKIN_PRE_RE = new RegExp('^(' + Object.values(SKINS).flat().filter(k => k.id !== 'base').map(k => k.pre).join('|') + ')_');
const SECRET_PRE = { sava: 'sava_gold', ilya: 'ilya_light', alisa: 'alisa_star' };
const skinOpen = sk => (!sk.secret && !sk.paid) || (sk.secret && PROG.secretSkins) || SHOP.owned.has(sk.pre) || !!PROG.gemSkins[sk.pre];   // secret: finale unlocks; any: bought in the shop or for diamonds
function skinPre(hero) { const sk = (SKINS[hero] || []).find(k => k.id === (PROG.skins[hero] || 'base')); return sk && skinOpen(sk) ? sk.pre : hero; }
function setSkin(hero, id) { PROG.skins[hero] = id; PROG.skinsT = Date.now(); saveProg(); }
const HERO_ANIMS = ['idle', 'run', 'jump', 'attack', 'hurt', 'super', 'slide', 'crawl'];
function makeHeroAnims(scene, pre) {
  const an = scene.anims, A = (key, tex, rate, rep = -1, frames) => { if (!an.exists(key) && scene.textures.exists(tex)) an.create({ key, frames: an.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep }); };
  A(pre + '_idle', pre + '_idle', 5); A(pre + '_run', pre + '_run', 14);
  A(pre + '_up', pre + '_jump', 1, 0, [0]); A(pre + '_down', pre + '_jump', 1, 0, [1]);
  A(pre + '_attack', pre + '_attack', 18, 0); A(pre + '_hurt', pre + '_hurt', 1, 0);
  A(pre + '_super', pre + '_super', 5, 0);
  A(pre + '_slide', pre + '_slide', 10, 0); A(pre + '_crawl', pre + '_crawl', 7);
}
const skinReady = (scene, pre) => HERO_ANIMS.every(a => scene.textures.exists(pre + '_' + a));
// lazily stream a skin's sheets after start (first load stays small); cb runs once the textures + anims exist
const SKIN_WAIT = {};
function ensureSkin(scene, pre, cb) {
  if (skinReady(scene, pre)) { makeHeroAnims(scene, pre); cb && cb(pre); return true; }
  (SKIN_WAIT[pre] = SKIN_WAIT[pre] || []).push(cb || (() => {}));
  if (SKIN_WAIT[pre].loading) return false;
  SKIN_WAIT[pre].loading = true;
  const man = scene.cache.json.get('man') || {}, ld = scene.load;
  for (const a of HERO_ANIMS) { const k = pre + '_' + a, m = man[k]; if (m && !scene.textures.exists(k)) ld.spritesheet(k, `assets/${k}.png?v=${VER}`, { frameWidth: m.fw, frameHeight: m.fh }); }
  const done = () => { if (!skinReady(scene, pre)) return; ld.off('filecomplete', onFile); makeHeroAnims(scene, pre); const cbs = SKIN_WAIT[pre] || []; delete SKIN_WAIT[pre]; cbs.forEach(f => { try { f(pre); } catch (e) {} }); };
  const onFile = () => done();
  ld.on('filecomplete', onFile);
  ld.once('complete', () => { if (SKIN_WAIT[pre]) { SKIN_WAIT[pre].loading = false; done(); } });
  if (!ld.isLoading()) ld.start();
  return false;
}
// a hero sprite that shows the base skin immediately and swaps to the wanted skin as soon as it is loaded
function heroSprite(scene, x, y, hero, pre, scale, anim = '_idle') {
  const s = scene.add.sprite(x, y, hero + '_idle').setOrigin(0.5, 335 / 350).setScale(scale).play(hero + anim);
  s.heroPre = hero;
  if (pre !== hero) ensureSkin(scene, pre, () => { if (s.active) { s.heroPre = pre; s.setTexture(pre + '_idle'); s.play(pre + anim); } });
  return s;
}
function makeHangerTexture(scene) {
  if (scene.textures.exists('hanger')) return;
  // round badge with a soft hanger (approved variant 3), drawn at 2x for crisp phones
  const S = 112, c = S / 2, g = scene.make.graphics({ x: 0, y: 0, add: false }), INK = 0x1c1420;
  g.fillStyle(INK, 1); g.fillCircle(c, c, 54);
  g.fillStyle(0xffefaa, 1); g.fillCircle(c, c, 47);
  g.fillStyle(0xffd65a, 1); g.fillCircle(c, c + 2, 42);
  const bez = (p0, p1, p2, n = 16) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push(new Phaser.Math.Vector2((1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])); } return o; };
  const top = [c, c - 14];
  const L = bez(top, [c - 18, c - 6], [c - 38, c + 12]), R = bez(top, [c + 18, c - 6], [c + 38, c + 12]), B = bez([c - 40, c + 15], [c, c + 22], [c + 40, c + 15]);
  // hook: stem up into a curl that goes over the top to the right and down, opening facing left
  const hookPts = [new Phaser.Math.Vector2(c, c - 14)]; for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 - i * Math.PI * 1.55 / 20; hookPts.push(new Phaser.Math.Vector2(c + 9 * Math.cos(a), c - 31 + 9 * Math.sin(a))); }
  const stroke = (pts, w, col) => { g.lineStyle(w, col, 1); g.strokePoints(pts, false); g.fillStyle(col, 1); g.fillCircle(pts[0].x, pts[0].y, w / 2); g.fillCircle(pts[pts.length - 1].x, pts[pts.length - 1].y, w / 2); for (const p of pts) g.fillCircle(p.x, p.y, w / 2 - 0.5); };
  stroke(hookPts, 9, INK); stroke(hookPts, 4.5, 0xff8cd2);
  for (const [w, col] of [[13, INK], [7, 0xffffff]]) { stroke(L, w, col); stroke(R, w, col); stroke(B, w, col); }
  g.fillStyle(INK, 1); g.fillCircle(c, c - 14, 6); g.fillStyle(0xff8cd2, 1); g.fillCircle(c, c - 14, 4);
  g.generateTexture('hanger', S, S); g.destroy();
}
function makeLockTexture(scene) {
  if (scene.textures.exists('lock')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0x1c1420, 1); g.fillRect(10, 2, 28, 26); g.fillStyle(0xc9c9d6, 1); g.fillRect(15, 7, 18, 18); g.fillStyle(0x1c1420, 1); g.fillRect(19, 11, 10, 16);
  g.fillStyle(0x1c1420, 1); g.fillRect(4, 22, 40, 30); g.fillStyle(0xffd23f, 1); g.fillRect(8, 26, 32, 22); g.fillStyle(0x1c1420, 1); g.fillRect(21, 31, 6, 11);
  g.generateTexture('lock', 48, 54); g.destroy();
}
function loadProg(cb) {
  try { mergeProg(JSON.parse(store.get('progress') || 'null')); } catch (e) {}
  let done = false; const fin = () => { if (!done) { done = true; cb(); } };
  setTimeout(fin, 1500);
  try {
    if (tg && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9')) {
      tg.CloudStorage.getItem('progress', (err, val) => { try { if (!err && val) mergeProg(JSON.parse(val)); } catch (e) {} fin(); });
    } else fin();
  } catch (e) { fin(); }
}
// ---------------- leaderboard server (see server/README.md) ----------------
// Empty = no server yet: the leaderboard stays hidden and the map shows «Таблиця рекордів скоро».
const API_SERVER = 'https://176-103-48-121.sslip.io';   // ← адреса сервера рекордів, напр. 'https://api.твій-домен.com'
const API_URL = (window.CSG_API_URL || API_SERVER).replace(/\/$/, '');
const ME = (() => { try { return (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || null; } catch (e) { return null; } })();
const GAME_LINK = 'https://t.me/cube_story_game_bot/game';
// the real player's first name from Telegram, shown over the heroes in the menu («Гравець» in a plain browser)
const playerName = () => ((ME && (ME.first_name || ME.username)) || tr('Гравець')).trim() || tr('Гравець');
const inviteLink = () => GAME_LINK + (ME && ME.id ? '?startapp=ref_' + ME.id : '');
const API = {
  on: () => !!API_URL,
  async call(path, opts = {}) {
    const r = await fetch(API_URL + path, { ...opts, headers: { 'Content-Type': 'application/json', 'X-Init-Data': (tg && tg.initData) || '', ...(opts.headers || {}) } });
    if (!r.ok) throw new Error('api ' + r.status);
    return r.json();
  },
  hello() { if (this.on()) this.call('/api/hello', { method: 'POST', body: '{}' }).catch(() => {}); },
  submit(level, timeMS, diamonds, stars) {
    if (!this.on()) return Promise.resolve(null);
    return this.call('/api/score', { method: 'POST', body: JSON.stringify({ level, time_ms: Math.round(timeMS), diamonds, stars }) }).catch(() => null);
  },
  board(level, scope) { return this.call(`/api/leaderboard?level=${level}&scope=${scope}`); },
  abs(u) { return !u ? '' : /^https?:/.test(u) ? u : API_URL + u; },
};
API.hello();
// ---------------- skin shop for Telegram Stars (server/shop.go: catalog, prices, purchases) ----------------
// The server is the source of truth: `owned` is replaced on every sync (refunds revoke), the local copy is only a cache.
const SHOP = {
  items: {},
  owned: new Set((() => { try { return JSON.parse(store.get('bought') || '[]'); } catch (e) { return []; } })()),
  on() { try { return API.on() && !!ME && !!tg.openInvoice && tg.isVersionAtLeast('6.1'); } catch (e) { return false; } },
  price(id) { const it = this.items[id]; return (it && it.price) || 0; },
  canBuy(id) { return this.on() && this.price(id) > 0 && !this.owned.has(id); },
  gemPrice(sk) { const it = this.items[sk.pre]; return it ? (it.gems || 0) : (sk.gems || 0); },
  // diamond unlocks: the wallet is client-side; the server only records the unlock (survives reinstall, syncs devices)
  gemUnlock(id) {
    if (!API.on() || !ME) return Promise.resolve(false);
    return API.call('/api/shop/gems', { method: 'POST', body: JSON.stringify({ item: id }) })
      .then(r => { if (r && r.owned) { this.owned = new Set(r.owned); store.set('bought', JSON.stringify([...this.owned])); } return true; }).catch(() => false);
  },
  async sync() {
    if (!API.on() || !ME) return false;
    try {
      const r = await API.call('/api/shop/owned'), before = [...this.owned].sort().join();
      this.items = {}; for (const it of r.items || []) this.items[it.id] = it;
      this.owned = new Set(r.owned || []); store.set('bought', JSON.stringify([...this.owned]));
      for (const id in PROG.gemSkins) if (!this.owned.has(id) && this.items[id] && this.items[id].gems) this.gemUnlock(id);   // retry unlocks made offline
      return before !== [...this.owned].sort().join();
    } catch (e) { return false; }
  },
  // done(result): 'paid' | 'slow' (paid, server not confirmed yet) | 'cancelled' | 'failed' | 'error'
  buy(id, done) {
    const confirm = () => { let n = 0; const poll = () => this.sync().then(() => { if (this.owned.has(id)) done('paid'); else if (++n < 15) setTimeout(poll, 1000); else done('slow'); }); poll(); };
    API.call('/api/shop/invoice', { method: 'POST', body: JSON.stringify({ item: id }) }).then(r => {
      tg.openInvoice(r.link, st => st === 'paid' || st === 'pending' ? confirm() : done(st === 'cancelled' ? 'cancelled' : 'failed'));
    }).catch(e => /409/.test(e.message) ? confirm() : done('error'));
  },
};
SHOP.sync().then(changed => {   // refresh the menu if purchases or prices arrived after it was drawn
  const m = typeof game !== 'undefined' && game.scene.getScene('menu');
  if (!m || !m.scene.isActive()) return;
  if (m.wardrobe) { if (!m.buying) m.openWardrobe(m.wardrobeHero); } else if (changed) m.scene.restart({ idx: m.idx });
});
// ---------------- own analytics (server/events.go, page /stats) ----------------
const STATS = {
  sid: (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 24), aid: 0, cur: null, q: [],
  active: 0, mark: Date.now(), visible: true,
  sms() { return Math.round(this.active + (this.visible ? Date.now() - this.mark : 0)); },
  push(e, beacon) { if (!API.on()) return; e.sid = this.sid; e.sms = this.sms(); this.q.push(e); this.flush(beacon); },
  flush(beacon) {
    if (!this.q.length) return;
    const body = JSON.stringify({ init: (tg && tg.initData) || '', events: this.q.splice(0, 30) }), url = API_URL + '/api/event';
    try { if (beacon && navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {}); } catch (e) {}
  },
  snapOf(sc) { const prog = sc.endX > 0 ? Math.round(Math.min(1, (sc.maxX || 0) / sc.endX) * 100) : 0; return { ms: Math.round(sc.elapsed || 0), progress: Math.max(0, Math.min(100, prog)), deaths: sc.deaths || 0 }; },
  levelStart(sc) { this.cur = sc; sc.statAid = ++this.aid; this.push({ type: 'level_start', aid: sc.statAid, level: sc.levelId, hero: sc.heroId }); },
  levelEnd(sc, result) {
    if (this.cur !== sc || !sc.statAid) return; this.cur = null;
    this.push({ type: 'level_end', aid: sc.statAid, level: sc.levelId, hero: sc.heroId, result, ...this.snapOf(sc) }); sc.statAid = 0;
  },
  snap(beacon) { const sc = this.cur, e = { type: 'snap' }; if (sc && sc.statAid) Object.assign(e, { aid: sc.statAid, level: sc.levelId }, this.snapOf(sc)); this.push(e, beacon); },
};
STATS.push({ type: 'session_start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (STATS.visible) { STATS.active += Date.now() - STATS.mark; STATS.visible = false; } STATS.snap(true); }
  else if (!STATS.visible) { STATS.visible = true; STATS.mark = Date.now(); }
});
window.addEventListener('pagehide', () => STATS.snap(true));
setInterval(() => { if (STATS.visible && STATS.cur) STATS.snap(false); }, 60000); // heartbeat while a level is being played
function inviteFriend(scene) {
  const text = tr('Грай зі мною в «Кубічні історії»! Хто швидше пройде рівень?');
  try { if (tg && tg.openTelegramLink) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(inviteLink()) + '&text=' + encodeURIComponent(text)); return; } } catch (e) {}
  try { if (navigator.share) { navigator.share({ title: tr('Кубічні історії'), text, url: inviteLink() }).catch(() => {}); return; } } catch (e) {}
  try { navigator.clipboard.writeText(text + ' ' + inviteLink()); } catch (e) {}
}
function shareGame(scene, lvlName = tr('Зомбі-село')) {
  const url = inviteLink(), text = tr('Я пройшов «{0}» в Кубічних історіях! Спробуй і ти', lvlName);
  try { if (tg && tg.openTelegramLink) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)); return; } } catch (e) {}
  try { if (navigator.share) { navigator.share({ title: tr('Кубічні історії'), text, url }).catch(() => {}); return; } } catch (e) {}
  try { navigator.clipboard.writeText(text + ' ' + url); scene.banner && scene.banner(tr('Посилання скопійовано!'), 24); } catch (e) {}
}

// ---------------- sound: synthesized chiptune sfx + optional music ----------------
const SFX = {
  ctx: null, on: store.get('sound') !== '0', music: null,
  unlock() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) {} },
  tone(f0, f1, dur, type = 'square', vol = 0.12, delay = 0) {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, f = 1200, delay = 0) {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime + delay, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; fl.type = 'lowpass'; fl.frequency.value = f; g.gain.value = vol;
    s.connect(fl).connect(g).connect(c.destination); s.start(t);
  },
  play(k) {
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
  failed: {}, loading: {}, wanted: null, cur: null,
  playMusic(scene, key) {
    this.wanted = key; if (!this.on) return;
    if (this.cur === key && this.music && this.music.isPlaying) return;
    const start = () => {
      if (this.wanted !== key || !this.on) return;
      try { if (this.music) { this.music.stop(); this.music.destroy(); } } catch (e) {}
      try { this.music = scene.sound.add(key, { loop: true, volume: 0.32 }); this.music.play(); this.cur = key; } catch (e) {}
    };
    if (scene.cache.audio.exists(key)) return start();
    if (this.failed[key]) return;
    const owner = this.loading[key]; if (owner && owner !== scene && owner.sys && owner.sys.isActive()) return;
    if (owner === scene) return;
    this.loading[key] = scene;
    const ld = scene.load, file = key.replace('music_', '');
    ld.audio(key, [`music/${file}.mp3?v=${VER}`]);
    ld.once('filecomplete-audio-' + key, () => { this.loading[key] = null; start(); });
    ld.once('loaderror', f => { if (f && f.key === key) { this.failed[key] = true; this.loading[key] = null; } });
    if (!ld.isLoading()) ld.start();
  },
  stopMusic() { try { this.music && this.music.stop(); } catch (e) {} this.music = null; this.cur = null; },
  toggle() { this.on = !this.on; store.set('sound', this.on ? '1' : '0'); if (!this.on) this.stopMusic(); },
};
['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, () => SFX.unlock(), { passive: true }));

// ---------------- level 1: Зомбі-село ----------------
function buildLevel1() {
  const W = 150, G = 9; // ground surface row
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, top = G) => { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) grid[y][x] = '#'; };
  const pool = (a, b, ch) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = ch; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 15); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('zombie', 13);
  ground(19, 35); plat(23, 26, 6); ent('d', 24, 5); ent('d', 25, 8); ent('chest', 25, 6); ent('jspider', 29); ent('zombie', 34);
  pool(36, 38, 'L');
  ground(39, 56); ent('check', 41); plat(47, 48, 8, 'S'); plat(48, 48, 7, 'S'); ent('d', 48, 5); ent('skeleton', 45); ent('zriser', 52);
  pool(57, 61, 'W'); plat(58, 60, 7);  ent('d', 59, 6);
  const roof = (a, b) => { plat(a, b, 6); for (const c of [a, b]) { grid[7][c] = 'S'; grid[8][c] = 'S'; } };
  ground(62, 81); ent('check', 63); ent('jspider', 66); ent('d', 70, 7); ent('d', 71, 7); ent('chest', 69); roof(73, 76); ent('archer', 75, 6); ent('mutant', 79);
  ground(85, 104); plat(87, 89, 7); plat(91, 93, 5); ent('d', 92, 4); ent('d', 93, 4); ent('d', 88, 6); ent('zombie', 90); ent('chest', 95); ent('zriser', 99);
  pool(105, 107, 'L');
  ground(108, 149); ent('check', 109); roof(112, 115); ent('archer', 114, 6); ent('skeleton', 118); ent('mutant', 121);
  ent('check', 125); ent('king', 141); ent('end', 147);
  return { W, grid, ents, name: tr('Зомбі-село'), arena: { x0: 127, x1: 145, trigger: 129 } };
}

const isSolid = c => c === '#' || c === '=' || c === 'S' || c === 'D' || c === 'H' || c === 'C' || c === 'K' || c === 'I' || c === 'R' || c === 'G';
// hooks for worlds 2-4 (levels2.js): extra entity spawners and level modes (swim, fly, ride, chase...)
const EXT_ENTS = {}, MODES = {};

// ---------------- level 3: Печера ----------------
function buildLevel3() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a, b) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'W'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ceil = (a, b, to) => { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) grid[y][x] = 'C'; };   // low rock ceiling down to row `to`
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ceil(0, W - 1, 0);
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('bat', 12, 4);
  pool(15, 17);
  ground(18, 36); ent('slime', 21); ceil(24, 28, 6); ent('d', 25, 8); ent('d', 26, 8); ent('d', 27, 8); ent('chest', 31); ent('hspider', 34);
  pool(37, 39);
  ground(40, 58); ent('check', 41); plat(44, 46, 6); ent('d', 45, 5); ent('golem', 50); ent('bat', 53, 4); plat(55, 55, 8, 'S'); ent('hspider', 57);
  pool(59, 62); plat(60, 61, G);
  ground(63, 85); ent('check', 64); ceil(68, 74, 6); ceil(69, 73, 1); ent('d', 70, 8); ent('d', 71, 8); ent('d', 72, 8); ent('chest', 77); ent('slime', 79); ent('bat', 82, 3); ent('golem', 84);
  pool(86, 88);
  ground(89, 112); plat(92, 94, 7); plat(96, 98, 5); ent('d', 93, 6); ent('d', 97, 4); ent('hspider', 101); ent('slime', 103); ceil(105, 107, 6); ent('chest', 106); ent('bat', 109, 4); ent('check', 111);
  ground(113, 133);
  ent('queen', 123, 0);
  ground(134, 149); ent('end', 145);
  return { W, grid, ents, name: tr('Печера'), arena: { x0: 113, x1: 133, trigger: 115 } };
}

// ---------------- level 2: Острів ----------------
function buildLevel2() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a, b) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'W'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('crab', 11);
  pool(15, 17);
  ground(18, 34); plat(22, 25, 6); ent('chest', 24, 6); ent('d', 23, 5); ent('d', 25, 5); ent('gull', 28, 3); ent('pirate', 31);
  pool(35, 44); plat(35, 37, G); plat(40, 44, G); ent('d', 41, 7); ent('drowned', 43);
  ground(45, 62); ent('check', 46); ent('crab', 49); plat(52, 53, 8, 'S'); plat(53, 53, 7, 'S'); ent('d', 53, 5); ent('gull', 56, 3); ent('pirate', 59);
  pool(63, 66);
  ground(67, 88); ent('check', 68); ent('chest', 70); plat(72, 74, 7); plat(76, 78, 5); ent('d', 73, 6); ent('d', 77, 4); ent('gull', 80, 2); ent('drowned', 83); ent('pirate', 86);
  pool(89, 100); plat(89, 91, G); plat(94, 96, G); plat(99, 100, G); ent('d', 95, 7); ent('drowned', 95);
  ground(101, 121); ent('check', 102); ent('crab', 106); ent('gull', 109, 3); ent('chest', 111); ent('d', 113, 7); ent('d', 114, 7); ent('pirate', 116); ent('check', 119);
  ground(122, 142, 'D'); for (let x = 122; x <= 142; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'H';
  ent('mast', 126); ent('mast', 139); ent('captain', 134);
  ground(143, 149); ent('end', 147);
  return { W, grid, ents, name: tr('Острів'), arena: { x0: 122, x1: 142, trigger: 124 } };
}
// ---------------- level 4: Незер ----------------
function buildLevel4() {
  const W = 150, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const pool = (a, b) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'L'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('pigw', 12);
  pool(15, 18); plat(16, 17, 7); ent('d', 16, 6); ent('fireb', 18);
  ground(19, 36); ent('chest', 22); ent('pigw', 26); plat(29, 33, 6, 'S'); ent('d', 30, 8); ent('d', 32, 8); ent('ifrit', 35, 5);
  pool(37, 40); plat(38, 39, 7); ent('fireb', 37); ent('d', 39, 6);
  ground(41, 58); ent('check', 42); ent('d', 46, 7); ent('d', 47, 7); ent('brute', 50); plat(53, 55, 6); ent('chest', 54, 6); ent('d', 55, 5);
  pool(59, 70); plat(59, 63, 8, 'S'); plat(66, 70, 8, 'S'); ent('fireb', 64); ent('d', 61, 6); ent('pigw', 69, 8);
  ground(71, 90); ent('check', 72); ent('ifrit', 76, 5); plat(79, 82, 6, 'S'); ent('d', 80, 8); ent('d', 81, 8); ent('brute', 85); ent('chest', 88);
  pool(91, 94); plat(92, 93, 7); ent('fireb', 91); ent('d', 93, 6);
  ground(95, 118); ent('pigw', 99); ent('d', 101, 7); ent('d', 102, 7); ent('ifrit', 105, 5); ent('pigw', 110); ent('brute', 113); ent('check', 116);
  ground(119, 143, 'D'); for (let x = 119; x <= 143; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'H';
  plat(123, 124, 7); plat(129, 131, 7); plat(137, 138, 7); plat(126, 127, 5); plat(134, 135, 5); plat(130, 131, 3);   // islands in 3 tiers
  ent('lavagolem', 134);
  ground(144, 149); ent('end', 147);
  return { W, grid, ents, name: tr('Незер'), arena: { x0: 119, x1: 143, trigger: 121 } };
}

// ---------------- level 5: Замок ----------------
function buildLevel5() {
  const W = 155, G = 9;
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, ch = '#') => { for (let x = a; x <= b; x++) for (let y = G; y < ROWS; y++) grid[y][x] = ch; };
  const spikes = (a, b) => { ground(a, b); for (let x = a; x <= b; x++) grid[G][x] = 'K'; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ceil = (a, b, to) => { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) grid[y][x] = 'C'; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 14); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('guard', 12);
  spikes(15, 17);
  ground(18, 34); plat(21, 24, 6); ent('chest', 22, 6); ent('d', 23, 5); ent('d', 24, 5); ent('sknight', 28); ent('slime', 32);
  ground(38, 56); ent('check', 39); ceil(44, 48, 6); ent('d', 45, 8); ent('d', 46, 8); ent('d', 47, 8); ent('larmor', 52); ent('ghost', 55, 6);
  spikes(57, 59);
  ground(60, 78); plat(63, 66, 6); ent('archer', 65, 6); ent('d', 63, 5); ent('guard', 70); ent('jspider', 74); ent('chest', 77);
  plat(80, 81, 8);  ent('d', 80, 7); ent('d', 81, 7);
  ground(83, 104); ent('check', 84); ceil(88, 104, 3); ent('ghost', 91, 6); ceil(94, 96, 6); ent('d', 94, 8); ent('d', 95, 8); ent('d', 96, 8); ent('larmor', 99); ent('sknight', 102);
  spikes(105, 107);
  ground(108, 125); ent('guard', 112); ent('ghost', 116, 6); ent('chest', 119); ent('d', 121, 7); ent('d', 122, 7); ent('check', 124);
  ground(126, 148, 'D'); for (let x = 126; x <= 148; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = 'H';
  plat(131, 133, 6); plat(141, 143, 6);
  ent('dknight', 142);
  ground(149, 154);
  return { W, grid, ents, name: tr('Замок'), arena: { x0: 126, x1: 148, trigger: 128 } };
}

// level registry: background layers [texture, y offset, parallax], tiles per grid char, music, goal
const LVL = {
  1: { build: buildLevel1, bg: [['bg_sky', 0, 0.05], ['bg_hills', 0, 0.2], ['bg_village', -70, 0.45]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
    water: ['tile_water', 'water'], music: 'music_level1', goal: 'chicken', winText: tr('Курочку врятовано!') },
  2: { build: buildLevel2, bg: [['i2_sky', 0, 0.03], ['i2_far', 0, 0.12], ['i2_palms', -60, 0.4]], tiles: { '#': ['i2_sandtop', 'i2_sand'], '=': 'i2_pier', S: 'i2_rock', D: 'tile_plank', H: 'i2_hull' },
    water: ['i2_water', 'water2'], music: 'music_level2', goal: 'raft', winText: tr('Острів пройдено!') },
  3: { build: buildLevel3, bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'c3_scaffold', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
    water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Печеру пройдено!') },
  4: { build: buildLevel4, bg: [['n4_sky', 0, 0.03], ['n4_far', 0, 0.12], ['n4_mid', 0, 0.35]], tiles: { '#': ['n4_racktop', 'n4_rack'], '=': 'n4_basalt', S: 'n4_brick', D: 'n4_racktop', H: 'n4_rack' },
    lava: ['n4_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Портал додому відкрито!') },
  5: { build: buildLevel5, bg: [['k5_sky', 0, 0.03], ['k5_hall', 0, 0.25]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_balcony', S: 'k5_stone', D: 'k5_carpet', H: 'k5_stone', C: 'k5_stone', K: 'k5_spikes' },
    water: ['tile_water', 'water'], music: 'music_level5', goal: 'secret', winText: tr('Замок звільнено!') },
};
// readability: the backdrop is pushed back (tint per bg layer + a flat haze over it) and solid tiles get a crisp outline
// and a light «lip» on every walkable top, so kids can tell at a glance what they can stand on or bump into
const LOOK = {
  1: { tint: [0xffffff, 0xe4ecf4, 0xd4dce8], haze: [0xe8f4ff, 0.16], lip: [0xd8ff9a, 0.9] },
  2: { tint: [0xffffff, 0xe8eef4, 0xd8e0e8], haze: [0xf0f8ff, 0.16], lip: [0xfff4c0, 0.9] },
  3: { tint: [0x8a8e9c, 0x6a6e80], haze: [0x05060c, 0.34], lip: [0xb8f07a, 0.95] },
  4: { tint: [0xb08a80, 0x9a6a60, 0x7a4a46], haze: [0x2a0604, 0.34], lip: [0xffc070, 0.95] },
  5: { tint: [0xa0a4c0, 0x7a80a0], haze: [0x0c1230, 0.32], lip: [0xe4ecff, 0.95] },
};
const EDGE_INK = 0x14101c;
// one static graphics per scene: dark outline on every exposed tile edge, a bright lip on exposed tops and a soft shadow under
// overhangs. solidAt(col,row) works in display columns and returns the grid char (falsy = empty); spikes get no lip; drawn once, no per-frame cost beyond one batched draw
function solidEdges(scene, lvl, solidAt, c0, c1) {
  const lk = LOOK[lvl] || LOOK[1], g = scene.add.graphics().setDepth(0.5), T = TILE;
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const ch = solidAt(c, r); if (!ch) continue;
    const x = c * T, y = r * T, up = r > 0 && solidAt(c, r - 1), dn = r < ROWS - 1 && solidAt(c, r + 1), lf = solidAt(c - 1, r), rt = solidAt(c + 1, r);
    if (!dn && r < ROWS - 1) { g.fillStyle(0x000000, 0.28); g.fillRect(x, y + T, T, 10); g.fillStyle(0x000000, 0.14); g.fillRect(x, y + T + 10, T, 8); }
    g.fillStyle(EDGE_INK, 1);
    if (!up) g.fillRect(x - (lf ? 0 : 3), y - 3, T + (lf ? 0 : 3) + (rt ? 0 : 3), 4);
    if (!dn) g.fillRect(x - (lf ? 0 : 3), y + T - 1, T + (lf ? 0 : 3) + (rt ? 0 : 3), 4);
    if (!lf) g.fillRect(x - 3, y, 4, T);
    if (!rt) g.fillRect(x + T - 1, y, 4, T);
    if (!up && ch !== 'K') { g.fillStyle(lk.lip[0], lk.lip[1]); g.fillRect(x + (lf ? 0 : 1), y + 1, T - (lf ? 0 : 1) - (rt ? 0 : 1), 4); g.fillStyle(0xffffff, 0.22); g.fillRect(x + (lf ? 0 : 1), y + 5, T - (lf ? 0 : 1) - (rt ? 0 : 1), 3); }
  }
  return g;
}

// ---------------- boot ----------------
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    const w = this.scale.width;
    const bar = this.add.rectangle(w / 2 - 150, H / 2, 0, 16, 0xffd23f).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, H / 2, 304, 20).setStrokeStyle(3, 0xffd23f);
    this.add.text(w / 2, H / 2 - 50, tr('Кубічні історії'), { fontFamily: FONT, fontSize: 36, color: '#ffd23f', fontStyle: '900' }).setOrigin(0.5);
    this.load.on('progress', p => bar.width = 300 * p);
    this.load.json('man', 'assets/manifest.json?v=' + VER);
    this.load.on('loaderror', () => {});
    this.load.once('filecomplete-json-man', () => {
      const man = this.cache.json.get('man');
      for (const k in man) {
        const m = man[k];
        if (SKIN_PRE_RE.test(k)) continue;   // secret skins are streamed lazily (ensureSkin)
        if (/^w[234]_/.test(k)) continue;    // worlds 2-4 art is loaded by the level that needs it (Game.preload)
        if (m.frames > 1 || /_(idle|run|jump|attack|hurt|super|walk)$/.test(k)) this.load.spritesheet(k, `assets/${k}.png?v=${VER}`, { frameWidth: m.fw, frameHeight: m.fh });
        else this.load.image(k, `assets/${k}.png?v=${VER}`);
      }
    });
  }
  create() {
    const A = (key, tex, rate, rep = -1, frames) => this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep });
    for (const h of HEROES) makeHeroAnims(this, h.id);
    for (const k in MOBS) A(k + '_walk', MOBS[k].tex, k === 'spider' || k === 'hspider' ? 12 : k === 'bat' ? 12 : 8);
    A('water3', 'c3_water', 6); A('queen_walk', 'c3_queen_walk', 7); A('queen_hang', 'c3_queen_hang', 1, 0, [0]); A('queen_tell', 'c3_queen_hang', 8, -1, [0, 1]); A('exit', 'c3_exit', 2);
    A('lava', 'tile_lava', 6); A('water', 'tile_water', 6); A('bolt', 'bolt', 18); A('waves', 'waves', 12);
    A('chicken', 'chicken', 3); if (this.textures.exists('football_fire')) A('fball', 'football_fire', 10);
    this.anims.remove('archer_walk'); A('archer_walk', 'archer_shoot', 1, 0, [0]); A('archer_draw', 'archer_shoot', 5, 0, [1, 2]);
    A('zriser_rise', 'zriser_rise', 6, 0);
    A('water2', 'i2_water', 6); A('drowned_rise', 'i2_drowned_rise', 6, 0); A('cap_walk', 'i2_cap_walk', 6); A('cap_tell', 'i2_cap_tell', 8); A('raft', 'i2_raft', 2);
    if (this.textures.exists('n4_lava')) { A('lava4', 'n4_lava', 6); A('lgolem_walk', 'n4_golem_walk', 5); A('lgolem_angry', 'n4_golem_angry', 7); A('portal', 'n4_portal', 3); A('fireb', 'n4_fireball', 10); A('bubble', 'n4_bubble', 8); A('ifrit_tell', 'n4_ifrit_tell', 8); }
    if (this.textures.exists('k5_dk_walk')) { A('dk_walk', 'k5_dk_walk', 8); A('dk_aura', 'k5_dk_aura', 8); A('k5wave', 'k5_wave', 10); }
    A('mutant_angry', 'mutant_angry', 10);
    A('zking_walk', 'zking_walk', 7); A('zking_raise', 'zking_raise', 6); A('zking_slam', 'zking_slam', 10, 0); A('shockwave', 'shockwave', 12);
    makeChestTextures(this);
    // deep link from a friend's arena invite: t.me/...?startapp=arena_<room> opens the room straight away
    const sp = (() => { try { return (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || ''; } catch (e) { return ''; } })();
    const room = /^arena_([A-Za-z0-9]{4,12})$/.exec(sp);
    let n = 2; const go = () => { if (--n === 0) { if (room && this.scene.get('arenaLobby')) this.scene.start('arenaLobby', { room: room[1], join: true }); else this.scene.start(store.get('hero') ? 'home' : 'menu'); } };
    loadProg(go);
    if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('900 20px Rubik'), new Promise(r => setTimeout(r, 1500))]).then(go, go); else go();
  }
}

function makeChestTextures(scene) {
  for (const open of [0, 1]) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false }), W = 72, Hh = 72, ink = 0x1c1420;
    const box = (x, y, w, h, c) => { g.fillStyle(c, 1); g.fillRect(x, y, w, h); g.lineStyle(4, ink, 1); g.strokeRect(x, y, w, h); };
    if (open) { g.fillStyle(0xfff1a0, 0.9); g.fillTriangle(16, 34, 56, 34, 36, 0); g.fillStyle(0xffd23f, 1); g.fillRect(14, 30, 44, 8); }
    box(6, 34, 60, 34, 0xa5683c);                     // body
    g.fillStyle(0x8a522c, 1); g.fillRect(8, 50, 56, 3);
    box(6, 34, 8, 34, 0xffd23f); box(58, 34, 8, 34, 0xffd23f); // gold corners
    if (open) { box(4, 6, 64, 14, 0xb87644); box(4, 6, 8, 14, 0xffd23f); box(60, 6, 8, 14, 0xffd23f); }
    else { box(4, 18, 64, 18, 0xb87644); box(4, 18, 8, 18, 0xffd23f); box(60, 18, 8, 18, 0xffd23f); box(30, 30, 12, 14, 0xffd23f); }
    g.generateTexture('chest' + open, W, Hh); g.destroy();
  }
}
function txt(scene, x, y, s, size, color = '#ffffff', stroke = 8) {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: size, fontStyle: '900', color, stroke: '#1c1420', strokeThickness: stroke, align: 'center' }).setOrigin(0.5);
}
// left/right safe area (the camera notch of a phone held sideways), in game units; phones get a small margin even if Telegram reports none
function sideInset() {
  try {
    const k = (typeof game !== 'undefined' ? game.scale.width : 960) / Math.max(1, window.innerWidth);
    const a = Math.max((tg.safeAreaInset && (tg.safeAreaInset.left || tg.safeAreaInset.right)) || 0, (tg.contentSafeAreaInset && (tg.contentSafeAreaInset.left || tg.contentSafeAreaInset.right)) || 0);
    const phone = tg && (tg.platform === 'ios' || tg.platform === 'android') && Math.min(window.innerWidth, window.innerHeight) < 600;
    return Math.min(80, Math.max(a * k, phone ? 34 : 0));
  } catch (e) { return 0; }
}
function topInset() {
  if (ROT.on) return 0;   // rotated phone: the Telegram bar is handled by the rotation offset
  try { const k = H / Math.max(1, window.innerHeight); return Math.min(70, (((tg.safeAreaInset && tg.safeAreaInset.top) || 0) + ((tg.contentSafeAreaInset && tg.contentSafeAreaInset.top) || 0)) * k); } catch (e) { return 0; }
}
// ---------- touch joystick (default; «🕹 Керування» in the pause switches to the old buttons) ----------
// The left part of the screen is the stick: where the finger lands the ring appears, drag to move.
// Sideways = walk, up = jump / swim up / fly up, down = slide / dive.
const CTL = { stick: () => store.get('ctl') !== 'buttons' };
function stickSetup(scene, ui, btn) {
  const on = CTL.stick(); scene.stickG = on ? scene.add.graphics() : null; scene.stickPtr = null;
  if (on) ui.add(scene.stickG);
  for (const id of ['left', 'right']) if (btn[id]) btn[id].setVisible(!on);   // ▲ and ▼ stay on the right as buttons too
}
function stickRead(scene, st) {
  const g = scene.stickG; if (!g) return null;
  const w = scene.scale.width, R = 62;
  let sp = scene.stickPtr; if (sp && !sp.isDown) sp = scene.stickPtr = null;
  if (!sp) for (const ptr of scene.input.manager.pointers) if (ptr.isDown && ptr.downX < w * 0.45 && ptr.downY > H * 0.3) { sp = scene.stickPtr = ptr; break; }
  let bx = 120 + sideInset() * 0.5, by = H - 112, kx = bx, ky = by;
  if (sp) {
    bx = sp.downX; by = sp.downY; const dx = sp.x - bx, dy = sp.y - by, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; kx = bx + dx * k; ky = by + dy * k;
    if (dx > 16) st.right = true; if (dx < -16) st.left = true;
    if (dy < -36 && -dy > Math.abs(dx) * 0.55) st.jump = true;
    if (dy > 36 && dy > Math.abs(dx) * 0.55) st.down = true;
  }
  g.clear();
  g.fillStyle(0x1c1420, sp ? 0.32 : 0.2); g.fillCircle(bx, by, R); g.lineStyle(4, 0xffffff, sp ? 0.75 : 0.45); g.strokeCircle(bx, by, R);
  g.fillStyle(0xffffff, sp ? 0.8 : 0.5); g.fillCircle(kx, ky, 28); g.lineStyle(3, 0x1c1420, 0.5); g.strokeCircle(kx, ky, 28);
  return sp;
}
function button(scene, x, y, label, cb, w = 240) {
  const c = scene.add.container(x, y), g = scene.add.graphics();
  g.fillStyle(0x1c1420, 1); g.fillRoundedRect(-w / 2 + 4, -28 + 6, w, 60, 18); g.fillStyle(0xffd23f, 1); g.fillRoundedRect(-w / 2, -30, w, 60, 18); g.lineStyle(5, 0x1c1420, 1); g.strokeRoundedRect(-w / 2, -30, w, 60, 18);
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: 28, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5);
  const z = scene.add.zone(0, 0, w, 64).setInteractive({ useHandCursor: true }); c.add([g, t, z]);
  z.on('pointerdown', () => { c.setScale(0.94); scene.time.delayedCall(90, () => { c.setScale(1); cb(); }); });
  // input hit-testing uses each child's own scrollFactor, so keep the zone in sync with the container
  const sf = c.setScrollFactor.bind(c); c.setScrollFactor = (x, y) => { sf(x, y); z.setScrollFactor(x, y); g.setScrollFactor(x, y); t.setScrollFactor(x, y); return c; };
  return c;
}
function bgLayers(scene, lvl = 1) {
  const w = scene.scale.width;
  const lk = LOOK[lvl] || LOOK[1];
  const ls = (LVL[lvl] || LVL[1]).bg.map(([k, y, par], i) => { const t = scene.add.tileSprite(0, y, w, H, k).setOrigin(0).setScrollFactor(0); t.par = par; if (lk.tint[i] != null) t.setTint(lk.tint[i]); return t; });
  // flat haze in the level's atmosphere colour between the backdrop and the play layer (wide enough for any resize)
  scene.add.rectangle(-200, 0, 6000, H, lk.haze[0], lk.haze[1]).setOrigin(0).setScrollFactor(0);
  return ls;
}
// One level's own backdrop (its parallax layers from LVL[].bg + optional rows of its ground tiles) in a container,
// so menus can show and crossfade it. opts: { ground: rows of ground tiles at the bottom (0 = none), depth }.
function drawLevelBackdrop(scene, lvl = 1, opts = {}) {
  const w = scene.scale.width, L = LVL[lvl] || LVL[1], c = scene.add.container(0, 0).setDepth(opts.depth != null ? opts.depth : -100);
  const lk = LOOK[lvl] || LOOK[1];
  c.layers = L.bg.map((b, i) => [...b, i]).filter(([k]) => scene.textures.exists(k)).map(([k, y, par, i]) => { const t = scene.add.tileSprite(0, y, w, H, k).setOrigin(0); t.par = par; if (lk.tint[i] != null) t.setTint(lk.tint[i]); c.add(t); return t; });
  c.add(scene.add.rectangle(-200, 0, w + 400, H, lk.haze[0], lk.haze[1]).setOrigin(0));   // same recess as in play
  const rows = opts.ground || 0, T = L.tiles['#'];
  for (let r = 0; r < rows; r++) for (let x = 0; x < w + TILE; x += TILE) c.add(scene.add.image(x, H - TILE * (rows - r), r === 0 ? T[0] : T[1]).setOrigin(0).setDisplaySize(TILE, TILE));
  if (rows) { const y = H - TILE * rows; c.add(scene.add.rectangle(0, y - 3, w + TILE, 4, EDGE_INK).setOrigin(0)); c.add(scene.add.rectangle(0, y + 1, w + TILE, 4, lk.lip[0], lk.lip[1]).setOrigin(0)); }
  c.lvl = lvl; return c;
}
// A menu backdrop that follows the selected level: set(lvl) crossfades to that level's backdrop (~350 ms) and destroys
// the old one after the fade, so at most two backdrops ever exist. update(t) gives the layers a slow parallax drift.
function levelBackdrop(scene, lvl, opts = {}) {
  const bd = { cur: drawLevelBackdrop(scene, lvl, opts), old: null, tw: null };
  const shade = opts.shade == null ? 0.22 : opts.shade, d = (opts.depth != null ? opts.depth : -100) + 1, w = scene.scale.width;
  if (shade > 0) { // readability: soft dark bands at the top (title) and bottom (cards/buttons) plus an overall tint
    const g = scene.add.graphics().setDepth(d); g.fillStyle(0x1c1420, shade * 0.5); g.fillRect(0, 0, w, H);
    for (let i = 0; i < 8; i++) { const a = shade * (1 - i / 8) * 0.55; g.fillStyle(0x1c1420, a); g.fillRect(0, i * 12, w, 12); g.fillRect(0, H - (i + 1) * 14, w, 14); }
  }
  bd.lvl = () => bd.cur.lvl;
  bd.set = l => {
    if (l === bd.cur.lvl) return;
    if (bd.tw) { bd.tw.stop(); bd.tw = null; }
    if (bd.old) { bd.old.destroy(); bd.old = null; }
    bd.cur.setAlpha(1); bd.old = bd.cur;
    const n = bd.cur = drawLevelBackdrop(scene, l, opts); n.setAlpha(0); bd.update(scene.time.now);
    bd.tw = scene.tweens.add({ targets: n, alpha: 1, duration: 350, ease: 'Sine.inOut', onComplete: () => { bd.tw = null; if (bd.old) { bd.old.destroy(); bd.old = null; } } });
  };
  bd.update = t => { for (const c of [bd.old, bd.cur]) if (c) for (const s of c.layers) s.tilePositionX = t * (0.002 + s.par * 0.05); };
  scene.events.once('shutdown', () => { if (bd.tw) bd.tw.stop(); if (bd.old) bd.old.destroy(); bd.old = null; });
  return bd;
}

// wallet-side round buttons of the main screens: sound on/off and language
function cornerButtons(scene, top) {
  const w = scene.scale.width;
    // sound on/off: a round speaker button under the wallet
    {
      const sx = w - 46, sy = 86 + top, g = scene.add.graphics().setDepth(20);
      const draw = () => {
        g.clear(); g.fillStyle(0x1c1420, 1); g.fillCircle(sx + 2, sy + 4, 30); g.fillStyle(SFX.on ? 0xffd23f : 0x9a90ae, 1); g.fillCircle(sx, sy, 30); g.lineStyle(4, 0x1c1420, 1); g.strokeCircle(sx, sy, 30);
        g.fillStyle(0x1c1420, 1); g.fillRect(sx - 15, sy - 7, 9, 14); g.fillTriangle(sx - 8, sy - 7, sx + 4, sy - 16, sx + 4, sy + 16); g.fillRect(sx - 8, sy - 7, 12, 14);
        g.lineStyle(4, 0x1c1420, 1);
        if (SFX.on) { g.beginPath(); g.arc(sx + 6, sy, 8, -0.9, 0.9); g.strokePath(); g.beginPath(); g.arc(sx + 6, sy, 15, -0.9, 0.9); g.strokePath(); }
        else { g.lineBetween(sx + 9, sy - 8, sx + 21, sy + 8); g.lineBetween(sx + 21, sy - 8, sx + 9, sy + 8); }
      };
      draw();
      const z = scene.add.zone(sx, sy, 76, 76).setInteractive({ useHandCursor: true }).setDepth(21);
      z.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); SFX.unlock(); SFX.toggle(); draw(); if (SFX.on) { SFX.play('click'); SFX.playMusic(scene, 'music_menu'); } });
    }
    // language: round button under the sound one, cycles UA → EN → IT and reloads
    {
      const lx = w - 46, ly = 158 + top, g = scene.add.graphics().setDepth(20);
      g.fillStyle(0x1c1420, 1); g.fillCircle(lx + 2, ly + 4, 30); g.fillStyle(0x7fd0ff, 1); g.fillCircle(lx, ly, 30); g.lineStyle(4, 0x1c1420, 1); g.strokeCircle(lx, ly, 30);
      scene.add.text(lx, ly + 1, LANG.label, { fontFamily: FONT, fontSize: 22, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5).setDepth(21);
      const z = scene.add.zone(lx, ly, 76, 76).setInteractive({ useHandCursor: true }).setDepth(21);
      z.on('pointerdown', (p, a, b, ev) => { ev && ev.stopPropagation(); SFX.play('click'); LANG.next(); });
    }
}

// ---------------- main screen: your hero + «Продовжити» where you stopped ----------------
// the furthest open level (the one to continue), or the last level when everything is beaten
// «Продовжити»: the furthest open level; once that one is beaten too, the level played last (e.g. replaying 19 for a better time)
function continueLevel() {
  let L = LEVELS[0]; for (const x of LEVELS) if (x.ready && x.id <= PROG.unlocked) L = x;
  if (PROG.stars[L.id]) { const lid = +store.get('lastLv'), last = LEVELS.find(x => x.id === lid && x.ready && x.id <= PROG.unlocked); if (last) return last; }
  return L;
}
class Home extends Phaser.Scene {
  constructor() { super('home'); }
  create() {
    this.going = false;   // the scene object is reused: a previous «Продовжити» must not lock the buttons
    const w = this.scale.width, top = Math.max(0, topInset() - 20), si = sideInset();
    const heroId = store.get('hero') || 'sava', h = HEROES.find(x => x.id === heroId) || HEROES[0], L = continueLevel();
    const wi = Math.floor((LEVELS.indexOf(L)) / 5), W = WORLDS[wi] || { name: '' };
    SFX.playMusic(this, 'music_menu');
    this.bd = levelBackdrop(this, L.id, { ground: 2, shade: 0.25 });
    if (typeof loadWorldArt === 'function') loadWorldArt(this, [L.id], () => { if (!this.sys.isActive() || !this.bd.cur) return; this.bd.cur.destroy(); this.bd.cur = drawLevelBackdrop(this, L.id, { ground: 2 }); this.bd.update(this.time.now); });
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart());
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
    txt(this, w / 2, 48 + top, tr('КУБІЧНІ ІСТОРІЇ'), 44, '#ffd23f', 11);
    this.walletTxt = gemAmount(this, w - 20, 28 + top, PROG.wallet, 26, '#ffffff', 0, 'right');
    cornerButtons(this, top);
    // your hero on the left: tap to change (the hero carousel)
    const hx = Math.max(150 + si, w * 0.22), gy = H - TILE * 2;
    this.add.ellipse(hx, gy, 170, 34, 0xffffff, 0.35);
    const spr = heroSprite(this, hx, gy, h.id, skinPre(h.id), CS * 1.45);
    if (skinPre(h.id) !== h.id) ensureSkin(this, skinPre(h.id));
    fitText(txt(this, hx, gy - 250 - (h.tall || 0), '', 34, h.col, 8), 260, { full: h.name, minSize: 22 });
    const chg = txt(this, hx, gy - 216 - (h.tall || 0), tr('⟳ Змінити героя'), 17, '#ffffff', 6);
    const z = this.add.zone(hx, gy - 120, 200, 280).setInteractive({ useHandCursor: true });
    const change = () => { if (this.going) return; SFX.unlock(); SFX.play('click'); this.scene.start('menu'); };
    z.on('pointerdown', change); chg.setInteractive({ useHandCursor: true }).on('pointerdown', change);
    this.tweens.add({ targets: chg, alpha: 0.6, yoyo: true, repeat: -1, duration: 900 });
    // «Продовжити»: straight into the level where you stopped
    const cx = Math.min(w - 230 - si, Math.max(hx + 300, w * 0.62)), cy = 214 + top * 0.5;
    const pw = 360, g = this.add.graphics();
    g.fillStyle(0x1c1420, 0.55); g.fillRoundedRect(cx - pw / 2, cy - 74, pw, 176, 22);
    fitText(txt(this, cx, cy - 46, (WORLDS.length > 1 ? tr('Світ {0}: {1}', wi + 1, W.name) + ' · ' : '') + L.name, 20, '#ffe9a0', 6), pw - 24, {});
    const st = PROG.stars[L.id] || 0;
    for (let q = 0; q < 3; q++) this.add.star(cx - 30 + q * 30, cy - 16, 5, 7, 15, q < st ? 0xffd23f : 0x3a3048).setStrokeStyle(3, 0x1c1420);
    const play = () => { if (this.going) return; this.going = true; SFX.unlock(); SFX.stopMusic(); store.set('mapSel', L.id); this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('game', { hero: h.id, level: L.id })); };
    const pb = button(this, cx, cy + 34, tr('▶\uFE0E Продовжити'), play, 300);
    this.tweens.add({ targets: pb, scale: 1.05, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    button(this, cx, cy + 120, tr('🗺\uFE0E Карта'), () => { if (this.going) return; SFX.play('click'); this.scene.start('map', { hero: h.id }); }, 200);
    if (typeof FRIENDS !== 'undefined' && API.on() && typeof arBtn === 'function') arBtn(this, 112 + si, H - 46, tr('Друзі'), () => { SFX.play('click'); FRIENDS.open(null); }, { w: 190, h: 56, size: 26, fill: 0x7fd0ff, icon: (sc, x, y) => friendsIcon(sc, x - 2, y + 2, 0.9) });
    if (typeof arBtn === 'function') arBtn(this, w - 112 - si, H - 46, tr('Арена'), () => { if (this.going) return; this.going = true; this.scene.start('arenaMenu'); }, { w: 190, h: 56, size: 26, icon: (sc, x, y) => swordsIcon(sc, x - 4, y, 0.42) });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ENTER', play);
  }
  update(t) { this.bd.update(t); }
}

// ---------------- menu: choose a hero ----------------
class Menu extends Phaser.Scene {
  constructor() { super('menu'); }
  init(d) { this.keepIdx = d && d.idx != null ? d.idx : null; this.wardrobe = null; this.drag = null; this.snapTw = null; this.picked = false; }
  create() {
    const w = this.scale.width;
    SFX.playMusic(this, 'music_menu');
    this.bg = bgLayers(this);
    for (let x = 0; x < w + TILE; x += TILE) { this.add.image(x, H - TILE * 1.5, 'tile_grass').setOrigin(0).setDisplaySize(TILE, TILE); this.add.image(x, H - TILE * 0.5, 'tile_dirt').setOrigin(0).setDisplaySize(TILE, TILE); }
    const top = Math.max(0, topInset() - 20);
    txt(this, w / 2, 56 + top, tr('КУБІЧНІ ІСТОРІЇ'), 54, '#ffd23f', 12);
    txt(this, w / 2, 112 + top, tr('Обери героя'), 30, '#ffffff', 8);
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart({ idx: this.idx }));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
    // hero carousel: drag/swipe or arrows, snaps to cards, opens on the last chosen hero
    const last = store.get('hero'), y = H - TILE * 1.5, SP = this.sp = Phaser.Math.Clamp(w / 3.4, 210, 270);
    const li = HEROES.findIndex(h => h.id === last), startIdx = this.keepIdx != null ? this.keepIdx : Math.max(0, li);
    this.keepIdx = null; this.idx = Phaser.Math.Clamp(startIdx, 0, HEROES.length - 1); this.scrollX = this.idx * SP; this.picked = false;
    makeHangerTexture(this); makeLockTexture(this);
    this.heroSprites = {};
    this.cards = HEROES.map((h, i) => {
      const ring = this.add.ellipse(0, y, 150, 30, 0xffffff, h.id === last ? 0.55 : 0.25);
      const spr = heroSprite(this, 0, y, h.id, skinPre(h.id), CS * 1.25); this.heroSprites[h.id] = spr;
      const nm = fitText(txt(this, 0, y - 205, '', 32, h.col, 8), SP - 78, { full: h.name, ellipsis: true, minSize: 22 }), sup = txt(this, 0, y - 172, h.superName, 17, '#ffffff', 5);
      const card = { h, ring, spr, nm, sup };
      // wardrobe: a hanger next to the name, only for heroes that have skins (on top of the carousel for input)
      if (SKINS[h.id]) {
        card.hg = this.add.image(0, y - 207, 'hanger').setScale(0.46);
        this.tweens.add({ targets: card.hg, scale: 0.5, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
        card.hz = this.add.zone(0, y - 207, 64, 64).setInteractive({ useHandCursor: true });
        card.hz.on('pointerdown', (ptr, lx, ly, ev) => { ev && ev.stopPropagation(); if (this.picked) return; SFX.unlock(); SFX.play('click'); this.openWardrobe(h); });
      }
      return card;
    });
    // arrows ‹ › and dots
    const arrow = (dir) => {
      const ax = dir < 0 ? 40 : w - 40, t = txt(this, ax, y - 110, dir < 0 ? '‹' : '›', 74, '#ffd23f', 10);
      const z = this.add.zone(ax, y - 110, 80, 130).setInteractive({ useHandCursor: true });
      z.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); if (this.wardrobe || this.picked) return; SFX.unlock(); SFX.play('click'); this.snapTo(this.idx + dir); });
      return { t, z };
    };
    this.arrows = [arrow(-1), arrow(1)];
    this.dots = HEROES.map((h, i) => this.add.circle(w / 2 + (i - (HEROES.length - 1) / 2) * 26, H - 24, 8, 0xffffff, 1).setStrokeStyle(4, 0x1c1420));
    // drag: only when the press is not on another interactive object (hanger, arrows, wardrobe overlay)
    this.drag = null;
    this.input.on('pointerdown', (ptr, over) => {
      if (this.wardrobe || this.picked || (over && over.length)) return;
      if (this.snapTw) { this.snapTw.stop(); this.snapTw = null; }
      this.drag = { x0: ptr.x, y0: ptr.y, s0: this.scrollX, t0: ptr.downTime || this.time.now, moved: false, lx: ptr.x, lt: this.time.now, v: 0 };
    });
    this.input.on('pointermove', ptr => {
      const d = this.drag; if (!d || !ptr.isDown) return;
      const dx = ptr.x - d.x0; if (Math.abs(dx) > 10) d.moved = true;
      const max = (HEROES.length - 1) * SP; let sx = d.s0 - dx;
      if (sx < 0) sx *= 0.35; else if (sx > max) sx = max + (sx - max) * 0.35;   // rubber band at the ends
      this.scrollX = sx; const now = this.time.now; if (now > d.lt) { d.v = (ptr.x - d.lx) / (now - d.lt); d.lx = ptr.x; d.lt = now; }
    });
    const up = ptr => {
      const d = this.drag; if (!d) return; this.drag = null;
      if (!d.moved) { this.tapAt(ptr.x, ptr.y); return; }
      let i = Math.round(this.scrollX / SP);
      const dx = ptr.x - d.x0, fast = Math.abs(d.v) > 0.5 || (Math.abs(dx) > 40 && this.time.now - d.t0 < 300);
      if (fast && i === Math.round(d.s0 / SP)) i += dx < 0 ? 1 : -1;
      this.snapTo(i);
    };
    this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-LEFT', () => !this.wardrobe && this.snapTo(this.idx - 1));
      this.input.keyboard.on('keydown-RIGHT', () => !this.wardrobe && this.snapTo(this.idx + 1));
      this.input.keyboard.on('keydown-ENTER', () => !this.wardrobe && this.pick(this.idx));
    }
    this.layoutCards();
    // warm up the selected skins in the background
    for (const h of HEROES) { const pre = skinPre(h.id); if (pre !== h.id) ensureSkin(this, pre); }
    const wl = this.walletTxt = gemAmount(this, w - 20, 28 + top, PROG.wallet, 26, '#ffffff', 0, 'right');
    cornerButtons(this, top);
    if (typeof FRIENDS !== 'undefined' && API.on() && typeof arBtn === 'function') arBtn(this, 112, H - 46, tr('Друзі'), () => { if (this.picked || this.wardrobe) return; SFX.play('click'); FRIENDS.open(null); }, { w: 190, h: 56, size: 26, fill: 0x7fd0ff, icon: (sc, x, y) => friendsIcon(sc, x - 2, y + 2, 0.9) });
    // «Арена» (PvP, arena.js): all arenas are open from the start
    if (typeof arBtn === 'function') this.arenaBtn = arBtn(this, w - 112, H - 46, tr('Арена'), () => { if (this.picked || this.wardrobe) return; this.picked = true; store.set('hero', HEROES[this.idx].id); this.scene.start('arenaMenu'); }, { w: 190, h: 56, size: 26, icon: (sc, x, y) => swordsIcon(sc, x - 4, y, 0.42) });
  }
  // place every card by the current scroll: the centred one is full size, neighbours shrink and fade
  layoutCards() {
    const w = this.scale.width, SP = this.sp, n = HEROES.length;
    this.cards.forEach((c, i) => {
      const d = i * SP - this.scrollX, x = w / 2 + d, k = Math.min(1, Math.abs(d) / SP), sc = 1 - 0.22 * k, al = 1 - 0.4 * Math.min(1, Math.abs(d) / (SP * 1.6));
      const near = Math.abs(d) < SP * 0.5;
      c.ring.setPosition(x, c.ring.y).setScale(sc).setAlpha(al);
      if (!c.picking) c.spr.setScale(CS * 1.25 * sc);
      c.spr.setX(x).setAlpha(al);
      const ty = c.spr.y - (c.h.tall || 0) * sc;   // taller heroes (hat) get their labels lifted
      c.nm.setPosition(x, ty - 205 * sc).setScale(sc).setAlpha(al);
      c.sup.setPosition(x, ty - 172 * sc).setScale(sc).setAlpha(al * (near ? 1 : 0.8));
      if (c.hg) {
        const hx = x + (c.nm.width / 2 - 4) * sc + 30 * sc, hy = ty - 207 * sc;
        c.hg.setPosition(hx, hy).setAlpha(near ? 1 : 0).setVisible(near); c.hz.setPosition(hx, hy); if (c.hz.input) c.hz.input.enabled = near && !this.wardrobe;
      }
    });
    const cur = Phaser.Math.Clamp(Math.round(this.scrollX / SP), 0, n - 1);
    this.dots.forEach((dt, i) => dt.setFillStyle(i === cur ? 0xffd23f : 0xffffff, i === cur ? 1 : 0.6).setScale(i === cur ? 1.25 : 1));
    this.arrows[0].t.setAlpha(this.scrollX > SP * 0.3 ? 1 : 0.25); this.arrows[1].t.setAlpha(this.scrollX < (n - 1.3) * SP ? 1 : 0.25);
  }
  snapTo(i) {
    i = Phaser.Math.Clamp(i, 0, HEROES.length - 1); this.idx = i;
    if (this.snapTw) this.snapTw.stop();
    this.snapTw = this.tweens.add({ targets: this, scrollX: i * this.sp, duration: 260, ease: 'Cubic.out', onComplete: () => { this.snapTw = null; } });
  }
  tapAt(px, py) {
    const w = this.scale.width, y = H - TILE * 1.5;
    if (py < y - 260 || py > y + 30) return;
    const i = Math.round((px - w / 2 + this.scrollX) / this.sp);
    if (i < 0 || i >= HEROES.length || Math.abs(px - (w / 2 + i * this.sp - this.scrollX)) > this.sp * 0.45) return;
    if (i === this.idx && Math.abs(this.scrollX - i * this.sp) < 12) this.pick(i);
    else { SFX.unlock(); SFX.play('click'); this.snapTo(i); }
  }
  pick(i) {
    if (this.picked || this.wardrobe) return; this.picked = true;
    const c = this.cards[i], h = c.h; SFX.unlock(); SFX.play('click'); store.set('hero', h.id);
    c.picking = true; c.spr.play(c.spr.heroPre + '_attack'); c.ring.setFillStyle(0xffd23f, 0.8);
    this.time.delayedCall(320, () => this.scene.start('home'));
  }
  update(t) { this.bg[0].tilePositionX = t * 0.004; this.bg[1].tilePositionX = t * 0.01; this.bg[2].tilePositionX = t * 0.025; if (this.cards) this.layoutCards(); }
  openWardrobe(h) {
    if (this.wardrobeHero !== h) this.wdScroll = null;   // reopening the same hero (after buying / picking) keeps the scroll
    this.closeWardrobe(); this.wardrobeHero = h;
    const w = this.scale.width, skins = SKINS[h.id]; if (!skins) return;
    const objs = this.wardrobe = [];
    const gemCard = sk => !skinOpen(sk) && SHOP.gemPrice(sk) > 0;   // first skin: Stars or diamonds, two buttons
    const gemRow = skins.some(gemCard);
    const shop = gemRow || skins.some(sk => !skinOpen(sk) && (SHOP.canBuy(sk.pre) || sk.paid));   // a price row is shown on some card
    const secretHint = skins.some(sk => sk.secret && !skinOpen(sk));
    const ov = this.add.rectangle(0, 0, w, H, 0x1c1420, 0.72).setOrigin(0).setInteractive().setDepth(200);
    ov.on('pointerdown', () => { if (!this.buying) this.closeWardrobe(); }); objs.push(ov);
    // cards shrink to fit up to ~5 skins; more than that keep a readable width and the row scrolls sideways
    const n = skins.length, gap = n > 3 ? 14 : 30, avail = w - 2 * sideInset() - 100, cw = Math.min(210, Math.max(176, Math.floor((avail - gap * (n - 1)) / n))), k = cw / 210;
    const rowW = n * cw + (n - 1) * gap, tw = Math.min(rowW, avail), scrolls = rowW > tw + 1;
    const ch = gemRow ? 368 : shop ? 320 : 300, py = gemRow ? 302 : shop ? 292 : 290;
    const pTop = gemRow ? 40 : shop ? 50 : 60, pH = gemRow ? 492 : shop ? 470 : 440;
    const panel = this.add.graphics().setDepth(201);
    panel.fillStyle(0x2c2238, 0.97); panel.fillRoundedRect(w / 2 - tw / 2 - 30, pTop, tw + 60, pH, 22); panel.lineStyle(5, 0xffd23f, 1); panel.strokeRoundedRect(w / 2 - tw / 2 - 30, pTop, tw + 60, pH, 22);
    const pz = this.add.zone(w / 2, pTop + pH / 2, tw + 60, pH).setInteractive().setDepth(201); pz.on('pointerdown', (p, lx, ly, ev) => ev && ev.stopPropagation());
    objs.push(panel, pz, txt(this, w / 2, pTop + 38, tr('Скіни: ') + h.name, 32, h.col, 8).setDepth(202));
    if (secretHint) objs.push(txt(this, w / 2, pTop + pH - 32, tr('Перший скін можна відкрити безкоштовно: переможи Темного лицаря'), 16, '#c9bede', 5).setDepth(202));
    const cx0 = w / 2 - tw / 2 + cw / 2, before = new Set(this.children.list);
    skins.forEach((sk, i) => {
      const cx = cx0 + i * (cw + gap), open = skinOpen(sk), sel = skinPre(h.id) === sk.pre, buy = !open && SHOP.canBuy(sk.pre), gc = gemCard(sk);
      const lift = gc ? -20 : 0;   // the two-button card moves the hero and name up
      const g = this.add.graphics().setDepth(202);
      g.fillStyle(sel ? 0x5a4520 : open ? 0x3a2e4a : 0x2a2236, 1); g.fillRoundedRect(cx - cw / 2, py - ch / 2, cw, ch, 16);   // locked: slightly dimmer card
      g.lineStyle(sel ? 6 : 3, sel ? 0xffd23f : buy || gc ? 0xb89a3a : 0x8a7aa0, 1); g.strokeRoundedRect(cx - cw / 2, py - ch / 2, cw, ch, 16);
      g.fillStyle(0xffffff, 0.12); g.fillEllipse(cx, py + lift + (buy || gc ? 60 : 70), 140 * k, 24);
      objs.push(g);
      const sy = py + lift + (buy || gc ? 62 : 72);
      // locked skins stay in full colour (you see what you buy); a lock badge sits in the card corner
      const spr = this.add.sprite(cx, sy, h.id + '_idle').setOrigin(0.5, 335 / 350).setScale(CS * 1.05 * Math.max(0.72, k)).setDepth(203).play(h.id + '_idle');
      if (sk.pre !== h.id) { spr.setVisible(skinReady(this, sk.pre)); ensureSkin(this, sk.pre, () => { if (spr.active) { spr.setTexture(sk.pre + '_idle'); spr.play(sk.pre + '_idle'); spr.setVisible(true); } }); }
      const fit = (t, max) => { if (t.width > max) t.setScale(max / t.width); return t; };
      objs.push(spr, fit(txt(this, cx, py + lift + (buy || gc ? 90 : 100), sk.name, 22, open ? '#ffffff' : '#e6def2', 6).setDepth(203), cw - 10));
      const lock = () => this.add.image(cx + cw / 2 - 24 * Math.max(0.8, k), py - ch / 2 + 74, 'lock').setScale(0.72 * Math.max(0.8, k)).setDepth(204);
      if (gc) {   // «⭐ 5» Купити (Telegram Stars) + «◆ 300» За діаманти
        const bw = Math.min(164, cw - 16);
        objs.push(lock(), ...(SHOP.price(sk.pre) ? this.priceTag(cx, py - ch / 2 + 26, SHOP.price(sk.pre)) : []));
        if (buy) objs.push(...this.buyButton(cx, py + 112, h, sk, spr, bw));
        else objs.push(fit(txt(this, cx, py + 112, sk.paid ? tr('Купити можна в Telegram') : tr('Переможи Темного лицаря'), 15, '#ffd23f', 4).setDepth(203), cw - 12));
        objs.push(...this.gemButton(cx, py + 158, h, sk, bw));
      } else if (buy) objs.push(lock(), ...this.priceTag(cx, py - ch / 2 + 26, SHOP.price(sk.pre)), ...this.buyButton(cx, py + 132, h, sk, spr, Math.min(164, cw - 16)));
      else if (!open && sk.paid) objs.push(lock(), ...(SHOP.price(sk.pre) ? this.priceTag(cx, py - ch / 2 + 26, SHOP.price(sk.pre)) : []), fit(txt(this, cx, py + 128, tr('Купити можна в Telegram'), 15, '#ffd23f', 4).setDepth(203), cw - 12));
      else if (!open) objs.push(lock(), fit(txt(this, cx, py + 128, tr('Переможи Темного лицаря'), 15, '#ffd23f', 4).setDepth(203), cw - 12));
      else if (sel) objs.push(txt(this, cx, py + 128, tr('✓ Обрано'), 18, '#ffd23f', 5).setDepth(203));
      const z = this.add.zone(cx, py, cw, ch).setInteractive({ useHandCursor: open }).setDepth(205);
      z.on('pointerdown', (p, lx, ly, ev) => ev && ev.stopPropagation());
      z.on('pointerup', (p, lx, ly, ev) => {   // on release, so a sideways drag through the row doesn't pick a skin
        ev && ev.stopPropagation();
        if (this.buying || p.getDistance() > 12) return;   // a drag through the scrolling row, not a tap
        if (!open) { SFX.play('hurt'); this.tweens.add({ targets: spr, x: { from: cx - 6, to: cx + 6 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => spr.setX(cx) }); return; }
        SFX.play('click'); this.equipSkin(h, sk); this.openWardrobe(h);
      });
      objs.push(z);
    });
    if (scrolls) this.wardrobeScroll(objs, before, cw, gap, rowW, tw, pTop, pH, skins.findIndex(sk => skinPre(h.id) === sk.pre));
    const xb = txt(this, w / 2 + tw / 2 + 8, pTop + 22, '✕', 34, '#ffffff', 7).setDepth(206);
    const xz = this.add.zone(xb.x, xb.y, 70, 70).setInteractive({ useHandCursor: true }).setDepth(206);
    xz.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); if (this.buying) return; SFX.play('click'); this.closeWardrobe(); });
    objs.push(xb, xz);
  }
  equipSkin(h, sk) {
    setSkin(h.id, sk.id);
    const ms = this.heroSprites[h.id]; const swap = () => { if (ms.active) { ms.heroPre = sk.pre; ms.setTexture(sk.pre + '_idle'); ms.play(sk.pre + '_attack'); ms.once('animationcomplete', () => ms.play(sk.pre + '_idle')); } };
    if (sk.pre === h.id) swap(); else ensureSkin(this, sk.pre, swap);
  }
  // «⭐ 25»: a Telegram Stars price pill at the top of a card
  priceTag(x, y, price) {
    const t = this.add.text(0, 0, String(price), { fontFamily: FONT, fontSize: 24, fontStyle: '900', color: '#1c1420' }).setOrigin(0, 0.5).setDepth(207);
    const bw = t.width + 56, g = this.add.graphics().setDepth(206);
    g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - bw / 2 + 3, y - 17 + 4, bw, 34, 17);
    g.fillStyle(0xfff3c0, 1); g.fillRoundedRect(x - bw / 2, y - 17, bw, 34, 17); g.lineStyle(3, 0x1c1420, 1); g.strokeRoundedRect(x - bw / 2, y - 17, bw, 34, 17);
    const st = this.add.star(x - bw / 2 + 22, y, 5, 6, 13, 0xffb400).setStrokeStyle(2.5, 0x1c1420).setDepth(207);
    t.setPosition(x - bw / 2 + 40, y + 1);
    return [g, st, t];
  }
  buyButton(x, y, h, sk, spr, bw = 164) {
    const bh = 44, g = this.add.graphics().setDepth(206);
    const draw = (col, dy) => { g.clear(); g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - bw / 2 + 3, y - bh / 2 + 5, bw, bh, 14); g.fillStyle(col, 1); g.fillRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); g.lineStyle(4, 0x1c1420, 1); g.strokeRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); };
    draw(0xffd23f, 0);
    const t = this.add.text(x, y + 1, tr('Купити'), { fontFamily: FONT, fontSize: bw < 130 ? 20 : 24, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5).setDepth(207);
    const z = this.add.zone(x, y, bw, bh + 10).setInteractive({ useHandCursor: true }).setDepth(208);
    z.on('pointerdown', (p, lx, ly, ev) => ev && ev.stopPropagation());
    z.on('pointerup', (p, lx, ly, ev) => {   // on release: a drag through the scrolling row must not buy
      ev && ev.stopPropagation();
      if (this.buying || p.getDistance() > 12) return;   // a drag through the scrolling row, not a tap
      SFX.unlock(); SFX.play('click'); this.buying = true; draw(0xc9a02a, 3); t.setText(tr('Чекаю...')).setY(y + 4);
      SHOP.buy(sk.pre, res => {
        this.buying = false;
        if (!this.sys.isActive()) return;
        if (res === 'paid') {
          SFX.play('win'); this.equipSkin(h, sk); this.openWardrobe(h); this.cameras.main.flash(250, 255, 240, 160);
          this.wardrobeToast(tr('Новий скін: ') + sk.name + '!', '#ffd23f');
          return;
        }
        if (this.wardrobe) this.openWardrobe(h);
        this.wardrobeToast(res === 'cancelled' ? tr('Покупку скасовано') : res === 'slow' ? tr('Оплата пройшла! Скін з\'явиться за хвилинку') : tr('Не вийшло оплатити. Спробуй ще раз'), res === 'cancelled' ? '#ffffff' : '#ff9a8a');
      });
    });
    return [g, t, z];
  }
  // «◆ 300 / За діаманти»: unlock a skin for the client-side diamond wallet; dimmed with «Ще N ◆» when it is not enough
  gemButton(x, y, h, sk, bw = 164) {
    const price = SHOP.gemPrice(sk), can = PROG.wallet >= price, bh = 48, g = this.add.graphics().setDepth(206);
    const draw = (col, dy) => { g.clear(); g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - bw / 2 + 3, y - bh / 2 + 5, bw, bh, 14); g.fillStyle(col, 1); g.fillRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); g.lineStyle(4, 0x1c1420, 1); g.strokeRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); };
    draw(can ? 0x6fe6ff : 0x5d5670, 0);
    const fit = (t, max) => { if (t.width > max) t.setScale(max / t.width); return t; };
    const t1 = fit(this.add.text(x, y - 11, can ? tr('За діаманти') : tr('Ще ') + (price - PROG.wallet), { fontFamily: FONT, fontSize: 15, fontStyle: '900', color: can ? '#1c1420' : '#ffb4a8' }).setOrigin(0.5).setDepth(207), bw - 14);
    // the price: the blue diamond picture + number
    const t2 = this.add.text(x, y + 10, String(price), { fontFamily: FONT, fontSize: bw < 130 ? 20 : 22, fontStyle: '900', color: can ? '#1c1420' : '#a99fbd' }).setOrigin(0.5).setDepth(207);
    const gi = this.add.image(0, y + 10, 'diamond').setScale(0.3).setDepth(207); if (!can) gi.setAlpha(0.6);
    { const tot = 22 + 4 + t2.width; gi.setX(x - tot / 2 + 11); t2.setX(x - tot / 2 + 26 + t2.width / 2); }
    if (!can) g.setAlpha(0.85);
    const z = this.add.zone(x, y, bw, bh + 6).setInteractive({ useHandCursor: can }).setDepth(208);
    z.on('pointerdown', (p, lx, ly, ev) => ev && ev.stopPropagation());
    z.on('pointerup', (p, lx, ly, ev) => {
      ev && ev.stopPropagation();
      if (this.buying || p.getDistance() > 12) return;   // a drag through the scrolling row, not a tap
      SFX.unlock();
      if (PROG.wallet < price) { SFX.play('hurt'); this.tweens.add({ targets: [g, t1, t2, gi], x: '+=5', duration: 60, yoyo: true, repeat: 2 }); return; }
      SFX.play('click'); this.gemConfirm(h, sk, price);
    });
    return [g, t1, t2, gi, z];
  }
  gemConfirm(h, sk, price) {
    const w = this.scale.width, objs = [], D = 230; this.buying = true;
    const close = () => { objs.forEach(o => o.destroy()); this.buying = false; };
    const bl = this.add.rectangle(0, 0, w, H, 0x1c1420, 0.6).setOrigin(0).setInteractive().setDepth(D);
    bl.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); });
    const pw = 420, ph = 220, px = w / 2 - pw / 2, py = H / 2 - ph / 2, pg = this.add.graphics().setDepth(D + 1);
    pg.fillStyle(0x1c1420, 1); pg.fillRoundedRect(px + 4, py + 6, pw, ph, 22);
    pg.fillStyle(0x2c2238, 1); pg.fillRoundedRect(px, py, pw, ph, 22); pg.lineStyle(5, 0x6fe6ff, 1); pg.strokeRoundedRect(px, py, pw, ph, 22);
    // «Купити за 💎 600?» and «у тебе 💎 1478» with the real diamond picture
    const q1 = txt(this, 0, py + 50, tr('Купити за'), 32, '#ffffff', 8).setOrigin(0, 0.5).setDepth(D + 2), qa = gemAmount(this, 0, py + 50, price, 32, '#ffffff', D + 2, 'left');
    const q2 = txt(this, 0, py + 50, '?', 32, '#ffffff', 8).setOrigin(0, 0.5).setDepth(D + 2), qw = q1.width + 10 + (32 * 1.05 + 6 + qa.width) + 4 + q2.width, qx = w / 2 - qw / 2;
    q1.setX(qx); qa.gemIcon.setX(qx + q1.width + 10 + 17); qa.setX(qx + q1.width + 10 + 32 * 1.05 + 6); q2.setX(qa.x + qa.width + 4);
    const h1 = txt(this, 0, py + 92, sk.name + '   ' + tr('у тебе'), 18, '#9ff6ff', 5).setOrigin(0, 0.5).setDepth(D + 2), ha = gemAmount(this, 0, py + 92, PROG.wallet, 18, '#9ff6ff', D + 2, 'left');
    const hw2 = h1.width + 8 + 18 * 1.05 + 6 + ha.width, hx = w / 2 - hw2 / 2; h1.setX(hx); ha.gemIcon.setX(hx + h1.width + 8 + 9.5); ha.setX(hx + h1.width + 8 + 18 * 1.05 + 6);
    objs.push(bl, pg, q1, qa, qa.gemIcon, q2, h1, ha, ha.gemIcon);
    const btn = (bx, label, col, cb) => {
      const bw = 150, bh = 52, g = this.add.graphics().setDepth(D + 2), by = py + ph - 52;
      const draw = dy => { g.clear(); g.fillStyle(0x1c1420, 1); g.fillRoundedRect(bx - bw / 2 + 3, by - bh / 2 + 5, bw, bh, 14); g.fillStyle(col, 1); g.fillRoundedRect(bx - bw / 2, by - bh / 2 + dy, bw, bh, 14); g.lineStyle(4, 0x1c1420, 1); g.strokeRoundedRect(bx - bw / 2, by - bh / 2 + dy, bw, bh, 14); };
      draw(0);
      const t = this.add.text(bx, by + 1, label, { fontFamily: FONT, fontSize: 26, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5).setDepth(D + 3);
      const z = this.add.zone(bx, by, bw, bh + 8).setInteractive({ useHandCursor: true }).setDepth(D + 4);
      z.on('pointerdown', (p, lx, ly, ev) => { ev && ev.stopPropagation(); draw(3); t.setY(by + 4); cb(); });
      objs.push(g, t, z);
    };
    btn(w / 2 - 92, tr('Так'), 0x7ddc5a, () => {
      close();
      if (PROG.wallet < price || skinOpen(sk)) { if (this.wardrobe) this.openWardrobe(h); return; }
      PROG.wallet -= price; PROG.gemsSpent = (PROG.gemsSpent || 0) + price; PROG.gemSkins[sk.pre] = 1; saveProg();
      SHOP.gemUnlock(sk.pre);   // server record; retried on the next sync if offline
      if (this.walletTxt && this.walletTxt.active) this.walletTxt.setAmount(PROG.wallet);
      SFX.play('win'); this.equipSkin(h, sk); this.openWardrobe(h); this.cameras.main.flash(250, 255, 240, 160);
      this.wardrobeToast(tr('Новий скін: ') + sk.name + '!', '#ffd23f');
    });
    btn(w / 2 + 92, tr('Ні'), 0xff8a7a, () => { SFX.play('click'); close(); });
    this.onTop(objs);
  }
  // things over a scrolling skins row (the confirm box, toasts) go on a camera above the cards' camera
  onTop(list) {
    if (!this.wdCam) return;
    if (!this.wdTop) { this.wdTop = this.cameras.add(0, 0, this.scale.width, H); this.topSet = new Set(); }
    list.forEach(o => this.topSet.add(o));
    this.wdTop.ignore(this.children.list.filter(o => !this.topSet.has(o))); this.cameras.main.ignore(list); this.wdCam.ignore(list);
  }
  wardrobeToast(s, color) {
    const t = txt(this, this.scale.width / 2, H / 2, s, 28, color, 9).setDepth(220).setAlpha(0); this.onTop([t]);
    this.tweens.add({ targets: t, alpha: 1, y: H / 2 - 20, duration: 220, hold: 1600, yoyo: true, onComplete: () => t.destroy() });
  }
  // a long row of skins: the cards live on their own camera over the panel and scroll with a finger drag / mouse wheel;
  // soft ◀ ▶ chevrons on the edges show there is more
  wardrobeScroll(objs, before, cw, gap, rowW, tw, pTop, pH, selIdx) {
    const w = this.scale.width, vx = w / 2 - tw / 2 - 8, vy = pTop + 64, vw = tw + 16, vh = pH - 70, max = rowW - tw;
    const cards = this.children.list.filter(o => !before.has(o));
    const cam = this.cameras.add(vx, vy, vw, vh).setScroll(vx, vy);
    cam.ignore(this.children.list.filter(o => !cards.includes(o))); this.cameras.main.ignore(cards);
    let sc = this.wdScroll != null ? this.wdScroll : Phaser.Math.Clamp(selIdx * (cw + gap) - tw / 2 + cw / 2, 0, max), d = null;
    const chev = this.add.graphics().setDepth(209); objs.push(chev); this.cameras.main.ignore(chev);   // drawn by the card camera, on top of the cards
    const set = v => { sc = this.wdScroll = Phaser.Math.Clamp(v, 0, max); cam.setScroll(vx + sc, vy);
      chev.clear(); for (const [on, x, dir] of [[sc > 2, vx + sc + 18, -1], [sc < max - 2, vx + sc + vw - 18, 1]]) if (on) {
        const y = vy + vh / 2; chev.fillStyle(0x1c1420, 0.75); chev.fillCircle(x, y, 20); chev.fillStyle(0xffd23f, 1); chev.fillTriangle(x + dir * 9, y, x - dir * 5, y - 10, x - dir * 5, y + 10); } };
    set(sc);
    // the cards swallow pointerdown/up, so the drag is read from pointermove alone (downX = where the finger landed)
    const move = p => {
      if (!p.isDown) { d = null; return; }
      if (!d || d.t !== p.downTime) { d = p.downX > vx && p.downX < vx + vw && p.downY > vy && p.downY < vy + vh ? { t: p.downTime, x: p.downX, s: sc } : { t: p.downTime, off: true }; }
      if (!d.off && Math.abs(p.x - d.x) > 10) set(d.s - (p.x - d.x));
    };
    const wheel = (p, o, dx, dy) => set(sc + (Math.abs(dx) > Math.abs(dy) ? dx : dy));
    this.input.on('pointermove', move); this.input.on('wheel', wheel);
    this.wdCam = cam;
    this.wdCleanup = () => { this.input.off('pointermove', move); this.input.off('wheel', wheel); this.cameras.remove(cam); this.wdCam = null; if (this.wdTop) { this.cameras.remove(this.wdTop); this.wdTop = null; } };
  }
  closeWardrobe() { if (this.wdCleanup) { this.wdCleanup(); this.wdCleanup = null; } if (this.wardrobe) { this.wardrobe.forEach(o => o.destroy()); this.wardrobe = null; } }
}

// a number with the real blue diamond in front (kids tell diamonds from ⭐ Stars by the picture, not by a ◆ sign)
function gemAmount(scene, x, y, n, size, color, depth = 0, align = 'center') {
  const t = txt(scene, 0, y, String(n), size, color, Math.max(4, size / 4)).setOrigin(0, 0.5).setDepth(depth);
  const ic = scene.add.image(0, y, 'diamond').setScale(size / 64).setDepth(depth), iw = size * 1.05, tot = iw + 6 + t.width;
  const left = align === 'right' ? x - tot : align === 'left' ? x : x - tot / 2;
  ic.setX(left + iw / 2); t.setX(left + iw + 6);
  t.gemIcon = ic; t.setAmount = v => { t.setText(String(v)); if (align === 'right') { const tt = iw + 6 + t.width; ic.setX(x - tt + iw / 2); t.setX(x - tt + iw + 6); } return t; };
  return t;
}

// ---------------- world map ----------------
class WorldMap extends Phaser.Scene {
  constructor() { super('map'); }
  init(d) { this.heroId = (d && d.hero) || store.get('hero') || 'sava'; this.pageReq = d && d.page != null ? d.page : null; }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20);
    SFX.playMusic(this, 'music_menu');
    // worlds of 5 levels each, one page per world; a world opens when the last level of the previous one is beaten
    const isOpen = L => L && L.ready && L.id <= PROG.unlocked;
    const lastOpen = LEVELS.reduce((a, L, i) => (isOpen(L) ? i : a), 0), si = LEVELS.findIndex(L => L.id === +store.get('mapSel'));
    const pages = Math.ceil(LEVELS.length / 5);
    this.selI = si >= 0 && isOpen(LEVELS[si]) ? si : lastOpen;
    const page = this.page = Math.max(0, Math.min(pages - 1, this.pageReq != null ? this.pageReq : Math.floor(this.selI / 5)));
    const p0 = page * 5, lv = LEVELS.slice(p0, p0 + 5), locked = !isOpen(lv[0]);
    if (Math.floor(this.selI / 5) !== page) { const o = lv.reduce((a, L, k) => (isOpen(L) ? p0 + k : a), -1); this.selI = o >= 0 ? o : p0; }
    this.bd = levelBackdrop(this, LEVELS[this.selI].id, { ground: 1, shade: locked ? 0.5 : 0.2 });
    if (typeof loadWorldArt === 'function') loadWorldArt(this, lv.map(L => L.id), () => { if (!this.sys.isActive() || !this.bd.cur) return; const id = this.bd.lvl(); this.bd.cur.destroy(); this.bd.cur = drawLevelBackdrop(this, id, { ground: 1 }); this.bd.cur.lvl = id; this.bd.update(this.time.now); });
    const W = WORLDS[page] || { name: '' };
    fitW(txt(this, w / 2, 50 + top, pages > 1 ? tr('Світ {0}: {1}', page + 1, W.name) : tr('КАРТА СВІТУ'), 42, '#ffd23f', 11), w - 300);
    const back = txt(this, 30, 50 + top, '◀\uFE0E', 34, '#ffffff', 7).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => { SFX.play('click'); this.scene.start('home'); });
    this.add.image(w - 96, 50 + top, 'diamond').setScale(0.36);
    txt(this, w - 76, 50 + top, String(PROG.wallet), 26, '#ffffff', 6).setOrigin(0, 0.5);
    // page arrows on the sides
    const arrow = (x, dir) => {
      const c = this.add.circle(x, 300, 30, 0x1c1420, 0.55).setStrokeStyle(4, 0xffffff, 0.8).setInteractive({ useHandCursor: true }).setDepth(5);
      txt(this, x + dir * 2, 300, dir > 0 ? '▶\uFE0E' : '◀\uFE0E', 26, '#ffffff', 0).setDepth(6);
      c.on('pointerdown', () => { SFX.play('click'); this.scene.restart({ hero: this.heroId, page: page + dir }); });
    };
    const sx = sideInset();
    // swipe left/right anywhere on the map flips the world page (the arrows stay too)
    this.input.on('pointerdown', ptr => { this.sw = { x: ptr.x, y: ptr.y }; });
    this.input.on('pointerup', ptr => {
      const s0 = this.sw; this.sw = null; if (!s0 || this.going) return;
      const dx = ptr.x - s0.x, dy = ptr.y - s0.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const np = page + (dx < 0 ? 1 : -1); if (np < 0 || np >= pages) return;
      SFX.play('click'); this.scene.restart({ hero: this.heroId, page: np });
    });
    if (page > 0) arrow(34 + sx, -1);
    if (page < pages - 1) arrow(w - 34 - sx, 1);
    // path
    const n = lv.length, x0 = (page > 0 ? 140 : 120) + sx, x1 = w - (page < pages - 1 ? 150 : 110) - sx, pts = this.pts = [];
    lv.forEach((L, i) => { pts[p0 + i] = { x: x0 + (x1 - x0) * i / Math.max(1, n - 1), y: 300 + (i % 2 ? -70 : 40) }; });
    const g = this.add.graphics(); g.lineStyle(10, 0x1c1420, 0.5);
    for (let i = p0; i < p0 + n - 1; i++) { const a = pts[i], b = pts[i + 1]; for (let k = 0; k < 10; k += 2) { const t0 = k / 10, t1 = (k + 1) / 10; g.lineBetween(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0, a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1); } }
    this.selRing = this.add.circle(0, 0, 58, 0xffffff, 0.22).setStrokeStyle(5, 0xffffff, 0.9).setVisible(!locked);
    this.tweens.add({ targets: this.selRing, scale: 1.1, alpha: 0.7, yoyo: true, repeat: -1, duration: 520, ease: 'Sine.inOut' });
    lv.forEach((L, k) => {
      const i = p0 + k, p = pts[i], open = isOpen(L), st = PROG.stars[L.id] || 0, boss = (k === n - 1);
      const c = this.add.circle(p.x, p.y, 46, open ? (boss ? 0xff8a5a : 0xffd23f) : 0x6a6280).setStrokeStyle(6, 0x1c1420);
      txt(this, p.x, p.y, open ? String(L.id) : '🔒\uFE0E', open ? 40 : 30, open ? '#1c1420' : '#ffffff', open ? 0 : 5);
      fitW(txt(this, p.x, p.y + 70, L.name, 20, open ? '#ffffff' : '#d0c8e0', 6), 190);
      if (boss && page > 0) txt(this, p.x + 40, p.y - 40, '👑\uFE0E', 26, '#ffd23f', 0);
      if (!L.ready) txt(this, p.x, p.y + 98, tr('Скоро'), 17, '#ffd23f', 5);
      else {
        for (let q = 0; q < 3; q++) this.add.star(p.x - 30 + q * 30, p.y - 64, 5, 7, 15, q < st ? 0xffd23f : 0x3a3048).setStrokeStyle(3, 0x1c1420);
        if (PROG.times[L.id]) txt(this, p.x, p.y + 96, '⏱\uFE0E ' + fmtTime(PROG.times[L.id]), 18, '#ffe9a0', 5);
        if (PROG.medals[L.id]) { makeMedalTexture(this); this.add.image(p.x + 54, p.y + 95, MEDALS[PROG.medals[L.id]].key).setScale(0.3); }
      }
      if (open) {
        c.setInteractive({ useHandCursor: true });
        this.tweens.add({ targets: c, scale: 1.08, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });
        // first tap picks the level (hero walks there, the world behind changes), a tap on the picked one plays it
        c.on('pointerdown', () => { SFX.play('click'); if (this.selI === i) this.play(); else this.select(i); });
      }
    });
    if (locked) {
      const pn = txt(this, w / 2, 112, tr('🔒\uFE0E Пройди світ {0}, щоб відкрити', page), 24, '#ffffff', 7).setDepth(10);
      fitW(pn, w - 140);
    }
    if (page === 0) this.skinBadges(pts[4]);
    this.locked = locked;
    if (API.on()) button(this, w - 130, H - 52, tr('🏆\uFE0E Рекорди'), () => { SFX.play('click'); this.scene.start('records', { level: LEVELS[this.selI].id, hero: this.heroId, from: 'map' }); }, 220);
    else txt(this, w - 20, H - 40, tr('Таблиця рекордів скоро'), 18, '#ffe9a0', 5).setOrigin(1, 0.5);
    this.playB = button(this, Math.min(w / 2, w - 390), H - 52, tr('Грати ▶\uFE0E'), () => { SFX.play('click'); this.play(); }, 200);
    if (API.on() && typeof COOP !== 'undefined') { const cb = button(this, 130, H - 52, tr('🤝\uFE0E Разом'), () => { if (this.locked) return; SFX.play('click'); COOP.menu(this, LEVELS[this.selI].id, this.heroId); }, 200); if (this.locked) cb.setAlpha(0.4); }
    const cur = pts[this.selI];
    this.hero = heroSprite(this, cur.x + 70, cur.y + 46, this.heroId, skinPre(this.heroId), CS * 0.8).setVisible(!locked);
    if (locked) this.playB.setAlpha(0.4);
    this.select(this.selI, true);
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ENTER', () => this.play());
      const step = dir => { for (let j = this.selI + dir; j >= p0 && j < p0 + n; j += dir) if (isOpen(LEVELS[j])) return this.select(j); };
      this.input.keyboard.on('keydown-LEFT', () => step(-1)); this.input.keyboard.on('keydown-RIGHT', () => step(1));
    }
    this.going = false;
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart());
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  // over the Castle: the secret skins this level unlocks (a lock until it is beaten); after the win a tap replays the finale
  skinBadges(cp) {
    const won = !!PROG.stars[5], man = this.cache.json.get('man') || {}, pres = Object.values(SECRET_PRE), y = cp.y - 122;
    pres.forEach((pre, q) => {
      const x = cp.x + (q - (pres.length - 1) / 2) * 52, k = pre + '_idle';
      const bg = this.add.circle(x, y, 23, won ? 0xffd23f : 0x3a3048).setStrokeStyle(4, 0x1c1420);
      const put = () => {
        if (!this.sys || !this.sys.isActive() || !this.textures.exists(k)) return;
        const fr = this.textures.getFrame(k, 0), hx = fr.width * 0.505, hy = fr.height * 0.43, hs = fr.height * 0.36;   // the head sits here in every 410x350 idle frame
        const img = this.add.image(x, y, k, 0).setOrigin(hx / fr.width, hy / fr.height).setCrop(hx - hs / 2, hy - hs / 2, hs, hs).setScale(46 / hs);
        const mk = this.make.graphics({ add: false }); mk.fillStyle(0xffffff); mk.fillCircle(x, y, 21); img.setMask(mk.createGeometryMask());
        if (!won) img.setTint(0x6a6280);
        this.add.circle(x, y, 23).setStrokeStyle(4, 0x1c1420);
        if (!won) txt(this, x + 16, y + 16, '🔒\uFE0E', 14, '#ffffff', 4);
      };
      if (this.textures.exists(k)) put(); else if (man[k]) { this.load.spritesheet(k, `assets/${k}.png?v=${VER}`, { frameWidth: man[k].fw, frameHeight: man[k].fh }); this.load.once('filecomplete-spritesheet-' + k, put); if (!this.load.isLoading()) this.load.start(); }
      if (won) { bg.setInteractive({ useHandCursor: true }); bg.on('pointerdown', () => { SFX.play('click'); this.scene.start('finale', { hero: this.heroId, world: 1 }); }); }
    });
  }
  select(i, instant) {
    const p = this.pts[i], L = LEVELS[i]; this.selI = i; store.set('mapSel', L.id);
    this.selRing.setPosition(p.x, p.y); this.bd.set(L.id);
    if (instant) return;
    if (this.heroTw) this.heroTw.stop();
    const h = this.hero, tx = p.x + 70, ty = p.y + 46, x0 = h.x, y0 = h.y;
    if (h.heroPre && this.anims.exists(h.heroPre + '_run')) h.play(h.heroPre + '_run');
    h.setFlipX(tx < h.x);
    this.heroTw = this.tweens.addCounter({ from: 0, to: 1, duration: 380, ease: 'Sine.inOut',
      onUpdate: tw => { const k = tw.getValue(); h.x = x0 + (tx - x0) * k; h.y = y0 + (ty - y0) * k - Math.sin(k * Math.PI) * 40; },
      onComplete: () => { h.setPosition(tx, ty).setFlipX(false); if (h.heroPre && this.anims.exists(h.heroPre + '_idle')) h.play(h.heroPre + '_idle'); } });
  }
  play() {
    if (this.going || this.locked) return; this.going = true;
    const L = LEVELS[this.selI]; store.set('mapSel', L.id);
    this.cameras.main.fadeOut(200); this.time.delayedCall(220, () => this.scene.start('game', { hero: this.heroId, level: L.id }));
  }
  update(t) { this.bd.update(t); }
}

// ---------------- the level ----------------
class Game extends Phaser.Scene {
  constructor() { super('game'); }
  init(d) {
    if (d && d.level && !d.coop) store.set('lastLv', d.level);   // for «Продовжити»
    this.heroId = d.hero || 'sava'; this.levelId = d.level || 1; this.bannerN = 0; this.coop = d.coop || null; this.ko = false; this.nextWait = null;
    // the scene object is reused between runs: clear per-run state so a quit mid-boss or a replay starts clean
    this.bossOn = false; this.king = null; this.bossUI = null; this.arenaWalls = null; this.wallCol = null; this.pillars = [];
    if (typeof resetModeState === 'function') resetModeState(this);
    this.floorTiles = []; this.fireSpawners = []; this.miniShocks = []; this.shocks = []; this.summoned = []; this.respawning = false; this.endX = 0; this.goal = null; this.chicken = null;
  }
  preload() { const LV = LVL[this.levelId]; if (LV && LV.preload) LV.preload(this); }
  create() {
    const LV = this.LV = LVL[this.levelId] || LVL[1]; if (LV.prepare) LV.prepare(this); const L = this.L = LV.build();
    this.physics.world.gravity.y = GRAV;
    this.physics.world.setBounds(0, 0, L.W * TILE, WORLD_H + 400);
    this.bg = bgLayers(this, this.levelId);
    // tiles
    this.solids = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < L.W; x++) {
      const c = L.grid[y][x], px = x * TILE, py = y * TILE;
      if (c === '#') { const top = y === 0 || L.grid[y - 1][x] !== '#'; this.solids.create(px + TILE / 2, py + TILE / 2, LV.tiles['#'][top ? 0 : 1]).setDisplaySize(TILE, TILE).refreshBody(); }
      else if (c === '=' || c === 'S' || c === 'D' || c === 'H' || c === 'C' || c === 'K' || c === 'I' || c === 'G') { const t = this.solids.create(px + TILE / 2, py + TILE / 2, LV.tiles[c]).setDisplaySize(TILE, TILE).refreshBody(); if (c === 'D') (this.floorTiles = this.floorTiles || []).push(t); if (c === 'I' || c === 'G') (this.tileAt = this.tileAt || {})[x + ',' + y] = t; }
      else if (c === 'R') { const t = this.solids.create(px + TILE / 2, py + TILE / 2, null).setVisible(false); t.body.setSize(TILE, TILE); t.refreshBody(); }
      else if (c === 'L' || c === 'W') {
        const top = L.grid[y - 1][x] !== c;
        const lv = LV.lava || ['tile_lava', 'lava'];
        const s = this.add.sprite(px + TILE / 2, py + TILE / 2 + (top ? 10 : 0), c === 'L' ? lv[0] : LV.water[0]).setDisplaySize(TILE, TILE).setDepth(5);
        if (top) s.play(c === 'L' ? lv[1] : LV.water[1]); else s.setFrame(0);
        if (top) { const hz = this.hazards.create(px + TILE / 2, py + TILE / 2 + 22, null).setVisible(false); hz.body.setSize(TILE, TILE); hz.kind = c; }
      }
    }
    const inArena = c => L.arena && c >= L.arena.x0 && c <= L.arena.x1;   // arena islands can be smashed: no fixed outline for them
    solidEdges(this, this.levelId, (c, r) => c >= 0 && c < L.W && isSolid(L.grid[r][c]) && !'IRG'.includes(L.grid[r][c]) && !(L.grid[r][c] === '=' && inArena(c)) && L.grid[r][c], 0, L.W - 1);
    // entities
    this.mobs = this.physics.add.group(); this.dias = this.physics.add.staticGroup(); this.checks = []; this.chests = this.physics.add.staticGroup();
    this.totalGems = L.ents.filter(e => e.type === 'd').length;
    let start = { x: 3 * TILE, y: 9 * TILE };
    for (const [ei, e] of L.ents.entries()) {
      const x = e.x * TILE + TILE / 2, y = e.row * TILE;
      if (e.type === 'start') start = { x, y };
      else if (e.type === 'd') { const d = this.dias.create(x, y + TILE / 2, 'diamond').setScale(0.42); d.eid = ei; d.body.setCircle(26, 14, 14); this.tweens.add({ targets: d, y: d.y - 6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' }); }
      else if (e.type === 'check') { let y = e.row * TILE; { const g = this.L.grid, c = Math.floor(x / TILE); let r = e.row; while (r > 1 && g[r - 1] && isSolid(g[r - 1][c])) r--; y = r * TILE; } // never inside a solid column
        const f = this.add.sprite(x, y, 'flag', 0).setOrigin(80 / 150, 250 / 260).setScale(0.42).setDepth(2); this.checks.push({ x, y, f, on: false }); }
      else if (e.type === 'end') {
        this.endX = x;
        if (LV.goal === 'exit') { this.goal = this.add.sprite(x, y + 4, 'c3_exit').setOrigin(0.5, 630 / 640).setScale(0.9).play('exit').setDepth(1); txt(this, x, y - 300, tr('Вихід на поверхню!'), 18, '#ffd23f', 5).setDepth(3); }
        else if (LV.goal === 'portal') { this.goal = this.add.sprite(x, y + 4, 'n4_portal').setOrigin(0.5, 740 / 760).setScale(0.62).play('portal').setDepth(3); txt(this, x, y - 270, tr('Портал додому!'), 18, '#e0b8ff', 5).setDepth(3); }
        else if (LV.goal === 'custom') this.goal = LV.makeGoal(this, x, y);
        else if (LV.goal === 'raft') { this.goal = this.add.sprite(x, y + 4, 'raft').setOrigin(0.5, 400 / 440).setScale(0.75).play('raft').setDepth(3); txt(this, x, y - 190, tr('Пливи додому!'), 18, '#ffd23f', 5).setDepth(3); }
        else { this.goal = this.chicken = this.add.sprite(x, y + 2, 'chicken').setOrigin(0.5, 280 / 300).setScale(0.55).play('chicken').setDepth(3); txt(this, x, y - 100, tr('Врятуй курочку!'), 18, '#ffd23f', 5).setDepth(3); }
      }
      else if (e.type === 'mast') this.add.image(x, y, 'i2_mast').setOrigin(60 / 320, 990 / 1000).setScale(0.62).setDepth(1);
      else if (e.type === 'captain') this.spawnCaptain(x, y);
      else if (e.type === 'queen') this.spawnQueen(x);
      else if (e.type === 'lavagolem') this.spawnGolem(x, y);
      else if (e.type === 'dknight') this.spawnDK(x, y);
      else if (e.type === 'fireb') {
        // the fireball must have open sky above it: move the spout to the nearest lava column with no block overhead
        const g = L.grid, lr = e.row + 1, clear = c => c >= 0 && c < L.W && g[lr] && g[lr][c] === 'L' && g.slice(0, lr).every(row => !isSolid(row[c]));
        let fx = x; for (let d = 0; d <= 8; d++) { if (clear(e.x + d)) { fx = (e.x + d) * TILE + TILE / 2; break; } if (clear(e.x - d)) { fx = (e.x - d) * TILE + TILE / 2; break; } }
        (this.fireSpawners = this.fireSpawners || []).push({ x: fx, y: (e.row + 1) * TILE + 6, t: 1200 + Math.random() * 1200, state: 'idle' });
      }
      else if (e.type === 'chest') { const c = this.chests.create(x, y - 30, 'chest0').setScale(0.75).setDepth(4); c.refreshBody(); c.opened = false; c.eid = ei; }
      else if (e.type === 'king') this.spawnKing(x, y);
      else if (EXT_ENTS[e.type]) EXT_ENTS[e.type](this, x, y, e, ei);
      else if (MOBS[e.type]) { this.spawnEnt = e; const m = this.spawnMob(e.type, x, y); this.spawnEnt = null; if (m) m.cid = ei; }
    }
    this.spawn = { ...start };
    // hero
    this.ak = this.heroId; { const pre = skinPre(this.heroId); if (pre !== this.heroId) ensureSkin(this, pre, () => { this.ak = pre; if (this.player && this.player.active) this.player.setTexture(pre + '_idle'); }); if (skinReady(this, pre)) this.ak = pre; }
    const p = this.player = this.physics.add.sprite(start.x, start.y - 10, this.ak + '_idle').setOrigin(0.5, 335 / 350).setScale(CS).setDepth(10);
    p.body.setSize(60, 195).setOffset(175, 140); p.setCollideWorldBounds(false);
    p.play(this.ak + '_idle'); p.facing = 1; p.attacking = 0; p.hurtT = 0; p.inv = 0; p.superT = 0; p.low = null; p.slideT = 0; p.slideCd = 0;
    this.physics.add.collider(p, this.solids);
    this.physics.add.collider(this.mobs, this.solids, null, m => !m.noCollide);
    this.physics.add.overlap(p, this.dias, (pl, d) => { if (this.coop && d.eid != null) COOP.send({ k: 'g', i: d.eid }); d.destroy(); this.gems += d.value || 1; this.hud(); this.sparkle(d.x, d.y); SFX.play('gem'); });
    this.physics.add.overlap(p, this.hazards, () => this.fallOut(true));
    this.physics.add.overlap(p, this.chests, (pl, c) => this.openChest(c));
    p.shieldT = 0; p.speedT = 0; this.shieldRing = this.add.circle(0, 0, 70, 0x7af6ff, 0.18).setStrokeStyle(5, 0x7af6ff, 0.9).setDepth(11).setVisible(false);
    this.physics.add.overlap(p, this.mobs, (pl, m) => { if (m.alive && !m.harmless && !this.graced(m)) this.hurt(m.x < p.x ? 1 : -1); });
    this.webs = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(p, this.webs, (pl, w) => { if (!w.active) return; this.splatWeb(w); this.slowHero(); });
    this.physics.add.collider(this.webs, this.solids, w => this.splatWeb(w));
    p.slowT = 0; this.webOverlay = this.add.image(0, 0, 'c3_web').setScale(1.4).setAlpha(0.8).setDepth(11).setVisible(false);
    this.arrows = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(p, this.arrows, (pl, a) => { if (!a.active) return; const d = a.body.velocity.x > 0 ? 1 : -1; a.destroy(); this.hurt(d); });
    this.physics.add.collider(this.arrows, this.solids, a => this.breakArrow(a), a => !a.fire);   // lava fireballs fly through blocks
    // camera
    const cam = this.cameras.main; cam.setBounds(0, 0, L.W * TILE, WORLD_H); cam.startFollow(p, true, 0.12, 0.1, 0, 60); cam.setDeadzone(80, 120);
    // state
    this.hearts = HEARTS; this.gems = 0; this.charge = 0; this.won = false; this.lost = 0; this.elapsed = 0; this.deaths = 0; this.maxX = 0; STATS.levelStart(this);
    this.buildUI();
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W,J,K,X,C,Z') : null;
    this.q = {};
    if (this.input.keyboard) for (const [k, a] of [['J', 'attack'], ['X', 'attack'], ['Z', 'attack'], ['K', 'super'], ['C', 'super'], ['SPACE', 'jump'], ['UP', 'jump'], ['W', 'jump'], ['S', 'down'], ['DOWN', 'down'], ['L', 'down']]) this.input.keyboard.on('keydown-' + k, () => this.q[a] = true);
    this.scale.on('resize', this.layoutUI, this); this.events.once('shutdown', () => this.scale.off('resize', this.layoutUI, this));
    this.cameras.main.fadeIn(300);
    this.banner(L.name);
    SFX.playMusic(this, LV.music);
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.pauseGame());
    this.game.events.on('hidden', this.autoPause, this); this.events.once('shutdown', () => this.game.events.off('hidden', this.autoPause, this));
    this.mode = (LV.mode && MODES[LV.mode]) || null; if (this.mode && this.mode.create) this.mode.create(this);
    if (this.coop && typeof COOP !== 'undefined') COOP.setup(this);
  }
  spawnMob(type, x, y) {
    const M = MOBS[type], m = this.mobs.create(x, y - 4, M.tex).setOrigin(0.5, 1).setScale(CS).setDepth(8);
    const fh = this.textures.get(M.tex).get(0).height; m.setOrigin(0.5, (M.body[1] + M.body[3]) / fh);
    m.body.setSize(M.body[2], M.body[3]).setOffset(M.body[0], M.body[1]);
    m.type = type; m.hp = M.hp; m.dir = -1; m.alive = true; m.stun = 0; m.speed = M.speed; m.homeX = x;
    { const wa = this.anims.get(type + '_walk'); if (wa && wa.frames.length) { m.play(type + '_walk'); m.anims.setProgress(Math.random()); } }
    if (M.rise) {
      m.alive = false; m.hidden = true; m.body.enable = false; m.setTexture(M.rise, 0); m.anims.stop(); m.setVisible(false);
      const gy = y; m.mound = this.add.graphics().setDepth(7);
      if (type === 'zriser') for (let i = 0; i < 5; i++) { m.mound.fillStyle(i % 2 ? 0x8a522c : 0xa5683c, 1); m.mound.fillRect(x - 40 + i * 16, gy - 6 - (i % 3) * 3, 14, 8 + (i % 3) * 3); }
      else { m.mound.fillStyle(0x5ac0f0, 0.7); m.mound.fillEllipse(x, gy - 3, 70, 12); m.mound.lineStyle(3, 0xd8f4ff, 0.9); m.mound.strokeEllipse(x, gy - 3, 70, 12); this.tweens.add({ targets: m.mound, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 }); }
    }
    if (type === 'gull') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.gstate = 'fly'; m.gT = 1500; m.ph = Math.random() * 6; }
    if (type === 'crab') { m.dashT = Math.random() * 500; m.dashOn = true; }
    if (type === 'bat') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y; m.bstate = 'fly'; m.bT = 1200 + Math.random() * 800; m.ph = Math.random() * 6; }
    if (type === 'slime' || type === 'slimeS') { m.hopT = 600 + Math.random() * 600; m.anims.stop(); m.setFrame(0); if (type === 'slimeS') { m.setScale(CS * 0.6); m.hopT = 300; } }
    if (type === 'golem') m.anims.timeScale = 0.6;
    if (type === 'hspider') {
      const cy = this.ceilBelow(x); m.hanging = true; m.alive = false; m.body.enable = false; m.anims.stop(); m.setTexture('c3_hspider'); m.setOrigin(0.5, 10 / 210); m.setPosition(x, cy + 70);
      m.ceilY = cy; m.thread = this.add.graphics().setDepth(7); m.sway = Math.random() * 6;
    }
    if (type === 'pirate') { m.atkT = 600; m.swingTex = 'i2_pirate_swing'; m.walkKey = 'pirate_walk'; m.tellMs = 400; }
    if (type === 'pigw') { m.atkT = 600; m.swingTex = 'n4_pigw_swing'; m.walkKey = 'pigw_walk'; m.tellMs = 400; }
    if (type === 'brute') { m.atkT = 900; }
    if (type === 'ifrit') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.shootT = 1500 + Math.random() * 800; m.ph = Math.random() * 6; }
    if (type === 'jspider') { m.jstate = 'walk'; m.jT = 0; }
    if (type === 'guard') { m.atkT = 900; }
    if (type === 'sknight') { m.atkT = 600; m.swingTex = 'k5_sknight_swing'; m.walkKey = 'sknight_walk'; m.tellMs = 400; }
    if (type === 'larmor') { m.atkT = 500; m.swingTex = 'k5_armor_swing'; m.walkKey = 'larmor_walk'; m.tellMs = 450; m.asleep = true; m.harmless = true; m.anims.stop(); m.setTexture('k5_armor_stand', 0); m.setFlipX(true); }
    if (type === 'ghost') { m.body.setAllowGravity(false); m.noCollide = true; m.homeX = x; m.homeY = y - 4; m.gstate = 'float'; m.gT = 1600 + Math.random() * 800; m.atkCd = 1200; m.ph = Math.random() * 6; m.setAlpha(0.85); }
    if (type === 'archer') { m.shootT = 1200 + Math.random() * 800; m.body.setAllowGravity(true); }
    if (M.init) M.init(this, m);
    return m;
  }
  // ---------- UI ----------
  buildUI() {
    this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.heartImgs = []; for (let i = 0; i < HEARTS; i++) { const h = this.add.image(26 + i * 34, 28, 'heart', 0).setScale(0.5); this.heartImgs.push(h); this.ui.add(h); }
    this.gemIcon = this.add.image(0, 28, 'diamond').setScale(0.34); this.gemTxt = txt(this, 0, 28, '0', 24, '#ffffff', 6).setOrigin(0, 0.5);
    this.ui.add([this.gemIcon, this.gemTxt]);
    this.clockTxt = txt(this, 0, 28, '⏱\uFE0E 0:00', 22, '#ffffff', 6).setOrigin(0, 0.5).setVisible(store.get('clock') !== '0'); this.clockSec = 0; this.ui.add(this.clockTxt);
    this.input.addPointer(3);
    this.btn = {};
    const mk = (id, label, r, col = 0x1c1420) => {
      const c = this.add.container(0, 0); const g = this.add.circle(0, 0, r, col, 0.38).setStrokeStyle(4, 0xffffff, 0.7);
      const t = txt(this, 0, 0, label, r * 0.62, '#ffffff', 5); c.add([g, t]); c.r = r; c.bg = g; c.label = t; this.ui.add(c); this.btn[id] = c; return c;
    };
    mk('left', '◀\uFE0E', 46); mk('right', '▶\uFE0E', 46); mk('jump', '▲', 50); mk('attack', '⚔\uFE0E', 50); mk('super', '★', 44, 0x3a2a50); mk('down', '▼\uFE0E', 40);
    stickSetup(this, this.ui, this.btn);
    this.superRing = this.add.graphics(); this.ui.add(this.superRing);
    this.pauseBtn = txt(this, 0, 28, '☰', 30, '#ffffff', 6); this.ui.add(this.pauseBtn);
    // input hit-testing uses the object's own scrollFactor (not the container's), so the hit zone must be scrollFactor 0
    // a generous ~100x100 invisible hit area centred on the icon (small fingers, iPhone corners)
    this.pauseZone = this.add.zone(0, 28, 104, 100).setScrollFactor(0).setDepth(101).setInteractive({ useHandCursor: true });
    this.pauseZone.on('pointerdown', (ptr, lx, ly, ev) => { ev && ev.stopPropagation(); this.pauseGame(); });
    this.layoutUI(); this.hud();
  }
  layoutUI() {
    const w = this.scale.width, b = this.btn;
    const top = topInset(); this.heartImgs.forEach(h => h.y = 28 + top);
    this.bg.forEach(s => s.setSize(w, H));
    b.left.setPosition(70, H - 70); b.right.setPosition(180, H - 70);
    b.attack.setPosition(w - 75, H - 75); b.jump.setPosition(w - 200, H - 172); b.super.setPosition(w - 92, H - 196); b.down.setPosition(w - 190, H - 60);   // ▲ on top (bigger, used most), ▼ below it
    this.gemIcon.setPosition(26 + HEARTS * 34 + 14, 28 + top); this.gemTxt.setPosition(26 + HEARTS * 34 + 32, 28 + top);
    this.clockTxt.setPosition(26 + HEARTS * 34 + 80, 28 + top);
    this.pauseBtn.setPosition(w - 42, 28 + top); this.pauseZone.setPosition(w - 42, 30 + top);
    if (this.bossOn && this.bossUI) this.bossBar(true);
    this.hud();
  }
  hud() {
    this.heartImgs.forEach((h, i) => h.setFrame(i < this.hearts ? 0 : 1));
    this.gemTxt.setText(String(this.gems));
    const s = this.btn.super, g = this.superRing; g.clear();
    const k = this.charge / SUPER_MAX; g.lineStyle(8, 0xffd23f, 1); g.beginPath(); g.arc(s.x, s.y, s.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.strokePath();
    s.bg.setFillStyle(k >= 1 ? 0xffb02a : 0x3a2a50, k >= 1 ? 0.85 : 0.38);
  }
  readTouch() {
    const st = { left: false, right: false, jump: false, attack: false, super: false, down: false };
    const sp = stickRead(this, st);
    for (const ptr of this.input.manager.pointers) {
      if (!ptr.isDown || ptr === sp) continue;
      let best = null, bd = 1e9;
      for (const id in this.btn) { if (!this.btn[id].visible) continue; const b = this.btn[id], d = Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y); if (d < b.r + 22 && d - b.r < bd) { bd = d - b.r; best = id; } }
      if (best) st[best] = true;
    }
    for (const id in this.btn) this.btn[id].setScale(st[id] ? 0.9 : 1);
    return st;
  }
  // ---------- loop ----------
  update(time, dt) {
    const cam = this.cameras.main;
    if (!this.won && dt > 0) { this.elapsed += Math.min(dt, 250); if (this.clockTxt && Math.floor(this.elapsed / 1000) !== this.clockSec) { this.clockSec = Math.floor(this.elapsed / 1000); this.clockTxt.setText('⏱\uFE0E ' + fmtTime(this.elapsed)); } }
    this.bg.forEach(b => b.tilePositionX = cam.scrollX * b.par);
    const p = this.player; if (!p.active) return;
    if (p.x > this.maxX) this.maxX = p.x;
    const T = this.readTouch(), K = this.keys;
    const kd = k => K && K[k] && K[k].isDown;
    const left = T.left || kd('LEFT') || kd('A'), right = T.right || kd('RIGHT') || kd('D');
    const q = this.q; this.q = {};
    const jumpHeldKey = kd('UP') || kd('W') || kd('SPACE');
    const jump = T.jump || jumpHeldKey || q.jump, attack = T.attack || q.attack, sup = T.super || q.super;
    if (q.jump) this.jumpHeld = false; if (q.attack) this.attackHeld = false; if (q.super) this.superHeld = false;
    const down = T.down || q.down; if (q.down) this.downHeld = false;
    p.slideCd = Math.max(0, p.slideCd - dt);
    const onGround = p.body.blocked.down || p.body.touching.down;
    p.inv = Math.max(0, p.inv - dt); p.setAlpha(p.dash ? 0 : p.inv > 0 && Math.floor(time / 80) % 2 ? 0.45 : 1);
    if (this.won) { p.setVelocityX(0); return; }
    const modeMoved = this.mode && this.mode.move && p.hurtT <= 0 && p.superT <= 0 && this.mode.move(this, { left, right, jump, attack, sup, down }, dt, time, onGround);
    if (modeMoved) { if (attack && !this.attackHeld && p.attacking <= 0) { if (this.mode.attack && this.mode.attack(this)) {} else this.swing(); } this.attackHeld = attack; if (sup && !this.superHeld && this.charge >= SUPER_MAX) this.doSuper(); this.superHeld = sup; this.jumpHeld = jump; this.downHeld = down; }   // keep «held» flags fresh, or a stale ▼ blocks the next slide
    else if (p.hurtT > 0) { p.hurtT -= dt; }
    else if (p.superT > 0) { p.superT -= dt; p.setVelocityX(0); if (p.superT <= 0) p.inv = Math.max(p.inv, 350); }
    else if (p.low) { if (attack && !this.attackHeld && p.attacking <= 0) this.swing(); this.updateLow(dt, time, left, right, onGround, sup); this.jumpHeld = jump; this.attackHeld = attack; this.superHeld = sup; this.downHeld = down; }   // you can hit while crawling too
    else {
      if (down && !this.downHeld && onGround && p.slideCd <= 0 && p.attacking <= 0) this.startSlide();
      this.downHeld = down;
      const vx = (right ? 1 : 0) - (left ? 1 : 0);
      if (!p.low) p.setVelocityX(vx * RUN * (p.speedT > 0 ? 1.5 : 1) * (p.slowT > 0 ? 0.45 : 1) * (p.attacking > 0 && onGround ? 0.35 : 1));
      if (p.speedT > 0 && vx && onGround && time - (this.lastDust || 0) > 110) { this.lastDust = time; const c = this.add.circle(p.x - vx * 20, p.y - 6, 7, 0xe8d8b0, 0.8).setDepth(9); this.tweens.add({ targets: c, x: c.x - vx * 30, alpha: 0, scale: 1.8, duration: 380, onComplete: () => c.destroy() }); }
      if (vx && !p.low) { p.facing = vx; p.setFlipX(vx < 0); }
      if (!p.low && jump && onGround && !this.jumpHeld) { p.setVelocityY(-JUMP); this.jumpHeld = true; SFX.play('jump'); this.puff(p.x, p.y); }
      if (!jump) { this.jumpHeld = false; if (p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85); }
      if (!p.low && attack && !this.attackHeld && p.attacking <= 0) this.swing();
      this.attackHeld = attack;
      if (!p.low && sup && !this.superHeld && this.charge >= SUPER_MAX) this.doSuper();
      this.superHeld = sup;
    }
    // bonuses
    if (p.speedT > 0) { p.speedT -= dt; if (p.speedT <= 0) this.banner(tr('Швидкість скінчилась'), 18); }
    if (p.slowT > 0) { p.slowT -= dt; this.webOverlay.setVisible(true).setPosition(p.x, p.y - 55).setAngle(time / 20); if (p.slowT <= 0) this.webOverlay.setVisible(false); }
    if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) this.shieldRing.setVisible(false); }
    if (this.shieldRing.visible) { this.shieldRing.setPosition(p.x, p.y - 62).setAlpha(p.shieldT < 1500 && Math.floor(time / 120) % 2 ? 0.3 : 1); }
    // attack window
    if (p.attacking > 0) { p.attacking -= dt; const ph = 1 - p.attacking / (p.atkDur || 260); if (ph > 0.3 && (ph < 0.85 || !p.scanned)) { p.scanned = true; this.hitScan(); } }   // scan at least once even on a slow frame
    // animation
    const id = this.ak, cur = p.anims.currentAnim && p.anims.currentAnim.key;
    let want;
    if (p.superT > 0) want = id + '_super'; else if (p.low) want = id + (p.low === 'crawl' ? '_crawl' : '_slide'); else if (p.hurtT > 0) want = id + '_hurt'; else if (p.attacking > 0) want = id + '_attack';
    else if (!onGround) want = p.body.velocity.y < 0 ? id + '_up' : id + '_down'; else want = Math.abs(p.body.velocity.x) > 10 ? id + '_run' : id + '_idle';
    if (this.mode && this.mode.anim) want = this.mode.anim(this, want, onGround) || want;
    if (cur !== want) p.play(want);
    if (p.low === 'crawl') { if (Math.abs(p.body.velocity.x) > 5) p.anims.resume(); else p.anims.pause(); }
    // falls
    if (p.y > WORLD_H + 60) this.fallOut(false);
    if (onGround && p.inv <= 0 && !this.respawning) { const r = this.L.grid[Math.floor((p.body.bottom + 4) / TILE)], c0 = Math.floor((p.body.x + 6) / TILE), c1 = Math.floor((p.body.right - 6) / TILE); if (r && (r[c0] === 'K' || r[c1] === 'K')) { this.hurt(-(p.facing || 1)); p.setVelocityY(-640); this.puff(p.x, p.y); } }
    // checkpoints
    for (const c of this.checks) if (!c.on && p.x > c.x - 10) { c.on = true; c.f.setFrame(1); SFX.play('check'); this.spawn = { x: c.x, y: c.y }; this.banner(tr('Збережено!'), 18); this.hearts = Math.max(this.hearts, 3); this.hud(); }
    if (this.endX && p.x > this.endX - 30 && !this.won) this.win();
    this.updateMobs(dt);
    this.updateFire(dt, time);
    this.updateBoss(dt, time);
    if (this.mode && this.mode.update) this.mode.update(this, dt, time);
    if (this.coop) COOP.update(this, time, dt);
  }
  updateMobs(dt) {
    const cam = this.cameras.main, vx0 = cam.scrollX - 200, vx1 = cam.scrollX + this.scale.width + 200;
    for (const m of this.mobs.getChildren()) {
      if (m.hidden) { this.updateRiser(m); continue; }
      if (m.hanging) { this.updateHanger(m); continue; }
      if (!m.alive || m.isBoss) continue;
      const active = m.x > vx0 && m.x < vx1; if (!active) { m.setVelocityX(0); continue; }
      if (m.stun > 0) { m.stun -= dt; continue; }
      if (MOBS[m.type] && MOBS[m.type].upd) { MOBS[m.type].upd(this, m, dt); continue; }
      if (m.rising) { m.setVelocityX(0); continue; }
      if (m.type === 'archer') { this.updateArcher(m, dt); continue; }
      if (m.type === 'jspider' && this.updateJumper(m, dt)) continue;
      if (m.type === 'gull') { this.updateGull(m, dt); continue; }
      if (m.type === 'bat') { this.updateBat(m, dt); continue; }
      if ((m.type === 'slime' || m.type === 'slimeS') && this.updateSlime(m, dt)) continue;
      if ((m.type === 'pirate' || m.type === 'pigw') && this.updatePirate(m, dt)) continue;
      if (m.type === 'brute' && this.updateBrute(m, dt)) continue;
      if (m.type === 'ifrit') { this.updateIfrit(m, dt); continue; }
      if (m.type === 'ghost') { this.updateGhost(m, dt); continue; }
      if (m.type === 'larmor' && m.asleep) { this.updateArmorSleep(m); continue; }
      if ((m.type === 'sknight' || m.type === 'larmor') && this.updatePirate(m, dt)) continue;
      if (m.type === 'guard' && this.updateGuard(m, dt)) continue;
      if (m.type === 'crab') { m.dashT -= dt; if (m.dashT <= 0) { m.dashOn = !m.dashOn; m.dashT = m.dashOn ? 650 : 450; if (m.dashOn) m.anims.resume(); else m.anims.pause(); } m.speed = m.dashOn ? 170 : 0; }
      // turn at walls and ledges
      const ahead = m.x + m.dir * (m.body.width / 2 + 6), foot = m.body.bottom + 6;
      const tx = Math.floor(ahead / TILE), ty = Math.floor(foot / TILE);
      const row = this.L.grid[ty], solidBelow = row && isSolid(row[tx]);
      if ((m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0) || (m.body.blocked.down && !solidBelow)) m.dir *= -1;
      // chase a bit when hero is near
      const dx = this.player.x - m.x; if (Math.abs(dx) < 260 && Math.abs(this.player.y - m.y) < 120 && solidBelow) m.dir = Math.sign(dx) || m.dir;
      m.setVelocityX(m.dir * m.speed); m.setFlipX(m.dir < 0);
    }
  }
  ceilBelow(x) { const tx = Math.floor(x / TILE); let r = 0; while (r < ROWS && this.L.grid[r][tx] === 'C') r++; return r * TILE; }
  updateHanger(m) {
    const p = this.player, t = this.time.now, sx = Math.sin(t / 700 + m.sway) * 6;
    m.x = m.homeX + sx; m.thread.clear(); m.thread.lineStyle(3, 0xe8e8ff, 0.9); m.thread.lineBetween(m.homeX, m.ceilY, m.x, m.y + 4);
    if (Math.abs(p.x - m.x) < 110 && p.y > m.y) {
      m.hanging = false; SFX.play('swing'); const th = m.thread; this.tweens.add({ targets: th, alpha: 0, duration: 300, onComplete: () => th.destroy() });
      const M = MOBS.spider; m.setTexture('spider_walk', 0); m.setOrigin(0.5, (M.body[1] + M.body[3]) / this.textures.get('spider_walk').get(0).height);
      m.body.enable = true; m.body.setSize(M.body[2], M.body[3]).setOffset(M.body[0], M.body[1]); m.alive = true; m.y += 120; m.setVelocity(0, 80);
      m.dir = Math.sign(p.x - m.x) || 1; m.stun = 450; m.play('hspider_walk');
    }
  }
  updateBat(m, dt) {
    const p = this.player, t = this.time.now;
    if (m.bstate !== 'fly') return;
    const nx = m.homeX + Math.sin(t / 900 + m.ph) * 110; m.setFlipX(nx < m.x); m.x = nx; m.y = m.homeY + Math.sin(t / 260 + m.ph) * 26; m.setVelocity(0, 0);
    m.bT -= dt;
    if (m.bT <= 0 && Math.abs(p.x - m.x) < 300 && p.y > m.y + 40) {
      m.bstate = 'tell'; const tx = p.x, ty = p.y - 50, dir = Math.sign(tx - m.x) || 1; m.setFlipX(dir < 0);
      m.anims.timeScale = 2.5; this.tweens.add({ targets: m, y: m.y - 18, duration: 380, yoyo: true }); m.setTint(0xff9090);
      this.time.delayedCall(450, () => {
        if (!m.active || !m.alive) return; m.clearTint(); SFX.play('swing'); m.bstate = 'swoop';
        this.tweens.add({ targets: m, x: tx, y: ty, duration: 420, ease: 'Quad.in', onComplete: () => {
          if (!m.active || !m.alive) return;
          this.tweens.add({ targets: m, x: tx + dir * 200, y: m.homeY, duration: 650, ease: 'Quad.out', onComplete: () => { if (!m.active || !m.alive) return; m.anims.timeScale = 1; m.homeX = m.x - Math.sin(this.time.now / 900 + m.ph) * 110; m.bstate = 'fly'; m.bT = 2000; } });
        } });
      });
    }
  }
  updateSlime(m, dt) {
    const onG = m.body.blocked.down; m.hopT -= dt;
    if (!onG) return true;
    m.setVelocityX(0); if (m.frame.name !== 0 && m.hopT > 150) m.setFrame(0);
    if (m.hopT <= 150 && m.hopT > 0) { m.setFrame(1); return true; }
    if (m.hopT <= 0) {
      const p = this.player, dx = p.x - m.x; if (Math.abs(dx) < 380) m.dir = Math.sign(dx) || m.dir;
      const ahead = m.x + m.dir * 60, row = this.L.grid[Math.floor((m.body.bottom + 6) / TILE)], col = Math.floor(ahead / TILE);
      if (!(row && isSolid(row[col]))) m.dir *= -1;
      m.setVelocity(m.dir * (m.type === 'slimeS' ? 150 : 120), m.type === 'slimeS' ? -360 : -420); m.setFlipX(m.dir < 0); m.setFrame(0);
      m.hopT = (m.type === 'slimeS' ? 700 : 1000) + Math.random() * 400; SFX.play('jump');
    }
    return true;
  }
  splatWeb(w) { if (!w.active) return; w.body.enable = false; this.tweens.add({ targets: w, scale: w.scale * 1.6, alpha: 0, duration: 260, onComplete: () => w.destroy() }); }
  slowHero() {
    const p = this.player; if (p.inv > 0 && p.slowT <= 0) return; if (p.slowT <= 0) this.banner(tr('Павутиння!'), 20);
    p.slowT = 2000; SFX.play('hurt');
  }
  updateRiser(m) {
    const p = this.player; if (Math.abs(p.x - m.x) > 260 || Math.abs(p.y - m.y) > 140) return;
    m.hidden = false; m.rising = true; m.setVisible(true); m.setFlipX(p.x < m.x); m.dir = p.x < m.x ? -1 : 1; m.play(MOBS[m.type].riseAnim); const wet = m.type === 'drowned';
    if (m.mound) { this.tweens.add({ targets: m.mound, alpha: 0, duration: 500, onComplete: () => m.mound.destroy() }); }
    SFX.play('fall');
    for (let i = 0; i < 12; i++) { const c = wet ? this.add.circle(m.x + Phaser.Math.Between(-30, 30), m.y - 8, Phaser.Math.Between(4, 8), i % 2 ? 0xc8f0ff : 0x5ac0f0).setDepth(9) : this.add.rectangle(m.x + Phaser.Math.Between(-30, 30), m.y - 8, Phaser.Math.Between(8, 14), Phaser.Math.Between(8, 14), i % 2 ? 0x8a522c : 0xa5683c).setStrokeStyle(2, 0x2a1e2a).setDepth(9);
      this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-90, 90), y: c.y - Phaser.Math.Between(40, 120), angle: Phaser.Math.Between(-200, 200), duration: 380, ease: 'Quad.out',
        onComplete: () => this.tweens.add({ targets: c, y: m.y + 10, alpha: 0, duration: 300, ease: 'Quad.in', onComplete: () => c.destroy() }) }); }
    this.time.delayedCall(330, () => { if (!m.active) return; m.alive = true; m.body.enable = true; m.body.setVelocity(0, 0); });
    m.once('animationcomplete', () => { if (!m.active || !m.alive) return; m.rising = false; m.play(m.type + '_walk'); });
  }
  updateJumper(m, dt) {
    const p = this.player, dx = p.x - m.x, onG = m.body.blocked.down;
    m.jT -= dt;
    if (m.jstate === 'walk') {
      if (onG && Math.abs(dx) < 320 && Math.abs(p.y - m.y) < 100) {
        m.jstate = 'crouch'; m.jT = 400; m.jdir = Math.sign(dx) || 1; m.setVelocityX(0); m.setFlipX(m.jdir < 0); m.anims.pause();
        this.tweens.add({ targets: m, scaleY: CS * 0.8, scaleX: CS * 1.12, duration: 120 });
        m.shake = this.tweens.add({ targets: m, x: m.x + 3, yoyo: true, repeat: 4, duration: 40 });
        return true;
      }
      return false;
    }
    if (m.jstate === 'crouch') { m.setVelocityX(0); if (m.jT <= 0) { m.jstate = 'air'; m.jT = 150; m.setScale(CS); m.setVelocity(m.jdir * 300, -560); m.setAngle(-18 * m.jdir); m.anims.resume(); SFX.play('jump'); } return true; }
    if (m.jstate === 'air') { if (m.jT <= 0 && onG) { m.jstate = 'rest'; m.jT = 1200; m.setAngle(0); m.setVelocityX(0); this.puff(m.x, m.y); } else m.setAngle(Phaser.Math.Clamp(m.body.velocity.y / 30, -25, 25) * m.jdir); if (m.y > WORLD_H + 100) { m.alive = false; m.destroy(); } return true; }
    if (m.jstate === 'rest') { m.setVelocityX(0); if (m.jT <= 0) m.jstate = 'walk'; return true; }
    return false;
  }
  updateGull(m, dt) {
    const p = this.player, t = this.time.now;
    if (m.gstate !== 'fly') return;
    const nx = m.homeX + Math.sin(t / 1100 + m.ph) * 140; m.setFlipX(nx < m.x); m.x = nx; m.y = m.homeY + Math.sin(t / 380 + m.ph) * 8; m.setVelocity(0, 0);
    m.gT -= dt;
    if (m.gT <= 0 && Math.abs(p.x - m.x) < 320 && p.y > m.y + 60) {
      m.gstate = 'tell'; const tx = p.x, gy = this.groundBelow(tx, m.y + 40), dir = Math.sign(tx - m.x) || 1;
      m.anims.timeScale = 2.5; m.setFlipX(dir < 0);
      const sh = m.shadowG = this.add.ellipse(tx, gy - 2, 70, 14, 0x1c1420, 0.4).setDepth(6).setScale(0.3);
      this.tweens.add({ targets: sh, scale: 1, duration: 800 }); SFX.play('ready');
      this.time.delayedCall(800, () => {
        if (!m.active || !m.alive) { sh.destroy(); return; }
        m.gstate = 'dive'; m.anims.stop(); m.setTexture('i2_gull_dive'); SFX.play('swing');
        this.tweens.add({ targets: m, x: tx, y: gy - 30, duration: 520, ease: 'Quad.in', onComplete: () => {
          sh.destroy(); if (!m.active || !m.alive) return; m.anims.timeScale = 1; m.play('gull_walk');
          this.tweens.add({ targets: m, x: tx + dir * 220, y: m.homeY, duration: 700, ease: 'Quad.out', onComplete: () => { if (!m.active || !m.alive) return; m.homeX = m.x - Math.sin(this.time.now / 1100 + m.ph) * 140; m.gstate = 'fly'; m.gT = 2200; } });
        } });
      });
    }
  }
  updatePirate(m, dt) {
    const p = this.player, dx = p.x - m.x; m.atkT -= dt;
    if (m.swinging) { m.setVelocityX(0); return true; }
    if (m.atkT <= 0 && Math.abs(dx) < 130 && Math.abs(p.y - m.y) < 90) {
      m.swinging = true; m.setVelocityX(0); m.anims.stop(); m.setTexture(m.swingTex, 0); m.dir = Math.sign(dx) || 1; m.setFlipX(m.dir < 0);
      this.time.delayedCall(m.tellMs || 400, () => {
        if (!m.active || !m.alive) return; m.setFrame(1); SFX.play('swing');
        const d = this.player.x - m.x; if (Math.sign(d) === m.dir && Math.abs(d) < 140 && Math.abs(this.player.y - m.y) < 100) this.hurt(m.dir);
        this.time.delayedCall(300, () => { if (!m.active || !m.alive) return; m.swinging = false; m.atkT = 1300; m.play(m.walkKey); });
      });
      return true;
    }
    return false;
  }
  updateArcher(m, dt) {
    const p = this.player, dx = p.x - m.x; m.setVelocityX(0); m.setFlipX(dx < 0);
    if (m.drawing) return;
    m.shootT -= dt;
    if (m.shootT <= 0 && Math.abs(dx) < 600 && Math.abs(dx) > 40 && Math.abs(p.y - m.y) < 320) {
      m.drawing = true; m.play('archer_draw');
      this.time.delayedCall(500, () => {
        m.drawing = false; m.shootT = 2200; if (!m.active || !m.alive) return; m.play('archer_walk');
        const dir = p.x < m.x ? -1 : 1, sx = m.x + dir * 50, sy = m.y - 60, tx = p.x, ty = p.y - 60, an = Math.atan2(ty - sy, tx - sx);
        const a = this.arrows.create(sx, sy, 'arrow').setScale(0.6).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(60, 14);
        a.setRotation(an); a.setVelocity(Math.cos(an) * 360, Math.sin(an) * 360); SFX.play('swing');
        this.time.delayedCall(2600, () => a.active && a.destroy());
      });
    }
  }
  breakArrow(a) { if (!a.active) return; this.tweens.killTweensOf(a); a.body.enable = false; this.tweens.add({ targets: a, alpha: 0, angle: a.angle + 160, y: a.y + 30, duration: 300, onComplete: () => a.destroy() }); }
  swing() { SFX.play({ marik: 'punch', sonya: 'kick', ira: 'bag', kira: 'kick' }[this.heroId] || 'swing'); const p = this.player; p.attacking = p.atkDur = 260; p.scanned = false; p.hitSet = new Set(); p.play(this.ak + '_attack', true); }
  hitScan() {
    const p = this.player, reach = 100;
    const r = new Phaser.Geom.Rectangle(p.facing > 0 ? p.x - 10 : p.x - reach, p.y - 130, reach + 10, 130);
    for (const c of this.chests.getChildren()) if (!c.opened && Phaser.Geom.Intersects.RectangleToRectangle(r, c.getBounds())) this.openChest(c);
    for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Phaser.Geom.Intersects.RectangleToRectangle(r, a.getBounds())) { this.sparkle(a.x, a.y); SFX.play('hit'); this.breakArrow(a); }
    for (const m of this.mobs.getChildren()) {
      if (!m.alive || p.hitSet.has(m) || this.graced(m)) continue;
      const b = m.body; if (Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height))) {
        p.hitSet.add(m); this.hitMob(m, p.facing);
      }
    }
  }
  hitMob(m, dir, via) {
    const p = this.player;
    if (m.type === 'ghost' && m.faded) { SFX.tone(300, 600, 0.12, 'sine', 0.06); return; }
    if (m.type === 'guard' && via !== 'slide' && !m.recover) {
      const side = Math.sign(p.x - m.x) || 1, fromAbove = p.body.bottom < m.body.y + 26;
      if (side === (m.dir || 1) && !fromAbove) { this.guardBlock(m, side); return; }
    }
    if (m.type === 'larmor' && m.asleep) this.wakeArmor(m);
    this.damage(m, 1, dir); this.charge = Math.min(SUPER_MAX, this.charge + 1); this.hud();
    if (this.charge === SUPER_MAX) SFX.play('ready'), this.tweens.add({ targets: this.btn.super, scale: 1.25, yoyo: true, duration: 160, repeat: 2 });
  }
  // ---------- slide (підкат) and crawl ----------
  setLowBody(low) {
    const p = this.player;
    if (low) { p.body.setSize(60, LOW_H).setOffset(175, 335 - LOW_H); p.low = p.low || 'slide'; }
    else { p.body.setSize(60, 195).setOffset(175, 140); p.low = null; }
  }
  headroomFree() {
    const p = this.player, b = p.body, top = b.bottom - 195 * CS + 2, bot = b.bottom - 2;
    const c0 = Math.floor((b.x + 2) / TILE), c1 = Math.floor((b.right - 2) / TILE);
    for (let r = Math.floor(top / TILE); r <= Math.floor(bot / TILE); r++) {
      if (r < 0 || r >= ROWS) continue; const row = this.L.grid[r];
      for (let c = c0; c <= c1; c++) if (isSolid(row[c])) return false;
    }
    return true;
  }
  startSlide() {
    const p = this.player; this.setLowBody(true); p.low = 'slide'; p.slideT = SLIDE_MS; p.extX = null; p.hitSet = new Set();
    p.play(this.ak + '_slide', true); SFX.play('swing'); this.puff(p.x, p.y);
  }
  endLow() { const p = this.player, wasSlide = p.low === 'slide'; this.setLowBody(false); if (wasSlide) p.slideCd = 600; else p.slideCd = 250; }
  updateLow(dt, time, left, right, onGround, sup) {
    const p = this.player, f = p.facing;
    if (sup && !this.superHeld && this.charge >= SUPER_MAX && this.headroomFree()) { this.endLow(); this.doSuper(); return; }
    if (p.low === 'slide') {
      this.slideHit();
      if (time - (this.lastDust || 0) > 70 && onGround) { this.lastDust = time; const c = this.add.circle(p.x - f * 30, p.y - 6, 8, 0xe8d8b0, 0.85).setDepth(9); this.tweens.add({ targets: c, x: c.x - f * 40, y: c.y - 10, alpha: 0, scale: 1.9, duration: 360, onComplete: () => c.destroy() }); }
      if (p.slideT > 0) { p.slideT -= dt; p.setVelocityX(f * SLIDE_V); return; }
      if (this.headroomFree()) { this.endLow(); return; }
      // still under blocks: keep sliding slower, then crawl
      if (p.extX == null) p.extX = p.x;
      const blocked = (f > 0 && p.body.blocked.right) || (f < 0 && p.body.blocked.left);
      if (blocked || Math.abs(p.x - p.extX) > TILE * 2.5) { p.low = 'crawl'; p.setVelocityX(0); return; }
      p.setVelocityX(f * SLIDE_V2); return;
    }
    // crawl
    if (this.headroomFree()) { this.endLow(); return; }
    const vx = (right ? 1 : 0) - (left ? 1 : 0);
    if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    p.setVelocityX(vx * CRAWL_V);
  }
  slideHit() {
    const p = this.player, f = p.facing;
    const r = new Phaser.Geom.Rectangle(f > 0 ? p.x - 20 : p.x - 95, p.y - 75, 115, 75);
    for (const c of this.chests.getChildren()) if (!c.opened && Phaser.Geom.Intersects.RectangleToRectangle(r, c.getBounds())) this.openChest(c);
    for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Phaser.Geom.Intersects.RectangleToRectangle(r, a.getBounds())) { this.sparkle(a.x, a.y); SFX.play('hit'); this.breakArrow(a); }
    for (const m of this.mobs.getChildren()) {
      if (!m.alive || m.hidden || p.hitSet.has(m) || this.graced(m)) continue;
      const b = m.body; if (b && b.enable !== false && Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height))) { p.hitSet.add(m); this.hitMob(m, f, 'slide'); }
    }
  }
  damage(m, n, dir) {
    if (m.tpping) return;   // Enderman mid-teleport can't be hit
    if (m.type === 'ghost' && m.faded) return;
    if (this.graced(m)) return;
    if (m.type === 'larmor' && m.asleep) this.wakeArmor(m);
    SFX.play('hit');
    if (m.isBoss) { if (!m.alive || !this.bossOn) return; m.hp -= n; if (this.coop && !this.remoteHit) COOP.send({ k: 'bd', n }); this.bossBar(); m.setTintFill(0xffffff); this.time.delayedCall(110, () => { if (!m.active) return; m.clearTint(); if (m.baseTint) m.setTint(m.baseTint); }); const s = this.add.image(this.player.x + this.player.facing * 50, this.player.y - 70, 'burst').setScale(0.3).setDepth(20); if (n > 1) s.setPosition(m.x, m.body.y + 80); this.tweens.add({ targets: s, scale: 0.6, alpha: 0, duration: 220, onComplete: () => s.destroy() }); if (m.state === 'walk') m.x += dir * 6; if (m.hp <= 0) this.killBoss(m); return; }
    m.hp -= n; m.stun = 260; if (MOBS[m.type] && MOBS[m.type].onHit) MOBS[m.type].onHit(this, m, dir); if (m.type === 'gull' || m.type === 'ifrit') { m.setVelocity(0, 0); m.x += dir * 16; if (m.type === 'ifrit') m.homeX += dir * 16; } else if (m.type === 'archer') { m.setVelocity(0, -120); m.drawing = false; m.shootT = Math.max(m.shootT, 900); } else if (m.type === 'bat') { this.tweens.killTweensOf(m); m.setVelocity(0, 0); m.x += dir * 20; m.bstate = 'fly'; m.homeY = Math.min(m.homeY, m.y); m.bT = 1500; m.clearTint(); } else if (m.type === 'golem' || m.type === 'guard') m.setVelocity(dir * 60, -80); else if (m.type === 'mutant') { m.setVelocityX(0); m.stun = 60; } else if (m.type === 'ghost') { this.tweens.killTweensOf(m); m.setVelocity(0, 0); m.x += dir * 20; m.gstate = 'back'; m.gT = 600; } else m.setVelocity(dir * 180, -220);
    if (m.jstate) { m.jstate = 'rest'; m.jT = 700; m.setScale(CS); m.setAngle(0); } m.setTintFill(0xffffff); this.time.delayedCall(110, () => { if (!m.active) return; m.clearTint(); if (m.baseTint) m.setTint(m.baseTint); });
    const bx = m.x, by = m.body.y + m.body.height * 0.4; const s = this.add.image(bx, by, 'burst').setScale(0.25).setDepth(20); this.tweens.add({ targets: s, scale: 0.5, alpha: 0, duration: 220, onComplete: () => s.destroy() });
    if (m.type === 'brute' && m.raising) m.stun = 0;
    if (m.hp <= 0) this.kill(m, dir);
  }
  kill(m, dir) {
    if (this.coop && m.cid != null && !this.remoteHit) COOP.send({ k: 'kill', i: m.cid, d: dir });
    SFX.play('kill'); this.tweens.killTweensOf(m); if (m.shadowG) m.shadowG.destroy(); m.swinging = false;
    m.alive = false; m.body.enable = false; m.anims.stop();
    this.tweens.add({ targets: m, angle: 90 * dir, alpha: 0, y: m.y - 30, duration: 450, onComplete: () => m.destroy() });
    const split = m.type === 'slime' ? 'slimeS' : MOBS[m.type] && MOBS[m.type].split;   // big slimes break into two small ones
    if (split) for (const d of [-1, 1]) { const s2 = this.spawnMob(split, m.x + d * 20, m.body ? m.body.bottom + 4 : m.y); s2.setVelocity(d * 160, -340); s2.dir = d; s2.stun = 300; this.graceMob(s2, 600); }
    if (m.thread) { m.thread.destroy(); m.thread = null; }
    if (Math.random() < 0.5 || m.type === 'mutant') { const d = this.dias.create(m.x, m.y - 40, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); }
  }
  // short spawn grace (split slimes): untouchable and harmless, blinking while it lasts
  graceMob(m, ms) { m.graceUntil = this.time.now + ms; m.setAlpha(0.45); this.tweens.add({ targets: m, alpha: 1, duration: 100, yoyo: true, repeat: Math.floor(ms / 200) - 1, onComplete: () => m.active && m.setAlpha(1) }); }
  graced(m) { return m.graceUntil > this.time.now; }
  doSuper() {
    const p = this.player, cam = this.cameras.main, id = this.heroId; this.charge = 0; this.hud(); this.time.delayedCall(id === 'alisa' || id === 'sasha' || id === 'marik' || id === 'sonya' || id === 'ira' || id === 'kira' || id === 'matvii' ? 120 : 250, () => SFX.play(id));
    p.superT = id === 'matvii' ? 900 : 650; p.setVelocity(0, id === 'sava' ? 900 : Math.min(0, p.body.velocity.y)); p.play(this.ak + '_super', true);
    const inView = () => this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + this.scale.width + 20);
    if (id === 'sava') {
      this.time.delayedCall(260, () => {
        cam.shake(450, 0.014);
        const gy = this.groundBelow(p.x, p.y - 20), gfx = this.add.graphics().setDepth(6);
        gfx.lineStyle(4, 0x1c1420, 1);
        const solidAt = x => { const r = this.L.grid[Math.floor(gy / TILE)]; const c = r && r[Math.floor(x / TILE)]; return isSolid(c); };
        for (const dir of [-1, 1]) for (const off of [6, 18]) { let x = p.x, y = gy + off; gfx.beginPath(); gfx.moveTo(x, y); for (let i = 0; i < 22; i++) { x += dir * Phaser.Math.Between(22, 40); y = gy + off + Phaser.Math.Between(-8, 8); if (solidAt(x)) gfx.lineTo(x, y); else gfx.moveTo(x, y); } gfx.strokePath(); }
        this.tweens.add({ targets: gfx, alpha: 0, delay: 700, duration: 500, onComplete: () => gfx.destroy() });
        const b = this.add.image(p.x + p.facing * 30, gy, 'burst').setScale(0.3).setDepth(20); this.tweens.add({ targets: b, scale: 0.8, alpha: 0, duration: 380, onComplete: () => b.destroy() });
        for (let i = 0; i < 36; i++) {
          const s = this.add.image(p.x, gy - 6, 'pebble', i % 2).setScale(Phaser.Math.FloatBetween(0.4, 1.1)).setDepth(19);
          const an = Phaser.Math.FloatBetween(Math.PI * 1.05, Math.PI * 1.95), d = Phaser.Math.Between(80, 520);
          this.tweens.add({ targets: s, x: p.x + Math.cos(an) * d * 1.3, y: gy + Math.sin(an) * d * 0.55, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(400, 700), ease: 'Quad.out',
            onComplete: () => this.tweens.add({ targets: s, y: gy + 20, alpha: 0, duration: 350, ease: 'Quad.in', onComplete: () => s.destroy() }) });
        }
        inView().forEach(m => this.damage(m, 3, m.x > p.x ? 1 : -1));
      });
    } else if (id === 'ilya') {
      const dark = this.add.rectangle(0, 0, this.scale.width, H, 0x0a0a2a, 0).setOrigin(0).setScrollFactor(0).setDepth(15);
      this.tweens.add({ targets: dark, fillAlpha: 0.55, duration: 200, yoyo: true, hold: 500, onComplete: () => dark.destroy() });
      this.time.delayedCall(260, () => {
        const flash = this.add.rectangle(0, 0, this.scale.width, H, 0xe0ecff, 0.7).setOrigin(0).setScrollFactor(0).setDepth(30);
        this.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
        inView().forEach((m, i) => {
          const top = cam.scrollY - 20, bot = m.body.bottom, bolt = this.add.sprite(m.x, bot, 'bolt').setOrigin(0.5, 1).setDepth(21).play('bolt');
          bolt.setScale(0.6, (bot - top) / 550);
          this.tweens.add({ targets: bolt, alpha: 0, delay: 300, duration: 200, onComplete: () => bolt.destroy() });
          this.damage(m, 3, m.x > p.x ? 1 : -1);
        });
      });
    } else if (id === 'sasha') {
      this.zoroSlash(p);
    } else if (id === 'marik') {
      this.golKick(p);
    } else if (id === 'sonya') {
      this.danceBattle(p);
    } else if (id === 'ira') {
      this.heartStorm(p);
    } else if (id === 'kira') {
      this.saltoRibbon(p);
    } else if (id === 'matvii') {
      this.turboDash(p);
    } else {
      this.time.delayedCall(150, () => {
        for (let k = 0; k < 3; k++) {
          const w = this.add.sprite(p.x + p.facing * 20, p.y - 110, 'waves').play('waves').setScale(0.15).setDepth(21).setBlendMode('ADD');
          this.tweens.add({ targets: w, scale: 2.2, alpha: 0, delay: k * 140, duration: 700, onComplete: () => w.destroy() });
        }
        this.time.delayedCall(220, () => inView().forEach(m => this.damage(m, 3, m.x > p.x ? 1 : -1)));
      });
    }
  }
  // «Знак Зоро»: a shining crescent wave flies forward across the screen; like the other supers it hits every enemy in view for 3 (bosses too)
  zoroSlash(p) {
    const f = p.facing || 1, cam = this.cameras.main, vw = this.scale.width, y = p.y - 110, x0 = p.x + f * 40;
    const xEnd = f > 0 ? cam.scrollX + vw + 160 : cam.scrollX - 160, dur = Math.max(380, Math.abs(xEnd - x0) * 0.75);
    const wave = this.add.graphics().setDepth(21).setBlendMode('ADD');
    const arc = (r, w, col, a) => { wave.lineStyle(w, col, a); wave.beginPath(); wave.arc(0, 0, r, -1.15, 1.15, false); wave.strokePath(); };
    arc(118, 46, 0xffc23a, 0.25); arc(118, 26, 0xffb020, 0.6); arc(116, 14, 0xffe27a, 1); arc(114, 5, 0xffffff, 1);
    arc(84, 10, 0xffe27a, 0.55); arc(84, 3, 0xffffff, 0.8);
    wave.setPosition(x0, y).setScale(0.35 * f, 0.35);
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = m => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, f); this.sparkle(m.x, m.y - 40); };
    targets.filter(m => (m.x - x0) * f < 0).forEach(m => this.time.delayedCall(120, () => strike(m))); // enemies behind get the shockwave
    let last = 0;
    this.tweens.add({ targets: wave, x: xEnd, scaleX: 1.15 * f, scaleY: 1.15, duration: dur, delay: 120, ease: 'Sine.in',
      onUpdate: () => {
        for (const m of targets) if ((m.x - wave.x) * f <= 0) strike(m);
        for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Math.abs(a.x - wave.x) < 60 && Math.abs(a.y - y) < 160) this.breakArrow(a);
        for (const c of this.chests.getChildren()) if (!c.opened && !c.secret && Math.abs(c.x - wave.x) < 50) this.openChest(c);
        const now = this.time.now; if (now - last > 45) { last = now; const sp = this.add.star(wave.x - f * 30, y + Phaser.Math.Between(-90, 90), 4, 3, 10, Phaser.Math.RND.pick([0xffffff, 0xffe27a, 0xffc23a])).setDepth(20).setBlendMode('ADD'); this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, angle: 180, duration: 420, onComplete: () => sp.destroy() }); }
      },
      onComplete: () => { targets.forEach(strike); this.tweens.add({ targets: wave, alpha: 0, duration: 150, onComplete: () => wave.destroy() }); } });
    this.cameras.main.shake(180, 0.006);
  }
  // shared by the screen-wide supers: break the arrows and open the (non-secret) chests in view
  // Матвій «Турбо-ривок»: a lightning copy of him on the scooter races to the screen edge, comes back in from the other edge
  // to where he stands, and leaves a neon trail; every enemy in view it passes flies up (3 damage, like the other supers)
  turboDash(p) {
    const f = p.facing || 1, cam = this.cameras.main, vw = this.scale.width, y = p.y, key = this.ak + '_super';
    const edgeA = f > 0 ? cam.scrollX + vw + 140 : cam.scrollX - 140, edgeB = f > 0 ? cam.scrollX - 140 : cam.scrollX + vw + 140;
    const ghost = this.add.sprite(p.x, y, key).setOrigin(p.originX, p.originY).setScale(p.scaleX, p.scaleY).setFlipX(p.flipX).setDepth(p.depth + 1).play(key);
    p.dash = true;
    const trail = this.add.graphics().setDepth(p.depth).setBlendMode('ADD'), legs = [[p.x, p.x]];
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = m => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, f); this.sparkle(m.x, m.y - 40); if (m.active && m.body && !m.isBoss && m.alive) m.setVelocityY(-520); };
    const draw = () => {
      trail.clear(); const leg = legs[legs.length - 1]; leg[1] = ghost.x;
      for (const [a, b] of legs) for (const [dy, w, col, al] of [[-62, 16, 0x3fe8ff, 0.8], [-44, 12, 0xff4fd8, 0.75], [-54, 4, 0xffffff, 1], [-28, 8, 0x3fe8ff, 0.7]]) {
        trail.lineStyle(w, col, al); trail.beginPath(); trail.moveTo(a, y + dy); trail.lineTo(b, y + dy); trail.strokePath(); }
      for (const m of targets) if (Math.abs(m.x - ghost.x) < 40) strike(m);
      if (Math.random() < 0.6) { const sp = this.add.star(ghost.x - f * 30, y - Phaser.Math.Between(20, 110), 4, 3, 10, Phaser.Math.RND.pick([0xffffff, 0x3fe8ff, 0xffe680])).setDepth(20).setBlendMode('ADD'); this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, angle: 180, duration: 380, onComplete: () => sp.destroy() }); }
    };
    this.cameras.main.shake(160, 0.005);
    this.tweens.add({ targets: ghost, x: edgeA, duration: 340, delay: 120, ease: 'Quad.in', onUpdate: draw, onComplete: () => {
      ghost.x = edgeB; legs.push([edgeB, edgeB]);
      this.tweens.add({ targets: ghost, x: p.x, duration: 320, ease: 'Quad.out', onUpdate: draw, onComplete: () => {
        targets.forEach(strike); ghost.destroy(); p.dash = false; this.superSweep();
        this.tweens.add({ targets: trail, alpha: 0, duration: 300, onComplete: () => trail.destroy() });
      } });
    } });
  }
  superSweep() {
    const cam = this.cameras.main, x0 = cam.scrollX - 20, x1 = cam.scrollX + this.scale.width + 20;
    for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && a.x > x0 && a.x < x1) { this.sparkle(a.x, a.y); this.breakArrow(a); }
    for (const c of this.chests.getChildren()) if (!c.opened && !c.secret && c.x > x0 && c.x < x1) this.openChest(c);
  }
  // «Денс-батл»: Соня spins a windmill next to a boombox; neon rings pulse out along the ground on the beat and cover the whole screen;
  // like the other supers it hits every enemy in view for 3 (bosses too)
  // Кіра «Сальто»: she flips up in the air and painted ribbons burst out of her in every direction (like Іра's hearts);
  // a ribbon homes in on every enemy in view for 3, like the other supers
  saltoRibbon(p) {
    const cam = this.cameras.main, vw = this.scale.width, gy = p.y; ribbonTex(this);
    if (p.body.blocked.down) p.setVelocityY(-560);   // the hop for the somersault (the frames show the tucked spin and the landing)
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = m => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, m.x > p.x ? 1 : -1); this.sparkle(m.x, m.y - 40); };
    // at the top of the flip the painted ribbons burst out of her in every direction and fill the screen
    this.time.delayedCall(260, () => {
      const x0 = p.x, y0 = p.y - 110;
      cam.shake(160, 0.006);
      for (let i = 0; i < 70; i++) {
        const an = i / 70 * Math.PI * 2 + Phaser.Math.FloatBetween(-0.05, 0.05), d = Phaser.Math.Between(180, vw * 0.75);
        flyRibbon(this, x0, y0, x0 + Math.cos(an) * d, y0 + Math.sin(an) * d * 0.7, i * 3, Phaser.Math.Between(480, 760));
      }
      targets.forEach((m, i) => {   // a ribbon homes in on every enemy
        const r = this.add.image(x0, y0, 'paint_rib' + (i % 6)).setScale(0.4).setDepth(22);
        this.tweens.add({ targets: r, x: m.x, y: m.y - 50, scale: 1.3, angle: 540, delay: 60 + i * 30, duration: 380, ease: 'Sine.in', onComplete: () => {
          strike(m); const bu = this.add.image(r.x, r.y, 'burst').setScale(0.25).setDepth(22).setTint(0xffb0dc); this.tweens.add({ targets: bu, scale: 0.6, alpha: 0, duration: 300, onComplete: () => bu.destroy() });
          this.tweens.add({ targets: r, scale: 0, alpha: 0, duration: 200, onComplete: () => r.destroy() }); } });
      });
      this.superSweep();
    });
    this.time.delayedCall(1000, () => targets.forEach(strike));
  }
  danceBattle(p) {
    const cam = this.cameras.main, vw = this.scale.width, gy = p.y, f = p.facing || 1, beat = 180, R = vw * 1.15;
    const bb = this.add.image(p.x - f * 70, gy + 2, 'boombox').setOrigin(0.5, 0.95).setScale(0).setDepth(19);
    this.tweens.add({ targets: bb, scale: 0.5, duration: 160, ease: 'Back.out' });
    for (let k = 0; k < 4; k++) this.time.delayedCall(160 + k * beat, () => { if (bb.active) this.tweens.add({ targets: bb, scaleX: 0.56, scaleY: 0.44, yoyo: true, duration: 70 }); });
    this.time.delayedCall(160 + 4 * beat + 300, () => bb.active && this.tweens.add({ targets: bb, alpha: 0, scale: 0.2, duration: 220, onComplete: () => bb.destroy() }));
    const cols = [0x1fe6d6, 0xb6ff3a, 0xffd23f, 0x1fe6d6];
    for (let k = 0; k < 4; k++) {
      const ring = this.add.graphics().setDepth(20).setBlendMode('ADD');
      this.tweens.addCounter({ from: 0, to: 1, delay: 160 + k * beat, duration: 900, ease: 'Sine.out', onUpdate: tw => {
        const v = tw.getValue(), r = 40 + v * R, a = 1 - v; ring.clear();
        ring.lineStyle(26 * (1 - v) + 6, cols[k], 0.9 * a); ring.strokeEllipse(p.x, gy - 8, r * 2, r * 0.36);
        ring.lineStyle(4, 0xffffff, 0.9 * a); ring.strokeEllipse(p.x, gy - 8, r * 2, r * 0.36);
        ring.lineStyle(10 * (1 - v) + 3, cols[k], 0.5 * a); ring.strokeCircle(p.x, gy - 110, r * 0.55);
      }, onComplete: () => ring.destroy() });
      this.time.delayedCall(160 + k * beat, () => cam.shake(90, 0.004));
    }
    for (let i = 0; i < 8; i++) {
      const n = txt(this, p.x + Phaser.Math.Between(-60, 60), gy - 140, Phaser.Math.RND.pick(['♪', '♫']), Phaser.Math.Between(30, 44), Phaser.Math.RND.pick(['#1fe6d6', '#b6ff3a', '#ffd23f']), 6).setDepth(21);
      this.tweens.add({ targets: n, x: n.x + Phaser.Math.Between(-320, 320), y: gy - Phaser.Math.Between(220, 380), angle: Phaser.Math.Between(-30, 30), alpha: 0, delay: 120 + i * 70, duration: 900, onComplete: () => n.destroy() });
    }
    this.time.delayedCall(380, () => {
      this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20).forEach(m => { this.damage(m, 3, m.x > p.x ? 1 : -1); this.sparkle(m.x, m.y - 40); });
      this.superSweep();
    });
  }
  // «Тисяча сердець»: Іра flings her coat open and a storm of hearts flies out over the whole screen;
  // like the other supers it hits every enemy in view for 3 (bosses too)
  heartStorm(p) {
    const cam = this.cameras.main, vw = this.scale.width, x0 = p.x, y0 = p.y - 120;
    const pink = this.add.rectangle(0, 0, vw, H, 0xff7fae, 0).setOrigin(0).setScrollFactor(0).setDepth(15);
    this.tweens.add({ targets: pink, fillAlpha: 0.28, duration: 180, yoyo: true, hold: 520, onComplete: () => pink.destroy() });
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = m => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, m.x > p.x ? 1 : -1); this.sparkle(m.x, m.y - 40); };
    for (let i = 0; i < 90; i++) {
      const h = this.add.image(x0, y0, 'love_heart', i % 3).setScale(0.2).setDepth(21);
      const tx = cam.scrollX + Phaser.Math.Between(-40, vw + 40), ty = cam.scrollY + Phaser.Math.Between(20, H - 40);
      this.tweens.add({ targets: h, x: tx, y: ty, scale: Phaser.Math.FloatBetween(0.45, 1.05), angle: Phaser.Math.Between(-40, 40), delay: 100 + i * 5, duration: Phaser.Math.Between(420, 760), ease: 'Cubic.out',
        onComplete: () => this.tweens.add({ targets: h, y: h.y - 60, alpha: 0, duration: 500, delay: Phaser.Math.Between(0, 300), onComplete: () => h.destroy() }) });
    }
    targets.forEach((m, i) => {   // a big heart homes in on every enemy
      const h = this.add.image(x0, y0, 'love_heart', 0).setScale(0.4).setDepth(22);
      this.tweens.add({ targets: h, x: m.x, y: m.y - 50, scale: 1.3, delay: 140 + i * 30, duration: 380, ease: 'Sine.in', onComplete: () => {
        strike(m); const bu = this.add.image(h.x, h.y, 'burst').setScale(0.25).setDepth(22).setTint(0xffb0c8); this.tweens.add({ targets: bu, scale: 0.6, alpha: 0, duration: 300, onComplete: () => bu.destroy() });
        this.tweens.add({ targets: h, scale: 0, alpha: 0, duration: 200, onComplete: () => h.destroy() }); } });
    });
    this.time.delayedCall(260, () => this.superSweep());
    this.time.delayedCall(900, () => targets.forEach(strike));
  }
  // «Гол!»: a blazing football kicked forward bounces from head to head across the screen; like the other supers it hits every enemy in view for 3 (bosses too)
  golKick(p) {
    const f = p.facing || 1, cam = this.cameras.main, vw = this.scale.width, L = Phaser.Math.Linear;
    const targets = this.mobs.getChildren().filter(m => m.alive && !this.graced(m) && m.x > cam.scrollX - 20 && m.x < cam.scrollX + vw + 20), hit = new Set();
    const strike = m => { if (hit.has(m) || !m.alive || this.graced(m)) return; hit.add(m); this.damage(m, 3, f); this.sparkle(m.x, m.y - 40); };
    const ahead = targets.filter(m => (m.x - p.x) * f >= -10).sort((a, b) => (a.x - b.x) * f);
    targets.filter(m => !ahead.includes(m)).forEach(m => this.time.delayedCall(200, () => strike(m)));   // enemies behind get the shockwave of the kick
    const ball = this.add.sprite(p.x + f * 46, p.y - 22, 'football_fire').play('fball').setOrigin(400 / 520, 0.5).setScale(0.5).setDepth(21).setVisible(false);
    const xEnd = f > 0 ? cam.scrollX + vw + 200 : cam.scrollX - 200;
    let last = 0;
    const side = () => {
      for (const a of this.arrows.getChildren()) if (a.active && a.body.enable && Math.abs(a.x - ball.x) < 60 && Math.abs(a.y - ball.y) < 70) this.breakArrow(a);
      for (const c of this.chests.getChildren()) if (!c.opened && !c.secret && Math.abs(c.x - ball.x) < 50 && Math.abs(c.y - ball.y) < 120) this.openChest(c);
      for (const m of ahead) if (m.alive && Math.abs(m.x - ball.x) < 40 && m.body && ball.y > m.body.y - 30 && ball.y < m.body.bottom) strike(m);
      const now = this.time.now; if (now - last > 50) { last = now; const sp = this.add.star(ball.x - Math.cos(ball.rotation) * 30, ball.y - Math.sin(ball.rotation) * 30, 4, 3, 9, Phaser.Math.RND.pick([0xffe14a, 0xff9a1e, 0xffffff])).setDepth(20).setBlendMode('ADD'); this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, angle: 180, duration: 380, onComplete: () => sp.destroy() }); }
    };
    const hop = i => {
      if (!ball.active) return;
      const m = ahead[i]; if (m && (!m.alive || hit.has(m))) return hop(i + 1);
      const a = { x: ball.x, y: ball.y }, b = m ? { x: m.x, y: (m.body ? m.body.y : m.y - 80) + 14 } : { x: xEnd, y: a.y - 150 };
      const d = Math.hypot(b.x - a.x, b.y - a.y), peak = Math.min(a.y, b.y) - Math.min(150, 30 + d * 0.3), c = 2 * peak - (a.y + b.y) / 2;
      this.tweens.addCounter({ from: 0, to: 1, duration: m ? 180 + d * 0.55 : 220 + d * 0.5, onUpdate: tw => {
        if (!ball.active) return; const k = tw.getValue();
        ball.x = L(a.x, b.x, k); ball.y = (1 - k) * (1 - k) * a.y + 2 * k * (1 - k) * c + k * k * b.y;
        ball.rotation = Math.atan2(2 * (1 - k) * (c - a.y) + 2 * k * (b.y - c), b.x - a.x); side();
      }, onComplete: () => {
        if (!ball.active) return;
        if (!m) { targets.forEach(strike); ball.destroy(); return; }
        strike(m); const bu = this.add.image(ball.x, ball.y, 'burst').setScale(0.25).setDepth(22); this.tweens.add({ targets: bu, scale: 0.6, alpha: 0, duration: 300, onComplete: () => bu.destroy() });
        SFX.play('hit'); this.cameras.main.shake(90, 0.004); hop(i + 1);
      } });
    };
    this.time.delayedCall(200, () => { ball.setVisible(true).setPosition(p.x + f * 46, p.y - 22); this.cameras.main.shake(120, 0.005); hop(0); });
    this.time.delayedCall(6000, () => { if (ball.active) { targets.forEach(strike); ball.destroy(); } });
  }
  openChest(c) {
    if (this.coop && !this.remoteHit && c.eid != null && !c.opened) COOP.send({ k: 'ch', i: c.eid });
    if (c.opened) return; if (c.secret) return this.openSecret(c); c.opened = true; c.setTexture('chest1'); SFX.play('check'); SFX.play('gem');
    this.sparkle(c.x, c.y - 20); this.tweens.add({ targets: c, scale: 0.9, yoyo: true, duration: 140 });
    const p = this.player, opts = ['shield', 'speed']; if (this.hearts < HEARTS) opts.push('heart', 'heart');
    const k = Phaser.Utils.Array.GetRandom(opts);
    const icon = { heart: ['heart', 0.6], shield: ['diamond', 0.5], speed: ['pebble', 1.2] }[k];
    const fx = this.add.image(c.x, c.y - 30, icon[0], 0).setScale(icon[1]).setDepth(22); this.tweens.add({ targets: fx, y: c.y - 110, alpha: 0, duration: 900, onComplete: () => fx.destroy() });
    if (k === 'heart') { this.hearts = Math.min(HEARTS, this.hearts + 1); this.hud(); this.banner(tr('+1 сердечко!'), 28); }
    else if (k === 'shield') { p.shieldT = 8000; this.shieldRing.setVisible(true); this.banner(tr('Щит!'), 32); }
    else { p.speedT = 8000; this.banner(tr('Швидкість!'), 32); }
  }
  // ---------- boss: Зомбі-король ----------
  spawnKing(x, y) {
    const k = this.king = this.mobs.create(x, y - 4, 'zking_walk').setScale(CS).setDepth(8);
    const fh = this.textures.get('zking_walk').get(0).height, B = [180, 90, 105, 368];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'king'; k.bossName = tr('ЗОМБІ-КОРОЛЬ'); k.walkAnim = 'zking_walk'; k.type = 'king'; k.isBoss = true; k.alive = true; k.maxHp = k.hp = 24; k.stun = 0; k.state = 'sleep'; k.t = 0; k.slams = 0; k.dir = -1;
    k.play('zking_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x;
    this.shocks = []; this.summoned = [];
  }
  startBoss() {
    const A = this.L.arena, k = this.king; if (!k || !k.alive || this.bossOn) return;
    this.bossOn = true; k.state = 'intro'; k.t = 900; k.anims.resume();
    const x0 = A.x0 * TILE, x1 = A.x1 * TILE;
    this.arenaWalls = this.physics.add.staticGroup();
    for (const wx of [x0 - 10, x1 + 10]) { const z = this.add.zone(wx, WORLD_H / 2, 20, WORLD_H * 2); this.physics.add.existing(z, true); this.arenaWalls.add(z); }
    this.wallCol = [this.physics.add.collider(this.player, this.arenaWalls), this.physics.add.collider(this.mobs, this.arenaWalls)];
    this.pillars = [];
    if (!k.noPillars) for (const wx of [x0 - TILE / 2, x1 + TILE / 2]) for (let r = 0; r < 4; r++) {
      const im = this.add.image(wx, 9 * TILE - TILE / 2 - r * TILE, 'tile_stone').setDisplaySize(TILE, TILE).setDepth(7).setAlpha(0);
      this.tweens.add({ targets: im, alpha: 1, delay: r * 80, duration: 200 }); this.pillars.push(im);
    }
    const w = this.scale.width, bw = Math.max(w, x1 - x0), cx = (x0 + x1) / 2;
    this.cameras.main.setBounds(cx - bw / 2, 0, bw, WORLD_H);
    this.banner(k.introName || (k.kind === 'captain' ? tr('Капітан-скелет!') : k.kind === 'queen' ? tr('Павучиха!') : tr('Зомбі-король!')), 40);
    this.cameras.main.shake(300, 0.006); SFX.play('sava');
    SFX.playMusic(this, 'music_boss');
    this.bossBar(true);
  }
  bossBar(create) {
    const w = this.scale.width, k = this.king, top = topInset(), bw = Math.min(520, w * 0.5), x = w / 2 - bw / 2, y = 62 + top;
    if (create || !this.bossUI) {
      this.bossUI && this.bossUI.destroy();
      this.bossUI = this.add.container(0, 0).setScrollFactor(0).setDepth(105);
      this.bossG = this.add.graphics(); this.bossName = txt(this, w / 2, y - 18, k.bossName || tr('БОС'), 22, '#ffffff', 6);
      this.bossUI.add([this.bossG, this.bossName]);
    }
    const g = this.bossG, kk = Math.max(0, k.hp / k.maxHp); g.clear();
    g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - 5, y - 5, bw + 10, 28, 10);
    g.fillStyle(0x5a1e2a, 1); g.fillRoundedRect(x, y, bw, 18, 7);
    if (kk > 0) { g.fillStyle(k.kind === 'dknight' ? (kk < 0.5 ? 0xd05aff : 0x9a3aff) : kk < 0.5 ? 0xff7a2a : 0xff3d5a, 1); g.fillRoundedRect(x, y, Math.max(14, bw * kk), 18, 7); }
    this.bossName.setPosition(w / 2, y - 18);
  }
  updateBoss(dt, time) {
    const k = this.king; if (!k) return;
    const p = this.player, A = this.L.arena;
    if (!this.bossOn && k.alive && p.x > A.trigger * TILE && !this.won) this.startBoss();
    // shockwaves
    for (const w of this.shocks) {
      if (!w.active) continue;
      w.x += w.vx * dt / 1000;
      if (w.x < A.x0 * TILE + 10 || w.x > A.x1 * TILE - 10) { this.tweens.add({ targets: w, alpha: 0, duration: 150, onComplete: () => w.destroy() }); w.active = false; continue; }
      if (time - (w.lastPuff || 0) > 90) { w.lastPuff = time; const c = this.add.image(w.x, w.y - 10, 'pebble', 1).setScale(0.5).setDepth(18); this.tweens.add({ targets: c, y: c.y - 40, x: c.x - Math.sign(w.vx) * 20, alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
      if (Math.abs(p.x - w.x) < 34 && p.body.bottom > w.y - 40) this.hurt(w.vx > 0 ? 1 : -1);
    }
    this.shocks = this.shocks.filter(w => w.active);
    if (!this.bossOn || !k.alive) return;
    if (k.bossUpdate) return k.bossUpdate(dt, time);
    if (k.kind === 'captain') return this.updateCaptain(k, dt, time);
    if (k.kind === 'queen') return this.updateQueen(k, dt, time);
    if (k.kind === 'lavagolem') return this.updateGolem(k, dt, time);
    if (k.kind === 'dknight') return this.updateDK(k, dt, time);
    const ph2 = k.hp <= k.maxHp / 2;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Король розлютився!'), 26); }
    k.t -= dt; const face = Math.sign(p.x - k.x) || k.dir;
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 2500; } }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      k.setVelocityX(Math.abs(p.x - k.x) > 60 ? k.dir * (ph2 ? 105 : 70) : 0);
      if (k.anims.currentAnim.key !== 'zking_walk') k.play('zking_walk');
      if (k.t <= 0) { k.state = 'tell'; k.t = ph2 ? 600 : 800; k.setVelocityX(0); k.play('zking_raise'); SFX.play('ready'); }
    } else if (k.state === 'tell') {
      k.setVelocityX(0); k.setTint(Math.floor(time / 90) % 2 ? 0xff8080 : 0xffffff);
      if (k.t <= 0) { k.clearTint(); k.state = 'slam'; k.t = 750; k.play('zking_slam'); this.time.delayedCall(120, () => this.kingSlam()); }
    } else if (k.state === 'slam') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = ph2 ? 2000 : 2500; } }
  }
  kingSlam() {
    const k = this.king; if (!k.alive || !this.bossOn) return;
    k.slams++; this.cameras.main.shake(380, 0.012); SFX.play('sava');
    const gy = k.body.bottom;
    const b = this.add.image(k.x + (k.flipX ? -60 : 60), gy - 10, 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 0.9, alpha: 0, duration: 350, onComplete: () => b.destroy() });
    for (const d of [-1, 1]) {
      const w = this.add.sprite(k.x + d * 70, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.75).setDepth(9).play('shockwave');
      w.setFlipX(d < 0); w.vx = d * (k.ph2 ? 300 : 250); w.active = true; this.shocks.push(w);
    }
    if (k.slams % 2 === 0) {
      this.summoned = this.summoned.filter(m => m.active && m.alive);
      const A = this.L.arena;
      for (const cx of [A.x0 + 1.5, A.x1 - 1.5]) {
        if (this.summoned.length >= 3) break;
        const x = cx * TILE, m = this.spawnMob('zombie', x, 9 * TILE); m.stun = 900; m.dir = Math.sign(this.player.x - x) || 1; m.summoned = true;
        m.y += 70; m.body.enable = false; m.setAlpha(0.2);
        this.tweens.add({ targets: m, y: m.y - 70, alpha: 1, duration: 700, ease: 'Quad.out', onComplete: () => { if (m.active) m.body.enable = true; } });
        for (let i = 0; i < 8; i++) { const c = this.add.image(x + Phaser.Math.Between(-30, 30), 9 * TILE - 4, 'pebble', i % 2).setScale(0.6).setDepth(19); this.tweens.add({ targets: c, y: c.y - Phaser.Math.Between(40, 90), x: c.x + Phaser.Math.Between(-40, 40), alpha: 0, duration: 600, onComplete: () => c.destroy() }); }
        this.summoned.push(m);
      }
    }
  }
  killKing(k) {
    k.alive = false; k.state = 'dead'; k.body.enable = false; k.anims.stop(); k.setTexture('zking_dead'); SFX.play('kill'); SFX.play('win');
    this.cameras.main.shake(500, 0.016); this.cameras.main.flash(300, 255, 240, 200);
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => { const b = this.add.image(k.x + Phaser.Math.Between(-60, 60), k.y - Phaser.Math.Between(40, 200), 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() }); });
    const cr = this.add.image(k.x, k.y - 215, 'zcrown').setScale(0.7).setDepth(21);
    this.tweens.add({ targets: cr, y: k.y - 330, angle: 200, duration: 450, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: cr, y: k.y - 14, x: cr.x + 60, angle: 360, duration: 700, ease: 'Bounce.out' }) });
    this.tweens.add({ targets: k, alpha: 0, angle: k.flipX ? 12 : -12, delay: 500, duration: 900, onComplete: () => k.destroy() });
    this.summoned.forEach(m => m.active && m.alive && this.kill(m, 1));
    this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.time.delayedCall(700, () => {
      const d = this.dias.create(k.x, k.y - 60, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
      this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
    });
    this.endArena(); this.banner(tr('Перемога над королем!'), 34);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
  endArena() {
    this.bossOn = false;
    if (this.wallCol) this.wallCol.forEach(c => this.physics.world.removeCollider(c)); this.wallCol = null;
    if (this.arenaWalls) { this.arenaWalls.clear(true, true); this.arenaWalls = null; }
    (this.pillars || []).forEach((im, i) => this.tweens.add({ targets: im, y: im.y + 30, alpha: 0, angle: Phaser.Math.Between(-30, 30), delay: i * 50, duration: 350, onComplete: () => im.destroy() })); this.pillars = [];
    this.cameras.main.setBounds(0, 0, this.L.W * TILE, WORLD_H);
    SFX.playMusic(this, this.LV.music);
  }
  resetArena() {
    const k = this.king; this.endArena();
    this.summoned.forEach(m => m.active && m.destroy()); this.summoned = [];
    this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.bossUI && this.bossUI.setVisible(false); this.bossUI && this.bossUI.destroy(); this.bossUI = null;
    this.clearCaptainFx(); this.clearGolemFx();
    if (k && k.bossReset) { k.bossReset(); return; }
    if (k && k.kind === 'dknight') { this.tweens.killTweensOf(k); k.setAngle(0); k.combo = 0; k.ph2 = k.hp <= k.maxHp / 2; }
    if (k && k.alive && k.kind === 'queen') this.resetQueen(k);
    else if (k && k.alive) {
      // a golem caught mid-jump flies through blocks: without this he falls under the map
      if (k.kind === 'lavagolem') { k.noCollide = false; k.setScale(CS * 1.3); }
      this.tweens.killTweensOf(k); k.body.setAllowGravity(true); k.state = 'sleep'; k.clearTint(); k.setVelocity(0, 0); k.setPosition(k.homeX, 9 * TILE - 4); k.play(k.walkAnim); k.anims.pause(); k.setFlipX(true); }
  }
  killBoss(k) { if (k.bossKill) return k.bossKill(); if (k.kind === 'captain') this.killCaptain(k); else if (k.kind === 'queen') this.killQueen(k); else if (k.kind === 'lavagolem') this.killGolem(k); else if (k.kind === 'dknight') this.killDK(k); else this.killKing(k); }
  // ---------- boss: Павучиха ----------
  queenHang(k, y) {
    k.hangMode = true; k.body.setAllowGravity(false); k.setVelocity(0, 0); k.setTexture('c3_queen_hang', 0); k.setOrigin(0.5, 15 / 380); k.play('queen_hang');
    k.body.setSize(220, 170).setOffset(180, 20); if (y != null) k.y = y;
  }
  queenStand(k) {
    k.hangMode = false; k.setTexture('c3_queen_walk', 0); k.setOrigin(0.5, 365 / 380); k.body.setSize(200, 165).setOffset(220, 200); k.body.setAllowGravity(true); k.y = 9 * TILE - 2; k.play('queen_walk');
  }
  spawnQueen(x) {
    const k = this.king = this.mobs.create(x, 0, 'c3_queen_hang').setScale(0.95).setDepth(8);
    k.kind = 'queen'; k.bossName = tr('ПАВУЧИХА'); k.walkAnim = 'queen_hang'; k.type = 'queen'; k.isBoss = true; k.alive = true; k.maxHp = k.hp = 28; k.stun = 0; k.state = 'sleep'; k.t = 0; k.cycles = 0; k.volleys = 0; k.dir = -1; k.homeX = x;
    k.ceilY = this.ceilBelow(x); k.hangY = k.ceilY + 80; this.queenHang(k, k.hangY); k.thread = this.add.graphics().setDepth(7);
    this.shocks = []; this.summoned = []; this.qFx = [];
  }
  clearQueenFx() {
    (this.qFx || []).forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.qFx = [];
    this.webs && this.webs.clear(true, true);
    const k = this.king; if (k && k.stars) { k.stars.destroy(); k.stars = null; }
  }
  resetQueen(k) {
    this.clearQueenFx(); this.tweens.killTweensOf(k); k.clearTint(); k.harmless = false; k.state = 'sleep'; k.volleys = 0; k.x = k.homeX; this.queenHang(k, k.hangY); k.anims.pause();
  }
  updateQueen(k, dt, time) {
    const p = this.player, A = this.L.arena, ph2 = k.hp <= k.maxHp / 2, x0 = (A.x0 + 2) * TILE, x1 = (A.x1 - 2) * TILE;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Павучиха розлютилась!'), 26); }
    k.thread.clear(); if (k.hangMode) { k.thread.lineStyle(4, 0xe8e8ff, 0.9); k.thread.lineBetween(k.x, k.ceilY, k.x, k.y + 10); }
    if (k.stars) { k.stars.setPosition(k.x, k.y - 200); k.stars.rotation += dt / 300; }
    k.t -= dt;
    const faceHang = () => k.setFlipX(p.x > k.x);
    if (k.state === 'intro') { k.anims.resume(); if (k.t <= 0) { k.state = 'hang'; k.t = 1200; } }
    else if (k.state === 'hang') {
      faceHang(); const tx = Phaser.Math.Clamp(p.x, x0, x1), sp = (ph2 ? 120 : 80) * dt / 1000;
      k.x += Phaser.Math.Clamp(tx - k.x, -sp, sp);
      if (k.t <= 0) { k.state = 'tell'; k.t = ph2 ? 550 : 700; k.play('queen_tell'); SFX.play('ready'); }
    } else if (k.state === 'tell') {
      faceHang();
      if (k.t <= 0) {
        k.play('queen_hang'); const n = ph2 ? 4 : 3, mx = k.x + (k.flipX ? 65 : -65), my = k.y + 64, base = Math.atan2(p.y - 60 - my, p.x - mx);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.28, w = this.webs.create(mx, my, 'c3_web').setScale(0.8).setDepth(12);
          w.body.setAllowGravity(false); w.body.setCircle(22, 8, 8); w.setVelocity(Math.cos(a) * 300, Math.sin(a) * 300); this.time.delayedCall(3500, () => w.active && w.destroy());
        }
        SFX.play('swing'); k.volleys++;
        if (k.volleys >= 2) { k.state = 'predrop'; k.t = 450; } else { k.state = 'hang'; k.t = ph2 ? 1000 : 1300; }
      }
    } else if (k.state === 'predrop') {
      if (k.t <= 0) {
        k.state = 'drop'; k.volleys = 0; k.anims.stop(); SFX.play('fall'); k.harmless = true;
        this.tweens.add({ targets: k, y: 9 * TILE - 185, duration: 420, ease: 'Quad.in', onComplete: () => {
          if (!k.alive) return; this.queenStand(k); k.anims.stop(); k.setFlipX(p.x < k.x); this.cameras.main.shake(260, 0.012); this.puff(k.x - 60, k.y); this.puff(k.x + 60, k.y);
          k.state = 'dazed'; k.t = ph2 ? 2500 : 3000; k.harmless = true; k.setTint(0xd8c8ff);
          const st = k.stars = this.add.container(k.x, k.y - 200).setDepth(20); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; st.add(this.add.star(Math.cos(a) * 60, Math.sin(a) * 18, 5, 7, 16, 0xffe27a).setStrokeStyle(3, 0x1c1420)); }
          this.banner(tr('БИЙ!'), 30);
        } });
      }
    } else if (k.state === 'dazed') {
      if (k.t <= 0) {
        k.clearTint(); if (k.stars) { k.stars.destroy(); k.stars = null; }
        k.state = 'climb'; k.cycles++; this.queenHang(k, 9 * TILE - 185); faceHang(); SFX.play('jump');
        this.tweens.add({ targets: k, y: k.hangY, duration: 650, ease: 'Quad.out', onComplete: () => { if (!k.alive) return; k.harmless = false; k.state = 'hang'; k.t = ph2 ? 900 : 1200; } });
        if (k.cycles % 2 === 0) this.queenSummon(k);
      }
    }
  }
  queenSummon(k) {
    this.summoned = this.summoned.filter(m => m.active && m.alive);
    const fl = this.add.circle(k.x, 9 * TILE - 80, 30, 0xc84aff, 0.7).setDepth(19); this.qFx.push(fl);
    this.tweens.add({ targets: fl, scale: 6, alpha: 0, duration: 500, onComplete: () => fl.destroy() }); SFX.play('ilya');
    for (let i = 0; i < 3 && this.summoned.length < 4; i++) {
      const x = k.x + (i - 1) * 70, m = this.spawnMob('spider', x, 9 * TILE); m.setScale(CS * 0.7); m.stun = 500; m.dir = Math.sign(this.player.x - x) || 1; m.summoned = true; m.setVelocity((i - 1) * 140, -260);
      this.summoned.push(m);
    }
  }
  killQueen(k) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.harmless = true; k.body.enable = false; k.clearTint(); SFX.play('kill'); SFX.play('win');
    this.cameras.main.shake(500, 0.016); this.cameras.main.flash(300, 240, 220, 255);
    this.clearQueenFx(); k.thread.clear();
    this.summoned.forEach(m => m.active && m.alive && this.kill(m, 1));
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => { const b = this.add.image(k.x + Phaser.Math.Between(-80, 80), k.y - Phaser.Math.Between(20, 140), 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() }); });
    const curl = () => {
      k.anims.stop(); k.setTexture('c3_queen_walk', 0); k.setOrigin(0.5, 365 / 380); k.y = 9 * TILE - 2; k.setFlipY(true); k.setOrigin(0.5, 0.55);
      this.tweens.add({ targets: k, scaleY: 0.5, scaleX: 0.75, angle: k.flipX ? -10 : 10, duration: 400, ease: 'Quad.out' });
      this.tweens.add({ targets: k, alpha: 0, delay: 600, duration: 900, onComplete: () => k.destroy() });
      this.time.delayedCall(500, () => {
        const d = this.dias.create(k.x, 9 * TILE - 70, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
        this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
      });
    };
    if (k.hangMode) { k.anims.stop(); this.tweens.add({ targets: k, y: 9 * TILE - 185, duration: 380, ease: 'Quad.in', onComplete: () => { this.cameras.main.shake(200, 0.01); curl(); } }); }
    else curl();
    this.endArena(); this.banner(tr('Перемога над павучихою!'), 30);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
  // ---------- boss: Капітан-скелет ----------
  spawnCaptain(x, y) {
    const k = this.king = this.mobs.create(x, y - 4, 'i2_cap_walk').setScale(CS).setDepth(8);
    const fh = this.textures.get('i2_cap_walk').get(0).height, B = [205, 150, 110, 330];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'captain'; k.bossName = tr('КАПІТАН-СКЕЛЕТ'); k.walkAnim = 'cap_walk'; k.type = 'captain'; k.isBoss = true; k.alive = true; k.maxHp = k.hp = 26; k.stun = 0; k.state = 'sleep'; k.t = 0; k.cycles = 0; k.dir = -1;
    k.play('cap_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x;
    const A = this.L.arena;
    this.cannon = this.add.sprite((A.x1 - 1.3) * TILE, 9 * TILE, 'i2_cannon', 0).setOrigin(0.5, 236 / 260).setScale(0.8).setFlipX(true).setDepth(6);
    this.shocks = []; this.summoned = []; this.balls = []; this.capFx = [];
  }
  clearCaptainFx() {
    (this.balls || []).forEach(b => b.destroy()); this.balls = [];
    (this.capFx || []).forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.capFx = [];
    if (this.cannon) { this.tweens.killTweensOf(this.cannon); this.cannon.setFrame(0).setScale(0.8); }
  }
  updateCaptain(k, dt, time) {
    const p = this.player, A = this.L.arena, deckY = 9 * TILE, ph2 = k.hp <= k.maxHp / 2;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Капітан розлютився!'), 26); }
    // cannon balls roll and bounce along the deck
    for (const b of this.balls) {
      if (!b.active) continue;
      b.x += b.vx * dt / 1000; b.bt += dt; b.y = deckY - 16 - Math.abs(Math.sin(b.bt / 170)) * 26; b.angle += b.vx * dt / 1000 * 2.2;
      if (b.x < A.x0 * TILE + 16) { this.puff(b.x, deckY); b.destroy(); continue; }
      if (Math.abs(p.x - b.x) < 30 && p.body.bottom > b.y - 12) this.hurt(b.vx > 0 ? 1 : -1);
    }
    this.balls = this.balls.filter(b => b.active);
    k.t -= dt; const face = Math.sign(p.x - k.x) || k.dir;
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 2000; } }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      k.setVelocityX(Math.abs(p.x - k.x) > 90 ? k.dir * (ph2 ? 115 : 80) : 0);
      if (!k.anims.isPlaying || k.anims.currentAnim.key !== 'cap_walk') k.play('cap_walk');
      if (k.t <= 0) {
        k.cycles++; k.setVelocityX(0);
        if (k.cycles % 2 === 1) { k.state = 'cannon'; k.t = ph2 ? 600 : 800; k.anims.stop(); k.setTexture('i2_cap_walk', 0); this.cannon.setFrame(1); SFX.play('ready');
          this.tweens.add({ targets: this.cannon, scale: 0.86, yoyo: true, repeat: -1, duration: 90 }); }
        else { k.state = 'tell'; k.t = ph2 ? 420 : 560; k.play('cap_tell'); SFX.play('ready'); }
      }
    } else if (k.state === 'cannon') {
      k.setVelocityX(0);
      if (k.t <= 0) {
        this.tweens.killTweensOf(this.cannon); this.cannon.setFrame(0).setScale(0.8);
        const mx = this.cannon.x - 70, b = this.add.image(mx, deckY - 16, 'i2_ball').setScale(0.8).setDepth(12); b.vx = -(ph2 ? 400 : 320); b.bt = 0; this.balls.push(b);
        for (let i = 0; i < 6; i++) { const c = this.add.circle(mx - 10, deckY - 40 + Phaser.Math.Between(-12, 12), Phaser.Math.Between(10, 18), 0xe8e8f0, 0.85).setDepth(13); this.tweens.add({ targets: c, x: c.x - Phaser.Math.Between(20, 60), y: c.y - Phaser.Math.Between(10, 40), alpha: 0, scale: 2, duration: 600, onComplete: () => c.destroy() }); }
        this.cameras.main.shake(200, 0.008); SFX.play('sava');
        k.state = 'walk'; k.t = ph2 ? 1500 : 1900;
      }
    } else if (k.state === 'tell') {
      k.setVelocityX(0); k.setFlipX(face < 0); k.setTint(Math.floor(time / 90) % 2 ? 0xff9090 : 0xffffff);
      if (k.t <= 0) {
        k.clearTint(); k.state = 'air'; k.dir = face; k.anims.stop(); k.setTexture('i2_cap_swing', 0);
        const tx = Phaser.Math.Clamp(p.x - k.dir * 70, (A.x0 + 1.5) * TILE, (A.x1 - 1.5) * TILE), y0 = k.y;
        k.body.setAllowGravity(false); k.setVelocity(0, 0); SFX.play('jump');
        this.tweens.add({ targets: k, x: tx, duration: 640, ease: 'Linear' });
        this.tweens.add({ targets: k, y: y0 - 190, duration: 320, ease: 'Quad.out', yoyo: true, onComplete: () => { if (k.alive) this.captainLand(k); } });
      }
    } else if (k.state === 'recover') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = ph2 ? 1600 : 2100; } }
  }
  captainLand(k) {
    const p = this.player, ph2 = k.hp <= k.maxHp / 2;
    k.body.setAllowGravity(true); k.setVelocity(0, 0); this.cameras.main.shake(220, 0.01); this.puff(k.x, k.y);
    k.setFrame(1); SFX.play('swing');
    const d = p.x - k.x; if (Math.abs(d) < 160 && Math.abs(p.y - k.y) < 130) this.hurt(Math.sign(d) || k.dir);
    k.state = 'recover'; k.t = ph2 ? 500 : 750;
    this.time.delayedCall(250, () => { if (k.alive && this.bossOn) { k.play('cap_walk'); this.dropBarrels(); } });
  }
  dropBarrels() {
    const p = this.player, A = this.L.arena, deckY = 9 * TILE;
    this.capFx = this.capFx.filter(o => o.active);
    const xs = [p.x - 170, p.x, p.x + 170].map(x => Phaser.Math.Clamp(x, (A.x0 + 0.8) * TILE, (A.x1 - 0.8) * TILE));
    xs.forEach((x, i) => {
      const sh = this.add.ellipse(x, deckY - 2, 80, 16, 0x1c1420, 0.45).setDepth(6).setScale(0.2); this.capFx.push(sh);
      this.tweens.add({ targets: sh, scale: 1, duration: 800 });
      this.time.delayedCall(800, () => {
        if (!this.bossOn || !sh.active) return;
        const b = this.add.image(x, this.cameras.main.scrollY - 60, 'i2_barrel').setScale(0.8).setDepth(12); this.capFx.push(b);
        this.tweens.add({ targets: b, y: deckY - 34, angle: Phaser.Math.Between(-40, 40), duration: 320, ease: 'Quad.in', onComplete: () => {
          if (!b.active) return; SFX.play('hit'); this.cameras.main.shake(100, 0.005);
          const pl = this.player; if (Math.abs(pl.x - x) < 48 && pl.body.bottom > deckY - 100) this.hurt(pl.x < x ? -1 : 1);
          for (let j = 0; j < 7; j++) { const c = this.add.rectangle(x + Phaser.Math.Between(-20, 20), deckY - 30, Phaser.Math.Between(8, 16), Phaser.Math.Between(6, 12), j % 2 ? 0xa5683c : 0x4a4a56).setDepth(13); this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-70, 70), y: c.y - Phaser.Math.Between(20, 70), angle: 200, alpha: 0, duration: 500, onComplete: () => c.destroy() }); }
          b.destroy(); sh.destroy();
        } });
      });
    });
  }
  killCaptain(k) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.body.enable = false; k.anims.stop(); k.clearTint(); k.setTexture('i2_cap_dead'); SFX.play('kill'); SFX.play('win');
    this.cameras.main.shake(500, 0.016); this.cameras.main.flash(300, 255, 240, 200);
    this.clearCaptainFx();
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => { const b = this.add.image(k.x + Phaser.Math.Between(-60, 60), k.y - Phaser.Math.Between(40, 180), 'burst').setScale(0.4).setDepth(20); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() }); });
    const hat = this.add.image(k.x, k.y - 185, 'i2_cap_hat').setScale(0.6).setDepth(21);
    this.tweens.add({ targets: hat, y: k.y - 320, angle: k.flipX ? -220 : 220, duration: 450, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: hat, y: k.y - 18, x: hat.x + (k.flipX ? -70 : 70), angle: k.flipX ? -360 : 360, duration: 700, ease: 'Bounce.out' }) });
    this.time.delayedCall(450, () => {
      for (let j = 0; j < 12; j++) { const c = this.add.rectangle(k.x + Phaser.Math.Between(-30, 30), k.y - Phaser.Math.Between(20, 160), Phaser.Math.Between(8, 12), Phaser.Math.Between(18, 34), 0xf4f0e2).setStrokeStyle(2, 0x1c1420).setDepth(19);
        this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-90, 90), y: k.y - 6, angle: Phaser.Math.Between(-300, 300), duration: Phaser.Math.Between(500, 800), ease: 'Bounce.out', onComplete: () => this.tweens.add({ targets: c, alpha: 0, delay: 900, duration: 400, onComplete: () => c.destroy() }) }); }
    });
    this.tweens.add({ targets: k, alpha: 0, scaleY: CS * 0.3, delay: 450, duration: 500, onComplete: () => k.destroy() });
    this.time.delayedCall(700, () => {
      const d = this.dias.create(k.x, k.y - 60, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
      this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
    });
    this.endArena(); this.banner(tr('Перемога над капітаном!'), 32);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
  // ---------- level 4 foes: brute, ifrit, lava fireballs ----------
  updateBrute(m, dt) {
    const p = this.player, dx = p.x - m.x; m.atkT -= dt;
    if (m.raising) { m.setVelocityX(0); return true; }
    if (m.atkT <= 0 && Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 100) {
      m.raising = true; m.setVelocityX(0); m.anims.stop(); m.setTexture('n4_brute_slam', 0); m.dir = Math.sign(dx) || 1; m.setFlipX(m.dir < 0); SFX.play('ready');
      this.tweens.add({ targets: m, x: m.x + 2, yoyo: true, repeat: 7, duration: 50 });
      this.time.delayedCall(800, () => {
        if (!m.active || !m.alive) return;
        m.setFrame(1); SFX.play('sava'); this.cameras.main.shake(200, 0.007);
        const gy = m.body.bottom; this.puff(m.x + m.dir * 70, gy);
        for (const d of [-1, 1]) this.miniShock(m.x + d * 50, gy, d, 200);
        const d2 = this.player.x - m.x; if (Math.sign(d2) === m.dir && Math.abs(d2) < 125 && Math.abs(this.player.y - m.y) < 100) this.hurt(m.dir);
        this.time.delayedCall(450, () => { if (!m.active || !m.alive) return; m.raising = false; m.atkT = 1900; m.play('brute_walk'); });
      });
      return true;
    }
    return false;
  }
  miniShock(x, gy, dir, dist) {
    const w = this.add.sprite(x, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.5).setDepth(9).setTint(0xffb070).play('shockwave');
    w.setFlipX(dir < 0); w.vx = dir * 280; w.left = dist; (this.miniShocks = this.miniShocks || []).push(w);
  }
  updateIfrit(m, dt) {
    const p = this.player, t = this.time.now, dx = p.x - m.x, near = Math.abs(dx) < 620;
    const tx = near ? Phaser.Math.Clamp(p.x + (m.x < p.x ? -250 : 250), m.homeX - 280, m.homeX + 280) : m.homeX + Math.sin(t / 1300 + m.ph) * 120;
    m.x += (tx - m.x) * Math.min(1, dt / 700); m.y = m.homeY + Math.sin(t / 420 + m.ph) * 12; m.setVelocity(0, 0); m.setFlipX(dx < 0);
    if (m.telling) return;
    m.shootT -= dt;
    if (m.shootT <= 0 && near && Math.abs(dx) > 60) {
      m.telling = true; m.play('ifrit_tell'); SFX.play('ready');
      this.time.delayedCall(500, () => {
        m.telling = false; m.shootT = 2400 + Math.random() * 600; if (!m.active || !m.alive) return; m.play('ifrit_walk');
        const n = Math.random() < 0.5 ? 1 : 2;
        for (let i = 0; i < n; i++) this.time.delayedCall(i * 260, () => {
          if (!m.active || !m.alive) return;
          const pl = this.player, sx = m.x + (pl.x < m.x ? -40 : 40), sy = m.y - 90, an = Math.atan2(pl.y - 60 - sy, pl.x - sx);
          const a = this.arrows.create(sx, sy, 'n4_sfire').setScale(0.8).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(40, 30);
          a.setRotation(an); a.setVelocity(Math.cos(an) * 300, Math.sin(an) * 300); SFX.play('swing');
          this.time.delayedCall(3000, () => a.active && a.destroy());
        });
      });
    }
  }
  updateFire(dt, time) {
    const p = this.player;
    for (const w of (this.miniShocks || [])) {
      if (!w.active) continue;
      const step = w.vx * dt / 1000; w.x += step; w.left -= Math.abs(step);
      if (time - (w.lastPuff || 0) > 90) { w.lastPuff = time; const c = this.add.image(w.x, w.y - 10, 'pebble', 1).setScale(0.45).setDepth(18); this.tweens.add({ targets: c, y: c.y - 36, alpha: 0, duration: 380, onComplete: () => c.destroy() }); }
      if (Math.abs(p.x - w.x) < 30 && p.body.bottom > w.y - 34 && !p.low) this.hurt(w.vx > 0 ? 1 : -1);
      const row = this.L.grid[Math.floor((w.y + 6) / TILE)];
      if (w.left <= 0 || !row || !isSolid(row[Math.floor(w.x / TILE)])) { w.active = false; this.tweens.add({ targets: w, alpha: 0, duration: 150, onComplete: () => w.destroy() }); }
    }
    if (this.miniShocks) this.miniShocks = this.miniShocks.filter(w => w.active);
    for (const a of this.arrows.getChildren()) if (a.fire && a.active && a.body.velocity.y > 0 && a.y > a.lavaY) { this.tweens.killTweensOf(a); a.destroy(); }
    for (const sp of (this.fireSpawners || [])) {
      if (Math.abs(p.x - sp.x) > 560) { if (sp.bubble) { sp.bubble.destroy(); sp.bubble = null; } sp.state = 'idle'; continue; }
      sp.t -= dt;
      if (sp.state === 'idle' && sp.t <= 0) { sp.state = 'tell'; sp.t = 800; sp.bubble = this.add.sprite(sp.x, sp.y - 2, 'n4_bubble').setOrigin(0.5, 90 / 110).setScale(0.9).setDepth(6).play('bubble'); this.tweens.add({ targets: sp.bubble, scale: 1.2, yoyo: true, repeat: 3, duration: 100 }); }
      else if (sp.state === 'tell' && sp.t <= 0) {
        sp.bubble && sp.bubble.destroy(); sp.bubble = null; sp.state = 'idle'; sp.t = 2300 + Math.random() * 900;
        const a = this.arrows.create(sp.x, sp.y - 16, 'n4_fireball').setScale(0.5).setDepth(12).play('fireb'); a.body.setAllowGravity(true); a.body.setSize(70, 70);
        a.fire = true; a.lavaY = sp.y + 10; a.setVelocity(0, -820); SFX.play('swing');
        for (let i = 0; i < 6; i++) { const c = this.add.circle(sp.x + Phaser.Math.Between(-20, 20), sp.y - 6, Phaser.Math.Between(4, 7), i % 2 ? 0xffd23f : 0xff7a1a).setDepth(9); this.tweens.add({ targets: c, y: c.y - Phaser.Math.Between(30, 70), x: c.x + Phaser.Math.Between(-30, 30), alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
      }
    }
  }
  // ---------- boss: Лавовий голем ----------
  spawnGolem(x, y) {
    const k = this.king = this.mobs.create(x, y - 4, 'n4_golem_walk').setScale(CS * 1.3).setDepth(8);
    const fh = this.textures.get('n4_golem_walk').get(0).height, B = [235, 260, 130, 380];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'lavagolem'; k.bossName = tr('ЛАВОВИЙ ГОЛЕМ'); k.introName = tr('Лавовий голем!'); k.walkAnim = 'lgolem_walk'; k.type = 'lavagolem'; k.isBoss = true; k.alive = true;
    k.maxHp = k.hp = 30; k.stun = 0; k.state = 'sleep'; k.t = 0; k.cycles = 0; k.dir = -1;
    k.play('lgolem_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x;
    this.shocks = []; this.summoned = []; this.rocks = []; this.golemFx = []; this.lavaSprites = []; this.lavaOn = false;
  }
  clearGolemFx() {
    (this.rocks || []).forEach(r => r.destroy()); this.rocks = [];
    (this.golemFx || []).forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.golemFx = [];
    (this.lavaSprites || []).forEach(o => o.destroy()); this.lavaSprites = []; this.lavaOn = false;
    (this.floorTiles || []).forEach(t => t.clearTint());
  }
  floorTop() { return 9 * TILE; }
  // hero standing on an island (raised platform in the arena) within the golem's reach
  onIslandNear(k) {
    const p = this.player, onG = p.body.blocked.down || p.body.touching.down;
    if (!onG || p.body.bottom > this.floorTop() - 20 || Math.abs(p.x - k.x) > 240) return false;
    const r = Math.floor((p.body.bottom + 4) / TILE), c = Math.floor(p.x / TILE), g = this.L.grid;
    return !!(g[r] && (g[r][c] === '=' || g[r][Math.floor((p.body.x + 4) / TILE)] === '=' || g[r][Math.floor((p.body.right - 4) / TILE)] === '='));
  }
  smashIsland() {
    const p = this.player, g = this.L.grid, r = Math.floor((p.body.bottom + 4) / TILE);
    let c0 = Math.floor(p.x / TILE); if (g[r][c0] !== '=') c0 = g[r][c0 - 1] === '=' ? c0 - 1 : c0 + 1;
    let a = c0, b = c0; while (g[r][a - 1] === '=') a--; while (g[r][b + 1] === '=') b++;
    this.cameras.main.shake(320, 0.012); SFX.play('sava');
    for (let c = a; c <= b; c++) {
      const t = this.solids.getChildren().find(o => o.active && Math.abs(o.x - (c * TILE + TILE / 2)) < 2 && Math.abs(o.y - (r * TILE + TILE / 2)) < 2); if (!t) continue;
      g[r][c] = '.'; t.body.enable = false; t.setVisible(false); this.puff(t.x, t.y + 20);
      for (let i = 0; i < 3; i++) { const sh = this.add.rectangle(t.x, t.y, 14, 14, 0x8a8498).setDepth(9); this.tweens.add({ targets: sh, x: sh.x + Phaser.Math.Between(-50, 50), y: sh.y + 120, angle: 200, alpha: 0, duration: 600, onComplete: () => sh.destroy() }); }
      this.time.delayedCall(6000, () => { if (!t.active) return; g[r][c] = '='; t.body.enable = true; t.setVisible(true).setAlpha(0); this.tweens.add({ targets: t, alpha: 1, duration: 300 }); });
    }
  }
  // sprite x where the golem fits on the arena floor past the islands in front of him, or null
  golemLandX(k, dir) {
    const g = this.L.grid, A = this.L.arena, bw = k.body.width, rTop = Math.floor((this.floorTop() - k.body.height) / TILE);
    const free = c => c >= A.x0 && c <= A.x1 && g.slice(rTop, 9).every(row => !isSolid(row[c]));
    let c = Math.floor(k.body.center.x / TILE) + dir;
    while (c >= A.x0 && c <= A.x1 && free(c)) c += dir;
    for (; c >= A.x0 && c <= A.x1; c += dir) {
      if (!free(c)) continue;
      let e = c; while (free(e + dir)) e += dir;
      const lo = Math.min(c, e) * TILE, hi = (Math.max(c, e) + 1) * TILE;
      if (hi - lo >= bw + 1) return (dir > 0 ? lo + bw / 2 + 0.5 : hi - bw / 2 - 0.5) + (k.x - k.body.center.x);
      c = e;
    }
    return null;
  }
  updateGolem(k, dt, time) {
    const p = this.player, A = this.L.arena, ph2 = k.hp <= k.maxHp / 2;
    if (ph2 && !k.ph2) { k.ph2 = true; k.walkAnim = 'lgolem_angry'; this.banner(tr('Голем розлютився!'), 26); }
    // rocks in flight
    for (const r of this.rocks) {
      if (!r.active) continue;
      r.vy += 1300 * dt / 1000; r.x += r.vx * dt / 1000; r.y += r.vy * dt / 1000; r.angle += 0.4 * dt;
      if (Math.abs(p.x - r.x) < 38 && Math.abs(p.y - 55 - r.y) < 62) { this.hurt(r.vx > 0 ? 1 : -1); this.rockSplash(r.x, this.groundBelow(r.x, r.y - 10)); r.destroy(); continue; }
      const gy = this.groundBelow(r.x, r.y - 20); if (r.vy > 0 && r.y >= gy - 12) { this.rockSplash(r.x, gy); r.destroy(); }
    }
    this.rocks = this.rocks.filter(r => r.active);
    for (const f of this.golemFx) if (f.splash && f.active && f.alpha > 0.35 && Math.abs(p.x - f.x) < 30 && p.body.bottom > f.y - 24 && p.body.bottom < f.y + 20) this.hurt(p.x < f.x ? -1 : 1);
    // lava floor
    if (this.lavaOn && p.body.bottom >= this.floorTop() - 3 && (p.body.blocked.down || p.body.touching.down) && p.x > A.x0 * TILE && p.x < A.x1 * TILE) this.hurt(p.x < k.x ? -1 : 1);
    k.t -= dt; const face = Math.sign(p.x - k.x) || k.dir;
    const flick = () => k.setTint(Math.floor(time / 90) % 2 ? 0xffa060 : 0xffffff);
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 2000; } }
    else if (k.state === 'walk' && (k.smashCd = Math.max(0, (k.smashCd || 0) - dt)) <= 0 && this.onIslandNear(k)) {
      // the hero hides on an island next to the golem: he winds up and smashes it (it grows back in 6 s)
      k.state = 'smashTell'; k.t = ph2 ? 600 : 750; k.setVelocityX(0); k.anims.stop(); k.setTexture('n4_golem_slam', 0); k.dir = face; k.setFlipX(face < 0); SFX.play('ready');
    }
    else if (k.state === 'smashTell') {
      k.setVelocityX(0); flick();
      if (k.t <= 0) { k.clearTint(); k.setFrame(1); this.smashIsland(); k.smashCd = 5000; k.state = 'recover'; k.t = 700; }
    }
    else if (k.state === 'jumpTell') {
      k.setVelocityX(0);
      if (k.t <= 0) {
        // islands are lower than the golem is tall, so he flies through them and lands by hand on the floor
        const T = Phaser.Math.Clamp(0.6 + Math.abs(k.jumpX - k.x) / 1400, 0.75, 1.1);
        this.tweens.killTweensOf(k); k.setScale(CS * 1.3); k.setTexture('n4_golem_walk', 0); k.noCollide = true;
        k.setVelocity((k.jumpX - k.x) / T, -GRAV * T / 2); SFX.play('swing'); this.puff(k.x, k.body.bottom);
        k.state = 'jump';
      }
    }
    else if (k.state === 'jump') {
      if (k.body.velocity.y > 0 && k.body.bottom >= this.floorTop()) {
        k.setVelocity(0, 0); k.x = k.jumpX; k.y -= k.body.bottom - this.floorTop(); k.noCollide = false;
        k.setTexture('n4_golem_slam', 1); this.cameras.main.shake(250, 0.01); SFX.play('hit');
        this.puff(k.x - 40, this.floorTop()); this.puff(k.x + 40, this.floorTop());
        k.state = 'recover'; k.t = 450;
      }
    }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      const far = Math.abs(p.x - k.x) > 110, stuck = k.dir < 0 ? (k.body.blocked.left || k.body.touching.left) : (k.body.blocked.right || k.body.touching.right);
      const jx = far && stuck ? this.golemLandX(k, k.dir) : null;
      if (jx !== null) {
        k.jumpX = jx; k.state = 'jumpTell'; k.t = 450; k.setVelocityX(0); k.anims.stop(); k.setTexture('n4_golem_slam', 0);
        this.tweens.add({ targets: k, scaleY: CS * 1.3 * 0.85, scaleX: CS * 1.3 * 1.08, duration: 380, ease: 'Quad.easeOut' });
        return;
      }
      k.setVelocityX(far ? k.dir * (ph2 ? 85 : 55) : 0);
      if (!k.anims.isPlaying || k.anims.currentAnim.key !== k.walkAnim) k.play(k.walkAnim);
      if (k.t <= 0) {
        k.cycles++; k.setVelocityX(0); k.anims.stop();
        if (ph2 && k.cycles % 3 === 0) { k.state = 'lavaTell'; k.t = 1000; k.setTexture('n4_golem_slam', 0); SFX.play('ready'); this.banner(k.lavaText || tr('Лава! Стрибай на острівці!'), 24); }
        else if (k.cycles % 2 === 1) { k.state = 'throwTell'; k.t = ph2 ? 650 : 800; k.setTexture('n4_golem_throw', 0); SFX.play('ready'); }
        else { k.state = 'slamTell'; k.t = ph2 ? 600 : 800; k.setTexture('n4_golem_slam', 0); SFX.play('ready'); }
      }
    } else if (k.state === 'throwTell') {
      k.setVelocityX(0); k.setFlipX(face < 0); flick();
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); SFX.play('swing');
        this.throwRock(k, 0); if (ph2) this.time.delayedCall(320, () => k.alive && this.bossOn && this.throwRock(k, (Math.sign(this.player.body.velocity.x) || 0) * 90));
        k.state = 'recover'; k.t = 700;
      }
    } else if (k.state === 'slamTell') {
      k.setVelocityX(0); flick();
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); this.cameras.main.shake(380, 0.012); SFX.play('sava');
        const gy = k.body.bottom, b = this.add.image(k.x, gy - 10, 'burst').setScale(0.4).setDepth(20).setTint(0xffb070); this.tweens.add({ targets: b, scale: 1, alpha: 0, duration: 350, onComplete: () => b.destroy() });
        for (const d of [-1, 1]) { const w = this.add.sprite(k.x + d * 80, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.75).setDepth(9).setTint(0xffb070).play('shockwave'); w.setFlipX(d < 0); w.vx = d * (ph2 ? 300 : 250); w.active = true; this.shocks.push(w); }
        k.state = 'recover'; k.t = 750;
      }
    } else if (k.state === 'lavaTell') {
      k.setVelocityX(0); flick();
      const on = Math.floor(time / 110) % 2; (this.floorTiles || []).forEach(t => on ? t.setTint(0xff9040) : t.clearTint());
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); this.cameras.main.shake(300, 0.01); SFX.play('sava');
        (this.floorTiles || []).forEach(t => t.clearTint());
        this.lavaOn = true; this.lavaSprites = [];
        for (let x = A.x0; x <= A.x1; x++) { const s = this.add.sprite(x * TILE + TILE / 2, 9 * TILE + TILE / 2 - 6, 'n4_lava').setDisplaySize(TILE, TILE).setDepth(7).play('lava4').setAlpha(0); this.tweens.add({ targets: s, alpha: 1, duration: 200 }); this.lavaSprites.push(s); }
        k.state = 'lavaHold'; k.t = 4000;
      }
    } else if (k.state === 'lavaHold') {
      k.setVelocityX(0);
      if (k.t <= 0) { this.lavaSprites.forEach(s => this.tweens.add({ targets: s, alpha: 0, duration: 300, onComplete: () => s.destroy() })); this.lavaSprites = []; this.lavaOn = false; k.state = 'recover'; k.t = 500; }
    } else if (k.state === 'recover') { k.setVelocityX(0); if (k.t <= 0) { k.play(k.walkAnim); k.state = 'walk'; k.t = ph2 ? 1700 : 2200; } }
  }
  throwRock(k, lead) {
    const p = this.player, x0 = k.x + (k.flipX ? -40 : 40), y0 = k.y - 290, T = 0.95;
    const tx = p.x + lead, ty = p.y - 30;
    const r = this.add.image(x0, y0, 'n4_rock').setScale(0.6).setDepth(12); r.vx = (tx - x0) / T; r.vy = (ty - y0 - 0.5 * 1300 * T * T) / T; this.rocks.push(r);
  }
  rockSplash(x, gy) {
    SFX.play('hit'); this.cameras.main.shake(100, 0.005);
    for (let i = 0; i < 7; i++) { const c = this.add.rectangle(x + Phaser.Math.Between(-16, 16), gy - 14, Phaser.Math.Between(8, 14), Phaser.Math.Between(8, 14), i % 2 ? 0xff8a2a : 0x4a4048).setDepth(13); this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-60, 60), y: c.y - Phaser.Math.Between(20, 60), angle: 180, alpha: 0, duration: 450, onComplete: () => c.destroy() }); }
    const f = this.add.sprite(x, gy - 12, 'n4_fireball').setScale(0.38).setDepth(9).play('fireb'); f.splash = true; this.golemFx.push(f);
    this.tweens.add({ targets: f, alpha: 0, scale: 0.2, duration: 1000, onComplete: () => f.destroy() });
  }
  killGolem(k) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.body.enable = false; k.anims.stop(); k.clearTint(); k.setTexture('n4_golem_crack'); SFX.play('kill');
    this.clearGolemFx(); this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.cameras.main.shake(500, 0.016);
    this.tweens.add({ targets: k, alpha: 0.6, yoyo: true, repeat: 3, duration: 90 });
    this.time.delayedCall(650, () => {
      SFX.play('win'); this.cameras.main.flash(300, 255, 200, 120); this.cameras.main.shake(400, 0.02);
      for (let j = 0; j < 18; j++) { const sz = Phaser.Math.Between(16, 30), c = this.add.rectangle(k.x + Phaser.Math.Between(-50, 50), k.y - Phaser.Math.Between(30, 200), sz, sz, j % 3 ? 0x4a4048 : 0xff8a2a).setStrokeStyle(3, 0x1c1420).setDepth(19);
        this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-120, 120), y: k.y - sz / 2, angle: Phaser.Math.Between(-300, 300), duration: Phaser.Math.Between(500, 850), ease: 'Bounce.out', onComplete: () => this.tweens.add({ targets: c, alpha: 0, delay: 900, duration: 400, onComplete: () => c.destroy() }) }); }
      k.setAlpha(0); this.time.delayedCall(100, () => k.destroy());
      const d = this.dias.create(k.x, k.y - 60, 'diamond').setScale(0.85); d.value = 5; d.body.setCircle(26, 14, 14); d.refreshBody && d.refreshBody();
      this.tweens.add({ targets: d, y: d.y - 10, yoyo: true, repeat: -1, duration: 600 });
    });
    this.endArena(); this.banner(tr('Перемога над големом!'), 32);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
  }
  // ---------- level 5 foes ----------
  guardBlock(m, side) {
    const p = this.player; SFX.tone(1400, 900, 0.09, 'square', 0.08); SFX.noise(0.06, 0.15, 6000);
    const sx = m.x + side * 34, sy = m.body.y + m.body.height * 0.45;
    for (let i = 0; i < 7; i++) { const c = this.add.star(sx, sy, 4, 2, 7, 0xffffff).setDepth(20); const a = (side > 0 ? 0 : Math.PI) + Phaser.Math.FloatBetween(-0.9, 0.9); this.tweens.add({ targets: c, x: sx + Math.cos(a) * 46, y: sy + Math.sin(a) * 46, alpha: 0, duration: 260, onComplete: () => c.destroy() }); }
    p.setVelocityX(side * 240); p.attacking = 0;
    if (!m.blockTxt || !m.blockTxt.active) { m.blockTxt = txt(this, m.x, m.body.y - 18, tr('Бий ззаду!'), 16, '#bfe8ff', 5).setDepth(20); this.tweens.add({ targets: m.blockTxt, y: m.blockTxt.y - 26, alpha: 0, delay: 500, duration: 500, onComplete: () => m.blockTxt && m.blockTxt.destroy() }); }
  }
  updateGuard(m, dt) {
    const p = this.player, dx = p.x - m.x; m.atkT -= dt;
    if (m.busy) { m.setVelocityX(0); return true; }
    if (Math.abs(dx) < 420 && Math.abs(p.y - m.y) < 140) { m.dir = Math.sign(dx) || m.dir; m.setFlipX(m.dir < 0); }
    if (m.atkT <= 0 && Math.abs(dx) < 170 && Math.abs(p.y - m.y) < 100) {
      m.busy = true; m.setVelocityX(0); m.anims.stop(); m.setTexture('k5_guard_thrust', 0); SFX.play('ready');
      this.time.delayedCall(500, () => {
        if (!m.active || !m.alive) return; m.setFrame(1); SFX.play('swing'); m.x += m.dir * 10;
        const d = this.player.x - m.x; if (Math.sign(d) === m.dir && Math.abs(d) < 180 && Math.abs(this.player.y - m.y) < 100) this.hurt(m.dir);
        m.recover = true; m.setTint(0xc8c0ff);
        this.time.delayedCall(800, () => { if (!m.active || !m.alive) return; m.recover = false; m.clearTint(); m.busy = false; m.atkT = 1400; m.play('guard_walk'); });
      });
      return true;
    }
    if (Math.abs(dx) < 130) { m.setVelocityX(0); return true; }
    return false;
  }
  updateGhost(m, dt) {
    const p = this.player, t = this.time.now, dx = p.x - m.x; m.gT -= dt; m.atkCd -= dt;
    if (m.gstate === 'tell' || m.gstate === 'dash') return;
    if (m.gstate === 'back') { if (m.gT <= 0) m.gstate = 'float'; return; }
    const tx = Math.abs(dx) < 600 ? Phaser.Math.Clamp(p.x - Math.sign(dx || 1) * 160, m.homeX - 320, m.homeX + 320) : m.homeX;
    m.x += (tx - m.x) * Math.min(1, dt / 900); m.y = m.homeY + Math.sin(t / 500 + m.ph) * 14; m.setVelocity(0, 0); m.setFlipX(dx < 0);
    if (m.gT <= 0) {
      m.faded = !m.faded; m.harmless = m.faded; m.gT = m.faded ? 1300 : 2000;
      this.tweens.add({ targets: m, alpha: m.faded ? 0.18 : 0.85, duration: 260 });
    }
    if (!m.faded && m.atkCd <= 0 && Math.abs(dx) < 380 && Math.abs(p.y - m.y) < 220) {
      m.gstate = 'tell'; m.anims.stop(); m.setTexture('k5_ghost_tell', 0); SFX.play('ready');
      this.tweens.add({ targets: m, alpha: 1, duration: 120 }); m.setTint(0xffffff);
      this.time.delayedCall(500, () => {
        if (!m.active || !m.alive) return; m.clearTint(); m.setFrame(1); m.gstate = 'dash'; SFX.play('swing');
        const ex = this.player.x, ey = Math.min(this.player.y - 30, 9 * TILE - 20);
        this.tweens.add({ targets: m, x: ex, y: ey, duration: 420, ease: 'Quad.in', onComplete: () => {
          if (!m.active || !m.alive) return;
          this.tweens.add({ targets: m, x: m.homeX + Phaser.Math.Between(-120, 120), y: m.homeY, duration: 700, ease: 'Sine.out', onComplete: () => { if (!m.active || !m.alive) return; m.gstate = 'float'; m.atkCd = 2200; m.gT = 900; m.play('ghost_walk'); } });
        } });
      });
    }
  }
  updateArmorSleep(m) {
    const p = this.player; m.setVelocityX(0);
    if (Math.abs(p.x - m.x) < 200 && Math.abs(p.y - m.y) < 150) this.wakeArmor(m);
  }
  wakeArmor(m) {
    if (!m.asleep) return; m.asleep = false; m.dir = Math.sign(this.player.x - m.x) || 1; m.setFlipX(m.dir < 0);
    m.setTexture('k5_armor_wake', 0); SFX.play('ready'); m.stun = 600;
    const ex = txt(this, m.x, m.body.y - 30, '!', 40, '#ff3a3a', 7).setDepth(20);
    this.tweens.add({ targets: ex, scale: 1.4, yoyo: true, duration: 150, repeat: 1, onComplete: () => this.tweens.add({ targets: ex, alpha: 0, duration: 200, onComplete: () => ex.destroy() }) });
    this.time.delayedCall(600, () => { if (!m.active || !m.alive) return; m.harmless = false; m.play('larmor_walk'); m.atkT = 300; });
  }
  // ---------- boss: Темний лицар ----------
  spawnDK(x, y) {
    const k = this.king = this.mobs.create(x, y - 4, 'k5_dk_walk').setScale(CS).setDepth(8);
    const fh = this.textures.get('k5_dk_walk').get(0).height, B = [255, 160, 95, 315];
    k.setOrigin(0.5, (B[1] + B[3]) / fh); k.body.setSize(B[2], B[3]).setOffset(B[0], B[1]);
    k.kind = 'dknight'; k.bossName = tr('ТЕМНИЙ ЛИЦАР'); k.introName = tr('Темний лицар!'); k.walkAnim = 'dk_walk'; k.type = 'dknight'; k.isBoss = true; k.alive = true;
    k.maxHp = k.hp = 34; k.stun = 0; k.state = 'sleep'; k.t = 0; k.dir = -1; k.combo = 0;
    k.play('dk_walk'); k.anims.pause(); k.setFlipX(true); k.homeX = x;
    this.shocks = []; this.summoned = [];
  }
  dkWave(k, dirs) {
    const gy = k.body.bottom; this.cameras.main.shake(300, 0.01); SFX.play('ilya');
    const b = this.add.image(k.x, gy - 30, 'burst').setScale(0.5).setDepth(20).setTint(0xb06aff); this.tweens.add({ targets: b, scale: 1.1, alpha: 0, duration: 380, onComplete: () => b.destroy() });
    for (const d of dirs) {
      const w = this.add.sprite(k.x + d * 60, gy + 2, 'k5_wave').setOrigin(0.5, 145 / 150).setScale(1.0, 1.3).setDepth(9).play('k5wave');
      w.setFlipX(d < 0); w.vx = d * (k.ph2 ? 330 : 280); w.active = true; this.shocks.push(w);
    }
  }
  updateDK(k, dt, time) {
    const p = this.player, A = this.L.arena, ph2 = k.hp <= k.maxHp / 2, dx = p.x - k.x;
    if (ph2 && !k.ph2) { k.ph2 = true; this.banner(tr('Лицар розлютився!'), 26); }
    k.t -= dt; const face = Math.sign(dx) || k.dir;
    const onG = k.body.blocked.down || k.body.touching.down;
    if (k.state === 'intro') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = 1800; } }
    else if (k.state === 'walk') {
      k.dir = face; k.setFlipX(k.dir < 0);
      k.setVelocityX(Math.abs(dx) > 110 ? k.dir * (ph2 ? 125 : 85) : 0);
      if (!k.anims.isPlaying || k.anims.currentAnim.key !== 'dk_walk') k.play('dk_walk');
      if (k.t <= 0 || (Math.abs(dx) < 140 && Math.abs(p.y - k.y) < 120 && k.t < 1200)) { k.combo = ph2 ? 4 : 3; k.cstep = 0; k.state = 'cTell'; k.t = ph2 ? 230 : 320; k.setVelocityX(0); k.anims.stop(); k.setTexture('k5_dk_swing', 0); SFX.play('ready'); }
    } else if (k.state === 'cTell') {
      k.setVelocityX(0); k.setTint(Math.floor(time / 70) % 2 ? 0xff7070 : 0xffffff);
      if (k.t <= 0) {
        k.clearTint(); k.setFrame(1); SFX.play('swing'); k.x += k.dir * 22;
        const d = this.player.x - k.x; if (Math.sign(d) === k.dir && Math.abs(d) < 185 && Math.abs(this.player.y - k.y) < 130) this.hurt(k.dir);
        k.state = 'cGap'; k.t = ph2 ? 230 : 300;
      }
    } else if (k.state === 'cGap') {
      k.setVelocityX(0);
      if (k.t <= 0) {
        k.cstep++;
        if (k.cstep < k.combo) { k.dir = face; k.setFlipX(k.dir < 0); k.setFrame(0); k.state = 'cTell'; k.t = ph2 ? 200 : 260; }
        else { k.state = 'jump'; k.t = 450; k.setTexture('k5_dk_jump', 0); const away = -face, room = away > 0 ? A.x1 * TILE - 70 - k.x : k.x - A.x0 * TILE - 70; k.setVelocity(away * Math.min(360, Math.max(80, room * 1.4)), -560); SFX.play('jump'); }
      }
    } else if (k.state === 'jump') {
      if (k.t <= 0 && onG) { k.setVelocityX(0); k.state = 'aura'; k.t = 1000; k.dir = face; k.setFlipX(k.dir < 0); k.play('dk_aura'); SFX.play('ready'); this.banner(tr('СТРИБАЙ!'), 34); }
    } else if (k.state === 'aura') {
      k.setVelocityX(0); k.setTint(Math.floor(time / 90) % 2 ? 0xd0a0ff : 0xffffff);
      if (k.t <= 0) {
        k.clearTint(); this.dkWave(k, [-1, 1]);
        if (ph2) this.time.delayedCall(750, () => { if (k.alive && this.bossOn && k.state === 'waves') this.dkWave(k, [-1, 1]); });
        k.state = 'waves'; k.t = ph2 ? 1300 : 800;
      }
    } else if (k.state === 'waves') { k.setVelocityX(0); if (k.t <= 0) { k.state = 'walk'; k.t = ph2 ? 1400 : 1900; k.play('dk_walk'); } }
  }
  killDK(k) {
    k.alive = false; k.state = 'dead'; this.tweens.killTweensOf(k); k.anims.stop(); k.clearTint(); k.setVelocity(0, 0); k.setTexture('k5_dk_kneel'); SFX.play('kill');
    k.body.setAllowGravity(false); k.body.enable = false;
    this.shocks.forEach(w => w.destroy()); this.shocks = [];
    this.cameras.main.shake(500, 0.014); this.cameras.main.flash(300, 200, 160, 255);
    this.tweens.addCounter({ from: 255, to: 120, duration: 1400, onUpdate: tw => { const v = Math.round(tw.getValue()); if (k.active) k.setTint(Phaser.Display.Color.GetColor(v, v - 10, v + 20)); } });
    this.endArena(); this.banner(tr('Перемога над лицарем!'), 32);
    this.time.delayedCall(900, () => { this.bossUI && this.bossUI.setVisible(false); });
    const A = this.L.arena, cx = ((A.x0 + A.x1) / 2) * TILE;
    this.time.delayedCall(1300, () => {
      const glow = this.add.circle(cx, 9 * TILE - 40, 70, 0xffd23f, 0.35).setDepth(3);
      this.tweens.add({ targets: glow, scale: 1.4, alpha: 0.15, yoyo: true, repeat: -1, duration: 700 });
      const c = this.chests.create(cx, 9 * TILE - 400, 'chest0').setScale(1.05).setDepth(4); c.secret = true; c.opened = false; c.glow = glow;
      this.tweens.add({ targets: c, y: 9 * TILE - 38, duration: 600, ease: 'Bounce.out', onUpdate: () => c.refreshBody() });
      this.sparkle(cx, 9 * TILE - 60); SFX.play('check'); this.banner(tr('Відкрий скриню!'), 24);
    });
  }
  openSecret(c) {
    if (c.opened || this.won) return; c.opened = true; c.setTexture('chest1'); SFX.play('win'); this.cameras.main.flash(300, 255, 240, 160);
    PROG.secretSkins = true; saveProg();
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 160, () => this.sparkle(c.x + Phaser.Math.Between(-30, 30), c.y - 40));
    const w = this.scale.width, objs = [];
    objs.push(this.add.rectangle(0, 0, w, H, 0x1c1420, 0.7).setOrigin(0));
    objs.push(txt(this, w / 2, 90, tr('Секретні скіни відкрито!'), 38, '#ffd23f', 10));
    const withSecret = HEROES.filter(h => SECRET_PRE[h.id]);
    withSecret.forEach((h, i) => {
      const x = w / 2 + (i - (withSecret.length - 1) / 2) * 200, y = 350, sk = SKINS[h.id].find(k => k.secret);
      objs.push(this.add.ellipse(x, y, 130, 26, 0xffd23f, 0.3));
      const s = heroSprite(this, x, y, h.id, sk.pre, CS * 1.15, '_super');
      if (!skinReady(this, sk.pre)) s.setTintFill(0x2a2438);
      ensureSkin(this, sk.pre, () => s.active && s.clearTint());
      objs.push(s);
      objs.push(txt(this, x, y + 28, h.name, 22, h.col, 6), txt(this, x, y + 54, sk.name, 17, '#ffffff', 5));
    });
    let done = false;
    const finish = equip => { if (done) return; done = true; if (equip) { for (const h of withSecret) setSkin(h.id, SKINS[h.id].find(k => k.secret).id); const pre = skinPre(this.heroId); ensureSkin(this, pre, () => { this.ak = pre; }); SFX.play('check'); }
      objs.forEach(o => o.destroy()); c.glow && c.glow.destroy(); this.win(); };
    const bw = Math.min(230, (w - 60) / 2);
    objs.push(button(this, w / 2 - bw / 2 - 10, 460, tr('👕\uFE0E Одягнути!'), () => finish(true), bw), button(this, w / 2 + bw / 2 + 10, 460, tr('▶\uFE0E Далі'), () => finish(false), bw));
    objs.forEach((o, i) => { o.setScrollFactor(0).setDepth(130).setAlpha(0); this.tweens.add({ targets: o, alpha: o.type === 'Rectangle' ? 0.7 : 1, delay: 100 + i * 30, duration: 300 }); });
  }
  groundBelow(x, y) {
    const tx = Math.floor(x / TILE);
    for (let r = Math.max(0, Math.floor(y / TILE)); r < ROWS; r++) { const c = this.L.grid[r][tx]; if (isSolid(c)) return r * TILE; }
    return y;
  }
  hurt(dir) {
    const p = this.player; if (p.inv > 0 || p.superT > 0 || this.won) return; // super attack = invulnerable
    if (p.shieldT > 0) { p.shieldT = 0; this.shieldRing.setVisible(false); p.inv = 900; SFX.play('check'); this.cameras.main.flash(150, 120, 240, 255); this.banner(tr('Щит врятував!'), 22); return; }
    this.lost++; SFX.play('hurt'); this.hearts--; this.hud(); p.inv = 1300; p.hurtT = 350; p.attacking = 0; p.superT = 0; if (p.low) p.low = 'crawl';
    // crawling in a tunnel: the mob that hit you is shoved back, so it can't block the exit forever
    if (p.low) for (const m of this.mobs.getChildren()) if (m.alive && !m.isBoss && m.body && Math.abs(m.x - p.x) < 170 && Math.abs(m.y - p.y) < 120) { const d = Math.sign(m.x - p.x) || 1; m.setVelocity(d * 260, -200); m.stun = 900; m.dir = d; }
    p.setVelocity(dir * 260, -380); this.cameras.main.shake(150, 0.006);
    if (this.hearts <= 0) { if (this.coop && COOP.partnerHere(this)) COOP.knockOut(this); else this.respawn(true); }
  }
  fallOut(hazard) {
    const p = this.player; if (this.respawning) return; this.respawning = true; SFX.play('fall');
    if (hazard) { p.setTintFill(0xff8a3a); p.setVelocity(0, -200); }
    this.hearts--; this.lost++; this.hud();
    this.time.delayedCall(hazard ? 350 : 50, () => this.respawn(this.hearts <= 0));
  }
  respawn(dead) {
    const p = this.player; this.respawning = false;
    if (dead) { this.hearts = HEARTS; this.deaths++; this.banner(tr('Спробуй ще раз!'), 26); }
    this.hud();
    this.cameras.main.flash(250, 255, 255, 255);
    if (this.bossOn) this.resetArena();
    p.clearTint(); if (p.low) this.setLowBody(false); p.setPosition(this.spawn.x, this.spawn.y - 20); p.setVelocity(0, 0); p.inv = 1500; p.hurtT = 0;
    if (this.mode && this.mode.respawn) this.mode.respawn(this, dead);
  }
  puff(x, y) { for (let i = 0; i < 5; i++) { const c = this.add.circle(x + Phaser.Math.Between(-16, 16), y - 4, Phaser.Math.Between(5, 9), 0xffffff, 0.8).setDepth(9); this.tweens.add({ targets: c, y: c.y - 14, alpha: 0, scale: 1.6, duration: 320, onComplete: () => c.destroy() }); } }
  sparkle(x, y) { for (let i = 0; i < 6; i++) { const c = this.add.star(x, y, 4, 3, 9, 0x9ff6ff).setDepth(20); const a = i / 6 * Math.PI * 2; this.tweens.add({ targets: c, x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40, alpha: 0, angle: 180, duration: 400, onComplete: () => c.destroy() }); } }
  banner(s, size = 34) {
    this.bannerN = (this.bannerN || 0) + 1; const off = (this.bannerN - 1) * 46;
    const t = txt(this, this.scale.width / 2, 120 + off, s, size, '#ffd23f', 9).setScrollFactor(0).setDepth(110).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: 100 + off, duration: 250, hold: 1100, yoyo: true, onComplete: () => { t.destroy(); this.bannerN = Math.max(0, this.bannerN - 1); } });
  }
  win() {
    if (this.coop && !this.remoteHit) COOP.send({ k: 'fin' });
    this.won = true; const w = this.scale.width, p = this.player; SFX.stopMusic(); SFX.play('win');
    p.play(this.ak + '_idle');
    const lid = this.levelId, bk = 'best' + lid, best = +(store.get(bk) || 0); if (this.gems > best) store.set(bk, this.gems);
    const stars = 1 + (this.gems >= Math.ceil(this.totalGems * 0.7) ? 1 : 0) + (this.lost <= 2 ? 1 : 0);
    const tms = Math.round(this.elapsed), prevBest = PROG.times[lid] || 0, newRec = !prevBest || tms < prevBest;
    if (newRec) PROG.times[lid] = tms;
    const medal = medalTier(tms, this.LV.medalTimes || MEDAL_TIMES); if (medal > (PROG.medals[lid] || 0)) PROG.medals[lid] = medal;
    PROG.stars[lid] = Math.max(PROG.stars[lid] || 0, stars); PROG.unlocked = Math.max(PROG.unlocked, lid + 1); PROG.wallet += this.gems; saveProg();
    API.submit(lid, tms, this.gems, stars); STATS.levelEnd(this, 'win');
    if (this.chicken) { this.chicken.setFlipX(true); this.tweens.add({ targets: this.chicken, y: this.chicken.y - 30, yoyo: true, repeat: 4, duration: 220 }); }
    else if (this.goal) this.tweens.add({ targets: this.goal, y: this.goal.y - 12, angle: 4, yoyo: true, repeat: 5, duration: 260 });
    const ov = this.add.rectangle(0, 0, w, H, 0x1c1420, 0.55).setOrigin(0).setScrollFactor(0).setDepth(120);
    const g = [txt(this, w / 2, 85, tr('ПЕРЕМОГА!'), 58, '#ffd23f', 14), txt(this, w / 2, 232, this.LV.winText, 27, '#ffffff', 8),
      txt(this, w / 2, 270, tr('Діамантів: {0}   Рекорд: {1}   Усього: {2}', this.gems, Math.max(best, this.gems), PROG.wallet), 21, '#9ff6ff', 6),
      txt(this, w / 2, 304, tr('Час: {0}   Рекорд: {1}', fmtTime(tms), fmtTime(PROG.times[lid])), 21, '#ffe9a0', 6)];
    if (newRec && prevBest) {
      const nr = txt(this, w / 2, 336, tr('Новий рекорд!'), 24, '#ff7fd0', 7).setScrollFactor(0).setDepth(122).setScale(0);
      this.tweens.add({ targets: nr, scale: 1, delay: 1300, duration: 360, ease: 'Back.out', onStart: () => SFX.play('check') });
    }
    makeMedalTexture(this);
    const md = this.add.image(w / 2 + 210, 160, medal ? MEDALS[medal].key : 'medal_gold').setScrollFactor(0).setDepth(122).setScale(0);
    if (medal) {
      const mn = txt(this, w / 2 + 210, 208, MEDALS[medal].name, 17, '#ffe9a0', 5).setScrollFactor(0).setDepth(122).setAlpha(0);
      this.tweens.add({ targets: md, scale: 0.9, angle: 360, delay: 300 + 3 * 280, duration: 420, ease: 'Back.out', onStart: () => SFX.play('ready') });
      this.tweens.add({ targets: mn, alpha: 1, delay: 300 + 3 * 280 + 300, duration: 300 });
    } else md.setVisible(false);
    this.ui.setVisible(false); this.shieldRing.setVisible(false); this.bossUI && this.bossUI.setVisible(false);
    for (let k = 0; k < 3; k++) {
      const st = this.add.star(w / 2 + (k - 1) * 90, 160, 5, 18, 40, k < stars ? 0xffd23f : 0x3a3048).setStrokeStyle(5, 0x1c1420).setScrollFactor(0).setDepth(122).setScale(0);
      this.tweens.add({ targets: st, scale: k === 1 ? 1.2 : 1, angle: 360, delay: 300 + k * 280, duration: 380, ease: 'Back.out', onStart: () => k < stars && SFX.play('gem') });
    }
    const bw = Math.min(230, (w - 60) / 3);
    const b1 = this.coop ? button(this, w / 2 - bw - 12, 395, tr('🏠\uFE0E Меню'), () => { SFX.stopMusic(); COOP.leave(this); this.scene.start('home'); }, bw)
        : button(this, w / 2 - bw - 12, 395, tr('↻ Ще раз'), () => this.scene.restart({ hero: this.heroId, level: this.levelId }), bw),
      b2 = (!this.coop && LEVELS.findIndex(L => L.id === lid) % 5 === 4) ? button(this, w / 2, 395, tr('🎁\uFE0E Нагорода'), () => { SFX.stopMusic(); this.scene.start('finale', { hero: this.heroId, world: Math.floor(LEVELS.findIndex(L => L.id === lid) / 5) + 1 }); }, bw)
        : button(this, w / 2, 395, tr('🗺\uFE0E Карта'), () => { SFX.stopMusic(); if (this.coop) COOP.leave(this); this.scene.start('map', { hero: this.heroId }); }, bw),
      // together: only the room's host (slot 0) presses «Далі», and both go on to the next level in the same room
      coopNext = this.coop && !this.coop.gone && typeof COOP !== 'undefined',
      b3 = coopNext ? (this.coop.slot === 0
          ? button(this, w / 2 + bw + 12, 395, tr('▶\uFE0E Далі разом'), () => COOP.next(this), bw)
          : (this.nextWait = button(this, w / 2 + bw + 12, 395, tr('⏳\uFE0E Далі'), () => { if (this.coop.gone) COOP.next(this, true); else this.banner(tr('«Далі» натискає {0}', this.coop.partner.name || tr('друг')), 20); }, bw).setAlpha(0.55)))
        : button(this, w / 2 + bw + 12, 395, tr('▶\uFE0E Далі'), () => { SFX.stopMusic(); if (this.coop) COOP.leave(this); const nx = LEVELS[LEVELS.findIndex(L => L.id === lid) + 1]; if (nx && nx.ready && nx.id <= PROG.unlocked) { store.set('mapSel', nx.id); this.scene.start('game', { hero: this.heroId, level: nx.id }); } else this.scene.start('map', { hero: this.heroId }); }, bw);
    [ov, ...g, b1, b2, b3].forEach(o => o.setScrollFactor(0).setDepth(121));
    if (API.on()) button(this, w / 2, 470, tr('🏆\uFE0E Рекорди друзів'), () => { SFX.stopMusic(); this.scene.start('records', { level: lid, hero: this.heroId, from: 'game' }); }, 300).setScrollFactor(0).setDepth(121);
    try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
  }
  autoPause() { if (this.scene.isActive() && !this.coop) this.pauseGame(); }
  pauseGame() {
    if (this.won || this.scene.isPaused()) return; SFX.play('click');
    try { this.music && this.music.pause(); SFX.music && SFX.music.pause(); } catch (e) {}
    this.scene.pause(); this.scene.launch('pause', { from: 'game' });
  }
  toMenu() { STATS.levelEnd(this, 'quit'); SFX.stopMusic(); if (this.coop) COOP.leave(this); this.scene.stop('pause'); this.scene.start('home'); }
}

// ---------------- leaderboard ----------------
class Records extends Phaser.Scene {
  constructor() { super('records'); }
  init(d) { this.listCam = null; this.listObjs = null; this.level = (d && d.level) || 1; this.heroId = (d && d.hero) || store.get('hero') || 'sava'; this.scope = (d && d.scope) || store.get('lbScope') || 'friends'; }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20);
    SFX.playMusic(this, 'music_menu');
    this.bg = bgLayers(this);
    this.add.rectangle(0, 0, w, H, 0x1c1420, 0.45).setOrigin(0);
    txt(this, w / 2, 36 + top, tr('РЕКОРДИ'), 40, '#ffd23f', 10);
    const back = txt(this, 30, 40 + top, '◀\uFE0E', 34, '#ffffff', 7).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => { SFX.play('click'); this.scene.start('map', { hero: this.heroId }); });
    // level tabs: the 5 levels of one world, ◀ ▶ switch worlds
    const li = Math.max(0, LEVELS.findIndex(L => L.id === this.level)), wi = Math.floor(li / 5), pages = Math.ceil(LEVELS.length / 5);
    const lv = LEVELS.slice(wi * 5, wi * 5 + 5), si = sideInset(), aw = 46, tw = Math.min(180, (w - 2 * si - 2 * aw - 40) / lv.length - 8);
    if (pages > 1) txt(this, w / 2, 70 + top, tr('Світ {0}: {1}', wi + 1, (WORLDS[wi] || {}).name || ''), 16, '#ffe9a0', 4);
    lv.forEach((L, i) => {
      const x = w / 2 + (i - (lv.length - 1) / 2) * (tw + 8), on = L.id === this.level;
      const r = this.add.rectangle(x, 100 + top, tw, 38, on ? 0xffd23f : 0x3a2a50, on ? 1 : 0.85).setStrokeStyle(3, 0x1c1420).setInteractive({ useHandCursor: true });
      fitW(txt(this, x, 100 + top, L.name, 17, on ? '#1c1420' : '#ffffff', on ? 0 : 4), tw - 10);
      r.on('pointerdown', () => { if (!on) { SFX.play('click'); this.scene.restart({ level: L.id, hero: this.heroId, scope: this.scope }); } });
    });
    const half = (lv.length * (tw + 8)) / 2 + aw / 2 + 4;
    const arrow = (dir) => { const nw = wi + dir; if (nw < 0 || nw >= pages) return; const x = w / 2 + dir * half;
      const c = this.add.circle(x, 100 + top, 20, 0x1c1420, 0.6).setStrokeStyle(3, 0xffffff, 0.8).setInteractive({ useHandCursor: true }); txt(this, x + dir, 100 + top, dir > 0 ? '▶\uFE0E' : '◀\uFE0E', 18, '#ffffff', 0);
      c.on('pointerdown', () => { SFX.play('click'); this.scene.restart({ level: LEVELS[nw * 5].id, hero: this.heroId, scope: this.scope }); }); };
    arrow(-1); arrow(1);
    // swipe left/right switches the world
    this.input.on('pointerdown', p => { this.hsw = { x: p.x, y: p.y }; });
    this.input.on('pointerup', p => { const s0 = this.hsw; this.hsw = null; if (!s0) return; const dx = p.x - s0.x, dy = p.y - s0.y; if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const nw = wi + (dx < 0 ? 1 : -1); if (nw < 0 || nw >= pages) return; SFX.play('click'); this.scene.restart({ level: LEVELS[nw * 5].id, hero: this.heroId, scope: this.scope }); });
    // scope toggle
    [['friends', tr('Друзі')], ['all', tr('Усі')]].forEach(([k, label], i) => {
      const x = w - 150 + i * 92, on = this.scope === k;
      const r = this.add.rectangle(x, 40 + top, 86, 34, on ? 0x9ff6ff : 0x3a2a50, 1).setStrokeStyle(3, 0x1c1420).setInteractive({ useHandCursor: true });
      txt(this, x, 40 + top, label, 17, on ? '#1c1420' : '#ffffff', on ? 0 : 4);
      r.on('pointerdown', () => { if (!on) { SFX.play('click'); store.set('lbScope', k); this.scene.restart({ level: this.level, hero: this.heroId, scope: k }); } });
    });
    this.listTop = 134 + top;
    this.status = txt(this, w / 2, H / 2, tr('Завантаження…'), 24, '#ffffff', 6);
    button(this, w / 2, H - 40, tr('🤝\uFE0E Запросити друга'), () => { SFX.play('click'); inviteFriend(this); }, 300);
    makeMedalTexture(this);
    API.board(this.level, this.scope).then(res => this.show((res && res.entries) || [])).catch(() => this.status.setText(tr('Немає зв\u02BCязку з сервером рекордів')));
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart({ level: this.level, hero: this.heroId, scope: this.scope }));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  show(entries) {
    if (!this.sys || !this.sys.isActive()) return;
    const w = this.scale.width, rowH = 40, maxRows = Math.floor((H - 76 - this.listTop) / rowH);
    if (!entries.length) {
      this.status.setText(this.scope === 'friends' ? tr('Тут поки порожньо.\nЗапроси друзів і пройдіть рівень!') : tr('Ще ніхто не пройшов цей рівень'));
      return;
    }
    this.status.setVisible(false);
    const rows = entries, cw = Math.min(760, w - 40), x0 = w / 2 - cw / 2, pal = [0xff7fd0, 0x7fd0ff, 0xffb02a, 0x8be36a, 0xc59bff, 0xff8a5a];
    // every row goes on its own camera below the tabs, so the list scrolls with a finger drag
    const before = new Set(this.children.list);
    rows.forEach((e, i) => {
      const y = this.listTop + i * rowH + rowH / 2;
      const bg = this.add.rectangle(w / 2, y, cw, rowH - 4, e.me ? 0xffd23f : 0x1c1420, e.me ? 0.9 : 0.55).setStrokeStyle(2, e.me ? 0x1c1420 : 0x5a4a6e);
      const ink = e.me ? '#1c1420' : '#ffffff', st = e.me ? 0 : 4;
      txt(this, x0 + 26, y, String(e.rank), 20, ink, st);
      const ax = x0 + 70, name = e.name || tr('Гравець');
      // initials circle first; replaced by the real avatar when it loads
      const ini = this.add.circle(ax, y, 16, pal[Math.abs(e.id || 0) % pal.length]).setStrokeStyle(3, 0x1c1420);
      const iniT = txt(this, ax, y, name.trim()[0] ? name.trim()[0].toUpperCase() : '?', 18, '#1c1420', 0);
      this.loadAvatar(e, ax, y, [ini, iniT]);
      txt(this, ax + 28, y, name.length > 18 ? name.slice(0, 17) + '…' : name, 20, ink, st).setOrigin(0, 0.5);
      const LVr = LVL[this.level] || {}, tier = medalTier(e.time_ms || 0, LVr.medalTimes || MEDAL_TIMES);
      txt(this, x0 + cw - 150, y, fmtTime(e.time_ms), 20, e.me ? '#1c1420' : '#ffe9a0', st);
      if (tier && MEDALS[tier] && this.textures.exists(MEDALS[tier].key)) this.add.image(x0 + cw - 96, y, MEDALS[tier].key).setScale(0.36);
      for (let k = 0; k < 3; k++) this.add.star(x0 + cw - 62 + k * 20, y, 5, 4, 9, k < (e.stars || 0) ? (e.me ? 0xff8a1f : 0xffd23f) : 0x3a3048).setStrokeStyle(2, 0x1c1420);
    });
    const listObjs = this.listObjs = this.children.list.filter(o => !before.has(o)), vh = H - 76 - this.listTop;
    const cam = this.listCam = this.cameras.add(0, this.listTop, w, vh).setScroll(0, this.listTop);
    cam.ignore(this.children.list.filter(o => !listObjs.includes(o))); this.cameras.main.ignore(listObjs);
    const max = Math.max(0, rows.length * rowH - vh); let sc = 0, d = null;
    if (max > 0) {
      this.input.on('pointerdown', p => { if (p.y > this.listTop && p.y < this.listTop + vh) d = { y: p.y, s: sc }; });
      this.input.on('pointermove', p => { if (!d || !p.isDown) return; sc = Phaser.Math.Clamp(d.s - (p.y - d.y), 0, max); cam.setScroll(0, this.listTop + sc); });
      this.input.on('pointerup', () => { d = null; });
      this.input.on('wheel', (p, o, dx, dy) => { sc = Phaser.Math.Clamp(sc + dy, 0, max); cam.setScroll(0, this.listTop + sc); });
    }
  }
  loadAvatar(e, x, y, placeholder) {
    const url = API.abs(e.avatar) || API.abs(e.photo); if (!url) return;
    const key = 'av_' + e.id;
    const place = () => {
      if (!this.sys || !this.sys.isActive() || !this.textures.exists(key)) return;
      const img = this.add.image(x, y, key); const s = 32 / Math.max(1, Math.min(img.width, img.height)); img.setScale(s);
      const m = this.make.graphics({ add: false }); m.fillStyle(0xffffff); m.fillCircle(x, y, 16); img.setMask(m.createGeometryMask());
      const ring = this.add.circle(x, y, 16).setStrokeStyle(3, 0x1c1420); placeholder.forEach(o => o.setVisible(false));
      if (this.listCam) { this.cameras.main.ignore([img, ring]); this.listObjs.push(img, ring); }
    };
    if (this.textures.exists(key)) return place();
    this.load.setCORS('anonymous');
    this.load.image(key, url);
    this.load.once('filecomplete-image-' + key, place);
    if (!this.load.isLoading()) this.load.start();
  }
  update(t) { this.bg[0].tilePositionX = t * 0.004; this.bg[1].tilePositionX = t * 0.01; this.bg[2].tilePositionX = t * 0.025; }
}

// ---------------- pause ----------------
// ---------------- finale: КІНЕЦЬ ПРИГОДИ ----------------
const FW_COLS = [0xff3d5a, 0xffd23f, 0x3fd27a, 0x4aa8f0, 0xb06aff, 0xff7fd0, 0xff8a2a, 0x7af6ff, 0xffffff, 0xc8f060];
class Finale extends Phaser.Scene {
  // «Світ N пройдено!»: shown after the last level of every world (and on a tap of the Castle's skin badges);
  // the very last world says «Кінець пригоди»
  constructor() { super('finale'); }
  init(d) { this.heroId = (d && d.hero) || store.get('hero') || 'sava'; this.world = Math.max(1, Math.min(WORLDS.length, (d && d.world) || 1)); }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20), wi = this.world - 1, lv = LEVELS.slice(wi * 5, wi * 5 + 5), boss = lv[lv.length - 1] || LEVELS[4];
    const last = this.world >= WORLDS.length || !LEVELS[(wi + 1) * 5] || !LEVELS[(wi + 1) * 5].ready;
    SFX.playMusic(this, (LVL[boss.id] && LVL[boss.id].music) || 'music_level5');
    this.bd = drawLevelBackdrop(this, boss.id, { ground: 2 });
    if (typeof loadWorldArt === 'function') loadWorldArt(this, [boss.id], () => { if (!this.sys.isActive()) return; this.bd.destroy(); this.bd = drawLevelBackdrop(this, boss.id, { ground: 2 }); });
    this.add.rectangle(0, 0, w, H, 0x1c1420, 0.25).setOrigin(0).setDepth(-50);
    if (!this.textures.exists('spark')) { const g = this.make.graphics({ add: false }); g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 8, 8); g.generateTexture('spark', 8, 8); g.destroy(); }
    const t1 = fitW(txt(this, w / 2, 56 + top, last ? tr('КІНЕЦЬ ПРИГОДИ') : tr('Світ {0} пройдено!', this.world), 52, '#ffd23f', 12), w - 40).setScale(0);
    const sc1 = Math.min(1, (w - 40) / Math.max(1, t1.width)); this.tweens.add({ targets: t1, scale: sc1, duration: 600, ease: 'Back.out' });
    fitW(txt(this, w / 2, 106 + top, (WORLDS[wi] || {}).name || '', 26, '#ffffff', 7), w - 40);
    const stars = lv.reduce((a, L) => a + (PROG.stars[L.id] || 0), 0), med = [0, 0, 0, 0]; for (const L of lv) med[PROG.medals[L.id] || 0]++;
    fitW(txt(this, w / 2, 142 + top, tr('★ {0}/{1}    Годинники: {2} зол. · {3} срібн. · {4} бронз.', stars, lv.length * 3, med[3], med[2], med[1]), 20, '#9ff6ff', 6), w - 40);
    // the reward: world 1 opens the secret skins, they stand in front; other worlds show the team as it is
    const gift = this.world === 1 && PROG.secretSkins;
    if (gift) fitW(txt(this, w / 2, 172 + top, tr('Нагорода: нові скіни!'), 22, '#ffd23f', 6), w - 40);
    const gy = H - TILE * 2, team = gift ? HEROES.filter(h => SECRET_PRE[h.id]) : HEROES, slot = Math.min(210, w / (team.length + 0.6));
    this.heroes = team.map((h, i) => {
      const pre = gift ? SECRET_PRE[h.id] : skinPre(h.id), x = w / 2 + (i - (team.length - 1) / 2) * slot;
      const s = heroSprite(this, x, gy, h.id, pre, CS * (gift ? 1.4 : 1.2));
      const nm = gift ? SKINS[h.id].find(k => k.pre === pre).name : h.name;
      fitW(txt(this, x, gy + 32, nm, 18, h.col, 5), slot - 12);
      if (h.id === this.heroId) this.add.ellipse(x, gy, 140, 26, 0xffd23f, 0.45).setDepth(-1);
      s.baseY = gy; return s;
    });
    this.time.addEvent({ delay: 900, loop: true, callback: () => { const s = Phaser.Utils.Array.GetRandom(this.heroes), id = s.heroPre || s.texture.key.replace(/_idle$/, ''); s.play(id + (Math.random() < 0.5 ? '_attack' : '_super')); s.once('animationcomplete', () => s.play(id + '_idle')); this.tweens.add({ targets: s, y: s.baseY - 46, yoyo: true, duration: 260, ease: 'Quad.out' }); } });
    this.time.addEvent({ delay: 520, loop: true, callback: () => this.firework() }); this.firework(); this.time.delayedCall(250, () => this.firework());
    const bw = Math.min(240, (w - 60) / 2), by = (gift ? 222 : 200) + top;
    button(this, w / 2 - bw / 2 - 10, by, tr('🗺\uFE0E Карта'), () => { SFX.stopMusic(); this.scene.start('map', { hero: this.heroId, page: wi }); }, bw).setDepth(50);
    if (!last) button(this, w / 2 + bw / 2 + 10, by, tr('▶\uFE0E Світ {0}', this.world + 1), () => { SFX.stopMusic(); store.set('mapSel', LEVELS[(wi + 1) * 5].id); this.scene.start('map', { hero: this.heroId, page: wi + 1 }); }, bw).setDepth(50);
    try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart({ hero: this.heroId, world: this.world }));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  firework() {
    const w = this.scale.width, x = Phaser.Math.Between(80, w - 80), y = Phaser.Math.Between(150, 300), col = Phaser.Utils.Array.GetRandom(FW_COLS);
    const rk = this.add.rectangle(x, H - 60, 6, 16, col).setDepth(5);
    this.tweens.add({ targets: rk, y, duration: 520, ease: 'Quad.out', onComplete: () => {
      rk.destroy(); SFX.tone(220 + Math.random() * 300, 60, 0.25, 'triangle', 0.05); SFX.noise(0.25, 0.12, 1800);
      const em = this.add.particles(x, y, 'spark', { speed: { min: 90, max: 300 }, lifespan: { min: 700, max: 1100 }, scale: { start: 1.4, end: 0 }, gravityY: 180, tint: [col, 0xffffff], emitting: false }).setDepth(6);
      em.explode(46); this.time.delayedCall(1400, () => em.destroy());
    } });
  }
  update(t) { if (this.bd && this.bd.layers) this.bd.layers.forEach(b => b.tilePositionX = t * (b.par || 0.01) * 0.3); }
}

class Pause extends Phaser.Scene {
  constructor() { super('pause'); }
  create() {
    const w = this.scale.width;
    this.add.rectangle(0, 0, w, H, 0x1c1420, 0.6).setOrigin(0).setInteractive();
    const title = txt(this, w / 2, 110, tr('ПАУЗА'), 56, '#ffd23f', 12);
    const resume = () => { SFX.play('click'); this.scene.stop(); this.scene.resume('game'); try { SFX.music && SFX.music.resume(); } catch (e) {} };
    const gs0 = this.scene.get('game'), canCall = typeof FRIENDS !== 'undefined' && API.on() && gs0 && !gs0.coop;
    // pause: Продовжити, Покликати друга, Налаштування, Меню; the settings page holds sound, clock and controls
    let y = canCall ? 200 : 220; const step = 72;
    const main = [title, button(this, w / 2, y, tr('▶\uFE0E Продовжити'), resume, 340)];
    if (canCall) main.push(button(this, w / 2, y += step, tr('🤝\uFE0E Покликати друга'), () => { SFX.play('click'); FRIENDS.open(gs0); }, 340));
    main.push(button(this, w / 2, y += step, tr('⚙\uFE0E Налаштування'), () => page('set'), 340), button(this, w / 2, y += step, tr('🏠\uFE0E Меню'), () => page('conf'), 340));
    // settings
    const snd = button(this, w / 2, 200, SFX.on ? tr('🔊\uFE0E Звук: увімк') : tr('🔇\uFE0E Звук: вимк'), () => {
      SFX.toggle(); snd.list[1].setText(SFX.on ? tr('🔊\uFE0E Звук: увімк') : tr('🔇\uFE0E Звук: вимк')); snd.setScale(1);
      if (SFX.on) { const gs = this.scene.get('game'); SFX.playMusic(gs, (gs.LV && gs.LV.music) || 'music_level1'); } }, 400);
    const clk = () => store.get('clock') !== '0';
    const cb = button(this, w / 2, 272, clk() ? tr('⏱\uFE0E Годинник: увімк') : tr('⏱\uFE0E Годинник: вимк'), () => {
      store.set('clock', clk() ? '0' : '1'); cb.list[1].setText(clk() ? tr('⏱\uFE0E Годинник: увімк') : tr('⏱\uFE0E Годинник: вимк'));
      const gs = this.scene.get('game'); gs.clockTxt && gs.clockTxt.setVisible(clk()); }, 400);
    const ctlL = () => CTL.stick() ? tr('🕹\uFE0E Керування: джойстик') : tr('🕹\uFE0E Керування: кнопки');
    const cc = button(this, w / 2, 344, ctlL(), () => {
      store.set('ctl', CTL.stick() ? 'buttons' : 'stick'); cc.list[1].setText(ctlL()); STATS.push({ type: 'ctl', result: CTL.stick() ? 'stick' : 'buttons' });
      const gs = this.scene.get('game'); if (gs && gs.ui) { if (gs.stickG) { gs.stickG.destroy(); gs.stickG = null; } stickSetup(gs, gs.ui, gs.btn); gs.layoutUI(); } }, 400);
    const set = [txt(this, w / 2, 110, tr('НАЛАШТУВАННЯ'), 46, '#ffd23f', 11), snd, cb, cc, button(this, w / 2, 430, tr('◀\uFE0E Назад'), () => page('main'), 260)];
    // «are you sure?» before leaving the level: «Ні» goes back to the pause menu, «Так» exits as before
    const pg = this.add.graphics(); pg.fillStyle(0x2c2238, 0.97); pg.fillRoundedRect(w / 2 - 240, 170, 480, 230, 22); pg.lineStyle(5, 0xffd23f, 1); pg.strokeRoundedRect(w / 2 - 240, 170, 480, 230, 22);
    const conf = [pg, txt(this, w / 2, 235, tr('Вийти?'), 44, '#ffd23f', 10),
      button(this, w / 2 - 110, 330, tr('✓ Так'), () => { this.scene.stop(); this.scene.get('game').toMenu(); }, 190),
      button(this, w / 2 + 110, 330, tr('✕ Ні'), () => page('main'), 190)];
    const vis = (o, on) => { o.setVisible(on); if (o.list && o.list[2] && o.list[2].input) o.list[2].input.enabled = on; };
    const page = (n, quiet) => { if (!quiet) SFX.play('click'); this.pg = n; main.forEach(o => vis(o, n === 'main')); set.forEach(o => vis(o, n === 'set')); conf.forEach(o => vis(o, n === 'conf')); this.confirm = n === 'conf'; };
    page('main', true);
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.pg !== 'main' ? page('main') : resume());
  }
}

// ---------------- start ----------------
// ---------- phone held upright: show the game turned by 90°, so the kid just turns the phone ----------
// (no «turn your phone» screen; works with auto-rotate off). Tablets in a narrow side panel get a letterboxed game instead.
const ROT = { on: false, T: 0 };
function deviceLandscape() {
  if (typeof window.orientation === 'number') return Math.abs(window.orientation) === 90;
  try { return !!(screen.orientation && /landscape/.test(screen.orientation.type)); } catch (e) { return false; }
}
function applyRot() {
  const w = window.innerWidth, h = window.innerHeight, touch = (navigator.maxTouchPoints || 0) > 0;
  ROT.on = touch && h > w && !deviceLandscape();
  let T = 0; try { T = ROT.on ? ((tg.safeAreaInset && tg.safeAreaInset.top) || 0) + ((tg.contentSafeAreaInset && tg.contentSafeAreaInset.top) || 0) : 0; } catch (e) {}
  ROT.T = T;
  const el = document.getElementById('game'); if (!el) return;
  if (ROT.on) Object.assign(el.style, { inset: 'auto', left: '0px', top: '0px', width: (h - T) + 'px', height: w + 'px', transformOrigin: 'top left', transform: `translateY(${T}px) rotate(90deg) translateY(-100%)` });
  else Object.assign(el.style, { inset: '0px', left: '', top: '', width: '', height: '', transformOrigin: '', transform: '' });
}
applyRot();
function gameWidth() { const a = ROT.on ? (window.innerHeight - ROT.T) / Math.max(1, window.innerWidth) : window.innerWidth / Math.max(1, window.innerHeight); return Math.round(Math.min(1400, Math.max(720, H * a))); }
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#6fb8f4',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: gameWidth(), height: H },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 4 },
  scene: [Boot, Home, Menu, WorldMap, Game, Pause, Records, Finale],
});
// rotated container: Phaser must measure the unrotated box and un-rotate touches (screen x, y -> game u = y - T, v = W - x)
{
  const sm = game.scale, pb = sm.getParentBounds.bind(sm), ub = sm.updateBounds.bind(sm);
  sm.getParentBounds = function () { if (!ROT.on) return pb(); const ps = this.parentSize, w = window.innerHeight - ROT.T, h = window.innerWidth; if (ps.width !== w || ps.height !== h) { ps.setSize(w, h); return true; } return false; };
  const css = (c, k) => parseFloat(c.style[k]) || (k === 'width' ? c.offsetWidth : c.offsetHeight);
  sm.updateBounds = function () { if (!ROT.on) return ub(); const b = this.canvasBounds, c = this.canvas; b.x = parseFloat(c.style.marginLeft) || 0; b.y = parseFloat(c.style.marginTop) || 0; b.width = css(c, 'width'); b.height = css(c, 'height'); };
  const uc = sm.updateCenter.bind(sm);
  sm.updateCenter = function () { if (!ROT.on) return uc(); const c = this.canvas; c.style.marginLeft = Math.floor((this.parentSize.width - css(c, 'width')) / 2) + 'px'; c.style.marginTop = Math.floor((this.parentSize.height - css(c, 'height')) / 2) + 'px'; };
  const tp = game.input.transformPointer.bind(game.input);
  game.input.transformPointer = (ptr, x, y, move) => ROT.on ? tp(ptr, y - ROT.T, window.innerWidth - x, move) : tp(ptr, x, y, move);
}
let lastW = 0;
// a turn of the device moves the screen-to-game mapping and often eats touchend: a held stick would keep its old push
const refit = () => { const r = ROT.on; applyRot(); const w = gameWidth(); if (w !== lastW || r !== ROT.on) releasePointers(); if (w !== lastW) { lastW = w; game.scale.setGameSize(w, H); } else game.scale.refresh(); };
window.addEventListener('resize', () => setTimeout(refit, 150));
window.addEventListener('orientationchange', () => { releasePointers(); setTimeout(refit, 400); });
try { tg && tg.onEvent && (tg.onEvent('viewportChanged', () => setTimeout(refit, 100)), tg.onEvent('fullscreenChanged', () => setTimeout(refit, 100)), tg.onEvent('contentSafeAreaChanged', () => setTimeout(refit, 100))); } catch (e) {}
game.events.once('ready', () => { lastW = game.scale.width; });
// a phone call, the notification shade or Telegram's own sheets can swallow touchend: the held button (▲ in flight,
// the joystick) then stays «pressed» forever. Release every pointer whenever the page loses focus or a touch is cancelled.
// a freed touch slot must also lose `active`: Android reuses touch ids, and Phaser routes moves / ends by id to the first active slot
function freePointer(p) { p.isDown = false; p.primaryDown = false; p.buttons = 0; p.upTime = game.loop.time; if (p.id) p.active = false; }
function releasePointers() {
  try { for (const p of game.input.pointers) if (p.isDown || (p.id && p.active)) freePointer(p); } catch (e) {}
}
window.addEventListener('blur', releasePointers);
window.addEventListener('pagehide', releasePointers);
document.addEventListener('visibilitychange', () => { if (document.hidden) releasePointers(); });
document.addEventListener('touchcancel', releasePointers, true);
// a new touch proves which fingers are really down: any other slot Phaser still holds lost its touchend
window.addEventListener('touchstart', e => {
  const held = new Set(Array.from(e.touches, t => t.identifier)); for (const t of e.changedTouches) held.delete(t.identifier);
  try { for (const p of game.input.pointers) if (p.id && p.active && !held.has(p.identifier)) freePointer(p); } catch (err) {}
}, true);
try { tg && tg.onEvent && (tg.onEvent('deactivated', releasePointers), tg.onEvent('activated', releasePointers)); } catch (e) {}
