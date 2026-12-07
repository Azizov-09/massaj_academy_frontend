import type { MediaAsset } from '@/entities/lesson/model/types';
import type { UserRecord } from '@/entities/user/model/types';

export interface AuditLogItem {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  sanitizedMetadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminDashboardData {
  users: number;
  activeUsers: number;
  blockedUsers: number;
  categories: number;
  lessons: number;
  publishedLessons: number;
  processingMedia: number;
  storageUsageBytes: string;
  storageReservedBytes: string;
  storageQuotaBytes: string;
  recentUsers: UserRecord[];
  recentMedia: MediaAsset[];
  recentActivity: AuditLogItem[];
}
