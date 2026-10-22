import type { Equipment, Job } from '../types';
import { parseDateStringAsLocal, toDateOnlyString } from './dateUtils';

/**
 * Phase 55 — Item Search: the certificates this customer already has in LIMS,
 * and how a job item is filled from one of them. Pure: no Firebase, no React.
 */

export interface PreviousCertificate {
  /** `${job.id}::${item.id}` — unique row key. */
  key: string;
  /** Trimmed. */
  certificateNumber: string;
  /** Firestore document id of the job. */
  jobDocId: string;
  /** Display job number. */
  jobId: string;
  /** The item's calibrationDate; '' when missing. */
  calibrationDate: string;
  /** The source item, untouched. */
  item: Equipment;
}

/** The item fields copied from a previous certificate (owner decision 3). */
const COPIED_FIELDS = [
  'name',
  'manufacturer',
  'model',
  'serialNumber',
  'assetTag',
  'calibrationPoint',
  'unit',
  'resolution',
  'calibrationMethods',
  'accessories',
  'machineLocation',
  'remark',
] as const;

function text(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

/** A YYYY-MM-DD string that is a real calendar day. */
function isValidDateOnly(value: string): boolean {
  const s = value.trim();
  const parsed = parseDateStringAsLocal(s);
  return s !== '' && !Number.isNaN(parsed.getTime()) && toDateOnlyString(parsed) === s;
}

function createdAtMs(job: Job): number {
  const t = job.createdAt instanceof Date ? job.createdAt.getTime() : NaN;
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Every item with a certificate number on this customer's jobs, newest first.
 * The customer is matched by code only, never by name (Phase 44 rule).
 * Deleted, Void and Superseded jobs and the job currently open are left out.
 */
export function listPreviousCertificates(
  jobs: Job[],
  customerCode: string,
  excludeJobDocId: string | null
): PreviousCertificate[] {
  const code = text(customerCode).trim();
  if (!code) return [];

  const rows: { row: PreviousCertificate; dated: boolean; createdAt: number }[] = [];
  for (const job of jobs) {
    if (text(job.customerCode).trim() !== code) continue;
    if (job.isDeleted || job.status === 'Void' || job.status === 'Superseded') continue;
    if (excludeJobDocId !== null && job.id === excludeJobDocId) continue;

    for (const item of job.equipment ?? []) {
      const certificateNumber = text(item?.certificateNumber).trim();
      if (!certificateNumber) continue;
      const calibrationDate = text(item.calibrationDate).trim();
      rows.push({
        row: {
          key: `${job.id}::${item.id}`,
          certificateNumber,
          jobDocId: job.id,
          jobId: text(job.jobId),
          calibrationDate,
          item,
        },
        dated: isValidDateOnly(calibrationDate),
        createdAt: createdAtMs(job),
      });
    }
  }

  rows.sort((a, b) => {
    if (a.dated !== b.dated) return a.dated ? -1 : 1;
    if (a.dated && a.row.calibrationDate !== b.row.calibrationDate) {
      return a.row.calibrationDate < b.row.calibrationDate ? 1 : -1;
    }
    return b.createdAt - a.createdAt;
  });
  return rows.map((r) => r.row);
}

/** Case-insensitive "contains" on the certificate number only; order kept. */
export function filterPreviousCertificates(
  list: PreviousCertificate[],
  filterText: string
): PreviousCertificate[] {
  const q = text(filterText).trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) => c.certificateNumber.toLowerCase().includes(q));
}

/** True when any of the copied fields already holds something. */
export function itemHasDetails(item: Equipment): boolean {
  return COPIED_FIELDS.some((field) => text(item[field]).trim() !== '');
}

/**
 * A new item: `target` with the copied fields taken from `source` (a field the
 * source lacks is cleared). The target keeps its own id, no, certificate
 * number, calibration date, attachments and spreadsheet data. Never writes
 * `undefined` (Firestore rejects it).
 */
export function fillItemFromCertificate(target: Equipment, source: Equipment): Equipment {
  const next: Equipment = { ...target };
  for (const field of COPIED_FIELDS) {
    next[field] = source[field] ?? '';
  }
  next.equipmentTypeId = text(source.equipmentTypeId).trim() ? text(source.equipmentTypeId) : '';
  return next;
}
