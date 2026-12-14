// Кубічні історії: «Граємо разом» (co-op). Two players on their own phones play the same campaign level.
// Soft sync through the arena WebSocket (server/arena_room.go relays {t:'c', d}): each phone runs its own level
// (mobs, bosses), and shares: the partner's hero (state ~15/s), mob kills, boss damage (shared boss HP ×1.6),
// picked diamonds, opened chests, entering the boss arena, knock-out and revive, reaching the finish.
import { API, CS, H, LEVELS, PROG, SFX, TILE, WORLD_H, ensureSkin, game, heroSprite, skinPre, skinReady, store, tg } from '../engine/core';
import type { LvScene } from '../levels/shared/types';
import { mountUp } from '../levels/shared/combat';
import { releasePointers, txt } from '../ui/ui';
import { MINI, arenaOf, fitText, myName } from './kit';
import { NET } from './net';
import type { Game, GameCoop, GameMob } from '../engine/game';
export const COOP = {
  sc: null as LvScene | null,
  send(d: CoopData) { NET.send({ t: 'c', d }); },
  partnerHere(sc: LvScene) { return sc.coop && sc.partner && !sc.coop.gone; },

  // ---------- entry from the world map ----------
  menu(scene: Phaser.Scene, lvl: number, hero: string) {
    const L = LEVELS.find(l => l.id === lvl) || LEVELS[0];
    const d = ARINV.el(tr('<div style="font-size:40px">🤝</div><div style="font-size:24px;color:#ffd23f;margin:4px 0">Граємо разом</div>') +
      tr('<div style="font-size:16px;color:#c9c0dc;margin-bottom:12px">Рівень: {0}. Ви проходите його вдвох, кожен на своєму телефоні.</div>', ARINV.esc(L.name)) +
      ARINV.btn(tr('Покликати друга'), '#ffd23f', 'inv') + ARINV.btn(tr('Швидка гра'), '#7fd0ff', 'quick') + '<br>' + ARINV.btn(tr('Закрити'), '#c9c0dc', 'x'));
    d.querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => ARINV.close();
    if (!(tg && tg.initData)) { d.querySelector<HTMLButtonElement>('[data-b=inv]')!.disabled = d.querySelector<HTMLButtonElement>('[data-b=quick]')!.disabled = true; d.querySelector('div > div:nth-child(3)')!.textContent = tr('Гра разом працює лише в Telegram'); return; }
    d.querySelector<HTMLButtonElement>('[data-b=quick]')!.onclick = () => { ARINV.close(); scene.scene.start('arenaLobby', { quick: true, coop: true, lvl, hero }); };
    d.querySelector<HTMLButtonElement>('[data-b=inv]')!.onclick = async (e: PointerEvent) => {
      (e.target as HTMLButtonElement).disabled = true; (e.target as HTMLButtonElement).textContent = tr('Створюю…');
      try {
        const r = await API.call('/api/arena/room', { method: 'POST', body: JSON.stringify({ arena: lvl, hero, pre: skinPre(hero), mode: 'coop' }) });
        ARINV.close();
        scene.scene.start('arenaLobby', { room: r.room, lvl, hero, host: true, coop: true });
      } catch (er) { (e.target as HTMLButtonElement).textContent = tr('Не вдалося, ще раз'); (e.target as HTMLButtonElement).disabled = false; }
    };
  },

  // ---------- in the level ----------
  setup(sc: LvScene) {
    this.sc = sc; const c = sc.coop!, p = sc.player;
    c.gone = false; c.tgt = null; c.last = 0; c.ko = false; c.fin = false; c.revCd = 0;
    // the partner's hero, interpolated
    const pp = c.partner.pre || c.partner.hero;
    sc.partner = heroSprite(sc, p.x - 60, p.y, c.partner.hero, pp, CS).setDepth(9) as Game['partner'];
    sc.partner.pre = skinReady(sc, pp) ? pp : c.partner.hero;
    ensureSkin(sc, pp, () => { sc.partner.pre = pp; });
    // name plates over both heroes (the partner's in their colour, mine in gold)
    const plate = (name: string, col: string) => { const t = txt(sc, 0, 0, '', 17, col, 5).setDepth(30); fitText(t, 150, { full: name, ellipsis: true, minSize: 12 }); return t; };
    sc.myTag = plate(myName(), '#ffd23f');
    sc.pTag = plate(c.partner.name || tr('Друг'), '#9ff6ff');
    // knocked-out partner: a ring that says «натисни удар»
    sc.revRing = sc.add.circle(0, 0, 56).setStrokeStyle(5, 0x7ddc5a, 0.9).setDepth(8).setVisible(false);
    sc.revTxt = txt(sc, 0, 0, tr('Допоможи! Натисни ⚔'), 16, '#9ff09a', 5).setDepth(30).setVisible(false);
    // off-screen arrow to the partner
    sc.pArrow = sc.add.container(0, 0).setScrollFactor(0).setDepth(115).setVisible(false);
    const ag = sc.add.graphics(); ag.fillStyle(0x1c1420, 1); ag.fillTriangle(-4, -22, -4, 22, 30, 0); ag.fillStyle(0x9ff6ff, 1); ag.fillTriangle(0, -16, 0, 16, 22, 0);
    sc.pArrowT = txt(sc, -14, 30, '', 14, '#ffffff', 4); sc.pArrow.add([ag, sc.pArrowT]);
    // the boss is shared: more HP for two
    if (sc.king && !sc.king.coopHp) { sc.king.coopHp = true; sc.king.maxHp = Math.round(sc.king.maxHp * 1.6); sc.king.hp = sc.king.maxHp; }
    const h = (m: NetMsg) => this.onNet(sc, m); NET.handler = h; NET.flushPending();
    sc.events.once('shutdown', () => { if (this.sc === sc) this.sc = null; if (NET.handler === h) NET.handler = null; });
    sc.banner(tr('Граємо разом!'), 26);
  },
  update(sc: LvScene, time: number, dt: number) {
    const c = sc.coop, p = sc.player; if (!c || !sc.partner) return;
    // my state, ~15 per second
    if (time - c.last > 66) {
      c.last = time;
      const key = p.anims.currentAnim ? p.anims.currentAnim.key : '', a = key.slice(key.lastIndexOf('_') + 1);
      this.send({ k: 'st', x: Math.round(p.x), y: Math.round(p.y), f: p.flipX ? 1 : 0, a, ko: sc.ko ? 1 : 0, w: sc.won ? 1 : 0, v: this.vehState(sc) });
    }
    // partner: smooth towards the last state
    const P = sc.partner;
    if (c.tgt) {
      const k = Math.min(1, dt / 90); P.x += (c.tgt.x - P.x) * k; P.y += (c.tgt.y - P.y) * k; P.setFlipX(!!c.tgt.f);
      const want = P.pre + '_' + c.tgt.a;
      if (sc.anims.exists(want) && (!P.anims.currentAnim || P.anims.currentAnim.key !== want)) P.play(want);
      P.setAngle(c.tgt.ko ? -80 : 0).setAlpha(c.gone ? 0.35 : 1);
      if (Math.abs(c.tgt.x - P.x) > 600) { P.x = c.tgt.x; P.y = c.tgt.y; }
      this.drawPartnerVeh(sc, c.tgt.v);
    }
    sc.myTag.setPosition(p.x, p.y - 214).setVisible(!sc.won);
    sc.pTag.setPosition(P.x, P.y - (c.tgt && c.tgt.ko ? 120 : 214) - (Math.abs(P.x - p.x) < 130 && Math.abs(P.y - p.y) < 60 ? 24 : 0)).setVisible(!c.gone);
    // my knock-out: waiting for help (fallback: back to the flag)
    if (sc.ko) {
      p.setVelocityX(0);
      sc.koT -= dt;
      if (sc.koTxt) sc.koTxt.setPosition(p.x, p.y - 150).setText(tr('Чекаю допомоги… ') + Math.max(0, Math.ceil(sc.koT / 1000)));
      // both knocked out: nobody can help, back to the flag
      if (sc.koT <= 0 || c.gone || (c.tgt && c.tgt.ko)) this.reviveMe(sc, false);
    }
    // the partner is knocked out: walk up and press attack
    const pko = c.tgt && c.tgt.ko && !c.gone, near = pko && Math.abs(P.x - p.x) < 110 && Math.abs(P.y - p.y) < 120;
    sc.revRing.setVisible(pko as boolean).setPosition(P.x, P.y - 30); sc.revTxt.setVisible(pko as boolean).setPosition(P.x, P.y - 160);
    if (pko) sc.revRing.setStrokeStyle(5, near ? 0xffd23f : 0x7ddc5a, 0.9).setScale(1 + 0.06 * Math.sin(time / 120));
    c.revCd = Math.max(0, c.revCd - dt);
    if (near && p.attacking > 0 && !c.revCd) { c.revCd = 800; this.send({ k: 'rev' }); sc.sparkle(P.x, P.y - 60); SFX.play('check'); sc.banner(tr('Друга піднято!'), 22); }
    // off-screen arrow
    const cam = sc.cameras.main, w = sc.scale.width, sx = P.x - cam.scrollX;
    if (!c.gone && (sx < -20 || sx > w + 20)) {
      const right = sx > w; sc.pArrow.setVisible(true).setPosition(right ? w - 40 : 40, Phaser.Math.Clamp(P.y - cam.scrollY - 80, 120, H - 160)).setScale(right ? 1 : -1, 1);
      sc.pArrowT.setText(Math.round(Math.abs(P.x - p.x) / TILE) + tr(' м')).setScale(right ? 1 : -1, 1);
    } else sc.pArrow.setVisible(false);
    this.catchUp(sc, dt);
    // my boss fight started: pull the partner in
    if (sc.bossOn && !c.bossSent) { c.bossSent = true; this.send({ k: 'boss' }); }
  },
  // levels that scroll by themselves (flight, glide, ride, surf): both move at the same speed, so whoever is behind
  // (joined late, respawned at a flag) could never catch up. Far behind: hop next to the partner; a bit behind: 1.6x speed.
  auto(sc: LvScene) { const m = sc.LV && sc.LV.mode; return (m === 'fly' || m === 'glide') ? !!sc.flying : m === 'surf' ? !!sc.riding : m === 'ride'; },
  catchUp(sc: LvScene, dt: number) {
    const c = sc.coop!, p = sc.player, P = sc.partner; sc.catchK = 1;
    if (!c.tgt || c.gone || c.tgt.ko || sc.won || sc.ko || sc.bossOn || !this.autoLevel(sc)) return;
    const gap = c.tgt.x - p.x;
    if (gap > 1100 || (gap > 300 && !this.auto(sc))) this.hopTo(sc);
    else if (gap > 260 && this.auto(sc)) sc.catchK = 1.6;
  },
  // the vehicle I sit in (cart, board, Phantom, wings…) as seen relative to me, so the partner can draw a copy of it
  vehState(sc: LvScene) {
    const p = sc.player, o = sc.vehicle || (sc.riding && sc.board) || (sc.flying && sc.mount);
    if (!o || !o.visible) return null;
    return { t: o.texture.key, fr: o.frame.name, s: +o.scaleX.toFixed(3), dx: Math.round(o.x - p.x), dy: Math.round(o.y - p.y), fx: o.flipX ? 1 : 0, ox: +o.originX.toFixed(3), oy: +o.originY.toFixed(3), an: Math.round(o.angle), z: o.depth - p.depth, cr: p.isCropped ? +(p._crop.height / p.frame.height).toFixed(3) : 0 };
  },
  drawPartnerVeh(sc: LvScene, v: CoopVeh | null) {
    const P = sc.partner;
    if (!v || !sc.textures.exists(v.t)) { if (sc.pVeh) sc.pVeh.setVisible(false); if (P.isCropped) P.setCrop(); return; }
    if (!sc.pVeh || sc.pVeh.texture.key !== v.t) { if (sc.pVeh) sc.pVeh.destroy(); sc.pVeh = sc.add.sprite(0, 0, v.t); }
    if (sc.pVeh.frame.name !== v.fr && sc.textures.get(v.t).has(v.fr)) sc.pVeh.setFrame(v.fr);
    sc.pVeh.setVisible(true).setOrigin(v.ox, v.oy).setScale(v.s).setPosition(P.x + v.dx, P.y + v.dy).setFlipX(!!v.fx).setAngle(v.an).setDepth(P.depth + v.z).setAlpha(P.alpha);
    if (v.cr) P.setCrop(0, 0, P.frame.width, P.frame.height * v.cr); else if (P.isCropped) P.setCrop();
  },
  autoLevel(sc: LvScene) { const m = sc.LV && sc.LV.mode; return m === 'fly' || m === 'glide' || m === 'surf' || m === 'ride'; },
  hopTo(sc: LvScene) {
    const c = sc.coop!, p = sc.player; if (!c.tgt) return;
    sc.sparkle(p.x, p.y - 60); p.setPosition(c.tgt.x - 120, Math.min(c.tgt.y, WORLD_H - 80)); p.setVelocity(0, 0); p.inv = Math.max(p.inv, 1500);
    if (sc.mount && !sc.flying && typeof mountUp === 'function') mountUp(sc, true);
    if (sc.flyX != null) sc.flyX = Math.max(0, p.x - 200);
    sc.sparkle(p.x, p.y - 60); SFX.play('check');
  },
  knockOut(sc: LvScene) {
    const p = sc.player;
    // a self-scrolling level leaves a knocked-out hero behind for good: get back up next to the friend instead
    if (this.autoLevel(sc) && sc.coop!.tgt && !sc.coop!.tgt.ko) { sc.hearts = 3; sc.hud(); p.hurtT = 0; this.hopTo(sc); return; }
    sc.ko = true; sc.koT = 15000;
    p.hurtT = 1e9; p.inv = 1e9; p.attacking = 0; p.superT = 0; p.setVelocity(0, 0); p.setAngle(-80); p.setTint(0x9a90ae);
    sc.koTxt = txt(sc, p.x, p.y - 150, '', 18, '#ffd23f', 5).setDepth(30);
    sc.banner(tr('Ой! Друг може тебе підняти'), 22);
    this.send({ k: 'ko' });
  },
  reviveMe(sc: LvScene, byFriend: boolean) {
    if (!sc.ko) return; const p = sc.player; sc.ko = false;
    p.setAngle(0).clearTint(); p.hurtT = 0; p.inv = 1500;
    if (sc.koTxt) { sc.koTxt.destroy(); sc.koTxt = null; }
    if (byFriend) { sc.hearts = 3; sc.hud(); sc.sparkle(p.x, p.y - 60); SFX.play('check'); sc.banner(tr('Друг тебе підняв!'), 24); }
    else sc.respawn(true);
  },
  onNet(sc: LvScene, m: NetMsg) {
    if (!sc.sys || !sc.sys.settings || !sc.sys.isActive && !sc.scene.isPaused()) return;
    const c = sc.coop!;
    switch (m.t) {
      case 'c': this.handle(sc, (m.d || {}) as CoopData); break;
      case 'gone': if (!c.gone) { c.gone = true; if (sc.nextWait) sc.nextWait.setAlpha(1); sc.banner(tr('Друг вийшов, граєш сам'), 22); if (sc.ko) this.reviveMe(sc, false); } break;
      case 'wait': sc.banner(tr('Чекаємо друга…'), 20); break;
      case 'net': if (m.dead && !c.gone) { c.gone = true; sc.banner(tr('Звʼязок втрачено, граєш сам'), 20); } break;
    }
  },
  handle(sc: LvScene, d: CoopData) {
    const c = sc.coop!, p = sc.player;
    sc.remoteHit = true;
    try {
      switch (d.k) {
        case 'st': c.tgt = d; if (!c.seen) { c.seen = true; sc.partner.setPosition(d.x, d.y); if (c.dropIn) { p.setPosition(d.x - 50, d.y - 20); p.setVelocity(0, 0); sc.spawn = { x: d.x - 50, y: d.y }; sc.banner(tr('Ти з другом!'), 24); } } break;
        case 'kill': { const m = sc.mobs.getChildren().find((x: GameMob) => x.cid === d.i && x.alive); if (m) sc.kill(m, d.d || 1); break; }
        case 'bd': { const k = sc.king; if (k && k.alive && sc.bossOn) sc.damage(k, d.n || 1, 1); break; }
        case 'g': { const dd = sc.dias.getChildren().find((x) => x.eid === d.i); if (dd) { sc.sparkle(dd.x, dd.y); dd.destroy(); } break; }
        case 'ch': { const ch = sc.chests.getChildren().find((x) => x.eid === d.i); if (ch && !ch.opened) sc.openChest(ch); break; }
        case 'boss': {
          const k = sc.king, A = sc.L.arena;
          if (k && k.alive && !sc.bossOn && A && !sc.won) { p.setPosition((A.trigger + 2) * TILE, 8 * TILE); p.setVelocity(0, 0); sc.cameras.main.flash(200, 255, 255, 255); sc.banner(tr('Друг кличе на боса!'), 22); }
          break;
        }
        case 'next': if (d.l) this.go(sc, d.l); break;
        case 'ko': if (sc.ko) { this.reviveMe(sc, false); break; } SFX.play('hurt'); sc.banner(tr('Друга оглушено! Підбіжи й натисни ⚔'), 20); break;
        case 'rev': this.reviveMe(sc, true); break;
        case 'fin':
          if (!sc.won && !c.fin) {
            c.fin = true; sc.banner(tr('Друг уже на фініші!'), 24);
            sc.time.delayedCall(2000, () => { if (sc.won || !sc.sys.isActive()) return; if (sc.ko) this.reviveMe(sc, true); p.setPosition(sc.endX - 20, p.y - 40); sc.remoteHit = true; try { sc.win(); } finally { sc.remoteHit = false; } });
          }
          break;
      }
    } finally { sc.remoteHit = false; }
  },
  // the partner left for good: back to a plain solo run, so someone (or the same friend) can join again
  solo(sc: LvScene) {
    for (const k of ['partner', 'pVeh', 'myTag', 'pTag', 'revRing', 'revTxt', 'pArrow'] as const) { if (sc[k]) sc[k].destroy(); sc[k] = null!; }
    if (sc.ko) this.reviveMe(sc, false);
    sc.coop = null; sc.coopRoom = null; if (this.sc === sc) this.sc = null; NET.handler = null; NET.close();
  },
  // «Далі разом»: the host picks the next level for both (solo = the partner has left)
  next(sc: LvScene, solo?: boolean) {
    const i = LEVELS.findIndex(L => L.id === sc.levelId), nx = LEVELS[i + 1];
    if (!nx || !nx.ready || solo) { SFX.stopMusic(); this.leave(sc); if (nx && nx.ready && nx.id <= PROG.unlocked) sc.scene.start('game', { hero: sc.heroId, level: nx.id }); else sc.scene.start('map', { hero: sc.heroId }); return; }
    this.send({ k: 'next', l: nx.id }); this.go(sc, nx.id);
  },
  go(sc: LvScene, lvl: number) { const c = sc.coop!; SFX.stopMusic(); store.set('mapSel', lvl); sc.scene.start('game', { hero: sc.heroId, level: lvl, coop: { slot: c.slot, room: c.room, partner: c.partner } }); },
  leave(sc: LvScene) { NET.send({ t: 'leave' }); setTimeout(() => NET.close(), 150); },
};

