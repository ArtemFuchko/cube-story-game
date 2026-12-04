// Кубічні історії: «Граємо разом» (co-op). Two players on their own phones play the same campaign level.
// Soft sync through the arena WebSocket (server/arena_room.go relays {t:'c', d}): each phone runs its own level
// (mobs, bosses), and shares: the partner's hero (state ~15/s), mob kills, boss damage (shared boss HP ×1.6),
// picked diamonds, opened chests, entering the boss arena, knock-out and revive, reaching the finish.
'use strict';
const COOP = {
  sc: null,
  send(d) { NET.send({ t: 'c', d }); },
  partnerHere(sc) { return sc.coop && sc.partner && !sc.coop.gone; },

  // ---------- entry from the world map ----------
  menu(scene, lvl, hero) {
    const L = LEVELS.find(l => l.id === lvl) || LEVELS[0];
    const d = ARINV.el(`<div style="font-size:40px">🤝</div><div style="font-size:24px;color:#ffd23f;margin:4px 0">Граємо разом</div>` +
      `<div style="font-size:16px;color:#c9c0dc;margin-bottom:12px">Рівень: ${ARINV.esc(L.name)}. Ви проходите його вдвох, кожен на своєму телефоні.</div>` +
      ARINV.btn('Запросити друга', '#ffd23f', 'inv') + ARINV.btn('Швидка гра', '#7fd0ff', 'quick') + '<br>' + ARINV.btn('Закрити', '#c9c0dc', 'x'));
    d.querySelector('[data-b=x]').onclick = () => ARINV.close();
    if (!(tg && tg.initData)) { d.querySelector('[data-b=inv]').disabled = d.querySelector('[data-b=quick]').disabled = true; d.querySelector('div > div:nth-child(3)').textContent = 'Гра разом працює лише в Telegram'; return; }
    d.querySelector('[data-b=quick]').onclick = () => { ARINV.close(); scene.scene.start('arenaLobby', { quick: true, coop: true, lvl, hero }); };
    d.querySelector('[data-b=inv]').onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = 'Створюю…';
      try {
        const r = await API.call('/api/arena/room', { method: 'POST', body: JSON.stringify({ arena: lvl, hero, pre: skinPre(hero), mode: 'coop' }) });
        ARINV.close(); coopInvite(r.room);
        scene.scene.start('arenaLobby', { room: r.room, lvl, hero, host: true, coop: true });
      } catch (er) { e.target.textContent = 'Не вдалося, ще раз'; e.target.disabled = false; }
    };
  },

  // ---------- in the level ----------
  setup(sc) {
    this.sc = sc; const c = sc.coop, p = sc.player;
    c.gone = false; c.tgt = null; c.last = 0; c.ko = false; c.fin = false; c.revCd = 0;
    // the partner's hero, interpolated
    const pp = c.partner.pre || c.partner.hero;
    sc.partner = heroSprite(sc, p.x - 60, p.y, c.partner.hero, pp, CS).setDepth(9);
    sc.partner.pre = skinReady(sc, pp) ? pp : c.partner.hero;
    ensureSkin(sc, pp, () => { sc.partner.pre = pp; });
    // name plates over both heroes (the partner's in their colour, mine in gold)
    const plate = (name, col) => { const t = txt(sc, 0, 0, '', 17, col, 5).setDepth(30); fitText(t, 150, { full: name, ellipsis: true, minSize: 12 }); return t; };
    sc.myTag = plate(myName(), '#ffd23f');
    sc.pTag = plate(c.partner.name || 'Друг', '#9ff6ff');
    // knocked-out partner: a ring that says «натисни удар»
    sc.revRing = sc.add.circle(0, 0, 56).setStrokeStyle(5, 0x7ddc5a, 0.9).setDepth(8).setVisible(false);
    sc.revTxt = txt(sc, 0, 0, 'Допоможи! Натисни ⚔', 16, '#9ff09a', 5).setDepth(30).setVisible(false);
    // off-screen arrow to the partner
    sc.pArrow = sc.add.container(0, 0).setScrollFactor(0).setDepth(115).setVisible(false);
    const ag = sc.add.graphics(); ag.fillStyle(0x1c1420, 1); ag.fillTriangle(-4, -22, -4, 22, 30, 0); ag.fillStyle(0x9ff6ff, 1); ag.fillTriangle(0, -16, 0, 16, 22, 0);
    sc.pArrowT = txt(sc, -14, 30, '', 14, '#ffffff', 4); sc.pArrow.add([ag, sc.pArrowT]);
    // the boss is shared: more HP for two
    if (sc.king && !sc.king.coopHp) { sc.king.coopHp = true; sc.king.maxHp = Math.round(sc.king.maxHp * 1.6); sc.king.hp = sc.king.maxHp; }
    NET.handler = m => this.onNet(sc, m); NET.flushPending();
    sc.events.once('shutdown', () => { if (this.sc === sc) { this.sc = null; if (NET.handler) NET.handler = null; } });
    sc.banner('Граємо разом!', 26);
  },
  update(sc, time, dt) {
    const c = sc.coop, p = sc.player; if (!c || !sc.partner) return;
    // my state, ~15 per second
    if (time - c.last > 66) {
      c.last = time;
      const key = p.anims.currentAnim ? p.anims.currentAnim.key : '', a = key.slice(key.lastIndexOf('_') + 1);
      this.send({ k: 'st', x: Math.round(p.x), y: Math.round(p.y), f: p.flipX ? 1 : 0, a, ko: sc.ko ? 1 : 0, w: sc.won ? 1 : 0 });
    }
    // partner: smooth towards the last state
    const P = sc.partner;
    if (c.tgt) {
      const k = Math.min(1, dt / 90); P.x += (c.tgt.x - P.x) * k; P.y += (c.tgt.y - P.y) * k; P.setFlipX(!!c.tgt.f);
      const want = P.pre + '_' + c.tgt.a;
      if (sc.anims.exists(want) && (!P.anims.currentAnim || P.anims.currentAnim.key !== want)) P.play(want);
      P.setAngle(c.tgt.ko ? -80 : 0).setAlpha(c.gone ? 0.35 : 1);
      if (Math.abs(c.tgt.x - P.x) > 600) { P.x = c.tgt.x; P.y = c.tgt.y; }
    }
    sc.myTag.setPosition(p.x, p.y - 214).setVisible(!sc.won);
    sc.pTag.setPosition(P.x, P.y - (c.tgt && c.tgt.ko ? 120 : 214) - (Math.abs(P.x - p.x) < 130 && Math.abs(P.y - p.y) < 60 ? 24 : 0)).setVisible(!c.gone);
    // my knock-out: waiting for help (fallback: back to the flag)
    if (sc.ko) {
      p.setVelocityX(0);
      sc.koT -= dt;
      if (sc.koTxt) sc.koTxt.setPosition(p.x, p.y - 150).setText('Чекаю допомоги… ' + Math.max(0, Math.ceil(sc.koT / 1000)));
      if (sc.koT <= 0 || c.gone) this.reviveMe(sc, false);
    }
    // the partner is knocked out: walk up and press attack
    const pko = c.tgt && c.tgt.ko && !c.gone, near = pko && Math.abs(P.x - p.x) < 110 && Math.abs(P.y - p.y) < 120;
    sc.revRing.setVisible(pko).setPosition(P.x, P.y - 30); sc.revTxt.setVisible(pko).setPosition(P.x, P.y - 160);
    if (pko) sc.revRing.setStrokeStyle(5, near ? 0xffd23f : 0x7ddc5a, 0.9).setScale(1 + 0.06 * Math.sin(time / 120));
    c.revCd = Math.max(0, c.revCd - dt);
    if (near && p.attacking > 0 && !c.revCd) { c.revCd = 800; this.send({ k: 'rev' }); sc.sparkle(P.x, P.y - 60); SFX.play('check'); sc.banner('Друга піднято!', 22); }
    // off-screen arrow
    const cam = sc.cameras.main, w = sc.scale.width, sx = P.x - cam.scrollX;
    if (!c.gone && (sx < -20 || sx > w + 20)) {
      const right = sx > w; sc.pArrow.setVisible(true).setPosition(right ? w - 40 : 40, Phaser.Math.Clamp(P.y - cam.scrollY - 80, 120, H - 160)).setScale(right ? 1 : -1, 1);
      sc.pArrowT.setText(Math.round(Math.abs(P.x - p.x) / TILE) + ' м').setScale(right ? 1 : -1, 1);
    } else sc.pArrow.setVisible(false);
    // my boss fight started: pull the partner in
    if (sc.bossOn && !c.bossSent) { c.bossSent = true; this.send({ k: 'boss' }); }
  },
  knockOut(sc) {
    const p = sc.player; sc.ko = true; sc.koT = 15000;
    p.hurtT = 1e9; p.inv = 1e9; p.attacking = 0; p.superT = 0; p.setVelocity(0, 0); p.setAngle(-80); p.setTint(0x9a90ae);
    sc.koTxt = txt(sc, p.x, p.y - 150, '', 18, '#ffd23f', 5).setDepth(30);
    sc.banner('Ой! Друг може тебе підняти', 22);
    this.send({ k: 'ko' });
  },
  reviveMe(sc, byFriend) {
    if (!sc.ko) return; const p = sc.player; sc.ko = false;
    p.setAngle(0).clearTint(); p.hurtT = 0; p.inv = 1500;
    if (sc.koTxt) { sc.koTxt.destroy(); sc.koTxt = null; }
    if (byFriend) { sc.hearts = 3; sc.hud(); sc.sparkle(p.x, p.y - 60); SFX.play('check'); sc.banner('Друг тебе підняв!', 24); }
    else sc.respawn(true);
  },
  onNet(sc, m) {
    if (!sc.sys || !sc.sys.settings || !sc.sys.isActive && !sc.scene.isPaused()) return;
    const c = sc.coop;
    switch (m.t) {
      case 'c': this.handle(sc, m.d || {}); break;
      case 'gone': if (!c.gone) { c.gone = true; sc.banner('Друг вийшов, граєш сам', 22); if (sc.ko) this.reviveMe(sc, false); } break;
      case 'wait': sc.banner('Чекаємо друга…', 20); break;
      case 'net': if (m.dead && !c.gone) { c.gone = true; sc.banner('Звʼязок втрачено, граєш сам', 20); } break;
    }
  },
  handle(sc, d) {
    const c = sc.coop, p = sc.player;
    sc.remoteHit = true;
    try {
      switch (d.k) {
        case 'st': c.tgt = d; if (!c.seen) { c.seen = true; sc.partner.setPosition(d.x, d.y); } break;
        case 'kill': { const m = sc.mobs.getChildren().find(x => x.cid === d.i && x.alive); if (m) sc.kill(m, d.d || 1); break; }
        case 'bd': { const k = sc.king; if (k && k.alive && sc.bossOn) sc.damage(k, d.n || 1, 1); break; }
        case 'g': { const dd = sc.dias.getChildren().find(x => x.eid === d.i); if (dd) { sc.sparkle(dd.x, dd.y); dd.destroy(); } break; }
        case 'ch': { const ch = sc.chests.getChildren().find(x => x.eid === d.i); if (ch && !ch.opened) sc.openChest(ch); break; }
        case 'boss': {
          const k = sc.king, A = sc.L.arena;
          if (k && k.alive && !sc.bossOn && A && !sc.won) { p.setPosition((A.trigger + 2) * TILE, 8 * TILE); p.setVelocity(0, 0); sc.cameras.main.flash(200, 255, 255, 255); sc.banner('Друг кличе на боса!', 22); }
          break;
        }
        case 'ko': SFX.play('hurt'); sc.banner('Друга оглушено! Підбіжи й натисни ⚔', 20); break;
        case 'rev': this.reviveMe(sc, true); break;
        case 'fin':
          if (!sc.won && !c.fin) {
            c.fin = true; sc.banner('Друг уже на фініші!', 24);
            sc.time.delayedCall(2000, () => { if (sc.won || !sc.sys.isActive()) return; if (sc.ko) this.reviveMe(sc, true); p.setPosition(sc.endX - 20, p.y - 40); sc.remoteHit = true; try { sc.win(); } finally { sc.remoteHit = false; } });
          }
          break;
      }
    } finally { sc.remoteHit = false; }
  },
  leave(sc) { NET.send({ t: 'leave' }); setTimeout(() => NET.close(), 150); },
};

function coopInvite(room) {
  const url = GAME_LINK + '?startapp=arena_' + room, text = 'Пройдімо рівень разом у «Кубічних історіях»! Натисни, щоб зайти в мою кімнату';
  try { if (tg && tg.openTelegramLink) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)); return; } } catch (e) {}
  try { if (navigator.share) { navigator.share({ title: 'Кубічні історії', text, url }).catch(() => {}); return; } } catch (e) {}
}
