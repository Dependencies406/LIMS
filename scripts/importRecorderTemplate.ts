/**
 * Phase 49I2 — creates ONE recorder template, as a DRAFT, from a template file.
 *
 * The template comes from a TypeScript file that exports a `RecorderTemplate`
 * (for example `FORCE_TEMPLATE` in
 * `src/services/__tests__/fixtures/forceIso7500Template.ts`). The script writes
 * exactly what the Template Builder's own "New template" → Create writes
 * (`recorderTemplateService.createTemplate`): the same fields, status 'draft',
 * version 0, `createdBy`/`updatedBy` = the user's uid, and server timestamps.
 * `phase49i2ImportTemplate.test.ts` proves that sameness key for key.
 *
 * ── WHAT IT NEVER DOES ─────────────────────────────────────────────────────
 *
 *   - It never publishes. Publishing (and the equipment-type lock) stays a
 *     deliberate act in the Template Builder.
 *   - It never updates or overwrites. If ANY template (draft, active or
 *     archived) already has the same name, it stops.
 *   - It writes to `recorderTemplates` only, one new document, and only with
 *     --apply. `recorderTemplateVersions`, `recorderTemplateActiveLocks` and
 *     every other collection are never written.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage (Windows PowerShell — `npm.cmd`, not `npm`: PowerShell runs `npm` as
 * npm.ps1, which drops the `--`, so npm would keep every --option for itself):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run import:template -- --file <path> --export <name> --equipment-type "<name>" --by <email>
 *   npm.cmd run import:template -- --file <path> --export <name> --equipment-type "<name>" --by <email> --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { verifyTemplate } from '../src/services/recorderTemplateValidation';
import type { RecorderTemplate } from '../src/types';

const TEMPLATES_COLLECTION = 'recorderTemplates';
/** `certificate_number_configs` IS the equipment type (ADR-012). */
const EQUIPMENT_TYPES_COLLECTION = 'certificate_number_configs';
const USERS_COLLECTION = 'users';

// ─── §1 The database, as far as this script uses it ───────────────────────
//
// The subset of the firebase-admin Firestore API used below, so the test can
// pass a fake. `getFirestore()` satisfies it as it is.

export interface ImportDocSnapshot {
  id: string;
  data(): Record<string, any>;
}

export interface ImportDb {
  collection(name: string): {
    where(field: string, op: '==', value: unknown): { get(): Promise<{ docs: ImportDocSnapshot[] }> };
    doc(): { id: string; set(data: Record<string, any>): Promise<unknown> };
  };
}

// ─── §2 Arguments and the template file ───────────────────────────────────

export interface ImportOptions {
  file: string;
  exportName: string;
  equipmentTypeName: string;
  byEmail: string;
  apply: boolean;
}

export const USAGE =
  'Usage: npm.cmd run import:template -- --file <path> --export <name> --equipment-type "<name>" --by <email> [--apply]';

/** The options, or the reason they are not usable. */
export function parseArgs(argv: string[]): ImportOptions | { error: string } {
  const valueOf = (flag: string): string | undefined => {
    const index = argv.indexOf(flag);
    if (index === -1) return undefined;
    const value = argv[index + 1];
    return value === undefined || value.startsWith('--') ? '' : value;
  };
  const file = valueOf('--file');
  const exportName = valueOf('--export');
  const equipmentTypeName = valueOf('--equipment-type');
  const byEmail = valueOf('--by');
  const missing = [
    ['--file', file],
    ['--export', exportName],
    ['--equipment-type', equipmentTypeName],
    ['--by', byEmail],
  ]
    .filter(([, value]) => !value)
    .map(([flag]) => flag);
  if (missing.length > 0) {
    // Windows PowerShell runs `npm` as npm.ps1 and drops the `--`, so npm keeps
    // every --option for itself and only the bare values arrive here.
    return {
      error:
        `Missing ${missing.join(', ')}.\n${USAGE}\n` +
        'In Windows PowerShell type npm.cmd instead of npm (plain npm drops the "--" and the options with it).',
    };
  }
  return {
    file: file!,
    exportName: exportName!,
    equipmentTypeName: equipmentTypeName!,
    byEmail: byEmail!,
    apply: argv.includes('--apply'),
  };
}

