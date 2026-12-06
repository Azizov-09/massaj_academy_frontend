export const APP_CONFIG = {
  appName: import.meta.env.VITE_APP_NAME || 'MASSAJ ACADEMY',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
} as const;
