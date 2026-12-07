import { Film } from 'lucide-react';
import type { AdminLesson } from '@/entities/lesson/model/types';
import { ProtectedVideoPlayer } from '@/features/video-playback/ui/protected-video-player';
import { formatBytes, formatDuration } from '@/shared/lib/format';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui';

export function LessonPreviewDialog({
  lesson,
  onClose,
}: {
  lesson: AdminLesson | null;
  onClose: () => void;
}) {
  const isReady = lesson?.mediaAsset.processingStatus === 'READY';
  const isProcessing =
    lesson?.mediaAsset.processingStatus === 'PROCESSING' ||
    lesson?.mediaAsset.processingStatus === 'UPLOADED' ||
    lesson?.mediaAsset.processingStatus === 'UPLOADING';

  return (
    <Dialog open={Boolean(lesson)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{lesson?.title ?? ''}</DialogTitle>
          <DialogDescription>
            {lesson?.description ?? 'Ushbu videodarslik uchun izoh kiritilmagan.'}
          </DialogDescription>
        </DialogHeader>

        {lesson ? (
          <div className="space-y-4">
            {isReady ? (
              <ProtectedVideoPlayer key={lesson.id} lessonId={lesson.id} mode="admin" />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface-muted p-6 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary-text">
                  <Film className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  {isProcessing ? 'Video qayta ishlanmoqda' : 'Video tayyor emas'}
                </p>
                <p className="mt-1 max-w-sm text-xs text-text-secondary">
                  {isProcessing
                    ? `Server videoni HLS formatiga o‘tkazmoqda (${lesson.mediaAsset.processingProgress}%).`
                    : (lesson.mediaAsset.processingError ??
                      'Videoni qayta ishlashda xatolik yuz bergan.')}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant={lesson.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                {lesson.status === 'PUBLISHED' ? 'Nashr qilingan' : 'Qoralama'}
              </Badge>
              <Badge variant="outline">
                Davomiyligi: {formatDuration(lesson.mediaAsset.durationSeconds ?? 0)}
              </Badge>
              <Badge variant="outline">
                Hajmi: {formatBytes(Number(lesson.mediaAsset.sizeBytes) || 0)}
              </Badge>
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Yopish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
