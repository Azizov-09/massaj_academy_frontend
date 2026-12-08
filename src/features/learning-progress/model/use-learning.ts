import { useQuery } from '@tanstack/react-query';
import { fetchCurrentUserApi } from '@/features/authentication/api/auth-api';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import { collectPages } from '@/shared/api/pagination';
import type { Category } from '@/entities/category/model/types';
import { getLearningCategoryDetailApi } from '../api/learning-api';

export function useLearningCategoriesQuery(filters?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const normalized = {
    page: filters?.page ?? 1,
    limit: filters?.limit ?? 50,
    search: filters?.search?.trim() || undefined,
  };

  return useQuery({
    queryKey: queryKeys.learning.categories(userId, normalized),
    queryFn: async ({ signal }) => {
      const items = await collectPages<Category>('/learning/categories', signal, {
        search: normalized.search,
      });
      return { items, meta: { page: 1, limit: items.length, total: items.length } };
    },
    enabled: Boolean(user && user.role === 'USER'),
  });
}

export function useLearningCategoryDetailQuery(categoryId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.learning.category(userId, categoryId),
    queryFn: ({ signal }) => getLearningCategoryDetailApi(categoryId, signal),
    enabled: Boolean(user && user.role === 'USER' && categoryId),
    retry: false,
  });
}

export function useLearningProfileQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: ['learning', userId, 'profile'] as const,
    queryFn: ({ signal }) => fetchCurrentUserApi(signal),
    enabled: Boolean(user && user.role === 'USER'),
  });
}
