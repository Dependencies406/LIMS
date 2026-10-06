/**
 * Job numbers (Phase 46C).
 *
 * The browser does NOT issue job numbers. Every new job's number comes from the
 * `allocateJobNumber` Cloud Function, which records it in the
 * `jobNumberAllocations` ledger in the same transaction that advances
 * `system/jobIdSettings` — so two jobs can never be given the same number, and
 * the counter moves for every user, not only admins (only admins may write
 * `system/*`).
 *
 * A number typed by hand is reserved through the same function and the same
 * ledger, so it cannot collide with an issued number, or with the same number
 * typed by someone else at the same moment.
 *
 * What stays in the browser is the preview on the New Job form
 * (`getNextJobId` in ./jobIdService), which is read-only.
 */

import { functions, httpsCallable } from './firebase';

// Twin: the request/response types in functions/src/allocateJobNumber.ts.
interface AllocateJobNumberRequest {
  jobNumber?: string;
}

interface AllocateJobNumberResponse {
  jobNumber: string;
}

/**
 * Get a job number from the server.
 *
 * - No argument: the next number from Job ID settings.
 * - A number typed by hand: that exact number, reserved for this job; rejects
 *   with `functions/already-exists` ("Job number … is already used. …") when a
 *   job or an earlier reservation already has it.
 *
 * Errors are allowed to propagate: the function's messages are written for a
 * person to read (see `jobNumberErrorMessage`). There is deliberately no retry —
 * a retry after a timeout could take a second number that is never used.
 */
export async function allocateJobNumber(typedJobNumber?: string): Promise<string> {
  // Created here, not at module load: tests that mock ./firebase without the
  // callable wiring still import this module (JobModal imports it).
  const allocate = httpsCallable<AllocateJobNumberRequest, AllocateJobNumberResponse>(
    functions,
    'allocateJobNumber'
  );
  const { data } = await allocate(typedJobNumber === undefined ? {} : { jobNumber: typedJobNumber });
  return data.jobNumber;
}

/**
 * The message to show when `allocateJobNumber` fails.
 *
 * The function's own messages are written for a person to read and are shown
 * as they are, without the " [409]"-style HTTP status the Functions SDK appends
 * (`_errorForResponse` in @firebase/functions). An error that carries only its
 * code — what the SDK reports for a network failure or an unreachable function
 * ("internal [0]"), or a timeout ("deadline-exceeded") — gets a readable
 * sentence instead.
 */
export function jobNumberErrorMessage(err: unknown): string {
  const e = err as { code?: unknown; message?: unknown } | null;
  const message = typeof e?.message === 'string' ? e.message.replace(/\s*\[\d+\]\s*$/, '').trim() : '';
  const bareCode = typeof e?.code === 'string' ? e.code.replace(/^functions\//, '') : '';
  if (!message || message === bareCode) {
    return 'Could not get a job number from the server. Please try again.';
  }
  return message;
}
