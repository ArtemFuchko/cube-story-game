// Worlds 2-4 of the map (levels 6-20). Each world is a page of 5 levels; the last one has the boss.
// The level engine is game.js; this file adds level layouts, extra entities (EXT_ENTS), level modes (MODES:
// night, swim, chase, surf, fly, ride, ice, stealth, lowgrav) and the new bosses. Art is baked in the studio
// (2d-video engine/worlds2.js → assets/w2_*, w3_*, w4_*) and streamed per level instead of at boot.

// ---------------- lazy art ----------------
function loadArt(scene: Phaser.Scene, keys: string[], done?: () => void) {
  const man = scene.cache.json.get('man') || {}; let n = 0;
  for (const k of keys) {
    if (scene.textures.exists(k) || !man[k]) continue;
    const m = man[k]; n++;
    if (m.frames > 1) scene.load.spritesheet(k, assetUrl(`assets/${k}.png`), { frameWidth: m.fw, frameHeight: m.fh });
    else scene.load.image(k, assetUrl(`assets/${k}.png`));
  }
  if (done) { if (!n) done(); else { scene.load.once('complete', done); if (!scene.load.isLoading()) scene.load.start(); } }
}
function worldAnims(scene: Phaser.Scene) {
  const A = (key: string, tex: string, rate: number, rep = -1, frames?: number[]) => { if (!scene.textures.exists(tex)) return; const ex = scene.anims.get(key); if (ex && ex.frames.length) return; if (ex) scene.anims.remove(key); scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(tex, frames ? { frames } : {}), frameRate: rate, repeat: rep }); };
  for (const k in MOBS) A(k + '_walk', MOBS[k].tex, MOBS[k].rate || 8);
  A('w_phantom', 'w2_phantom', 8); A('w_stormking', 'w2_stormking', 7); A('w_jelly', 'w2_jelly', 6); A('w_cart', 'w3_cart', 8); A('w_bonfire', 'w2_bonfire', 8);
  A('w_dragon', 'w4_dragon', 7); A('w_ender', 'w4_ender', 6); A('w_ender_angry', 'w4_ender_angry', 10); A('w_wings', 'w4_wings', 8); A('w_wings_flap', 'w4_wings', 18, 0);
}
// the world map shows the selected level's backdrop: stream the page's backgrounds, then redraw
function loadWorldArt(scene: Phaser.Scene, ids: number[], done?: () => void) {
  const keys: string[] = []; for (const id of ids) { const L = LVL[id]; if (!L || !L.art) continue; for (const b of L.bg) keys.push(b[0]); for (const k in L.tiles) [].concat(L.tiles[k]).forEach(t => keys.push(t)); }
  loadArt(scene, keys, done);
}

// the Game scene object is reused between runs: forget everything a mode put on it
const MODE_KEYS = ['dark', 'catchK', 'coneG', 'stealthG', 'wasHidden', 'lightImg', 'nightAlpha', 'dawn', 'lights2', 'doors', 'air', 'airG', 'airIcon', 'airY', 'airHurtT', 'strokeT', 'vents', 'chaseX', 'chaseV', 'chaseWait', 'swarm',
  'lavaStart', 'shore', 'riding', 'boardOn', 'onBoard', 'surfY', 'surfV', 'surfVY', 'board', 'surfRock', 'pillars2', 'flying', 'flyV', 'flyX', 'mount', 'tclouds', 'stormT', 'bossSeen', 'shots', 'mode', 'tileAt',
  'iceT', 'cracks', 'duckT', 'orbs', 'orbCd', 'flourishT', 'flourishUntil', 'rockHome', 'rockBackT', 'mplatG', 'gates', 'padTo', 'padCd', 'hides', 'towers', 'obstacles', 'guards', 'seen', 'hideT', 'pads', 'levers', 'darts', 'gliding', 'mplats', 'rideV', 'vehicle', 'snowballs'];
// one turn of the hero when a guard catches him: the sprite origin is at the feet, so the turn goes around the body centre
function heroSpin(sc: LvScene) {
  const p = sc.player, oy = p.originY, dy = (oy - 0.6) * p.height * p.scaleY;
  p.setOrigin(p.originX, 0.6).setY(p.y - dy);
  sc.tweens.add({ targets: p, angle: 360, duration: 420, onComplete: () => { p.setAngle(0).setOrigin(p.originX, oy).setY(p.y + dy); } });
}
function resetModeState(sc: LvScene) { for (const k of MODE_KEYS) sc[k] = undefined; }

// ---------------- builder ----------------
interface LevelBuilder {
  W: number; G: number; grid: string[][]; ents: any[]; set(x: number, y: number, ch: string): void;
  ground(a: number, b: number, ch?: string, top?: number): void; pool(a: number, b: number, ch?: string, top?: number): void; plat(a: number, b: number, row: number, ch?: string): void;
  ceil(a: number, b: number, to: number, ch?: string): void; col(x: number, y0: number, y1: number, ch?: string): void; ent(type: string, x: number, row?: number, extra?: any): void; gems(a: number, b: number, row: number): void;
  insides?: number[][]; pools?: any[];
}
function mk(W: number, G = 9): LevelBuilder {
  const grid = Array.from({ length: ROWS }, () => Array(W).fill('.')), ents: any[] = [];
  const set = (x: number, y: number, ch: string) => { if (x >= 0 && x < W && y >= 0 && y < ROWS) grid[y][x] = ch; };
  return {
    W, G, grid, ents, set,
    ground(a, b, ch = '#', top = G) { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) set(x, y, ch); },
    pool(a, b, ch = 'L', top = G + 1) { for (let x = a; x <= b; x++) for (let y = top; y < ROWS; y++) set(x, y, ch); },
    plat(a, b, row, ch = '=') { for (let x = a; x <= b; x++) set(x, row, ch); },
    ceil(a, b, to, ch = 'C') { for (let x = a; x <= b; x++) for (let y = 0; y <= to; y++) set(x, y, ch); },
    col(x, y0, y1, ch = 'S') { for (let y = y0; y <= y1; y++) set(x, y, ch); },
    ent(type, x, row = G, extra?) { ents.push({ type, x, row, ...(extra || {}) }); },
    gems(a, b, row) { for (let x = a; x <= b; x++) ents.push({ type: 'd', x, row }); },
  };
}

// ---------------- shared bits ----------------
const W_LIGHT = 'w_light';
function lightTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(W_LIGHT)) return;
  const c = scene.textures.createCanvas(W_LIGHT, 256, 256)!, x = c.getContext(), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256); c.refresh();
}
// a floating checkpoint (no ground under it): a flag on a small block, used by the swim/fly/surf levels
EXT_ENTS.airck = (sc, x, y, e) => {
  const yy = (e.row) * TILE;
  sc.add.image(x, yy + TILE / 2, sc.LV.ckTile || 'n4_basalt').setDisplaySize(TILE, TILE).setDepth(2);
  const f = sc.add.sprite(x, yy, 'flag', 0).setOrigin(80 / 150, 250 / 260).setScale(0.42).setDepth(2);
  sc.checks.push({ x, y: yy, f, on: false });
};
// stomp: landing on a mob from above defeats it (chase levels)
function stompCheck(sc: LvScene, dt: number) {
  const p = sc.player, vy = p.body.velocity.y; if (vy < 80 || p.inv > 0) return;
  const nb = p.body.bottom + vy * dt / 1000 + 4;
  for (const m of sc.mobs.getChildren()) {
    if (!m.alive || m.isBoss || !m.body || m.harmless) continue;
    const b = m.body; if (p.body.right < b.x + 6 || p.body.x > b.right - 6) continue;
    if (p.body.bottom <= b.y + 14 && nb >= b.y) { sc.kill(m, p.facing || 1); p.setVelocityY(-560); p.inv = 220; sc.puff(p.x, p.y); SFX.play('jump'); sc.charge = Math.min(SUPER_MAX, sc.charge + 1); sc.hud(); return; }
  }
}
// projectiles shared by the new bosses and mobs: { img, vx, vy, g (gravity), life }
function shoot(sc: LvScene, x: number, y: number, vx: number, vy: number, opts: { key?: string; scale?: number; r?: number; col?: number; anim?: string; g?: number; life?: number; hit?: number } = {}) {
  const img = opts.key ? sc.add.sprite(x, y, opts.key).setScale(opts.scale || 0.5) : sc.add.circle(x, y, opts.r || 14, opts.col || 0xfff07a).setStrokeStyle(4, 0x1c1420);
  if (opts.anim) (img as Phaser.GameObjects.Sprite).play(opts.anim);
  img.setDepth(15); (sc.shots = sc.shots || []).push({ img, vx, vy, g: opts.g || 0, life: opts.life || 4000, r: opts.hit || 26 });
}
function updateShots(sc: LvScene, dt: number) {
  const p = sc.player; if (!sc.shots) return;
  for (const s of sc.shots) {
    s.life -= dt; s.vy += s.g * dt / 1000; s.img.x += s.vx * dt / 1000; s.img.y += s.vy * dt / 1000;
    if (Math.abs(s.img.x - p.x) < s.r && Math.abs(s.img.y - (p.y - 50)) < s.r + 30) { s.life = 0; sc.hurt(s.vx > 0 ? 1 : -1); }
    if (s.life <= 0 || s.img.y > WORLD_H + 80) s.img.destroy();
  }
  sc.shots = sc.shots.filter((s: any) => s.life > 0 && s.img.active);
}
function clearShots(sc: LvScene) { (sc.shots || []).forEach((s: any) => s.img.destroy()); sc.shots = []; }
// lightning bolt from the sky at world x: warning column, then the strike
function lightning(sc: LvScene, x: number, warn = 900) {
  const top = 0, col = sc.add.rectangle(x, WORLD_H / 2, 60, WORLD_H, 0xfff6a0, 0.0).setDepth(14);
  sc.tweens.add({ targets: col, fillAlpha: 0.28, yoyo: true, repeat: 2, duration: warn / 6 });
  sc.time.delayedCall(warn, () => {
    col.destroy(); if (!sc.scene.isActive() || sc.won) return;
    // a forked bolt: the main zigzag down the column plus short side branches left and right (only the main column hurts)
    const g = sc.add.graphics().setDepth(16), main = [[x, top]];
    let px = x, py = top; while (py < WORLD_H) { px = x + Phaser.Math.Between(-26, 26); py += Phaser.Math.Between(40, 70); main.push([px, py]); }
    const branches: number[][][] = [];
    main.forEach((pt, i) => { if (i < 1 || i > main.length - 3 || Math.random() > 0.5) return; const dir = Math.random() < 0.5 ? -1 : 1, br = [pt]; let bx = pt[0], by = pt[1]; const n = Phaser.Math.Between(2, 4);
      for (let k = 0; k < n; k++) { bx += dir * Phaser.Math.Between(22, 46); by += Phaser.Math.Between(16, 40); br.push([bx, by]); if (k === 1 && Math.random() < 0.5) branches.push([[bx, by], [bx + dir * 30, by + 18], [bx + dir * 44, by + 44]]); }
      branches.push(br); });
    const path = (pts: number[][], w: number, col: number, a: number) => { g.lineStyle(w, col, a); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.strokePath(); };
    path(main, 26, 0xfff6a0, 0.25); for (const b of branches) path(b, 12, 0xfff6a0, 0.2);   // soft glow
    for (const b of branches) path(b, 6, 0xfff6a0, 1);
    path(main, 12, 0xfff6a0, 1); path(main, 5, 0xffffff, 1); for (const b of branches) path(b, 2, 0xffffff, 1);
    SFX.noise(0.25, 0.25, 900); sc.cameras.main.flash(90, 255, 250, 200);
    sc.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    if (Math.abs(sc.player.x - x) < 46) sc.hurt(sc.player.x < x ? -1 : 1);
  });
}
// boss helpers
function bossBase(sc: LvScene, k: GameMob, o: any) {
  sc.king = k; k.isBoss = true; k.alive = true; k.kind = o.kind; k.type = o.kind; k.bossName = o.name; k.introName = o.intro;
  k.maxHp = k.hp = o.hp; k.stun = 0; k.state = 'sleep'; k.t = 0; k.dir = -1; k.noPillars = !!o.noPillars; k.walkAnim = o.anim; k.homeX = k.x; k.homeY = k.y;
  sc.shocks = sc.shocks || []; sc.summoned = sc.summoned || [];
}
function bossDown(sc: LvScene, k: GameMob, text: string) {
  k.alive = false; k.body.enable = false; clearShots(sc); sc.tweens.killTweensOf(k);
  SFX.play('kill'); sc.cameras.main.shake(400, 0.01); sc.banner(text, 32);
  sc.tweens.add({ targets: k, alpha: 0, y: k.y + 120, angle: 20, duration: 1200, onComplete: () => k.destroy() });
  for (let i = 0; i < 8; i++) { const d = sc.dias.create(k.x + Phaser.Math.Between(-120, 120), Math.min(k.y, 380) - Phaser.Math.Between(0, 60), 'diamond').setScale(0.42); d.body.setCircle(26, 14, 14); }
  sc.bossUI && sc.bossUI.setVisible(false); sc.endArena();
}

// ================= world 2: Ніч =================
WORLDS.push({ name: tr('Ніч') });

