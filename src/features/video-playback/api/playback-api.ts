import type { LearningLessonDetail } from '@/features/learning-progress/api/learning-api';
import { httpClient } from '@/shared/api/http-client';
import { getApiOrigin } from '@/shared/config/env';

export interface PlaybackSession {
  streamUrl: string;
  streamType: 'mp4' | 'hls';
  expiresIn: number;
}

export interface WatchProgressResponse {
  lessonId: string;
  watchedSeconds: number;
  completedAt: string | null;
  updatedAt: string;
}

export function resolvePlaybackUrl(rawUrl: string): string {
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('blob:')) {
    return rawUrl;
  }

  const origin = getApiOrigin();
  if (!origin) {
    return rawUrl;
  }

  const normalizedPath = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
  return `${origin}${normalizedPath}`;
}

export async function getLessonForPlayerApi(
  lessonId: string,
  signal?: AbortSignal,
): Promise<LearningLessonDetail> {
  return httpClient.get<LearningLessonDetail>(`/learning/lessons/${lessonId}`, { signal });
}

export async function requestPlaybackSessionApi(
  lessonId: string,
  mode: 'learning' | 'admin' = 'learning',
  signal?: AbortSignal,
): Promise<PlaybackSession> {
  const endpoint =
    mode === 'admin'
      ? `/admin/lessons/${lessonId}/playback`
      : `/learning/lessons/${lessonId}/playback`;

  const response = await httpClient.post<{ url: string; expiresIn: number }>(endpoint, undefined, {
    signal,
  });

  const streamUrl = resolvePlaybackUrl(response.url);
  const streamType: 'mp4' | 'hls' = streamUrl.includes('.m3u8') ? 'hls' : 'mp4';

  return {
    streamUrl,
    streamType,
    expiresIn: response.expiresIn,
  };
}

export async function saveLessonProgressApi(
  lessonId: string,
  watchedSeconds: number,
): Promise<WatchProgressResponse> {
  return httpClient.put<WatchProgressResponse>(`/learning/lessons/${lessonId}/progress`, {
    watchedSeconds: Math.max(0, Math.floor(watchedSeconds)),
  });
}
