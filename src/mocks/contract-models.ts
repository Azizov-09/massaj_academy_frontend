import type { Category as LegacyCategory, Lesson as LegacyLesson } from './legacy-types';
import type { Category } from '@/entities/category/model/types';
import type { AdminLesson, MediaAsset } from '@/entities/lesson/model/types';
import type { AuthUser } from '@/entities/user/model/types';
import type { MockUserEntry } from './db';

export function toCategory(category: LegacyCategory, index = 0): Category {
  return {
    id: category.id,
    title: category.title,
    description: category.description,
    coverAssetId: null,
    sortOrder: index,
    status: category.isPublished ? 'PUBLISHED' : 'DRAFT',
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}
export function toMedia(lesson: LegacyLesson): MediaAsset {
  return {
    id: 'media-' + lesson.id,
    kind: 'VIDEO',
    originalFileName: lesson.title + '.mp4',
    mimeType: 'video/mp4',
    sizeBytes: String(lesson.sizeBytes),
    durationSeconds: lesson.durationSeconds,
    processingStatus: lesson.processingStatus,
    processingProgress: lesson.processingStatus === 'READY' ? 100 : 0,
    processingError: null,
    createdAt: lesson.createdAt,
  };
}
export function toLesson(lesson: LegacyLesson): AdminLesson {
  return {
    id: lesson.id,
    categoryId: lesson.categoryId,
    title: lesson.title,
    description: lesson.description,
    sortOrder: lesson.sortOrder,
    status: lesson.isPublished ? 'PUBLISHED' : 'DRAFT',
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
    mediaAsset: toMedia(lesson),
    pendingMediaAsset: null,
  };
}
export function toUser(user: MockUserEntry): AuthUser {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    status: user.status,
    accessMode: user.accessMode,
    accessVersion: 0,
    lastLoginAt: null,
    createdAt: user.createdAt,
    updatedAt: user.createdAt,
  };
}
