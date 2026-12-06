import { type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { UserRole } from '@/entities/user/model/types';
import { useAuth } from '@/features/authentication/model/auth-context';
import { ROUTES } from '@/shared/constants/routes';
import { BrandLogo, Skeleton } from '@/shared/ui';

export function getHomeRouteForRole(role: UserRole): string {
  return role === 'ADMIN' ? ROUTES.ADMIN_DASHBOARD : ROUTES.LEARNING_HOME;
}

export function AuthBootstrapSplash() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-background px-4"
      role="status"
      aria-label="Sessiya tekshirilmoqda"
    >
      <div className="mb-6">
        <BrandLogo size="md" subtitle="Yuklanmoqda..." />
      </div>
      <div className="w-full max-w-sm space-y-3 rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

export function RequireAuth({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children?: ReactNode;
}) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <AuthBootstrapSplash />;
  }

  if (status === 'unauthenticated' || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export function PublicOnlyRoute({ children }: { children?: ReactNode }) {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return <AuthBootstrapSplash />;
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export function RootRedirect() {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return <AuthBootstrapSplash />;
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <Navigate to={ROUTES.LOGIN} replace />;
}
