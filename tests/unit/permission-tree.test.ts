import { describe, expect, it } from 'vitest';
import type { UserAccess } from '@/entities/permission/model/types';
import {
  areUserAccessEqual,
  computeAccessSummary,
  convertCategoryGrantAndExcludeLesson,
  getCategoryCheckState,
  getGlobalCheckState,
  isLessonChecked,
  needsCategorySplitOnLessonUncheck,
  setGlobalAllMode,
  toggleCategoryGrant,
  toggleIndividualLesson,
  type PermissionTreeCategory,
} from '@/features/permission-management/model/permission-tree';

const TREE: PermissionTreeCategory[] = [
  {
    id: 'cat-1',
    title: 'Oyoq massaji',
    sortOrder: 1,
    status: 'PUBLISHED',
    lessons: [
      {
        id: 'l-1',
        categoryId: 'cat-1',
        title: 'Dars 1',
        status: 'PUBLISHED',
        processingStatus: 'READY',
        durationSeconds: 300,
        sortOrder: 1,
      },
      {
        id: 'l-2',
        categoryId: 'cat-1',
        title: 'Dars 2',
        status: 'PUBLISHED',
        processingStatus: 'READY',
        durationSeconds: 300,
        sortOrder: 2,
      },
    ],
  },
  {
    id: 'cat-2',
    title: 'Qo‘l massaji',
    sortOrder: 2,
    status: 'PUBLISHED',
    lessons: [
      {
        id: 'l-3',
        categoryId: 'cat-2',
        title: 'Dars 3',
        status: 'PUBLISHED',
        processingStatus: 'READY',
        durationSeconds: 400,
        sortOrder: 1,
      },
    ],
  },
];

describe('Granular permission tree calculations', () => {
  it('handles ALL permission mode and inheritance across categories and lessons', () => {
    const base: UserAccess = { accessMode: 'SELECTED', categoryIds: [], lessonIds: [], version: 1 };
    const allAccess = setGlobalAllMode(base, true);

    expect(allAccess.accessMode).toBe('ALL');
    expect(getGlobalCheckState(allAccess, TREE)).toBe(true);
    expect(getCategoryCheckState(allAccess, TREE[0]!).checked).toBe(true);
    expect(getCategoryCheckState(allAccess, TREE[0]!).isInheritedFromAll).toBe(true);
    expect(isLessonChecked(allAccess, 'cat-1', 'l-1')).toBe(true);
  });

  it('handles CATEGORY grant and clears redundant individual lessonIds', () => {
    const start: UserAccess = {
      accessMode: 'SELECTED',
      categoryIds: [],
      lessonIds: ['l-1', 'l-3'],
      version: 1,
    };
    const updated = toggleCategoryGrant(start, TREE[0]!);

    expect(updated.categoryIds).toEqual(['cat-1']);
    expect(updated.lessonIds).toEqual(['l-3']);
    expect(getCategoryCheckState(updated, TREE[0]!).checked).toBe(true);
    expect(getCategoryCheckState(updated, TREE[0]!).isDirectCategoryGrant).toBe(true);
  });

  it('supports individual LESSON permission and indeterminate state without auto-creating CATEGORY grant', () => {
    const start: UserAccess = {
      accessMode: 'SELECTED',
      categoryIds: [],
      lessonIds: [],
      version: 1,
    };
    const oneLesson = toggleIndividualLesson(start, TREE[0]!, 'l-1');

    expect(oneLesson.lessonIds).toEqual(['l-1']);
    expect(oneLesson.categoryIds).toEqual([]);
    expect(getGlobalCheckState(oneLesson, TREE)).toBe('mixed');
    expect(getCategoryCheckState(oneLesson, TREE[0]!).checked).toBe('mixed');

    // Selecting all remaining lessons individually MUST NOT create a category grant
    const allLessonsIndividually = toggleIndividualLesson(oneLesson, TREE[0]!, 'l-2');
    expect(allLessonsIndividually.lessonIds).toEqual(['l-1', 'l-2']);
    expect(allLessonsIndividually.categoryIds).toEqual([]);
    const catState = getCategoryCheckState(allLessonsIndividually, TREE[0]!);
    expect(catState.isDirectCategoryGrant).toBe(false);
    expect(catState.allExistingLessonsIndividuallySelected).toBe(true);
    expect(catState.checked).toBe('mixed');
  });

  it('converts CATEGORY grant to remaining individual lessons when one lesson is unchecked', () => {
    const catGranted: UserAccess = {
      accessMode: 'SELECTED',
      categoryIds: ['cat-1'],
      lessonIds: [],
      version: 1,
    };

    expect(needsCategorySplitOnLessonUncheck(catGranted, 'cat-1')).toBe(true);
    const converted = convertCategoryGrantAndExcludeLesson(catGranted, TREE[0]!, 'l-1');

    expect(converted.categoryIds).toEqual([]);
    expect(converted.lessonIds).toEqual(['l-2']);
    expect(isLessonChecked(converted, 'cat-1', 'l-1')).toBe(false);
    expect(isLessonChecked(converted, 'cat-1', 'l-2')).toBe(true);
  });

  it('computes selection summary and equality checks accurately', () => {
    const accessA: UserAccess = {
      accessMode: 'SELECTED',
      categoryIds: ['cat-1'],
      lessonIds: ['l-3'],
      version: 1,
    };
    const accessB: UserAccess = {
      accessMode: 'SELECTED',
      categoryIds: ['cat-1'],
      lessonIds: ['l-3'],
      version: 1,
    };

    expect(computeAccessSummary(accessA, TREE)).toEqual({
      selectedCategoriesCount: 2,
      accessibleLessonsCount: 3,
    });
    expect(areUserAccessEqual(accessA, accessB)).toBe(true);
  });
});
