import type { AuthUser } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';
import type { NormalizedLoginPayload } from '../model/login-schema';

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export async function loginApi(payload: NormalizedLoginPayload): Promise<AuthResponse> {
  return httpClient.post<AuthResponse>('/auth/login', payload, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
}

export async function refreshSessionApi(signal?: AbortSignal): Promise<AuthResponse> {
  return httpClient.post<AuthResponse>('/auth/refresh', undefined, {
    skipAuth: true,
    skipAuthRefresh: true,
    signal,
  });
}

export async function logoutApi(): Promise<{ success: boolean }> {
  return httpClient.post<{ success: boolean }>('/auth/logout', undefined, {
    skipAuthRefresh: true,
  });
}

export async function fetchCurrentUserApi(signal?: AbortSignal): Promise<{ user: AuthUser }> {
  return httpClient.get<{ user: AuthUser }>('/auth/me', { signal });
}
