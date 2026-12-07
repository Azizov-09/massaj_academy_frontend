import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Film,
  RefreshCw,
  RotateCcw,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Category } from '@/entities/category/model/types';
import type { Lesson } from '@/entities/lesson/model/types';
import { toggleLessonPublishApi } from '@/features/lesson-management/api/lesson-api';
import { useAuth } from '@/features/authentication/model/auth-context';
import { getErrorMessage } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/query-keys';
import { cn } from '@/shared/lib/cn';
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
  useToast,
} from '@/shared/ui';
import { useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_VIDEO_UPLOAD_CONFIG,
  validateVideoFile,
  type VideoUploadConfig,
} from '../model/upload-config';
import { useVideoUploadController } from '../model/use-video-upload';

interface VideoUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  defaultCategoryId: string;
  nextSortOrder: number;
  replaceLesson?: Lesson | null;
  config?: VideoUploadConfig;
}

const STAGE_LABELS = {
  IDLE: 'Tayyorlanmoqda',
  UPLOADING: 'Yuklanmoqda',
  UPLOADED: 'Yuklandi',
  PROCESSING: 'Qayta ishlanmoqda',
  READY: 'Tayyor',
  FAILED: 'Xatolik yuz berdi',
  CANCELLED: 'Bekor qilindi',
} as const;

