import { delay, http, HttpResponse } from 'msw';
import {
  authenticateRequest,
  mockDb,
  pushActivity,
  stripPassword,
  syncUserAccessCounts,
  type MockUserEntry,
} from '../db';

interface CreateUserBody {
  firstName?: string;
  lastName?: string;
  phone?: string;
  password?: string;
}

interface UpdateUserBody {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export const userHandlers = [
  http.get('/api/admin/users', async ({ request }) => {
    await delay(100);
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

    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
    const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit') ?? '8') || 8));
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status') ?? 'ALL';
    const accessMode = url.searchParams.get('accessMode') ?? 'ALL_MODES';

    // Sync access counts before sorting & filtering
    for (const u of mockDb.users) {
      syncUserAccessCounts(u.id);
    }

    // Show non-admin learners or all users sorted newest first
    let filtered = [...mockDb.users].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    if (search) {
      filtered = filtered.filter((u) => {
        const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
        return (
          u.firstName.toLowerCase().includes(search) ||
          u.lastName.toLowerCase().includes(search) ||
          fullName.includes(search) ||
          u.phone.toLowerCase().includes(search)
        );
      });
    }

    if (status === 'ACTIVE' || status === 'BLOCKED') {
      filtered = filtered.filter((u) => u.status === status);
    }

    if (accessMode === 'ALL' || accessMode === 'SELECTED') {
      filtered = filtered.filter((u) => u.accessMode === accessMode);
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit).map(stripPassword);

    return HttpResponse.json({
      items,
      meta: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    });
  }),

  http.get('/api/admin/users/:userId', async ({ request, params }) => {
    await delay(80);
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

    const target = mockDb.users.find((u) => u.id === params['userId']);
    if (!target) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }

    syncUserAccessCounts(target.id);
    return HttpResponse.json(stripPassword(target));
  }),

  http.post('/api/admin/users', async ({ request }) => {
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

    const body = (await request.json().catch(() => ({}))) as CreateUserBody;
    const firstName = body.firstName?.trim() ?? '';
    const lastName = body.lastName?.trim() ?? '';
    const phone = body.phone?.trim() ?? '';
    const password = body.password ?? '';

    if (!firstName || !lastName || !phone || password.length < 8) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Barcha majburiy maydonlarni to‘g‘ri to‘ldiring.',
        },
        { status: 422 },
      );
    }

    if (mockDb.users.some((u) => u.phone === phone)) {
      return HttpResponse.json(
        {
          code: 'PHONE_ALREADY_EXISTS',
          message: 'Bu telefon raqami bilan foydalanuvchi allaqachon mavjud.',
          fieldErrors: { phone: 'Bu telefon raqami band' },
        },
        { status: 409 },
      );
    }

    const created: MockUserEntry = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      firstName,
      lastName,
      phone,
      password,
      role: 'USER',
      status: 'ACTIVE',
      accessMode: 'SELECTED',
      assignedCategoriesCount: 0,
      assignedLessonsCount: 0,
      createdAt: new Date().toISOString(),
    };

    mockDb.users.unshift(created);
    pushActivity(
      'USER_CREATED',
      `Yangi foydalanuvchi qo‘shildi: ${created.firstName} ${created.lastName}`,
      `${currentUser.firstName} ${currentUser.lastName}`,
    );

    return HttpResponse.json(stripPassword(created), { status: 201 });
  }),

  http.patch('/api/admin/users/:userId', async ({ request, params }) => {
    await delay(100);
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

    const target = mockDb.users.find((u) => u.id === params['userId']);
    if (!target) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as UpdateUserBody;
    if (body.phone && mockDb.users.some((u) => u.phone === body.phone && u.id !== target.id)) {
      return HttpResponse.json(
        {
          code: 'PHONE_ALREADY_EXISTS',
          message: 'Bu telefon raqami boshqa foydalanuvchiga biriktirilgan.',
          fieldErrors: { phone: 'Bu telefon raqami band' },
        },
        { status: 409 },
      );
    }

    if (body.firstName?.trim()) target.firstName = body.firstName.trim();
    if (body.lastName?.trim()) target.lastName = body.lastName.trim();
    if (body.phone?.trim()) target.phone = body.phone.trim();

    pushActivity(
      'USER_UPDATED',
      `Foydalanuvchi tahrirlandi: ${target.firstName} ${target.lastName}`,
      `${currentUser.firstName} ${currentUser.lastName}`,
    );

    syncUserAccessCounts(target.id);
    return HttpResponse.json(stripPassword(target));
  }),

  http.patch('/api/admin/users/:userId/password', async ({ request, params }) => {
    await delay(100);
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

    const target = mockDb.users.find((u) => u.id === params['userId']);
    if (!target) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as { newPassword?: string };
    if (!body.newPassword || body.newPassword.length < 8) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.',
        },
        { status: 422 },
      );
    }

    target.password = body.newPassword;
    pushActivity(
      'USER_PASSWORD_RESET',
      `Parol yangilandi: ${target.firstName} ${target.lastName}`,
      `${currentUser.firstName} ${currentUser.lastName}`,
    );

    return HttpResponse.json({ success: true });
  }),

  http.patch('/api/admin/users/:userId/status', async ({ request, params }) => {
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

    const target = mockDb.users.find((u) => u.id === params['userId']);
    if (!target) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }
    if (target.id === currentUser.id) {
      return HttpResponse.json(
        { code: 'SELF_BLOCK_FORBIDDEN', message: 'O‘z hisobingizni bloklay olmaysiz.' },
        { status: 400 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as { status?: 'ACTIVE' | 'BLOCKED' };
    target.status = body.status === 'BLOCKED' ? 'BLOCKED' : 'ACTIVE';

    pushActivity(
      target.status === 'BLOCKED' ? 'USER_BLOCKED' : 'USER_UNBLOCKED',
      `${target.firstName} ${target.lastName} — ${target.status === 'BLOCKED' ? 'bloklandi' : 'blokdan chiqarildi'}`,
      `${currentUser.firstName} ${currentUser.lastName}`,
    );

    syncUserAccessCounts(target.id);
    return HttpResponse.json(stripPassword(target));
  }),

  http.delete('/api/admin/users/:userId', async ({ request, params }) => {
    await delay(100);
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

    const idx = mockDb.users.findIndex((u) => u.id === params['userId']);
    if (idx === -1) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' },
        { status: 404 },
      );
    }

    const target = mockDb.users[idx];
    if (target?.id === currentUser.id) {
      return HttpResponse.json(
        {
          code: 'SELF_DELETE_FORBIDDEN',
          message: 'Joriy administrator hisobini o‘chirib bo‘lmaydi.',
        },
        { status: 400 },
      );
    }

    const [removed] = mockDb.users.splice(idx, 1);
    if (removed) {
      pushActivity(
        'USER_DELETED',
        `Foydalanuvchi o‘chirildi: ${removed.firstName} ${removed.lastName}`,
        `${currentUser.firstName} ${currentUser.lastName}`,
      );
    }

    return HttpResponse.json({ success: true });
  }),
];
