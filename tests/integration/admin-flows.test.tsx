import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AdminLayout } from '@/app/layouts/admin-layout';
import { RequireAuth } from '@/app/router/route-guards';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import { issueMockToken, mockDb } from '@/mocks/db';
import AdminCategoriesPage from '@/pages/admin/categories-page';
import AdminCategoryDetailPage from '@/pages/admin/category-detail-page';
import AdminDashboardPage from '@/pages/admin/dashboard-page';
import AdminUsersPage from '@/pages/admin/users-page';
import LoginPage from '@/pages/auth/login-page';
import { setAccessToken } from '@/shared/api/token-store';
import { ToastProvider } from '@/shared/ui';

function renderTestApp(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/admin" element={<RequireAuth allowedRoles={['ADMIN']} />}>
                <Route element={<AdminLayout />}>
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="categories/:categoryId" element={<AdminCategoryDetailPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                </Route>
              </Route>
              <Route path="/learning" element={<div>User Learning Portal</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function signInMockAdmin() {
  const admin = mockDb.users.find((u) => u.role === 'ADMIN');
  if (!admin) throw new Error('Mock admin missing');
  setAccessToken(issueMockToken(admin.id));
}

describe('MSW Integration Flows (Phases 2, 3, 4, 6)', () => {
  it('logs in ADMIN via /login and loads dashboard statistics from MSW', async () => {
    renderTestApp('/login');

    const phoneInput = await screen.findByLabelText('Telefon raqami');
    const passwordInput = screen.getByLabelText('Parol');

    fireEvent.change(phoneInput, { target: { value: '+998 90 100 00 01' } });
    fireEvent.change(passwordInput, { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirish' }));

    expect(await screen.findByText('Platforma holati')).toBeInTheDocument();
    expect(await screen.findByText('Jami foydalanuvchilar')).toBeInTheDocument();
    expect(screen.getByText('Video processing holatlari')).toBeInTheDocument();
    expect(screen.getByText('Storage usage')).toBeInTheDocument();
  });

  it('creates a category on /admin/categories via MSW', async () => {
    signInMockAdmin();
    renderTestApp('/admin/categories');

    expect(await screen.findByText('Oyoq massaji')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Yangi bo‘lim/i }));
    fireEvent.change(screen.getByLabelText('Bo‘lim nomi *'), {
      target: { value: 'Yuz va bosh massaji' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Saqlash' }));

    expect(await screen.findByText('Yuz va bosh massaji')).toBeInTheDocument();
  });

  it('uploads a lesson and reorders lessons inside /admin/categories/:categoryId via MSW', async () => {
    signInMockAdmin();
    renderTestApp('/admin/categories/cat-1');

    expect(await screen.findByText('Oyoq panjasi massaji asoslari')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Video qo‘shish/i }));
    fireEvent.change(screen.getByLabelText('Video nomi *'), {
      target: { value: 'Yakuniy oyoq relaksatsiyasi' },
    });

    const fileInput = screen.getByLabelText('Video faylini tanlash') as HTMLInputElement;
    const videoFile = new File([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])], 'yakuniy.webm', {
      type: 'video/webm',
    });
    fireEvent.change(fileInput, { target: { files: [videoFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Yuklashni boshlash' }));

    expect(await screen.findByText('100% (Tayyor)', {}, { timeout: 8000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yopish' }));

    expect(
      await screen.findByRole('heading', { name: 'Yakuniy oyoq relaksatsiyasi' }),
    ).toBeInTheDocument();

    // Reorder second lesson up
    const moveUpBtn = screen.getByRole('button', {
      name: 'Tovon va axill payi texnikasi ni yuqoriga siljitish',
    });
    fireEvent.click(moveUpBtn);

    await waitFor(() => {
      const cat1Lessons = mockDb.lessons
        .filter((l) => l.categoryId === 'cat-1')
        .sort((a, b) => a.sortOrder - b.sortOrder);
      expect(cat1Lessons[0]?.title).toBe('Tovon va axill payi texnikasi');
    });
  }, 12_000);

  it('supports server-side pagination and user creation with one-time credentials dialog', async () => {
    signInMockAdmin();
    renderTestApp('/admin/users');

    expect(await screen.findByText(/Jami 12 ta foydalanuvchi/)).toBeInTheDocument();
    expect(screen.getByText(/Sahifa 1 \/ 2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Keyingi/i }));
    expect(await screen.findByText(/Sahifa 2 \/ 2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Foydalanuvchi qo‘shish/i }));
    fireEvent.change(screen.getByLabelText('Ism *'), { target: { value: 'Kamola' } });
    fireEvent.change(screen.getByLabelText('Familiya *'), { target: { value: 'Akbarova' } });
    fireEvent.change(screen.getByLabelText('Telefon raqami *'), {
      target: { value: '909998877' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Parol yaratish' }));
    fireEvent.click(screen.getByRole('button', { name: 'Saqlash' }));

    expect(await screen.findByText('Foydalanuvchi muvaffaqiyatli yaratildi')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Darslik biriktirish' })).toBeInTheDocument();
  });
});
