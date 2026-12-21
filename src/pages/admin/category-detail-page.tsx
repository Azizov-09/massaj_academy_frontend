import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  MoreVertical,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { PublicationStatus } from '@/entities/category/model/types';
import type { AdminLesson } from '@/entities/lesson/model/types';
import {
  useCategoriesQuery,
  useCategoryDetailQuery,
  useUpdateCategoryMutation,
} from '@/features/category-management/model/use-categories';
import {
  CategoryFormDialog,
  type CategoryFormSubmitValues,
} from '@/features/category-management/ui/category-form-dialog';
import {
  moveLessonByStep,
  reorderLessonList,
} from '@/features/lesson-management/model/reorder-utils';
import {
  useCategoryLessonsQuery,
  useDeleteLessonMutation,
  useReorderLessonsMutation,
  useToggleLessonPublishMutation,
  useUpdateLessonMutation,
} from '@/features/lesson-management/model/use-lessons';
import { LessonFormDialog } from '@/features/lesson-management/ui/lesson-form-dialog';
import { LessonPreviewDialog } from '@/features/lesson-management/ui/lesson-preview-dialog';
import { retryMediaProcessingApi } from '@/features/video-upload/api/upload-api';
import { VideoUploadDialog } from '@/features/video-upload/ui/video-upload-dialog';
import { getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';
import {
  AuthenticatedImage,
  Badge,
  Button,
  Card,
  CardContent,
  CardGridSkeleton,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  useToast,
} from '@/shared/ui';

export default function AdminCategoryDetailPage() {
  const { categoryId = '' } = useParams();
  const toast = useToast();

  const {
    data: category,
    isLoading: categoryLoading,
    isError: categoryError,
    error: categoryErrObj,
    refetch: refetchCategory,
  } = useCategoryDetailQuery(categoryId);

  const {
    data: lessonsData,
    isLoading: lessonsLoading,
    isError: lessonsError,
    error: lessonsErrObj,
    refetch: refetchLessons,
  } = useCategoryLessonsQuery(categoryId, { limit: 100 });

  const { data: categoriesData } = useCategoriesQuery({ limit: 50 });
  const updateCategoryMutation = useUpdateCategoryMutation(categoryId);

  const updateLessonMutation = useUpdateLessonMutation(categoryId);
  const togglePublishMutation = useToggleLessonPublishMutation(categoryId);
  const deleteLessonMutation = useDeleteLessonMutation(categoryId);
  const reorderMutation = useReorderLessonsMutation(categoryId);

  const [optimisticLessons, setOptimisticLessons] = useState<AdminLesson[] | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);

  const [editCategoryOpen, setEditCategoryOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [replaceLesson, setReplaceLesson] = useState<AdminLesson | null>(null);
  const [editingLesson, setEditingLesson] = useState<AdminLesson | null>(null);
  const [previewLesson, setPreviewLesson] = useState<AdminLesson | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<AdminLesson | null>(null);

  const rawLessons = lessonsData?.items;
  const serverLessons = useMemo(() => {
    if (!rawLessons) return [];
    return [...rawLessons].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [rawLessons]);

  const orderedLessons = optimisticLessons ?? serverLessons;

  if (categoryLoading || lessonsLoading) {
    return <CardGridSkeleton count={3} />;
  }

  if (categoryError || lessonsError || !category) {
    return (
      <ErrorState
        description={getErrorMessage(categoryErrObj ?? lessonsErrObj)}
        onRetry={() => {
          void refetchCategory();
          void refetchLessons();
        }}
      />
    );
  }

  const commitReorder = async (nextLessons: AdminLesson[], previousLessons: AdminLesson[]) => {
    setOptimisticLessons(nextLessons);
    try {
      await reorderMutation.mutateAsync(nextLessons.map((l) => l.id));
      setOptimisticLessons(null);
      toast.success('Tartib saqlandi', 'Videodarslar tartibi yangilandi.');
    } catch (err) {
      setOptimisticLessons(previousLessons);
      toast.error('Tartibni saqlashda xatolik', getErrorMessage(err));
    }
  };

  const handleStepMove = (lessonId: string, direction: 'up' | 'down') => {
    const next = moveLessonByStep(orderedLessons, lessonId, direction);
    if (next === orderedLessons) return;
    void commitReorder(next, orderedLessons);
  };

  const handleDropOnLesson = (targetLessonId: string) => {
    if (!draggedLessonId || draggedLessonId === targetLessonId) {
      setDraggedLessonId(null);
      return;
    }
    const fromIndex = orderedLessons.findIndex((l) => l.id === draggedLessonId);
    const toIndex = orderedLessons.findIndex((l) => l.id === targetLessonId);
    setDraggedLessonId(null);

    const next = reorderLessonList(orderedLessons, fromIndex, toIndex);
    if (next !== orderedLessons) {
      void commitReorder(next, orderedLessons);
    }
  };

  const handleUpdateCategory = async (values: CategoryFormSubmitValues) => {
    try {
      await updateCategoryMutation.mutateAsync(values);
      toast.success('Bo‘lim yangilandi', values.title);
      setEditCategoryOpen(false);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleRetryProcessing = async (lesson: AdminLesson) => {
    const failedAssetId =
      lesson.pendingMediaAsset?.processingStatus === 'FAILED'
        ? lesson.pendingMediaAsset.id
        : lesson.mediaAsset.id;
    try {
      await retryMediaProcessingApi(failedAssetId);
      toast.success('Qayta ishlash boshlandi', lesson.title);
      void refetchLessons();
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleUpdateLesson = async (values: {
    title: string;
    description: string | null;
    status: PublicationStatus;
    categoryId?: string;
  }) => {
    if (!editingLesson) return;
    try {
      await updateLessonMutation.mutateAsync({
        lessonId: editingLesson.id,
        payload: values,
      });
      toast.success('Videodars yangilandi', values.title);
      setEditingLesson(null);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleToggleLessonPublish = async (lesson: AdminLesson) => {
    const nextStatus: PublicationStatus = lesson.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const updated = await togglePublishMutation.mutateAsync({
        lessonId: lesson.id,
        status: nextStatus,
      });
      toast.success(
        updated.status === 'PUBLISHED'
          ? 'Videodars nashr qilindi'
          : 'Videodars qoralamaga qaytarildi',
        updated.title,
      );
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleDeleteLesson = async () => {
    if (!deletingLesson) return;
    try {
      await deleteLessonMutation.mutateAsync(deletingLesson.id);
      toast.success('Videodars o‘chirildi', deletingLesson.title);
      setDeletingLesson(null);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const categoryPublished = category.status === 'PUBLISHED';

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-between">
            <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
              <Link to={ROUTES.ADMIN_CATEGORIES}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span className="sm:hidden">Ortga</span>
                <span className="hidden sm:inline">Orqaga qaytish</span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:ml-auto sm:w-auto"
              onClick={() => setEditCategoryOpen(true)}
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">Tahrirlash</span>
              <span className="hidden sm:inline">Bo‘limni tahrirlash</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="col-span-2 w-full sm:col-auto sm:w-auto"
              onClick={() => setUploadDialogOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Video qo‘shish
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold text-text-primary">{category.title}</h2>
              <Badge variant={categoryPublished ? 'success' : 'secondary'}>
                {categoryPublished ? 'Nashr qilingan' : 'Qoralama'}
              </Badge>
              <Badge variant="outline">{orderedLessons.length} ta videodars</Badge>
            </div>
            <p className="text-sm leading-relaxed text-text-secondary">
              {category.description ?? 'Bo‘lim uchun izoh kiritilmagan.'}
            </p>
          </div>
        </CardContent>
      </Card>

      {orderedLessons.length === 0 ? (
        <EmptyState
          title="Bu bo‘limda hali videodarslar yo‘q"
          description="Birinchi videodarsni qo‘shib, o‘quv dasturini shakllantiring."
          action={
            <Button type="button" onClick={() => setUploadDialogOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Video qo‘shish
            </Button>
          }
        />
      ) : (
        <div className="space-y-3" aria-label="Videodarslar ro‘yxati">
          <p className="text-xs text-text-secondary">
            {orderedLessons.length < 2
              ? 'Tartiblash uchun bo‘limda kamida 2 ta videodars bo‘lishi kerak.'
              : 'Tartibni o‘zgartirish uchun yuqori/past tugmalaridan foydalaning. Kompyuterda kartochkani sudrab ham tartiblash mumkin.'}
          </p>

          {orderedLessons.map((lesson, index) => {
            const isLessonPublished = lesson.status === 'PUBLISHED';
            const processingStatus = lesson.mediaAsset.processingStatus;
            const isReady = processingStatus === 'READY';
            const isFailed =
              processingStatus === 'FAILED' ||
              lesson.pendingMediaAsset?.processingStatus === 'FAILED';

            return (
              <Card
                key={lesson.id}
                draggable
                onDragStart={() => setDraggedLessonId(lesson.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnLesson(lesson.id)}
                onDragEnd={() => setDraggedLessonId(null)}
                className={cn(
                  'transition-colors',
                  draggedLessonId === lesson.id && 'border-primary bg-primary-light/30',
                )}
              >
                <CardContent className="flex flex-col gap-4 pt-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex flex-col items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        aria-label={`${lesson.title} darsini tartiblash (Yuqori/Past strelka)`}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            handleStepMove(lesson.id, 'up');
                          } else if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            handleStepMove(lesson.id, 'down');
                          }
                        }}
                        className="flex h-8 w-8 cursor-grab items-center justify-center rounded-md border border-border bg-surface-muted text-text-secondary hover:text-text-primary active:cursor-grabbing"
                      >
                        <GripVertical className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="text-[11px] font-semibold text-text-secondary">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-border bg-primary-light/60">
                      <AuthenticatedImage
                        apiPath={isReady ? `/admin/lessons/${lesson.id}/thumbnail` : null}
                        alt={lesson.title}
                        className="h-full w-full object-cover"
                        fallback={<Film className="h-6 w-6 text-primary-text" aria-hidden="true" />}
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-text-primary">{lesson.title}</h3>
                        <Badge variant={isLessonPublished ? 'success' : 'secondary'}>
                          {isLessonPublished ? 'Nashr qilingan' : 'Qoralama'}
                        </Badge>
                        <Badge
                          variant={
                            processingStatus === 'READY'
                              ? 'success'
                              : processingStatus === 'FAILED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {processingStatus === 'READY'
                            ? 'Tayyor'
                            : processingStatus === 'FAILED'
                              ? 'Xatolik'
                              : `Qayta ishlanmoqda (${lesson.mediaAsset.processingProgress}%)`}
                        </Badge>
                        {lesson.pendingMediaAsset ? (
                          <Badge variant="warning">
                            Yangi video:{' '}
                            {lesson.pendingMediaAsset.processingStatus === 'FAILED'
                              ? 'Xatolik'
                              : `${lesson.pendingMediaAsset.processingProgress}%`}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                        {lesson.description ?? 'Izoh kiritilmagan.'}
                      </p>
                      <p className="text-xs font-medium text-text-secondary">
                        Davomiyligi: {formatDuration(lesson.mediaAsset.durationSeconds ?? 0)}
                      </p>
                    </div>
                  </div>

                  <div className="hidden w-full gap-2 lg:flex lg:w-auto lg:flex-wrap lg:shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="w-full lg:w-10"
                      disabled={index === 0 || reorderMutation.isPending}
                      aria-label={`${lesson.title} ni yuqoriga siljitish`}
                      onClick={() => handleStepMove(lesson.id, 'up')}
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="w-full lg:w-10"
                      disabled={index === orderedLessons.length - 1 || reorderMutation.isPending}
                      aria-label={`${lesson.title} ni pastga siljitish`}
                      onClick={() => handleStepMove(lesson.id, 'down')}
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="w-full lg:w-auto"
                      onClick={() => setPreviewLesson(lesson)}
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Ko‘rish
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="col-span-2 w-full sm:col-span-3 lg:col-auto lg:w-auto"
                      disabled={!isReady || togglePublishMutation.isPending}
                      title={
                        !isReady ? 'Video tayyor bo‘lmaguncha nashr qilib bo‘lmaydi' : undefined
                      }
                      onClick={() => void handleToggleLessonPublish(lesson)}
                    >
                      {isLessonPublished ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Nashrdan olish
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Nashr qilish
                        </>
                      )}
                    </Button>
                    {isFailed ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="col-span-2 w-full sm:col-span-3 lg:col-auto lg:w-auto"
                        onClick={() => void handleRetryProcessing(lesson)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Qayta ishlash
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="col-span-2 w-full sm:col-span-3 lg:col-auto lg:w-auto"
                      onClick={() => setReplaceLesson(lesson)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Videoni almashtirish
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full lg:w-auto"
                      onClick={() => setEditingLesson(lesson)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Tahrirlash
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="w-full lg:w-10"
                      aria-label={`${lesson.title} ni o‘chirish`}
                      onClick={() => setDeletingLesson(lesson)}
                    >
                      <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      <span className="lg:hidden">O‘chirish</span>
                    </Button>
                  </div>
                  <div className="flex w-full items-center gap-2 lg:hidden">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-w-0 flex-1"
                      onClick={() => setPreviewLesson(lesson)}
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Ko‘rish
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-w-0 flex-1"
                      onClick={() => setEditingLesson(lesson)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Tahrirlash
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 shrink-0"
                          aria-label={`${lesson.title} qo‘shimcha amallar`}
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          disabled={index === 0 || reorderMutation.isPending}
                          onSelect={() => handleStepMove(lesson.id, 'up')}
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          Yuqoriga siljitish
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={index === orderedLessons.length - 1 || reorderMutation.isPending}
                          onSelect={() => handleStepMove(lesson.id, 'down')}
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          Pastga siljitish
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          disabled={!isReady || togglePublishMutation.isPending}
                          onSelect={() => void handleToggleLessonPublish(lesson)}
                        >
                          {isLessonPublished ? (
                            <>
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                              Nashrdan olish
                            </>
                          ) : (
                            <>
                              <Eye className="h-4 w-4" aria-hidden="true" />
                              Nashr qilish
                            </>
                          )}
                        </DropdownMenuItem>
                        {isFailed ? (
                          <DropdownMenuItem onSelect={() => void handleRetryProcessing(lesson)}>
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            Qayta ishlash
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuItem onSelect={() => setReplaceLesson(lesson)}>
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          Videoni almashtirish
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive onSelect={() => setDeletingLesson(lesson)}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          O‘chirish
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CategoryFormDialog
        open={editCategoryOpen}
        onOpenChange={setEditCategoryOpen}
        initialCategory={category}
        isPending={updateCategoryMutation.isPending}
        onSubmitValues={handleUpdateCategory}
      />

      <VideoUploadDialog
        open={uploadDialogOpen || Boolean(replaceLesson)}
        onOpenChange={(open) => {
          if (!open) {
            setUploadDialogOpen(false);
            setReplaceLesson(null);
          }
        }}
        categories={categoriesData?.items ?? [category]}
        defaultCategoryId={category.id}
        nextSortOrder={orderedLessons.length}
        replaceLesson={replaceLesson}
      />

      <LessonFormDialog
        categories={categoriesData?.items ?? [category]}
        open={Boolean(editingLesson)}
        onOpenChange={(open) => {
          if (!open) setEditingLesson(null);
        }}
        initialLesson={editingLesson}
        isPending={updateLessonMutation.isPending}
        onSubmitValues={handleUpdateLesson}
      />

      <LessonPreviewDialog lesson={previewLesson} onClose={() => setPreviewLesson(null)} />

      <ConfirmDialog
        open={Boolean(deletingLesson)}
        onOpenChange={(open) => {
          if (!open) setDeletingLesson(null);
        }}
        title="Videodarsni o‘chirish"
        description={`«${deletingLesson?.title ?? ''}» videodarsini o‘chirishni tasdiqlaysizmi? Bu amalni ortga qaytarib bo‘lmaydi.`}
        confirmLabel="O‘chirish"
        isLoading={deleteLessonMutation.isPending}
        onConfirm={handleDeleteLesson}
      />
    </div>
  );
}
