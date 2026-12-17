import type { Job, JobStatus } from '../types';
import { parseDateStringAsLocal, toDateOnlyString } from '../utils/dateUtils';

/**
 * Per-customer equipment history and recalibration due dates, derived live from
 * job items. Pure: no Firebase, no React, and never reads the clock — `today`
 * is always a parameter.
 */

export const CALIBRATION_INTERVAL_MONTHS = 12;
export const DUE_SOON_DAYS = 60;

export type EquipmentRowStatus =
  | 'no-date'
  | 'overdue'
  | 'due-soon'
  | 'not-due'
  | 'recalibrated';

export interface CustomerEquipmentRow {
  /** Firestore document id of the job (for the /jobs/:jobId link). */
  jobDocId: string;
  /** Display job number. */
  jobId: string;
  /** Empty when the job was saved without picking a customer from the list. */
  customerCode: string;
  customerName: string;
  /** Contact details typed on the job itself; '' when missing. */
  jobCustomerContact: string;
  jobCustomerPhone: string;
  jobCustomerEmail: string;
  equipmentName: string;
  certificateNumber: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  /** Asset tag and machine location typed on the job item; '' when missing. */
  assetTag: string;
  machineLocation: string;
  /** 'YYYY-MM-DD', or '' if the item has no valid calibration date. */
  calibrationDate: string;
  /** 'YYYY-MM-DD', or '' when there is no calibration date. */
  dueDate: string;
  daysUntilDue: number | null;
  status: EquipmentRowStatus;
  isLatest: boolean;
}

export interface EquipmentSummary {
  total: number;
  overdue: number;
  dueSoon: number;
  notDue: number;
}

export interface CustomerEquipmentSummary {
  customerCode: string;
  customerName: string;
  total: number;
  overdue: number;
  dueSoon: number;
}

export const STATUS_LABELS: Record<EquipmentRowStatus, string> = {
  overdue: 'Overdue',
  'due-soon': `Due within ${DUE_SOON_DAYS} days`,
  'not-due': 'Not due',
  recalibrated: 'Recalibrated',
  'no-date': 'No calibration date',
};

/** 'YYYY-MM-DD' -> 'DD/MM/YYYY'; anything else -> '—'. */
export function formatDateDMY(dateStr: string): string {
  if (!isValidDateOnly(dateStr)) return '—';
  const [y, m, d] = dateStr.trim().split('-');
  return `${d}/${m}/${y}`;
}

/** Human wording for daysUntilDue: "12 days overdue", "Due today", "in 5 days". */
export function describeDaysUntilDue(days: number | null): string {
  if (days === null) return '—';
  if (days === 0) return 'Due today';
  const n = Math.abs(days);
  const unit = n === 1 ? 'day' : 'days';
  return days < 0 ? `${n} ${unit} overdue` : `in ${n} ${unit}`;
}

const MS_PER_DAY = 86_400_000;

/** A date string that is YYYY-MM-DD *and* a real calendar day (rejects 2025-02-31). */
function isValidDateOnly(dateStr: unknown): dateStr is string {
  if (typeof dateStr !== 'string') return false;
  const s = dateStr.trim();
  const parsed = parseDateStringAsLocal(s);
  // An invalid Date formats to '', so an empty string must be rejected explicitly.
  return s !== '' && !Number.isNaN(parsed.getTime()) && toDateOnlyString(parsed) === s;
}

/**
 * Add calendar months to a YYYY-MM-DD string, clamping the day to the end of the
 * target month (2024-02-29 + 12 -> 2025-02-28). Invalid input -> ''.
 */
export function addMonthsClamped(dateStr: string, months: number): string {
  if (!isValidDateOnly(dateStr)) return '';
  const start = parseDateStringAsLocal(dateStr.trim());
  const y = start.getFullYear();
  const m = start.getMonth();
  const d = start.getDate();

  const targetMonthIndex = m + months;
  const lastDayOfTarget = new Date(y, targetMonthIndex + 1, 0).getDate();
  return toDateOnlyString(new Date(y, targetMonthIndex, Math.min(d, lastDayOfTarget)));
}

function daysBetweenLocalMidnights(from: Date, toDateStr: string): number {
  const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const to = parseDateStringAsLocal(toDateStr);
  // Math.round absorbs the 23h/25h days around DST changes.
  return Math.round((to.getTime() - fromMidnight.getTime()) / MS_PER_DAY);
}

