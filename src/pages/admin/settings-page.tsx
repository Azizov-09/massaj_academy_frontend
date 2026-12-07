import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useAuth } from '@/features/authentication/model/use-auth';
import {
  adminPasswordChangeSchema,
  platformSettingsSchema,
  type AdminPasswordChangeValues,
  type PlatformSettingsValues,
} from '@/features/settings/model/settings-schema';
import {
  useAdminSettingsQuery,
  useUpdateAdminPasswordMutation,
  useUpdatePlatformSettingsMutation,
} from '@/features/settings/model/use-settings';
import { getErrorMessage } from '@/shared/api/errors';
import { ROUTES } from '@/shared/constants/routes';
import { formatUzPhoneDisplay } from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Label,
  Skeleton,
  useToast,
} from '@/shared/ui';

function PlatformSettingsForm({ initialPlatformName }: { initialPlatformName: string }) {
  const toast = useToast();
  const updatePlatformMutation = useUpdatePlatformSettingsMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<PlatformSettingsValues>({
    resolver: zodResolver(platformSettingsSchema),
    defaultValues: {
      platformName: initialPlatformName,
    },
  });

  const handleSavePlatform = async (values: PlatformSettingsValues) => {
    try {
      await updatePlatformMutation.mutateAsync({ platformName: values.platformName.trim() });
      toast.success('Sozlamalar saqlandi', 'Platforma nomi yangilandi.');
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(handleSavePlatform)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="settings-platform-name">Platforma nomi</Label>
        <Input
          id="settings-platform-name"
          placeholder="MASSAJ ACADEMY"
          hasError={Boolean(errors.platformName)}
          {...register('platformName')}
        />
        {errors.platformName ? (
          <p className="text-xs font-medium text-danger">{errors.platformName.message}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={!isDirty || updatePlatformMutation.isPending}
        isLoading={updatePlatformMutation.isPending}
      >
        Saqlash
      </Button>
    </form>
  );
}

export default function AdminSettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const { data, isLoading, isError, error, refetch } = useAdminSettingsQuery();
  const updatePasswordMutation = useUpdateAdminPasswordMutation();

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const {
    register: registerPwd,
    handleSubmit: handleSubmitPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors },
  } = useForm<AdminPasswordChangeValues>({
    resolver: zodResolver(adminPasswordChangeSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const handleChangePassword = async (values: AdminPasswordChangeValues) => {
    try {
      const result = await updatePasswordMutation.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPwd();

      if (result.sessionInvalidated) {
        toast.success(
          'Parol yangilandi',
          'Xavfsizlik uchun barcha sessiyalar yakunlandi. Yangi parol bilan qayta kiring.',
        );
        await logout();
        navigate(ROUTES.LOGIN, { replace: true });
        return;
      }

      toast.success('Parol yangilandi', 'Yangi parol muvaffaqiyatli saqlandi.');
    } catch (err) {
      toast.error('Parolni yangilashda xatolik', getErrorMessage(err));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorState description={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">Sozlamalar</h2>
        <p className="text-sm text-text-secondary">
          Administrator profili, xavfsizlik va platforma sozlamalarini boshqaring
        </p>
      </div>

      {/* 1. Administrator Profili */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-lg">Administrator profili</CardTitle>
              <CardDescription>Joriy hisob ma’lumotlari</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs text-text-secondary">Ism va familiya</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {data.profile.firstName} {data.profile.lastName}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Telefon raqami</p>
            <p className="mt-1 font-mono text-sm font-semibold text-text-primary">
              {formatUzPhoneDisplay(data.profile.phone)}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Rol</p>
            <div className="mt-1">
              <Badge variant="default">Administrator</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 2. Parolni o'zgartirish */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-lg">Parolni o‘zgartirish</CardTitle>
                <CardDescription>
                  Parol yangilangandan so‘ng qayta tizimga kirish talab qilinadi
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="border-t border-border pt-6">
            <form
              onSubmit={handleSubmitPwd(handleChangePassword)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-2">
                <Label htmlFor="settings-current-password">Joriy parol *</Label>
                <div className="relative">
                  <Input
                    id="settings-current-password"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Joriy parolingiz"
                    hasError={Boolean(pwdErrors.currentPassword)}
                    className="pr-11"
                    {...registerPwd('currentPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((prev) => !prev)}
                    aria-label={showCurrent ? 'Joriy parolni yashirish' : 'Joriy parolni ko‘rsatish'}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                  >
                    {showCurrent ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {pwdErrors.currentPassword ? (
                  <p className="text-xs font-medium text-danger">
                    {pwdErrors.currentPassword.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="settings-new-password">Yangi parol *</Label>
                <div className="relative">
                  <Input
                    id="settings-new-password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Kamida 8 ta belgi (A-z, 0-9)"
                    hasError={Boolean(pwdErrors.newPassword)}
                    className="pr-11"
                    {...registerPwd('newPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? 'Yangi parolni yashirish' : 'Yangi parolni ko‘rsatish'}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                  >
                    {showNew ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {pwdErrors.newPassword ? (
                  <p className="text-xs font-medium text-danger">
                    {pwdErrors.newPassword.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="settings-confirm-password">Yangi parolni tasdiqlash *</Label>
                <Input
                  id="settings-confirm-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Yangi parolni qayta kiriting"
                  hasError={Boolean(pwdErrors.confirmPassword)}
                  {...registerPwd('confirmPassword')}
                />
                {pwdErrors.confirmPassword ? (
                  <p className="text-xs font-medium text-danger">
                    {pwdErrors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              <Button type="submit" isLoading={updatePasswordMutation.isPending}>
                Saqlash
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 3. Platforma sozlamalari */}
        <Card className="h-fit">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-lg">Platforma sozlamalari</CardTitle>
                <CardDescription>Ta’lim platformasining asosiy nomi</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="border-t border-border pt-6">
            <PlatformSettingsForm
              key={data.platform.platformName}
              initialPlatformName={data.platform.platformName}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