/** Loads the named export of a template file (path relative to the current folder). */
export async function loadTemplateExport(file: string, exportName: string): Promise<RecorderTemplate> {
  const module = (await import(pathToFileURL(resolve(file)).href)) as Record<string, unknown>;
  const value = module[exportName];
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    const found = Object.keys(module).filter((key) => key !== 'default');
    throw new Error(
      `'${file}' has no template export named '${exportName}'. Exports found: ${found.join(', ') || '(none)'}.`,
    );
  }
  return value as RecorderTemplate;
}

// ─── §3 The document — what createTemplate writes ─────────────────────────
//
// `recorderTemplateService.ts`'s `templateToDocument` and `stripUndefinedDeep`
// are not exported, so their rules are restated here, field for field, for the
// call createTemplate makes: `{ ...template, status: 'draft', version: 0 }`,
// then createdAt/updatedAt replaced by a server timestamp. The test compares
// the result with what createTemplate actually writes; a drift there fails it.

/** Removes `undefined` keys, descending into plain objects and arrays only (as stripUndefinedDeep). */
function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item === undefined) continue;
      out[key] = stripUndefinedDeep(item);
    }
    return out as T;
  }
  return value;
}

/**
 * The new draft's document. `serverTimestamp` defaults to the admin SDK's
 * sentinel; Firestore replaces it with the write time.
 */
export function buildTemplateDocument(
  template: RecorderTemplate,
  equipmentTypeId: string,
  uid: string,
  serverTimestamp: () => unknown = () => FieldValue.serverTimestamp(),
): Record<string, any> {
  const docData: Record<string, any> = {
    name: template.name,
    equipmentTypeId,
    // Same shape recorderTemplateService writes: the one chosen type, as a list.
    equipmentTypeIds: [equipmentTypeId],
    roundCount: template.roundCount,
    defaultRowCount: template.defaultRowCount,
    allowRowAdd: template.allowRowAdd,
    recordNumberFormat: template.recordNumberFormat,
    sections: template.sections,
    summaryFields: template.summaryFields,
    customFunctions: template.customFunctions,
    reportBlocks: template.reportBlocks ?? [],
    recordInputs: template.recordInputs ?? [],
    environmentRounds: template.environmentRounds ?? [],
    directions: template.directions ?? [],
    directionInputs: template.directionInputs ?? [],
    standardCategories: template.standardCategories ?? [],
    // Phase 67A: only when the template declares it, like recorderTemplateService.
    ...(template.recordStandards !== undefined ? { recordStandards: template.recordStandards } : {}),
    // Phase 88C2: the record-page layout fields, the same rule.
    ...(template.directionInputTable !== undefined ? { directionInputTable: template.directionInputTable } : {}),
    ...(template.hideDirectionUucBoxes !== undefined ? { hideDirectionUucBoxes: template.hideDirectionUucBoxes } : {}),
    status: 'draft',
    version: 0,
    createdBy: uid,
    updatedBy: uid,
  };
  if (template.description !== undefined) {
    docData.description = template.description;
  }
  const stripped = stripUndefinedDeep(docData);
  stripped.createdAt = serverTimestamp();
  stripped.updatedAt = serverTimestamp();
  return stripped;
}

// ─── §4 The checks and the run ────────────────────────────────────────────

export type ImportOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; document: Record<string, any> }
  | { kind: 'written'; lines: string[]; document: Record<string, any>; id: string };

