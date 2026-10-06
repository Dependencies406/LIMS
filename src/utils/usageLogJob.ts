/**
 * Usage log ↔ job link rules (Phase 45E). Pure — no Firebase.
 *
 * A usage log stores a denormalised copy of the job it was used for, so the
 * log keeps showing the job number, title and customer even if the job changes.
 */
import type { UsageLog } from '../types';

/** Jobs that cannot be picked for a usage log. Completed jobs stay selectable. */
const EXCLUDED_STATUSES = new Set(['Void', 'Superseded']);

/** Drops deleted, Void and Superseded jobs. Keeps the original order. */
export function selectableJobs<T extends { isDeleted?: boolean; status: string }>(jobs: T[]): T[] {
  return jobs.filter((j) => !j.isDeleted && !EXCLUDED_STATUSES.has(j.status));
}

export interface LinkedJobFields {
  linkedJobId: string;
  linkedJobRef: string;
  linkedJobTitle: string;
  linkedCustomerName: string;
}

/** The usage-log fields that record which job the equipment was used for. */
export function linkedJobFields(job: {
  id: string;
  jobId: string;
  title: string;
  customerName?: string;
}): LinkedJobFields {
  return {
    linkedJobId: job.id,
    linkedJobRef: job.jobId,
    linkedJobTitle: job.title,
    linkedCustomerName: job.customerName ?? '',
  };
}

/**
 * Display lines for a log's job: [job number, title, customer], empty parts
 * dropped. [] when the log has no job (older logs), so callers show '—'.
 */
export function linkedJobLines(
  log: Pick<UsageLog, 'linkedJobId' | 'linkedJobRef' | 'linkedJobTitle' | 'linkedCustomerName'>
): string[] {
  const ref = log.linkedJobRef || log.linkedJobId;
  if (!ref) return [];
  return [ref, log.linkedJobTitle, log.linkedCustomerName].filter(
    (s): s is string => typeof s === 'string' && s.trim() !== ''
  );
}
