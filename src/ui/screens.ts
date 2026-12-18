// Leaderboard (Records), finale, pause.
import { API, CG, CS, H, HEROES, LEVELS, MEDALS, MEDAL_TIMES, PROG, SECRET_PRE, SFX, SKINS, STATS, TILE, WORLDS, fitW, fmtTime, heroSprite, makeMedalTexture, medalTier, skinPre, store, tg } from '../engine/core';
import { LVL } from '../levels/shared/types';
import { loadWorldArt } from '../levels/shared/art';
import { CTL, bgLayers, button, drawLevelBackdrop, sideInset, stickSetup, topInset, txt } from './ui';
import { FRIENDS } from '../online/coop';
import type { Game } from '../engine/game';

// ---------------- leaderboard ----------------
export class Records extends Phaser.Scene {
  declare listCam: Phaser.Cameras.Scene2D.Camera | null; declare listObjs: Phaser.GameObjects.GameObject[] | null; declare level: number; declare heroId: string; declare scope: string;
  declare bg: Phaser.GameObjects.TileSprite[]; declare hsw: { x: number; y: number } | null; declare listTop: number; declare status: Phaser.GameObjects.Text;
  constructor() { super('records'); }
  init(d: { level?: number; hero?: string; scope?: string }) { this.listCam = null; this.listObjs = null; this.level = (d && d.level) || 1; this.heroId = (d && d.hero) || store.get('hero') || 'sava'; this.scope = (d && d.scope) || 'all'; }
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
    const arrow = (dir: number) => { const nw = wi + dir; if (nw < 0 || nw >= pages) return; const x = w / 2 + dir * half;
      const c = this.add.circle(x, 100 + top, 20, 0x1c1420, 0.6).setStrokeStyle(3, 0xffffff, 0.8).setInteractive({ useHandCursor: true }); txt(this, x + dir, 100 + top, dir > 0 ? '▶\uFE0E' : '◀\uFE0E', 18, '#ffffff', 0);
      c.on('pointerdown', () => { SFX.play('click'); this.scene.restart({ level: LEVELS[nw * 5].id, hero: this.heroId, scope: this.scope }); }); };
    arrow(-1); arrow(1);
    // swipe left/right switches the world
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.hsw = { x: p.x, y: p.y }; });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => { const s0 = this.hsw; this.hsw = null; if (!s0) return; const dx = p.x - s0.x, dy = p.y - s0.y; if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const nw = wi + (dx < 0 ? 1 : -1); if (nw < 0 || nw >= pages) return; SFX.play('click'); this.scene.restart({ level: LEVELS[nw * 5].id, hero: this.heroId, scope: this.scope }); });
    // scope toggle
    [['friends', tr('Друзі')], ['all', tr('Усі')]].forEach(([k, label], i) => {
      const x = w - 150 + i * 92, on = this.scope === k;
      const r = this.add.rectangle(x, 40 + top, 86, 34, on ? 0x9ff6ff : 0x3a2a50, 1).setStrokeStyle(3, 0x1c1420).setInteractive({ useHandCursor: true });
      txt(this, x, 40 + top, label, 17, on ? '#1c1420' : '#ffffff', on ? 0 : 4);
      r.on('pointerdown', () => { if (!on) { SFX.play('click'); this.scene.restart({ level: this.level, hero: this.heroId, scope: k }); } });
    });
    this.listTop = 134 + top;
    this.status = txt(this, w / 2, H / 2, tr('Завантаження…'), 24, '#ffffff', 6);
    makeMedalTexture(this);
    API.board(this.level, this.scope).then(res => this.show((res && res.entries) || [])).catch(() => this.status.setText(tr('Немає зв\u02BCязку з сервером рекордів')));
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart({ level: this.level, hero: this.heroId, scope: this.scope }));
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  show(entries: BoardEntry[]) {
    if (!this.sys || !this.sys.isActive()) return;
    const w = this.scale.width, rowH = 40;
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
      this.add.rectangle(w / 2, y, cw, rowH - 4, e.me ? 0xffd23f : 0x1c1420, e.me ? 0.9 : 0.55).setStrokeStyle(2, e.me ? 0x1c1420 : 0x5a4a6e);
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
    const max = Math.max(0, rows.length * rowH - vh); let sc = 0, d: { y: number; s: number } | null = null;
    if (max > 0) {
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.y > this.listTop && p.y < this.listTop + vh) d = { y: p.y, s: sc }; });
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!d || !p.isDown) return; sc = Phaser.Math.Clamp(d.s - (p.y - d.y), 0, max); cam.setScroll(0, this.listTop + sc); });
      this.input.on('pointerup', () => { d = null; });
      this.input.on('wheel', (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject[], dx: number, dy: number) => { sc = Phaser.Math.Clamp(sc + dy, 0, max); cam.setScroll(0, this.listTop + sc); });
    }
  }
  loadAvatar(e: BoardEntry, x: number, y: number, placeholder: { setVisible(v: boolean): unknown }[]) {
    const url = API.abs(e.avatar) || API.abs(e.photo); if (!url) return;
    const key = 'av_' + e.id;
    const place = () => {
      if (!this.sys || !this.sys.isActive() || !this.textures.exists(key)) return;
      const img = this.add.image(x, y, key); const s = 32 / Math.max(1, Math.min(img.width, img.height)); img.setScale(s);
      const m = this.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options); m.fillStyle(0xffffff); m.fillCircle(x, y, 16); img.setMask(m.createGeometryMask());
      const ring = this.add.circle(x, y, 16).setStrokeStyle(3, 0x1c1420); placeholder.forEach(o => o.setVisible(false));
      if (this.listCam) { this.cameras.main.ignore([img, ring]); this.listObjs!.push(img, ring); }
    };
    if (this.textures.exists(key)) return place();
    this.load.setCORS('anonymous');
    this.load.image(key, url);
    this.load.once('filecomplete-image-' + key, place);
    if (!this.load.isLoading()) this.load.start();
  }
  update(t: number) { this.bg[0].tilePositionX = t * 0.004; this.bg[1].tilePositionX = t * 0.01; this.bg[2].tilePositionX = t * 0.025; }
}

