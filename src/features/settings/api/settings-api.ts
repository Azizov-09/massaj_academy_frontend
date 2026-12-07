import { httpClient } from '@/shared/api/http-client';

export interface PlatformSettings {
  id: 'system';
  platformName: string;
  updatedAt: string;
}

export async function getAdminSettingsApi(signal?: AbortSignal): Promise<PlatformSettings> {
  return httpClient.get<PlatformSettings>('/admin/settings', { signal });
}

export async function updateAdminPasswordApi(payload: {
  oldPassword: string;
  newPassword: string;
}): Promise<{ changed: boolean; loginRequired: boolean }> {
  return httpClient.patch<{ changed: boolean; loginRequired: boolean }>(
    '/auth/change-password',
    payload,
  );
}

export async function updatePlatformSettingsApi(payload: {
  platformName: string;
}): Promise<PlatformSettings> {
  return httpClient.patch<PlatformSettings>('/admin/settings', payload);
}
