import type { VideoProcessingStatus } from '@/entities/lesson/model/types';
import type { UserAccess } from '@/entities/permission/model/types';

export interface PermissionTreeLesson {
  id: string;
  categoryId: string;
  title: string;
  isPublished: boolean;
  processingStatus: VideoProcessingStatus;
  durationSeconds: number;
  sortOrder: number;
}

export interface PermissionTreeCategory {
  id: string;
  title: string;
  isPublished: boolean;
  lessons: PermissionTreeLesson[];
}

export type TriState = true | false | 'mixed';

export type LessonInheritanceSource = 'ALL' | 'CATEGORY' | 'LESSON' | 'NONE';

export interface CategoryCheckState {
  checked: TriState;
  isDirectCategoryGrant: boolean;
  isInheritedFromAll: boolean;
  allExistingLessonsIndividuallySelected: boolean;
  selectedLessonsCount: number;
}

export function getGlobalCheckState(
  access: UserAccess,
  categories: PermissionTreeCategory[],
): TriState {
  if (access.mode === 'ALL') {
    return true;
  }
  if (categories.length === 0) {
    return false;
  }
  if (access.categoryIds.length > 0 || access.lessonIds.length > 0) {
    return 'mixed';
  }
  return false;
}

export function getCategoryCheckState(
  access: UserAccess,
  category: PermissionTreeCategory,
): CategoryCheckState {
  if (access.mode === 'ALL') {
    return {
      checked: true,
      isDirectCategoryGrant: false,
      isInheritedFromAll: true,
      allExistingLessonsIndividuallySelected: false,
      selectedLessonsCount: category.lessons.length,
    };
  }

  const isDirectCategoryGrant = access.categoryIds.includes(category.id);
  if (isDirectCategoryGrant) {
    return {
      checked: true,
      isDirectCategoryGrant: true,
      isInheritedFromAll: false,
      allExistingLessonsIndividuallySelected: false,
      selectedLessonsCount: category.lessons.length,
    };
  }

  const lessonSet = new Set(access.lessonIds);
  const selectedLessonsCount = category.lessons.filter((l) => lessonSet.has(l.id)).length;
  const allExistingLessonsIndividuallySelected =
    category.lessons.length > 0 && selectedLessonsCount === category.lessons.length;

  return {
    // Individual selection never auto-creates a CATEGORY grant, so parent stays indeterminate
    checked: selectedLessonsCount > 0 ? 'mixed' : false,
    isDirectCategoryGrant: false,
    isInheritedFromAll: false,
    allExistingLessonsIndividuallySelected,
    selectedLessonsCount,
  };
}

export function getLessonInheritanceSource(
  access: UserAccess,
  categoryId: string,
  lessonId: string,
): LessonInheritanceSource {
  if (access.mode === 'ALL') return 'ALL';
  if (access.categoryIds.includes(categoryId)) return 'CATEGORY';
  if (access.lessonIds.includes(lessonId)) return 'LESSON';
  return 'NONE';
}

export function isLessonChecked(
  access: UserAccess,
  categoryId: string,
  lessonId: string,
): boolean {
  return getLessonInheritanceSource(access, categoryId, lessonId) !== 'NONE';
}

export function setGlobalAllMode(access: UserAccess, enableAll: boolean): UserAccess {
  if (enableAll) {
    return {
      ...access,
      mode: 'ALL',
      categoryIds: [],
      lessonIds: [],
    };
  }
  return {
    ...access,
    mode: 'SELECTED',
  };
}

export function toggleCategoryGrant(
  access: UserAccess,
  category: PermissionTreeCategory,
): UserAccess {
  if (access.mode === 'ALL') {
    return access;
  }

  const categoryLessonIds = new Set(category.lessons.map((l) => l.id));
  const hasCategoryGrant = access.categoryIds.includes(category.id);

  if (hasCategoryGrant) {
    return {
      ...access,
      categoryIds: access.categoryIds.filter((id) => id !== category.id),
      lessonIds: access.lessonIds.filter((id) => !categoryLessonIds.has(id)),
    };
  }

  return {
    ...access,
    categoryIds: [...access.categoryIds, category.id],
    lessonIds: access.lessonIds.filter((id) => !categoryLessonIds.has(id)),
  };
}

