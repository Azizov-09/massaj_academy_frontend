const CSRF_STORAGE_KEY = 'ma_csrf_token';

let inMemoryAccessToken: string | null = null;
let inMemoryCsrfToken: string | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string): void {
  inMemoryAccessToken = token;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export function getCsrfToken(): string | null {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(CSRF_STORAGE_KEY);
      if (stored) {
        inMemoryCsrfToken = stored;
        return stored;
      }
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }
  }
  return inMemoryCsrfToken;
}

export function setCsrfToken(token: string): void {
  inMemoryCsrfToken = token;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CSRF_STORAGE_KEY, token);
    } catch {
      // Ignore storage errors
    }
  }
}

export function clearCsrfToken(): void {
  inMemoryCsrfToken = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CSRF_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
