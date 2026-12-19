import { ArrowRight, BookOpen, FolderOpen } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '@/features/authentication/model/use-auth';
import { useLearningCategoriesQuery } from '@/features/learning-progress/model/use-learning';
import { getErrorMessage } from '@/shared/api/errors';
import {
  AuthenticatedImage,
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
  const { data, isLoading, isError, error, refetch } = useLearningCategoriesQuery({ limit: 50 });

  const categories = data?.items ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="inline-flex items-center rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-text">
          Shaxsiy ta’lim kabineti
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Assalomu alaykum, {user?.firstName ?? 'O‘quvchi'}!
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Siz uchun ruxsat berilgan videodarsliklar va bo‘limlar
        </p>
      </section>

      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />
      ) : categories.length === 0 ? (
        <EmptyState
          title="Hozir ko‘rish mumkin bo‘lgan darslar yo‘q"
          description="Biriktirilgan darslar bo‘lim va videodars nashr qilingach, video tayyor bo‘lganda ko‘rinadi. Administrator bilan ruxsat va nashr holatini tekshiring."
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Card key={category.id} className="flex flex-col overflow-hidden">
              <div className="relative h-40 bg-primary-light/60">
                <AuthenticatedImage
                  apiPath={
                    category.coverAssetId ? `/learning/categories/${category.id}/cover` : null
                  }
                  alt={category.title}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-primary-text shadow-xs">
                        <BookOpen className="h-7 w-7" aria-hidden="true" />
                      </div>
                    </div>
                  }
                />
                <div className="absolute top-3 left-3">
                  <Badge variant="default">
                    <FolderOpen className="mr-1 h-3 w-3" aria-hidden="true" />
                    Bo‘lim #{category.sortOrder + 1}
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

                <Button asChild className="w-full">
                  <Link to={`/learning/categories/${category.id}`}>
                    Darsliklarni ko‘rish
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
