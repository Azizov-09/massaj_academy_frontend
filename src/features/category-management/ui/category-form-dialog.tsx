import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { Category } from '@/entities/category/model/types';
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
import { categoryFormSchema, type CategoryFormValues } from '../model/category-schema';

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCategory?: Category | null;
  isPending?: boolean;
  onSubmitValues: (values: {
    title: string;
    description: string | null;
    coverImageUrl: string | null;
  }) => Promise<void> | void;
}

function CategoryFormBody({
  initialCategory,
  isPending,
  onClose,
  onSubmitValues,
}: {
  initialCategory: Category | null;
  isPending: boolean;
  onClose: () => void;
  onSubmitValues: CategoryFormDialogProps['onSubmitValues'];
}) {
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      title: initialCategory?.title ?? '',
      description: initialCategory?.description ?? '',
      coverImageUrl: initialCategory?.coverImageUrl ?? '',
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

  const submitForm = async (values: CategoryFormValues) => {
    await onSubmitValues({
      title: values.title.trim(),
      description: values.description?.trim() ? values.description.trim() : null,
      coverImageUrl: values.coverImageUrl?.trim() ? values.coverImageUrl.trim() : null,
    });
  };

  const isEditing = Boolean(initialCategory);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEditing ? 'Bo‘limni tahrirlash' : 'Yangi bo‘lim yaratish'}</DialogTitle>
        <DialogDescription>
          {isEditing
            ? 'Bo‘lim nomi, izohi yoki muqova rasmini yangilang.'
            : 'Darsliklar uchun yangi bo‘lim qo‘shing.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="category-title">Bo‘lim nomi *</Label>
          <Input
            id="category-title"
            placeholder="Masalan: Oyoq massaji"
            hasError={Boolean(errors.title)}
            {...register('title')}
          />
          {errors.title ? (
            <p className="text-xs font-medium text-danger">{errors.title.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-description">Izoh</Label>
          <textarea
            id="category-description"
            rows={3}
            placeholder="Bo‘lim mazmuni haqida qisqacha ma’lumot..."
            className="w-full rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/75 focus-visible:border-primary-text focus-visible:outline-2 focus-visible:outline-primary-text"
            {...register('description')}
          />
          {errors.description ? (
            <p className="text-xs font-medium text-danger">{errors.description.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-cover">Cover rasm havolasi (ixtiyoriy)</Label>
          <Input
            id="category-cover"
            type="url"
            placeholder="https://example.com/cover.jpg"
            hasError={Boolean(errors.coverImageUrl)}
            {...register('coverImageUrl')}
          />
          {errors.coverImageUrl ? (
            <p className="text-xs font-medium text-danger">{errors.coverImageUrl.message}</p>
          ) : null}
        </div>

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

export function CategoryFormDialog({
  open,
  onOpenChange,
  initialCategory = null,
  isPending = false,
  onSubmitValues,
}: CategoryFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <CategoryFormBody
            key={initialCategory?.id ?? 'new'}
            initialCategory={initialCategory}
            isPending={isPending}
            onClose={() => onOpenChange(false)}
            onSubmitValues={onSubmitValues}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
