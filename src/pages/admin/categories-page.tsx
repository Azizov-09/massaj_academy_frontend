import {
  ArrowRight,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Category } from '@/entities/category/model/types';
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useToggleCategoryPublishMutation,
  useUpdateCategoryMutation,
  useReorderCategoriesMutation,
} from '@/features/category-management/model/use-categories';
import {
  CategoryFormDialog,
  type CategoryFormSubmitValues,
} from '@/features/category-management/ui/category-form-dialog';
import { getErrorMessage } from '@/shared/api/errors';
import { useDebounce } from '@/shared/hooks/use-debounce';
import { cn } from '@/shared/lib/cn';
import {
  AuthenticatedImage,
  Badge,
  Button,
  Card,
  CardContent,
  CardGridSkeleton,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  Input,
  useToast,
} from '@/shared/ui';

type StatusFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';
type ViewMode = 'grid' | 'list';

export default function AdminCategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [createOpen, setCreateOpen] = useState(() => searchParams.get('create') === '1');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data, isLoading, isError, error, refetch } = useCategoriesQuery({
    search: debouncedSearch,
    limit: 50,
  });

  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation(editingCategory?.id ?? '');
  const togglePublishMutation = useToggleCategoryPublishMutation();
  const deleteMutation = useDeleteCategoryMutation();
  const reorderMutation = useReorderCategoriesMutation();
  const moveCategory = async (id: string, delta: number) => {
    const items = [...(data?.items ?? [])];
    const from = items.findIndex((item) => item.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= items.length) return;
    [items[from], items[to]] = [items[to]!, items[from]!];
    try {
      await reorderMutation.mutateAsync(items.map((item) => item.id));
    } catch (error) {
      toast.error('Tartib saqlanmadi', getErrorMessage(error));
    }
  };
  const orderControls = (category: Category) => {
    const index = data?.items.findIndex((item) => item.id === category.id) ?? -1;
    const disabled =
      reorderMutation.isPending || Boolean(debouncedSearch) || statusFilter !== 'ALL';
    return (
      <div className="flex gap-1">
        <Button
          size="icon"
          variant="ghost"
          aria-label={`${category.title} yuqoriga`}
          disabled={disabled || index <= 0}
          onClick={() => void moveCategory(category.id, -1)}
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`${category.title} pastga`}
          disabled={disabled || index >= (data?.items.length ?? 0) - 1}
          onClick={() => void moveCategory(category.id, 1)}
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  const handleCreate = async (values: CategoryFormSubmitValues) => {
    try {
      await createMutation.mutateAsync({ ...values, status: 'DRAFT' });
      toast.success('Bo‘lim yaratildi', `${values.title} bo‘limi muvaffaqiyatli qo‘shildi.`);
      setCreateOpen(false);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleUpdate = async (values: CategoryFormSubmitValues) => {
    if (!editingCategory) return;
    try {
      await updateMutation.mutateAsync(values);
      toast.success('Bo‘lim yangilandi', `${values.title} ma’lumotlari saqlandi.`);
      setEditingCategory(null);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleTogglePublish = async (category: Category) => {
    const nextStatus = category.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const updated = await togglePublishMutation.mutateAsync({
        categoryId: category.id,
        status: nextStatus,
      });
      toast.success(
        updated.status === 'PUBLISHED' ? 'Bo‘lim nashr qilindi' : 'Bo‘lim qoralamaga qaytarildi',
        updated.title,
      );
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deletingCategory) return;
    try {
      await deleteMutation.mutateAsync(deletingCategory.id);
      toast.success('Bo‘lim o‘chirildi', `${deletingCategory.title} o‘chirildi.`);
      setDeletingCategory(null);
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const categories = useMemo(() => {
    const items = data?.items ?? [];
    if (statusFilter === 'ALL') return items;
    return items.filter((item) => item.status === statusFilter);
  }, [data?.items, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Darsliklar</h2>
          <p className="text-sm text-text-secondary">
            Massaj bo‘yicha videodarsliklar va bo‘limlarni boshqaring
          </p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Yangi bo‘lim
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Bo‘lim nomi bo‘yicha qidirish..."
            aria-label="Bo‘limlarni qidirish"
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-border bg-surface-muted p-1">
            {(
              [
                { value: 'ALL', label: 'Barchasi' },
                { value: 'PUBLISHED', label: 'Nashr qilingan' },
                { value: 'DRAFT', label: 'Qoralama' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  statusFilter === tab.value
                    ? 'bg-surface font-semibold text-primary-text shadow-xs'
                    : 'text-text-secondary hover:text-text-primary',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-border bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid ko‘rinishi"
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors',
                viewMode === 'grid'
                  ? 'bg-surface text-primary-text shadow-xs'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Ro‘yxat ko‘rinishi"
              aria-pressed={viewMode === 'list'}
              className={cn(
                'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors',
                viewMode === 'list'
                  ? 'bg-surface text-primary-text shadow-xs'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {!isLoading &&
      !isError &&
      categories.length === 1 &&
      !debouncedSearch &&
      statusFilter === 'ALL' ? (
        <p className="text-xs text-text-secondary">
          Bo‘limlarni tartiblash uchun kamida 2 ta bo‘lim bo‘lishi kerak.
        </p>
      ) : null}

      {isLoading ? (
        <CardGridSkeleton count={4} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />
      ) : categories.length === 0 ? (
        <EmptyState
          title="Bo‘limlar topilmadi"
          description={
            debouncedSearch || statusFilter !== 'ALL'
              ? 'Qidiruv yoki filtr shartlariga mos bo‘lim mavjud emas.'
              : 'Hozircha birorta ham bo‘lim yaratilmagan. Birinchi bo‘limni yarating.'
          }
          action={
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Yangi bo‘lim
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const isPublished = category.status === 'PUBLISHED';
            return (
              <Card key={category.id} className="flex flex-col overflow-hidden">
                <div className="relative h-36 bg-primary-light/60">
                  <AuthenticatedImage
                    apiPath={
                      category.coverAssetId ? `/admin/categories/${category.id}/cover` : null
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
                    <Badge variant={isPublished ? 'success' : 'secondary'}>
                      {isPublished ? 'Nashr qilingan' : 'Qoralama'}
                    </Badge>
                  </div>

                  <div className="absolute top-2.5 right-2.5">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`${category.title} amallari`}
                          className="h-8 w-8 bg-surface/95"
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditingCategory(category)}>
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                          Tahrirlash
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => void handleTogglePublish(category)}>
                          {isPublished ? (
                            <>
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                              Nashrdan olish
                            </>
                          ) : (
                            <>
                              <Eye className="h-4 w-4" aria-hidden="true" />
                              Nashr qilish
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          destructive
                          onSelect={() => setDeletingCategory(category)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          O‘chirish
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-5">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-text-primary">{category.title}</h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                      {category.description ?? 'Bo‘lim uchun izoh kiritilmagan.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 sm:flex sm:items-center sm:justify-between">
                    <span className="text-xs font-medium text-text-secondary">
                      #{category.sortOrder + 1} bo‘lim
                    </span>
                    {orderControls(category)}
                    <Button
                      asChild
                      size="sm"
                      variant="secondary"
                      className="col-span-2 w-full sm:col-auto sm:w-auto"
                    >
                      <Link to={`/admin/categories/${category.id}`}>
                        Bo‘limga kirish
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => {
            const isPublished = category.status === 'PUBLISHED';
            return (
              <Card key={category.id}>
                <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-primary-light text-primary-text">
                      <AuthenticatedImage
                        apiPath={
                          category.coverAssetId ? `/admin/categories/${category.id}/cover` : null
                        }
                        alt={category.title}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center">
                            <BookOpen className="h-6 w-6" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-text-primary">{category.title}</h3>
                        <Badge variant={isPublished ? 'success' : 'secondary'}>
                          {isPublished ? 'Nashr qilingan' : 'Qoralama'}
                        </Badge>
                      </div>
                      <p className="line-clamp-1 text-xs text-text-secondary">
                        {category.description ?? 'Izoh kiritilmagan.'}
                      </p>
                      <p className="text-xs font-medium text-text-secondary">
                        #{category.sortOrder + 1} bo‘lim
                      </p>
                    </div>
                  </div>

                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                    {orderControls(category)}
                    <Button
                      asChild
                      size="sm"
                      variant="secondary"
                      className="col-span-2 w-full sm:col-auto sm:w-auto"
                    >
                      <Link to={`/admin/categories/${category.id}`}>
                        Bo‘limga kirish
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => setEditingCategory(category)}
                    >
                      Tahrirlash
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => void handleTogglePublish(category)}
                    >
                      {isPublished ? 'Nashrdan olish' : 'Nashr qilish'}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="col-span-2 w-full sm:col-auto sm:w-10"
                      aria-label={`${category.title} bo‘limini o‘chirish`}
                      onClick={() => setDeletingCategory(category)}
                    >
                      <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      <span className="sm:hidden">O‘chirish</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CategoryFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        isPending={createMutation.isPending}
        onSubmitValues={handleCreate}
      />

      <CategoryFormDialog
        open={Boolean(editingCategory)}
        onOpenChange={(open) => {
          if (!open) setEditingCategory(null);
        }}
        initialCategory={editingCategory}
        isPending={updateMutation.isPending}
        onSubmitValues={handleUpdate}
      />

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        title="Bo‘limni o‘chirish"
        description={`«${deletingCategory?.title ?? ''}» bo‘limini va uning ichidagi barcha darsliklarni o‘chirishni tasdiqlaysizmi? Bu amalni ortga qaytarib bo‘lmaydi.`}
        confirmLabel="O‘chirish"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
