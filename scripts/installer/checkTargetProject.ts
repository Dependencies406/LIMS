/**
 * Phase 98B1 - read-only check of the Firebase project a new lab copy will use.
 *
 * Usage (PowerShell, from the main folder):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\key.json"
 *   npx tsx scripts/installer/checkTargetProject.ts
 *
 * Prints ONE line of JSON on stdout:
 *   {"projectId":..., "authHasUsers":true|false, "firestore":"ok"|"error",
 *    "firestoreError":string|null, "topCollections":[up to 10 names]}
 * or {"error":"..."} when the check cannot run. (Usage case: stderr only.)
 *
 * Exit codes: 0 check done (read the JSON) · 1 refused / key unreadable ·
 *             2 usage (GOOGLE_APPLICATION_CREDENTIALS not set) · 3 check failed.
 *
 * Writes nothing anywhere. Reads only the key's project_id field (the key's
 * other fields are used by firebase-admin itself, never printed). The project
 * "scs-lims" is refused BEFORE initializeApp, so no network call is made for it.
 */

// Modular firebase-admin API (the namespaced API breaks on firebase-admin 14;
// pattern from scripts/seedEmailSettings.ts).
import { readFileSync } from 'node:fs';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const REFUSED_PROJECT = 'scs-lims';
const MAX_COLLECTIONS = 10;
const USAGE =
  'Usage: $env:GOOGLE_APPLICATION_CREDENTIALS="<key file>"; npx tsx scripts/installer/checkTargetProject.ts';

/**
 * What main() decided. main() RETURNS an outcome at every stop and prints
 * nothing itself; finish() is the only place that writes stdout and exits, so
 * no statement of main() can run after an answer is printed.
 */
type Outcome =
  | { kind: 'usage' }
  | { kind: 'answer'; code: 0 | 1 | 3; payload: Record<string, unknown> };

function answer(code: 0 | 1 | 3, payload: Record<string, unknown>): Outcome {
  return { kind: 'answer', code, payload };
}

function finish(outcome: Outcome): void {
  if (outcome.kind === 'usage') {
    console.error(USAGE);
    process.exit(2);
  }
  // Exactly one JSON line; exit only after it is flushed (firebase-admin may
  // hold open handles that would otherwise keep the process alive).
  process.stdout.write(`${JSON.stringify(outcome.payload)}\n`, () => process.exit(outcome.code));
}

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function isRefused(projectId: string): boolean {
  return projectId.trim().toLowerCase() === REFUSED_PROJECT;
}

/** project_id from the key file only (seedEmailSettings.ts:60-71 pattern, key-only). */
function projectIdFromKey(keyPath: string): string | undefined {
  try {
    const projectId = (JSON.parse(readFileSync(keyPath, 'utf8').replace(/^\uFEFF/, '')) as {
      project_id?: unknown;
    }).project_id;
    return typeof projectId === 'string' && projectId.trim() !== '' ? projectId.trim() : undefined;
  } catch {
    return undefined;
  }
}

async function main(): Promise<Outcome> {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    return { kind: 'usage' };
  }

  const projectId = projectIdFromKey(keyPath);
  if (projectId === undefined) {
    return answer(1, { error: 'key file unreadable or has no project_id' });
  }
  if (isRefused(projectId)) {
    return answer(1, { error: 'refused: scs-lims' });
  }
  // firebase-admin may also read these; they must agree with the key.
  for (const name of ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT'] as const) {
    const value = process.env[name];
    if (value && (isRefused(value) || value.trim() !== projectId)) {
      return answer(1, { error: `refused: ${name} is set to a different project` });
    }
  }

  // Only reached when every refusal above has passed.
  if (!getApps().length) {
    initializeApp({ credential: applicationDefault(), projectId });
  }

  let authHasUsers: boolean;
  try {
    const page = await getAuth().listUsers(1);
    authHasUsers = page.users.length > 0;
  } catch (err) {
    return answer(3, {
      error:
        `Authentication could not be read: ${messageOf(err)}` +
        ' (if Authentication is not set up yet, open Authentication in the Firebase console and click Get started)',
    });
  }

  let firestore: 'ok' | 'error' = 'ok';
  let firestoreError: string | null = null;
  let topCollections: string[] = [];
  try {
    const collections = await getFirestore().listCollections();
    topCollections = collections.slice(0, MAX_COLLECTIONS).map((c) => c.id);
  } catch (err) {
    firestore = 'error';
    firestoreError = messageOf(err);
  }

  return answer(0, { projectId, authHasUsers, firestore, firestoreError, topCollections });
}

main()
  .catch((err: unknown): Outcome => answer(3, { error: `check failed: ${messageOf(err)}` }))
  .then(finish);
