import { ArrowLeft, BookPlus, Edit3, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useUserAccessQuery } from '@/features/permission-management/model/use-permissions';
import { useUserDetailQuery } from '@/features/user-management/model/use-users';
import { EditUserDialog } from '@/features/user-management/ui/edit-user-dialog';
import { ResetPasswordDialog } from '@/features/user-management/ui/reset-password-dialog';
import { getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import {
  formatUzDate,
  formatUzDateTime,
  formatUzPhoneDisplay,
  getInitials,
} from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from '@/shared/ui';

export default function AdminUserDetailPage() {
  const { userId = '' } = useParams();
  const { data: user, isLoading, isError, error, refetch } = useUserDetailQuery(userId);
  const { data: access } = useUserAccessQuery(userId);
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !user) {
    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const statusLabel =
    user.status === 'ACTIVE' ? 'Faol' : user.status === 'BLOCKED' ? 'Bloklangan' : 'Arxivlangan';
  const statusVariant =
    user.status === 'ACTIVE' ? 'success' : user.status === 'BLOCKED' ? 'danger' : 'secondary';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
          <Link to={ROUTES.ADMIN_USERS}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Ortga</span>
            <span className="hidden sm:inline">Orqaga qaytish</span>
          </Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => setEditOpen(true)}
        >
          <Edit3 className="h-4 w-4" aria-hidden="true" />
          Tahrirlash
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="col-span-2 w-full sm:col-auto sm:w-auto"
          onClick={() => setResetOpen(true)}
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          Parolni yangilash
        </Button>
        <Button asChild size="sm" className="col-span-2 w-full sm:col-auto sm:w-auto">
          <Link to={`/admin/users/${user.id}/access`}>
            <BookPlus className="h-4 w-4" aria-hidden="true" />
            Darsliklarga ruxsat
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-light text-lg font-bold text-primary-text">
            {getInitials(user.firstName, user.lastName)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>
                {user.firstName} {user.lastName}
              </CardTitle>
              <Badge variant={statusVariant}>{statusLabel}</Badge>
            </div>
            <p className="font-mono text-sm text-text-secondary">
              {formatUzPhoneDisplay(user.phone)}
            </p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs text-text-secondary">Ruxsat rejimi</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {user.accessMode === 'ALL'
                ? 'Barcha darsliklar'
                : access
                  ? `Tanlangan (${access.categoryIds.length} bo‘lim, ${access.lessonIds.length} dars)`
                  : 'Tanlangan darsliklar'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Oxirgi kirish</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {user.lastLoginAt ? formatUzDateTime(user.lastLoginAt) : 'Hali kirmagan'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Qo‘shilgan sana</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {formatUzDate(user.createdAt)}
            </p>
          </div>
        </CardContent>
      </Card>

      <EditUserDialog user={editOpen ? user : null} onClose={() => setEditOpen(false)} />
      <ResetPasswordDialog user={resetOpen ? user : null} onClose={() => setResetOpen(false)} />
    </div>
  );
}