// ---------------- joining a friend who is already playing a level (drop-in) ----------------
// ask: I ask to join a friend's level -> they see «Додати Артема?»; yes -> they make a co-op room, keep playing,
// and send «go» with the room; I connect and appear next to them. call: from the pause menu I call a friend
// to my level (room made first); they accept and join the same way.
const JOIN = {
  pending: null as { to: number; t: number; at: number | undefined } | null,
  asked: {} as { [id: string]: number },
  // anti-spam: 3 asks/calls to the same friend go at once, then a 15 s pause before the next 3
  lim: {} as { [id: string]: { n: number; until: number } },
  cool(id: number) { const L = this.lim[id]; if (!L) return 0; const r = L.until - Date.now(); if (L.until && r <= 0) { delete this.lim[id]; return 0; } return Math.max(0, r); },
  note(id: number) { const L = this.lim[id] = this.lim[id] || { n: 0, until: 0 }; L.n++; if (L.n >= 3) { L.n = 0; L.until = Date.now() + 15000; } },   // friend id → when I last asked to join them (a «yes» can come after a mix-up of answers)
  gameScene() { const g = game.scene.getScene('game') as Game; return g && (g.sys.isActive() || g.sys.isPaused()) ? g : null; },
  async post(body: JoinReq) { return API.call('/api/join', { method: 'POST', body: JSON.stringify(body) }); },
  onInvite(iv: Invite) {
    const AN = (n: number) => (LEVELS.find(l => l.id === n) || {}).name || '';
    // a «no» counts only if it answers the current ask (a late «no» to an earlier ask must not cancel a new one)
    if (iv.type === 'no') { if (this.pending && this.pending.to === iv.from && !(this.pending.at && iv.at && iv.at < this.pending.at)) { this.pending = null; ARINV.el(tr('<div style="font-size:20px">{0} зараз не може грати разом</div>', ARINV.esc(iv.name)) + ARINV.btn(tr('Добре'), '#ffd23f', 'x')).querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => ARINV.close(); } return true; }
    if (iv.type === 'go') { const recent = this.asked[iv.from] && Date.now() - this.asked[iv.from] < 120000; if ((this.pending && this.pending.to === iv.from) || recent) { delete this.asked[iv.from]; this.joinRoom(iv.room, iv.name); } return true; }
    if (iv.type === 'friendok') { const d = ARINV.el(tr('<div style="font-size:40px">🎉</div><div style="font-size:22px;color:#9ff09a">Тепер ви друзі з {0}!</div>', ARINV.esc(iv.name)) + ARINV.btn(tr('Ура!'), '#ffd23f', 'x')); d.querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => ARINV.close(); try { SFX.play('check'); } catch (e) {} return true; }
    if (iv.type === 'friend') {
      if (ARINV.modal) return false;
      const d = ARINV.el(tr('<div style="font-size:40px">👋</div><div style="font-size:22px;color:#ffd23f;margin:6px 0 12px">{0} хоче з тобою дружити!</div>', ARINV.esc(iv.name)) + ARINV.btn(tr('Так'), '#ffd23f', 'yes') + ARINV.btn(tr('Ні'), '#c9c0dc', 'no'));
      try { SFX.play('check'); } catch (e) {}
      d.querySelector<HTMLButtonElement>('[data-b=no]')!.onclick = () => ARINV.close();
      d.querySelector<HTMLButtonElement>('[data-b=yes]')!.onclick = async () => { ARINV.close(); try { await API.call('/api/friends/accept', { method: 'POST', body: JSON.stringify({ to: iv.from }) }); } catch (e) {} };
      return true;
    }
    const top = ARINV.topScene(), k = top && top.scene.key;
    if (iv.type === 'ask') {
      const gs = this.gameScene();
      if (!gs || (gs.coop && !gs.coop.gone) || gs.won) { this.post({ to: iv.from, type: 'no' }).catch(() => {}); return true; }
      const d = ARINV.el(tr('<div style="font-size:40px">🤝</div><div style="font-size:22px;color:#ffd23f;margin:6px 0 12px">Додати {0}?</div>', ARINV.esc(iv.name)) + ARINV.btn(tr('Так'), '#ffd23f', 'yes') + ARINV.btn(tr('Ні'), '#c9c0dc', 'no'));
      try { SFX.play('check'); } catch (e) {}
      d.querySelector<HTMLButtonElement>('[data-b=no]')!.onclick = () => { ARINV.close(); this.post({ to: iv.from, type: 'no' }).catch(() => {}); };
      d.querySelector<HTMLButtonElement>('[data-b=yes]')!.onclick = async () => {
        ARINV.close();
        if (gs.coop) COOP.solo(gs);   // the old partner is gone: a fresh room for the one who asks (often the same friend coming back)
        try { const room = await this.hostRoom(gs); await this.post({ to: iv.from, type: 'go', room }); gs.banner(tr('Чекаємо ') + iv.name + '…', 20); } catch (e) { gs.banner(tr('Не вдалося зʼєднатись'), 20); }
      };
      return true;
    }
    if (iv.type === 'call') {
      // a call reaches the friend in any menu; only a level or an arena match in progress turns it down
      if (ARINV.inFight() || (ARINV.modal && ARINV.modal.keep)) { this.post({ to: iv.from, type: 'no' }).catch(() => {}); return false; }
      const d = ARINV.el(tr('<div style="font-size:40px">🤝</div><div style="font-size:22px;color:#ffd23f;margin:6px 0 4px">{0} кличе тебе пройти рівень разом!</div><div style="font-size:15px;color:#c9c0dc;margin-bottom:10px">Рівень: {1}</div>', ARINV.esc(iv.name), ARINV.esc(AN(iv.lvl!))) + ARINV.btn(tr('Грати!'), '#ffd23f', 'yes') + ARINV.btn(tr('Ні'), '#c9c0dc', 'no'));
      try { SFX.play('check'); } catch (e) {}
      d.querySelector<HTMLButtonElement>('[data-b=no]')!.onclick = () => { ARINV.close(); this.post({ to: iv.from, type: 'no' }).catch(() => {}); };
      d.querySelector<HTMLButtonElement>('[data-b=yes]')!.onclick = () => {
        // from an arena screen: leave my waiting room and go home first, so a failed join doesn't strand me there
        if (/^arena/.test(k!)) { ARINV.leaveRoom(); NET.handler = null; game.scene.getScenes(true).forEach(s => s.scene.stop()); game.scene.start('home'); }
        this.joinRoom(iv.room, iv.name);
      };
      return true;
    }
    return false;
  },
  // the player in the level makes a co-op room, connects and keeps playing; the partner appears when they arrive
  async hostRoom(gs: LvScene) {
    if (gs.coopRoom) return gs.coopRoom;
    const r = await API.call('/api/arena/room', { method: 'POST', body: JSON.stringify({ arena: gs.levelId, hero: gs.heroId, pre: skinPre(gs.heroId), mode: 'coop' }) });
    gs.coopRoom = r.room; let info: RoomMsg | null = null;
    NET.handler = m => {
      if (!gs.sys || gs.coop) return;
      if (m.t === 'room') { info = m; NET.send({ t: 'ready', on: true }); }
      if (m.t === 'start' && m.coop && info) { gs.coop = { slot: m.you, room: r.room, partner: info.players[1 - m.you] || { name: tr('Друг'), hero: 'sava' } } as GameCoop; COOP.setup(gs); }
    };
    NET.connect({ room: r.room, hero: gs.heroId, pre: skinPre(gs.heroId) });
    // close only my own waiting room: by now NET may already carry a friend's room I'm joining
    gs.events.once('shutdown', () => { if (!gs.coop && NET.room === r.room) NET.close(); gs.coopRoom = null; });
    return r.room;
  },
  // join a friend's room straight into their level
  joinRoom(room: string, name: string) {
    this.pending = null;
    const hero = store.get('hero') || 'sava', d = ARINV.el(tr('<div style="font-size:22px;color:#ffd23f">Приєднуюсь до {0}…</div>', ARINV.esc(name || tr('друга'))) + ARINV.btn(tr('Скасувати'), '#c9c0dc', 'x'));
    (d as HTMLDivElement & { keep?: boolean }).keep = true;
    d.querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => { ARINV.close(); NET.send({ t: 'leave' }); setTimeout(() => NET.close(), 150); };
    let info: RoomMsg | null = null;
    NET.handler = m => {
      if (m.t === 'room') { info = m; NET.send({ t: 'ready', on: true }); }
      if (m.t === 'start' && m.coop && info) {
        ARINV.close(); try { SFX.stopMusic(); } catch (e) {}
        const me = info.players[m.you] || { hero };
        // the 'game' scene is restarted by start() itself; stopping it here too let its shutdown land after the new
        // run's COOP.setup and wipe the net handler (both players in the level, neither saw the other)
        game.scene.getScenes(true).forEach(s => { if (s.scene.key !== 'game') s.scene.stop(); }); game.scene.stop('pause');
        NET.handler = null;
        game.scene.start('game', { hero: me.hero || hero, level: m.arena, coop: { slot: m.you, room, partner: info.players[1 - m.you] || { name: name, hero: 'sava' }, dropIn: true } });
      }
      if (m.t === 'err' || m.t === 'gone') { const dd = ARINV.el(tr('<div style="font-size:20px">Не вдалося приєднатись</div>') + ARINV.btn(tr('Добре'), '#ffd23f', 'x')); dd.querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => ARINV.close(); NET.close(); }
    };
    NET.connect({ room, hero, pre: skinPre(hero) });
  },
  async ask(f: FriendInfo) {
    if (this.cool(f.id)) return true;
    let r; try { r = await this.post({ to: f.id, type: 'ask' }); } catch (e) { return false; }
    this.note(f.id);
    this.pending = { to: f.id, t: Date.now(), at: r && r.at }; this.asked[f.id] = Date.now();
    const d = ARINV.el(tr('<div style="font-size:20px;color:#ffd23f">Чекаємо, поки {0} відповість…</div>', ARINV.esc(f.name)) + ARINV.btn(tr('Скасувати'), '#c9c0dc', 'x'));
    d.querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => { this.pending = null; delete this.asked[f.id]; ARINV.close(); };
    setTimeout(() => { if (this.pending && this.pending.to === f.id && Date.now() - this.pending.t > 59000) { this.pending = null; ARINV.close(); } }, 60000);
    return true;
  },
  async call(f: FriendInfo, gs: LvScene) { if (this.cool(f.id)) return; const room = await this.hostRoom(gs); await this.post({ to: f.id, type: 'call', room }); this.note(f.id); },
};

