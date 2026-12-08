import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import type { Category } from '@/entities/category/model/types';
import { getErrorMessage } from '@/shared/api/errors';
import { uploadMultipartMediaFile, waitForMediaReady } from '@/shared/api/media-upload';
import {
  AuthenticatedImage,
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
import {
  categoryFormSchema,
  isSupportedCoverMimeType,
  MAX_COVER_SIZE_BYTES,
  type CategoryFormValues,
} from '../model/category-schema';

export interface CategoryFormSubmitValues {
  title: string;
  description: string | null;
  coverAssetId?: string | null;
}

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCategory?: Category | null;
  isPending?: boolean;
  onSubmitValues: (values: CategoryFormSubmitValues) => Promise<void> | void;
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
  const [selectedCoverFile, setSelectedCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      uploadAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
    };
  }, [coverPreviewUrl]);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      title: initialCategory?.title ?? '',
      description: initialCategory?.description ?? '',
    },
  });

  const busy = isPending || isUploadingCover;
  const hasUnsavedChanges = isDirty || Boolean(selectedCoverFile) || removeExistingCover;

  const requestClose = () => {
    if (busy) return;
    if (hasUnsavedChanges) {
      setDiscardConfirmOpen(true);
      return;
    }
    onClose();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!isSupportedCoverMimeType(file.type)) {
      setCoverError('Faqat JPG, PNG yoki WebP formatidagi rasmlarni yuklash mumkin.');
      return;
    }

    if (file.size > MAX_COVER_SIZE_BYTES) {
      setCoverError('Muqova rasmi hajmi 10 MB dan oshmasligi kerak.');
      return;
    }

    setCoverError(null);
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setSelectedCoverFile(file);
    setCoverPreviewUrl(nextUrl);
    setRemoveExistingCover(false);
  };

  const handleRemoveCover = () => {
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setSelectedCoverFile(null);
    setCoverPreviewUrl(null);
    setCoverError(null);
    if (initialCategory?.coverAssetId) {
      setRemoveExistingCover(true);
    }
  };

  const submitForm = async (values: CategoryFormValues) => {
    let coverAssetId: string | null | undefined = undefined;

    if (selectedCoverFile) {
      if (!isSupportedCoverMimeType(selectedCoverFile.type)) {
        setCoverError('Qo‘llab-quvvatlanmaydigan rasm formati.');
        return;
      }

      const controller = new AbortController();
      uploadAbortRef.current = controller;
      setIsUploadingCover(true);
      setCoverError(null);

      try {
        const uploaded = await uploadMultipartMediaFile({
          file: selectedCoverFile,
          kind: 'COVER',
          mimeType: selectedCoverFile.type,
          signal: controller.signal,
        });
        await waitForMediaReady(uploaded.id, controller.signal);
        coverAssetId = uploaded.id;
      } catch (err) {
        setCoverError(getErrorMessage(err));
        setIsUploadingCover(false);
        return;
      } finally {
        setIsUploadingCover(false);
      }
    } else if (removeExistingCover) {
      coverAssetId = null;
    }

    await onSubmitValues({
      title: values.title.trim(),
      description: values.description?.trim() ? values.description.trim() : null,
      ...(coverAssetId !== undefined ? { coverAssetId } : {}),
    });
  };

  const isEditing = Boolean(initialCategory);
  const existingCoverPath =
    !removeExistingCover && initialCategory?.coverAssetId
      ? `/admin/categories/${initialCategory.id}/cover`
      : null;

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

      <form
        onSubmit={(event) => {
          void handleSubmit(submitForm)(event);
        }}
        className="space-y-4"
        noValidate
      >
        <div className="space-y-2">
          <Label htmlFor="category-title">Bo‘lim nomi *</Label>
          <Input
            id="category-title"
            placeholder="Masalan: Oyoq massaji"
            hasError={Boolean(errors.title)}
            disabled={busy}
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
            disabled={busy}
            placeholder="Bo‘lim mazmuni haqida qisqacha ma’lumot..."
            className="w-full rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/75 focus-visible:border-primary-text focus-visible:outline-2 focus-visible:outline-primary-text"
            {...register('description')}
          />
          {errors.description ? (
            <p className="text-xs font-medium text-danger">{errors.description.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-cover-file">Muqova rasmi (ixtiyoriy)</Label>
          <input
            ref={fileInputRef}
            id="category-cover-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="rounded-[var(--radius-control)] border border-dashed border-border bg-surface-muted/40 p-3">
            {coverPreviewUrl ? (
              <div className="flex items-center gap-3">
                <img
                  src={coverPreviewUrl}
                  alt="Tanlangan muqova"
                  className="h-16 w-24 rounded-md border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-text-primary">
                    {selectedCoverFile?.name}
                  </p>
                  <p className="text-xs text-text-secondary">Saqlashda serverga yuklanadi</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={handleRemoveCover}
                  aria-label="Tanlangan muqovani olib tashlash"
                >
                  <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                </Button>
              </div>
            ) : existingCoverPath ? (
              <div className="flex items-center gap-3">
                <AuthenticatedImage
                  apiPath={existingCoverPath}
                  alt={initialCategory?.title ?? 'Bo‘lim muqovasi'}
                  className="h-16 w-24 rounded-md border border-border object-cover"
                  fallback={
                    <div className="flex h-16 w-24 items-center justify-center rounded-md border border-border bg-primary-light/50 text-primary-text">
                      <ImagePlus className="h-5 w-5" aria-hidden="true" />
                    </div>
                  }
                />
                <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Almashtirish
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={handleRemoveCover}
                  >
                    Olib tashlash
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <UploadCloud className="h-5 w-5 text-text-secondary" aria-hidden="true" />
                <p className="text-xs text-text-secondary">
                  JPG, PNG yoki WebP formatida rasm yuklang (maks. 10 MB)
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Rasm tanlash
                </Button>
              </div>
            )}
          </div>

          {coverError ? <p className="text-xs font-medium text-danger">{coverError}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={requestClose} disabled={busy}>
            Bekor qilish
          </Button>
          <Button type="submit" isLoading={busy}>
            {isUploadingCover ? 'Rasm yuklanmoqda...' : 'Saqlash'}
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
