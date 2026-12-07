import { BookOpen, LogOut, User } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '@/features/authentication/model/auth-context';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { getInitials } from '@/shared/lib/format';
import { BrandLogo, Button } from '@/shared/ui';

export function LearningLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const fullName = user ? `${user.firstName} ${user.lastName}` : 'O‘quvchi';
  const initials = user ? getInitials(user.firstName, user.lastName) : 'OQ';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <NavLink to={ROUTES.LEARNING_HOME} className="shrink-0">
            <BrandLogo size="sm" />
          </NavLink>

          <nav aria-label="O‘quvchi navigatsiyasi" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <NavLink
              to={ROUTES.LEARNING_HOME}
              end={false}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  isActive
                    ? 'bg-primary-light text-primary-text'
                    : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary',
                )
              }
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Mening darsliklarim</span>
            </NavLink>

            <NavLink
              to={ROUTES.PROFILE}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  isActive
                    ? 'bg-primary-light text-primary-text'
                    : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary',
                )
              }
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Profil</span>
            </NavLink>

            <div className="hidden items-center gap-2 border-l border-border pl-3 md:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
                {initials}
              </div>
              <span className="max-w-36 truncate text-xs font-semibold text-text-primary">
                {fullName}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Chiqish</span>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
