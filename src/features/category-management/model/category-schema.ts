import { z } from 'zod';

export const categoryFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Bo‘lim nomi kamida 2 ta belgidan iborat bo‘lishi kerak')
    .max(120, 'Bo‘lim nomi 120 ta belgidan oshmasligi kerak'),
  description: z
    .string()
    .trim()
    .max(500, 'Izoh 500 ta belgidan oshmasligi kerak')
    .optional()
    .or(z.literal('')),
  coverImageUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^https?:\/\/.+/.test(value),
      'To‘g‘ri rasm havolasini kiriting (http:// yoki https://)',
    )
    .optional()
    .or(z.literal('')),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
