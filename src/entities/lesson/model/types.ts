import type { PublicationStatus } from '@/entities/category/model/types';

export type VideoProcessingStatus = 'UPLOADING' | 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED';

export interface MediaAsset {
  id: string;
  kind: 'VIDEO' | 'COVER';
  originalFileName: string;
  mimeType: string;
  sizeBytes: string;
  durationSeconds: number | null;
  processingStatus: VideoProcessingStatus;
  processingProgress: number;
  processingError: string | null;
  createdAt: string;
}

export interface AdminLesson {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
  mediaAsset: MediaAsset;
  pendingMediaAsset: MediaAsset | null;
}

export type Lesson = AdminLesson;
