import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { ApiError, getErrorMessage, normalizeApiError } from '@/shared/api/errors';
import { configureHttpClientAuth, httpClient } from '@/shared/api/http-client';
import { getAccessToken, setAccessToken } from '@/shared/api/token-store';

describe('API error mapping & single-flight refresh', () => {
  it('normalizes HTTP error payloads into user-friendly Uzbek ApiError instances', () => {
    const err403 = normalizeApiError(403, null);
    expect(err403).toBeInstanceOf(ApiError);
    expect(err403.status).toBe(403);
    expect(err403.message).toContain('ruxsat');

    const errCustom = normalizeApiError(409, {
      code: 'PHONE_EXISTS',
      message: 'Telefon band',
    });
    expect(errCustom.code).toBe('PHONE_EXISTS');
    expect(getErrorMessage(errCustom)).toBe('Telefon band');
  });

  it('deduplicates concurrent 401 refresh calls using single-flight strategy', async () => {
    let refreshCalls = 0;

    server.use(
      http.get('*/api/v1/test-protected', ({ request }) => {
        const auth = request.headers.get('Authorization');
        if (auth === 'Bearer fresh-token') {
          return HttpResponse.json({ ok: true });
        }
        return HttpResponse.json({ message: 'Expired' }, { status: 401 });
      }),
    );

    setAccessToken('expired-token');
    const onUnauthorized = vi.fn();

    configureHttpClientAuth({
      onRefreshToken: async () => {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 30));
        return 'fresh-token';
      },
      onUnauthorized,
    });

    const results = await Promise.all([
      httpClient.get<{ ok: boolean }>('/test-protected'),
      httpClient.get<{ ok: boolean }>('/test-protected'),
      httpClient.get<{ ok: boolean }>('/test-protected'),
    ]);

    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe('fresh-token');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('triggers onUnauthorized and clears memory token when refresh fails', async () => {
    server.use(
      http.get('*/api/v1/test-protected', () =>
        HttpResponse.json({ message: 'Unauthorized' }, { status: 401 }),
      ),
    );

    setAccessToken('expired-token');
    const onUnauthorized = vi.fn();

    configureHttpClientAuth({
      onRefreshToken: async () => null,
      onUnauthorized,
    });

    await expect(httpClient.get('/test-protected')).rejects.toMatchObject({ status: 401 });
    expect(getAccessToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
