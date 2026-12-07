import type { PublicationStatus } from '@/entities/category/model/types';
import type { VideoProcessingStatus } from '@/entities/lesson/model/types';
import type { UserAccess } from '@/entities/permission/model/types';
import { listCategoriesApi } from '@/features/category-management/api/category-api';
import { listCategoryLessonsApi } from '@/features/lesson-management/api/lesson-api';
import { httpClient } from '@/shared/api/http-client';

export interface PermissionTreeLesson {
  id: string;
  categoryId: string;
  title: string;
  status: PublicationStatus;
  processingStatus: VideoProcessingStatus;
  durationSeconds: number;
  sortOrder: number;
}

export interface PermissionTreeCategory {
  id: string;
  title: string;
  status: PublicationStatus;
  sortOrder: number;
  lessons: PermissionTreeLesson[];
}

export async function getUserAccessApi(userId: string, signal?: AbortSignal): Promise<UserAccess> {
  return httpClient.get<UserAccess>(`/admin/users/${userId}/access`, { signal });
}

export async function updateUserAccessApi(
  userId: string,
  payload: UserAccess,
): Promise<UserAccess> {
  const body: UserAccess =
    payload.accessMode === 'ALL'
      ? {
          accessMode: 'ALL',
          version: payload.version,
          categoryIds: [],
          lessonIds: [],
        }
      : {
          accessMode: 'SELECTED',
          version: payload.version,
          categoryIds: payload.categoryIds,
          lessonIds: payload.lessonIds,
        };

  return httpClient.put<UserAccess>(`/admin/users/${userId}/access`, body);
}

export async function getPermissionTreeApi(
  signal?: AbortSignal,
): Promise<PermissionTreeCategory[]> {
  const firstPage = await listCategoriesApi({ page: 1, limit: 100 }, signal);
  const allCategories = [...firstPage.items];

  const totalPages = Math.ceil(firstPage.meta.total / (firstPage.meta.limit || 100));
  for (let page = 2; page <= totalPages; page += 1) {
    const nextPage = await listCategoriesApi({ page, limit: 100 }, signal);
    allCategories.push(...nextPage.items);
  }

  const sortedCategories = [...allCategories].sort((a, b) => a.sortOrder - b.sortOrder);

  const lessonsByCategory = await Promise.all(
    sortedCategories.map(async (cat) => {
      const firstLessons = await listCategoryLessonsApi(cat.id, { page: 1, limit: 100 }, signal);
      const lessons = [...firstLessons.items];
      const lessonPages = Math.ceil(firstLessons.meta.total / (firstLessons.meta.limit || 100));
      for (let page = 2; page <= lessonPages; page += 1) {
        const nextLessons = await listCategoryLessonsApi(cat.id, { page, limit: 100 }, signal);
        lessons.push(...nextLessons.items);
      }

      return [...lessons]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map<PermissionTreeLesson>((lesson) => ({
          id: lesson.id,
          categoryId: lesson.categoryId,
          title: lesson.title,
          status: lesson.status,
          processingStatus: lesson.mediaAsset.processingStatus,
          durationSeconds: lesson.mediaAsset.durationSeconds ?? 0,
          sortOrder: lesson.sortOrder,
        }));
    }),
  );

  return sortedCategories.map((cat, idx) => ({
    id: cat.id,
    title: cat.title,
    status: cat.status,
    sortOrder: cat.sortOrder,
    lessons: lessonsByCategory[idx] ?? [],
  }));
}
