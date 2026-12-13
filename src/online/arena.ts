// «Кубічні історії»: Арена (PvP). Arena menu, online lobby, match (vs bot or a real player), result.
// The rules here (ArenaRef) mirror server/arena.go: the server is the judge online, ArenaRef judges bot matches locally.
'use strict';
const AR = { HP: 100, HIT: 8, SLIDE: 6, SUP: 25, HZ: 10, INV: 600, ROUND_MS: 60000, WINS: 2, HZ_FROM: 20000, GO_MS: 1600, REND_MS: 3300, G: 9 * TILE, SPAWN: 200,
  BOT_WIN: 2, BOT_LOSS: 1, BOT_CAP: 20 };
const ARENAS = [
  { lvl: 1, name: tr('Зомбі-село'), boss: tr('Зомбі-король'), hz: 'hands' },
  { lvl: 2, name: tr('Острів'), boss: tr('Капітан-скелет'), hz: 'barrel' },
  { lvl: 3, name: tr('Печера'), boss: tr('Павучиха'), hz: 'stal' },
  { lvl: 4, name: tr('Незер'), boss: tr('Лавовий голем'), hz: 'fire' },
  { lvl: 5, name: tr('Замок'), boss: tr('Темний лицар'), hz: 'wave' },
];
// the last level of every next world is an arena too: its world's name on the card, the level's name under it
for (const [lvl, hz] of [[10, 'bolt'], [15, 'icicle'], [20, 'dfire'], [25, 'swave'], [30, 'brick'], [35, 'boulder'], [40, 'laser'], [45, 'meteor']] as [number, string][]) {
  ARENAS.push({ lvl, hz, get name() { return (WORLDS[lvl / 5 - 1] || {}).name || ''; }, get boss() { return (LEVELS.find(l => l.id === lvl) || {}).name || ''; } });
}
const AR_ROLL: { [kind: string]: number } = { barrel: 1, wave: 1, swave: 1, boulder: 1 }, HOT_HZ: { [kind: string]: number } = { fire: 1, dfire: 1, meteor: 1, bolt: 1, laser: 1 };
const AR_INK = 0x1c1420, AR_GOLD = 0xffd23f, AR_PANEL = 0x2c2238, AR_CARD = 0x3a2e4a;
const AR_PAL = [0x4aa8f0, 0xff8a2a, 0x3fd27a, 0xb06aff, 0xff7fd0, 0xff5a5a];
const ANIM_CODES = ['idle', 'run', 'up', 'down', 'attack', 'hurt', 'super', 'slide'];
const arenaOf = (lvl: number) => ARENAS.find(a => a.lvl === lvl) || ARENAS[0];
const heroOf = (id: string) => HEROES.find(h => h.id === id) || HEROES[0];
interface ArenaGeo { L: any; c0: number; c1: number; X0: number; X1: number; M: number }
const AR_GEO: { [lvl: number]: ArenaGeo } = {};
function arenaGeo(lvl: number): ArenaGeo {
  if (AR_GEO[lvl]) return AR_GEO[lvl];
  const L = (LVL[lvl] || LVL[1]).build(), A = L.arena;
  // a sky arena (the Phantom flight) has no ground of its own: give the fight one
  for (let c = A.x0; c <= A.x1; c++) if (!isSolid(L.grid[9][c])) for (let r = 9; r < ROWS; r++) L.grid[r][c] = '#';
  return (AR_GEO[lvl] = { L, c0: A.x0, c1: A.x1, X0: A.x0 * TILE, X1: A.x1 * TILE, M: (A.x0 + A.x1) * TILE });
}
const myName = () => (ME && (ME.first_name || ME.username)) || tr('Ти');
const palOf = (id: number | string) => AR_PAL[Math.abs(+id || 0) % AR_PAL.length];

