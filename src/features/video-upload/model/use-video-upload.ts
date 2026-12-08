import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminLesson } from '@/entities/lesson/model/types';
import { useAuth } from '@/features/authentication/model/use-auth';
import {
  createLessonApi,
  updateLessonApi,
  getAdminLessonApi,
} from '@/features/lesson-management/api/lesson-api';
import type { InitiateMediaUploadResponse } from '@/shared/api/media-upload';
import { getErrorMessage } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/query-keys';
import {
  cancelMediaUploadApi,
  completeMediaUploadApi,
  getMediaStatusApi,
  getSignedUploadPartApi,
  initiateMediaUploadApi,
  retryMediaProcessingApi,
  uploadChunkToSignedUrl,
  type UploadLifecycleStage,
} from '../api/upload-api';
import { resolveVideoMimeType } from '../model/upload-config';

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
  file: File;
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
  const [uploadedLesson, setUploadedLesson] = useState<AdminLesson | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const activeUploadIdRef = useRef<string | null>(null);
  const activeUploadSessionRef = useRef<InitiateMediaUploadResponse | null>(null);
  const activeMediaIdRef = useRef<string | null>(null);
  const activeLessonRef = useRef<AdminLesson | null>(null);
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
        queryClient.invalidateQueries({
          queryKey: ['admin', userId, 'category', categoryId, 'lessons'],
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.categoryDetail(userId, categoryId),
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', userId, 'categories'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard(userId) }),
      ]);
    },
    [queryClient, userId],
  );

  const pollProcessingStatus = useCallback(
    (mediaId: string, categoryId: string, signal: AbortSignal) => {
      const checkStatus = async () => {
        if (signal.aborted) return;
        try {
          const statusRes = await getMediaStatusApi(mediaId, signal);
          if (signal.aborted) return;

          setProcessingPercent(statusRes.processingProgress);

          if (statusRes.processingStatus === 'READY') {
            const savedLesson = activeLessonRef.current
              ? await getAdminLessonApi(activeLessonRef.current.id, signal)
              : null;
            if (signal.aborted) return;
            setProcessingPercent(100);
            setStage('READY');
            setUploadedLesson(savedLesson);
            await invalidateCategoryData(categoryId);
            return;
          }

          if (statusRes.processingStatus === 'FAILED') {
            setStage('FAILED');
            setErrorMessage(
              statusRes.processingError ?? 'Videoni qayta ishlashda xatolik yuz berdi.',
            );
            if (activeLessonRef.current) {
              setUploadedLesson(await getAdminLessonApi(activeLessonRef.current.id, signal));
            }
            await invalidateCategoryData(categoryId);
            return;
          }

          pollingTimerRef.current = setTimeout(() => {
            void checkStatus();
          }, 500);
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
    async (params: StartUploadParams, resume = false): Promise<AdminLesson | null> => {
      clearPolling();
      abortControllerRef.current?.abort();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      lastParamsRef.current = params;
      if (!resume) {
        activeUploadIdRef.current = null;
        activeUploadSessionRef.current = null;
      }
      activeMediaIdRef.current = null;
      activeLessonRef.current = null;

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
      const mimeType = resolveVideoMimeType(params.file);

      try {
        const initRes =
          (resume && activeUploadSessionRef.current) ||
          (await initiateMediaUploadApi(
            {
              fileName: params.file.name,
              mimeType,
              sizeBytes: params.file.size,
              kind: 'VIDEO',
            },
            controller.signal,
          ));

        activeUploadIdRef.current = initRes.id;
        activeUploadSessionRef.current = initRes;
        const confirmedParts = resume
          ? ((await getMediaStatusApi(initRes.id, controller.signal)).parts ?? [])
          : [];

        const partSize = Math.max(1, initRes.partSize);
        let uploadedSoFar = 0;

        for (let partNumber = 1; partNumber <= initRes.partCount; partNumber += 1) {
          const confirmed = confirmedParts.find((part) => part.partNumber === partNumber);
          if (confirmed) {
            uploadedSoFar += confirmed.size;
            continue;
          }
          if (controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }

          const start = (partNumber - 1) * partSize;
          const end = Math.min(params.file.size, start + partSize);
          const slice = params.file.slice(start, end);

          const signedPart = await getSignedUploadPartApi(
            initRes.id,
            partNumber,
            controller.signal,
          );

          const bytesBeforePart = uploadedSoFar;
          await uploadChunkToSignedUrl({
            url: signedPart.url,
            chunk: slice,
            contentType: mimeType,
            signal: controller.signal,
            onProgress: (loadedInPart) => {
              const totalLoaded = Math.min(params.file.size, bytesBeforePart + loadedInPart);
              const elapsedSeconds = Math.max(0.1, (Date.now() - startedAt) / 1000);
              const speedBytesPerSec = totalLoaded / elapsedSeconds;
              const remainingBytes = Math.max(0, params.file.size - totalLoaded);
              const etaSeconds =
                speedBytesPerSec > 0 ? Math.ceil(remainingBytes / speedBytesPerSec) : null;

              setMetrics({
                uploadedBytes: totalLoaded,
                totalBytes: params.file.size,
                percent: Math.min(100, Math.round((totalLoaded / params.file.size) * 100)),
                speedBytesPerSec,
                etaSeconds,
              });
            },
          });

          uploadedSoFar = Math.min(params.file.size, bytesBeforePart + slice.size);
        }

        setStage('UPLOADED');
        const completed = await completeMediaUploadApi(initRes.id, controller.signal);
        activeUploadIdRef.current = null;
        activeMediaIdRef.current = completed.id;

        const lesson = params.replaceLessonId
          ? await updateLessonApi(params.replaceLessonId, { mediaAssetId: completed.id })
          : await createLessonApi(params.categoryId, {
              title: params.title,
              description: params.description,
              mediaAssetId: completed.id,
              status: 'DRAFT',
              sortOrder: params.sortOrder,
            });

        activeLessonRef.current = lesson;
        setUploadedLesson(lesson);
        await invalidateCategoryData(params.categoryId);

        if (completed.processingStatus === 'READY') {
          setProcessingPercent(100);
          setStage('READY');
          return lesson;
        }

        setStage('PROCESSING');
        pollProcessingStatus(completed.id, params.categoryId, controller.signal);
        return lesson;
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
    abortControllerRef.current?.abort();

    const uploadId = activeUploadIdRef.current;
    activeUploadIdRef.current = null;

    if (uploadId) {
      try {
        await cancelMediaUploadApi(uploadId);
      } catch (error) {
        activeUploadIdRef.current = uploadId;
        setStage('FAILED');
        setErrorMessage(getErrorMessage(error));
        return;
      }
    }

    setStage('CANCELLED');
    setErrorMessage('Yuklash bekor qilindi.');
  }, [clearPolling]);

  const retry = useCallback(async () => {
    const existingMediaId = activeMediaIdRef.current;
    const existingLesson = activeLessonRef.current;

    if (existingMediaId && existingLesson) {
      clearPolling();
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setStage('PROCESSING');
      setErrorMessage(null);
      setProcessingPercent(0);

      try {
        await retryMediaProcessingApi(existingMediaId);
        pollProcessingStatus(existingMediaId, existingLesson.categoryId, controller.signal);
      } catch (err) {
        setStage('FAILED');
        setErrorMessage(getErrorMessage(err));
      }
      return;
    }

    if (lastParamsRef.current) {
      await startUpload(lastParamsRef.current, Boolean(activeUploadIdRef.current));
    }
  }, [clearPolling, pollProcessingStatus, startUpload]);

  const resetController = useCallback(() => {
    clearPolling();
    abortControllerRef.current?.abort();
    activeUploadIdRef.current = null;
    activeMediaIdRef.current = null;
    activeLessonRef.current = null;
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
