/**
 * Phase 94 — the job's Completed Date: when it is filled, when it is cleared,
 * and which values may be saved.
 *
 * Pure: no Firebase, no React, no `new Date()` (now / today is passed in), and
 * no Date parsing of stored strings — yyyy-mm-dd values are checked from their
 * digits and compared as text.
 *
 * Owner rulings (2026-12-08):
 *  R1 Status set TO Completed → the date fills with today (Asia/Bangkok); the admin may edit it.
 *  R2 Status set AWAY from Completed → the date is cleared.
 *  R3 No back-fill: a job whose status does not change keeps what it has (often nothing).
 *  R4 Not in the future; not before the Received Date (startDate) when one is set.
 */

/** Same zone as certificateNumberGeneratorService.ts (LAB_TIME_ZONE). */
const LAB_TIME_ZONE = 'Asia/Bangkok';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));

/** yyyy-mm-dd of `now` on the lab's calendar (Asia/Bangkok). */
export function labTodayIso(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: LAB_TIME_ZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now);
  const num = (type: string): number => Number(parts.find((p) => p.type === type)?.value);
  return `${num('year')}-${pad2(num('month'))}-${pad2(num('day'))}`;
}

const isLeapYear = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** True when `value` is yyyy-mm-dd AND a real calendar date (no Feb 30, no month 13). */
export function isIsoCalendarDate(value: string): boolean {
  const m = ISO_DATE_RE.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day <= daysInMonth;
}

/**
 * The Completed Date after the status changes from `prevStatus` to `nextStatus`.
 *  - same status          → `currentValue` unchanged
 *  - to 'Completed'       → `currentValue` trimmed, or today when that is empty
 *  - anything else        → '' (cleared)
 */
export function completedDateAfterStatusChange(
  prevStatus: string,
  nextStatus: string,
  currentValue: string,
  todayIso: string
): string {
  if (nextStatus === prevStatus) return currentValue;
  if (nextStatus === 'Completed') return currentValue.trim() || todayIso;
  return '';
}

export const COMPLETED_DATE_ERRORS = {
  invalid: 'Completed Date is not a valid date.',
  future: 'Completed Date cannot be in the future.',
  beforeReceived: 'Completed Date cannot be before the Received Date.',
} as const;

/**
 * Why `value` may not be saved as the Completed Date, or null when it may.
 * `receivedDate` (the job's startDate) is checked only when it is yyyy-mm-dd.
 */
export function completedDateError(value: string, receivedDate: string, todayIso: string): string | null {
  const v = value.trim();
  if (!isIsoCalendarDate(v)) return COMPLETED_DATE_ERRORS.invalid;
  if (v > todayIso) return COMPLETED_DATE_ERRORS.future;
  const received = (receivedDate || '').trim();
  if (ISO_DATE_RE.test(received) && v < received) return COMPLETED_DATE_ERRORS.beforeReceived;
  return null;
}
