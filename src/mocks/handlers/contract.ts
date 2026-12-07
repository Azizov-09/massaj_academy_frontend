// Explicit development/test simulator matching the OpenAPI contract. Production never imports this module.
import { delay, http, HttpResponse } from 'msw';
import type { MediaAsset } from '@/entities/lesson/model/types';
import { toCategory, toLesson, toMedia, toUser } from '../contract-models';
import {
  authenticateRequest,
  getAccessibleLessonsForUser,
  getUserAccessRecord,
  issueMockToken,
  mockDb,
  type MockUserEntry,
} from '../db';
import type { Category, Lesson } from '../legacy-types';

const assets = new Map<
  string,
  MediaAsset & { parts: { partNumber: number; etag: string; size: number }[]; polls: number }
>();

const now = () => new Date().toISOString();
const ok = (data: unknown, status = 200, meta: unknown = {}) =>
  HttpResponse.json({ data, meta }, { status });
const fail = (status: number, code = 'NOT_FOUND', message = 'Ma’lumot topilmadi') =>
  HttpResponse.json({ error: { code, message, requestId: crypto.randomUUID() } }, { status });

function list<T extends { title?: string; firstName?: string; lastName?: string; phone?: string }>(
  items: T[],
  url: URL,
) {
  const search = url.searchParams.get('search')?.toLowerCase();
  const filtered = search
    ? items.filter((item) =>
        [item.title, item.firstName, item.lastName, item.phone]
          .join(' ')
          .toLowerCase()
          .includes(search),
      )
    : items;
  const page = Number(url.searchParams.get('page') || 1);
  const limit = Number(url.searchParams.get('limit') || 20);
  return ok(filtered.slice((page - 1) * limit, page * limit), 200, {
    total: filtered.length,
    page,
    limit,
  });
}

