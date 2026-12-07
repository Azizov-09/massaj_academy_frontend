import { ArrowRight, BookOpen, Clock, PlayCircle } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '@/features/authentication/model/auth-context';
import { useLearningCategoriesQuery } from '@/features/learning-progress/model/use-learning';
import { getErrorMessage } from '@/shared/api/errors';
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

export default function LearningHomePage() {
  const { user } = useAuth();
  const { data, isLoading, isError, error, refetch } = useLearningCategoriesQuery();

  const categories = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="inline-flex items-center rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-text">
          Shaxsiy ta’lim kabineti
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Assalomu alaykum, {user?.firstName ?? 'O‘quvchi'}!
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Siz uchun biriktirilgan videodarsliklar
        </p>
      </section>

      {/* Content */}
      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />
      ) : categories.length === 0 ? (
        <EmptyState
          title="Biriktirilgan darsliklar mavjud emas"
          description="Sizga hali videodarsliklar biriktirilmagan. Administratorga murojaat qiling."
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Card key={category.id} className="flex flex-col overflow-hidden">
              <div className="relative h-40 bg-primary-light/60">
                {category.coverImageUrl ? (
                  <img
                    src={category.coverImageUrl}
                    alt={category.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-primary-text shadow-xs">
                      <BookOpen className="h-7 w-7" aria-hidden="true" />
                    </div>
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <Badge variant="default">
                    {category.accessibleLessonsCount} ta dars
                  </Badge>
                </div>
              </div>

              <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-5">
                <div className="space-y-2">
                  <h2 className="text-lg font-bold text-text-primary">{category.title}</h2>
                  <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                    {category.description ?? 'Amaliy videodarsliklar to‘plami.'}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                    <span className="inline-flex items-center gap-1">
                      <PlayCircle className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
                      {category.completedLessonsCount} / {category.accessibleLessonsCount} tugallangan
                    </span>
                    {category.totalDurationSeconds > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDuration(category.totalDurationSeconds)}
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary">O‘rganish progressi</span>
                      <span className="font-semibold text-primary-text">
                        {category.progressPercent}%
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${category.title} progressi`}
                      aria-valuenow={category.progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${category.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <Button asChild className="w-full">
                    <Link to={`/learning/categories/${category.id}`}>
                      Darsliklarni ko‘rish
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
