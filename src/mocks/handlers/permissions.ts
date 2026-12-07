import { delay, http, HttpResponse } from 'msw';
import type { UserAccess } from '@/entities/permission/model/types';
import {
  authenticateRequest,
  getUserAccessRecord,
  mockDb,
  pushActivity,
  stripPassword,
  syncUserAccessCounts,
} from '../db';

export const permissionHandlers = [
  http.get('/api/admin/users/:userId/access', async ({ request, params }) => {
    await delay(90);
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

    const targetUserId = String(params['userId']);
    const targetUser = mockDb.users.find((u) => u.id === targetUserId);
    if (!targetUser) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }

    syncUserAccessCounts(targetUserId);
    const access = getUserAccessRecord(targetUserId);

    const tree = mockDb.categories.map((cat) => ({
      id: cat.id,
      title: cat.title,
      isPublished: cat.isPublished,
      lessons: mockDb.lessons
        .filter((l) => l.categoryId === cat.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((l) => ({
          id: l.id,
          categoryId: l.categoryId,
          title: l.title,
          isPublished: l.isPublished,
          processingStatus: l.processingStatus,
          durationSeconds: l.durationSeconds,
          sortOrder: l.sortOrder,
        })),
    }));

    return HttpResponse.json({
      user: stripPassword(targetUser),
      access,
      tree,
    });
  }),

  http.put('/api/admin/users/:userId/access', async ({ request, params }) => {
    await delay(110);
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

    const targetUserId = String(params['userId']);
    const targetUser = mockDb.users.find((u) => u.id === targetUserId);
    if (!targetUser) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as Partial<UserAccess>;
    const existing = getUserAccessRecord(targetUserId);

    if (typeof body.version !== 'number' || body.version !== existing.version) {
      return HttpResponse.json(
        {
          code: 'VERSION_CONFLICT',
          message:
            'Ruxsatlar boshqa administrator tomonidan yangilangan. Iltimos, ma’lumotlarni yangilang yoki o‘zgarishlaringizni tasdiqlang.',
          currentAccess: existing,
        },
        { status: 409 },
      );
    }

    const mode = body.mode === 'ALL' ? 'ALL' : 'SELECTED';
    const nextAccess: UserAccess = {
      mode,
      categoryIds: mode === 'ALL' ? [] : Array.from(new Set(body.categoryIds ?? [])),
      lessonIds: mode === 'ALL' ? [] : Array.from(new Set(body.lessonIds ?? [])),
      version: existing.version + 1,
    };

    mockDb.permissions.set(targetUserId, nextAccess);
    syncUserAccessCounts(targetUserId);

    pushActivity(
      'PERMISSIONS_UPDATED',
      `Ruxsatlar yangilandi: ${targetUser.firstName} ${targetUser.lastName} (${nextAccess.mode})`,
      `${currentUser.firstName} ${currentUser.lastName}`,
    );

    return HttpResponse.json({
      user: stripPassword(targetUser),
      access: nextAccess,
    });
  }),
];
