import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { Lesson } from '@/entities/lesson/model/types';
import {
  Button,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from '@/shared/ui';
import { lessonFormSchema, type LessonFormValues } from '../model/lesson-schema';

interface LessonFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialLesson?: Lesson | null;
  isPending?: boolean;
  onSubmitValues: (values: {
    title: string;
    description: string | null;
    durationSeconds: number;
    thumbnailUrl: string | null;
    isPublished: boolean;
  }) => Promise<void> | void;
}

export function LessonFormDialog({
  open,
  onOpenChange,
  initialLesson = null,
  isPending = false,
  onSubmitValues,
}: LessonFormDialogProps) {
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const canPublish = !initialLesson || initialLesson.processingStatus === 'READY';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(lessonFormSchema),
    defaultValues: {
      title: initialLesson?.title ?? '',
      description: initialLesson?.description ?? '',
      durationMinutes: initialLesson ? Math.max(1, Math.round(initialLesson.durationSeconds / 60)) : 10,
      thumbnailUrl: initialLesson?.thumbnailUrl ?? '',
      isPublished: initialLesson?.isPublished ?? false,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: initialLesson?.title ?? '',
        description: initialLesson?.description ?? '',
        durationMinutes: initialLesson
          ? Math.max(1, Math.round(initialLesson.durationSeconds / 60))
          : 10,
        thumbnailUrl: initialLesson?.thumbnailUrl ?? '',
        isPublished: initialLesson?.isPublished ?? false,
      });
      setDiscardConfirmOpen(false);
    }
  }, [open, initialLesson, reset]);

  const requestClose = () => {
    if (isPending) return;
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onOpenChange(false);
  };

  const submitForm = async (values: LessonFormValues) => {
    await onSubmitValues({
      title: values.title.trim(),
      description: values.description?.trim() ? values.description.trim() : null,
      durationSeconds: Math.round(values.durationMinutes * 60),
      thumbnailUrl: values.thumbnailUrl?.trim() ? values.thumbnailUrl.trim() : null,
      isPublished: canPublish ? values.isPublished : false,
    });
  };

  const isEditing = Boolean(initialLesson);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            requestClose();
          } else {
            onOpenChange(true);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Videodarsni tahrirlash' : 'Yangi videodars qo‘shish'}</DialogTitle>
            <DialogDescription>
              Dars nomi, izohi va davomiyligini kiriting. To‘liq fayl yuklash keyingi bosqichda
              ulanadi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="lesson-title">Video nomi *</Label>
              <Input
                id="lesson-title"
                placeholder="Masalan: Oyoq panjasi massaji asoslari"
                hasError={Boolean(errors.title)}
                {...register('title')}
              />
              {errors.title ? (
                <p className="text-xs font-medium text-danger">{errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-description">Qisqa izoh</Label>
              <textarea
                id="lesson-description"
                rows={3}
                placeholder="Darsda o‘rganiladigan asosiy texnikalar..."
                className="w-full rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/75 focus-visible:border-primary-text focus-visible:outline-2 focus-visible:outline-primary-text"
                {...register('description')}
              />
              {errors.description ? (
                <p className="text-xs font-medium text-danger">{errors.description.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lesson-duration">Davomiyligi (daqiqa) *</Label>
                <Input
                  id="lesson-duration"
                  type="number"
                  min={1}
                  max={300}
                  hasError={Boolean(errors.durationMinutes)}
                  {...register('durationMinutes')}
                />
                {errors.durationMinutes ? (
                  <p className="text-xs font-medium text-danger">
                    {errors.durationMinutes.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="lesson-thumbnail">Thumbnail havolasi (ixtiyoriy)</Label>
                <Input
                  id="lesson-thumbnail"
                  type="url"
                  placeholder="https://example.com/thumb.jpg"
                  hasError={Boolean(errors.thumbnailUrl)}
                  {...register('thumbnailUrl')}
                />
                {errors.thumbnailUrl ? (
                  <p className="text-xs font-medium text-danger">{errors.thumbnailUrl.message}</p>
                ) : null}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-control)] border border-border bg-surface-muted p-3">
              <input
                type="checkbox"
                disabled={!canPublish}
                className="h-4 w-4 accent-primary"
                {...register('isPublished')}
              />
              <span className="text-sm text-text-primary">
                Darhol nashr qilish
                {!canPublish ? ' (Video tayyor bo‘lmaguncha nashr qilib bo‘lmaydi)' : ''}
              </span>
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={requestClose} disabled={isPending}>
                Bekor qilish
              </Button>
              <Button type="submit" isLoading={isPending}>
                Saqlash
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={discardConfirmOpen}
        onOpenChange={setDiscardConfirmOpen}
        title="Saqlanmagan o‘zgarishlar"
        description="Formada saqlanmagan o‘zgarishlar mavjud. Chiqishni tasdiqlaysizmi?"
        confirmLabel="Chiqish"
        cancelLabel="Qolish"
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
