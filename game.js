// Кубічні історії: гра. Phaser 3, assets baked from the clip rigs (2d-video/tools/bake).
'use strict';
const tg = window.Telegram && window.Telegram.WebApp;
try { tg.ready(); tg.expand(); if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); if (tg.isVersionAtLeast && tg.isVersionAtLeast('8.0') && tg.requestFullscreen && /Android|iPhone|iPad/i.test(navigator.userAgent)) tg.requestFullscreen(); } catch (e) {}

const VER = (document.currentScript && document.currentScript.src.split('v=')[1]) || Date.now();
const H = 540, TILE = 48, ROWS = 12, WORLD_H = ROWS * TILE;
const FONT = 'Rubik, "Arial Black", Arial, sans-serif';
const CS = 0.56;                       // character scale (baked texture -> world)
const GRAV = 1500, JUMP = 820, RUN = 270;
const SUPER_MAX = 6, HEARTS = 5;
const HEROES = [
  { id: 'sava', name: 'Сава', col: '#7fd0ff', superName: 'Удар по землі' },
  { id: 'ilya', name: 'Ілюша', col: '#9fd8ff', superName: 'Блискавки' },
  { id: 'alisa', name: 'Аліса', col: '#ff7fd0', superName: 'Звукова хвиля' },
];
// texture-space bodies: [x, y, w, h] inside one frame
const MOBS = {
  zombie: { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 2, speed: 55 },
  skeleton: { tex: 'skeleton_walk', body: [70, 170, 75, 175], hp: 2, speed: 75 },
  spider: { tex: 'spider_walk', body: [95, 90, 150, 82], hp: 1, speed: 110 },
  mutant: { tex: 'mutant_walk', body: [140, 140, 105, 308], hp: 5, speed: 45 },
};
const store = {
  get(k) { try { return localStorage.getItem('csg_' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('csg_' + k, v); } catch (e) {} try { tg && tg.CloudStorage && tg.CloudStorage.setItem(k, String(v)); } catch (e) {} },
};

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
      case 'alisa': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f * 1.01, 0.22, 'triangle', 0.1, i * 0.07)); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, 0.18, 'square', 0.08, i * 0.13)); break;
      case 'click': this.tone(660, 660, 0.05, 'square', 0.06); break;
    }
  },
  playMusic(scene, key) {
    this.stopMusic(); if (!this.on || !scene.cache.audio.exists(key)) return;
    try { this.music = scene.sound.add(key, { loop: true, volume: 0.35 }); this.music.play(); } catch (e) {}
  },
  stopMusic() { try { this.music && this.music.stop(); } catch (e) {} this.music = null; },
  toggle() { this.on = !this.on; store.set('sound', this.on ? '1' : '0'); if (!this.on) this.stopMusic(); },
};
['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, () => SFX.unlock(), { passive: true }));

// ---------------- level 1: Зомбі-село ----------------
function buildLevel1() {
  const W = 130, G = 9; // ground surface row
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const ents = [];
  const ground = (a, b, top = G) => { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) grid[y][x] = '#'; };
  const pool = (a, b, ch) => { for (let x = a; x <= b; x++) for (let y = G + 1; y < ROWS; y++) grid[y][x] = ch; };
  const plat = (a, b, row, ch = '=') => { for (let x = a; x <= b; x++) grid[row][x] = ch; };
  const ent = (type, x, row = G) => ents.push({ type, x, row });
  ground(0, 15); ent('start', 3); ent('d', 6, 7); ent('d', 7, 7); ent('d', 8, 7); ent('zombie', 13);
  ground(19, 35); plat(23, 26, 6); ent('d', 24, 5); ent('d', 25, 5); ent('spider', 30); ent('zombie', 34);
  pool(36, 38, 'L');
  ground(39, 56); ent('check', 41); plat(47, 48, 8, 'S'); plat(48, 48, 7, 'S'); ent('d', 48, 5); ent('skeleton', 45); ent('zombie', 53);
  pool(57, 61, 'W'); plat(58, 60, 7);  ent('d', 59, 6);
  ground(62, 81); ent('check', 63); ent('spider', 67); ent('d', 70, 7); ent('d', 71, 7); ent('spider', 73); ent('mutant', 77);
  ground(85, 104); plat(87, 89, 7); plat(91, 93, 5); ent('d', 92, 4); ent('d', 93, 4); ent('d', 88, 6); ent('zombie', 90); ent('skeleton', 99);
  pool(105, 107, 'L');
  ground(108, 129); ent('check', 109); ent('zombie', 114); ent('skeleton', 118); ent('mutant', 122); ent('end', 127);
  return { W, grid, ents, name: 'Зомбі-село' };
}

