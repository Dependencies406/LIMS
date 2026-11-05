/**
 * Phase 65B — writes ONE PDF template: the Crosshead Displacement (ASTM
 * E2309) calibration data record, the backup of the Excel Raw Data, Relative
 * Error and Uncertainty Budget sheets
 * (docs/reference/Example-Crosshead Displacement.xlsb), signed by the record's
 * Reviewer. It is the Force data record (Phase 54C3,
 * createForceDataRecordPdfTemplate.ts) applied to Crosshead; its layout code
 * is copied, never imported (PHASE_60_RESULT §1 I).
 *
 * The template is named exactly "Crosshead Displacement ASTM E2309 Data
 * Record", module "Calibration data record (Record)" (scope
 * 'calibrationDataRecords'), A4 landscape, seven pages, by sheet (owner
 * 2026-10-26, "65B agreed design" in docs/PHASE_65A2_STATUS.md):
 *    1. always: Raw Data front — Preliminary inspection, Usage Standard Reference;
 *    2. / 3. only when Ascending / Descending was performed: Raw Data;
 *    4. / 5. only when Ascending / Descending was performed: Relative Error,
 *       with the ASTM E2309 class table at its foot (no front page);
 *    6. / 7. only when Ascending / Descending was performed: Uncertainty Budget.
 * One direction prints 4 pages. Every page carries the company logo, address,
 * phone, website (from Company settings, live), "Page x of y", the job-info
 * rows (Cal. Date on every page) with the Reviewer's signature image, and an
 * empty footer text the owner fills with the Form No. in the builder. Every
 * date prints "September 11, 2026". Every text and table prints in Sarabun.
 *
 * The direction ids and the six inspection texts are read from the recorder
 * template in the database, never typed in. The values come from the record as
 * Rev.2 (Phase 65A) freezes it: the section M columns (with RESM and SD) and
 * the RES, DTS1-3 and DTE1-3 text blocks.
 * phase65bCrossheadDataRecordPdfTemplate.test.ts prints the template with the
 * SCS-CAL-26040 record and compares every page with the expected text.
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
 *   npm.cmd run create:crosshead-data-record -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2"
 *   npm.cmd run create:crosshead-data-record -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2" --apply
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
  ascendingAndDescending,
  buildPdfTemplateDocument,
  type ScriptDb,
  type ScriptDocSnapshot,
} from './createCrossheadCertificatePdfTemplate';

// The 64C script's document rule and direction check, unchanged.
export { ascendingAndDescending, buildPdfTemplateDocument };
export type { ScriptDb };

export const CROSSHEAD_DATA_RECORD_TEMPLATE_NAME = 'Crosshead Displacement ASTM E2309 Data Record';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

// Every character outside ASCII that this script types is written with
// String.fromCharCode, so no editor or tool can change it silently. The Thai
// of the six inspection texts is never typed: it is read from the recorder
// template's record inputs when the script runs.
const ch = (code: number) => String.fromCharCode(code);
const DEGREE = ch(0x00b0); // °
const PLUS_MINUS = ch(0x00b1); // ±
const SQRT = ch(0x221a); // √
const TIMES = ch(0x00d7); // ×

/** Every text element and every table prints in Sarabun (owner decision 50H2A; Thai and "→" need it). */
const FONT = 'Sarabun';

/** The 7 value blocks of "Crosshead Displacement ASTM E2309 Rev.2" (Phase 65A) this template prints. */
export const REQUIRED_BLOCK_IDS = ['RES', 'DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3'] as const;

/** The six preliminary-inspection boxes (Phase 63), printed Normal / Abnormal with their labels. */
export const INSPECTION_INPUT_IDS = ['INS1', 'INS2', 'INS3', 'INS4', 'INS5', 'INS6'] as const;

// ─── §1 Arguments ─────────────────────────────────────────────────────────

export interface ScriptOptions {
  recorderTemplateName: string;
  apply: boolean;
}

export const USAGE = 'Usage: npm.cmd run create:crosshead-data-record -- --recorder-template "<exact name>" [--apply]';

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

