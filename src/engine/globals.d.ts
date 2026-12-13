// Globals from lang.js, which loads before the game (dist/game.js).
declare function tr(s: string, ...args: unknown[]): string;
declare const LANG: { code: string; label: string; next(): void };
interface Window { CSG_API_URL?: string; ASSET_V?: Record<string, string>; Telegram?: any; WEBP_OK?: boolean; LANG?: typeof LANG; webkitAudioContext?: typeof AudioContext }