// ---------------- small UI kit in the game's style ----------------
// Make a text fit maxW. It first shrinks the font (down to minSize), then, only with ellipsis (player names), cuts the
// end with «…». Without ellipsis the text is never cut: as a last resort it is scaled down. fmt wraps the (possibly
// shortened) part into the full line, e.g. name => name + ' перемагає'. Call it again after setText (or pass full).
interface FitOpts { full?: string; fmt?: (s: string) => string; minSize?: number; ellipsis?: boolean }
function fitText(t: any, maxW: number, o: FitOpts = {}) {
  if (!t || !t.style) return t;
  if (o.full != null) t.fullText = o.full; else if (t.fullText == null || t.fitShown !== t.text) t.fullText = t.text;
  const full = String(t.fullText), fmt = o.fmt || (s => s), base = t.baseSize || (t.baseSize = parseFloat(t.style.fontSize) || 20);
  const min = Math.min(base, o.minSize || Math.max(10, Math.round(base * (o.ellipsis ? 0.8 : 0.6))));
  let size = base; t.setScale(1); t.setFontSize(size); t.setText(fmt(full));
  while (t.width > maxW && size > min) { size = Math.max(min, size - 1); t.setFontSize(size); }
  if (t.width > maxW && o.ellipsis) {
    const ch = Array.from(full); let n = ch.length;
    while (n > 1 && t.width > maxW) { n--; t.setText(fmt(ch.slice(0, n).join('').trimEnd() + '…')); }
  }
  if (t.width > maxW) t.setScale(maxW / t.width);
  t.fitShown = t.text;
  return t;
}
interface ArBtnOpts { w?: number; h?: number; fill?: number; size?: number; col?: string; icon?: (scene: any, x: number, y: number) => any }
function arBtn(scene: Phaser.Scene, x: number, y: number, label: string, cb: () => void, o: ArBtnOpts = {}) {
  const w = o.w || 240, h = o.h || 60, c: any = scene.add.container(x, y), g = scene.add.graphics();
  const draw = (fill: number) => {
    g.clear(); g.fillStyle(AR_INK, 1); g.fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 18); g.fillStyle(fill, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    g.fillStyle(0xffffff, 0.22); g.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, 10, 5); g.lineStyle(5, AR_INK, 1); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  };
  draw(o.fill || AR_GOLD);
  const t = scene.add.text(o.icon ? 16 : 0, 1, label, { fontFamily: FONT, fontSize: o.size || 26, fontStyle: '900', color: o.col || '#1c1420' }).setOrigin(0.5);
  const maxW = w - 28 - (o.icon ? 44 : 0); fitText(t, maxW, { minSize: 12 });
  const z = scene.add.zone(0, 0, w, h + 6).setInteractive({ useHandCursor: true }); c.add([g, t]);
  let ic: any = null, icX = 0;
  if (o.icon) { icX = -t.width * t.scaleX / 2 - 6; ic = o.icon(scene, icX, 0); c.add(ic); }
  // change the label later (e.g. «Чекаємо…»): fits again and keeps the icon next to it
  c.setLabel = (s: string) => { fitText(t, maxW, { full: s, minSize: 12 }); if (ic) { const nx = -t.width * t.scaleX / 2 - 6; ic.x += nx - icX; icX = nx; } return c; };
  c.add(z); c.g = g; c.t = t; c.z = z; c.draw = draw;
  z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); if (c.disabled) return; SFX.unlock(); SFX.play('click'); c.setScale(0.94); scene.time.delayedCall(90, () => { c.setScale(1); cb(); }); });
  const sf = c.setScrollFactor.bind(c); c.setScrollFactor = (a: number, b?: number) => { sf(a, b); c.list.forEach((o2: any) => o2.setScrollFactor && o2.setScrollFactor(a, b)); return c; };
  // c.disabled, not c.off: off() is the container's EventEmitter method, so c.off was always truthy and every button ignored taps
  c.setEnabled = (on: boolean) => { c.disabled = !on; c.setAlpha(on ? 1 : 0.55); return c; };
  return c;
}
function arPanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, border = AR_GOLD, fill = AR_PANEL, alpha = 0.95, r = 20, bw = 5) {
  const g = scene.add.graphics();
  g.fillStyle(AR_INK, 0.55); g.fillRoundedRect(x + 4, y + 6, w, h, r);
  g.fillStyle(fill, alpha); g.fillRoundedRect(x, y, w, h, r); g.lineStyle(bw, border, 1); g.strokeRoundedRect(x, y, w, h, r); return g;
}
// round Telegram avatar: initials first, the real photo (via /api/avatar/{id}) replaces it once loaded
const AV_PENDING: { [id: string]: ((key: string) => void)[] } = {};
function avatarTex(scene: Phaser.Scene, id: number, cb: (key: string) => void) {
  if (!id || id < 0 || !API.on()) return;
  const key = 'avc_' + id, raw = 'avr_' + id;
  if (scene.textures.exists(key)) return cb(key);
  const make = () => {
    if (!scene.textures.exists(raw) || scene.textures.exists(key)) { if (scene.textures.exists(key)) (AV_PENDING[id] || []).forEach(f => f(key)); delete AV_PENDING[id]; return; }
    try {
      const src = scene.textures.get(raw).getSourceImage() as HTMLImageElement, S = 96, ct = scene.textures.createCanvas(key, S, S)!, c = ct.getContext();
      const k = S / Math.max(1, Math.min(src.width, src.height));
      c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); c.clip(); c.drawImage(src, (S - src.width * k) / 2, (S - src.height * k) / 2, src.width * k, src.height * k); c.restore(); ct.refresh();
    } catch (e) { delete AV_PENDING[id]; return; }
    (AV_PENDING[id] || []).forEach(f => { try { f(key); } catch (e) {} }); delete AV_PENDING[id];
  };
  if (AV_PENDING[id]) { AV_PENDING[id].push(cb); return; }
  AV_PENDING[id] = [cb];
  if (scene.textures.exists(raw)) return make();
  scene.load.setCORS('anonymous'); scene.load.image(raw, API_URL + '/api/avatar/' + id);
  scene.load.once('filecomplete-image-' + raw, make);
  scene.load.once('loaderror', (f: Phaser.Loader.File) => { if (f && f.key === raw) delete AV_PENDING[id]; });
  if (!scene.load.isLoading()) scene.load.start();
}
function arAvatar(scene: Phaser.Scene, x: number, y: number, r: number, pl: Pick<MatchPlayer, 'name' | 'id' | 'bot'>, into?: Phaser.GameObjects.Container) {
  const g = scene.add.graphics(), col = pl.bot ? 0x8a90a0 : palOf(pl.id || pl.name.length);
  g.fillStyle(AR_INK, 1); g.fillCircle(x, y, r + 4); g.fillStyle(col, 1); g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, 0.18); g.fillCircle(x - r * 0.25, y - r * 0.3, r * 0.55);
  const t = scene.add.text(x, y + 1, pl.bot ? '' : (pl.name || '?').trim().charAt(0).toUpperCase(), { fontFamily: FONT, fontSize: Math.round(r * 1.05), fontStyle: '900', color: '#ffffff' }).setOrigin(0.5);
  if (pl.bot) {   // a little robot face
    const k = r / 27; g.fillStyle(AR_INK, 1); g.fillRect(x - 2 * k, y - 22 * k, 4 * k, 8 * k); g.fillCircle(x, y - 23 * k, 4 * k);
    g.fillRoundedRect(x - 17 * k, y - 15 * k, 34 * k, 28 * k, 7 * k); g.fillStyle(0xd6dce6, 1); g.fillRoundedRect(x - 14 * k, y - 12 * k, 28 * k, 22 * k, 5 * k);
    g.fillStyle(0x3fd2ff, 1); g.fillCircle(x - 7 * k, y - 3 * k, 4 * k); g.fillCircle(x + 7 * k, y - 3 * k, 4 * k); g.fillStyle(AR_INK, 1); g.fillRect(x - 6 * k, y + 5 * k, 12 * k, 2.5 * k);
  }
  const objs = [g, t]; if (into) into.add(objs);
  if (pl.id && !pl.bot) avatarTex(scene, pl.id, (key: string) => {
    if (!g.active) return;
    const im = scene.add.image(x, y, key).setDisplaySize(r * 2, r * 2); t.setVisible(false);
    if (into) into.add(im); else im.setDepth((g.depth || 0) + 1).setScrollFactor(g.scrollFactorX, g.scrollFactorY);
  });
  return objs;
}
function arStar(scene: Phaser.Scene, x: number, y: number, on: boolean, s = 1) { return scene.add.star(x, y, 5, 6 * s, 14 * s, on ? AR_GOLD : 0x3a3048).setStrokeStyle(3, AR_INK); }
function makeTrophy(scene: Phaser.Scene) {
  if (scene.textures.exists('trophy')) return;
  const g = scene.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options), S = 96;
  g.fillStyle(AR_INK, 1); g.fillRoundedRect(14, 10, 68, 50, 18); g.fillRect(36, 54, 24, 22); g.fillRoundedRect(22, 72, 52, 18, 5);
  g.lineStyle(10, AR_INK, 1); g.strokeCircle(16, 30, 12); g.strokeCircle(80, 30, 12);
  g.lineStyle(5, 0xd8960e, 1); g.strokeCircle(16, 30, 12); g.strokeCircle(80, 30, 12);
  g.fillStyle(0xd8960e, 1); g.fillRoundedRect(19, 15, 58, 42, 14); g.fillRect(40, 54, 16, 20); g.fillRoundedRect(27, 76, 42, 10, 3);
  g.fillStyle(AR_GOLD, 1); g.fillRoundedRect(23, 15, 48, 36, 12); g.fillStyle(0xfff3c0, 1); g.fillRect(30, 20, 8, 22);
  g.fillStyle(AR_INK, 1); g.fillRect(43, 26, 10, 4);
  g.generateTexture('trophy', S, S); g.destroy();
}
// Top of a hero's head (on top of a hat or a hood) in a sprite's current frame. Read from the frame's pixels: the
// highest solid row in a narrow column band over the head, so a thin feather, antenna or ponytail tie does not count.
// All heroes face right in the textures with the head around x = 208 of the 410 px frame.
const HEAD_CACHE: { [k: string]: number | null } = {}, HEAD_FB: { [hero: string]: number } = { sava: 108, ilya: 101, alisa: 87, sasha: 76, marik: 106, sonya: 73, ira: 64, kira: 73, matvii: 72 }, HEAD_X = 208;
function headTexY(scene: Phaser.Scene, key: string, fname: string | number) {
  const ck = key + '#' + fname; if (ck in HEAD_CACHE) return HEAD_CACHE[ck];
  let y: number | null = null;
  try {
    const fr = scene.textures.getFrame(key, fname), cw = fr.cutWidth, chh = fr.cutHeight, ax = Math.round(cw * HEAD_X / 410), bw = 14, L = 8, W = bw * 2 + 1;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = chh;
    const c = cv.getContext('2d', { willReadFrequently: true })!; c.drawImage(fr.source.image as HTMLImageElement, fr.cutX + ax - bw, fr.cutY, W, chh, 0, 0, W, chh);
    const d = c.getImageData(0, 0, W, chh).data, ys: number[] = [];
    for (let i = 0; i < W; i++) { let run = 0; for (let yy = 0; yy < chh; yy++) { if (d[(yy * W + i) * 4 + 3] > 160) { if (++run >= L) { ys.push(yy - L + 1); break; } } else run = 0; } }
    if (ys.length > W / 2) { ys.sort((a, b) => a - b); y = ys[Math.floor(ys.length * 0.65)]; }
  } catch (e) {}
  return (HEAD_CACHE[ck] = y);
}
// world position of the head top of a hero sprite (made by heroSprite / Fighter)
function heroHead(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite) {
  const key = s.texture.key, fr = s.frame, fw = fr.realWidth || 410, fh = fr.realHeight || 350;
  let ty = headTexY(scene, key, fr.name); if (ty == null) ty = HEAD_FB[key.split('_')[0]] || 100;
  const dx = (HEAD_X / 410 * fw - s.originX * fw) * s.scaleX * (s.flipX ? -1 : 1);
  return { x: s.x + dx, y: s.y + (ty - s.originY * fh) * s.scaleY };
}
function makeSparkle(scene: Phaser.Scene) {
  if (scene.textures.exists('ar_sparkle')) return;
  const g = scene.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options), S = 48, c = S / 2;
  const star = (r: number, k: number, col: number) => { g.fillStyle(col, 1); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * k : r; const px = c + Math.cos(a) * rr, py = c + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fillPath(); };
  star(23, 0.3, AR_INK); star(18, 0.26, AR_GOLD); star(11, 0.3, 0xffffff);
  g.generateTexture('ar_sparkle', S, S); g.destroy();
}
// the winner's crown: drops onto the head with a bounce, then sits there, bobbing and tilting a little, with sparkles.
// It follows the head every frame (idle breathing, skin swap), so it is never left floating.
function winnerCrown(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite, o: { scale?: number; delay?: number } = {}) {
  makeSparkle(scene);
  const sc = o.scale || 0.56, cr = scene.add.image(0, 0, 'zcrown').setOrigin(0.5, 50 / 60).setScale(sc).setAlpha(0).setDepth((s.depth || 0) + 1);
  const st = { drop: -170, bob: 0, ang: -24, sink: 7 * sc / 0.56, ready: false, hx: null as number | null, hy: null as number | null };
  const place = () => {
    if (!s.active || !cr.active) return;
    const anim = s.anims.currentAnim ? s.anims.currentAnim.key : '';
    if (/_idle$/.test(anim) || st.hx == null) { const h = heroHead(scene, s); st.hx = h.x; st.hy = st.hy == null ? h.y : st.hy + (h.y - st.hy) * 0.5; }
    cr.setPosition(st.hx! + 1, st.hy! + st.sink + st.drop + st.bob).setAngle(st.ang);
  };
  scene.events.on('update', place); scene.events.once('shutdown', () => scene.events.off('update', place));
  const sparkle = (n = 1) => {
    for (let i = 0; i < n; i++) {
      const sp = scene.add.image(cr.x + Phaser.Math.Between(-24, 24) * sc / 0.56, cr.y - Phaser.Math.Between(8, 34) * sc / 0.56, 'ar_sparkle').setScale(0).setDepth(cr.depth + 1).setAngle(Phaser.Math.Between(0, 45));
      scene.tweens.add({ targets: sp, scale: Phaser.Math.FloatBetween(0.35, 0.6), angle: sp.angle + 90, duration: 260, yoyo: true, hold: 80, delay: i * 90, ease: 'Sine.out', onComplete: () => sp.destroy() });
    }
  };
  scene.time.delayedCall(o.delay || 700, () => {
    if (!cr.active) return; place();
    scene.tweens.add({ targets: cr, alpha: 1, duration: 160 });
    scene.tweens.add({ targets: st, ang: -6, duration: 700, ease: 'Back.out' });
    scene.tweens.add({ targets: st, drop: 0, duration: 760, ease: 'Bounce.out', onComplete: () => {
      st.ready = true; sparkle(3); try { SFX.play('check'); } catch (e) {}
      cr.setScale(sc * 1.12, sc * 0.86); scene.tweens.add({ targets: cr, scaleX: sc, scaleY: sc, duration: 260, ease: 'Back.out' });
      scene.tweens.add({ targets: st, bob: -3, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      scene.tweens.add({ targets: st, ang: 4, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const loop = () => { if (!cr.active) return; sparkle(Phaser.Math.Between(1, 2)); scene.time.delayedCall(Phaser.Math.Between(900, 1800), loop); };
      scene.time.delayedCall(1100, loop);
    } });
  });
  return cr;
}
// crossed swords ⚔ drawn in the game's ink style
// two kids side by side (the «Друзі» button)
function friendsIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  const g = scene.add.graphics(), kid = (dx: number, dy: number, k: number, body: number) => {
    g.fillStyle(AR_INK, 1); g.fillCircle(x + dx * s, y + (dy - 12) * s * k, 11 * s * k); g.fillRoundedRect(x + (dx - 14 * k) * s, y + (dy + 1) * s, 28 * k * s, 22 * k * s, 9 * k * s);
    g.fillStyle(0xffe0c4, 1); g.fillCircle(x + dx * s, y + (dy - 12) * s * k, 8 * s * k);
    g.fillStyle(body, 1); g.fillRoundedRect(x + (dx - 11 * k) * s, y + (dy + 4) * s, 22 * k * s, 17 * k * s, 7 * k * s);
  };
  kid(10, -4, 0.85, 0xff7fd0); kid(-8, 0, 1, 0xffd23f); return g;
}
function swordsIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  const g = scene.add.graphics();
  const blade = (ang: number) => {
    const c = Math.cos(ang), sn = Math.sin(ang), P = (u: number, v: number) => [x + (u * c - v * sn) * s, y + (u * sn + v * c) * s];
    const poly = (pts: [number, number][], col: number) => { g.fillStyle(col, 1); g.beginPath(); const p0 = P(...pts[0]); g.moveTo(p0[0], p0[1]); for (const q of pts.slice(1)) { const p = P(...q); g.lineTo(p[0], p[1]); } g.closePath(); g.fillPath(); };
    poly([[-6, -40], [6, -40], [6, 14], [-6, 14]], AR_INK); poly([[0, -52], [9, -40], [-9, -40]], AR_INK);
    poly([[-3, -40], [3, -40], [3, 12], [-3, 12]], 0xe6ecf5); poly([[0, -47], [4, -40], [-4, -40]], 0xe6ecf5);
    poly([[-18, 10], [18, 10], [18, 20], [-18, 20]], AR_INK); poly([[-15, 12], [15, 12], [15, 18], [-15, 18]], AR_GOLD);
    poly([[-5, 18], [5, 18], [5, 36], [-5, 36]], AR_INK); poly([[-3, 20], [3, 20], [3, 34], [-3, 34]], 0xa5683c);
  };
  blade(-0.6); blade(0.6); return g;
}
function arToast(scene: Phaser.Scene, s: string, color = '#ffffff', y = H / 2) {
  const t = fitText(txt(scene, scene.scale.width / 2, y, s, 26, color, 8), scene.scale.width - 40).setDepth(300).setScrollFactor(0).setAlpha(0);
  scene.tweens.add({ targets: t, alpha: 1, y: y - 20, duration: 220, hold: 1700, yoyo: true, onComplete: () => t.destroy() });
  return t;
}
function arGround(scene: Phaser.Scene, lvl: number, rows = 1) {
  const w = scene.scale.width, T = LVL[lvl].tiles['#'];
  for (let x = 0; x < w + TILE; x += TILE) for (let r = 0; r < rows; r++) scene.add.image(x, H - TILE * (rows - r), r === 0 ? T[0] : T[1]).setOrigin(0).setDisplaySize(TILE, TILE);
}
function loadArenaThumbs(scene: Phaser.Scene) { for (const a of ARENAS) if (!scene.textures.exists('arena_' + a.lvl)) scene.load.image('arena_' + a.lvl, assetUrl(`assets/arena_${a.lvl}.jpg`)); }
function thumbImg(scene: Phaser.Scene, lvl: number, x: number, y: number, w: number, h: number, r = 10) {
  if (!scene.textures.exists('arena_' + lvl)) return scene.add.rectangle(x, y, w, h, 0x3a3048);
  const im = scene.add.image(x, y, 'arena_' + lvl).setDisplaySize(w, h);
  const m = scene.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options); m.fillStyle(0xffffff); m.fillRoundedRect(x - w / 2, y - h / 2, w, h, r); im.setMask(m.createGeometryMask());
  return im;
}
// local daily cap for bot-match diamonds (online rewards are capped on the server)
function botReward(win: boolean) {
  const day = new Date().toISOString().slice(0, 10); let st: { day?: string; got?: number } = {};
  try { st = JSON.parse(store.get('arenaBot') || '{}'); } catch (e) {}
  if (st.day !== day) st = { day, got: 0 };
  const want = win ? AR.BOT_WIN : AR.BOT_LOSS, dia = Math.max(0, Math.min(want, AR.BOT_CAP - st.got!));
  st.got! += dia; store.set('arenaBot', JSON.stringify(st));
  return { dia, capped: dia < want };
}

// ---------------- referee: rules of a match (bot matches; the same rules run on the server) ----------------
// Canonical coordinates: slot 0 spawns on the left. Messages it emits are the same as the server sends.
interface ArenaSuper { s: number; h: string; x: number; y: number; f: number; at: number; done: boolean; tx?: number }
class ArenaRef {
  declare lvl: number; declare geo: ArenaGeo; declare heroes: string[]; declare emit: (m: ArenaServerMsg) => void; declare hzKind: string;
  declare clock: number; declare wins: number[]; declare round: number; declare sup: number[]; declare st: (StateOut | null)[]; declare phase: string; declare hzId: number;
  declare hp: number[]; declare inv: number[]; declare phaseT: number; declare t: number; declare left: number; declare gold: boolean; declare hz: any[]; declare sups: ArenaSuper[]; declare hzNext: number; declare tmT: number;
  constructor(lvl: number, heroes: string[], emit: (m: ArenaServerMsg) => void) {
    this.lvl = lvl; this.geo = arenaGeo(lvl); this.heroes = heroes; this.emit = emit; this.hzKind = arenaOf(lvl).hz;
    this.clock = 0; this.wins = [0, 0]; this.round = 0; this.sup = [0, 0]; this.st = [null, null]; this.phase = 'idle'; this.hzId = 0;
  }
  start() { this.nextRound(); }
  nextRound() {
    this.round++; this.hp = [AR.HP, AR.HP]; this.inv = [0, 0]; this.phase = 'go'; this.phaseT = AR.GO_MS; this.t = 0; this.left = AR.ROUND_MS;
    this.gold = false; this.hz = []; this.sups = []; this.hzNext = AR.HZ_FROM; this.tmT = 0;
    this.emit({ t: 'round', n: this.round, wins: this.wins.slice(), hp: this.hp.slice(), sup: this.sup.slice() });
  }
  input(s: number, m: ArenaClientMsg) {
    if (m.t === 's') { this.st[s] = m; return; }
    if (this.phase !== 'fight') return;
    if (m.t === 'hit' && (m.k === 'atk' || m.k === 'slide')) this.damage(1 - s, m.k === 'atk' ? AR.HIT : AR.SLIDE, m.k, s);
    else if (m.t === 'sup') this.castSuper(s, m);
  }
  castSuper(s: number, m: SupOut) {
    if (this.sup[s] < SUPER_MAX) return;
    this.sup[s] = 0; this.inv[s] = Math.max(this.inv[s], this.clock + 1000); const h = this.heroes[s], tgt = this.st[1 - s], f = m.f < 0 ? -1 : 1;
    const sp: ArenaSuper = { s, h, x: m.x, y: m.y, f, at: this.clock, done: false };
    if (h === 'ilya') sp.tx = tgt ? tgt.x : m.x + f * 200;
    this.sups.push(sp);
    this.emit({ t: 'sup', s, h, x: m.x, y: m.y, f, tx: sp.tx, sup: this.sup.slice() });
  }
  // super geometry (keep in sync with server/arena.go superHits)
  superHit(sp: ArenaSuper, el: number) {
    const tg = this.st[1 - sp.s]; if (!tg) return null;
    const dx = (tg.x - sp.x) * sp.f, dy = Math.abs(tg.y - sp.y);
    if (sp.h === 'sava') { if (el < 250) return null; const d = (el - 250) * 0.42; if (d > 520) return false; return tg.y >= AR.G - 12 && Math.abs(Math.abs(tg.x - sp.x) - d) < 40; }
    if (sp.h === 'ilya') { if (el < 450) return null; return Math.abs(tg.x - sp.tx!) < 55; }
    if (sp.h === 'alisa') { if (el < 250) return null; return dx > -20 && dx < 360 && dy < 160; }
    if (sp.h === 'marik') { if (el < 250) return null; const d = (el - 250) * 0.6; if (d > 600) return false; return tg.y >= AR.G - 12 && Math.abs(tg.x - (sp.x + sp.f * d)) < 40 ? true : null; }   // «Гол!»: a ball bouncing low along the ground, jump over it
    if (sp.h === 'sonya') {   // «Денс-батл»: two neon rings on the beat, both ways along the ground at 0.5 px/ms up to 560 px: jump over them
      let live = false;
      for (const k of [0, 1]) { const e = el - 250 - k * 300; if (e < 0) { live = true; continue; } const d = e * 0.5; if (d > 560) continue; live = true; if (tg.y >= AR.G - 12 && Math.abs(Math.abs(tg.x - sp.x) - d) < 40) return true; }
      return live ? null : false;
    }
    if (sp.h === 'matvii') { if (el < 120) return null; const d = (el - 120) * 1.2; if (d > 640) return false; return tg.y >= AR.G - 12 && Math.abs(tg.x - (sp.x + sp.f * d)) < 50 ? true : null; }   // «Турбо-ривок»: he races forward along the ground, jump over him
    if (sp.h === 'kira') { if (el < 500) return null; return Math.abs(tg.x - sp.x) < 300 && dy < 160; }   // «Сальто»: the ribbon spiral sweeps round her on landing, 300 px: keep away
    if (sp.h === 'ira') { if (el < 350) return null; return Math.abs(tg.x - sp.x) < 240 && dy < 180; }   // «Тисяча сердець»: a burst of hearts all around her, 240 px: keep away
    if (el < 240) return null; return dx > -30 && dx < 310 && dy < 100;   // sasha: dash-slash
  }
  damage(tgt: number, n: number, k: ArenaHitKind, src: number | null) {
    if (this.phase !== 'fight' || this.clock < this.inv[tgt]) return false;
    this.hp[tgt] = Math.max(0, this.hp[tgt] - n); this.inv[tgt] = this.clock + AR.INV;
    if (src != null) { if (k !== 'sup') this.sup[src] = Math.min(SUPER_MAX, this.sup[src] + 1); this.sup[tgt] = Math.min(SUPER_MAX, this.sup[tgt] + 1); }
    const a = src != null ? this.st[src] : null, b = this.st[tgt];
    const dir = a && b ? (Math.sign(b.x - a.x) || 1) : (b && b.x < this.geo.M / 2 ? 1 : -1);
    this.emit({ t: 'hp', hp: this.hp.slice(), sup: this.sup.slice(), tgt, k, src: src == null ? -1 : src, dir });
    if (this.gold) this.endRound(1 - tgt, 'gold'); else if (this.hp[tgt] <= 0) this.endRound(1 - tgt, 'ko');
    return true;
  }
  endRound(w: number, why: RendMsg['why']) {
    this.wins[w]++; this.phase = 'rend'; this.phaseT = AR.REND_MS; this.hz = []; this.sups = [];
    const over = this.wins[w] >= AR.WINS;
    this.emit({ t: 'rend', w, why, wins: this.wins.slice(), n: this.round, over });
  }
  spawnHazard() {
    const g = this.geo, id = ++this.hzId, kind = this.hzKind;
    if (AR_ROLL[kind]) {
      const dir = Math.random() < 0.5 ? 1 : -1; this.hz.push({ id, roll: true, dir, x0: dir > 0 ? g.X0 : g.X1, at: this.clock + 1000, hit: [false, false] });
      this.emit({ t: 'hz', id, k: 'roll', dir, d: 1000 });
    } else {
      const p = this.st[Math.random() < 0.5 ? 0 : 1] || { x: g.M / 2 }, x = Math.round(Phaser.Math.Clamp(p.x + (Math.random() * 120 - 60), g.X0 + 40, g.X1 - 40));
      const web = kind === 'stal' && Math.random() < 0.35;
      this.hz.push({ id, x, web, at: this.clock + 1000 });
      this.emit({ t: 'hz', id, k: 'pt', x, web: web ? 1 : 0, d: 1000 });
    }
  }
  tick(dt: number) {
    this.clock += dt;
    if (this.phase === 'go') { this.phaseT -= dt; if (this.phaseT <= 0) { this.phase = 'fight'; this.emit({ t: 'go', left: this.left }); } return; }
    if (this.phase === 'rend') {
      this.phaseT -= dt;
      if (this.phaseT <= 0) {
        const w = this.wins[0] >= AR.WINS ? 0 : this.wins[1] >= AR.WINS ? 1 : -1;
        if (w >= 0) { this.phase = 'end'; this.emit({ t: 'end', w, wins: this.wins.slice() }); } else this.nextRound();
      }
      return;
    }
    if (this.phase !== 'fight') return;
    this.t += dt;
    if (!this.gold) {
      this.left -= dt; this.tmT -= dt; if (this.tmT <= 0) { this.tmT = 1000; this.emit({ t: 'tm', left: Math.max(0, Math.round(this.left)) }); }
      if (this.left <= 0) {
        if (this.hp[0] === this.hp[1]) { this.gold = true; this.emit({ t: 'gold' }); } else return this.endRound(this.hp[0] > this.hp[1] ? 0 : 1, 'time');
      }
    }
    // hazards: from the 20th second, always announced 1 s ahead
    if (this.t >= this.hzNext) { this.spawnHazard(); this.hzNext = this.t + 3500 + Math.random() * 2000; }
    for (const h of this.hz) {
      if (h.done || this.clock < h.at) continue;
      if (h.roll) {
        const bx = h.x0 + h.dir * (this.clock - h.at) * 0.33;
        if (bx < this.geo.X0 - 20 || bx > this.geo.X1 + 20) { h.done = true; continue; }
        for (const s of [0, 1]) { const p = this.st[s]; if (p && !h.hit[s] && Math.abs(p.x - bx) < 34 && p.y >= AR.G - 14) { h.hit[s] = true; this.damage(s, AR.HZ, 'hz', null); if (this.phase !== 'fight') return; } }
      } else {
        h.done = true;
        for (const s of [0, 1]) { const p = this.st[s]; if (p && Math.abs(p.x - h.x) < 48) { if (h.web) this.emit({ t: 'slow', tgt: s }); else { this.damage(s, AR.HZ, 'hz', null); if (this.phase !== 'fight') return; } } }
      }
    }
    this.hz = this.hz.filter(h => !h.done);
    for (const sp of this.sups) {
      if (sp.done) continue;
      const r = this.superHit(sp, this.clock - sp.at);
      if (r === null) continue;
      if (r === false && sp.h === 'sava') { sp.done = true; continue; }
      if (r) { sp.done = true; this.damage(1 - sp.s, AR.SUP, 'sup', sp.s); if (this.phase !== 'fight') return; }
      else if (sp.h !== 'sava') sp.done = true;
    }
    this.sups = this.sups.filter(s => !s.done);
  }
}

// ---------------- a fighter: the same moves as the campaign hero (run, jump, swing, slide, super) ----------------
interface ArenaInput { left: boolean; right: boolean; jump: boolean; attack: boolean; down: boolean; super: boolean; face?: number }
class Fighter {
  declare sc: Phaser.Scene; declare hero: string; declare ak: string; declare facing: number; declare held: Partial<ArenaInput>; declare s: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  declare attacking: number; declare atkDur: number; declare hurtT: number; declare superT: number; declare dashT: number; declare low: boolean; declare slideT: number; declare slideCd: number; declare slowT: number; declare swings: number; declare kd: boolean;
  declare hitDone: boolean; declare slideDone: boolean; declare web: Phaser.GameObjects.Image; declare lastA: number;
  constructor(sc: Phaser.Scene, x: number, hero: string, pre: string, facing: number) {
    this.sc = sc; this.hero = hero; this.ak = hero; this.facing = facing; this.held = {};
    const p = this.s = sc.physics.add.sprite(x, AR.G - 4, hero + '_idle').setOrigin(0.5, 335 / 350).setScale(CS).setDepth(10);
    p.body.setSize(60, 195).setOffset(175, 140); p.play(hero + '_idle'); p.setFlipX(facing < 0);
    if (pre && pre !== hero) ensureSkin(sc, pre, () => { if (p.active) { this.ak = pre; p.setTexture(pre + '_idle'); p.play(pre + '_idle'); } });
    this.attacking = 0; this.atkDur = 260; this.hurtT = 0; this.superT = 0; this.dashT = 0; this.low = false; this.slideT = 0; this.slideCd = 0; this.slowT = 0; this.swings = 0; this.kd = false;
  }
  get x() { return this.s.x; } get y() { return this.s.y; }
  reset(x: number, facing: number) {
    const p = this.s; this.setLow(false); p.body.reset(x, AR.G - 4); p.setVelocity(0, 0); p.clearTint(); p.setAngle(0);
    this.facing = facing; p.setFlipX(facing < 0); this.attacking = this.hurtT = this.superT = this.dashT = this.slideT = this.slowT = 0; this.kd = false; p.play(this.ak + '_idle');
  }
  setLow(on: boolean) {
    const p = this.s;
    if (on) { p.body.setSize(60, LOW_H).setOffset(175, 335 - LOW_H); this.low = true; }
    else { if (this.low) { if (!this.room()) return false; p.body.setSize(60, 195).setOffset(175, 140); } this.low = false; }
    return true;
  }
  // is there space to stand up here? (a platform right above a sliding hero would trap him inside it)
  room() {
    const b = this.s.body, sy = Math.abs(this.s.scaleY), standH = 195 * sy, top = b.bottom - standH;
    return this.s.scene.physics.overlapRect(b.x + 4, top, b.width - 8, Math.max(1, standH - b.height - 2), false, true).length === 0;
  }
  onGround() { const b = this.s.body; return b.blocked.down || b.touching.down; }
  // inp: {left,right,jump,attack,down,super, face}; returns 'swing' | 'slide' | 'super' | 'jump' | null
  update(inp: ArenaInput, dt: number, locked: boolean, canSuper: boolean) {
    const p = this.s, onG = this.onGround(); let ev: string | null = null;
    const edge = (k: keyof ArenaInput) => inp[k] && !this.held[k];
    this.slideCd = Math.max(0, this.slideCd - dt); this.slowT = Math.max(0, this.slowT - dt);
    const slow = this.slowT > 0 ? 0.5 : 1;
    if (this.hurtT > 0) { this.hurtT -= dt; if (onG && this.hurtT < 200) p.setVelocityX(p.body.velocity.x * 0.8); if (this.hurtT <= 0) this.kd = false; }
    else if (this.superT > 0) {
      this.superT -= dt;
      if (this.dashT > 0) { this.dashT -= dt; p.setVelocityX(this.facing * 1250); p.setVelocityY(Math.min(0, p.body.velocity.y)); } else p.setVelocityX(0);
    }
    else if (this.low) { this.slideT -= dt; p.setVelocityX(this.facing * SLIDE_V * slow); if (this.slideT <= 0 || (this.facing > 0 ? p.body.blocked.right : p.body.blocked.left)) {
        if (this.setLow(false)) this.slideCd = 600;
        else { // no room to stand: keep crawling out from under the platform (turn at a wall)
          if (this.facing > 0 ? p.body.blocked.right : p.body.blocked.left) { this.facing = -this.facing; p.setFlipX(this.facing < 0); }
          this.slideT = 0; p.setVelocityX(this.facing * SLIDE_V * 0.5);
        } } }
    else if (locked) { p.setVelocityX(0); }
    else {
      if (edge('down') && onG && this.slideCd <= 0 && this.attacking <= 0) { this.setLow(true); this.slideT = SLIDE_MS; this.slideDone = false; p.play(this.ak + '_slide', true); SFX.play('swing'); ev = 'slide'; }
      else {
        const vx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        p.setVelocityX(vx * RUN * slow * (this.attacking > 0 && onG ? 0.35 : 1));
        if (vx) { this.facing = vx; p.setFlipX(vx < 0); } else if (inp.face && this.attacking <= 0) { this.facing = inp.face; p.setFlipX(inp.face < 0); }
        if (inp.jump && onG && !this.held.jump) { p.setVelocityY(-JUMP); SFX.play('jump'); ev = 'jump'; }
        if (!inp.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
        if (edge('attack') && this.attacking <= 0) { this.attacking = this.atkDur; this.hitDone = false; this.swings++; p.play(this.ak + '_attack', true); SFX.play('swing'); ev = 'swing'; }
        if (edge('super') && canSuper) { this.startSuper(); ev = 'super'; }
      }
    }
    this.held = { ...inp };
    if (this.attacking > 0) this.attacking -= dt;
    // animation
    const id = this.ak, cur = p.anims.currentAnim && p.anims.currentAnim.key; let want;
    if (this.superT > 0) want = id + '_super'; else if (this.low) want = id + '_slide'; else if (this.hurtT > 0) want = id + '_hurt'; else if (this.attacking > 0) want = id + '_attack';
    else if (!onG) want = p.body.velocity.y < 0 ? id + '_up' : id + '_down'; else want = Math.abs(p.body.velocity.x) > 10 ? id + '_run' : id + '_idle';
    if (cur !== want) p.play(want);
    return ev;
  }
  startSuper() {
    const p = this.s; this.superT = 650; this.attacking = 0; if (this.low) this.setLow(false);
    p.play(this.ak + '_super', true); p.setVelocityX(0);
    if (this.hero === 'sava' && !this.onGround()) p.setVelocityY(900);
    if (this.hero === 'sasha') this.dashT = 220;
  }
  hurt(dir: number, kd: boolean) {
    const p = this.s; this.hurtT = kd ? 650 : 280; this.kd = !!kd; this.attacking = 0; this.dashT = 0; this.superT = 0;
    if (this.low) this.setLow(false);
    p.setVelocity(dir * (kd ? 320 : 230), kd ? -300 : -220); p.play(this.ak + '_hurt', true);
    p.setTintFill(0xffffff); this.sc.time.delayedCall(90, () => p.active && p.clearTint());
  }
  code() { const k = this.s.anims.currentAnim ? this.s.anims.currentAnim.key : ''; const c = ANIM_CODES.indexOf(k.slice(k.lastIndexOf('_') + 1)); return c < 0 ? 0 : c; }
  state(): StateOut { const p = this.s; return { t: 's', x: Math.round(p.x), y: Math.round(p.y), vx: Math.round(p.body.velocity.x), a: this.code(), f: this.facing, l: this.low ? 1 : 0, n: this.swings % 100 }; }
}
// body rectangles: standing / low (slide) and the attack and slide hit boxes (Game.hitScan / slideHit, tuned for PvP:
// the sword sweeps above the waist, so a slide passes under it)
const bodyRect = (x: number, y: number, low: boolean | number) => new Phaser.Geom.Rectangle(x - 17, y - (low ? 59 : 109), 34, low ? 59 : 109);
const atkRect = (x: number, y: number, f: number) => new Phaser.Geom.Rectangle(f > 0 ? x - 10 : x - 100, y - 130, 110, 68);
const slideRect = (x: number, y: number, f: number) => new Phaser.Geom.Rectangle(f > 0 ? x - 20 : x - 95, y - 75, 115, 75);

// the other player's hero online: no physics, positions interpolated 100 ms behind
class RemoteFighter {
  declare sc: Phaser.Scene; declare hero: string; declare ak: string; declare buf: (Omit<OppStateMsg, 't' | 'vx'> & { t: number })[]; declare facing: number; declare low: boolean; declare lastN: number; declare lastA: number;
  declare s: Phaser.GameObjects.Sprite; declare slowT: number; declare web: Phaser.GameObjects.Image;
  constructor(sc: Phaser.Scene, x: number, hero: string, pre: string, facing: number) {
    this.sc = sc; this.hero = hero; this.ak = hero; this.buf = []; this.facing = facing; this.low = false; this.lastN = -1; this.lastA = -1;
    const p = this.s = sc.add.sprite(x, AR.G - 4, hero + '_idle').setOrigin(0.5, 335 / 350).setScale(CS).setDepth(9).setFlipX(facing < 0);
    p.play(hero + '_idle');
    if (pre && pre !== hero) ensureSkin(sc, pre, () => { if (p.active) { this.ak = pre; p.setTexture(pre + '_idle'); this.lastA = -1; } });
    this.slowT = 0;
  }
  get x() { return this.s.x; } get y() { return this.s.y; }
  reset(x: number, facing: number) { this.buf = []; this.s.setPosition(x, AR.G - 4); this.facing = facing; this.s.setFlipX(facing < 0); this.low = false; }
  push(m: OppStateMsg, now: number) { this.buf.push({ t: now, x: m.x, y: m.y, a: m.a, f: m.f, l: m.l, n: m.n }); if (this.buf.length > 30) this.buf.shift(); }
  update(now: number, dt: number) {
    this.slowT = Math.max(0, this.slowT - dt);
    const b = this.buf; if (!b.length) return;
    const rt = now - 100; let i = b.length - 1; while (i > 0 && b[i - 1].t > rt) i--;
    const A = b[Math.max(0, i - 1)], B = b[i]; let x = B.x, y = B.y;
    if (A !== B && B.t > A.t && rt < B.t) { const k = Phaser.Math.Clamp((rt - A.t) / (B.t - A.t), 0, 1); x = A.x + (B.x - A.x) * k; y = A.y + (B.y - A.y) * k; }
    else if (rt > B.t && b.length > 1) { const P = b[b.length - 2], dtp = Math.max(1, B.t - P.t), ex = Math.min(150, rt - B.t); x = B.x + (B.x - P.x) / dtp * ex * 0.5; }   // short extrapolation
    const p = this.s; p.setPosition(x, y); this.facing = B.f; p.setFlipX(B.f < 0); this.low = !!B.l;
    const name = ANIM_CODES[B.a] || 'idle', key = this.ak + '_' + name;
    if (B.a !== this.lastA || (name === 'attack' && B.n !== this.lastN)) { p.play(key, true); this.lastA = B.a; this.lastN = B.n; }
  }
}

// ---------------- the match ----------------
// data: { mode: 'bot'|'net', lvl, slot, mir, me: {name, hero, pre, id}, opp: {name, hero, pre, id, bot}, room, quick }
// Everything on screen is in the LOCAL frame: the local player always starts on the left. Online, slot 1 sees the
// arena mirrored (x -> M - x); toC/fromC convert to/from the server's canonical frame.
interface ArenaTouchBtn extends Phaser.GameObjects.Container { r: number; bg: Phaser.GameObjects.Arc }
class ArenaMatch extends Phaser.Scene {
  declare d: MatchData; declare mode: string; declare lvl: number; declare slot: number; declare op: number; declare mir: boolean;
  declare phase: string; declare hp: number[]; declare sup: number[]; declare wins: number[]; declare round: number; declare left: number; declare gold: boolean;
  declare fx: any[]; declare ov: any[] | null; declare ref: ArenaRef | null; declare ended: boolean; declare sendT: number; declare trail: number[]; declare invUntil: number[]; declare bannerN: number;
  declare botAI: { t: number; plan: string; atkCd: number; planT: number; supT: number }; declare waitOv: any[] | null; declare pingMs: number; declare startedAt: number;
  declare geo: ArenaGeo; declare LV: any; declare bg: any[]; declare me: Fighter; declare opp: any; declare F: any[]; declare keys: any; declare send: (s: number, m: ArenaClientMsg) => void;
  declare solids: Phaser.Physics.Arcade.StaticGroup; declare walls: Phaser.Physics.Arcade.StaticGroup; declare dispSolid: (dc: number, r: number) => boolean; declare spawnL: number; declare spawnR: number;
  declare ui: Phaser.GameObjects.Container; declare hudG: Phaser.GameObjects.Graphics; declare hudSide: any[]; declare timerG: Phaser.GameObjects.Graphics; declare timerT: Phaser.GameObjects.Text; declare roundT: Phaser.GameObjects.Text;
  declare pingG: Phaser.GameObjects.Graphics; declare pingT: Phaser.GameObjects.Text; declare pingPos: number[]; declare btn: { [id: string]: ArenaTouchBtn }; declare superRing: Phaser.GameObjects.Graphics;
  declare menuB: Phaser.GameObjects.Container; declare menuZ: Phaser.GameObjects.Zone; declare top: number; declare bw: number;
  declare netMsg: (m: ArenaNetMsg) => void; declare showWait: (s: string, secs: number) => void; declare hideWait: () => void;
  constructor() { super('arenaMatch'); }
  preload() { const LV = LVL[this.lvl]; if (LV && LV.preload) LV.preload(this); }
  init(d: MatchData) {
    this.d = d; this.mode = d.mode || 'bot'; this.lvl = d.lvl || 1; this.slot = d.slot || 0; this.op = 1 - this.slot; this.mir = !!d.mir;
    this.phase = 'go'; this.hp = [AR.HP, AR.HP]; this.sup = [0, 0]; this.wins = [0, 0]; this.round = 0; this.left = AR.ROUND_MS; this.gold = false;
    this.fx = []; this.ov = null; this.ref = null; this.ended = false; this.sendT = 0; this.trail = [1, 1]; this.invUntil = [0, 0]; this.bannerN = 0;
    this.botAI = { t: 0, plan: 'approach', atkCd: 600, planT: 0, supT: 1500 + Math.random() * 2500 }; this.waitOv = null; this.pingMs = 0; this.startedAt = Date.now();
  }
  toC<T extends Mirrored>(m: T): T { if (!this.mir) return m; const o: Mirrored = { ...m }; if (o.x != null) o.x = this.geo.M - o.x; if (o.vx != null) o.vx = -o.vx; if (o.f != null) o.f = -o.f; return o as T; }
  fromC<T extends Mirrored>(m: T): T {
    if (!this.mir) return m; const o: Mirrored = { ...m }, M = this.geo.M;
    if (o.x != null) o.x = M - o.x; if (o.tx != null) o.tx = M - o.tx; if (o.vx != null) o.vx = -o.vx; if (o.f != null) o.f = -o.f; if (o.dir != null) o.dir = -o.dir;
    return o as T;
  }
  create() {
    const w = this.scale.width, geo = this.geo = arenaGeo(this.lvl), LV = this.LV = LVL[this.lvl];
    this.physics.world.gravity.y = GRAV;
    this.physics.world.setBounds(geo.X0 - 30 * TILE, 0, geo.X1 - geo.X0 + 60 * TILE, WORLD_H + 400);
    this.bg = bgLayers(this, this.lvl);
    this.buildArena();
    const me = this.d.me, op = this.d.opp;
    this.me = new Fighter(this, this.spawnL, me.hero, me.pre, 1);
    this.physics.add.collider(this.me.s, this.solids); this.physics.add.collider(this.me.s, this.walls);
    if (this.mode === 'bot') {
      this.opp = new Fighter(this, this.spawnR, op.hero, op.pre, -1); this.opp.s.setDepth(9);
      this.physics.add.collider(this.opp.s, this.solids); this.physics.add.collider(this.opp.s, this.walls);
    } else this.opp = new RemoteFighter(this, this.spawnR, op.hero, op.pre, -1);
    this.F = []; this.F[this.slot] = this.me; this.F[this.op] = this.opp;
    const cam = this.cameras.main, bw = Math.max(w, geo.X1 - geo.X0 + 2 * TILE); cam.setBounds(geo.M / 2 - bw / 2, 0, bw, WORLD_H); cam.setScroll(this.keepMe(geo.M / 2 - w / 2), WORLD_H - H);
    this.buildHUD();
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,SPACE,A,D,W,S,J,K,X,C,Z,L') : null;
    this.scale.on('resize', this.layoutUI, this); this.events.once('shutdown', () => { this.scale.off('resize', this.layoutUI, this); this.cleanup(); });
    this.cameras.main.fadeIn(250);
    SFX.playMusic(this, (LVL[this.lvl] && LVL[this.lvl].music) || 'music_menu');
    if (this.mode === 'bot') {
      this.ref = new ArenaRef(this.lvl, this.slot === 0 ? [me.hero, op.hero] : [op.hero, me.hero], m => this.onMsg(m));
      this.send = (s, m) => this.ref!.input(s, m);
      this.ref.start();
      this.game.events.on('hidden', this.autoPause, this);
    } else {
      this.send = (s, m) => { if (s === this.slot) NET.send(this.toC(m)); };
      NET.handler = m => this.onMsg(this.fromC(m as ArenaNetMsg));
      NET.flushPending();
    }
    (STATS as any).arenaStart(this);
  }
  cleanup() { this.game.events.off('hidden', this.autoPause, this); if (this.mode === 'net' && NET.handler) NET.handler = null; }
  buildArena() {
    const geo = this.geo, L = geo.L, LV = this.LV, M = geo.c0 + geo.c1 - 1;
    this.solids = this.physics.add.staticGroup();
    for (let dc = geo.c0 - 15; dc <= geo.c1 + 15; dc++) {
      const sc = Phaser.Math.Clamp(this.mir ? M - dc : dc, 0, L.W - 1), px = dc * TILE;
      for (let y = 0; y < ROWS; y++) {
        const c = L.grid[y][sc], py = y * TILE;
        if (c === '#') { const top = y === 0 || L.grid[y - 1][sc] !== '#'; this.solids.create(px + TILE / 2, py + TILE / 2, LV.tiles['#'][top ? 0 : 1]).setDisplaySize(TILE, TILE).refreshBody(); }
        else if (LV.tiles[c] && c !== '#') this.solids.create(px + TILE / 2, py + TILE / 2, LV.tiles[c]).setDisplaySize(TILE, TILE).refreshBody();
        else if (c === 'L' || c === 'W') { const lv = c === 'L' ? (LV.lava || ['tile_lava']) : LV.water; this.add.image(px + TILE / 2, py + TILE / 2, lv[0], 0).setDisplaySize(TILE, TILE).setDepth(5); }
      }
    }
    for (const e of L.ents) if (e.type === 'mast') { const x = e.x * TILE + TILE / 2; this.add.image(this.mir ? geo.M - x : x, e.row * TILE, 'i2_mast').setOrigin(60 / 320, 990 / 1000).setScale(0.62).setDepth(1).setFlipX(this.mir); }
    this.dispSolid = (dc, r) => { const sc = Phaser.Math.Clamp(this.mir ? M - dc : dc, 0, L.W - 1), c = L.grid[r] && L.grid[r][sc]; return isSolid(c); };
    solidEdges(this, this.lvl, (dc, r) => dc >= geo.c0 - 15 && dc <= geo.c1 + 15 && this.dispSolid(dc, r) && L.grid[r][Phaser.Math.Clamp(this.mir ? M - dc : dc, 0, L.W - 1)], geo.c0 - 15, geo.c1 + 15);
    // spawn points: on the floor, away from low platforms (a hero standing under one would be stuck in it)
    const free = (x: number) => { for (let dc = Math.floor((x - 22) / TILE); dc <= Math.floor((x + 22) / TILE); dc++) for (let r = 5; r <= 8; r++) if (this.dispSolid(dc, r)) return false; return true; };
    const find = (x: number, dir: number) => { for (let i = 0; i < 40; i++) { const xx = x + dir * i * 12; if (free(xx)) return xx; const yy = x - dir * i * 12; if (free(yy)) return yy; } return x; };
    this.spawnL = find(geo.X0 + AR.SPAWN, 1); this.spawnR = find(geo.X1 - AR.SPAWN, -1);
    this.walls = this.physics.add.staticGroup();
    for (const wx of [geo.X0 - 10, geo.X1 + 10]) { const z = this.add.zone(wx, WORLD_H / 2, 20, WORLD_H * 2); this.physics.add.existing(z, true); this.walls.add(z); }
    for (const wx of [geo.X0 - TILE / 2, geo.X1 + TILE / 2]) for (let r = 0; r < 4; r++) this.add.image(wx, AR.G - TILE / 2 - r * TILE, 'tile_stone').setDisplaySize(TILE, TILE).setDepth(7);
  }
  // ---------- HUD (mockup 03) ----------
  buildHUD() {
    const ui = this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.hudG = this.add.graphics(); ui.add(this.hudG);
    const P = [this.d.me, this.d.opp];
    this.hudSide = P.map((pl, i) => {
      const o: any = { pl, left: i === 0 };
      o.nm = txt(this, 0, 0, pl.name, 19, '#ffffff', 5);
      o.supT = txt(this, 0, 0, tr('★ СУПЕР!'), 15, '#ffb02a', 5).setVisible(false);
      o.stars = [0, 1].map(() => arStar(this, 0, 0, false, 0.72)); ui.add([o.nm, o.supT, ...o.stars]);
      o.av = this.add.container(0, 0); ui.add(o.av); arAvatar(this, 0, 0, 27, pl, o.av);
      return o;
    });
    this.timerG = this.add.graphics(); ui.add(this.timerG);
    this.timerT = txt(this, 0, 0, '1:00', 30, '#ffffff', 6); this.roundT = txt(this, 0, 0, tr('РАУНД 1/3'), 12, '#ffd23f', 0); ui.add([this.timerT, this.roundT]);
    this.pingG = this.add.graphics(); this.pingT = txt(this, 0, 0, '', 11, '#c9ffd8', 3).setOrigin(0, 0.5); ui.add([this.pingG, this.pingT]);
    this.pingG.setVisible(this.mode === 'net'); this.pingT.setVisible(this.mode === 'net');
    // touch controls, same layout as the campaign
    this.input.addPointer(3); this.btn = {};
    const mk = (id: string, label: string, r: number, col = AR_INK) => { const c = this.add.container(0, 0) as ArenaTouchBtn, g = this.add.circle(0, 0, r, col, 0.38).setStrokeStyle(4, 0xffffff, 0.7); const t = txt(this, 0, 0, label, r * 0.62, '#ffffff', 5); c.add([g, t]); c.r = r; c.bg = g; ui.add(c); this.btn[id] = c; return c; };
    mk('left', '◀︎', 46); mk('right', '▶︎', 46); mk('jump', '▲', 50); mk('attack', '⚔︎', 50); mk('super', '★', 44, 0x3a2a50); mk('down', '▼︎', 40);
    stickSetup(this, ui, this.btn);
    this.superRing = this.add.graphics(); ui.add(this.superRing);
    this.menuB = this.add.container(0, 0); const mc = this.add.circle(0, 0, 22, AR_INK, 0.45).setStrokeStyle(3, 0xffffff, 0.6); this.menuB.add([mc, txt(this, 0, 1, '☰', 22, '#ffffff', 4)]); ui.add(this.menuB);
    this.menuZ = this.add.zone(0, 0, 110, 96).setScrollFactor(0).setDepth(101).setInteractive({ useHandCursor: true });
    this.menuZ.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); this.openMenu(); });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.openMenu());
    this.layoutUI();
  }
  layoutUI() {
    const w = this.scale.width, b = this.btn, top = topInset(); this.top = top;
    this.bg.forEach(s => s.setSize(w, H));
    b.left.setPosition(70, H - 70); b.right.setPosition(180, H - 70);
    b.attack.setPosition(w - 75, H - 75); b.jump.setPosition(w - 200, H - 172); b.super.setPosition(w - 92, H - 196); b.down.setPosition(w - 190, H - 60);
    this.menuB.setPosition(w / 2, H - 32); this.menuZ.setPosition(w / 2, H - 40);
    this.bw = Phaser.Math.Clamp(w / 2 - 165, 150, 270);
    this.hudSide.forEach(o => {
      const ax = o.left ? 42 : w - 42, ay = 14 + top + 30, bx = o.left ? ax + 40 : ax - 40 - this.bw, by = 14 + top + 32;
      Object.assign(o, { ax, ay, bx, by });
      o.av.setPosition(ax, ay);
      // only the player's name over the bar (no hero name): a long name gives way with «…»
      fitText(o.nm, this.bw, { full: o.pl.name, ellipsis: true, minSize: 15 });
      o.nm.setOrigin(o.left ? 0 : 1, 0.5).setPosition(o.left ? bx : bx + this.bw, by - 14);
      o.supT.setOrigin(o.left ? 0 : 1, 0.5).setPosition(o.left ? bx + 6 * 26 + 10 : bx + this.bw - 6 * 26 - 10, by + 37);
      o.stars.forEach((s: Phaser.GameObjects.Star, i: number) => s.setPosition(ax - 13 + i * 26, ay + 44));
    });
    const g = this.timerG, tw = 96, ty = 14 + top; g.clear();
    g.fillStyle(AR_INK, 1); g.fillRoundedRect(w / 2 - tw / 2 - 4, ty - 2, tw + 8, 66, 16);
    g.fillStyle(AR_PANEL, 1); g.fillRoundedRect(w / 2 - tw / 2, ty + 2, tw, 58, 13); g.lineStyle(4, AR_GOLD, 1); g.strokeRoundedRect(w / 2 - tw / 2, ty + 2, tw, 58, 13);
    this.timerT.setPosition(w / 2, ty + 26); this.roundT.setPosition(w / 2, ty + 50);
    const roomR = w - 82 - this.bw - (w / 2 + 58) > 66;
    this.pingPos = roomR ? [w / 2 + 70, ty + 14] : [w / 2 - 22, ty + 76];
    this.pingT.setPosition(this.pingPos[0] + 10, this.pingPos[1]); this.drawPing();
    this.hud();
  }
  drawPing() {
    const g = this.pingG, [x, y] = this.pingPos || [0, 0], ms = this.pingMs; g.clear();
    g.fillStyle(AR_INK, 1); g.fillCircle(x, y, 7); g.fillStyle(!ms ? 0x8a90a0 : ms < 120 ? 0x3fd27a : ms < 250 ? 0xffd23f : 0xff5a5a, 1); g.fillCircle(x, y, 5);
    this.pingT.setText(ms ? ms + tr(' мс') : '…');
  }
  hud() {
    const g = this.hudG, bw = this.bw; g.clear();
    this.hudSide.forEach((o, i) => {
      const s = i === 0 ? this.slot : this.op, hp = this.hp[s] / AR.HP, trail = Math.max(hp, this.trail[s]), left = o.left, bx = o.bx, by = o.by, sup = this.sup[s];
      g.fillStyle(AR_INK, 1); g.fillRoundedRect(bx - 5, by - 5, bw + 10, 30, 11);
      g.fillStyle(0x5a1e2a, 1); g.fillRoundedRect(bx, by, bw, 20, 8);
      if (trail > 0.01) { g.fillStyle(0xffffff, 0.75); g.fillRoundedRect(left ? bx : bx + bw * (1 - trail), by, Math.max(16, bw * trail), 20, 8); }
      if (hp > 0) {
        g.fillStyle(hp < 0.35 ? 0xff7a2a : 0x3fd27a, 1); g.fillRoundedRect(left ? bx : bx + bw * (1 - hp), by, Math.max(16, bw * hp), 20, 8);
        g.fillStyle(0xffffff, 0.3); g.fillRoundedRect(left ? bx + 4 : bx + bw * (1 - hp) + 4, by + 3, Math.max(8, bw * hp - 8), 5, 3);
      }
      for (let k = 0; k < SUPER_MAX; k++) {
        const px = left ? bx + 4 + k * 26 : bx + bw - 4 - k * 26 - 22, py = by + 31, on = k < sup, full = sup >= SUPER_MAX;
        g.fillStyle(AR_INK, 1); g.fillRoundedRect(px - 2, py - 2, 26, 14, 5); g.fillStyle(on ? (full ? 0xffb02a : AR_GOLD) : 0x3a3048, 1); g.fillRoundedRect(px, py, 22, 10, 4);
      }
      o.supT.setVisible(sup >= SUPER_MAX);
      o.stars.forEach((st: Phaser.GameObjects.Star, k: number) => st.setFillStyle(k < this.wins[s] ? AR_GOLD : 0x3a3048));
    });
    const sb = this.btn.super, r = this.superRing, k = this.sup[this.slot] / SUPER_MAX; r.clear();
    r.lineStyle(8, AR_GOLD, 1); r.beginPath(); r.arc(sb.x, sb.y, sb.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); r.strokePath();
    sb.bg.setFillStyle(k >= 1 ? 0xffb02a : 0x3a2a50, k >= 1 ? 0.85 : 0.38);
    this.roundT.setText(tr('РАУНД ') + Math.max(1, this.round) + '/3');
    this.showTimer();
  }
  showTimer() {
    if (this.gold) { this.timerT.setText('0:00').setColor('#ffd23f'); return; }
    const s = Math.ceil(Math.max(0, this.left) / 1000); this.timerT.setText(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')).setColor(s <= 10 && this.phase === 'fight' ? '#ff9a8a' : '#ffffff');
  }
  readTouch() {
    const st = { left: false, right: false, jump: false, attack: false, super: false, down: false };
    const sp = stickRead(this, st);
    for (const ptr of this.input.manager.pointers) {
      if (!ptr.isDown || ptr === sp) continue; let best: string | null = null, bd = 1e9;
      for (const id in this.btn) { if (!this.btn[id].visible) continue; const b = this.btn[id], d = Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y); if (d < b.r + 22 && d - b.r < bd) { bd = d - b.r; best = id; } }
      if (best) st[best as keyof typeof st] = true;
    }
    for (const id in this.btn) this.btn[id].setScale(st[id as keyof typeof st] ? 0.9 : 1);
    const K = this.keys, kd = (k: string) => K && K[k] && K[k].isDown;
    return { left: st.left || kd('LEFT') || kd('A'), right: st.right || kd('RIGHT') || kd('D'), jump: st.jump || kd('UP') || kd('W') || kd('SPACE'),
      attack: st.attack || kd('J') || kd('X') || kd('Z'), super: st.super || kd('K') || kd('C'), down: st.down || kd('DOWN') || kd('S') || kd('L') };
  }
  // ---------- loop ----------
  update(time: number, delta: number) {
    const dt = Math.min(delta, 100), now = this.time.now, locked = this.phase !== 'fight' || !!this.waitOv;
    const inp = this.readTouch();
    const ev = this.me.update(inp, dt, locked, this.sup[this.slot] >= SUPER_MAX);
    if (ev === 'super') this.castSuper(this.me, this.slot);
    if (this.mode === 'bot') {
      const bi = this.botThink(dt), ev2 = this.opp.update(bi, dt, locked, this.sup[this.op] >= SUPER_MAX);
      if (ev2 === 'super') this.castSuper(this.opp, this.op);
      if (!locked) this.checkHits(this.opp, this.me, this.op);
      this.ref!.input(this.slot, this.me.state()); this.ref!.input(this.op, this.opp.state());
      this.ref!.tick(dt);
    } else {
      this.opp.update(now, dt);
      this.sendT -= delta; if (this.sendT <= 0) { this.sendT = 50; this.send(this.slot, this.me.state()); }
    }
    if (!locked) this.checkHits(this.me, this.opp, this.slot);
    this.fx = this.fx.filter(f => f.upd(dt) !== false);
    if (this.phase === 'fight' && !this.gold && !this.waitOv) { this.left -= dt; this.showTimer(); }
    let ch = false; for (const s of [0, 1]) { const hp = this.hp[s] / AR.HP; if (this.trail[s] > hp && now > (this.invUntil[s] || 0) - 250) { this.trail[s] = Math.max(hp, this.trail[s] - dt / 1400); ch = true; } }
    if (ch) this.hud();
    // camera: between the two heroes
    const cam = this.cameras.main, mid = (this.me.x + this.opp.x) / 2, tx = this.keepMe(mid - this.scale.width / 2);
    cam.scrollX += (tx - cam.scrollX) * Math.min(1, dt / 120); cam.scrollY = WORLD_H - H;
    this.bg.forEach(b => b.tilePositionX = cam.scrollX * b.par);
    for (const F of [this.me, this.opp]) if (F.slowT > 0) { if (!F.web) F.web = this.add.image(0, 0, 'c3_web').setScale(1.4).setAlpha(0.8).setDepth(11); F.web.setVisible(true).setPosition(F.x, F.y - 55).setAngle(time / 20); } else if (F.web) F.web.setVisible(false);
  }
  // narrow screens (iPad 4:3) can't show the whole arena: the camera always keeps my own hero in view
  keepMe(x: number) { const w = this.scale.width, m = Math.min(170, w * 0.22), mx = this.me ? this.me.x : x + w / 2; return Phaser.Math.Clamp(x, mx - w + m, mx - m); }
  checkHits(A: Fighter, D: Fighter | RemoteFighter, aSlot: number) {
    const dSlot = 1 - aSlot; if (this.time.now < this.invUntil[dSlot] - 120) return;
    const db = bodyRect(D.x, D.y, D.low);
    if (A.attacking > 0 && !A.hitDone) {
      const ph = 1 - A.attacking / A.atkDur;
      if (ph > 0.25 && ph < 0.9 && Phaser.Geom.Intersects.RectangleToRectangle(atkRect(A.x, A.y, A.facing), db)) { A.hitDone = true; this.spark(D.x - A.facing * 10, D.y - 70); this.send(aSlot, { t: 'hit', k: 'atk' }); }
    }
    if (A.low && !A.slideDone && Phaser.Geom.Intersects.RectangleToRectangle(slideRect(A.x, A.y, A.facing), db)) { A.slideDone = true; this.spark(D.x, D.y - 40); this.send(aSlot, { t: 'hit', k: 'slide' }); }
  }
  castSuper(F: Fighter, slot: number) {
    this.sup[slot] = 0; this.hud();
    this.send(slot, { t: 'sup', x: Math.round(F.x), y: Math.round(F.y), f: F.facing });
  }
  spark(x: number, y: number) { const s = this.add.image(x, y, 'burst').setScale(0.3).setDepth(20); this.tweens.add({ targets: s, scale: 0.6, alpha: 0, duration: 220, onComplete: () => s.destroy() }); SFX.play('hit'); }
  pop(F: { x: number; y: number }, s: string, col = '#ffd23f') { const t = txt(this, F.x, F.y - 150, s, 20, col, 6).setDepth(21); this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, delay: 350, duration: 600, onComplete: () => t.destroy() }); }
  banner(s: string, size = 40, col = '#ffd23f', hold = 900) {
    const t = txt(this, this.scale.width / 2, H / 2 - 60, s, size, col, 12).setScrollFactor(0).setDepth(110).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.out', onComplete: () => this.tweens.add({ targets: t, alpha: 0, delay: hold, duration: 250, onComplete: () => t.destroy() }) });
  }
  // ---------- messages from the referee (local or server), already in the local frame ----------
  onMsg(m: ArenaNetMsg) {
    if (!this.me || !this.me.s.active) return;
    switch (m.t) {
      case 'round': {
        if (this.mode === 'net' && m.n === this.round && this.phase !== 'rend') { this.wins = m.wins; this.hp = m.hp; this.sup = m.sup; this.hud(); break; }   // resync after a reconnect
        this.round = m.n; this.wins = m.wins; this.hp = m.hp; this.sup = m.sup; this.trail = [1, 1]; this.left = AR.ROUND_MS; this.gold = false; this.phase = 'go';
        this.clearFx(); this.closeOverlay(); this.invUntil = [0, 0];
        this.me.reset(this.spawnL, 1); this.opp.reset(this.spawnR, -1);
        this.cameras.main.scrollX = this.keepMe(this.geo.M / 2 - this.scale.width / 2);
        this.menuB.setVisible(true); this.hud(); this.banner(tr('Раунд ') + m.n, 54, '#ffffff', 700); SFX.play('ready');
        break;
      }
      case 'go': this.phase = 'fight'; if (m.left) this.left = m.left; this.banner(tr('Бій!'), 64); SFX.play('check'); break;
      case 'tm': this.left = m.left; this.showTimer(); break;
      case 'gold': this.gold = true; this.showTimer(); this.banner(tr('Золотий удар!'), 46); SFX.play('ready'); break;
      case 'hp': this.onHp(m); break;
      case 'sup': this.sup = m.sup || this.sup; if (m.s != null) this.invUntil[m.s] = Math.max(this.invUntil[m.s], this.time.now + 1000); this.hud(); this.superFx(m); break;
      case 'hz': this.hazardFx(m); break;
      case 'slow': { const F = this.F[m.tgt]; if (F) { F.slowT = 2000; this.pop(F, tr('Павутиння!'), '#ffffff'); } break; }
      case 'rend': this.roundEnd(m); break;
      case 'end': this.matchEnd(m); break;
      default: if (this.netMsg) this.netMsg(m);
    }
  }
  onHp(m: HpMsg) {
    const prevSup = this.sup.slice(); this.hp = m.hp; this.sup = m.sup; this.invUntil[m.tgt] = this.time.now + AR.INV;
    const T = this.F[m.tgt], dir = m.dir || 1;
    if (m.k === 'hz') { SFX.play('hurt'); this.cameras.main.shake(120, 0.005); }
    else { if (m.src !== this.slot || m.k === 'sup') this.spark(T.x, T.y - 70); if (m.k === 'sup') this.cameras.main.shake(260, 0.012); }
    if (T instanceof Fighter) T.hurt(dir, m.k === 'slide' || m.k === 'sup');
    else { T.s.setTintFill(0xffffff); this.time.delayedCall(90, () => T.s.active && T.s.clearTint()); }
    for (const s of [0, 1]) if (this.sup[s] > prevSup[s]) this.pop(this.F[s], '+1 ★');
    if (m.tgt === this.slot) { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); } catch (e) {} }
    this.hud();
  }
  clearFx() { this.fx.forEach(f => f.kill && f.kill()); this.fx = []; }
  // ---------- hazards (mockup: «!» and a ring 1 s ahead, then the strike) ----------
  hazardFx(m: HzRollMsg | HzPointMsg) {
    const kind = arenaOf(this.lvl).hz, geo = this.geo, gy = AR.G, objs: Phaser.GameObjects.GameObject[] = [], kill = () => objs.forEach(o => o.active && o.destroy());
    const warn = (x: number, y: number) => {
      const mk = this.add.graphics().setDepth(6); mk.fillStyle(0xff5a1e, 0.3); mk.fillEllipse(x, gy + 2, 120, 22); mk.lineStyle(4, AR_GOLD, 0.95); mk.strokeEllipse(x, gy + 2, 120, 22);
      const ex = txt(this, x, y, '!', 30, '#ffd23f', 7).setDepth(19); objs.push(mk, ex);
      this.tweens.add({ targets: [mk, ex], alpha: 0.35, yoyo: true, repeat: -1, duration: 160 });
      return [mk, ex];
    };
    SFX.play('ready');
    if (m.k === 'roll') {
      const x0 = m.dir > 0 ? geo.X0 : geo.X1, wx = x0 + m.dir * 40;
      const ex = txt(this, wx, gy - 70, '!', 34, '#ffd23f', 8).setDepth(19), ar = txt(this, wx + m.dir * 34, gy - 70, m.dir > 0 ? '▶︎' : '◀︎', 24, '#ffd23f', 6).setDepth(19); objs.push(ex, ar);
      this.tweens.add({ targets: [ex, ar], alpha: 0.3, yoyo: true, repeat: -1, duration: 150 });
      const f: any = { ground: true, dir: m.dir, x: x0, t: -(m.d || 1000), kill, upd: (dt: number) => {
        f.t += dt; if (f.t < 0) return true;
        if (!f.o) { ex.destroy(); ar.destroy(); f.o = kind === 'wave' || kind === 'swave' ? this.add.sprite(x0, gy + 2, 'k5_wave').setOrigin(0.5, 145 / 150).setScale(0.75, 0.9).setDepth(9).play('k5wave').setFlipX(m.dir < 0) : kind === 'boulder' ? this.add.image(x0, gy - 34, 'n4_rock').setScale(1.1).setDepth(12).setTint(0x9a9080) : this.add.image(x0, gy - 30, 'i2_barrel').setScale(0.8).setDepth(12); if (kind === 'swave') f.o.setTint(0xb48cff); objs.push(f.o); }
        f.x = x0 + m.dir * f.t * 0.33; f.o.x = f.x; if (kind !== 'wave' && kind !== 'swave') f.o.angle += m.dir * dt * 0.5;
        if (f.x < geo.X0 - 30 || f.x > geo.X1 + 30) { kill(); return false; }
        return true;
      } };
      this.fx.push(f); return;
    }
    const x = m.x, [mk, ex] = warn(x, gy - 30), d = m.d || 1000;
    const f: any = { zone: true, x, r: 48, t: -d, kill, upd: (dt: number) => {
      f.t += dt;
      if (kind !== 'hands') {   // falling from the sky, lands exactly at the strike
        if (f.t > -320 && !f.o) {
          const top = this.cameras.main.scrollY - 60;
          if (m.web) f.o = this.add.image(x, top, 'c3_web').setScale(1.6).setDepth(19);
          else if (kind === 'fire' || kind === 'dfire' || kind === 'meteor') { f.o = this.add.sprite(x, top, 'n4_fireball').setScale(kind === 'meteor' ? 0.75 : 0.6).setDepth(19).play('fireb'); if (kind !== 'fire') f.o.setTint(kind === 'dfire' ? 0xb06aff : 0x9ff6ff); }
          else if (kind === 'bolt' || kind === 'laser') { f.o = this.add.sprite(x, top, 'bolt').setScale(0.9).setDepth(19).play('bolt'); if (kind === 'laser') f.o.setTint(0xff4a4a); }
          else if (kind === 'brick') f.o = this.add.image(x, top, 'n4_rock').setScale(0.8).setDepth(19).setTint(0xd0704a);
          else if (kind === 'icicle') { f.o = this.add.graphics().setDepth(19); f.o.fillStyle(AR_INK, 1); f.o.fillTriangle(-20, -60, 20, -60, 0, 24); f.o.fillStyle(0x9fe8ff, 1); f.o.fillTriangle(-14, -56, 14, -56, 0, 14); f.o.fillStyle(0xe8fbff, 1); f.o.fillTriangle(-8, -56, 0, -56, -1, 4); f.o.setPosition(x, top); }
          else { f.o = this.add.graphics().setDepth(19); f.o.fillStyle(AR_INK, 1); f.o.fillTriangle(-20, -60, 20, -60, 0, 24); f.o.fillStyle(0x8a8296, 1); f.o.fillTriangle(-14, -56, 14, -56, 0, 14); f.o.fillStyle(0xb8b0c4, 1); f.o.fillTriangle(-8, -56, 0, -56, -1, 4); f.o.setPosition(x, top); }
          objs.push(f.o); this.tweens.add({ targets: f.o, y: gy - 30, duration: 320, ease: 'Quad.in' });
        }
      } else if (f.t > -670 && !f.o) {   // a zombie climbs out (4 frames at 6 fps) to stand up right at the strike
        f.o = this.add.sprite(x, gy + 6, 'zriser_rise', 0).setOrigin(0.5, 0.97).setScale(CS * 0.8).setDepth(8).play('zriser_rise'); objs.push(f.o);
      }
      if (f.t >= 0 && !f.hit) {
        f.hit = true; mk.destroy(); ex.destroy(); SFX.play(m.web ? 'swing' : 'hit'); if (!m.web) this.cameras.main.shake(100, 0.005);
        for (let i = 0; i < 7; i++) { const c = this.add.rectangle(x + Phaser.Math.Between(-20, 20), gy - 20, Phaser.Math.Between(8, 14), Phaser.Math.Between(6, 12), HOT_HZ[kind] ? (i % 2 ? 0xff8a2a : 0xffd23f) : i % 2 ? 0x8a8296 : 0x5a4a3a).setDepth(13); this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-70, 70), y: c.y - Phaser.Math.Between(20, 70), angle: 200, alpha: 0, duration: 500, onComplete: () => c.destroy() }); }
        if (f.o && kind !== 'hands') this.tweens.add({ targets: f.o, alpha: 0, scale: (f.o.scale || 1) * 1.4, duration: 260 });
        if (f.o && kind === 'hands') this.time.delayedCall(300, () => f.o.active && f.o.playReverse('zriser_rise'));   // back under the ground, not a death
      }
      if (f.t > (kind === 'hands' ? 1050 : 900)) { kill(); return false; }
      return true;
    } };
    this.fx.push(f);
  }
  // ---------- supers (every one is announced and can be dodged) ----------
  superFx(m: SupMsg) {
    const F = this.F[m.s], h = m.h, gy = AR.G, objs: Phaser.GameObjects.GameObject[] = [], kill = () => objs.forEach(o => o.active && o.destroy());
    if (m.s !== this.slot && F instanceof Fighter && F.superT <= 0) F.startSuper();   // bot
    this.time.delayedCall(h === 'alisa' || h === 'sasha' || h === 'marik' || h === 'sonya' || h === 'ira' || h === 'kira' || h === 'matvii' ? 120 : 250, () => SFX.play(h));
    if (h === 'sava') {
      const f: any = { ground: true, t: -250, x: m.x, dir: 0, kill, upd: (dt: number) => {
        f.t += dt; if (f.t < 0) return true;
        if (!f.w) { this.cameras.main.shake(420, 0.012); f.w = [-1, 1].map((d: number) => { const s = this.add.sprite(m.x, gy + 4, 'shockwave').setOrigin(0.5, 230 / 240).setScale(0.75).setDepth(9).play('shockwave').setFlipX(d < 0); objs.push(s); return s; }); const b = this.add.image(m.x, gy - 10, 'burst').setScale(0.3).setDepth(20); objs.push(b); this.tweens.add({ targets: b, scale: 0.8, alpha: 0, duration: 380 }); }
        const d = f.t * 0.42; f.w[0].x = m.x - d; f.w[1].x = m.x + d; f.xs = [m.x - d, m.x + d];
        f.x = (this.me.x < m.x ? f.w[0] : f.w[1]).x; f.dir = this.me.x < m.x ? -1 : 1;
        if (this.mode === 'bot') { f.x = (this.opp.x < m.x ? f.w[0] : f.w[1]).x; f.dir = this.opp.x < m.x ? -1 : 1; }
        if (d > 520) { this.tweens.add({ targets: f.w, alpha: 0, duration: 150, onComplete: kill }); return false; }
        return true;
      } };
      this.fx.push(f);
    } else if (h === 'ilya') {
      const x = m.tx!, mk = this.add.graphics().setDepth(6); mk.fillStyle(0x7ab8ff, 0.3); mk.fillEllipse(x, gy + 2, 120, 22); mk.lineStyle(4, 0xe0ecff, 1); mk.strokeEllipse(x, gy + 2, 120, 22);
      const ex = txt(this, x, gy - 30, '!', 30, '#bfe0ff', 7).setDepth(19); objs.push(mk, ex);
      this.tweens.add({ targets: [mk, ex], alpha: 0.35, yoyo: true, repeat: -1, duration: 120 });
      const dark = this.add.rectangle(0, 0, this.scale.width, H, 0x0a0a2a, 0).setOrigin(0).setScrollFactor(0).setDepth(15); objs.push(dark);
      this.tweens.add({ targets: dark, fillAlpha: 0.4, duration: 200 });
      const f: any = { zone: true, x, r: 55, t: 0, kill, upd: (dt: number) => {
        f.t += dt;
        if (f.t >= 450 && !f.hit) {
          f.hit = true; mk.destroy(); ex.destroy(); const top = this.cameras.main.scrollY - 20, bolt = this.add.sprite(x, gy, 'bolt').setOrigin(0.5, 1).setDepth(21).play('bolt'); bolt.setScale(0.6, (gy - top) / 550); objs.push(bolt);
          const fl = this.add.rectangle(0, 0, this.scale.width, H, 0xe0ecff, 0.6).setOrigin(0).setScrollFactor(0).setDepth(30); objs.push(fl); this.tweens.add({ targets: fl, alpha: 0, duration: 260 });
          this.tweens.add({ targets: dark, fillAlpha: 0, duration: 300 });
        }
        if (f.t > 800) { kill(); return false; }
        return true;
      } };
      this.fx.push(f);
    } else if (h === 'alisa') {
      for (let k = 0; k < 3; k++) {
        const wv = this.add.sprite(m.x + m.f * 30, m.y - 100, 'waves').play('waves').setScale(0.15).setDepth(21).setBlendMode('ADD'); objs.push(wv);
        this.tweens.add({ targets: wv, x: m.x + m.f * 260, scale: 1.4, alpha: 0, delay: 120 + k * 120, duration: 600, onComplete: () => wv.destroy() });
      }
      this.fx.push({ zone: true, x: m.x + m.f * 170, r: 190, t: 0, kill, upd(dt: number) { this.t += dt; return this.t < 600; } });
    } else if (h === 'marik') {   // «Гол!»: a blazing ball kicked forward, bouncing low along the ground (jump over it)
      const ball = this.add.sprite(m.x + m.f * 40, gy - 24, 'football_fire').play('fball').setOrigin(400 / 520, 0.5).setScale(0.42 * m.f, 0.42).setDepth(21).setVisible(false); objs.push(ball);
      const f: any = { ground: true, t: -250, x: m.x, dir: m.f, kill, upd: (dt: number) => {
        f.t += dt; if (f.t < 0) return true;
        const d = f.t * 0.6; f.x = m.x + m.f * d;
        if (!ball.visible) { ball.setVisible(true); this.cameras.main.shake(120, 0.005); }
        ball.setPosition(f.x, gy - 22 - Math.abs(Math.sin(d / 70)) * 34);
        if (d > 600) { this.tweens.add({ targets: ball, alpha: 0, y: ball.y - 40, duration: 150, onComplete: kill }); return false; }
        return true;
      } };
      this.fx.push(f);
    } else if (h === 'sonya') {   // «Денс-батл»: a boombox and two neon rings rolling out both ways along the ground on the beat (jump over them)
      const bb = this.add.image(m.x - m.f * 60, gy + 2, 'boombox').setOrigin(0.5, 0.95).setScale(0).setDepth(19); objs.push(bb);
      this.tweens.add({ targets: bb, scale: 0.45, duration: 160, ease: 'Back.out' });
      const g = this.add.graphics().setDepth(20).setBlendMode('ADD'); objs.push(g);
      const cols = [0x1fe6d6, 0xb6ff3a];
      const f: any = { ground: true, t: -250, x: m.x, dir: 0, kill, upd: (dt: number) => {
        f.t += dt; g.clear(); if (f.t < 0) return true;
        const xs: number[] = []; let live = false;
        for (const k of [0, 1]) { const e = f.t - k * 300; if (e < 0) { live = true; continue; } const d = e * 0.5; if (d > 560) continue; live = true; xs.push(m.x - d, m.x + d);
          if (e < 40 && !f['b' + k]) { f['b' + k] = 1; this.cameras.main.shake(90, 0.005); this.tweens.add({ targets: bb, scaleX: 0.52, scaleY: 0.38, yoyo: true, duration: 80 }); }
          const a = 1 - d / 560; g.lineStyle(14 * a + 5, cols[k], 0.85 * a + 0.15); g.strokeEllipse(m.x, gy - 6, d * 2 + 30, 46); g.lineStyle(3, 0xffffff, 0.9 * a + 0.1); g.strokeEllipse(m.x, gy - 6, d * 2 + 30, 46);
          for (const sd of [-1, 1]) { g.fillStyle(cols[k], 0.9); g.fillRect(m.x + sd * d - 6, gy - 34, 12, 30); } }
        f.xs = xs.length ? xs : null; if (xs.length) { const me = this.mode === 'bot' ? this.opp : this.me; f.x = xs.reduce((a: number, x: number) => Math.abs(x - me.x) < Math.abs(a - me.x) ? x : a); }
        if (!live) { this.tweens.add({ targets: bb, alpha: 0, scale: 0.2, duration: 200, onComplete: kill }); return false; }
        return true;
      } };
      this.fx.push(f);
    } else if (h === 'kira') {   // «Сальто»: a pink ring marks the reach, she flips, then painted ribbons burst out all around her (keep away)
      ribbonTex(this);
      const mk = this.add.graphics().setDepth(6); mk.fillStyle(0xe0389a, 0.2); mk.fillEllipse(m.x, gy + 2, 600, 44); mk.lineStyle(4, 0xff8ad0, 1); mk.strokeEllipse(m.x, gy + 2, 600, 44); objs.push(mk);
      this.tweens.add({ targets: mk, alpha: 0.4, yoyo: true, repeat: -1, duration: 110 });
      const f: any = { zone: true, x: m.x, r: 300, t: 0, kill, upd: (dt: number) => {
        f.t += dt;
        if (f.t >= 500 && !f.hit) {
          f.hit = true; mk.destroy(); this.cameras.main.shake(140, 0.005);
          for (let i = 0; i < 44; i++) { const an = i / 44 * Math.PI * 2, d = Phaser.Math.Between(140, 320); objs.push(flyRibbon(this, m.x, m.y - 100, m.x + Math.cos(an) * d, m.y - 100 + Math.sin(an) * d * 0.6, i * 3, 520)); }
        }
        if (f.t > 1000) { kill(); return false; }
        return true;
      } };
      this.fx.push(f);
    } else if (h === 'matvii') {   // «Турбо-ривок»: a lightning copy of him on the scooter races forward along the ground, a neon trail behind (jump over it)
      const key = ((F && F.ak) || h) + '_super', ghost = this.add.sprite(m.x, gy - 4, key).setOrigin(0.5, 335 / 350).setScale(CS).setFlipX(m.f < 0).setDepth(21).setVisible(false); objs.push(ghost);
      if (this.anims.exists(key)) ghost.play(key);
      const trail = this.add.graphics().setDepth(20).setBlendMode('ADD'); objs.push(trail);
      const f: any = { ground: true, t: -120, x: m.x, dir: m.f, kill, upd: (dt: number) => {
        f.t += dt; if (f.t < 0) return true;
        const d = f.t * 1.2; f.x = m.x + m.f * d;
        if (!ghost.visible) { ghost.setVisible(true); this.cameras.main.shake(120, 0.005); }
        ghost.x = f.x; trail.clear();
        for (const [dy, w, col, al] of [[-62, 16, 0x3fe8ff, 0.8], [-44, 12, 0xff4fd8, 0.75], [-54, 4, 0xffffff, 1], [-28, 8, 0x3fe8ff, 0.7]]) { trail.lineStyle(w, col, al); trail.beginPath(); trail.moveTo(m.x, gy + dy); trail.lineTo(f.x, gy + dy); trail.strokePath(); }
        if (d > 640) { this.tweens.add({ targets: [ghost, trail], alpha: 0, duration: 200, onComplete: kill }); return false; }
        return true;
      } };
      this.fx.push(f);
    } else if (h === 'ira') {   // «Тисяча сердець»: the coat flies open, a pink ring marks the burst, then hearts burst out all around her (keep away)
      const mk = this.add.graphics().setDepth(6); mk.fillStyle(0xff7fae, 0.22); mk.fillEllipse(m.x, gy + 2, 480, 40); mk.lineStyle(4, 0xffd0e0, 1); mk.strokeEllipse(m.x, gy + 2, 480, 40); objs.push(mk);
      this.tweens.add({ targets: mk, alpha: 0.4, yoyo: true, repeat: -1, duration: 110 });
      const f: any = { zone: true, x: m.x, r: 240, t: 0, kill, upd: (dt: number) => {
        f.t += dt;
        if (f.t >= 350 && !f.hit) {
          f.hit = true; mk.destroy(); this.cameras.main.shake(140, 0.005);
          for (let i = 0; i < 40; i++) { const an = Math.PI * (1.05 + 0.9 * i / 39), d = Phaser.Math.Between(120, 300), hh = this.add.image(m.x, m.y - 100, 'love_heart', i % 3).setScale(0.25).setDepth(21); objs.push(hh);
            this.tweens.add({ targets: hh, x: m.x + Math.cos(an) * d, y: m.y - 100 + Math.sin(an) * d * 0.7 + 40, scale: Phaser.Math.FloatBetween(0.5, 1), alpha: 0, duration: 650, ease: 'Cubic.out' }); }
        }
        if (f.t > 1000) { kill(); return false; }
        return true;
      } };
      this.fx.push(f);
    } else {   // sasha: dash-slash, a shining crescent along the dash
      const wave = this.add.graphics().setDepth(21).setBlendMode('ADD'); objs.push(wave);
      const arc = (r: number, w: number, col: number, a: number) => { wave.lineStyle(w, col, a); wave.beginPath(); wave.arc(0, 0, r, -1.15, 1.15, false); wave.strokePath(); };
      arc(118, 46, 0xffc23a, 0.25); arc(118, 26, 0xffb020, 0.6); arc(116, 14, 0xffe27a, 1); arc(114, 5, 0xffffff, 1);
      wave.setPosition(m.x + m.f * 30, m.y - 70).setScale(0.4 * m.f, 0.4);
      this.tweens.add({ targets: wave, x: m.x + m.f * 330, scaleX: 0.9 * m.f, scaleY: 0.9, duration: 260, ease: 'Sine.out', onComplete: () => this.tweens.add({ targets: wave, alpha: 0, duration: 200, onComplete: () => wave.destroy() }) });
      this.cameras.main.shake(160, 0.006);
    }
  }
  // ---------- round end (mockup 04) ----------
  closeOverlay() { if (this.ov) { this.ov.forEach(o => o.destroy()); this.ov = null; } }
  roundEnd(m: RendMsg) {
    this.phase = 'rend'; this.wins = m.wins; this.hud(); this.closeOverlay(); this.menuB.setVisible(false);
    const w = this.scale.width, ov = this.ov = [] as any[], meWon = m.w === this.slot, winName = meWon ? (this.d.me.name) : this.d.opp.name;
    const W = this.F[m.w], Lf = this.F[1 - m.w];
    if (W instanceof Fighter && W.hurtT <= 0) { W.s.play(W.ak + '_super'); }
    if (Lf) for (let i = 0; i < 4; i++) { const st = arStar(this, Lf.x, Lf.y - 128, true, 0.6).setDepth(21); ov.push(st); const a0 = i / 4 * Math.PI * 2; this.tweens.addCounter({ from: 0, to: 1, duration: 900, repeat: -1, onUpdate: tw => { const a = a0 + tw.getValue() * Math.PI * 2; st.setPosition(Lf.x + Math.cos(a) * 40, Lf.y - 128 + Math.sin(a) * 8); } }); }
    SFX.play(meWon ? 'win' : 'kill');
    const add = (o: any) => { o.setScrollFactor(0).setDepth(120); ov.push(o); return o; };
    add(this.add.rectangle(0, 90, w, H - 90, AR_INK, 0.35).setOrigin(0));
    add(this.add.image(w / 2, 128, 'burst').setScale(1.05).setAlpha(0.9));
    const title = add(fitText(txt(this, w / 2, 126, m.why === 'time' ? tr('ЧАС ВИЙШОВ!') : m.why === 'gold' ? tr('ЗОЛОТИЙ УДАР!') : (m.why as string) === 'left' ? tr('СУПЕРНИК ВИЙШОВ') : tr('НОКАУТ!'), m.why === 'ko' ? 76 : 56, '#ffd23f', 16), w - 60).setAngle(-4));
    const ts = title.scaleX; title.setScale(ts * 0.3); this.tweens.add({ targets: title, scale: ts, duration: 300, ease: 'Back.out' });
    const g = add(this.add.graphics()), pw = Math.min(460, w - 40), py = 176; g.fillStyle(AR_INK, 0.85); g.fillRoundedRect(w / 2 - pw / 2, py, pw, 82, 18); g.lineStyle(4, AR_GOLD, 1); g.strokeRoundedRect(w / 2 - pw / 2, py, pw, 82, 18);
    const rt = add(txt(this, w / 2, py + 22, '', 22, '#ffffff', 6));
    if (meWon) fitText(rt, pw - 28, { full: tr('Ти перемагаєш у раунді ') + m.n });
    else fitText(rt, pw - 28, { full: winName, ellipsis: true, minSize: 18, fmt: (s: string) => s + tr(' перемагає в раунді ') + m.n });
    const a = m.wins[this.slot], b = m.wins[this.op];
    add(arStar(this, w / 2 - 92, py + 56, a >= 1, 1)); add(arStar(this, w / 2 - 56, py + 56, a >= 2, 1));
    add(txt(this, w / 2, py + 57, a + ' : ' + b, 28, '#ffd23f', 6));
    add(arStar(this, w / 2 + 56, py + 56, b >= 1, 1)); add(arStar(this, w / 2 + 92, py + 56, b >= 2, 1));
    const cd = add(txt(this, w / 2, H - 48, '', 24, '#ffffff', 7));
    if (m.over) cd.setText(tr('Кінець бою!'));
    else { let n = 3; const tick = () => { if (!cd.active) return; cd.setText(tr('Раунд ') + (m.n + 1) + tr(' через ') + n + '…'); if (--n > 0) this.time.delayedCall(1000, tick); }; tick(); }
  }
  matchEnd(m: ArenaEndMsg) {
    if (this.ended) return; this.ended = true; this.phase = 'end';
    const win = m.w === this.slot;
    let reward = m.reward || null;
    if (this.mode === 'bot') reward = botReward(win);
    if (win) PROG.arenaWins = (PROG.arenaWins || 0) + 1;
    if (reward && reward.dia > 0) PROG.wallet += reward.dia;
    saveProg();
    (STATS as any).arenaEnd(this, win ? 'win' : 'loss', m.wins);
    this.time.delayedCall(m.why === 'left' ? 1600 : 600, () => {
      this.cameras.main.fadeOut(250);
      this.time.delayedCall(260, () => this.scene.start('arenaResult', { ...this.d, win, wins: m.wins, reward, left: m.why === 'left' }));
    });
  }
  // ---------- pause / leave ----------
  autoPause() { if (this.scene.isActive() && this.mode === 'bot' && !this.ended) this.openMenu(); }
  openMenu() {
    if (this.ended || this.scene.isPaused() || this.scene.isActive('arenaPause')) return; SFX.play('click');
    if (this.mode === 'bot') this.scene.pause();
    this.scene.launch('arenaPause', { net: this.mode === 'net' });
  }
  quit() {
    if (this.mode === 'net') { NET.send({ t: 'leave' }); NET.close(); }
    else (STATS as any).arenaEnd(this, 'quit', this.wins);
    SFX.stopMusic(); this.scene.stop('arenaPause'); this.scene.start('arenaMenu');
  }
  // ---------- the bot: simple, readable, beatable ----------
  botThink(dt: number) {
    const b = this.opp, me = this.me, B = this.botAI, inp = { left: false, right: false, jump: false, attack: false, down: false, super: false, face: 0 };
    if (this.phase !== 'fight') return inp;
    B.t -= dt; B.atkCd -= dt; B.planT -= dt; B.supT -= dt;
    const dx = me.x - b.x, adx = Math.abs(dx), dir = Math.sign(dx) || 1, onG = b.onGround(), go = (d: number) => { if (d > 0) inp.right = true; else inp.left = true; };
    // dodge: jump over rolling hazards and ground waves, step out of marked zones
    for (const f of this.fx) {
      if (f.ground && f.t >= -150 && onG) { const fx = f.xs ? f.xs.reduce((a: number, x: number) => Math.abs(x - b.x) < Math.abs(a - b.x) ? x : a) : f.x; const toward = f.xs ? true : Math.sign(b.x - fx) === f.dir; if (toward && Math.abs(fx - b.x) < 120 && Math.abs(fx - b.x) > 40 && Math.random() < 0.8) inp.jump = true; }
      if (f.zone && Math.abs(f.x - b.x) < f.r + 25 && f.t < 450) { go(b.x < f.x ? -1 : 1); return inp; }
    }
    if (B.planT <= 0) {
      B.planT = 220 + Math.random() * 300;
      B.plan = adx > 110 ? (adx < 230 && Math.random() < 0.15 ? 'slide' : 'approach') : (Math.random() < 0.52 ? 'attack' : Math.random() < 0.65 ? 'retreat' : 'jump');   // beatable on purpose: kids play this
    }
    if (this.sup[this.op] >= SUPER_MAX && B.supT <= 0 && adx < 300) { inp.super = true; inp.face = dir; B.supT = 2500; return inp; }
    switch (B.plan) {
      case 'approach': go(dir); break;
      case 'slide': go(dir); if (adx < 210 && b.facing === dir) { inp.down = true; B.plan = 'approach'; B.planT = 500; } break;
      case 'retreat': go(-dir); break;
      case 'jump': inp.jump = true; go(dir); if (adx < 120 && B.atkCd <= 0) { inp.attack = true; B.atkCd = 600; } break;
      default: inp.face = dir; if (adx > 100) go(dir); else if (B.atkCd <= 0 && b.facing === dir) { inp.attack = true; B.atkCd = 600 + Math.random() * 600; }
    }
    if ((inp.right && b.s.body.blocked.right) || (inp.left && b.s.body.blocked.left)) inp.jump = !b.held.jump;   // a platform in the way: hop onto it
    if (b.held.attack && inp.attack) inp.attack = false;
    return inp;
  }
}

