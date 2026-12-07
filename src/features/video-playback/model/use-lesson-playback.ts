import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@/features/authentication/model/use-auth';
import { getLessonForPlayerApi, saveLessonProgressApi } from '../api/playback-api';

const PROGRESS_THROTTLE_MS = 5000;

export function useLessonPlayerQuery(lessonId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: ['learning', userId, 'lesson', lessonId] as const,
    queryFn: ({ signal }) => getLessonForPlayerApi(lessonId, signal),
    enabled: Boolean(user && user.role === 'USER' && lessonId),
    retry: false,
  });
}

export function useThrottledLessonProgress(lessonId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const lastSentAtRef = useRef<number>(0);
  const lastSavedPosRef = useRef<number>(-1);
  const latestStateRef = useRef<{
    positionSeconds: number;
    durationSeconds: number;
    completed: boolean;
  } | null>(null);

  const sendProgress = useCallback(
    async (payload: { positionSeconds: number; durationSeconds: number; completed: boolean }) => {
      try {
        await saveLessonProgressApi(lessonId, payload);
        lastSentAtRef.current = Date.now();
        lastSavedPosRef.current = payload.positionSeconds;
        void queryClient.invalidateQueries({
          queryKey: ['learning', userId, 'categories'],
        });
      } catch {
        // Progress sync failures should not interrupt active video playback
      }
    },
    [lessonId, queryClient, userId],
  );

  const reportProgress = useCallback(
    (positionSeconds: number, durationSeconds: number, force = false) => {
      const safePos = Math.max(0, Math.floor(positionSeconds));
      const safeDur = Math.max(1, Math.floor(durationSeconds));
      const completed = safePos >= Math.max(1, safeDur - 2);

      const payload = {
        positionSeconds: safePos,
        durationSeconds: safeDur,
        completed,
      };
      latestStateRef.current = payload;

      const now = Date.now();
      const elapsed = now - lastSentAtRef.current;

      if (force || completed || elapsed >= PROGRESS_THROTTLE_MS) {
        if (force || safePos !== lastSavedPosRef.current) {
          void sendProgress(payload);
        }
      }
    },
    [sendProgress],
  );

  useEffect(() => {
    return () => {
      if (
        latestStateRef.current &&
        latestStateRef.current.positionSeconds !== lastSavedPosRef.current
      ) {
        void saveLessonProgressApi(lessonId, latestStateRef.current).catch(() => undefined);
      }
    };
  }, [lessonId]);

  return { reportProgress };
}
