import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lesson } from '@/entities/lesson/model/types';
import { useAuth } from '@/features/authentication/model/auth-context';
import { getErrorMessage } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/query-keys';
import {
  cancelVideoUploadApi,
  completeVideoUploadApi,
  getMediaProcessingStatusApi,
  initiateVideoReplacementApi,
  initiateVideoUploadApi,
  retryMediaProcessingApi,
  type UploadLifecycleStage,
  type UploadPartResponse,
  uploadVideoPartApi,
} from '../api/upload-api';

export interface UploadMetrics {
  uploadedBytes: number;
  totalBytes: number;
  percent: number;
  speedBytesPerSec: number;
  etaSeconds: number | null;
}

export interface StartUploadParams {
  categoryId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  isPublished: boolean;
  file: File;
  durationSeconds: number;
  replaceLessonId?: string;
}

const INITIAL_METRICS: UploadMetrics = {
  uploadedBytes: 0,
  totalBytes: 0,
  percent: 0,
  speedBytesPerSec: 0,
  etaSeconds: null,
};

export function useVideoUploadController() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? 'anonymous';

  const [stage, setStage] = useState<UploadLifecycleStage>('IDLE');
  const [metrics, setMetrics] = useState<UploadMetrics>(INITIAL_METRICS);
  const [processingPercent, setProcessingPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadedLesson, setUploadedLesson] = useState<Lesson | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const activeUploadIdRef = useRef<string | null>(null);
  const lastParamsRef = useRef<StartUploadParams | null>(null);
  const pollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPolling = useCallback(() => {
    if (pollingTimerRef.current !== null) {
      clearTimeout(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPolling();
      abortControllerRef.current?.abort();
    };
  }, [clearPolling]);

  const invalidateCategoryData = useCallback(
    async (categoryId: string) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.categoryDetail(userId, categoryId) }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
    [queryClient, userId],
  );

  const pollProcessingStatus = useCallback(
    (lessonId: string, categoryId: string, signal: AbortSignal) => {
      const checkStatus = async () => {
        if (signal.aborted) return;
        try {
          const statusRes = await getMediaProcessingStatusApi(lessonId, signal);
          if (signal.aborted) return;

          setProcessingPercent(statusRes.progressPercent);

          if (statusRes.processingStatus === 'READY') {
            setStage('READY');
            setUploadedLesson((prev) =>
              prev ? { ...prev, processingStatus: 'READY' } : prev,
            );
            await invalidateCategoryData(categoryId);
            return;
          }

          if (statusRes.processingStatus === 'FAILED') {
            setStage('FAILED');
            setErrorMessage(
              statusRes.errorMessage ?? 'Videoni qayta ishlashda xatolik yuz berdi.',
            );
            setUploadedLesson((prev) =>
              prev ? { ...prev, processingStatus: 'FAILED' } : prev,
            );
            await invalidateCategoryData(categoryId);
            return;
          }

          pollingTimerRef.current = setTimeout(() => {
            void checkStatus();
          }, 350);
        } catch (err) {
          if (signal.aborted) return;
          setStage('FAILED');
          setErrorMessage(getErrorMessage(err));
        }
      };

      void checkStatus();
    },
    [invalidateCategoryData],
  );

  const startUpload = useCallback(
    async (params: StartUploadParams): Promise<Lesson | null> => {
      clearPolling();
      abortControllerRef.current?.abort();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      lastParamsRef.current = params;
      activeUploadIdRef.current = null;

      setStage('UPLOADING');
      setErrorMessage(null);
      setProcessingPercent(0);
      setUploadedLesson(null);
      setMetrics({
        uploadedBytes: 0,
        totalBytes: params.file.size,
        percent: 0,
        speedBytesPerSec: 0,
        etaSeconds: null,
      });

      const startedAt = Date.now();

      try {
        const initRes = params.replaceLessonId
          ? await initiateVideoReplacementApi(
              params.replaceLessonId,
              {
                fileName: params.file.name,
                fileSize: params.file.size,
                mimeType: params.file.type || 'video/mp4',
                durationSeconds: params.durationSeconds,
              },
              controller.signal,
            )
          : await initiateVideoUploadApi(
              {
                categoryId: params.categoryId,
                title: params.title,
                description: params.description,
                sortOrder: params.sortOrder,
                isPublished: false,
                fileName: params.file.name,
                fileSize: params.file.size,
                mimeType: params.file.type || 'video/mp4',
                durationSeconds: params.durationSeconds,
              },
              controller.signal,
            );

        activeUploadIdRef.current = initRes.uploadId;

        const completedParts: UploadPartResponse[] = [];
        const chunkSize = Math.max(1, initRes.chunkSizeBytes);

        for (let partNumber = 1; partNumber <= initRes.totalParts; partNumber += 1) {
          if (controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }

          const start = (partNumber - 1) * chunkSize;
          const end = Math.min(params.file.size, start + chunkSize);
          const slice = params.file.slice(start, end);

          const partRes = await uploadVideoPartApi(
            initRes.uploadId,
            partNumber,
            slice,
            controller.signal,
          );
          completedParts.push(partRes);

          const elapsedSeconds = Math.max(0.1, (Date.now() - startedAt) / 1000);
          const speedBytesPerSec = end / elapsedSeconds;
          const remainingBytes = Math.max(0, params.file.size - end);
          const etaSeconds =
            speedBytesPerSec > 0 ? Math.ceil(remainingBytes / speedBytesPerSec) : null;

          setMetrics({
            uploadedBytes: end,
            totalBytes: params.file.size,
            percent: Math.min(100, Math.round((end / params.file.size) * 100)),
            speedBytesPerSec,
            etaSeconds,
          });
        }

        setStage('UPLOADED');
        const completed = await completeVideoUploadApi(
          initRes.uploadId,
          completedParts,
          controller.signal,
        );
        activeUploadIdRef.current = null;
        setUploadedLesson(completed.lesson);
        await invalidateCategoryData(params.categoryId);

        if (completed.lesson.processingStatus === 'READY') {
          setProcessingPercent(100);
          setStage('READY');
          return completed.lesson;
        }

        setStage('PROCESSING');
        pollProcessingStatus(completed.lesson.id, params.categoryId, controller.signal);
        return completed.lesson;
      } catch (err) {
        if (controller.signal.aborted) {
          setStage('CANCELLED');
          setErrorMessage('Yuklash foydalanuvchi tomonidan bekor qilindi.');
          return null;
        }
        setStage('FAILED');
        setErrorMessage(getErrorMessage(err));
        return null;
      }
    },
    [clearPolling, invalidateCategoryData, pollProcessingStatus],
  );

  const cancelUpload = useCallback(async () => {
    clearPolling();
    const uploadId = activeUploadIdRef.current;
    abortControllerRef.current?.abort();
    activeUploadIdRef.current = null;

    if (uploadId) {
      try {
        await cancelVideoUploadApi(uploadId);
      } catch {
        // Ignore cancellation network errors after local abort
      }
    }
    setStage('CANCELLED');
    setErrorMessage('Yuklash bekor qilindi.');
  }, [clearPolling]);

  const retry = useCallback(async () => {
    if (uploadedLesson && uploadedLesson.processingStatus === 'FAILED') {
      clearPolling();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setErrorMessage(null);
      setStage('PROCESSING');
      setProcessingPercent(15);

      try {
        const res = await retryMediaProcessingApi(uploadedLesson.id);
        setUploadedLesson(res.lesson);
        pollProcessingStatus(res.lesson.id, res.lesson.categoryId, controller.signal);
      } catch (err) {
        setStage('FAILED');
        setErrorMessage(getErrorMessage(err));
      }
      return;
    }

    if (lastParamsRef.current) {
      await startUpload(lastParamsRef.current);
    }
  }, [clearPolling, pollProcessingStatus, startUpload, uploadedLesson]);

  const resetController = useCallback(() => {
    clearPolling();
    abortControllerRef.current?.abort();
    activeUploadIdRef.current = null;
    lastParamsRef.current = null;
    setStage('IDLE');
    setMetrics(INITIAL_METRICS);
    setProcessingPercent(0);
    setErrorMessage(null);
    setUploadedLesson(null);
  }, [clearPolling]);

  return {
    stage,
    metrics,
    processingPercent,
    errorMessage,
    uploadedLesson,
    startUpload,
    cancelUpload,
    retry,
    resetController,
  };
}
