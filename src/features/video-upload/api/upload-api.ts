import type { Lesson, VideoProcessingStatus } from '@/entities/lesson/model/types';
import { httpClient } from '@/shared/api/http-client';

export type UploadLifecycleStage =
  | 'IDLE'
  | 'UPLOADING'
  | 'UPLOADED'
  | 'PROCESSING'
  | 'READY'
  | 'FAILED'
  | 'CANCELLED';

export interface InitiateUploadRequest {
  categoryId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  isPublished: boolean;
  fileName: string;
  fileSize: number;
  mimeType: string;
  durationSeconds: number;
}

export interface InitiateUploadResponse {
  uploadId: string;
  lessonId: string;
  chunkSizeBytes: number;
  totalParts: number;
}

export interface UploadPartResponse {
  partNumber: number;
  etag: string;
}

export interface CompleteUploadResponse {
  lesson: Lesson;
}

export interface MediaProcessingStatusResponse {
  lessonId: string;
  processingStatus: VideoProcessingStatus;
  progressPercent: number;
  errorMessage?: string;
}

export async function initiateVideoUploadApi(
  payload: InitiateUploadRequest,
  signal?: AbortSignal,
): Promise<InitiateUploadResponse> {
  return httpClient.post<InitiateUploadResponse>('/admin/uploads/initiate', payload, { signal });
}

export async function initiateVideoReplacementApi(
  lessonId: string,
  payload: {
    fileName: string;
    fileSize: number;
    mimeType: string;
    durationSeconds: number;
  },
  signal?: AbortSignal,
): Promise<InitiateUploadResponse> {
  return httpClient.post<InitiateUploadResponse>(
    `/admin/lessons/${lessonId}/replace-video/initiate`,
    payload,
    { signal },
  );
}

export async function uploadVideoPartApi(
  uploadId: string,
  partNumber: number,
  chunk: Blob,
  signal?: AbortSignal,
): Promise<UploadPartResponse> {
  const formData = new FormData();
  formData.append('partNumber', String(partNumber));
  formData.append('chunk', chunk);

  return httpClient.put<UploadPartResponse>(`/admin/uploads/${uploadId}/parts/${partNumber}`, formData, {
    signal,
    timeoutMs: 60_000,
  });
}

export async function completeVideoUploadApi(
  uploadId: string,
  parts: UploadPartResponse[],
  signal?: AbortSignal,
): Promise<CompleteUploadResponse> {
  return httpClient.post<CompleteUploadResponse>(
    `/admin/uploads/${uploadId}/complete`,
    { parts },
    { signal },
  );
}

export async function cancelVideoUploadApi(uploadId: string): Promise<{ success: boolean }> {
  return httpClient.post<{ success: boolean }>(`/admin/uploads/${uploadId}/cancel`);
}

export async function getMediaProcessingStatusApi(
  lessonId: string,
  signal?: AbortSignal,
): Promise<MediaProcessingStatusResponse> {
  return httpClient.get<MediaProcessingStatusResponse>(`/admin/media/${lessonId}/status`, {
    signal,
  });
}

export async function retryMediaProcessingApi(lessonId: string): Promise<{ lesson: Lesson }> {
  return httpClient.post<{ lesson: Lesson }>(`/admin/media/${lessonId}/retry`);
}