function VideoUploadDialogBody({
  categories,
  defaultCategoryId,
  nextSortOrder,
  replaceLesson,
  config,
  onClose,
}: {
  categories: Category[];
  defaultCategoryId: string;
  nextSortOrder: number;
  replaceLesson: Lesson | null;
  config: VideoUploadConfig;
  onClose: () => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const {
    stage,
    metrics,
    processingPercent,
    errorMessage,
    uploadedLesson,
    startUpload,
    cancelUpload,
    retry,
    resetController,
  } = useVideoUploadController();

  const [title, setTitle] = useState(replaceLesson?.title ?? '');
  const [description, setDescription] = useState(replaceLesson?.description ?? '');
  const [categoryId, setCategoryId] = useState(replaceLesson?.categoryId ?? defaultCategoryId);
  const [sortOrder, setSortOrder] = useState(replaceLesson?.sortOrder ?? nextSortOrder);
  const [publishAfterReady, setPublishAfterReady] = useState(replaceLesson?.isPublished ?? false);
  const [publishing, setPublishing] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [detectedDuration, setDetectedDuration] = useState<number>(
    replaceLesson?.durationSeconds ?? 180,
  );
  const [isDragging, setIsDragging] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectFile = (file: File | null) => {
    if (!file) return;
    const validationError = validateVideoFile(file, config);
    if (validationError) {
      setFileError(validationError);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFileError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    if (!title.trim() && !replaceLesson) {
      const strippedName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      setTitle(strippedName);
    }
  };

  const isBusy = stage === 'UPLOADING' || stage === 'UPLOADED' || stage === 'PROCESSING';
  const isDirty = Boolean(
    selectedFile ||
      (!replaceLesson && (title.trim() || description.trim())) ||
      isBusy,
  );

  const requestClose = () => {
    if (isBusy || (isDirty && stage !== 'READY')) {
      setConfirmCloseOpen(true);
      return;
    }
    resetController();
    onClose();
  };

  const handleStartUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!replaceLesson && title.trim().length < 2) {
      setFileError('Video nomi kamida 2 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (!selectedFile) {
      setFileError('Yuklash uchun video faylini tanlang.');
      return;
    }

    setFileError(null);
    await startUpload({
      categoryId,
      title: title.trim() || replaceLesson?.title || selectedFile.name,
      description: description.trim() ? description.trim() : null,
      sortOrder: Math.max(1, Number(sortOrder) || 1),
      isPublished: false,
      file: selectedFile,
      durationSeconds: Math.max(1, Math.round(detectedDuration)),
      replaceLessonId: replaceLesson?.id,
    });
  };

  const handlePublishReadyLesson = async () => {
    const target = uploadedLesson;
    if (!target || stage !== 'READY') return;

    setPublishing(true);
    try {
      await toggleLessonPublishApi(target.id, !publishAfterReady);
      const nextPublished = !publishAfterReady;
      setPublishAfterReady(nextPublished);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.admin.categoryDetail(userId, target.categoryId),
      });
      toast.success(
        nextPublished ? 'Videodars nashr qilindi' : 'Videodars qoralamaga olindi',
        target.title,
      );
    } catch (err) {
      toast.error('Nashr qilishda xatolik', getErrorMessage(err));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {replaceLesson
            ? `Videoni almashtirish: ${replaceLesson.title}`
            : 'Yangi videodars yuklash'}
        </DialogTitle>
        <DialogDescription>
          {replaceLesson
            ? 'Yangi video qayta ishlanayotgan vaqtda mavjud video o‘quvchilar uchun saqlanib qoladi.'
            : 'Video faylini yuklang. Yuklash tugagach server qayta ishlash holati alohida kuzatiladi.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={(e) => void handleStartUpload(e)} className="space-y-4" noValidate>
        {!replaceLesson ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="upload-lesson-title">Video nomi *</Label>
              <Input
                id="upload-lesson-title"
                value={title}
                disabled={isBusy || stage === 'READY'}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: Oyoq panjasi refleks nuqtalari"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="upload-lesson-desc">Video izohi</Label>
              <textarea
                id="upload-lesson-desc"
                rows={2}
                value={description}
                disabled={isBusy || stage === 'READY'}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Dars mazmuni va asosiy ko‘nikmalar..."
                className="w-full rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary/75 focus-visible:border-primary-text focus-visible:outline-2 focus-visible:outline-primary-text disabled:bg-surface-muted disabled:opacity-60"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="upload-category">Tegishli bo‘lim</Label>
                <select
                  id="upload-category"
                  value={categoryId}
                  disabled={isBusy || stage === 'READY'}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm text-text-primary focus-visible:border-primary-text focus-visible:outline-2 focus-visible:outline-primary-text disabled:bg-surface-muted disabled:opacity-60"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="upload-sort-order">Ketma-ketlik</Label>
                <Input
                  id="upload-sort-order"
                  type="number"
                  min={1}
                  value={sortOrder}
                  disabled={isBusy || stage === 'READY'}
                  onChange={(e) => setSortOrder(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
            </div>
          </>
        ) : null}

        {/* Drag-and-drop & File Picker */}
        <div className="space-y-2">
          <Label>Video fayli ({config.acceptedExtensions.join(', ')}) *</Label>
          <input
            ref={fileInputRef}
            type="file"
            accept={config.acceptedExtensions.join(',')}
            className="sr-only"
            aria-label="Video faylini tanlash"
            onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
          />

          {!selectedFile ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleSelectFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius-card)] border-2 border-dashed p-6 text-center transition-colors',
                isDragging
                  ? 'border-primary bg-primary-light/50'
                  : 'border-border bg-surface-muted hover:border-primary-text',
              )}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary-text">
                <UploadCloud className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-text-primary">
                Video faylini shu yerga tashlang yoki tanlang
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Qo‘llab-quvvatlanadigan formatlar: MP4, WebM
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Fayl tanlash
              </Button>
            </div>
          ) : (
            <div className="space-y-3 rounded-[var(--radius-card)] border border-border bg-surface-muted p-4">
              {previewUrl ? (
                <video
                  src={previewUrl}
                  controls
                  controlsList="nodownload"
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) {
                      setDetectedDuration(Math.round(dur));
                    }
                  }}
                  className="aspect-video w-full rounded-[var(--radius-control)] bg-black object-contain"
                />
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary-text">
                    <Film className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {formatBytes(selectedFile.size)} • Davomiyligi:{' '}
                      {formatDuration(detectedDuration)}
                    </p>
                  </div>
                </div>

                {!isBusy && stage !== 'READY' ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Faylni almashtirish
                  </Button>
                ) : null}
              </div>
            </div>
          )}

          {fileError ? <p className="text-xs font-medium text-danger">{fileError}</p> : null}
        </div>

        {/* Upload & Processing Status Panels */}
        {stage !== 'IDLE' ? (
          <div className="space-y-3 rounded-[var(--radius-card)] border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-text-primary">
                Yuklash va qayta ishlash holati
              </span>
              <Badge
                variant={
                  stage === 'READY'
                    ? 'success'
                    : stage === 'FAILED' || stage === 'CANCELLED'
                      ? 'danger'
                      : 'warning'
                }
              >
                {STAGE_LABELS[stage]}
              </Badge>
            </div>

            {/* 1. File Upload Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-text-secondary">
                  1. Faylni serverga yuklash
                </span>
                <span className="font-semibold text-text-primary">
                  {metrics.percent}% ({formatBytes(metrics.uploadedBytes)} /{' '}
                  {formatBytes(metrics.totalBytes)})
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Yuklash jarayoni"
                aria-valuenow={metrics.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${metrics.percent}%` }}
                />
              </div>
              {stage === 'UPLOADING' && metrics.speedBytesPerSec > 0 ? (
                <p className="text-[11px] text-text-secondary">
                  Tezlik: {formatBytes(metrics.speedBytesPerSec)}/s
                  {metrics.etaSeconds !== null ? ` • Qolgan vaqt: ~${metrics.etaSeconds}s` : ''}
                </p>
              ) : null}
            </div>

            {/* 2. Server Processing Status */}
            <div className="space-y-1.5 border-t border-border pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-text-secondary">
                  {stage === 'READY' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  ) : stage === 'FAILED' ? (
                    <AlertCircle className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                  )}
                  2. Video processing holati
                </span>
                <span className="font-semibold text-text-primary">
                  {stage === 'READY'
                    ? '100% (Tayyor)'
                    : stage === 'PROCESSING'
                      ? `${processingPercent}% (Qayta ishlanmoqda)`
                      : stage === 'UPLOADED'
                        ? 'Navbatda'
                        : stage === 'FAILED'
                          ? 'Xatolik'
                          : 'Kutilmoqda'}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    stage === 'READY'
                      ? 'bg-success'
                      : stage === 'FAILED'
                        ? 'bg-danger'
                        : 'bg-warning',
                  )}
                  style={{ width: `${stage === 'READY' ? 100 : processingPercent}%` }}
                />
              </div>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-light p-3 text-xs text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Publish control — strictly disabled until READY */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border bg-surface-muted p-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-text-primary">Nashr holati</p>
            <p className="text-[11px] text-text-secondary">
              {stage === 'READY'
                ? 'Video tayyor. O‘quvchilar uchun nashr qilishingiz mumkin.'
                : 'Video «Tayyor» holatiga o‘tmaguncha nashr qilish tugmasi yopiq.'}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant={publishAfterReady ? 'outline' : 'secondary'}
            disabled={stage !== 'READY' || publishing}
            isLoading={publishing}
            onClick={() => void handlePublishReadyLesson()}
          >
            {publishAfterReady ? 'Nashrdan olish' : 'Nashr qilish'}
          </Button>
        </div>

        <DialogFooter>
          {stage === 'UPLOADING' || stage === 'PROCESSING' ? (
            <Button type="button" variant="destructive" onClick={() => void cancelUpload()}>
              <X className="h-4 w-4" aria-hidden="true" />
              Bekor qilish
            </Button>
          ) : null}

          {stage === 'FAILED' || stage === 'CANCELLED' ? (
            <Button type="button" variant="secondary" onClick={() => void retry()}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Qayta urinish
            </Button>
          ) : null}

          <Button type="button" variant="outline" onClick={requestClose}>
            {stage === 'READY' ? 'Yopish' : 'Chiqish'}
          </Button>

          {stage === 'IDLE' ? (
            <Button type="submit" disabled={!selectedFile}>
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              Yuklashni boshlash
            </Button>
          ) : null}
        </DialogFooter>
      </form>

      <ConfirmDialog
        open={confirmCloseOpen}
        onOpenChange={setConfirmCloseOpen}
        title="Yuklashni to‘xtatish"
        description="Faol yuklash yoki saqlanmagan ma’lumotlar mavjud. Oynani yopsangiz jarayon bekor qilinadi."
        confirmLabel="Ha, yopish"
        cancelLabel="Qolish"
        onConfirm={() => {
          setConfirmCloseOpen(false);
          void cancelUpload();
          resetController();
          onClose();
        }}
      />
    </>
  );
}

export function VideoUploadDialog({
  open,
  onOpenChange,
  categories,
  defaultCategoryId,
  nextSortOrder,
  replaceLesson = null,
  config = DEFAULT_VIDEO_UPLOAD_CONFIG,
}: VideoUploadDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {open ? (
          <VideoUploadDialogBody
            key={replaceLesson?.id ?? 'new-upload'}
            categories={categories}
            defaultCategoryId={defaultCategoryId}
            nextSortOrder={nextSortOrder}
            replaceLesson={replaceLesson}
            config={config}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
