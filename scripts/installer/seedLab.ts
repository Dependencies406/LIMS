/**
 * Phase 98B2a - plan or write the lab data of a NEW lab's Firebase project.
 *
 * Usage (PowerShell, from the main folder; the installer window runs it):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\key.json"
 *   '<input JSON>' | npx tsx scripts/installer/seedLab.ts --project <id> [--write]
 *
 * Input: ONE JSON object on stdin with exactly these fields (no secrets; the
 * Gmail App Password is never an input here): companyName,
 * companyAbbreviation, senderEmail, systemName, jobOrgPrefix, jobTypePrefix,
 * jobStartNumber, yearlyReset, adminEmail, adminFirstName, adminLastName.
 *
 * Items, in write order: roles/admin, roles/staff, system/companyInfo,
 * system/jobIdSettings, system/emailSettings, the Auth user (by adminEmail),
 * users/<uid>. Each is missing | same | different (./labSeed.ts compareDoc;
 * Auth user: missing = not found, same = found and enabled, different =
 * found but disabled).
 *
 *   - without --write: plan only, writes nothing;
 *   - with --write: plan first; if ANY item is different, write nothing
 *     (exit 4). Otherwise create() each missing item, one by one (Auth:
 *     createUser with no password), then plan again and require every item
 *     to be same.
 *
 * Output: ONE JSON line on stdout
 *   {"projectId", "mode": "plan"|"write", "items": [{"item","status","detail"}], "error": string|null}
 * Exit codes: 0 done · 1 refused / key unreadable · 2 usage / invalid input ·
 *             3 failed · 4 different found (nothing written).
 *
 * Never deletes or overwrites anything (create() only). Reads only the key's
 * project_id field; never prints key contents. The project "scs-lims", and a
 * --project that differs from the key, are refused BEFORE initializeApp.
 */

// Modular firebase-admin API (pattern from ./checkTargetProject.ts).
import { readFileSync } from 'node:fs';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { labYearMonth } from '../../functions/src/certificateNumberMath';
import {
  ROLE_DOCS,
  SERVER_TIME,
  buildAdminProfile,
  buildCompanyInfo,
  buildEmailSettings,
  buildJobIdSettings,
  compareDoc,
  validateSeedInput,
  type DocStatus,
  type SeedInput,
} from './labSeed';

const REFUSED_PROJECT = 'scs-lims';

type ExitCode = 0 | 1 | 2 | 3 | 4;
type Mode = 'plan' | 'write';
type Item = { item: string; status: DocStatus; detail: string };
type Payload = { projectId: string | null; mode: Mode; items: Item[]; error: string | null };

function finish(code: ExitCode, payload: Payload): void {
  // Exactly one JSON line; exit only after it is flushed.
  process.stdout.write(`${JSON.stringify(payload)}\n`, () => process.exit(code));
}

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function isRefused(projectId: string): boolean {
  return projectId.trim().toLowerCase() === REFUSED_PROJECT;
}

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

/** The value after `flag`, or undefined. */
function argValue(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  if (i < 0 || i + 1 >= args.length) return undefined;
  const value = args[i + 1];
  return value.startsWith('--') ? undefined : value;
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk as Buffer));
  return Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '');
}

/** SERVER_TIME markers (top level) -> FieldValue.serverTimestamp(). */
function forWrite(doc: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc)) out[k] = v === SERVER_TIME ? FieldValue.serverTimestamp() : v;
  return out;
}

type DocTarget = { item: string; path: string; data: Record<string, unknown> };

function docTargets(input: SeedInput, labYear: number): DocTarget[] {
  return [
    { item: 'roles/admin', path: 'roles/admin', data: { ...ROLE_DOCS.admin } },
    { item: 'roles/staff', path: 'roles/staff', data: { ...ROLE_DOCS.staff } },
    {
      item: 'system/companyInfo',
      path: 'system/companyInfo',
      data: buildCompanyInfo(input.companyName, input.companyAbbreviation),
    },
    {
      item: 'system/jobIdSettings',
      path: 'system/jobIdSettings',
      data: buildJobIdSettings(
        input.jobOrgPrefix,
        input.jobTypePrefix,
        input.jobStartNumber,
        input.yearlyReset,
        labYear
      ),
    },
    {
      item: 'system/emailSettings',
      path: 'system/emailSettings',
      data: buildEmailSettings(input.senderEmail, input.systemName),
    },
  ];
}

type Plan = { items: Item[]; uid: string | null };

async function makePlan(input: SeedInput, labYear: number): Promise<Plan> {
  const db = getFirestore();
  const items: Item[] = [];
  for (const t of docTargets(input, labYear)) {
    const snap = await db.doc(t.path).get();
    const status = compareDoc(snap.exists ? snap.data() : undefined, t.data);
    items.push({ item: t.item, status, detail: status === 'different' ? 'exists with other values' : '' });
  }

  const email = input.adminEmail.trim().toLowerCase();
  let uid: string | null = null;
  try {
    const user = await getAuth().getUserByEmail(email);
    uid = user.uid;
    items.push({
      item: 'Auth user',
      status: user.disabled ? 'different' : 'same',
      detail: user.disabled ? `${email} exists but is disabled` : email,
    });
  } catch (err) {
    if ((err as { code?: unknown } | null)?.code !== 'auth/user-not-found') throw err;
    items.push({ item: 'Auth user', status: 'missing', detail: email });
  }

  const profile = buildAdminProfile(input.adminEmail, input.adminFirstName, input.adminLastName);
  if (uid === null) {
    items.push({ item: 'users/<uid>', status: 'missing', detail: 'created after the Auth user' });
  } else {
    const snap = await db.doc(`users/${uid}`).get();
    const status = compareDoc(snap.exists ? snap.data() : undefined, profile);
    items.push({
      item: `users/${uid}`,
      status,
      detail: status === 'different' ? 'exists with other values' : '',
    });
  }
  return { items, uid };
}

