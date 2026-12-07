import type { PublicationStatus } from '@/entities/category/model/types';
import type { AdminLesson } from '@/entities/lesson/model/types';
import { httpClient, type PaginationMeta } from '@/shared/api/http-client';

export interface CategoryLessonsResponse {
  items: AdminLesson[];
  meta: PaginationMeta;
}

export interface CreateLessonPayload {
  title: string;
  description?: string | null;
  mediaAssetId: string;
  status?: PublicationStatus;
  sortOrder?: number;
}

export interface UpdateLessonPayload {
  title?: string;
  description?: string | null;
  mediaAssetId?: string;
  status?: PublicationStatus;
  sortOrder?: number;
  categoryId?: string;
}

export async function listCategoryLessonsApi(
  categoryId: string,
  params?: { page?: number; limit?: number; search?: string },
  signal?: AbortSignal,
): Promise<CategoryLessonsResponse> {
  const envelope = await httpClient.getEnvelope<AdminLesson[], PaginationMeta>(
    `/admin/categories/${categoryId}/lessons`,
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

export async function getAdminLessonApi(
  lessonId: string,
  signal?: AbortSignal,
): Promise<AdminLesson> {
  return httpClient.get<AdminLesson>(`/admin/lessons/${lessonId}`, { signal });
}

export async function createLessonApi(
  categoryId: string,
  payload: CreateLessonPayload,
): Promise<AdminLesson> {
  return httpClient.post<AdminLesson>(`/admin/categories/${categoryId}/lessons`, payload);
}

export async function updateLessonApi(
  lessonId: string,
  payload: UpdateLessonPayload,
): Promise<AdminLesson> {
  return httpClient.patch<AdminLesson>(`/admin/lessons/${lessonId}`, payload);
}

export async function toggleLessonPublishApi(
  lessonId: string,
  status: PublicationStatus,
): Promise<AdminLesson> {
  return httpClient.patch<AdminLesson>(`/admin/lessons/${lessonId}`, { status });
}

export async function deleteLessonApi(lessonId: string): Promise<{ deleted: boolean }> {
  return httpClient.delete<{ deleted: boolean }>(`/admin/lessons/${lessonId}`);
}

export async function reorderLessonsApi(
  categoryId: string,
  ids: string[],
): Promise<{ reordered: number }> {
  return httpClient.put<{ reordered: number }>(`/admin/categories/${categoryId}/lessons/reorder`, {
    ids,
  });
}