const describeDoc = (doc: ImportDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

/**
 * Steps 2–7, in order. Stops at the first failed check and writes nothing. With
 * `apply`, writes ONE new document to recorderTemplates and nothing else.
 */
export async function importTemplate(
  db: ImportDb,
  template: RecorderTemplate,
  options: Pick<ImportOptions, 'equipmentTypeName' | 'byEmail' | 'apply'>,
): Promise<ImportOutcome> {
  const stop = (...lines: string[]): ImportOutcome => ({ kind: 'stopped', lines: [...lines, 'STOPPED - nothing written.'] });

  // createTemplate's own refusal.
  if (typeof template.name !== 'string' || !template.name.trim()) {
    return stop('The template has no name.');
  }

  // 2. Verify.
  const issues = verifyTemplate(template);
  if (issues.length > 0) {
    return stop(
      `Verify found ${issues.length} issue(s) in '${template.name}':`,
      ...issues.map((issue) => `  - ${issue.message}`),
    );
  }

  // 3. The equipment type: exact name, among the ACTIVE ones (the only ones
  //    the New template dialog offers — getActiveConfigs).
  const typeDocs = (await db.collection(EQUIPMENT_TYPES_COLLECTION).where('name', '==', options.equipmentTypeName).get()).docs;
  const activeTypes = typeDocs.filter((doc) => doc.data().isActive === true);
  if (activeTypes.length !== 1) {
    return stop(
      `Equipment type '${options.equipmentTypeName}': ${activeTypes.length} active match(es) in ${EQUIPMENT_TYPES_COLLECTION} (exactly 1 is needed).`,
      ...(typeDocs.length > 0
        ? ['Found with this exact name:', ...typeDocs.map((doc) => describeDoc(doc, ['name', 'isActive']))]
        : ['Nothing has this exact name (check spelling, spaces and capital letters).']),
    );
  }
  const equipmentType = activeTypes[0];

  // 4. The user: createdBy is the signed-in user's uid, which is the users document id.
  const userDocs = (await db.collection(USERS_COLLECTION).where('email', '==', options.byEmail).get()).docs;
  if (userDocs.length !== 1) {
    return stop(
      `User '${options.byEmail}': ${userDocs.length} match(es) in ${USERS_COLLECTION} (exactly 1 is needed).`,
      ...(userDocs.length > 0
        ? userDocs.map((doc) => describeDoc(doc, ['email', 'displayName']))
        : ['Use the exact email you sign in to LIMS with.']),
    );
  }
  const uid = userDocs[0].id;

  // 5. Never update or overwrite: any template with this name stops the run.
  const sameName = (await db.collection(TEMPLATES_COLLECTION).where('name', '==', template.name).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A recorder template named '${template.name}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'status', 'version'])),
      'Rename or delete it in LIMS first, or import under another name.',
    );
  }

  // 6. The document.
  const document = buildTemplateDocument(template, equipmentType.id, uid);

  // 7. Report, then write only with --apply.
  const columns = template.sections.reduce((sum, section) => sum + section.columns.length, 0);
  const lines = [
    `Template:          ${template.name}`,
    `Equipment type:    ${equipmentType.data().name} (id ${equipmentType.id})`,
    `createdBy:         ${uid} (${options.byEmail})`,
    `Status / version:  draft / 0`,
    `Sections:          ${template.sections.length}`,
    `Columns:           ${columns}`,
    `Custom functions:  ${template.customFunctions.length}`,
    `Summary fields:    ${template.summaryFields.length}`,
    `Rounds:            ${template.roundCount} (labelled settings: ${(template.environmentRounds ?? []).length})`,
    `Record inputs:     ${(template.recordInputs ?? []).length}`,
    `Directions:        ${(template.directions ?? []).length}`,
    `Direction inputs:  ${(template.directionInputs ?? []).length}`,
  ];
  if (!options.apply) {
    return { kind: 'report', document, lines: [...lines, 'Report only - nothing written. Add --apply to write.'] };
  }
  const ref = db.collection(TEMPLATES_COLLECTION).doc();
  await ref.set(document);
  return {
    kind: 'written',
    document,
    id: ref.id,
    lines: [...lines, `Written: ${TEMPLATES_COLLECTION}/${ref.id} (draft). Not published.`],
  };
}

async function main(): Promise<number> {
  const options = parseArgs(process.argv.slice(2));
  if ('error' in options) {
    console.error(options.error);
    return 1;
  }

  // Echoed exactly as received, so a name split by the shell shows up here.
  console.log(`--file            '${options.file}'`);
  console.log(`--export          '${options.exportName}'`);
  console.log(`--equipment-type  '${options.equipmentTypeName}'`);
  console.log(`--by              '${options.byEmail}'`);
  console.log(`--apply           ${options.apply ? 'yes' : 'no'}`);
  console.log('');

  let template: RecorderTemplate;
  try {
    template = await loadTemplateExport(options.file, options.exportName);
  } catch (error: any) {
    console.error(error?.message ?? String(error));
    console.error('STOPPED - nothing written.');
    return 1;
  }

  // Checked before connecting, so a missing key never falls back to some other
  // credential on this computer.
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('GOOGLE_APPLICATION_CREDENTIALS is not set. Point it at the service-account key file first.');
    console.error('STOPPED - nothing written.');
    return 1;
  }

  console.log(options.apply
    ? 'APPLY mode - one new draft template WILL be written if every check passes.'
    : 'Report-only mode (add --apply to write).');
  console.log('This script never publishes and never updates an existing template.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await importTemplate(getFirestore(), template, options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('importRecorderTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Import failed:', err);
      process.exit(1);
    });
}
