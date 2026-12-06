import { delay, http, HttpResponse } from 'msw';
import { authenticateRequest, mockDb, stripPassword } from '../db';

const QUOTA_BYTES = 50 * 1024 * 1024 * 1024; // 50 GB

export const dashboardHandlers = [
  http.get('/api/admin/dashboard', async ({ request }) => {
    await delay(120);
    const currentUser = authenticateRequest(request);
    if (!currentUser) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (currentUser.role !== 'ADMIN') {
      return HttpResponse.json(
        { code: 'FORBIDDEN', message: 'Ruxsat berilmagan.' },
        { status: 403 },
      );
    }

    const totalUsers = mockDb.users.length;
    const activeUsers = mockDb.users.filter((u) => u.status === 'ACTIVE').length;
    const totalCategories = mockDb.categories.length;
    const totalLessons = mockDb.lessons.length;

    const processingCounts = {
      ready: mockDb.lessons.filter((l) => l.processingStatus === 'READY').length,
      processing: mockDb.lessons.filter((l) => l.processingStatus === 'PROCESSING').length,
      failed: mockDb.lessons.filter((l) => l.processingStatus === 'FAILED').length,
    };

    const usedBytes = mockDb.lessons.reduce((sum, lesson) => sum + lesson.sizeBytes, 0);

    const recentUsers = [...mockDb.users]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(stripPassword);

    const recentVideos = [...mockDb.lessons]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map((lesson) => ({
        ...lesson,
        categoryTitle:
          mockDb.categories.find((c) => c.id === lesson.categoryId)?.title ?? 'Noma’lum bo‘lim',
      }));

    return HttpResponse.json({
      stats: {
        totalUsers,
        activeUsers,
        totalCategories,
        totalLessons,
      },
      processingCounts,
      storageUsage: {
        usedBytes,
        quotaBytes: QUOTA_BYTES,
      },
      recentUsers,
      recentVideos,
      recentActivities: mockDb.activities.slice(0, 6),
    });
  }),
];
