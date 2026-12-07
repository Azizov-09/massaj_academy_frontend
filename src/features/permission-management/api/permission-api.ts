import type { UserAccess } from '@/entities/permission/model/types';
import type { UserRecord } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';
import type { PermissionTreeCategory } from '../model/permission-tree';

export interface UserAccessResponse {
  user: UserRecord;
  access: UserAccess;
  tree: PermissionTreeCategory[];
}

export interface SaveUserAccessResponse {
  user: UserRecord;
  access: UserAccess;
}

export async function getUserAccessApi(
  userId: string,
  signal?: AbortSignal,
): Promise<UserAccessResponse> {
  return httpClient.get<UserAccessResponse>(`/admin/users/${userId}/access`, { signal });
}

export async function updateUserAccessApi(
  userId: string,
  payload: UserAccess,
): Promise<SaveUserAccessResponse> {
  return httpClient.put<SaveUserAccessResponse>(`/admin/users/${userId}/access`, payload);
}
