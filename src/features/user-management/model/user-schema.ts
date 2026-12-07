import { z } from 'zod';
import { isValidUzPhone } from '@/shared/lib/phone';

const passwordPolicySchema = z
  .string()
  .min(12, 'Parol kamida 12 ta belgidan iborat bo‘lishi kerak')
  .max(128, 'Parol 128 ta belgidan oshmasligi kerak')
  .regex(/[A-Z]/, 'Parolda kamida bitta katta harf bo‘lishi kerak')
  .regex(/[a-z]/, 'Parolda kamida bitta kichik harf bo‘lishi kerak')
  .regex(/[0-9]/, 'Parolda kamida bitta raqam bo‘lishi kerak');

export const createUserSchema = z
  .object({
    firstName: z.string().trim().min(2, 'Ism kamida 2 ta harfdan iborat bo‘lishi kerak'),
    lastName: z.string().trim().min(2, 'Familiya kamida 2 ta harfdan iborat bo‘lishi kerak'),
    phone: z
      .string()
      .trim()
      .refine((v) => isValidUzPhone(v), {
        message: 'Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX)',
      }),
    password: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Parolni tasdiqlang'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Parollar bir-biriga mos kelmadi',
    path: ['confirmPassword'],
  });

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  firstName: z.string().trim().min(2, 'Ism kamida 2 ta harfdan iborat bo‘lishi kerak'),
  lastName: z.string().trim().min(2, 'Familiya kamida 2 ta harfdan iborat bo‘lishi kerak'),
  phone: z
    .string()
    .trim()
    .refine((v) => isValidUzPhone(v), {
      message: 'Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX)',
    }),
});

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Parolni tasdiqlang'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Parollar bir-biriga mos kelmadi',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function generateStrongPassword(length = 12): string {
  const randomIndex = (max: number) => {
    const bytes = new Uint32Array(1);
    const ceiling = Math.floor(0x100000000 / max) * max;
    do {
      crypto.getRandomValues(bytes);
    } while (bytes[0]! >= ceiling);
    return bytes[0]! % max;
  };
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[randomIndex(upper.length)] ?? 'A',
    lower[randomIndex(lower.length)] ?? 'a',
    digits[randomIndex(digits.length)] ?? '7',
    symbols[randomIndex(symbols.length)] ?? '!',
  ];

  while (chars.length < length) {
    chars.push(all[randomIndex(all.length)] ?? 'x');
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    const current = chars[i];
    const swapped = chars[j];
    if (current !== undefined && swapped !== undefined) {
      chars[i] = swapped;
      chars[j] = current;
    }
  }

  return chars.join('');
}
