export interface VideoUploadConfig {
  acceptedMimeTypes: readonly string[];
  acceptedExtensions: readonly string[];
  maxFileSizeBytes: number;
  chunkSizeBytes: number;
}

export const DEFAULT_VIDEO_UPLOAD_CONFIG: VideoUploadConfig = {
  acceptedMimeTypes: ['video/mp4', 'video/webm'],
  acceptedExtensions: ['.mp4', '.webm'],
  maxFileSizeBytes: 2 * 1024 * 1024 * 1024, // 2 GB
  chunkSizeBytes: 512 * 1024, // 512 KB chunk slices via Blob.slice
};

export function validateVideoFile(
  file: File,
  config: VideoUploadConfig = DEFAULT_VIDEO_UPLOAD_CONFIG,
): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = config.acceptedExtensions.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime =
    config.acceptedMimeTypes.includes(file.type) || (file.type === '' && hasAllowedExtension);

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
