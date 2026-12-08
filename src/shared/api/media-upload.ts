import type { MediaAsset } from '@/entities/lesson/model/types';
import { ApiError } from './errors';
import { httpClient } from './http-client';

export type MediaUploadKind = 'VIDEO' | 'COVER';

export type SupportedMediaMimeType =
  | 'video/mp4'
  | 'video/quicktime'
  | 'video/webm'
  | 'video/x-matroska'
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp';

export interface InitiateMediaUploadRequest {
  fileName: string;
  mimeType: SupportedMediaMimeType;
  sizeBytes: number;
  kind: MediaUploadKind;
}

export interface InitiateMediaUploadResponse {
  id: string;
  partSize: number;
  partCount: number;
  expiresAt: string;
}

export interface SignedUploadPartResponse {
  partNumber: number;
  sizeBytes: number;
  url: string;
  expiresIn: number;
}

export interface CompleteMediaUploadResponse {
  id: string;
  processingStatus: MediaAsset['processingStatus'];
}

export interface MediaUploadPartInfo {
  partNumber: number;
  etag: string;
  size: number;
}

export interface MediaAssetStatusResponse extends MediaAsset {
  uploadExpiresAt?: string | null;
  parts?: MediaUploadPartInfo[];
  uploadedBytes?: number;
  partSize?: number;
}

export async function initiateMediaUploadApi(
  payload: InitiateMediaUploadRequest,
  signal?: AbortSignal,
): Promise<InitiateMediaUploadResponse> {
  return httpClient.post<InitiateMediaUploadResponse>('/admin/media/uploads', payload, { signal });
}

export async function getSignedUploadPartApi(
  uploadId: string,
  partNumber: number,
  signal?: AbortSignal,
): Promise<SignedUploadPartResponse> {
  return httpClient.post<SignedUploadPartResponse>(
    `/admin/media/uploads/${uploadId}/parts`,
    { partNumber },
    { signal },
  );
}

export async function completeMediaUploadApi(
  uploadId: string,
  signal?: AbortSignal,
): Promise<CompleteMediaUploadResponse> {
  return httpClient.post<CompleteMediaUploadResponse>(
    `/admin/media/uploads/${uploadId}/complete`,
    undefined,
    { signal },
  );
}

export async function cancelMediaUploadApi(uploadId: string): Promise<{ cancelled: boolean }> {
  return httpClient.delete<{ cancelled: boolean }>(`/admin/media/uploads/${uploadId}`);
}

export async function getMediaStatusApi(
  mediaId: string,
  signal?: AbortSignal,
): Promise<MediaAssetStatusResponse> {
  return httpClient.get<MediaAssetStatusResponse>(`/admin/media/${mediaId}/status`, { signal });
}

export async function retryMediaProcessingApi(
  mediaId: string,
): Promise<{ id: string; processingStatus: MediaAsset['processingStatus'] }> {
  return httpClient.post<{ id: string; processingStatus: MediaAsset['processingStatus'] }>(
    `/admin/media/${mediaId}/retry`,
  );
}

export function uploadChunkToSignedUrl({
  url,
  chunk,
  contentType,
  onProgress,
  signal,
  timeoutMs = 120_000,
}: {
  url: string;
  chunk: Blob;
  contentType?: string;
  onProgress?: (loadedBytes: number) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Yuklash bekor qilindi', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url, true);
    xhr.withCredentials = false;
    xhr.timeout = timeoutMs;
    if (contentType) {
      xhr.setRequestHeader('Content-Type', contentType);
    }

    let settled = false;
    const cleanup = () => {
      signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      xhr.abort();
      cleanup();
      reject(new DOMException('Yuklash bekor qilindi', 'AbortError'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(Math.min(event.loaded, chunk.size));
        }
      };
    }

    xhr.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(chunk.size);
        resolve();
        return;
      }
      reject(
        new ApiError(
          xhr.status || 500,
          `Fayl qismini yuklashda xatolik (${xhr.status})`,
          'UPLOAD_FAILED',
        ),
      );
    };

    xhr.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new ApiError(0, 'Fayl saqlash serveriga ulanib bo‘lmadi.', 'NETWORK_ERROR'));
    };

    xhr.ontimeout = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new ApiError(408, 'Fayl qismini yuklash vaqti tugadi.', 'TIMEOUT'));
    };

    xhr.send(chunk);
  });
}

export async function waitForMediaReady(id: string, signal?: AbortSignal): Promise<void> {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    const status = await getMediaStatusApi(id, signal);
    if (status.processingStatus === 'READY') return;
    if (status.processingStatus === 'FAILED')
      throw new ApiError(
        422,
        status.processingError || 'Faylni qayta ishlashda xatolik.',
        'PROCESSING_FAILED',
      );
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, 500);
      if (signal?.aborted) onAbort();
      else signal?.addEventListener('abort', onAbort, { once: true });
    });
  }
  throw new ApiError(408, 'Faylni qayta ishlash vaqti tugadi.', 'PROCESSING_TIMEOUT');
}

export async function uploadMultipartMediaFile({
  file,
  kind,
  mimeType,
  onProgress,
  onUploadCreated,
  signal,
}: {
  file: File;
  kind: MediaUploadKind;
  mimeType: SupportedMediaMimeType;
  onProgress?: (uploadedBytes: number, totalBytes: number) => void;
  onUploadCreated?: (uploadId: string) => void;
  signal?: AbortSignal;
}): Promise<{ id: string; processingStatus: MediaAsset['processingStatus'] }> {
  const initiated = await initiateMediaUploadApi(
    {
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
      kind,
    },
    signal,
  );

  onUploadCreated?.(initiated.id);

  let completedBytes = 0;

  for (let partNumber = 1; partNumber <= initiated.partCount; partNumber += 1) {
    if (signal?.aborted) {
      throw new DOMException('Yuklash bekor qilindi', 'AbortError');
    }

    const start = (partNumber - 1) * initiated.partSize;
    const end = Math.min(start + initiated.partSize, file.size);
    const chunk = file.slice(start, end);

    const signedPart = await getSignedUploadPartApi(initiated.id, partNumber, signal);

    const bytesBeforePart = completedBytes;
    await uploadChunkToSignedUrl({
      url: signedPart.url,
      chunk,
      contentType: mimeType,
      signal,
      onProgress: (loaded) => {
        onProgress?.(Math.min(bytesBeforePart + loaded, file.size), file.size);
      },
    });

    completedBytes = Math.min(bytesBeforePart + chunk.size, file.size);
    onProgress?.(completedBytes, file.size);
  }

  return completeMediaUploadApi(initiated.id, signal);
}