// ---------- 6: Нічне зомбі-село (mode night) ----------
function buildLevel6() {
  const b = mk(170), G = b.G;
  b.ground(0, 16); b.ent('start', 3); b.gems(6, 8, 7); b.ent('lamp', 10, 7); b.ent('zombie', 14);
  b.ground(20, 38); b.ent('torch', 21); b.ent('house', 26); b.ent('zdoor', 27); b.plat(31, 34, 6); b.gems(32, 33, 5); b.ent('chest', 33, 6); b.ent('skeleton', 36);
  b.pool(39, 41, 'L');
  b.ground(42, 62); b.ent('torch', 43); b.ent('house', 48); b.ent('zdoor', 49); b.ent('zriser', 53); b.ent('jspider', 57); b.gems(59, 60, 7); b.ent('archer', 61, 6); b.plat(60, 62, 6);
  b.pool(63, 66, 'W'); b.plat(64, 65, 7); b.ent('d', 64, 6);
  b.ground(67, 90); b.ent('torch', 68); b.ent('lamp', 72, 6); b.ent('mutant', 76); b.ent('house', 80); b.ent('zdoor', 81); b.ent('chest', 85); b.ent('zriser', 88);
  b.ground(94, 118); b.plat(96, 98, 7); b.plat(100, 102, 5); b.gems(101, 102, 4); b.ent('torch', 95); b.ent('zombie', 99); b.ent('skeleton', 105); b.ent('house', 108); b.ent('zdoor', 109); b.ent('zriser', 113); b.ent('chest', 116);
  b.pool(119, 121, 'L');
  b.ground(122, 169); b.ent('torch', 123); b.ent('house', 128); b.ent('zdoor', 129); b.ent('mutant', 133); b.ent('zombie', 137); b.ent('archer', 141, 6); b.plat(140, 142, 6); b.ent('torch', 146);
  b.ent('zriser', 150); b.ent('zriser', 154); b.ent('skeleton', 157); b.gems(159, 161, 7); b.ent('end', 165);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Нічне село') };
}
EXT_ENTS.torch = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(2); g.fillStyle(0x1c1420, 1); g.fillRect(x - 7, y - 78, 14, 78); g.fillStyle(0x7a4a2a, 1); g.fillRect(x - 4, y - 76, 8, 74);
  const fl = sc.add.circle(x, y - 86, 12, 0xffb02a).setStrokeStyle(4, 0x1c1420).setDepth(3).setScale(0.5).setAlpha(0.5);
  const L = { x, y: y - 86, r: 60, lit: false }; (sc.lights2 = sc.lights2 || []).push(L);
  const f = { setFrame(n: number) { if (!n || L.lit) return; L.lit = true; L.r = 230; fl.setScale(1).setAlpha(1).setFillStyle(0xffd23f); sc.tweens.add({ targets: fl, scaleY: 1.3, yoyo: true, repeat: -1, duration: 220 }); } };
  sc.checks.push({ x, y, f, on: false });
};
EXT_ENTS.lamp = (sc, x, y) => { const c = sc.add.rectangle(x, y - 20, 22, 28, 0xffe27a).setStrokeStyle(4, 0x1c1420).setDepth(2); (sc.lights2 = sc.lights2 || []).push({ x, y: y - 20, r: 140, lit: true }); sc.tweens.add({ targets: c, alpha: 0.75, yoyo: true, repeat: -1, duration: 700 }); };
EXT_ENTS.house = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(1), w = 4 * TILE, h = 3 * TILE, x0 = x - w / 2;
  g.fillStyle(0x1c1420, 1); g.fillRect(x0 - 4, y - h - 4, w + 8, h + 4); g.fillStyle(0x6a5a50, 1); g.fillRect(x0, y - h, w, h);
  g.fillStyle(0x1c1420, 1); g.fillTriangle(x0 - 24, y - h + 2, x0 + w + 24, y - h + 2, x, y - h - 110); g.fillStyle(0x7a3a30, 1); g.fillTriangle(x0 - 14, y - h - 4, x0 + w + 14, y - h - 4, x, y - h - 96);
  for (const wx of [x0 + 22, x0 + w - 62]) { g.fillStyle(0x1c1420, 1); g.fillRect(wx - 4, y - h + 26, 48, 44); g.fillStyle(0xffd86a, 1); g.fillRect(wx, y - h + 30, 40, 36); (sc.lights2 = sc.lights2 || []).push({ x: wx + 20, y: y - h + 48, r: 90, lit: true }); }
};
EXT_ENTS.zdoor = (sc, x, y, e, ei) => {
  const d = sc.add.rectangle(x - 12, y - 46, 44, 92, 0x4a2a1a).setStrokeStyle(5, 0x1c1420).setDepth(2).setOrigin(0.5);
  (sc.doors = sc.doors || []).push({ x, y, d, done: false, ei });
};
function makeBonfire(sc: LvScene, x: number, y: number) {
  const f = sc.add.sprite(x, y + 6, 'w2_bonfire').setOrigin(0.5, 1).setScale(0.62).setDepth(3).play('w_bonfire');
  (sc.lights2 = sc.lights2 || []).push({ x, y: y - 60, r: 300, lit: true });
  txt(sc, x, y - 190, tr('Багаття!'), 18, '#ffd23f', 5).setDepth(3);
  return f;
}
MODES.night = {
  create(sc) {
    lightTexture(sc); const w = sc.scale.width;
    sc.dark = sc.add.renderTexture(0, 0, w + 4, H).setOrigin(0).setScrollFactor(0).setDepth(50);
    sc.lightImg = sc.make.image({ key: W_LIGHT, add: false }).setOrigin(0.5);
    sc.nightAlpha = 0.88;
  },
  update(sc, dt, time) {
    const cam = sc.cameras.main, rt = sc.dark, p = sc.player, w = sc.scale.width; if (!rt) return;
    if (sc.won && !sc.dawn) { sc.dawn = true; sc.tweens.add({ targets: sc, nightAlpha: 0, duration: 1500 }); }
    rt.clear(); if (sc.nightAlpha <= 0.01) return; rt.fill(0x060a26, sc.nightAlpha);
    const li = sc.lightImg, put = (x: number, y: number, r: number) => { const sx = x - cam.scrollX, sy = y - cam.scrollY; if (sx < -r || sx > w + r) return; li.setScale(r * 2 / 256); rt.erase(li, sx, sy); };
    put(p.x, p.y - 60, 190 + Math.sin(time / 120) * 6);
    for (const L of sc.lights2 || []) put(L.x, L.y, L.r * (L.lit ? 1 + Math.sin(time / 90 + L.x) * 0.04 : 1));
    if (sc.partner && sc.partner.active) put(sc.partner.x, sc.partner.y - 60, 170);
    // zombies burst out of the houses as the hero comes near
    for (const d of sc.doors || []) if (!d.done && Math.abs(p.x - d.x) < 330) {
      d.done = true; sc.tweens.add({ targets: d.d, scaleX: 0.1, duration: 200 }); SFX.play('ready');
      const m = sc.spawnMob('zombie', d.x - 12, d.y); m.cid = 1000 + d.ei; m.setAlpha(0); m.stun = 500; sc.tweens.add({ targets: m, alpha: 1, duration: 300 });
    }
  },
};

// ---------- 7: Підводний острів (mode swim) ----------
function buildLevel7() {
  const b = mk(180, 10);
  b.ground(0, 179, '#', 10);
  b.ent('start', 3, 10); b.gems(6, 9, 6); b.ent('vent', 12, 10); b.ent('crab', 16, 10);
  b.col(20, 0, 4); b.col(20, 8, 9); b.gems(20, 20, 6); b.ent('jelly', 24, 5); b.ent('chest', 27, 10);
  b.ceil(30, 40, 3, 'S'); b.ground(30, 40, '#', 8); b.gems(32, 38, 6); b.ent('drowned', 44, 10); b.ent('vent', 47, 10);
  b.col(52, 0, 6); b.ent('jelly', 56, 7); b.ent('jelly', 60, 3); b.gems(58, 58, 8); b.ent('airck', 63, 6);
  b.ground(66, 72, '#', 7); b.ent('crab', 69, 7); b.ent('chest', 71, 7); b.ent('vent', 76, 10); b.col(80, 4, 9); b.gems(80, 80, 2);
  b.ent('jelly', 84, 4); b.ent('jelly', 88, 8); b.ent('drowned', 90, 10); b.ceil(93, 104, 5, 'S'); b.gems(95, 102, 8); b.ent('vent', 99, 10);
  b.ent('airck', 108, 4); b.col(112, 0, 3); b.col(112, 7, 9); b.ent('jelly', 116, 5); b.ent('crab', 118, 10); b.ent('jelly', 122, 3); b.ent('chest', 124, 10); b.ent('vent', 127, 10);
  b.col(131, 0, 5); b.col(136, 5, 9); b.gems(133, 134, 8); b.ent('drowned', 140, 10); b.ent('jelly', 144, 6); b.ent('jelly', 148, 2); b.ent('vent', 151, 10);
  b.ent('airck', 155, 5); b.ceil(158, 168, 4, 'S'); b.ground(158, 168, '#', 8); b.gems(159, 167, 6); b.ent('jelly', 172, 5); b.ent('end', 176, 10);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Підводний острів') };
}
MOBS.jelly = { tex: 'w2_jelly', body: [40, 30, 70, 80], hp: 1, speed: 0, rate: 6,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setOrigin(0.5, 0.5); m.homeY = m.y - 30; m.ph = Math.random() * 6; m.play('w_jelly'); },
  upd(sc, m) { const t = sc.time.now / 1000; m.y = m.homeY + Math.sin(t * 1.4 + m.ph) * 50; m.x = m.homeX + Math.sin(t * 0.6 + m.ph) * 30; m.setVelocity(0, 0); } };
EXT_ENTS.vent = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(2); g.fillStyle(0x1c1420, 1); g.fillRect(x - 30, y - 18, 60, 18); g.fillStyle(0xff7a1a, 1); g.fillRect(x - 24, y - 14, 48, 10);
  (sc.vents = sc.vents || []).push({ x, y, t: 0 });
};
MODES.swim = {
  create(sc) {
    const p = sc.player; p.body.setAllowGravity(false); sc.air = 100; sc.airHurtT = 0; sc.strokeT = 0;
    sc.add.rectangle(-200, 0, 6000, H, 0x2a8ad0, 0.16).setOrigin(0).setScrollFactor(0).setDepth(48);
    const top = topInset(); sc.airG = sc.add.graphics().setScrollFactor(0).setDepth(101); sc.airY = 58 + top;
    sc.airIcon = txt(sc, 26, sc.airY, '◯', 18, '#c8ffff', 4).setScrollFactor(0).setDepth(101);
    sc.mobs.getChildren().forEach(m => { if (m.type === 'drowned' || m.type === 'crab') m.body.setGravityY(-GRAV * 0.4); });
    sc.banner(tr('Шукай бульбашки повітря!'), 22);
  },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    sc.strokeT -= dt;
    let vy = p.body.velocity.y + 300 * dt / 1000; vy = Math.min(vy, 150);
    if (c.jump && sc.strokeT <= 0) { vy = -340; sc.strokeT = sc.jumpHeld ? 380 : 160; SFX.tone(500, 800, 0.08, 'sine', 0.05); bubbleAt(sc, p.x, p.y - 80); }
    if (c.down) vy = 260;
    if (p.y < 110) { p.y = 110; if (vy < 0) vy = 0; }
    p.setVelocity(vx * RUN * 0.8, vy);
    if (vx) { p.facing = vx; p.setFlipX(vx < 0); }
    return true;
  },
  update(sc, dt, time) {
    const p = sc.player; if (sc.won) return;
    let refill = false;
    for (const v of sc.vents || []) {
      v.t -= dt; if (v.t <= 0 && Math.abs(v.x - p.x) < 900) { v.t = 260; bubbleAt(sc, v.x + Phaser.Math.Between(-16, 16), v.y - 20, true); }
      if (Math.abs(p.x - v.x) < 46 && p.y < v.y + 4) refill = true;
    }
    sc.air = Phaser.Math.Clamp(sc.air + (refill ? 45 : -4.2) * dt / 1000, 0, 100);
    if (sc.air <= 0) { sc.airHurtT -= dt; if (sc.airHurtT <= 0) { sc.airHurtT = 1600; sc.hurt(0); sc.banner(tr('Повітря! До бульбашок!'), 20); } }
    if (time % 900 < dt) bubbleAt(sc, p.x + p.facing * 20, p.y - 100);
    const g = sc.airG, k = sc.air / 100, x = 46, y = sc.airY; g.clear();
    g.fillStyle(0x1c1420, 0.8); g.fillRoundedRect(x - 4, y - 10, 168, 20, 8); g.fillStyle(k < 0.25 ? 0xff6a5a : 0x7af6ff, 1); g.fillRoundedRect(x, y - 6, 160 * k, 12, 5);
    sc.airIcon.setAlpha(k < 0.25 && Math.floor(time / 200) % 2 ? 0.3 : 1);
  },
  respawn(sc) { sc.air = 100; },
};
function bubbleAt(sc: LvScene, x: number, y: number, big?: number | boolean) {
  const c = sc.add.circle(x, y, big ? Phaser.Math.Between(7, 12) : Phaser.Math.Between(4, 7)).setStrokeStyle(3, 0xd8ffff, 0.9).setDepth(9);
  sc.tweens.add({ targets: c, y: y - (big ? 420 : 160), x: x + Phaser.Math.Between(-20, 20), alpha: 0.2, duration: big ? 1800 : 1100, onComplete: () => c.destroy() });
}
function makeTreasure(sc: LvScene, x: number, y: number) {
  const c = sc.add.image(x, y - 34, 'chest1').setScale(1.8).setDepth(3);
  sc.tweens.add({ targets: c, y: c.y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  txt(sc, x, y - 150, tr('Скарб!'), 18, '#ffd23f', 5).setDepth(3);
  return c;
}

// ---------- 8: Павуча втеча (mode chase) ----------
function buildLevel8() {
  const b = mk(210), G = b.G;
  b.ceil(0, 209, 0);
  b.ground(0, 16); b.ent('start', 5); b.gems(9, 11, 7);
  b.ground(19, 34); b.ent('slime', 26); b.gems(22, 23, 7); b.ceil(29, 32, 6); b.gems(30, 31, 8);
  b.ground(37, 52); b.ent('jspider', 42); b.plat(46, 47, 7, 'S'); b.ent('d', 47, 6); b.ent('check', 50);
  b.ground(55, 59); b.ground(62, 80); b.ent('spider', 66); b.ent('hspider', 70); b.ceil(73, 77, 6); b.gems(74, 76, 8); b.ent('slime', 79);
  b.ground(84, 100); b.plat(87, 88, 7, 'S'); b.plat(90, 91, 5, 'S'); b.gems(90, 91, 4); b.ent('jspider', 95); b.ent('check', 99);
  b.ground(103, 106); b.ground(109, 112); b.ground(115, 132); b.ent('spider', 119); b.ent('spider', 123); b.ceil(126, 130, 6); b.ent('d', 128, 8);
  b.ground(136, 150); b.ent('golem', 141); b.plat(144, 146, 6, 'S'); b.gems(144, 146, 5); b.ent('check', 149);
  b.ground(153, 158); b.ground(161, 178); b.ent('hspider', 165); b.ent('jspider', 170); b.ceil(173, 176, 6); b.ent('slime', 177);
  b.ground(181, 209); b.gems(184, 187, 7); b.ent('end', 203);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Павуча втеча') };
}
MODES.chase = {
  create(sc) {
    const cam = sc.cameras.main, w = sc.scale.width; cam.stopFollow(); sc.chaseX = 0; sc.chaseV = sc.LV.chaseSpeed || 165;
    const sw = sc.swarm = sc.add.container(0, 0).setDepth(30);
    const sh = sc.add.graphics(); for (let i = 0; i < 12; i++) { sh.fillStyle(0x0c0614, 0.8 - i * 0.065); sh.fillRect(i * 12, 0, 12, WORLD_H); } sw.add(sh);
    for (let i = 0; i < 7; i++) {
      const s = sc.add.sprite(30 + (i % 2) * 36, 60 + i * 78, sc.LV.swarmTex || 'spider_walk').setScale(CS * (0.8 + (i % 3) * 0.15)).play(sc.LV.swarmAnim || 'spider_walk');
      s.anims.setProgress(i / 7); if (sc.LV.swarmTint) s.setTint(sc.LV.swarmTint); sw.add(s);
    }
    sc.banner(sc.LV.chaseText || tr('Тікай! Павуки позаду!'), 26);
    sc.chaseWait = 1200;
  },
  update(sc, dt, time) {
    const cam = sc.cameras.main, p = sc.player, w = sc.scale.width, maxX = sc.L.W * TILE - w;
    if (!sc.won) { if (sc.chaseWait > 0) sc.chaseWait -= dt; else sc.chaseX = Math.min(maxX, sc.chaseX + sc.chaseV * dt / 1000); }
    cam.scrollX = sc.chaseX; sc.swarm.x = sc.chaseX; sc.swarm.list.forEach((s: any, i: number) => { if (s.y != null && i) s.y = 60 + (i - 1) * 78 + Math.sin(time / 200 + i) * 8; });
    if (sc.won) return;
    if (p.x < sc.chaseX + 100 && !sc.respawning) { sc.hurt(1); p.x = sc.chaseX + 150; p.setVelocityX(320); }
    if (p.x > sc.chaseX + w - 50) p.x = sc.chaseX + w - 50;
    stompCheck(sc, dt);
  },
  respawn(sc) { sc.chaseX = Math.max(0, sc.spawn.x - 260); sc.chaseWait = 1000; },
};

// ---------- 9: Лавовий серфінг (mode surf) ----------
function buildLevel9() {
  const b = mk(170), G = b.G;
  b.ground(0, 13); b.ent('start', 3); b.gems(5, 7, 7); b.ent('surfrock', 11);
  b.pool(14, 155, 'L', G + 1);
  const pil = [24, 37, 52, 69, 83, 101, 118, 134, 146];
  for (const x of pil) b.ent('pillar', x, G, { h: x % 3 ? 2 : 1 });
  for (const [x, r] of [[20, 7], [30, 5], [44, 6], [58, 5], [75, 7], [91, 5], [108, 6], [125, 5], [140, 6]]) b.gems(x, x + 1, r);
  for (const x of [33, 62, 95, 128]) b.ent('strider', x, G);
  for (const x of [47, 79, 113, 150]) b.ent('mgolem', x, G);
  for (const x of [41, 88, 121]) b.ent('fireb', x, G);
  for (const x of [56, 104]) b.ent('airck', x, G - 2);
  b.ground(156, 169); b.ent('end', 165);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Лавовий серфінг') };
}
MOBS.surfrock = { tex: 'n4_rock', body: [10, 10, 80, 80], hp: 1, speed: 0,
  init(sc, m) { m.harmless = true; m.setOrigin(0.5, 1).setScale(1.1); m.body.setSize(80, 80).setOffset(10, 10); m.anims.stop(); sc.surfRock = m; sc.rockHome = { x: m.x, y: m.y }; }, upd(sc, m) { m.setVelocityX(0); } };
MOBS.strider = { tex: 'w2_strider', body: [30, 20, 90, 140], hp: 2, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setDepth(6); m.setScale(CS * 1.4); m.rider = sc.add.sprite(m.x, m.y, 'n4_pigw_walk').setScale(CS * 0.85).setDepth(6).play('pigw_walk'); m.surfY = 10 * TILE + 34; m.y = m.surfY; },
  upd(sc, m) { const near = Math.abs(sc.player.x - m.x) < 700; m.setVelocity(near ? -70 : 0, 0); m.y = m.surfY; m.setFlipX(false); } };
MOBS.mgolem = { tex: 'w2_mgolem', body: [50, 20, 110, 120], hp: 3, speed: 0, rate: 5,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setDepth(4).setScale(CS * 1.6); m.y = 10 * TILE + 60; m.throwT = 1200 + Math.random() * 1000; },
  upd(sc, m, dt) {
    m.setVelocity(0, 0); const p = sc.player, dx = p.x - m.x; m.setFlipX(dx > 0);
    if (Math.abs(dx) < 650 && dx < 200) { m.throwT -= dt; if (m.throwT <= 0) { m.throwT = 2300; const T = 1.1, vx = (p.x + 120 - m.x) / T, vy = (p.y - 80 - (m.y - 150) - 0.5 * 900 * T * T) / T; shoot(sc, m.x, m.y - 150, vx, vy, { key: 'n4_fireball', anim: 'fireb', scale: 0.45, g: 900, life: 2600, hit: 30 }); SFX.play('swing'); } }
  } };
