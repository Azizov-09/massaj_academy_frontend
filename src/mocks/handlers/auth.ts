import { delay, http, HttpResponse } from 'msw';
import {
  authenticateRequest,
  issueMockToken,
  mockDb,
  toAuthUser,
} from '../db';

interface LoginBody {
  phone?: string;
  password?: string;
}

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    await delay(120);
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    const phone = body.phone?.trim() ?? '';
    const password = body.password ?? '';

    const user = mockDb.users.find((u) => u.phone === phone && u.password === password);
    if (!user) {
      return HttpResponse.json(
        {
          code: 'INVALID_CREDENTIALS',
          message: 'Telefon raqami yoki parol noto‘g‘ri.',
        },
        { status: 401 },
      );
    }

    if (user.status === 'BLOCKED') {
      return HttpResponse.json(
        {
          code: 'ACCOUNT_BLOCKED',
          message: 'Hisobingiz bloklangan. Administratorga murojaat qiling.',
        },
        { status: 403 },
      );
    }

    const accessToken = issueMockToken(user.id);
    mockDb.activeRefreshUserId = user.id;

    return HttpResponse.json({
      accessToken,
      user: toAuthUser(user),
    });
  }),

  http.post('/api/auth/refresh', async () => {
    await delay(80);
    const userId = mockDb.activeRefreshUserId;
    if (!userId) {
      return HttpResponse.json(
        {
          code: 'REFRESH_EXPIRED',
          message: 'Sessiya muddati tugagan. Qaytadan tizimga kiring.',
        },
        { status: 401 },
      );
    }

    const user = mockDb.users.find((u) => u.id === userId);
    if (!user || user.status === 'BLOCKED') {
      mockDb.activeRefreshUserId = null;
      return HttpResponse.json(
        {
          code: 'REFRESH_INVALID',
          message: 'Foydalanuvchi sessiyasi faol emas.',
        },
        { status: 401 },
      );
    }

    const accessToken = issueMockToken(user.id);
    return HttpResponse.json({
      accessToken,
      user: toAuthUser(user),
    });
  }),

  http.post('/api/auth/logout', async ({ request }) => {
    await delay(60);
    const header = request.headers.get('Authorization');
    if (header?.startsWith('Bearer ')) {
      mockDb.validTokens.delete(header.slice('Bearer '.length).trim());
    }
    mockDb.activeRefreshUserId = null;
    return HttpResponse.json({ success: true });
  }),

  http.get('/api/auth/me', async ({ request }) => {
    await delay(60);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        {
          code: 'UNAUTHORIZED',
          message: 'Avtorizatsiya talab qilinadi.',
        },
        { status: 401 },
      );
    }

    return HttpResponse.json({ user: toAuthUser(user) });
  }),
];
