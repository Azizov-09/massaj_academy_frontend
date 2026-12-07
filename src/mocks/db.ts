import type { Category } from '@/entities/category/model/types';
import type { Lesson } from '@/entities/lesson/model/types';
import type { RecentActivityItem } from '@/entities/media/model/types';
import type { UserAccess } from '@/entities/permission/model/types';
import type { AuthUser, UserRecord } from '@/entities/user/model/types';

export interface MockUserEntry extends UserRecord {
  password: string;
}

export interface MockUploadSession {
  uploadId: string;
  lessonId: string;
  categoryId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  durationSeconds: number;
  isReplacement: boolean;
  cancelled: boolean;
  parts: Map<number, Blob>;
}

export interface MockLessonProgress {
  lessonId: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

export interface MockPlaybackSession {
  sessionId: string;
  userId: string;
  lessonId: string;
  expiresAt: number;
  streamUrl: string;
  streamType: 'mp4' | 'hls';
}

export interface MockPlatformSettings {
  platformName: string;
}

export interface MockDatabase {
  users: MockUserEntry[];
  categories: Category[];
  lessons: Lesson[];
  activities: RecentActivityItem[];
  activeRefreshUserId: string | null;
  validTokens: Map<string, string>;
  permissions: Map<string, UserAccess>;
  progress: Map<string, MockLessonProgress>;
  uploadSessions: Map<string, MockUploadSession>;
  processingPollCounts: Map<string, number>;
  uploadedMediaBlobs: Map<string, Blob>;
  playbackSessions: Map<string, MockPlaybackSession>;
  platformSettings: MockPlatformSettings;
}

const INITIAL_USERS: MockUserEntry[] = [
  {
    id: 'usr-admin-1',
    firstName: 'Dilshod',
    lastName: 'Karimov',
    phone: '+998901000001',
    password: 'Admin123!',
    role: 'ADMIN',
    status: 'ACTIVE',
    accessMode: 'ALL',
    assignedCategoriesCount: 4,
    assignedLessonsCount: 14,
    createdAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'usr-user-1',
    firstName: 'Madina',
    lastName: 'Rasulova',
    phone: '+998902000001',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 2,
    assignedLessonsCount: 5,
    createdAt: '2026-01-14T09:15:00.000Z',
  },
  {
    id: 'usr-user-2',
    firstName: 'Azizbek',
    lastName: 'Tursunov',
    phone: '+998902000002',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'ALL',
    assignedCategoriesCount: 3,
    assignedLessonsCount: 11,
    createdAt: '2026-01-18T11:20:00.000Z',
  },
  {
    id: 'usr-user-3',
    firstName: 'Zilola',
    lastName: 'Xasanova',
    phone: '+998913450011',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 1,
    assignedLessonsCount: 3,
    createdAt: '2026-01-25T14:00:00.000Z',
  },
  {
    id: 'usr-user-4',
    firstName: 'Sardor',
    lastName: 'Mamatov',
    phone: '+998935671122',
    password: 'User123!',
    role: 'USER',
    status: 'BLOCKED',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 1,
    assignedLessonsCount: 2,
    createdAt: '2026-02-02T10:05:00.000Z',
  },
  {
    id: 'usr-user-5',
    firstName: 'Nilufar',
    lastName: 'Qodirova',
    phone: '+998947772233',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'ALL',
    assignedCategoriesCount: 3,
    assignedLessonsCount: 11,
    createdAt: '2026-02-09T16:40:00.000Z',
  },
  {
    id: 'usr-user-6',
    firstName: 'Jasur',
    lastName: 'Alimov',
    phone: '+998971234455',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 2,
    assignedLessonsCount: 6,
    createdAt: '2026-02-15T12:10:00.000Z',
  },
  {
    id: 'usr-user-7',
    firstName: 'Shahnoza',
    lastName: 'Saidova',
    phone: '+998998883344',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 1,
    assignedLessonsCount: 4,
    createdAt: '2026-02-20T09:50:00.000Z',
  },
  {
    id: 'usr-user-8',
    firstName: 'Bobur',
    lastName: 'Yuldashev',
    phone: '+998905556677',
    password: 'User123!',
    role: 'USER',
    status: 'BLOCKED',
    accessMode: 'ALL',
    assignedCategoriesCount: 3,
    assignedLessonsCount: 11,
    createdAt: '2026-02-28T13:30:00.000Z',
  },
  {
    id: 'usr-user-9',
    firstName: 'Gulnoza',
    lastName: 'Nazarova',
    phone: '+998916667788',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 2,
    assignedLessonsCount: 7,
    createdAt: '2026-03-04T15:25:00.000Z',
  },
  {
    id: 'usr-user-10',
    firstName: 'Otabek',
    lastName: 'Sharipov',
    phone: '+998931112233',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'ALL',
    assignedCategoriesCount: 3,
    assignedLessonsCount: 11,
    createdAt: '2026-03-11T08:45:00.000Z',
  },
  {
    id: 'usr-user-11',
    firstName: 'Feruza',
    lastName: 'Abdullayeva',
    phone: '+998952223344',
    password: 'User123!',
    role: 'USER',
    status: 'ACTIVE',
    accessMode: 'SELECTED',
    assignedCategoriesCount: 1,
    assignedLessonsCount: 3,
    createdAt: '2026-03-18T17:15:00.000Z',
  },
];

const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat-1',
    title: 'Oyoq massaji',
    description:
      'Oyoq panjasi, tovon va boldir mushaklari uchun terapevtik hamda tiklovchi massaj texnikalari.',
    coverImageUrl: null,
    isPublished: true,
    lessonsCount: 4,
    createdAt: '2026-01-12T09:00:00.000Z',
    updatedAt: '2026-03-01T11:00:00.000Z',
  },
  {
    id: 'cat-2',
    title: 'Qo‘l va bilak massaji',
    description:
      'Kaft, barmoqlar va bilak bo‘g‘imlari harakatchanligini yaxshilovchi amaliy mashg‘ulotlar.',
    coverImageUrl: null,
    isPublished: true,
    lessonsCount: 4,
    createdAt: '2026-01-19T10:30:00.000Z',
    updatedAt: '2026-03-05T14:20:00.000Z',
  },
  {
    id: 'cat-3',
    title: 'Bel va umurtqa massaji',
    description:
      'Bel sohasidagi zo‘riqishni kamaytirish va umurtqa atrofi mushaklarini bo‘shashtirish darslari.',
    coverImageUrl: null,
    isPublished: true,
    lessonsCount: 3,
    createdAt: '2026-02-01T12:00:00.000Z',
    updatedAt: '2026-03-10T09:45:00.000Z',
  },
  {
    id: 'cat-4',
    title: 'Bo‘yin va yelka massaji',
    description:
      'Bo‘yin osteoxondrozi profilaktikasi va yelka kamari uchun yumshoq manual usullar.',
    coverImageUrl: null,
    isPublished: false,
    lessonsCount: 3,
    createdAt: '2026-02-18T15:10:00.000Z',
    updatedAt: '2026-03-15T16:00:00.000Z',
  },
];

