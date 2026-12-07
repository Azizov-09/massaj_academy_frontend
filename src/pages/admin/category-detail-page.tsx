import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Lesson } from '@/entities/lesson/model/types';
import {
  useCategoriesQuery,
  useCategoryDetailQuery,
  useUpdateCategoryMutation,
} from '@/features/category-management/model/use-categories';
import { CategoryFormDialog } from '@/features/category-management/ui/category-form-dialog';
import {
  moveLessonByStep,
  reorderLessonList,
} from '@/features/lesson-management/model/reorder-utils';
import {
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
  Badge,
  Button,
  Card,
  CardContent,
  CardGridSkeleton,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  useToast,
} from '@/shared/ui';

export default function AdminCategoryDetailPage() {
  const { categoryId = '' } = useParams();
  const toast = useToast();

  const { data, isLoading, isError, error, refetch } = useCategoryDetailQuery(categoryId);
  const { data: categoriesData } = useCategoriesQuery({ status: 'ALL' });
  const updateCategoryMutation = useUpdateCategoryMutation(categoryId);

  const updateLessonMutation = useUpdateLessonMutation(categoryId);
  const togglePublishMutation = useToggleLessonPublishMutation(categoryId);
  const deleteLessonMutation = useDeleteLessonMutation(categoryId);
  const reorderMutation = useReorderLessonsMutation(categoryId);

  const [optimisticLessons, setOptimisticLessons] = useState<Lesson[] | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);

  const [editCategoryOpen, setEditCategoryOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [replaceLesson, setReplaceLesson] = useState<Lesson | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<Lesson | null>(null);

  const rawLessons = data?.lessons;
  const serverLessons = useMemo(() => {
    if (!rawLessons) return [];
    return [...rawLessons].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [rawLessons]);

  const orderedLessons = optimisticLessons ?? serverLessons;

  if (isLoading) {
    return <CardGridSkeleton count={3} />;
  }

  if (isError || !data) {
    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const { category } = data;

  const commitReorder = async (nextLessons: Lesson[], previousLessons: Lesson[]) => {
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

  const handleUpdateCategory = async (values: {
    title: string;
    description: string | null;
    coverImageUrl: string | null;
  }) => {
    try {
      await updateCategoryMutation.mutateAsync(values);
      toast.success('Bo‘lim yangilandi', values.title);
      setEditCategoryOpen(false);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleRetryProcessing = async (lesson: Lesson) => {
    try {
      await retryMediaProcessingApi(lesson.id);
      toast.success('Qayta ishlash boshlandi', lesson.title);
      void refetch();
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleUpdateLesson = async (values: {
    title: string;
    description: string | null;
    durationSeconds: number;
    thumbnailUrl: string | null;
    isPublished: boolean;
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

  const handleToggleLessonPublish = async (lesson: Lesson) => {
    try {
      const updated = await togglePublishMutation.mutateAsync({
        lessonId: lesson.id,
        isPublished: !lesson.isPublished,
      });
      toast.success(
        updated.isPublished ? 'Videodars nashr qilindi' : 'Videodars qoralamaga qaytarildi',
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button asChild variant="outline" size="sm">
              <Link to={ROUTES.ADMIN_CATEGORIES}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Orqaga qaytish
              </Link>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditCategoryOpen(true)}
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Bo‘limni tahrirlash
              </Button>
              <Button type="button" size="sm" onClick={() => setUploadDialogOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Video qo‘shish
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold text-text-primary">{category.title}</h2>
              <Badge variant={category.isPublished ? 'success' : 'secondary'}>
                {category.isPublished ? 'Nashr qilingan' : 'Qoralama'}
              </Badge>
              <Badge variant="outline">{orderedLessons.length} ta videodars</Badge>
            </div>
            <p className="text-sm leading-relaxed text-text-secondary">
              {category.description ?? 'Bo‘lim uchun izoh kiritilmagan.'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Lessons List */}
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
            Tartibni o‘zgartirish uchun kartochkani sudrang yoki yuqori/past tugmalaridan (yoki
            klaviaturada Yuqoriga/Pastga strelkalaridan) foydalaning.
          </p>

          {orderedLessons.map((lesson, index) => (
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
                  {/* Drag + Keyboard reorder handle */}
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
                      #{lesson.sortOrder}
                    </span>
                  </div>

                  {/* Thumbnail */}
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-border bg-primary-light/60">
                    {lesson.thumbnailUrl ? (
                      <img
                        src={lesson.thumbnailUrl}
                        alt={lesson.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Film className="h-6 w-6 text-primary-text" aria-hidden="true" />
                    )}
                  </div>

                  {/* Lesson metadata */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-text-primary">{lesson.title}</h3>
                      <Badge variant={lesson.isPublished ? 'success' : 'secondary'}>
                        {lesson.isPublished ? 'Nashr qilingan' : 'Qoralama'}
                      </Badge>
                      <Badge
                        variant={
                          lesson.processingStatus === 'READY'
                            ? 'success'
                            : lesson.processingStatus === 'PROCESSING'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {lesson.processingStatus === 'READY'
                          ? 'Tayyor'
                          : lesson.processingStatus === 'PROCESSING'
                            ? 'Qayta ishlanmoqda'
                            : 'Xatolik'}
                      </Badge>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                      {lesson.description ?? 'Izoh kiritilmagan.'}
                    </p>
                    <p className="text-xs font-medium text-text-secondary">
                      Davomiyligi: {formatDuration(lesson.durationSeconds)}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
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
                    onClick={() => setPreviewLesson(lesson)}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Ko‘rish
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      lesson.processingStatus !== 'READY' || togglePublishMutation.isPending
                    }
                    title={
                      lesson.processingStatus !== 'READY'
                        ? 'Video tayyor bo‘lmaguncha nashr qilib bo‘lmaydi'
                        : undefined
                    }
                    onClick={() => void handleToggleLessonPublish(lesson)}
                  >
                    {lesson.isPublished ? (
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
                  {lesson.processingStatus === 'FAILED' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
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
                    onClick={() => setReplaceLesson(lesson)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Videoni almashtirish
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingLesson(lesson)}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Tahrirlash
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`${lesson.title} ni o‘chirish`}
                    onClick={() => setDeletingLesson(lesson)}
                  >
                    <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Category Dialog */}
      <CategoryFormDialog
        open={editCategoryOpen}
        onOpenChange={setEditCategoryOpen}
        initialCategory={category}
        isPending={updateCategoryMutation.isPending}
        onSubmitValues={handleUpdateCategory}
      />

      {/* Video Upload Dialog (New Upload & Video Replacement) */}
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
        nextSortOrder={orderedLessons.length + 1}
        replaceLesson={replaceLesson}
      />

      {/* Edit Lesson Dialog */}
      <LessonFormDialog
        open={Boolean(editingLesson)}
        onOpenChange={(open) => {
          if (!open) setEditingLesson(null);
        }}
        initialLesson={editingLesson}
        isPending={updateLessonMutation.isPending}
        onSubmitValues={handleUpdateLesson}
      />

      {/* Preview Dialog */}
      <LessonPreviewDialog lesson={previewLesson} onClose={() => setPreviewLesson(null)} />

      {/* Delete Lesson Confirmation */}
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
