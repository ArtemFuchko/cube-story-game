// Arena data (rules, maps, colours) and the small UI kit in the game's style: the menu, the arena, co-op and the mini-games use them.
import { API, API_URL, FONT, H, HEROES, LEVELS, ME, ROWS, SFX, TILE, WORLDS, assetUrl, store } from '../engine/core';
import { LVL } from '../levels/shared/types';
import { isSolid } from '../levels/shared/tiles';
import { txt } from '../ui/ui';
import type { LvMap } from '../levels/shared/types';
export const AR = { HP: 100, HIT: 8, SLIDE: 6, SUP: 25, HZ: 10, INV: 600, ROUND_MS: 60000, WINS: 2, HZ_FROM: 20000, GO_MS: 1600, REND_MS: 3300, G: 9 * TILE, SPAWN: 200,
  BOT_WIN: 2, BOT_LOSS: 1, BOT_CAP: 20 };
export const ARENAS = [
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
export const AR_ROLL: { [kind: string]: number } = { barrel: 1, wave: 1, swave: 1, boulder: 1 }, HOT_HZ: { [kind: string]: number } = { fire: 1, dfire: 1, meteor: 1, bolt: 1, laser: 1 };
export const AR_INK = 0x1c1420, AR_GOLD = 0xffd23f, AR_PANEL = 0x2c2238, AR_CARD = 0x3a2e4a;
const AR_PAL = [0x4aa8f0, 0xff8a2a, 0x3fd27a, 0xb06aff, 0xff7fd0, 0xff5a5a];
export const ANIM_CODES = ['idle', 'run', 'up', 'down', 'attack', 'hurt', 'super', 'slide'];
export const arenaOf = (lvl: number) => ARENAS.find(a => a.lvl === lvl) || ARENAS[0];
export const heroOf = (id: string) => HEROES.find(h => h.id === id) || HEROES[0];
export interface ArenaGeo { L: LvMap; c0: number; c1: number; X0: number; X1: number; M: number }
const AR_GEO: { [lvl: number]: ArenaGeo } = {};
export function arenaGeo(lvl: number): ArenaGeo {
  if (AR_GEO[lvl]) return AR_GEO[lvl];
  const L = (LVL[lvl] || LVL[1]).build(), A = L.arena!;
  // a sky arena (the Phantom flight) has no ground of its own: give the fight one
  for (let c = A.x0; c <= A.x1; c++) if (!isSolid(L.grid[9][c])) for (let r = 9; r < ROWS; r++) L.grid[r][c] = '#';
  return (AR_GEO[lvl] = { L, c0: A.x0, c1: A.x1, X0: A.x0 * TILE, X1: A.x1 * TILE, M: (A.x0 + A.x1) * TILE });
}
export const myName = () => (ME && (ME.first_name || ME.username)) || tr('Ти');
const palOf = (id: number | string) => AR_PAL[Math.abs(+id || 0) % AR_PAL.length];

// ---------------- small UI kit in the game's style ----------------
// Make a text fit maxW. It first shrinks the font (down to minSize), then, only with ellipsis (player names), cuts the
// end with «…». Without ellipsis the text is never cut: as a last resort it is scaled down. fmt wraps the (possibly
// shortened) part into the full line, e.g. name => name + ' перемагає'. Call it again after setText (or pass full).
interface FitOpts { full?: string; fmt?: (s: string) => string; minSize?: number; ellipsis?: boolean }
// fitText keeps its state on the text: the full string, the last shown string and the start font size
export function fitText<T extends Phaser.GameObjects.Text>(t: T & { fullText?: string; fitShown?: string; baseSize?: number }, maxW: number, o: FitOpts = {}) {
  if (!t || !t.style) return t;
  if (o.full != null) t.fullText = o.full; else if (t.fullText == null || t.fitShown !== t.text) t.fullText = t.text;
  const full = String(t.fullText), fmt = o.fmt || (s => s), base = t.baseSize || (t.baseSize = parseFloat(t.style.fontSize as string) || 20);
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
type ArIcon = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;
// z holds the tap zone: it shadows the container's numeric z, which a 2D scene does not use
export type ArBtn = Phaser.GameObjects.Container & { setLabel(s: string): ArBtn; g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; z: Phaser.GameObjects.Zone; draw(fill: number): void; disabled?: boolean; setEnabled(on: boolean): ArBtn };
interface ArBtnOpts { w?: number; h?: number; fill?: number; size?: number; col?: string; icon?: (scene: Phaser.Scene, x: number, y: number) => ArIcon }
export function arBtn(scene: Phaser.Scene, x: number, y: number, label: string, cb: () => void, o: ArBtnOpts = {}) {
  const w = o.w || 240, h = o.h || 60, c = scene.add.container(x, y) as ArBtn, g = scene.add.graphics();
  const draw = (fill: number) => {
    g.clear(); g.fillStyle(AR_INK, 1); g.fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 18); g.fillStyle(fill, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    g.fillStyle(0xffffff, 0.22); g.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, 10, 5); g.lineStyle(5, AR_INK, 1); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  };
  draw(o.fill || AR_GOLD);
  const t = scene.add.text(o.icon ? 16 : 0, 1, label, { fontFamily: FONT, fontSize: o.size || 26, fontStyle: '900', color: o.col || '#1c1420' }).setOrigin(0.5);
  const maxW = w - 28 - (o.icon ? 44 : 0); fitText(t, maxW, { minSize: 12 });
  const z = scene.add.zone(0, 0, w, h + 6).setInteractive({ useHandCursor: true }); c.add([g, t]);
  let ic: ArIcon | null = null, icX = 0;
  if (o.icon) { icX = -t.width * t.scaleX / 2 - 6; ic = o.icon(scene, icX, 0); c.add(ic); }
  // change the label later (e.g. «Чекаємо…»): fits again and keeps the icon next to it
  c.setLabel = (s: string) => { fitText(t, maxW, { full: s, minSize: 12 }); if (ic) { const nx = -t.width * t.scaleX / 2 - 6; ic.x += nx - icX; icX = nx; } return c; };
  c.add(z); c.g = g; c.t = t; c.z = z as ArBtn['z']; c.draw = draw;
  z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); if (c.disabled) return; SFX.unlock(); SFX.play('click'); c.setScale(0.94); scene.time.delayedCall(90, () => { c.setScale(1); cb(); }); });
  const sf = c.setScrollFactor.bind(c); c.setScrollFactor = (a: number, b?: number) => { sf(a, b); c.list.forEach(o2 => (o2 as Phaser.GameObjects.Sprite).setScrollFactor && (o2 as Phaser.GameObjects.Sprite).setScrollFactor(a, b)); return c; };
  // c.disabled, not c.off: off() is the container's EventEmitter method, so c.off was always truthy and every button ignored taps
  c.setEnabled = (on: boolean) => { c.disabled = !on; c.setAlpha(on ? 1 : 0.55); return c; };
  return c;
}
export function arPanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, border = AR_GOLD, fill = AR_PANEL, alpha = 0.95, r = 20, bw = 5) {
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
export function arAvatar(scene: Phaser.Scene, x: number, y: number, r: number, pl: Pick<MatchPlayer, 'name' | 'id' | 'bot'>, into?: Phaser.GameObjects.Container) {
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
export function arStar(scene: Phaser.Scene, x: number, y: number, on: boolean, s = 1) { return scene.add.star(x, y, 5, 6 * s, 14 * s, on ? AR_GOLD : 0x3a3048).setStrokeStyle(3, AR_INK); }
export function makeTrophy(scene: Phaser.Scene) {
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
export function heroHead(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite) {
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
export function winnerCrown(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite, o: { scale?: number; delay?: number } = {}) {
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
export function friendsIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  const g = scene.add.graphics(), kid = (dx: number, dy: number, k: number, body: number) => {
    g.fillStyle(AR_INK, 1); g.fillCircle(x + dx * s, y + (dy - 12) * s * k, 11 * s * k); g.fillRoundedRect(x + (dx - 14 * k) * s, y + (dy + 1) * s, 28 * k * s, 22 * k * s, 9 * k * s);
    g.fillStyle(0xffe0c4, 1); g.fillCircle(x + dx * s, y + (dy - 12) * s * k, 8 * s * k);
    g.fillStyle(body, 1); g.fillRoundedRect(x + (dx - 11 * k) * s, y + (dy + 4) * s, 22 * k * s, 17 * k * s, 7 * k * s);
  };
  kid(10, -4, 0.85, 0xff7fd0); kid(-8, 0, 1, 0xffd23f); return g;
}
export function swordsIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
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
export function arToast(scene: Phaser.Scene, s: string, color = '#ffffff', y = H / 2) {
  const t = fitText(txt(scene, scene.scale.width / 2, y, s, 26, color, 8), scene.scale.width - 40).setDepth(300).setScrollFactor(0).setAlpha(0);
  scene.tweens.add({ targets: t, alpha: 1, y: y - 20, duration: 220, hold: 1700, yoyo: true, onComplete: () => t.destroy() });
  return t;
}
export function arGround(scene: Phaser.Scene, lvl: number, rows = 1) {
  const w = scene.scale.width, T = LVL[lvl].tiles['#'];
  for (let x = 0; x < w + TILE; x += TILE) for (let r = 0; r < rows; r++) scene.add.image(x, H - TILE * (rows - r), r === 0 ? T[0] : T[1]).setOrigin(0).setDisplaySize(TILE, TILE);
}
export function loadArenaThumbs(scene: Phaser.Scene) { for (const a of ARENAS) if (!scene.textures.exists('arena_' + a.lvl)) scene.load.image('arena_' + a.lvl, assetUrl(`assets/arena_${a.lvl}.jpg`)); }
export function thumbImg(scene: Phaser.Scene, lvl: number, x: number, y: number, w: number, h: number, r = 10) {
  if (!scene.textures.exists('arena_' + lvl)) return scene.add.rectangle(x, y, w, h, 0x3a3048);
  const im = scene.add.image(x, y, 'arena_' + lvl).setDisplaySize(w, h);
  const m = scene.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options); m.fillStyle(0xffffff); m.fillRoundedRect(x - w / 2, y - h / 2, w, h, r); im.setMask(m.createGeometryMask());
  return im;
}
// local daily cap for bot-match diamonds (online rewards are capped on the server)
export function botReward(win: boolean) {
  const day = new Date().toISOString().slice(0, 10); let st: { day?: string; got?: number } = {};
  try { st = JSON.parse(store.get('arenaBot') || '{}'); } catch (e) {}
  if (st.day !== day) st = { day, got: 0 };
  const want = win ? AR.BOT_WIN : AR.BOT_LOSS, dia = Math.max(0, Math.min(want, AR.BOT_CAP - st.got!));
  st.got! += dia; store.set('arenaBot', JSON.stringify(st));
  return { dia, capped: dia < want };
}

// MINI[mode] = { name, icon(scene, x, y, s), scene, bot(scene, lvl, hero) } — mode is the server room mode
interface MiniGame { name: string; icon: (scene: Phaser.Scene, x: number, y: number, s?: number) => ArIcon; scene: string; bot: (scene: Phaser.Scene, lvl: number, hero: string) => void; rules?: string }
export const MINI: { [mode: string]: MiniGame } = {};
export const miniOrder = () => Object.keys(MINI);

export function padIcon(scene: Phaser.Scene, x: number, y: number, s = 1, body = 0x7fd0ff) {
  const g = scene.add.graphics();
  g.fillStyle(AR_INK, 1); g.fillRoundedRect(x - 28 * s, y - 16 * s, 56 * s, 32 * s, 14 * s); g.fillStyle(body, 1); g.fillRoundedRect(x - 25 * s, y - 13 * s, 50 * s, 26 * s, 12 * s);
  g.fillStyle(AR_INK, 1); g.fillRect(x - 18 * s, y - 2.5 * s, 14 * s, 5 * s); g.fillRect(x - 13.5 * s, y - 7 * s, 5 * s, 14 * s);
  g.fillStyle(0xe8403a, 1); g.fillCircle(x + 11 * s, y + 3 * s, 4 * s); g.fillStyle(AR_GOLD, 1); g.fillCircle(x + 18 * s, y - 4 * s, 4 * s);
  return g;
}

export function ballIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  const g = scene.add.graphics();
  g.fillStyle(AR_INK, 1); g.fillCircle(x, y, 19 * s); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 15 * s);
  g.fillStyle(AR_INK, 1); g.fillCircle(x, y, 5 * s);
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 0.4; g.fillCircle(x + Math.cos(a) * 12 * s, y + Math.sin(a) * 12 * s, 3.4 * s); }
  return g;
}