EXT_ENTS.pillar = (sc, x, y, e) => {
  const h = e.h || 2, top = y - h * TILE;
  for (let i = 0; i < h + 1; i++) sc.add.image(x, top + i * TILE + TILE / 2, 'n4_basalt').setDisplaySize(TILE, TILE).setDepth(4);
  (sc.pillars2 = sc.pillars2 || []).push({ x, top, h, hit: false });
};
MODES.surf = {
  create(sc) {
    sc.lavaStart = 14 * TILE; sc.shore = 156 * TILE; sc.riding = false; sc.boardOn = false; sc.surfY = 10 * TILE + 6; sc.surfV = 0;
    sc.board = sc.add.image(0, 0, 'w2_surf').setScale(1).setDepth(9).setVisible(false);
    sc.banner(tr('Вдар камінь, щоб зіштовхнути його в лаву!'), 20);
  },
  move(sc, c, dt, time, onGround) {
    if (!sc.riding) return false;
    const p = sc.player;
    sc.surfVY += GRAV * dt / 1000;
    if (c.jump && !sc.jumpHeld && sc.onBoard) { sc.surfVY = -JUMP * 0.95; sc.onBoard = false; SFX.play('jump'); }
    if (!c.jump && sc.surfVY < -200) sc.surfVY *= 0.85;
    p.setVelocity(sc.surfV * (sc.catchK || 1) + ((c.right ? 1 : 0) - (c.left ? 1 : 0)) * 90, sc.surfVY);
    if (p.y >= sc.surfY && sc.surfVY >= 0) { p.y = sc.surfY; sc.surfVY = 0; sc.onBoard = true; p.setVelocityY(0); }
    p.facing = 1; p.setFlipX(false);
    return true;
  },
  anim(sc, want) { if (sc.riding && sc.onBoard && /_(run|idle|up|down)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    const p = sc.player;
    // the rock got knocked: it slides into the lava and becomes the board
    if (!sc.boardOn && sc.surfRock && !sc.surfRock.alive) {
      sc.boardOn = true; sc.board.setVisible(true).setPosition(sc.lavaStart + 60, sc.surfY - 60).setAngle(-30);
      sc.tweens.add({ targets: sc.board, y: sc.surfY + 14, angle: 0, duration: 500, ease: 'Bounce.out' }); SFX.play('check'); sc.banner(tr('Стрибай на камінь!'), 24);
      sc.rockBackT = 5000;
    }
    // a new rock appears 5 s after the old one was knocked down (in case the ride did not start)
    if (sc.boardOn && !sc.riding && sc.surfRock && !sc.surfRock.alive && (sc.rockBackT -= dt) <= 0) newSurfRock(sc);
    if (sc.boardOn && !sc.riding && !sc.won) {
      if (Math.abs(p.x - sc.board.x) < 80 && p.y > sc.surfY - 60 && p.y < sc.surfY + 30 && p.body.velocity.y >= 0) startSurf(sc);
    }
    if (sc.riding) {
      sc.board.setPosition(p.x, sc.surfY + 14 + Math.sin(time / 120) * 2);
      if (time % 60 < dt) { const c = sc.add.circle(sc.board.x - 80, sc.surfY + 16, Phaser.Math.Between(5, 10), 0xffb02a, 0.9).setDepth(8); sc.tweens.add({ targets: c, x: c.x - 40, y: c.y - 20, alpha: 0, duration: 400, onComplete: () => c.destroy() }); }
      for (const pl of sc.pillars2 || []) if (!pl.hit && Math.abs(p.x - pl.x) < 40 && p.y > pl.top + 10) { pl.hit = true; sc.hurt(-1); sc.cameras.main.shake(150, 0.01); }
      if (p.x > sc.shore + 20) endSurf(sc);
    }
    for (const m of sc.mobs.getChildren()) if (m.rider) { if (!m.active || !m.alive) { sc.tweens.add({ targets: m.rider, alpha: 0, y: m.rider.y - 40, duration: 300 }); m.rider = null; } else m.rider.setPosition(m.x + 4, m.y - 150).setFlipX(true); }
    updateShots(sc, dt);
  },
  respawn(sc) {
    clearShots(sc);
    if (sc.spawn.x <= sc.lavaStart && sc.surfRock && !sc.surfRock.alive) { if (sc.riding) endSurf(sc); newSurfRock(sc); }
    if (sc.spawn.x > sc.lavaStart && sc.spawn.x < sc.shore) { sc.player.setPosition(sc.spawn.x, sc.surfY); startSurf(sc); }
    else if (sc.riding) endSurf(sc);
    (sc.pillars2 || []).forEach((pl: any) => { if (pl.x > sc.player.x) pl.hit = false; });
  },
};
function newSurfRock(sc: LvScene) {
  sc.boardOn = false; sc.board.setVisible(false); const h = sc.rockHome;
  const m = sc.spawnMob('surfrock', h.x, h.y); m.setAlpha(0); sc.tweens.add({ targets: m, alpha: 1, duration: 300 }); sc.puff(h.x, h.y);
}
function startSurf(sc: LvScene) {
  sc.riding = true; sc.onBoard = true; sc.surfVY = 0; sc.surfV = 250; sc.board.setVisible(true);
  sc.player.body.setAllowGravity(false); sc.hazards.getChildren().forEach((h: any) => h.body.enable = false);
  sc.banner(tr('Серфінг!'), 30);
}
function endSurf(sc: LvScene) {
  sc.riding = false; sc.surfV = 0; sc.player.body.setAllowGravity(true); sc.board.setVisible(false);
  sc.hazards.getChildren().forEach((h: any) => h.body.enable = true);
}

// ---------- 10: Політ на Фантомі + Грозовий Король (mode fly) ----------
function buildLevel10() {
  const b = mk(240), G = b.G;
  b.ground(0, 12, '#'); b.ent('start', 3); b.gems(5, 7, 7); b.ent('phantom', 10, G);
  for (const [x, r] of [[20, 4], [28, 7], [36, 3], [46, 6], [58, 2], [66, 8], [80, 5], [92, 3], [104, 7], [118, 4], [130, 6], [146, 3], [160, 7], [172, 5], [186, 4]]) b.gems(x, x + 2, r);
  for (const [x, r] of [[25, 5], [40, 3], [54, 7], [70, 4], [86, 6], [99, 2], [112, 5], [124, 8], [138, 4], [152, 6], [166, 3], [180, 7]]) b.ent('phant', x, r);
  for (const [x, r] of [[33, 2], [61, 8], [76, 1], [95, 7], [109, 3], [134, 8], [157, 2], [176, 8]]) b.ent('tcloud', x, r);
  for (const x of [64, 128]) b.ent('airck', x, 7);
  b.ent('stormking', 225, 5);
  b.ent('end', 236, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Політ на Фантомі'), arena: { x0: 204, x1: 232, trigger: 208 } };
}
MOBS.phant = { tex: 'w2_phantom', body: [260, 160, 200, 80], hp: 1, speed: 0, rate: 8,
  init(sc, m) { m.body.setAllowGravity(false); m.noCollide = true; m.setScale(0.42).setOrigin(0.5, 0.6); m.play('w_phantom'); m.homeY = m.y - 20; m.ph = Math.random() * 6; m.setFlipX(true); },
  upd(sc, m, dt) { const p = sc.player, t = sc.time.now / 1000; if (Math.abs(p.x - m.x) > 900) { m.setVelocity(0, 0); return; } m.setVelocity(-90, (p.y - 60 - m.y) * 0.9 + Math.sin(t * 3 + m.ph) * 60); m.setFlipX(true); } };
EXT_ENTS.tcloud = (sc, x, y) => {
  const c = sc.add.container(x, y).setDepth(6); for (let k = 0; k < 4; k++) c.add(sc.add.ellipse((k - 1.5) * 40, (k % 2) * -14, 90, 60, k % 2 ? 0x46446e : 0x3a3860).setStrokeStyle(4, 0x1c1420));
  const z = sc.add.graphics(); c.add(z); (sc.tclouds = sc.tclouds || []).push({ x, y, c, z, t: Math.random() * 1500 });
};
EXT_ENTS.phantom = (sc, x, y) => {
  const s = sc.add.sprite(x, y - 70, 'w2_phantom').setScale(0.5).setDepth(9).play('w_phantom'); sc.mount = s; sc.tweens.add({ targets: s, y: s.y - 14, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  txt(sc, x, y - 190, tr('Сідай на Фантома!'), 18, '#9ff6ff', 5).setDepth(3);
};
EXT_ENTS.stormking = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w2_stormking').setScale(0.62).setDepth(12).setOrigin(0.5, 0.65);
  k.body.setAllowGravity(false); k.noCollide = true; k.body.setSize(300, 140).setOffset(110, 150); k.play('w_stormking');
  bossBase(sc, k, { kind: 'storm', name: tr('ГРОЗОВИЙ КОРОЛЬ'), intro: tr('Грозовий Король!'), hp: 26, noPillars: true, anim: 'w_stormking' });
  k.bossUpdate = (dt: number, time: number) => stormKingUpdate(sc, k, dt, time);
  k.bossKill = () => { bossDown(sc, k, tr('Перемога над Грозовим Королем!')); };
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.clearTint(); k.setVisible(true).setAlpha(1); k.body.enable = true; };
};
function stormKingUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena, ph2 = k.hp <= k.maxHp / 2;
  if (ph2 && !k.ph2) { k.ph2 = true; sc.banner(tr('Король розлютився!'), 26); }
  k.t -= dt; updateShots(sc, dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'float'; k.t = 1600; k.cyc = 0; }
  if (k.state === 'float') {
    const cam = sc.cameras.main, tx = Math.min(A.x1 * TILE - 180, cam.scrollX + sc.scale.width - 170), ty = Phaser.Math.Clamp(p.y - 40, 110, WORLD_H - 140);   // hover at the right edge of the visible screen (phones are narrower than the arena)
    k.setVelocity((tx - k.x) * 1.5, (ty - k.y) * 1.2 + Math.sin(time / 300) * 40);
    if (k.t <= 0) {
      k.cyc++; const aim = Math.atan2(p.y - 60 - k.y, p.x - k.x);
      if (k.cyc % 3 === 0) { k.state = 'storm'; k.t = 1400; for (let i = -1; i <= 1; i++) lightning(sc, p.x + i * 130, 900 + Math.abs(i) * 200); sc.banner(tr('Блискавки!'), 22); }
      else if (ph2 && k.cyc % 3 === 1) { k.state = 'dive'; k.t = 900; k.tx = p.x; k.ty = p.y - 60; SFX.play('ready'); k.setTint(0xfff07a); }
      else { k.t = ph2 ? 1100 : 1500; for (const da of ph2 ? [-0.25, 0, 0.25] : [0]) shoot(sc, k.x - 60, k.y, Math.cos(aim + da) * 330, Math.sin(aim + da) * 330, { r: 16, col: 0xfff07a, hit: 22 }); SFX.play('swing'); }
    }
  } else if (k.state === 'storm') { k.setVelocity(0, Math.sin(time / 200) * 40); if (k.t <= 0) { k.state = 'float'; k.t = 1200; } }
  else if (k.state === 'dive') {
    if (k.t > 500) k.setVelocity(0, 0); else k.setVelocity((k.tx - k.x) * 4, (k.ty - k.y) * 4);
    if (k.t <= 0) { k.clearTint(); k.state = 'float'; k.t = 1400; }
  }
  k.setFlipX(p.x > k.x);
  // never leave the arena (stays on screen)
  const cm = sc.cameras.main; k.x = Phaser.Math.Clamp(k.x, Math.max(A.x0 * TILE + 120, cm.scrollX + 100), Math.min(A.x1 * TILE - 80, cm.scrollX + sc.scale.width - 90)); k.y = Phaser.Math.Clamp(k.y, 90, WORLD_H - 90);
}
MODES.fly = {
  create(sc) { sc.flying = false; sc.flyV = sc.LV.flySpeed || 190; sc.flyX = 0; },
  move(sc, c, dt) {
    if (!sc.flying) return false;
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0), vy = (c.down ? 1 : 0) - (c.jump ? 1 : 0);
    const base = sc.bossOn || sc.won || sc.bossSeen ? 0 : sc.flyV * (sc.catchK || 1);   // catchK: co-op catch-up
    p.setVelocity(base + vx * 240, vy * 270);
    if (p.y < 110) { p.y = 110; if (vy < 0) p.setVelocityY(0); } if (p.y > WORLD_H - 40) { p.y = WORLD_H - 40; if (vy > 0) p.setVelocityY(0); }
    if (vx) { p.facing = vx; p.setFlipX(vx < 0); } else if (!sc.bossOn) { p.facing = 1; p.setFlipX(false); }
    return true;
  },
  anim(sc, want) {
    if (!sc.flying) return;
    if (!sc.gliding && sc.flourishUntil > sc.time.now && !/_hurt$/.test(want)) return sc.ak + '_attack';
    if (/_(run|idle|up|down|crawl|slide)$/.test(want)) return sc.ak + '_idle';
  },
  // riding the Phantom the attack button makes it shoot small white orbs (same damage as a hit), so you fight from afar
  attack(sc) {
    if (!sc.flying || sc.gliding) return false;
    if ((sc.orbCd || 0) > sc.time.now) return true; sc.orbCd = sc.time.now + 260;
    const p = sc.player, d = p.facing || 1, o = sc.add.circle(sc.mount.x + d * 150, sc.mount.y + 6, 11, 0xffffff).setStrokeStyle(4, 0x9ff6ff).setDepth(15);
    (sc.orbs = sc.orbs || []).push({ o, vx: d * 720, life: 1300 }); SFX.play('swing');
    return true;
  },
  update(sc, dt, time) {
    const p = sc.player, cam = sc.cameras.main, w = sc.scale.width;
    for (const b of sc.orbs || []) {
      b.life -= dt; b.o.x += b.vx * dt / 1000;
      for (const m of sc.mobs.getChildren()) {
        if (!m.alive || !m.body || !m.body.enable || b.life <= 0) continue;
        if (b.o.x > m.body.x - 8 && b.o.x < m.body.right + 8 && b.o.y > m.body.y - 8 && b.o.y < m.body.bottom + 8) { if (!m.isBoss || sc.bossOn) { sc.damage(m, 1, Math.sign(b.vx)); sc.sparkle(b.o.x, b.o.y); sc.charge = Math.min(SUPER_MAX, sc.charge + (m.isBoss ? 0.5 : 1)); sc.hud(); } b.life = 0; }
      }
      if (b.life <= 0) b.o.destroy();
    }
    if (sc.orbs) sc.orbs = sc.orbs.filter((b: any) => b.life > 0);
    if (!sc.flying && sc.mount && Math.abs(p.x - sc.mount.x) < 70 && Math.abs(p.y - (sc.mount.y + 30)) < 90) mountUp(sc);
    if (sc.flying) {
      // the hero sits in the Phantom: legs cropped off, the Phantom's body drawn in front of the hips
      if (!sc.gliding) {
        if (p.low) sc.setLowBody(false);
        const fr = p.frame, SE = { c: 0.72, dx: 0, dy: -66 }; p.setCrop(0, 0, fr.width, fr.height * SE.c);
        sc.mount.setPosition(p.x + SE.dx * (p.flipX ? -1 : 1), p.y + SE.dy).setFlipX(p.flipX).setDepth(11);
        // a little show while riding: now and then the hero does their move (sword wave, trident up, a sip of coffee…), no effect on the game
        sc.flourishT = (sc.flourishT == null ? 3000 : sc.flourishT) - dt;
        if (sc.flourishT <= 0 && p.hurtT <= 0) { sc.flourishT = Phaser.Math.Between(3500, 6000); sc.flourishUntil = time + 520; p.play(sc.ak + '_attack', true); }
      } else sc.mount.setPosition(p.x - 14 * (p.flipX ? -1 : 1), p.y - 6).setFlipX(p.flipX).setDepth(11);
      if (sc.bossOn && !sc.bossSeen) { sc.bossSeen = true; cam.startFollow(p, true, 0.12, 0.1, 0, 60); }
      if (!sc.bossOn && !sc.won && !sc.bossSeen) {
        sc.flyX = Math.min(sc.L.W * TILE - w, Math.max(sc.flyX, Math.min(sc.flyX + sc.flyV * (sc.catchK || 1) * dt / 1000, p.x - 140)));
        cam.scrollX = sc.flyX;
        if (p.x < sc.flyX + 50) p.x = sc.flyX + 50; if (p.x > sc.flyX + w - 70) p.x = sc.flyX + w - 70;
        sc.stormT = (sc.stormT || 2200) - dt; if (sc.stormT <= 0 && sc.LV.storm !== false) { sc.stormT = Phaser.Math.Between(1700, 2600); lightning(sc, sc.flyX + w * Phaser.Math.FloatBetween(0.45, 0.9)); }
      }
    }
    for (const t of sc.tclouds || []) {
      t.t -= dt; const on = t.t < 500; if (t.t <= 0) t.t = 2200;
      t.z.clear(); if (on) { t.z.lineStyle(6, 0xfff6a0, 1); t.z.beginPath(); t.z.moveTo(-30, 20); t.z.lineTo(-6, 50); t.z.lineTo(-24, 70); t.z.lineTo(10, 110); t.z.strokePath(); }
      if (Math.abs(p.x - t.x) < 80 && Math.abs(p.y - 50 - t.y) < 60 + (on ? 50 : 0)) sc.hurt(p.x < t.x ? -1 : 1);
    }
    if (!sc.bossOn) updateShots(sc, dt);
  },
  respawn(sc) { clearShots(sc); if (sc.mount && sc.spawn.x > 14 * TILE) { sc.player.setPosition(sc.spawn.x, 260); mountUp(sc, true); sc.flyX = Math.max(0, sc.spawn.x - 200); } },
};
function mountUp(sc: LvScene, quiet?: boolean) {
  const p = sc.player; sc.flying = true; p.body.setAllowGravity(false); sc.tweens.killTweensOf(sc.mount);
  // take off: lift clear of the ground blocks first, so the Phantom never gets stuck in them
  if (!sc.gliding) { p.y = Math.min(p.y, 330); p.setVelocity(0, 0); sc.mount.setScale(0.78); }
  sc.cameras.main.stopFollow(); sc.flyX = sc.cameras.main.scrollX; sc.bossSeen = false;
  if (!quiet) { sc.banner(tr('Летимо!'), 30); SFX.play('check'); }
}