const INITIAL_LESSONS: Lesson[] = [
  // cat-1 (Oyoq massaji)
  {
    id: 'les-101',
    categoryId: 'cat-1',
    title: 'Oyoq panjasi massaji asoslari',
    description: 'Boshlang‘ich tayyorgarlik, anatomik nuqtalar va isitish harakatlari.',
    durationSeconds: 745,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 1,
    sizeBytes: 920_000_000,
    createdAt: '2026-01-12T10:00:00.000Z',
    updatedAt: '2026-01-12T10:30:00.000Z',
  },
  {
    id: 'les-102',
    categoryId: 'cat-1',
    title: 'Tovon va axill payi texnikasi',
    description: 'Chuqur to‘qima bosimi va tovon zonasidagi zo‘riqishni yechish.',
    durationSeconds: 910,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 2,
    sizeBytes: 1_180_000_000,
    createdAt: '2026-01-13T11:00:00.000Z',
    updatedAt: '2026-01-13T11:20:00.000Z',
  },
  {
    id: 'les-103',
    categoryId: 'cat-1',
    title: 'Boldir mushaklarini bo‘shashtirish',
    description: 'Sport va tik turib ishlashdan keyingi mushak charchog‘ini bartaraf etish.',
    durationSeconds: 830,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 3,
    sizeBytes: 1_040_000_000,
    createdAt: '2026-01-14T12:00:00.000Z',
    updatedAt: '2026-01-14T12:25:00.000Z',
  },
  {
    id: 'les-104',
    categoryId: 'cat-1',
    title: 'Oyoq bo‘g‘imlari mobilizatsiyasi',
    description: 'To‘piq va tizza atrofi passiv harakatlar majmuasi.',
    durationSeconds: 660,
    thumbnailUrl: null,
    isPublished: false,
    processingStatus: 'PROCESSING',
    sortOrder: 4,
    sizeBytes: 850_000_000,
    createdAt: '2026-03-19T14:00:00.000Z',
    updatedAt: '2026-03-19T14:05:00.000Z',
  },

  // cat-2 (Qo'l va bilak massaji)
  {
    id: 'les-201',
    categoryId: 'cat-2',
    title: 'Kaft va barmoqlar massaji',
    description: 'Mayda bo‘g‘imlar va kaft refleks nuqtalari bilan ishlash.',
    durationSeconds: 620,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 1,
    sizeBytes: 780_000_000,
    createdAt: '2026-01-20T09:00:00.000Z',
    updatedAt: '2026-01-20T09:15:00.000Z',
  },
  {
    id: 'les-202',
    categoryId: 'cat-2',
    title: 'Bilak va tirsak sohasi texnikasi',
    description: 'Kompyuterda ishlovchilar uchun bilak tunel sindromi profilaktikasi.',
    durationSeconds: 780,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 2,
    sizeBytes: 980_000_000,
    createdAt: '2026-01-21T10:00:00.000Z',
    updatedAt: '2026-01-21T10:30:00.000Z',
  },
  {
    id: 'les-203',
    categoryId: 'cat-2',
    title: 'Barmoqlar elastikligini oshirish',
    description: 'Yumshoq cho‘zish va limfa drenaji harakatlari.',
    durationSeconds: 540,
    thumbnailUrl: null,
    isPublished: false,
    processingStatus: 'READY',
    sortOrder: 3,
    sizeBytes: 690_000_000,
    createdAt: '2026-02-04T15:00:00.000Z',
    updatedAt: '2026-02-04T15:10:00.000Z',
  },
  {
    id: 'les-204',
    categoryId: 'cat-2',
    title: 'Qo‘l mushaklarida tiklovchi seans',
    description: 'To‘liq 15 daqiqalik amaliy protokol.',
    durationSeconds: 950,
    thumbnailUrl: null,
    isPublished: false,
    processingStatus: 'FAILED',
    sortOrder: 4,
    sizeBytes: 1_240_000_000,
    createdAt: '2026-03-17T11:30:00.000Z',
    updatedAt: '2026-03-17T11:45:00.000Z',
  },

  // cat-3 (Bel va umurtqa massaji)
  {
    id: 'les-301',
    categoryId: 'cat-3',
    title: 'Bel massaji asoslari va xavfsizlik',
    description: 'Qarshi ko‘rsatmalar, bemor holati va to‘g‘ri ergonomika.',
    durationSeconds: 870,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 1,
    sizeBytes: 1_120_000_000,
    createdAt: '2026-02-02T10:00:00.000Z',
    updatedAt: '2026-02-02T10:25:00.000Z',
  },
  {
    id: 'les-302',
    categoryId: 'cat-3',
    title: 'Paravertebral mushaklar bilan ishlash',
    description: 'Umurtqa yon mushaklarini simmetrik bo‘shashtirish texnikasi.',
    durationSeconds: 1080,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 2,
    sizeBytes: 1_450_000_000,
    createdAt: '2026-02-05T13:00:00.000Z',
    updatedAt: '2026-02-05T13:40:00.000Z',
  },
  {
    id: 'les-303',
    categoryId: 'cat-3',
    title: 'Bel-dumg‘aza sohasi yakuniy bosqich',
    description: 'Tinchlantiruvchi silash va nafas bilan uyg‘unlashtirish.',
    durationSeconds: 720,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 3,
    sizeBytes: 940_000_000,
    createdAt: '2026-02-10T16:00:00.000Z',
    updatedAt: '2026-02-10T16:20:00.000Z',
  },

  // cat-4 (Bo'yin va yelka massaji — draft)
  {
    id: 'les-401',
    categoryId: 'cat-4',
    title: 'Bo‘yin orqa mushaklari anatomiyasi',
    description: 'Trapetsiya va bo‘yin mushaklari topografiyasi.',
    durationSeconds: 690,
    thumbnailUrl: null,
    isPublished: false,
    processingStatus: 'READY',
    sortOrder: 1,
    sizeBytes: 880_000_000,
    createdAt: '2026-02-19T09:00:00.000Z',
    updatedAt: '2026-02-19T09:30:00.000Z',
  },
  {
    id: 'les-402',
    categoryId: 'cat-4',
    title: 'Yelka kamari trigger nuqtalari',
    description: 'Qattiqlashgan mushak tugunlarini xavfsiz yumshatish.',
    durationSeconds: 840,
    thumbnailUrl: null,
    isPublished: false,
    processingStatus: 'PROCESSING',
    sortOrder: 2,
    sizeBytes: 1_090_000_000,
    createdAt: '2026-03-18T10:15:00.000Z',
    updatedAt: '2026-03-18T10:20:00.000Z',
  },
  {
    id: 'les-403',
    categoryId: 'cat-4',
    title: 'Bo‘yin va bosh sohasi relaksatsiyasi',
    description: 'Seans yakunida bosh og‘rig‘ini kamaytiruvchi mayin usullar.',
    durationSeconds: 590,
    thumbnailUrl: null,
    isPublished: false,
    processingStatus: 'FAILED',
    sortOrder: 3,
    sizeBytes: 760_000_000,
    createdAt: '2026-03-19T16:00:00.000Z',
    updatedAt: '2026-03-19T16:12:00.000Z',
  },
];

