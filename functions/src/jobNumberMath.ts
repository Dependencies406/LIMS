/**
 * Job number maths — pure, and therefore testable (Phase 46C).
 *
 * The `allocateJobNumber` Cloud Function issues every new job number. Its
 * decisions live here, in a module with no Firebase imports, so the app's
 * vitest suite can import and test them directly
 * (see `src/services/__tests__/jobNumberMath.test.ts`) — `functions/` has no
 * test runner of its own. This is the same arrangement as
 * `./certificateNumberMath` (ADR-019).
 *
 * RULES FOR THIS FILE:
 *   - No `firebase-admin`, no `firebase-functions`, no I/O of any kind.
 *   - No reading of the clock. Every function takes the current instant as an
 *     argument.
 *   - The only import is the lab-time year helper from ./certificateNumberMath.
 *
 * Keep it that way — the moment this file imports Firebase, the test above
 * stops being importable from `src/` and the coverage is lost.
 */

import { labYearMonth } from './certificateNumberMath';

/** The running number is printed as three digits, so a year holds at most 999 jobs. */
export const MAX_JOB_SEQUENCE = 999;

/** The pieces a job number is printed from. */
export interface JobNumberParts {
  organizationPrefix: string;
  jobTypePrefix: string;
  /** Full four-digit year; only the last two digits are printed. */
  year: number;
  sequence: number;
}

/** The fields of `system/jobIdSettings` that decide where numbering starts. */
export interface JobNumberCounter {
  /** Full four-digit year the counter belongs to. */
  currentYear: number;
  /** The NEXT running number to use (not the last one issued). */
  currentSequence: number;
  yearlyReset: boolean;
}

/**
 * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
 *
 * Twin: `formatJobId` in `src/services/jobIdService.ts`.
 *
 * The browser bundle and the Cloud Functions bundle share no code — `src/` and
 * `functions/` are separate packages, and application code must not import
 * across them. So this logic is deliberately duplicated, and the two copies
 * MUST change together. If they drift, the number previewed on the New Job form
 * and the number the server issues will be two different shapes.
 *
 * What keeps them honest is not this comment but a test: the twin-agreement
 * test in `src/services/__tests__/jobNumberMath.test.ts` runs both copies over
 * the same table and asserts the outputs are identical, character for
 * character.
 *
 * Format: [ORG]-[TYPE]-[YY][XXX], e.g. CPN-CAL-26001
 * - YY: last two digits of the year
 * - XXX: running number, padded to three digits (1000 and above print in full;
 *   the function never issues them — see MAX_JOB_SEQUENCE)
 */
export function formatJobNumber({ organizationPrefix, jobTypePrefix, year, sequence }: JobNumberParts): string {
  const yy = year.toString().slice(-2); // Last 2 digits
  const xxx = sequence.toString().padStart(3, '0'); // 3 digits with leading zeros
  return `${organizationPrefix}-${jobTypePrefix}-${yy}${xxx}`;
}

/**
 * Where the search for the next free number starts.
 *
 * With yearly reset on, a counter still on an earlier (or later) year restarts
 * at 1 of the current year. The year is the laboratory's (Asia/Bangkok, as for
 * certificate numbers — ADR-019 D8): Cloud Functions run in UTC, which would
 * otherwise keep issuing last year's numbers until 07:00 on 1 January.
 *
 * Without yearly reset the stored year is kept, whatever the date.
 *
 * @param now The instant of the allocation. Passed in, never read from the
 *            clock here, so tests can pin it.
 */
export function startPoint(settings: JobNumberCounter, now: Date): { year: number; sequence: number } {
  const labYear = labYearMonth(now).year;
  if (settings.yearlyReset && settings.currentYear !== labYear) {
    return { year: labYear, sequence: 1 };
  }
  return { year: settings.currentYear, sequence: settings.currentSequence };
}

/**
 * The `jobNumberAllocations` document id for a job number.
 *
 * The ledger's document id IS the job number, so that a second reservation of
 * the same number is refused by the database itself. A number typed by hand may
 * contain '/', which a document id cannot: '%' and '/' are percent-escaped
 * ('%' first, so the mapping stays one-to-one — "A/B" and "A%2FB" get different
 * ids). Numbers the function generates contain neither, so their id is the
 * number unchanged.
 */
export function jobNumberLedgerId(jobNumber: string): string {
  return jobNumber.replace(/%/g, '%25').replace(/\//g, '%2F');
}

/**
 * Whether `id` can be a Firestore document id: non-empty, no '/', not '.' or
 * '..', not `__…__`, and at most 1,500 bytes of UTF-8. A '/' would not error —
 * it would silently address a subcollection — so ids are checked before use.
 * (Same rules as `isValidDocumentId` in ./allocateCertificateNumber.)
 */
export function isValidLedgerId(id: string): boolean {
  if (id.length === 0) return false;
  if (id.includes('/')) return false;
  if (id === '.' || id === '..') return false;
  if (/^__.*__$/.test(id)) return false;
  if (new TextEncoder().encode(id).length > 1500) return false;
  return true;
}
