// Types of GET /api/stats (see ../../stats_api.go). Times are ISO strings in UTC, durations in ms.

export interface DayRow { day: string; players: number; newPlayers: number; sessions: number; playMs: number }
export interface LevelRow {
  level: number; attempts: number; players: number; winners: number; wins: number; quits: number; closes: number;
  winRate: number; avgWinMs: number; bestWinMs: number; avgLeftProgress: number; avgDeaths: number | null;
}
export interface PlayerRow {
  id: number; name: string; username?: string; sessions: number; totalMs: number; attempts: number; maxWon: number; lastSeen: string | null;
}
export interface HeroRow { hero: string; attempts: number; wins: number }
export type Result = 'win' | 'quit' | 'close';
export interface Attempt { aid: number; level: number; hero: string; start: string; result: Result; ms: number; progress: number; deaths: number }
export interface Session { sid: string; user: number; name: string; username?: string; start: string; ms: number; tries: Attempt[] }
export interface Stats {
  now: string; tz: string; maxLevel: number; levelNames: Record<number, string>;
  players: number; playersToday: number; players7d: number; sessions: number; totalMs: number; avgSessionMs: number;
  days: DayRow[]; levels: LevelRow[]; playerRows: PlayerRow[]; heroes: HeroRow[]; recent: Session[];
}

export class Unauthorized extends Error {}

async function errorText(r: Response): Promise<string> {
  try {
    const j = await r.json();
    if (j && typeof j.error === 'string') return j.error;
  } catch { /* not JSON */ }
  return `Помилка сервера (${r.status})`;
}

export async function fetchStats(): Promise<Stats> {
  const r = await fetch('/api/stats', { credentials: 'same-origin', cache: 'no-store' });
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