// ---------------- «Друзі»: who is online, join them, call them, add a friend by code ----------------
export const FRIENDS = {
  async players(el: Element) {
    let pl; try { pl = (await API.call('/api/players')).players || []; } catch (e) { el.textContent = tr('Немає звʼязку з сервером'); return; }
    if (!pl.length) { el.textContent = tr('Зараз нікого нового онлайн'); return; }
    el.innerHTML = pl.map((f: FriendInfo) => `<div style="display:flex;align-items:center;gap:10px;padding:5px 2px;border-bottom:2px solid #3a2e4a;text-align:left"><span style="width:12px;height:12px;border-radius:50%;background:#3fd27a;flex:none"></span>` +
      `<span style="flex:1;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ARINV.esc(f.name)}</span>` +
      tr('<button data-fr="{0}" style="font:900 15px Rubik,Arial,sans-serif;border:3px solid #1c1420;border-radius:12px;padding:6px 12px;background:#7ddc5a;color:#1c1420;cursor:pointer">Додати в друзі</button></div>', f.id)).join('');
    el.querySelectorAll<HTMLButtonElement>('button[data-fr]').forEach(b => b.onclick = async () => {
      b.disabled = true; b.textContent = '…';
      try { await API.call('/api/friends/request', { method: 'POST', body: JSON.stringify({ to: +b.dataset.fr! }) }); b.textContent = tr('Запит надіслано ✓'); } catch (e) { b.textContent = tr('Не вдалося'); }
    });
  },
  // «+ Друг»: players online now + adding by code
  addView(gs: LvScene | null) {
    const d = ARINV.el('<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">' + ARINV.btn(tr('◀ Назад'), '#c9c0dc', 'back') + tr('<span style="font-size:24px;color:#ffd23f">Новий друг</span><span style="width:90px"></span></div>') +
      tr('<div style="font-size:18px;color:#ffd23f;margin:6px 0 4px">Гравці онлайн</div><div data-p style="font-size:15px;color:#c9c0dc">Завантаження…</div>') +
      '<div data-add style="margin-top:14px;font-size:15px;color:#c9c0dc"></div>', true);
    d.querySelector<HTMLButtonElement>('[data-b=back]')!.onclick = () => this.open(gs);
    this.players(d.querySelector('[data-p]')!);
    const add = d.querySelector('[data-add]')!;
    add.innerHTML = tr('Або впиши код друга:<br><input data-code maxlength="6" style="font:900 18px Rubik,Arial,sans-serif;width:120px;text-transform:uppercase;text-align:center;border:3px solid #1c1420;border-radius:10px;padding:6px;margin:6px" placeholder="КОД">') +
      tr('<button data-addb style="font:900 15px Rubik,Arial,sans-serif;border:3px solid #1c1420;border-radius:12px;padding:7px 12px;background:#7ddc5a;color:#1c1420">Додати</button><div data-msg style="margin-top:4px"></div>') +
      tr('<div style="margin-top:6px">Твій код: <b data-my style="color:#fff;font-size:20px;letter-spacing:2px">…</b></div>');
    API.call('/api/friends').then(r => { const m = add.querySelector('[data-my]'); if (m) m.textContent = r.code || ''; }).catch(() => {});
    add.querySelector<HTMLButtonElement>('[data-addb]')!.onclick = async () => {
      const code = add.querySelector<HTMLInputElement>('[data-code]')!.value.trim(), msg = add.querySelector('[data-msg]')!;
      try { const x = await API.call('/api/friends/add', { method: 'POST', body: JSON.stringify({ code }) }); msg.innerHTML = tr('<span style="color:#9ff09a">Тепер ви друзі з ') + ARINV.esc(x.name) + '!</span>'; setTimeout(() => this.open(gs), 1200); }
      catch (e) { msg.innerHTML = tr('<span style="color:#ff9a8a">Такого коду немає</span>'); }
    };
  },
  async open(gs: LvScene | null) {
    const LN = (n: number) => (LEVELS.find(l => l.id === n) || {}).name || '';
    const d = ARINV.el(tr('<div style="position:relative;text-align:center;padding:0 54px 10px;min-width:300px;box-sizing:border-box;margin-bottom:10px;border-bottom:3px solid #ffd23f"><span style="font-size:26px;color:#ffd23f;line-height:44px">Друзі</span>') +
      '<button data-plus style="position:absolute;right:0;top:0;width:44px;height:44px;border-radius:50%;font:900 28px/1 Rubik,Arial,sans-serif;border:3px solid #1c1420;background:#7ddc5a;color:#1c1420;cursor:pointer;padding:0">+</button></div>' +
      tr('<div data-l style="font-size:16px;color:#c9c0dc">Завантаження…</div><div style="margin-top:10px">') + ARINV.btn(tr('Закрити'), '#c9c0dc', 'x') + '</div>', true);
    const list = d.querySelector('[data-l]')!;
    let timer = 0, sig = '';
    const stop = () => clearInterval(timer);
    d.querySelector<HTMLButtonElement>('[data-b=x]')!.onclick = () => { stop(); ARINV.close(); };
    d.querySelector<HTMLButtonElement>('[data-plus]')!.onclick = () => { stop(); this.addView(gs); };
    const load = async () => {
      if (!d.isConnected) return stop();
      let r; try { r = await API.call('/api/friends'); } catch (e) { if (!sig) list.textContent = tr('Немає звʼязку з сервером'); return; }
      const fr: FriendInfo[] = r.friends || [];
      if (!fr.length) { list.innerHTML = tr('Поки немає друзів. Натисни «+», щоб додати.'); return; }
      // «Приєднатись» only for a friend who is online right now and playing a level (not busy with someone else)
      const rows = fr.map(f => {
        const st = !f.online ? tr('не в грі') : f.busy ? tr('вже грає з кимось') : f.w === 'level' ? tr('проходить ') + LN(f.lvl!) : f.w === 'arena' ? tr('на Арені') : tr('у меню');
        // in a level: a friend who is also in a level can be joined (I leave mine); a friend in the menus gets called.
        // in the menus: only a friend in a level can be joined
        const join = f.w === 'level', can = f.online && !f.busy && (gs ? !(gs.coop && !gs.coop.gone) : join);
        return { f, st, can, join };
      });
      const s2 = JSON.stringify(rows.map(x => [x.f.id, x.st, x.can, x.join, JOIN.cool(x.f.id) > 0]));
      if (s2 === sig) return;   // nothing changed: keep the buttons as they are
      sig = s2;
      list.innerHTML = rows.map(({ f, st, can, join }) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 2px;border-bottom:2px solid #3a2e4a;text-align:left"><span style="width:12px;height:12px;border-radius:50%;background:${f.online ? '#3fd27a' : '#6a5a84'};flex:none"></span>` +
        `<span style="flex:1;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ARINV.esc(f.name)}<br><span style="font-size:12px;color:#c9c0dc">${st}</span></span>` +
        (can ? (JOIN.cool(f.id) ? `<button disabled data-cool="${f.id}" style="font:900 15px Rubik,Arial,sans-serif;border:3px solid #1c1420;border-radius:12px;padding:6px 12px;background:#b8ad8a;color:#1c1420;opacity:.85"><span class="csg-spin"></span><span data-s>${Math.ceil(JOIN.cool(f.id) / 1000)}</span></button>`
          : `<button data-id="${f.id}" style="font:900 15px Rubik,Arial,sans-serif;border:3px solid #1c1420;border-radius:12px;padding:6px 12px;background:${join ? '#7ddc5a' : '#ffd23f'};color:#1c1420;cursor:pointer">${join ? tr('Приєднатись') : tr('Покликати')}</button>`) : '') + '</div>').join('');
      list.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach(b => b.onclick = async () => {
        const f = fr.find(x => x.id === +b.dataset.id!)!;
 b.disabled = true; b.textContent = '…'; stop();
        if (gs && f.w !== 'level') { try { await JOIN.call(f, gs); b.textContent = tr('Покликано ✓'); } catch (e) { b.textContent = tr('Не вдалося'); } setTimeout(() => { if (d.isConnected) { sig = ''; load(); timer = setInterval(load, 4000); } }, 1500); }
        else if (!(await JOIN.ask(f))) { b.textContent = tr('Вже не в грі'); }
      });
    };
    // spinner + seconds on a friend's button while the anti-spam pause runs; the button comes back when it ends
    if (!document.getElementById('csg-spin-css')) { const st = document.createElement('style'); st.id = 'csg-spin-css'; st.textContent = '@keyframes csgspin{to{transform:rotate(360deg)}}.csg-spin{display:inline-block;width:12px;height:12px;border:3px solid #1c1420;border-top-color:transparent;border-radius:50%;animation:csgspin .8s linear infinite;vertical-align:-2px;margin-right:6px}'; document.head.appendChild(st); }
    const tick = setInterval(() => {
      if (!d.isConnected) return clearInterval(tick);
      list.querySelectorAll<HTMLButtonElement>('button[data-cool]').forEach(b => { const ms = JOIN.cool(+b.dataset.cool!); if (ms > 0) b.querySelector('[data-s]')!.textContent = Math.ceil(ms / 1000) as unknown as string; else { sig = ''; load(); } });
    }, 500);
    await load();
    timer = setInterval(load, 4000);
  },
};

// ---------------- in-game invites: online friends get a popup instead of having to leave the game ----------------
// The game pings /api/presence every 5 s (marks the player online, delivers invites). The room owner sees
// «Друзі онлайн» in the lobby; a friend who isn't in the game gets a bot message with the room link.
export const ARINV = {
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
    const top = this.topScene(), k = top ? top.scene.key : '', gs = k === 'game' || k === 'pause' ? game.scene.getScene('game') as Game : null;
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

// fields this file keeps on the level scene (Game) and on mobs (GameMob)
declare module '../engine/game' {
  interface Game {
    coopRoom: null;
    koT: number;
    koTxt: Phaser.GameObjects.Text | null;
    myTag: Phaser.GameObjects.Text;
    pArrow: Phaser.GameObjects.Container;
    pArrowT: Phaser.GameObjects.Text;
    pTag: Phaser.GameObjects.Text;
    pVeh: Phaser.GameObjects.Sprite;
    partner: ReturnType<typeof heroSprite> & { pre: string };
    revRing: Phaser.GameObjects.Arc;
    revTxt: Phaser.GameObjects.Text;
  }
  interface GameMob {
    coopHp: boolean;
  }
}
