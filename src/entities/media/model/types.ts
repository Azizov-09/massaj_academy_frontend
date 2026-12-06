export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalCategories: number;
  totalLessons: number;
}

export interface ProcessingCounts {
  ready: number;
  processing: number;
  failed: number;
}

export interface StorageUsage {
  usedBytes: number;
  quotaBytes: number;
}

export interface RecentActivityItem {
  id: string;
  action: string;
  description: string;
  actorName: string;
  createdAt: string;
}
