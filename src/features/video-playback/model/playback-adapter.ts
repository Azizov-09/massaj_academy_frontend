import Hls from 'hls.js';

export interface QualityLevelOption {
  index: number;
  label: string;
}

export interface PlaybackAdapterCallbacks {
  onLevelsLoaded?: (levels: QualityLevelOption[]) => void;
  onFatalError?: (message: string) => void;
}

export interface PlaybackAdapterHandle {
  cleanup: () => void;
  setQualityLevel: (levelIndex: number) => void;
}

export function attachPlaybackSource(
  videoElement: HTMLVideoElement,
  source: { streamUrl: string; streamType: 'mp4' | 'hls' },
  callbacks: PlaybackAdapterCallbacks = {},
): PlaybackAdapterHandle {
  if (source.streamType === 'hls') {
    if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      videoElement.src = source.streamUrl;
      return {
        cleanup: () => {
          videoElement.removeAttribute('src');
          videoElement.load();
        },
        setQualityLevel: () => undefined,
      };
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });

      hls.loadSource(source.streamUrl);
      hls.attachMedia(videoElement);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        const levels: QualityLevelOption[] = hls.levels.map((level, index) => ({
          index,
          label: level.height ? `${level.height}p` : `Sifat ${index + 1}`,
        }));
        callbacks.onLevelsLoaded?.(levels);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          callbacks.onFatalError?.('HLS video oqimini yuklashda xatolik yuz berdi.');
        }
      });

      return {
        cleanup: () => {
          hls.destroy();
        },
        setQualityLevel: (levelIndex: number) => {
          hls.currentLevel = levelIndex;
        },
      };
    }

    callbacks.onFatalError?.('Brauzeringiz HLS video formatini qo‘llab-quvvatlamaydi.');
    return {
      cleanup: () => undefined,
      setQualityLevel: () => undefined,
    };
  }

  // MP4 / WebM progressive playback adapter
  callbacks.onLevelsLoaded?.([]);
  videoElement.src = source.streamUrl;

  return {
    cleanup: () => {
      videoElement.pause();
      videoElement.removeAttribute('src');
      videoElement.load();
    },
    setQualityLevel: () => undefined,
  };
}
