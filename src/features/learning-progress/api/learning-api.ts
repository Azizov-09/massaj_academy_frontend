import type { Category } from '@/entities/category/model/types';
import { httpClient, type PaginationMeta } from '@/shared/api/http-client';

export interface LearningLessonProgress {
  watchedSeconds: number;
  completedAt: string | null;
  updatedAt: string;
}

export interface LearningLessonItem {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  mediaAsset: {
    durationSeconds: number | null;
  };
}

export interface LearningLessonDetail extends LearningLessonItem {
  progress: LearningLessonProgress[];
}

export interface LearningCategoriesResponse {
  items: Category[];
  meta: PaginationMeta;
}

export interface LearningCategoryDetailResponse {
  category: Category;
  lessons: LearningLessonItem[];
  meta: PaginationMeta;
}

export async function getLearningCategoriesApi(
  params?: { page?: number; limit?: number; search?: string },
  signal?: AbortSignal,
): Promise<LearningCategoriesResponse> {
  const envelope = await httpClient.getEnvelope<Category[], PaginationMeta>(
    '/learning/categories',
    {
      query: {
        page: params?.page,
        limit: params?.limit,
        search: params?.search?.trim() ? params.search.trim() : undefined,
      },
      signal,
    },
  );

  return {
    items: envelope.data,
    meta: envelope.meta,
  };
}

export async function getLearningCategoryDetailApi(
  categoryId: string,
  signal?: AbortSignal,
): Promise<LearningCategoryDetailResponse> {
  const [category, lessonsEnvelope] = await Promise.all([
    httpClient.get<Category>(`/learning/categories/${categoryId}`, { signal }),
    httpClient.getEnvelope<LearningLessonItem[], PaginationMeta>(
      `/learning/categories/${categoryId}/lessons`,
      {
        query: { page: 1, limit: 100 },
        signal,
      },
    ),
  ]);

  return {
    category,
    lessons: [...lessonsEnvelope.data].sort((a, b) => a.sortOrder - b.sortOrder),
    meta: lessonsEnvelope.meta,
  };
}
