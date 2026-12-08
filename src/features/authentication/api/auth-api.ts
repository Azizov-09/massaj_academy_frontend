import type { AuthUser } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';
import {
  clearAccessToken,
  clearCsrfToken,
  getCsrfToken,
  setAccessToken,
  setCsrfToken,
} from '@/shared/api/token-store';
import type { NormalizedLoginPayload } from '../model/login-schema';

export interface AuthTokensResponse {
  accessToken: string;
  expiresIn: number;
  csrfToken: string;
}

export async function fetchCurrentUserApi(signal?: AbortSignal): Promise<AuthUser> {
  return httpClient.get<AuthUser>('/auth/me', { signal, skipAuthRefresh: true });
}

export async function loginApi(
  payload: NormalizedLoginPayload,
): Promise<{ tokens: AuthTokensResponse; user: AuthUser }> {
  return withSessionLock(async () => {
    const tokens = await httpClient.post<AuthTokensResponse>('/auth/login', payload, {
      skipAuth: true,
      skipAuthRefresh: true,
    });

    setAccessToken(tokens.accessToken);
    setCsrfToken(tokens.csrfToken);

    try {
      const user = await fetchCurrentUserApi();
      return { tokens, user };
    } catch (error) {
      clearAccessToken();
      clearCsrfToken();
      throw error;
    }
  });
}

async function withSessionLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('academy-refresh', operation);
  }
  return operation();
}

let refreshFlight: Promise<AuthTokensResponse> | null = null;

export function refreshSessionApi(): Promise<AuthTokensResponse> {
  // Do not cancel an in-flight rotation: the server may have committed it already.
  // StrictMode bootstrap and parallel 401s must share the same rotation.
  refreshFlight ??= withSessionLock(rotateSession).finally(() => {
    refreshFlight = null;
  });
  return refreshFlight;
}

async function rotateSession(): Promise<AuthTokensResponse> {
  if (!getCsrfToken()) {
    throw new Error('CSRF token mavjud emas');
  }

  const tokens = await httpClient.post<AuthTokensResponse>('/auth/refresh', undefined, {
    skipAuth: true,
    skipAuthRefresh: true,
    includeCsrf: true,
  });

  setAccessToken(tokens.accessToken);
  setCsrfToken(tokens.csrfToken);
  return tokens;
}

export async function logoutApi(): Promise<{ loggedOut: boolean }> {
  return withSessionLock(() =>
    httpClient.post<{ loggedOut: boolean }>('/auth/logout', undefined, {
      skipAuthRefresh: true,
      includeCsrf: true,
    }),
  );
}
