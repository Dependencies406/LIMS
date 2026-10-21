/**
 * Phase 50D1A — writes ONE test PDF template for the owner's 50D1 check
 * (pages and elements that print only when a direction was performed).
 *
 * The template is named exactly "TEST 50D1 - delete me", module
 * "Calibration certificate (Record)" (scope 'calibrationRecords'), A4
 * portrait, three pages:
 *   1. "FRONT" and a page counter;
 *   2. printed only when Tension was performed: a record table for Tension,
 *      "- End of Certificate -" printed only when Compression was NOT
 *      performed, and a page counter;
 *   3. printed only when Compression was performed: a record table for
 *      Compression, "- End of Certificate -" and a page counter.
 * The direction ids are read from the recorder template in the database,
 * never typed in. The document is the one pdfTemplateService.createTemplate
 * writes (same fields, undefined removed, Timestamps for createdAt/updatedAt);
 * phase50d1aDirectionTestPdfTemplate.test.ts proves that key for key.
 *
 * ── WHAT IT NEVER DOES ─────────────────────────────────────────────────────
 *
 *   - It never updates or deletes. If a PDF template with this name already
 *     exists, it stops.
 *   - It writes to `pdf_templates` only, one new document, and only with
 *     --apply. It only reads `recorderTemplates`.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage (Windows PowerShell — `npm.cmd`, not `npm`: PowerShell runs `npm` as
 * npm.ps1, which drops the `--`, so npm would keep every --option for itself):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>"
 *   npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>" --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { createPdfElement } from '../src/modules/pdf-template-builder/models/PdfElement';
import type { PdfElement, PdfPage, PdfTemplate } from '../src/modules/pdf-template-builder/types';
import type { RecorderTemplate } from '../src/types';

export const TEST_TEMPLATE_NAME = 'TEST 50D1 - delete me';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';
const END_OF_CERTIFICATE = '- End of Certificate -';

// ─── §1 The database, as far as this script uses it ───────────────────────
//
// The subset of the firebase-admin Firestore API used below, so the test can
// pass a fake. `getFirestore()` satisfies it as it is.

export interface ScriptDocSnapshot {
  id: string;
  data(): Record<string, any>;
}

export interface ScriptDb {
  collection(name: string): {
    where(field: string, op: '==', value: unknown): { get(): Promise<{ docs: ScriptDocSnapshot[] }> };
    doc(): { id: string; set(data: Record<string, any>): Promise<unknown> };
  };
}

// ─── §2 Arguments ─────────────────────────────────────────────────────────

export interface ScriptOptions {
  recorderTemplateName: string;
  apply: boolean;
}

export const USAGE = 'Usage: npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>" [--apply]';

/** The options, or the reason they are not usable. */
export function parseArgs(argv: string[]): ScriptOptions | { error: string } {
  const index = argv.indexOf('--recorder-template');
  const value = index === -1 ? undefined : argv[index + 1];
  if (!value || value.startsWith('--')) {
    // Windows PowerShell runs `npm` as npm.ps1 and drops the `--`, so npm keeps
    // every --option for itself and only the bare values arrive here.
    return {
      error:
        `Missing --recorder-template.\n${USAGE}\n` +
        'In Windows PowerShell type npm.cmd instead of npm (plain npm drops the "--" and the options with it).',
    };
  }
  return { recorderTemplateName: value, apply: argv.includes('--apply') };
}

// ─── §3 The template ──────────────────────────────────────────────────────

type DirectionSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions'>;

/** Tension and Compression of the recorder template, by label. Throws unless there are exactly those two. */
export function tensionAndCompression(recorderTemplate: DirectionSource): { tension: string; compression: string } {
  const directions = recorderTemplate.directions ?? [];
  const tension = directions.filter((d) => d.label === 'Tension');
  const compression = directions.filter((d) => d.label === 'Compression');
  if (directions.length !== 2 || tension.length !== 1 || compression.length !== 1) {
    const found = directions.map((d) => `${d.id} "${d.label}"`).join(', ') || '(none)';
    throw new Error(
      `Recorder template '${recorderTemplate.name}' must have exactly two directions, labelled "Tension" and "Compression". Found: ${found}.`,
    );
  }
  return { tension: tension[0].id, compression: compression[0].id };
}

/**
 * The 3-page test template. Elements come from the builder's own factory
 * (createPdfElement) with fixed ids. A record table carries what the builder
 * writes when an author picks a recorder template and a direction
 * (ElementPropertiesPanel: `recorderTemplateId`, then `directionId`;
 * `sections`/`columns` left undefined = every column of that direction).
 */
