// «Кубічні історії»: mini-games for two (football, tennis). The menu of the games; each game registers itself in MINI
// from its own file. Online play goes through the arena lobby and rooms (ArenaLobby with d.mode, server/minigame.go).
'use strict';
// MINI[mode] = { name, icon(scene, x, y, s), scene, bot(scene, lvl, hero) } — mode is the server room mode
interface MiniGame { name: string; icon: (scene: any, x: number, y: number, s?: number) => any; scene: string; bot: (scene: any, lvl: number, hero: string) => void; rules?: string }
const MINI: { [mode: string]: MiniGame } = {};
const miniOrder = () => Object.keys(MINI);

function ballIcon(scene: Phaser.Scene, x: number, y: number, s = 1) {
  const g = scene.add.graphics();
  g.fillStyle(AR_INK, 1); g.fillCircle(x, y, 19 * s); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 15 * s);
  g.fillStyle(AR_INK, 1); g.fillCircle(x, y, 5 * s);
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 0.4; g.fillCircle(x + Math.cos(a) * 12 * s, y + Math.sin(a) * 12 * s, 3.4 * s); }
  return g;
}

function padIcon(scene: Phaser.Scene, x: number, y: number, s = 1, body = 0x7fd0ff) {
  const g = scene.add.graphics();
  g.fillStyle(AR_INK, 1); g.fillRoundedRect(x - 28 * s, y - 16 * s, 56 * s, 32 * s, 14 * s); g.fillStyle(body, 1); g.fillRoundedRect(x - 25 * s, y - 13 * s, 50 * s, 26 * s, 12 * s);
  g.fillStyle(AR_INK, 1); g.fillRect(x - 18 * s, y - 2.5 * s, 14 * s, 5 * s); g.fillRect(x - 13.5 * s, y - 7 * s, 5 * s, 14 * s);
  g.fillStyle(0xe8403a, 1); g.fillCircle(x + 11 * s, y + 3 * s, 4 * s); g.fillStyle(AR_GOLD, 1); g.fillCircle(x + 18 * s, y - 4 * s, 4 * s);
  return g;
}

class MiniMenu extends Phaser.Scene {
  declare lvl: number; declare hero: string; declare bd: LevelBackdrop; declare sel: string; declare busy: boolean;
  declare cards: { mode: string; x: number; g: Phaser.GameObjects.Graphics; ic: any; nm: any }[]; declare dims: { cw: number; ch: number; cy: number }; declare invB: any; declare quickB: any;
  constructor() { super('miniMenu'); }
  preload() { this.lvl = +store.get('arenaLvl')! || 1; if (!ARENAS.some(a => a.lvl === this.lvl)) this.lvl = 1; loadWorldArt(this, [this.lvl]); }
  create() {
    const w = this.scale.width, top = Math.max(0, topInset() - 20);
    SFX.playMusic(this, 'music_menu');
    this.hero = store.get('hero') || 'sava'; if (!HEROES.some(h => h.id === this.hero)) this.hero = 'sava';
    this.bd = levelBackdrop(this, this.lvl, { ground: 1, shade: 0.3 });
    padIcon(this, w / 2 - 166, 44 + top, 1.1); txt(this, w / 2 + 14, 44 + top, tr('МІНІ-ІГРИ'), 48, '#ffd23f', 11);
    txt(this, 30, 44 + top, '◀︎', 34, '#ffffff', 7).setOrigin(0, 0.5);
    this.add.zone(44, 44 + top, 80, 70).setInteractive({ useHandCursor: true }).on('pointerdown', () => { SFX.play('click'); this.scene.start('home'); });
    const modes = miniOrder();
    this.sel = modes.includes(store.get('miniSel')!) ? store.get('miniSel')! : modes[0];
    const cw = Math.min(260, (w - 80) / Math.max(1, modes.length) - 20), ch = 200, cy = 100 + top;
    this.cards = modes.map((mode, i) => {
      const G = MINI[mode], x = w / 2 + (i - (modes.length - 1) / 2) * (cw + 24), g = this.add.graphics();
      const ic = G.icon(this, x, cy + 86, 1.6), nm = fitText(txt(this, x, cy + 170, G.name, 26, '#ffffff', 6), cw - 20);
      const z = this.add.zone(x, cy + ch / 2, cw, ch).setInteractive({ useHandCursor: true });
      z.on('pointerup', (p: Phaser.Input.Pointer) => { if (p.getDistance() > 12) return; SFX.play('click'); this.sel = mode; store.set('miniSel', mode); this.draw(); });
      return { mode, x, g, ic, nm };
    });
    this.dims = { cw, ch, cy };
    this.draw();
    if (!modes.length) txt(this, w / 2, cy + 90, '…', 40, '#ffffff', 6);
    const online = API.on() && !!ME && !!(tg && tg.initData), by = H - 60;
    const bw = Math.min(250, (w - 60) / 3 - 16);
    this.invB = arBtn(this, w / 2 - bw - 16, by, tr('Запросити друга'), () => this.invite(), { w: bw, h: 64, size: bw < 230 ? 20 : 24, fill: AR_GOLD });
    this.quickB = arBtn(this, w / 2, by, tr('Швидка гра'), () => this.quick(), { w: bw, h: 64, size: bw < 230 ? 20 : 24, fill: 0x7fd0ff });
    arBtn(this, w / 2 + bw + 16, by, tr('З ботом'), () => this.vsBot(), { w: bw, h: 64, size: bw < 230 ? 20 : 24, fill: 0xc9c0dc });
    if (!online || !modes.length) { this.quickB.setEnabled(false); this.invB.setEnabled(false); }
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart());
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }
  draw() {
    const { cw, ch, cy } = this.dims;
    for (const c of this.cards) {
      const on = c.mode === this.sel, x = c.x - cw / 2; c.g.clear();
      c.g.fillStyle(AR_INK, 0.6); c.g.fillRoundedRect(x + 4, cy + 6, cw, ch, 18); c.g.fillStyle(on ? 0x5a4520 : AR_CARD, 1); c.g.fillRoundedRect(x, cy, cw, ch, 18);
      c.g.lineStyle(on ? 6 : 3, on ? AR_GOLD : 0x8a7aa0, 1); c.g.strokeRoundedRect(x, cy, cw, ch, 18);
      c.nm.setColor(on ? '#ffd23f' : '#ffffff');
    }
  }
  invite() {
    if (!this.sel || this.busy) return; this.busy = true; this.invB.setLabel(tr('Створюю…'));
    API.call('/api/arena/room', { method: 'POST', body: JSON.stringify({ arena: this.lvl, hero: this.hero, pre: skinPre(this.hero), mode: this.sel }) }).then(r => {
      this.busy = false; if (this.sys.isActive()) this.scene.start('arenaLobby', { room: r.room, mode: this.sel, lvl: this.lvl, hero: this.hero, host: true });
    }).catch(() => { this.busy = false; if (this.sys.isActive()) { this.invB.setLabel(tr('Запросити друга')); arToast(this, tr('Немає звʼязку з сервером'), '#ff9a8a'); } });
  }
  quick() { if (this.sel) this.scene.start('arenaLobby', { quick: true, mode: this.sel, lvl: this.lvl, hero: this.hero }); }
  vsBot() { if (this.sel) MINI[this.sel].bot(this, this.lvl, this.hero); }
  update(t: number) { this.bd.update(t); }
}
game.scene.add('miniMenu', MiniMenu);
