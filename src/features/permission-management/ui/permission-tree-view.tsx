import { Check, ChevronDown, ChevronRight, Folder, Minus, Video } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { UserAccess } from '@/entities/permission/model/types';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';
import {
  getCategoryCheckState,
  getGlobalCheckState,
  getLessonInheritanceSource,
  isLessonChecked,
  type PermissionTreeCategory,
  type TriState,
} from '../model/permission-tree';

function TriStateCheckbox({ state, disabled }: { state: TriState; disabled?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border transition-colors',
        state === true
          ? 'border-primary bg-primary text-primary-foreground'
          : state === 'mixed'
            ? 'border-primary-text bg-primary-light text-primary-text'
            : 'border-border bg-surface',
        disabled && 'opacity-65',
      )}
    >
      {state === true ? (
        <Check className="h-3.5 w-3.5" strokeWidth={2.7} />
      ) : state === 'mixed' ? (
        <Minus className="h-3.5 w-3.5" strokeWidth={2.7} />
      ) : null}
    </span>
  );
}

interface PermissionTreeViewProps {
  access: UserAccess;
  categories: PermissionTreeCategory[];
  searchQuery: string;
  expandedCategoryIds: Set<string>;
  onToggleExpand: (categoryId: string) => void;
  onToggleGlobal: () => void;
  onToggleCategory: (category: PermissionTreeCategory) => void;
  onToggleLesson: (category: PermissionTreeCategory, lessonId: string) => void;
}

