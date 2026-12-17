import type { Customer } from '../types';
import {
  instrumentKeyOf,
  serialKeyOf,
  type CustomerEquipmentRow,
  type OpenJobRef,
} from './customerEquipmentHistory';
import type { CustomerInstrument } from './customerInstrumentList';

/**
 * Phase 96 — the Follow-up page's "All calibrated" tab: one row per instrument
 * (its latest Completed calibration), with the register's machine name, the
 * contact details and any open job that holds the instrument now.
 * Pure: no Firebase, no React, and never reads the clock.
 */

export interface CalibratedInstrumentRow {
  /** Stable React key. */
  key: string;
  customerCode: string;
  customerName: string;
  /** The job item name, e.g. "Force". */
  calibrationType: string;
  /** Register "Machine/Equipment Name"; '' when not registered or unlinked. */
  machineName: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  certificateNumber: string;
  /** 'YYYY-MM-DD' or '' (no-date row). */
  calibrationDate: string;
  dueDate: string;
  contact: string;
  phone: string;
  email: string;
  jobDocId: string;
  jobId: string;
  /** The open job (Pending / Proceeding / In Progress / Halt) holding this instrument, or null. */
  openJob: OpenJobRef | null;
  /** The Completed item has no valid calibration date (O10). */
  noDate: boolean;
}

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * `rows` must come from buildEquipmentRows(..., { completedOnly: true }); only
 * the `isLatest` rows are kept. Contact, phone and email: the customer document
 * first, else the job's typed value (the rule the Due / overdue tab uses).
 */
export function buildCalibratedInstrumentRows(
  rows: CustomerEquipmentRow[],
  customers: Customer[],
  register: CustomerInstrument[],
  openJobs: Map<string, OpenJobRef>
): CalibratedInstrumentRow[] {
  const customersByCode = new Map(customers.map((c) => [trimmed(c.customerCode), c]));

  const machineNames = new Map<string, string>();
  for (const inst of register) {
    const code = trimmed(inst.customerCode);
    const serialKey = trimmed(inst.serialKey) || serialKeyOf(inst.serialNumber);
    if (!code || !serialKey) continue;
    const k = `${code}\u0000${serialKey}`;
    if (!machineNames.has(k)) machineNames.set(k, trimmed(inst.name));
  }

  const out: CalibratedInstrumentRow[] = [];
  rows.forEach((r, index) => {
    if (!r.isLatest) return;
    const customer = r.customerCode ? customersByCode.get(r.customerCode) : undefined;
    const serialKey = serialKeyOf(r.serialNumber);
    const machineName =
      r.customerCode && serialKey ? machineNames.get(`${r.customerCode}\u0000${serialKey}`) ?? '' : '';
    const instrumentKey = instrumentKeyOf(r.customerCode, r.customerName, r.serialNumber, r.equipmentName);
    out.push({
      key: `${r.jobDocId}\u0000${index}`,
      customerCode: r.customerCode,
      customerName: r.customerName.trim() || trimmed(customer?.name),
      calibrationType: r.equipmentName,
      machineName,
      manufacturer: r.manufacturer,
      model: r.model,
      serialNumber: r.serialNumber,
      certificateNumber: r.certificateNumber,
      calibrationDate: r.calibrationDate,
      dueDate: r.dueDate,
      contact: trimmed(customer?.contact) || r.jobCustomerContact,
      phone: trimmed(customer?.phone) || r.jobCustomerPhone,
      email: trimmed(customer?.email) || r.jobCustomerEmail,
      jobDocId: r.jobDocId,
      jobId: r.jobId,
      openJob: instrumentKey ? openJobs.get(instrumentKey) ?? null : null,
      noDate: r.calibrationDate === '',
    });
  });
  return out;
}

// ─── Filter ───────────────────────────────────────────────────────────────────

export interface CalibratedFilter {
  search: string;
  /** '' = all customers. */
  customerCode: string;
  /** '' = all types. */
  calibrationType: string;
  /** 'YYYY-MM' or '' (open end); inclusive. */
  dueFrom: string;
  dueTo: string;
}

export const EMPTY_CALIBRATED_FILTER: CalibratedFilter = {
  search: '',
  customerCode: '',
  calibrationType: '',
  dueFrom: '',
  dueTo: '',
};

const MONTH = /^\d{4}-\d{2}$/;

function monthOrEmpty(value: string): string {
  const v = value.trim();
  return MONTH.test(v) ? v : '';
}

export function filterCalibratedRows(
  rows: CalibratedInstrumentRow[],
  filter: CalibratedFilter
): CalibratedInstrumentRow[] {
  const search = filter.search.trim().toLowerCase();
  const customerCode = filter.customerCode.trim();
  const calibrationType = filter.calibrationType.trim();
  const from = monthOrEmpty(filter.dueFrom);
  const to = monthOrEmpty(filter.dueTo);

  return rows.filter((r) => {
    if (customerCode && r.customerCode !== customerCode) return false;
    if (calibrationType && r.calibrationType.trim() !== calibrationType) return false;
    if (from || to) {
      if (r.noDate || !r.dueDate) return false;
      const month = r.dueDate.slice(0, 7);
      if (from && month < from) return false;
      if (to && month > to) return false;
    }
    if (search) {
      const haystack = [
        r.customerCode,
        r.customerName,
        r.machineName,
        r.calibrationType,
        r.manufacturer,
        r.model,
        r.serialNumber,
        r.certificateNumber,
      ];
      if (!haystack.some((v) => v.toLowerCase().includes(search))) return false;
    }
    return true;
  });
}

/** Linked customers present in the rows, for the customer select; sorted by code. */
export function calibratedCustomerOptions(
  rows: CalibratedInstrumentRow[]
): { customerCode: string; customerName: string }[] {
  const byCode = new Map<string, string>();
  for (const r of rows) {
    if (!r.customerCode) continue;
    if (!byCode.get(r.customerCode)) byCode.set(r.customerCode, r.customerName);
  }
  return [...byCode]
    .map(([customerCode, customerName]) => ({ customerCode, customerName }))
    .sort((a, b) => a.customerCode.localeCompare(b.customerCode));
}

/** Distinct calibration types in the rows (trimmed, non-empty), sorted. */
export function calibratedTypeOptions(rows: CalibratedInstrumentRow[]): string[] {
  return [...new Set(rows.map((r) => r.calibrationType.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

// ─── Sort ─────────────────────────────────────────────────────────────────────

export type CalibratedSortKey = 'calibrationDate' | 'dueDate';
export type SortDirection = 'asc' | 'desc';

/**
 * Sort by calibration date or next due date (default: calibration date, newest
 * first). Ties by customer code, then serial. No-date rows are ALWAYS last,
 * whatever the direction.
 */
export function sortCalibratedRows(
  rows: CalibratedInstrumentRow[],
  key: CalibratedSortKey = 'calibrationDate',
  direction: SortDirection = 'desc'
): CalibratedInstrumentRow[] {
  const sign = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (a.noDate !== b.noDate) return a.noDate ? 1 : -1;
    if (!a.noDate) {
      const byDate = a[key].localeCompare(b[key]) * sign;
      if (byDate !== 0) return byDate;
    }
    return a.customerCode.localeCompare(b.customerCode) || a.serialNumber.localeCompare(b.serialNumber);
  });
}