const INITIAL_ACTIVITIES: RecentActivityItem[] = [
  {
    id: 'act-1',
    action: 'LESSON_UPLOADED',
    description: 'Yangi darslik qo‘shildi: Bo‘yin va bosh sohasi relaksatsiyasi',
    actorName: 'Dilshod Karimov',
    createdAt: '2026-03-19T16:00:00.000Z',
  },
  {
    id: 'act-2',
    action: 'USER_CREATED',
    description: 'Yangi o‘quvchi qo‘shildi: Feruza Abdullayeva',
    actorName: 'Dilshod Karimov',
    createdAt: '2026-03-18T17:15:00.000Z',
  },
  {
    id: 'act-3',
    action: 'CATEGORY_UPDATED',
    description: 'Bo‘lim yangilandi: Bo‘yin va yelka massaji',
    actorName: 'Dilshod Karimov',
    createdAt: '2026-03-15T16:00:00.000Z',
  },
  {
    id: 'act-4',
    action: 'USER_CREATED',
    description: 'Yangi o‘quvchi qo‘shildi: Otabek Sharipov',
    actorName: 'Dilshod Karimov',
    createdAt: '2026-03-11T08:45:00.000Z',
  },
];

function buildInitialPermissions(users: MockUserEntry[]): Map<string, UserAccess> {
  const map = new Map<string, UserAccess>();
  for (const user of users) {
    if (user.id === 'usr-user-1') {
      map.set(user.id, {
        mode: 'SELECTED',
        categoryIds: ['cat-1'],
        lessonIds: ['les-201', 'les-202'],
        version: 1,
      });
    } else if (user.accessMode === 'ALL') {
      map.set(user.id, {
        mode: 'ALL',
        categoryIds: [],
        lessonIds: [],
        version: 1,
      });
    } else {
      map.set(user.id, {
        mode: 'SELECTED',
        categoryIds: ['cat-1'],
        lessonIds: [],
        version: 1,
      });
    }
  }
  return map;
}

