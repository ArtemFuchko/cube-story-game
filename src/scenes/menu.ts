// Main screen (Home), hero choice (Menu), world map (WorldMap).
import { API, CG, CS, FONT, H, HEROES, LEVELS, MEDALS, PROG, SECRET_PRE, SFX, SHOP, SKINS, TILE, WORLDS, ensureSkin, fitW, fmtTime, heroSprite, loadSheet, makeHangerTexture, makeLockTexture, makeMedalTexture, saveProg, setSkin, skinOpen, skinPre, skinReady, skinStill, store } from '../engine/core';
import { loadWorldArt } from '../levels/shared/art';
import { bgLayers, button, cornerButtons, drawLevelBackdrop, levelBackdrop, sideInset, topInset, txt } from '../ui/ui';
import type { LevelBackdrop } from '../ui/ui';
import { MINI, arBtn, fitText, friendsIcon, miniOrder, padIcon, swordsIcon } from '../online/kit';
import type { ArDrag } from '../online/net';
import { COOP, FRIENDS } from '../online/coop';
import type { Skin } from '../engine/core';

// ---------------- main screen: your hero + «Продовжити» where you stopped ----------------
// the furthest open level (the one to continue), or the last level when everything is beaten
// «Продовжити»: the furthest open level; once that one is beaten too, the level played last (e.g. replaying 19 for a better time)
function continueLevel() {
  let L = LEVELS[0]; for (const x of LEVELS) if (x.ready && x.id <= PROG.unlocked) L = x;
  if (PROG.stars[L.id]) { const lid = +store.get('lastLv')!, last = LEVELS.find(x => x.id === lid && x.ready && x.id <= PROG.unlocked); if (last) return last; }
  return L;
}
export class Home extends Phaser.Scene {
  declare going: boolean; declare bd: LevelBackdrop; declare walletTxt: GemText;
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
    heroSprite(this, hx, gy, h.id, skinPre(h.id), CS * 1.45);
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
    const pb = button(this, cx, cy + 34, tr('▶\uFE0E Продовжити'), play, 300, ['ENTER']);
    this.tweens.add({ targets: pb, scale: 1.05, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    button(this, cx, cy + 120, tr('🗺\uFE0E Карта'), () => { if (this.going) return; SFX.play('click'); this.scene.start('map', { hero: h.id }); }, 200, ['M']);
    if (typeof FRIENDS !== 'undefined' && API.on() && typeof arBtn === 'function') arBtn(this, 112 + si, H - 46, tr('Друзі'), () => { SFX.play('click'); FRIENDS.open(null); }, { w: 190, h: 56, size: 26, fill: 0x7fd0ff, icon: (sc, x, y) => friendsIcon(sc, x - 2, y + 2, 0.9) });
    if (typeof arBtn === 'function') arBtn(this, w - 112 - si, H - 46, tr('Арена'), () => { if (this.going) return; this.going = true; this.scene.start('arenaMenu'); }, { w: 190, h: 56, size: 26, icon: (sc, x, y) => swordsIcon(sc, x - 4, y, 0.42) });
    if (typeof MINI !== 'undefined' && miniOrder().length) arBtn(this, w - 112 - si, H - 116, tr('Міні-ігри'), () => { if (this.going) return; this.going = true; this.scene.start('miniMenu'); }, { w: 190, h: 56, size: 24, fill: 0x7fd0ff, icon: (sc, x, y) => padIcon(sc, x - 4, y, 0.6, 0xffffff) });
  }
  update(t: number) { this.bd.update(t); }
}

// ---------------- menu: choose a hero ----------------
interface HeroCard { h: (typeof HEROES)[number]; ring: Phaser.GameObjects.Ellipse; spr: ReturnType<typeof heroSprite>; nm: Phaser.GameObjects.Text; sup: Phaser.GameObjects.Text; hg?: Phaser.GameObjects.Image; hz?: Phaser.GameObjects.Zone; picking?: boolean }
export class Menu extends Phaser.Scene {
  declare keepIdx: number | null; declare wardrobe: Phaser.GameObjects.GameObject[] | null; declare snapTw: Phaser.Tweens.Tween | null; declare picked: boolean; declare buying: boolean;
  declare drag: { x0: number; y0: number; s0: number; t0: number; moved: boolean; lx: number; lt: number; v: number } | null;
  declare bg: Phaser.GameObjects.TileSprite[]; declare sp: number; declare idx: number; declare scrollX: number; declare heroSprites: { [id: string]: ReturnType<typeof heroSprite> }; declare cards: HeroCard[];
  declare arrows: { t: Phaser.GameObjects.Text; z: Phaser.GameObjects.Zone }[]; declare dots: Phaser.GameObjects.Arc[]; declare walletTxt: GemText; declare arenaBtn: ReturnType<typeof arBtn>; declare wardrobeHero: HeroCard['h'];
  declare wdScroll: number | null; declare wdTop: Phaser.Cameras.Scene2D.Camera | null; declare topSet: Set<Phaser.GameObjects.GameObject>; declare wdCam: Phaser.Cameras.Scene2D.Camera | null; declare wdCleanup: (() => void) | null;
  constructor() { super('menu'); }
  init(d: { idx?: number }) { this.keepIdx = d && d.idx != null ? d.idx : null; this.wardrobe = null; this.drag = null; this.snapTw = null; this.picked = false; }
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
      const card: HeroCard = { h, ring, spr, nm, sup };
      // wardrobe: a hanger next to the name, only for heroes that have skins (on top of the carousel for input)
      if (SKINS[h.id]) {
        card.hg = this.add.image(0, y - 207, 'hanger').setScale(0.46);
        this.tweens.add({ targets: card.hg, scale: 0.5, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
        card.hz = this.add.zone(0, y - 207, 64, 64).setInteractive({ useHandCursor: true });
        card.hz.on('pointerdown', (ptr: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); if (this.picked) return; SFX.unlock(); SFX.play('click'); this.openWardrobe(h); });
      }
      return card;
    });
    // arrows ‹ › and dots
    const arrow = (dir: number) => {
      const ax = dir < 0 ? 40 : w - 40, t = txt(this, ax, y - 110, dir < 0 ? '‹' : '›', 74, '#ffd23f', 10);
      const z = this.add.zone(ax, y - 110, 80, 130).setInteractive({ useHandCursor: true });
      z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); if (this.wardrobe || this.picked) return; SFX.unlock(); SFX.play('click'); this.snapTo(this.idx + dir); });
      return { t, z };
    };
    this.arrows = [arrow(-1), arrow(1)];
    this.dots = HEROES.map((h, i) => this.add.circle(w / 2 + (i - (HEROES.length - 1) / 2) * 26, H - 24, 8, 0xffffff, 1).setStrokeStyle(4, 0x1c1420));
    // drag: only when the press is not on another interactive object (hanger, arrows, wardrobe overlay)
    this.drag = null;
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.wardrobe || this.picked || (over && over.length)) return;
      if (this.snapTw) { this.snapTw.stop(); this.snapTw = null; }
      this.drag = { x0: ptr.x, y0: ptr.y, s0: this.scrollX, t0: ptr.downTime || this.time.now, moved: false, lx: ptr.x, lt: this.time.now, v: 0 };
    });
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      const d = this.drag; if (!d || !ptr.isDown) return;
      const dx = ptr.x - d.x0; if (Math.abs(dx) > 10) d.moved = true;
      const max = (HEROES.length - 1) * SP; let sx = d.s0 - dx;
      if (sx < 0) sx *= 0.35; else if (sx > max) sx = max + (sx - max) * 0.35;   // rubber band at the ends
      this.scrollX = sx; const now = this.time.now; if (now > d.lt) { d.v = (ptr.x - d.lx) / (now - d.lt); d.lx = ptr.x; d.lt = now; }
    });
    const up = (ptr: Phaser.Input.Pointer) => {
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
    this.walletTxt = gemAmount(this, w - 20, 28 + top, PROG.wallet, 26, '#ffffff', 0, 'right');
    cornerButtons(this, top);
    if (typeof FRIENDS !== 'undefined' && API.on() && typeof arBtn === 'function') arBtn(this, 112, H - 46, tr('Друзі'), () => { if (this.picked || this.wardrobe) return; SFX.play('click'); FRIENDS.open(null); }, { w: 190, h: 56, size: 26, fill: 0x7fd0ff, icon: (sc, x, y) => friendsIcon(sc, x - 2, y + 2, 0.9) });
    // «Арена» (PvP, online/arena.ts): all arenas are open from the start
    if (typeof arBtn === 'function') this.arenaBtn = arBtn(this, w - 112, H - 46, tr('Арена'), () => { if (this.picked || this.wardrobe) return; this.picked = true; store.set('hero', HEROES[this.idx].id); this.scene.start('arenaMenu'); }, { w: 190, h: 56, size: 26, icon: (sc, x, y) => swordsIcon(sc, x - 4, y, 0.42) });
    if (typeof MINI !== 'undefined' && miniOrder().length) arBtn(this, w - 112, H - 116, tr('Міні-ігри'), () => { if (this.picked || this.wardrobe) return; this.picked = true; store.set('hero', HEROES[this.idx].id); this.scene.start('miniMenu'); }, { w: 190, h: 56, size: 24, fill: 0x7fd0ff, icon: (sc, x, y) => padIcon(sc, x - 4, y, 0.6, 0xffffff) });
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
        c.hg.setPosition(hx, hy).setAlpha(near ? 1 : 0).setVisible(near); c.hz!.setPosition(hx, hy); if (c.hz!.input) c.hz!.input.enabled = near && !this.wardrobe;
      }
    });
    const cur = Phaser.Math.Clamp(Math.round(this.scrollX / SP), 0, n - 1);
    this.dots.forEach((dt, i) => dt.setFillStyle(i === cur ? 0xffd23f : 0xffffff, i === cur ? 1 : 0.6).setScale(i === cur ? 1.25 : 1));
    this.arrows[0].t.setAlpha(this.scrollX > SP * 0.3 ? 1 : 0.25); this.arrows[1].t.setAlpha(this.scrollX < (n - 1.3) * SP ? 1 : 0.25);
  }
  snapTo(i: number) {
    i = Phaser.Math.Clamp(i, 0, HEROES.length - 1); this.idx = i;
    if (this.snapTw) this.snapTw.stop();
    this.snapTw = this.tweens.add({ targets: this, scrollX: i * this.sp, duration: 260, ease: 'Cubic.out', onComplete: () => { this.snapTw = null; } });
  }
  tapAt(px: number, py: number) {
    const w = this.scale.width, y = H - TILE * 1.5;
    if (py < y - 260 || py > y + 30) return;
    const i = Math.round((px - w / 2 + this.scrollX) / this.sp);
    if (i < 0 || i >= HEROES.length || Math.abs(px - (w / 2 + i * this.sp - this.scrollX)) > this.sp * 0.45) return;
    if (i === this.idx && Math.abs(this.scrollX - i * this.sp) < 12) this.pick(i);
    else { SFX.unlock(); SFX.play('click'); this.snapTo(i); }
  }
  pick(i: number) {
    if (this.picked || this.wardrobe) return; this.picked = true;
    const c = this.cards[i], h = c.h; SFX.unlock(); SFX.play('click'); store.set('hero', h.id);
    c.picking = true; c.spr.play(c.spr.heroPre + '_attack'); c.ring.setFillStyle(0xffd23f, 0.8);
    this.time.delayedCall(320, () => this.scene.start('home'));
  }
  update(t: number) { this.bg[0].tilePositionX = t * 0.004; this.bg[1].tilePositionX = t * 0.01; this.bg[2].tilePositionX = t * 0.025; if (this.cards) this.layoutCards(); }
  openWardrobe(h: HeroCard['h']) {
    if (this.wardrobeHero !== h) this.wdScroll = null;   // reopening the same hero (after buying / picking) keeps the scroll
    this.closeWardrobe(); this.wardrobeHero = h;
    const w = this.scale.width, skins = SKINS[h.id]; if (!skins) return;
    const objs: Phaser.GameObjects.GameObject[] = this.wardrobe = [];
    const gemCard = (sk: Skin) => !skinOpen(sk) && SHOP.gemPrice(sk) > 0;   // first skin: Stars or diamonds, two buttons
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
    const pz = this.add.zone(w / 2, pTop + pH / 2, tw + 60, pH).setInteractive().setDepth(201); pz.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => ev && ev.stopPropagation());
    objs.push(panel, pz, txt(this, w / 2, pTop + 38, tr('Скіни: ') + h.name, 32, h.col, 8).setDepth(202));
    if (secretHint) objs.push(txt(this, w / 2, pTop + pH - 32, tr('Секретний скін можна відкрити безкоштовно: переможи Темного лицаря'), 16, '#c9bede', 5).setDepth(202));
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
      const s0 = CS * 1.05 * Math.max(0.72, k), spr = this.add.sprite(cx, sy, h.id + '_idle').setOrigin(0.5, 335 / 350).setScale(s0).setDepth(203).play(h.id + '_idle');
      // the worn skin moves; the others are stills (a whole skin for every card would take hundreds of MB of video memory)
      const still = sk.pre !== h.id && !sel && !skinReady(this, sk.pre) && skinStill(this, sk.pre, (key, f) => { if (spr.active) { spr.anims.stop(); spr.setTexture(key, f).setScale(s0 * 2).setVisible(true); } });
      if (still) spr.setVisible(false);
      else if (sk.pre !== h.id) { spr.setVisible(skinReady(this, sk.pre)); ensureSkin(this, sk.pre, () => { if (spr.active) { spr.setTexture(sk.pre + '_idle'); spr.play(sk.pre + '_idle'); spr.setVisible(true); } }); }
      const fit = (t: Phaser.GameObjects.Text, max: number) => { if (t.width > max) t.setScale(max / t.width); return t; };
      objs.push(spr, fit(txt(this, cx, py + lift + (buy || gc ? 90 : 100), sk.name, 22, open ? '#ffffff' : '#e6def2', 6).setDepth(203), cw - 10));
      const lock = () => this.add.image(cx + cw / 2 - 24 * Math.max(0.8, k), py - ch / 2 + 74, 'lock').setScale(0.72 * Math.max(0.8, k)).setDepth(204);
      if (gc) {   // «⭐ 5» Купити (Telegram Stars) + «◆ 300» За діаманти
        const bw = Math.min(164, cw - 16);
        objs.push(lock(), ...(SHOP.price(sk.pre) ? this.priceTag(cx, py - ch / 2 + 26, SHOP.price(sk.pre)) : []));
        if (buy) objs.push(...this.buyButton(cx, py + 112, h, sk, spr, bw));
        else objs.push(fit(txt(this, cx, py + 112, sk.paid ? (CG ? '' : tr('Купити можна в Telegram')) : tr('Переможи Темного лицаря'), 15, '#ffd23f', 4).setDepth(203), cw - 12));
        objs.push(...this.gemButton(cx, py + 158, h, sk, bw));
      } else if (buy) objs.push(lock(), ...this.priceTag(cx, py - ch / 2 + 26, SHOP.price(sk.pre)), ...this.buyButton(cx, py + 132, h, sk, spr, Math.min(164, cw - 16)));
      else if (!open && sk.paid) objs.push(lock(), ...(SHOP.price(sk.pre) ? this.priceTag(cx, py - ch / 2 + 26, SHOP.price(sk.pre)) : []), fit(txt(this, cx, py + 128, CG ? '' : tr('Купити можна в Telegram'), 15, '#ffd23f', 4).setDepth(203), cw - 12));
      else if (!open) objs.push(lock(), fit(txt(this, cx, py + 128, tr('Переможи Темного лицаря'), 15, '#ffd23f', 4).setDepth(203), cw - 12));
      else if (sel) objs.push(txt(this, cx, py + 128, tr('✓ Обрано'), 18, '#ffd23f', 5).setDepth(203));
      const z = this.add.zone(cx, py, cw, ch).setInteractive({ useHandCursor: open }).setDepth(205);
      z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => ev && ev.stopPropagation());
      z.on('pointerup', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => {   // on release, so a sideways drag through the row doesn't pick a skin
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
    xz.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); if (this.buying) return; SFX.play('click'); this.closeWardrobe(); });
    objs.push(xb, xz);
  }
  equipSkin(h: HeroCard['h'], sk: Skin) {
    setSkin(h.id, sk.id);
    const ms = this.heroSprites[h.id]; const swap = () => { if (ms.active) { ms.heroPre = sk.pre; ms.setTexture(sk.pre + '_idle'); ms.play(sk.pre + '_attack'); ms.once('animationcomplete', () => ms.play(sk.pre + '_idle')); } };
    if (sk.pre === h.id) swap(); else ensureSkin(this, sk.pre, swap);
  }
  // «⭐ 25»: a Telegram Stars price pill at the top of a card
  priceTag(x: number, y: number, price: number) {
    const t = this.add.text(0, 0, String(price), { fontFamily: FONT, fontSize: 24, fontStyle: '900', color: '#1c1420' }).setOrigin(0, 0.5).setDepth(207);
    const bw = t.width + 56, g = this.add.graphics().setDepth(206);
    g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - bw / 2 + 3, y - 17 + 4, bw, 34, 17);
    g.fillStyle(0xfff3c0, 1); g.fillRoundedRect(x - bw / 2, y - 17, bw, 34, 17); g.lineStyle(3, 0x1c1420, 1); g.strokeRoundedRect(x - bw / 2, y - 17, bw, 34, 17);
    const st = this.add.star(x - bw / 2 + 22, y, 5, 6, 13, 0xffb400).setStrokeStyle(2.5, 0x1c1420).setDepth(207);
    t.setPosition(x - bw / 2 + 40, y + 1);
    return [g, st, t];
  }
  buyButton(x: number, y: number, h: HeroCard['h'], sk: Skin, spr: Phaser.GameObjects.Sprite, bw = 164) {
    const bh = 44, g = this.add.graphics().setDepth(206);
    const draw = (col: number, dy: number) => { g.clear(); g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - bw / 2 + 3, y - bh / 2 + 5, bw, bh, 14); g.fillStyle(col, 1); g.fillRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); g.lineStyle(4, 0x1c1420, 1); g.strokeRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); };
    draw(0xffd23f, 0);
    const t = this.add.text(x, y + 1, tr('Купити'), { fontFamily: FONT, fontSize: bw < 130 ? 20 : 24, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5).setDepth(207);
    const z = this.add.zone(x, y, bw, bh + 10).setInteractive({ useHandCursor: true }).setDepth(208);
    z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => ev && ev.stopPropagation());
    z.on('pointerup', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => {   // on release: a drag through the scrolling row must not buy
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
  // «◆ 300 / За діаманти»: unlock a skin for the client-side diamond wallet; dimmed when it is not enough
  gemButton(x: number, y: number, h: HeroCard['h'], sk: Skin, bw = 164) {
    const price = SHOP.gemPrice(sk), can = PROG.wallet >= price, bh = 48, g = this.add.graphics().setDepth(206);
    const draw = (col: number, dy: number) => { g.clear(); g.fillStyle(0x1c1420, 1); g.fillRoundedRect(x - bw / 2 + 3, y - bh / 2 + 5, bw, bh, 14); g.fillStyle(col, 1); g.fillRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); g.lineStyle(4, 0x1c1420, 1); g.strokeRoundedRect(x - bw / 2, y - bh / 2 + dy, bw, bh, 14); };
    draw(can ? 0x6fe6ff : 0x5d5670, 0);
    const fit = (t: Phaser.GameObjects.Text, max: number) => { if (t.width > max) t.setScale(max / t.width); return t; };
    const t1 = fit(this.add.text(x, y - 11, tr('За діаманти'), { fontFamily: FONT, fontSize: 15, fontStyle: '900', color: can ? '#1c1420' : '#c9c0dc' }).setOrigin(0.5).setDepth(207), bw - 14);
    // the price: the blue diamond picture + number
    const t2 = this.add.text(x, y + 10, String(price), { fontFamily: FONT, fontSize: bw < 130 ? 20 : 22, fontStyle: '900', color: can ? '#1c1420' : '#a99fbd' }).setOrigin(0.5).setDepth(207);
    const gi = this.add.image(0, y + 10, 'diamond').setScale(0.3).setDepth(207); if (!can) gi.setAlpha(0.6);
    { const tot = 22 + 4 + t2.width; gi.setX(x - tot / 2 + 11); t2.setX(x - tot / 2 + 26 + t2.width / 2); }
    if (!can) g.setAlpha(0.85);
    const z = this.add.zone(x, y, bw, bh + 6).setInteractive({ useHandCursor: can }).setDepth(208);
    z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => ev && ev.stopPropagation());
    z.on('pointerup', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => {
      ev && ev.stopPropagation();
      if (this.buying || p.getDistance() > 12) return;   // a drag through the scrolling row, not a tap
      SFX.unlock();
      if (PROG.wallet < price) { SFX.play('hurt'); this.tweens.add({ targets: [g, t1, t2, gi], x: '+=5', duration: 60, yoyo: true, repeat: 2 }); return; }
      SFX.play('click'); this.gemConfirm(h, sk, price);
    });
    return [g, t1, t2, gi, z];
  }
  gemConfirm(h: HeroCard['h'], sk: Skin, price: number) {
    const w = this.scale.width, objs: Phaser.GameObjects.GameObject[] = [], D = 230; this.buying = true;
    const close = () => { objs.forEach(o => o.destroy()); this.buying = false; };
    const bl = this.add.rectangle(0, 0, w, H, 0x1c1420, 0.6).setOrigin(0).setInteractive().setDepth(D);
    bl.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); });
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
    const btn = (bx: number, label: string, col: number, cb: () => void) => {
      const bw = 150, bh = 52, g = this.add.graphics().setDepth(D + 2), by = py + ph - 52;
      const draw = (dy: number) => { g.clear(); g.fillStyle(0x1c1420, 1); g.fillRoundedRect(bx - bw / 2 + 3, by - bh / 2 + 5, bw, bh, 14); g.fillStyle(col, 1); g.fillRoundedRect(bx - bw / 2, by - bh / 2 + dy, bw, bh, 14); g.lineStyle(4, 0x1c1420, 1); g.strokeRoundedRect(bx - bw / 2, by - bh / 2 + dy, bw, bh, 14); };
      draw(0);
      const t = this.add.text(bx, by + 1, label, { fontFamily: FONT, fontSize: 26, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5).setDepth(D + 3);
      const z = this.add.zone(bx, by, bw, bh + 8).setInteractive({ useHandCursor: true }).setDepth(D + 4);
      z.on('pointerdown', (p: Phaser.Input.Pointer, lx: number, ly: number, ev: Phaser.Types.Input.EventData) => { ev && ev.stopPropagation(); draw(3); t.setY(by + 4); cb(); });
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
  onTop(list: Phaser.GameObjects.GameObject[]) {
    if (!this.wdCam) return;
    if (!this.wdTop) { this.wdTop = this.cameras.add(0, 0, this.scale.width, H); this.topSet = new Set(); }
    list.forEach(o => this.topSet.add(o));
    this.wdTop.ignore(this.children.list.filter(o => !this.topSet.has(o))); this.cameras.main.ignore(list); this.wdCam.ignore(list);
  }
  wardrobeToast(s: string, color: string) {
    const t = txt(this, this.scale.width / 2, H / 2, s, 28, color, 9).setDepth(220).setAlpha(0); this.onTop([t]);
    this.tweens.add({ targets: t, alpha: 1, y: H / 2 - 20, duration: 220, hold: 1600, yoyo: true, onComplete: () => t.destroy() });
  }
  // a long row of skins: the cards live on their own camera over the panel and scroll with a finger drag / mouse wheel;
  // soft ◀ ▶ chevrons on the edges show there is more
  wardrobeScroll(objs: Phaser.GameObjects.GameObject[], before: Set<Phaser.GameObjects.GameObject>, cw: number, gap: number, rowW: number, tw: number, pTop: number, pH: number, selIdx: number) {
    const w = this.scale.width, vx = w / 2 - tw / 2 - 8, vy = pTop + 64, vw = tw + 16, vh = pH - 70, max = rowW - tw;
    const cards = this.children.list.filter(o => !before.has(o));
    const cam = this.cameras.add(vx, vy, vw, vh).setScroll(vx, vy);
    cam.ignore(this.children.list.filter(o => !cards.includes(o))); this.cameras.main.ignore(cards);
    let sc = this.wdScroll != null ? this.wdScroll : Phaser.Math.Clamp(selIdx * (cw + gap) - tw / 2 + cw / 2, 0, max), d: ArDrag | null = null;
    const chev = this.add.graphics().setDepth(209); objs.push(chev); this.cameras.main.ignore(chev);   // drawn by the card camera, on top of the cards
    const set = (v: number) => { sc = this.wdScroll = Phaser.Math.Clamp(v, 0, max); cam.setScroll(vx + sc, vy);
      chev.clear(); for (const [on, x, dir] of [[sc > 2, vx + sc + 18, -1], [sc < max - 2, vx + sc + vw - 18, 1]] as [boolean, number, number][]) if (on) {
        const y = vy + vh / 2; chev.fillStyle(0x1c1420, 0.75); chev.fillCircle(x, y, 20); chev.fillStyle(0xffd23f, 1); chev.fillTriangle(x + dir * 9, y, x - dir * 5, y - 10, x - dir * 5, y + 10); } };
    set(sc);
    // the cards swallow pointerdown/up, so the drag is read from pointermove alone (downX = where the finger landed)
    const move = (p: Phaser.Input.Pointer) => {
      if (!p.isDown) { d = null; return; }
      if (!d || d.t !== p.downTime) { d = p.downX > vx && p.downX < vx + vw && p.downY > vy && p.downY < vy + vh ? { t: p.downTime, x: p.downX, s: sc } : { t: p.downTime, off: true }; }
      if (!d.off && Math.abs(p.x - d.x) > 10) set(d.s - (p.x - d.x));
    };
    const wheel = (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject[], dx: number, dy: number) => set(sc + (Math.abs(dx) > Math.abs(dy) ? dx : dy));
    this.input.on('pointermove', move); this.input.on('wheel', wheel);
    this.wdCam = cam;
    this.wdCleanup = () => { this.input.off('pointermove', move); this.input.off('wheel', wheel); this.cameras.remove(cam); this.wdCam = null; if (this.wdTop) { this.cameras.remove(this.wdTop); this.wdTop = null; } };
  }
  closeWardrobe() { if (this.wdCleanup) { this.wdCleanup(); this.wdCleanup = null; } if (this.wardrobe) { this.wardrobe.forEach(o => o.destroy()); this.wardrobe = null; } }
}

// a number with the real blue diamond in front (kids tell diamonds from ⭐ Stars by the picture, not by a ◆ sign)
type GemText = Phaser.GameObjects.Text & { gemIcon: Phaser.GameObjects.Image; setAmount(v: number): GemText };
function gemAmount(scene: Phaser.Scene, x: number, y: number, n: number, size: number, color: string, depth = 0, align = 'center') {
  const t = txt(scene, 0, y, String(n), size, color, Math.max(4, size / 4)).setOrigin(0, 0.5).setDepth(depth) as GemText;
  const ic = scene.add.image(0, y, 'diamond').setScale(size / 64).setDepth(depth), iw = size * 1.05, tot = iw + 6 + t.width;
  const left = align === 'right' ? x - tot : align === 'left' ? x : x - tot / 2;
  ic.setX(left + iw / 2); t.setX(left + iw + 6);
  t.gemIcon = ic; t.setAmount = (v: number) => { t.setText(String(v)); if (align === 'right') { const tt = iw + 6 + t.width; ic.setX(x - tt + iw / 2); t.setX(x - tt + iw + 6); } return t; };
  return t;
}

// ---------------- world map ----------------
export class WorldMap extends Phaser.Scene {
  declare heroId: string; declare pageReq: number | null; declare selI: number; declare page: number; declare bd: LevelBackdrop; declare sw: { x: number; y: number } | null;
  declare pts: { x: number; y: number }[]; declare selRing: Phaser.GameObjects.Arc; declare locked: boolean; declare playB: ReturnType<typeof button>; declare hero: ReturnType<typeof heroSprite>; declare heroTw: Phaser.Tweens.Tween; declare going: boolean;
  constructor() { super('map'); }
  init(d: { hero?: string; page?: number }) { this.heroId = (d && d.hero) || store.get('hero') || 'sava'; this.pageReq = d && d.page != null ? d.page : null; }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20);
    SFX.playMusic(this, 'music_menu');
    // worlds of 5 levels each, one page per world; a world opens when the last level of the previous one is beaten
    const isOpen = (L: { id: number; ready: boolean } | undefined) => L && L.ready && L.id <= PROG.unlocked;
    const lastOpen = LEVELS.reduce((a, L, i) => (isOpen(L) ? i : a), 0), si = LEVELS.findIndex(L => L.id === +store.get('mapSel')!);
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
    const arrow = (x: number, dir: number) => {
      const c = this.add.circle(x, 300, 30, 0x1c1420, 0.55).setStrokeStyle(4, 0xffffff, 0.8).setInteractive({ useHandCursor: true }).setDepth(5);
      txt(this, x + dir * 2, 300, dir > 0 ? '▶\uFE0E' : '◀\uFE0E', 26, '#ffffff', 0).setDepth(6);
      c.on('pointerdown', () => { SFX.play('click'); this.scene.restart({ hero: this.heroId, page: page + dir }); });
    };
    const sx = sideInset();
    // swipe left/right anywhere on the map flips the world page (the arrows stay too)
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => { this.sw = { x: ptr.x, y: ptr.y }; });
    this.input.on('pointerup', (ptr: Phaser.Input.Pointer) => {
      const s0 = this.sw; this.sw = null; if (!s0 || this.going) return;
      const dx = ptr.x - s0.x, dy = ptr.y - s0.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const np = page + (dx < 0 ? 1 : -1); if (np < 0 || np >= pages) return;
      SFX.play('click'); this.scene.restart({ hero: this.heroId, page: np });
    });
    if (page > 0) arrow(34 + sx, -1);
    if (page < pages - 1) arrow(w - 34 - sx, 1);
    // path
    const n = lv.length, x0 = (page > 0 ? 140 : 120) + sx, x1 = w - (page < pages - 1 ? 150 : 110) - sx, pts: { x: number; y: number }[] = this.pts = [];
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
      // the boss gives the next world's skin: its head over the boss level, so the player sees what to fight for
      const gift = boss && page > 0 && L.ready ? (SKINS[this.heroId] || []).find(sk => sk.world === page + 2) : null;
      if (gift) { this.headBadge(p.x, p.y - 122, gift.pre, skinOpen(gift)); txt(this, p.x - 20, p.y - 142, '🎁\uFE0E', 18, '#ffffff', 4); }
      if (!L.ready) txt(this, p.x, p.y + 98, tr('Скоро'), 17, '#ffd23f', 5);
      else {
        for (let q = 0; q < 3; q++) this.add.star(p.x - 30 + q * 30, p.y - 64, 5, 7, 15, q < st ? 0xffd23f : 0x3a3048).setStrokeStyle(3, 0x1c1420);
        if (PROG.times[L.id]) txt(this, p.x, p.y + 96, '⏱\uFE0E ' + fmtTime(PROG.times[L.id]), 18, '#ffe9a0', 5);
        if (PROG.medals[L.id]) { makeMedalTexture(this); this.add.image(p.x + 54, p.y + 95, MEDALS[PROG.medals[L.id] as keyof typeof MEDALS].key).setScale(0.3); }
      }
      if (open) {
        c.setInteractive({ useHandCursor: true });
        this.tweens.add({ targets: c, scale: 1.08, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });
        // first tap picks the level (hero walks there, the world behind changes), a tap on the picked one plays it
        c.on('pointerdown', () => { SFX.play('click'); if (this.selI === i) this.play(); else this.select(i); });
      }
    });
    if (locked) {
      const pn = txt(this, w / 2, 92 + top, tr('🔒\uFE0E Пройди світ {0}, щоб відкрити', page), 22, '#ffffff', 7).setDepth(10);
      fitW(pn, w - 140);
    }
    if (page === 0) this.skinBadges(pts[4]);
    this.locked = locked;
    if (API.on()) button(this, w - 130, H - 52, tr('🏆\uFE0E Рекорди'), () => { SFX.play('click'); this.scene.start('records', { level: LEVELS[this.selI].id, hero: this.heroId, from: 'map' }); }, 220);
    else txt(this, w - 20, H - 40, tr('Таблиця рекордів скоро'), 18, '#ffe9a0', 5).setOrigin(1, 0.5);
    this.playB = button(this, Math.min(w / 2, w - 390), H - 52, tr('Грати ▶\uFE0E'), () => { SFX.play('click'); this.play(); }, 200, ['ENTER']);
    if (API.on() && typeof COOP !== 'undefined') { const cb = button(this, 130, H - 52, tr('🤝\uFE0E Разом'), () => { if (this.locked) return; SFX.play('click'); COOP.menu(this, LEVELS[this.selI].id, this.heroId); }, 200); if (this.locked) cb.setAlpha(0.4); }
    const cur = pts[this.selI];
    this.hero = heroSprite(this, cur.x + 70, cur.y + 46, this.heroId, skinPre(this.heroId), CS * 0.8).setVisible(!locked);
    if (locked) this.playB.setAlpha(0.4);
    this.select(this.selI, true);
    if (this.input.keyboard) {
      const step = (dir: number) => { for (let j = this.selI + dir; j >= p0 && j < p0 + n; j += dir) if (isOpen(LEVELS[j])) return this.select(j); };
      this.input.keyboard.on('keydown-LEFT', () => step(-1)); this.input.keyboard.on('keydown-RIGHT', () => step(1));
    }
    this.going = false;
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart());
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  // a round badge with a skin's head; open = false: greyed with a lock. Returns the background circle (it can take taps).
  headBadge(x: number, y: number, pre: string, open: boolean) {
    const bg = this.add.circle(x, y, 23, open ? 0xffd23f : 0x3a3048).setStrokeStyle(4, 0x1c1420), k = pre + '_idle';
    const put = (key: string, f: number) => {
      if (!bg.active || !this.textures.exists(key)) return;   // bg: gone when the scene restarted before the still came
      const fr = this.textures.getFrame(key, f), hx = fr.width * 0.505, hy = fr.height * 0.43, hs = fr.height * 0.36;   // the head sits here in every idle frame
      const img = this.add.image(x, y, key, f).setOrigin(hx / fr.width, hy / fr.height).setCrop(hx - hs / 2, hy - hs / 2, hs, hs).setScale(46 / hs);
      const mk = this.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options); mk.fillStyle(0xffffff); mk.fillCircle(x, y, 21); img.setMask(mk.createGeometryMask());
      if (!open) img.setTint(0x6a6280);
      this.add.circle(x, y, 23).setStrokeStyle(4, 0x1c1420);
      if (!open) txt(this, x + 16, y + 16, '🔒\uFE0E', 14, '#ffffff', 4);
    };
    const man = this.cache.json.get('man') || {};
    if (this.textures.exists(k)) put(k, 0);
    else if (!skinStill(this, pre, put) && man[k]) { loadSheet(this, k, man[k], () => put(k, 0)); if (!this.load.isLoading()) this.load.start(); }
    return bg;
  }
  // over the Castle: the secret skins this level unlocks (a lock until it is beaten); after the win a tap replays the finale
  skinBadges(cp: { x: number; y: number }) {
    const won = !!PROG.stars[5], pres = Object.values(SECRET_PRE), y = cp.y - 122;
    pres.forEach((pre, q) => {
      const x = cp.x + (q - (pres.length - 1) / 2) * 52;
      const bg = this.headBadge(x, y, pre, won);
      if (won) { bg.setInteractive({ useHandCursor: true }); bg.on('pointerdown', () => { SFX.play('click'); this.scene.start('finale', { hero: this.heroId, world: 1 }); }); }
    });
  }
  select(i: number, instant?: boolean) {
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
  update(t: number) { this.bd.update(t); }
}