// ---------------- pause ----------------
// ---------------- finale: КІНЕЦЬ ПРИГОДИ ----------------
const FW_COLS = [0xff3d5a, 0xffd23f, 0x3fd27a, 0x4aa8f0, 0xb06aff, 0xff7fd0, 0xff8a2a, 0x7af6ff, 0xffffff, 0xc8f060];
export class Finale extends Phaser.Scene {
  // «Світ N пройдено!»: shown after the last level of every world (and on a tap of the Castle's skin badges);
  // the very last world says «Кінець пригоди»
  declare heroId: string; declare world: number; declare giftPre: string | undefined; declare bd: ReturnType<typeof drawLevelBackdrop>; declare heroes: (Phaser.GameObjects.Sprite & { heroPre?: string; baseY?: number })[];
  constructor() { super('finale'); }
  init(d: { hero?: string; world?: number; gift?: string }) { this.heroId = (d && d.hero) || store.get('hero') || 'sava'; this.world = Math.max(1, Math.min(WORLDS.length, (d && d.world) || 1)); this.giftPre = d && d.gift; }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20), wi = this.world - 1, lv = LEVELS.slice(wi * 5, wi * 5 + 5), boss = lv[lv.length - 1] || LEVELS[4];
    const last = this.world >= WORLDS.length || !LEVELS[(wi + 1) * 5] || !LEVELS[(wi + 1) * 5].ready;
    SFX.playMusic(this, (LVL[boss.id] && LVL[boss.id].music) || 'music_level5');
    this.bd = drawLevelBackdrop(this, boss.id, { ground: 2 });
    if (typeof loadWorldArt === 'function') loadWorldArt(this, [boss.id], () => { if (!this.sys.isActive()) return; this.bd.destroy(); this.bd = drawLevelBackdrop(this, boss.id, { ground: 2 }); });
    this.add.rectangle(0, 0, w, H, 0x1c1420, 0.25).setOrigin(0).setDepth(-50);
    if (!this.textures.exists('spark')) { const g = this.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options); g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 8, 8); g.generateTexture('spark', 8, 8); g.destroy(); }
    const t1 = fitW(txt(this, w / 2, 56 + top, last ? tr('КІНЕЦЬ ПРИГОДИ') : tr('Світ {0} пройдено!', this.world), 52, '#ffd23f', 12), w - 40).setScale(0);
    const sc1 = Math.min(1, (w - 40) / Math.max(1, t1.width)); this.tweens.add({ targets: t1, scale: sc1, duration: 600, ease: 'Back.out' });
    fitW(txt(this, w / 2, 106 + top, (WORLDS[wi] || {}).name || '', 26, '#ffffff', 7), w - 40);
    const stars = lv.reduce((a, L) => a + (PROG.stars[L.id] || 0), 0), med = [0, 0, 0, 0]; for (const L of lv) med[PROG.medals[L.id] || 0]++;
    fitW(txt(this, w / 2, 142 + top, tr('★ {0}/{1}    Годинники: {2} зол. · {3} срібн. · {4} бронз.', stars, lv.length * 3, med[3], med[2], med[1]), 20, '#9ff6ff', 6), w - 40);
    // the reward: world 1 opens the secret skins, they stand in front; other worlds show the team as it is
    const gift = this.world === 1 && PROG.secretSkins, giftSk = this.giftPre && (SKINS[this.heroId] || []).find(k => k.pre === this.giftPre);   // giftSk: the boss gift (worldGift)
    const prize = gift && giftSk ? tr('Нагорода: нові скіни і «{0}»!', giftSk.name) : gift ? tr('Нагорода: нові скіни!') : giftSk ? tr('Нагорода: скін «{0}»!', giftSk.name) : '';
    if (prize) fitW(txt(this, w / 2, 172 + top, prize, 22, '#ffd23f', 6), w - 40);
    const gy = H - TILE * 2, team = gift ? HEROES.filter(h => SECRET_PRE[h.id as keyof typeof SECRET_PRE]) : HEROES, slot = Math.min(210, w / (team.length + 0.6));
    this.heroes = team.map((h, i) => {
      const pre = gift ? SECRET_PRE[h.id as keyof typeof SECRET_PRE] : skinPre(h.id), x = w / 2 + (i - (team.length - 1) / 2) * slot;
      const s: Phaser.GameObjects.Sprite & { heroPre?: string; baseY?: number } = heroSprite(this, x, gy, h.id, pre, CS * (gift ? 1.4 : 1.2));
      const nm = gift ? SKINS[h.id].find(k => k.pre === pre)!.name : h.name;
      fitW(txt(this, x, gy + 32, nm, 18, h.col, 5), slot - 12);
      if (h.id === this.heroId) this.add.ellipse(x, gy, 140, 26, 0xffd23f, 0.45).setDepth(-1);
      s.baseY = gy; return s;
    });
    this.time.addEvent({ delay: 900, loop: true, callback: () => { const s = Phaser.Utils.Array.GetRandom(this.heroes), id = s.heroPre || s.texture.key.replace(/_idle$/, ''); s.play(id + (Math.random() < 0.5 ? '_attack' : '_super')); s.once('animationcomplete', () => s.play(id + '_idle')); this.tweens.add({ targets: s, y: s.baseY! - 46, yoyo: true, duration: 260, ease: 'Quad.out' }); } });
    this.time.addEvent({ delay: 520, loop: true, callback: () => this.firework() }); this.firework(); this.time.delayedCall(250, () => this.firework());
    const bw = Math.min(240, (w - 60) / 2), by = (prize ? 222 : 200) + top;
    button(this, w / 2 - bw / 2 - 10, by, tr('🗺\uFE0E Карта'), () => { SFX.stopMusic(); this.scene.start('map', { hero: this.heroId, page: wi }); }, bw).setDepth(50);
    if (!last) button(this, w / 2 + bw / 2 + 10, by, tr('▶\uFE0E Світ {0}', this.world + 1), () => { SFX.stopMusic(); store.set('mapSel', LEVELS[(wi + 1) * 5].id); this.scene.start('map', { hero: this.heroId, page: wi + 1 }); }, bw).setDepth(50);
    try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart({ hero: this.heroId, world: this.world, gift: this.giftPre }));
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
  update(t: number) { if (this.bd && this.bd.layers) this.bd.layers.forEach((b: Phaser.GameObjects.TileSprite & { par?: number }) => b.tilePositionX = t * (b.par || 0.01) * 0.3); }
}