function buildInitialProgress(): Map<string, MockLessonProgress> {
  const map = new Map<string, MockLessonProgress>();
  map.set('usr-user-1:les-101', {
    lessonId: 'les-101',
    positionSeconds: 245,
    durationSeconds: 745,
    completed: false,
    updatedAt: '2026-03-19T12:00:00.000Z',
  });
  return map;
}

function cloneInitialDb(): MockDatabase {
  const users = structuredClone(INITIAL_USERS);
  return {
    users,
    categories: structuredClone(INITIAL_CATEGORIES),
    lessons: structuredClone(INITIAL_LESSONS),
    activities: structuredClone(INITIAL_ACTIVITIES),
    activeRefreshUserId: null,
    validTokens: new Map<string, string>(),
    permissions: buildInitialPermissions(users),
    progress: buildInitialProgress(),
    uploadSessions: new Map<string, MockUploadSession>(),
    processingPollCounts: new Map<string, number>(),
    uploadedMediaBlobs: new Map<string, Blob>(),
    playbackSessions: new Map<string, MockPlaybackSession>(),
    platformSettings: { platformName: 'MASSAJ ACADEMY' },
  };
}

export const mockDb: MockDatabase = cloneInitialDb();

export function resetMockDb(): void {
  const fresh = cloneInitialDb();
  mockDb.users = fresh.users;
  mockDb.categories = fresh.categories;
  mockDb.lessons = fresh.lessons;
  mockDb.activities = fresh.activities;
  mockDb.activeRefreshUserId = null;
  mockDb.validTokens.clear();
  mockDb.permissions = fresh.permissions;
  mockDb.progress = fresh.progress;
  mockDb.uploadSessions.clear();
  mockDb.processingPollCounts.clear();
  mockDb.uploadedMediaBlobs.clear();
  mockDb.playbackSessions.clear();
  mockDb.platformSettings = fresh.platformSettings;
}