function statusForDays(days: number): EquipmentRowStatus {
  if (days < 0) return 'overdue';
  if (days <= DUE_SOON_DAYS) return 'due-soon';
  return 'not-due';
}

function createdAtMs(job: Job): number {
  const t = job.createdAt instanceof Date ? job.createdAt.getTime() : NaN;
  return Number.isNaN(t) ? 0 : t;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** The key one instrument is known by: Serial No. trimmed and upper-cased ('' when missing). */
export function serialKeyOf(value: unknown): string {
  return str(value).trim().toUpperCase();
}

/**
 * The owner part of an instrument's identity. A job saved without a customer
 * link has an empty code; key on the typed customer name instead so different
 * unlinked customers never merge.
 */
function ownerKeyOf(customerCode: unknown, customerName: unknown): string {
  return str(customerCode).trim() || `NAME:${str(customerName).trim().toUpperCase()}`;
}

/**
 * The identity one instrument is grouped on (Phase 96): owner + Serial No. +
 * calibration type. One physical unit can be calibrated as several equipment
 * types (e.g. a UTM's Force and Extensometer), each with its own certificate
 * series, so the type is part of the identity. Keyed on the item `name`, not
 * `equipmentTypeId`, because the id is missing on older items. Returns null
 * when the Serial No. is empty: such an item is never matched to another.
 */
export function instrumentKeyOf(
  customerCode: unknown,
  customerName: unknown,
  serialNumber: unknown,
  itemName: unknown
): string | null {
  const serialKey = serialKeyOf(serialNumber);
  if (!serialKey) return null;
  const typeKey = str(itemName).trim().toUpperCase().replace(/\s+/g, ' ');
  return `${ownerKeyOf(customerCode, customerName)}\u0000${serialKey}\u0000${typeKey}`;
}

export interface BuildEquipmentRowsOptions {
  /** Phase 96 (O3): keep only items of Completed jobs (certificate issued). */
  completedOnly?: boolean;
}

/**
 * One row per job item that has a valid calibration date, or that sits in a
 * Completed job (then status 'no-date'). Void, Superseded and deleted jobs are
 * skipped; with `completedOnly`, every job that is not Completed is skipped.
 * Rows for the same instrument (instrumentKeyOf) are grouped: only the newest
 * is `isLatest`; the rest become 'recalibrated'.
 */
export function buildEquipmentRows(
  jobs: Job[],
  today: Date,
  options?: BuildEquipmentRowsOptions
): CustomerEquipmentRow[] {
  interface Draft {
    row: CustomerEquipmentRow;
    createdAt: number;
    groupKey: string;
  }

  const drafts: Draft[] = [];

  for (const job of jobs) {
    if (job.isDeleted || job.status === 'Void' || job.status === 'Superseded') continue;
    if (options?.completedOnly && job.status !== 'Completed') continue;

    const customerCode = str(job.customerCode).trim();
    const customerName = job.customerName ?? '';

    for (const item of job.equipment ?? []) {
      const validDate = isValidDateOnly(item.calibrationDate);
      if (!validDate && job.status !== 'Completed') continue;

      const calibrationDate = validDate ? (item.calibrationDate as string).trim() : '';
      const dueDate = validDate ? addMonthsClamped(calibrationDate, CALIBRATION_INTERVAL_MONTHS) : '';
      const daysUntilDue = validDate ? daysBetweenLocalMidnights(today, dueDate) : null;

      const groupKey =
        instrumentKeyOf(customerCode, customerName, item.serialNumber, item.name) ??
        `${ownerKeyOf(customerCode, customerName)}\u0000\u0001${drafts.length}`; // empty serial: its own instrument

      drafts.push({
        createdAt: createdAtMs(job),
        groupKey,
        row: {
          jobDocId: job.id,
          jobId: job.jobId,
          customerCode,
          customerName,
          jobCustomerContact: str(job.customerContact).trim(),
          jobCustomerPhone: str(job.customerPhone).trim(),
          jobCustomerEmail: str(job.customerEmail).trim(),
          equipmentName: str(item.name),
          certificateNumber:
            str(item.certificateNumber).trim() || str(job.certificateNumber).trim(),
          manufacturer: str(item.manufacturer),
          model: str(item.model),
          serialNumber: str(item.serialNumber),
          assetTag: str(item.assetTag),
          machineLocation: str(item.machineLocation),
          calibrationDate,
          dueDate,
          daysUntilDue,
          status: daysUntilDue === null ? 'no-date' : statusForDays(daysUntilDue),
          isLatest: true,
        },
      });
    }
  }

  const groups = new Map<string, Draft[]>();
  for (const draft of drafts) {
    const list = groups.get(draft.groupKey);
    if (list) list.push(draft);
    else groups.set(draft.groupKey, [draft]);
  }

  for (const members of groups.values()) {
    if (members.length < 2) continue;
    let latest = members[0];
    for (const candidate of members.slice(1)) {
      if (isNewer(candidate, latest)) latest = candidate;
    }
    for (const member of members) {
      // App fix 9 (2026-12-16): several certificates of one type for one machine in the
      // SAME job on the SAME date are one calibration with several certificates — all
      // of them stay current. Only rows from an earlier date or another job are
      // 'recalibrated'.
      const sameCalibration =
        member.row.jobDocId === latest.row.jobDocId &&
        member.row.calibrationDate === latest.row.calibrationDate;
      if (member !== latest && !sameCalibration) {
        member.row.isLatest = false;
        member.row.status = 'recalibrated';
      }
    }
  }

  return drafts.map((d) => d.row);
}

/** Later calibration date wins; a dated row always beats a 'no-date' row; tie -> later job.createdAt. */
function isNewer(a: { row: CustomerEquipmentRow; createdAt: number }, b: { row: CustomerEquipmentRow; createdAt: number }): boolean {
  if (a.row.calibrationDate !== b.row.calibrationDate) {
    // '' sorts before any YYYY-MM-DD, so a missing date never beats a real one.
    return a.row.calibrationDate > b.row.calibrationDate;
  }
  return a.createdAt > b.createdAt;
}

export interface OpenJobRef {
  jobDocId: string;
  jobId: string;
  status: JobStatus;
}

/** A job that is still open: the instrument is in the lab being recalibrated (O9). */
const OPEN_JOB_STATUSES: ReadonlySet<string> = new Set<JobStatus>(['Pending', 'Proceeding', 'In Progress', 'Halt']);

/**
 * Phase 96 (O9): every instrument (instrumentKeyOf) that sits in an open job —
 * Pending, Proceeding, In Progress or Halt, not deleted. Items with no Serial
 * No. are skipped. When several open jobs hold the same instrument, the one
 * with the latest createdAt is kept (on a tie, the first one met).
 */
export function openJobsByInstrument(jobs: Job[]): Map<string, OpenJobRef> {
  const found = new Map<string, { ref: OpenJobRef; createdAt: number }>();
  for (const job of jobs) {
    if (job.isDeleted || !OPEN_JOB_STATUSES.has(job.status)) continue;
    const createdAt = createdAtMs(job);
    for (const item of job.equipment ?? []) {
      const key = instrumentKeyOf(job.customerCode, job.customerName, item.serialNumber, item.name);
      if (key === null) continue;
      const existing = found.get(key);
      if (existing && existing.createdAt >= createdAt) continue;
      found.set(key, { ref: { jobDocId: job.id, jobId: job.jobId, status: job.status }, createdAt });
    }
  }
  return new Map([...found].map(([key, v]) => [key, v.ref]));
}

function isCounted(row: CustomerEquipmentRow): boolean {
  return (
    row.isLatest &&
    (row.status === 'overdue' || row.status === 'due-soon' || row.status === 'not-due')
  );
}

/** Counts only latest rows that are overdue / due-soon / not-due ('no-date' is never counted). */
export function summarize(rows: CustomerEquipmentRow[]): EquipmentSummary {
  const summary: EquipmentSummary = { total: 0, overdue: 0, dueSoon: 0, notDue: 0 };
  for (const row of rows) {
    if (!isCounted(row)) continue;
    summary.total += 1;
    if (row.status === 'overdue') summary.overdue += 1;
    else if (row.status === 'due-soon') summary.dueSoon += 1;
    else summary.notDue += 1;
  }
  return summary;
}

/**
 * Same counting rule as summarize(), per customer; sorted overdue desc, dueSoon desc, code asc.
 * Rows whose job is not linked to a customer (empty code) are skipped.
 */
export function summarizeByCustomer(rows: CustomerEquipmentRow[]): CustomerEquipmentSummary[] {
  const byCustomer = new Map<string, CustomerEquipmentSummary>();
  for (const row of rows) {
    if (!isCounted(row) || row.customerCode === '') continue;
    let entry = byCustomer.get(row.customerCode);
    if (!entry) {
      entry = { customerCode: row.customerCode, customerName: row.customerName, total: 0, overdue: 0, dueSoon: 0 };
      byCustomer.set(row.customerCode, entry);
    }
    if (!entry.customerName && row.customerName) entry.customerName = row.customerName;
    entry.total += 1;
    if (row.status === 'overdue') entry.overdue += 1;
    else if (row.status === 'due-soon') entry.dueSoon += 1;
  }

  return [...byCustomer.values()].sort(
    (a, b) =>
      b.overdue - a.overdue ||
      b.dueSoon - a.dueSoon ||
      a.customerCode.localeCompare(b.customerCode)
  );
}

interface Machine {
  customerCode: string;
  customerName: string;
  status: 'overdue' | 'due-soon' | 'not-due';
}

const MACHINE_URGENCY = ['overdue', 'due-soon', 'not-due'];

/**
 * One entry per machine (Phase 68): owner + Serial No. over the counted latest
 * rows, so a UTM calibrated for Force and Speed is one machine. A row without a
 * Serial No. is its own machine. Status = most urgent of the machine's rows;
 * a machine whose rows are all 'no-date' never appears.
 */
function machinesOf(rows: CustomerEquipmentRow[]): Machine[] {
  const machines = new Map<string, Machine>();
  rows.forEach((row, index) => {
    if (!isCounted(row)) return;
    const status = row.status as Machine['status'];
    const serialKey = serialKeyOf(row.serialNumber);
    // Same owner key as buildEquipmentRows.
    const ownerKey = row.customerCode || `NAME:${row.customerName.trim().toUpperCase()}`;
    const key = serialKey ? `${ownerKey}\u0000${serialKey}` : `\u0001${index}`;
    const machine = machines.get(key);
    if (!machine) {
      machines.set(key, { customerCode: row.customerCode, customerName: row.customerName, status });
      return;
    }
    if (!machine.customerName && row.customerName) machine.customerName = row.customerName;
    if (MACHINE_URGENCY.indexOf(status) < MACHINE_URGENCY.indexOf(machine.status)) machine.status = status;
  });
  return [...machines.values()];
}

/** Like summarize(), but counts machines (Serial No.) instead of calibration types. */
export function summarizeMachines(rows: CustomerEquipmentRow[]): EquipmentSummary {
  const summary: EquipmentSummary = { total: 0, overdue: 0, dueSoon: 0, notDue: 0 };
  for (const machine of machinesOf(rows)) {
    summary.total += 1;
    if (machine.status === 'overdue') summary.overdue += 1;
    else if (machine.status === 'due-soon') summary.dueSoon += 1;
    else summary.notDue += 1;
  }
  return summary;
}

/** Like summarizeByCustomer() (same skip and sort), but counts machines. */
export function summarizeMachinesByCustomer(rows: CustomerEquipmentRow[]): CustomerEquipmentSummary[] {
  const byCustomer = new Map<string, CustomerEquipmentSummary>();
  for (const machine of machinesOf(rows)) {
    if (machine.customerCode === '') continue;
    let entry = byCustomer.get(machine.customerCode);
    if (!entry) {
      entry = { customerCode: machine.customerCode, customerName: machine.customerName, total: 0, overdue: 0, dueSoon: 0 };
      byCustomer.set(machine.customerCode, entry);
    }
    if (!entry.customerName && machine.customerName) entry.customerName = machine.customerName;
    entry.total += 1;
    if (machine.status === 'overdue') entry.overdue += 1;
    else if (machine.status === 'due-soon') entry.dueSoon += 1;
  }

  return [...byCustomer.values()].sort(
    (a, b) =>
      b.overdue - a.overdue ||
      b.dueSoon - a.dueSoon ||
      a.customerCode.localeCompare(b.customerCode)
  );
}
