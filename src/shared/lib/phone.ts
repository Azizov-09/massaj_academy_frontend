const UZ_COUNTRY_CODE = '998';
const UZ_LOCAL_DIGITS_LENGTH = 9;

/**
 * Extracts raw digits and normalizes common Uzbek phone input formats
 * (+998901234567, 998901234567, 901234567, 8901234567) into up to 9 local digits.
 */
export function extractUzLocalDigits(rawInput: string): string {
  const digits = rawInput.replace(/\D/g, '');
  if (!digits) {
    return '';
  }

  if (digits.startsWith(UZ_COUNTRY_CODE)) {
    return digits.slice(UZ_COUNTRY_CODE.length, UZ_COUNTRY_CODE.length + UZ_LOCAL_DIGITS_LENGTH);
  }

  if (digits.length === 10 && digits.startsWith('8')) {
    return digits.slice(1, 1 + UZ_LOCAL_DIGITS_LENGTH);
  }

  return digits.slice(0, UZ_LOCAL_DIGITS_LENGTH);
}

/**
 * Formats an Uzbek phone input into `+998 XX XXX XX XX` display mask.
 */
export function formatUzPhoneMask(rawInput: string): string {
  const local = extractUzLocalDigits(rawInput);
  if (!local) {
    return '+998 ';
  }

  const parts: string[] = [];
  if (local.length > 0) parts.push(local.slice(0, 2));
  if (local.length > 2) parts.push(local.slice(2, 5));
  if (local.length > 5) parts.push(local.slice(5, 7));
  if (local.length > 7) parts.push(local.slice(7, 9));

  return `+998 ${parts.join(' ')}`;
}

/**
 * Normalizes any valid Uzbek phone number into E.164 format (`+998XXXXXXXXX`).
 * Returns `null` if the input does not contain exactly 9 local digits after country code normalization.
 */
export function normalizeUzPhoneToE164(rawInput: string): string | null {
  const local = extractUzLocalDigits(rawInput);
  if (local.length !== UZ_LOCAL_DIGITS_LENGTH) {
    return null;
  }
  return `+${UZ_COUNTRY_CODE}${local}`;
}

/**
 * Checks whether the provided string represents a complete 9-digit Uzbek mobile/subscriber number.
 */
export function isValidUzPhone(rawInput: string): boolean {
  return normalizeUzPhoneToE164(rawInput) !== null;
}
