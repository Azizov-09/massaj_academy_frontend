import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { loginApi, refreshSessionApi } from '@/features/authentication/api/auth-api';
import { updateUserAccessApi } from '@/features/permission-management/api/permission-api';
import {
  requestPlaybackSessionApi,
  saveLessonProgressApi,
} from '@/features/video-playback/api/playback-api';
import { server } from '@/mocks/server';
import { normalizeApiError } from '@/shared/api/errors';
import { getAccessToken, getCsrfToken, setCsrfToken } from '@/shared/api/token-store';

describe('Real OpenAPI contract adapter regressions (MSW, not live backend)', () => {
  it('loads identity separately and keeps access tokens and passwords out of persistent storage', async () => {
    const result = await loginApi({ phone: '+998901000001', password: 'Admin123!' });
    expect(result.user.role).toBe('ADMIN');
    expect(getAccessToken()).toBe(result.tokens.accessToken);
    expect(getCsrfToken()).toBe(result.tokens.csrfToken);
    const storage = JSON.stringify({ ...localStorage, ...sessionStorage });
    expect(storage).not.toContain(result.tokens.accessToken);
    expect(storage).not.toContain('Admin123!');
  });

  it('rotates once across simultaneous bootstrap calls and sends the current CSRF header', async () => {
    let calls = 0;
    setCsrfToken('old-csrf');
    server.use(
      http.post('*/api/v1/auth/refresh', async ({ request }) => {
        expect(request.headers.get('X-CSRF-Token')).toBe('old-csrf');
        calls++;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({
          data: { accessToken: 'rotated-access', csrfToken: 'rotated-csrf', expiresIn: 300 },
          meta: {},
        });
      }),
    );
    const results = await Promise.all([
      refreshSessionApi(),
      refreshSessionApi(),
      refreshSessionApi(),
    ]);
    expect(calls).toBe(1);
    expect(new Set(results.map((r) => r.accessToken)).size).toBe(1);
    expect(getCsrfToken()).toBe('rotated-csrf');
  });

  it('sends complete versioned ALL selection without old category or individual grants', async () => {
    server.use(
      http.put('*/api/v1/admin/users/test-user/access', async ({ request }) => {
        const body = await request.json();
        expect(body).toEqual({
          accessMode: 'ALL',
          version: 7,
          categoryIds: [],
          lessonIds: [],
        });
        return HttpResponse.json({ data: { ...(body as object), version: 8 }, meta: {} });
      }),
    );
    const result = await updateUserAccessApi('test-user', {
      accessMode: 'ALL',
      version: 7,
      categoryIds: ['old-category'],
      lessonIds: ['old-lesson'],
    });
    expect(result.version).toBe(8);
  });

  it('binds progress to the authenticated endpoint and trusts server completion rather than client flags', async () => {
    server.use(
      http.put('*/api/v1/learning/lessons/test-lesson/progress', async ({ request }) => {
        expect(await request.json()).toEqual({ watchedSeconds: 4 });
        return HttpResponse.json({
          data: {
            lessonId: 'test-lesson',
            watchedSeconds: 4,
            completedAt: null,
            updatedAt: new Date().toISOString(),
          },
          meta: {},
        });
      }),
    );
    const result = await saveLessonProgressApi('test-lesson', 4.9);
    expect(result.completedAt).toBeNull();
    expect(result.watchedSeconds).toBe(4);
  });

  it('issues HLS through the documented playback endpoint without a mock playback session route', async () => {
    server.use(
      http.post('*/api/v1/learning/lessons/test-lesson/playback', () =>
        HttpResponse.json({
          data: {
            url: '/api/v1/playback/test-lesson/master.m3u8?token=test',
            expiresIn: 120,
          },
          meta: {},
        }),
      ),
    );
    const result = await requestPlaybackSessionApi('test-lesson');
    expect(result.streamType).toBe('hls');
    expect(result.streamUrl).toContain('/api/v1/playback/test-lesson/master.m3u8');
  });

  it('preserves request correlation while translating nested backend errors into Uzbek', () => {
    const error = normalizeApiError(403, {
      error: { code: 'ACCESS_DENIED', message: 'Access denied', requestId: 'request-test' },
    });
    expect(error.requestId).toBe('request-test');
    expect(error.message).toContain('ruxsat');
    expect(error.message).not.toContain('Access denied');
  });
});