// ─── §2 The tables ────────────────────────────────────────────────────────
//
// Each record table prints the Excel's columns in the Excel's order (plus the
// columns the owner added), with custom column widths (percent of the 802 pt
// table), so the texts printed under and over a table (the run temperatures)
// sit exactly under its columns. Decimals are the Excel's (columnNumberFormat,
// Excel ROUND halves); a column without an entry prints as recorded. A header
// label wider than its column at 7 pt breaks at a space ("\n"), so the header
// font never shrinks (54C3 RESULT §2c); no character is added or dropped. The
// unit is the literal "mm": Crosshead has no reporting unit, so never
// "{DIR_UNIT}".

const UNIT = 'mm';
const FIXED_5: RecordTableColumnNumberFormat = { decimals: 5 };
const SCIENTIFIC_5: RecordTableColumnNumberFormat = { decimals: 5, scientific: true };
const formatFor = (keys: string[], format: RecordTableColumnNumberFormat) =>
  Object.fromEntries(keys.map((key) => [key, format]));
const repeat = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);
const cells = (texts: string[]) => texts.map((text) => ({ text }));

export interface DataRecordTable {
  /** `M_<column id>`, in print order. */
  columns: string[];
  /** Each column's share of the table's width, in print order (they add up to 100). */
  percents: number[];
  headerRows: RecordTableHeaderRow[];
  columnNumberFormat: Record<string, RecordTableColumnNumberFormat>;
}

/** Raw Data: one label row, one unit row. The Standard column is added (the Excel's sheet header names it once). */
export const RAW_DATA_TABLE: DataRecordTable = {
  columns: ['M_PT', 'M_STD', 'M_B1', 'M_B2', 'M_B3', 'M_BAVG'],
  percents: [10, 26, ...repeat(4, 16)],
  headerRows: [
    { cells: cells(['Position', 'Standard', 'Reading Position 1', 'Reading Position 2', 'Reading Position 3', 'Reading Average']) },
    { cells: cells([UNIT, '-', UNIT, UNIT, UNIT, UNIT]) },
  ],
  // The Excel's 0.00000; Position as recorded.
  columnNumberFormat: formatFor(['M_B1', 'M_B2', 'M_B3', 'M_BAVG'], FIXED_5),
};

/** Relative Error: label row, unit row ("Class of Machine" has none, so it spans both). Error (mm) is added. */
export const REL_ERR_TABLE: DataRecordTable = {
  columns: [
    'M_PT', 'M_RESM', 'M_B1', 'M_B2', 'M_B3', 'M_BAVG', 'M_RESP', 'M_E1P', 'M_E2P', 'M_E3P', 'M_EP', 'M_EMM', 'M_RMM', 'M_RP',
    'M_CLS',
  ],
  percents: [6, 6.6, ...repeat(4, 7.2), 6.6, ...repeat(5, 6.4), 7, 7, 6],
  headerRows: [
    {
      cells: [
        ...cells([
          // "Relative Error 2": the Excel types "Felative Error 2" (owner correction).
          'Position', 'Machine\nResolution', 'Reading\nPosition 1', 'Reading\nPosition 2', 'Reading\nPosition 3',
          'Reading\nAverage', 'Relative\nResolution', 'Relative\nError 1', 'Relative\nError 2', 'Relative\nError 3',
          'Relative\nError', 'Error', 'Read. Max. -\nRead. Min.', 'Relative\nRepeatability',
        ]),
        { text: 'Class of\nMachine', rowSpan: 2 },
      ],
    },
    { cells: cells([UNIT, UNIT, UNIT, UNIT, UNIT, UNIT, '%', '%', '%', '%', '%', UNIT, UNIT, '%']) },
  ],
  // Machine resolution to the decimals of r (64B); every other number the Excel's 0.00000; Position and Class as recorded.
  columnNumberFormat: {
    M_RESM: { decimals: 0, mode: 'uucResolution' },
    ...formatFor(['M_B1', 'M_B2', 'M_B3', 'M_BAVG', 'M_RESP', 'M_E1P', 'M_E2P', 'M_E3P', 'M_EP', 'M_EMM', 'M_RMM', 'M_RP'], FIXED_5),
  },
};