export function PermissionTreeView({
  access,
  categories,
  searchQuery,
  expandedCategoryIds,
  onToggleExpand,
  onToggleGlobal,
  onToggleCategory,
  onToggleLesson,
}: PermissionTreeViewProps) {
  const treeRef = useRef<HTMLDivElement | null>(null);
  const [focusedId, setFocusedId] = useState<string>('global');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return categories;
    return categories
      .map((cat) => {
        const catMatches = cat.title.toLowerCase().includes(normalizedQuery);
        const matchingLessons = cat.lessons.filter((l) =>
          l.title.toLowerCase().includes(normalizedQuery),
        );
        if (catMatches) return cat;
        if (matchingLessons.length > 0) {
          return { ...cat, lessons: matchingLessons };
        }
        return null;
      })
      .filter((c): c is PermissionTreeCategory => c !== null);
  }, [categories, normalizedQuery]);

  const globalState = useMemo(() => getGlobalCheckState(access, categories), [access, categories]);

  // Ordered list of visible focusable treeitem node ids for ArrowUp/ArrowDown navigation
  const visibleNodeIds = useMemo(() => {
    const ids: string[] = ['global'];
    for (const cat of filteredCategories) {
      ids.push(`cat:${cat.id}`);
      const isExpanded = Boolean(normalizedQuery) || expandedCategoryIds.has(cat.id);
      if (isExpanded) {
        for (const lesson of cat.lessons) {
          ids.push(`les:${lesson.id}`);
        }
      }
    }
    return ids;
  }, [filteredCategories, expandedCategoryIds, normalizedQuery]);

  const activeFocusedId = visibleNodeIds.includes(focusedId) ? focusedId : 'global';

  const moveFocusTo = (nodeId: string) => {
    setFocusedId(nodeId);
    const el = treeRef.current?.querySelector<HTMLElement>(`[data-tree-id="${nodeId}"]`);
    el?.focus();
  };

  const handleTreeKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    nodeId: string,
    opts: {
      type: 'global' | 'category' | 'lesson';
      category?: PermissionTreeCategory;
      lessonId?: string;
      isExpanded?: boolean;
    },
  ) => {
    if (event.target instanceof HTMLButtonElement && event.target !== event.currentTarget) return;
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(event.key))
      event.stopPropagation();
    const currentIndex = visibleNodeIds.indexOf(nodeId);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = visibleNodeIds[Math.min(visibleNodeIds.length - 1, currentIndex + 1)];
      if (next) moveFocusTo(next);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = visibleNodeIds[Math.max(0, currentIndex - 1)];
      if (prev) moveFocusTo(prev);
      return;
    }

    if (event.key === 'ArrowRight' && opts.type === 'category' && opts.category) {
      event.preventDefault();
      if (!opts.isExpanded) {
        onToggleExpand(opts.category.id);
      } else if (opts.category.lessons[0]) {
        moveFocusTo(`les:${opts.category.lessons[0].id}`);
      }
      return;
    }

    if (event.key === 'ArrowLeft') {
      if (opts.type === 'category' && opts.category && opts.isExpanded) {
        event.preventDefault();
        onToggleExpand(opts.category.id);
      } else if (opts.type === 'lesson' && opts.category) {
        event.preventDefault();
        moveFocusTo(`cat:${opts.category.id}`);
      }
      return;
    }

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (opts.type === 'global') {
        onToggleGlobal();
      } else if (opts.type === 'category' && opts.category) {
        onToggleCategory(opts.category);
      } else if (opts.type === 'lesson' && opts.category && opts.lessonId) {
        onToggleLesson(opts.category, opts.lessonId);
      }
    }
  };

  return (
    <div ref={treeRef} role="tree" aria-label="Darsliklarga ruxsat daraxti" className="space-y-3">
      {/* Root: Hammasini tanlash */}
      <div
        role="treeitem"
        tabIndex={activeFocusedId === 'global' ? 0 : -1}
        data-tree-id="global"
        aria-checked={globalState}
        aria-selected={globalState === true}
        onClick={onToggleGlobal}
        onKeyDown={(e) => handleTreeKeyDown(e, 'global', { type: 'global' })}
        className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary-text"
      >
        <div className="flex items-center gap-3">
          <TriStateCheckbox state={globalState} />
          <div>
            <p className="text-sm font-bold text-text-primary">Hammasini tanlash</p>
            <p className="text-xs text-text-secondary">
              Yoqilganda ALL rejimi faollashadi: hozirgi va kelajakdagi barcha nashr qilingan
              videolarga ruxsat beriladi.
            </p>
          </div>
        </div>
        <Badge variant={access.accessMode === 'ALL' ? 'default' : 'secondary'}>
          {access.accessMode === 'ALL' ? 'ALL rejimi' : 'SELECTED rejimi'}
        </Badge>
      </div>

      {/* Category items */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
          Qidiruv bo‘yicha bo‘lim yoki videodars topilmadi.
        </div>
      ) : (
        <div className="space-y-2.5" role="group">
          {filteredCategories.map((category) => {
            const catState = getCategoryCheckState(access, category);
            const isExpanded = Boolean(normalizedQuery) || expandedCategoryIds.has(category.id);
            const catNodeId = `cat:${category.id}`;

            return (
              <div
                key={category.id}
                role="treeitem"
                tabIndex={activeFocusedId === catNodeId ? 0 : -1}
                data-tree-id={catNodeId}
                aria-expanded={isExpanded}
                aria-checked={catState.checked}
                aria-selected={catState.checked === true}
                onKeyDown={(e) =>
                  handleTreeKeyDown(e, catNodeId, {
                    type: 'category',
                    category,
                    isExpanded,
                  })
                }
                className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface focus-visible:outline-2 focus-visible:outline-primary-text"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-muted/70 px-3 py-3 sm:px-4">
                  <div className="flex min-w-0 flex-1 basis-full items-center gap-2.5 sm:basis-auto">
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={
                        isExpanded ? `${category.title} ni yig‘ish` : `${category.title} ni ochish`
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleExpand(category.id);
                      }}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-surface hover:text-text-primary"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`${category.title} bo‘limini tanlash`}
                      disabled={access.accessMode === 'ALL'}
                      onClick={() => onToggleCategory(category)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left disabled:cursor-not-allowed"
                    >
                      <TriStateCheckbox
                        state={catState.checked}
                        disabled={access.accessMode === 'ALL'}
                      />
                      <Folder className="h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
                      <span className="break-words text-sm font-bold text-text-primary">
                        {category.title}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pl-9 sm:pl-0">
                    <Badge variant={category.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                      {category.status === 'PUBLISHED' ? 'Nashr qilingan' : 'Qoralama'}
                    </Badge>
                    {catState.isInheritedFromAll ? (
                      <Badge variant="default">ALL orqali</Badge>
                    ) : catState.isDirectCategoryGrant ? (
                      <Badge variant="default">Bo‘lim ruxsati</Badge>
                    ) : catState.allExistingLessonsIndividuallySelected ? (
                      <Badge variant="outline">Barcha darslar individual</Badge>
                    ) : catState.selectedLessonsCount > 0 ? (
                      <Badge variant="outline">
                        {catState.selectedLessonsCount} / {category.lessons.length}
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {category.status === 'DRAFT' &&
                (access.accessMode === 'ALL' || catState.checked !== false) ? (
                  <div className="flex items-start gap-2 border-t border-warning/30 bg-warning-light/50 px-4 py-3 text-xs text-text-secondary">
                    <span className="font-semibold text-text-primary">Bo‘lim qoralama holatida.</span>
                    <span>
                      {access.accessMode === 'ALL'
                        ? 'ALL rejimida o‘quvchi faqat nashr qilingan bo‘limlarni ko‘radi.'
                        : 'Tanlangan ruxsat bilan nashr qilingan va tayyor videolar o‘quvchiga ochiladi.'}
                    </span>
                  </div>
                ) : null}

                {isExpanded ? (
                  <div
                    role="group"
                    aria-label={`${category.title} videodarslari`}
                    className="divide-y divide-border border-t border-border bg-surface"
                  >
                    {category.lessons.length === 0 ? (
                      <p className="px-11 py-3 text-xs text-text-secondary">
                        Ushbu bo‘limda hozircha videodarslar mavjud emas.
                      </p>
                    ) : (
                      category.lessons.map((lesson) => {
                        const checked = isLessonChecked(access, category.id, lesson.id);
                        const source = getLessonInheritanceSource(access, category.id, lesson.id);
                        const lessonNodeId = `les:${lesson.id}`;

                        return (
                          <div
                            key={lesson.id}
                            role="treeitem"
                            tabIndex={activeFocusedId === lessonNodeId ? 0 : -1}
                            data-tree-id={lessonNodeId}
                            aria-checked={checked}
                            aria-selected={checked}
                            onClick={() => onToggleLesson(category, lesson.id)}
                            onKeyDown={(e) =>
                              handleTreeKeyDown(e, lessonNodeId, {
                                type: 'lesson',
                                category,
                                lessonId: lesson.id,
                              })
                            }
                            className="flex cursor-pointer flex-wrap items-center justify-between gap-2 py-3 pr-4 pl-10 transition-colors hover:bg-surface-muted/60 focus-visible:outline-2 focus-visible:outline-primary-text sm:pl-12"
                          >
                            <div className="flex min-w-0 flex-1 basis-full items-center gap-2.5 sm:basis-auto">
                              <TriStateCheckbox
                                state={checked}
                                disabled={access.accessMode === 'ALL'}
                              />
                              <Video
                                className="h-4 w-4 shrink-0 text-text-secondary"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="break-words text-sm font-medium text-text-primary">
                                  {lesson.title}
                                </p>
                                <p className="text-[11px] text-text-secondary">
                                  {formatDuration(lesson.durationSeconds)}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pl-7 sm:pl-0">
                              <Badge
                                variant={lesson.status === 'PUBLISHED' ? 'success' : 'secondary'}
                              >
                                {lesson.status === 'PUBLISHED' ? 'Nashr qilingan' : 'Qoralama'}
                              </Badge>
                              {lesson.processingStatus !== 'READY' ? (
                                <Badge
                                  variant={
                                    lesson.processingStatus === 'FAILED' ? 'danger' : 'warning'
                                  }
                                >
                                  {lesson.processingStatus === 'FAILED'
                                    ? 'Xatolik'
                                    : 'Qayta ishlanmoqda'}
                                </Badge>
                              ) : null}
                              {source === 'ALL' ? (
                                <Badge variant="default">ALL orqali</Badge>
                              ) : source === 'CATEGORY' ? (
                                <Badge variant="default">Bo‘limdan meros</Badge>
                              ) : source === 'LESSON' ? (
                                <Badge variant="outline">Individual</Badge>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
