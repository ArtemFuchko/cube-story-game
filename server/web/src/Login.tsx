import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { login } from './api';

export default function Login({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (v: { user: string; pass: string }) => {
    setBusy(true);
    setError('');
    try {
      await login(v.user.trim(), v.pass);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="login-bg">
      <Card className="login-card" bordered={false}>
        <div className="login-logo">🧊</div>
        <Typography.Title level={3} style={{ textAlign: 'center', margin: '4px 0 0' }}>Кубічні історії</Typography.Title>
        <Typography.Paragraph type="secondary" style={{ textAlign: 'center', marginBottom: 24 }}>Статистика гри</Typography.Paragraph>
        {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
        <Form layout="vertical" onFinish={submit} requiredMark={false} size="large" autoComplete="on">
          <Form.Item name="user" label="Логін" rules={[{ required: true, message: 'Введи логін' }]}>
            <Input prefix={<UserOutlined />} autoComplete="username" autoCapitalize="off" autoFocus />
          </Form.Item>
          <Form.Item name="pass" label="Пароль" rules={[{ required: true, message: 'Введи пароль' }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={busy} style={{ marginTop: 8 }}>Увійти</Button>
        </Form>
      </Card>
    </div>
  );
}
