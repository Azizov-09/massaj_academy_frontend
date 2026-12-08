import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { httpClient, configureHttpClientAuth } from '@/shared/api/http-client';
import { getCsrfToken, setCsrfToken, setAccessToken } from '@/shared/api/token-store';
import { collectPages } from '@/shared/api/pagination';
import { listUsersApi } from '@/features/user-management/api/user-api';
import { waitForMediaReady } from '@/shared/api/media-upload';

describe('Confirmed full-stack audit regressions', () => {
  it('waits for the actual cover processing result before attaching it', async () => {
    let checks = 0;
    server.use(
      http.get('*/api/v1/admin/media/audit-cover/status', () =>
        HttpResponse.json({
          data: { processingStatus: ++checks === 1 ? 'PROCESSING' : 'READY' },
          meta: {},
        }),
      ),
    );
    await waitForMediaReady('audit-cover');
    expect(checks).toBe(2);
  });
  it('protected binary requests refresh an expired access token', async () => {
    const onRefreshToken = vi.fn(async () => 'renewed');
    configureHttpClientAuth({ onRefreshToken, onUnauthorized: vi.fn() });
    setAccessToken('expired');
    server.use(
      http.get('*/api/v1/audit-image', ({ request }) =>
        request.headers.get('authorization') === 'Bearer renewed'
          ? new HttpResponse('image-bytes', { headers: { 'content-type': 'image/jpeg' } })
          : new HttpResponse(null, { status: 401 }),
      ),
    );
    expect((await httpClient.fetchBlob('/audit-image')).size).toBe(11);
    expect(onRefreshToken).toHaveBeenCalledTimes(1);
  });
  it('does not resurrect a CSRF token removed by another tab', () => {
    setCsrfToken('old');
    localStorage.removeItem('ma_csrf_token');
    expect(getCsrfToken()).toBeNull();
  });
  it('collections include the last page after the first 100 rows', async () => {
    const pages: string[] = [];
    server.use(
      http.get('*/api/v1/audit-collection', ({ request }) => {
        const page = new URL(request.url).searchParams.get('page')!;
        pages.push(page);
        return HttpResponse.json({
          data: page === '1' ? Array.from({ length: 100 }, (_, i) => i) : [100],
          meta: { page: Number(page), limit: 100, total: 101 },
        });
      }),
    );
    expect(await collectPages<number>('/audit-collection')).toHaveLength(101);
    expect(pages).toEqual(['1', '2']);
  });
  it('user filters are sent with server pagination instead of filtering a truncated page', async () => {
    server.use(
      http.get('*/api/v1/admin/users', ({ request }) => {
        const q = new URL(request.url).searchParams;
        expect(q.get('status')).toBe('BLOCKED');
        expect(q.get('accessMode')).toBe('SELECTED');
        expect(q.get('page')).toBe('2');
        return HttpResponse.json({ data: [], meta: { total: 9, page: 2, limit: 8 } });
      }),
    );
    expect(
      (await listUsersApi({ status: 'BLOCKED', accessMode: 'SELECTED', page: 2, limit: 8 })).meta
        .total,
    ).toBe(9);
  });
});
