export const queryKeys = {
  auth: {
    session: ['auth', 'session'] as const,
  },
  admin: {
    dashboard: (userId: string) => ['admin', userId, 'dashboard'] as const,
    categories: (userId: string, filters?: { search?: string; status?: string }) =>
      ['admin', userId, 'categories', filters ?? {}] as const,
    categoryDetail: (userId: string, categoryId: string) =>
      ['admin', userId, 'category', categoryId] as const,
    users: (
      userId: string,
      filters?: {
        page?: number;
        limit?: number;
        search?: string;
        status?: string;
        accessMode?: string;
      },
    ) => ['admin', userId, 'users', filters ?? {}] as const,
    userDetail: (userId: string, targetUserId: string) =>
      ['admin', userId, 'user', targetUserId] as const,
  },
} as const;
