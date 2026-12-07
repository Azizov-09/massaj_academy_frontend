import type { AdminDashboardData } from '@/entities/media/model/types';
import { httpClient } from '@/shared/api/http-client';

export type AdminDashboardResponse = AdminDashboardData;

export async function fetchAdminDashboardApi(
  signal?: AbortSignal,
): Promise<AdminDashboardResponse> {
  return httpClient.get<AdminDashboardResponse>('/admin/dashboard', { signal });
}
