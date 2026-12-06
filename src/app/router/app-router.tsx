import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { ROUTES } from '@/shared/constants/routes';
import { Skeleton } from '@/shared/ui';

const LoginPage = lazy(() => import('@/pages/auth/login-page'));
const ForbiddenPage = lazy(() => import('@/pages/errors/forbidden-page'));
const NotFoundPage = lazy(() => import('@/pages/errors/not-found-page'));

function PageLoader() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background px-4"
      aria-label="Sahifa yuklanmoqda"
    >
      <div className="w-full max-w-md space-y-4 rounded-[var(--radius-card)] border border-border bg-surface p-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to={ROUTES.LOGIN} replace />,
  },
  {
    path: ROUTES.LOGIN,
    element: (
      <Suspense fallback={<PageLoader />}>
        <LoginPage />
      </Suspense>
    ),
  },
  {
    path: ROUTES.FORBIDDEN,
    element: (
      <Suspense fallback={<PageLoader />}>
        <ForbiddenPage />
      </Suspense>
    ),
  },
  {
    path: ROUTES.NOT_FOUND,
    element: (
      <Suspense fallback={<PageLoader />}>
        <NotFoundPage />
      </Suspense>
    ),
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.NOT_FOUND} replace />,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
