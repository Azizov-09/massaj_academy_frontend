import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    maxWorkers: 1,
    testTimeout: 30000,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    css: true,
    env: {
      VITE_API_BASE_URL: '/api/v1',
      VITE_USE_MOCK: 'true',
      VITE_APP_NAME: 'MASSAJ ACADEMY',
    },
  },
});
