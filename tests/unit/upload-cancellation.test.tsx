import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { useVideoUploadController } from '@/features/video-upload/model/use-video-upload';

vi.mock('@/features/authentication/model/use-auth', () => ({
  useAuth: () => ({ user: { id: 'cancellation-admin', role: 'ADMIN' } }),
}));

function Wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

describe('Upload cancellation failure', () => {
  it('shows the failure and retains the server upload ID for a second cancellation', async () => {
    let cancellations = 0;
    server.use(
      http.post('*/api/v1/admin/media/uploads', () =>
        HttpResponse.json({ data: { id: 'cancel-owned', partCount: 1, partSize: 10 }, meta: {} }),
      ),
      http.post(
        '*/api/v1/admin/media/uploads/cancel-owned/parts',
        () => new HttpResponse(null, { status: 503 }),
      ),
      http.delete('*/api/v1/admin/media/uploads/cancel-owned', () => {
        cancellations++;
        return cancellations === 1
          ? new HttpResponse(null, { status: 503 })
          : HttpResponse.json({ data: { cancelled: true }, meta: {} });
      }),
    );
    const hook = renderHook(() => useVideoUploadController(), { wrapper: Wrapper });
    await act(async () => {
      await hook.result.current.startUpload({
        categoryId: 'category',
        title: 'Cancellation test',
        description: null,
        sortOrder: 0,
        file: new File(['video'], 'fixture.mp4', { type: 'video/mp4' }),
      });
    });
    await act(() => hook.result.current.cancelUpload());
    expect(hook.result.current.stage).toBe('FAILED');
    expect(hook.result.current.errorMessage).toBeTruthy();
    await act(() => hook.result.current.cancelUpload());
    expect(cancellations).toBe(2);
    expect(hook.result.current.stage).toBe('CANCELLED');
  });
});
