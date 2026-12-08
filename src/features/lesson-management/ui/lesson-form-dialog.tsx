import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { PublicationStatus, Category } from '@/entities/category/model/types';
import type { AdminLesson } from '@/entities/lesson/model/types';
import { formatBytes, formatDuration } from '@/shared/lib/format';
import {
  Badge,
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
  initialLesson?: AdminLesson | null;
  isPending?: boolean;
  categories?: Category[];
  onSubmitValues: (values: {
    title: string;
    description: string | null;
    status: PublicationStatus;
    categoryId?: string;
  }) => Promise<void> | void;
}

function LessonFormBody({
  initialLesson,
  isPending,
  onClose,
  onSubmitValues,
  categories,
}: {
  initialLesson: AdminLesson | null;
  isPending: boolean;
  onClose: () => void;
  onSubmitValues: LessonFormDialogProps['onSubmitValues'];
  categories: Category[];
}) {
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const canPublish = !initialLesson || initialLesson.mediaAsset.processingStatus === 'READY';

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<LessonFormValues>({
    resolver: zodResolver(lessonFormSchema),
    defaultValues: {
      title: initialLesson?.title ?? '',
      description: initialLesson?.description ?? '',
      isPublished: initialLesson?.status === 'PUBLISHED',
      categoryId: initialLesson?.categoryId,
    },
  });

  const requestClose = () => {
    if (isPending) return;
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onClose();
  };

  const submitForm = async (values: LessonFormValues) => {
    await onSubmitValues({
      title: values.title.trim(),
      description: values.description?.trim() ? values.description.trim() : null,
      status: canPublish && values.isPublished ? 'PUBLISHED' : 'DRAFT',
      categoryId: values.categoryId,
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Videodarsni tahrirlash</DialogTitle>
        <DialogDescription>
          Dars nomi, izohi va nashr holatini yangilang. Videoni almashtirish uchun kartochkadagi
          &laquo;Videoni almashtirish&raquo; tugmasidan foydalaning.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        {categories.length > 0 ? (
          <div className="space-y-2">
            <Label htmlFor="lesson-category">Bo‘lim *</Label>
            <select
              id="lesson-category"
              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
              {...register('categoryId')}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}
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

        {initialLesson ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline">
              Davomiyligi: {formatDuration(initialLesson.mediaAsset.durationSeconds ?? 0)}
            </Badge>
            <Badge variant="outline">
              Hajmi: {formatBytes(Number(initialLesson.mediaAsset.sizeBytes) || 0)}
            </Badge>
          </div>
        ) : null}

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

      <ConfirmDialog
        open={discardConfirmOpen}
        onOpenChange={setDiscardConfirmOpen}
        title="Saqlanmagan o‘zgarishlar"
        description="Formada saqlanmagan o‘zgarishlar mavjud. Chiqishni tasdiqlaysizmi?"
        confirmLabel="Chiqish"
        cancelLabel="Qolish"
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          onClose();
        }}
      />
    </>
  );
}

export function LessonFormDialog({
  open,
  onOpenChange,
  initialLesson = null,
  isPending = false,
  onSubmitValues,
  categories = [],
}: LessonFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <LessonFormBody
            categories={categories}
            key={initialLesson?.id ?? 'new'}
            initialLesson={initialLesson}
            isPending={isPending}
            onClose={() => onOpenChange(false)}
            onSubmitValues={onSubmitValues}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