// ================= registry =================
const W2 = ['w2_bonfire', 'w2_nsky', 'w2_sea', 'w2_kelp', 'w2_storm', 'w2_clouds', 'w2_jelly', 'w2_phantom', 'w2_stormking', 'w2_strider', 'w2_surf', 'w2_mgolem'];
function defLevel(id: number, o: any) {
  LEVELS.push({ id, name: o.name, ready: true, medalTimes: o.medal } as (typeof LEVELS)[number]);
  LVL[id] = { ...o, art: true, preload(sc: Phaser.Scene) { loadArt(sc, o.lazy || W2); }, prepare(sc: Phaser.Scene) { worldAnims(sc); } };
  if (o.look) LOOK[id] = o.look;
}
defLevel(6, { name: tr('Нічне село'), build: buildLevel6, mode: 'night', medal: [110, 160, 220],
  bg: [['w2_nsky', 0, 0.03], ['bg_hills', 0, 0.2], ['bg_village', -70, 0.45]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'tile_plank', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level1', goal: 'custom', makeGoal: makeBonfire, winText: tr('Ніч минула!'),
  look: { tint: [0xffffff, 0x4a5888, 0x3a4878], haze: [0x0a0c30, 0.3], lip: [0xb8d8ff, 0.8] } });
defLevel(7, { name: tr('Підводний острів'), build: buildLevel7, mode: 'swim', medal: [120, 170, 230],
  bg: [['w2_sea', 0, 0.03], ['w2_kelp', 0, 0.3]], tiles: { '#': ['i2_sandtop', 'i2_sand'], '=': 'i2_rock', S: 'i2_rock', D: 'i2_sand', H: 'i2_sand', C: 'i2_rock' },
  water: ['i2_water', 'water2'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Скарб знайдено!'), ckTile: 'i2_rock',
  look: { tint: [0xffffff, 0xd8f0ff], haze: [0x0a3a70, 0.18], lip: [0xfff4c0, 0.9] } });
defLevel(8, { name: tr('Павуча втеча'), build: buildLevel8, mode: 'chase', medal: [70, 85, 110],
  bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'c3_scaffold', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
  water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Павуки відстали!'), lazy: [],
  look: { tint: [0x8a8e9c, 0x6a6e80], haze: [0x05060c, 0.34], lip: [0xb8f07a, 0.95] } });
defLevel(9, { name: tr('Лавовий серфінг'), build: buildLevel9, mode: 'surf', medal: [75, 95, 130],
  bg: [['n4_sky', 0, 0.03], ['n4_far', 0, 0.12], ['n4_mid', 0, 0.35]], tiles: { '#': ['n4_racktop', 'n4_rack'], '=': 'n4_basalt', S: 'n4_brick', D: 'n4_racktop', H: 'n4_rack' },
  lava: ['n4_lava', 'lava4'], water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Лаву подолано!'),
  look: { tint: [0xb08a80, 0x9a6a60, 0x7a4a46], haze: [0x2a0604, 0.34], lip: [0xffc070, 0.95] } });
defLevel(10, { name: tr('Політ на Фантомі'), build: buildLevel10, mode: 'fly', medal: [100, 140, 190],
  bg: [['w2_storm', 0, 0.03], ['w2_clouds', 0, 0.3]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_stone', S: 'k5_stone', D: 'k5_stone', H: 'k5_stone' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'custom', winText: tr('Гроза минула!'), ckTile: 'k5_stone',
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'n4_portal').setOrigin(0.5, 0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xb8f0ff); txt(sc, x, 120, tr('Додому!'), 18, '#9ff6ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xc8c8e0], haze: [0x1a1838, 0.12], lip: [0xe4ecff, 0.95] } });

// ================= world 3: Зима =================
WORLDS.push({ name: tr('Зима') });
MOBS.stray = { tex: 'skeleton_walk', body: [70, 170, 75, 175], hp: 2, speed: 60, init(sc, m) { m.baseTint = 0xbfe8ff; m.setTint(m.baseTint); } };
MOBS.iceslime = { tex: 'c3_slime', body: [45, 50, 125, 110], hp: 3, speed: 60, split: 'iceslimeS', init(sc, m) { m.baseTint = 0x9fe0ff; m.setTint(m.baseTint); m.hopT = 600; m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) { m.hopT -= dt; const on = m.body.blocked.down; if (on && m.hopT <= 0) { m.hopT = 900; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setVelocity(m.dir * 140, -504); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); } m.setFlipX(m.dir < 0); } };MOBS.iceslimeS = { tex: 'c3_slime', body: [45, 50, 125, 110], hp: 1, speed: 80, init(sc, m) { m.baseTint = 0x9fe0ff; m.setTint(m.baseTint); m.hopT = 300; m.setScale(CS * 0.6); m.anims.stop(); m.setFrame(0); },
  upd(sc, m, dt) { m.hopT -= dt; const on = m.body.blocked.down; if (on && m.hopT <= 0) { m.hopT = 700; m.dir = Math.sign(sc.player.x - m.x) || m.dir; m.setVelocity(m.dir * 150, -360); m.setFrame(1); } else if (on) { m.setVelocityX(0); m.setFrame(0); } m.setFlipX(m.dir < 0); } };
// rolling snowballs: a spawner throws one down the slope when the hero comes near
EXT_ENTS.snowroll = (sc, x, y) => { (sc.snowballs = sc.snowballs || []).push({ x, y, t: 0 }); };
function updateSnowRolls(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const s of sc.snowballs || []) { s.t -= dt; if (s.t <= 0 && s.x - p.x < 900 && s.x > p.x + 200) { s.t = 2600; shoot(sc, s.x, s.y - 26, -230, 0, { r: 24, col: 0xffffff, hit: 30, life: 6000 }); } }
}

// ---------- 11: Санчата з гори (mode ride) ----------
function buildLevel11() {
  const b = mk(230), G = b.G;
  b.ground(0, 30); b.ent('start', 3); b.gems(8, 10, 7);
  b.ent('tree', 24); b.gems(23, 25, 5);
  b.ground(34, 60); b.ent('tree', 40); b.ent('stray', 47); b.ground(52, 55, '#', 8); b.gems(52, 55, 6); b.ent('snowroll', 58);
  b.ground(64, 90); b.ent('check', 65); b.ent('tree', 72); b.ent('tree', 80); b.gems(70, 74, 6); b.ent('iceslime', 86);
  b.ground(95, 98); b.ground(102, 130); b.ent('tree', 110); b.ent('snowroll', 124); b.ent('stray', 118); b.gems(104, 106, 6);
  b.ground(134, 160); b.ent('check', 135); b.ground(140, 146, '#', 8); b.ent('tree', 152); b.gems(141, 145, 5); b.ent('snowroll', 158);
  b.ground(164, 167); b.ground(171, 229); b.ent('tree', 178); b.ent('stray', 186); b.ent('tree', 194); b.gems(198, 202, 7); b.ent('snowroll', 206); b.ent('iceslime', 212);
  b.ent('end', 224);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Сноуборд з гори') };
}
EXT_ENTS.tree = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(4);
  for (let k = 0; k < 3; k++) { const w = 46 - k * 10, yy = y - 20 - k * 30; g.fillStyle(0x1c1420, 1); g.fillTriangle(x - w - 4, yy + 4, x + w + 4, yy + 4, x, yy - 56); g.fillStyle(k % 2 ? 0x2a6a5a : 0x347a68, 1); g.fillTriangle(x - w, yy, x + w, yy, x, yy - 50); g.fillStyle(0xffffff, 1); g.fillTriangle(x - 12, yy - 38, x + 12, yy - 38, x, yy - 50); }
  g.fillStyle(0x1c1420, 1); g.fillRect(x - 9, y - 22, 18, 22); g.fillStyle(0x6a4a2a, 1); g.fillRect(x - 6, y - 20, 12, 20);
  (sc.obstacles = sc.obstacles || []).push({ x, top: y - 120, w: 30, hit: false });
};
MODES.ride = {
  create(sc) {
    sc.rideV = sc.LV.rideSpeed || 290; sc.rideWait = 1200;
    sc.vehicle = sc.add.sprite(0, 0, sc.LV.vehicle).setDepth(11).setScale(sc.LV.vehicleScale || 0.8);
    if (sc.LV.vehicleAnim) sc.vehicle.play(sc.LV.vehicleAnim);
    sc.banner(sc.LV.rideText || tr('Поїхали!'), 30);
  },
  move(sc, c, dt, time, onGround) {
    const p = sc.player;
    if (sc.rideWait > 0) { sc.rideWait -= dt; p.setVelocityX(0); return true; }
    sc.duckT = Math.max(0, (sc.duckT || 0) - dt);   // after hitting a beam the hero stays ducked for a moment to slip under it
    if ((c.down || sc.duckT > 0) && onGround) { if (!p.low) sc.setLowBody(true); } else if (p.low && sc.headroomFree()) sc.setLowBody(false);
    p.setVelocityX(sc.won ? 0 : sc.rideV * (p.speedT > 0 ? 1.2 : 1) * (sc.catchK || 1));
    if (c.jump && !sc.jumpHeld && onGround && !p.low) { p.setVelocityY(-JUMP); SFX.play('jump'); }
    if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
    p.facing = 1; p.setFlipX(false);
    return true;
  },
  anim(sc, want, onGround) { if (!sc.player.low && onGround && /_(run|idle)$/.test(want)) return sc.ak + '_idle'; },
  update(sc, dt, time) {
    const p = sc.player; sc.vehicle.setPosition(p.x + (sc.LV.vehicleDx || 0), p.y + (sc.LV.vehicleDy || 4));
    // a real crash only when a block is actually in front (tile seams on flat ground also report «blocked»)
    const g = sc.L.grid, cx = Math.floor((p.body.right + 6) / TILE), head = Math.floor((p.body.y + 4) / TILE), feet = Math.floor((p.body.bottom - 10) / TILE);
    let wall = false; for (let r = head; r <= feet; r++) if (g[r] && isSolid(g[r][cx])) wall = true;
    if (p.body.blocked.right && !wall) { p.y -= 2; p.setVelocityX(sc.rideV); }
    if (p.body.blocked.right && wall && !sc.won && sc.rideWait <= 0) {
      // crashed: under a low beam → duck through it, into a step → hop over it
      sc.hurt(-1);
      if (g[head] && isSolid(g[head][cx]) && !(g[feet] && isSolid(g[feet][cx]))) { sc.setLowBody(true); p.hurtT = 0; p.setVelocity(sc.rideV, 0); sc.duckT = 1200; } else p.setVelocity(60, -780);
    }
    for (const o of sc.obstacles || []) if (!o.hit && Math.abs(p.x - o.x) < o.w) { if (p.y > o.top) { o.hit = true; sc.hurt(-1); p.setVelocityY(-500); } else if (o.roof) o.hit = true; }
    updateSnowRolls(sc, dt); updateShots(sc, dt); stompCheck(sc, dt);
  },
  respawn(sc) { sc.rideWait = 900; clearShots(sc); (sc.obstacles || []).forEach((o: any) => { if (o.x > sc.player.x) o.hit = false; }); },
};

// ---------- 12: Крижане озеро (mode ice) ----------
function buildLevel12() {
  const b = mk(180), G = b.G;
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 8, 7); b.ent('stray', 12);
  b.pool(15, 40, 'W', G + 1); b.plat(15, 40, G, 'I'); b.gems(20, 22, 7); b.ent('iceslime', 26); b.gems(33, 35, 7);
  b.ground(41, 52); b.ent('check', 42); b.ent('stray', 48); b.ent('chest', 51);
  b.pool(53, 80, 'W', G + 1); b.plat(53, 58, G, 'I'); b.plat(61, 63, 7, 'I'); b.plat(66, 69, 5, 'I'); b.gems(66, 69, 4); b.plat(72, 74, 7, 'I'); b.plat(77, 80, G, 'I'); b.ent('iceslime', 78, G);
  b.ground(81, 96); b.ent('check', 82); b.ent('stray', 88); b.plat(90, 93, 6, '#'); b.ent('chest', 92, 6); b.ent('iceslime', 95);
  b.pool(97, 130, 'W', G + 1); for (const [a, c, r] of [[97, 100, G], [103, 105, 8], [108, 110, 7], [113, 116, 8], [119, 121, 7], [124, 126, 8], [128, 130, G]]) b.plat(a, c, r, 'I');
  b.gems(108, 110, 6); b.gems(119, 121, 6); b.ent('stray', 114, 8);
  b.ground(131, 179); b.ent('check', 132); b.ent('iceslime', 138); b.ent('stray', 144); b.ent('chest', 150); b.ent('iceslime', 156); b.gems(160, 164, 7); b.ent('stray', 166);
  b.ent('end', 174);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижане озеро') };
}
MODES.ice = {
  create(sc) { sc.cracks = {}; sc.banner(tr('Слизько! Крига тріскає!'), 22); },
  move(sc, c, dt, time, onGround) {
    const p = sc.player, dir = (c.right ? 1 : 0) - (c.left ? 1 : 0), vx = p.body.velocity.x;
    if (p.low || (c.down && onGround)) return false;   // slide / crawl: the normal controls handle it
    const k = onGround ? 1.7 : 3.2; let nv = vx + (dir * RUN * (p.speedT > 0 ? 1.5 : 1) - vx) * Math.min(1, k * dt / 1000); if (!dir && Math.abs(nv) < 6) nv = 0;
    if (p.attacking > 0 && onGround) nv *= 0.97;
    p.setVelocityX(nv); if (dir) { p.facing = dir; p.setFlipX(dir < 0); }
    if (c.jump && onGround && !sc.jumpHeld) { p.setVelocityY(-JUMP); SFX.play('jump'); sc.puff(p.x, p.y); }
    if (!c.jump && p.body.velocity.y < -200) p.setVelocityY(p.body.velocity.y * 0.85);
    return true;
  },
  update(sc, dt, time) {
    const p = sc.player, onG = p.body.blocked.down || p.body.touching.down, grid = sc.L.grid;
    if (onG) {
      const r = Math.floor((p.body.bottom + 4) / TILE), c0 = Math.floor((p.body.x + 4) / TILE), c1 = Math.floor((p.body.right - 4) / TILE);
      for (let cx = c0; cx <= c1; cx++) if (grid[r] && grid[r][cx] === 'I') {
        const key = cx + ',' + r, cr = sc.cracks[key] = sc.cracks[key] || { t: 0, st: 0, cx, r };
        cr.t += dt; const tile = sc.tileAt[key];
        if (cr.st === 0 && cr.t > 700) { cr.st = 1; tile.setTexture('w3_icecrack').setDisplaySize(TILE, TILE); SFX.tone(900, 400, 0.08, 'square', 0.05); }
      }
    }
    for (const key in sc.cracks) {
      const cr = sc.cracks[key], tile = sc.tileAt[key]; if (cr.st === 0) continue;
      cr.t += dt;
      if (cr.st === 1 && cr.t > 1150) { cr.st = 2; cr.t = 0; tile.body.enable = false; tile.setVisible(false); grid[cr.r][cr.cx] = '.'; SFX.noise(0.15, 0.15, 2400); for (let i = 0; i < 4; i++) { const sh = sc.add.rectangle(tile.x, tile.y, 14, 14, 0xcff4ff).setDepth(9); sc.tweens.add({ targets: sh, x: sh.x + Phaser.Math.Between(-40, 40), y: sh.y + 80, alpha: 0, angle: 180, duration: 500, onComplete: () => sh.destroy() }); } }
      else if (cr.st === 2 && cr.t > 5000) { cr.st = 0; cr.t = 0; tile.body.enable = true; tile.setVisible(true).setTexture('w3_ice').setDisplaySize(TILE, TILE); grid[cr.r][cr.cx] = 'I'; }
    }
  },
};

// ---------- 13: Вагонетка в шахті (mode ride) ----------
function buildLevel13() {
  const b = mk(240), G = b.G;
  b.ceil(0, 239, 0);
  b.ground(0, 30, '='); b.ground(0, 30, '#', G + 1); b.ent('start', 3); b.gems(8, 12, 7); b.ceil(20, 23, 6); b.gems(20, 23, 8);
  b.ground(34, 52, '='); b.ground(34, 52, '#', G + 1); b.ent('bat', 42, 4); b.gems(44, 46, 6);
  b.ground(55, 62, '#', 7); b.plat(55, 62, 7, '='); b.gems(56, 61, 5); b.ground(63, 80, '='); b.ground(63, 80, '#', G + 1); b.ent('check', 66); b.ceil(72, 76, 6); b.gems(72, 76, 8);
  b.ground(84, 100, '='); b.ground(84, 100, '#', G + 1); b.ent('spider', 92); b.ent('bat', 97, 3);
  b.ground(103, 110, '#', 6); b.plat(103, 110, 6, '='); b.gems(104, 109, 4); b.ground(111, 130, '='); b.ground(111, 130, '#', G + 1); b.ent('check', 114); b.ceil(120, 125, 6); b.ent('slime', 128);
  b.ground(134, 140, '='); b.ground(134, 140, '#', G + 1); b.ground(144, 150, '='); b.ground(144, 150, '#', G + 1); b.ground(154, 175, '='); b.ground(154, 175, '#', G + 1); b.ent('check', 156); b.ent('golem', 166); b.ceil(170, 173, 6);
  b.ground(179, 239, '='); b.ground(179, 239, '#', G + 1); b.ent('bat', 186, 4); b.gems(190, 196, 7); b.ceil(200, 205, 6); b.gems(200, 205, 8); b.ent('spider', 212);
  b.ent('end', 232);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вагонетка в шахті') };
}

// ---------- 14: Тиха фортеця (mode stealth) ----------
function buildLevel14() {
  const b = mk(190), G = b.G;
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7);
  b.ent('hide', 14); b.ent('sguard', 22, G, { range: 4 }); b.ent('hide', 30); b.gems(25, 27, 7);
  b.plat(34, 38, 6); b.ent('chest', 36, 6); b.ent('check', 42); b.ent('hide', 48); b.ent('sguard', 56, G, { range: 5 }); b.ent('hide', 63);
  b.plat(66, 70, 6); b.gems(66, 70, 5); b.ent('sguard', 74, G, { range: 3 }); b.ent('hide', 80); b.ent('check', 84);
  b.ent('hide', 90); b.ent('sguard', 98, G, { range: 5 }); b.ent('sguard', 104, G, { range: 3 }); b.ent('hide', 108); b.gems(110, 112, 7); b.ent('chest', 114);
  b.ent('check', 118); b.plat(122, 126, 6); b.ent('sguard', 124, 6, { range: 2 }); b.ent('hide', 130); b.ent('sguard', 138, G, { range: 5 }); b.ent('hide', 145);
  b.ent('check', 150); b.ent('sguard', 158, G, { range: 4 }); b.ent('hide', 165); b.ent('sguard', 172, G, { range: 4 }); b.ent('hide', 178); b.gems(180, 182, 7);
  b.ent('end', 186);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тиха фортеця') };
}
MOBS.sguard = { tex: 'k5_guard_walk', body: [185, 175, 70, 205], hp: 2, speed: 42,
  init(sc, m) {
    m.cone = sc.add.graphics().setDepth(7); m.waitT = 0; (sc.guards = sc.guards || []).push(m);
    // patrol only over free floor: stop the route before a wall, a step or a gap
    const g = sc.L.grid, c0 = Math.floor(m.x / TILE), fr = Math.floor((m.y + 6) / TILE), R = (sc.spawnEnt && sc.spawnEnt.range) || m.range || 4;
    const free = (c: number) => g[fr] && isSolid(g[fr][c]) && !isSolid((g[fr - 1] || [])[c]) && !isSolid((g[fr - 2] || [])[c]);
    let a = c0, b = c0; while (a > c0 - R && free(a - 1)) a--; while (b < c0 + R && free(b + 1)) b++;
    m.minX = a * TILE + 30; m.maxX = (b + 1) * TILE - 30;
    m.warnT = 0; if (sc.guards.length === 1) m.speed *= 0.6;   // the first guard is slow: a calm place to learn
  },
  upd(sc, m, dt) {
    if (m.waitT > 0) { m.waitT -= dt; m.setVelocityX(0); m.anims.pause(); return; }
    m.anims.resume();
    const turn = () => { m.dir *= -1; m.waitT = 1300; m.setVelocityX(0); };
    if ((m.dir > 0 && m.x >= m.maxX) || (m.dir < 0 && m.x <= m.minX) || m.body.blocked.left || m.body.blocked.right) { if (m.body.blocked.right) m.dir = 1; if (m.body.blocked.left) m.dir = -1; turn(); return; }
    m.setVelocityX(m.dir * m.speed); m.setFlipX(m.dir < 0);
  } };
