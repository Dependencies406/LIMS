/**
 * Phase 67G - writes ONE PDF template: the Crosshead speed calibration
 * certificate (ASTM E2658), laid out as the Excel Report sheet
 * (docs/reference/Example-Crosshead Speed.xlsb). Its code is copied from the
 * Displacement scripts (createCrossheadCertificatePdfTemplate.ts, Phase 64C,
 * and createCrossheadCertificateRev2PdfTemplate.ts, Phase 66B), not imported,
 * so a later Displacement edit cannot change Speed. The only imports from them
 * are ascendingAndDescending, buildPdfTemplateDocument, the script types and
 * LONG_DATE_FORMAT.
 *
 * The template is named exactly "Crosshead Speed ASTM E2658 Certificate",
 * module "Calibration certificate (Record)" (scope 'calibrationRecords'), A4
 * portrait, five pages:
 *   1. always: customer, equipment and calibration details (Calibrated by =
 *      the Job's Staff name, no signature), Reviewed by / Approved by; the
 *      five record dates print "MMMM D, YYYY";
 *   2. always: methodology, the class table (Relative Error, Relative
 *      Repeatability), reference standards (with Manufacturer, Due Date
 *      "MMMM D, YYYY");
 *   3. only when Ascending was performed: measurement results (Ascending),
 *      one 12-column table, results and classification together;
 *   4. only when Descending was performed: the same for Descending;
 *   5. always: the Calibration Curve (Ascending and Descending) and
 *      "- End of Certificate -" under it.
 * So a record with both directions prints 5 pages, one direction 4.
 * Every page carries the company logo, address, phone, website (from Company
 * settings, live), "Page x of y", Request No. and Certificate No., and the
 * fixed footer. Every text, table and the chart print in Sarabun. Every table
 * number format is set here (Phase 64B modes): the owner sets nothing in the
 * builder.
 *
 * The direction ids are read from the recorder template in the database,
 * never typed in. The document is the one pdfTemplateService.createTemplate
 * writes (buildPdfTemplateDocument, 64C); phase67gCrossheadSpeedCertificate.test.ts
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
 *   npm.cmd run create:crosshead-speed-certificate -- --recorder-template "Crosshead Speed ASTM E2658"
 *   npm.cmd run create:crosshead-speed-certificate -- --recorder-template "Crosshead Speed ASTM E2658" --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createPdfElement } from '../src/modules/pdf-template-builder/models/PdfElement';
import type {
  ChartElement,
  PdfDirectionRule,
  PdfElement,
  PdfPage,
  PdfTemplate,
  RecordTableColumnNumberFormat,
  RecordTableHeaderRow,
} from '../src/modules/pdf-template-builder/types';
import type { RecorderTemplate } from '../src/types';
import {
  ascendingAndDescending,
  buildPdfTemplateDocument,
  type ScriptDb,
  type ScriptDocSnapshot,
  type ScriptOptions,
  type ScriptOutcome,
} from './createCrossheadCertificatePdfTemplate';
import { LONG_DATE_FORMAT } from './createCrossheadCertificateRev2PdfTemplate';

export const CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME = 'Crosshead Speed ASTM E2658 Certificate';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

/** The recorder template this certificate is made for (Phase 67F). */
const SPEED_RECORDER_TEMPLATE_NAME = 'Crosshead Speed ASTM E2658';

// Every character outside ASCII is written with String.fromCharCode, so no
// editor or tool can change it silently.
const ch = (code: number) => String.fromCharCode(code);
const APPROX = ch(0x2248); // approximately equal
const PLUS_MINUS = ch(0x00b1); // plus-minus

/** The certificate's font, on every text element, every table and the chart (owner decision, as Force 50H2A). */
const FONT = 'Sarabun';

/** The five sentence blocks of "Crosshead Speed ASTM E2658" (Phase 67F) this template prints. No LLV: E2658 has none. */
export const REQUIRED_BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'REM'] as const;

/** Section M columns, in print order: one table, results and classification together (owner ruling 67G). */
export const RESULTS_COLUMNS = ['M_S', 'M_V1', 'M_V2', 'M_V3', 'M_VAVG', 'M_E1P', 'M_E2P', 'M_E3P', 'M_REP', 'M_K', 'M_REPU', 'M_CLS'];

