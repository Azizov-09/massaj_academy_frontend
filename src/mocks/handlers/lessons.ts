import { delay, http, HttpResponse } from 'msw';
import type { Lesson, VideoProcessingStatus } from '@/entities/lesson/model/types';
import { authenticateRequest, mockDb, pushActivity, syncCategoryLessonCounts } from '../db';

interface LessonBody {
  title?: string;
  description?: string | null;
  durationSeconds?: number;
  thumbnailUrl?: string | null;
  isPublished?: boolean;
  processingStatus?: VideoProcessingStatus;
}

export const lessonHandlers = [
  http.post('/api/admin/categories/:categoryId/lessons', async ({ request, params }) => {
    await delay(110);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.role !== 'ADMIN') {
      return HttpResponse.json(
        { code: 'FORBIDDEN', message: 'Ruxsat berilmagan.' },
        { status: 403 },
      );
    }

    const category = mockDb.categories.find((c) => c.id === params['categoryId']);
    if (!category) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Bo‘lim topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as LessonBody;
    const title = body.title?.trim() ?? '';
    if (!title) {
      return HttpResponse.json(
        { code: 'VALIDATION_ERROR', message: 'Video nomi majburiy.' },
        { status: 422 },
      );
    }

    const existingInCat = mockDb.lessons.filter((l) => l.categoryId === category.id);
    const maxOrder = existingInCat.reduce((max, l) => Math.max(max, l.sortOrder), 0);
    const processingStatus: VideoProcessingStatus = body.processingStatus ?? 'READY';
    const isPublished = processingStatus === 'READY' ? Boolean(body.isPublished) : false;

    const now = new Date().toISOString();
    const created: Lesson = {
      id: `les-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      categoryId: category.id,
      title,
      description: body.description?.trim() || null,
      durationSeconds: Math.max(30, Number(body.durationSeconds) || 600),
      thumbnailUrl: body.thumbnailUrl?.trim() || null,
      isPublished,
      processingStatus,
      sortOrder: maxOrder + 1,
      sizeBytes: 820_000_000,
      createdAt: now,
      updatedAt: now,
    };

    mockDb.lessons.push(created);
    syncCategoryLessonCounts();
    pushActivity(
      'LESSON_CREATED',
      `Yangi videodars qo‘shildi: ${created.title}`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/admin/lessons/:lessonId', async ({ request, params }) => {
    await delay(100);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.role !== 'ADMIN') {
      return HttpResponse.json(
        { code: 'FORBIDDEN', message: 'Ruxsat berilmagan.' },
        { status: 403 },
      );
    }

    const lesson = mockDb.lessons.find((l) => l.id === params['lessonId']);
    if (!lesson) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Videodars topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as LessonBody;
    if (body.title !== undefined) {
      const nextTitle = body.title.trim();
      if (!nextTitle) {
        return HttpResponse.json(
          { code: 'VALIDATION_ERROR', message: 'Video nomi bo‘sh bo‘lishi mumkin emas.' },
          { status: 422 },
        );
      }
      lesson.title = nextTitle;
    }
    if (body.description !== undefined) {
      lesson.description = body.description?.trim() || null;
    }
    if (body.durationSeconds !== undefined) {
      lesson.durationSeconds = Math.max(10, Number(body.durationSeconds) || lesson.durationSeconds);
    }
    if (body.thumbnailUrl !== undefined) {
      lesson.thumbnailUrl = body.thumbnailUrl?.trim() || null;
    }
    if (body.isPublished !== undefined) {
      if (body.isPublished && lesson.processingStatus !== 'READY') {
        return HttpResponse.json(
          { code: 'LESSON_NOT_READY', message: 'Video tayyor bo‘lmaguncha nashr qilib bo‘lmaydi.' },
          { status: 400 },
        );
      }
      lesson.isPublished = body.isPublished;
    }
    lesson.updatedAt = new Date().toISOString();

    pushActivity(
      'LESSON_UPDATED',
      `Videodars tahrirlandi: ${lesson.title}`,
      `${user.firstName} ${user.lastName}`,
    );
    return HttpResponse.json(lesson);
  }),

  http.patch('/api/admin/lessons/:lessonId/publish', async ({ request, params }) => {
    await delay(80);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.role !== 'ADMIN') {
      return HttpResponse.json(
        { code: 'FORBIDDEN', message: 'Ruxsat berilmagan.' },
        { status: 403 },
      );
    }

    const lesson = mockDb.lessons.find((l) => l.id === params['lessonId']);
    if (!lesson) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Videodars topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as { isPublished?: boolean };
    const nextPublished = Boolean(body.isPublished);
    if (nextPublished && lesson.processingStatus !== 'READY') {
      return HttpResponse.json(
        { code: 'LESSON_NOT_READY', message: 'Video tayyor bo‘lmaguncha nashr qilib bo‘lmaydi.' },
        { status: 400 },
      );
    }

    lesson.isPublished = nextPublished;
    lesson.updatedAt = new Date().toISOString();
    pushActivity(
      nextPublished ? 'LESSON_PUBLISHED' : 'LESSON_UNPUBLISHED',
      `${lesson.title} — ${nextPublished ? 'nashr qilindi' : 'qoralamaga qaytarildi'}`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json(lesson);
  }),

  http.delete('/api/admin/lessons/:lessonId', async ({ request, params }) => {
    await delay(90);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.role !== 'ADMIN') {
      return HttpResponse.json(
        { code: 'FORBIDDEN', message: 'Ruxsat berilmagan.' },
        { status: 403 },
      );
    }

    const idx = mockDb.lessons.findIndex((l) => l.id === params['lessonId']);
    if (idx === -1) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Videodars topilmadi.' },
        { status: 404 },
      );
    }

    const [removed] = mockDb.lessons.splice(idx, 1);
    if (removed) {
      const remaining = mockDb.lessons
        .filter((l) => l.categoryId === removed.categoryId)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      remaining.forEach((item, index) => {
        item.sortOrder = index + 1;
      });
      pushActivity(
        'LESSON_DELETED',
        `Videodars o‘chirildi: ${removed.title}`,
        `${user.firstName} ${user.lastName}`,
      );
    }
    syncCategoryLessonCounts();

    return HttpResponse.json({ success: true });
  }),

  http.patch('/api/admin/categories/:categoryId/lessons/reorder', async ({ request, params }) => {
    await delay(100);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }
    if (user.role !== 'ADMIN') {
      return HttpResponse.json(
        { code: 'FORBIDDEN', message: 'Ruxsat berilmagan.' },
        { status: 403 },
      );
    }

    const category = mockDb.categories.find((c) => c.id === params['categoryId']);
    if (!category) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Bo‘lim topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as { lessonIds?: string[] };
    const lessonIds = body.lessonIds ?? [];
    const categoryLessons = mockDb.lessons.filter((l) => l.categoryId === category.id);

    lessonIds.forEach((id, index) => {
      const target = categoryLessons.find((l) => l.id === id);
      if (target) {
        target.sortOrder = index + 1;
        target.updatedAt = new Date().toISOString();
      }
    });

    const sorted = categoryLessons.sort((a, b) => a.sortOrder - b.sortOrder);
    pushActivity(
      'LESSONS_REORDERED',
      `${category.title} bo‘limidagi darslar tartibi yangilandi`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json({ lessons: sorted });
  }),
];
