import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/authentication/model/auth-context';
import {
  getLearningCategoriesApi,
  getLearningCategoryDetailApi,
  getLearningProfileApi,
} from '../api/learning-api';

export function useLearningCategoriesQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: ['learning', userId, 'categories'] as const,
    queryFn: ({ signal }) => getLearningCategoriesApi(signal),
    enabled: Boolean(user && user.role === 'USER'),
  });
}

export function useLearningCategoryDetailQuery(categoryId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: ['learning', userId, 'category', categoryId] as const,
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
    queryFn: ({ signal }) => getLearningProfileApi(signal),
    enabled: Boolean(user && user.role === 'USER'),
  });
}
