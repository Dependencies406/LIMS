/**
 * Phase 88E - writes ONE PDF template: the Extensometer calibration
 * certificate (ISO 9513:2012, procedure SCS-CP-02), laid out as the Excel
 * Report sheet (Extensometer Record_Template.xlsm) with the owner's rulings
 * E1-E10 (docs/PHASE_88D2_STATUS.md, 88E row). Its code is copied from the
 * Crosshead Speed script (createCrossheadSpeedCertificatePdfTemplate.ts,
 * Phase 67G), not imported, so a later Speed edit cannot change Extensometer.
 * The only imports from other scripts are buildPdfTemplateDocument, the
 * script types and LONG_DATE_FORMAT.
 *
 * The template is named exactly "Extensometer ISO 9513 Certificate", module
 * "Calibration certificate (Record)" (scope 'calibrationRecords'), A4
 * portrait, five pages:
 *   1. always: customer, equipment and calibration details (Extensometer
 *      Type, Direction, Condition, Location, Environmental Condition;
 *      Calibrated by = the Job's Staff name, no signature), Approved by only
 *      (ruling E7); the four record dates print "MMMM D, YYYY";
 *   2. always: methodology (ruling E6), the ISO 9513 Table 2 class table,
 *      reference standards (with Manufacturer, Due Date "MMMM D, YYYY");
 *   3. only when Range 1 was performed: its 12-column results table (E1),
 *      class sentence, gauge-length type, notes, free remark;
 *   4. only when Range 2 was performed: the same for Range 2;
 *   5. only when Range 3 was performed: the same for Range 3.
 * "- End of Certificate -" prints under a range's results when the NEXT range
 * was not performed (Range 3: always) - ruling E9. Ranges are used in order;
 * Range 1 + Range 3 without Range 2 prints it twice (accepted).
 * No chart page (E3); per-measurement gauge-length results go to the data
 * record (E2, Phase 88F).
 *
 * The page-1 sentences that are the same for every range (TYPE, COND) are
 * bound to Range 1, so they print once (the sentence picker has no
 * de-duplication: certificateTextSource.ts :48-55). DIRN and ENV print every
 * performed range joined with "; ".
 *
 * Every page carries the company logo, address, phone, website (from Company
 * settings, live), "Page x of y", Request No. and Certificate No., and the
 * fixed footer with the form number LAB-FM-CP-02-002 Rev.00 (E5; the Eff.
 * date comes later - the script must be re-run then). Every text and table
 * prints in Sarabun. Every table number format is set here (E10): the owner
 * sets nothing in the builder.
 *
 * The direction ids must be exactly R1, R2, R3 (the Extensometer template);
 * the script stops naming what it found otherwise. The document is the one
 * pdfTemplateService.createTemplate writes (buildPdfTemplateDocument, 64C);
 * phase88eExtensometerCertificate.test.ts proves that key for key, and prints
 * the template with the spec §6 record.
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
 *   npm.cmd run create:extensometer-certificate -- --recorder-template "Extensometer ISO 9513"
 *   npm.cmd run create:extensometer-certificate -- --recorder-template "Extensometer ISO 9513" --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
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
import {
  buildPdfTemplateDocument,
  type ScriptDb,
  type ScriptDocSnapshot,
  type ScriptOptions,
  type ScriptOutcome,
} from './createCrossheadCertificatePdfTemplate';
import { LONG_DATE_FORMAT } from './createCrossheadCertificateRev2PdfTemplate';

export const EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME = 'Extensometer ISO 9513 Certificate';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

/** The recorder template this certificate is made for (Phases 88C-88E). */
const EXTENSOMETER_RECORDER_TEMPLATE_NAME = 'Extensometer ISO 9513';

// Every character outside ASCII is written with String.fromCharCode, so no
// editor or tool can change it silently.
const ch = (code: number) => String.fromCharCode(code);
const PLUS_MINUS = ch(0x00b1); // plus-minus
const MICRO = ch(0x00b5); // micro sign

/** The certificate's font, on every text element and every table (owner decision, as Force 50H2A). */
const FONT = 'Sarabun';

/** The three ranges, in order: the Extensometer template's direction ids (base fixture). */
export const RANGE_IDS = ['R1', 'R2', 'R3'] as const;

