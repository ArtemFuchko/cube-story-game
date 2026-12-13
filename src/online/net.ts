// The arena WebSocket: the arena, co-op and the mini-games talk to the server through it.
import { API_URL, tg } from '../engine/core';

// ---------------- network: one WebSocket to the server's room (server/arena_room.go) ----------------
// initData goes in the first message (never in the URL). Reconnects to the same room for up to 25 s.
export type ArDrag = { t: number; x: number; s: number; off?: undefined } | { t: number; off: true };
interface ArenaNet {
  ws: WebSocket | null; handler: ((m: NetMsg) => void) | null; pending: NetMsg[]; opts: NetConnectOpts | null; room: string | null; slot: number; closedByUs: boolean; retryT: number | null; lostAt: number; pingT: number | null; ping: number;
  connect(opts: NetConnectOpts): void; open(): void; retry(): void; isOpen(): boolean | null; send(m: ClientMsg): void; close(): void; dispatch(m: NetMsg): void; flushPending(): void; active(): boolean;
}
export const NET: ArenaNet = {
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
