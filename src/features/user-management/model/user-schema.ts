import { z } from 'zod';
import { isValidUzPhone } from '@/shared/lib/phone';

const passwordPolicySchema = z
  .string()
  .min(8, 'Parol kamida 8 ta belgidan iborat bo‘lishi kerak')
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
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[Math.floor(Math.random() * upper.length)] ?? 'A',
    lower[Math.floor(Math.random() * lower.length)] ?? 'a',
    digits[Math.floor(Math.random() * digits.length)] ?? '7',
    symbols[Math.floor(Math.random() * symbols.length)] ?? '!',
  ];

  while (chars.length < length) {
    chars.push(all[Math.floor(Math.random() * all.length)] ?? 'x');
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = chars[i];
    const swapped = chars[j];
    if (current !== undefined && swapped !== undefined) {
      chars[i] = swapped;
      chars[j] = current;
    }
  }

  return chars.join('');
}
