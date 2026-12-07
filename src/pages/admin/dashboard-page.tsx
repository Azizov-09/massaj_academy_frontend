import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderPlus,
  HardDrive,
  UserCheck,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { Link } from 'react-router';
import { useDashboardQuery } from '@/features/dashboard/model/use-dashboard-query';
import { getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import {
  formatBytes,
  formatDuration,
  formatUzDateTime,
  formatUzPhoneDisplay,
  getInitials,
} from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from '@/shared/ui';

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Dashboard yuklanmoqda">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 pt-6">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 pt-6">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function formatAuditActionLabel(action: string, entityType: string): string {
  return `${action} (${entityType})`;
}

export default function AdminDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useDashboardQuery();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError || !data) {
    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const usedBytes = Number(data.storageUsageBytes) || 0;
  const reservedBytes = Number(data.storageReservedBytes) || 0;
  const quotaBytes = Number(data.storageQuotaBytes) || 0;
  const storagePercent =
    quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 100)) : 0;

  const readyRecentCount = data.recentMedia.filter((m) => m.processingStatus === 'READY').length;
  const failedRecentCount = data.recentMedia.filter((m) => m.processingStatus === 'FAILED').length;

  const statCards = [
    {
      label: 'Jami foydalanuvchilar',
      value: data.users,
      icon: Users,
      tone: 'bg-primary-light text-primary-text',
    },
    {
      label: 'Faol foydalanuvchilar',
      value: data.activeUsers,
      icon: UserCheck,
      tone: 'bg-success-light text-success',
    },
    {
      label: 'Jami bo‘limlar',
      value: data.categories,
      icon: BookOpen,
      tone: 'bg-primary-light text-primary-text',
    },
    {
      label: 'Jami videodarslar',
      value: data.lessons,
      icon: Video,
      tone: 'bg-warning-light text-warning',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Platforma holati</h2>
          <p className="text-sm text-text-secondary">
            Foydalanuvchilar, videodarsliklar va tizim resurslari bo‘yicha umumiy ko‘rsatkichlar
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to={`${ROUTES.ADMIN_CATEGORIES}?create=1`}>
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              Yangi bo‘lim
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to={`${ROUTES.ADMIN_USERS}?create=1`}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Yangi foydalanuvchi
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to={ROUTES.ADMIN_CATEGORIES}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Darsliklarni boshqarish
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <section
        aria-label="Asosiy ko‘rsatkichlar"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="flex items-center justify-between pt-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-text-secondary">{item.label}</p>
                  <p className="text-3xl font-bold text-text-primary">{item.value}</p>
                </div>
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-[12px] ${item.tone}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Video Processing & Storage Usage */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Video processing holatlari</CardTitle>
            <CardDescription>
              Nashr qilingan darslar: {data.publishedLessons} • Bloklangan hisoblar:{' '}
              {data.blockedUsers}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-4">
              <div className="flex items-center gap-2 text-warning">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-semibold">Jarayonda</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-text-primary">{data.processingMedia}</p>
            </div>
            <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-4">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-semibold">So‘nggi tayyor</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-text-primary">{readyRecentCount}</p>
            </div>
            <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-4">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-semibold">So‘nggi xatolik</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-text-primary">{failedRecentCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Storage usage</CardTitle>
                <CardDescription>Media saqlash xotirasidan foydalanish</CardDescription>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
                <HardDrive className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-text-primary">
                {formatBytes(usedBytes)} ishlatilgan
              </span>
              <span className="text-text-secondary">
                Jami {formatBytes(quotaBytes)} ({storagePercent}%)
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuenow={storagePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Xotira bandligi"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${storagePercent}%` }}
              />
            </div>
            <p className="text-xs text-text-secondary">
              Bo‘sh joy: {formatBytes(Math.max(0, quotaBytes - usedBytes))}
              {reservedBytes > 0 ? ` • Band qilingan: ${formatBytes(reservedBytes)}` : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Users, Recent Media, Recent Activity */}
      <div className="grid gap-6 xl:grid-cols-3">
        {/* Oxirgi qo'shilgan foydalanuvchilar */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Oxirgi qo‘shilgan foydalanuvchilar</CardTitle>
              <CardDescription>So‘nggi ro‘yxatga olingan hisoblar</CardDescription>
            </div>
            <Link
              to={ROUTES.ADMIN_USERS}
              className="text-xs font-semibold text-primary-text hover:underline"
            >
              Barchasi
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentUsers.length === 0 ? (
              <p className="text-sm text-text-secondary">Foydalanuvchilar topilmadi.</p>
            ) : (
              data.recentUsers.map((item) => (
                <Link
                  key={item.id}
                  to={`/admin/users/${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border p-3 transition-colors hover:bg-surface-muted"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
                      {getInitials(item.firstName, item.lastName)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text-primary">
                        {item.firstName} {item.lastName}
                      </p>
                      <p className="truncate text-xs text-text-secondary">
                        {formatUzPhoneDisplay(item.phone)}
                      </p>
                    </div>
                  </div>
                  <Badge variant={item.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {item.status === 'ACTIVE'
                      ? 'Faol'
                      : item.status === 'BLOCKED'
                        ? 'Bloklangan'
                        : 'Arxivlangan'}
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Oxirgi yuklangan videolar */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Oxirgi yuklangan videolar</CardTitle>
              <CardDescription>So‘nggi media fayllar holati</CardDescription>
            </div>
            <Link
              to={ROUTES.ADMIN_CATEGORIES}
              className="text-xs font-semibold text-primary-text hover:underline"
            >
              Barchasi
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentMedia.length === 0 ? (
              <p className="text-sm text-text-secondary">Media fayllar topilmadi.</p>
            ) : (
              data.recentMedia.map((media) => (
                <div
                  key={media.id}
                  className="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-border p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {media.originalFileName}
                    </p>
                    <p className="truncate text-xs text-text-secondary">
                      {formatBytes(Number(media.sizeBytes) || 0)}
                      {media.durationSeconds !== null
                        ? ` • ${formatDuration(media.durationSeconds)}`
                        : ''}
                    </p>
                  </div>
                  <Badge
                    variant={
                      media.processingStatus === 'READY'
                        ? 'success'
                        : media.processingStatus === 'FAILED'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {media.processingStatus === 'READY'
                      ? 'Tayyor'
                      : media.processingStatus === 'FAILED'
                        ? 'Xatolik'
                        : `${media.processingProgress}%`}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* So'nggi faoliyatlar */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">So‘nggi faoliyatlar</CardTitle>
            <CardDescription>Tizimdagi oxirgi amallar jurnali</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-text-secondary">Faoliyatlar mavjud emas.</p>
            ) : (
              data.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-3 rounded-[var(--radius-control)] border border-border bg-surface-muted/60 p-3"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary-text">
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-medium text-text-primary">
                      {formatAuditActionLabel(act.action, act.entityType)}
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      {formatUzDateTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
