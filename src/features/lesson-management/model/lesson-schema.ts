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
  isPublished: z.boolean(),
  categoryId: z.string().optional(),
});

export type LessonFormValues = z.infer<typeof lessonFormSchema>;