/** Phase 64B: with a mode, `decimals` is ignored (written 0). */
const SETTING: RecordTableColumnNumberFormat = { decimals: 0, mode: 'uucResolution' };
const SIGNIFICANT_2: RecordTableColumnNumberFormat = { decimals: 0, mode: 'significant2' };
const FIXED_5: RecordTableColumnNumberFormat = { decimals: 5 };

/**
 * Owner rulings 67G: Setting to the decimals of r; actual speeds and Average
 * 5 decimals; Error Run 1-3 and Repeatability % to 2 significant figures; k 2
 * decimals; U 2 significant figures. Class has no format.
 */
export const RESULTS_FORMAT: Record<string, RecordTableColumnNumberFormat> = {
  M_S: SETTING,
  M_V1: FIXED_5,
  M_V2: FIXED_5,
  M_V3: FIXED_5,
  M_VAVG: FIXED_5,
  M_E1P: SIGNIFICANT_2,
  M_E2P: SIGNIFICANT_2,
  M_E3P: SIGNIFICANT_2,
  M_REP: SIGNIFICANT_2,
  M_K: { decimals: 2 },
  M_REPU: SIGNIFICANT_2,
};

/** The five record dates of page 1. No other element's dateFormat changes. */
export const LONG_DATE_IDS = [
  'cs-p1-received',
  'cs-p1-calibrated',
  'cs-p1-issued',
  'cs-p1-reviewer-date',
  'cs-p1-approver-date',
] as const;

// --- section 1 Arguments -------------------------------------------------

export const USAGE = 'Usage: npm.cmd run create:crosshead-speed-certificate -- --recorder-template "<exact name>" [--apply]';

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
// top 100 pt, the footer in the bottom margin. Body text 9 pt, headings 10 pt
// bold, the title 14 pt bold, header and footer 8 pt (as 64C).

const LEFT = 28;
const BODY_WIDTH = 539;
const LABEL_WIDTH = 120;
const VALUE_X = 150;
const VALUE_WIDTH = 417;
/** One line of 9 pt text (line height 11; Thai 13.05). */
const LINE = 14;
/** Two lines of 9 pt text, for values that can be long (names, addresses, sentences). */
const TWO_LINES = 26;

/** Page 5: the chart box, and End of Certificate 16 pt under it (as 66B). */
const CHART_Y = 140;
const CHART_HEIGHT = 460;
const END_GAP = 16;

/** The Excel's static texts (Report sheet), unchanged except where the owner ruled. */
export const STATIC_TEXT = {
  footerReproduction:
    'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  footerResults: 'Results relate only to the items calibrated.',
  formNumber: 'LAB-FM-CP-04-002 Rev.01 Eff. 10-03-2026',
  /** Names the standard by its title (owner ruling 67G). */
  method:
    'This device was calibrated using reference standards traceable to the SI unit system. ' +
    'The process follows internal procedure SCS-CP-04 and complies with ASTM E2658-15 requirements. ' +
    'It is recommended that verification be performed in accordance with the latest published issue of ' +
    'ASTM E2658, Verification of Speed for Material Testing Machines.',
  /** GLA-26 / TISI, as 64C. */
  uncertainty:
    `The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ${APPROX} 2, ` +
    'providing a confidence level of approximately 95.45%. Calculations follow GLA-26 published by the Thai ' +
    'Industrial Standards Institute (TISI).',
  classificationBasis:
    'In accordance with ASTM E2658-15, the machine class is assigned based on the maximum permissible ' +
    'limits as shown in the reference table below.',
  endOfCertificate: '- End of Certificate -',
} as const;

/** Class table header, two rows: Class | Relative Error | Relative Repeatability (owner ruling 67G). */
const CLASS_TABLE_HEADER: string[][] = [
  ['Class of', 'Relative Error', 'Relative Repeatability'],
  ['Machine', '%', '%'],
];
/** ASTM E2658-15 Table 1, % only, a space after the sign as 64C. */
const CLASS_TABLE_ROWS: string[][] = [
  ['A', '0.5', '0.5'],
  ['B', '1.0', '1.0'],
  ['C', '2.0', '2.0'],
  ['D', '5.0', '5.0'],
  ['E', '10.0', '10.0'],
  ['F', '20.0', '20.0'],
].map(([cls, ...limits]) => [cls, ...limits.map((limit) => `${PLUS_MINUS} ${limit}`)]);

/** Literal "mm/min", never "{DIR_UNIT}": Speed has no reporting unit. */
const MM_MIN = 'mm/min';