export const contractHandlers = [
  http.all('*/api/*', async ({ request }) => {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');
    const method = request.method;

    if (method === 'OPTIONS') {
      return new HttpResponse(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': 'content-type,authorization,x-csrf-token',
        },
      });
    }

    const storagePart = path.match(/^\/test-storage\/([^/]+)\/(\d+)$/);
    if (storagePart) {
      const asset = assets.get(storagePart[1]!);
      if (!asset || asset.processingStatus === 'FAILED') return fail(404);
      await delay(80);
      if (asset.originalFileName.startsWith('fail-upload')) {
        return fail(500, 'UPLOAD_FAILED', 'Upload failed');
      }
      const bytes = await request.arrayBuffer();
      asset.parts.push({
        partNumber: Number(storagePart[2]),
        etag: 'test',
        size: bytes.byteLength,
      });
      return new HttpResponse(null, {
        status: 200,
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    const body: Record<string, unknown> =
      ['POST', 'PUT', 'PATCH'].includes(method) &&
      request.headers.get('content-type')?.includes('json')
        ? ((await request.json()) as Record<string, unknown>)
        : {};

    const tokens = (user: MockUserEntry) => ({
      accessToken: issueMockToken(user.id),
      expiresIn: 300,
      csrfToken: `test-csrf-${user.id}`,
    });

    if (path === '/auth/login') {
      const user = mockDb.users.find(
        (u) => u.phone === body.phone && u.password === body.password && u.status === 'ACTIVE',
      );
      if (!user) return fail(401, 'UNAUTHENTICATED', 'Invalid credentials');
      mockDb.activeRefreshUserId = user.id;
      return ok(tokens(user));
    }

    if (path === '/auth/refresh') {
      const user = mockDb.users.find(
        (u) => u.id === mockDb.activeRefreshUserId && u.status === 'ACTIVE',
      );
      const csrf = request.headers.get('X-CSRF-Token');
      if (!user || !csrf || csrf !== `test-csrf-${user.id}`) {
        return fail(401, 'UNAUTHENTICATED', 'Invalid refresh session');
      }
      return ok(tokens(user));
    }

    const user = authenticateRequest(request);
    if (!user || user.status !== 'ACTIVE') return fail(401, 'UNAUTHENTICATED', 'Unauthenticated');

    if (path === '/auth/me') return ok(toUser(user));
    if (path === '/auth/logout') {
      mockDb.activeRefreshUserId = null;
      mockDb.validTokens.clear();
      return ok({ loggedOut: true });
    }

    if (path === '/auth/change-password') {
      if (user.role !== 'ADMIN') return fail(403, 'ACCESS_DENIED', 'Access denied');
      if (body.oldPassword !== user.password) {
        return fail(403, 'ACCESS_DENIED', 'Current password is incorrect');
      }
      user.password = String(body.newPassword);
      mockDb.validTokens.clear();
      mockDb.activeRefreshUserId = null;
      return ok({ changed: true, loginRequired: true });
    }

    if (path.startsWith('/admin/') && user.role !== 'ADMIN') {
      return fail(403, 'ACCESS_DENIED', 'Access denied');
    }

    if (path === '/admin/dashboard') {
      return ok({
        users: mockDb.users.length,
        activeUsers: mockDb.users.filter((u) => u.status === 'ACTIVE').length,
        blockedUsers: mockDb.users.filter((u) => u.status === 'BLOCKED').length,
        categories: mockDb.categories.length,
        lessons: mockDb.lessons.length,
        publishedLessons: mockDb.lessons.filter((l) => l.isPublished).length,
        processingMedia: mockDb.lessons.filter((l) => l.processingStatus === 'PROCESSING').length,
        storageUsageBytes: String(mockDb.lessons.reduce((sum, l) => sum + l.sizeBytes, 0)),
        storageReservedBytes: '0',
        storageQuotaBytes: '1099511627776',
        recentUsers: mockDb.users.slice(0, 4).map(toUser),
        recentMedia: mockDb.lessons.slice(0, 4).map(toMedia),
        recentActivity: [],
      });
    }

    if (path === '/admin/settings') {
      if (method === 'PATCH' && body.platformName) {
        mockDb.platformSettings.platformName = String(body.platformName);
      }
      return ok({ id: 'system', ...mockDb.platformSettings, updatedAt: now() });
    }

    if (path === '/admin/users') {
      if (method === 'GET') {
        return list(mockDb.users.filter((u) => u.role === 'USER').map(toUser), url);
      }
      if (mockDb.users.some((u) => u.phone === body.phone)) {
        return fail(409, 'CONFLICT', 'Phone already exists');
      }
      const created: MockUserEntry = {
        id: crypto.randomUUID(),
        firstName: String(body.firstName),
        lastName: String(body.lastName),
        phone: String(body.phone),
        password: String(body.password),
        role: 'USER',
        status: 'ACTIVE',
        accessMode: 'SELECTED',
        assignedCategoriesCount: 0,
        assignedLessonsCount: 0,
        createdAt: now(),
      };
      mockDb.users.push(created);
      return ok(toUser(created), 201);
    }

    let match = path.match(/^\/admin\/users\/([^/]+)(?:\/(access|status|password))?$/);
    if (match) {
      const target = mockDb.users.find((u) => u.id === match![1]);
      if (!target) return fail(404);
      if (match[2] === 'access') {
        const access = getUserAccessRecord(target.id);
        if (method === 'PUT') {
          if (body.version !== access.version) return fail(409, 'CONFLICT', 'Version conflict');
          const updated = {
            mode: body.accessMode === 'ALL' ? ('ALL' as const) : ('SELECTED' as const),
            categoryIds: body.accessMode === 'ALL' ? [] : (body.categoryIds as string[]),
            lessonIds: body.accessMode === 'ALL' ? [] : (body.lessonIds as string[]),
            version: access.version + 1,
          };
          mockDb.permissions.set(target.id, updated);
          target.accessMode = updated.mode;
        }
        const selection = getUserAccessRecord(target.id);
        return ok({
          accessMode: selection.mode,
          categoryIds: selection.categoryIds,
          lessonIds: selection.lessonIds,
          version: selection.version,
        });
      }
      if (method === 'DELETE') {
        target.status = 'BLOCKED';
        return ok({ ...toUser(target), status: 'ARCHIVED' });
      }
      if (method === 'PATCH') {
        if (match[2] === 'password') target.password = String(body.password);
        else if (match[2] === 'status') {
          target.status = body.status === 'ACTIVE' ? 'ACTIVE' : 'BLOCKED';
        } else {
          Object.assign(target, body);
        }
      }
      return ok(toUser(target));
    }

    if (path === '/admin/categories/reorder' && method === 'PUT') {
      const ids = (body.ids as string[]) ?? [];
      return ok({ reordered: ids.length });
    }

    if (path === '/admin/categories') {
      if (method === 'GET') {
        return list(
          mockDb.categories.map((cat, idx) => toCategory(cat, idx)),
          url,
        );
      }
      const category: Category = {
        id: crypto.randomUUID(),
        title: String(body.title),
        description: body.description ? String(body.description) : null,
        coverImageUrl: null,
        isPublished: body.status === 'PUBLISHED',
        lessonsCount: 0,
        createdAt: now(),
        updatedAt: now(),
      };
      mockDb.categories.push(category);
      return ok(toCategory(category, mockDb.categories.length - 1), 201);
    }

    match = path.match(/^\/admin\/categories\/([^/]+)(\/lessons(?:\/reorder)?)?$/);
    if (match) {
      const categoryIndex = mockDb.categories.findIndex((c) => c.id === match![1]);
      const category = mockDb.categories[categoryIndex];
      if (!category) return fail(404);
      if (match[2]?.endsWith('/reorder')) {
        ((body.ids as string[]) ?? []).forEach((id, index) => {
          const lesson = mockDb.lessons.find((l) => l.id === id);
          if (lesson) lesson.sortOrder = index + 1;
        });
        return ok({ reordered: ((body.ids as string[]) ?? []).length });
      }
      if (match[2]) {
        if (method === 'GET') {
          return list(
            mockDb.lessons
              .filter((l) => l.categoryId === category.id)
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map(toLesson),
            url,
          );
        }
        const asset = assets.get(String(body.mediaAssetId));
        if (!asset) return fail(404);
        const lesson: Lesson = {
          id: crypto.randomUUID(),
          categoryId: category.id,
          title: String(body.title),
          description: body.description ? String(body.description) : null,
          durationSeconds: asset.durationSeconds ?? 60,
          thumbnailUrl: null,
          isPublished: body.status === 'PUBLISHED',
          processingStatus: 'PROCESSING',
          sortOrder: Number(body.sortOrder ?? 1),
          sizeBytes: Number(asset.sizeBytes),
          createdAt: now(),
          updatedAt: now(),
        };
        mockDb.lessons.push(lesson);
        asset.originalFileName = `${asset.originalFileName}|${lesson.id}`;
        return ok({ ...toLesson(lesson), mediaAsset: asset }, 201);
      }
      if (method === 'DELETE') {
        mockDb.categories = mockDb.categories.filter((c) => c.id !== category.id);
        return ok({ deleted: true });
      }
      if (method === 'PATCH') {
        if (body.title) category.title = String(body.title);
        if (body.description !== undefined) {
          category.description = body.description ? String(body.description) : null;
        }
        if (body.status) category.isPublished = body.status === 'PUBLISHED';
      }
      return ok(toCategory(category, categoryIndex));
    }

    match = path.match(/^\/admin\/lessons\/([^/]+)(\/playback)?$/);
    if (match) {
      const lesson = mockDb.lessons.find((l) => l.id === match![1]);
      if (!lesson) return fail(404);
      if (match[2]) {
        return ok({
          url: `http://localhost/api/v1/playback/${lesson.id}/master.m3u8?token=admin`,
          expiresIn: 120,
        });
      }
      if (method === 'DELETE') {
        mockDb.lessons = mockDb.lessons.filter((l) => l.id !== lesson.id);
        return ok({ deleted: true });
      }
      if (method === 'PATCH') {
        if (body.status) {
          if (body.status === 'PUBLISHED' && lesson.processingStatus !== 'READY') {
            return fail(400, 'VALIDATION_ERROR', 'Video hali tayyor emas');
          }
          lesson.isPublished = body.status === 'PUBLISHED';
        }
        if (body.title) lesson.title = String(body.title);
        if (body.description !== undefined) {
          lesson.description = body.description ? String(body.description) : null;
        }
        if (body.mediaAssetId) {
          const asset = assets.get(String(body.mediaAssetId));
          if (asset) asset.originalFileName = `${asset.originalFileName}|${lesson.id}`;
        }
      }
      return ok(toLesson(lesson));
    }

    if (path === '/admin/media/uploads') {
      const id = crypto.randomUUID();
      assets.set(id, {
        id,
        kind: body.kind === 'COVER' ? 'COVER' : 'VIDEO',
        originalFileName: String(body.fileName),
        mimeType: String(body.mimeType),
        sizeBytes: String(body.sizeBytes),
        durationSeconds: 60,
        processingStatus: 'UPLOADING',
        processingProgress: 0,
        processingError: null,
        createdAt: now(),
        parts: [],
        polls: 0,
      });
      return ok(
        {
          id,
          partSize: 524288,
          partCount: Math.max(1, Math.ceil(Number(body.sizeBytes) / 524288)),
          expiresAt: new Date(Date.now() + 60000).toISOString(),
        },
        201,
      );
    }

    match = path.match(
      /^\/admin\/media\/(?:uploads\/)?([^/]+)(?:\/(parts|complete|status|retry))?$/,
    );
    if (match) {
      const id = match[1]!;
      const asset = assets.get(id);
      if (!asset) return fail(404);
      if (method === 'DELETE') {
        asset.processingStatus = 'FAILED';
        return ok({ cancelled: true });
      }
      if (match[2] === 'parts') {
        return ok({
          partNumber: body.partNumber,
          sizeBytes: Number(asset.sizeBytes),
          url: `http://localhost/api/v1/test-storage/${id}/${body.partNumber}`,
          expiresIn: 300,
        });
      }
      if (match[2] === 'complete' || match[2] === 'retry') {
        asset.processingStatus = 'PROCESSING';
        asset.polls = 0;
        return ok({ id, processingStatus: 'PROCESSING' });
      }
      if (match[2] === 'status') {
        if (asset.processingStatus === 'PROCESSING') {
          asset.polls += 1;
          asset.processingProgress = Math.min(100, asset.polls * 50);
          if (asset.polls >= 2) {
            asset.processingStatus = 'READY';
            const lesson = mockDb.lessons.find((l) => asset.originalFileName.endsWith(`|${l.id}`));
            if (lesson) lesson.processingStatus = 'READY';
          }
        }
        return ok({
          ...asset,
          uploadedBytes: asset.parts.reduce((sum, p) => sum + p.size, 0),
          partSize: 524288,
          uploadExpiresAt: now(),
        });
      }
    }

    const accessible = getAccessibleLessonsForUser(user.id);
    if (path === '/learning/categories') {
      return list(
        mockDb.categories
          .filter((c) => accessible.some((l) => l.categoryId === c.id))
          .map((cat, idx) => toCategory(cat, idx)),
        url,
      );
    }

    match = path.match(/^\/learning\/categories\/([^/]+)(\/lessons|\/cover)?$/);
    if (match) {
      const catIdx = mockDb.categories.findIndex((c) => c.id === match![1]);
      const category = mockDb.categories[catIdx];
      if (!category || !accessible.some((l) => l.categoryId === category.id)) {
        return fail(404);
      }
      if (match[2] === '/cover') return new HttpResponse(null, { status: 404 });
      if (match[2] === '/lessons') {
        return list(
          accessible
            .filter((l) => l.categoryId === category.id)
            .map((l) => ({
              id: l.id,
              categoryId: l.categoryId,
              title: l.title,
              description: l.description,
              sortOrder: l.sortOrder,
              mediaAsset: { durationSeconds: l.durationSeconds },
            })),
          url,
        );
      }
      return ok(toCategory(category, catIdx));
    }

    match = path.match(/^\/learning\/lessons\/([^/]+)(?:\/(playback|progress|thumbnail))?$/);
    if (match) {
      const lesson = accessible.find((l) => l.id === match![1]);
      if (!lesson) return fail(404);
      const key = `${user.id}:${lesson.id}`;
      if (match[2] === 'playback') {
        return ok({
          url: `http://localhost/api/v1/playback/${lesson.id}/master.m3u8?token=test`,
          expiresIn: 120,
        });
      }
      if (match[2] === 'thumbnail') return new HttpResponse(null, { status: 404 });
      if (match[2] === 'progress') {
        mockDb.progress.set(key, {
          lessonId: lesson.id,
          positionSeconds: Number(body.watchedSeconds),
          durationSeconds: lesson.durationSeconds,
          completed: Number(body.watchedSeconds) >= lesson.durationSeconds - 2,
          updatedAt: now(),
        });
      }
      const progress = mockDb.progress.get(key);
      const mapped = progress
        ? {
            lessonId: lesson.id,
            watchedSeconds: progress.positionSeconds,
            completedAt: progress.completed ? progress.updatedAt : null,
            updatedAt: progress.updatedAt,
          }
        : null;
      if (match[2] === 'progress') return ok(mapped);
      return ok({
        id: lesson.id,
        title: lesson.title,
        description: lesson.description,
        categoryId: lesson.categoryId,
        sortOrder: lesson.sortOrder,
        mediaAsset: { durationSeconds: lesson.durationSeconds },
        progress: mapped ? [mapped] : [],
      });
    }

    return fail(404);
  }),
];
