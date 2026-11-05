/**
 * Plans and applies removing "(...)" after a Job.equipment[] item's Serial No.
 * (owner request 2026-11-04): "UTM-1 (Force)" → "UTM-1". Pure logic, no I/O —
 * this is what scripts/fixSerialBrackets.ts calls after fetching data from
 * Firestore.
 *
 * Only a clean bracket group (or several) at the END is removed. Anything
 * else with a bracket in it is listed for a person to look at, never guessed,
 * and a Serial No. is never made empty.
 */

export interface SerialItemLike {
  id?: unknown;
  name?: unknown;
  serialNumber?: unknown;
  [key: string]: unknown;
}

export interface SerialJobLike {
  /** Firestore document id */
  id: string;
  /** Job number shown in the app, e.g. "J-001" */
  jobId?: unknown;
  equipment: SerialItemLike[];
}

export type SerialCheck =
  | { kind: 'ok' }
  | { kind: 'fix'; after: string }
  | { kind: 'manual'; reason: string };

export interface SerialFix {
  jobDocId: string;
  jobId: string;
  /** Index within Job.equipment[] */
  index: number;
  itemId: string;
  itemName: string;
  before: string;
  after: string;
}

export interface SerialManual {
  jobDocId: string;
  jobId: string;
  index: number;
  itemId: string;
  itemName: string;
  before: string;
  reason: string;
}

export interface SerialFixPlan {
  totalJobs: number;
  totalItems: number;
  fixes: SerialFix[];
  manual: SerialManual[];
}

const TRAILING_GROUP = /\s*\([^()]*\)\s*$/;

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** What to do with one Serial No. */
export function checkSerial(serial: string): SerialCheck {
  if (!serial.includes('(') && !serial.includes(')')) return { kind: 'ok' };
  const original = serial.trim();
  let s = original;
  while (TRAILING_GROUP.test(s)) s = s.replace(TRAILING_GROUP, '');
  s = s.trim();
  if (s === original) return { kind: 'manual', reason: 'brackets are not a (...) group at the end' };
  if (s.includes('(') || s.includes(')')) return { kind: 'manual', reason: 'brackets left after removing the end group' };
  if (s === '') return { kind: 'manual', reason: 'removing the brackets would leave the Serial No. empty' };
  return { kind: 'fix', after: s };
}

/** Scans jobs and decides which items change. Never mutates its input. */
export function planSerialBracketFix(jobs: SerialJobLike[]): SerialFixPlan {
  const plan: SerialFixPlan = { totalJobs: jobs.length, totalItems: 0, fixes: [], manual: [] };
  for (const job of jobs) {
    job.equipment.forEach((item, index) => {
      plan.totalItems += 1;
      if (typeof item?.serialNumber !== 'string') return;
      const result = checkSerial(item.serialNumber);
      if (result.kind === 'ok') return;
      const base = {
        jobDocId: job.id,
        jobId: str(job.jobId),
        index,
        itemId: str(item.id),
        itemName: str(item.name),
        before: item.serialNumber,
      };
      if (result.kind === 'fix') plan.fixes.push({ ...base, after: result.after });
      else plan.manual.push({ ...base, reason: result.reason });
    });
  }
  return plan;
}

/**
 * The job's equipment array with the planned Serial Nos. changed and every
 * other field and item kept as it is. `fixes` are the fixes of THIS job.
 * Throws if an item no longer has the Serial No. the plan was made from.
 */
export function applySerialFixes(equipment: SerialItemLike[], fixes: SerialFix[]): SerialItemLike[] {
  const next = [...equipment];
  for (const fix of fixes) {
    const item = equipment[fix.index];
    if (!item || item.serialNumber !== fix.before) {
      throw new Error(`Item ${fix.index + 1} of job ${fix.jobId || fix.jobDocId} changed since the list was made`);
    }
    next[fix.index] = { ...item, serialNumber: fix.after };
  }
  return next;
}
