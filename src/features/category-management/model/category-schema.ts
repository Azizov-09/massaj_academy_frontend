import { z } from 'zod';

export const COVER_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type CoverImageMimeType = (typeof COVER_IMAGE_MIME_TYPES)[number];
export const MAX_COVER_SIZE_BYTES = 10 * 1024 * 1024;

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
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export function isSupportedCoverMimeType(type: string): type is CoverImageMimeType {
  return (COVER_IMAGE_MIME_TYPES as readonly string[]).includes(type);
}
