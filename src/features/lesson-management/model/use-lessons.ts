import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PublicationStatus } from '@/entities/category/model/types';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import { collectPages } from '@/shared/api/pagination';
import type { AdminLesson } from '@/entities/lesson/model/types';
import {
  createLessonApi,
  deleteLessonApi,
  reorderLessonsApi,
  toggleLessonPublishApi,
  updateLessonApi,
  type CreateLessonPayload,
  type UpdateLessonPayload,
} from '../api/lesson-api';

export function useCategoryLessonsQuery(
  categoryId: string,
  filters?: { page?: number; limit?: number; search?: string },
) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const normalizedFilters = {
    page: filters?.page ?? 1,
    limit: filters?.limit ?? 100,
    search: filters?.search?.trim() || undefined,
  };

  return useQuery({
    queryKey: queryKeys.admin.categoryLessons(userId, categoryId, normalizedFilters),
    queryFn: async ({ signal }) => {
      const items = await collectPages<AdminLesson>(
        `/admin/categories/${categoryId}/lessons`,
        signal,
        { search: normalizedFilters.search },
      );
      return { items, meta: { page: 1, limit: items.length, total: items.length } };
    },
    enabled: Boolean(user && user.role === 'ADMIN' && categoryId),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      const hasPendingProcessing = items.some((lesson) => {
        const primaryStatus = lesson.mediaAsset.processingStatus;
        const pendingStatus = lesson.pendingMediaAsset?.processingStatus;
        return (
          primaryStatus === 'UPLOADING' ||
          primaryStatus === 'UPLOADED' ||
          primaryStatus === 'PROCESSING' ||
          pendingStatus === 'UPLOADING' ||
          pendingStatus === 'UPLOADED' ||
          pendingStatus === 'PROCESSING'
        );
      });
      return hasPendingProcessing ? 3000 : false;
    },
  });
}

export function useCreateLessonMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: CreateLessonPayload) => createLessonApi(categoryId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}

export function useUpdateLessonMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ lessonId, payload }: { lessonId: string; payload: UpdateLessonPayload }) =>
      updateLessonApi(lessonId, payload),
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', updated.categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useToggleLessonPublishMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ lessonId, status }: { lessonId: string; status: PublicationStatus }) =>
      toggleLessonPublishApi(lessonId, status),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useDeleteLessonMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (lessonId: string) => deleteLessonApi(lessonId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useReorderLessonsMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (ids: string[]) => reorderLessonsApi(categoryId, ids),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}
