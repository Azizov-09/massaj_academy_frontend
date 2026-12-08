import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PublicationStatus } from '@/entities/category/model/types';
import type { Category } from '@/entities/category/model/types';
import { collectPages } from '@/shared/api/pagination';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import {
  createCategoryApi,
  deleteCategoryApi,
  getCategoryDetailApi,
  reorderCategoriesApi,
  toggleCategoryPublishApi,
  updateCategoryApi,
  type CategoryMutationPayload,
} from '../api/category-api';

export function useCategoriesQuery(filters?: { page?: number; limit?: number; search?: string }) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const normalizedFilters = {
    page: filters?.page ?? 1,
    limit: filters?.limit ?? 50,
    search: filters?.search?.trim() || undefined,
  };

  return useQuery({
    queryKey: queryKeys.admin.categories(userId, normalizedFilters),
    queryFn: async ({ signal }) => {
      const items = await collectPages<Category>('/admin/categories', signal, {
        search: normalizedFilters.search,
      });
      return { items, meta: { page: 1, limit: items.length, total: items.length } };
    },
    enabled: Boolean(user && user.role === 'ADMIN'),
  });
}

export function useCategoryDetailQuery(categoryId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
    queryFn: ({ signal }) => getCategoryDetailApi(categoryId, signal),
    enabled: Boolean(user && user.role === 'ADMIN' && categoryId),
  });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: CategoryMutationPayload) => createCategoryApi(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
  });
}

export function useUpdateCategoryMutation(categoryId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (payload: Partial<CategoryMutationPayload>) =>
      updateCategoryApi(categoryId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useToggleCategoryPublishMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ categoryId, status }: { categoryId: string; status: PublicationStatus }) =>
      toggleCategoryPublishApi(categoryId, status),
    onSuccess: async (_data, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.categoryDetail(userId, vars.categoryId),
        }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useReorderCategoriesMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (ids: string[]) => reorderCategoriesApi(ids),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: (categoryId: string) => deleteCategoryApi(categoryId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}