// pause (bot match) or «leave?» (online, the match keeps running)
class ArenaPause extends Phaser.Scene {
  declare net: boolean; declare host: string; declare confirm: boolean;
  constructor() { super('arenaPause'); }
  init(d: any) { this.net = !!(d && d.net); this.host = (d && d.host) || 'arenaMatch'; }
  create() {
    const w = this.scale.width, m = () => this.scene.get(this.host) as Phaser.Scene & { quit(): void };
    this.add.rectangle(0, 0, w, H, AR_INK, 0.6).setOrigin(0).setInteractive();
    const head = [txt(this, w / 2, 140, this.net ? tr('Вийти з бою?') : tr('ПАУЗА'), this.net ? 46 : 60, '#ffd23f', 12)];
    if (this.net) head.push(txt(this, w / 2, 196, tr('Перемога дістанеться суперникові'), 20, '#ffffff', 6));
    head.forEach(t => fitText(t, w - 40));
    const resume = () => { this.scene.stop(); if (!this.net) this.scene.resume(this.host); };
    const main = [...head, arBtn(this, w / 2, 270, this.net ? tr('Грати далі') : tr('Продовжити'), resume, { w: 300 }),
      arBtn(this, w / 2, 350, tr('Вийти'), () => this.net ? m().quit() : show(true), { w: 300, fill: 0xc9c0dc })];   // online this screen already is the «leave?» question: one confirmation only
    // «are you sure?» before leaving the fight
    const cg = arPanel(this, w / 2 - 230, 200, 460, 200), ct = txt(this, w / 2, 250, tr('Вийти з бою?'), 34, '#ffd23f', 9);
    const conf = [cg, ct, arBtn(this, w / 2 - 105, 340, tr('Так'), () => m().quit(), { w: 180, fill: 0xc9c0dc }), arBtn(this, w / 2 + 105, 340, tr('Ні'), () => show(false), { w: 180 })];
    const vis = (o: any, on: boolean) => { o.setVisible(on); if (o.z) o.z.input.enabled = on; };
    const show = (on: boolean) => { main.forEach(o => vis(o, !on)); conf.forEach(o => vis(o, on)); this.confirm = on; };
    show(false);
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.confirm ? show(false) : resume());
  }
}

