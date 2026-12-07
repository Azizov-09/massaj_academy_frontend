import { APP_CONFIG } from '@/shared/config/env';
import { ApiError, normalizeApiError, type ApiErrorPayload } from './errors';
import {
  clearAccessToken,
  clearCsrfToken,
  getAccessToken,
  getCsrfToken,
  setAccessToken,
} from './token-store';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface ApiEnvelope<T, M = Record<string, unknown>> {
  data: T;
  meta: M;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  skipAuth?: boolean;
  skipAuthRefresh?: boolean;
  includeCsrf?: boolean;
  rawResponse?: boolean;
}

type RefreshTokenHandler = () => Promise<string | null>;
type UnauthorizedHandler = () => void;

let refreshHandler: RefreshTokenHandler | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;
let activeRefreshPromise: Promise<string | null> | null = null;

export function configureHttpClientAuth(handlers: {
  onRefreshToken: RefreshTokenHandler;
  onUnauthorized: UnauthorizedHandler;
}) {
  refreshHandler = handlers.onRefreshToken;
  unauthorizedHandler = handlers.onUnauthorized;
}

export function buildApiUrl(path: string, query?: RequestOptions['query']): string {
  const base = APP_CONFIG.apiBaseUrl.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullPath = `${base}${normalizedPath}`;

  if (!query) {
    return fullPath;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${fullPath}?${qs}` : fullPath;
}

async function runSingleFlightRefresh(): Promise<string | null> {
  if (!refreshHandler) {
    return null;
  }

  if (!activeRefreshPromise) {
    activeRefreshPromise = refreshHandler()
      .then((newToken) => {
        if (newToken) {
          setAccessToken(newToken);
        } else {
          clearAccessToken();
          clearCsrfToken();
        }
        return newToken;
      })
      .catch(() => {
        clearAccessToken();
        clearCsrfToken();
        return null;
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

async function parseErrorBody(response: Response): Promise<ApiErrorPayload | null> {
  try {
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    return (await response.json()) as ApiErrorPayload;
  } catch {
    return null;
  }
}

async function executeRawFetch<T>(
  path: string,
  options: RequestOptions,
  hasRetried: boolean,
): Promise<T> {
  const {
    method = 'GET',
    body,
    query,
    headers = {},
    signal,
    timeoutMs = 15_000,
    skipAuth = false,
    skipAuthRefresh = false,
    includeCsrf = false,
    rawResponse = false,
  } = options;

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const requestHeaders = new Headers(headers);
  const isBinaryOrFormBody = body instanceof FormData || body instanceof Blob;
  if (body !== undefined && !isBinaryOrFormBody && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  if (includeCsrf) {
    const csrfToken = getCsrfToken();
    if (csrfToken && !requestHeaders.has('X-CSRF-Token')) {
      requestHeaders.set('X-CSRF-Token', csrfToken);
    }
  }

  try {
    const response = await fetch(buildApiUrl(path, query), {
      method,
      headers: requestHeaders,
      credentials: 'include',
      body: body === undefined ? undefined : isBinaryOrFormBody ? body : JSON.stringify(body),
      signal: controller.signal,
    });

    if (response.status === 401 && !skipAuth && !skipAuthRefresh && !hasRetried) {
      const refreshedToken = await runSingleFlightRefresh();
      if (refreshedToken) {
        return executeRawFetch<T>(path, options, true);
      }
      unauthorizedHandler?.();
      const payload = await parseErrorBody(response);
      throw normalizeApiError(401, payload);
    }

    if (!response.ok) {
      const payload = await parseErrorBody(response);
      throw normalizeApiError(response.status, payload);
    }

    if (rawResponse) return response as T;

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      return (await response.json()) as T;
    }

    return (await response.text()) as unknown as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (timedOut) {
      throw new ApiError(408, 'So‘rov vaqti tugadi. Qayta urinib ko‘ring.', 'REQUEST_TIMEOUT');
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(0, 'Server bilan bog‘lanib bo‘lmadi.', 'NETWORK_ERROR');
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

function unwrapEnvelope<T>(raw: unknown): T {
  if (raw !== null && typeof raw === 'object' && 'data' in raw) {
    return (raw as ApiEnvelope<T>).data;
  }
  return raw as T;
}

export const httpClient = {
  raw: (path: string, options: RequestOptions) =>
    executeRawFetch<Response>(path, { ...options, rawResponse: true }, false),
  get: async <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    unwrapEnvelope<T>(await executeRawFetch<unknown>(path, { ...options, method: 'GET' }, false)),

  getEnvelope: async <T, M = PaginationMeta>(
    path: string,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) => executeRawFetch<ApiEnvelope<T, M>>(path, { ...options, method: 'GET' }, false),

  post: async <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) =>
    unwrapEnvelope<T>(
      await executeRawFetch<unknown>(path, { ...options, method: 'POST', body }, false),
    ),

  patch: async <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) =>
    unwrapEnvelope<T>(
      await executeRawFetch<unknown>(path, { ...options, method: 'PATCH', body }, false),
    ),

  put: async <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    unwrapEnvelope<T>(
      await executeRawFetch<unknown>(path, { ...options, method: 'PUT', body }, false),
    ),

  delete: async <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    unwrapEnvelope<T>(
      await executeRawFetch<unknown>(path, { ...options, method: 'DELETE' }, false),
    ),

  fetchBlob: async (path: string, signal?: AbortSignal): Promise<Blob> => {
    const headers = new Headers();
    const token = getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const response = await fetch(buildApiUrl(path), {
      method: 'GET',
      headers,
      credentials: 'include',
      signal,
    });
    if (!response.ok) {
      throw normalizeApiError(response.status, null);
    }
    return response.blob();
  },
};
