import type { Category } from '@/entities/category/model/types';
import { httpClient, type PaginationMeta } from '@/shared/api/http-client';
import { collectPages } from '@/shared/api/pagination';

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
  const [category, lessons] = await Promise.all([
    httpClient.get<Category>(`/learning/categories/${categoryId}`, { signal }),
    collectPages<LearningLessonItem>(`/learning/categories/${categoryId}/lessons`, signal),
  ]);

  return {
    category,
    lessons: [...lessons].sort((a, b) => a.sortOrder - b.sortOrder),
    meta: { page: 1, limit: lessons.length, total: lessons.length },
  };
}