// hiding bush: a pile of leaf cubes (Minecraft-like leaves), in front of the hero so it really covers them
EXT_ENTS.hide = (sc, x, y) => {
  const g = sc.add.graphics().setDepth(12), C = 44, w = 70;
  const cubes = [[-1.5, 0], [-0.5, 0], [0.5, 0], [-1, 1], [0, 1], [1, 1]];   // [column, row from the ground]: 2 rows, the hidden hero's head shows
  for (const [cx, r] of cubes) {
    const bx = x + cx * C - C / 2, by = y - (r + 1) * C;
    g.fillStyle(0x1c1420, 1); g.fillRect(bx - 3, by - 3, C + 6, C + 6);
    g.fillStyle(0x2f7a32, 1); g.fillRect(bx, by, C, C);
    // leaf speckles: lighter and darker squares
    const h = (k: number) => ((Math.sin((bx + k * 37) * 12.9898 + (by + k * 11) * 78.233) * 43758.5453) % 1 + 1) % 1;
    for (let k = 0; k < 7; k++) { g.fillStyle(k % 2 ? 0x4fa84a : 0x22602a, 1); g.fillRect(bx + 4 + Math.floor(h(k) * 4) * 9, by + 4 + Math.floor(h(k + 9) * 4) * 9, 9, 9); }
    g.fillStyle(0x6ac85a, 0.8); g.fillRect(bx, by, C, 5);
  }
  (sc.hides = sc.hides || []).push({ x, w, y, g });
};
MODES.stealth = {
  // no words, only signs (players from 5 years old):
  //  hide spots glow green, a bouncing ⬇ marks the next one; hidden = bush rustles, hero see-through, a closed eye over him
  //  watchers: calm (yellow beam) → «?» + orange beam + ding, half a second to get away → «!» red, the hero spins back to the flag
  // reusable for later stealth levels in other styles (watchers: guards / cameras / searchlights, hide spots: bushes / barrels)
  create(sc) {
    sc.seen = 0; lightTexture(sc); const w = sc.scale.width;
    sc.dark = sc.add.renderTexture(0, 0, w + 4, H).setOrigin(0).setScrollFactor(0).setDepth(50);
    sc.lightImg = sc.make.image({ key: W_LIGHT, add: false }).setOrigin(0.5);
    sc.coneG = sc.make.graphics({ add: false } as Phaser.Types.GameObjects.Graphics.Options);
    sc.stealthG = sc.add.graphics().setDepth(60);   // icons: arrow, closed eye, «?», «!»
  },
  update(sc, dt, time) {
    const p = sc.player, cam = sc.cameras.main, rt = sc.dark, w = sc.scale.width, G = sc.stealthG; sc.seen = Math.max(0, sc.seen - dt);
    const hidden = (sc.hides || []).some((h: any) => Math.abs(p.x - h.x) < h.w - 6) && (p.body.blocked.down || p.body.touching.down);
    p.setAlpha(hidden ? 0.45 : p.alpha);
    if (hidden && !sc.wasHidden) SFX.tone(500, 800, 0.08, 'sine', 0.04);
    sc.wasHidden = hidden;
    G.clear();
    // hide spots: soft green glow; the hidden one rustles; a bouncing arrow over the next one ahead
    let next: any = null;
    for (const h of sc.hides || []) {
      const inIt = hidden && Math.abs(p.x - h.x) < h.w - 6;
      h.g.x = inIt ? Math.sin(time / 45) * 2.5 : 0;
      G.fillStyle(0x7dff6a, 0.12 + 0.08 * Math.sin(time / 260)); G.fillEllipse(h.x, h.y - 44, 190, 120);
      if (!next && h.x > p.x - 20 && h.x - p.x < 700) next = h;
    }
    if (next && !hidden) { const ay = next.y - 150 + Math.sin(time / 160) * 10, ax = next.x;
      G.fillStyle(0x1c1420, 1); G.fillTriangle(ax - 26, ay - 6, ax + 26, ay - 6, ax, ay + 26); G.fillRect(ax - 12, ay - 36, 24, 34);
      G.fillStyle(0x7dff6a, 1); G.fillTriangle(ax - 19, ay - 2, ax + 19, ay - 2, ax, ay + 18); G.fillRect(ax - 7, ay - 31, 14, 31); }
    if (hidden) { const ex = p.x, ey = p.y - 205;   // closed eye
      G.fillStyle(0x1c1420, 0.85); G.fillCircle(ex, ey, 26);
      G.lineStyle(6, 0x9ff09a, 1); G.beginPath(); G.arc(ex, ey - 6, 16, 0.25, Math.PI - 0.25, false); G.strokePath();
      for (const k of [-1, 0, 1]) G.lineBetween(ex + k * 10, ey + 8, ex + k * 13, ey + 16); }
    // darkness with the lights cut out
    if (rt) {
      rt.clear(); rt.fill(0x081030, 0.62);
      const li = sc.lightImg, put = (x: number, y: number, r: number) => { const sx = x - cam.scrollX, sy = y - cam.scrollY; if (sx < -r || sx > w + r) return; li.setScale(r * 2 / 256); rt.erase(li, sx, sy); };
      put(p.x, p.y - 60, 170);
      for (const h of sc.hides || []) put(h.x, h.y - 40, 90);
      if (sc.partner && sc.partner.active) put(sc.partner.x, sc.partner.y - 60, 150);
      const cg = sc.coneG; cg.clear();
      for (const m of sc.guards || []) { if (!m.alive || !m.active) continue; put(m.x, m.y - 80, 100);
        const dir = m.flipX ? -1 : 1, x0 = m.x + dir * 24 - cam.scrollX, y0 = m.y - 96 - cam.scrollY;
        cg.fillStyle(0xffffff, 1); cg.fillTriangle(x0, y0, x0 + dir * 270, y0 - 110, x0 + dir * 270, y0 + 96); }
      rt.erase(cg, 0, 0);
    }
    for (const m of sc.guards || []) {
      m.cone.clear(); if (!m.alive || !m.active) continue;
      m.cone.setDepth(51);
      const dir = m.flipX ? -1 : 1, x0 = m.x + dir * 24, y0 = m.y - 96, L = 270;
      const dx = (p.x - x0) * dir, py = p.y - 60;
      const inBeam = !hidden && !sc.respawning && p.inv <= 0 && dx > 0 && dx < L && py > y0 - 110 * dx / L - 10 && py < y0 + 96 * dx / L + 10;
      // calm → warning («?», half a second to get away) → caught («!»)
      if (inBeam && sc.seen <= 0) { if (m.warnT <= 0) SFX.tone(900, 1300, 0.12, 'square', 0.05); m.warnT += dt; } else m.warnT = 0;
      const warn = m.warnT > 0, caught = sc.seen > 0 && m.caughtMe;
      const col = caught ? 0xff4a3a : warn ? 0xffa030 : 0xfff0a0, core = caught ? 0xff8a7a : warn ? 0xffc070 : 0xfff6c0;
      m.cone.fillStyle(col, 0.28); m.cone.fillTriangle(x0, y0, x0 + dir * L, y0 - 110, x0 + dir * L, y0 + 96);
      m.cone.fillStyle(core, 0.3); m.cone.fillTriangle(x0, y0, x0 + dir * L, y0 - 60, x0 + dir * L, y0 + 46);
      m.cone.fillStyle(0xffffff, 1); m.cone.fillCircle(x0, y0, 9); m.cone.fillStyle(0xffd23f, 1); m.cone.fillCircle(x0, y0, 6);
      if (warn || caught) { const ix = m.x, iy = m.y - 250 - (caught ? 0 : Math.abs(Math.sin(time / 90)) * 8), c2 = caught ? 0xff3d5a : 0xffa030;
        G.fillStyle(0x1c1420, 1); G.fillCircle(ix, iy, 30); G.fillStyle(c2, 1); G.fillCircle(ix, iy, 25); G.fillStyle(0xffffff, 1);
        if (caught) { G.fillRect(ix - 5, iy - 16, 10, 20); G.fillCircle(ix, iy + 12, 5); }
        else { G.lineStyle(7, 0xffffff, 1); G.beginPath(); G.arc(ix, iy - 6, 9, Math.PI, Math.PI * 2.4, false); G.strokePath(); G.fillRect(ix - 3.5, iy + 4, 7, 6); G.fillCircle(ix, iy + 15, 4.5); } }
      if (m.warnT > 500) {
        m.warnT = 0; sc.guards.forEach((o: any) => o.caughtMe = false); m.caughtMe = true;
        sc.seen = 2500; m.waitT = 900; SFX.play('ready'); sc.cameras.main.flash(200, 255, 80, 60);
        heroSpin(sc);
        sc.time.delayedCall(450, () => sc.player.active && sc.fallOut(false));
      }
    }
  },
};

