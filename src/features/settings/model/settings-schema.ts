import { z } from 'zod';

export const adminPasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Joriy parolni kiriting'),
    newPassword: z
      .string()
      .min(12, 'Yangi parol kamida 12 ta belgidan iborat bo‘lishi kerak')
      .max(128, 'Parol 128 ta belgidan oshmasligi kerak')
      .regex(/[A-Z]/, 'Parolda kamida bitta katta harf bo‘lishi kerak')
      .regex(/[a-z]/, 'Parolda kamida bitta kichik harf bo‘lishi kerak')
      .regex(/[0-9]/, 'Parolda kamida bitta raqam bo‘lishi kerak'),
    confirmPassword: z.string().min(1, 'Yangi parolni tasdiqlang'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Parollar bir-biriga mos kelmadi',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Yangi parol joriy paroldan farq qilishi kerak',
    path: ['newPassword'],
  });

export type AdminPasswordChangeValues = z.infer<typeof adminPasswordChangeSchema>;

export const platformSettingsSchema = z.object({
  platformName: z
    .string()
    .trim()
    .min(2, 'Platforma nomi kamida 2 ta belgidan iborat bo‘lishi kerak')
    .max(80, 'Platforma nomi 80 ta belgidan oshmasligi kerak'),
});

export type PlatformSettingsValues = z.infer<typeof platformSettingsSchema>;
