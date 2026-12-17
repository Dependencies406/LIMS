import type { CalibrationEvent, EquipmentRecord, EquipmentStatus } from '../types';
import { parseDateStringAsLocal } from '../utils/dateUtils';

// ─── Equipment status rules (Phase 45A) ──────────────────────────────────────
// Pure functions — no Firebase. Status is DERIVED from the due date at read time
// (equipmentControlService.mapEquipment), and a calibration event moves status
// according to its outcome (statusAfterCalibrationEvent).

const MS_PER_DAY = 86400000;

/**
 * Statuses set by a person or an event, never by the calendar. The due date does
 * not override them: a Halted or Out of Service instrument stays stopped even
 * when it is also past due.
 */
const PRESERVED_STATUSES: ReadonlySet<EquipmentStatus> = new Set<EquipmentStatus>([
  'pending',
  'retired',
  'out_of_service',
  'halted',
  'calibration',
]);

function localMidnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Whole calendar days from `today` to the due date. Due today = 0, due yesterday = -1.
 * "YYYY-MM-DD" is read as a LOCAL date (not UTC midnight), so overdue is flagged on
 * the right day in every timezone. Anything else falls back to `new Date(dateStr)`
 * and is compared by its local calendar day. Returns null when the date is missing
 * or unparseable.
 */
export function daysUntilDue(dateStr: string | null | undefined, today: Date): number | null {
  if (!dateStr) return null;
  let due = parseDateStringAsLocal(dateStr);
  if (isNaN(due.getTime())) due = new Date(dateStr);
  if (isNaN(due.getTime())) return null;
  // Both sides at local midnight; round (not ceil) so a DST day of 23 or 25 hours
  // still counts as one day.
  return Math.round((localMidnight(due).getTime() - localMidnight(today).getTime()) / MS_PER_DAY);
}

/**
 * The status to show. Preserved statuses are returned as stored; otherwise
 * (active, due_soon, overdue, or missing) the due date decides, so a stale stored
 * 'overdue' / 'due_soon' / 'active' heals itself.
 */
export function deriveEquipmentStatus(
  stored: EquipmentStatus | null | undefined,
  requiresCalibration: boolean,
  nextCalibrationDate: string | null | undefined,
  today: Date
): EquipmentStatus {
  if (stored && PRESERVED_STATUSES.has(stored)) return stored;
  if (!requiresCalibration) return 'active';
  const days = daysUntilDue(nextCalibrationDate, today);
  if (days === null) return 'active';
  if (days < 0) return 'overdue';
  if (days <= 30) return 'due_soon';
  return 'active';
}

/** Fields to write on the equipment after a calibration event. `{}` = change nothing. */
export interface CalibrationStatusUpdate {
  status?: EquipmentStatus;
  lastCalibrationDate?: string;
  nextCalibrationDate?: string;
}

/**
 * What a calibration event does to its equipment:
 *   retired                                  -> nothing
 *   result 'fail'                            -> 'halted', dates unchanged
 *   no calibration/received date, no result  -> 'calibration' (sent out only)
 *   dates without a result                   -> nothing (app fix 21, 2026-12-16: "no result",
 *                                               never counted as Pass; new events are refused)
 *   pass                                     -> 'active', last = calibrationDate ||
 *                                               receivedDate, next = last + interval
 * Pending equipment gets the date fields but never a status: approval stays the
 * manager's act (so pending + fail, and pending + sent-only, return {}).
 */
export function statusAfterCalibrationEvent(
  equipment: Pick<EquipmentRecord, 'status' | 'calibrationInterval'> &
    Partial<Pick<EquipmentRecord, 'lastCalibrationDate'>>,
  event: Pick<CalibrationEvent, 'result' | 'calibrationDate' | 'receivedDate'>
): CalibrationStatusUpdate {
  if (equipment.status === 'retired') return {};
  const isPending = equipment.status === 'pending';

  const basisDate = event.calibrationDate || event.receivedDate;
  // App fix 21 (2026-12-16): an event dated BEFORE the equipment's last calibration is
  // history (entered late): it changes neither the status nor the dates, so it can no
  // longer move the due date backwards.
  const last = equipment.lastCalibrationDate || '';
  if (basisDate && last && basisDate < last) return {};

  if (event.result === 'fail') return isPending ? {} : { status: 'halted' };

  if (!basisDate && !event.result) return isPending ? {} : { status: 'calibration' };

  // App fix 21 (owner, 2026-12-16): dates without a result are "no result", not Pass.
  if (!event.result) return {};

  const update: CalibrationStatusUpdate = {};
  if (!isPending) update.status = 'active';
  if (basisDate) {
    update.lastCalibrationDate = basisDate;
    if (equipment.calibrationInterval) {
      // Same next-due-date math addCalibrationEvent has always used — do not change.
      const basis = new Date(basisDate);
      basis.setMonth(basis.getMonth() + equipment.calibrationInterval);
      update.nextCalibrationDate = basis.toISOString().split('T')[0];
    }
  }
  return update;
}

/**
 * App fix 21 (owner, 2026-12-16): a calibration event that has a calibration date or a received
 * date must have a result (Pass / Fail). A sent-out-only event (no dates) has none until Record
 * Receipt. Null when the event may be saved.
 */
export const CALIBRATION_RESULT_REQUIRED =
  'Choose the result (Pass or Fail): a calibration event with a calibration date or a received date must have a result.';

export function calibrationEventIssue(
  event: Pick<CalibrationEvent, 'result' | 'calibrationDate' | 'receivedDate'>
): string | null {
  const dated = !!(event.calibrationDate || event.receivedDate);
  if (dated && event.result !== 'pass' && event.result !== 'fail') return CALIBRATION_RESULT_REQUIRED;
  return null;
}

/** App fix 21: an event that carries dates but no result (saved before the fix) shows as "no result". */
export function hasNoResult(event: Pick<CalibrationEvent, 'result' | 'calibrationDate' | 'receivedDate'>): boolean {
  return !!(event.calibrationDate || event.receivedDate) && !event.result;
}

/**
 * Whether "Record Receipt" may be offered on a calibration event. Only the NEWEST
 * event (index 0 of the newest-first list) that was saved as sent-out only: no
 * received date, no calibration date, no result. Older events, or events that
 * already carry dates or a result, are history — recording a receipt on one would
 * re-run statusAfterCalibrationEvent on old dates and could move the due date
 * backwards or halt the instrument over a years-old event.
 */
export function canRecordReceipt(
  event: Pick<CalibrationEvent, 'result' | 'calibrationDate' | 'receivedDate'>,
  index: number
): boolean {
  return index === 0 && !event.receivedDate && !event.calibrationDate && !event.result;
}
