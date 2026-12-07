import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AdminLayout } from '@/app/layouts/admin-layout';
import { RequireAuth } from '@/app/router/route-guards';
import { loginApi } from '@/features/authentication/api/auth-api';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import { useAuth } from '@/features/authentication/model/use-auth';
import { issueMockToken, mockDb } from '@/mocks/db';
import AdminSettingsPage from '@/pages/admin/settings-page';
import LoginPage from '@/pages/auth/login-page';
import { getAccessToken, setAccessToken } from '@/shared/api/token-store';
import { ToastProvider } from '@/shared/ui';

function CacheSpy() {
  const { logout, user } = useAuth();
  return (
    <div>
      <span data-testid="current-user">{user?.firstName ?? 'none'}</span>
      <button type="button" onClick={() => void logout()}>
        Chiqish
      </button>
    </div>
  );
}

describe('Admin Settings & Logout Cache Isolation (MSW)', () => {
  it('changes admin password, invalidates session, and rejects old password afterward', async () => {
    const admin = mockDb.users.find((u) => u.role === 'ADMIN')!;
    setAccessToken(issueMockToken(admin.id));

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/admin/settings']}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/admin" element={<RequireAuth allowedRoles={['ADMIN']} />}>
                  <Route element={<AdminLayout />}>
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>
                </Route>
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Parolni o‘zgartirish')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Joriy parol *'), {
      target: { value: 'Admin123!' },
    });
    fireEvent.change(screen.getByLabelText('Yangi parol *'), {
      target: { value: 'NewAdmin456!' },
    });
    fireEvent.change(screen.getByLabelText('Yangi parolni tasdiqlash *'), {
      target: { value: 'NewAdmin456!' },
    });

    // First "Saqlash" button belongs to password change card
    const saveButtons = screen.getAllByRole('button', { name: 'Saqlash' });
    fireEvent.click(saveButtons[0]!);

    // Redirects to /login after session invalidation
    expect(await screen.findByRole('heading', { name: 'Xush kelibsiz' })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();

    // Old password rejected, new password accepted
    await expect(loginApi({ phone: '+998901000001', password: 'Admin123!' })).rejects.toMatchObject(
      { status: 401 },
    );

    const reLogin = await loginApi({ phone: '+998901000001', password: 'NewAdmin456!' });
    expect(reLogin.user.role).toBe('ADMIN');
  });

  it('clears query cache and memory token on logout so user state does not leak', async () => {
    const admin = mockDb.users.find((u) => u.role === 'ADMIN')!;
    setAccessToken(issueMockToken(admin.id));

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(['admin', admin.id, 'dashboard'], { secret: true });

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <CacheSpy />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Dilshod')).toBeInTheDocument();
    expect(queryClient.getQueryData(['admin', admin.id, 'dashboard'])).toEqual({ secret: true });

    fireEvent.click(screen.getByRole('button', { name: 'Chiqish' }));

    await waitFor(() => {
      expect(screen.getByTestId('current-user')).toHaveTextContent('none');
      expect(getAccessToken()).toBeNull();
      expect(queryClient.getQueryData(['admin', admin.id, 'dashboard'])).toBeUndefined();
    });
  });
});
