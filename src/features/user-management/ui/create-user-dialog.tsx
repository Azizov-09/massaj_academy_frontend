import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CheckCircle2, Copy, Eye, EyeOff, KeyRound, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import type { UserRecord } from '@/entities/user/model/types';
import { getErrorMessage } from '@/shared/api/errors';
import { formatUzPhoneDisplay } from '@/shared/lib/format';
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
import { useCreateUserMutation } from '../model/use-users';
import {
  createUserSchema,
  generateStrongPassword,
  type CreateUserFormValues,
} from '../model/user-schema';

interface CreatedCredentials {
  user: UserRecord;
  password: string;
}

export function CreateUserDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  const createMutation = useCreateUserMutation();

  const [showPassword, setShowPassword] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<CreatedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '+998 ',
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        firstName: '',
        lastName: '',
        phone: '+998 ',
        password: '',
        confirmPassword: '',
      });
      setShowPassword(false);
      setDiscardConfirmOpen(false);
      setCreatedCredentials(null);
      setCopied(false);
    }
  }, [open, reset]);

  const requestClose = () => {
    if (createMutation.isPending) return;
    if (createdCredentials) {
      setCreatedCredentials(null);
      onOpenChange(false);
      return;
    }
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onOpenChange(false);
  };

  const handleGeneratePassword = () => {
    const generated = generateStrongPassword(12);
    setValue('password', generated, { shouldValidate: true, shouldDirty: true });
    setValue('confirmPassword', generated, { shouldValidate: true, shouldDirty: true });
    setShowPassword(true);
  };

  const handleSubmitForm = async (values: CreateUserFormValues) => {
    const phone = normalizeUzPhoneToE164(values.phone);
    if (!phone) return;

    try {
      const created = await createMutation.mutateAsync({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone,
        password: values.password,
      });

      toast.success(
        'Foydalanuvchi yaratildi',
        `${created.firstName} ${created.lastName} muvaffaqiyatli qo‘shildi.`,
      );
      setCreatedCredentials({ user: created, password: values.password });
    } catch (err) {
      toast.error('Xatolik', getErrorMessage(err));
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `MASSAJ ACADEMY\nTelefon: ${formatUzPhoneDisplay(createdCredentials.user.phone)}\nParol: ${createdCredentials.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Nusxalab bo‘lmadi', 'Ma’lumotlarni qo‘lda belgilab nusxalang.');
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            requestClose();
          } else {
            onOpenChange(true);
          }
        }}
      >
        <DialogContent>
          {createdCredentials ? (
            <>
              <DialogHeader>
                <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-success-light text-success">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <DialogTitle>Foydalanuvchi muvaffaqiyatli yaratildi</DialogTitle>
                <DialogDescription>
                  Kirish ma’lumotlarini hozir nusxalab oling. Xavfsizlik sababli parol keyin qayta
                  ko‘rsatilmaydi.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 rounded-[var(--radius-control)] border border-border bg-surface-muted p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-text-secondary">Foydalanuvchi:</span>
                  <span className="font-semibold text-text-primary">
                    {createdCredentials.user.firstName} {createdCredentials.user.lastName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-text-secondary">Telefon raqami:</span>
                  <span className="font-mono font-semibold text-text-primary">
                    {formatUzPhoneDisplay(createdCredentials.user.phone)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-text-secondary">Parol:</span>
                  <span className="font-mono font-semibold text-text-primary">
                    {createdCredentials.password}
                  </span>
                </div>
              </div>

              <DialogFooter className="sm:justify-between">
                <Button type="button" variant="outline" onClick={() => void handleCopyCredentials()}>
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-success" aria-hidden="true" />
                      Nusxalandi
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Ma’lumotlarni nusxalash
                    </>
                  )}
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button type="button" variant="outline" onClick={requestClose}>
                    Yopish
                  </Button>
                  <Button
                    asChild
                    onClick={() => {
                      setCreatedCredentials(null);
                      onOpenChange(false);
                    }}
                  >
                    <Link to={`/admin/users/${createdCredentials.user.id}/access`}>
                      Darslik biriktirish
                    </Link>
                  </Button>
                </div>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Yangi foydalanuvchi qo‘shish</DialogTitle>
                <DialogDescription>
                  O‘quvchi ma’lumotlarini va kirish parolini kiriting.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="create-first-name">Ism *</Label>
                    <Input
                      id="create-first-name"
                      placeholder="Madina"
                      hasError={Boolean(errors.firstName)}
                      {...register('firstName')}
                    />
                    {errors.firstName ? (
                      <p className="text-xs font-medium text-danger">{errors.firstName.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-last-name">Familiya *</Label>
                    <Input
                      id="create-last-name"
                      placeholder="Rasulova"
                      hasError={Boolean(errors.lastName)}
                      {...register('lastName')}
                    />
                    {errors.lastName ? (
                      <p className="text-xs font-medium text-danger">{errors.lastName.message}</p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-phone">Telefon raqami *</Label>
                  <Controller
                    name="phone"
                    control={control}
                    render={({ field }) => (
                      <Input
                        id="create-phone"
                        type="tel"
                        inputMode="tel"
                        placeholder="+998 90 123 45 67"
                        hasError={Boolean(errors.phone)}
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(e) => field.onChange(formatUzPhoneMask(e.target.value))}
                        onPaste={(e) => {
                          const pasted = e.clipboardData.getData('text');
                          if (pasted) {
                            e.preventDefault();
                            field.onChange(formatUzPhoneMask(pasted));
                          }
                        }}
                      />
                    )}
                  />
                  {errors.phone ? (
                    <p className="text-xs font-medium text-danger">{errors.phone.message}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="create-password">Parol *</Label>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary-text hover:underline"
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Parol yaratish
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
                      aria-hidden="true"
                    />
                    <Input
                      id="create-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Kamida 8 ta belgi (A-z, 0-9)"
                      hasError={Boolean(errors.password)}
                      className="pr-11 pl-10"
                      {...register('password')}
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
                  {errors.password ? (
                    <p className="text-xs font-medium text-danger">{errors.password.message}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-confirm-password">Parolni tasdiqlash *</Label>
                  <Input
                    id="create-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Parolni qayta kiriting"
                    hasError={Boolean(errors.confirmPassword)}
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword ? (
                    <p className="text-xs font-medium text-danger">
                      {errors.confirmPassword.message}
                    </p>
                  ) : null}
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={requestClose}
                    disabled={createMutation.isPending}
                  >
                    Bekor qilish
                  </Button>
                  <Button type="submit" isLoading={createMutation.isPending}>
                    Saqlash
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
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
          onOpenChange(false);
        }}
      />
    </>
  );
}
