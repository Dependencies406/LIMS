/**
 * Customer portal codes (Phase 46B-1) — pure: no Firebase, no clock, no global
 * randomness (the byte source is a parameter, so generation is testable).
 *
 * One code per company. Staff send it to the customer, who types it into the
 * public service-request form to see their own company details and instruments.
 * Shown as 'XXXXX-XXXXX'; stored normalised (no dash, upper case) as
 * `customers/{id}.portalCode`.
 *
 * 32^10 ≈ 1.1 × 10^15 possible codes, so guessing one is not practical.
 *
 * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
 * Twin: `PORTAL_CODE_ALPHABET`, `PORTAL_CODE_LENGTH` and `normalizePortalCode`
 * in `functions/src/portalCode.ts`. The lookup function normalises what the
 * customer typed with its copy; if the two drift, a code that staff were shown
 * can stop opening the customer. `src/utils/__tests__/portalCode.test.ts`
 * checks the two agree.
 */

/** No 0/O or 1/I, so a code read aloud or copied by hand is unambiguous. */
export const PORTAL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PORTAL_CODE_LENGTH = 10;

/**
 * Bytes at or above this are redrawn. 224 = 7 × 32, so the bytes 0-223 map
 * onto the 32 characters exactly 7 times each and every character is equally
 * likely. Taking `byte % 32` over all 256 values would also be even here, but
 * only because 256 happens to be a multiple of 32 — the rejection keeps the
 * evenness independent of the alphabet size.
 */
const BYTE_LIMIT = 224;

/** A healthy source rejects 1 byte in 8; this many empty rounds means it is broken. */
const MAX_DRAWS = 100;

/** Whitespace (including non-breaking), ASCII '-', and the Unicode dashes a phone or mail client may substitute. */
const SEPARATORS = /[\s\-‐-―−]/g;

/**
 * Case-insensitive, and tested BEFORE upper-casing, so only ASCII letters are
 * ever upper-cased: 'ſ'.toUpperCase() is 'S', and must not become one.
 */
const VALID_CODE = new RegExp(`^[${PORTAL_CODE_ALPHABET}]{${PORTAL_CODE_LENGTH}}$`, 'i');

/**
 * A new normalised code. `randomBytes(n)` must return n cryptographically
 * random bytes, e.g. `(n) => crypto.getRandomValues(new Uint8Array(n))`.
 */
export function generatePortalCode(randomBytes: (n: number) => Uint8Array): string {
  let code = '';
  for (let draw = 0; draw < MAX_DRAWS && code.length < PORTAL_CODE_LENGTH; draw++) {
    for (const byte of randomBytes(PORTAL_CODE_LENGTH - code.length)) {
      if (byte >= BYTE_LIMIT) continue;
      code += PORTAL_CODE_ALPHABET[byte % PORTAL_CODE_ALPHABET.length];
      if (code.length === PORTAL_CODE_LENGTH) break;
    }
  }
  if (code.length < PORTAL_CODE_LENGTH) {
    throw new Error('The random source kept returning unusable bytes; no portal code was generated.');
  }
  return code;
}

/**
 * What the customer typed -> the stored form, or null if it cannot be a code.
 * Removes spaces and dashes and upper-cases; anything other than exactly 10
 * characters from the alphabet is null.
 */
export function normalizePortalCode(input: string): string | null {
  if (typeof input !== 'string') return null;
  const stripped = input.replace(SEPARATORS, '');
  return VALID_CODE.test(stripped) ? stripped.toUpperCase() : null;
}

/** 'ABCDEFGHJK' -> 'ABCDE-FGHJK'. A value that is not a valid code is returned unchanged. */
export function formatPortalCode(code: string): string {
  const normalized = normalizePortalCode(code);
  if (!normalized) return code;
  const half = PORTAL_CODE_LENGTH / 2;
  return `${normalized.slice(0, half)}-${normalized.slice(half)}`;
}
