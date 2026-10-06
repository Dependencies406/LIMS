/**
 * Customer portal code normalisation — pure, and therefore testable.
 *
 * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
 * Twin: `PORTAL_CODE_ALPHABET`, `PORTAL_CODE_LENGTH` and `normalizePortalCode`
 * in `src/utils/portalCode.ts`.
 *
 * The browser bundle and the Cloud Functions bundle share no code — `src/` and
 * `functions/` are separate packages, and application code must not import
 * across them. So this logic is deliberately duplicated. The app generates and
 * stores codes with its copy; `lookupCustomerByPortalCode` normalises what the
 * customer typed with this one. If they drift, a code staff were shown can stop
 * opening the customer.
 *
 * RULES FOR THIS FILE (same as certificateNumberMath.ts):
 *   - No `firebase-admin`, no `firebase-functions`, no I/O of any kind.
 * `src/utils/__tests__/portalCode.test.ts` imports this file directly and checks
 * it agrees with the app's copy; a Firebase import here would break that test.
 */

/** No 0/O or 1/I, so a code read aloud or copied by hand is unambiguous. */
export const PORTAL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PORTAL_CODE_LENGTH = 10;

/** Whitespace (including non-breaking), ASCII '-', and the Unicode dashes a phone or mail client may substitute. */
const SEPARATORS = /[\s\-‐-―−]/g;

/**
 * Case-insensitive, and tested BEFORE upper-casing, so only ASCII letters are
 * ever upper-cased: 'ſ'.toUpperCase() is 'S', and must not become one.
 */
const VALID_CODE = new RegExp(`^[${PORTAL_CODE_ALPHABET}]{${PORTAL_CODE_LENGTH}}$`, 'i');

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
