import '@/app/styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/app';

async function enableMockingIfConfigured() {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true') {
    const { startMockWorker } = await import('@/mocks/browser');
    await startMockWorker();
  }
}

async function bootstrap() {
  await enableMockingIfConfigured();

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root topilmadi');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
