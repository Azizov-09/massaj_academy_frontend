import type { UserRecord, UserStatus } from '@/entities/user/model/types';
import { httpClient, type PaginationMeta } from '@/shared/api/http-client';
import { ApiError } from '@/shared/api/errors';

function phoneConflict(error: unknown): never {
  if (error instanceof ApiError && error.status === 409) {
    const message = 'Bu telefon raqami allaqachon ro‘yxatdan o‘tgan.';
    throw new ApiError(
      409,
      message,
      error.code,
      { phone: message },
      error.payload,
      error.requestId,
    );
  }
  throw error;
}

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: UserStatus;
  accessMode?: 'ALL' | 'SELECTED';
}

export interface UsersListResponse {
  items: UserRecord[];
  meta: PaginationMeta;
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export async function listUsersApi(
  params: ListUsersParams,
  signal?: AbortSignal,
): Promise<UsersListResponse> {
  const envelope = await httpClient.getEnvelope<UserRecord[], PaginationMeta>('/admin/users', {
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 8,
      search: params.search?.trim() ? params.search.trim() : undefined,
      status: params.status,
      accessMode: params.accessMode,
    },
    signal,
  });

  return {
    items: envelope.data,
    meta: envelope.meta,
  };
}

export async function getUserDetailApi(userId: string, signal?: AbortSignal): Promise<UserRecord> {
  return httpClient.get<UserRecord>(`/admin/users/${userId}`, { signal });
}

export async function createUserApi(payload: CreateUserPayload): Promise<UserRecord> {
  return httpClient.post<UserRecord>('/admin/users', payload).catch(phoneConflict);
}

export async function updateUserApi(
  userId: string,
  payload: UpdateUserPayload,
): Promise<UserRecord> {
  return httpClient.patch<UserRecord>(`/admin/users/${userId}`, payload).catch(phoneConflict);
}

export async function updateUserPasswordApi(userId: string, password: string): Promise<UserRecord> {
  return httpClient.patch<UserRecord>(`/admin/users/${userId}/password`, {
    password,
  });
}

export async function toggleUserStatusApi(userId: string, status: UserStatus): Promise<UserRecord> {
  return httpClient.patch<UserRecord>(`/admin/users/${userId}/status`, { status });
}

export async function deleteUserApi(userId: string): Promise<UserRecord> {
  return httpClient.delete<UserRecord>(`/admin/users/${userId}`);
}
