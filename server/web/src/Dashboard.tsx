import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { Button, Card, Col, Empty, Flex, Grid, Progress, Row, Space, Statistic, Table, Tag, Tooltip, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { LogoutOutlined, ReloadOutlined } from '@ant-design/icons';
import type { Attempt, DayRow, HeroRow, LevelRow, PlayerRow, Result, Session, Stats } from './api';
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

export default function Dashboard({ stats, refreshing, onRefresh, onLogout }: {
  stats: Stats; refreshing: boolean; onRefresh: () => void; onLogout: () => void;
}) {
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

  const tables = { size: 'small' as const, scroll: { x: 'max-content' as const } };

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

      <Row gutter={[12, 12]} className="kpis">
        {[
          { t: 'Гравців усього', v: stats.players },
          { t: 'Сьогодні', v: stats.playersToday },
          { t: 'За 7 днів', v: stats.players7d },
          { t: 'Запусків', v: stats.sessions },
          { t: 'Середній запуск', v: dur(stats.avgSessionMs) },
          { t: 'Загалом у грі', v: dur(stats.totalMs) },
        ].map((k) => (
          <Col key={k.t} xs={12} sm={8} xl={4}>
            <Card className="kpi" size="small"><Statistic title={k.t} value={k.v} /></Card>
          </Col>
        ))}
      </Row>

      <Section
        title="Рівні"
        hint={<>«Вийшли» = через меню паузи, «Закрили» = закрили Telegram посеред рівня. «Де кидають» = до скількох відсотків рівня в середньому дійшли ті, хто не пройшов.</>}
      >
        <Table<LevelRow> {...tables} rowKey="level" columns={levelCols} dataSource={stats.levels} pagination={false} />
      </Section>

      <Section title="Гравці" extra={<Text type="secondary">{stats.playerRows.length}</Text>}>
        <Table<PlayerRow> {...tables} rowKey="id" columns={playerCols} dataSource={stats.playerRows}
          pagination={stats.playerRows.length > 15 ? { pageSize: 15, size: 'small', showSizeChanger: false } : false}
          locale={{ emptyText: <Empty description="Ще ніхто не грав" /> }} />
      </Section>

      <Row gutter={[16, 0]}>
        <Col xs={24} lg={15}>
          <Section title="По днях" extra={<Text type="secondary">останні 30 днів</Text>}>
            <Table<DayRow> {...tables} rowKey="day" columns={dayCols} dataSource={stats.days}
              pagination={stats.days.length > 10 ? { pageSize: 10, size: 'small', showSizeChanger: false } : false}
              locale={{ emptyText: <Empty description="Даних ще немає" /> }} />
          </Section>
        </Col>
        <Col xs={24} lg={9}>
          <Section title="Герої">
            <Table<HeroRow> {...tables} rowKey="hero" columns={heroCols} dataSource={stats.heroes} pagination={false}
              locale={{ emptyText: <Empty description="Даних ще немає" /> }} />
          </Section>
        </Col>
      </Row>

      <Section title="Останні запуски" extra={<Text type="secondary">натисни «+», щоб побачити спроби</Text>}>
        <Table<Session> size="small" scroll={narrow ? undefined : tables.scroll} tableLayout={narrow ? 'fixed' : undefined} rowKey={(s) => `${s.user}/${s.sid}`} columns={narrow ? sessionColsNarrow : sessionCols} dataSource={stats.recent}
          pagination={stats.recent.length > 10 ? { pageSize: 10, size: 'small', showSizeChanger: false } : false}
          expandable={{
            rowExpandable: (s) => s.tries.length > 0,
            expandedRowRender: (s) => (
              <Table<Attempt> size="small" scroll={{ x: 'max-content' }} rowKey="aid" columns={attemptCols} dataSource={s.tries} pagination={false} className="inner" />
            ),
          }}
          locale={{ emptyText: <Empty description="Запусків ще немає" /> }} />
      </Section>
    </div>
  );
}
