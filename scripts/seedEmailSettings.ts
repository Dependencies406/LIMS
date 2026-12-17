/**
 * Writes the FIRST `system/emailSettings` document: the sender e-mail and the
 * system name used in every e-mail the Cloud Functions send (Phase 98A1).
 *
 * Why a script: the functions have no built-in sender (owner ruling E2,
 * Phase 98A). Before the 98A functions are deployed, the owner runs this once
 * so sign-in codes keep going out. Order at the end of the series:
 * seed script → functions → rules → hosting. After that, admins change the
 * setting in Settings (updateEmailSettings function), not here.
 *
 * Behaviour:
 *   - Without --write it is a DRY RUN: prints the project id, the document
 *     path, whether the document exists, and what it would write. Writes nothing.
 *   - With --write: refuses (exit 1, writes nothing) if the document already
 *     exists; otherwise create()s senderEmail, systemName, updatedAt (server
 *     time), updatedBy 'seed-script'. No lastTestedAt: nothing was tested.
 *   - Sends no e-mail and touches no other document.
 *   - Exit 1 with a usage line if --sender or --name is missing or invalid
 *     (same rules as the functions: ../functions/src/emailSettingsRules).
 *
 * Usage (PowerShell):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="<path to key>"; npx tsx scripts/seedEmailSettings.ts --sender <a> --name "<n>"
 *   ...then the same command with --write added.
 *
 * Requires a Firebase service-account key with Firestore write access,
 * referenced via GOOGLE_APPLICATION_CREDENTIALS. Never paste that key's
 * contents into chat, a commit, or anywhere else — point the env var at a
 * local file only. Only the key's project_id is read from it here.
 */

// Modular firebase-admin API (the namespaced API breaks on firebase-admin 14;
// see scripts/reportCertificateNumberConfigs.ts).
import { readFileSync } from 'node:fs';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import {
  EMAIL_SETTINGS_DOC,
  normalizeSenderEmail,
  normalizeSystemName,
} from '../functions/src/emailSettingsRules';

const USAGE =
  'Usage: npx tsx scripts/seedEmailSettings.ts --sender <address> --name "<system name>" [--write]';

function fail(reason: string): never {
  console.error(reason);
  console.error(USAGE);
  process.exit(1);
}

/** The value after `flag`, or undefined when the flag is absent or has no value. */
function argValue(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  if (i < 0 || i + 1 >= args.length) return undefined;
  const value = args[i + 1];
  return value.startsWith('--') ? undefined : value;
}

/** The project id: from the environment, else the key file's project_id field only. */
function projectIdOf(): string | undefined {
  const fromEnv = process.env.GOOGLE_CLOUD_PROJECT ?? process.env.GCLOUD_PROJECT;
  if (fromEnv) return fromEnv;
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) return undefined;
  try {
    const projectId = (JSON.parse(readFileSync(keyPath, 'utf8')) as { project_id?: unknown }).project_id;
    return typeof projectId === 'string' && projectId !== '' ? projectId : undefined;
  } catch {
    return undefined;
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const write = args.includes('--write');

  const rawSender = argValue(args, '--sender');
  const rawName = argValue(args, '--name');
  if (rawSender === undefined) fail('Missing --sender.');
  if (rawName === undefined) fail('Missing --name.');
  const senderEmail = normalizeSenderEmail(rawSender);
  if (senderEmail === null) fail('--sender is not one valid address of the form local@domain.tld.');
  const systemName = normalizeSystemName(rawName);
  if (systemName === null) {
    fail('--name is empty, longer than 60 characters, or has a control character or one of " < > \\.');
  }

  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    fail('GOOGLE_APPLICATION_CREDENTIALS is not set.');
  }
  const projectId = projectIdOf();
  if (!getApps().length) {
    initializeApp({ credential: applicationDefault(), ...(projectId ? { projectId } : {}) });
  }
  const db = getFirestore();
  const ref = db.doc(EMAIL_SETTINGS_DOC);
  const snap = await ref.get();

  console.log(`Project:          ${projectId ?? '(unknown)'}`);
  console.log(`Document:         ${EMAIL_SETTINGS_DOC}`);
  console.log(`Document exists:  ${snap.exists ? 'yes' : 'no'}`);
  console.log('Would write:');
  console.log(`  senderEmail:    ${JSON.stringify(senderEmail)}`);
  console.log(`  systemName:     ${JSON.stringify(systemName)}`);
  console.log('  updatedAt:      (server time)');
  console.log('  updatedBy:      "seed-script"');

  if (!write) {
    console.log('DRY RUN — nothing written. Add --write to write.');
    return;
  }
  if (snap.exists) {
    console.error('REFUSED — the document already exists. Nothing written. Change it in Settings instead.');
    process.exit(1);
  }

  // create() fails if the document appeared since the read above, so an existing one is never overwritten.
  await ref.create({
    senderEmail,
    systemName,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: 'seed-script',
  });
  console.log(`WRITTEN — ${EMAIL_SETTINGS_DOC}.`);
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    const code = (err as { code?: unknown } | null)?.code;
    console.error(`Seed failed${code !== undefined ? ` (${String(code)})` : ''}.`);
    process.exit(1);
  });
