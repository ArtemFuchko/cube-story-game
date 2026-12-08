import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { Button, Card, Col, Empty, Flex, Grid, Input, Menu, Progress, Row, Segmented, Select, Space, Statistic, Table, Tag, Tooltip, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { InfoCircleOutlined, LogoutOutlined, ReloadOutlined } from '@ant-design/icons';
import type { Attempt, CountRow, DayRow, Filter, HeroRow, LevelRow, MatchRow, Period, PlayerRow, Result, Session, Stats } from './api';
import { DayChart, Funnel } from './Charts';
import { clock, dayLabel, dur, HEROES, heroName, pct, rateColor, when } from './format';

const { Text, Title } = Typography;

const RESULT: Record<Result, { label: string; color: string }> = {
  win: { label: '✅ пройшов', color: 'success' },
  quit: { label: '🚪 вийшов', color: 'warning' },
  close: { label: '📴 закрив', color: 'default' },
};

const num = (n: number) => <span className="num">{n}</span>;
const dash = <Text type="secondary">–</Text>;

/** a number with a thin bar behind it, relative to the column max */
function Bar({ value, max, label, color = '#ffd23f' }: { value: number; max: number; label: string; color?: string }) {
  return (
    <div className="bar">
      <div className="bar-fill" style={{ width: `${max > 0 ? Math.max(2, (value * 100) / max) : 0}%`, background: color }} />
      <span className="bar-label">{label}</span>
    </div>
  );
}

function HeroTag({ id }: { id: string }) {
  const h = HEROES[id];
  return (
    <span className="hero">
      <span className="hero-dot" style={{ background: h?.color ?? '#777' }} />
      {heroName(id)}
    </span>
  );
}

function PlayerName({ name, username }: { name: string; username?: string }) {
  return (
    <span>
      {name}
      {username && <Text type="secondary" style={{ marginLeft: 6, fontSize: 12 }}>@{username}</Text>}
    </span>
  );
}

function Section({ title, extra, children, hint }: { title: string; extra?: ReactNode; children: ReactNode; hint?: ReactNode }) {
  return (
    <Card title={title} extra={extra} className="section" styles={{ body: { padding: 0 } }}>
      {children}
      {hint && <div className="hint">{hint}</div>}
    </Card>
  );
}

/** a label with an (i) icon: the tooltip explains the term */
function Term({ t, tip }: { t: ReactNode; tip: ReactNode }) {
  return (
    <Tooltip title={tip}>
      <span className="term">{t} <InfoCircleOutlined /></span>
    </Tooltip>
  );
}

function Kpi({ t, v, tip, suffix }: { t: string; v: ReactNode; tip?: ReactNode; suffix?: string }) {
  return (
    <Card className="kpi" size="small">
      <Statistic title={tip ? <Term t={t} tip={tip} /> : t} value={v as string | number} suffix={suffix} />
    </Card>
  );
}

const PLAT: Record<string, string> = {
  ios: 'iPhone / iPad', android: 'Android', android_x: 'Android', tdesktop: 'Telegram Desktop', macos: 'macOS',
  web: 'Web', weba: 'Web A', webk: 'Web K', unigram: 'Unigram', '?': 'невідомо',
};
const platName = (p?: string) => (p ? PLAT[p] ?? p : '–');
const LANG: Record<string, string> = { uk: '🇺🇦 українська', en: '🇬🇧 англійська', it: '🇮🇹 італійська', '?': 'невідомо' };
const CTL: Record<string, string> = { buttons: 'кнопки', stick: 'джойстик', '?': 'невідомо' };
const MODE: Record<string, string> = { bot: 'з ботом', friend: 'з другом', quick: 'швидка гра' };

type SectionKey = 'overview' | 'levels' | 'players' | 'shop' | 'modes';
const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'overview', label: '📊 Огляд' },
  { key: 'levels', label: '🧩 Рівні' },
  { key: 'players', label: '👥 Гравці' },
  { key: 'shop', label: '⭐ Магазин' },
  { key: 'modes', label: '🎮 Режими' },
];
const PERIODS: { value: Period; label: string }[] = [{ value: 7, label: '7 днів' }, { value: 30, label: '30 днів' }, { value: 0, label: 'Увесь час' }];

