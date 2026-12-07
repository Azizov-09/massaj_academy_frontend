import type {
  LearningLessonItem,
  LearningLessonProgress,
} from '@/features/learning-progress/api/learning-api';
import { httpClient } from '@/shared/api/http-client';

export interface LessonPlayerDetailResponse {
  lesson: LearningLessonItem;
  category: {
    id: string;
    title: string;
  };
  siblings: LearningLessonItem[];
  progress: LearningLessonProgress | null;
}

export interface PlaybackSession {
  sessionId: string;
  streamUrl: string;
  streamType: 'mp4' | 'hls';
  expiresAt: string;
  refreshBeforeSeconds: number;
}

export async function getLessonForPlayerApi(
  lessonId: string,
  signal?: AbortSignal,
): Promise<LessonPlayerDetailResponse> {
  return httpClient.get<LessonPlayerDetailResponse>(`/learning/lessons/${lessonId}`, { signal });
}

export async function createPlaybackSessionApi(
  lessonId: string,
  signal?: AbortSignal,
): Promise<PlaybackSession> {
  return httpClient.post<PlaybackSession>(
    `/learning/lessons/${lessonId}/playback-session`,
    undefined,
    { signal },
  );
}

export async function refreshPlaybackSessionApi(
  lessonId: string,
  sessionId: string,
  signal?: AbortSignal,
): Promise<PlaybackSession> {
  return httpClient.post<PlaybackSession>(
    `/learning/lessons/${lessonId}/playback-session/refresh`,
    { sessionId },
    { signal },
  );
}

export async function saveLessonProgressApi(
  lessonId: string,
  payload: {
    positionSeconds: number;
    durationSeconds: number;
    completed: boolean;
  },
): Promise<{ progress: LearningLessonProgress }> {
  return httpClient.put<{ progress: LearningLessonProgress }>(
    `/learning/lessons/${lessonId}/progress`,
    payload,
  );
}
