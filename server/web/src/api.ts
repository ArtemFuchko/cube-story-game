// Types of GET /api/stats (see ../../stats_api.go). Times are ISO strings in UTC, durations in ms.

export interface DayRow { day: string; players: number; newPlayers: number; sessions: number; playMs: number }
export interface LevelRow {
  level: number; attempts: number; players: number; winners: number; wins: number; quits: number; closes: number;
  winRate: number; avgWinMs: number; bestWinMs: number; avgLeftProgress: number; avgDeaths: number | null; stuck: number;
}
export interface PlayerRow {
  id: number; name: string; username?: string; sessions: number; totalMs: number; attempts: number; maxWon: number; lastSeen: string | null;
  plat?: string; lang?: string;
}
export interface HeroRow { hero: string; attempts: number; wins: number }
export type Result = 'win' | 'quit' | 'close';
export interface Attempt { aid: number; level: number; hero: string; start: string; result: Result; ms: number; progress: number; deaths: number }
export interface Session { sid: string; user: number; name: string; username?: string; start: string; ms: number; tries: Attempt[] }
export interface Stats {
  now: string; tz: string; maxLevel: number; levelNames: Record<number, string>;
  players: number; playersToday: number; players7d: number; sessions: number; totalMs: number; avgSessionMs: number;
  days: DayRow[]; levels: LevelRow[]; playerRows: PlayerRow[]; heroes: HeroRow[]; recent: Session[];
  shop?: ShopSummary;
  period: Period; plat: string; platOptions: string[] | null;
  newPlayers: number; playersAll: number; dau: number; wau: number; mau: number; retention: RetentionRow[];
  platforms: CountRow[]; langs: CountRow[]; controls: CountRow[]; matches: MatchRow[]; coop: CoopRow;
}
export type Period = 0 | 7 | 30;
export interface Filter { period: Period; plat: string }
export interface ShopSummary { count: number; stars: number; refunded: number; buyers: number; gem_unlocks: number; gem_players: number; gems_spent: number }
export interface RetentionRow { day: number; cohort: number; returned: number }
export interface CountRow { key: string; players: number }
export interface MatchRow { mode: string; matches: number; wins: number; losses: number; quits: number; players: number }
export interface CoopRow { attempts: number; wins: number; players: number }

export class Unauthorized extends Error {}

async function errorText(r: Response): Promise<string> {
  try {
    const j = await r.json();
    if (j && typeof j.error === 'string') return j.error;
  } catch { /* not JSON */ }
  return `Помилка сервера (${r.status})`;
}

export async function fetchStats(f: Filter): Promise<Stats> {
  const q = new URLSearchParams();
  if (f.period) q.set('days', String(f.period));
  if (f.plat) q.set('plat', f.plat);
  const r = await fetch(`/api/stats${q.size ? `?${q}` : ''}`, { credentials: 'same-origin', cache: 'no-store' });
  if (r.status === 401) throw new Unauthorized();
  if (!r.ok) throw new Error(await errorText(r));
  return r.json();
}

export async function login(user: string, pass: string): Promise<void> {
  const r = await fetch('/api/stats/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, pass }),
  });
  if (!r.ok) throw new Error(await errorText(r));
}

export async function logout(): Promise<void> {
  await fetch('/api/stats/logout', { method: 'POST', credentials: 'same-origin' });
}
