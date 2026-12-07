export const queryKeys = {
  auth: {
    session: ['auth', 'session'] as const,
  },
  admin: {
    dashboard: (userId: string) => ['admin', userId, 'dashboard'] as const,
    categories: (userId: string, filters?: { page?: number; limit?: number; search?: string }) =>
      ['admin', userId, 'categories', filters ?? {}] as const,
    categoryDetail: (userId: string, categoryId: string) =>
      ['admin', userId, 'category', categoryId] as const,
    categoryLessons: (
      userId: string,
      categoryId: string,
      filters?: { page?: number; limit?: number; search?: string },
    ) => ['admin', userId, 'category', categoryId, 'lessons', filters ?? {}] as const,
    users: (
      userId: string,
      filters?: {
        page?: number;
        limit?: number;
        search?: string;
      },
    ) => ['admin', userId, 'users', filters ?? {}] as const,
    userDetail: (userId: string, targetUserId: string) =>
      ['admin', userId, 'user', targetUserId] as const,
    userAccess: (userId: string, targetUserId: string) =>
      ['admin', userId, 'user-access', targetUserId] as const,
    settings: (userId: string) => ['admin', userId, 'settings'] as const,
  },
  learning: {
    categories: (userId: string, filters?: { page?: number; limit?: number; search?: string }) =>
      ['learning', userId, 'categories', filters ?? {}] as const,
    category: (userId: string, categoryId: string) =>
      ['learning', userId, 'category', categoryId] as const,
    categoryLessons: (userId: string, categoryId: string) =>
      ['learning', userId, 'category', categoryId, 'lessons'] as const,
    lesson: (userId: string, lessonId: string) => ['learning', userId, 'lesson', lessonId] as const,
  },
} as const;