export class Pause extends Phaser.Scene {
  declare pg: string; declare confirm: boolean;
  constructor() { super('pause'); }
  create() {
    const w = this.scale.width;
    this.add.rectangle(0, 0, w, H, 0x1c1420, 0.6).setOrigin(0).setInteractive();
    const title = txt(this, w / 2, 110, tr('ПАУЗА'), 56, '#ffd23f', 12);
    const resume = () => { SFX.play('click'); this.scene.stop(); this.scene.resume('game'); try { SFX.music && SFX.music.resume(); } catch (e) {} };
    const gs0 = this.scene.get('game') as Game, canCall = typeof FRIENDS !== 'undefined' && API.on() && gs0 && !gs0.coop;
    // pause: Продовжити, Покликати друга, Налаштування, Меню; the settings page holds sound, clock and controls
    let y = canCall ? 200 : 220; const step = 72;
    const main = [title, button(this, w / 2, y, tr('▶\uFE0E Продовжити'), resume, 340, CG ? ['P'] : ['ESC', 'P'])];
    if (canCall) main.push(button(this, w / 2, y += step, tr('🤝\uFE0E Покликати друга'), () => { SFX.play('click'); FRIENDS.open(gs0); }, 340));
    main.push(button(this, w / 2, y += step, tr('⚙\uFE0E Налаштування'), () => page('set'), 340), button(this, w / 2, y += step, tr('🏠\uFE0E Меню'), () => page('conf'), 340));
    // settings
    const snd = button(this, w / 2, 200, SFX.on ? tr('🔊\uFE0E Звук: увімк') : tr('🔇\uFE0E Звук: вимк'), () => {
      SFX.toggle(); (snd.list[1] as Phaser.GameObjects.Text).setText(SFX.on ? tr('🔊\uFE0E Звук: увімк') : tr('🔇\uFE0E Звук: вимк')); snd.setScale(1);
      if (SFX.on) { const gs = this.scene.get('game') as Game; SFX.playMusic(gs, (gs.LV && gs.LV.music) || 'music_level1'); } }, 400);
    const clk = () => store.get('clock') !== '0';
    const cb = button(this, w / 2, 272, clk() ? tr('⏱\uFE0E Годинник: увімк') : tr('⏱\uFE0E Годинник: вимк'), () => {
      store.set('clock', clk() ? '0' : '1'); (cb.list[1] as Phaser.GameObjects.Text).setText(clk() ? tr('⏱\uFE0E Годинник: увімк') : tr('⏱\uFE0E Годинник: вимк'));
      const gs = this.scene.get('game') as Game; gs.clockTxt && gs.clockTxt.setVisible(clk()); }, 400);
    const ctlL = () => CTL.stick() ? tr('🕹\uFE0E Керування: джойстик') : tr('🕹\uFE0E Керування: кнопки');
    const cc = button(this, w / 2, 344, ctlL(), () => {
      store.set('ctl', CTL.stick() ? 'buttons' : 'stick'); (cc.list[1] as Phaser.GameObjects.Text).setText(ctlL()); STATS.push({ type: 'ctl', result: CTL.stick() ? 'stick' : 'buttons' });
      const gs = this.scene.get('game') as Game; if (gs && gs.ui) { if (gs.stickG) { gs.stickG.destroy(); gs.stickG = null; } stickSetup(gs, gs.ui, gs.btn); gs.layoutUI(); } }, 400);
    const set = [txt(this, w / 2, 110, tr('НАЛАШТУВАННЯ'), 46, '#ffd23f', 11), snd, cb, cc, button(this, w / 2, 430, tr('◀\uFE0E Назад'), () => page('main'), 260)];
    // «are you sure?» before leaving the level: «Ні» goes back to the pause menu, «Так» exits as before
    const pg = this.add.graphics(); pg.fillStyle(0x2c2238, 0.97); pg.fillRoundedRect(w / 2 - 240, 170, 480, 230, 22); pg.lineStyle(5, 0xffd23f, 1); pg.strokeRoundedRect(w / 2 - 240, 170, 480, 230, 22);
    const conf = [pg, txt(this, w / 2, 235, tr('Вийти?'), 44, '#ffd23f', 10),
      button(this, w / 2 - 110, 330, tr('✓ Так'), () => { this.scene.stop(); (this.scene.get('game') as Game).toMenu(); }, 190),
      button(this, w / 2 + 110, 330, tr('✕ Ні'), () => page('main'), 190)];
    const vis = (o: Phaser.GameObjects.Components.Visible & { list?: Phaser.GameObjects.GameObject[] }, on: boolean) => { o.setVisible(on); if (o.list && o.list[2] && o.list[2].input) o.list[2].input.enabled = on; };
    const page = (n: string, quiet?: boolean) => { if (!quiet) SFX.play('click'); this.pg = n; main.forEach(o => vis(o, n === 'main')); set.forEach(o => vis(o, n === 'set')); conf.forEach(o => vis(o, n === 'conf')); this.confirm = n === 'conf'; };
    page('main', true);
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => { if (this.pg !== 'main') page('main'); else if (CG) resume(); });   // outside CrazyGames the «Продовжити» button takes Esc itself
  }
}
