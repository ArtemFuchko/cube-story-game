// Start: device rotation, the Phaser game, pointer release.
import { CG, CGSDK, H, game, setGame, tg } from '../engine/core';
import { Boot, ROT, freePointer, releasePointers } from '../ui/ui';
import { ARINV } from '../online/coop';
import { Home, Menu, WorldMap } from './menu';
import { Game } from '../engine/game';
import { Finale, Pause, Records } from '../ui/screens';

// ---------------- start ----------------
// ---------- phone held upright: show the game turned by 90°, so the kid just turns the phone ----------
// (no «turn your phone» screen; works with auto-rotate off). Tablets in a narrow side panel get a letterboxed game instead.
function deviceLandscape() {
  if (typeof window.orientation === 'number') return Math.abs(window.orientation) === 90;
  try { return !!(screen.orientation && /landscape/.test(screen.orientation.type)); } catch (e) { return false; }
}
function applyRot() {
  const w = window.innerWidth, h = window.innerHeight, touch = (navigator.maxTouchPoints || 0) > 0;
  ROT.on = !CG && touch && h > w && !deviceLandscape();   // CrazyGames turns the phone with its own screen
  let T = 0; try { T = ROT.on ? ((tg!.safeAreaInset && tg!.safeAreaInset.top) || 0) + ((tg!.contentSafeAreaInset && tg!.contentSafeAreaInset.top) || 0) : 0; } catch (e) {}
  ROT.T = T;
  const el = document.getElementById('game'); if (!el) return;
  if (ROT.on) Object.assign(el.style, { inset: 'auto', left: '0px', top: '0px', width: (h - T) + 'px', height: w + 'px', transformOrigin: 'top left', transform: `translateY(${T}px) rotate(90deg) translateY(-100%)` });
  else Object.assign(el.style, { inset: '0px', left: '', top: '', width: '', height: '', transformOrigin: '', transform: '' });
}
applyRot();
function gameWidth() { const a = ROT.on ? (window.innerHeight - ROT.T) / Math.max(1, window.innerWidth) : window.innerWidth / Math.max(1, window.innerHeight); return Math.round(Math.min(1400, Math.max(720, H * a))); }
setGame(new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#6fb8f4',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: gameWidth(), height: H },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 4 },
  scene: [Boot, Home, Menu, WorldMap, Game, Pause, Records, Finale],
}));
// presence and in-game invites (ARINV in online/coop.ts) need the game
setInterval(() => ARINV.ping(), 5000); setTimeout(() => ARINV.ping(), 1500);
// rotated container: Phaser must measure the unrotated box and un-rotate touches (screen x, y -> game u = y - T, v = W - x)
{
  const sm = game.scale, pb = sm.getParentBounds.bind(sm), ub = sm.updateBounds.bind(sm);
  sm.getParentBounds = function () { if (!ROT.on) return pb(); const ps = this.parentSize, w = window.innerHeight - ROT.T, h = window.innerWidth; if (ps.width !== w || ps.height !== h) { ps.setSize(w, h); return true; } return false; };
  const css = (c: HTMLCanvasElement, k: 'width' | 'height') => parseFloat(c.style[k]) || (k === 'width' ? c.offsetWidth : c.offsetHeight);
  sm.updateBounds = function () { if (!ROT.on) return ub(); const b = this.canvasBounds, c = this.canvas; b.x = parseFloat(c.style.marginLeft) || 0; b.y = parseFloat(c.style.marginTop) || 0; b.width = css(c, 'width'); b.height = css(c, 'height'); };
  const uc = sm.updateCenter.bind(sm);
  sm.updateCenter = function () { if (!ROT.on) return uc(); const c = this.canvas; c.style.marginLeft = Math.floor((this.parentSize.width - css(c, 'width')) / 2) + 'px'; c.style.marginTop = Math.floor((this.parentSize.height - css(c, 'height')) / 2) + 'px'; };
  const tp = game.input.transformPointer.bind(game.input);
  game.input.transformPointer = (ptr, x, y, move) => ROT.on ? tp(ptr, y - ROT.T, window.innerWidth - x, move) : tp(ptr, x, y, move);
}
let lastW = 0;
// a turn of the device moves the screen-to-game mapping and often eats touchend: a held stick would keep its old push
const refit = () => { const r = ROT.on; applyRot(); const w = gameWidth(); if (w !== lastW || r !== ROT.on) releasePointers(); if (w !== lastW) { lastW = w; game.scale.setGameSize(w, H); } else game.scale.refresh(); };
// Telegram grows its webview in steps (expand, then fullscreen) and an event can come while the size is still the old one:
// fit again a little later too, or the game can stay small in the middle of the screen until a restart
const refitSoon = (ms: number) => { setTimeout(refit, ms); setTimeout(refit, ms + 600); };
window.addEventListener('resize', () => refitSoon(150));
window.addEventListener('orientationchange', () => { releasePointers(); setTimeout(refit, 400); });
try { if (tg && tg.onEvent) { tg.onEvent('viewportChanged', () => refitSoon(100)); tg.onEvent('fullscreenChanged', () => refitSoon(100)); tg.onEvent('contentSafeAreaChanged', () => refitSoon(100)); } } catch (e) {}
game.events.once('ready', () => { lastW = game.scale.width; refitSoon(400); setTimeout(refit, 2500); });
// a phone call, the notification shade or Telegram's own sheets can swallow touchend: the held button (▲ in flight,
// the joystick) then stays «pressed» forever. Release every pointer whenever the page loses focus or a touch is cancelled.
// a freed touch slot must also lose `active`: Android reuses touch ids, and Phaser routes moves / ends by id to the first active slot
window.addEventListener('blur', releasePointers);
window.addEventListener('pagehide', releasePointers);
document.addEventListener('visibilitychange', () => { if (document.hidden) releasePointers(); });
document.addEventListener('touchcancel', releasePointers, true);
// a new touch proves which fingers are really down: any other slot Phaser still holds lost its touchend
window.addEventListener('touchstart', e => {
  const held = new Set(Array.from(e.touches, t => t.identifier)); for (const t of e.changedTouches) held.delete(t.identifier);
  try { for (const p of game.input.pointers) if (p.id && p.active && !held.has(p.identifier)) freePointer(p); } catch (err) {}
}, true);
try { if (tg && tg.onEvent) { tg.onEvent('deactivated', releasePointers); tg.onEvent('activated', releasePointers); } } catch (e) {}

// CrazyGames: «gameplay» while a level or a match runs, not on a menu, the pause screen or the win screen
if (CG) setInterval(() => {
  const lvl = game.scene.isActive('game') && !(game.scene.getScene('game') as Game).won;
  CGSDK.gameplay(lvl || ['arenaMatch', 'footMatch', 'tennisMatch'].some(k => game.scene.isActive(k)) && !game.scene.isActive('arenaPause'));
}, 500);
