import type { Customer, Job } from '../types';

/**
 * Phase 70B — what the Job form's Contact Person / Email pop-ups offer, and the
 * Accessories "after the last comma" rule.
 *
 * Contact / Email (R5): only this customer's own values — the customer record
 * with that code and earlier jobs with that code. Never another customer's,
 * never a job saved without a customer code. Pure: no Firestore here.
 */

type CustomerSource = Pick<Customer, 'customerCode' | 'contact' | 'email'>;
type JobSource = Pick<Job, 'customerCode' | 'customerContact' | 'customerEmail' | 'createdAt'>;

const trimmed = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Trimmed, empties dropped, one per spelling ignoring case (the first seen), sorted A–Z. */
function distinctSorted(values: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const t = trimmed(v);
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out.sort((a, b) => a.localeCompare(b));
}

function ownRecords(code: string, customers: ReadonlyArray<CustomerSource>): CustomerSource[] {
  return customers.filter((c) => trimmed(c?.customerCode) === code);
}

function ownJobs<J extends Pick<Job, 'customerCode'>>(code: string, jobs: ReadonlyArray<J>): J[] {
  return jobs.filter((j) => trimmed(j?.customerCode) === code);
}

/** Contact Person names of this customer: the record's contact, then its jobs' contacts. */
export function contactChoices(
  customerCode: string,
  customers: ReadonlyArray<CustomerSource>,
  jobs: ReadonlyArray<JobSource>
): string[] {
  const code = trimmed(customerCode);
  if (!code) return [];
  return distinctSorted([
    ...ownRecords(code, customers).map((c) => c.contact),
    ...ownJobs(code, jobs).map((j) => j.customerContact),
  ]);
}

/** Email addresses of this customer: the record's email, then its jobs' emails. */
export function emailChoices(
  customerCode: string,
  customers: ReadonlyArray<CustomerSource>,
  jobs: ReadonlyArray<JobSource>
): string[] {
  const code = trimmed(customerCode);
  if (!code) return [];
  return distinctSorted([
    ...ownRecords(code, customers).map((c) => c.email),
    ...ownJobs(code, jobs).map((j) => j.customerEmail),
  ]);
}

/** Milliseconds of a createdAt (Date, Firestore-like, string or number); -Infinity when unknown. */
function timeOf(v: unknown): number {
  let t = NaN;
  if (v instanceof Date) t = v.getTime();
  else if (typeof v === 'string' || typeof v === 'number') t = new Date(v).getTime();
  else if (v && typeof (v as { toDate?: unknown }).toDate === 'function') {
    const d = (v as { toDate: () => unknown }).toDate();
    if (d instanceof Date) t = d.getTime();
  }
  return Number.isFinite(t) ? t : -Infinity;
}

/**
 * The Email that goes with a picked Contact Person (R15): the email of the
 * NEWEST job of this customer whose contact matches (ignoring case and outer
 * spaces) and that has an email; else the customer record's email when the
 * record's contact matches; else ''.
 */
export function emailForContact(
  contact: string,
  customerCode: string,
  customers: ReadonlyArray<CustomerSource>,
  jobs: ReadonlyArray<JobSource>
): string {
  const code = trimmed(customerCode);
  const want = trimmed(contact).toLowerCase();
  if (!code || !want) return '';

  let best = '';
  let bestTime = -Infinity;
  let found = false;
  for (const j of ownJobs(code, jobs)) {
    if (trimmed(j.customerContact).toLowerCase() !== want) continue;
    const email = trimmed(j.customerEmail);
    if (!email) continue;
    const t = timeOf(j.createdAt);
    // Ties keep the first seen (getAllJobs is ordered newest first).
    if (!found || t > bestTime) {
      best = email;
      bestTime = t;
      found = true;
    }
  }
  if (found) return best;

  for (const c of ownRecords(code, customers)) {
    if (trimmed(c.contact).toLowerCase() !== want) continue;
    const email = trimmed(c.email);
    if (email) return email;
  }
  return '';
}

/** Accessories: the text after the LAST comma (the whole box when there is none), trimmed. */
export function lastPartQuery(value: string): string {
  const v = value ?? '';
  return v.slice(v.lastIndexOf(',') + 1).trim();
}

/**
 * Accessories pick (R13 revised): the part after the last comma is replaced by
 * the picked item, joined with ", ". Text before the last comma is never
 * changed. The picked item's own line breaks become spaces, so a pick never
 * inserts a line break.
 */
export function replaceLastPart(value: string, picked: string): string {
  const item = picked.replace(/\s*[\r\n]+\s*/g, ' ').trim();
  const v = value ?? '';
  const i = v.lastIndexOf(',');
  if (i < 0) return item;
  return `${v.slice(0, i)}, ${item}`;
}
