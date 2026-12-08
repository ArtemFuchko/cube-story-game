import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Flex, Spin } from 'antd';
import { fetchStats, Filter, logout, Stats, Unauthorized } from './api';
import Login from './Login';
import Dashboard from './Dashboard';

type State = { kind: 'loading' } | { kind: 'login' } | { kind: 'error'; msg: string } | { kind: 'ready'; stats: Stats };

export default function App() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>({ period: 30, plat: '' });

  const load = useCallback(async (initial = false) => {
    if (!initial) setRefreshing(true);
    try {
      setState({ kind: 'ready', stats: await fetchStats(filter) });
    } catch (e) {
      if (e instanceof Unauthorized) setState({ kind: 'login' });
      else setState({ kind: 'error', msg: e instanceof Error ? e.message : String(e) });
    } finally {
      setRefreshing(false);
    }
  }, [filter]);

  // the first load shows the full-page spinner, a filter change only the refresh button spinner
  const first = useRef(true);
  useEffect(() => { void load(first.current); first.current = false; }, [load]);

  const onLogout = async () => {
    await logout();
    setState({ kind: 'login' });
  };

  switch (state.kind) {
    case 'loading':
      return <Flex align="center" justify="center" style={{ minHeight: '100vh' }}><Spin size="large" /></Flex>;
    case 'login':
      return <Login onDone={() => load(true)} />;
    case 'error':
      return (
        <Flex align="center" justify="center" style={{ minHeight: '100vh', padding: 16 }}>
          <Alert type="error" showIcon message="Не вдалося завантажити статистику" description={state.msg}
            action={<Button onClick={() => load()} loading={refreshing}>Ще раз</Button>} />
        </Flex>
      );
    case 'ready':
      return <Dashboard stats={state.stats} filter={filter} onFilter={setFilter} refreshing={refreshing} onRefresh={() => load()} onLogout={onLogout} />;
  }
}