// ---------------- result (mockup 05) ----------------
class ArenaResult extends Phaser.Scene {
  declare d: MatchResultData & { wins: number[] }; declare oppRematch: boolean; declare meRematch: boolean; declare bg: any[]; declare winner: Phaser.GameObjects.Sprite; declare loser: Phaser.GameObjects.Sprite;
  declare bubbleSpr: Phaser.GameObjects.Sprite; declare bubbleUp: number; declare rem: any; declare badgeY: number; declare bx: number;
  constructor() { super('arenaResult'); }
  init(d: MatchResultData & { wins: number[] }) { this.d = d; this.oppRematch = false; this.meRematch = false; }
  create() {
    const w = this.scale.width, d = this.d, win = d.win, lvl = d.lvl, top = Math.max(0, topInset() - 20);
    makeTrophy(this);
    this.bg = bgLayers(this, lvl); arGround(this, lvl, 2);
    this.add.rectangle(0, 0, w, H, AR_INK, 0.25).setOrigin(0);
    SFX.stopMusic(); SFX.play(win ? 'win' : 'kill');
    if (win) {
      const cols = [0xff3d5a, 0xffd23f, 0x3fd27a, 0x4aa8f0, 0xb06aff, 0xff7fd0, 0x7af6ff];
      for (let i = 0; i < 70; i++) { const c = this.add.rectangle(Phaser.Math.Between(0, w), Phaser.Math.Between(-300, 0), 8, 12, cols[i % cols.length]).setAngle(Phaser.Math.Between(0, 90)).setAlpha(0.9); this.tweens.add({ targets: c, y: H + 20, angle: c.angle + Phaser.Math.Between(180, 720), duration: Phaser.Math.Between(2600, 5200), delay: Phaser.Math.Between(0, 2500), repeat: -1 }); }
    }
    const me = d.me, op = d.opp, a = d.wins[d.slot || 0], b = d.wins[1 - (d.slot || 0)];
    const t1 = fitText(txt(this, w / 2, 52 + top, win ? tr('ПЕРЕМОГА!') : tr('ДОБРИЙ БІЙ!'), 66, win ? '#ffd23f' : '#ffffff', 14), w - 80), t1s = t1.scaleX;
    t1.setScale(0); this.tweens.add({ targets: t1, scale: t1s, duration: 500, ease: 'Back.out' });
    // score line: «name  a : b  name», the score stays in the middle at full size, long names give way with «…»
    { const sy = 106 + top, sc = txt(this, w / 2, sy, `${a} : ${b}`, 30, '#ffd23f', 7), half = sc.width / 2 + 16, nw = Math.min(380, w / 2 - half - 24);
      fitText(txt(this, w / 2 - half, sy, '', 26, '#ffffff', 7).setOrigin(1, 0.5), nw, { full: me.name, ellipsis: true, minSize: 20 });
      fitText(txt(this, w / 2 + half, sy, '', 26, '#ffffff', 7).setOrigin(0, 0.5), nw, { full: op.name, ellipsis: true, minSize: 20 }); }
    if (d.left) txt(this, w / 2, 136 + top, tr('Суперник вийшов з бою'), 18, '#ffe9a0', 5);
    // winner on the podium with the crown on the head, the other hero next to it
    const W = win ? me : op, Lp = win ? op : me, gy = H - TILE * 2, narrow = w < 880, cxm = (298 + w - 270) / 2, wx = narrow ? cxm + 20 : Math.min(w / 2 - 50, cxm), lx = narrow ? wx - 150 : wx + 170;
    const pod = this.add.graphics(); pod.fillStyle(AR_INK, 1); pod.fillRoundedRect(wx - 92, gy - 40, 184, 48, 10); pod.fillStyle(AR_GOLD, 1); pod.fillRoundedRect(wx - 87, gy - 36, 174, 40, 8);
    arAvatar(this, wx - 62, gy - 16, 15, W); fitText(txt(this, wx - 40, gy - 15, '', 22, '#1c1420', 0).setOrigin(0, 0.5), 120, { full: W.name, ellipsis: true, minSize: 15 });
    // a victory pose once, then idle with the crown on the head
    const ws = this.winner = heroSprite(this, wx, gy - 38, W.hero, W.pre || W.hero, CS * 1.15, '_super').setDepth(2);
    this.events.on('update', () => { if (ws.active && !ws.anims.isPlaying) ws.play(ws.heroPre + '_idle'); });
    winnerCrown(this, ws, { delay: 650 });
    this.loser = heroSprite(this, lx, gy, Lp.hero, Lp.pre || Lp.hero, CS * (narrow ? 0.75 : 0.85)).setFlipX(!narrow);
    const lnx = lx + (narrow ? -50 : 54);
    arAvatar(this, lnx, gy - 30, 16, Lp); fitText(txt(this, lnx, gy + 2, '', 14, '#ffffff', 4), 124, { full: Lp.name, ellipsis: true, minSize: 12 });
    this.bubbleSpr = win ? this.loser : ws; this.bubbleUp = win ? 38 : 72;   // over the other hero's head, or over the winner's crown
    // rewards: diamonds into the common wallet + a simple win counter
    const rx = 28, ry = 150 + top, rw = 270, rh = 176, rew = d.reward || { dia: 0 } as Reward;
    arPanel(this, rx, ry, rw, rh, AR_GOLD, AR_PANEL, 0.95, 20);
    txt(this, rx + rw / 2, ry + 26, tr('Нагороди'), 24, '#ffd23f', 6);
    this.add.image(rx + 40, ry + 72, 'diamond').setScale(0.4);
    fitText(txt(this, rx + 70, ry + 72, rew.dia > 0 ? `+${rew.dia} ${rew.dia === 1 ? tr('діамант') : rew.dia < 5 ? tr('діаманти') : tr('діамантів')}` : tr('Без діамантів'), 20, '#9ff6ff', 5).setOrigin(0, 0.5), rw - 80);
    if (rew.capped) fitText(txt(this, rx + 70, ry + 96, tr('Ліміт на сьогодні вичерпано'), 13, '#ffe9a0', 4).setOrigin(0, 0.5), rw - 80);
    this.add.image(rx + 40, ry + 134, 'trophy').setScale(0.42);
    txt(this, rx + 70, ry + 124, tr('Перемог на арені'), 15, '#c9c0dc', 4).setOrigin(0, 0.5);
    txt(this, rx + 70, ry + 146, String(PROG.arenaWins || 0), 22, '#ffffff', 5).setOrigin(0, 0.5);
    // buttons
    const bx = w - 150, net = d.mode === 'net';
    this.rem = arBtn(this, bx, 214 + top, tr('Реванш'), () => this.rematch(), { w: 240, h: 66, size: 30 });
    if (net && d.left) this.rem.setEnabled(false);
    arBtn(this, bx, 296 + top, tr('Вийти'), () => { if (net) { NET.send({ t: 'leave' }); NET.close(); } this.scene.start('arenaMenu'); }, { w: 240, h: 54, size: 24, fill: 0xc9c0dc });
    this.badgeY = 170 + top; this.bx = bx;
    if (net) { NET.handler = m => this.netMsg(m); NET.flushPending(); }
    try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred(win ? 'success' : 'warning'); } catch (e) {}
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart(this.d));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => { this.scale.off('resize', onResize); if (NET.handler && net) NET.handler = null; });
  }
  rematch() {
    const d = this.d;
    if (d.mode !== 'net') { this.scene.start('arenaMatch', { ...d, opp: { ...d.opp, hero: botHero(d.me.hero) } }); return; }
    if (this.meRematch) return; this.meRematch = true; NET.send({ t: 'rematch' });
    this.rem.setLabel(tr('Чекаємо…')); this.rem.setEnabled(false); this.rem.setAlpha(1);
  }
  netMsg(m: NetMsg) {
    if (m.t === 'rematch' && m.s !== this.d.slot && !this.oppRematch) {   // the other player wants a rematch: canned bubble, no free text
      this.oppRematch = true; const hd = heroHead(this, this.bubbleSpr), x = Phaser.Math.Clamp(hd.x, 90, this.scale.width - 80), y = Math.max(60, hd.y - this.bubbleUp);
      const bub = this.add.graphics(); bub.fillStyle(0xffffff, 1); bub.lineStyle(4, AR_INK, 1); bub.fillRoundedRect(x - 80, y - 20, 150, 40, 14); bub.strokeRoundedRect(x - 80, y - 20, 150, 40, 14); bub.fillTriangle(x - 10, y + 18, x + 10, y + 18, x - 2, y + 34);
      bub.setDepth(5); fitText(txt(this, x - 5, y, tr('Ще раз?'), 20, '#1c1420', 0), 136).setDepth(5);
      const bd = this.add.graphics(), bx = this.bx; bd.fillStyle(0x3fd27a, 1); bd.fillRoundedRect(bx + 4, this.badgeY - 12, 114, 24, 10); bd.lineStyle(3, AR_INK, 1); bd.strokeRoundedRect(bx + 4, this.badgeY - 12, 114, 24, 10);
      fitText(txt(this, bx + 61, this.badgeY, '', 13, '#1c1420', 0), 104, { full: this.d.opp.name, ellipsis: true, minSize: 11, fmt: (s: string) => s + ' ✓' });
      SFX.play('ready');
    } else if (m.t === 'gone') {
      this.rem.setLabel(tr('Реванш')); this.rem.setEnabled(false); arToast(this, tr('Суперник вийшов'), '#ffe9a0', 470);
    } else if (m.t === 'room' && m.state === 'countdown') {
      NET.handler = null; this.scene.start('arenaLobby', { room: m.id, lvl: this.d.lvl, hero: this.d.me.hero, connected: true, first: m });
    }
  }
  update(t: number) { this.bg.forEach((b, i) => b.tilePositionX = t * 0.01 * (i + 1)); }
}
function botHero(not: string) { const o = HEROES.filter(h => h.id !== not); return o[Math.floor(Math.random() * o.length)].id; }

