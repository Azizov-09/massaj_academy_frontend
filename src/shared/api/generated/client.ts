import createClient from 'openapi-fetch';
import type { paths } from './schema';
import { httpClient, type RequestOptions } from '../http-client';
import { getApiOrigin } from '@/shared/config/env';

// The generated path/DTO types share the existing authenticated transport.
export const apiClient = createClient<paths>({
  baseUrl: getApiOrigin(),
  fetch: async (request: Request) => {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/v1/, '') + url.search;
    const body = request.body ? ((await request.json()) as unknown) : undefined;
    return httpClient.raw(path, {
      method: request.method as RequestOptions['method'],
      body,
      signal: request.signal,
    });
  },
});