export function buildDirectionTestPdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  const { tension, compression } = tensionAndCompression(recorderTemplate);

  const text = (id: string, staticText: string, y: number, extra: Partial<PdfElement> = {}): PdfElement =>
    createPdfElement('text', 40, y, { id, staticText, width: 300, fontSize: 12, ...extra });
  const counter = (id: string): PdfElement =>
    createPdfElement('text', 40, 800, { id, width: 200, fontSize: 10, dataSource: { type: 'text', key: 'page.counter' } });
  const table = (id: string, directionId: string): PdfElement =>
    createPdfElement('record-table', 40, 60, { id, width: 515, height: 600, recorderTemplateId: recorderTemplate.id, directionId });
  const page = (pageNumber: number, elements: PdfElement[], extra: Partial<PdfPage> = {}): PdfPage => ({
    id: `test50d1-page-${pageNumber}`,
    pageNumber,
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    ...extra,
  });

  const pages: PdfPage[] = [
    page(1, [text('test50d1-p1-front', 'FRONT', 40), counter('test50d1-p1-counter')]),
    page(2, [
      table('test50d1-p2-table', tension),
      text('test50d1-p2-end', END_OF_CERTIFICATE, 700, { directionRule: { directionId: compression, when: 'notPerformed' } }),
      counter('test50d1-p2-counter'),
    ], { directionRule: { directionId: tension, when: 'performed' } }),
    page(3, [
      table('test50d1-p3-table', compression),
      text('test50d1-p3-end', END_OF_CERTIFICATE, 700),
      counter('test50d1-p3-counter'),
    ], { directionRule: { directionId: compression, when: 'performed' } }),
  ];

  return {
    name: TEST_TEMPLATE_NAME,
    description: `Phase 50D1 test template for '${recorderTemplate.name}'. Delete after the check.`,
    scope: 'calibrationRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// ─── §4 The document — what pdfTemplateService.createTemplate writes ──────
//
// `templateToDocument` and `removeUndefined` (pdfTemplateService.ts) are not
// exported, so their rules are restated here for the call createTemplate makes
// (metadata = { createdAt, updatedAt } of now, no author). The test compares
// the result with what createTemplate actually writes.

/** Removes `undefined` keys, descending into plain objects and arrays (as removeUndefined). */
function removeUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => removeUndefined(item)) as unknown as T;
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item !== undefined) out[key] = removeUndefined(item);
    }
    return out as T;
  }
  return value;
}

export function buildPdfTemplateDocument(
  template: Omit<PdfTemplate, 'id'>,
  now: () => unknown = () => Timestamp.now(),
): Record<string, any> {
  const doc: Record<string, any> = {
    name: template.name,
    description: template.description || '',
    pageSize: template.pageSize,
    orientation: template.orientation ?? 'portrait',
    pagePattern: template.pagePattern,
    elements: template.elements || template.pages?.[0]?.elements || [],
    pages: template.pages,
    author: template.metadata?.author,
  };
  if (template.backgroundPdf !== undefined) doc.backgroundPdf = template.backgroundPdf;
  if (template.scope !== undefined) doc.scope = template.scope;
  const clean = removeUndefined(doc);
  clean.createdAt = now();
  clean.updatedAt = now();
  return clean;
}

// ─── §5 The checks and the run ────────────────────────────────────────────

export type ScriptOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; document: Record<string, any> }
  | { kind: 'written'; lines: string[]; document: Record<string, any>; id: string };

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createDirectionTestPdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
  const stop = (...lines: string[]): ScriptOutcome => ({ kind: 'stopped', lines: [...lines, 'STOPPED - nothing written.'] });

  // 1. The recorder template: exactly one with this exact name.
  const found = (await db.collection(RECORDER_TEMPLATES_COLLECTION).where('name', '==', options.recorderTemplateName).get()).docs;
  if (found.length !== 1) {
    return stop(
      `Recorder template '${options.recorderTemplateName}': ${found.length} match(es) in ${RECORDER_TEMPLATES_COLLECTION} (exactly 1 is needed).`,
      ...(found.length > 0
        ? ['Found with this exact name:', ...found.map((doc) => describeDoc(doc, ['name', 'status', 'version']))]
        : ['Nothing has this exact name (check spelling, spaces and capital letters).']),
    );
  }
  const recorderDoc = found[0];
  const recorderTemplate: DirectionSource = {
    id: recorderDoc.id,
    name: recorderDoc.data().name,
    directions: recorderDoc.data().directions,
  };

  // 2. The template (throws unless Tension and Compression, exactly).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildDirectionTestPdfTemplate(recorderTemplate);
  } catch (error: any) {
    return stop(error?.message ?? String(error));
  }

  // 3. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', TEST_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${TEST_TEMPLATE_NAME}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'scope'])),
      'Delete it in PDF Templates first.',
    );
  }

  // 4. Report, then write only with --apply.
  const { tension, compression } = tensionAndCompression(recorderTemplate);
  const document = buildPdfTemplateDocument(template);
  const pages = template.pages ?? [];
  const lines = [
    `Recorder template: ${recorderTemplate.name} (id ${recorderTemplate.id})`,
    `Tension:           id ${tension}`,
    `Compression:       id ${compression}`,
    `PDF template:      ${TEST_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
    `Pages:             ${pages.length}`,
    `Elements:          ${pages.reduce((sum, p) => sum + p.elements.length, 0)}`,
    `  page 1: always - FRONT, page counter`,
    `  page 2: only when Tension (${tension}) was performed - record table (${tension}), End of Certificate only when Compression (${compression}) was NOT performed, page counter`,
    `  page 3: only when Compression (${compression}) was performed - record table (${compression}), End of Certificate, page counter`,
  ];
  if (!options.apply) {
    return { kind: 'report', document, lines: [...lines, 'Report only - nothing written. Add --apply to write.'] };
  }
  const ref = db.collection(PDF_TEMPLATES_COLLECTION).doc();
  await ref.set(document);
  return { kind: 'written', document, id: ref.id, lines: [...lines, `Written: ${PDF_TEMPLATES_COLLECTION}/${ref.id}`] };
}

async function main(): Promise<number> {
  const options = parseArgs(process.argv.slice(2));
  if ('error' in options) {
    console.error(options.error);
    return 1;
  }

  // Echoed exactly as received, so a name split by the shell shows up here.
  console.log(`--recorder-template  '${options.recorderTemplateName}'`);
  console.log(`--apply              ${options.apply ? 'yes' : 'no'}`);
  console.log('');

  // Checked before connecting, so a missing key never falls back to some other
  // credential on this computer.
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('GOOGLE_APPLICATION_CREDENTIALS is not set. Point it at the service-account key file first.');
    console.error('STOPPED - nothing written.');
    return 1;
  }

  console.log(options.apply
    ? `APPLY mode - one new PDF template '${TEST_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createDirectionTestPdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createDirectionTestPdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
