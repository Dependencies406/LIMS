/**
 * Customer portal codes (Phase 46B-1).
 *
 * Staff issue one code per company from the customer page and send it to the
 * customer themselves. The customer types it into the public service-request
 * form (Phase 46B-2), which calls `lookupCustomerByPortalCode` — a public Cloud
 * Function that returns that one customer and a trimmed list of their jobs.
 * The instrument list is then built here with the same `buildEquipmentRows`
 * the staff customer page uses, so the due-date logic stays in one place.
 */

import type { Job } from '../types';
import {
  db,
  collection,
  doc,
  query,
  where,
  getDocs,
  updateDoc,
  deleteField,
  serverTimestamp,
  functions,
  httpsCallable,
} from './firebase';
import { buildEquipmentRows, type CustomerEquipmentRow } from './customerEquipmentHistory';
import { generatePortalCode } from '../utils/portalCode';

const CUSTOMERS_COLLECTION = 'customers';

/** A clash needs two identical 10-character codes out of ~10^15; a few attempts is already generous. */
const MAX_ISSUE_ATTEMPTS = 5;

// Twin: the response types in functions/src/customerPortal.ts.

export interface PortalCustomer {
  customerCode: string;
  name: string;
  address: string;
  contact: string;
  email: string;
  phone: string;
}

interface PortalEquipmentItem {
  name: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  calibrationDate: string;
  certificateNumber: string;
}

interface PortalJob {
  id: string;
  jobId: string;
  status: string;
  customerCode: string;
  customerName: string;
  certificateNumber: string;
  createdAtMs: number | null;
  equipment: PortalEquipmentItem[];
}

interface LookupResponse {
  customer: PortalCustomer;
  jobs: PortalJob[];
}

export interface PortalLookupResult {
  customer: PortalCustomer;
  /** The customer's instruments: latest calibration per instrument only. */
  rows: CustomerEquipmentRow[];
}

/**
 * Only the fields buildEquipmentRows reads (customerEquipmentHistory.ts:149-198).
 * The function never sends the rest of a job, so the cast is to that subset.
 */
function toJob(job: PortalJob): Job {
  return {
    id: job.id,
    jobId: job.jobId,
    status: job.status,
    customerCode: job.customerCode,
    customerName: job.customerName,
    certificateNumber: job.certificateNumber,
    // Same fallback as firestoreToDate(), which the staff page's jobs go through.
    createdAt: job.createdAtMs === null ? new Date() : new Date(job.createdAtMs),
    equipment: job.equipment,
  } as unknown as Job;
}

/**
 * Look a customer up by the code they typed (any case, with or without the
 * dash — the function normalises it). Rejects with the callable's
 * `functions/not-found` error when the code does not open a customer.
 */
export async function lookupCustomerByPortalCode(input: string): Promise<PortalLookupResult> {
  const lookup = httpsCallable<{ code: string }, LookupResponse>(functions, 'lookupCustomerByPortalCode');
  const { data } = await lookup({ code: input });
  const { customer } = data;
  const rows = buildEquipmentRows(data.jobs.map(toJob), new Date(), { completedOnly: true }).filter(
    (r) => r.isLatest && r.customerCode === customer.customerCode
  );
  return { customer, rows };
}

/**
 * Give the customer a new code. Any previous code stops working at once,
 * because the field is overwritten. Returns the new (normalised) code.
 */
export async function issuePortalCode(customerDocId: string): Promise<string> {
  for (let attempt = 0; attempt < MAX_ISSUE_ATTEMPTS; attempt++) {
    const code = generatePortalCode((n) => crypto.getRandomValues(new Uint8Array(n)));
    // Taken by ANY customer, this one included, means draw again — so a reissue
    // always changes the code, and the lookup never sees two holders.
    const holders = await getDocs(
      query(collection(db, CUSTOMERS_COLLECTION), where('portalCode', '==', code))
    );
    if (!holders.empty) continue;

    await updateDoc(doc(db, CUSTOMERS_COLLECTION, customerDocId), {
      portalCode: code,
      portalCodeIssuedAt: serverTimestamp(),
    });
    return code;
  }
  throw new Error('Could not issue a unique portal code. Please try again.');
}

/** Remove the customer's code; it stops working at once. */
export async function removePortalCode(customerDocId: string): Promise<void> {
  await updateDoc(doc(db, CUSTOMERS_COLLECTION, customerDocId), {
    portalCode: deleteField(),
    portalCodeIssuedAt: deleteField(),
  });
}
