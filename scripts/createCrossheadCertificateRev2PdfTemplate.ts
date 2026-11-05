/**
 * Phase 66B - writes ONE PDF template: the Crosshead displacement calibration
 * certificate (ASTM E2309) Rev.2, i.e. the Phase 64C certificate
 * (createCrossheadCertificatePdfTemplate.ts, imported, never edited) with the
 * Calibration Curve page. The 64C template and its script stay as they are;
 * the owner archives the old template himself.
 *
 * The template is named exactly "Crosshead Displacement ASTM E2309 Certificate
 * Rev.2", module "Calibration certificate (Record)" (scope
 * 'calibrationRecords'), A4 portrait, seven pages. It is the 64C build changed
 * ONLY by (owner rulings 2026-10-26/27):
 *   1. the name and description;
 *   2. the five record dates on page 1 (Received, Calibration, Issued, the
 *      reviewer's and approver's signed dates) print "MMMM D, YYYY";
 *   3. the Reference Standards Due Date prints "MMMM D, YYYY" (dueDateFormat,
 *      Phase 65A2); the column widths stay as they are, the text may shrink;
 *   4. "- End of Certificate -" leaves pages 4 and 6;
 *   5. a new page 7, always printed: the 64C header and footer, the heading
 *      "- Calibration Curve -", one Record Chart (Phase 66A) with Ascending and
 *      Descending (X = M_PT "Machine Reading (mm)", Y = M_BAVG "Verification
 *      Apparatus (mm)"), and "- End of Certificate -" under it.
 * So a record with both directions prints 7 pages, one direction 5.
 *
 * The direction ids are read from the recorder template in the database,
 * never typed in. The document is the one pdfTemplateService.createTemplate
 * writes (buildPdfTemplateDocument, 64C); phase66bCrossheadCertificateRev2.test.ts
 * proves that key for key, and prints the template with the SCS-CAL-26040 record.
 *
 * -- WHAT IT NEVER DOES ------------------------------------------------------
 *
 *   - It never updates or deletes. If a PDF template with this name already
 *     exists, it stops.
 *   - It writes to `pdf_templates` only, one new document, and only with
 *     --apply. It only reads `recorderTemplates`. It does not need the
 *     recorder template to be published.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage (Windows PowerShell - `npm.cmd`, not `npm`: PowerShell runs `npm` as
 * npm.ps1, which drops the `--`, so npm would keep every --option for itself):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2"
 *   npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2" --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createPdfElement } from '../src/modules/pdf-template-builder/models/PdfElement';
import type { ChartElement, PdfElement, PdfPage, PdfTemplate, StandardsTableElement } from '../src/modules/pdf-template-builder/types';
import type { RecorderTemplate } from '../src/types';
import {
  ascendingAndDescending,
  buildCrossheadCertificatePdfTemplate,
  buildPdfTemplateDocument,
  missingFromRecorderTemplate,
  type ScriptDb,
  type ScriptDocSnapshot,
  type ScriptOptions,
  type ScriptOutcome,
} from './createCrossheadCertificatePdfTemplate';

export const CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME = 'Crosshead Displacement ASTM E2309 Certificate Rev.2';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

/** The recorder template this certificate is made for (Phase 65A). */
const REV2_RECORDER_TEMPLATE_NAME = 'Crosshead Displacement ASTM E2309 Rev.2';

/** Owner ruling 2026-10-27: every record date on the certificate, e.g. "September 11, 2026". */
export const LONG_DATE_FORMAT = 'MMMM D, YYYY';

/** The five date elements of page 1 (64C). No other element's dateFormat changes. */
export const LONG_DATE_IDS = [
  'cc-p1-received',
  'cc-p1-calibrated',
  'cc-p1-issued',
  'cc-p1-reviewer-date',
  'cc-p1-approver-date',
] as const;

/** The 64C header (10) and footer (3) element names, as page 3 holds them. */
const HEADER_NAMES = [
  'logo', 'address', 'tel-label', 'phone', 'website', 'counter',
  'request-label', 'request', 'certificate-label', 'certificate',
];
const FOOTER_NAMES = ['footer-reproduction', 'footer-results', 'footer-form'];

/** Page 7: the chart box, and End of Certificate 16 pt under it. */
const CHART_Y = 140;
const CHART_HEIGHT = 460;
const END_GAP = 16;

// --- section 1 Arguments -------------------------------------------------

export const USAGE = 'Usage: npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "<exact name>" [--apply]';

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

// --- section 2 The template ----------------------------------------------

type DirectionSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions'>;

/**
 * The 7-page Rev.2 certificate: the 64C build (deep copy) changed only as the
 * file header lists. Throws unless the recorder template has exactly
 * Ascending and Descending (as 64C).
 */
