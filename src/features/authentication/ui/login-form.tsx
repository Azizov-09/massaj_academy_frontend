import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { formatUzPhoneMask } from '@/shared/lib/phone';
import { Button, Input, Label } from '@/shared/ui';
import {
  loginFormSchema,
  normalizeLoginPayload,
  type LoginFormValues,
  type NormalizedLoginPayload,
} from '../model/login-schema';

export interface LoginFormProps {
  onSubmitPayload?: (payload: NormalizedLoginPayload) => Promise<void> | void;
  externalError?: string | null;
}

export function LoginForm({ onSubmitPayload, externalError = null }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      phone: '+998 ',
      password: '',
    },
    mode: 'onSubmit',
  });

  const handleFormSubmit = async (values: LoginFormValues) => {
    setApiNotice(null);
    const payload = normalizeLoginPayload(values);
    if (!payload) {
      return;
    }

    if (onSubmitPayload) {
      await onSubmitPayload(payload);
      return;
    }

    setApiNotice(
      'Backend API shartnomasi (docs/openapi.json) hali ulanmagan. Tizimga kirish keyingi bosqichda faollashtiriladi.',
    );
  };

  const activeError = externalError ?? apiNotice;

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-5">
      {activeError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-danger/30 bg-danger-light px-3.5 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeError}</span>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="login-phone">Telefon raqami</Label>
        <div className="relative">
          <Phone
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <Input
                id="login-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+998 90 123 45 67"
                hasError={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'login-phone-error' : undefined}
                className="pl-10"
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => {
                  const formatted = formatUzPhoneMask(event.target.value);
                  field.onChange(formatted);
                }}
                onPaste={(event) => {
                  const pasted = event.clipboardData.getData('text');
                  if (pasted) {
                    event.preventDefault();
                    field.onChange(formatUzPhoneMask(pasted));
                  }
                }}
              />
            )}
          />
        </div>
        {errors.phone ? (
          <p id="login-phone-error" className="text-xs font-medium text-danger">
            {errors.phone.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="login-password">Parol</Label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Parolingizni kiriting"
            hasError={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            className="pr-11 pl-10"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-primary-text"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p id="login-password-error" className="text-xs font-medium text-danger">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Kirish
      </Button>

      <p className="text-center text-xs leading-relaxed text-text-secondary">
        Parolni unutgan bo‘lsangiz, hisobingizni tiklash uchun administratorga murojaat qiling.
      </p>
    </form>
  );
}
