import type { Lesson } from '@/entities/lesson/model/types';
import { httpClient } from '@/shared/api/http-client';

export interface LessonMutationPayload {
  title: string;
  description?: string | null;
  durationSeconds: number;
  thumbnailUrl?: string | null;
  isPublished?: boolean;
}

export async function createLessonApi(
  categoryId: string,
  payload: LessonMutationPayload,
): Promise<Lesson> {
  return httpClient.post<Lesson>(`/admin/categories/${categoryId}/lessons`, payload);
}

export async function updateLessonApi(
  lessonId: string,
  payload: Partial<LessonMutationPayload>,
): Promise<Lesson> {
  return httpClient.patch<Lesson>(`/admin/lessons/${lessonId}`, payload);
}

export async function toggleLessonPublishApi(
  lessonId: string,
  isPublished: boolean,
): Promise<Lesson> {
  return httpClient.patch<Lesson>(`/admin/lessons/${lessonId}/publish`, { isPublished });
}

export async function deleteLessonApi(lessonId: string): Promise<{ success: boolean }> {
  return httpClient.delete<{ success: boolean }>(`/admin/lessons/${lessonId}`);
}

export async function reorderLessonsApi(
  categoryId: string,
  lessonIds: string[],
): Promise<{ lessons: Lesson[] }> {
  return httpClient.patch<{ lessons: Lesson[] }>(
    `/admin/categories/${categoryId}/lessons/reorder`,
    { lessonIds },
  );
}
