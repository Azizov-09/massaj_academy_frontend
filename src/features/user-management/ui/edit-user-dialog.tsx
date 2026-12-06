import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { UserRecord } from '@/entities/user/model/types';
import { getErrorMessage } from '@/shared/api/errors';
import { formatUzPhoneMask, normalizeUzPhoneToE164 } from '@/shared/lib/phone';
import {
  Button,
  ConfirmDialog,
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
import { useUpdateUserMutation } from '../model/use-users';
import { updateUserSchema, type UpdateUserFormValues } from '../model/user-schema';

export function EditUserDialog({
  user,
  onClose,
}: {
  user: UserRecord | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const updateMutation = useUpdateUserMutation();
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phone: user ? formatUzPhoneMask(user.phone) : '+998 ',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: formatUzPhoneMask(user.phone),
      });
      setDiscardConfirmOpen(false);
    }
  }, [user, reset]);

  const requestClose = () => {
    if (updateMutation.isPending) return;
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onClose();
  };

  const handleSubmitForm = async (values: UpdateUserFormValues) => {
    if (!user) return;
    const phone = normalizeUzPhoneToE164(values.phone);
    if (!phone) return;

    try {
      await updateMutation.mutateAsync({
        targetUserId: user.id,
        payload: {
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          phone,
        },
      });
      toast.success('Ma’lumotlar yangilandi', `${values.firstName} ${values.lastName}`);
      onClose();
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  return (
    <>
      <Dialog open={Boolean(user)} onOpenChange={(open) => !open && requestClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Foydalanuvchini tahrirlash</DialogTitle>
            <DialogDescription>Ism, familiya va telefon raqamini yangilang.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-first-name">Ism *</Label>
                <Input
                  id="edit-first-name"
                  hasError={Boolean(errors.firstName)}
                  {...register('firstName')}
                />
                {errors.firstName ? (
                  <p className="text-xs font-medium text-danger">{errors.firstName.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-last-name">Familiya *</Label>
                <Input
                  id="edit-last-name"
                  hasError={Boolean(errors.lastName)}
                  {...register('lastName')}
                />
                {errors.lastName ? (
                  <p className="text-xs font-medium text-danger">{errors.lastName.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-phone">Telefon raqami *</Label>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <Input
                    id="edit-phone"
                    type="tel"
                    inputMode="tel"
                    hasError={Boolean(errors.phone)}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(e) => field.onChange(formatUzPhoneMask(e.target.value))}
                  />
                )}
              />
              {errors.phone ? (
                <p className="text-xs font-medium text-danger">{errors.phone.message}</p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={requestClose}
                disabled={updateMutation.isPending}
              >
                Bekor qilish
              </Button>
              <Button type="submit" isLoading={updateMutation.isPending}>
                Saqlash
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={discardConfirmOpen}
        onOpenChange={setDiscardConfirmOpen}
        title="Saqlanmagan o‘zgarishlar"
        description="Formada saqlanmagan o‘zgarishlar mavjud. Chiqishni tasdiqlaysizmi?"
        confirmLabel="Chiqish"
        cancelLabel="Qolish"
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          onClose();
        }}
      />
    </>
  );
}