// ---------------- arena menu (mockup 01) ----------------
class ArenaMenu extends Phaser.Scene {
  declare sel: number; declare hero: string; declare bd: LevelBackdrop; declare cardG: any[]; declare cardDims: { cw: number; chh: number; cy: number }; declare heroCards: any[];
  declare invB: any; declare quickB: any; declare busy: boolean;
  constructor() { super('arenaMenu'); }
  preload() { loadArenaThumbs(this); this.sel = +store.get('arenaLvl')! || 1; if (!ARENAS.some(a => a.lvl === this.sel)) this.sel = 1; loadWorldArt(this, [this.sel]); }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20); makeLockTexture(this); makeTrophy(this);
    SFX.playMusic(this, 'music_menu'); this.hero = store.get('hero') || 'sava'; if (!HEROES.some(h => h.id === this.hero)) this.hero = 'sava';
    // the backdrop is the selected arena's own world, crossfading when another arena is picked
    this.bd = levelBackdrop(this, this.sel, { ground: 1, shade: 0.3 });
    swordsIcon(this, w / 2 - 118, 44 + top, 0.62); txt(this, w / 2 + 14, 44 + top, tr('АРЕНА'), 48, '#ffd23f', 11);
    const back = txt(this, 30, 44 + top, '◀︎', 34, '#ffffff', 7).setOrigin(0, 0.5);
    this.add.zone(44, 44 + top, 80, 70).setInteractive({ useHandCursor: true }).on('pointerdown', () => { SFX.play('click'); this.scene.start('home'); });
    this.add.image(w - 205, 44 + top, 'trophy').setScale(0.42); txt(this, w - 184, 44 + top, String(PROG.arenaWins || 0), 24, '#ffffff', 6).setOrigin(0, 0.5);
    this.add.image(w - 106, 44 + top, 'diamond').setScale(0.34); txt(this, w - 88, 44 + top, String(PROG.wallet), 24, '#ffffff', 6).setOrigin(0, 0.5);
    // arena cards: all open from the start
    txt(this, w / 2, 88 + top, tr('Обери арену'), 22, '#ffffff', 6);
    const gap = 16, cw = Math.min(166, (w - 40 - 4 * gap) / 5), chh = cw * 0.6, x0 = w / 2 - (5 * cw + 4 * gap) / 2, cy = 108 + top;
    this.cardG = [];
    ARENAS.forEach((a, i) => {
      const x = x0 + i * (cw + gap), g = this.add.graphics(), b = this.add.graphics();
      const th = thumbImg(this, a.lvl, x + cw / 2, cy + 6 + (chh - 12) / 2, cw - 12, chh - 12, 10);
      const nm = fitText(txt(this, x + cw / 2, cy + chh + 8, a.name, Math.min(19, cw / 8.5), '#ffffff', 5), cw - 10, { minSize: 10 }), bs = fitText(txt(this, x + cw / 2, cy + chh + 28, a.boss, 13, '#ffe9a0', 4), cw - 10, { minSize: 9 });
      const ck = this.add.circle(x + cw - 10, cy + 8, 15, AR_GOLD).setStrokeStyle(4, AR_INK), ct = txt(this, x + cw - 10, cy + 9, '✓', 18, '#1c1420', 0);
      g.setDepth(-1);
      const z = this.add.zone(x + cw / 2, cy + (chh + 38) / 2, cw, chh + 38).setInteractive({ useHandCursor: true });
      const card = { a, x, g, b, nm, ck, ct, th, z, ts: [th, nm, bs, ck, ct, z] };
      // on release, so a sideways drag through the row doesn't pick an arena; the world's art loads before the backdrop changes
      z.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (p.getDistance() > 12) return; SFX.play('click'); this.sel = a.lvl; store.set('arenaLvl', a.lvl); this.drawCards();
        loadWorldArt(this, [a.lvl], () => { if (this.sys.isActive() && this.sel === a.lvl) this.bd.set(a.lvl); });
      });
      this.cardG.push(card);
    });
    this.cardDims = { cw, chh, cy }; this.drawCards();
    const cMax = Math.max(0, ARENAS.length * (cw + gap) - gap - (w - 2 * x0)), cTop = cy, cBot = cy + chh + 38;
    if (cMax) {
      const chev = this.add.graphics().setDepth(5), ccy = cy + chh / 2;
      let sc = Phaser.Math.Clamp(ARENAS.findIndex(a => a.lvl === this.sel) * (cw + gap) + cw / 2 - (w / 2 - x0), 0, cMax), d = null as ArDrag | null;
      const set = (v: number) => {
        sc = Phaser.Math.Clamp(v, 0, cMax);
        for (const c of this.cardG) {
          const cx = c.x + cw / 2 - sc, al = Phaser.Math.Clamp(Math.min(cx - 10, w - 10 - cx) / 60, 0, 1);
          for (const o of c.ts) { if (o.baseX == null) o.baseX = o.x; o.setX(o.baseX - sc); if (o.setAlpha) o.setAlpha(al); }
          if (c.th.mask) c.th.mask.geometryMask.x = -sc;
          c.g.setX(-sc).setAlpha(al); c.b.setX(-sc).setAlpha(al); if (c.z.input) c.z.input.enabled = al > 0.5;
        }
        chev.clear(); for (const [on, x, dir] of [[sc > 2, 28, -1], [sc < cMax - 2, w - 28, 1]] as [boolean, number, number][]) if (on) {
          chev.fillStyle(AR_INK, 0.75); chev.fillCircle(x, ccy, 20); chev.fillStyle(AR_GOLD, 1); chev.fillTriangle(x + dir * 9, ccy, x - dir * 5, ccy - 10, x - dir * 5, ccy + 10);
        }
      };
      set(sc);
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (!p.isDown) { d = null; return; }
        if (!d || d.t !== p.downTime) d = p.downY > cTop && p.downY < cBot ? { t: p.downTime, x: p.downX, s: sc } : { t: p.downTime, off: true };
        if (!d.off && Math.abs(p.x - d.x) > 10) set(d.s - (p.x - d.x));
      });
      this.input.on('wheel', (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject[], dx: number, dy: number) => { if (p.y > cTop && p.y < cBot) set(sc + (Math.abs(dx) > Math.abs(dy) ? dx : dy)); });
    }
    // heroes (all of them, with their chosen skins)
    // too many heroes to fit: they keep a readable size and the row scrolls sideways (drag / wheel, ◀ ▶ chevrons)
    const panelW = Math.min(310, w * 0.32), avail = w - panelW - 40, nH = HEROES.length, fit = (avail - 20) / nH, sp = fit < 100 ? 104 : Math.min(128, fit), hx0 = 20 + sp / 2, gy = H - TILE + 4, hk = Math.min(1, sp / 112);
    const rowL = 10, rowR = 30 + avail, maxS = Math.max(0, nH * sp - (rowR - rowL - 20)), rowTop = 300 + top * 0.5;
    txt(this, maxS ? (rowL + rowR) / 2 : hx0 + sp * (nH - 1) / 2, 292 + top * 0.5, tr('Обери героя'), 22, '#ffffff', 6);
    this.heroCards = HEROES.map((h, i) => {
      const x = hx0 + i * sp, ring = this.add.ellipse(x, gy, Math.min(112, sp - 8), 22, 0xffffff, 0.25);
      const s = heroSprite(this, x, gy, h.id, skinPre(h.id), CS * 0.85 * hk);
      const nm = fitText(txt(this, x, 328 + top * 0.5, h.name, 21, h.col, 6), (sp - 6) / 1.12), su = fitText(txt(this, x, 349 + top * 0.5, h.superName, 12, '#ffffff', 4), sp - 6, { minSize: 9 });
      const z = this.add.zone(x, gy - 90, sp, 210).setInteractive({ useHandCursor: true });
      // on release, so a sideways drag through the row doesn't pick a hero
      z.on('pointerup', (p: Phaser.Input.Pointer) => { if (p.getDistance() > 12) return; SFX.play('click'); this.hero = h.id; store.set('hero', h.id); this.drawHeroes(); });
      return { h, x, ring, s, nm, su, z, hk };
    });
    this.drawHeroes();
    if (maxS) {
      const chev = this.add.graphics().setDepth(5), cy = gy - 90;
      let sc = Phaser.Math.Clamp(hx0 + HEROES.findIndex(h => h.id === this.hero) * sp - (rowL + rowR) / 2, 0, maxS), d = null as ArDrag | null;
      const set = (v: number) => {
        sc = Phaser.Math.Clamp(v, 0, maxS);
        for (const c of this.heroCards) {
          const x = c.x - sc, a = Phaser.Math.Clamp(Math.min(x - rowL, rowR - x) / 50, 0, 1);
          for (const o of [c.ring, c.s, c.nm, c.su]) o.setX(x).setAlpha(a);
          c.z.setX(x); if (c.z.input) c.z.input.enabled = a > 0.5;
        }
        chev.clear(); for (const [on, x, dir] of [[sc > 2, rowL + 20, -1], [sc < maxS - 2, rowR - 20, 1]] as [boolean, number, number][]) if (on) {
          chev.fillStyle(AR_INK, 0.75); chev.fillCircle(x, cy, 20); chev.fillStyle(AR_GOLD, 1); chev.fillTriangle(x + dir * 9, cy, x - dir * 5, cy - 10, x - dir * 5, cy + 10);
        }
      };
      set(sc);
      // the hero zones swallow pointerdown, so the drag is read from pointermove alone (downX = where the finger landed)
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (!p.isDown) { d = null; return; }
        if (!d || d.t !== p.downTime) d = p.downX > rowL && p.downX < rowR && p.downY > rowTop ? { t: p.downTime, x: p.downX, s: sc } : { t: p.downTime, off: true };
        if (!d.off && Math.abs(p.x - d.x) > 10) set(d.s - (p.x - d.x));
      });
      this.input.on('wheel', (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject[], dx: number, dy: number) => { if (p.y > rowTop && p.x < rowR) set(sc + (Math.abs(dx) > Math.abs(dy) ? dx : dy)); });
    }
    // actions
    // the panel starts below the arena cards (so the 5th card's name and boss stay visible) and fills down to the
    // bottom; buttons get as tall as fits, up to 64 (>= ~44 screen px on a 390 px tall phone)
    const bx = w - panelW / 2 - 15, bw = panelW - 36, pTop = cy + chh + 38 + 12, pH = H - 6 - pTop;
    const bh = Phaser.Math.Clamp(Math.floor((pH - 20 - 16 - 14 - 6) / 3), 46, 64), py = pTop + 10;
    arPanel(this, bx - panelW / 2, pTop, panelW, pH, AR_GOLD, AR_PANEL, 0.92, 22);
    const plane = (sc: Phaser.Scene, x: number, y: number) => { const g = sc.add.graphics(); g.fillStyle(AR_INK, 1); g.fillTriangle(x - 14, y + 2, x + 16, y - 12, x + 4, y + 14); g.fillStyle(0x4aa8f0, 1); g.fillTriangle(x - 9, y + 1, x + 12, y - 9, x + 3, y + 9); return g; };
    const online = API.on() && !!ME;
    this.invB = arBtn(this, bx, py + bh / 2, tr('Запросити друга'), () => this.invite(), { w: bw, h: bh, size: bw < 260 ? 21 : 25, icon: plane });
    fitText(txt(this, bx, py + bh + 12, tr('Поклич друга, який зараз у грі'), 13, '#ffe9a0', 4), panelW - 20);
    this.quickB = arBtn(this, bx, py + bh * 1.5 + 26, tr('Швидка гра'), () => this.quick(), { w: bw, h: bh, size: 24, fill: 0x7fd0ff });
    arBtn(this, bx, py + bh * 2.5 + 34, tr('Тренування з ботом'), () => this.vsBot(), { w: bw, h: bh, size: bw < 260 ? 19 : 22, fill: 0xc9c0dc });
    if (!online) { this.invB.setEnabled(false); this.quickB.setEnabled(false); }
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart());
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  drawCards() {
    const { cw, chh, cy } = this.cardDims;
    for (const c of this.cardG) {
      const on = c.a.lvl === this.sel, x = c.x; c.g.clear(); c.b.clear();
      c.g.fillStyle(AR_INK, 0.6); c.g.fillRoundedRect(x + 4, cy + 6, cw, chh + 38, 14); c.g.fillStyle(on ? 0x5a4520 : AR_CARD, 1); c.g.fillRoundedRect(x, cy, cw, chh + 38, 14);
      c.b.lineStyle(on ? 6 : 3, on ? AR_GOLD : 0x8a7aa0, 1); c.b.strokeRoundedRect(x, cy, cw, chh + 38, 14);
      c.nm.setColor(on ? '#ffd23f' : '#ffffff'); c.ck.setVisible(on); c.ct.setVisible(on);
    }
  }
  drawHeroes() {
    for (const c of this.heroCards) {
      const on = c.h.id === this.hero;
      c.ring.setFillStyle(on ? AR_GOLD : 0xffffff, on ? 0.75 : 0.25); c.s.setScale(CS * (on ? 0.95 : 0.85) * (c.hk || 1)); c.nm.setScale((c.nmS || (c.nmS = c.nm.scaleX)) * (on ? 1.12 : 1));
      if (on && !c.on) { c.s.play(c.s.heroPre + '_attack'); c.s.once('animationcomplete', () => c.s.active && c.s.play(c.s.heroPre + '_idle')); }
      c.on = on;
    }
  }
  me() { return { name: myName(), hero: this.hero, pre: skinPre(this.hero), id: ME && ME.id }; }
  vsBot() {
    const oh = botHero(this.hero);
    this.cameras.main.fadeOut(200);
    this.time.delayedCall(220, () => this.scene.start('arenaMatch', { mode: 'bot', lvl: this.sel, slot: 0, mir: false, me: this.me(), opp: { name: tr('Бот'), hero: oh, pre: oh, bot: true } }));
  }
  invite() {
    if (this.busy) return; this.busy = true; this.invB.setLabel(tr('Створюю…'));
    API.call('/api/arena/room', { method: 'POST', body: JSON.stringify({ arena: this.sel, hero: this.hero }) }).then(r => {
      this.busy = false; if (!this.sys.isActive()) return;
      this.scene.start('arenaLobby', { room: r.room, lvl: this.sel, hero: this.hero, host: true });
    }).catch(() => { this.busy = false; if (this.sys.isActive()) { this.invB.setLabel(tr('Запросити друга')); arToast(this, tr('Немає звʼязку з сервером'), '#ff9a8a'); } });
  }
  quick() { this.scene.start('arenaLobby', { quick: true, lvl: this.sel, hero: this.hero }); }
  update(t: number) { this.bd.update(t); }
}

