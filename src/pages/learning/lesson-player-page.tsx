import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router';
import { useLearningCategoryDetailQuery } from '@/features/learning-progress/model/use-learning';
import {
  useLessonPlayerQuery,
  useThrottledLessonProgress,
} from '@/features/video-playback/model/use-lesson-playback';
import { ApiError, getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';
import { Badge, Button, Card, CardContent, ErrorState, Skeleton } from '@/shared/ui';

const LazyProtectedVideoPlayer = lazy(() =>
  import('@/features/video-playback/ui/protected-video-player').then((m) => ({
    default: m.ProtectedVideoPlayer,
  })),
);

export default function LessonPlayerPage() {
  const { lessonId = '' } = useParams();
  const { data: lesson, isLoading, isError, error, refetch } = useLessonPlayerQuery(lessonId);
  const { data: categoryData } = useLearningCategoryDetailQuery(lesson?.categoryId ?? '');
  const { reportProgress, syncError } = useThrottledLessonProgress(lessonId);

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="aspect-video w-full" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-20 w-full" />
        </div>
        <div className="space-y-3 lg:col-span-4">
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !lesson) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      return (
        <Card className="mx-auto max-w-lg text-center">
          <CardContent className="space-y-4 py-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-text-primary">Videodars mavjud emas</h1>
            <p className="text-sm text-text-secondary">
              So‘ralgan videodars topilmadi yoki sizga ko‘rish uchun ruxsat berilmagan.
            </p>
            <Button asChild variant="outline">
              <Link to={ROUTES.LEARNING_HOME}>Mening darsliklarimga qaytish</Link>
            </Button>
          </CardContent>
        </Card>
      );
    }

    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const category = categoryData?.category;
  const siblings = categoryData?.lessons ?? [lesson];
  const latestProgress = lesson.progress[0] ?? null;
  const isCompleted = Boolean(latestProgress?.completedAt);
  const initialResumeSeconds = latestProgress && !isCompleted ? latestProgress.watchedSeconds : 0;

  const currentIndex = siblings.findIndex((item) => item.id === lesson.id);
  const prevLesson = currentIndex > 0 ? siblings[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < siblings.length - 1 ? siblings[currentIndex + 1] : null;

  return (
    <div className="space-y-5">
      {syncError ? (
        <p role="status" className="text-sm text-danger">
          Ko‘rish holati saqlanmadi. Aloqa tiklanganda qayta uriniladi.
        </p>
      ) : null}
      <div>
        <Button asChild variant="outline" size="sm">
          <Link to={`/learning/categories/${lesson.categoryId}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {category ? `${category.title} bo‘limiga qaytish` : 'Bo‘limga qaytish'}
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Suspense fallback={<Skeleton className="aspect-video w-full" />}>
            <LazyProtectedVideoPlayer
              key={lesson.id}
              lessonId={lesson.id}
              mode="learning"
              initialResumeSeconds={initialResumeSeconds}
              onProgressUpdate={reportProgress}
            />
          </Suspense>

          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {category ? <Badge variant="default">{category.title}</Badge> : null}
                    <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDuration(lesson.mediaAsset.durationSeconds ?? 0)}
                    </span>
                  </div>
                  <h1 className="text-xl font-bold text-text-primary sm:text-2xl">
                    {lesson.title}
                  </h1>
                </div>

                {isCompleted ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Ko‘rib bo‘lingan
                  </Badge>
                ) : null}
              </div>

              <p className="text-sm leading-relaxed text-text-secondary">
                {lesson.description ?? 'Ushbu videodars uchun qo‘shimcha izoh kiritilmagan.'}
              </p>

              <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
                {prevLesson ? (
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/learning/lessons/${prevLesson.id}`}>
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Oldingi dars
                    </Link>
                  </Button>
                ) : (
                  <span />
                )}

                {nextLesson ? (
                  <Button asChild size="sm">
                    <Link to={`/learning/lessons/${nextLesson.id}`}>
                      Keyingi dars
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        <aside aria-label="Bo‘limdagi boshqa darsliklar" className="lg:col-span-4">
          <Card>
            <CardContent className="space-y-3 pt-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-text-primary">Bo‘lim darsliklari</h2>
                <span className="text-xs text-text-secondary">{siblings.length} ta dars</span>
              </div>

              <div className="space-y-2">
                {siblings.map((item, idx) => {
                  const isCurrent = item.id === lesson.id;
                  return (
                    <Link
                      key={item.id}
                      to={`/learning/lessons/${item.id}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={cn(
                        'flex items-start gap-3 rounded-[var(--radius-control)] border p-3 transition-colors',
                        isCurrent
                          ? 'border-primary bg-primary-light/60'
                          : 'border-border bg-surface hover:bg-surface-muted',
                      )}
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                          isCurrent
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-surface-muted text-text-secondary',
                        )}
                      >
                        {isCurrent ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="line-clamp-2 text-xs font-semibold text-text-primary">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-text-secondary">
                          <span>{formatDuration(item.mediaAsset.durationSeconds ?? 0)}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
