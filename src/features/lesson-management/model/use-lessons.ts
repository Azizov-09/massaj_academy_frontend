import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/authentication/model/auth-context';
import { queryKeys } from '@/shared/api/query-keys';
import {
  createLessonApi,
  deleteLessonApi,
  reorderLessonsApi,
  toggleLessonPublishApi,
  updateLessonApi,
  type LessonMutationPayload,
} from '../api/lesson-api';

export function useCreateLessonMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: LessonMutationPayload) => createLessonApi(categoryId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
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
    mutationFn: ({
      lessonId,
      payload,
    }: {
      lessonId: string;
      payload: Partial<LessonMutationPayload>;
    }) => updateLessonApi(lessonId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}

export function useToggleLessonPublishMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ lessonId, isPublished }: { lessonId: string; isPublished: boolean }) =>
      toggleLessonPublishApi(lessonId, isPublished),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
      });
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
          queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}

export function useReorderLessonsMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (lessonIds: string[]) => reorderLessonsApi(categoryId, lessonIds),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
      });
    },
  });
}
