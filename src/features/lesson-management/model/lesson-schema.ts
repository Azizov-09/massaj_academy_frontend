import { z } from 'zod';

export const lessonFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Video nomi kamida 2 ta belgidan iborat bo‘lishi kerak')
    .max(150, 'Video nomi 150 ta belgidan oshmasligi kerak'),
  description: z
    .string()
    .trim()
    .max(600, 'Izoh 600 ta belgidan oshmasligi kerak')
    .optional()
    .or(z.literal('')),
  durationMinutes: z.coerce
    .number({ message: 'Davomiylik son ko‘rinishida bo‘lishi kerak' })
    .min(1, 'Davomiylik kamida 1 daqiqa bo‘lishi kerak')
    .max(300, 'Davomiylik 300 daqiqadan oshmasligi kerak'),
  thumbnailUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^https?:\/\/.+/.test(value),
      'To‘g‘ri rasm havolasini kiriting (http:// yoki https://)',
    )
    .optional()
    .or(z.literal('')),
  isPublished: z.boolean(),
});

export type LessonFormValues = z.infer<typeof lessonFormSchema>;
