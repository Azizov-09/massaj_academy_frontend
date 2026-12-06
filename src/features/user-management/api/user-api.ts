import type { PaginatedResponse, UserRecord, UserStatus } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'ALL' | 'ACTIVE' | 'BLOCKED';
  accessMode?: 'ALL_MODES' | 'ALL' | 'SELECTED';
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
}

export interface UpdateUserPayload {
  firstName: string;
  lastName: string;
  phone: string;
}

export async function listUsersApi(
  params: ListUsersParams,
  signal?: AbortSignal,
): Promise<PaginatedResponse<UserRecord>> {
  return httpClient.get<PaginatedResponse<UserRecord>>('/admin/users', {
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 8,
      search: params.search,
      status: params.status,
      accessMode: params.accessMode,
    },
    signal,
  });
}

export async function getUserDetailApi(
  userId: string,
  signal?: AbortSignal,
): Promise<UserRecord> {
  return httpClient.get<UserRecord>(`/admin/users/${userId}`, { signal });
}

export async function createUserApi(payload: CreateUserPayload): Promise<UserRecord> {
  return httpClient.post<UserRecord>('/admin/users', payload);
}

export async function updateUserApi(
  userId: string,
  payload: UpdateUserPayload,
): Promise<UserRecord> {
  return httpClient.patch<UserRecord>(`/admin/users/${userId}`, payload);
}

export async function updateUserPasswordApi(
  userId: string,
  newPassword: string,
): Promise<{ success: boolean }> {
  return httpClient.patch<{ success: boolean }>(`/admin/users/${userId}/password`, {
    newPassword,
  });
}

export async function toggleUserStatusApi(
  userId: string,
  status: UserStatus,
): Promise<UserRecord> {
  return httpClient.patch<UserRecord>(`/admin/users/${userId}/status`, { status });
}

export async function deleteUserApi(userId: string): Promise<{ success: boolean }> {
  return httpClient.delete<{ success: boolean }>(`/admin/users/${userId}`);
}
