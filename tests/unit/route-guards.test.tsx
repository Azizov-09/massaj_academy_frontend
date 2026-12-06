import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { RequireAuth } from '@/app/router/route-guards';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import { issueMockToken, mockDb } from '@/mocks/db';
import { setAccessToken } from '@/shared/api/token-store';
import { ToastProvider } from '@/shared/ui';

function renderGuardedRoute(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="/login" element={<div>Login Page</div>} />
              <Route path="/403" element={<div>403 Forbidden</div>} />
              <Route element={<RequireAuth allowedRoles={['ADMIN']} />}>
                <Route path="/admin/dashboard" element={<div>Admin Dashboard</div>} />
              </Route>
              <Route element={<RequireAuth allowedRoles={['USER']} />}>
                <Route path="/learning" element={<div>Learning Portal</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Role-based route guards', () => {
  it('redirects unauthenticated users to /login after bootstrap finishes', async () => {
    renderGuardedRoute('/admin/dashboard');

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
  });

  it('blocks USER role from accessing /admin/* routes with /403', async () => {
    const learner = mockDb.users.find((u) => u.role === 'USER');
    expect(learner).toBeDefined();
    setAccessToken(issueMockToken(learner!.id));

    renderGuardedRoute('/admin/dashboard');

    await waitFor(() => {
      expect(screen.getByText('403 Forbidden')).toBeInTheDocument();
    });
  });

  it('blocks ADMIN role from accessing /learning routes with /403', async () => {
    const admin = mockDb.users.find((u) => u.role === 'ADMIN');
    expect(admin).toBeDefined();
    setAccessToken(issueMockToken(admin!.id));

    renderGuardedRoute('/learning');

    await waitFor(() => {
      expect(screen.getByText('403 Forbidden')).toBeInTheDocument();
    });
  });

  it('allows ADMIN role to access /admin/dashboard', async () => {
    const admin = mockDb.users.find((u) => u.role === 'ADMIN');
    expect(admin).toBeDefined();
    setAccessToken(issueMockToken(admin!.id));

    renderGuardedRoute('/admin/dashboard');

    await waitFor(() => {
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
    });
  });
});