// ---------- 15: Крижаний Голем (boss) ----------
function buildLevel15() {
  const b = mk(150), G = b.G;
  b.ground(0, 14); b.ent('start', 3); b.gems(6, 8, 7); b.ent('stray', 12);
  b.pool(15, 18, 'W'); b.plat(16, 17, 7, 'I'); b.ent('d', 16, 6);
  b.ground(19, 36); b.ent('chest', 22); b.ent('iceslime', 26); b.plat(29, 33, 6, 'I'); b.gems(30, 32, 5); b.ent('stray', 35);
  b.pool(37, 40, 'W'); b.plat(38, 39, 7, 'I');
  b.ground(41, 58); b.ent('check', 42); b.gems(46, 47, 7); b.ent('stray', 50); b.plat(53, 55, 6); b.ent('chest', 54, 6);
  b.pool(59, 70, 'W'); b.plat(59, 62, 8, 'I'); b.plat(66, 70, 8, 'I'); b.ent('iceslime', 68, 8); b.gems(63, 64, 6);
  b.ground(71, 90); b.ent('check', 72); b.ent('stray', 78); b.plat(81, 84, 6, 'I'); b.gems(82, 83, 5); b.ent('iceslime', 86); b.ent('chest', 89);
  b.pool(91, 94, 'W'); b.plat(92, 93, 7, 'I');
  b.ground(95, 118); b.ent('stray', 100); b.gems(103, 104, 7); b.ent('iceslime', 108); b.ent('stray', 112); b.ent('check', 116);
  b.ground(119, 143, 'D'); for (let x = 119; x <= 143; x++) for (let y = G + 1; y < ROWS; y++) b.set(x, y, 'H');
  b.plat(123, 124, 7); b.plat(129, 131, 7); b.plat(137, 138, 7); b.plat(126, 127, 5); b.plat(134, 135, 5); b.plat(130, 131, 3);
  b.ent('icegolem', 134);
  b.ground(144, 149); b.ent('end', 147);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Крижаний Голем'), arena: { x0: 119, x1: 143, trigger: 121 } };
}
EXT_ENTS.icegolem = (sc, x, y) => {
  sc.spawnGolem(x, y); const k = sc.king!, ICE = 0xa8e8ff;
  k.bossName = tr('КРИЖАНИЙ ГОЛЕМ'); k.introName = tr('Крижаний Голем!'); k.lavaText = tr('Лід! Стрибай на острівці!');
  // lava golem art turned to ice: hue shift (WebGL), plain tint as the fallback
  if (k.preFX) { const cm = k.preFX.addColorMatrix(); cm.hue(175); cm.brightness(1.7, true); k.preFX.addGlow(0xbff4ff, 3, 0, false, 0.1, 10); } else { k.baseTint = ICE; k.setTint(ICE); }
  k.bossUpdate = (dt: number, time: number) => { sc.updateGolem(k, dt, time); if (k.alive && k.baseTint && !k.isTinted) k.setTint(ICE); (sc.lavaSprites || []).forEach((s: any) => s.setTint(0x9fe8ff)); (sc.rocks || []).forEach((r: any) => r.setTint(0xd8f8ff)); };
};

// ================= world 4: Небо і Енд =================
WORLDS.push({ name: tr('Небо і Енд') });
MOBS.ender = { tex: 'w4_ender', body: [40, 100, 70, 220], hp: 3, speed: 50, rate: 6,
  // a pale violet outline, so the black body stays visible on the dark End sky (outdoors on a bright phone screen too)
  init(sc, m) { m.tpT = 2500 + Math.random() * 1500; m.setScale(CS * 1.1); if (m.preFX) m.preFX.addGlow(0xe8c8ff, 3, 0, false, 0.1, 10); },
  // a hit makes him angry, vanish and reappear behind the hero (a bit farther away), then charge again
  onHit(sc: LvScene, m: GameMob) { enderRage(m); if (m.hp > 0) enderTp(sc, m, -1); },
  upd(sc, m, dt) {
    if (m.tpping) { m.setVelocity(0, 0); return; }
    const p = sc.player, dx = p.x - m.x; m.tpT -= dt;
    if (!m.angry && Math.abs(dx) < 230 && Math.abs(p.y - m.y) < 140) enderRage(m);
    if (Math.abs(dx) < 520 && m.tpT <= 0) { m.tpT = 3600; enderTp(sc, m, -1); return; }
    if (m.angry) {   // charge straight at the hero, 30% faster, but never off a ledge
      m.dir = Math.sign(dx) || m.dir; const ah = m.x + m.dir * 40, rw = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], ok = rw && isSolid(rw[Math.floor(ah / TILE)]);
      m.setVelocityX(ok && Math.abs(dx) > 12 ? m.dir * m.speed * 1.3 : 0); m.setFlipX(m.dir < 0); return;
    }
    const ahead = m.x + m.dir * 40, row = sc.L.grid[Math.floor((m.body.bottom + 6) / TILE)], solid = row && isSolid(row[Math.floor(ahead / TILE)]);
    if (Math.abs(dx) < 300) m.dir = Math.sign(dx) || m.dir; else if (!solid || m.body.blocked.left || m.body.blocked.right) m.dir *= -1;
    m.setVelocityX(solid ? m.dir * m.speed : 0); m.setFlipX(m.dir < 0);
  } };
// angry Enderman: mouth open (glowing violet), stronger glow, runs at the hero
function enderRage(m: GameMob) {
  if (m.angry) return; m.angry = true; m.play('w_ender_angry');
  if (m.preFX) m.preFX.addGlow(0xc060ff, 5, 0, false, 0.1, 12); SFX.tone(200, 90, 0.25, 'sawtooth', 0.05);
}
// Enderman teleport: purple warning swirl where he will appear (~0.5 s), he fades out, then pops up there.
// side -1 = behind the hero (opposite to where the hero looks); falls back to the other side if that spot is a wall or a gap.
function enderSpot(sc: LvScene, x: number, nearY: number) {
  const gy = sc.groundBelow(x, nearY - 40), g = sc.L.grid, c = Math.floor(x / TILE), r = Math.round(gy / TILE);
  return gy && gy < WORLD_H && Math.abs(gy - nearY) < TILE * 1.5 && [1, 2, 3, 4].every(k => !isSolid((g[r - k] || [])[c])) ? gy : 0;
}
function enderTp(sc: LvScene, m: GameMob, side: number) {
  if (m.tpping || !m.alive) return;
  const p = sc.player, f = p.facing || 1;
  const dist = m.angry ? 220 : 140;   // an angry one lands a bit farther and runs in
  let nx = p.x + side * f * dist, gy = enderSpot(sc, nx, p.y);
  if (!gy) { nx = p.x - side * f * dist; gy = enderSpot(sc, nx, p.y); }
  if (!gy) return;
  m.tpping = true; m.harmless = true; m.setVelocity(0, 0);
  const warn: Phaser.GameObjects.Rectangle[] = []; for (let i = 0; i < 10; i++) { const c = sc.add.rectangle(nx + Phaser.Math.Between(-26, 26), gy - Phaser.Math.Between(10, 170), 10, 10, i % 2 ? 0xc060ff : 0xe0a0ff).setDepth(9).setAlpha(0); warn.push(c); sc.tweens.add({ targets: c, alpha: 1, y: c.y - 20, duration: 250, yoyo: true, repeat: 1, delay: i * 25 }); }
  const ring = sc.add.ellipse(nx, gy - 4, 90, 22, 0xc060ff, 0.5).setDepth(8); sc.tweens.add({ targets: ring, scaleX: 1.4, alpha: 0.2, yoyo: true, repeat: 1, duration: 230 });
  for (let i = 0; i < 6; i++) { const c = sc.add.rectangle(m.x + Phaser.Math.Between(-26, 26), m.y - Phaser.Math.Between(10, 170), 10, 10, 0xc060ff).setDepth(9); sc.tweens.add({ targets: c, alpha: 0, y: c.y - 40, duration: 450, onComplete: () => c.destroy() }); }
  sc.tweens.add({ targets: m, alpha: 0, duration: 200 }); SFX.tone(300, 900, 0.15, 'sine', 0.06);
  sc.time.delayedCall(500, () => {
    warn.forEach(c => c.destroy()); ring.destroy(); if (!m.active || !m.alive) return;
    m.setPosition(nx, gy - 4); m.dir = Math.sign(p.x - nx) || 1; m.setFlipX(m.dir < 0); m.stun = 350;
    sc.tweens.add({ targets: m, alpha: 1, duration: 150 }); m.tpping = false; m.harmless = false; SFX.tone(900, 300, 0.12, 'sine', 0.05);
  });
}
MOBS.mummy = { tex: 'zombie_walk', body: [120, 140, 75, 205], hp: 3, speed: 40, init(sc, m) { m.baseTint = 0xf2e2b8; m.setTint(m.baseTint); } };
MOBS.scorp = { tex: 'i2_crab_walk', body: [45, 45, 120, 75], hp: 2, speed: 120, init(sc, m) { m.baseTint = 0x7a5a2a; m.setTint(m.baseTint); m.dashT = 0; m.dashOn = true; },
  upd(sc, m, dt) { m.dashT -= dt; if (m.dashT <= 0) { m.dashOn = !m.dashOn; m.dashT = m.dashOn ? 700 : 500; } const dx = sc.player.x - m.x; if (Math.abs(dx) < 300) m.dir = Math.sign(dx) || m.dir; if (m.body.blocked.left || m.body.blocked.right) m.dir *= -1; m.setVelocityX(m.dashOn ? m.dir * m.speed : 0); m.setFlipX(m.dir < 0); } };
// moving platforms (cloud blocks): ride along, kept in step with the hero standing on them
EXT_ENTS.mplat = (sc, x, y, e) => {
  if (!sc.mplatG) { sc.mplatG = sc.physics.add.group({ allowGravity: false, immovable: true }); sc.physics.add.collider(sc.mobs, sc.mplatG); }   // the hero's collider is added by the mode (the hero does not exist yet)
  const w = e.w || 3, row = e.row, tex = sc.LV.platTex || 'w4_cloud';
  const c = sc.add.tileSprite(x - TILE / 2 + w * TILE / 2, row * TILE + TILE / 2, w * TILE, TILE, tex).setTileScale(TILE / 96).setDepth(3) as Phaser.GameObjects.TileSprite & { body: Phaser.Physics.Arcade.Body; x0: number; x1: number; y0: number; y1: number; spd: number; deco: Phaser.GameObjects.Graphics };
  sc.mplatG.add(c); c.body.setAllowGravity(false); c.body.setImmovable(true); c.body.pushable = false;
  c.x0 = c.x - (e.dx || 0) * TILE * 0.5; c.x1 = c.x + (e.dx || 0) * TILE * 0.5; c.y0 = c.y - (e.dy || 0) * TILE * 0.5; c.y1 = c.y + (e.dy || 0) * TILE * 0.5; c.spd = e.spd || 80;
  c.body.setVelocity(e.dx ? c.spd : 0, e.dy ? c.spd : 0); (sc.mplats = sc.mplats || []).push(c);
  // the same edges as the static tiles: dark outline, the level's coloured lip on top and a soft shadow; without them a
  // dark platform on a dark sky (or a white cloud on a light one) was hard to see, outdoors above all
  const lk = LOOK[sc.levelId] || LOOK[0], W = w * TILE, d = sc.add.graphics().setDepth(3.5);
  d.fillStyle(0x000000, 0.25); d.fillRect(-W / 2, TILE / 2 + 2, W, 10);
  d.lineStyle(4, EDGE_INK, 1); d.strokeRect(-W / 2 - 1, -TILE / 2 - 1, W + 2, TILE + 2);
  d.fillStyle(lk.lip[0], lk.lip[1]); d.fillRect(-W / 2 + 1, -TILE / 2 + 1, W - 2, 5); d.fillStyle(0xffffff, 0.25); d.fillRect(-W / 2 + 1, -TILE / 2 + 6, W - 2, 3);
  c.deco = d; d.setPosition(c.x, c.y);
  if (!sc.mplatSync) { sc.mplatSync = () => { for (const m of sc.mplats || []) if (m.deco) m.deco.setPosition(m.x, m.y); }; sc.events.on('postupdate', sc.mplatSync); sc.events.once('shutdown', () => { sc.events.off('postupdate', sc.mplatSync); sc.mplatSync = null; }); }
};
function updatePlats(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const c of sc.mplats || []) {
    const v = c.body.velocity;
    // a platform also turns back when its front edge meets a solid tile, so it never slides into the ground
    const wall = (d: number) => { const r = sc.L.grid[Math.floor(c.y / TILE)], x = d > 0 ? c.body.right + 1 : c.body.left - 1; return r && isSolid(r[Math.floor(x / TILE)]); };
    if (v.x > 0 && (c.x > c.x1 || wall(1))) c.body.setVelocityX(-c.spd); else if (v.x < 0 && (c.x < c.x0 || wall(-1))) c.body.setVelocityX(c.spd);
    if (v.y > 0 && c.y > c.y1) c.body.setVelocityY(-c.spd); else if (v.y < 0 && c.y < c.y0) c.body.setVelocityY(c.spd);
    if (Math.abs(p.body.bottom - c.body.top) < 6 && p.body.right > c.body.left && p.body.left < c.body.right && p.body.velocity.y >= 0) { p.x += c.body.velocity.x * dt / 1000; if (c.body.velocity.y > 0) p.y += c.body.velocity.y * dt / 1000; }
  }
}

