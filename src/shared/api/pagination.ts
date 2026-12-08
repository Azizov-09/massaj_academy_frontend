import { httpClient, type PaginationMeta } from './http-client';

export async function collectPages<T>(
  path: string,
  signal?: AbortSignal,
  query?: { search?: string },
): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  while (true) {
    const result = await httpClient.getEnvelope<T[], PaginationMeta>(path, {
      query: { ...query, page, limit: 100 },
      signal,
    });
    items.push(...result.data);
    if (page * result.meta.limit >= result.meta.total) return items;
    page += 1;
  }
}