/** The 12-column header, three rows (Report rows 69-71, with the Relative Error and Repeatability columns). */
export const RESULTS_HEADER_ROWS: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Setting' },
      { text: 'Actual Speed', colSpan: 4 },
      { text: 'Relative Error', colSpan: 3 },
      { text: 'Relative' },
      { text: 'Coverage' },
      { text: 'Expanded' },
      { text: 'Class' },
    ],
  },
  {
    cells: ['Speed', 'Run 1', 'Run 2', 'Run 3', 'Average', 'Run 1', 'Run 2', 'Run 3', 'Repeatability', 'Factor-k', 'Uncertainty-U', 'of']
      .map((text) => ({ text })),
  },
  {
    cells: [MM_MIN, MM_MIN, MM_MIN, MM_MIN, MM_MIN, '%', '%', '%', '%', 'C.F. 95.45%', '%', 'Machine'].map((text) => ({ text })),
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
 * factory (createPdfElement) with fixed ids `cs-p<page>-<name>`.
 */
export function buildCrossheadSpeedCertificatePdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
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
  });
  /** Fixed text typed into the template. */
  const fixed = (id: string, x: number, y: number, staticText: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), staticText });
  /** One value from the print context. Dates print DD/MM/YYYY unless the option says otherwise. */
  const value = (id: string, x: number, y: number, key: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), dataSource: { type: 'text', key }, dateFormat: o.dateFormat ?? 'DD/MM/YYYY' });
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

  // -- Page 1 (Report rows 3-34): 64C's page 1, the five record dates long. --
  const p1 = 'cs-p1';
  const signature = (role: 'reviewer' | 'approver', x: number, label: string): PdfElement[] => {
    const key = `record.${role}Signature`;
    const o = { width: 250, height: LINE };
    return [
      fixed(`${p1}-${role}-label`, x, 534, label, { width: 250, height: 12, bold: true }),
      image(`${p1}-${role}-signature`, x, 550, key, 120, 40),
      value(`${p1}-${role}-name`, x, 594, `${key}.signerName`, o),
      value(`${p1}-${role}-position`, x, 608, `${key}.signerPosition`, o),
      value(`${p1}-${role}-date`, x, 622, `${key}.signedDate`, { ...o, ...longDate }),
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
    ...labelled(p1, 'received', 432, 'Received Date:', (x) => value(`${p1}-received`, x, 432, job('receivedDate'), { width: VALUE_WIDTH, height: LINE, ...longDate })),
    ...labelled(p1, 'calibrated', 447, 'Calibration Date:', (x) => value(`${p1}-calibrated`, x, 447, item('calibrationDate'), { width: VALUE_WIDTH, height: LINE, ...longDate })),
    ...labelled(p1, 'issued', 462, 'Issued Date:', (x) => value(`${p1}-issued`, x, 462, 'record.approvedAt', { width: VALUE_WIDTH, height: LINE, ...longDate })),
    ...labelled(p1, 'environment', 477, 'Environmental Condition:', (x) => sentence(`${p1}-environment`, x, 477, 'ENV', undefined, { width: VALUE_WIDTH, height: TWO_LINES })),
    // The Job's Staff name only, no signature: frozen at commit (Phase 54A).
    ...labelled(p1, 'calibrated-by', 503, 'Calibrated by:', (x) => value(`${p1}-calibrated-by`, x, 503, job('assignedStaffName'), { width: VALUE_WIDTH, height: LINE })),
    ...signature('reviewer', LEFT, 'Reviewed by:'),
    ...signature('approver', 310, 'Approved by:'),
    ...footer(p1),
  ];

  // -- Page 2 (Report rows 39-59) --
  const p2 = 'cs-p2';
  const paragraph = (id: string, y: number, height: number, text: string): PdfElement =>
    fixed(id, 50, y, text, { width: 517, height });
  // The class table: Class | Relative Error | Relative Repeatability, centred as 64C's.
  const colX = [123, 213, 343, 473];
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
    line(`${p2}-class-line-top`, colX[0], top, colX[3], top),
    ...[2, 3, 4, 5, 6, 7, 8].map((r) => line(`${p2}-class-line-r${r}`, colX[0], top + rowH * r, colX[3], top + rowH * r)),
    // Vertical rules, full height.
    ...colX.map((x, c) => line(`${p2}-class-line-c${c}`, x, top, x, top + rowH * rows)),
  ];
  /** 64C's Reference Standards, moved down by the two extra class rows. */
  const STANDARDS_SHIFT = 2 * rowH;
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
    fixed(`${p2}-standards-label`, LEFT, 446 + STANDARDS_SHIFT, 'Reference Standards:', { width: BODY_WIDTH, height: 12, bold: true }),
    createPdfElement('standards-table', LEFT, 462 + STANDARDS_SHIFT, {
      id: `${p2}-standards`, width: BODY_WIDTH, height: 126, fontSize: 9, font: FONT, showManufacturer: true,
      dueDateFormat: LONG_DATE_FORMAT,
    }),
    ...footer(p2),
  ];

  // -- Pages 3-4: one results page per direction --
  const recordTable = (id: string, directionId: string): PdfElement =>
    createPdfElement('record-table', LEFT, 158, {
      id,
      width: BODY_WIDTH,
      height: 450,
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

  /** Report rows 66-92: RES on the left, the direction on the right, the table, the free remark. */
  const resultsPage = (p: string, directionId: string, label: 'Ascending' | 'Descending'): PdfElement[] => [
    ...header(p),
    heading(`${p}-heading`, 116, '- Measurement Results -'),
    sentence(`${p}-res`, LEFT, 138, 'RES', directionId, { width: 280, height: LINE }),
    fixed(`${p}-mode`, 310, 138, `Mode of Calibration:   ${label}`, { width: 257, height: LINE }),
    // Room for 20 calibration points (the test prints 20).
    recordTable(`${p}-results`, directionId),
    // The free remark only (owner): five Latin lines, four Thai.
    sentence(`${p}-rem`, LEFT, 616, 'REM', directionId, { width: BODY_WIDTH, height: 56 }),
    ...footer(p),
  ];

  // -- Page 5: the Calibration Curve (66B's page 7) --
  const p5 = 'cs-p5';
  const chart = createPdfElement('chart', LEFT, CHART_Y, {
    id: `${p5}-chart`,
    width: BODY_WIDTH,
    height: CHART_HEIGHT,
    recorderTemplateId: recorderTemplate.id,
    font: FONT,
    fontSize: 9,
    xAxisLabel: 'Speed Setting (mm/min)',
    yAxisLabel: 'Average Actual Speed (mm/min)',
    series: [
      { directionId: ascending, xColumn: 'M_S', yColumn: 'M_VAVG', label: 'Ascending' },
      { directionId: descending, xColumn: 'M_S', yColumn: 'M_VAVG', label: 'Descending' },
    ],
  } as Partial<ChartElement>);
  const page5: PdfElement[] = [
    ...header(p5),
    heading(`${p5}-heading`, 116, '- Calibration Curve -'),
    chart,
    heading(`${p5}-end`, CHART_Y + CHART_HEIGHT + END_GAP, STATIC_TEXT.endOfCertificate),
    ...footer(p5),
  ];

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `cs-page-${pageNumber}`,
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
    page(3, resultsPage('cs-p3', ascending, 'Ascending'), performed(ascending)),
    page(4, resultsPage('cs-p4', descending, 'Descending'), performed(descending)),
    page(5, page5),
  ];

  return {
    name: CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME,
    description:
      `Crosshead speed calibration certificate (ASTM E2658) with the Calibration Curve page, for '${recorderTemplate.name}'. ` +
      'Created by script (Phase 67G).',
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

const PAGE_DESCRIPTIONS = (ascending: string, descending: string): string[] => [
  'always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by',
  'always - methodology, class table, reference standards',
  `only when Ascending (${ascending}) was performed - measurement results (Ascending)`,
  `only when Descending (${descending}) was performed - measurement results (Descending)`,
  'always - Calibration Curve (Ascending and Descending chart), End of Certificate',
];

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createCrossheadSpeedCertificatePdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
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
    template = buildCrossheadSpeedCertificatePdfTemplate(recorderTemplate);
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
      `Use the recorder template "${SPEED_RECORDER_TEMPLATE_NAME}" with its five certificate text blocks (Phase 67F).`,
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME}' already exists, so nothing is created:`,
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
    `PDF template:      ${CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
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
    ? `APPLY mode - one new PDF template '${CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createCrossheadSpeedCertificatePdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createCrossheadSpeedCertificatePdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
