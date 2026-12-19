import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getErrorMessage } from '@/shared/api/errors';
import { formatDuration } from '@/shared/lib/format';
import { Button } from '@/shared/ui';
import { requestPlaybackSessionApi, type PlaybackSession } from '../api/playback-api';
import {
  attachPlaybackSource,
  type PlaybackAdapterHandle,
  type QualityLevelOption,
} from '../model/playback-adapter';

interface ProtectedVideoPlayerProps {
  lessonId: string;
  mode?: 'learning' | 'admin';
  initialResumeSeconds?: number;
  onProgressUpdate?: (positionSeconds: number, durationSeconds: number, force?: boolean) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

export function ProtectedVideoPlayer({
  lessonId,
  mode = 'learning',
  initialResumeSeconds = 0,
  onProgressUpdate,
}: ProtectedVideoPlayerProps) {
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const adapterRef = useRef<PlaybackAdapterHandle | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingResumeSecondsRef = useRef<number | null>(
    initialResumeSeconds > 0 ? initialResumeSeconds : null,
  );
  const shouldPlayAfterLoadRef = useRef(false);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRevoked, setIsRevoked] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qualityLevels, setQualityLevels] = useState<QualityLevelOption[]>([]);
  const [selectedQuality, setSelectedQuality] = useState<number>(-1);
  const [reloadKey, setReloadKey] = useState(0);

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const stopPlaybackWithError = useCallback(
    (message: string, revoked = false) => {
      clearRefreshTimer();
      adapterRef.current?.cleanup();
      adapterRef.current = null;
      setIsPlaying(false);
      setIsLoading(false);
      setIsRevoked(revoked);
      setErrorMsg(message);
    },
    [clearRefreshTimer],
  );

  useEffect(() => {
    const controller = new AbortController();
    pendingResumeSecondsRef.current = initialResumeSeconds > 0 ? initialResumeSeconds : null;
    shouldPlayAfterLoadRef.current = false;

    const mountSessionSource = (session: PlaybackSession) => {
      const videoEl = videoRef.current;
      if (!videoEl) return;

      adapterRef.current?.cleanup();
      adapterRef.current = attachPlaybackSource(
        videoEl,
        { streamUrl: session.streamUrl, streamType: session.streamType },
        {
          onLevelsLoaded: (levels) => setQualityLevels(levels),
          onFatalError: (msg) => stopPlaybackWithError(msg),
        },
      );
      videoEl.playbackRate = playbackRate;
    };

    const scheduleSessionRenewal = (session: PlaybackSession) => {
      clearRefreshTimer();
      const leadSeconds = Math.min(25, Math.max(5, Math.floor(session.expiresIn * 0.2)));
      const delayMs = Math.max(10_000, (session.expiresIn - leadSeconds) * 1000);

      refreshTimerRef.current = setTimeout(() => {
        void (async () => {
          if (controller.signal.aborted) return;
          try {
            const nextSession = await requestPlaybackSessionApi(lessonId, mode, controller.signal);
            if (controller.signal.aborted) return;

            const videoEl = videoRef.current;
            if (videoEl) {
              pendingResumeSecondsRef.current = videoEl.currentTime;
              shouldPlayAfterLoadRef.current = !videoEl.paused;
            }
            mountSessionSource(nextSession);
            scheduleSessionRenewal(nextSession);
          } catch (err) {
            if (controller.signal.aborted) return;
            const status = err instanceof ApiError ? err.status : 0;
            const revoked = status === 401 || status === 403 || status === 404;
            if (revoked && mode === 'learning') {
              void queryClient.invalidateQueries({ queryKey: ['learning'] });
            }
            stopPlaybackWithError(
              revoked
                ? getErrorMessage(err) || 'Ushbu darslikka kirish ruxsatingiz bekor qilingan.'
                : getErrorMessage(err),
              revoked,
            );
          }
        })();
      }, delayMs);
    };

    async function initSession() {
      setIsLoading(true);
      setErrorMsg(null);
      setIsRevoked(false);
      setCurrentTime(0);
      setDuration(0);
      setQualityLevels([]);
      setSelectedQuality(-1);

      try {
        const session = await requestPlaybackSessionApi(lessonId, mode, controller.signal);
        if (controller.signal.aborted) return;

        mountSessionSource(session);
        scheduleSessionRenewal(session);
        setIsLoading(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err instanceof ApiError ? err.status : 0;
        const revoked = status === 401 || status === 403 || status === 404;
        if (revoked && mode === 'learning') {
          void queryClient.invalidateQueries({ queryKey: ['learning'] });
        }
        stopPlaybackWithError(getErrorMessage(err), revoked);
      }
    }

    void initSession();

    return () => {
      controller.abort();
      clearRefreshTimer();
      adapterRef.current?.cleanup();
      adapterRef.current = null;
    };
    // playbackRate intentionally excluded so speed changes do not recreate playback session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    lessonId,
    mode,
    reloadKey,
    initialResumeSeconds,
    clearRefreshTimer,
    queryClient,
    stopPlaybackWithError,
  ]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || errorMsg) return;
    if (video.paused) {
      void video.play().catch(() => {
        setErrorMsg('Videoni ijro etishda xatolik yuz berdi.');
      });
    } else {
      video.pause();
    }
  }, [errorMsg]);

  const seekTo = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(video.duration || seconds, seconds));
    video.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(1, nextVolume));
    video.volume = clamped;
    video.muted = clamped === 0;
    setVolume(clamped);
    setIsMuted(clamped === 0);
  }, []);

  const handleSpeedChange = useCallback((nextRate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = nextRate;
    setPlaybackRate(nextRate);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in headless/restricted environments
    }
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) {
      return;
    }

    if (event.key === ' ' || event.key.toLowerCase() === 'k') {
      event.preventDefault();
      togglePlay();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      seekTo(currentTime - 5);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      seekTo(currentTime + 5);
    } else if (event.key.toLowerCase() === 'm') {
      event.preventDefault();
      toggleMute();
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      void toggleFullscreen();
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Videodars pleeri"
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      className="group relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-black shadow-[var(--shadow-card)] focus-visible:outline-2 focus-visible:outline-primary-text"
    >
      <div className="relative aspect-video w-full bg-black">
        <video
          ref={videoRef}
          crossOrigin="anonymous"
          playsInline
          preload="metadata"
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          onClick={togglePlay}
          onPlay={() => setIsPlaying(true)}
          onPause={() => {
            setIsPlaying(false);
            if (videoRef.current) {
              onProgressUpdate?.(
                videoRef.current.currentTime,
                videoRef.current.duration || duration,
                true,
              );
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            if (videoRef.current) {
              const dur = videoRef.current.duration || duration;
              onProgressUpdate?.(dur, dur, true);
            }
          }}
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            if (Number.isFinite(el.duration) && el.duration > 0) {
              setDuration(el.duration);
              const resumeAt = pendingResumeSecondsRef.current;
              if (resumeAt !== null && resumeAt > 0 && resumeAt < el.duration - 2) {
                el.currentTime = resumeAt;
                setCurrentTime(resumeAt);
              }
              pendingResumeSecondsRef.current = null;
            }
            if (shouldPlayAfterLoadRef.current) {
              shouldPlayAfterLoadRef.current = false;
              void el.play().catch(() => undefined);
            }
            setIsLoading(false);
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentTime(el.currentTime);
            const dur = el.duration || duration;
            if (dur > 0) {
              onProgressUpdate?.(el.currentTime, dur, false);
            }
          }}
          onWaiting={() => setIsLoading(true)}
          onCanPlay={() => setIsLoading(false)}
          onError={() => {
            if (!errorMsg) {
              stopPlaybackWithError('Video faylini yuklashda xatolik yuz berdi.');
            }
          }}
          className="h-full w-full object-contain"
        />

        {isLoading && !errorMsg ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 text-white">
            <Loader2 className="h-9 w-9 animate-spin text-primary" aria-hidden="true" />
            <span className="text-xs font-medium">Video yuklanmoqda...</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center text-white"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/20 text-danger">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="max-w-md text-sm font-medium">{errorMsg}</p>
            {!isRevoked ? (
              <Button type="button" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Qayta urinish
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="space-y-2 border-t border-white/10 bg-[#1B1917] px-3 py-2.5 text-white sm:px-4">
        <div className="flex items-center gap-2.5">
          <span className="w-11 shrink-0 font-mono text-[11px] text-white/80">
            {formatDuration(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Video vaqtini surish"
            min={0}
            max={Math.max(1, duration)}
            step={1}
            value={Math.min(currentTime, Math.max(1, duration))}
            disabled={Boolean(errorMsg)}
            onChange={(e) => seekTo(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-primary"
          />
          <span className="w-11 shrink-0 text-right font-mono text-[11px] text-white/80">
            {formatDuration(duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={Boolean(errorMsg)}
              aria-label={isPlaying ? 'Pauza' : 'Ijro etish'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-white/85 hover:bg-white/10"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <input
              type="range"
              aria-label="Ovoz balandligi"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="hidden h-1 w-20 cursor-pointer accent-primary sm:block"
            />
          </div>

          <div className="flex items-center gap-2">
            {qualityLevels.length > 0 ? (
              <select
                aria-label="Video sifati"
                value={selectedQuality}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setSelectedQuality(idx);
                  adapterRef.current?.setQualityLevel(idx);
                }}
                className="h-8 rounded-md border border-white/20 bg-white/10 px-2 text-xs text-white focus:outline-none"
              >
                <option value={-1} className="text-black">
                  Avto
                </option>
                {qualityLevels.map((q) => (
                  <option key={q.index} value={q.index} className="text-black">
                    {q.label}
                  </option>
                ))}
              </select>
            ) : null}

            <select
              aria-label="Ijro tezligi"
              value={playbackRate}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              className="h-8 rounded-md border border-white/20 bg-white/10 px-2 text-xs text-white focus:outline-none"
            >
              {SPEED_OPTIONS.map((rate) => (
                <option key={rate} value={rate} className="text-black">
                  {rate}x
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-white/85 hover:bg-white/10"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