// ---------------- boot ----------------
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    const w = this.scale.width;
    const bar = this.add.rectangle(w / 2 - 150, H / 2, 0, 16, 0xffd23f).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, H / 2, 304, 20).setStrokeStyle(3, 0xffd23f);
    this.add.text(w / 2, H / 2 - 50, 'Кубічні історії', { fontFamily: FONT, fontSize: 36, color: '#ffd23f', fontStyle: '900' }).setOrigin(0.5);
    this.load.on('progress', p => bar.width = 300 * p);
    this.load.json('man', 'assets/manifest.json?v=' + VER);
    this.load.on('loaderror', () => {});
    for (const m of ['menu', 'level1']) this.load.audio('music_' + m, [`music/${m}.mp3?v=${VER}`]);
    this.load.once('filecomplete-json-man', () => {
      const man = this.cache.json.get('man');
      for (const k in man) {
        const m = man[k];
        if (m.frames > 1 || /_(idle|run|jump|attack|hurt|super|walk)$/.test(k)) this.load.spritesheet(k, `assets/${k}.png?v=${VER}`, { frameWidth: m.fw, frameHeight: m.fh });
        else this.load.image(k, `assets/${k}.png?v=${VER}`);
      }
    });
  }
  create() {
    const A = (key, tex, rate, rep = -1, frames) => this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep });
    for (const h of HEROES) {
      A(h.id + '_idle', h.id + '_idle', 5); A(h.id + '_run', h.id + '_run', 14);
      A(h.id + '_up', h.id + '_jump', 1, 0, [0]); A(h.id + '_down', h.id + '_jump', 1, 0, [1]);
      A(h.id + '_attack', h.id + '_attack', 18, 0); A(h.id + '_hurt', h.id + '_hurt', 1, 0);
      A(h.id + '_super', h.id + '_super', 5, 0);
    }
    for (const k in MOBS) A(k + '_walk', MOBS[k].tex, k === 'spider' ? 12 : 8);
    A('lava', 'tile_lava', 6); A('water', 'tile_water', 6); A('bolt', 'bolt', 18); A('waves', 'waves', 12);
    A('chicken', 'chicken', 3);
    const go = () => this.scene.start('menu');
    if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('900 20px Rubik'), new Promise(r => setTimeout(r, 1500))]).then(go, go); else go();
  }
}

function txt(scene, x, y, s, size, color = '#ffffff', stroke = 8) {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: size, fontStyle: '900', color, stroke: '#1c1420', strokeThickness: stroke, align: 'center' }).setOrigin(0.5);
}
function topInset() {
  try { const k = H / Math.max(1, window.innerHeight); return Math.min(70, (((tg.safeAreaInset && tg.safeAreaInset.top) || 0) + ((tg.contentSafeAreaInset && tg.contentSafeAreaInset.top) || 0)) * k); } catch (e) { return 0; }
}
function button(scene, x, y, label, cb, w = 240) {
  const c = scene.add.container(x, y), g = scene.add.graphics();
  g.fillStyle(0x1c1420, 1); g.fillRoundedRect(-w / 2 + 4, -28 + 6, w, 60, 18); g.fillStyle(0xffd23f, 1); g.fillRoundedRect(-w / 2, -30, w, 60, 18); g.lineStyle(5, 0x1c1420, 1); g.strokeRoundedRect(-w / 2, -30, w, 60, 18);
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: 28, fontStyle: '900', color: '#1c1420' }).setOrigin(0.5);
  const z = scene.add.zone(0, 0, w, 64).setInteractive({ useHandCursor: true }); c.add([g, t, z]);
  z.on('pointerdown', () => { c.setScale(0.94); scene.time.delayedCall(90, () => { c.setScale(1); cb(); }); });
  return c;
}
function bgLayers(scene) {
  const w = scene.scale.width;
  return [scene.add.tileSprite(0, 0, w, H, 'bg_sky').setOrigin(0).setScrollFactor(0),
    scene.add.tileSprite(0, 0, w, H, 'bg_hills').setOrigin(0).setScrollFactor(0),
    scene.add.tileSprite(0, -70, w, H, 'bg_village').setOrigin(0).setScrollFactor(0)];
}

