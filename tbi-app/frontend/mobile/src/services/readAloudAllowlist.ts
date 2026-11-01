/**
 * Read-Aloud Allowlist and Security Sanitizer
 *
 * STANDING RULE:
 * NEVER read aloud:
 * - The visit code (4-digit numeric code)
 * - Any PIN or OTP (4-digit or 6-digit codes)
 * - PAN (Permanent Account Number: 5 letters + 4 digits + 1 letter)
 * - Aadhaar / ID numbers (12-digit Aadhaar, Passport, Voter ID)
 * - Phone numbers (10-digit mobile numbers)
 * - Addresses or private locations of other people
 */

export interface ValidationResult {
  allowed: boolean;
  sanitizedText?: string;
  violations: string[];
}

// Patterns strictly forbidden from being spoken aloud
export const FORBIDDEN_PATTERNS = {
  // 10-digit Indian mobile numbers (e.g., 9876543210, +91 9876543210, 09876543210)
  PHONE_NUMBER: /(?:\+?91[\s\-]?)?(?:0)?[6-9]\d{9}\b/,

  // Indian PAN (5 letters, 4 digits, 1 letter)
  PAN: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i,

  // 12-digit Aadhaar number with optional spaces/dashes
  AADHAAR: /\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b/,

  // Standalone 4 to 6 digit codes (OTPs, PINs, Visit Codes)
  OTP_OR_PIN_OR_VISIT_CODE: /\b\d{4,6}\b/,

  // Specific sensitive address / unit identifier indicators followed by numbers
  STREET_ADDRESS: /\b(?:flat|plot|house|apartment|h\.no|apt|sector|street|road|lane)\s*(?:no\.?)?\s*[\d\w\-\/]+/i,
};

/**
 * Validates whether the given text is safe to be read aloud.
 * If any sensitive pattern is detected, speaking is strictly disallowed.
 */
export function validateReadAloudText(text: string): ValidationResult {
  const violations: string[] = [];

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return { allowed: false, violations: ['EMPTY_TEXT'] };
  }

  // 1. Phone number check
  if (FORBIDDEN_PATTERNS.PHONE_NUMBER.test(text)) {
    violations.push('PHONE_NUMBER');
  }

  // 2. PAN check
  if (FORBIDDEN_PATTERNS.PAN.test(text)) {
    violations.push('PAN');
  }

  // 3. Aadhaar check
  if (FORBIDDEN_PATTERNS.AADHAAR.test(text)) {
    violations.push('AADHAAR');
  }

  // 4. Standalone PIN / OTP / Visit Code check (4-6 digits)
  // Check if any word or token is a pure 4-6 digit numeric code
  const tokens = text.replace(/[\.,\!\?;:\(\)]/g, ' ').split(/\s+/);
  for (const token of tokens) {
    if (/^\d{4,6}$/.test(token)) {
      // Exclude years in range 2020-2030 if part of date context, but forbid sensitive standalone codes
      const num = parseInt(token, 10);
      const isYear = num >= 2020 && num <= 2035;
      if (!isYear) {
        violations.push('SENSITIVE_CODE');
        break;
      }
    }
  }

  // 5. Street address details
  if (FORBIDDEN_PATTERNS.STREET_ADDRESS.test(text)) {
    violations.push('STREET_ADDRESS');
  }

  return {
    allowed: violations.length === 0,
    sanitizedText: violations.length === 0 ? text.trim() : undefined,
    violations,
  };
}

/**
 * Screen Content Allowlist IDs
 * Each senior screen maps to predefined i18n content keys.
 */
export type AllowedScreenId =
  | 'senior_home'
  | 'ask_for_help'
  | 'request_status'
  | 'visit_details'
  | 'volunteer_details'
  | 'sos_explanation';

export const ALLOWED_SCREENS: AllowedScreenId[] = [
  'senior_home',
  'ask_for_help',
  'request_status',
  'visit_details',
  'volunteer_details',
  'sos_explanation',
];
