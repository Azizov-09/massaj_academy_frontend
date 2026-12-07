import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AdminLayout } from '@/app/layouts/admin-layout';
import { RequireAuth } from '@/app/router/route-guards';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import { getUserAccessRecord, issueMockToken, mockDb } from '@/mocks/db';
import AdminUserAccessPage from '@/pages/admin/user-access-page';
import { setAccessToken } from '@/shared/api/token-store';
import { ToastProvider } from '@/shared/ui';

function renderAccessPage(userId = 'usr-user-1') {
  const admin = mockDb.users.find((u) => u.role === 'ADMIN');
  if (!admin) throw new Error('Admin missing');
  setAccessToken(issueMockToken(admin.id));

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[`/admin/users/${userId}/access`]}>
            <Routes>
              <Route path="/admin" element={<RequireAuth allowedRoles={['ADMIN']} />}>
                <Route element={<AdminLayout />}>
                  <Route path="users/:userId/access" element={<AdminUserAccessPage />} />
                </Route>
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Granular Permission Management Integration (MSW)', () => {
  it('saves permissions and restores them on reload', async () => {
    const view1 = renderAccessPage('usr-user-1');

    expect(await screen.findByText('Madina Rasulova')).toBeInTheDocument();

    // Grant entire Bel va umurtqa massaji category
    fireEvent.click(
      screen.getByRole('button', { name: 'Bel va umurtqa massaji bo‘limini tanlash' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /O‘zgarishlarni saqlash/i }));

    expect(await screen.findByText('Ruxsatlar saqlandi')).toBeInTheDocument();
    view1.unmount();

    // Reload page cleanly with a fresh QueryClient
    renderAccessPage('usr-user-1');
    expect(await screen.findByText('Madina Rasulova')).toBeInTheDocument();

    const saved = getUserAccessRecord('usr-user-1');
    expect(saved.categoryIds).toContain('cat-3');
    expect(saved.version).toBe(2);
  });

  it('warns and converts CATEGORY grant to individual lessons when unchecking a single lesson', async () => {
    renderAccessPage('usr-user-1');

    expect(await screen.findByText('Oyoq panjasi massaji asoslari')).toBeInTheDocument();

    // usr-user-1 starts with categoryIds: ['cat-1']. Clicking a lesson inside cat-1 triggers split warning
    fireEvent.click(screen.getByText('Oyoq panjasi massaji asoslari'));

    expect(await screen.findByText('Bo‘lim ruxsatini ajratish')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ha, individual ruxsatga o‘tkazish/i }));

    fireEvent.click(screen.getByRole('button', { name: /O‘zgarishlarni saqlash/i }));
    expect(await screen.findByText('Ruxsatlar saqlandi')).toBeInTheDocument();

    const saved = getUserAccessRecord('usr-user-1');
    expect(saved.categoryIds).not.toContain('cat-1');
    expect(saved.lessonIds).not.toContain('les-101');
    expect(saved.lessonIds).toContain('les-102');
  });

  it('handles permission version conflict (409) and allows keeping local changes', async () => {
    renderAccessPage('usr-user-1');

    expect(await screen.findByText('Madina Rasulova')).toBeInTheDocument();

    // Simulate concurrent server version bump while admin is editing
    const current = getUserAccessRecord('usr-user-1');
    mockDb.permissions.set('usr-user-1', { ...current, version: current.version + 1 });

    fireEvent.click(
      screen.getByRole('button', { name: 'Bel va umurtqa massaji bo‘limini tanlash' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /O‘zgarishlarni saqlash/i }));

    expect(await screen.findByText('Ruxsatlar versiyasi ziddiyati (Conflict)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /O‘z o‘zgarishimni saqlab qolish/i }));

    await waitFor(() => {
      expect(getUserAccessRecord('usr-user-1').categoryIds).toContain('cat-3');
      expect(getUserAccessRecord('usr-user-1').version).toBe(3);
    });
  });
});
