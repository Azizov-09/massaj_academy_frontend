import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockDb } from '@/mocks/db';
import { server } from '@/mocks/server';
import { clearAccessToken, clearCsrfToken } from '@/shared/api/token-store';

beforeAll(() => {
  configure({ asyncUtilTimeout: 15000 });
  if (typeof URL.createObjectURL !== 'function') {
    URL.createObjectURL = () => 'blob:mock-object-url';
  }
  if (typeof URL.revokeObjectURL !== 'function') {
    URL.revokeObjectURL = () => undefined;
  }
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockDb();
  clearAccessToken();
  clearCsrfToken();
});

afterAll(() => {
  server.close();
});
