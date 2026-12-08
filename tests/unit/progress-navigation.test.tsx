import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, vi } from 'vitest';
import { server } from '@/mocks/server';
import { setAccessToken } from '@/shared/api/token-store';
import { useThrottledLessonProgress } from '@/features/video-playback/model/use-lesson-playback';

vi.mock('@/features/authentication/model/use-auth', () => ({
  useAuth: () => ({ user: { id: 'unit-learner' } }),
}));
function Wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}
describe('Progress navigation regression', () => {
  it('never flushes a previous lesson position to a newly opened lesson', async () => {
    const requests: string[] = [];
    server.use(
      http.put('*/api/v1/learning/lessons/:id/progress', async ({ params }) => {
        requests.push(String(params.id));
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({ data: {}, meta: {} });
      }),
    );
    setAccessToken('unit');
    const hook = renderHook(({ id }) => useThrottledLessonProgress(id), {
      initialProps: { id: 'first' },
      wrapper: Wrapper,
    });
    act(() => hook.result.current.reportProgress(5, 30, true));
    hook.rerender({ id: 'second' });
    hook.unmount();
    await waitFor(() => expect(requests.length).toBeGreaterThanOrEqual(2));
    expect(requests.every((id) => id === 'first')).toBe(true);
  });
  it('exposes a failed progress save so playback can show a recoverable sync message', async () => {
    server.use(
      http.put(
        '*/api/v1/learning/lessons/:id/progress',
        () => new HttpResponse(null, { status: 503 }),
      ),
    );
    const hook = renderHook(() => useThrottledLessonProgress('first'), { wrapper: Wrapper });
    act(() => hook.result.current.reportProgress(0, 30, true));
    await waitFor(() => expect(hook.result.current.syncError).toBe(true));
  });
});