/** Uncertainty Budget (spec §5): name, distribution type, distribution factor, unit. */
export const UNC_BUDGET_TABLE: DataRecordTable = {
  columns: [
    'M_PT', 'M_USTD', 'M_BSTD', 'M_SD', 'M_USD', 'M_UCAL', 'M_UDRIFT', 'M_UBIAS', 'M_URES', 'M_UC', 'M_NU', 'M_K', 'M_UMM',
    'M_UP', 'M_CMC', 'M_REPU',
  ],
  percents: [...repeat(11, 6.4), 5.4, 6, 6, 5.2, 7],
  headerRows: [
    {
      // "v_eff": Sarabun has no ν (as the Force data record, ruling 3A).
      cells: cells([
        'Position', 'U_std', 'Bias_std', 'S.D.', 'u_sd', 'u_cal', 'u_drift', 'u_bias', 'u_res', 'u_c', 'v_eff', 'k', 'U', 'U',
        'CMC', 'Report U',
      ]),
    },
    {
      cells: cells([
        'Distribution\nType', '-', '-', '-', 'A, Normal', 'B, Normal', 'B,\nRectangular', 'B,\nRectangular', 'B,\nRectangular',
        '-', '-', 'at C.F. Lv.', '-', '-', '-', '-',
      ]),
    },
    {
      cells: cells([
        'Distribution\nFactor', '-', '-', '-', `${SQRT}3`, 'k=2', `${SQRT}3`, `${SQRT}3`, `${SQRT}3 ${TIMES}${SQRT}2`, '-', '-',
        '95.45%', '-', '-', '-', '-',
      ]),
    },
    { cells: cells([UNIT, UNIT, UNIT, UNIT, UNIT, UNIT, UNIT, UNIT, UNIT, UNIT, '-', '-', UNIT, '%', '%', '%']) },
  ],
  // Components the Excel's 0.00000E+00; k 0.00; U 0.00000; Report U 2 significant figures (64B); Position and CMC as recorded.
  columnNumberFormat: {
    ...formatFor(['M_USTD', 'M_BSTD', 'M_SD', 'M_USD', 'M_UCAL', 'M_UDRIFT', 'M_UBIAS', 'M_URES', 'M_UC', 'M_NU'], SCIENTIFIC_5),
    M_K: { decimals: 2 },
    ...formatFor(['M_UMM', 'M_UP'], FIXED_5),
    M_REPU: { decimals: 0, mode: 'significant2' },
  },
};

export const DATA_RECORD_TABLES = [RAW_DATA_TABLE, REL_ERR_TABLE, UNC_BUDGET_TABLE];

// ─── §3 The recorder template ─────────────────────────────────────────────

type TemplateSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions' | 'recordInputs'>;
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
    columns: [...new Set(DATA_RECORD_TABLES.flatMap((table) => table.columns))].filter((key) => !columnKeys.has(key)),
  };
}

/** The six inspection texts (Raw Data C4:C9) = the labels of INS1-INS6. Throws, naming the missing ids. */
export function inspectionTexts(recorderTemplate: Pick<RecorderTemplate, 'name' | 'recordInputs'>): string[] {
  const inputs = recorderTemplate.recordInputs ?? [];
  const missing = INSPECTION_INPUT_IDS.filter((id) => !inputs.some((input) => input.id === id));
  if (missing.length > 0) {
    throw new Error(
      `Recorder template '${recorderTemplate.name}' has no record input ${missing.join(', ')} ` +
        '(the six preliminary-inspection boxes INS1-INS6 are needed).',
    );
  }
  return INSPECTION_INPUT_IDS.map((id) => inputs.find((input) => input.id === id)!.label);
}

// ─── §4 The template ──────────────────────────────────────────────────────
//
// A4 landscape = 841.89 x 595.28 pt. Left/right margin 20 pt, so every table
// is 802 pt wide. Top to bottom: the company header (y 8-34), the job-info
// rows (y 36-66), the body (y 70-580), the footer (y 582). Header, job-info
// and body texts 8 pt; tables, the texts lined up with them and the class
// table 7 pt (line heights 10 and 9; Thai 11.6 at 8 pt). A record table's data
// row is at least 18 pt, so each direction table is sized for 20 points.

const LEFT = 20;
const BODY_WIDTH = 802;
const TEXT_SIZE = 8;
const TABLE_SIZE = 7;
/** One line at 8 pt or 7 pt. */
const LINE = 11;
/** One line at 7 pt in the class table and the foot lines under it. */
const SMALL_LINE = 10;
/** renderRecordTable's cell padding: a text under a column starts or ends where the cells' text does. */
const CELL_PADDING = 4;
/** A date box: "September 30, 2026" is 70.19 pt at 8 pt in Sarabun (Task 1e), so 72 pt holds it on one line. */
const DATE_COLUMN = 76;