export function getUserAccessRecord(userId: string): UserAccess {
  const existing = mockDb.permissions.get(userId);
  if (existing) {
    return existing;
  }
  const user = mockDb.users.find((u) => u.id === userId);
  const created: UserAccess = {
    mode: user?.accessMode ?? 'SELECTED',
    categoryIds: [],
    lessonIds: [],
    version: 1,
  };
  mockDb.permissions.set(userId, created);
  return created;
}

export function isLessonPublishedAndReady(lesson: Lesson): boolean {
  const category = mockDb.categories.find((c) => c.id === lesson.categoryId);
  return Boolean(
    category?.isPublished && lesson.isPublished && lesson.processingStatus === 'READY',
  );
}

export function getAccessibleLessonsForUser(userId: string): Lesson[] {
  const access = getUserAccessRecord(userId);
  const publishedReadyLessons = mockDb.lessons.filter(isLessonPublishedAndReady);

  if (access.mode === 'ALL') {
    return publishedReadyLessons;
  }

  const categorySet = new Set(access.categoryIds);
  const lessonSet = new Set(access.lessonIds);

  return publishedReadyLessons.filter(
    (lesson) => categorySet.has(lesson.categoryId) || lessonSet.has(lesson.id),
  );
}

export function syncUserAccessCounts(userId: string): void {
  const user = mockDb.users.find((u) => u.id === userId);
  if (!user) return;

  const access = getUserAccessRecord(userId);
  user.accessMode = access.mode;

  const accessibleLessons = getAccessibleLessonsForUser(userId);
  const uniqueCategories = new Set(accessibleLessons.map((l) => l.categoryId));
  user.assignedLessonsCount = accessibleLessons.length;
  user.assignedCategoriesCount = uniqueCategories.size;
}

export function stripPassword(entry: MockUserEntry): UserRecord {
  const { password: _password, ...rest } = entry;
  void _password;
  return rest;
}

export function toAuthUser(entry: MockUserEntry): AuthUser {
  const {
    password: _password,
    assignedCategoriesCount: _ac,
    assignedLessonsCount: _al,
    ...rest
  } = entry;
  void _password;
  void _ac;
  void _al;
  return rest;
}

export function syncCategoryLessonCounts(): void {
  for (const cat of mockDb.categories) {
    cat.lessonsCount = mockDb.lessons.filter((l) => l.categoryId === cat.id).length;
  }
}

export function pushActivity(
  action: string,
  description: string,
  actorName = 'Dilshod Karimov',
): void {
  mockDb.activities.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    description,
    actorName,
    createdAt: new Date().toISOString(),
  });
  if (mockDb.activities.length > 20) {
    mockDb.activities.length = 20;
  }
}

export function issueMockToken(userId: string): string {
  const token = `mock-access-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  mockDb.validTokens.set(token, userId);
  return token;
}

export function authenticateRequest(request: Request): MockUserEntry | null {
  const header = request.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  const userId = mockDb.validTokens.get(token);
  if (!userId) {
    return null;
  }
  return mockDb.users.find((u) => u.id === userId) ?? null;
}
