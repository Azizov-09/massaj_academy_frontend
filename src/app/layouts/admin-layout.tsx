import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/features/authentication/model/auth-context';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { getInitials } from '@/shared/lib/format';
import {
  BrandLogo,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard },
  { label: 'Darsliklar', to: ROUTES.ADMIN_CATEGORIES, icon: BookOpen },
  { label: 'Foydalanuvchilar', to: ROUTES.ADMIN_USERS, icon: Users },
  { label: 'Sozlamalar', to: ROUTES.ADMIN_SETTINGS, icon: Settings },
];

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

function resolvePageMeta(pathname: string): {
  title: string;
  breadcrumbs: BreadcrumbSegment[];
} {
  if (pathname === ROUTES.ADMIN_DASHBOARD) {
    return {
      title: 'Bosh sahifa',
      breadcrumbs: [{ label: 'Bosh sahifa' }],
    };
  }
  if (pathname === ROUTES.ADMIN_CATEGORIES) {
    return {
      title: 'Darsliklar',
      breadcrumbs: [{ label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD }, { label: 'Darsliklar' }],
    };
  }
  if (pathname.startsWith(`${ROUTES.ADMIN_CATEGORIES}/`)) {
    return {
      title: 'Bo‘lim tafsilotlari',
      breadcrumbs: [
        { label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD },
        { label: 'Darsliklar', to: ROUTES.ADMIN_CATEGORIES },
        { label: 'Bo‘lim' },
      ],
    };
  }
  if (pathname === ROUTES.ADMIN_USERS) {
    return {
      title: 'Foydalanuvchilar',
      breadcrumbs: [
        { label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD },
        { label: 'Foydalanuvchilar' },
      ],
    };
  }
  if (pathname.endsWith('/access') && pathname.startsWith(`${ROUTES.ADMIN_USERS}/`)) {
    return {
      title: 'Darsliklarga ruxsat berish',
      breadcrumbs: [
        { label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD },
        { label: 'Foydalanuvchilar', to: ROUTES.ADMIN_USERS },
        { label: 'Ruxsatlar' },
      ],
    };
  }
  if (pathname.startsWith(`${ROUTES.ADMIN_USERS}/`)) {
    return {
      title: 'Foydalanuvchi profili',
      breadcrumbs: [
        { label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD },
        { label: 'Foydalanuvchilar', to: ROUTES.ADMIN_USERS },
        { label: 'Profil' },
      ],
    };
  }
  if (pathname === ROUTES.ADMIN_SETTINGS) {
    return {
      title: 'Sozlamalar',
      breadcrumbs: [{ label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD }, { label: 'Sozlamalar' }],
    };
  }
  return {
    title: 'Admin panel',
    breadcrumbs: [{ label: 'Bosh sahifa', to: ROUTES.ADMIN_DASHBOARD }],
  };
}

function SidebarContent({
  collapsed,
  onNavigate,
  onLogout,
  userName,
  initials,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onLogout: () => void;
  userName: string;
  initials: string;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div>
        <div
          className={cn(
            'flex h-16 items-center border-b border-border px-4',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          {collapsed ? (
            <div
              className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary font-bold text-primary-foreground"
              aria-label="MASSAJ ACADEMY"
            >
              MA
            </div>
          ) : (
            <BrandLogo size="sm" />
          )}
        </div>

        <nav aria-label="Asosiy navigatsiya" className="space-y-1.5 p-3">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium transition-colors',
                    collapsed && 'justify-center px-2',
                    isActive
                      ? 'bg-primary-light font-semibold text-primary-text'
                      : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        className="absolute top-1.5 bottom-1.5 left-0 w-1 rounded-r-full bg-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        'h-5 w-5 shrink-0',
                        isActive
                          ? 'text-primary-text'
                          : 'text-text-secondary group-hover:text-text-primary',
                      )}
                    />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border p-3">
        <div
          className={cn(
            'mb-2 flex items-center gap-3 rounded-[var(--radius-control)] bg-surface-muted p-2.5',
            collapsed && 'justify-center p-2',
          )}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
            {initials}
          </div>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-text-primary">{userName}</p>
              <p className="text-xs text-text-secondary">Administrator</p>
            </div>
          ) : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onLogout}
          title={collapsed ? 'Chiqish' : undefined}
          className={cn('w-full', collapsed ? 'px-0' : 'justify-start')}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed ? <span>Chiqish</span> : null}
        </Button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const mobileMenuOpen = mobileMenuPath === location.pathname;

  const setMobileMenuOpen = (open: boolean) => {
    setMobileMenuPath(open ? location.pathname : null);
  };

  const pageMeta = useMemo(() => resolvePageMeta(location.pathname), [location.pathname]);

  const userName = user ? `${user.firstName} ${user.lastName}` : 'Administrator';
  const initials = user ? getInitials(user.firstName, user.lastName) : 'AD';

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen',
          sidebarCollapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onLogout={() => void handleLogout()}
          userName={userName}
          initials={initials}
        />
      </aside>

      {/* Mobile Drawer */}
      <DialogPrimitive.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-text-primary/40 lg:hidden" />
          <DialogPrimitive.Content
            aria-label="Mobil menyu"
            className="fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-surface shadow-[var(--shadow-popover)] focus:outline-none lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Navigatsiya menyusi</DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Menyuni yopish"
              className="absolute top-3.5 right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
            <SidebarContent
              collapsed={false}
              onNavigate={() => setMobileMenuOpen(false)}
              onLogout={() => void handleLogout()}
              userName={userName}
              initials={initials}
            />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              {/* Mobile drawer trigger */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Menyuni ochish"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>

              {/* Desktop sidebar collapse toggle */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex"
                aria-label={sidebarCollapsed ? 'Yon panelni kengaytirish' : 'Yon panelni yig‘ish'}
                aria-expanded={!sidebarCollapsed}
                onClick={() => setSidebarCollapsed((prev) => !prev)}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
                )}
              </Button>

              <div className="min-w-0">
                <nav
                  aria-label="Breadcrumb"
                  className="hidden items-center gap-1.5 text-xs text-text-secondary sm:flex"
                >
                  <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {pageMeta.breadcrumbs.map((crumb, index) => (
                    <span
                      key={`${crumb.label}-${index}`}
                      className="inline-flex items-center gap-1.5"
                    >
                      {index > 0 ? <ChevronRight className="h-3 w-3" aria-hidden="true" /> : null}
                      {crumb.to ? (
                        <Link to={crumb.to} className="hover:text-primary-text hover:underline">
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="font-medium text-text-primary">{crumb.label}</span>
                      )}
                    </span>
                  ))}
                </nav>
                <h1 className="truncate text-base font-bold text-text-primary sm:text-lg">
                  {pageMeta.title}
                </h1>
              </div>
            </div>

            {/* Admin Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Administrator profili menyusi"
                  className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1.5 text-left transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary-text"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
                    {initials}
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-xs font-semibold text-text-primary">{userName}</p>
                    <p className="text-[11px] text-text-secondary">Administrator</p>
                  </div>
                  <ChevronDown className="h-4 w-4 text-text-secondary" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2.5 py-2">
                  <p className="text-sm font-semibold text-text-primary">{userName}</p>
                  <p className="text-xs text-text-secondary">{user?.phone}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate(ROUTES.ADMIN_SETTINGS)}>
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Sozlamalar
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => void handleLogout()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Chiqish
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
