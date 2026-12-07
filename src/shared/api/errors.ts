export interface BackendApiErrorInner {
  code?: string;
  message?: string | string[];
  requestId?: string;
}

export interface ApiErrorPayload {
  error?: BackendApiErrorInner;
  code?: string;
  message?: string | string[];
  fieldErrors?: Record<string, string>;
  [key: string]: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly fieldErrors?: Record<string, string>;
  readonly payload?: ApiErrorPayload | null;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    fieldErrors?: Record<string, string>,
    payload?: ApiErrorPayload | null,
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.payload = payload;
    this.requestId = requestId;
  }
}

const DEFAULT_STATUS_MESSAGES: Record<number, string> = {
  400: 'So‘rov ma’lumotlari noto‘g‘ri kiritildi.',
  401: 'Tizimga kirish ma’lumotlari noto‘g‘ri yoki sessiya tugagan.',
  403: 'Ushbu amalni bajarish uchun sizda ruxsat yo‘q.',
  404: 'So‘ralgan ma’lumot topilmadi.',
  409: 'Ma’lumotlar bilan ziddiyat yuzaga keldi.',
  413: 'Yuklanayotgan fayl hajmi ruxsat etilgan chegaradan katta.',
  422: 'Kiritilgan maydonlarni tekshirib qayta urinib ko‘ring.',
  429: 'Juda ko‘p so‘rov yuborildi. Biroz kutib qayta urinib ko‘ring.',
  500: 'Serverda kutilmagan xatolik yuz berdi.',
  502: 'Server bilan bog‘lanishda xatolik yuz berdi.',
  503: 'Xizmat vaqtincha mavjud emas.',
};

const CODE_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: 'Tizimga qayta kirish talab etiladi.',
  ACCESS_DENIED: 'Ushbu amalni bajarish uchun sizda ruxsat yo‘q.',
  RATE_LIMITED: 'Juda ko‘p urinish. Birozdan so‘ng qayta urinib ko‘ring.',
  UNAVAILABLE: 'Xizmat vaqtincha mavjud emas.',
};

function formatMessage(raw?: string | string[]): string | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const joined = raw.filter(Boolean).join('. ').trim();
    return joined.length > 0 ? joined : null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeApiError(status: number, payload?: ApiErrorPayload | null): ApiError {
  const inner = payload?.error;
  const code = inner?.code ?? payload?.code ?? `HTTP_${status}`;
  const requestId = inner?.requestId;

  const rawMessage = formatMessage(inner?.message ?? payload?.message);
  const mappedCodeMessage = CODE_MESSAGES[code];
  const fallbackMessage =
    DEFAULT_STATUS_MESSAGES[status] ?? 'Ma’lumotlarni yuklashda xatolik yuz berdi.';

  const message =
    status === 401 && (!rawMessage || rawMessage === 'Invalid credentials')
      ? 'Telefon raqami yoki parol noto‘g‘ri.'
      : status === 409 && rawMessage?.toLowerCase().includes('phone')
        ? 'Bu telefon raqami allaqachon ro‘yxatdan o‘tgan.'
        : inner
          ? (mappedCodeMessage ?? fallbackMessage)
          : (rawMessage ?? mappedCodeMessage ?? fallbackMessage);

  return new ApiError(status, message, code, payload?.fieldErrors, payload, requestId);
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'So‘rov bekor qilindi yoki vaqti tugadi.';
  }
  if (error instanceof Error && error.message) {
    return 'Tarmoq xatoligi yuz berdi. Server bilan aloqani tekshiring.';
  }
  return 'Kutilmagan xatolik yuz berdi.';
}
