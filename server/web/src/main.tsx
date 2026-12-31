import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, App as AntApp, theme } from 'antd';
import ukUA from 'antd/locale/uk_UA';
import App from './App';
import Games from './Games';
import './styles.css';

const accent = '#ffd23f';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={ukUA}
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: accent,
          colorInfo: '#7fb7ff',
          colorBgBase: '#141118',
          colorBgContainer: '#1f1a27',
          colorBorderSecondary: '#2d2638',
          borderRadius: 10,
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        },
        components: {
          Button: { primaryColor: '#231e2c', fontWeight: 600 },
          Table: { headerBg: '#191520', rowHoverBg: '#28212f', cellPaddingInlineSM: 10 },
          Card: { headerFontSize: 16 },
          Statistic: { contentFontSize: 26 },
        },
      }}
    >
      <AntApp>
        <Games />
        <App />
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
);
