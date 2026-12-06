import { delay, http, HttpResponse } from 'msw';
import type { Category } from '@/entities/category/model/types';
import { authenticateRequest, mockDb, pushActivity, syncCategoryLessonCounts } from '../db';

interface CategoryBody {
  title?: string;
  description?: string | null;
  coverImageUrl?: string | null;
  isPublished?: boolean;
}

export const categoryHandlers = [
  http.get('/api/admin/categories', async ({ request }) => {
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

    syncCategoryLessonCounts();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status') ?? 'ALL';

    let items = [...mockDb.categories];
    if (search) {
      items = items.filter(
        (c) =>
          c.title.toLowerCase().includes(search) ||
          (c.description?.toLowerCase().includes(search) ?? false),
      );
    }
    if (status === 'PUBLISHED') {
      items = items.filter((c) => c.isPublished);
    } else if (status === 'DRAFT') {
      items = items.filter((c) => !c.isPublished);
    }

    return HttpResponse.json({
      items,
      total: items.length,
    });
  }),

  http.get('/api/admin/categories/:categoryId', async ({ request, params }) => {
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

    syncCategoryLessonCounts();
    const category = mockDb.categories.find((c) => c.id === params['categoryId']);
    if (!category) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Bo‘lim topilmadi.' },
        { status: 404 },
      );
    }

    const lessons = mockDb.lessons
      .filter((l) => l.categoryId === category.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return HttpResponse.json({ category, lessons });
  }),

  http.post('/api/admin/categories', async ({ request }) => {
    await delay(120);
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

    const body = (await request.json().catch(() => ({}))) as CategoryBody;
    const title = body.title?.trim() ?? '';
    if (!title) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Bo‘lim nomi kiritilishi shart.',
          fieldErrors: { title: 'Bo‘lim nomi majburiy' },
        },
        { status: 422 },
      );
    }

    const now = new Date().toISOString();
    const created: Category = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      description: body.description?.trim() || null,
      coverImageUrl: body.coverImageUrl?.trim() || null,
      isPublished: Boolean(body.isPublished),
      lessonsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    mockDb.categories.unshift(created);
    pushActivity(
      'CATEGORY_CREATED',
      `Yangi bo‘lim qo‘shildi: ${created.title}`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/admin/categories/:categoryId', async ({ request, params }) => {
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

    const body = (await request.json().catch(() => ({}))) as CategoryBody;
    if (body.title !== undefined) {
      const nextTitle = body.title.trim();
      if (!nextTitle) {
        return HttpResponse.json(
          { code: 'VALIDATION_ERROR', message: 'Bo‘lim nomi bo‘sh bo‘lishi mumkin emas.' },
          { status: 422 },
        );
      }
      category.title = nextTitle;
    }
    if (body.description !== undefined) {
      category.description = body.description?.trim() || null;
    }
    if (body.coverImageUrl !== undefined) {
      category.coverImageUrl = body.coverImageUrl?.trim() || null;
    }
    category.updatedAt = new Date().toISOString();

    pushActivity(
      'CATEGORY_UPDATED',
      `Bo‘lim tahrirlandi: ${category.title}`,
      `${user.firstName} ${user.lastName}`,
    );
    return HttpResponse.json(category);
  }),

  http.patch('/api/admin/categories/:categoryId/publish', async ({ request, params }) => {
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

    const category = mockDb.categories.find((c) => c.id === params['categoryId']);
    if (!category) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Bo‘lim topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as { isPublished?: boolean };
    category.isPublished = Boolean(body.isPublished);
    category.updatedAt = new Date().toISOString();

    pushActivity(
      category.isPublished ? 'CATEGORY_PUBLISHED' : 'CATEGORY_UNPUBLISHED',
      `${category.title} — ${category.isPublished ? 'nashr qilindi' : 'qoralamaga qaytarildi'}`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json(category);
  }),

  http.delete('/api/admin/categories/:categoryId', async ({ request, params }) => {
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

    const idx = mockDb.categories.findIndex((c) => c.id === params['categoryId']);
    if (idx === -1) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Bo‘lim topilmadi.' },
        { status: 404 },
      );
    }

    const [removed] = mockDb.categories.splice(idx, 1);
    mockDb.lessons = mockDb.lessons.filter((l) => l.categoryId !== params['categoryId']);
    if (removed) {
      pushActivity(
        'CATEGORY_DELETED',
        `Bo‘lim o‘chirildi: ${removed.title}`,
        `${user.firstName} ${user.lastName}`,
      );
    }

    return HttpResponse.json({ success: true });
  }),
];
