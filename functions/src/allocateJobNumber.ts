/**
 * allocateJobNumber Cloud Function (Phase 46C)
 *
 * Every new job number is issued here, on the server, the way certificate
 * numbers are (ADR-019, `./allocateCertificateNumber`). Before this phase the
 * browser read `system/jobIdSettings`, saved the job, and then advanced the
 * counter itself — but `firestore.rules` lets only admins write `system/*`, so
 * for everyone else the counter never moved and every job got the same number.
 * The Admin SDK used here bypasses the rules, so `system/jobIdSettings` stays
 * admin-write-only for configuration while any signed-in user gets a number.
 *
 * **Any authenticated user may call this.** There is deliberately no role or
 * permission check: taking a job number is clerical, like taking a certificate
 * number (ADR-019 D2).
 *
 * Two kinds of call:
 *   - no `jobNumber`  → issue the next number from `system/jobIdSettings`;
 *   - `jobNumber`     → reserve exactly that number, typed by hand on the New
 *                       Job form, or refuse it if it is already used.
 * Both go through the `jobNumberAllocations` ledger, whose document id is the
 * number itself and is written with `create()`. That is what makes a duplicate
 * impossible rather than unlikely: two reservations of one number — two auto
 * calls, two people typing the same number, or one of each at the same moment —
 * cannot both succeed, because the database refuses the second ledger row.
 *
 * A number that is reserved but never used (the save failed) stays in the
 * ledger and is never issued again; it is a gap, as with certificate numbers
 * (ADR-019 D6).
 *
 * Called from `src/services/jobNumberService.ts`.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import {
  getFirestore,
  FieldValue,
  type DocumentReference,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
import {
  MAX_JOB_SEQUENCE,
  formatJobNumber,
  isValidLedgerId,
  jobNumberLedgerId,
  startPoint,
} from './jobNumberMath';

const SETTINGS_DOC = 'system/jobIdSettings';
const ALLOCATIONS_COLLECTION = 'jobNumberAllocations';
const JOBS_COLLECTION = 'jobs';

/** How many consecutive numbers one call will look at before giving up. */
const MAX_TRIES = 50;

const NOT_SET_UP_MESSAGE =
  'Job number settings are not set up. An admin must save Job ID settings in Settings.';

// -------------------------------------------------------------------
// Types
// -------------------------------------------------------------------

export interface AllocateJobNumberRequest {
  /**
   * A number typed by hand, to reserve exactly that number. Omit it to be
   * issued the next number.
   */
  jobNumber?: string;
}

export interface AllocateJobNumberResult {
  jobNumber: string;
}

/** `system/jobIdSettings` once checked (src/types JobIdSettings). */
interface JobIdSettingsDoc {
  organizationPrefix: string;
  jobTypePrefix: string;
  currentYear: number;
  currentSequence: number;
  yearlyReset: boolean;
}

// -------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------

const isNonBlankString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

/**
 * The settings, or null if any field is missing or unusable. Prefixes are used
 * exactly as stored (the browser preview formats them the same way). The year
 * must be four digits — a two-digit year would make the yearly-reset test true
 * on every call, as for certificate numbers. The sequence may be above 999: the
 * search below turns that into "used up" rather than "not set up".
 */
function readSettings(data: Record<string, unknown> | undefined): JobIdSettingsDoc | null {
  if (!data) return null;
  const { organizationPrefix, jobTypePrefix, currentYear, currentSequence, yearlyReset } = data;
  if (!isNonBlankString(organizationPrefix) || !isNonBlankString(jobTypePrefix)) return null;
  if (typeof currentYear !== 'number' || !Number.isInteger(currentYear) || currentYear < 2000 || currentYear > 2100) {
    return null;
  }
  if (typeof currentSequence !== 'number' || !Number.isInteger(currentSequence) || currentSequence < 1) return null;
  if (typeof yearlyReset !== 'boolean') return null;
  return { organizationPrefix, jobTypePrefix, currentYear, currentSequence, yearlyReset };
}

/**
 * Whether `jobNumber` is already used: it has a ledger row, or a job carries it
 * (numbers typed by hand before this phase, and every job made before this
 * phase, have no ledger row). Both reads are inside the caller's transaction.
 */
async function isTaken(
  db: Firestore,
  transaction: Transaction,
  ledgerRef: DocumentReference,
  jobNumber: string
): Promise<boolean> {
  const ledgerSnap = await transaction.get(ledgerRef);
  if (ledgerSnap.exists) return true;
  const jobsSnap = await transaction.get(
    db.collection(JOBS_COLLECTION).where('jobId', '==', jobNumber).limit(1)
  );
  return !jobsSnap.empty;
}

const alreadyUsed = (jobNumber: string) =>
  new HttpsError(
    'already-exists',
    `Job number ${jobNumber} is already used. Clear the box to get the next number automatically.`
  );

// -------------------------------------------------------------------
// Cloud Function
// -------------------------------------------------------------------

