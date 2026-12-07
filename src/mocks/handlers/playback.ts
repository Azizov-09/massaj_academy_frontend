import { delay, http, HttpResponse } from 'msw';
import {
  authenticateRequest,
  getAccessibleLessonsForUser,
  mockDb,
  type MockPlaybackSession,
} from '../db';
import sampleVideoUrl from '../fixtures/sample-lesson.webm?url';

const SESSION_TTL_MS = 10 * 60 * 1000; // 10 minutes
const REFRESH_BEFORE_SECONDS = 60;

async function getSampleVideoBlob(): Promise<Blob> {
  const response = await fetch(sampleVideoUrl);
  return response.blob();
}

export const playbackHandlers = [
  http.get('/api/learning/lessons/:lessonId', async ({ request, params }) => {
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

    const lessonId = String(params['lessonId']);
    const accessible = getAccessibleLessonsForUser(user.id);
    const lesson = accessible.find((l) => l.id === lessonId);

    // Never reveal unauthorized, draft, processing, or failed lesson details
    if (!lesson) {
      return HttpResponse.json(
        {
          code: 'LESSON_NOT_ACCESSIBLE',
          message: 'Videodars topilmadi yoki sizga ko‘rish uchun ruxsat berilmagan.',
        },
        { status: 403 },
      );
    }

    const category = mockDb.categories.find((c) => c.id === lesson.categoryId);
    const siblings = accessible
      .filter((l) => l.categoryId === lesson.categoryId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => {
        const prog = mockDb.progress.get(`${user.id}:${item.id}`);
        return {
          id: item.id,
          categoryId: item.categoryId,
          title: item.title,
          description: item.description,
          durationSeconds: item.durationSeconds,
          thumbnailUrl: item.thumbnailUrl,
          sortOrder: item.sortOrder,
          progress: prog
            ? {
                positionSeconds: prog.positionSeconds,
                durationSeconds: prog.durationSeconds,
                completed: prog.completed,
              }
            : null,
        };
      });

    const currentProgress = mockDb.progress.get(`${user.id}:${lesson.id}`);

    return HttpResponse.json({
      lesson: {
        id: lesson.id,
        categoryId: lesson.categoryId,
        title: lesson.title,
        description: lesson.description,
        durationSeconds: lesson.durationSeconds,
        thumbnailUrl: lesson.thumbnailUrl,
        sortOrder: lesson.sortOrder,
        progress: currentProgress
          ? {
              positionSeconds: currentProgress.positionSeconds,
              durationSeconds: currentProgress.durationSeconds,
              completed: currentProgress.completed,
            }
          : null,
      },
      category: {
        id: lesson.categoryId,
        title: category?.title ?? 'Bo‘lim',
      },
      siblings,
      progress: currentProgress
        ? {
            positionSeconds: currentProgress.positionSeconds,
            durationSeconds: currentProgress.durationSeconds,
            completed: currentProgress.completed,
          }
        : null,
    });
  }),

  http.post('/api/learning/lessons/:lessonId/playback-session', async ({ request, params }) => {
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

    const lessonId = String(params['lessonId']);
    const accessible = getAccessibleLessonsForUser(user.id);
    const lesson = accessible.find((l) => l.id === lessonId);
    if (!lesson) {
      return HttpResponse.json(
        {
          code: 'PERMISSION_DENIED',
          message: 'Ushbu videodarsni ko‘rish uchun sizda ruxsat mavjud emas.',
        },
        { status: 403 },
      );
    }

    const sessionId = `pbs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const expiresAt = Date.now() + SESSION_TTL_MS;
    const streamUrl = `/api/mock-media/${lesson.id}?session=${sessionId}`;

    const session: MockPlaybackSession = {
      sessionId,
      userId: user.id,
      lessonId: lesson.id,
      expiresAt,
      streamUrl,
      streamType: 'mp4',
    };
    mockDb.playbackSessions.set(sessionId, session);

    return HttpResponse.json({
      sessionId,
      streamUrl,
      streamType: 'mp4',
      expiresAt: new Date(expiresAt).toISOString(),
      refreshBeforeSeconds: REFRESH_BEFORE_SECONDS,
    });
  }),

  http.post(
    '/api/learning/lessons/:lessonId/playback-session/refresh',
    async ({ request, params }) => {
      await delay(60);
      const user = authenticateRequest(request);
      if (!user) {
        return HttpResponse.json(
          { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
          { status: 401 },
        );
      }

      const lessonId = String(params['lessonId']);
      const body = (await request.json().catch(() => ({}))) as { sessionId?: string };

      const accessible = getAccessibleLessonsForUser(user.id);
      if (!accessible.some((l) => l.id === lessonId)) {
        if (body.sessionId) {
          mockDb.playbackSessions.delete(body.sessionId);
        }
        return HttpResponse.json(
          {
            code: 'PERMISSION_REVOKED',
            message: 'Ushbu darslikka kirish ruxsatingiz bekor qilingan.',
          },
          { status: 403 },
        );
      }

      const nextSessionId = `pbs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const expiresAt = Date.now() + SESSION_TTL_MS;
      const streamUrl = `/api/mock-media/${lessonId}?session=${nextSessionId}`;

      if (body.sessionId) {
        mockDb.playbackSessions.delete(body.sessionId);
      }
      mockDb.playbackSessions.set(nextSessionId, {
        sessionId: nextSessionId,
        userId: user.id,
        lessonId,
        expiresAt,
        streamUrl,
        streamType: 'mp4',
      });

      return HttpResponse.json({
        sessionId: nextSessionId,
        streamUrl,
        streamType: 'mp4',
        expiresAt: new Date(expiresAt).toISOString(),
        refreshBeforeSeconds: REFRESH_BEFORE_SECONDS,
      });
    },
  ),

  http.put('/api/learning/lessons/:lessonId/progress', async ({ request, params }) => {
    await delay(50);
    const user = authenticateRequest(request);
    if (!user) {
      return HttpResponse.json(
        { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' },
        { status: 401 },
      );
    }

    const lessonId = String(params['lessonId']);
    const accessible = getAccessibleLessonsForUser(user.id);
    if (!accessible.some((l) => l.id === lessonId)) {
      return HttpResponse.json(
        { code: 'PERMISSION_DENIED', message: 'Darslikka ruxsat mavjud emas.' },
        { status: 403 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      positionSeconds?: number;
      durationSeconds?: number;
      completed?: boolean;
    };

    const record = {
      lessonId,
      positionSeconds: Math.max(0, Math.floor(Number(body.positionSeconds) || 0)),
      durationSeconds: Math.max(1, Math.floor(Number(body.durationSeconds) || 1)),
      completed: Boolean(body.completed),
      updatedAt: new Date().toISOString(),
    };

    mockDb.progress.set(`${user.id}:${lessonId}`, record);
    return HttpResponse.json({ progress: record });
  }),

  http.get('/api/mock-media/:lessonId', async ({ request, params }) => {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('session') ?? '';
    const session = mockDb.playbackSessions.get(sessionId);

    if (!session || session.lessonId !== String(params['lessonId'])) {
      return HttpResponse.json(
        { code: 'PLAYBACK_SESSION_INVALID', message: 'Playback sessiyasi yaroqsiz.' },
        { status: 403 },
      );
    }

    if (Date.now() > session.expiresAt) {
      return HttpResponse.json(
        { code: 'PLAYBACK_SESSION_EXPIRED', message: 'Playback sessiyasi muddati tugagan.' },
        { status: 401 },
      );
    }

    const blob = mockDb.uploadedMediaBlobs.get(session.lessonId) ?? (await getSampleVideoBlob());
    const buffer = await blob.arrayBuffer();
    const totalLength = buffer.byteLength;
    const contentType = blob.type || 'video/webm';

    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(totalLength - 1, Number(match[2])) : totalLength - 1;
        const slice = buffer.slice(start, end + 1);
        return new HttpResponse(slice, {
          status: 206,
          headers: {
            'Content-Range': `bytes ${start}-${end}/${totalLength}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(slice.byteLength),
            'Content-Type': contentType,
          },
        });
      }
    }

    return new HttpResponse(buffer, {
      status: 200,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Length': String(totalLength),
        'Content-Type': contentType,
      },
    });
  }),
];
