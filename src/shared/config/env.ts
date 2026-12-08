export const APP_CONFIG = {
  appName: import.meta.env.VITE_APP_NAME || 'MASSAJ ACADEMY',
  apiBaseUrl:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV ? 'http://localhost:3000/api/v1' : '/api/v1'),
} as const;

export function getApiOrigin(): string {
  const base = APP_CONFIG.apiBaseUrl;
  if (base.startsWith('http://') || base.startsWith('https://')) {
    return new URL(base).origin;
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}
