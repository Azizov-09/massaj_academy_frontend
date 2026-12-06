import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/authentication/model/auth-context';
import { queryKeys } from '@/shared/api/query-keys';
import {
  createCategoryApi,
  deleteCategoryApi,
  getCategoryDetailApi,
  listCategoriesApi,
  toggleCategoryPublishApi,
  updateCategoryApi,
  type CategoryMutationPayload,
} from '../api/category-api';

export function useCategoriesQuery(filters: {
  search?: string;
  status?: 'ALL' | 'PUBLISHED' | 'DRAFT';
}) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.admin.categories(userId, filters),
    queryFn: ({ signal }) => listCategoriesApi(filters, signal),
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
      ]);
    },
  });
}

export function useToggleCategoryPublishMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useMutation({
    mutationFn: ({ categoryId, isPublished }: { categoryId: string; isPublished: boolean }) =>
      toggleCategoryPublishApi(categoryId, isPublished),
    onSuccess: async (_data, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.categoryDetail(userId, vars.categoryId),
        }),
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
      ]);
    },
  });
}
