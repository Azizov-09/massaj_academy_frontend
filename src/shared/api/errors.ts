export interface ApiErrorPayload {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  [key: string]: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;
  readonly payload?: ApiErrorPayload | null;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    fieldErrors?: Record<string, string>,
    payload?: ApiErrorPayload | null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.payload = payload;
  }
}

const DEFAULT_STATUS_MESSAGES: Record<number, string> = {
  400: 'So‘rov ma’lumotlari noto‘g‘ri kiritildi.',
  401: 'Tizimga qayta kirish talab etiladi.',
  403: 'Ushbu amalni bajarish uchun sizda ruxsat yo‘q.',
  404: 'So‘ralgan ma’lumot topilmadi.',
  409: 'Ma’lumotlar o‘zgarishi bo‘yicha ziddiyat yuzaga keldi.',
  422: 'Kiritilgan maydonlarni tekshirib qayta urinib ko‘ring.',
  429: 'Juda ko‘p so‘rov yuborildi. Biroz kutib qayta urinib ko‘ring.',
  500: 'Serverda kutilmagan xatolik yuz berdi.',
  502: 'Server bilan bog‘lanishda xatolik yuz berdi.',
  503: 'Xizmat vaqtincha mavjud emas.',
};

export function normalizeApiError(status: number, payload?: ApiErrorPayload | null): ApiError {
  const fallbackMessage =
    DEFAULT_STATUS_MESSAGES[status] ?? 'Ma’lumotlarni yuklashda xatolik yuz berdi.';
  const message =
    payload?.message && payload.message.trim().length > 0 ? payload.message : fallbackMessage;
  const code = payload?.code ?? `HTTP_${status}`;
  return new ApiError(status, message, code, payload?.fieldErrors, payload);
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'So‘rov bekor qilindi yoki vaqti tugadi.';
  }
  if (error instanceof Error && error.message) {
    return 'Tarmoq xatoligi yuz berdi. Internet aloqasini tekshiring.';
  }
  return 'Kutilmagan xatolik yuz berdi.';
}
