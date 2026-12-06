import { describe, expect, it } from 'vitest';
import {
  extractUzLocalDigits,
  formatUzPhoneMask,
  isValidUzPhone,
  normalizeUzPhoneToE164,
} from '@/shared/lib/phone';

describe('Uzbek phone normalization & masking', () => {
  it('extracts 9 local digits from +998, 998, local, and 8-prefixed inputs', () => {
    expect(extractUzLocalDigits('+998 90 123 45 67')).toBe('901234567');
    expect(extractUzLocalDigits('998901234567')).toBe('901234567');
    expect(extractUzLocalDigits('901234567')).toBe('901234567');
    expect(extractUzLocalDigits('8901234567')).toBe('901234567');
    expect(extractUzLocalDigits('(90) 123-45-67')).toBe('901234567');
  });

  it('formats inputs into +998 XX XXX XX XX mask', () => {
    expect(formatUzPhoneMask('')).toBe('+998 ');
    expect(formatUzPhoneMask('90')).toBe('+998 90');
    expect(formatUzPhoneMask('90123')).toBe('+998 90 123');
    expect(formatUzPhoneMask('+998901234567')).toBe('+998 90 123 45 67');
    expect(formatUzPhoneMask('99890123456789')).toBe('+998 90 123 45 67');
  });

  it('normalizes valid phone numbers to E.164 and rejects incomplete numbers', () => {
    expect(normalizeUzPhoneToE164('+998 90 123 45 67')).toBe('+998901234567');
    expect(normalizeUzPhoneToE164('901234567')).toBe('+998901234567');
    expect(normalizeUzPhoneToE164('99890123456')).toBeNull();
    expect(isValidUzPhone('+998 90 123 45 67')).toBe(true);
    expect(isValidUzPhone('+998 90 123')).toBe(false);
  });
});