async function main(): Promise<[ExitCode, Payload]> {
  const args = process.argv.slice(2);
  const mode: Mode = args.includes('--write') ? 'write' : 'plan';
  const base = (projectId: string | null, error: string | null, items: Item[] = []): Payload => ({
    projectId,
    mode,
    items,
    error,
  });

  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const wanted = argValue(args, '--project');
  if (!keyPath) return [2, base(null, 'usage: GOOGLE_APPLICATION_CREDENTIALS is not set')];
  if (wanted === undefined) return [2, base(null, 'usage: --project <id> is required')];
  const unknownArgs = args.filter((a, i) => a !== '--write' && a !== '--project' && args[i - 1] !== '--project');
  if (unknownArgs.length > 0) return [2, base(null, `usage: unknown arguments: ${unknownArgs.join(' ')}`)];

  // ---- refusals, all BEFORE initializeApp
  const projectId = projectIdFromKey(keyPath);
  if (projectId === undefined) return [1, base(null, 'key file unreadable or has no project_id')];
  if (isRefused(projectId) || isRefused(wanted)) return [1, base(null, 'refused: scs-lims')];
  if (wanted.trim() !== projectId) {
    return [1, base(null, `refused: --project ${wanted.trim()} is not the key's project ${projectId}`)];
  }
  for (const name of ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT'] as const) {
    const value = process.env[name];
    if (value && (isRefused(value) || value.trim() !== projectId)) {
      return [1, base(projectId, `refused: ${name} is set to a different project`)];
    }
  }

  // ---- input
  if (process.stdin.isTTY) return [2, base(projectId, 'usage: the input JSON must arrive on stdin')];
  let input: unknown;
  try {
    input = JSON.parse(await readStdin());
  } catch {
    return [2, base(projectId, 'invalid input: stdin is not one JSON object')];
  }
  const problems = validateSeedInput(input);
  if (problems.length > 0) return [2, base(projectId, `invalid input: ${problems.join(' ')}`)];
  const seed = input as SeedInput;
  const labYear = labYearMonth(new Date()).year;

  // Only reached when every refusal and check above has passed.
  if (!getApps().length) {
    initializeApp({ credential: applicationDefault(), projectId });
  }

  let plan: Plan;
  try {
    plan = await makePlan(seed, labYear);
  } catch (err) {
    return [3, base(projectId, `plan failed: ${messageOf(err)}`)];
  }
  if (mode === 'plan') return [0, base(projectId, null, plan.items)];

  const different = plan.items.filter((i) => i.status === 'different').map((i) => i.item);
  if (different.length > 0) {
    return [4, base(projectId, `different found, nothing written: ${different.join(', ')}`, plan.items)];
  }

  // ---- write each missing item, in order, with create() (never overwrites)
  const db = getFirestore();
  const written: string[] = [];
  try {
    for (const t of docTargets(seed, labYear)) {
      const status = plan.items.find((i) => i.item === t.item)?.status;
      if (status !== 'missing') continue;
      await db.doc(t.path).create(forWrite(t.data));
      written.push(t.item);
    }
    let uid = plan.uid;
    if (uid === null) {
      const profile = buildAdminProfile(seed.adminEmail, seed.adminFirstName, seed.adminLastName);
      const user = await getAuth().createUser({
        email: profile.email,
        displayName: profile.displayName,
        emailVerified: false,
      });
      uid = user.uid;
      written.push('Auth user');
    }
    const userItem = plan.items[plan.items.length - 1];
    if (userItem.status === 'missing') {
      const profile = buildAdminProfile(seed.adminEmail, seed.adminFirstName, seed.adminLastName);
      await db.doc(`users/${uid}`).create(forWrite(profile));
      written.push(`users/${uid}`);
    }
  } catch (err) {
    const done = written.length > 0 ? ` (written before the failure: ${written.join(', ')})` : '';
    let items = plan.items;
    try {
      items = (await makePlan(seed, labYear)).items;
    } catch {
      // keep the first plan's items
    }
    return [3, base(projectId, `write failed: ${messageOf(err)}${done}`, items)];
  }

  // ---- re-plan: everything must now be the same
  let after: Plan;
  try {
    after = await makePlan(seed, labYear);
  } catch (err) {
    return [3, base(projectId, `re-check after writing failed: ${messageOf(err)}`)];
  }
  const items = after.items.map((i) => ({
    ...i,
    detail: written.includes(i.item) ? 'written now' : i.status === 'same' ? 'already present' : i.detail,
  }));
  const notSame = items.filter((i) => i.status !== 'same').map((i) => i.item);
  if (notSame.length > 0) {
    return [3, base(projectId, `after writing, not the same: ${notSame.join(', ')}`, items)];
  }
  return [0, base(projectId, null, items)];
}

main()
  .catch((err: unknown): [ExitCode, Payload] => [
    3,
    { projectId: null, mode: process.argv.includes('--write') ? 'write' : 'plan', items: [], error: `failed: ${messageOf(err)}` },
  ])
  .then(([code, payload]) => finish(code, payload));
