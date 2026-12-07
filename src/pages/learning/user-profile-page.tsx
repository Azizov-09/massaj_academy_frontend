import { ShieldCheck } from 'lucide-react';
import { useLearningProfileQuery } from '@/features/learning-progress/model/use-learning';
import { getErrorMessage } from '@/shared/api/errors';
import { formatUzPhoneDisplay, getInitials } from '@/shared/lib/format';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from '@/shared/ui';

export default function UserProfilePage() {
  const { data, isLoading, isError, error, refetch } = useLearningProfileQuery();

  if (isLoading) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-4 pt-6">
          <Skeleton className="h-14 w-48" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !data) {
    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const { profile } = data;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-light text-lg font-bold text-primary-text">
            {getInitials(profile.firstName, profile.lastName)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>
                {profile.firstName} {profile.lastName}
              </CardTitle>
              <Badge variant={profile.status === 'ACTIVE' ? 'success' : 'danger'}>
                {profile.status === 'ACTIVE' ? 'Faol' : 'Bloklangan'}
              </Badge>
            </div>
            <CardDescription>Faqat ko‘rish uchun mo‘ljallangan shaxsiy profil</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
          <div>
            <p className="text-xs text-text-secondary">Ism</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">{profile.firstName}</p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Familiya</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">{profile.lastName}</p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Telefon raqami</p>
            <p className="mt-1 font-mono text-sm font-semibold text-text-primary">
              {formatUzPhoneDisplay(profile.phone)}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Account status</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {profile.status === 'ACTIVE' ? 'Faol' : 'Bloklangan'}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-text-secondary">Biriktirilgan darsliklar soni</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {profile.assignedLessonsCount} ta videodars ({profile.assignedCategoriesCount} ta
              bo‘limda)
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-xs text-text-secondary">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
        <p>
          Profil ma’lumotlarini yoki parolni o‘zgartirish zarur bo‘lsa, akademiya administratoriga
          murojaat qiling.
        </p>
      </div>
    </div>
  );
}
