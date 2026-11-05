/**
 * Phase 64C - writes ONE PDF template: the Crosshead displacement calibration
 * certificate (ASTM E2309), laid out as the Excel Report sheet
 * (docs/reference/Example-Crosshead Displacement.xlsb). A copy of the Force
 * script (createForceCertificatePdfTemplate.ts, Phase 50H2), not an import of
 * it, so the two certificates never change together (PHASE_60_RESULT section 1 I).
 *
 * The template is named exactly "Crosshead Displacement ASTM E2309 Certificate",
 * module "Calibration certificate (Record)" (scope 'calibrationRecords'), A4
 * portrait, six pages:
 *   1. always: customer, equipment and calibration details (Calibrated by =
 *      the Job's Staff name, no signature), Reviewed by / Approved by;
 *   2. always: methodology, the class table, reference standards (with
 *      Manufacturer);
 *   3. only when Ascending was performed: measurement results (Ascending);
 *   4. only when Ascending was performed: machine classification (Ascending),
 *      and "- End of Certificate -" only when Descending was NOT performed;
 *   5. only when Descending was performed: measurement results (Descending);
 *   6. only when Descending was performed: machine classification
 *      (Descending) and "- End of Certificate -".
 * Every page carries the company logo, address, phone, website (from Company
 * settings, live), "Page x of y", Request No. and Certificate No., and the
 * fixed footer. Every text and table prints in Sarabun. Every table number
 * format is set here (Phase 64B modes): the owner sets nothing in the builder.
 * There is no chart (Phase 66) and no calibration curve.
 *
 * The direction ids are read from the recorder template in the database,
 * never typed in. The document is the one pdfTemplateService.createTemplate
 * writes (same fields, undefined removed, Timestamps for createdAt/updatedAt);
 * phase64cCrossheadCertificatePdfTemplate.test.ts proves that key for key, and
 * prints the template with the SCS-CAL-26040 record.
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
 *   npm.cmd run create:crosshead-certificate -- --recorder-template "Crosshead Displacement ASTM E2309"
 *   npm.cmd run create:crosshead-certificate -- --recorder-template "Crosshead Displacement ASTM E2309" --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { createPdfElement } from '../src/modules/pdf-template-builder/models/PdfElement';
import type {
  PdfDirectionRule,
  PdfElement,
  PdfPage,
  PdfTemplate,
  RecordTableColumnNumberFormat,
  RecordTableHeaderRow,
} from '../src/modules/pdf-template-builder/types';
import type { RecorderTemplate } from '../src/types';

export const CROSSHEAD_CERTIFICATE_TEMPLATE_NAME = 'Crosshead Displacement ASTM E2309 Certificate';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

// Every character outside ASCII is written with String.fromCharCode, so no
// editor or tool can change it silently.
const ch = (code: number) => String.fromCharCode(code);
const APPROX = ch(0x2248); // approximately equal
const PLUS_MINUS = ch(0x00b1); // plus-minus

/** The certificate's font, on every text element and every table (owner decision, as Force 50H2A). */
const FONT = 'Sarabun';

/** The six sentence blocks of "Crosshead Displacement ASTM E2309" (Phase 64A) this template prints. */
export const REQUIRED_BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'REM'] as const;

/** Section M columns, in print order: results, then classification (Error (mm) added, spec section 7). */
export const RESULTS_COLUMNS = ['M_PT', 'M_B1', 'M_B2', 'M_B3', 'M_BAVG', 'M_K', 'M_REPU'];
export const CLASS_COLUMNS = ['M_PT', 'M_EMM', 'M_EP', 'M_RESP', 'M_RP', 'M_CLS'];

/** Phase 64B: with a mode, `decimals` is ignored (written 0). */
const READING: RecordTableColumnNumberFormat = { decimals: 0, mode: 'uucResolution' };
const SIGNIFICANT_2: RecordTableColumnNumberFormat = { decimals: 0, mode: 'significant2' };
const FIXED_5: RecordTableColumnNumberFormat = { decimals: 5 };