// analytics hooks (server/events.go: match_start / match_end)
(STATS as any).arenaStart = function (sc: any) { sc.statAid = ++this.aid; sc.statT0 = Date.now(); this.push({ type: 'match_start', aid: sc.statAid, level: sc.lvl, hero: sc.d.me.hero, mode: sc.mode === 'bot' ? 'bot' : sc.d.quick ? 'quick' : 'friend' }); };
(STATS as any).arenaEnd = function (sc: any, result: string, wins: number[]) {
  if (!sc.statAid) return;
  const rounds = (wins ? wins[0] + wins[1] : 0) || sc.round || 0;
  this.push({ type: 'match_end', aid: sc.statAid, level: sc.lvl, hero: sc.d.me.hero, mode: sc.mode === 'bot' ? 'bot' : sc.d.quick ? 'quick' : 'friend', result, rounds, ms: Date.now() - sc.statT0 }); sc.statAid = 0;
};

// ---------------- network: one WebSocket to the server's room (server/arena_room.go) ----------------
// initData goes in the first message (never in the URL). Reconnects to the same room for up to 25 s.
type ArDrag = { t: number; x: number; s: number; off?: undefined } | { t: number; off: true };
interface ArenaNet {
  ws: WebSocket | null; handler: ((m: NetMsg) => void) | null; pending: NetMsg[]; opts: NetConnectOpts | null; room: string | null; slot: number; closedByUs: boolean; retryT: number | null; lostAt: number; pingT: number | null; ping: number;
  connect(opts: NetConnectOpts): void; open(): void; retry(): void; isOpen(): boolean | null; send(m: ClientMsg): void; close(): void; dispatch(m: NetMsg): void; flushPending(): void; active(): boolean;
}
const NET: ArenaNet = {
  ws: null, handler: null, pending: [], opts: null, room: null, slot: 0, closedByUs: true, retryT: null, lostAt: 0, pingT: null, ping: 0,
  connect(opts) { const h = this.handler; this.close(); this.handler = h; this.opts = opts; this.closedByUs = false; this.room = opts.room || null; this.pending = []; this.lostAt = 0; this.open(); },
  open() {
    if (this.closedByUs) return;
    let ws; try { ws = new WebSocket(API_URL.replace(/^http/, 'ws') + '/api/arena/ws'); } catch (e) { return this.retry(); }
    this.ws = ws;
    ws.onopen = () => {
      const o = this.room ? { room: this.room, hero: this.opts!.hero, pre: this.opts!.pre } : this.opts;
      ws.send(JSON.stringify({ t: 'auth', init: (tg && tg.initData) || '', ...o }));
      if (this.lostAt) this.dispatch({ t: 'net', on: true }); this.lostAt = 0;
      clearInterval(this.pingT!); this.pingT = setInterval(() => this.send({ t: 'p', c: Date.now() }), 2000); this.send({ t: 'p', c: Date.now() });
    };
    ws.onmessage = e => {
      let m: ServerMsg; try { m = JSON.parse(e.data); } catch (er) { return; }
      if (m.t === 'P') { this.ping = Math.max(1, Date.now() - m.c); return this.dispatch({ t: 'ping', ms: this.ping }); }
      if (m.t === 'room') { this.room = m.id; this.slot = m.you; }
      if (m.t === 'start') this.slot = m.you;
      if (m.t === 'err') this.closedByUs = true;
      this.dispatch(m);
    };
    ws.onclose = () => { if (this.ws === ws) this.ws = null; clearInterval(this.pingT!); if (!this.closedByUs) { if (!this.lostAt) { this.lostAt = Date.now(); this.dispatch({ t: 'net', on: false }); } this.retry(); } };
  },
  retry() {
    clearTimeout(this.retryT!);
    if (this.lostAt && Date.now() - this.lostAt > 25000) { this.closedByUs = true; return this.dispatch({ t: 'net', dead: true }); }
    this.retryT = setTimeout(() => this.open(), 1000);
  },
  isOpen() { return this.ws && this.ws.readyState === 1; },
  send(m) { if (this.isOpen()) try { this.ws!.send(JSON.stringify(m)); } catch (e) {} },
  close() { this.closedByUs = true; clearTimeout(this.retryT!); clearInterval(this.pingT!); if (this.ws) { try { this.ws.close(); } catch (e) {} } this.ws = null; this.handler = null; this.pending = []; },
  dispatch(m) { if (this.handler) { try { this.handler(m); } catch (e) { console.error(e); } } else if (this.pending.length < 300) this.pending.push(m); },
  flushPending() { const p = this.pending; this.pending = []; p.forEach(m => this.dispatch(m)); },
  active() { return !this.closedByUs; },
};
// Telegram minimized: the server pauses the match; back: reconnect if the socket was dropped
document.addEventListener('visibilitychange', () => {
  if (!NET.active()) return;
  if (document.visibilityState === 'hidden') NET.send({ t: 'bg' });
  else { if (!NET.isOpen() && !NET.ws) NET.open(); else NET.send({ t: 'fg' }); }
});

