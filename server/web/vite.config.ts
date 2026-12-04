import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served by the Go binary under /stats (see ../web.go). `npm run dev` proxies the API to a local server.
export default defineConfig({
  base: '/stats/',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1500 },
  server: { proxy: { '/api': 'http://localhost:8080' } },
});
