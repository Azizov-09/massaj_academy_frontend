import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { AdminLayout } from '@/app/layouts/admin-layout';
import { LearningLayout } from '@/app/layouts/learning-layout';
import { ROUTES } from '@/shared/constants/routes';
import { AuthBootstrapSplash, PublicOnlyRoute, RequireAuth, RootRedirect } from './route-guards';

const LoginPage = lazy(() => import('@/pages/auth/login-page'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/dashboard-page'));
const AdminCategoriesPage = lazy(() => import('@/pages/admin/categories-page'));
const AdminCategoryDetailPage = lazy(() => import('@/pages/admin/category-detail-page'));
const AdminUsersPage = lazy(() => import('@/pages/admin/users-page'));
const AdminUserDetailPage = lazy(() => import('@/pages/admin/user-detail-page'));
const AdminUserAccessPage = lazy(() => import('@/pages/admin/user-access-page'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/settings-page'));
const LearningHomePage = lazy(() => import('@/pages/learning/learning-home-page'));
const LearningCategoryPage = lazy(() => import('@/pages/learning/learning-category-page'));
const LessonPlayerPage = lazy(() => import('@/pages/learning/lesson-player-page'));
const UserProfilePage = lazy(() => import('@/pages/learning/user-profile-page'));
const ForbiddenPage = lazy(() => import('@/pages/errors/forbidden-page'));
const NotFoundPage = lazy(() => import('@/pages/errors/not-found-page'));

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={<AuthBootstrapSplash />}>{node}</Suspense>;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootRedirect />,
  },
  {
    path: ROUTES.LOGIN,
    element: <PublicOnlyRoute>{withSuspense(<LoginPage />)}</PublicOnlyRoute>,
  },
  {
    path: ROUTES.ADMIN_ROOT,
    element: <RequireAuth allowedRoles={['ADMIN']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            index: true,
            element: <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />,
          },
          {
            path: 'dashboard',
            element: withSuspense(<AdminDashboardPage />),
          },
          {
            path: 'categories',
            element: withSuspense(<AdminCategoriesPage />),
          },
          {
            path: 'categories/:categoryId',
            element: withSuspense(<AdminCategoryDetailPage />),
          },
          {
            path: 'users',
            element: withSuspense(<AdminUsersPage />),
          },
          {
            path: 'users/:userId',
            element: withSuspense(<AdminUserDetailPage />),
          },
          {
            path: 'users/:userId/access',
            element: withSuspense(<AdminUserAccessPage />),
          },
          {
            path: 'settings',
            element: withSuspense(<AdminSettingsPage />),
          },
        ],
      },
    ],
  },
  {
    element: <RequireAuth allowedRoles={['USER']} />,
    children: [
      {
        element: <LearningLayout />,
        children: [
          {
            path: ROUTES.LEARNING_HOME,
            element: withSuspense(<LearningHomePage />),
          },
          {
            path: ROUTES.LEARNING_CATEGORY,
            element: withSuspense(<LearningCategoryPage />),
          },
          {
            path: ROUTES.LEARNING_LESSON,
            element: withSuspense(<LessonPlayerPage />),
          },
          {
            path: ROUTES.PROFILE,
            element: withSuspense(<UserProfilePage />),
          },
        ],
      },
    ],
  },
  {
    path: ROUTES.FORBIDDEN,
    element: withSuspense(<ForbiddenPage />),
  },
  {
    path: ROUTES.NOT_FOUND,
    element: withSuspense(<NotFoundPage />),
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.NOT_FOUND} replace />,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