function TryChips({ s, names }: { s: Session; names: Record<number, string> }) {
  if (!s.tries.length) return <Text type="secondary">лише меню</Text>;
  return (
    <Space size={4} wrap>
      {s.tries.map((a) => (
        <Tooltip key={a.aid} title={`${names[a.level] ?? ''}, ${heroName(a.hero)}: ${RESULT[a.result]?.label ?? a.result}`}>
          <Tag className="try-chip" color={RESULT[a.result]?.color} bordered={false}>
            {a.result === 'win' ? '✅' : a.result === 'quit' ? '🚪' : '📴'} {a.level}
          </Tag>
        </Tooltip>
      ))}
    </Space>
  );
}

export default function Dashboard({ stats, filter, onFilter, refreshing, onRefresh, onLogout }: {
  stats: Stats; filter: Filter; onFilter: (f: Filter) => void; refreshing: boolean; onRefresh: () => void; onLogout: () => void;
}) {
  const [section, setSection] = useState<SectionKey>('overview');
  const [search, setSearch] = useState('');
  const now = new Date(stats.now);
  const narrow = !Grid.useBreakpoint().sm;

  const levelCols: TableColumnsType<LevelRow> = [
    {
      title: 'Рівень', dataIndex: 'level', fixed: 'left', width: 140, sorter: (a, b) => a.level - b.level,
      render: (l: number) => <span><b>{l}</b> <Text type="secondary">{stats.levelNames[l] ?? ''}</Text></span>,
    },
    { title: 'Спроб', dataIndex: 'attempts', align: 'right', sorter: (a, b) => a.attempts - b.attempts, render: num },
    {
      title: 'Пройшли', key: 'winners', align: 'right', sorter: (a, b) => a.winners - b.winners,
      render: (_, r) => (r.players ? <Tooltip title="гравців пройшли / почали"><span className="num">{r.winners} / {r.players}</span></Tooltip> : dash),
    },
    {
      title: '% перемог', dataIndex: 'winRate', width: 150, sorter: (a, b) => a.winRate - b.winRate,
      render: (p: number, r) => (r.attempts ? <Progress percent={p} size="small" strokeColor={rateColor(p)} format={(v) => `${v}%`} /> : dash),
    },
    { title: 'Вийшли', dataIndex: 'quits', align: 'right', sorter: (a, b) => a.quits - b.quits, render: num },
    { title: 'Закрили', dataIndex: 'closes', align: 'right', sorter: (a, b) => a.closes - b.closes, render: num },
    { title: 'Сер. час перемоги', dataIndex: 'avgWinMs', align: 'right', sorter: (a, b) => a.avgWinMs - b.avgWinMs, render: (ms: number) => <span className="num">{dur(ms)}</span> },
    { title: 'Рекорд', dataIndex: 'bestWinMs', align: 'right', sorter: (a, b) => (a.bestWinMs || 1e12) - (b.bestWinMs || 1e12), render: (ms: number) => (ms ? <Tag color="gold" bordered={false}>{dur(ms)}</Tag> : dash) },
    {
      title: 'Де кидають', dataIndex: 'avgLeftProgress', width: 150, sorter: (a, b) => a.avgLeftProgress - b.avgLeftProgress,
      render: (p: number, r) => (r.quits + r.closes ? <Progress percent={p} size="small" strokeColor="#ff9c6e" format={(v) => `${v}%`} /> : dash),
    },
    {
      title: <Term t="Застрягли" tip="Гравці, чия остання спроба була на цьому рівні, і вони його так і не пройшли" />,
      dataIndex: 'stuck', align: 'right', sorter: (a, b) => a.stuck - b.stuck,
      render: (n: number) => (n ? <Tag color="volcano" bordered={false}>🧱 {n}</Tag> : dash),
    },
    {
      title: 'Смертей на спробу', dataIndex: 'avgDeaths', align: 'right', sorter: (a, b) => (a.avgDeaths ?? -1) - (b.avgDeaths ?? -1),
      render: (d: number | null) => (d === null ? dash : <span className="num">{d.toFixed(1)}</span>),
    },
  ];

  const playerCols: TableColumnsType<PlayerRow> = [
    { title: 'Гравець', key: 'name', fixed: 'left', sorter: (a, b) => a.name.localeCompare(b.name, 'uk'), render: (_, r) => <PlayerName name={r.name} username={r.username} /> },
    { title: 'Запусків', dataIndex: 'sessions', align: 'right', sorter: (a, b) => a.sessions - b.sessions, render: num },
    { title: 'Час у грі', dataIndex: 'totalMs', align: 'right', sorter: (a, b) => a.totalMs - b.totalMs, render: (ms: number) => <span className="num">{dur(ms)}</span> },
    { title: 'Спроб', dataIndex: 'attempts', align: 'right', sorter: (a, b) => a.attempts - b.attempts, render: num },
    {
      title: 'Пройдено до рівня', dataIndex: 'maxWon', align: 'center', sorter: (a, b) => a.maxWon - b.maxWon,
      render: (l: number) => (l ? <Tag color={l >= stats.maxLevel ? 'gold' : 'blue'} bordered={false}>{l} · {stats.levelNames[l] ?? ''}</Tag> : dash),
    },
    { title: 'Платформа', dataIndex: 'plat', render: (p?: string) => (p ? platName(p) : dash) },
    { title: 'Мова', dataIndex: 'lang', render: (l?: string) => (l ? LANG[l] ?? l : dash) },
    {
      title: 'Останній раз', dataIndex: 'lastSeen', defaultSortOrder: 'descend',
      sorter: (a, b) => (a.lastSeen ?? '').localeCompare(b.lastSeen ?? ''), render: (t: string | null) => when(t, now),
    },
  ];

  const maxDay = useMemo(() => ({
    players: Math.max(0, ...stats.days.map((d) => d.players)),
    playMs: Math.max(0, ...stats.days.map((d) => d.playMs)),
  }), [stats.days]);

  const dayCols: TableColumnsType<DayRow> = [
    { title: 'День', dataIndex: 'day', fixed: 'left', width: 96, render: (d: string) => <span className="num">{dayLabel(d)}</span> },
    { title: 'Гравців', dataIndex: 'players', width: 150, render: (n: number) => <Bar value={n} max={maxDay.players} label={String(n)} /> },
    { title: 'Нових', dataIndex: 'newPlayers', align: 'right', render: (n: number) => (n ? <Tag color="green" bordered={false}>+{n}</Tag> : dash) },
    { title: 'Запусків', dataIndex: 'sessions', align: 'right', render: num },
    { title: 'Час у грі', dataIndex: 'playMs', width: 170, render: (ms: number) => <Bar value={ms} max={maxDay.playMs} label={dur(ms)} color="#7fb7ff" /> },
  ];

  const heroCols: TableColumnsType<HeroRow> = [
    { title: 'Герой', dataIndex: 'hero', render: (h: string) => <HeroTag id={h} /> },
    { title: 'Спроб', dataIndex: 'attempts', align: 'right', sorter: (a, b) => a.attempts - b.attempts, render: num },
    { title: 'Перемог', dataIndex: 'wins', align: 'right', sorter: (a, b) => a.wins - b.wins, render: num },
    {
      title: '% перемог', key: 'rate', width: 150, sorter: (a, b) => pct(a.wins, a.attempts) - pct(b.wins, b.attempts),
      render: (_, r) => <Progress percent={pct(r.wins, r.attempts)} size="small" strokeColor={rateColor(pct(r.wins, r.attempts))} />,
    },
  ];

  const attemptCols: TableColumnsType<Attempt> = [
    { title: 'Час', dataIndex: 'start', render: (t: string) => <span className="num">{clock(t)}</span> },
    { title: 'Рівень', dataIndex: 'level', render: (l: number) => <span><b>{l}</b> <Text type="secondary">{stats.levelNames[l] ?? ''}</Text></span> },
    { title: 'Герой', dataIndex: 'hero', render: (h: string) => <HeroTag id={h} /> },
    { title: 'Результат', dataIndex: 'result', render: (r: Result) => <Tag color={RESULT[r]?.color} bordered={false}>{RESULT[r]?.label ?? r}</Tag> },
    { title: 'Тривалість', dataIndex: 'ms', align: 'right', render: (ms: number) => <span className="num">{dur(ms)}</span> },
    {
      title: 'Пройдено', dataIndex: 'progress', width: 130,
      render: (p: number, a) => <Progress percent={a.result === 'win' ? 100 : p} size="small" strokeColor={a.result === 'win' ? '#52c41a' : '#ff9c6e'} />,
    },
    { title: 'Смертей', dataIndex: 'deaths', align: 'right', render: (d: number) => (d ? <span className="num">💀 {d}</span> : dash) },
  ];

  const sessionCols: TableColumnsType<Session> = [
    { title: 'Коли', dataIndex: 'start', render: (t: string) => <span className="num">{when(t, now)}</span> },
    { title: 'Гравець', key: 'player', render: (_, s) => <PlayerName name={s.name} username={s.username} /> },
    { title: 'Тривалість', dataIndex: 'ms', align: 'right', render: (ms: number) => <span className="num">{dur(ms)}</span> },
    { title: 'Спроби рівнів', key: 'tries', render: (_, s) => <TryChips s={s} names={stats.levelNames} /> },
  ];

  // on phones: when + player in one cell, so the attempts are visible without scrolling
  const sessionColsNarrow: TableColumnsType<Session> = [
    {
      title: 'Запуск', key: 'who', width: '52%',
      render: (_, s) => (
        <div className="stack">
          <PlayerName name={s.name} />
          <Text type="secondary" className="num" style={{ fontSize: 12 }}>{when(s.start, now)} · {dur(s.ms)}</Text>
        </div>
      ),
    },
    { title: 'Спроби', key: 'tries', render: (_, s) => <TryChips s={s} names={stats.levelNames} /> },
  ];


  const countCols = (title: string, rows: CountRow[], name: (k: string) => string): TableColumnsType<CountRow> => {
    const total = rows.reduce((a, r) => a + r.players, 0);
    return [
      { title, dataIndex: 'key', render: (k: string) => name(k) },
      { title: 'Гравців', dataIndex: 'players', width: 170, render: (n: number) => <Bar value={n} max={total} label={`${n} · ${pct(n, total)}%`} color="#7fb7ff" /> },
    ];
  };

  const matchCols: TableColumnsType<MatchRow> = [
    { title: 'Арена', dataIndex: 'mode', render: (m: string) => MODE[m] ?? m },
    { title: 'Матчів', dataIndex: 'matches', align: 'right', render: num },
    { title: 'Гравців', dataIndex: 'players', align: 'right', render: num },
    { title: 'Перемог', dataIndex: 'wins', align: 'right', render: num },
    { title: 'Поразок', dataIndex: 'losses', align: 'right', render: num },
    { title: 'Вийшли', dataIndex: 'quits', align: 'right', render: num },
  ];

  const tables = { size: 'small' as const, scroll: { x: 'max-content' as const } };
  const empty = (t: string) => ({ emptyText: <Empty description={t} /> });
  const shop = stats.shop;
  const q = search.trim().toLowerCase();
  const players = q ? stats.playerRows.filter((p) => `${p.name} ${p.username ?? ''} ${p.id}`.toLowerCase().includes(q)) : stats.playerRows;
  const periodText = filter.period ? `за ${filter.period} днів` : 'за весь час';

  const overview = (
    <>
      <Row gutter={[12, 12]} className="kpis">
        {[
          { t: 'DAU', v: stats.dau, tip: 'Daily Active Users: скільки різних гравців грали сьогодні (час Риму)' },
          { t: 'WAU', v: stats.wau, tip: 'Weekly Active Users: скільки різних гравців грали за останні 7 днів' },
          { t: 'MAU', v: stats.mau, tip: 'Monthly Active Users: скільки різних гравців грали за останні 30 днів' },
          { t: 'DAU/MAU', v: pct(stats.dau, stats.mau), suffix: '%', tip: 'Липкість гри: яка частка гравців місяця грала сьогодні. У мобільних іграх 20% і більше вважають добрим результатом' },
          { t: 'Нових', v: stats.newPlayers, tip: `Гравців, які вперше відкрили гру ${periodText}` },
          { t: 'Середній запуск', v: dur(stats.avgSessionMs), tip: `Скільки в середньому триває один запуск гри ${periodText}, лише активний час` },
        ].map((k) => (
          <Col key={k.t} xs={12} sm={8} xl={4}><Kpi {...k} /></Col>
        ))}
      </Row>
      <Row gutter={[12, 12]} className="kpis">
        {stats.retention.map((r) => (
          <Col key={r.day} xs={8} xl={4}>
            <Kpi t={`Утримання D${r.day}`} v={r.cohort ? pct(r.returned, r.cohort) : '–'} suffix={r.cohort ? '%' : undefined}
              tip={<>Retention D{r.day}: яка частка гравців повернулась у гру рівно через {r.day} {r.day === 1 ? 'день' : 'днів'} після першого запуску.<br />Повернулись {r.returned} з {r.cohort} гравців, які прийшли щонайменше {r.day} {r.day === 1 ? 'день' : 'днів'} тому.</>} />
          </Col>
        ))}
        <Col xs={12} xl={6}><Kpi t="Гравців" v={stats.players} tip={`Різних гравців, які заходили ${periodText}`} /></Col>
        <Col xs={12} xl={6}><Kpi t="Загалом у грі" v={dur(stats.totalMs)} tip={`Сумарний активний час усіх гравців ${periodText}`} /></Col>
      </Row>
      <Row gutter={[16, 0]}>
        <Col xs={24} lg={12}>
          <Section title="Гравці по днях" extra={<Text type="secondary">темна частина = нові</Text>}>
            {stats.days.length ? <DayChart days={stats.days} value={(d) => d.players} part={(d) => d.newPlayers} color="#ffd23f" label={(d) => `гравців: ${d.players}, нових: ${d.newPlayers}`} /> : <Empty description="Даних ще немає" />}
          </Section>
        </Col>
        <Col xs={24} lg={12}>
          <Section title="Час у грі по днях">
            {stats.days.length ? <DayChart days={stats.days} value={(d) => d.playMs} color="#7fb7ff" label={(d) => `час: ${dur(d.playMs)}, запусків: ${d.sessions}`} /> : <Empty description="Даних ще немає" />}
          </Section>
        </Col>
      </Row>
      <Section title="По днях" extra={<Text type="secondary">останні 30 днів у періоді</Text>}>
        <Table<DayRow> {...tables} rowKey="day" columns={dayCols} dataSource={stats.days}
          pagination={stats.days.length > 10 ? { pageSize: 10, size: 'small', showSizeChanger: false } : false} locale={empty('Даних ще немає')} />
      </Section>
    </>
  );

  const levels = (
    <>
      <Section title="Воронка рівнів" extra={<Term t="як читати" tip="Довжина смуги = скільки гравців почали рівень, зелена частина = скільки пройшли. 🧱 = скільки гравців застрягли на цьому рівні: це їхній останній рівень, і вони його не пройшли" />}>
        {stats.levels.some((l) => l.players) ? <Funnel levels={stats.levels} names={stats.levelNames} /> : <Empty description="Даних ще немає" />}
      </Section>
      <Section title="Рівні"
        hint={<>«Вийшли» = через меню паузи, «Закрили» = закрили Telegram посеред рівня. «Де кидають» = до скількох відсотків рівня в середньому дійшли ті, хто не пройшов.</>}>
        <Table<LevelRow> {...tables} rowKey="level" columns={levelCols} dataSource={stats.levels.filter((l) => l.attempts)} pagination={false} locale={empty('Даних ще немає')} />
      </Section>
    </>
  );

  const playersView = (
    <>
      <Section title="Гравці" extra={<Input.Search allowClear placeholder="Ім'я, @нік або id" onChange={(e) => setSearch(e.target.value)} style={{ width: 220 }} />}>
        <Table<PlayerRow> {...tables} rowKey="id" columns={playerCols} dataSource={players}
          pagination={players.length > 15 ? { pageSize: 15, size: 'small', showSizeChanger: false } : false} locale={empty(q ? 'Нікого не знайдено' : 'Ще ніхто не грав')} />
      </Section>
      <Section title="Останні запуски" extra={<Text type="secondary">натисни «+», щоб побачити спроби</Text>}>
        <Table<Session> size="small" scroll={narrow ? undefined : tables.scroll} tableLayout={narrow ? 'fixed' : undefined} rowKey={(s) => `${s.user}/${s.sid}`} columns={narrow ? sessionColsNarrow : sessionCols} dataSource={stats.recent}
          pagination={stats.recent.length > 10 ? { pageSize: 10, size: 'small', showSizeChanger: false } : false}
          expandable={{
            rowExpandable: (s) => s.tries.length > 0,
            expandedRowRender: (s) => (
              <Table<Attempt> size="small" scroll={{ x: 'max-content' }} rowKey="aid" columns={attemptCols} dataSource={s.tries} pagination={false} className="inner" />
            ),
          }}
          locale={empty('Запусків ще немає')} />
      </Section>
    </>
  );

  const shopView = shop ? (
    <>
      <Row gutter={[12, 12]} className="kpis">
        {[
          { t: 'Покупок', v: shop.count, tip: 'Покупки скінів за Telegram Stars за весь час, без повернень' },
          { t: 'Stars', v: shop.stars, tip: 'Скільки Telegram Stars заплатили гравці за весь час' },
          { t: 'Покупців', v: shop.buyers, tip: 'Різних гравців, які купили хоча б одну річ' },
          { t: 'Конверсія', v: pct(shop.buyers, stats.playersAll), suffix: '%', tip: 'Яка частка всіх гравців хоч раз щось купила (покупці / гравці, за весь час)' },
          { t: 'ARPU', v: stats.playersAll ? (shop.stars / stats.playersAll).toFixed(1) : '–', suffix: stats.playersAll ? '⭐' : undefined, tip: 'Average Revenue Per User: скільки Stars у середньому дає один гравець (Stars / гравці, за весь час)' },
          { t: 'ARPPU', v: shop.buyers ? (shop.stars / shop.buyers).toFixed(1) : '–', suffix: shop.buyers ? '⭐' : undefined, tip: 'Average Revenue Per Paying User: скільки Stars у середньому платить один покупець' },
        ].map((k) => (
          <Col key={k.t} xs={12} sm={8} xl={4}><Kpi {...k} /></Col>
        ))}
      </Row>
      <Row gutter={[12, 12]} className="kpis">
        <Col xs={12} xl={6}><Kpi t="Повернень" v={shop.refunded} tip="Покупки, за які Telegram повернув Stars" /></Col>
        <Col xs={12} xl={6}><Kpi t="Скінів за діаманти" v={shop.gem_unlocks} tip="Скіни, які гравці відкрили за діаманти з гри. Це не продажі" /></Col>
        <Col xs={12} xl={6}><Kpi t="Гравців з них" v={shop.gem_players} tip="Різних гравців, які відкрили скін за діаманти" /></Col>
        <Col xs={12} xl={6}><Kpi t="Витрачено діамантів" v={shop.gems_spent} /></Col>
      </Row>
    </>
  ) : <Empty description="Магазин вимкнено" />;

  const modes = (
    <>
      <Row gutter={[12, 12]} className="kpis">
        <Col xs={8}><Kpi t="Кооп: спроб" v={stats.coop.attempts} tip={`Спроби рівнів удвох ${periodText}. Кооп рахується лише з запусків після оновлення статистики 08.12.2026`} /></Col>
        <Col xs={8}><Kpi t="Кооп: перемог" v={stats.coop.wins} /></Col>
        <Col xs={8}><Kpi t="Кооп: гравців" v={stats.coop.players} /></Col>
      </Row>
      <Section title="Арена">
        <Table<MatchRow> {...tables} rowKey="mode" columns={matchCols} dataSource={stats.matches} pagination={false} locale={empty('Матчів ще немає')} />
      </Section>
      <Row gutter={[16, 0]}>
        <Col xs={24} lg={8}>
          <Section title="Платформи" extra={<Term t="звідки" tip="Платформа Telegram в останньому запуску гравця. Дані є лише для запусків після оновлення статистики" />}>
            <Table<CountRow> {...tables} rowKey="key" columns={countCols('Платформа', stats.platforms, platName)} dataSource={stats.platforms} pagination={false} locale={empty('Даних ще немає')} />
          </Section>
        </Col>
        <Col xs={24} lg={8}>
          <Section title="Мови" extra={<Term t="звідки" tip="Мова гри в останньому запуску гравця. Дані є лише для запусків після оновлення статистики" />}>
            <Table<CountRow> {...tables} rowKey="key" columns={countCols('Мова', stats.langs, (k) => LANG[k] ?? k)} dataSource={stats.langs} pagination={false} locale={empty('Даних ще немає')} />
          </Section>
        </Col>
        <Col xs={24} lg={8}>
          <Section title="Керування" extra={<Term t="що це" tip="Що гравці обрали в меню паузи: кнопки чи джойстик. Лише ті, хто змінював" />}>
            <Table<CountRow> {...tables} rowKey="key" columns={countCols('Керування', stats.controls, (k) => CTL[k] ?? k)} dataSource={stats.controls} pagination={false} locale={empty('Ніхто не змінював')} />
          </Section>
        </Col>
      </Row>
      <Section title="Герої">
        <Table<HeroRow> {...tables} rowKey="hero" columns={heroCols} dataSource={stats.heroes} pagination={false} locale={empty('Даних ще немає')} />
      </Section>
    </>
  );

  const views: Record<SectionKey, ReactNode> = { overview, levels, players: playersView, shop: shopView, modes };

  return (
    <div className="page">
      <Flex justify="space-between" align="flex-start" gap={12} wrap="wrap" className="topbar">
        <div>
          <Title level={3} style={{ margin: 0 }}>🧊 Статистика гри</Title>
          <Text type="secondary">Кубічні історії · оновлено {when(stats.now, now)} (час Риму)</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} loading={refreshing} onClick={onRefresh}>Оновити</Button>
          <Button icon={<LogoutOutlined />} onClick={onLogout}>Вийти</Button>
        </Space>
      </Flex>
      <Flex gap={12} wrap="wrap" align="center" className="filters">
        <Segmented<Period> options={PERIODS} value={filter.period} onChange={(period) => onFilter({ ...filter, period })} />
        <Select style={{ minWidth: 200 }} value={filter.plat} onChange={(plat) => onFilter({ ...filter, plat })}
          options={[{ value: '', label: 'Усі платформи' }, ...(stats.platOptions ?? []).map((p) => ({ value: p, label: platName(p) }))]} />
        <Text type="secondary">Період не змінює DAU, WAU, MAU і утримання, а платформа змінює</Text>
      </Flex>
      <Menu mode="horizontal" selectedKeys={[section]} onClick={(e) => setSection(e.key as SectionKey)} items={SECTIONS} className="sections" />
      {views[section]}
    </div>
  );
}
