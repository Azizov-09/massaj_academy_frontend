import { ArrowLeft, CheckCircle2, Clock, Film, Play, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useLearningCategoryDetailQuery } from '@/features/learning-progress/model/use-learning';
import { ApiError, getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import { formatDuration } from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardGridSkeleton,
  EmptyState,
  ErrorState,
} from '@/shared/ui';

export default function LearningCategoryPage() {
  const { categoryId = '' } = useParams();
  const { data, isLoading, isError, error, refetch } = useLearningCategoryDetailQuery(categoryId);

  if (isLoading) {
    return <CardGridSkeleton count={3} />;
  }

  if (isError || !data) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      return (
        <Card className="mx-auto max-w-lg text-center">
          <CardContent className="space-y-4 py-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-text-primary">Bo‘lim mavjud emas</h1>
            <p className="text-sm text-text-secondary">
              Ushbu bo‘lim topilmadi yoki sizga ko‘rish uchun ruxsat berilmagan.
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

  const { category, lessons } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to={ROUTES.LEARNING_HOME}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Orqaga qaytish
          </Link>
        </Button>

        <Card>
          <CardContent className="space-y-2 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-text-primary">{category.title}</h1>
              <Badge variant="default">{category.accessibleLessonsCount} ta videodars</Badge>
            </div>
            <p className="text-sm leading-relaxed text-text-secondary">
              {category.description ?? 'Ushbu bo‘limdagi sizga ruxsat berilgan videodarslar.'}
            </p>
          </CardContent>
        </Card>
      </div>

      {lessons.length === 0 ? (
        <EmptyState
          title="Darsliklar topilmadi"
          description="Sizga hali videodarsliklar biriktirilmagan. Administratorga murojaat qiling."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lessons.map((lesson) => {
            const prog = lesson.progress;
            const percent = prog
              ? prog.completed
                ? 100
                : prog.durationSeconds > 0
                  ? Math.min(99, Math.round((prog.positionSeconds / prog.durationSeconds) * 100))
                  : 0
              : 0;
            const hasStarted = Boolean(prog && prog.positionSeconds > 0 && !prog.completed);

            return (
              <Card key={lesson.id} className="flex flex-col justify-between overflow-hidden">
                <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-5">
                  <div className="flex items-start gap-4">
                    <div className="relative flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-border bg-primary-light/60">
                      {lesson.thumbnailUrl ? (
                        <img
                          src={lesson.thumbnailUrl}
                          alt={lesson.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Film className="h-7 w-7 text-primary-text" aria-hidden="true" />
                      )}
                      <span className="absolute right-1.5 bottom-1.5 rounded bg-text-primary/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {formatDuration(lesson.durationSeconds)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-base font-bold text-text-primary">{lesson.title}</h2>
                        {prog?.completed ? (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Tugallangan
                          </Badge>
                        ) : null}
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                        {lesson.description ?? 'Amaliy videodarslik.'}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-text-secondary">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDuration(lesson.durationSeconds)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-border pt-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-secondary">Ko‘rish holati</span>
                        <span className="font-semibold text-primary-text">{percent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <Button asChild className="w-full">
                      <Link to={`/learning/lessons/${lesson.id}`}>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        {hasStarted ? 'Davom ettirish' : 'Ko‘rishni boshlash'}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
