export const TZ = 'Europe/Rome';

export const LEVEL_NAMES: Record<number, string> = { 1: 'Зомбі-село', 2: 'Острів', 3: 'Печера', 4: 'Незер', 5: 'Замок' };
export const HEROES: Record<string, { name: string; color: string }> = {
  sava: { name: 'Сава', color: '#7fd0ff' },
  ilya: { name: 'Ілюша', color: '#9fe6a0' },
  alisa: { name: 'Аліса', color: '#ff7fd0' },
  sasha: { name: 'Саша', color: '#ff6a5a' },
  marik: { name: 'Марік', color: '#ff8a1e' },
  sonya: { name: 'Соня', color: '#1fb8a8' },
  ira: { name: 'Іра', color: '#ff7f9e' },
};
export const heroName = (id: string) => HEROES[id]?.name ?? (id && id !== '?' ? id : 'невідомо');

/** 95000 → "1:35", 5400000 → "1 год 30 хв", 0 → "–" */
export function dur(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s <= 0) return '–';
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `${Math.floor(s / 3600)} год ${String(Math.floor(s / 60) % 60).padStart(2, '0')} хв`;
}

const dtf = new Intl.DateTimeFormat('uk-UA', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
const tf = new Intl.DateTimeFormat('uk-UA', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

/** "04.12, 15:04" in Rome time; "сьогодні 15:04" / "вчора 15:04" for recent dates */
export function when(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '–';
  const d = new Date(iso);
  const k = dayKey.format(d);
  if (k === dayKey.format(now)) return `сьогодні ${tf.format(d)}`;
  if (k === dayKey.format(new Date(now.getTime() - 864e5))) return `вчора ${tf.format(d)}`;
  return dtf.format(d).replace(',', '');
}

export const clock = (iso: string) => tf.format(new Date(iso));

const WD = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
/** "2026-12-04" → "04.12 пт" */
export function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')} ${WD[wd]}`;
}

export const pct = (a: number, b: number) => (b > 0 ? Math.round((a * 100) / b) : 0);

/** red → yellow → green for 0..100 */
export function rateColor(p: number): string {
  if (p >= 60) return '#52c41a';
  if (p >= 30) return '#faad14';
  return '#ff4d4f';
}