// ---------------- menu: choose a hero ----------------
class Menu extends Phaser.Scene {
  constructor() { super('menu'); }
  create() {
    const w = this.scale.width;
    this.bg = bgLayers(this);
    for (let x = 0; x < w + TILE; x += TILE) { this.add.image(x, H - TILE * 1.5, 'tile_grass').setOrigin(0).setDisplaySize(TILE, TILE); this.add.image(x, H - TILE * 0.5, 'tile_dirt').setOrigin(0).setDisplaySize(TILE, TILE); }
    const top = Math.max(0, topInset() - 20);
    txt(this, w / 2, 56 + top, 'КУБІЧНІ ІСТОРІЇ', 54, '#ffd23f', 12);
    txt(this, w / 2, 112 + top, 'Обери героя', 30, '#ffffff', 8);
    const onResize = () => this.time.delayedCall(50, () => this.scene.restart());
    this.scale.on('resize', onResize); this.events.once('shutdown', () => this.scale.off('resize', onResize));
    const last = store.get('hero');
    HEROES.forEach((h, i) => {
      const x = w / 2 + (i - 1) * Math.min(260, w / 3.3), y = H - TILE * 1.5;
      const ring = this.add.ellipse(x, y, 150, 30, 0xffffff, h.id === last ? 0.55 : 0.25);
      const spr = this.add.sprite(x, y, h.id + '_idle').setOrigin(0.5, 335 / 350).setScale(CS * 1.25).play(h.id + '_idle');
      txt(this, x, y - 205, h.name, 32, h.col, 8);
      txt(this, x, y - 172, h.superName, 17, '#ffffff', 5);
      const zone = this.add.zone(x, y - 100, 200, 260).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => spr.setScale(CS * 1.35)); zone.on('pointerout', () => spr.setScale(CS * 1.25));
      zone.on('pointerdown', () => { SFX.unlock(); SFX.play('click'); store.set('hero', h.id); spr.play(h.id + '_attack'); ring.setFillStyle(0xffd23f, 0.8); this.time.delayedCall(320, () => this.scene.start('game', { hero: h.id })); });
    });
    this.input.keyboard && this.input.keyboard.on('keydown-ENTER', () => this.scene.start('game', { hero: last || 'sava' }));
  }
  update(t) { this.bg[0].tilePositionX = t * 0.004; this.bg[1].tilePositionX = t * 0.01; this.bg[2].tilePositionX = t * 0.025; }
}

