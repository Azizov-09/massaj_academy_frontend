export const ROUTES = {
  LOGIN: '/login',

  ADMIN_ROOT: '/admin',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_CATEGORIES: '/admin/categories',
  ADMIN_CATEGORY_DETAIL: '/admin/categories/:categoryId',
  ADMIN_USERS: '/admin/users',
  ADMIN_USER_DETAIL: '/admin/users/:userId',
  ADMIN_USER_ACCESS: '/admin/users/:userId/access',
  ADMIN_SETTINGS: '/admin/settings',

  LEARNING_HOME: '/learning',
  LEARNING_CATEGORY: '/learning/categories/:categoryId',
  LEARNING_LESSON: '/learning/lessons/:lessonId',
  PROFILE: '/profile',

  FORBIDDEN: '/403',
  NOT_FOUND: '/404',
} as const;