export const allocateJobNumber = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // Allow browser CORS preflight; auth is still enforced inside via request.auth
  },
  async (request): Promise<AllocateJobNumberResult> => {
    // ── Auth guard ────────────────────────────────────────────────
    // Authentication is the ONLY gate. No role, no permission (ADR-019 D2).
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be logged in to get a job number.');
    }
    const uid = request.auth.uid;

    // ── Argument ──────────────────────────────────────────────────
    const raw = ((request.data ?? {}) as Partial<AllocateJobNumberRequest>).jobNumber;
    let typed: string | null = null;
    if (raw !== undefined && raw !== null) {
      if (typeof raw !== 'string' || raw.trim() === '') {
        throw new HttpsError('invalid-argument', 'jobNumber must be a non-blank string when given.');
      }
      typed = raw.trim();
      if (!isValidLedgerId(jobNumberLedgerId(typed))) {
        throw new HttpsError(
          'invalid-argument',
          `"${typed}" cannot be used as a job number. Type a different number, or clear the box ` +
            'to get the next number automatically.'
        );
      }
    }

    // ── Init Firebase Admin ───────────────────────────────────────
    if (!getApps().length) initializeApp();
    const db = getFirestore();
    const settingsRef = db.doc(SETTINGS_DOC);

    let issued: { jobNumber: string; year?: number; sequence?: number };
    try {
      issued = await db.runTransaction(async (transaction) => {
        // ── A number typed by hand: reserve exactly it ────────────
        if (typed !== null) {
          const ledgerRef = db.collection(ALLOCATIONS_COLLECTION).doc(jobNumberLedgerId(typed));
          if (await isTaken(db, transaction, ledgerRef, typed)) {
            throw alreadyUsed(typed);
          }
          // create(), not set(): refused by the database if the row exists.
          transaction.create(ledgerRef, {
            jobNumber: typed,
            typedByHand: true,
            allocatedBy: uid,
            allocatedAt: FieldValue.serverTimestamp(),
          });
          return { jobNumber: typed };
        }

        // ── The next number from the settings ─────────────────────
        // ---- READS (all reads must precede all writes) ----
        const settingsSnap = await transaction.get(settingsRef);
        const settings = readSettings(settingsSnap.data());
        if (!settings) {
          throw new HttpsError('failed-precondition', NOT_SET_UP_MESSAGE);
        }

        const start = startPoint(settings, new Date());
        for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
          const sequence = start.sequence + attempt;
          if (sequence > MAX_JOB_SEQUENCE) {
            throw new HttpsError(
              'resource-exhausted',
              `Job numbers for this year are used up (${MAX_JOB_SEQUENCE}). An admin must adjust Job ID settings.`
            );
          }

          const jobNumber = formatJobNumber({
            organizationPrefix: settings.organizationPrefix,
            jobTypePrefix: settings.jobTypePrefix,
            year: start.year,
            sequence,
          });
          const ledgerId = jobNumberLedgerId(jobNumber);
          if (!isValidLedgerId(ledgerId)) {
            throw new HttpsError(
              'failed-precondition',
              `Job ID settings produce "${jobNumber}", which cannot be recorded as a job number. ` +
                'An admin must check the prefixes in Job ID settings.'
            );
          }
          const ledgerRef = db.collection(ALLOCATIONS_COLLECTION).doc(ledgerId);

          if (await isTaken(db, transaction, ledgerRef, jobNumber)) continue;

          // ---- WRITES ----
          // The ledger row is a create(): the database refuses it if the id
          // already exists, and the whole transaction aborts.
          transaction.create(ledgerRef, {
            jobNumber,
            year: start.year,
            sequence,
            allocatedBy: uid,
            allocatedAt: FieldValue.serverTimestamp(),
          });
          // currentSequence is the NEXT number to use.
          transaction.update(settingsRef, { currentYear: start.year, currentSequence: sequence + 1 });
          return { jobNumber, year: start.year, sequence };
        }

        throw new HttpsError(
          'resource-exhausted',
          `None of the ${MAX_TRIES} job numbers from ${formatJobNumber({
            organizationPrefix: settings.organizationPrefix,
            jobTypePrefix: settings.jobTypePrefix,
            year: start.year,
            sequence: start.sequence,
          })} is free. An admin must adjust Job ID settings.`
        );
      });
    } catch (error: any) {
      // Our own guards go through untouched.
      if (error instanceof HttpsError) {
        throw error;
      }
      // gRPC ALREADY_EXISTS (6) — the ledger refused a duplicate id.
      if (error?.code === 6 || /ALREADY_EXISTS/i.test(String(error?.message))) {
        logger.error('Job number allocation collided with an existing ledger entry', {
          uid,
          typed,
          error: String(error?.message),
        });
        if (typed !== null) throw alreadyUsed(typed);
        throw new HttpsError(
          'aborted',
          'Another job number was being issued at the same moment. No number was issued — please save again.'
        );
      }
      // gRPC ABORTED (10) — still contended after the SDK's own retries.
      if (error?.code === 10) {
        logger.warn('Job number allocation gave up under contention', {
          uid,
          typed,
          error: String(error?.message),
        });
        throw new HttpsError(
          'aborted',
          'Many job numbers were being issued at the same moment. No number was issued — please save again.'
        );
      }
      logger.error('Job number allocation failed', {
        uid,
        typed,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new HttpsError('internal', 'Failed to allocate a job number.');
    }

    logger.info(`Issued job number ${issued.jobNumber} to ${uid}`, {
      uid,
      jobNumber: issued.jobNumber,
      typedByHand: typed !== null,
      ...(issued.sequence !== undefined ? { year: issued.year, sequence: issued.sequence } : {}),
    });

    return { jobNumber: issued.jobNumber };
  }
);