// ---------------- the level ----------------
class Game extends Phaser.Scene {
  constructor() { super('game'); }
  init(d) { this.heroId = d.hero || 'sava'; }
  create() {
    const L = this.L = buildLevel1();
    this.physics.world.gravity.y = GRAV;
    this.physics.world.setBounds(0, 0, L.W * TILE, WORLD_H + 400);
    this.bg = bgLayers(this);
    // tiles
    this.solids = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < L.W; x++) {
      const c = L.grid[y][x], px = x * TILE, py = y * TILE;
      if (c === '#') { const top = y === 0 || L.grid[y - 1][x] !== '#'; this.solids.create(px + TILE / 2, py + TILE / 2, top ? 'tile_grass' : 'tile_dirt').setDisplaySize(TILE, TILE).refreshBody(); }
      else if (c === '=' || c === 'S') this.solids.create(px + TILE / 2, py + TILE / 2, c === '=' ? 'tile_plank' : 'tile_stone').setDisplaySize(TILE, TILE).refreshBody();
      else if (c === 'L' || c === 'W') {
        const top = L.grid[y - 1][x] !== c;
        const s = this.add.sprite(px + TILE / 2, py + TILE / 2 + (top ? 10 : 0), c === 'L' ? 'tile_lava' : 'tile_water').setDisplaySize(TILE, TILE).setDepth(5);
        if (top) s.play(c === 'L' ? 'lava' : 'water'); else s.setFrame(0);
        if (top) { const hz = this.hazards.create(px + TILE / 2, py + TILE / 2 + 22, null).setVisible(false); hz.body.setSize(TILE, TILE); hz.kind = c; }
      }
    }
    // entities
    this.mobs = this.physics.add.group(); this.dias = this.physics.add.staticGroup(); this.checks = [];
    let start = { x: 3 * TILE, y: 9 * TILE };
    for (const e of L.ents) {
      const x = e.x * TILE + TILE / 2, y = e.row * TILE;
      if (e.type === 'start') start = { x, y };
      else if (e.type === 'd') { const d = this.dias.create(x, y + TILE / 2, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); this.tweens.add({ targets: d, y: d.y - 6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' }); }
      else if (e.type === 'check') { const f = this.add.sprite(x, y, 'flag', 0).setOrigin(80 / 150, 250 / 260).setScale(0.42).setDepth(2); this.checks.push({ x, y, f, on: false }); }
      else if (e.type === 'end') { this.endX = x; this.chicken = this.add.sprite(x, y + 2, 'chicken').setOrigin(0.5, 280 / 300).setScale(0.55).play('chicken').setDepth(3); txt(this, x, y - 100, 'Врятуй курочку!', 18, '#ffd23f', 5).setDepth(3); }
      else if (MOBS[e.type]) this.spawnMob(e.type, x, y);
    }
    this.spawn = { ...start };
    // hero
    const p = this.player = this.physics.add.sprite(start.x, start.y - 10, this.heroId + '_idle').setOrigin(0.5, 335 / 350).setScale(CS).setDepth(10);
    p.body.setSize(60, 195).setOffset(175, 140); p.setCollideWorldBounds(false);
    p.play(this.heroId + '_idle'); p.facing = 1; p.attacking = 0; p.hurtT = 0; p.inv = 0; p.superT = 0;
    this.physics.add.collider(p, this.solids);
    this.physics.add.collider(this.mobs, this.solids);
    this.physics.add.overlap(p, this.dias, (pl, d) => { d.destroy(); this.gems++; this.hud(); this.sparkle(d.x, d.y); SFX.play('gem'); });
    this.physics.add.overlap(p, this.hazards, () => this.fallOut(true));
    this.physics.add.overlap(p, this.mobs, (pl, m) => { if (m.alive) this.hurt(m.x < p.x ? 1 : -1); });
    // camera
    const cam = this.cameras.main; cam.setBounds(0, 0, L.W * TILE, WORLD_H); cam.startFollow(p, true, 0.12, 0.1, 0, 60); cam.setDeadzone(80, 120);
    // state
    this.hearts = HEARTS; this.gems = 0; this.charge = 0; this.won = false;
    this.buildUI();
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W,J,K,X,C,Z') : null;
    this.q = {};
    if (this.input.keyboard) for (const [k, a] of [['J', 'attack'], ['X', 'attack'], ['Z', 'attack'], ['K', 'super'], ['C', 'super'], ['SPACE', 'jump'], ['UP', 'jump'], ['W', 'jump']]) this.input.keyboard.on('keydown-' + k, () => this.q[a] = true);
    this.scale.on('resize', this.layoutUI, this); this.events.once('shutdown', () => this.scale.off('resize', this.layoutUI, this));
    this.cameras.main.fadeIn(300);
    this.banner(L.name);
    SFX.playMusic(this, 'music_level1');
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.pauseGame());
    this.game.events.on('hidden', this.autoPause, this); this.events.once('shutdown', () => this.game.events.off('hidden', this.autoPause, this));
  }
  spawnMob(type, x, y) {
    const M = MOBS[type], m = this.mobs.create(x, y - 4, M.tex).setOrigin(0.5, 1).setScale(CS).setDepth(8);
    const fh = this.textures.get(M.tex).get(0).height; m.setOrigin(0.5, (M.body[1] + M.body[3]) / fh);
    m.body.setSize(M.body[2], M.body[3]).setOffset(M.body[0], M.body[1]);
    m.type = type; m.hp = M.hp; m.dir = -1; m.alive = true; m.stun = 0; m.speed = M.speed; m.homeX = x;
    m.play(type + '_walk'); m.anims.setProgress(Math.random());
    return m;
  }
  // ---------- UI ----------
  buildUI() {
    this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.heartImgs = []; for (let i = 0; i < HEARTS; i++) { const h = this.add.image(26 + i * 34, 28, 'heart', 0).setScale(0.5); this.heartImgs.push(h); this.ui.add(h); }
    this.gemIcon = this.add.image(0, 28, 'diamond').setScale(0.34); this.gemTxt = txt(this, 0, 28, '0', 24, '#ffffff', 6).setOrigin(0, 0.5);
    this.ui.add([this.gemIcon, this.gemTxt]);
    this.input.addPointer(3);
    this.btn = {};
    const mk = (id, label, r, col = 0x1c1420) => {
      const c = this.add.container(0, 0); const g = this.add.circle(0, 0, r, col, 0.38).setStrokeStyle(4, 0xffffff, 0.7);
      const t = txt(this, 0, 0, label, r * 0.62, '#ffffff', 5); c.add([g, t]); c.r = r; c.bg = g; c.label = t; this.ui.add(c); this.btn[id] = c; return c;
    };
    mk('left', '◀\uFE0E', 46); mk('right', '▶\uFE0E', 46); mk('jump', '▲', 50); mk('attack', '⚔\uFE0E', 50); mk('super', '★', 44, 0x3a2a50);
    this.superRing = this.add.graphics(); this.ui.add(this.superRing);
    this.pauseBtn = txt(this, 0, 28, '☰', 30, '#ffffff', 6).setInteractive({ useHandCursor: true }); this.ui.add(this.pauseBtn);
    this.pauseBtn.on('pointerdown', (ptr, lx, ly, ev) => { ev && ev.stopPropagation(); this.pauseGame(); });
    this.layoutUI(); this.hud();
  }
  layoutUI() {
    const w = this.scale.width, b = this.btn;
    const top = topInset(); this.heartImgs.forEach(h => h.y = 28 + top);
    this.bg.forEach(s => s.setSize(w, H));
    b.left.setPosition(70, H - 70); b.right.setPosition(180, H - 70);
    b.attack.setPosition(w - 75, H - 75); b.jump.setPosition(w - 190, H - 62); b.super.setPosition(w - 95, H - 190);
    this.gemIcon.setPosition(26 + HEARTS * 34 + 14, 28 + top); this.gemTxt.setPosition(26 + HEARTS * 34 + 32, 28 + top);
    this.pauseBtn.setPosition(w - 30, 28 + top);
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
    const st = { left: false, right: false, jump: false, attack: false, super: false };
    for (const ptr of this.input.manager.pointers) {
      if (!ptr.isDown) continue;
      for (const id in this.btn) { const b = this.btn[id]; if (Phaser.Math.Distance.Between(ptr.x, ptr.y, b.x, b.y) < b.r + 22) st[id] = true; }
    }
    for (const id in this.btn) this.btn[id].setScale(st[id] ? 0.9 : 1);
    return st;
  }
  // ---------- loop ----------
  update(time, dt) {
    const cam = this.cameras.main;
    this.bg[0].tilePositionX = cam.scrollX * 0.05; this.bg[1].tilePositionX = cam.scrollX * 0.2; this.bg[2].tilePositionX = cam.scrollX * 0.45;
    const p = this.player; if (!p.active) return;
    const T = this.readTouch(), K = this.keys;
    const kd = k => K && K[k] && K[k].isDown;
    const left = T.left || kd('LEFT') || kd('A'), right = T.right || kd('RIGHT') || kd('D');
    const q = this.q; this.q = {};
    const jumpHeldKey = kd('UP') || kd('W') || kd('SPACE');
    const jump = T.jump || jumpHeldKey || q.jump, attack = T.attack || q.attack, sup = T.super || q.super;
    if (q.jump) this.jumpHeld = false; if (q.attack) this.attackHeld = false; if (q.super) this.superHeld = false;
    const onGround = p.body.blocked.down || p.body.touching.down;
    p.inv = Math.max(0, p.inv - dt); p.setAlpha(p.inv > 0 && Math.floor(time / 80) % 2 ? 0.45 : 1);
    if (this.won) { p.setVelocityX(0); return; }
    if (p.hurtT > 0) { p.hurtT -= dt; }
    else if (p.superT > 0) { p.superT -= dt; p.setVelocityX(0); }
    else {
      const vx = (right ? 1 : 0) - (left ? 1 : 0);
      p.setVelocityX(vx * RUN * (p.attacking > 0 && onGround ? 0.35 : 1));
      if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
      if (jump && onGround && !this.jumpHeld) { p.setVelocityY(-JUMP); this.jumpHeld = true; SFX.play('jump'); this.puff(p.x, p.y); }
      if (!jump) { this.jumpHeld = false; if (p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85); }
      if (attack && !this.attackHeld && p.attacking <= 0) this.swing();
      this.attackHeld = attack;
      if (sup && !this.superHeld && this.charge >= SUPER_MAX) this.doSuper();
      this.superHeld = sup;
    }
    // attack window
    if (p.attacking > 0) { p.attacking -= dt; const ph = 1 - p.attacking / 260; if (ph > 0.3 && ph < 0.85) this.hitScan(); }
    // animation
    const id = this.heroId, cur = p.anims.currentAnim && p.anims.currentAnim.key;
    let want;
    if (p.superT > 0) want = id + '_super'; else if (p.hurtT > 0) want = id + '_hurt'; else if (p.attacking > 0) want = id + '_attack';
    else if (!onGround) want = p.body.velocity.y < 0 ? id + '_up' : id + '_down'; else want = Math.abs(p.body.velocity.x) > 10 ? id + '_run' : id + '_idle';
    if (cur !== want) p.play(want);
    // falls
    if (p.y > WORLD_H + 60) this.fallOut(false);
    // checkpoints
    for (const c of this.checks) if (!c.on && p.x > c.x - 10) { c.on = true; c.f.setFrame(1); SFX.play('check'); this.spawn = { x: c.x, y: c.y }; this.banner('Збережено!', 18); this.hearts = Math.max(this.hearts, 3); this.hud(); }
    if (this.endX && p.x > this.endX - 30 && !this.won) this.win();
    this.updateMobs(dt);
  }
  updateMobs(dt) {
    const cam = this.cameras.main, vx0 = cam.scrollX - 200, vx1 = cam.scrollX + this.scale.width + 200;
    for (const m of this.mobs.getChildren()) {
      if (!m.alive) continue;
      const active = m.x > vx0 && m.x < vx1; if (!active) { m.setVelocityX(0); continue; }
      if (m.stun > 0) { m.stun -= dt; continue; }
      // turn at walls and ledges
      const ahead = m.x + m.dir * (m.body.width / 2 + 6), foot = m.body.bottom + 6;
      const tx = Math.floor(ahead / TILE), ty = Math.floor(foot / TILE);
      const row = this.L.grid[ty], solidBelow = row && (row[tx] === '#' || row[tx] === '=' || row[tx] === 'S');
      if ((m.body.blocked.left && m.dir < 0) || (m.body.blocked.right && m.dir > 0) || (m.body.blocked.down && !solidBelow)) m.dir *= -1;
      // chase a bit when hero is near
      const dx = this.player.x - m.x; if (Math.abs(dx) < 260 && Math.abs(this.player.y - m.y) < 120 && solidBelow) m.dir = Math.sign(dx) || m.dir;
      m.setVelocityX(m.dir * m.speed); m.setFlipX(m.dir < 0);
    }
  }
  swing() { SFX.play('swing'); const p = this.player; p.attacking = 260; p.hitSet = new Set(); p.play(this.heroId + '_attack', true); }
  hitScan() {
    const p = this.player, reach = this.heroId === 'ilya' ? 120 : 100;
    const r = new Phaser.Geom.Rectangle(p.facing > 0 ? p.x - 10 : p.x - reach, p.y - 130, reach + 10, 130);
    for (const m of this.mobs.getChildren()) {
      if (!m.alive || p.hitSet.has(m)) continue;
      const b = m.body; if (Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height))) {
        p.hitSet.add(m); this.damage(m, 1, p.facing); this.charge = Math.min(SUPER_MAX, this.charge + 1); this.hud();
        if (this.charge === SUPER_MAX) SFX.play('ready'), this.tweens.add({ targets: this.btn.super, scale: 1.25, yoyo: true, duration: 160, repeat: 2 });
      }
    }
  }
  damage(m, n, dir) {
    SFX.play('hit');
    m.hp -= n; m.stun = 260; m.setVelocity(dir * 180, -220); m.setTintFill(0xffffff); this.time.delayedCall(110, () => m.active && m.clearTint());
    const bx = m.x, by = m.body.y + m.body.height * 0.4; const s = this.add.image(bx, by, 'burst').setScale(0.25).setDepth(20); this.tweens.add({ targets: s, scale: 0.5, alpha: 0, duration: 220, onComplete: () => s.destroy() });
    if (m.hp <= 0) this.kill(m, dir);
  }
  kill(m, dir) {
    SFX.play('kill');
    m.alive = false; m.body.enable = false; m.anims.stop();
    this.tweens.add({ targets: m, angle: 90 * dir, alpha: 0, y: m.y - 30, duration: 450, onComplete: () => m.destroy() });
    if (Math.random() < 0.5 || m.type === 'mutant') { const d = this.dias.create(m.x, m.y - 40, 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); }
  }
  doSuper() {
    const p = this.player, cam = this.cameras.main, id = this.heroId; this.charge = 0; this.hud(); this.time.delayedCall(id === 'alisa' ? 120 : 250, () => SFX.play(id));
    p.superT = 650; p.setVelocity(0, id === 'sava' ? 900 : Math.min(0, p.body.velocity.y)); p.play(id + '_super', true);
    const inView = () => this.mobs.getChildren().filter(m => m.alive && m.x > cam.scrollX - 20 && m.x < cam.scrollX + this.scale.width + 20);
    if (id === 'sava') {
      this.time.delayedCall(260, () => {
        cam.shake(450, 0.014);
        const gy = this.groundBelow(p.x, p.y - 20), gfx = this.add.graphics().setDepth(6);
        gfx.lineStyle(4, 0x1c1420, 1);
        const solidAt = x => { const r = this.L.grid[Math.floor(gy / TILE)]; const c = r && r[Math.floor(x / TILE)]; return c === '#' || c === '=' || c === 'S'; };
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
  groundBelow(x, y) {
    const tx = Math.floor(x / TILE);
    for (let r = Math.max(0, Math.floor(y / TILE)); r < ROWS; r++) { const c = this.L.grid[r][tx]; if (c === '#' || c === '=' || c === 'S') return r * TILE; }
    return y;
  }
  hurt(dir) {
    const p = this.player; if (p.inv > 0 || this.won) return;
    SFX.play('hurt'); this.hearts--; this.hud(); p.inv = 1300; p.hurtT = 350; p.attacking = 0; p.superT = 0;
    p.setVelocity(dir * 260, -380); this.cameras.main.shake(150, 0.006);
    if (this.hearts <= 0) this.respawn(true);
  }
  fallOut(hazard) {
    const p = this.player; if (this.respawning) return; this.respawning = true; SFX.play('fall');
    if (hazard) { p.setTintFill(0xff8a3a); p.setVelocity(0, -200); }
    this.hearts--; this.hud();
    this.time.delayedCall(hazard ? 350 : 50, () => this.respawn(this.hearts <= 0));
  }
  respawn(dead) {
    const p = this.player; this.respawning = false;
    if (dead) { this.hearts = HEARTS; this.banner('Спробуй ще раз!', 26); }
    this.hud();
    this.cameras.main.flash(250, 255, 255, 255);
    p.clearTint(); p.setPosition(this.spawn.x, this.spawn.y - 20); p.setVelocity(0, 0); p.inv = 1500; p.hurtT = 0;
  }
  puff(x, y) { for (let i = 0; i < 5; i++) { const c = this.add.circle(x + Phaser.Math.Between(-16, 16), y - 4, Phaser.Math.Between(5, 9), 0xffffff, 0.8).setDepth(9); this.tweens.add({ targets: c, y: c.y - 14, alpha: 0, scale: 1.6, duration: 320, onComplete: () => c.destroy() }); } }
  sparkle(x, y) { for (let i = 0; i < 6; i++) { const c = this.add.star(x, y, 4, 3, 9, 0x9ff6ff).setDepth(20); const a = i / 6 * Math.PI * 2; this.tweens.add({ targets: c, x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40, alpha: 0, angle: 180, duration: 400, onComplete: () => c.destroy() }); } }
  banner(s, size = 34) {
    const t = txt(this, this.scale.width / 2, 120, s, size, '#ffd23f', 9).setScrollFactor(0).setDepth(110).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: 100, duration: 250, hold: 1100, yoyo: true, onComplete: () => t.destroy() });
  }
  win() {
    this.won = true; const w = this.scale.width, p = this.player; SFX.stopMusic(); SFX.play('win');
    p.play(this.heroId + '_idle');
    const best = +(store.get('best1') || 0); if (this.gems > best) store.set('best1', this.gems);
    this.chicken.setFlipX(true); this.tweens.add({ targets: this.chicken, y: this.chicken.y - 30, yoyo: true, repeat: 4, duration: 220 });
    const ov = this.add.rectangle(0, 0, w, H, 0x1c1420, 0.55).setOrigin(0).setScrollFactor(0).setDepth(120);
    const g = [txt(this, w / 2, 130, 'ПЕРЕМОГА!', 64, '#ffd23f', 14), txt(this, w / 2, 200, 'Курочку врятовано!', 30, '#ffffff', 8),
      txt(this, w / 2, 250, `Діамантів: ${this.gems}   Рекорд: ${Math.max(best, this.gems)}`, 24, '#9ff6ff', 6)];
    this.ui.setVisible(false);
    const b1 = button(this, w / 2 - 140, 360, 'Ще раз', () => this.scene.restart({ hero: this.heroId })), b2 = button(this, w / 2 + 140, 360, 'Інший герой', () => this.toMenu());
    [ov, ...g, b1, b2].forEach(o => o.setScrollFactor(0).setDepth(121));
    try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
  }
  autoPause() { if (this.scene.isActive()) this.pauseGame(); }
  pauseGame() {
    if (this.won || this.scene.isPaused()) return; SFX.play('click');
    try { this.music && this.music.pause(); SFX.music && SFX.music.pause(); } catch (e) {}
    this.scene.pause(); this.scene.launch('pause', { from: 'game' });
  }
  toMenu() { SFX.stopMusic(); this.scene.stop('pause'); this.scene.start('menu'); }
}

// ---------------- pause ----------------
class Pause extends Phaser.Scene {
  constructor() { super('pause'); }
  create() {
    const w = this.scale.width;
    this.add.rectangle(0, 0, w, H, 0x1c1420, 0.6).setOrigin(0).setInteractive();
    txt(this, w / 2, 110, 'ПАУЗА', 60, '#ffd23f', 12);
    const resume = () => { SFX.play('click'); this.scene.stop(); this.scene.resume('game'); try { SFX.music && SFX.music.resume(); } catch (e) {} };
    button(this, w / 2, 220, 'Продовжити', resume, 300);
    const snd = button(this, w / 2, 300, SFX.on ? 'Звук: увімк' : 'Звук: вимк', () => {
      SFX.toggle(); snd.list[1].setText(SFX.on ? 'Звук: увімк' : 'Звук: вимк'); snd.setScale(1);
      if (SFX.on) SFX.playMusic(this.scene.get('game'), 'music_level1'); }, 300);
    button(this, w / 2, 380, 'Меню', () => { this.scene.stop(); this.scene.get('game').toMenu(); }, 300);
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', resume);
  }
}

// ---------------- start ----------------
function gameWidth() { const a = window.innerWidth / Math.max(1, window.innerHeight); return Math.round(Math.min(1400, Math.max(720, H * a))); }
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#6fb8f4',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: gameWidth(), height: H },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 4 },
  scene: [Boot, Menu, Game, Pause],
});
let lastW = 0;
const refit = () => { const w = gameWidth(); if (w !== lastW) { lastW = w; game.scale.setGameSize(w, H); } else game.scale.refresh(); };
window.addEventListener('resize', () => setTimeout(refit, 150));
window.addEventListener('orientationchange', () => setTimeout(refit, 400));
try { tg && tg.onEvent && (tg.onEvent('viewportChanged', () => setTimeout(refit, 100)), tg.onEvent('fullscreenChanged', () => setTimeout(refit, 100)), tg.onEvent('contentSafeAreaChanged', () => setTimeout(refit, 100))); } catch (e) {}
game.events.once('ready', () => { lastW = game.scale.width; });
