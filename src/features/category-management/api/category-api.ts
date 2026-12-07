import type { Category, PublicationStatus } from '@/entities/category/model/types';
import { httpClient, type PaginationMeta } from '@/shared/api/http-client';

export interface CategoriesListResponse {
  items: Category[];
  meta: PaginationMeta;
}

export interface CategoryMutationPayload {
  title: string;
  description?: string | null;
  coverAssetId?: string | null;
  status?: PublicationStatus;
  sortOrder?: number;
}

export async function listCategoriesApi(
  params?: { page?: number; limit?: number; search?: string },
  signal?: AbortSignal,
): Promise<CategoriesListResponse> {
  const envelope = await httpClient.getEnvelope<Category[], PaginationMeta>('/admin/categories', {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search?.trim() ? params.search.trim() : undefined,
    },
    signal,
  });

  return {
    items: envelope.data,
    meta: envelope.meta,
  };
}

export async function getCategoryDetailApi(
  categoryId: string,
  signal?: AbortSignal,
): Promise<Category> {
  return httpClient.get<Category>(`/admin/categories/${categoryId}`, { signal });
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
  status: PublicationStatus,
): Promise<Category> {
  return httpClient.patch<Category>(`/admin/categories/${categoryId}`, { status });
}

export async function reorderCategoriesApi(ids: string[]): Promise<{ reordered: number }> {
  return httpClient.put<{ reordered: number }>('/admin/categories/reorder', { ids });
}

export async function deleteCategoryApi(categoryId: string): Promise<{ deleted: boolean }> {
  return httpClient.delete<{ deleted: boolean }>(`/admin/categories/${categoryId}`);
}
