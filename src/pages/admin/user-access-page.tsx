import {
  AlertTriangle,
  ArrowLeft,
  ChevronsDownUp,
  ChevronsUpDown,
  Eraser,
  Info,
  Save,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { UserAccess } from '@/entities/permission/model/types';
import { getUserAccessApi } from '@/features/permission-management/api/permission-api';
import {
  areUserAccessEqual,
  clearAllAccessSelections,
  computeAccessSummary,
  convertCategoryGrantAndExcludeLesson,
  needsCategorySplitOnLessonUncheck,
  setGlobalAllMode,
  toggleCategoryGrant,
  toggleIndividualLesson,
  type PermissionTreeCategory,
} from '@/features/permission-management/model/permission-tree';
import {
  usePermissionTreeQuery,
  useUpdateUserAccessMutation,
  useUserAccessQuery,
} from '@/features/permission-management/model/use-permissions';
import { PermissionTreeView } from '@/features/permission-management/ui/permission-tree-view';
import { useUserDetailQuery } from '@/features/user-management/model/use-users';
import { ApiError, getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import { formatUzPhoneDisplay, getInitials } from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Input,
  Skeleton,
  useToast,
} from '@/shared/ui';

export default function AdminUserAccessPage() {
  const { userId = '' } = useParams();
  const toast = useToast();

  const {
    data: targetUser,
    isLoading: userLoading,
    isError: userError,
    error: userErrObj,
    refetch: refetchUser,
  } = useUserDetailQuery(userId);
  const {
    data: serverAccess,
    isLoading: accessLoading,
    isError: accessError,
    error: accessErrObj,
    refetch: refetchAccess,
  } = useUserAccessQuery(userId);
  const {
    data: rawTree,
    isLoading: treeLoading,
    isError: treeError,
    error: treeErrObj,
    refetch: refetchTree,
  } = usePermissionTreeQuery();

  const saveMutation = useUpdateUserAccessMutation(userId);

  const [draftState, setDraftState] = useState<{
    baseVersion: number;
    access: UserAccess;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [splitPrompt, setSplitPrompt] = useState<{
    category: PermissionTreeCategory;
    lessonId: string;
  } | null>(null);
  const [conflictAccess, setConflictAccess] = useState<UserAccess | null>(null);

  const tree = useMemo(() => rawTree ?? [], [rawTree]);

  const activeAccess: UserAccess | null = useMemo(() => {
    if (!serverAccess) return null;
    if (draftState) {
      return draftState.access;
    }
    return serverAccess;
  }, [draftState, serverAccess]);

  const expandedCategoryIds = useMemo(() => {
    const set = new Set<string>();
    for (const cat of tree) {
      if (!collapsedIds.has(cat.id)) {
        set.add(cat.id);
      }
    }
    return set;
  }, [tree, collapsedIds]);

  const summary = useMemo(() => {
    if (!activeAccess) return { selectedCategoriesCount: 0, accessibleLessonsCount: 0 };
    return computeAccessSummary(activeAccess, tree);
  }, [activeAccess, tree]);

  if (userLoading || accessLoading || treeLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (userError || accessError || treeError || !targetUser || !serverAccess || !activeAccess) {
    return (
      <ErrorState
        description={getErrorMessage(userErrObj ?? accessErrObj ?? treeErrObj)}
        onRetry={() => {
          void refetchUser();
          void refetchAccess();
          void refetchTree();
        }}
      />
    );
  }

  const hasUnsavedChanges = !areUserAccessEqual(activeAccess, serverAccess);

  const updateDraft = (updater: (prev: UserAccess) => UserAccess) => {
    setDraftState((prev) => {
      const current = prev ? prev.access : serverAccess;
      return {
        baseVersion: serverAccess.version,
        access: updater(current),
      };
    });
  };

  const handleToggleGlobal = () => {
    updateDraft((prev) => setGlobalAllMode(prev, prev.accessMode !== 'ALL'));
  };

  const handleSwitchToSelected = () => {
    updateDraft((prev) => setGlobalAllMode(prev, false));
  };

  const handleToggleCategory = (category: PermissionTreeCategory) => {
    if (activeAccess.accessMode === 'ALL') {
      toast.showToast({
        title: 'ALL rejimi faol',
        description:
          'Alohida bo‘limni o‘chirish uchun avval «Tanlangan rejimga o‘tish» tugmasini bosing.',
        variant: 'info',
      });
      return;
    }
    updateDraft((prev) => toggleCategoryGrant(prev, category));
  };

  const handleToggleLesson = (category: PermissionTreeCategory, lessonId: string) => {
    if (activeAccess.accessMode === 'ALL') {
      toast.showToast({
        title: 'ALL rejimi faol',
        description:
          'Alohida videoni o‘chirish uchun avval «Tanlangan rejimga o‘tish» tugmasini bosing.',
        variant: 'info',
      });
      return;
    }

    if (needsCategorySplitOnLessonUncheck(activeAccess, category.id)) {
      setSplitPrompt({ category, lessonId });
      return;
    }

    updateDraft((prev) => toggleIndividualLesson(prev, category, lessonId));
  };

  const handleConfirmCategorySplit = () => {
    if (!splitPrompt) return;
    const { category, lessonId } = splitPrompt;
    updateDraft((prev) => convertCategoryGrantAndExcludeLesson(prev, category, lessonId));
    setSplitPrompt(null);
  };

  const handleSave = async (overrideVersion?: number) => {
    const payload: UserAccess = {
      ...activeAccess,
      version: overrideVersion ?? activeAccess.version,
    };

    try {
      await saveMutation.mutateAsync(payload);
      setDraftState(null);
      setConflictAccess(null);
      toast.success(
        'Ruxsatlar saqlandi',
        `${targetUser.firstName} ${targetUser.lastName} uchun ruxsatlar yangilandi.`,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        try {
          const latest = await getUserAccessApi(userId);
          setConflictAccess(latest);
          return;
        } catch {
          void refetchAccess();
        }
      }
      toast.error('Saqlashda xatolik', getErrorMessage(err));
    }
  };

  const handleCancelChanges = () => {
    setDraftState(null);
  };

  const handleToggleExpand = (categoryId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const statusLabel =
    targetUser.status === 'ACTIVE'
      ? 'Faol'
      : targetUser.status === 'BLOCKED'
        ? 'Bloklangan'
        : 'Arxivlangan';
  const statusVariant =
    targetUser.status === 'ACTIVE'
      ? 'success'
      : targetUser.status === 'BLOCKED'
        ? 'danger'
        : 'secondary';

  return (
    <div className="space-y-5 pb-24">
      <div>
        <Button asChild variant="outline" size="sm">
          <Link to={ROUTES.ADMIN_USERS}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Foydalanuvchilarga qaytish
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-light text-base font-bold text-primary-text">
              {getInitials(targetUser.firstName, targetUser.lastName)}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-text-primary">
                  {targetUser.firstName} {targetUser.lastName}
                </h2>
                <Badge variant={statusVariant}>{statusLabel}</Badge>
              </div>
              <p className="font-mono text-xs text-text-secondary">
                {formatUzPhoneDisplay(targetUser.phone)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={activeAccess.accessMode === 'ALL' ? 'default' : 'outline'}>
              Rejim: {activeAccess.accessMode === 'ALL' ? 'ALL (Barchasi)' : 'SELECTED (Tanlangan)'}
            </Badge>
            <Badge variant="secondary">Bo‘limlar: {summary.selectedCategoriesCount}</Badge>
            <Badge variant="secondary">Videolar: {summary.accessibleLessonsCount}</Badge>
          </div>
        </CardContent>
      </Card>

      {activeAccess.accessMode === 'ALL' ? (
        <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-primary/40 bg-primary-light/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary-text" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-text-primary">
                Hozir &laquo;Hammasini tanlash&raquo; (ALL) rejimi yoqilgan
              </p>
              <p className="text-xs text-text-secondary">
                Foydalanuvchi barcha mavjud va kelajakda qo‘shiladigan nashr qilingan videolarni
                ko‘ra oladi. Alohida darsliklarni olib tashlash uchun avval tanlangan rejimga
                o‘ting.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 bg-surface"
            onClick={handleSwitchToSelected}
          >
            Tanlangan rejimga o‘tish
          </Button>
        </div>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Bo‘lim yoki video nomi bo‘yicha qidirish..."
              aria-label="Darsliklar daraxtida qidirish"
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCollapsedIds(new Set())}
            >
              <ChevronsUpDown className="h-4 w-4" aria-hidden="true" />
              Hammasini ochish
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCollapsedIds(new Set(tree.map((c) => c.id)))}
            >
              <ChevronsDownUp className="h-4 w-4" aria-hidden="true" />
              Hammasini yig‘ish
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateDraft(clearAllAccessSelections)}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Tanlovni tozalash
            </Button>
          </div>
        </CardContent>
      </Card>

      <PermissionTreeView
        access={activeAccess}
        categories={tree}
        searchQuery={searchQuery}
        expandedCategoryIds={expandedCategoryIds}
        onToggleExpand={handleToggleExpand}
        onToggleGlobal={handleToggleGlobal}
        onToggleCategory={handleToggleCategory}
        onToggleLesson={handleToggleLesson}
      />

      <div className="sticky bottom-3 z-20 rounded-[var(--radius-card)] border border-border bg-surface/95 p-4 shadow-[var(--shadow-popover)] backdrop-blur-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-text-primary">
              Tanlangan bo‘limlar: {summary.selectedCategoriesCount} • Hozir ko‘rish mumkin:{' '}
              {summary.accessibleLessonsCount} ta video
            </span>
            {hasUnsavedChanges ? (
              <Badge variant="warning">Saqlanmagan o‘zgarishlar bor</Badge>
            ) : (
              <span className="text-text-secondary">Barcha o‘zgarishlar saqlangan</span>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={!hasUnsavedChanges || saveMutation.isPending}
              onClick={handleCancelChanges}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              disabled={!hasUnsavedChanges || saveMutation.isPending}
              isLoading={saveMutation.isPending}
              onClick={() => void handleSave()}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              O‘zgarishlarni saqlash
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(splitPrompt)}
        onOpenChange={(open) => {
          if (!open) setSplitPrompt(null);
        }}
        title="Bo‘lim ruxsatini ajratish"
        description={`«${splitPrompt?.category.title ?? ''}» bo‘limida to‘liq bo‘lim ruxsati faol (kelajakdagi videolar ham ochiladi). Bitta videodarsni olib tashlash bo‘lim ruxsatini qolgan darsliklar uchun individual ruxsatlarga aylantiradi. Davom etasizmi?`}
        confirmLabel="Ha, individual ruxsatga o‘tkazish"
        cancelLabel="Bekor qilish"
        variant="default"
        onConfirm={handleConfirmCategorySplit}
      />

      <Dialog
        open={Boolean(conflictAccess)}
        onOpenChange={(open) => {
          if (!open) setConflictAccess(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-warning-light text-warning">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <DialogTitle>Ruxsatlar versiyasi ziddiyati (Conflict)</DialogTitle>
            <DialogDescription>
              Siz tahrirlayotgan vaqtda ushbu foydalanuvchi ruxsatlari serverda yangilangan (joriy
              versiya: v{conflictAccess?.version}). Qanday davom etmoqchisiz?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setConflictAccess(null);
                setDraftState(null);
                void refetchAccess();
              }}
            >
              Serverdan yangilash
            </Button>
            <Button
              type="button"
              isLoading={saveMutation.isPending}
              onClick={() => void handleSave(conflictAccess?.version)}
            >
              O‘z o‘zgarishimni saqlab qolish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