/** The Excel's static texts, unchanged except where the owner ruled. */
export const STATIC_TEXT = {
  /** Relative Error, the ASTM E2309-20 Table 1 class table (spec §4): two header rows, then A-D. */
  classHeader1: ['Class of', 'Resolution', 'Error', 'Repeatability'],
  classHeader2: ['Machine', UNIT, '% of Reading', UNIT, '% of Displacement', UNIT, '% of Displacement'],
  classRows: [
    ['A', '0.013', '0.25', '0.025', '0.5', '0.025', '0.5'],
    ['B', '0.038', '0.5', '0.075', '1.0', '0.075', '1.0'],
    ['C', '0.064', '1.0', '0.125', '2.0', '0.125', '2.0'],
    ['D', '0.13', '1.5', '0.25', '3.0', '0.25', '3.0'],
  ].map(([cls, ...limits]) => [cls, ...limits.map((limit) => `${PLUS_MINUS} ${limit}`)]),
  /** The Excel's remark under the class table, unchanged. */
  remark: 'Remark: Resolution is not criteria for classification when speed application only, is verified.',
  reference: 'Reference: ASTM E2309/E2309M',
} as const;

/** The sheets' job-info rows (Excel row 1 labels, row 2 values), with Cal. Date on every page. */
interface JobInfoColumn {
  name: string;
  label: string;
  key: string;
  width: number;
}

const item = (key: string) => `record.contextSnapshot.item.${key}`;
const job = (key: string) => `record.contextSnapshot.job.${key}`;

/** The Force keys (54C3); the three date boxes are 76 pt and the columns add up to 724 = 802 - the 78 pt signature. */
export const JOB_INFO_COLUMNS: JobInfoColumn[] = [
  { name: 'request', label: 'Request No.', key: job('jobId'), width: 60 },
  { name: 'cal-date', label: 'Cal. Date', key: item('calibrationDate'), width: DATE_COLUMN },
  { name: 'uuc-name', label: 'UUC Name', key: item('name'), width: 66 },
  { name: 'manufacturer', label: 'Manufact.', key: item('manufacturer'), width: 46 },
  { name: 'model', label: 'Model', key: item('model'), width: 34 },
  { name: 'serial', label: 'S/N', key: item('serialNumber'), width: 40 },
  { name: 'id', label: 'ID', key: item('assetTag'), width: 20 },
  { name: 'accessory', label: 'Accessory', key: item('accessories'), width: 100 },
  // Phase 54A: Recorded by = the Job's Staff, frozen at commit.
  { name: 'recorded-by', label: 'Recorded by', key: job('assignedStaffName'), width: 66 },
  // Recorded Date = the Job item's calibration date.
  { name: 'recorded-date', label: 'Recorded Date', key: item('calibrationDate'), width: DATE_COLUMN },
  { name: 'reviewed-by', label: 'Reviewed By', key: 'record.reviewerSignature.signerName', width: 64 },
  { name: 'reviewed-date', label: 'Reviewed Date', key: 'record.reviewerSignature.signedDate', width: DATE_COLUMN },
];

/** Where each column of a table lies on the page (the renderer's 'custom' widths, computed the same way). */
interface ColumnPositions {
  x: number[];
  width: number[];
}

function columnPositions(percents: number[]): ColumnPositions {
  const sum = percents.reduce((a, b) => a + b, 0);
  const width = percents.map((percent) => (BODY_WIDTH * percent) / sum);
  const x: number[] = [];
  let acc = LEFT;
  for (const w of width) {
    x.push(acc);
    acc += w;
  }
  return { x, width };
}

interface TextOptions {
  width: number;
  height: number;
  fontSize?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
}

/**
 * The 7-page data-record template. Elements come from the builder's own
 * factory (createPdfElement) with fixed ids `cd-p<page>-<name>`.
 */
