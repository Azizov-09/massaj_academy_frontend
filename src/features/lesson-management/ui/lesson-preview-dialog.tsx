import { Film } from 'lucide-react';
import type { Lesson } from '@/entities/lesson/model/types';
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
  lesson: Lesson | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(lesson)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{lesson?.title ?? ''}</DialogTitle>
          <DialogDescription>
            {lesson?.description ?? 'Ushbu videodarslik uchun izoh kiritilmagan.'}
          </DialogDescription>
        </DialogHeader>

        {lesson ? (
          <div className="space-y-4">
            <div className="flex aspect-video flex-col items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface-muted p-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary-text">
                <Film className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-text-primary">
                Video ko‘rish oynasi (Mock ma’lumot)
              </p>
              <p className="mt-1 max-w-sm text-xs text-text-secondary">
                {lesson.processingStatus === 'READY'
                  ? 'Video qayta ishlangan. Himoyalangan HLS playback pleeri keyingi bosqichda ulanadi.'
                  : lesson.processingStatus === 'PROCESSING'
                    ? 'Video hali qayta ishlanmoqda.'
                    : 'Videoni qayta ishlashda xatolik yuz bergan.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant={lesson.isPublished ? 'success' : 'secondary'}>
                {lesson.isPublished ? 'Nashr qilingan' : 'Qoralama'}
              </Badge>
              <Badge variant="outline">Davomiyligi: {formatDuration(lesson.durationSeconds)}</Badge>
              <Badge variant="outline">Hajmi: {formatBytes(lesson.sizeBytes)}</Badge>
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
