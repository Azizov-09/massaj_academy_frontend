import type { Category } from '@/entities/category/model/types';
import type { Lesson } from '@/entities/lesson/model/types';
import { httpClient } from '@/shared/api/http-client';

export interface CategoriesListResponse {
  items: Category[];
  total: number;
}

export interface CategoryDetailResponse {
  category: Category;
  lessons: Lesson[];
}

export interface CategoryMutationPayload {
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  isPublished?: boolean;
}

export async function listCategoriesApi(
  params?: { search?: string; status?: 'ALL' | 'PUBLISHED' | 'DRAFT' },
  signal?: AbortSignal,
): Promise<CategoriesListResponse> {
  return httpClient.get<CategoriesListResponse>('/admin/categories', {
    query: {
      search: params?.search,
      status: params?.status,
    },
    signal,
  });
}

export async function getCategoryDetailApi(
  categoryId: string,
  signal?: AbortSignal,
): Promise<CategoryDetailResponse> {
  return httpClient.get<CategoryDetailResponse>(`/admin/categories/${categoryId}`, { signal });
}

export async function createCategoryApi(payload: CategoryMutationPayload): Promise<Category> {
  return httpClient.post<Category>('/admin/categories', payload);
}

export async function updateCategoryApi(
  categoryId: string,
  payload: Partial<CategoryMutationPayload>,
): Promise<Category> {
  return httpClient.patch<Category>(`/admin/categories/${categoryId}`, payload);
}

export async function toggleCategoryPublishApi(
  categoryId: string,
  isPublished: boolean,
): Promise<Category> {
  return httpClient.patch<Category>(`/admin/categories/${categoryId}/publish`, { isPublished });
}

export async function deleteCategoryApi(categoryId: string): Promise<{ success: boolean }> {
  return httpClient.delete<{ success: boolean }>(`/admin/categories/${categoryId}`);
}