/**
 * Owner decisions 64C: machine reading to the decimals of r; standard readings,
 * Average and Error (mm) 5 decimals; k 2 decimals; U and every relative % to
 * 2 significant figures.
 */
export const RESULTS_FORMAT: Record<string, RecordTableColumnNumberFormat> = {
  M_PT: READING,
  M_B1: FIXED_5,
  M_B2: FIXED_5,
  M_B3: FIXED_5,
  M_BAVG: FIXED_5,
  M_K: { decimals: 2 },
  M_REPU: SIGNIFICANT_2,
};
export const CLASS_FORMAT: Record<string, RecordTableColumnNumberFormat> = {
  M_PT: READING,
  M_EMM: FIXED_5,
  M_EP: SIGNIFICANT_2,
  M_RESP: SIGNIFICANT_2,
  M_RP: SIGNIFICANT_2,
};

// --- section 1 The database, as far as this script uses it ---------------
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

// --- section 2 Arguments -------------------------------------------------

export interface ScriptOptions {
  recorderTemplateName: string;
  apply: boolean;
}

export const USAGE = 'Usage: npm.cmd run create:crosshead-certificate -- --recorder-template "<exact name>" [--apply]';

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

// --- section 3 The recorder template -------------------------------------

type DirectionSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions'>;
type ContentSource = Pick<RecorderTemplate, 'sections' | 'reportBlocks'>;

/** Ascending and Descending of the recorder template, by label. Throws unless there are exactly those two. */
export function ascendingAndDescending(recorderTemplate: DirectionSource): { ascending: string; descending: string } {
  const directions = recorderTemplate.directions ?? [];
  const ascending = directions.filter((d) => d.label === 'Ascending');
  const descending = directions.filter((d) => d.label === 'Descending');
  if (directions.length !== 2 || ascending.length !== 1 || descending.length !== 1) {
    const found = directions.map((d) => `${d.id} "${d.label}"`).join(', ') || '(none)';
    throw new Error(
      `Recorder template '${recorderTemplate.name}' must have exactly two directions, labelled "Ascending" and "Descending". Found: ${found}.`,
    );
  }
  return { ascending: ascending[0].id, descending: descending[0].id };
}

/**
 * What this template reads that the recorder template's current content does
 * not hold: text blocks (by id, kind 'text') and table columns
 * (`${sectionId}_${columnId}`). Empty = everything is there.
 */
export function missingFromRecorderTemplate(content: Partial<ContentSource>): { blocks: string[]; columns: string[] } {
  const textBlocks = new Set((content.reportBlocks ?? []).filter((b) => b.kind === 'text').map((b) => b.id));
  const columnKeys = new Set(
    (content.sections ?? []).flatMap((s) => (s.columns ?? []).map((c) => `${s.id}_${c.id}`)),
  );
  return {
    blocks: REQUIRED_BLOCK_IDS.filter((id) => !textBlocks.has(id)),
    columns: [...new Set([...RESULTS_COLUMNS, ...CLASS_COLUMNS])].filter((key) => !columnKeys.has(key)),
  };
}

// --- section 4 The template ----------------------------------------------
//
// A4 portrait = 595 x 842 pt. Left/right margin 28 pt; the header sits in the
// top 100 pt, the footer in the bottom margin. Body text 9 pt, headings 10 pt
// bold, the title 14 pt bold, header and footer 8 pt (as the Force script).

const LEFT = 28;
const BODY_WIDTH = 539;
const LABEL_WIDTH = 120;
const VALUE_X = 150;
const VALUE_WIDTH = 417;
/** One line of 9 pt text (line height 11; Thai 13.05). */
const LINE = 14;
/** Two lines of 9 pt text, for values that can be long (names, addresses, sentences). */
const TWO_LINES = 26;