export function buildCrossheadDataRecordPdfTemplate(recorderTemplate: TemplateSource): Omit<PdfTemplate, 'id'> {
  const { ascending, descending } = ascendingAndDescending(recorderTemplate);
  const inspection = inspectionTexts(recorderTemplate);

  const textBase = (id: string, o: TextOptions): Partial<PdfElement> => ({
    id,
    width: o.width,
    height: o.height,
    font: FONT,
    fontSize: o.fontSize ?? TEXT_SIZE,
    bold: o.bold ?? false,
    align: o.align ?? 'left',
  });
  /** Fixed text typed into the template. */
  const fixed = (id: string, x: number, y: number, staticText: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), staticText });
  /** One value from the print context. Dates print "September 11, 2026" (owner 2026-10-26, 65A2). */
  const value = (id: string, x: number, y: number, key: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), dataSource: { type: 'text', key }, dateFormat: 'MMMM D, YYYY' });
  /** A value block frozen on the record for one direction (Rev.2's data-record blocks). */
  const block = (id: string, x: number, y: number, blockId: string, directionId: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), certificateText: { blockId, directionId } });
  const image = (id: string, x: number, y: number, key: string, width: number, height: number): PdfElement =>
    createPdfElement('image', x, y, { id, width, height, dataSource: { type: 'image', key }, maintainAspect: true, fitMode: 'contain' });
  const line = (id: string, x1: number, y1: number, x2: number, y2: number): PdfElement =>
    createPdfElement('line', x1, y1, { id, x1, y1, x2, y2, width: 0.5, color: '#000000' });

  /** A text in column `i` of a table: numbers end where the cells' numbers end, labels start where the cells' text starts. */
  const inColumn = (columns: ColumnPositions, i: number, align: 'left' | 'right'): { x: number; o: TextOptions } => ({
    x: align === 'right' ? columns.x[i] : columns.x[i] + CELL_PADDING,
    o: {
      width: columns.width[i] - (align === 'right' ? CELL_PADDING : CELL_PADDING * 2),
      height: LINE,
      fontSize: TABLE_SIZE,
      align,
    },
  });
  const fixedIn = (id: string, columns: ColumnPositions, i: number, y: number, text: string, align: 'left' | 'right' = 'right') => {
    const { x, o } = inColumn(columns, i, align);
    return fixed(id, x, y, text, o);
  };
  const blockIn = (id: string, columns: ColumnPositions, i: number, y: number, blockId: string, directionId: string) => {
    const { x, o } = inColumn(columns, i, 'right');
    return block(id, x, y, blockId, directionId, o);
  };

  /** Logo, address, phone, website, page counter; the job-info rows and the Reviewer's signature; the footer. */
  const pageFrame = (p: string): { top: PdfElement[]; footer: PdfElement } => {
    const top: PdfElement[] = [
      image(`${p}-logo`, LEFT, 8, 'company.logo', 80, 26),
      value(`${p}-address`, 110, 10, 'company.address', { width: 560, height: 10 }),
      fixed(`${p}-tel-label`, 110, 22, 'Tel.:', { width: 18, height: 10 }),
      value(`${p}-phone`, 128, 22, 'company.phone', { width: 110, height: 10 }),
      value(`${p}-website`, 242, 22, 'company.website', { width: 180, height: 10 }),
      value(`${p}-counter`, 672, 22, 'page.counter', { width: 150, height: 10, align: 'right' }),
    ];
    let x = LEFT;
    const labels: PdfElement[] = [];
    const values: PdfElement[] = [];
    for (const column of JOB_INFO_COLUMNS) {
      labels.push(fixed(`${p}-job-${column.name}-label`, x, 36, column.label, { width: column.width - 4, height: 10, bold: true }));
      // Two lines: a long name or accessory wraps instead of being cut.
      values.push(value(`${p}-job-${column.name}`, x, 46, column.key, { width: column.width - 4, height: 20 }));
      x += column.width;
    }
    top.push(...labels, ...values, image(`${p}-reviewer-signature`, x + 4, 36, 'record.reviewerSignature', 74, 30));
    // Empty on purpose: the owner types the Form No. here in the builder.
    const footer = fixed(`${p}-footer`, 622, 582, '', { width: 200, height: 10, align: 'right' });
    return { top, footer };
  };

  const recordTable = (id: string, y: number, height: number, directionId: string, table: DataRecordTable): PdfElement =>
    createPdfElement('record-table', LEFT, y, {
      id,
      width: BODY_WIDTH,
      height,
      recorderTemplateId: recorderTemplate.id,
      directionId,
      sections: ['M'],
      columns: table.columns,
      headerRows: table.headerRows,
      columnWidthMode: 'custom',
      columnWidthPercents: Object.fromEntries(table.columns.map((key, i) => [key, table.percents[i]])),
      columnNumberFormat: table.columnNumberFormat,
      // A cell that still does not fit at 6 pt wraps instead of losing its end to "…".
      overflowMode: 'wrap',
      maxWrapLines: 2,
      fontSize: TABLE_SIZE,
      headerFontSize: TABLE_SIZE,
      sectionHeaderFontSize: TABLE_SIZE,
      borderWidth: 0.5,
      headerStyle: { bold: true, backgroundColor: '#f3f4f6', font: FONT },
      sectionHeaderStyle: { bold: true, backgroundColor: '#e5e7eb', font: FONT },
      cellStyle: { font: FONT },
    });

  // ── Page 1: Raw Data rows 4-11, printed once ──
  const rawDataFront = (): PdfElement[] => {
    const p = 'cd-p1';
    const frame = pageFrame(p);
    // Phase 54C1: a ticked box prints "Normal", an unticked one "Abnormal".
    const checks = inspection.flatMap((text, i) => {
      const y = 72 + 14 * i;
      return [
        createPdfElement('text', 80, y, {
          ...textBase(`${p}-ins${i + 1}`, { width: 42, height: 13 }),
          dataSource: { type: 'text', key: `record.recordInputs.${INSPECTION_INPUT_IDS[i]}` },
          booleanText: { true: 'Normal', false: 'Abnormal' },
        }),
        // To the right margin: the labels are 328-413 pt at 8 pt (Task 1e), one line each.
        fixed(`${p}-ins${i + 1}-text`, 126, y, text, { width: LEFT + BODY_WIDTH - 126, height: 13 }),
      ];
    });
    return [
      ...frame.top,
      fixed(`${p}-preliminary`, LEFT, 72, 'Preliminary', { width: 56, height: LINE, bold: true }),
      fixed(`${p}-inspection`, LEFT, 86, 'inspection', { width: 56, height: LINE, bold: true }),
      ...checks,
      fixed(`${p}-condition-label`, LEFT, 158, 'Condition of Machine', { width: 100, height: LINE, bold: true }),
      fixed(`${p}-condition`, 126, 158, 'Normal', { width: 60, height: LINE }),
      fixed(`${p}-standards-label`, LEFT, 178, 'Usage Standard Reference', { width: 200, height: 12, bold: true }),
      // Seven rows of 50 pt, as Force: a cell holds four lines at 8 pt, so no cell shrinks.
      createPdfElement('standards-table', LEFT, 192, {
        id: `${p}-standards`, width: BODY_WIDTH, height: 350, fontSize: TEXT_SIZE, font: FONT, columnsLayout: 'dataRecord',
        dueDateFormat: 'MMMM D, YYYY',
      }),
      frame.footer,
    ];
  };

  // ── Pages 2-3: Raw Data, one direction ──
  const rawDataDirection = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p);
    const columns = columnPositions(RAW_DATA_TABLE.percents);
    const runColumns = [2, 3, 4]; // Reading Position 1, 2, 3
    const runs = [1, 2, 3];
    return [
      ...frame.top,
      fixed(`${p}-title`, LEFT, 72, 'Measurement Results:', { width: 84, height: LINE, bold: true }),
      fixed(`${p}-direction`, 108, 72, label, { width: 70, height: LINE, bold: true }),
      block(`${p}-resolution`, 182, 72, 'RES', directionId, { width: 300, height: LINE }),
      // Directly above the table header, as Force (54C3 ruling 6): the runs' start temperatures.
      fixedIn(`${p}-start-temp-label`, columns, 1, 86, `Start Temp. (${DEGREE}C)`, 'left'),
      ...runColumns.map((i, n) => blockIn(`${p}-start-temp-${runs[n]}`, columns, i, 86, `DTS${runs[n]}`, directionId)),
      // Header 18 + 18 pt + 20 points x 18 pt = 396 pt.
      recordTable(`${p}-table`, 100, 400, directionId, RAW_DATA_TABLE),
      // Directly under the table box: the runs' end temperatures.
      fixedIn(`${p}-end-temp-label`, columns, 1, 500, `End Temp. (${DEGREE}C)`, 'left'),
      ...runColumns.map((i, n) => blockIn(`${p}-end-temp-${runs[n]}`, columns, i, 500, `DTE${runs[n]}`, directionId)),
      // This direction's free Remark (50D3); blank = nothing, and not missing data (54C3A).
      fixed(`${p}-remark-label`, LEFT, 518, 'Note/Remark', { width: 50, height: LINE }),
      value(`${p}-remark`, columns.x[1], 518, `record.directions.${directionId}.remark`, {
        width: LEFT + BODY_WIDTH - columns.x[1], height: 40,
      }),
      frame.footer,
    ];
  };

  // ── Pages 4-5: Relative Error, one direction, the class table at its foot ──
  const relErrDirection = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p);
    // The class table: Class 60 pt, then six 84 pt columns; a colSpan text is centred over two.
    const classX = (c: number) => (c === 0 ? LEFT : LEFT + 60 + 84 * (c - 1));
    const classWidth = (c: number, span = 1) => (c === 0 ? 60 : 84 * span) - 4;
    const classRight = classX(7);
    const classCell = (id: string, c: number, y: number, text: string, bold = false, span = 1) =>
      fixed(id, classX(c) + 2, y, text, { width: classWidth(c, span), height: SMALL_LINE, fontSize: TABLE_SIZE, bold, align: 'center' });
    const [classOf, resolution, error, repeatability] = STATIC_TEXT.classHeader1;
    const top = 492;
    return [
      ...frame.top,
      fixed(`${p}-title`, LEFT, 70, 'Relative Error:', { width: 60, height: LINE, bold: true }),
      fixed(`${p}-direction`, 84, 70, label, { width: 120, height: LINE, bold: true }),
      // Header 26 + 18 pt + 20 points x 18 pt = 404 pt.
      recordTable(`${p}-table`, 84, 404, directionId, REL_ERR_TABLE),
      // ASTM E2309-20 Table 1, in the Force relErrFront style.
      classCell(`${p}-class-h1-0`, 0, top, classOf, true),
      classCell(`${p}-class-h1-1`, 1, top, resolution, true, 2),
      classCell(`${p}-class-h1-3`, 3, top, error, true, 2),
      classCell(`${p}-class-h1-5`, 5, top, repeatability, true, 2),
      ...STATIC_TEXT.classHeader2.map((text, c) => classCell(`${p}-class-h2-${c}`, c, top + SMALL_LINE, text, true)),
      ...STATIC_TEXT.classRows.flatMap((row, r) =>
        row.map((text, c) => classCell(`${p}-class-r${r}c${c}`, c, top + SMALL_LINE * (2 + r), text))),
      line(`${p}-class-line-top`, LEFT, top - 1, classRight, top - 1),
      line(`${p}-class-line-header`, LEFT, top + SMALL_LINE * 2 - 1, classRight, top + SMALL_LINE * 2 - 1),
      line(`${p}-class-line-bottom`, LEFT, top + SMALL_LINE * 6, classRight, top + SMALL_LINE * 6),
      fixed(`${p}-remark`, LEFT, 556, STATIC_TEXT.remark, { width: BODY_WIDTH, height: SMALL_LINE, fontSize: TABLE_SIZE }),
      fixed(`${p}-reference`, LEFT, 567, STATIC_TEXT.reference, { width: BODY_WIDTH, height: SMALL_LINE, fontSize: TABLE_SIZE }),
      frame.footer,
    ];
  };

  // ── Pages 6-7: Uncertainty Budget, one direction ──
  const uncBudgetDirection = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p);
    return [
      ...frame.top,
      // The Excel's title, "Uncetainty" corrected.
      fixed(`${p}-title`, LEFT, 70, 'Uncertainty Budgets (let weighting factor (c) = 1)', { width: 184, height: LINE, bold: true }),
      fixed(`${p}-direction`, 208, 70, label, { width: 120, height: LINE, bold: true }),
      // Header 18 + 26 + 26 + 18 pt + 20 points x 18 pt = 448 pt.
      recordTable(`${p}-table`, 84, 452, directionId, UNC_BUDGET_TABLE),
      frame.footer,
    ];
  };

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `cd-page-${pageNumber}`,
    pageNumber,
    pageSize: 'A4',
    orientation: 'landscape',
    elements,
    ...(directionRule ? { directionRule } : {}),
  });
  const performed = (directionId: string): PdfDirectionRule => ({ directionId, when: 'performed' });

  const pages: PdfPage[] = [
    page(1, rawDataFront()),
    page(2, rawDataDirection('cd-p2', ascending, 'Ascending'), performed(ascending)),
    page(3, rawDataDirection('cd-p3', descending, 'Descending'), performed(descending)),
    page(4, relErrDirection('cd-p4', ascending, 'Ascending'), performed(ascending)),
    page(5, relErrDirection('cd-p5', descending, 'Descending'), performed(descending)),
    page(6, uncBudgetDirection('cd-p6', ascending, 'Ascending'), performed(ascending)),
    page(7, uncBudgetDirection('cd-p7', descending, 'Descending'), performed(descending)),
  ];

  return {
    name: CROSSHEAD_DATA_RECORD_TEMPLATE_NAME,
    description:
      `Crosshead displacement calibration data record (ASTM E2309), laid out as the Excel Raw Data, Relative Error and Uncertainty Budget sheets, for '${recorderTemplate.name}'. ` +
      'Created by script (Phase 65B).',
    scope: 'calibrationDataRecords',
    pageSize: 'A4',
    orientation: 'landscape',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// ─── §5 The checks and the run ────────────────────────────────────────────

export type ScriptOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; document: Record<string, any> }
  | { kind: 'written'; lines: string[]; document: Record<string, any>; id: string };

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

