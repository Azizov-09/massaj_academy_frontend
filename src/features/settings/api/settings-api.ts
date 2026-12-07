import type { UserRole } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';

export interface AdminSettingsResponse {
  profile: {
    firstName: string;
    lastName: string;
    phone: string;
    role: UserRole;
  };
  platform: {
    platformName: string;
  };
}

export async function getAdminSettingsApi(
  signal?: AbortSignal,
): Promise<AdminSettingsResponse> {
  return httpClient.get<AdminSettingsResponse>('/admin/settings', { signal });
}

export async function updateAdminPasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; sessionInvalidated: boolean }> {
  return httpClient.patch<{ success: boolean; sessionInvalidated: boolean }>(
    '/admin/settings/password',
    payload,
  );
}

export async function updatePlatformSettingsApi(payload: {
  platformName: string;
}): Promise<{ platform: { platformName: string } }> {
  return httpClient.patch<{ platform: { platformName: string } }>(
    '/admin/settings/platform',
    payload,
  );
}
