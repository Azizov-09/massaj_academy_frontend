import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@/features/authentication/model/use-auth';
import { queryKeys } from '@/shared/api/query-keys';
import { getLessonForPlayerApi, saveLessonProgressApi } from '../api/playback-api';

const PROGRESS_THROTTLE_MS = 5000;

export function useLessonPlayerQuery(lessonId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  return useQuery({
    queryKey: queryKeys.learning.lesson(userId, lessonId),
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
  const latestPosRef = useRef<number>(0);

  const sendProgress = useCallback(
    async (watchedSeconds: number, invalidateLesson = false) => {
      try {
        await saveLessonProgressApi(lessonId, watchedSeconds);
        lastSentAtRef.current = Date.now();
        lastSavedPosRef.current = watchedSeconds;
        if (invalidateLesson) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.learning.lesson(userId, lessonId),
          });
        }
      } catch {
        // Progress sync failures should not interrupt active video playback
      }
    },
    [lessonId, queryClient, userId],
  );

  const reportProgress = useCallback(
    (positionSeconds: number, durationSeconds: number, force = false) => {
      const safePos = Math.max(0, Math.floor(positionSeconds));
      const safeDur = Math.max(0, Math.floor(durationSeconds));
      const reachedEnd = safeDur > 0 && safePos >= Math.max(1, safeDur - 2);
      latestPosRef.current = safePos;

      const now = Date.now();
      const elapsed = now - lastSentAtRef.current;

      if (force || reachedEnd || elapsed >= PROGRESS_THROTTLE_MS) {
        if (force || safePos !== lastSavedPosRef.current) {
          void sendProgress(safePos, force || reachedEnd);
        }
      }
    },
    [sendProgress],
  );

  useEffect(() => {
    return () => {
      if (latestPosRef.current > 0 && latestPosRef.current !== lastSavedPosRef.current) {
        void saveLessonProgressApi(lessonId, latestPosRef.current).catch(() => undefined);
      }
    };
  }, [lessonId]);

  return { reportProgress };
}