const PAGE_DESCRIPTIONS = (ascending: string, descending: string): string[] => {
  const when = (name: string, id: string) => `only when ${name} (${id}) was performed`;
  return [
    'always - Raw Data: preliminary inspection, usage standard reference',
    `${when('Ascending', ascending)} - Raw Data (Ascending)`,
    `${when('Descending', descending)} - Raw Data (Descending)`,
    `${when('Ascending', ascending)} - Relative Error (Ascending), class table`,
    `${when('Descending', descending)} - Relative Error (Descending), class table`,
    `${when('Ascending', ascending)} - Uncertainty Budget (Ascending)`,
    `${when('Descending', descending)} - Uncertainty Budget (Descending)`,
  ];
};

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createCrossheadDataRecordPdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
  const stop = (...lines: string[]): ScriptOutcome => ({ kind: 'stopped', lines: [...lines, 'STOPPED - nothing written.'] });

  // 1. The recorder template: exactly one with this exact name, of any status.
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
  const recorderTemplate: TemplateSource = {
    id: recorderDoc.id,
    name: data.name,
    directions: data.directions,
    recordInputs: data.recordInputs,
  };

  // 2. The template (throws unless Ascending and Descending, exactly, and INS1-INS6 are there).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildCrossheadDataRecordPdfTemplate(recorderTemplate);
  } catch (error: any) {
    return stop(error?.message ?? String(error));
  }

  // 3. Every value block and table column this template prints is in the recorder template.
  const missing = missingFromRecorderTemplate({ sections: data.sections, reportBlocks: data.reportBlocks });
  if (missing.blocks.length > 0 || missing.columns.length > 0) {
    return stop(
      `Recorder template '${recorderTemplate.name}' does not hold everything this data record prints:`,
      ...(missing.blocks.length > 0 ? [`  - text blocks missing: ${missing.blocks.join(', ')}`] : []),
      ...(missing.columns.length > 0 ? [`  - columns missing: ${missing.columns.join(', ')}`] : []),
      'Use the recorder template "Crosshead Displacement ASTM E2309 Rev.2" (Phase 65A).',
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', CROSSHEAD_DATA_RECORD_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${CROSSHEAD_DATA_RECORD_TEMPLATE_NAME}' already exists, so nothing is created:`,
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
    `PDF template:      ${CROSSHEAD_DATA_RECORD_TEMPLATE_NAME} (scope calibrationDataRecords, A4 landscape)`,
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
    ? `APPLY mode - one new PDF template '${CROSSHEAD_DATA_RECORD_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createCrossheadDataRecordPdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createCrossheadDataRecordPdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