ArenaMatch.prototype.netMsg = function (m) {
  switch (m.t) {
    case 'o': this.opp.push(m, this.time.now); break;
    case 'ping': this.pingMs = m.ms; this.drawPing(); break;
    case 'wait': this.showWait(tr('Чекаємо суперника…'), m.left); break;
    case 'resume': this.hideWait(); break;
    case 'net':
      if (m.dead) { this.hideWait(); arToast(this, tr('Немає звʼязку з сервером'), '#ff9a8a'); this.time.delayedCall(1800, () => this.scene.isActive() && this.scene.start('arenaMenu')); }
      else if (!m.on) this.showWait(tr('Звʼязок втрачено…'), 20); else this.hideWait();
      break;
  }
};
ArenaMatch.prototype.showWait = function (s, secs) {
  this.hideWait(); const w = this.scale.width, objs = this.waitOv = [] as any[];
  objs.push(this.add.rectangle(0, 0, w, H, AR_INK, 0.55).setOrigin(0));
  objs.push(fitText(txt(this, w / 2, H / 2 - 40, s, 36, '#ffd23f', 10), w - 40));
  const t = txt(this, w / 2, H / 2 + 14, '', 24, '#ffffff', 7); objs.push(t);
  const end = Date.now() + secs * 1000, upd = () => { if (!t.active) return; t.setText(Math.max(0, Math.ceil((end - Date.now()) / 1000)) + tr(' с')); this.time.delayedCall(250, upd); }; upd();
  objs.forEach(o => o.setScrollFactor(0).setDepth(140));
};
ArenaMatch.prototype.hideWait = function () { if (this.waitOv) { this.waitOv.forEach(o => o.destroy()); this.waitOv = null; } };

