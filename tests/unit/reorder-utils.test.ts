import { describe, expect, it } from 'vitest';
import type { Lesson } from '@/mocks/legacy-types';
import { toLesson } from '@/mocks/contract-models';
import {
  moveLessonByStep,
  reorderLessonList,
} from '@/features/lesson-management/model/reorder-utils';

const fixtures: Lesson[] = [
  {
    id: 'l-1',
    categoryId: 'cat-1',
    title: 'Birinchi dars',
    description: null,
    durationSeconds: 300,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 1,
    sizeBytes: 1000,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'l-2',
    categoryId: 'cat-1',
    title: 'Ikkinchi dars',
    description: null,
    durationSeconds: 400,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 2,
    sizeBytes: 1000,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'l-3',
    categoryId: 'cat-1',
    title: 'Uchinchi dars',
    description: null,
    durationSeconds: 500,
    thumbnailUrl: null,
    isPublished: true,
    processingStatus: 'READY',
    sortOrder: 3,
    sizeBytes: 1000,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];
const sampleLessons = fixtures.map(toLesson);

describe('Lesson reorder utilities', () => {
  it('reorders lessons by drag indices and updates sortOrder sequentially', () => {
    const result = reorderLessonList(sampleLessons, 0, 2);
    expect(result.map((l) => l.id)).toEqual(['l-2', 'l-3', 'l-1']);
    expect(result.map((l) => l.sortOrder)).toEqual([1, 2, 3]);
  });

  it('moves lessons up and down cleanly and ignores out-of-bounds moves', () => {
    const movedDown = moveLessonByStep(sampleLessons, 'l-1', 'down');
    expect(movedDown.map((l) => l.id)).toEqual(['l-2', 'l-1', 'l-3']);

    const movedUp = moveLessonByStep(movedDown, 'l-3', 'up');
    expect(movedUp.map((l) => l.id)).toEqual(['l-2', 'l-3', 'l-1']);

    const unchanged = moveLessonByStep(sampleLessons, 'l-1', 'up');
    expect(unchanged).toBe(sampleLessons);
  });
});
