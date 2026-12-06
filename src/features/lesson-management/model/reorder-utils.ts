import type { Lesson } from '@/entities/lesson/model/types';

export function reorderLessonList(lessons: Lesson[], fromIndex: number, toIndex: number): Lesson[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= lessons.length ||
    toIndex >= lessons.length ||
    fromIndex === toIndex
  ) {
    return lessons;
  }

  const next = [...lessons];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) {
    return lessons;
  }
  next.splice(toIndex, 0, moved);

  return next.map((lesson, index) => ({
    ...lesson,
    sortOrder: index + 1,
  }));
}

export function moveLessonByStep(
  lessons: Lesson[],
  lessonId: string,
  direction: 'up' | 'down',
): Lesson[] {
  const currentIndex = lessons.findIndex((l) => l.id === lessonId);
  if (currentIndex === -1) {
    return lessons;
  }
  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  return reorderLessonList(lessons, currentIndex, targetIndex);
}
