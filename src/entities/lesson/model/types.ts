export type VideoProcessingStatus = 'READY' | 'PROCESSING' | 'FAILED';

export interface Lesson {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  thumbnailUrl: string | null;
  isPublished: boolean;
  processingStatus: VideoProcessingStatus;
  sortOrder: number;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
}
