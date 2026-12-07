export type SupportedVideoMimeType =
  'video/mp4' | 'video/quicktime' | 'video/webm' | 'video/x-matroska';

export interface VideoUploadConfig {
  acceptedMimeTypes: readonly SupportedVideoMimeType[];
  acceptedExtensions: readonly string[];
  maxFileSizeBytes: number;
}

export const DEFAULT_VIDEO_UPLOAD_CONFIG: VideoUploadConfig = {
  acceptedMimeTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'],
  acceptedExtensions: ['.mp4', '.mov', '.webm', '.mkv'],
  maxFileSizeBytes: 2 * 1024 * 1024 * 1024, // 2 GB
};

const EXTENSION_TO_MIME: Record<string, SupportedVideoMimeType> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
};

export function resolveVideoMimeType(file: File): SupportedVideoMimeType {
  if ((DEFAULT_VIDEO_UPLOAD_CONFIG.acceptedMimeTypes as readonly string[]).includes(file.type)) {
    return file.type as SupportedVideoMimeType;
  }

  const lowerName = file.name.toLowerCase();
  for (const [ext, mime] of Object.entries(EXTENSION_TO_MIME)) {
    if (lowerName.endsWith(ext)) {
      return mime;
    }
  }

  return 'video/mp4';
}

export function validateVideoFile(
  file: File,
  config: VideoUploadConfig = DEFAULT_VIDEO_UPLOAD_CONFIG,
): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = config.acceptedExtensions.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime =
    (config.acceptedMimeTypes as readonly string[]).includes(file.type) ||
    (file.type === '' && hasAllowedExtension);

  if (!hasAllowedMime && !hasAllowedExtension) {
    return `Faqat ${config.acceptedExtensions.join(', ')} formatidagi video fayllar qo‘llab-quvvatlanadi.`;
  }

  if (file.size <= 0) {
    return 'Tanlangan video fayli bo‘sh.';
  }

  if (file.size > config.maxFileSizeBytes) {
    return 'Video fayli ruxsat etilgan maksimal hajmdan oshib ketdi.';
  }

  return null;
}
