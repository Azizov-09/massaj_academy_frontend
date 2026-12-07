import { delay, http, HttpResponse } from 'msw';
import { authenticateRequest, mockDb, pushActivity } from '../db';

export const settingsHandlers = [
  http.get('/api/admin/settings', async ({ request }) => {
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

    return HttpResponse.json({
      profile: {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
      },
      platform: {
        platformName: mockDb.platformSettings.platformName,
      },
    });
  }),

  http.patch('/api/admin/settings/password', async ({ request }) => {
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

    const body = (await request.json().catch(() => ({}))) as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!body.currentPassword || body.currentPassword !== user.password) {
      return HttpResponse.json(
        {
          code: 'INVALID_CURRENT_PASSWORD',
          message: 'Joriy parol noto‘g‘ri kiritildi.',
          fieldErrors: { currentPassword: 'Joriy parol noto‘g‘ri' },
        },
        { status: 400 },
      );
    }

    if (!body.newPassword || body.newPassword.length < 8) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.',
        },
        { status: 422 },
      );
    }

    user.password = body.newPassword;

    // Invalidate all active tokens and refresh session for this admin
    for (const [token, tokenUserId] of mockDb.validTokens.entries()) {
      if (tokenUserId === user.id) {
        mockDb.validTokens.delete(token);
      }
    }
    if (mockDb.activeRefreshUserId === user.id) {
      mockDb.activeRefreshUserId = null;
    }

    pushActivity(
      'ADMIN_PASSWORD_CHANGED',
      'Administrator paroli yangilandi',
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json({
      success: true,
      sessionInvalidated: true,
    });
  }),

  http.patch('/api/admin/settings/platform', async ({ request }) => {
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

    const body = (await request.json().catch(() => ({}))) as { platformName?: string };
    const name = body.platformName?.trim() ?? '';
    if (name.length < 2) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Platforma nomi kamida 2 ta belgidan iborat bo‘lishi kerak.',
        },
        { status: 422 },
      );
    }

    mockDb.platformSettings.platformName = name;
    pushActivity(
      'PLATFORM_SETTINGS_UPDATED',
      `Platforma nomi yangilandi: ${name}`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json({
      platform: {
        platformName: mockDb.platformSettings.platformName,
      },
    });
  }),
];
