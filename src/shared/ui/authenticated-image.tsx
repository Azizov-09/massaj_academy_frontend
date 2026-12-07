import { useEffect, useState, type ReactNode } from 'react';
import { httpClient } from '@/shared/api/http-client';

interface AuthenticatedImageProps {
  apiPath: string | null;
  alt: string;
  className?: string;
  fallback: ReactNode;
}

export function AuthenticatedImage({ apiPath, alt, className, fallback }: AuthenticatedImageProps) {
  const [loadedAsset, setLoadedAsset] = useState<{ path: string; url: string } | null>(null);

  useEffect(() => {
    if (!apiPath) {
      return;
    }

    const controller = new AbortController();
    let createdUrl: string | null = null;

    void httpClient
      .fetchBlob(apiPath, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        createdUrl = URL.createObjectURL(blob);
        setLoadedAsset({ path: apiPath, url: createdUrl });
      })
      .catch(() => {
        // Fallback will stay rendered
      });

    return () => {
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [apiPath]);

  const activeUrl = apiPath && loadedAsset?.path === apiPath ? loadedAsset.url : null;

  if (!activeUrl) {
    return <>{fallback}</>;
  }

  return <img src={activeUrl} alt={alt} loading="lazy" className={className} />;
}
