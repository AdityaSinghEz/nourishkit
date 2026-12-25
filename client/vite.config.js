import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In development the browser talks to Vite, which forwards /api calls to the Express server.
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    css: false,
    // Worker threads start faster than forked processes, which matters on slow disks
    // (antivirus scanning node_modules can push worker start past vitest's 60s limit).
    pool: 'threads',
    maxWorkers: 2,
  },
});