/** The seven sentence blocks of "Extensometer ISO 9513" (88D six + 88E TYPE) this template prints. */
export const REQUIRED_BLOCK_IDS = ['TYPE', 'DIRN', 'GLT', 'ENV', 'CLS', 'COND', 'REM'] as const;

/** Section M columns, in print order (ruling E1). */
export const RESULTS_COLUMNS = ['M_NOM', 'M_X', 'M_LI1', 'M_LI2', 'M_LI3', 'M_QAVG', 'M_DQ', 'M_QBP', 'M_ARES', 'M_K', 'M_REPU', 'M_CPT'];

/** Phase 64B: with a mode, `decimals` is ignored (written 0). */
const SIGNIFICANT_2: RecordTableColumnNumberFormat = { decimals: 0, mode: 'significant2' };
const FIXED_3: RecordTableColumnNumberFormat = { decimals: 3 };
const FIXED_5: RecordTableColumnNumberFormat = { decimals: 5 };

/**
 * Ruling E10: Nominal 3 decimals; lt mean and li runs 5; mean relative bias,
 * spread and largest bias 3; relative resolution 2 significant figures; k 2;
 * U 2 significant figures (already rounded UP by up2). Point class has no format.
 */
export const RESULTS_FORMAT: Record<string, RecordTableColumnNumberFormat> = {
  M_NOM: FIXED_3,
  M_X: FIXED_5,
  M_LI1: FIXED_5,
  M_LI2: FIXED_5,
  M_LI3: FIXED_5,
  M_QAVG: FIXED_3,
  M_DQ: FIXED_3,
  M_QBP: FIXED_3,
  M_ARES: SIGNIFICANT_2,
  M_K: { decimals: 2 },
  M_REPU: SIGNIFICANT_2,
};

// --- section 1 Arguments -------------------------------------------------

export const USAGE = 'Usage: npm.cmd run create:extensometer-certificate -- --recorder-template "<exact name>" [--apply]';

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

// --- section 2 The recorder template -------------------------------------

type DirectionSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions'>;
type ContentSource = Pick<RecorderTemplate, 'sections' | 'reportBlocks'>;

const describeDirections = (recorderTemplate: DirectionSource): string => {
  const directions = recorderTemplate.directions ?? [];
  return directions.length === 0 ? 'none' : directions.map((d) => `${d.id} "${d.label}"`).join(', ');
};

/** Throws unless the recorder template's directions are exactly R1, R2, R3, in that order. */
export function assertRanges(recorderTemplate: DirectionSource): void {
  const ids = (recorderTemplate.directions ?? []).map((d) => d.id);
  if (ids.length !== RANGE_IDS.length || ids.some((id, i) => id !== RANGE_IDS[i])) {
    throw new Error(
      `Recorder template '${recorderTemplate.name}' must have exactly three directions with the ids R1, R2, R3, ` +
        `in that order. Found: ${describeDirections(recorderTemplate)}.`,
    );
  }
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
    columns: RESULTS_COLUMNS.filter((key) => !columnKeys.has(key)),
  };
}

// --- section 3 The template ----------------------------------------------
//
// A4 portrait = 595 x 842 pt. Left/right margin 28 pt; the header sits in the
// top 100 pt, the footer from 806. Body text 9 pt (line height 11), headings
// 10 pt bold, the title 14 pt bold, header, footer and the table notes 8 pt
// (line height 10), as 67G.

const LEFT = 28;
const BODY_WIDTH = 539;
const LABEL_WIDTH = 120;
const VALUE_X = 150;
const VALUE_WIDTH = 417;
/** One line of 9 pt text (line height 11; Thai 13.05). */
const LINE = 14;
/** Two lines of 9 pt text, for values that can be long (names, addresses, sentences). */
const TWO_LINES = 26;
/** Three lines of 9 pt text: the Environmental Condition of three ranges. */
const THREE_LINES = 40;

