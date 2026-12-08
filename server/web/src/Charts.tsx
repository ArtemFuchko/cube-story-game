import { Tooltip } from 'antd';
import type { DayRow, LevelRow } from './api';
import { dayLabel, dur, pct } from './format';

/** columns by day, oldest on the left; `part` draws a second, smaller value inside each column */
export function DayChart({ days, value, part, color, label }: {
  days: DayRow[]; value: (d: DayRow) => number; part?: (d: DayRow) => number; color: string; label: (d: DayRow) => string;
}) {
  const rows = [...days].reverse();
  const max = Math.max(1, ...rows.map(value));
  return (
    <div className="daychart">
      {rows.map((d) => (
        <Tooltip key={d.day} title={<>{dayLabel(d.day)}<br />{label(d)}</>}>
          <div className="daychart-col">
            <div className="daychart-bar" style={{ height: `${(value(d) * 100) / max}%`, background: color }}>
              {part && <div className="daychart-part" style={{ height: `${value(d) ? (part(d) * 100) / value(d) : 0}%` }} />}
            </div>
            <span className="daychart-x">{dayLabel(d.day).slice(0, 5)}</span>
          </div>
        </Tooltip>
      ))}
    </div>
  );
}

/** for each level: players who started it, and inside the bar the ones who won it */
export function Funnel({ levels, names }: { levels: LevelRow[]; names: Record<number, string> }) {
  const rows = levels.filter((l) => l.players > 0);
  const max = Math.max(1, ...rows.map((l) => l.players));
  return (
    <div className="funnel">
      {rows.map((l) => (
        <Tooltip key={l.level} placement="left"
          title={<>{l.level}. {names[l.level] ?? ''}<br />почали: {l.players}, пройшли: {l.winners} ({pct(l.winners, l.players)}%)
            <br />застрягли тут: {l.stuck}<br />сер. час перемоги: {dur(l.avgWinMs)}</>}>
          <div className="funnel-row">
            <span className="funnel-lvl">{l.level}</span>
            <div className="funnel-track">
              <div className="funnel-start" style={{ width: `${(l.players * 100) / max}%` }}>
                <div className="funnel-win" style={{ width: `${pct(l.winners, l.players)}%` }} />
              </div>
            </div>
            <span className="funnel-n">{l.winners}/{l.players}{l.stuck ? ` · 🧱 ${l.stuck}` : ''}</span>
          </div>
        </Tooltip>
      ))}
    </div>
  );
}