// ---------------- lobby (mockup 02): an invite room or the quick-match search ----------------
// data: {room, lvl, hero, host} | {room, join: true} (in-game invite) | {quick: true, lvl, hero} | {connected: true, first: roomMsg}
interface ArenaLobbyData { room?: string; lvl?: number; hero?: string; host?: boolean; join?: boolean; quick?: boolean; coop?: boolean; mode?: string; connected?: boolean; first?: RoomMsg | null }
class ArenaLobby extends Phaser.Scene {
  declare d: ArenaLobbyData; declare info: RoomMsg | null; declare cards: any[]; declare cdObjs: any[] | null; declare searchT: number; declare offer: any[] | null; declare leaving: boolean; declare started: boolean;
  declare lvl: number; declare hero: string; declare bg: any[]; declare vs: Phaser.GameObjects.Text; declare status: Phaser.GameObjects.Text; declare codeT: Phaser.GameObjects.Text; declare slot: number;
  constructor() { super('arenaLobby'); }
  init(d: ArenaLobbyData) { this.d = d || {}; this.info = null; this.cards = []; this.cdObjs = null; this.searchT = 0; this.offer = null; this.leaving = false; this.started = false; }
  preload() { loadArenaThumbs(this); const d = this.d; loadWorldArt(this, [(d.first && d.first.arena) || d.lvl || +(store.get('arenaLvl') || 1)]); }
  create() {
    const w = this.scale.width, d = this.d, mini = d.mode && MINI[d.mode];
    this.lvl = (d.first && d.first.arena) || d.lvl || +(store.get('arenaLvl') || 1);
    this.hero = d.hero || store.get('hero') || 'sava'; if (!HEROES.some(h => h.id === this.hero)) this.hero = 'sava';
    SFX.playMusic(this, 'music_menu');
    this.bg = bgLayers(this, this.lvl); arGround(this, this.lvl, 1);
    this.add.rectangle(0, 0, w, H, AR_INK, 0.35).setOrigin(0);
    txt(this, 30, 40, '◀︎', 34, '#ffffff', 7).setOrigin(0, 0.5);
    this.add.zone(44, 40, 80, 70).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.leave());
    fitText(txt(this, w / 2, 40, mini ? mini.name.toUpperCase() : d.coop ? (d.quick || (d.first && d.first.quick) ? tr('ШВИДКА ГРА РАЗОМ') : tr('ГРАЄМО РАЗОМ')) : d.quick || (d.first && d.first.quick) ? tr('ШВИДКА ГРА') : tr('КІМНАТА АРЕНИ'), 38, '#ffd23f', 10), w - 220);
    // arena panel: grows to fit the arena name (never cut), shrinks the font only if it would not fit the screen
    const A = arenaOf(this.lvl), ay = 70;
    const LVn = (LEVELS.find(l => l.id === this.lvl) || LEVELS[0]).name;
    const an = txt(this, 0, ay + 22, d.coop ? tr('Рівень: ') + LVn : mini ? tr('Поле: ') + A.name : tr('Арена: ') + A.name, 20, '#ffffff', 5).setOrigin(0, 0.5), ar = txt(this, 0, ay + 44, d.coop ? tr('проходите вдвох') : mini ? mini.rules : tr('3 раунди · до 2 перемог'), 14, '#ffe9a0', 4).setOrigin(0, 0.5);
    const maxTw = Math.min(w - 200, 560) - 116; fitText(an, maxTw, { minSize: 13 }); fitText(ar, maxTw, { minSize: 10 });
    const tw = Math.max(an.width * an.scaleX, ar.width * ar.scaleX), pw = Math.max(300, 100 + tw + 16), ax = w / 2 - pw / 2;
    arPanel(this, ax, ay, pw, 62, AR_GOLD, AR_PANEL, 0.95, 14, 4); an.setDepth(1); ar.setDepth(1);
    thumbImg(this, this.lvl, ax + 50, ay + 31, 80, 46, 8);
    an.setX(ax + 100); ar.setX(ax + 100);
    this.vs = d.coop ? txt(this, w / 2, 214, tr('РАЗОМ'), 40, '#7ddc5a', 10) : txt(this, w / 2, 214, 'VS', 64, '#ff3d5a', 12);
    // between the two cards (210 px): long statuses wrap into lines instead of running over the cards
    this.status = txt(this, w / 2, 340, '', 20, '#ffffff', 6).setWordWrapWidth(196, true);
    this.codeT = txt(this, 26, H - 24, '', 15, '#c9c0dc', 4).setOrigin(0, 0.5);
    arBtn(this, w - 104, H - 34, tr('Вийти'), () => this.leave(), { w: 160, h: 44, size: 20, fill: 0xc9c0dc });
    NET.handler = m => this.onNet(m);
    if (!API.on() || !ME || !(tg && tg.initData)) { this.fail(tr('Арена онлайн працює лише в Telegram')); return; }
    if (d.connected) { if (d.first) this.onNet(d.first); NET.flushPending(); }
    else {
      const pre = skinPre(this.hero);
      if (d.quick) { NET.connect({ quick: true, arena: this.lvl, hero: this.hero, pre, mode: d.coop ? 'coop' : d.mode }); this.searching(); }
      else { NET.connect({ room: d.room, hero: this.hero, pre }); this.status.setText(tr('Підключення…')); }
    }
    this.drawCards();
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart({ ...this.d, connected: true, first: this.info }));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => { this.scale.off('resize', onResize); if (NET.handler && !this.started) NET.handler = null; });
  }
  searching() {
    this.searchT = Date.now(); this.status.setText(this.d.coop ? tr('Шукаємо напарника…') : tr('Шукаємо суперника…'));
    const dots = () => { if (!this.status.active || this.info || this.started) return; const s = Math.floor((Date.now() - this.searchT) / 1000); this.status.setText((this.d.coop ? tr('Шукаємо напарника… ') : tr('Шукаємо суперника… ')) + s + tr(' с')); if (s >= 20 && !this.offer) this.botOffer(); this.time.delayedCall(500, dots); };
    dots();
  }
  botOffer() {
    const w = this.scale.width, o = this.offer = [] as any[];
    o.push(this.add.rectangle(0, 0, w, H, AR_INK, 0.6).setOrigin(0).setInteractive().setDepth(50));
    o.push(arPanel(this, w / 2 - 250, 150, 500, 230, AR_GOLD).setDepth(51));
    o.push(fitText(txt(this, w / 2, 200, this.d.coop ? tr('Напарника не знайдено') : tr('Суперника не знайдено'), 30, '#ffd23f', 8), 460).setDepth(52), fitText(txt(this, w / 2, 240, this.d.coop ? tr('Пройдеш рівень сам?') : tr('Зіграєш з ботом?'), 24, '#ffffff', 6), 460).setDepth(52));
    if (this.d.coop) { o.push(arBtn(this, w / 2 - 115, 320, tr('Грати сам'), () => { NET.close(); this.scene.start('game', { hero: this.hero, level: this.lvl }); }, { w: 200, h: 56, size: 22 }).setDepth(52)); o.push(arBtn(this, w / 2 + 115, 320, tr('Чекати ще'), () => { this.offer!.forEach(x => x.destroy()); this.offer = null; this.searchT = Date.now(); }, { w: 200, h: 56, size: 22, fill: 0x7fd0ff }).setDepth(52)); return; }
    o.push(arBtn(this, w / 2 - 115, 320, tr('З ботом'), () => { NET.close(); if (this.d.mode) return MINI[this.d.mode].bot(this, this.lvl, this.hero); const oh = botHero(this.hero); this.scene.start('arenaMatch', { mode: 'bot', lvl: this.lvl, slot: 0, mir: false, me: { name: myName(), hero: this.hero, pre: skinPre(this.hero), id: ME && ME.id }, opp: { name: tr('Бот'), hero: oh, pre: oh, bot: true } }); }, { w: 200, h: 56, size: 24 }).setDepth(52));
    o.push(arBtn(this, w / 2 + 115, 320, tr('Чекати ще'), () => { this.offer!.forEach(x => x.destroy()); this.offer = null; this.searchT = Date.now(); }, { w: 200, h: 56, size: 22, fill: 0x7fd0ff }).setDepth(52));
  }
  fail(s: string) { this.status.setText(s).setColor('#ff9a8a'); NET.close(); }
  leave() { if (this.leaving) return; this.leaving = true; SFX.play('click'); NET.send({ t: 'leave' }); setTimeout(() => NET.close(), 150); this.scene.start(this.menuScene(), { hero: this.hero }); }
  menuScene() { return this.d.coop ? 'map' : this.d.mode ? 'miniMenu' : 'arenaMenu'; }
  onNet(m: NetMsg) {
    if (!this.sys || !this.sys.settings || this.started) return;
    switch (m.t) {
      case 'room':
        if ((m.arena && m.arena !== this.lvl) || !!m.coop !== !!this.d.coop || (MINI[m.mode] ? m.mode : undefined) !== this.d.mode) { this.started = true; this.d.coop = !!m.coop; this.d.mode = MINI[m.mode] ? m.mode : undefined; NET.handler = null; this.scene.restart({ ...this.d, connected: true, first: m }); return; }
        this.info = m; this.slot = m.you; if (this.offer) { this.offer.forEach(x => x.destroy()); this.offer = null; }
        this.codeT.setText(m.quick ? '' : tr('Кімната ') + m.id);
        if (m.state === 'countdown') this.showCount(3); else this.hideCount();
        if (m.state === 'lobby') this.status.setText('');
        this.drawCards(); break;
      case 'count': this.showCount(m.n); break;
      case 'queue': break;
      case 'start': this.go(m); break;
      case 'gone': this.status.setText(tr('Друг вийшов з кімнати')); this.time.delayedCall(1600, () => this.sys.isActive() && this.scene.start(this.menuScene(), { hero: this.hero })); break;
      case 'err': this.fail(m.e === 'nf' ? tr('Кімнату не знайдено. Попроси нове запрошення') : m.e === 'full' ? tr('У кімнаті вже двоє гравців') : m.e === 'auth' ? tr('Не вдалося увійти') : tr('Сервер зайнятий, спробуй пізніше')); break;
      case 'net': if (m.dead) this.fail(tr('Немає звʼязку з сервером')); else if (!m.on) this.status.setText(tr('Підключення…')); break;
    }
  }
  opponent() { return this.info && this.info.players[1 - this.info.you]; }
  mine() { return this.info && this.info.players[this.info.you]; }
  drawCards() {
    this.cards.forEach(o => o.destroy()); this.cards = [];
    if (this.opponent()) ARINV.close();   // the friend is here: close the friends list
    const w = this.scale.width, cw = Math.min(290, w / 2 - 110), ch = 316, cy = 146, me = this.mine(), op = this.opponent(), q = this.info ? this.info.quick : this.d.quick;
    const meP = me || { name: myName(), hero: this.hero, pre: skinPre(this.hero), id: ME && ME.id, ready: false };
    this.card(w / 2 - (cw / 2 + 105), cw, ch, cy, meP, true, q);
    this.card(w / 2 + (cw / 2 + 105), cw, ch, cy, op, false, q);
  }
  card(cx: number, cw: number, ch: number, cy: number, pl: (Omit<RoomPlayer, 'on'> & { on?: boolean }) | null | undefined, mine: boolean, quick: boolean | undefined) {
    const add = (o: any) => { this.cards.push(o); return o; }, ready = pl && pl.ready;
    add(arPanel(this, cx - cw / 2, cy, cw, ch, ready ? 0x3fd27a : AR_GOLD, AR_PANEL, 0.95, 22));
    if (!pl) {   // the empty seat: waiting for the friend / searching
      add(fitText(txt(this, cx, cy + ch / 2 - 30, quick || this.d.quick ? tr('Шукаємо…') : tr('Чекаємо друга…'), 22, '#c9c0dc', 5), cw - 30));
      const sp = add(this.add.graphics()); sp.lineStyle(6, AR_GOLD, 1); sp.beginPath(); sp.arc(0, 0, 22, 0, Math.PI * 1.4); sp.strokePath(); sp.setPosition(cx, cy + ch / 2 + 6);
      this.tweens.add({ targets: sp, angle: 360, repeat: -1, duration: 900 });
      if (!(quick || this.d.quick) && this.info) {
        add(arBtn(this, cx, cy + ch - 46, tr('Покликати друга'), () => ARINV.friends(this.info!.id), { w: Math.min(230, cw - 30), h: 50, size: 19, fill: AR_GOLD }));
      }
      return;
    }
    const h = heroOf(pl.hero), nmW = cw - 84 - 16;
    arAvatar(this, cx - cw / 2 + 46, cy + 42, 26, pl).forEach(add);
    add(fitText(txt(this, cx - cw / 2 + 84, cy + 32, '', 24, '#ffffff', 6).setOrigin(0, 0.5), nmW, { full: pl.name || '?', ellipsis: true, minSize: 18 }));
    add(fitText(txt(this, cx - cw / 2 + 84, cy + 56, mine ? tr('Ти') : quick ? tr('Суперник') : tr('Друг з Telegram'), 13, '#c9c0dc', 4).setOrigin(0, 0.5), nmW));
    const g = add(this.add.graphics()); g.fillStyle(0xffffff, 0.12); g.fillEllipse(cx, cy + 232, 170, 28);
    add(heroSprite(this, cx, cy + 236, pl.hero, pl.pre || pl.hero, CS * 0.98).setFlipX(!mine));
    add(fitText(txt(this, cx, cy + 254, '', 24, h.col, 6), cw - 100, { full: pl.name || '?', ellipsis: true, minSize: 16 }));   // the player's name under the hero, not the hero's
    const sw = 200, sy = cy + ch - 30, state = this.info && this.info.state;
    if (mine && !ready && state === 'lobby') {   // pick another hero, then «Готовий»
      for (const dir of [-1, 1]) {
        const ax = cx + dir * (cw / 2 - 30), t = add(txt(this, ax, cy + 170, dir < 0 ? '‹' : '›', 60, '#ffd23f', 9));
        const z = add(this.add.zone(ax, cy + 170, 60, 110).setInteractive({ useHandCursor: true }));
        z.on('pointerdown', () => { SFX.play('click'); const i = HEROES.findIndex(x => x.id === pl.hero), nh = HEROES[(i + dir + HEROES.length) % HEROES.length].id; this.hero = nh; store.set('hero', nh); NET.send({ t: 'hero', hero: nh, pre: skinPre(nh) }); });
      }
      // wardrobe: a tap on the hanger puts on the next open skin of this hero, the same choice as in the hero menu
      const open = (SKINS[pl.hero] || []).filter(skinOpen);
      if (open.length > 1) {
        makeHangerTexture(this);
        const hx = cx + cw / 2 - 36, hy = cy + 104, hg = add(this.add.image(hx, hy, 'hanger').setScale(0.42));
        this.tweens.add({ targets: hg, scale: 0.46, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
        add(this.add.zone(hx, hy, 64, 64).setInteractive({ useHandCursor: true })).on('pointerdown', () => {
          SFX.play('click');
          const i = open.findIndex(k => k.pre === (pl.pre || pl.hero)), sk = open[(i + 1) % open.length];
          setSkin(pl.hero, sk.id); NET.send({ t: 'hero', hero: pl.hero, pre: sk.pre }); arToast(this, sk.name);
        });
      }
      add(arBtn(this, cx, sy, tr('Готовий!'), () => { NET.send({ t: 'ready', on: true }); SFX.play('ready'); }, { w: sw, h: 44, size: 21, fill: 0x3fd27a }));
      return;
    }
    const sg = add(this.add.graphics());
    sg.fillStyle(AR_INK, 1); sg.fillRoundedRect(cx - sw / 2, sy - 18, sw, 38, 14);
    sg.fillStyle(ready ? 0x3fd27a : 0x6a6280, 1); sg.fillRoundedRect(cx - sw / 2 + 3, sy - 15, sw - 6, 32, 11);
    add(fitText(txt(this, cx, sy + 1, ready ? tr('✓ Готовий!') : pl.on === false ? tr('Не в мережі') : tr('Обирає героя…'), 19, ready ? '#1c1420' : '#ffffff', ready ? 0 : 4), sw - 20));
  }
  showCount(n: number) {
    const w = this.scale.width; this.hideCount(); const o = this.cdObjs = [] as any[];
    const ring = this.add.graphics(); ring.fillStyle(AR_INK, 1); ring.fillCircle(w / 2, 338, 62); ring.fillStyle(AR_GOLD, 1); ring.fillCircle(w / 2, 338, 55);
    ring.lineStyle(10, 0xffffff, 0.9); ring.beginPath(); ring.arc(w / 2, 338, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * n / 3); ring.strokePath();
    const t = txt(this, w / 2, 340, String(n), 62, '#1c1420', 0).setScale(1.4); this.tweens.add({ targets: t, scale: 1, duration: 250, ease: 'Back.out' });
    o.push(ring, t, txt(this, w / 2, 418, this.d.mode ? tr('Гра почнеться…') : tr('Бій почнеться…'), 18, '#ffffff', 5)); this.status.setText(''); SFX.play('check');
  }
  hideCount() { if (this.cdObjs) { this.cdObjs.forEach(x => x.destroy()); this.cdObjs = null; } }
  go(m: StartMsg) {
    if (this.started) return; this.started = true; const info = this.info; if (!info) return;
    const slot = m.you, P = info.players, me = P[slot]!, op = P[1 - slot]!;
    NET.handler = null;   // the match scene picks up the queued messages
    const pl = (p: RoomPlayer, mine: boolean) => ({ name: p.name, hero: p.hero, pre: p.pre || p.hero, id: p.id });
    this.cameras.main.fadeOut(200);
    if (info.coop) { store.set('hero', me.hero); this.time.delayedCall(210, () => this.scene.start('game', { hero: me.hero, level: info.arena, coop: { slot, room: info.id, partner: pl(op, false) } })); return; }
    const key = MINI[info.mode] ? MINI[info.mode].scene : 'arenaMatch';
    this.time.delayedCall(210, () => this.scene.start(key, { mode: 'net', lvl: info.arena, slot, mir: slot === 1, me: pl(me, true), opp: pl(op, false), room: info.id, quick: info.quick }));
  }
  update() { this.bg.forEach((b, i) => b.tilePositionX = 60 * (i + 1) + this.time.now * 0.004 * (i + 1)); }
}

for (const [k, C] of [['arenaMenu', ArenaMenu], ['arenaLobby', ArenaLobby], ['arenaMatch', ArenaMatch], ['arenaPause', ArenaPause], ['arenaResult', ArenaResult]] as [string, any][]) game.scene.add(k, C);

// ---------------- in-game invites: online friends get a popup instead of having to leave the game ----------------
// The game pings /api/presence every 5 s (marks the player online, delivers invites). The room owner sees
// «Друзі онлайн» in the lobby; a friend who isn't in the game gets a bot message with the room link.
const ARINV = {
  modal: null as (HTMLDivElement & { keep?: boolean }) | null, busy: false,
  // outside: true → a tap on the dark backdrop around the box closes the window (lists only, never invites)
  el(html: string, outside?: boolean) {
    this.close();
    const host = document.getElementById('game') || document.body, d = document.createElement('div');
    d.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(20,12,28,.55);z-index:50;font:900 18px Rubik,Arial,sans-serif;color:#fff';
    d.innerHTML = '<div style="background:#2c2238;border:5px solid #ffd23f;border-radius:20px;padding:18px 22px;max-width:min(460px,86%);max-height:80%;overflow:auto;box-shadow:0 8px 0 #1c1420;text-align:center">' + html + '</div>';
    d.addEventListener('pointerdown', e => e.stopPropagation());
    if (outside) d.addEventListener('click', e => { if (e.target === d) { if (typeof SFX !== 'undefined') SFX.play('click'); this.close(); } });
    // Phaser listens on the window too: a tap on the window would also press the button under it («Продовжити»…)
    try { game.input.enabled = false; } catch (e) {}
    host.appendChild(d); this.modal = d; return d;
  },
  close() { if (this.modal) { this.modal.remove(); this.modal = null; } try { game.input.enabled = true; if (typeof releasePointers === 'function') releasePointers(); } catch (e) {} },
  btn(label: string, bg: string, id: string) { return `<button data-b="${id}" style="font:900 18px Rubik,Arial,sans-serif;border:4px solid #1c1420;border-radius:14px;padding:10px 18px;margin:6px;background:${bg};color:#1c1420;cursor:pointer">${label}</button>`; },
  esc(s: unknown) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as { [k: string]: string })[c]); },
  topScene() { const s = game.scene.getScenes(true); return s.length ? s[s.length - 1] : null; },
  // invites reach a player anywhere in the menus (map, arena menu, an arena waiting room…); only a running fight
  // (a level or an arena match) blocks them: there a friend asks to join instead
  inFight() { const k = (this.topScene() || { scene: {} }).scene.key; return k === 'game' || k === 'pause' || k === 'arenaMatch' || k === 'arenaPause' || Object.values(MINI).some(g => g.scene === k); },
  // leaving my own waiting room before going to a friend's one
  leaveRoom() { if (NET.ws && NET.room) { try { NET.send({ t: 'leave' }); } catch (e) {} } },
  show(iv: Invite) {
    if (iv.type) return JOIN.onInvite(iv);
    if (this.inFight()) return false;
    if (this.modal && this.modal.keep) return false;   // a join already in progress
    const AN = [tr('Зомбі-село'), tr('Острів'), tr('Печера'), tr('Незер'), tr('Замок')], mini = MINI[iv.mode!];
    const call = iv.coop ? tr('кличе тебе пройти рівень разом!') : mini ? tr('кличе тебе грати: ') + mini.name + '!' : tr('кличе тебе на Арену!');
    const where = iv.coop ? tr('Рівень') + ': ' + (AN[(iv.arena || 1) - 1] || '') : mini ? tr('Поле: ') + arenaOf(iv.arena || 1).name : tr('Арена') + ': ' + (AN[(iv.arena || 1) - 1] || '');
    const d = this.el(`<div style="font-size:42px">${iv.coop ? '🤝' : iv.mode === 'tennis' ? '🎾' : mini ? '⚽' : '⚔️'}</div><div style="font-size:22px;color:#ffd23f;margin:6px 0 4px">${this.esc(iv.name)} ${call}</div>` +
      `<div style="font-size:15px;color:#c9c0dc;margin-bottom:10px">${where}</div>` + this.btn(tr('Грати!'), '#ffd23f', 'go') + this.btn(tr('Ні'), '#c9c0dc', 'no'));
    try { SFX.play('check'); } catch (e) {}
    d.querySelector<HTMLElement>('[data-b=no]')!.onclick = () => this.close();
    d.querySelector<HTMLElement>('[data-b=go]')!.onclick = () => {
      this.close(); try { SFX.stopMusic(); } catch (e) {}
      this.leaveRoom(); NET.handler = null;
      // from my own waiting room: stop + start of the same scene in one go left no scene at all (a blue screen)
      const d = { room: iv.room, join: true };
      game.scene.getScenes(true).forEach(s => { if (s.scene.key !== 'arenaLobby') s.scene.stop(); });
      if (game.scene.isActive('arenaLobby')) game.scene.getScene('arenaLobby').scene.restart(d); else game.scene.start('arenaLobby', d);
    };
    return true;
  },
  async ping() {
    if (!API.on() || this.busy || document.visibilityState === 'hidden' || !(tg && tg.initData)) return;
    this.busy = true;
    const top = this.topScene(), k = top ? top.scene.key : '', gs = k === 'game' || k === 'pause' ? game.scene.getScene('game') as any : null;
    const st = gs ? { w: 'level', lvl: gs.levelId, busy: !!(gs.coop && !gs.coop.gone) || !!JOIN.pending } : /^arena/.test(k) ? { w: 'arena', busy: k === 'arenaMatch' || k === 'arenaPause' } : { w: 'menu' };   // a waiting room is not busy: friends can still call; a partner who dropped out frees me again
    try { const r = await API.call('/api/presence', { method: 'POST', body: JSON.stringify(st) }); for (const iv of (r && r.invites) || []) if (this.show(iv)) break; } catch (e) {}
    this.busy = false;
  },
  async friends(room: string) {
    const d = this.el(tr('<div style="font-size:22px;color:#ffd23f;margin-bottom:8px">Друзі</div><div data-l style="font-size:16px;color:#c9c0dc">Завантаження…</div><div style="margin-top:10px">') + this.btn(tr('Закрити'), '#c9c0dc', 'x') + '</div>');
    d.querySelector<HTMLElement>('[data-b=x]')!.onclick = () => this.close();
    const list = d.querySelector<HTMLElement>('[data-l]')!;
    let fr: FriendInfo[] = [];
    try { fr = (await API.call('/api/friends')).friends || []; } catch (e) { list.textContent = tr('Немає звʼязку з сервером'); return; }
    if (!fr.length) { list.innerHTML = tr('Поки немає друзів.<br>Додай друга за кодом у меню «Друзі» або зіграй з кимось у Швидкій грі.'); return; }
    list.innerHTML = fr.map(f => `<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;padding:6px 2px;border-bottom:2px solid #3a2e4a;text-align:left">` +
      `<span style="width:12px;height:12px;border-radius:50%;background:${f.online ? '#3fd27a' : '#6a5a84'};flex:none"></span>` +
      `<span style="flex:1;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${this.esc(f.name)}<br><span style="font-size:12px;color:#c9c0dc">${!f.online ? tr('не в грі') : f.busy ? tr('вже грає з кимось') : tr('у грі зараз')}</span></span>` +
      (f.online && !f.busy ? tr('<button data-id="{0}" style="font:900 15px Rubik,Arial,sans-serif;border:3px solid #1c1420;border-radius:12px;padding:6px 12px;background:#ffd23f;color:#1c1420;cursor:pointer">Покликати</button>', f.id) : '') + '</div>').join('');
    list.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach(b => b.onclick = async () => {
      b.disabled = true; b.textContent = '…';
      try { await API.call('/api/arena/invite', { method: 'POST', body: JSON.stringify({ to: +b.dataset.id!, room }) }); b.textContent = tr('Надіслано ✓'); }
      catch (e) { b.textContent = tr('Вже не в грі'); }
    });
  },
};
setInterval(() => ARINV.ping(), 5000); setTimeout(() => ARINV.ping(), 1500);
