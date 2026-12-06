import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { UserRecord } from '@/entities/user/model/types';
import { getErrorMessage } from '@/shared/api/errors';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  useToast,
} from '@/shared/ui';
import { useUpdateUserPasswordMutation } from '../model/use-users';
import {
  generateStrongPassword,
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '../model/user-schema';

export function ResetPasswordDialog({
  user,
  onClose,
}: {
  user: UserRecord | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const passwordMutation = useUpdateUserPasswordMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({ newPassword: '', confirmPassword: '' });
      setShowPassword(false);
    }
  }, [user, reset]);

  const handleGenerate = () => {
    const generated = generateStrongPassword(12);
    setValue('newPassword', generated, { shouldValidate: true });
    setValue('confirmPassword', generated, { shouldValidate: true });
    setShowPassword(true);
  };

  const handleSubmitForm = async (values: ResetPasswordFormValues) => {
    if (!user) return;
    try {
      await passwordMutation.mutateAsync({
        targetUserId: user.id,
        newPassword: values.newPassword,
      });
      toast.success(
        'Parol yangilandi',
        `${user.firstName} ${user.lastName} uchun yangi parol o‘rnatildi.`,
      );
      onClose();
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Parolni yangilash</DialogTitle>
          <DialogDescription>
            {user
              ? `${user.firstName} ${user.lastName} uchun yangi parol o‘rnating.`
              : 'Yangi parol o‘rnating.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="reset-new-password">Yangi parol *</Label>
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary-text hover:underline"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                Parol yaratish
              </button>
            </div>
            <div className="relative">
              <Input
                id="reset-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Kamida 8 ta belgi (A-z, 0-9)"
                hasError={Boolean(errors.newPassword)}
                className="pr-11"
                {...register('newPassword')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-surface-muted hover:text-text-primary"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.newPassword ? (
              <p className="text-xs font-medium text-danger">{errors.newPassword.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reset-confirm-password">Yangi parolni tasdiqlash *</Label>
            <Input
              id="reset-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Yangi parolni qayta kiriting"
              hasError={Boolean(errors.confirmPassword)}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p className="text-xs font-medium text-danger">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={passwordMutation.isPending}
            >
              Bekor qilish
            </Button>
            <Button type="submit" isLoading={passwordMutation.isPending}>
              Saqlash
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