// ---------- 16: Острови в небі (mode lowgrav) ----------
function buildLevel16() {
  const b = mk(200), G = b.G;
  b.ground(0, 12); b.ent('start', 3); b.gems(5, 7, 7);
  b.ground(17, 24, '#', 8); b.gems(19, 22, 4); b.ent('ender', 22, 8);
  b.ent('mplat', 27, 7, { w: 3, dx: 6, spd: 90 }); b.ground(36, 46, '#', 7); b.ent('check', 37, 7); b.ent('chest', 44, 7);
  b.ground(52, 58, '#', 5); b.gems(53, 57, 3); b.ground(54, 60, '#', 10); b.ent('ender', 57, 10);
  b.ent('mplat', 64, 8, { w: 2, dy: 6, spd: 70 }); b.ground(69, 80, '#', 6); b.ent('phant', 74, 3); b.gems(71, 78, 4); b.ent('check', 70, 6);
  b.ent('mplat', 84, 6, { w: 3, dx: 8, spd: 110 }); b.ground(95, 104, '#', 8); b.ent('ender', 100, 8); b.ent('chest', 103, 8);
  b.ground(108, 112, '#', 6); b.ground(116, 120, '#', 4); b.gems(116, 120, 2); b.ground(116, 128, '#', 9); b.ent('check', 118, 9); b.ent('ender', 125, 9);
  b.ent('mplat', 131, 9, { w: 2, dx: 6, spd: 100 }); b.ent('mplat', 140, 6, { w: 2, dy: 5, spd: 80 }); b.ground(145, 160, '#', 7); b.ent('phant', 150, 3); b.ent('ender', 156, 7); b.gems(147, 150, 5);
  b.ground(165, 172, '#', 8); b.ent('check', 166, 8); b.ent('mplat', 176, 8, { w: 3, dx: 5, spd: 90 }); b.ground(184, 199, '#', 8); b.gems(186, 190, 6); b.ent('end', 195, 8);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Острови в небі') };
}
MODES.lowgrav = {
  create(sc) { if (sc.mplatG) sc.physics.add.collider(sc.player, sc.mplatG); sc.physics.world.gravity.y = GRAV * (sc.LV.grav || 0.68); sc.banner(sc.LV.modeText || tr('Тут легко стрибати!'), 24); },
  update(sc, dt) { updatePlats(sc, dt); updateShots(sc, dt); updateDarts(sc, dt); updateLevers(sc); updatePads(sc, dt); },
};

// ---------- 17: Піраміда (mode lowgrav with normal gravity: traps, levers, gates) ----------
function buildLevel17() {
  const b = mk(190), G = b.G;
  b.ceil(0, 189, 1, 'S');
  b.ground(0, 189); b.ent('start', 3); b.gems(6, 8, 7); b.ent('scorp', 14);
  b.ent('dart', 22, 7, { dir: -1, at: 30 }); b.ent('mummy', 26); b.gems(24, 26, 8);
  b.ground(31, 33, 'K', G); b.ent('lever', 37); b.col(41, 2, 8, 'G'); b.ent('gate', 41, G, { id: 1 });
  b.ent('check', 44); b.plat(48, 51, 6, 'S'); b.ent('chest', 50, 6); b.ent('scorp', 54); b.ground(57, 59, 'K', G); b.ent('mummy', 64);
  b.ent('dart', 70, 6, { dir: -1, at: 78 }); b.ent('dart', 70, 8, { dir: -1, at: 78, delay: 900 }); b.gems(72, 76, 7);
  b.ent('lever', 80, 6); b.plat(79, 81, 6, 'S'); b.col(84, 2, 8, 'G'); b.ent('gate', 84, G, { id: 2 });
  b.ent('check', 87); b.ground(91, 94, 'K', G); b.plat(91, 94, 6, 'S'); b.gems(91, 94, 5); b.ent('mummy', 99); b.ent('scorp', 104);
  b.ceil(108, 116, 6, 'S'); b.gems(109, 115, 8); b.ent('dart', 118, 7, { dir: -1, at: 128 }); b.ent('mummy', 122);
  b.ent('check', 130); b.ground(134, 137, 'K', G); b.ent('lever', 140); b.col(145, 2, 8, 'G'); b.ent('gate', 145, G, { id: 3 }); b.ent('scorp', 150); b.ent('mummy', 156);
  b.ground(160, 162, 'K', G); b.plat(160, 162, 6, 'S'); b.ent('chest', 168); b.gems(172, 176, 7); b.ent('mummy', 178);
  b.ent('end', 184);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Піраміда') };
}
EXT_ENTS.dart = (sc, x, y, e) => {
  const yy = e.row * TILE + TILE / 2; sc.add.rectangle(x, yy, 26, 26, 0x5a3a1a).setStrokeStyle(4, 0x1c1420).setDepth(3);
  (sc.darts = sc.darts || []).push({ x, y: yy, dir: e.dir || -1, t: e.delay || 0, at: (e.at || 0) * TILE });
};
function updateDarts(sc: LvScene, dt: number) {
  const p = sc.player;
  for (const d of sc.darts || []) {
    d.t -= dt; if (d.t > 0 || Math.abs(p.x - d.x) > 700) continue; d.t = 1900;
    const a = sc.arrows.create(d.x + d.dir * 20, d.y, 'arrow').setScale(0.85).setDepth(12); a.body.setAllowGravity(false); a.body.setSize(60, 14);
    if (a.preFX) a.preFX.addGlow(0xffe65a, 4, 0, false, 0.1, 12);   // a bright outline: dark darts were hard to see on dark walls
    a.setRotation(d.dir < 0 ? Math.PI : 0); a.setVelocity(d.dir * 380, 0); SFX.tone(700, 300, 0.06, 'square', 0.04);
    sc.time.delayedCall(2400, () => a.active && a.destroy());
  }
}
EXT_ENTS.gate = (sc, x, y, e) => { (sc.gates = sc.gates || {})[e.id] = Math.floor(x / TILE); };
EXT_ENTS.lever = (sc, x, y, e) => {
  const base = sc.add.rectangle(x, y - 10, 34, 20, 0x5a5a66).setStrokeStyle(4, 0x1c1420).setDepth(3);
  const h = sc.add.rectangle(x, y - 20, 8, 46, 0x8a5a2a).setStrokeStyle(3, 0x1c1420).setOrigin(0.5, 1).setAngle(-35).setDepth(3);
  const k = sc.add.circle(0, 0, 9, 0xff4a4a).setStrokeStyle(3, 0x1c1420).setDepth(4);
  const L: { x: number; y: number; h: Phaser.GameObjects.Rectangle; k: Phaser.GameObjects.Arc; on: boolean; id: number; put?: () => void } = { x, y, h, k, on: false, id: (sc.levers || []).length + 1 }; (sc.levers = sc.levers || []).push(L);
  const put = () => { const a = Phaser.Math.DegToRad(L.h.angle - 90); k.setPosition(x + Math.cos(a) * 46, y - 20 + Math.sin(a) * 46); }; put(); L.put = put;
  txt(sc, x, y - 90, '⚔︎', 20, '#ffd23f', 5).setDepth(3).setName('lvhint' + L.id);
};
function updateLevers(sc: LvScene) {
  const p = sc.player;
  for (const L of sc.levers || []) {
    if (L.on || p.attacking <= 0 || Math.abs(p.x - L.x) > 90 || Math.abs(p.y - L.y) > 80) continue;
    L.on = true; L.h.setAngle(35); L.k.setFillStyle(0x7ddc5a); L.put(); SFX.play('check');
    const cx = sc.gates && sc.gates[L.id]; if (cx == null) continue;
    for (let r = 0; r < ROWS; r++) { const key = cx + ',' + r, t = sc.tileAt && sc.tileAt[key]; if (t) { sc.L.grid[r][cx] = '.'; t.body.enable = false; sc.tweens.add({ targets: t, y: t.y - 140, alpha: 0, delay: r * 40, duration: 500, onComplete: () => t.destroy() }); delete sc.tileAt[key]; } }
    sc.banner(tr('Двері відчинено!'), 24); sc.cameras.main.shake(250, 0.005);
  }
}

// ---------- 18: Вежа порталів (teleport pads + moving platforms) ----------
function buildLevel18() {
  const b = mk(200), G = b.G;
  b.ceil(0, 199, 0, 'S');
  b.ground(0, 22); b.ent('start', 3); b.gems(6, 8, 7); b.ent('ghost', 14, 6); b.col(23, 1, 9); b.ent('pad', 20, G, { to: 'a' });
  b.ground(24, 44); b.ent('padx', 26, G, { id: 'a' }); b.ent('check', 28); b.ent('ender', 34); b.plat(37, 40, 6); b.gems(37, 40, 5); b.ent('sknight', 42);
  b.ground(45, 47); b.ent('mplat', 50, 8, { w: 2, dx: 5, spd: 90, row: 8 }); b.ground(56, 74); b.ent('ghost', 62, 6); b.ent('chest', 66); b.col(75, 1, 9); b.ent('pad', 72, G, { to: 'b' });
  b.ground(76, 100); b.ent('padx', 78, G, { id: 'b' }); b.ent('check', 80); b.ent('ender', 86); b.ent('sknight', 93); b.gems(88, 91, 7);
  b.ent('mplat', 103, 7, { w: 2, dy: 5, spd: 70 }); b.ground(108, 126, '#', 6); b.ground(108, 126, '#', 6); b.ent('ghost', 116, 3); b.gems(110, 114, 5); b.ent('pad', 124, 6, { to: 'c' });
  b.ground(128, 150); b.col(127, 1, 9); b.ent('padx', 130, G, { id: 'c' }); b.ent('check', 132); b.ent('ender', 138); b.plat(141, 144, 6); b.ent('chest', 143, 6); b.ent('sknight', 147);
  b.ent('mplat', 154, 8, { w: 3, dx: 7, spd: 110 }); b.ground(163, 199); b.ent('check', 164); b.ent('ghost', 172, 6); b.ent('ender', 178); b.gems(182, 186, 7);
  b.ent('end', 194);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Вежа порталів') };
}
EXT_ENTS.pad = (sc, x, y, e) => { const im = sc.add.image(x, y - 6, 'w4_pad').setDisplaySize(TILE * 1.4, 18).setDepth(3); (sc.pads = sc.pads || []).push({ x, y, to: e.to, im }); const r = sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.25).setDepth(3); sc.tweens.add({ targets: r, alpha: 0.05, scaleX: 1.3, yoyo: true, repeat: -1, duration: 600 }); };
EXT_ENTS.padx = (sc, x, y, e) => { (sc.padTo = sc.padTo || {})[e.id] = { x, y }; const r = sc.add.ellipse(x, y - 40, 60, 90, 0xc060ff, 0.18).setDepth(3); };
function updatePads(sc: LvScene, dt: number) {
  const p = sc.player; sc.padCd = Math.max(0, (sc.padCd || 0) - dt);
  for (const d of sc.pads || []) {
    if (sc.padCd > 0 || Math.abs(p.x - d.x) > 34 || Math.abs(p.y - d.y) > 14) continue;
    const to = sc.padTo && sc.padTo[d.to]; if (!to) continue;
    sc.padCd = 900; SFX.tone(400, 1200, 0.2, 'sine', 0.08); sc.cameras.main.flash(150, 200, 120, 255);
    p.setPosition(to.x, to.y - 10); p.setVelocity(0, 0); sc.cameras.main.centerOn(to.x, sc.cameras.main.midPoint.y);
  }
}

// ---------- 19: Політ на крилах (fly mode, glide) ----------
function buildLevel19() {
  const b = mk(230), G = b.G;
  b.ground(0, 10, '#'); b.ent('start', 3); b.gems(5, 7, 7); b.ent('wingsup', 8);
  const towers = [[22, 3], [32, 6], [42, 2], [52, 5], [62, 7], [72, 3], [84, 5], [94, 2], [104, 6], [114, 4], [126, 3], [136, 6], [146, 2], [158, 5], [168, 7], [178, 3], [190, 5], [200, 4]];
  for (const [x, gap] of towers) { b.ent('tower', x, Math.min(gap, 6), { gap: 4 }); b.gems(x, x, Math.min(gap, 6) + 1); }   // gap of 4 blocks
  for (const x of [57, 120, 174]) b.ent('airck', x, 8);
  b.ent('phant', 67, 4); b.ent('phant', 109, 6); b.ent('phant', 152, 3); b.ent('phant', 184, 5);
  b.ent('end', 222, 6);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Політ на крилах') };
}
EXT_ENTS.wingsup = (sc, x, y) => { const w = sc.add.sprite(x, y - 60, 'w4_wings').setOrigin(330 / 460, 50 / 400).setScale(0.6).setDepth(9).play('w_wings'); sc.mount = w; sc.tweens.add({ targets: w, y: w.y - 12, yoyo: true, repeat: -1, duration: 600 }); txt(sc, x, y - 150, tr('Одягни крила!'), 18, '#e0d8ff', 5).setDepth(3); };
EXT_ENTS.tower = (sc, x, y, e) => {
  const gapTop = e.row * TILE - TILE / 2, gapBot = gapTop + (e.gap || 3) * TILE, cx = x;
  for (let yy = 0; yy < gapTop; yy += TILE) sc.add.image(cx, yy + TILE / 2, 'w4_obsidian').setDisplaySize(TILE * 1.5, TILE).setDepth(4);
  for (let yy = gapBot; yy < WORLD_H; yy += TILE) sc.add.image(cx, yy + TILE / 2, 'w4_obsidian').setDisplaySize(TILE * 1.5, TILE).setDepth(4);
  (sc.towers = sc.towers || []).push({ x: cx, top: gapTop, bot: gapBot, hit: false });
};
function updateTowers(sc: LvScene) {
  const p = sc.player, py0 = p.y - 92, py1 = p.y - 22;   // a forgiving hitbox: only the hero's core counts
  for (const t of sc.towers || []) { if (Math.abs(p.x - t.x) > 40) continue; if ((py0 < t.top || py1 > t.bot) && p.inv <= 0) { sc.hurt(p.y - 60 < (t.top + t.bot) / 2 ? 1 : 1); p.setVelocityY(p.y - 60 < (t.top + t.bot) / 2 ? 200 : -200); } }
}
const WING = { dx: -6, dy: -102 };
const c2glide = (sc: LvScene) => (sc.player.body.velocity.y > 120 ? 2 : 1);   // falling = wings a bit wider
MODES.glide = {
  create(sc) { MODES.fly.create!(sc); sc.gliding = true; sc.flyV = 170; },
  move(sc, c, dt, time) {
    if (!sc.flying) return false;
    const p = sc.player, vx = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    let vy = p.body.velocity.y + 620 * dt / 1000; if (c.jump && !sc.jumpHeld) { vy = -330; SFX.tone(400, 700, 0.06, 'sine', 0.05); if (sc.mount) sc.mount.play('w_wings_flap', true); } if (c.down) vy = Math.max(vy, 260);
    vy = Math.min(vy, 280);
    p.setVelocity(sc.won ? 0 : sc.flyV * (sc.catchK || 1) + vx * 200, vy);
    if (p.y < 110) { p.y = 110; if (vy < 0) p.setVelocityY(0); } if (p.y > WORLD_H - 30) { p.y = WORLD_H - 30; p.setVelocityY(-200); if (!sc.won) sc.hurt(1); }
    p.facing = 1; p.setFlipX(false); return true;
  },
  anim: MODES.fly.anim,
  update(sc, dt, time) {
    MODES.fly.update!(sc, dt, time);
    // glide pose between flaps: wings held half-open, down and back
    if (sc.flying && sc.mount && (!sc.mount.anims.isPlaying || sc.mount.anims.currentAnim.key !== 'w_wings_flap')) sc.mount.setFrame(c2glide(sc));
    if (sc.flying && sc.mount) { sc.mount.setPosition(sc.player.x + WING.dx, sc.player.y + WING.dy).setFlipX(false).setDepth(9); }   // pivot = the hero's shoulders, behind the back
    updateTowers(sc);
  },
  respawn(sc) { MODES.fly.respawn!(sc); },
};

