import type { UserStatus } from '@/entities/user/model/types';
import { httpClient } from '@/shared/api/http-client';

export interface LearningCategorySummary {
  id: string;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  accessibleLessonsCount: number;
  completedLessonsCount: number;
  totalDurationSeconds: number;
  progressPercent: number;
}

export interface LearningLessonProgress {
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
}

export interface LearningLessonItem {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  thumbnailUrl: string | null;
  sortOrder: number;
  progress: LearningLessonProgress | null;
}

export interface LearningCategoryDetailResponse {
  category: {
    id: string;
    title: string;
    description: string | null;
    accessibleLessonsCount: number;
    totalDurationSeconds: number;
  };
  lessons: LearningLessonItem[];
}

export interface UserReadOnlyProfile {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  status: UserStatus;
  assignedLessonsCount: number;
  assignedCategoriesCount: number;
}

export async function getLearningCategoriesApi(
  signal?: AbortSignal,
): Promise<{ items: LearningCategorySummary[] }> {
  return httpClient.get<{ items: LearningCategorySummary[] }>('/learning/categories', { signal });
}

export async function getLearningCategoryDetailApi(
  categoryId: string,
  signal?: AbortSignal,
): Promise<LearningCategoryDetailResponse> {
  return httpClient.get<LearningCategoryDetailResponse>(`/learning/categories/${categoryId}`, {
    signal,
  });
}

export async function getLearningProfileApi(
  signal?: AbortSignal,
): Promise<{ profile: UserReadOnlyProfile }> {
  return httpClient.get<{ profile: UserReadOnlyProfile }>('/learning/profile', { signal });
}