export function buildCrossheadCertificateRev2PdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  const { ascending, descending } = ascendingAndDescending(recorderTemplate);
  const base = structuredClone(buildCrossheadCertificatePdfTemplate(recorderTemplate));
  const pages = base.pages ?? [];

  const find = (page: PdfPage, id: string): PdfElement => {
    const el = page.elements.find((e) => e.id === id);
    if (!el) throw new Error(`The 64C template has no element '${id}' on page ${page.pageNumber}.`);
    return el;
  };

  // 2. The five record dates.
  for (const id of LONG_DATE_IDS) find(pages[0], id).dateFormat = LONG_DATE_FORMAT;
  // 3. The Reference Standards Due Date; nothing else on the table.
  (find(pages[1], 'cc-p2-standards') as StandardsTableElement).dueDateFormat = LONG_DATE_FORMAT;
  // 4. End of Certificate leaves pages 4 and 6; it is kept for page 7.
  const end = find(pages[5], 'cc-p6-end');
  find(pages[3], 'cc-p4-end');
  pages[3].elements = pages[3].elements.filter((e) => e.id !== 'cc-p4-end');
  pages[5].elements = pages[5].elements.filter((e) => e.id !== 'cc-p6-end');

  // 5. Page 7: page 3's header and footer, the heading, the chart, End of Certificate.
  const fromPage3 = (name: string): PdfElement => ({ ...structuredClone(find(pages[2], `cc-p3-${name}`)), id: `cc-p7-${name}` });
  const chart = createPdfElement('chart', 28, CHART_Y, {
    id: 'cc-p7-chart',
    width: 539,
    height: CHART_HEIGHT,
    recorderTemplateId: recorderTemplate.id,
    font: 'Sarabun',
    fontSize: 9,
    xAxisLabel: 'Machine Reading (mm)',
    yAxisLabel: 'Verification Apparatus (mm)',
    series: [
      { directionId: ascending, xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Ascending' },
      { directionId: descending, xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Descending' },
    ],
  } as Partial<ChartElement>);
  const page7: PdfPage = {
    id: 'cc-page-7',
    pageNumber: 7,
    pageSize: 'A4',
    orientation: 'portrait',
    elements: [
      ...HEADER_NAMES.map(fromPage3),
      { ...fromPage3('heading'), staticText: '- Calibration Curve -' },
      chart,
      { ...end, id: 'cc-p7-end', y: CHART_Y + CHART_HEIGHT + END_GAP },
      ...FOOTER_NAMES.map(fromPage3),
    ],
  };
  pages.push(page7);

  return {
    ...base,
    // 1. The name and description.
    name: CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME,
    description:
      `Crosshead displacement calibration certificate (ASTM E2309) with the Calibration Curve page, for '${recorderTemplate.name}'. ` +
      'Created by script (Phase 66B) from the Phase 64C layout.',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// --- section 3 The checks and the run (64C's, with the Rev.2 name and builder)

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

const PAGE_DESCRIPTIONS = (ascending: string, descending: string): string[] => [
  'always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by',
  'always - methodology, class table, reference standards',
  `only when Ascending (${ascending}) was performed - measurement results (Ascending)`,
  `only when Ascending (${ascending}) was performed - machine classification (Ascending)`,
  `only when Descending (${descending}) was performed - measurement results (Descending)`,
  `only when Descending (${descending}) was performed - machine classification (Descending)`,
  'always - Calibration Curve (Ascending and Descending chart), End of Certificate',
];

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createCrossheadCertificateRev2PdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
  const stop = (...lines: string[]): ScriptOutcome => ({ kind: 'stopped', lines: [...lines, 'STOPPED - nothing written.'] });

  // 1. The recorder template: exactly one with this exact name (any status: the owner publishes later).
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
  const data = recorderDoc.data();
  const recorderTemplate: DirectionSource = { id: recorderDoc.id, name: data.name, directions: data.directions };

  // 2. The template (throws unless Ascending and Descending, exactly).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildCrossheadCertificateRev2PdfTemplate(recorderTemplate);
  } catch (error: any) {
    return stop(error?.message ?? String(error));
  }

  // 3. Every sentence block and table column this template prints is in the recorder template.
  const missing = missingFromRecorderTemplate({ sections: data.sections, reportBlocks: data.reportBlocks });
  if (missing.blocks.length > 0 || missing.columns.length > 0) {
    return stop(
      `Recorder template '${recorderTemplate.name}' does not hold everything this certificate prints:`,
      ...(missing.blocks.length > 0 ? [`  - text blocks missing: ${missing.blocks.join(', ')}`] : []),
      ...(missing.columns.length > 0 ? [`  - columns missing: ${missing.columns.join(', ')}`] : []),
      `Use the recorder template "${REV2_RECORDER_TEMPLATE_NAME}" with its six text blocks.`,
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'scope'])),
      'Archive or rename it in PDF Templates first.',
    );
  }

  // 5. Report, then write only with --apply.
  const { ascending, descending } = ascendingAndDescending(recorderTemplate);
  const document = buildPdfTemplateDocument(template);
  const pages = template.pages ?? [];
  const descriptions = PAGE_DESCRIPTIONS(ascending, descending);
  const lines = [
    `Recorder template: ${recorderTemplate.name} (id ${recorderTemplate.id})`,
    `Ascending:         id ${ascending}`,
    `Descending:        id ${descending}`,
    `PDF template:      ${CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
    `Pages:             ${pages.length}`,
    `Elements:          ${pages.reduce((sum, p) => sum + p.elements.length, 0)}`,
    ...pages.map((p, i) => `  page ${p.pageNumber}: ${p.elements.length} elements, ${descriptions[i]}`),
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
    ? `APPLY mode - one new PDF template '${CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createCrossheadCertificateRev2PdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createCrossheadCertificateRev2PdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