// ---------- 20: Тіньовий Дракон (boss) ----------
function buildLevel20() {
  const b = mk(160), G = b.G;
  b.ground(0, 16, '#'); b.ent('start', 3); b.gems(6, 8, 7); b.ent('ender', 13);
  b.ground(20, 30, '#', 8); b.ent('ender', 26, 8); b.gems(22, 24, 6); b.ground(34, 44, '#', 7); b.ent('check', 35, 7); b.ent('chest', 42, 7);
  b.ent('mplat', 47, 7, { w: 2, dx: 5, spd: 90 }); b.ground(55, 70); b.ent('ender', 62); b.gems(58, 60, 7); b.ground(74, 90); b.ent('check', 75); b.ent('ender', 84); b.ent('chest', 88);
  b.ground(94, 104, '#', 8); b.gems(96, 100, 6); b.ent('check', 102, 8); b.ground(105, 159);
  for (const x of [114, 126, 138]) b.col(x, 6, 8, 'S');
  b.ent('dragon', 132, 4);
  b.ent('end', 156);
  return { W: b.W, grid: b.grid, ents: b.ents, name: tr('Тіньовий Дракон'), arena: { x0: 106, x1: 150, trigger: 108 } };
}
EXT_ENTS.dragon = (sc, x, y) => {
  const k = sc.mobs.create(x, y, 'w4_dragon').setScale(0.62).setDepth(12).setOrigin(0.5, 0.6); if (k.preFX) k.preFX.addGlow(0xd080ff, 4, 0, false, 0.1, 12);
  k.body.setAllowGravity(false); k.noCollide = true; k.body.setSize(520, 200).setOffset(180, 200); k.play('w_dragon'); k.setFlipX(true);
  bossBase(sc, k, { kind: 'dragon', name: tr('ТІНЬОВИЙ ДРАКОН'), intro: tr('Тіньовий Дракон!'), hp: 34, noPillars: true, anim: 'w_dragon' });
  k.bossUpdate = (dt: number, time: number) => dragonUpdate(sc, k, dt, time);
  k.bossKill = () => bossDown(sc, k, tr('Перемога над Тіньовим Драконом!'));
  k.bossReset = () => { clearShots(sc); k.state = 'sleep'; k.setPosition(k.homeX, k.homeY); k.setVelocity(0, 0); k.harmless = false; k.setTexture('w4_dragon'); k.play('w_dragon'); };
};
function dragonUpdate(sc: LvScene, k: GameMob, dt: number, time: number) {
  const p = sc.player, A = sc.L.arena, x0 = A.x0 * TILE + 120, x1 = A.x1 * TILE - 120, ph2 = k.hp <= k.maxHp / 2, gy = 9 * TILE;
  if (ph2 && !k.ph2) { k.ph2 = true; sc.banner(tr('Дракон розлютився!'), 26); }
  k.t -= dt; updateShots(sc, dt);
  if (k.state === 'sleep' || k.state === 'intro') { k.state = 'sweep'; k.t = 4200; k.vx = -1; k.dropT = 600; }
  if (k.state === 'sweep') {
    k.harmless = true;
    if (k.x < x0) k.vx = 1; if (k.x > x1) k.vx = -1;
    k.setVelocity(k.vx * (ph2 ? 260 : 200), (150 - k.y) * 2 + Math.sin(time / 260) * 30); k.setFlipX(k.vx < 0);
    k.dropT -= dt; if (k.dropT <= 0) { k.dropT = ph2 ? 600 : 850; shoot(sc, k.x, k.y + 40, 0, 120, { r: 16, col: 0xb040ff, g: 700, hit: 26, life: 3000 }); }
    if (k.t <= 0) { k.state = 'dive'; k.t = 900; k.tx = Phaser.Math.Clamp(p.x + (p.x < (x0 + x1) / 2 ? 260 : -260), x0, x1); SFX.play('ready'); }
  } else if (k.state === 'dive') {
    k.harmless = false; k.setVelocity((k.tx - k.x) * 3, (gy - 92 - k.y) * 3);
    if (k.t <= 0 || Math.abs(k.y - (gy - 92)) < 12) { k.state = 'land'; k.t = ph2 ? 2600 : 3200; k.setVelocity(0, 0); k.y = gy - 92; k.setTexture('w4_dragon_land', 0); sc.cameras.main.shake(250, 0.01); SFX.play('fall'); k.breath = 900; k.setFlipX(p.x < k.x); }
  } else if (k.state === 'land') {
    k.harmless = false; k.breath -= dt; k.setFlipX(p.x < k.x);
    if (k.breath <= 0) { k.breath = 1300; k.setFrame(1); const d = k.flipX ? -1 : 1; for (let i = 0; i < (ph2 ? 3 : 2); i++) sc.time.delayedCall(i * 180, () => k.active && k.alive && shoot(sc, k.x + d * 180, gy - 40, d * 380, 0, { r: 20, col: 0x9a30ff, hit: 30, life: 2000 })); sc.time.delayedCall(500, () => k.active && k.setFrame(0)); }
    if (k.t <= 0) { k.state = 'rise'; k.t = 900; k.setTexture('w4_dragon'); k.play('w_dragon'); }
  } else if (k.state === 'rise') { k.setVelocity(0, -260); if (k.t <= 0) { k.state = 'sweep'; k.t = ph2 ? 3400 : 4200; k.vx = p.x < k.x ? 1 : -1; } }
}

// ================= registry: worlds 3-4 =================
const W3 = ['w3_board', 'w3_sky', 'w3_pines', 'w3_snowtop', 'w3_snow', 'w3_ice', 'w3_icecrack', 'w3_rail', 'w3_sled', 'w3_cart'];
const W4 = ['w4_ender_angry', 'w4_sky', 'w4_isles', 'w4_desert', 'w4_dunes', 'w4_tower', 'w4_void', 'w4_sandtop', 'w4_sandbrick', 'w4_hiero', 'w4_endtop', 'w4_end', 'w4_obsidian', 'w4_cloud', 'w4_pad', 'w4_ender', 'w4_wings', 'w4_dragon', 'w4_dragon_land', 'w2_phantom'];
const SNOW = { '#': ['w3_snowtop', 'w3_snow'], '=': 'w3_ice', S: 'tile_stone', D: 'w3_snowtop', H: 'w3_snow', I: 'w3_ice', C: 'tile_stone' };
const WINTER_LOOK = { tint: [0xffffff, 0xeef4ff], haze: [0xe8f4ff, 0.14], lip: [0xffffff, 0.95] };
defLevel(11, { name: tr('Сноуборд з гори'), build: buildLevel11, mode: 'ride', medal: [60, 75, 100], lazy: W3, vehicle: 'w3_board', vehicleScale: 0.72, vehicleDy: -2, rideSpeed: 300,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: SNOW, water: ['tile_water', 'water'], music: 'music_level1', goal: 'custom', makeGoal: makeTreasure, winText: tr('З гори з вітерцем!'), look: WINTER_LOOK });
defLevel(12, { name: tr('Крижане озеро'), build: buildLevel12, mode: 'ice', medal: [110, 160, 220], lazy: W3,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: SNOW, water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Озеро пройдено!'), look: WINTER_LOOK });
defLevel(13, { name: tr('Вагонетка в шахті'), build: buildLevel13, mode: 'ride', medal: [65, 80, 110], lazy: W3, vehicle: 'w3_cart', vehicleAnim: 'w_cart', vehicleScale: 0.62, vehicleDy: 8, rideSpeed: 320, rideText: tr('Тримайся! Пригинайся під балками ▼'),
  bg: [['c3_wall', 0, 0.05], ['c3_mid', 0, 0.3]], tiles: { '#': ['c3_stonetop', 'c3_stone'], '=': 'w3_rail', S: 'c3_ore', D: 'c3_scaffold', H: 'c3_stone', C: 'c3_ceil' },
  water: ['c3_water', 'water3'], music: 'music_level3', goal: 'exit', winText: tr('Шахту пройдено!'), look: { tint: [0x9a8a7c, 0x7a6a5e], haze: [0x0c0804, 0.3], lip: [0xffd890, 0.9] } });
defLevel(14, { name: tr('Тиха фортеця'), build: buildLevel14, mode: 'stealth', medal: [120, 170, 240], lazy: W3,
  bg: [['k5_sky', 0, 0.03], ['k5_hall', 0, 0.25]], tiles: { '#': ['k5_stonetop', 'k5_stone'], '=': 'k5_balcony', S: 'k5_stone', D: 'k5_carpet', H: 'k5_stone', C: 'k5_stone', K: 'k5_spikes' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'custom', winText: tr('Тебе ніхто не помітив!'),
  makeGoal(sc: LvScene, x: number, y: number) { const c = sc.add.image(x, y - 40, 'zcrown').setScale(1.1).setDepth(3); sc.tweens.add({ targets: c, y: c.y - 10, yoyo: true, repeat: -1, duration: 700 }); txt(sc, x, y - 140, tr('Корона!'), 18, '#ffd23f', 5).setDepth(3); return c; },
  look: { tint: [0x6a70a0, 0x4a5080], haze: [0x060a24, 0.42], lip: [0xc8d0ff, 0.9] } });
defLevel(15, { name: tr('Крижаний Голем'), build: buildLevel15, mode: 'ice', medal: [150, 210, 290], lazy: W3,
  bg: [['w3_sky', 0, 0.03], ['w3_pines', 0, 0.3]], tiles: { ...SNOW, D: 'w3_ice', H: 'w3_snow' }, water: ['tile_water', 'water'], music: 'music_level4', goal: 'portal', winText: tr('Зима переможена!'), look: WINTER_LOOK });
defLevel(16, { name: tr('Острови в небі'), build: buildLevel16, mode: 'lowgrav', medal: [110, 160, 220], lazy: W4,
  bg: [['w4_sky', 0, 0.03], ['w4_isles', 0, 0.25]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'w4_cloud', S: 'tile_stone', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', makeGoal: makeTreasure, winText: tr('Острови пройдено!'), look: { tint: [0xffffff, 0xf0f8ff], haze: [0xffffff, 0.1], lip: [0xd8ff9a, 0.9] } });
defLevel(17, { name: tr('Піраміда'), build: buildLevel17, mode: 'lowgrav', grav: 1, modeText: tr('Обережно, пастки! Важелі відчиняють двері'), medal: [120, 170, 230], lazy: W4,
  bg: [['w4_desert', 0, 0.03], ['w4_dunes', 0, 0.25]], tiles: { '#': ['w4_sandtop', 'w4_sandbrick'], '=': 'w4_sandbrick', S: 'w4_hiero', D: 'w4_sandbrick', H: 'w4_sandbrick', C: 'w4_sandbrick', K: 'k5_spikes', G: 'w4_hiero' },
  water: ['tile_water', 'water'], music: 'music_level3', goal: 'custom', makeGoal: makeTreasure, winText: tr('Скарб фараона твій!'), look: { tint: [0xffffff, 0xf8eed8], haze: [0xfff0c8, 0.12], lip: [0xfff4c0, 0.9] } });
defLevel(18, { name: tr('Вежа порталів'), build: buildLevel18, mode: 'lowgrav', grav: 1, modeText: tr('Стань на портал!'), medal: [110, 160, 220], lazy: W4, platTex: 'w4_obsidian',
  bg: [['w4_tower', 0, 0.05]], tiles: { '#': ['w4_obsidian', 'w4_obsidian'], '=': 'w4_obsidian', S: 'w4_obsidian', D: 'w4_obsidian', H: 'w4_obsidian', C: 'w4_obsidian' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'portal', winText: tr('Вежу пройдено!'), look: { tint: [0xffffff], haze: [0x10061c, 0.2], lip: [0xe0a0ff, 0.95] } });
defLevel(19, { name: tr('Політ на крилах'), build: buildLevel19, mode: 'glide', storm: false, medal: [90, 120, 160], lazy: W4, ckTile: 'w4_obsidian',
  bg: [['w4_sky', 0, 0.03], ['w4_isles', 0, 0.25]], tiles: { '#': ['tile_grass', 'tile_dirt'], '=': 'w4_cloud', S: 'w4_obsidian', D: 'tile_plank', H: 'tile_dirt' },
  water: ['tile_water', 'water'], music: 'music_level2', goal: 'custom', winText: tr('Ти долетів!'),
  makeGoal(sc: LvScene, x: number, y: number) { const g = sc.add.sprite(x, 300, 'n4_portal').setOrigin(0.5).setScale(0.62).play('portal').setDepth(3).setTint(0xe0b0ff); txt(sc, x, 120, tr('До Енду!'), 18, '#e0b8ff', 5).setDepth(3); return g; },
  look: { tint: [0xffffff, 0xf0f8ff], haze: [0xffffff, 0.1], lip: [0xd8ff9a, 0.9] } });
defLevel(20, { name: tr('Тіньовий Дракон'), build: buildLevel20, mode: 'lowgrav', grav: 0.85, modeText: tr('Енд! Тут живе Тіньовий Дракон'), medal: [150, 210, 290], lazy: W4, platTex: 'w4_end',
  bg: [['w4_void', 0, 0.05]], tiles: { '#': ['w4_endtop', 'w4_end'], '=': 'w4_end', S: 'w4_obsidian', D: 'w4_endtop', H: 'w4_end' },
  water: ['tile_water', 'water'], music: 'music_level5', goal: 'portal', winText: tr('Енд звільнено!'), look: { tint: [0xffffff], haze: [0x8a6ab8, 0.32], lip: [0xfffbd0, 0.95] } });   // a lighter violet haze: the void was too dark for the enders
