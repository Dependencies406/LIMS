/**
 * lookupCustomerByPortalCode Cloud Function (Phase 46B-1)
 *
 * The public service-request form is moving off reading the whole `customers`
 * collection (Phase 46B-2 then locks that rule). Instead a customer types their
 * company's portal code, and this function returns that ONE customer's contact
 * details and a trimmed list of their jobs. The browser builds the instrument
 * list from the jobs with the existing `buildEquipmentRows`
 * (src/services/customerEquipmentHistory.ts), so the due-date logic stays in
 * one place.
 *
 * PUBLIC BY DESIGN: there is deliberately NO auth check. The caller is a
 * customer on the unauthenticated form. The only gate is an exact match on an
 * active customer's code, so this function must never return data on anything
 * less:
 *   - Every miss is the SAME `not-found` error with the same message — a
 *     malformed code, no match, two customers sharing a code, or an inactive
 *     customer. The caller can never tell which.
 *   - The response is built field by field from an allow-list. Never spread a
 *     document here: a job carries prices, notes, signatures, attachments and
 *     staff names that a customer must not receive.
 *   - The code itself is never logged.
 *
 * Called from `src/services/customerPortalService.ts`.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { normalizePortalCode } from './portalCode';

const CUSTOMERS_COLLECTION = 'customers';
const JOBS_COLLECTION = 'jobs';

/** Longest input looked at. A formatted code is 11 characters; anything far longer cannot be one. */
const MAX_INPUT_LENGTH = 64;

/** The one answer for every code that does not open exactly one active customer. */
const notFound = () => new HttpsError('not-found', 'Company code not recognised.');

// -------------------------------------------------------------------
// Types — the exact response shape. Twin: the types in
// src/services/customerPortalService.ts.
// -------------------------------------------------------------------

export interface LookupCustomerByPortalCodeRequest {
  code: string;
}

export interface PortalCustomer {
  customerCode: string;
  name: string;
  address: string;
  contact: string;
  email: string;
  phone: string;
}

export interface PortalEquipmentItem {
  name: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  /** 'YYYY-MM-DD' as stored on the job item; '' when missing. */
  calibrationDate: string;
  certificateNumber: string;
}

export interface PortalJob {
  /** Firestore document id of the job. */
  id: string;
  jobId: string;
  status: string;
  customerCode: string;
  customerName: string;
  certificateNumber: string;
  /** Job `createdAt` in epoch ms; null where the app would fall back to "now". */
  createdAtMs: number | null;
  equipment: PortalEquipmentItem[];
}

export interface LookupCustomerByPortalCodeResult {
  customer: PortalCustomer;
  jobs: PortalJob[];
}

// -------------------------------------------------------------------
// Field readers
// -------------------------------------------------------------------

/** A string field, or '' for anything else — what buildEquipmentRows' own `str()` does with it. */
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * Epoch ms for a job's `createdAt`, mirroring `firestoreToDate`
 * (src/utils/dateUtils.ts) branch for branch. null is every case where
 * `firestoreToDate` returns its fallback; the client applies the same
 * fallback, so the instrument list orders exactly as on the staff page.
 */
function toMillis(value: unknown): number | null {
  if (!value) return null;
  if (typeof (value as { toDate?: unknown }).toDate === 'function') {
    const ms = (value as { toDate: () => Date }).toDate().getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  const ms = new Date(value as string | number).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function toEquipmentItem(item: unknown): PortalEquipmentItem {
  const i = item !== null && typeof item === 'object' ? (item as Record<string, unknown>) : {};
  return {
    name: str(i.name),
    manufacturer: str(i.manufacturer),
    model: str(i.model),
    serialNumber: str(i.serialNumber),
    calibrationDate: str(i.calibrationDate),
    certificateNumber: str(i.certificateNumber),
  };
}

function toPortalJob(id: string, data: Record<string, unknown>): PortalJob {
  return {
    id,
    jobId: str(data.jobId),
    status: str(data.status),
    customerCode: str(data.customerCode),
    customerName: str(data.customerName),
    certificateNumber: str(data.certificateNumber),
    createdAtMs: toMillis(data.createdAt),
    equipment: Array.isArray(data.equipment) ? data.equipment.map(toEquipmentItem) : [],
  };
}

/** Error text for the log with the code cut out, in case a driver message ever echoes a query value. */
function redact(message: string, code: string): string {
  return message.split(code).join('[code]');
}

// -------------------------------------------------------------------
// Cloud Function
// -------------------------------------------------------------------

export const lookupCustomerByPortalCode = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // Public by design — see the header. No request.auth check.
  },
  async (request): Promise<LookupCustomerByPortalCodeResult> => {
    // ── Normalise ─────────────────────────────────────────────────
    const raw = (request.data as Partial<LookupCustomerByPortalCodeRequest> | null | undefined)?.code;
    const code =
      typeof raw === 'string' && raw.length <= MAX_INPUT_LENGTH ? normalizePortalCode(raw) : null;
    if (!code) {
      logger.info('Portal code lookup', { outcome: 'not-found', reason: 'malformed' });
      throw notFound();
    }

    if (!getApps().length) initializeApp();
    const db = getFirestore();

    try {
      // ── The customer: exactly one, and active ─────────────────────
      // limit(2), not 1: two customers holding the same code is a data error,
      // and answering with either one could hand a customer someone else's data.
      const customerSnap = await db
        .collection(CUSTOMERS_COLLECTION)
        .where('portalCode', '==', code)
        .limit(2)
        .get();

      if (customerSnap.size !== 1) {
        if (customerSnap.size > 1) {
          // Staff must fix this: issue a new code for either customer.
          logger.warn('Portal code lookup: the same code is held by more than one customer', {
            outcome: 'not-found',
            reason: 'duplicate',
            customerCodes: customerSnap.docs.map((d) => d.id),
          });
        } else {
          logger.info('Portal code lookup', { outcome: 'not-found', reason: 'no-match' });
        }
        throw notFound();
      }

      const customerDoc = customerSnap.docs[0];
      const c = customerDoc.data();
      // Re-check the match itself rather than trusting the query alone.
      // App fix 11 (2026-12-16): a customer in the Recycle Bin (isDeleted) is not found either.
      if (c.portalCode !== code || c.isActive === false || c.isDeleted === true) {
        logger.info('Portal code lookup', {
          outcome: 'not-found',
          reason: c.isActive === false ? 'inactive' : c.isDeleted === true ? 'deleted' : 'mismatch',
        });
        throw notFound();
      }

      // The document id IS the customer code: customer documents do not store
      // a `customerCode` field (customerService.ts:47, CustomerModal.tsx:112-115).
      const customerCode = customerDoc.id;

      // ── That customer's jobs ──────────────────────────────────────
      const jobsSnap = await db.collection(JOBS_COLLECTION).where('customerCode', '==', customerCode).get();
      const jobs = jobsSnap.docs
        .filter((d) => {
          const j = d.data();
          return !j.isDeleted && j.status !== 'Void' && j.status !== 'Superseded';
        })
        .map((d) => toPortalJob(d.id, d.data()));

      logger.info('Portal code lookup', { outcome: 'found', customerCode, jobs: jobs.length });

      return {
        customer: {
          customerCode,
          name: str(c.name),
          address: str(c.address),
          contact: str(c.contact),
          email: str(c.email),
          phone: str(c.phone),
        },
        jobs,
      };
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      logger.error('Portal code lookup failed', {
        error: redact(error instanceof Error ? error.message : String(error), code),
      });
      throw new HttpsError('internal', 'The lookup failed. Please try again later.');
    }
  }
);
