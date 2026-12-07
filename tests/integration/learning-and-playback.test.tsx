import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LearningLayout } from '@/app/layouts/learning-layout';
import { RequireAuth } from '@/app/router/route-guards';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import {
  getLessonForPlayerApi,
  requestPlaybackSessionApi,
  saveLessonProgressApi,
} from '@/features/video-playback/api/playback-api';
import { issueMockToken, mockDb } from '@/mocks/db';
import { server } from '@/mocks/server';
import LearningCategoryPage from '@/pages/learning/learning-category-page';
import LearningHomePage from '@/pages/learning/learning-home-page';
import LessonPlayerPage from '@/pages/learning/lesson-player-page';
import UserProfilePage from '@/pages/learning/user-profile-page';
import { httpClient } from '@/shared/api/http-client';
import { setAccessToken } from '@/shared/api/token-store';
import { ToastProvider } from '@/shared/ui';

function renderUserPortal(initialPath: string, userId = 'usr-user-1') {
  const user = mockDb.users.find((u) => u.id === userId);
  if (!user) throw new Error('User missing');
  setAccessToken(issueMockToken(user.id));

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route element={<RequireAuth allowedRoles={['USER']} />}>
                <Route element={<LearningLayout />}>
                  <Route path="/learning" element={<LearningHomePage />} />
                  <Route
                    path="/learning/categories/:categoryId"
                    element={<LearningCategoryPage />}
                  />
                  <Route path="/learning/lessons/:lessonId" element={<LessonPlayerPage />} />
                  <Route path="/profile" element={<UserProfilePage />} />
                </Route>
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('User Learning Portal, Protected Playback & Read-Only Profile (MSW)', () => {
  it('filters USER dashboard and category detail to permitted PUBLISHED+READY lessons only', async () => {
    renderUserPortal('/learning', 'usr-user-1');

    expect(await screen.findByText('Assalomu alaykum, Madina!')).toBeInTheDocument();
    expect(await screen.findByText('Oyoq massaji')).toBeInTheDocument();
    expect(screen.getByText('Qo‘l va bilak massaji')).toBeInTheDocument();

    expect(screen.queryByText('Bel va umurtqa massaji')).not.toBeInTheDocument();
    expect(screen.queryByText('Bo‘yin va yelka massaji')).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /Darsliklarni ko‘rish/i })[0]!);
    expect(await screen.findByText('Oyoq panjasi massaji asoslari')).toBeInTheDocument();
    expect(screen.queryByText('Oyoq bo‘g‘imlari mobilizatsiyasi')).not.toBeInTheDocument();
  });

  it('blocks unauthorized direct lesson URL without revealing lesson title and rejects API requests', async () => {
    renderUserPortal('/learning/lessons/les-301', 'usr-user-1');

    expect(await screen.findByText('Videodars mavjud emas')).toBeInTheDocument();
    expect(screen.queryByText('Bel massaji asoslari va xavfsizlik')).not.toBeInTheDocument();

    await expect(getLessonForPlayerApi('les-301')).rejects.toMatchObject({ status: 404 });
    await expect(requestPlaybackSessionApi('les-301')).rejects.toMatchObject({ status: 404 });
    await expect(getLessonForPlayerApi('les-401')).rejects.toMatchObject({ status: 404 });
  });

  it('rejects playback renewal when permission is revoked and handles playback retry on network error', async () => {
    const learner = mockDb.users.find((u) => u.id === 'usr-user-1')!;
    setAccessToken(issueMockToken(learner.id));

    const session = await requestPlaybackSessionApi('les-101');
    expect(session.streamUrl).toContain('/api/v1/playback/les-101');

    mockDb.permissions.set('usr-user-1', {
      mode: 'SELECTED',
      categoryIds: [],
      lessonIds: [],
      version: 2,
    });

    await expect(requestPlaybackSessionApi('les-101')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });

    mockDb.permissions.set('usr-user-1', {
      mode: 'SELECTED',
      categoryIds: ['cat-1'],
      lessonIds: [],
      version: 3,
    });

    let failFirst = true;
    server.use(
      http.post('*/api/v1/learning/lessons/les-101/playback', () => {
        if (failFirst) {
          failFirst = false;
          return HttpResponse.json({ message: 'Tarmoq xatoligi' }, { status: 500 });
        }
        return HttpResponse.json({
          data: {
            url: '/api/v1/playback/les-101/master.m3u8?token=retry',
            expiresIn: 120,
          },
          meta: {},
        });
      }),
    );

    renderUserPortal('/learning/lessons/les-101', 'usr-user-1');

    const retryBtn = await screen.findByRole('button', { name: 'Qayta urinish' });
    fireEvent.click(retryBtn);

    expect(
      await screen.findByRole('heading', { name: 'Oyoq panjasi massaji asoslari' }),
    ).toBeInTheDocument();
  });

  it('persists resume progress and saves progress updates via API', async () => {
    const learner = mockDb.users.find((u) => u.id === 'usr-user-1')!;
    setAccessToken(issueMockToken(learner.id));

    const detail = await getLessonForPlayerApi('les-101');
    expect(detail.progress[0]?.watchedSeconds).toBe(245);

    const updated = await saveLessonProgressApi('les-101', 500);
    expect(updated.watchedSeconds).toBe(500);
    expect(mockDb.progress.get('usr-user-1:les-101')?.positionSeconds).toBe(500);
  });

  it('renders read-only USER profile with zero edit/password actions and blocks admin endpoints', async () => {
    renderUserPortal('/profile', 'usr-user-1');

    expect(await screen.findByText('+998 90 200 00 01')).toBeInTheDocument();
    expect(screen.getAllByText('Madina Rasulova').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /tahrirlash/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /parol/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /o‘chirish/i })).not.toBeInTheDocument();

    await expect(httpClient.get('/admin/users')).rejects.toMatchObject({ status: 403 });
    await expect(httpClient.get('/admin/settings')).rejects.toMatchObject({ status: 403 });
    await expect(httpClient.post('/admin/categories', { title: 'Test' })).rejects.toMatchObject({
      status: 403,
    });
  });
});
