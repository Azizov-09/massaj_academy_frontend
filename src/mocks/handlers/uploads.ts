import { delay, http, HttpResponse } from 'msw';
import type { Lesson } from '@/entities/lesson/model/types';
import { authenticateRequest, mockDb, pushActivity, syncCategoryLessonCounts } from '../db';

const CHUNK_SIZE_BYTES = 512 * 1024;
const MAX_MOCK_BLOB_STORE_BYTES = 25 * 1024 * 1024;

interface InitiateBody {
  categoryId?: string;
  title?: string;
  description?: string | null;
  sortOrder?: number;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  durationSeconds?: number;
}

export const uploadHandlers = [
  http.post('/api/admin/uploads/initiate', async ({ request }) => {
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

    const body = (await request.json().catch(() => ({}))) as InitiateBody;
    const categoryId = body.categoryId ?? '';
    const category = mockDb.categories.find((c) => c.id === categoryId);
    if (!category) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Bo‘lim topilmadi.' },
        { status: 404 },
      );
    }

    const fileSize = Math.max(1, Number(body.fileSize) || 1);
    const totalParts = Math.max(1, Math.ceil(fileSize / CHUNK_SIZE_BYTES));
    const uploadId = `upl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const lessonId = `les-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    mockDb.uploadSessions.set(uploadId, {
      uploadId,
      lessonId,
      categoryId,
      title: body.title?.trim() || 'Yangi videodars',
      description: body.description?.trim() || null,
      sortOrder: Math.max(1, Number(body.sortOrder) || 1),
      fileName: body.fileName || 'video.mp4',
      fileSize,
      mimeType: body.mimeType || 'video/mp4',
      durationSeconds: Math.max(1, Number(body.durationSeconds) || 60),
      isReplacement: false,
      cancelled: false,
      parts: new Map<number, Blob>(),
    });

    return HttpResponse.json(
      {
        uploadId,
        lessonId,
        chunkSizeBytes: CHUNK_SIZE_BYTES,
        totalParts,
      },
      { status: 201 },
    );
  }),

  http.post('/api/admin/lessons/:lessonId/replace-video/initiate', async ({ request, params }) => {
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

    const body = (await request.json().catch(() => ({}))) as InitiateBody;
    const fileSize = Math.max(1, Number(body.fileSize) || 1);
    const totalParts = Math.max(1, Math.ceil(fileSize / CHUNK_SIZE_BYTES));
    const uploadId = `upl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    mockDb.uploadSessions.set(uploadId, {
      uploadId,
      lessonId: lesson.id,
      categoryId: lesson.categoryId,
      title: lesson.title,
      description: lesson.description,
      sortOrder: lesson.sortOrder,
      fileName: body.fileName || 'replacement.mp4',
      fileSize,
      mimeType: body.mimeType || 'video/mp4',
      durationSeconds: Math.max(1, Number(body.durationSeconds) || lesson.durationSeconds),
      isReplacement: true,
      cancelled: false,
      parts: new Map<number, Blob>(),
    });

    return HttpResponse.json(
      {
        uploadId,
        lessonId: lesson.id,
        chunkSizeBytes: CHUNK_SIZE_BYTES,
        totalParts,
      },
      { status: 201 },
    );
  }),

  http.put('/api/admin/uploads/:uploadId/parts/:partNumber', async ({ request, params }) => {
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

    const session = mockDb.uploadSessions.get(String(params['uploadId']));
    if (!session || session.cancelled) {
      return HttpResponse.json(
        { code: 'UPLOAD_NOT_ACTIVE', message: 'Yuklash sessiyasi faol emas.' },
        { status: 404 },
      );
    }

    if (session.fileName.toLowerCase().includes('fail-upload')) {
      return HttpResponse.json(
        { code: 'UPLOAD_FAILED', message: 'Fayl bo‘lagini yuklashda tarmoq xatoligi yuz berdi.' },
        { status: 500 },
      );
    }

    const partNumber = Number(params['partNumber']) || 1;
    if (session.fileSize <= MAX_MOCK_BLOB_STORE_BYTES) {
      const buffer = await request.arrayBuffer().catch(() => null);
      if (buffer && buffer.byteLength > 0) {
        session.parts.set(partNumber, new Blob([buffer], { type: session.mimeType }));
      }
    }

    return HttpResponse.json({
      partNumber,
      etag: `"mock-etag-${session.uploadId}-${partNumber}"`,
    });
  }),

  http.post('/api/admin/uploads/:uploadId/complete', async ({ request, params }) => {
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

    const session = mockDb.uploadSessions.get(String(params['uploadId']));
    if (!session || session.cancelled) {
      return HttpResponse.json(
        { code: 'UPLOAD_NOT_FOUND', message: 'Yuklash sessiyasi topilmadi.' },
        { status: 404 },
      );
    }

    if (session.parts.size > 0) {
      const orderedParts = [...session.parts.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, blob]) => blob);
      const assembled = new Blob(orderedParts, { type: session.mimeType });
      mockDb.uploadedMediaBlobs.set(session.lessonId, assembled);
    }

    const now = new Date().toISOString();
    let lesson: Lesson;

    if (session.isReplacement) {
      const existing = mockDb.lessons.find((l) => l.id === session.lessonId);
      if (!existing) {
        return HttpResponse.json(
          { code: 'NOT_FOUND', message: 'Videodars topilmadi.' },
          { status: 404 },
        );
      }
      // Keep existing lesson published state & metadata while replacement processes
      existing.durationSeconds = session.durationSeconds;
      existing.sizeBytes = session.fileSize;
      existing.processingStatus = 'PROCESSING';
      existing.updatedAt = now;
      lesson = existing;
      pushActivity(
        'LESSON_REPLACED',
        `Video almashtirildi: ${lesson.title}`,
        `${user.firstName} ${user.lastName}`,
      );
    } else {
      const existingInCat = mockDb.lessons.filter((l) => l.categoryId === session.categoryId);
      const maxOrder = existingInCat.reduce((max, l) => Math.max(max, l.sortOrder), 0);
      lesson = {
        id: session.lessonId,
        categoryId: session.categoryId,
        title: session.title,
        description: session.description,
        durationSeconds: session.durationSeconds,
        thumbnailUrl: null,
        isPublished: false,
        processingStatus: 'PROCESSING',
        sortOrder: session.sortOrder || maxOrder + 1,
        sizeBytes: session.fileSize,
        createdAt: now,
        updatedAt: now,
      };
      mockDb.lessons.push(lesson);
      syncCategoryLessonCounts();
      pushActivity(
        'LESSON_UPLOADED',
        `Yangi videodars yuklandi: ${lesson.title}`,
        `${user.firstName} ${user.lastName}`,
      );
    }

    mockDb.processingPollCounts.set(lesson.id, 0);
    mockDb.uploadSessions.delete(session.uploadId);

    return HttpResponse.json({ lesson });
  }),

  http.post('/api/admin/uploads/:uploadId/cancel', async ({ request, params }) => {
    await delay(50);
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

    const session = mockDb.uploadSessions.get(String(params['uploadId']));
    if (session) {
      session.cancelled = true;
      session.parts.clear();
      mockDb.uploadSessions.delete(session.uploadId);
    }

    return HttpResponse.json({ success: true });
  }),

  http.get('/api/admin/media/:lessonId/status', async ({ request, params }) => {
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

    const lessonId = String(params['lessonId']);
    const lesson = mockDb.lessons.find((l) => l.id === lessonId);
    if (!lesson) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Media topilmadi.' }, { status: 404 });
    }

    const count = (mockDb.processingPollCounts.get(lessonId) ?? 0) + 1;
    mockDb.processingPollCounts.set(lessonId, count);

    if (lesson.title.toLowerCase().includes('fail-process') && count >= 2) {
      lesson.processingStatus = 'FAILED';
      return HttpResponse.json({
        lessonId,
        processingStatus: 'FAILED',
        progressPercent: 45,
        errorMessage: 'Videoni transkodlash jarayonida xatolik yuz berdi.',
      });
    }

    if (lesson.processingStatus === 'READY' || count >= 2) {
      lesson.processingStatus = 'READY';
      lesson.updatedAt = new Date().toISOString();
      return HttpResponse.json({
        lessonId,
        processingStatus: 'READY',
        progressPercent: 100,
      });
    }

    return HttpResponse.json({
      lessonId,
      processingStatus: 'PROCESSING',
      progressPercent: 55,
    });
  }),

  http.post('/api/admin/media/:lessonId/retry', async ({ request, params }) => {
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

    const lesson = mockDb.lessons.find((l) => l.id === params['lessonId']);
    if (!lesson) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Media topilmadi.' }, { status: 404 });
    }

    lesson.processingStatus = 'PROCESSING';
    lesson.updatedAt = new Date().toISOString();
    mockDb.processingPollCounts.set(lesson.id, 0);
    pushActivity(
      'MEDIA_RETRY',
      `Video qayta ishlashga yuborildi: ${lesson.title}`,
      `${user.firstName} ${user.lastName}`,
    );

    return HttpResponse.json({ lesson });
  }),
];
