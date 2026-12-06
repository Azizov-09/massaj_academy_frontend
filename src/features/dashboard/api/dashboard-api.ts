import type { Lesson } from '@/entities/lesson/model/types';
import type {
  DashboardStats,
  ProcessingCounts,
  RecentActivityItem,
  StorageUsage,
} from '@/entities/media/model/types';
import type { UserRecord } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';

export interface RecentVideoItem extends Lesson {
  categoryTitle: string;
}

export interface AdminDashboardResponse {
  stats: DashboardStats;
  processingCounts: ProcessingCounts;
  storageUsage: StorageUsage;
  recentUsers: UserRecord[];
  recentVideos: RecentVideoItem[];
  recentActivities: RecentActivityItem[];
}

export async function fetchAdminDashboardApi(
  signal?: AbortSignal,
): Promise<AdminDashboardResponse> {
  return httpClient.get<AdminDashboardResponse>('/admin/dashboard', { signal });
}