export function needsCategorySplitOnLessonUncheck(
  access: UserAccess,
  categoryId: string,
): boolean {
  return access.mode === 'SELECTED' && access.categoryIds.includes(categoryId);
}

export function convertCategoryGrantAndExcludeLesson(
  access: UserAccess,
  category: PermissionTreeCategory,
  excludedLessonId: string,
): UserAccess {
  if (access.mode !== 'SELECTED' || !access.categoryIds.includes(category.id)) {
    return access;
  }

  const remainingLessonIds = category.lessons
    .filter((l) => l.id !== excludedLessonId)
    .map((l) => l.id);

  const nextLessonSet = new Set(access.lessonIds);
  for (const id of remainingLessonIds) {
    nextLessonSet.add(id);
  }

  return {
    ...access,
    categoryIds: access.categoryIds.filter((id) => id !== category.id),
    lessonIds: [...nextLessonSet],
  };
}

export function toggleIndividualLesson(
  access: UserAccess,
  category: PermissionTreeCategory,
  lessonId: string,
): UserAccess {
  if (access.mode === 'ALL') {
    return access;
  }

  if (access.categoryIds.includes(category.id)) {
    return convertCategoryGrantAndExcludeLesson(access, category, lessonId);
  }

  const exists = access.lessonIds.includes(lessonId);
  const nextLessonIds = exists
    ? access.lessonIds.filter((id) => id !== lessonId)
    : [...access.lessonIds, lessonId];

  // Explicitly NEVER promote to categoryIds even when all lessons are individually checked
  return {
    ...access,
    lessonIds: nextLessonIds,
  };
}

export function clearAllAccessSelections(access: UserAccess): UserAccess {
  return {
    ...access,
    mode: 'SELECTED',
    categoryIds: [],
    lessonIds: [],
  };
}

export function computeAccessSummary(
  access: UserAccess,
  categories: PermissionTreeCategory[],
): {
  selectedCategoriesCount: number;
  accessibleLessonsCount: number;
} {
  if (access.mode === 'ALL') {
    const publishedCategories = categories.filter(
      (c) => c.isPublished && c.lessons.some((l) => l.isPublished && l.processingStatus === 'READY'),
    );
    const totalLessons = publishedCategories.reduce(
      (sum, c) =>
        sum + c.lessons.filter((l) => l.isPublished && l.processingStatus === 'READY').length,
      0,
    );
    return {
      selectedCategoriesCount: categories.length,
      accessibleLessonsCount: totalLessons,
    };
  }

  const catSet = new Set(access.categoryIds);
  const lessonSet = new Set(access.lessonIds);

  let selectedCategoriesCount = 0;
  let accessibleLessonsCount = 0;

  for (const cat of categories) {
    const hasCat = catSet.has(cat.id);
    const selectedInCat = hasCat
      ? cat.lessons.length
      : cat.lessons.filter((l) => lessonSet.has(l.id)).length;

    if (hasCat || selectedInCat > 0) {
      selectedCategoriesCount += 1;
    }

    if (hasCat) {
      accessibleLessonsCount += cat.lessons.length;
    } else {
      accessibleLessonsCount += selectedInCat;
    }
  }

  return {
    selectedCategoriesCount,
    accessibleLessonsCount,
  };
}

export function areUserAccessEqual(a: UserAccess, b: UserAccess): boolean {
  if (a.mode !== b.mode || a.version !== b.version) {
    return false;
  }
  const sortA = [...a.categoryIds].sort();
  const sortB = [...b.categoryIds].sort();
  if (sortA.length !== sortB.length || sortA.some((v, i) => v !== sortB[i])) {
    return false;
  }
  const lesA = [...a.lessonIds].sort();
  const lesB = [...b.lessonIds].sort();
  return lesA.length === lesB.length && lesA.every((v, i) => v === lesB[i]);
}
