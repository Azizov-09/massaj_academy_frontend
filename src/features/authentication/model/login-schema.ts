import { z } from 'zod';
import { isValidUzPhone, normalizeUzPhoneToE164 } from '@/shared/lib/phone';

export const loginFormSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((value) => isValidUzPhone(value), {
      message: 'Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX)',
    }),
  password: z.string().min(1, 'Parolni kiriting'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export interface NormalizedLoginPayload {
  phone: string;
  password: string;
}

export function normalizeLoginPayload(values: LoginFormValues): NormalizedLoginPayload | null {
  const normalizedPhone = normalizeUzPhoneToE164(values.phone);
  if (!normalizedPhone) {
    return null;
  }

  return {
    phone: normalizedPhone,
    password: values.password,
  };
}