/** The Excel's static texts (Report sheet), as the owner ruled (E5, E6). */
export const STATIC_TEXT = {
  footerReproduction:
    'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  footerResults: 'Results relate only to the items calibrated.',
  /** CP-02 3.11.1 names the form; no Eff. date yet (ruling E5). */
  formNumber: 'LAB-FM-CP-02-002 Rev.00',
  /** Report!A41 adapted: 95.45 %, SCS-CP-02 (ruling E6). */
  method:
    'The extensometer system was calibrated by comparison with reference length standards in accordance with ' +
    'ISO 9513:2012 and the in-house calibration procedure SCS-CP-02. Three series of measurements were performed ' +
    'in each calibration range in the stated direction. The uncertainty of measurement was evaluated in accordance ' +
    'with the GUM (JCGM 100:2008). The reported expanded uncertainty is the combined standard uncertainty ' +
    'multiplied by the coverage factor k, obtained from the t-distribution for the effective degrees of freedom, ' +
    'corresponding to a coverage probability of approximately 95.45 %. Classification is based on ISO 9513:2012 ' +
    'Table 2; the measurement uncertainty has not been subtracted when stating the class.',
  classificationLabel: 'Classification Criteria (ISO 9513:2012, Table 2):',
  classificationFootnote: 'For resolution and bias, the relative or the absolute value, whichever is greater, applies.',
  /** Under every results table, 8 pt. */
  notes:
    'Mean Rel. Bias q = mean relative bias of the 3 runs; Rel. Bias Spread = largest minus smallest relative bias ' +
    'of the 3 runs; Largest Bias qb = the absolute bias of largest magnitude; Rel. Resolution = r / li x 100; ' +
    'U = expanded uncertainty, k from the effective degrees of freedom (coverage probability approximately ' +
    '95.45 %). The class is valid only for the stated direction; the uncertainty has not been subtracted.',
  endOfCertificate: '- End of Certificate -',
} as const;

/** ISO 9513:2012 Table 2: Class spans both header rows; the other five columns have a name and a symbol (unit) row. */
const CLASS_TABLE_HEADER: string[][] = [
  ['Gauge-length error', 'Rel. resolution', 'Resolution', 'Rel. bias', 'Bias'],
  ['qLe (%)', 'ares (%)', `r (${MICRO}m)`, 'qrb (%)', `qb (${MICRO}m)`],
];
/** Class | qLe | ares | r | qrb | qb - a space after the sign, as 64C. */
const CLASS_TABLE_ROWS: string[][] = [
  ['0.2', '0.2', '0.1', '0.2', '0.2', '0.6'],
  ['0.5', '0.5', '0.25', '0.5', '0.5', '1.5'],
  ['1', '1.0', '0.5', '1.0', '1.0', '3.0'],
  ['2', '2.0', '1.0', '2.0', '2.0', '6.0'],
].map(([cls, qle, ares, r, qrb, qb]) => [cls, `${PLUS_MINUS} ${qle}`, ares, r, `${PLUS_MINUS} ${qrb}`, `${PLUS_MINUS} ${qb}`]);

/** The 12-column header, three rows (PHASE_88E_PROMPT Task 3); the Point Class unit cell is empty. */
export const RESULTS_HEADER_ROWS: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Nominal' },
      { text: 'Standard' },
      { text: 'Extensometer Reading li', colSpan: 3 },
      { text: 'Mean Rel.' },
      { text: 'Rel. Bias' },
      { text: 'Largest' },
      { text: 'Rel.' },
      { text: 'Coverage' },
      { text: 'Expanded' },
      { text: 'Point' },
    ],
  },
  {
    cells: ['Length', 'Mean lt', 'Run 1', 'Run 2', 'Run 3', 'Bias q', 'Spread', 'Bias qb', 'Resolution', 'Factor-k', 'Uncertainty-U', 'Class']
      .map((text) => ({ text })),
  },
  {
    cells: ['mm', 'mm', 'mm', 'mm', 'mm', '%', '%', `${MICRO}m`, '%', 'C.F. 95.45%', '%', ''].map((text) => ({ text })),
  },
];

interface TextOptions {
  width: number;
  height: number;
  fontSize?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  dateFormat?: string;
}

/**
 * The 5-page certificate template. Elements come from the builder's own
 * factory (createPdfElement) with fixed ids `ex-p<page>-<name>`.
 */
export function buildExtensometerCertificatePdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  assertRanges(recorderTemplate);

  const textBase = (id: string, o: TextOptions): Partial<PdfElement> => ({
    id,
    width: o.width,
    height: o.height,
    font: FONT,
    fontSize: o.fontSize ?? 9,
    bold: o.bold ?? false,
    align: o.align ?? 'left',
    ...(o.verticalAlign ? { verticalAlign: o.verticalAlign } : {}),
  });
  /** Fixed text typed into the template. */
  const fixed = (id: string, x: number, y: number, staticText: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), staticText });
  /** One value from the print context. Dates print DD/MM/YYYY unless the option says otherwise. */
  const value = (id: string, x: number, y: number, key: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), dataSource: { type: 'text', key }, dateFormat: o.dateFormat ?? 'DD/MM/YYYY' });
  /** A sentence frozen on the record (50D2B); no direction = every performed range joined with "; ". */
  const sentence = (id: string, x: number, y: number, blockId: string, directionId: string | undefined, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, {
      ...textBase(id, o),
      certificateText: directionId ? { blockId, directionId } : { blockId },
    });
  const image = (id: string, x: number, y: number, key: string, width: number, height: number): PdfElement =>
    createPdfElement('image', x, y, { id, width, height, dataSource: { type: 'image', key }, maintainAspect: true, fitMode: 'contain' });
  const line = (id: string, x1: number, y1: number, x2: number, y2: number): PdfElement =>
    createPdfElement('line', x1, y1, { id, x1, y1, x2, y2, width: 0.75, color: '#000000' });
  const heading = (id: string, y: number, text: string): PdfElement =>
    fixed(id, LEFT, y, text, { width: BODY_WIDTH, height: LINE, fontSize: 10, bold: true, align: 'center' });
  /** A label in column A and its value in column G, as the Excel's rows. */
  const labelled = (p: string, name: string, y: number, label: string, valueElement: (x: number) => PdfElement): PdfElement[] => [
    fixed(`${p}-${name}-label`, LEFT, y, label, { width: LABEL_WIDTH, height: LINE }),
    valueElement(VALUE_X),
  ];

  /** Logo, address, phone, website and page counter (top), Request/Certificate No. - on every page. */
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
  const longDate = { dateFormat: LONG_DATE_FORMAT };
  const [range1, range2, range3] = RANGE_IDS;

  // -- Page 1: 67G's page 1 with the Extensometer rows; Approved by only (E7). --
  const p1 = 'ex-p1';
  const signature = (role: 'approver', x: number, label: string): PdfElement[] => {
    const key = `record.${role}Signature`;
    const o = { width: 250, height: LINE };
    return [
      fixed(`${p1}-${role}-label`, x, 546, label, { width: 250, height: 12, bold: true }),
      image(`${p1}-${role}-signature`, x, 562, key, 120, 40),
      value(`${p1}-${role}-name`, x, 606, `${key}.signerName`, o),
      value(`${p1}-${role}-position`, x, 620, `${key}.signerPosition`, o),
      value(`${p1}-${role}-date`, x, 634, `${key}.signedDate`, { ...o, ...longDate }),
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
    // TYPE and COND are the same for every range: bound to Range 1, so they print once.
    ...labelled(p1, 'type', 326, 'Extensometer Type:', (x) => sentence(`${p1}-type`, x, 326, 'TYPE', range1, { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'direction', 341, 'Direction:', (x) => sentence(`${p1}-direction`, x, 341, 'DIRN', undefined, { width: VALUE_WIDTH, height: TWO_LINES })),
    ...labelled(p1, 'condition', 367, 'Condition of Equipment:', (x) => sentence(`${p1}-condition`, x, 367, 'COND', range1, { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'location', 382, 'Location of Equipment:', (x) => value(`${p1}-location`, x, 382, item('machineLocation'), { width: VALUE_WIDTH, height: TWO_LINES })),
    heading(`${p1}-details-heading`, 414, '- Calibration Details -'),
    ...labelled(p1, 'received', 432, 'Received Date:', (x) => value(`${p1}-received`, x, 432, job('receivedDate'), { width: VALUE_WIDTH, height: LINE, ...longDate })),
    ...labelled(p1, 'calibrated', 447, 'Calibration Date:', (x) => value(`${p1}-calibrated`, x, 447, item('calibrationDate'), { width: VALUE_WIDTH, height: LINE, ...longDate })),
    ...labelled(p1, 'issued', 462, 'Issued Date:', (x) => value(`${p1}-issued`, x, 462, 'record.approvedAt', { width: VALUE_WIDTH, height: LINE, ...longDate })),
    ...labelled(p1, 'environment', 477, 'Environmental Condition:', (x) => sentence(`${p1}-environment`, x, 477, 'ENV', undefined, { width: VALUE_WIDTH, height: THREE_LINES })),
    // The Job's Staff name only, no signature: frozen at commit (Phase 54A).
    ...labelled(p1, 'calibrated-by', 521, 'Calibrated by:', (x) => value(`${p1}-calibrated-by`, x, 521, job('assignedStaffName'), { width: VALUE_WIDTH, height: LINE })),
    ...signature('approver', LEFT, 'Approved by:'),
    ...footer(p1),
  ];

  // -- Page 2: methodology, ISO 9513 Table 2, reference standards --
  const p2 = 'ex-p2';
  const paragraph = (id: string, y: number, height: number, text: string): PdfElement =>
    fixed(id, 50, y, text, { width: 517, height });
  // The class table: Class | qLe | ares | r | qrb | qb, centred, drawn as 67G's.
  const colX = [43, 103, 193, 283, 373, 463, 553];
  const top = 270;
  const rowH = 16;
  const headerRows = CLASS_TABLE_HEADER.length;
  const rows = headerRows + CLASS_TABLE_ROWS.length;
  const cell = (id: string, c: number, y: number, text: string, bold = false, height = rowH): PdfElement =>
    fixed(id, colX[c], y, text, { width: colX[c + 1] - colX[c], height, bold, align: 'center', verticalAlign: 'middle' });
  const lastX = colX[colX.length - 1];
  const classTable: PdfElement[] = [
    // "Class" spans both header rows.
    cell(`${p2}-class-h0c0`, 0, top, 'Class', true, rowH * headerRows),
    ...CLASS_TABLE_HEADER.flatMap((row, r) => row.map((text, c) => cell(`${p2}-class-h${r}c${c + 1}`, c + 1, top + rowH * r, text, true))),
    ...CLASS_TABLE_ROWS.flatMap((row, r) =>
      row.map((text, c) => cell(`${p2}-class-r${r}c${c}`, c, top + rowH * (headerRows + r), text)),
    ),
    // Horizontal rules: top; between the two header rows (not across Class); under the header and under each row.
    line(`${p2}-class-line-top`, colX[0], top, lastX, top),
    line(`${p2}-class-line-r1`, colX[1], top + rowH, lastX, top + rowH),
    ...[2, 3, 4, 5, 6].map((r) => line(`${p2}-class-line-r${r}`, colX[0], top + rowH * r, lastX, top + rowH * r)),
    // Vertical rules, full height.
    ...colX.map((x, c) => line(`${p2}-class-line-c${c}`, x, top, x, top + rowH * rows)),
  ];
  const tableBottom = top + rowH * rows;
  const page2: PdfElement[] = [
    ...header(p2),
    heading(`${p2}-heading`, 116, '- Methodology Description -'),
    fixed(`${p2}-method-label`, LEFT, 138, 'Calibration Method:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-method`, 152, 92, STATIC_TEXT.method),
    fixed(`${p2}-class-label`, LEFT, 252, STATIC_TEXT.classificationLabel, { width: BODY_WIDTH, height: 12, bold: true }),
    ...classTable,
    paragraph(`${p2}-footnote`, tableBottom + 6, LINE, STATIC_TEXT.classificationFootnote),
    fixed(`${p2}-standards-label`, LEFT, 398, 'Reference Standards:', { width: BODY_WIDTH, height: 12, bold: true }),
    createPdfElement('standards-table', LEFT, 414, {
      id: `${p2}-standards`, width: BODY_WIDTH, height: 126, fontSize: 9, font: FONT, showManufacturer: true,
      dueDateFormat: LONG_DATE_FORMAT,
    }),
    ...footer(p2),
  ];

  // -- Pages 3-5: one results page per range --
  const recordTable = (id: string, directionId: string): PdfElement =>
    createPdfElement('record-table', LEFT, 176, {
      id,
      width: BODY_WIDTH,
      height: 430,
      recorderTemplateId: recorderTemplate.id,
      directionId,
      sections: ['M'],
      columns: RESULTS_COLUMNS,
      headerRows: RESULTS_HEADER_ROWS,
      columnNumberFormat: RESULTS_FORMAT,
      fontSize: 9,
      headerFontSize: 9,
      sectionHeaderFontSize: 9,
      headerStyle: { bold: true, backgroundColor: '#f3f4f6', font: FONT },
      sectionHeaderStyle: { bold: true, backgroundColor: '#e5e7eb', font: FONT },
      cellStyle: { font: FONT },
    });

  /**
   * One range: heading, CLS (full width), gauge-length type, the table (room
   * for 20 points), the notes, the free remark, End of Certificate under the
   * remark when `endUnlessPerformed` was not performed (no id = always).
   */
  const resultsPage = (n: 3 | 4 | 5, directionId: string, endUnlessPerformed: string | undefined): PdfElement[] => {
    const p = `ex-p${n}`;
    const end = heading(`${p}-end`, 734, STATIC_TEXT.endOfCertificate);
    return [
      ...header(p),
      heading(`${p}-heading`, 116, `- Displacement Results - Range ${n - 2} -`),
      sentence(`${p}-cls`, LEFT, 138, 'CLS', directionId, { width: BODY_WIDTH, height: LINE }),
      ...labelled(p, 'glt', 154, 'Gauge-length type:', (x) => sentence(`${p}-glt`, x, 154, 'GLT', directionId, { width: VALUE_WIDTH, height: LINE })),
      recordTable(`${p}-results`, directionId),
      fixed(`${p}-notes`, LEFT, 612, STATIC_TEXT.notes, { width: BODY_WIDTH, height: 52, fontSize: 8 }),
      // The free remark only (owner): five Latin lines, four Thai. The mounting position goes here (E4).
      sentence(`${p}-rem`, LEFT, 670, 'REM', directionId, { width: BODY_WIDTH, height: 56 }),
      endUnlessPerformed ? { ...end, directionRule: { directionId: endUnlessPerformed, when: 'notPerformed' } } : end,
      ...footer(p),
    ];
  };

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `ex-page-${pageNumber}`,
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
    page(3, resultsPage(3, range1, range2), performed(range1)),
    page(4, resultsPage(4, range2, range3), performed(range2)),
    page(5, resultsPage(5, range3, undefined), performed(range3)),
  ];

  return {
    name: EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME,
    description:
      `Extensometer calibration certificate (ISO 9513:2012, SCS-CP-02), one results page per range, for '${recorderTemplate.name}'. ` +
      'Created by script (Phase 88E).',
    scope: 'calibrationRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// --- section 4 The checks and the run ------------------------------------

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

const PAGE_DESCRIPTIONS: string[] = [
  'always - customer, equipment and calibration details, Calibrated by, Approved by',
  'always - methodology, classification criteria (ISO 9513 Table 2), reference standards',
  'only when Range 1 (R1) was performed - results (Range 1); End of Certificate when Range 2 (R2) was not performed',
  'only when Range 2 (R2) was performed - results (Range 2); End of Certificate when Range 3 (R3) was not performed',
  'only when Range 3 (R3) was performed - results (Range 3), End of Certificate',
];

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createExtensometerCertificatePdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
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

  // 2. The template (throws unless the directions are exactly R1, R2, R3).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildExtensometerCertificatePdfTemplate(recorderTemplate);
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
      `Use the recorder template "${EXTENSOMETER_RECORDER_TEMPLATE_NAME}" with its seven certificate text blocks (Phases 88D and 88E).`,
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'scope'])),
      'Archive or rename it in PDF Templates first.',
    );
  }

  // 5. Report, then write only with --apply.
  const document = buildPdfTemplateDocument(template);
  const pages = template.pages ?? [];
  const lines = [
    `Recorder template: ${recorderTemplate.name} (id ${recorderTemplate.id})`,
    `Ranges:            ${describeDirections(recorderTemplate)}`,
    `PDF template:      ${EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
    `Pages:             ${pages.length}`,
    `Elements:          ${pages.reduce((sum, p) => sum + p.elements.length, 0)}`,
    ...pages.map((p, i) => `  page ${p.pageNumber}: ${p.elements.length} elements, ${PAGE_DESCRIPTIONS[i]}`),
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
    ? `APPLY mode - one new PDF template '${EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createExtensometerCertificatePdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createExtensometerCertificatePdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