/** The Excel's static texts (Report sheet), unchanged except where the owner ruled. */
export const STATIC_TEXT = {
  footerReproduction:
    'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  footerResults: 'Results relate only to the items calibrated.',
  formNumber: 'LAB-FM-CP-03-002 Rev.01 Eff. 10-03-2026',
  /** SCS-CP-03 for the Excel's LAB-CP-03, plus the ASTM 15.1.12 sentence (owner, 2026-10-26). */
  method:
    'This device was calibrated using reference standards traceable to the SI unit system. ' +
    'The process follows internal procedure SCS-CP-03 and complies with ASTM E2309/E2309M - 20 requirements. ' +
    'It is recommended that verification be performed in accordance with the latest published issue of ' +
    'Practices E2309/E2309M.',
  /** GLA-26 / TISI (owner confirmed). */
  uncertainty:
    `The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ${APPROX} 2, ` +
    'providing a confidence level of approximately 95.45%. Calculations follow GLA-26 published by the Thai ' +
    'Industrial Standards Institute (TISI).',
  classificationBasis:
    'In accordance with ASTM E2309/E2309M - 20, the machine class is assigned based on the maximum permissible ' +
    'limits as shown in the reference table below.',
  endOfCertificate: '- End of Certificate -',
} as const;

/** Report C47:I52 header, two rows: Class | Relative Resolution | Relative Error | Relative Repeatability. */
const CLASS_TABLE_HEADER: string[][] = [
  ['Class of', 'Relative Resolution', 'Relative Error', 'Relative Repeatability'],
  ['Machine', '% of Reading', '% of Displacement', '% of Displacement'],
];
/** Report C49:I52, % only, a space after the sign as the Excel. */
const CLASS_TABLE_ROWS: string[][] = [
  ['A', '0.25', '0.5', '0.5'],
  ['B', '0.5', '1.0', '1.0'],
  ['C', '1.0', '2.0', '2.0'],
  ['D', '1.5', '3.0', '3.0'],
].map(([cls, ...limits]) => [cls, ...limits.map((limit) => `${PLUS_MINUS} ${limit}`)]);

/** Literal "mm", never "{DIR_UNIT}": Crosshead has no reporting unit (PHASE_60_RESULT section 1 G). */
const MM = 'mm';

/** Report rows 69-71. */
export const RESULTS_HEADER_ROWS: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Machine' },
      { text: 'Verification Apparatus', colSpan: 4 },
      { text: 'Coverage' },
      { text: 'Expanded' },
    ],
  },
  {
    cells: ['Reading', 'Reading 1', 'Reading 2', 'Reading 3', 'Average', 'Factor-k', 'Uncertainty-U'].map((text) => ({ text })),
  },
  { cells: [MM, MM, MM, MM, MM, 'C.F. 95.45%', '%'].map((text) => ({ text })) },
];

/** Report rows 115-117, plus the Error column (spec section 7). */
export const CLASS_HEADER_ROWS: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Machine' },
      { text: 'Error', rowSpan: 2 },
      { text: 'Relative Error', rowSpan: 2 },
      { text: 'Relative Resolution', rowSpan: 2 },
      { text: 'Relative Repeatability', rowSpan: 2 },
      { text: 'Class' },
    ],
  },
  { cells: [{ text: 'Reading' }, { text: 'of' }] },
  { cells: [MM, MM, '% of Displacement', '% of Reading', '% of Displacement', 'Machine'].map((text) => ({ text })) },
];

interface TextOptions {
  width: number;
  height: number;
  fontSize?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  directionRule?: PdfDirectionRule;
}

/**
 * The 6-page certificate template. Elements come from the builder's own
 * factory (createPdfElement) with fixed ids `cc-p<page>-<name>`.
 */
export function buildCrossheadCertificatePdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  const { ascending, descending } = ascendingAndDescending(recorderTemplate);

  const textBase = (id: string, o: TextOptions): Partial<PdfElement> => ({
    id,
    width: o.width,
    height: o.height,
    font: FONT,
    fontSize: o.fontSize ?? 9,
    bold: o.bold ?? false,
    align: o.align ?? 'left',
    ...(o.verticalAlign ? { verticalAlign: o.verticalAlign } : {}),
    ...(o.directionRule ? { directionRule: o.directionRule } : {}),
  });
  /** Fixed text typed into the template. */
  const fixed = (id: string, x: number, y: number, staticText: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), staticText });
  /** One value from the print context. Dates print DD/MM/YYYY. */
  const value = (id: string, x: number, y: number, key: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), dataSource: { type: 'text', key }, dateFormat: 'DD/MM/YYYY' });
  /** A sentence frozen on the record (50D2B); no direction = every performed direction joined with "; ". */
  const sentence = (id: string, x: number, y: number, blockId: string, directionId: string | undefined, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, {
      ...textBase(id, o),
      certificateText: directionId ? { blockId, directionId } : { blockId },
    });
  const image = (id: string, x: number, y: number, key: string, width: number, height: number): PdfElement =>
    createPdfElement('image', x, y, { id, width, height, dataSource: { type: 'image', key }, maintainAspect: true, fitMode: 'contain' });
  const line = (id: string, x1: number, y1: number, x2: number, y2: number): PdfElement =>
    createPdfElement('line', x1, y1, { id, x1, y1, x2, y2, width: 0.75, color: '#000000' });
  const heading = (id: string, y: number, text: string, o: Partial<TextOptions> = {}): PdfElement =>
    fixed(id, LEFT, y, text, { width: BODY_WIDTH, height: LINE, fontSize: 10, bold: true, align: 'center', ...o });
  /** A label in column A and its value in column G, as the Excel's rows. */
  const labelled = (p: string, name: string, y: number, label: string, valueElement: (x: number) => PdfElement): PdfElement[] => [
    fixed(`${p}-${name}-label`, LEFT, y, label, { width: LABEL_WIDTH, height: LINE }),
    valueElement(VALUE_X),
  ];

  /** Logo, address, phone, website and page counter (top), Request/Certificate No., footer - on every page. */
  const header = (p: string): PdfElement[] => [
    image(`${p}-logo`, LEFT, 18, 'company.logo', 150, 50),
    value(`${p}-address`, 330, 18, 'company.address', { width: 237, height: 24, fontSize: 8 }),
    fixed(`${p}-tel-label`, 330, 42, 'Tel.:', { width: 22, height: 11, fontSize: 8 }),
    value(`${p}-phone`, 352, 42, 'company.phone', { width: 215, height: 11, fontSize: 8 }),
    value(`${p}-website`, 330, 53, 'company.website', { width: 237, height: 11, fontSize: 8 }),
    value(`${p}-counter`, 330, 64, 'page.counter', { width: 237, height: 11, fontSize: 8 }),
    fixed(`${p}-request-label`, 380, 82, 'Request No.:', { width: 78, height: 12, bold: true }),
    value(`${p}-request`, 458, 82, 'record.contextSnapshot.job.jobId', { width: 109, height: 12 }),
    fixed(`${p}-certificate-label`, 380, 94, 'Certificate No.:', { width: 78, height: 12, bold: true }),
    value(`${p}-certificate`, 458, 94, 'record.contextSnapshot.item.certificateNumber', { width: 109, height: 12 }),
  ];
  const footer = (p: string): PdfElement[] => [
    fixed(`${p}-footer-reproduction`, LEFT, 806, STATIC_TEXT.footerReproduction, { width: BODY_WIDTH, height: 11, fontSize: 8 }),
    fixed(`${p}-footer-results`, LEFT, 817, STATIC_TEXT.footerResults, { width: 300, height: 11, fontSize: 8 }),
    fixed(`${p}-footer-form`, 330, 817, STATIC_TEXT.formNumber, { width: 237, height: 11, fontSize: 8, align: 'right' }),
  ];

  const item = (key: string) => `record.contextSnapshot.item.${key}`;
  const job = (key: string) => `record.contextSnapshot.job.${key}`;

  // -- Page 1 (Report rows 3-34). No "ID:" row: the Crosshead Excel has none. --
  const p1 = 'cc-p1';
  const signature = (role: 'reviewer' | 'approver', x: number, label: string): PdfElement[] => {
    const key = `record.${role}Signature`;
    const o = { width: 250, height: LINE };
    return [
      fixed(`${p1}-${role}-label`, x, 534, label, { width: 250, height: 12, bold: true }),
      image(`${p1}-${role}-signature`, x, 550, key, 120, 40),
      value(`${p1}-${role}-name`, x, 594, `${key}.signerName`, o),
      value(`${p1}-${role}-position`, x, 608, `${key}.signerPosition`, o),
      value(`${p1}-${role}-date`, x, 622, `${key}.signedDate`, o),
    ];
  };
  const page1: PdfElement[] = [
    ...header(p1),
    fixed(`${p1}-title`, LEFT, 116, '- CERTIFICATE OF CALIBRATION -', { width: BODY_WIDTH, height: 20, fontSize: 14, bold: true, align: 'center' }),
    heading(`${p1}-customer-heading`, 146, '- Customer Information -'),
    ...labelled(p1, 'customer-name', 164, "Customer's Name:", (x) => value(`${p1}-customer-name`, x, 164, job('customerName'), { width: VALUE_WIDTH, height: TWO_LINES })),
    ...labelled(p1, 'customer-address', 190, "Customer's Address:", (x) => value(`${p1}-customer-address`, x, 190, job('customerAddress'), { width: VALUE_WIDTH, height: TWO_LINES })),
    heading(`${p1}-equipment-heading`, 222, '- Equipment Information -'),
    ...labelled(p1, 'equipment-name', 240, "Equipment's Name:", (x) => value(`${p1}-equipment-name`, x, 240, item('name'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'manufacturer', 255, 'Manufacturer:', (x) => value(`${p1}-manufacturer`, x, 255, item('manufacturer'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'model', 270, 'Model/Type:', (x) => value(`${p1}-model`, x, 270, item('model'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'serial', 285, 'Serial Number:', (x) => value(`${p1}-serial`, x, 285, item('serialNumber'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'accessories', 300, 'Accessories:', (x) => value(`${p1}-accessories`, x, 300, item('accessories'), { width: VALUE_WIDTH, height: TWO_LINES })),
    ...labelled(p1, 'mode', 326, 'Mode of Calibration:', (x) => sentence(`${p1}-mode`, x, 326, 'MODE', undefined, { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'range', 341, 'Calibration Range:', (x) => sentence(`${p1}-range`, x, 341, 'RANGE', undefined, { width: VALUE_WIDTH, height: TWO_LINES })),
    ...labelled(p1, 'condition', 367, 'Condition of Machine:', (x) => fixed(`${p1}-condition`, x, 367, 'Normal', { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'location', 382, 'Location of Machine:', (x) => value(`${p1}-location`, x, 382, item('machineLocation'), { width: VALUE_WIDTH, height: TWO_LINES })),
    heading(`${p1}-details-heading`, 414, '- Calibration Details -'),
    ...labelled(p1, 'received', 432, 'Received Date:', (x) => value(`${p1}-received`, x, 432, job('receivedDate'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'calibrated', 447, 'Calibration Date:', (x) => value(`${p1}-calibrated`, x, 447, item('calibrationDate'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'issued', 462, 'Issued Date:', (x) => value(`${p1}-issued`, x, 462, 'record.approvedAt', { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'environment', 477, 'Environmental Condition:', (x) => sentence(`${p1}-environment`, x, 477, 'ENV', undefined, { width: VALUE_WIDTH, height: TWO_LINES })),
    // The Job's Staff name only, no signature (owner, 2026-10-26): frozen at commit (Phase 54A).
    ...labelled(p1, 'calibrated-by', 503, 'Calibrated by:', (x) => value(`${p1}-calibrated-by`, x, 503, job('assignedStaffName'), { width: VALUE_WIDTH, height: LINE })),
    ...signature('reviewer', LEFT, 'Reviewed by:'),
    ...signature('approver', 310, 'Approved by:'),
    ...footer(p1),
  ];

  // -- Page 2 (Report rows 39-59) --
  const p2 = 'cc-p2';
  const paragraph = (id: string, y: number, height: number, text: string): PdfElement =>
    fixed(id, 50, y, text, { width: 517, height });
  // The class table (Report C47:I52): Class | Relative Resolution | Relative Error | Relative Repeatability.
  const colX = [88, 178, 288, 398, 508];
  const top = 334;
  const rowH = 16;
  const rows = CLASS_TABLE_HEADER.length + CLASS_TABLE_ROWS.length;
  const cell = (id: string, c: number, y: number, text: string, bold = false): PdfElement =>
    fixed(id, colX[c], y, text, { width: colX[c + 1] - colX[c], height: rowH, bold, align: 'center', verticalAlign: 'middle' });
  const classTable: PdfElement[] = [
    ...CLASS_TABLE_HEADER.flatMap((row, r) => row.map((text, c) => cell(`${p2}-class-h${r}c${c}`, c, top + rowH * r, text, true))),
    ...CLASS_TABLE_ROWS.flatMap((row, r) =>
      row.map((text, c) => cell(`${p2}-class-r${r}c${c}`, c, top + rowH * (CLASS_TABLE_HEADER.length + r), text)),
    ),
    // Horizontal rules: top, under the two-row header, under each row.
    line(`${p2}-class-line-top`, colX[0], top, colX[4], top),
    ...[2, 3, 4, 5, 6].map((r) => line(`${p2}-class-line-r${r}`, colX[0], top + rowH * r, colX[4], top + rowH * r)),
    // Vertical rules, full height.
    ...colX.map((x, c) => line(`${p2}-class-line-c${c}`, x, top, x, top + rowH * rows)),
  ];
  const page2: PdfElement[] = [
    ...header(p2),
    heading(`${p2}-heading`, 116, '- Methodology Description -'),
    fixed(`${p2}-method-label`, LEFT, 138, 'Calibration Method:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-method`, 152, 48, STATIC_TEXT.method),
    fixed(`${p2}-uncertainty-label`, LEFT, 206, 'Measurement Uncertainty:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-uncertainty`, 220, 48, STATIC_TEXT.uncertainty),
    fixed(`${p2}-basis-label`, LEFT, 274, 'Machine Classification Basis:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-basis`, 288, 36, STATIC_TEXT.classificationBasis),
    ...classTable,
    fixed(`${p2}-standards-label`, LEFT, 446, 'Reference Standards:', { width: BODY_WIDTH, height: 12, bold: true }),
    createPdfElement('standards-table', LEFT, 462, {
      id: `${p2}-standards`, width: BODY_WIDTH, height: 126, fontSize: 9, font: FONT, showManufacturer: true,
    }),
    ...footer(p2),
  ];

  // -- Pages 3-6: one results page and one classification page per direction --
  const recordTable = (
    id: string,
    y: number,
    height: number,
    directionId: string,
    columns: string[],
    headerRows: RecordTableHeaderRow[],
    columnNumberFormat: Record<string, RecordTableColumnNumberFormat>,
  ): PdfElement =>
    createPdfElement('record-table', LEFT, y, {
      id,
      width: BODY_WIDTH,
      height,
      recorderTemplateId: recorderTemplate.id,
      directionId,
      sections: ['M'],
      columns,
      headerRows,
      columnNumberFormat,
      fontSize: 9,
      headerFontSize: 9,
      sectionHeaderFontSize: 9,
      headerStyle: { bold: true, backgroundColor: '#f3f4f6', font: FONT },
      sectionHeaderStyle: { bold: true, backgroundColor: '#e5e7eb', font: FONT },
      cellStyle: { font: FONT },
    });
  /** RES on the left, the direction on the right (Report row 67 / 114). */
  const resAndMode = (p: string, directionId: string, label: string): PdfElement[] => [
    sentence(`${p}-res`, LEFT, 138, 'RES', directionId, { width: 280, height: LINE }),
    fixed(`${p}-mode`, 310, 138, `Mode of Calibration:   ${label}`, { width: 257, height: LINE }),
  ];

  /** Report rows 66-92. */
  const resultsPage = (p: string, directionId: string, label: 'Ascending' | 'Descending'): PdfElement[] => [
    ...header(p),
    heading(`${p}-heading`, 116, '- Measurement Results -'),
    ...resAndMode(p, directionId, label),
    sentence(`${p}-llv`, LEFT, 153, 'LLV', directionId, { width: BODY_WIDTH, height: LINE }),
    // Room for 20 calibration points: the 3-row header measures 57 pt and each
    // row 19 pt, so 437 pt; the test prints 20 points.
    recordTable(`${p}-results`, 172, 450, directionId, RESULTS_COLUMNS, RESULTS_HEADER_ROWS, RESULTS_FORMAT),
    ...footer(p),
  ];

  /** Report rows 113-128 (the chart between results and classification is Phase 66). */
  const classificationPage = (p: string, directionId: string, label: 'Ascending' | 'Descending', endRule: PdfDirectionRule | undefined): PdfElement[] => [
    ...header(p),
    heading(`${p}-heading`, 116, '- Machine Classification -'),
    ...resAndMode(p, directionId, label),
    // Room for 20 calibration points: header 57 pt + 20 rows of 19 pt = 437 pt.
    recordTable(`${p}-classification`, 158, 450, directionId, CLASS_COLUMNS, CLASS_HEADER_ROWS, CLASS_FORMAT),
    // The free remark only (owner): five Latin lines, four Thai (the test measures it).
    sentence(`${p}-rem`, LEFT, 616, 'REM', directionId, { width: BODY_WIDTH, height: 56 }),
    heading(`${p}-end`, 776, STATIC_TEXT.endOfCertificate, endRule ? { directionRule: endRule } : {}),
    ...footer(p),
  ];

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `cc-page-${pageNumber}`,
    pageNumber,
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    ...(directionRule ? { directionRule } : {}),
  });
  const performed = (directionId: string): PdfDirectionRule => ({ directionId, when: 'performed' });

  const pages: PdfPage[] = [
    page(1, page1),
    page(2, page2),
    page(3, resultsPage('cc-p3', ascending, 'Ascending'), performed(ascending)),
    page(4, classificationPage('cc-p4', ascending, 'Ascending', { directionId: descending, when: 'notPerformed' }), performed(ascending)),
    page(5, resultsPage('cc-p5', descending, 'Descending'), performed(descending)),
    page(6, classificationPage('cc-p6', descending, 'Descending', undefined), performed(descending)),
  ];

  return {
    name: CROSSHEAD_CERTIFICATE_TEMPLATE_NAME,
    description: `Crosshead displacement calibration certificate (ASTM E2309), laid out as the Excel Report sheet, for '${recorderTemplate.name}'. Created by script (Phase 64C).`,
    scope: 'calibrationRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// --- section 5 The document - what pdfTemplateService.createTemplate writes
//
// `templateToDocument` and `removeUndefined` (pdfTemplateService.ts) are not
// exported, so their rules are restated here for the call createTemplate makes
// (metadata = { createdAt, updatedAt } of now, no author), as in the 50H2
// script. The test compares the result with what createTemplate actually writes.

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

// --- section 6 The checks and the run ------------------------------------

export type ScriptOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; document: Record<string, any> }
  | { kind: 'written'; lines: string[]; document: Record<string, any>; id: string };

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

const PAGE_DESCRIPTIONS = (ascending: string, descending: string): string[] => [
  'always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by',
  'always - methodology, class table, reference standards',
  `only when Ascending (${ascending}) was performed - measurement results (Ascending)`,
  `only when Ascending (${ascending}) was performed - machine classification (Ascending), End of Certificate only when Descending (${descending}) was NOT performed`,
  `only when Descending (${descending}) was performed - measurement results (Descending)`,
  `only when Descending (${descending}) was performed - machine classification (Descending), End of Certificate`,
];

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createCrossheadCertificatePdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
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
    template = buildCrossheadCertificatePdfTemplate(recorderTemplate);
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
      'Use the recorder template "Crosshead Displacement ASTM E2309" with its six text blocks (Phase 64A).',
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', CROSSHEAD_CERTIFICATE_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${CROSSHEAD_CERTIFICATE_TEMPLATE_NAME}' already exists, so nothing is created:`,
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
    `PDF template:      ${CROSSHEAD_CERTIFICATE_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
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
    ? `APPLY mode - one new PDF template '${CROSSHEAD_CERTIFICATE_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createCrossheadCertificatePdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createCrossheadCertificatePdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
