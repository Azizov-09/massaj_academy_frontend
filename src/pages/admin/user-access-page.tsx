import { ArrowLeft, Shield } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useUserDetailQuery } from '@/features/user-management/model/use-users';
import { getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from '@/shared/ui';

export default function AdminUserAccessPage() {
  const { userId = '' } = useParams();
  const { data: user, isLoading, isError, error, refetch } = useUserDetailQuery(userId);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-6">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !user) {
    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="outline" size="sm">
        <Link to={ROUTES.ADMIN_USERS}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Foydalanuvchilarga qaytish
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle>
            Darsliklarga ruxsat berish — {user.firstName} {user.lastName}
          </CardTitle>
          <CardDescription>
            Granular permission tree (ALL / CATEGORY / SELECTED) boshqaruvi Phase 7 bosqichida
            qo‘shiladi.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-text-secondary">
          Joriy rejim:{' '}
          <strong className="text-text-primary">
            {user.accessMode === 'ALL' ? 'Barcha darsliklar' : 'Tanlangan darsliklar'}
          </strong>
        </CardContent>
      </Card>
    </div>
  );
}
