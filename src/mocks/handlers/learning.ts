import { delay, http, HttpResponse } from 'msw';
import {
  authenticateRequest,
  getAccessibleLessonsForUser,
  mockDb,
  syncUserAccessCounts,
} from '../db';

export const learningHandlers = [
  http.get('/api/learning/categories', async ({ request }) => {
    await delay(100);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.status === 'BLOCKED') {
      return HttpResponse.json(
        { code: 'ACCOUNT_BLOCKED', message: 'Hisobingiz bloklangan.' },
        { status: 403 },
      );
    }

    const accessibleLessons = getAccessibleLessonsForUser(user.id);
    const items = mockDb.categories
      .filter((cat) => cat.isPublished)
      .map((cat) => {
        const catLessons = accessibleLessons.filter((l) => l.categoryId === cat.id);
        if (catLessons.length === 0) {
          return null;
        }

        const totalDurationSeconds = catLessons.reduce((sum, l) => sum + l.durationSeconds, 0);
        let completedLessonsCount = 0;
        let progressSum = 0;

        for (const lesson of catLessons) {
          const prog = mockDb.progress.get(`${user.id}:${lesson.id}`);
          if (prog?.completed) {
            completedLessonsCount += 1;
            progressSum += 1;
          } else if (prog && prog.durationSeconds > 0) {
            progressSum += Math.min(1, prog.positionSeconds / prog.durationSeconds);
          }
        }

        const progressPercent = Math.round((progressSum / catLessons.length) * 100);

        return {
          id: cat.id,
          title: cat.title,
          description: cat.description,
          coverImageUrl: cat.coverImageUrl,
          accessibleLessonsCount: catLessons.length,
          completedLessonsCount,
          totalDurationSeconds,
          progressPercent,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return HttpResponse.json({ items });
  }),

  http.get('/api/learning/categories/:categoryId', async ({ request, params }) => {
    await delay(90);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.status === 'BLOCKED') {
      return HttpResponse.json(
        { code: 'ACCOUNT_BLOCKED', message: 'Hisobingiz bloklangan.' },
        { status: 403 },
      );
    }

    const categoryId = String(params['categoryId']);
    const category = mockDb.categories.find((c) => c.id === categoryId && c.isPublished);
    const accessibleLessons = getAccessibleLessonsForUser(user.id)
      .filter((l) => l.categoryId === categoryId)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    // Do not leak category title/existence if user has zero access
    if (!category || accessibleLessons.length === 0) {
      return HttpResponse.json(
        {
          code: 'RESOURCE_NOT_FOUND',
          message: 'So‘ralgan bo‘lim topilmadi yoki sizga ruxsat berilmagan.',
        },
        { status: 404 },
      );
    }

    const totalDurationSeconds = accessibleLessons.reduce((sum, l) => sum + l.durationSeconds, 0);

    return HttpResponse.json({
      category: {
        id: category.id,
        title: category.title,
        description: category.description,
        accessibleLessonsCount: accessibleLessons.length,
        totalDurationSeconds,
      },
      lessons: accessibleLessons.map((lesson) => {
        const prog = mockDb.progress.get(`${user.id}:${lesson.id}`);
        return {
          id: lesson.id,
          categoryId: lesson.categoryId,
          title: lesson.title,
          description: lesson.description,
          durationSeconds: lesson.durationSeconds,
          thumbnailUrl: lesson.thumbnailUrl,
          sortOrder: lesson.sortOrder,
          progress: prog
            ? {
                positionSeconds: prog.positionSeconds,
                durationSeconds: prog.durationSeconds,
                completed: prog.completed,
              }
            : null,
        };
      }),
    });
  }),

  http.get('/api/learning/profile', async ({ request }) => {
    await delay(70);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }

    syncUserAccessCounts(user.id);
    return HttpResponse.json({
      profile: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        status: user.status,
        assignedLessonsCount: user.assignedLessonsCount,
        assignedCategoriesCount: user.assignedCategoriesCount,
      },
    });
  }),
];
