import {
  Ban,
  BookPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  KeyRound,
  MoreVertical,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { UserRecord, UserStatus } from '@/entities/user/model/types';
import {
  useDeleteUserMutation,
  useToggleUserStatusMutation,
  useUsersQuery,
} from '@/features/user-management/model/use-users';
import { CreateUserDialog } from '@/features/user-management/ui/create-user-dialog';
import { EditUserDialog } from '@/features/user-management/ui/edit-user-dialog';
import { ResetPasswordDialog } from '@/features/user-management/ui/reset-password-dialog';
import { getErrorMessage } from '@/shared/api/errors';
import { useDebounce } from '@/shared/hooks/use-debounce';
import { cn } from '@/shared/lib/cn';
import { formatUzDate, formatUzPhoneDisplay, getInitials } from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  useToast,
} from '@/shared/ui';

type FilterPreset = 'ALL' | 'ACTIVE' | 'BLOCKED' | 'ACCESS_ALL' | 'ACCESS_SELECTED';

const FILTER_OPTIONS: { value: FilterPreset; label: string }[] = [
  { value: 'ALL', label: 'Barchasi' },
  { value: 'ACTIVE', label: 'Faol' },
  { value: 'BLOCKED', label: 'Bloklangan' },
  { value: 'ACCESS_ALL', label: 'Barcha darsliklarga ruxsat' },
  { value: 'ACCESS_SELECTED', label: 'Tanlangan darsliklarga ruxsat' },
];

const PAGE_LIMIT = 8;

function getStatusBadgeProps(status: UserStatus): {
  variant: 'success' | 'danger' | 'secondary';
  label: string;
} {
  if (status === 'ACTIVE') return { variant: 'success', label: 'Faol' };
  if (status === 'BLOCKED') return { variant: 'danger', label: 'Bloklangan' };
  return { variant: 'secondary', label: 'Arxivlangan' };
}

function UsersLoadingSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4 py-2">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="h-8 w-28" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>('ALL');

  const [createOpen, setCreateOpen] = useState(() => searchParams.get('create') === '1');
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserRecord | null>(null);
  const [statusTargetUser, setStatusTargetUser] = useState<UserRecord | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserRecord | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const queryLimit = filterPreset === 'ALL' ? PAGE_LIMIT : 50;
  const { data, isLoading, isError, error, refetch } = useUsersQuery({
    page: filterPreset === 'ALL' ? page : 1,
    limit: queryLimit,
    search: debouncedSearch,
  });

  const toggleStatusMutation = useToggleUserStatusMutation();
  const deleteMutation = useDeleteUserMutation();

  const handleConfirmToggleStatus = async () => {
    if (!statusTargetUser) return;
    const nextStatus = statusTargetUser.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    try {
      await toggleStatusMutation.mutateAsync({
        targetUserId: statusTargetUser.id,
        status: nextStatus,
      });
      toast.success(
        nextStatus === 'BLOCKED' ? 'Foydalanuvchi bloklandi' : 'Foydalanuvchi blokdan chiqarildi',
        `${statusTargetUser.firstName} ${statusTargetUser.lastName}`,
      );
      setStatusTargetUser(null);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    try {
      await deleteMutation.mutateAsync(deletingUser.id);
      toast.success(
        'Foydalanuvchi arxivlandi',
        `${deletingUser.firstName} ${deletingUser.lastName}`,
      );
      setDeletingUser(null);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const users = useMemo(() => {
    const items = data?.items ?? [];
    switch (filterPreset) {
      case 'ACTIVE':
        return items.filter((u) => u.status === 'ACTIVE');
      case 'BLOCKED':
        return items.filter((u) => u.status === 'BLOCKED');
      case 'ACCESS_ALL':
        return items.filter((u) => u.accessMode === 'ALL');
      case 'ACCESS_SELECTED':
        return items.filter((u) => u.accessMode === 'SELECTED');
      default:
        return items;
    }
  }, [data?.items, filterPreset]);

  const meta = data?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / (meta.limit || PAGE_LIMIT))) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Foydalanuvchilar</h2>
          <p className="text-sm text-text-secondary">
            O‘quvchilar hisoblari va darsliklarga kirish ruxsatlarini boshqaring
          </p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Foydalanuvchi qo‘shish
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Ism, familiya yoki telefon raqami bo‘yicha qidirish..."
              aria-label="Foydalanuvchilarni qidirish"
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Foydalanuvchi filtrlari">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setFilterPreset(option.value);
                  setPage(1);
                }}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  filterPreset === option.value
                    ? 'border-primary bg-primary-light font-semibold text-primary-text'
                    : 'border-border bg-surface-muted text-text-secondary hover:text-text-primary',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <UsersLoadingSkeleton />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />
      ) : users.length === 0 ? (
        <EmptyState
          title="Foydalanuvchilar topilmadi"
          description={
            debouncedSearch || filterPreset !== 'ALL'
              ? 'Qidiruv yoki filtr shartlariga mos foydalanuvchi topilmadi.'
              : 'Hozircha foydalanuvchilar ro‘yxati bo‘sh.'
          }
          action={
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Foydalanuvchi qo‘shish
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs font-semibold text-text-secondary">
                  <tr>
                    <th className="px-4 py-3.5">Foydalanuvchi</th>
                    <th className="px-4 py-3.5">Telefon raqami</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Darsliklarga ruxsat</th>
                    <th className="px-4 py-3.5">Qo‘shilgan sana</th>
                    <th className="px-4 py-3.5 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((item) => {
                    const statusBadge = getStatusBadgeProps(item.status);
                    const isArchived = item.status === 'ARCHIVED';
                    return (
                      <tr key={item.id} className="hover:bg-surface-muted/50">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
                              {getInitials(item.firstName, item.lastName)}
                            </div>
                            <div>
                              <p className="font-semibold text-text-primary">
                                {item.firstName} {item.lastName}
                              </p>
                              <p className="text-xs text-text-secondary">
                                {item.role === 'ADMIN' ? 'Administrator' : 'O‘quvchi'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-text-primary">
                          {formatUzPhoneDisplay(item.phone)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          {item.accessMode === 'ALL' ? (
                            <Badge variant="default">Barcha darsliklar</Badge>
                          ) : (
                            <span className="text-xs font-medium text-text-secondary">
                              Tanlangan darsliklar
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-text-secondary">
                          {formatUzDate(item.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <Button asChild size="sm" variant="secondary">
                              <Link to={`/admin/users/${item.id}/access`}>
                                <BookPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                Darslik qo‘shish
                              </Link>
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`${item.firstName} ${item.lastName} amallari`}
                                  className="h-9 w-9"
                                >
                                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <Link to={`/admin/users/${item.id}`}>
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                    Profilni ko‘rish
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setEditingUser(item)}>
                                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                                  Tahrirlash
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setResetPasswordUser(item)}>
                                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                                  Parolni yangilash
                                </DropdownMenuItem>
                                {item.role !== 'ADMIN' && !isArchived ? (
                                  <>
                                    <DropdownMenuItem onSelect={() => setStatusTargetUser(item)}>
                                      {item.status === 'ACTIVE' ? (
                                        <>
                                          <Ban className="h-4 w-4" aria-hidden="true" />
                                          Bloklash
                                        </>
                                      ) : (
                                        <>
                                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                          Blokdan chiqarish
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      destructive
                                      onSelect={() => setDeletingUser(item)}
                                    >
                                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                                      O‘chirish
                                    </DropdownMenuItem>
                                  </>
                                ) : null}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3 md:hidden" aria-label="Foydalanuvchilar ro‘yxati">
            {users.map((item) => {
              const statusBadge = getStatusBadgeProps(item.status);
              const isArchived = item.status === 'ARCHIVED';
              return (
                <Card key={item.id}>
                  <CardContent className="space-y-4 pt-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
                          {getInitials(item.firstName, item.lastName)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-text-primary">
                            {item.firstName} {item.lastName}
                          </p>
                          <p className="font-mono text-xs text-text-secondary">
                            {formatUzPhoneDisplay(item.phone)}
                          </p>
                        </div>
                      </div>
                      <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                      <span>
                        {item.accessMode === 'ALL'
                          ? 'Barcha darsliklarga ruxsat'
                          : 'Tanlangan darsliklar'}
                      </span>
                      <span>{formatUzDate(item.createdAt)}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      <Button asChild size="sm" variant="secondary" className="flex-1">
                        <Link to={`/admin/users/${item.id}/access`}>
                          <BookPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Darslik qo‘shish
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingUser(item)}
                      >
                        Tahrirlash
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`${item.firstName} ${item.lastName} qo‘shimcha amallar`}
                            className="h-9 w-9"
                          >
                            <MoreVertical className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link to={`/admin/users/${item.id}`}>
                              <Eye className="h-4 w-4" aria-hidden="true" />
                              Profilni ko‘rish
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setResetPasswordUser(item)}>
                            <KeyRound className="h-4 w-4" aria-hidden="true" />
                            Parolni yangilash
                          </DropdownMenuItem>
                          {item.role !== 'ADMIN' && !isArchived ? (
                            <>
                              <DropdownMenuItem onSelect={() => setStatusTargetUser(item)}>
                                {item.status === 'ACTIVE' ? 'Bloklash' : 'Blokdan chiqarish'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem destructive onSelect={() => setDeletingUser(item)}>
                                O‘chirish
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filterPreset === 'ALL' && meta && totalPages > 1 ? (
            <div className="flex flex-col items-center justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-surface px-4 py-3 sm:flex-row">
              <p className="text-xs text-text-secondary">
                Jami {meta.total} ta foydalanuvchi • Sahifa {meta.page} / {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Oldingi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={meta.page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Keyingi
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EditUserDialog user={editingUser} onClose={() => setEditingUser(null)} />
      <ResetPasswordDialog user={resetPasswordUser} onClose={() => setResetPasswordUser(null)} />

      <ConfirmDialog
        open={Boolean(statusTargetUser)}
        onOpenChange={(open) => {
          if (!open) setStatusTargetUser(null);
        }}
        title={
          statusTargetUser?.status === 'ACTIVE'
            ? 'Foydalanuvchini bloklash'
            : 'Foydalanuvchini blokdan chiqarish'
        }
        description={
          statusTargetUser?.status === 'ACTIVE'
            ? `«${statusTargetUser.firstName} ${statusTargetUser.lastName}» hisobini bloklashni tasdiqlaysizmi? Bloklangan foydalanuvchi tizimga kira olmaydi.`
            : `«${statusTargetUser?.firstName ?? ''} ${statusTargetUser?.lastName ?? ''}» hisobini qayta faollashtirishni tasdiqlaysizmi?`
        }
        confirmLabel={statusTargetUser?.status === 'ACTIVE' ? 'Bloklash' : 'Faollashtirish'}
        variant={statusTargetUser?.status === 'ACTIVE' ? 'destructive' : 'default'}
        isLoading={toggleStatusMutation.isPending}
        onConfirm={handleConfirmToggleStatus}
      />

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(null);
        }}
        title="Foydalanuvchini arxivlash"
        description={`«${deletingUser?.firstName ?? ''} ${deletingUser?.lastName ?? ''}» hisobini arxivlashni tasdiqlaysizmi? Arxivlangan foydalanuvchi tizimga kira olmaydi.`}
        confirmLabel="Arxivlash"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
