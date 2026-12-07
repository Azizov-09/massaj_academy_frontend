export interface Category {
  id: string;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  isPublished: boolean;
  lessonsCount: number;
  createdAt: string;
  updatedAt: string;
}

export type VideoProcessingStatus = 'READY' | 'PROCESSING' | 'FAILED';

export interface Lesson {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  thumbnailUrl: string | null;
  isPublished: boolean;
  processingStatus: VideoProcessingStatus;
  sortOrder: number;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
}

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

export interface UserAccess {
  mode: AccessMode;
  categoryIds: string[];
  lessonIds: string[];
  version: number;
}

export type UserRole = 'ADMIN' | 'USER';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
export type AccessMode = 'ALL' | 'SELECTED';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  accessMode: AccessMode;
  createdAt: string;
}

export interface UserRecord extends AuthUser {
  assignedCategoriesCount: number;
  assignedLessonsCount: number;
}

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginatedMeta;
}
