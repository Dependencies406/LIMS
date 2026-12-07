/**
 * Phase 88F - writes ONE PDF template: the Extensometer (ISO 9513:2012,
 * procedure SCS-CP-02) calibration data record, the backup of the Excel
 * RawData, RelErr and UncBudget sheets (Extensometer Record_Template.xlsm),
 * signed by the record's Reviewer. Its layout code is copied from the
 * Crosshead Speed data record (createCrossheadSpeedDataRecordPdfTemplate.ts,
 * Phase 67H), and RANGE_IDS, assertRanges and the ISO 9513 Table 2 texts from
 * the Extensometer certificate (createExtensometerCertificatePdfTemplate.ts,
 * Phase 88E) - copied, never imported, so a later edit there cannot change
 * this template. The only import from another script is
 * buildPdfTemplateDocument and the script types.
 *
 * The template is named exactly "Extensometer ISO 9513 Data Record", module
 * "Calibration data record (Record)" (scope 'calibrationDataRecords'), A4
 * landscape, thirteen pages:
 *    1. always: Raw Data front - preliminary inspection (INS1-8), condition,
 *       system information, resolution, usage standard reference;
 *    2-4. only when Range 1 / 2 / 3 was performed: Raw Data - the range's
 *       inputs, its gauge-length readings, the points as typed, the run
 *       temperatures, its remark;
 *    5-7. only when Range 1 / 2 / 3 was performed: Relative Error - the
 *       gauge-length error grid, ISO 9513 Table 2, the classification, the
 *       points;
 *    8-13. only when Range 1 / 2 / 3 was performed: Uncertainty Budget, two
 *       pages per range (8-9 Range 1, 10-11 Range 2, 12-13 Range 3).
 * One range prints 5 pages; all three, 13.
 *
 * Owner rulings (88F, 2026-12-06):
 *   F1 the gauge length printed in full, as the Excel RelErr sheet (the 24
 *      gauge-length blocks of the 88F data-record fixture);
 *   F2 li / lt printed in mm, as typed (Raw Data has no number format);
 *   F3 the per-range check table of the Excel is not printed;
 *   F4 the footer text is empty: the owner types the form number in the
 *      builder (as 67H);
 *   B  the indicator type and the gauge-length method print the IND / GLMETH
 *      blocks: a box nobody ticked is absent from the record's inputs;
 *   UNC split (after the 88F Task 2 stop): the 25 uncertainty columns cannot
 *      print at 7 pt in one 802 pt table (their text alone needs 707 pt of the
 *      602 left after the cell padding), and two 20-point tables do not fit
 *      on one page (every row is at least 18 pt), so each range's budget
 *      prints on two pages, Nominal on both.
 *
 * Every page carries the company logo, address, phone, website (from Company
 * settings, live), "Page x of y", the job-info rows (Cal. Date on every page)
 * with the Reviewer's signature image, and an empty footer text. Every date
 * prints "September 11, 2026". Every text and table prints in Sarabun.
 *
 * The direction ids must be exactly R1, R2, R3, and the eight inspection texts
 * are read from the recorder template's record inputs INS1-INS8, never typed
 * in. The values come from the record as "Extensometer ISO 9513" (Phases
 * 88C-88F) freezes it: the section M columns and the text blocks.
 * phase88fExtensometerDataRecord.test.ts prints the template with the spec
 * section 6 record and compares every page with the expected text.
 *
 * -- WHAT IT NEVER DOES ------------------------------------------------------
 *
 *   - It never updates or deletes. If a PDF template with this name already
 *     exists, it stops.
 *   - It writes to `pdf_templates` only, one new document, and only with
 *     --apply. It only reads `recorderTemplates`.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage (Windows PowerShell - `npm.cmd`, not `npm`: PowerShell runs `npm` as
 * npm.ps1, which drops the `--`, so npm would keep every --option for itself):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run create:extensometer-data-record -- --recorder-template "Extensometer ISO 9513"
 *   npm.cmd run create:extensometer-data-record -- --recorder-template "Extensometer ISO 9513" --apply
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

export type { ScriptDb, ScriptOptions, ScriptOutcome };

export const EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME = 'Extensometer ISO 9513 Data Record';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

// Every character outside ASCII that this script types is written with
// String.fromCharCode, so no editor or tool can change it silently. The Thai
// of the eight inspection texts is never typed: it is read from the recorder
// template's record inputs when the script runs.
const ch = (code: number) => String.fromCharCode(code);
const DEGREE = ch(0x00b0); // degree sign
const PLUS_MINUS = ch(0x00b1); // plus-minus
const MICRO = ch(0x00b5); // micro sign

/** Every text element and every table prints in Sarabun (owner decision 50H2A; Thai needs it). */
const FONT = 'Sarabun';

/** The three ranges, in order: the Extensometer template's direction ids (copied from 88E). */
export const RANGE_IDS = ['R1', 'R2', 'R3'] as const;

const SETS = [1, 2, 3];
const RUNS = [1, 2, 3];
const READINGS = ['A', 'B', 'C'];

/** Per gauge-length set m: Le, mean L'e, qLe 1-3, qLe mean, worst |qLe|, class (the 88F fixture's order). */
const gaugeLengthBlockIds = (m: number) => [
  `GLE${m}`, `GLM${m}`, ...READINGS.map((x) => `GQ${m}${x}`), `GQM${m}`, `GQX${m}`, `GCL${m}`,
];

/**
 * The text blocks this template prints: five of the certificate's (88D / 88E)
 * and the 33 of the 88F data-record fixture (ruling B included).
 */
export const REQUIRED_BLOCK_IDS = [
  'DIRN', 'GLT', 'CLS', 'COND', 'TYPE',
  ...SETS.flatMap(gaugeLengthBlockIds),
  'RUSED',
  ...RUNS.flatMap((n) => [`TS${n}`, `TE${n}`]),
  'IND', 'GLMETH',
] as const;

/** The eight preliminary-inspection boxes (88C), printed Normal / Abnormal with their labels. */
export const INSPECTION_INPUT_IDS = ['INS1', 'INS2', 'INS3', 'INS4', 'INS5', 'INS6', 'INS7', 'INS8'] as const;

/**
 * The inspection labels that take two lines at 8 pt in the 696 pt the label
 * has: measured with the real Sarabun on the 88C labels (INS6 is 751.8 pt;
 * the others 364.9-469.9 pt). Every other label has one line.
 */
export const TWO_LINE_INSPECTION_IDS: readonly string[] = ['INS6'];

// --- section 1 Arguments -------------------------------------------------

export const USAGE = 'Usage: npm.cmd run create:extensometer-data-record -- --recorder-template "<exact name>" [--apply]';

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

// --- section 2 The tables ------------------------------------------------
//
// Each record table prints the Excel's columns in the Excel's order, with
// custom column widths (percent of the 802 pt table), so the texts printed
// under and over a table (the run temperatures) sit exactly under its columns.
// The widths were chosen from the widest cell and header word of each column,
// measured with the real Sarabun at 7 pt over the spec section 6 record and
// 20 points per range (PHASE_88F_RESULT): every column has at least a third
// more room than its widest text, so no table shrinks below 7 pt and no body
// cell wraps.

const MM = 'mm';
const PERCENT = '%';
const UM = `${MICRO}m`;
const FIXED_3: RecordTableColumnNumberFormat = { decimals: 3 };
const FIXED_5: RecordTableColumnNumberFormat = { decimals: 5 };
/** Phase 64B: with a mode, `decimals` is ignored (written 0). */
const SIGNIFICANT_2: RecordTableColumnNumberFormat = { decimals: 0, mode: 'significant2' };
const SCIENTIFIC_3: RecordTableColumnNumberFormat = { decimals: 3, scientific: true };
const formatFor = (keys: string[], format: RecordTableColumnNumberFormat) =>
  Object.fromEntries(keys.map((key) => [key, format]));
const repeat = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);
const cells = (texts: string[]) => texts.map((text) => ({ text }));
const runs = <T>(make: (run: number) => T[]): T[] => RUNS.flatMap(make);

export interface DataRecordTable {
  /** `M_<column id>`, in print order. */
  columns: string[];
  /** Each column's share of the table's width, in print order (they add up to 100). */
  percents: number[];
  headerRows: RecordTableHeaderRow[];
  columnNumberFormat: Record<string, RecordTableColumnNumberFormat>;
}

/** Raw Data: one label row, one unit row. li / lt as typed (ruling F2): no number format. */
export const RAW_DATA_TABLE: DataRecordTable = {
  columns: ['M_NOM', 'M_STD', ...runs((run) => [`M_LI${run}`, `M_LT${run}`])],
  percents: [10, 18, ...repeat(6, 12)],
  headerRows: [
    { cells: cells(['Nominal', 'Standard', ...runs((run) => [`UUC-Run-${run} li`, `STD-Run-${run} lt`])]) },
    { cells: cells([MM, '-', ...repeat(6, MM)]) },
  ],
  columnNumberFormat: {},
};

/** Relative Error: label row, unit row ("Point class" has none, so it spans both). */
export const REL_ERR_TABLE: DataRecordTable = {
  columns: [
    'M_NOM', ...runs((run) => [`M_LT${run}`, `M_LI${run}`, `M_Q${run}`]), 'M_QAVG', 'M_DQ', 'M_QBP', 'M_ARES', 'M_CPT',
  ],
  percents: [6, ...runs(() => [8, 8, 5.6]), 5.4, 5.4, 5.6, 5.6, 7.2],
  headerRows: [
    {
      cells: [
        ...cells([
          'Nominal', ...runs((run) => [`STD-Run-${run} lt`, `UUC-Run-${run} li`, `q${run} (qrb)`]), 'q mean', 'Delta q', 'qb', 'ares',
        ]),
        { text: 'Point class', rowSpan: 2 },
      ],
    },
    { cells: cells([MM, ...runs(() => [MM, MM, PERCENT]), PERCENT, PERCENT, UM, PERCENT]) },
  ],
  // Nominal 3 decimals; lt, li 5; the relative biases, spread and qb 3; ares 2 significant figures; Point class as recorded.
  columnNumberFormat: {
    M_NOM: FIXED_3,
    ...formatFor(['M_LT1', 'M_LI1', 'M_LT2', 'M_LI2', 'M_LT3', 'M_LI3'], FIXED_5),
    ...formatFor(['M_Q1', 'M_Q2', 'M_Q3', 'M_QAVG', 'M_DQ', 'M_QBP'], FIXED_3),
    M_ARES: SIGNIFICANT_2,
  },
};

/**
 * Uncertainty Budget, page 1 of 2: the point, its relative biases and the
 * standard's components up to u_std. Labels without Greek or combining
 * characters (Sarabun has no nu).
 */
export const UNC_BUDGET_TABLE_1: DataRecordTable = {
  columns: [
    'M_NOM', 'M_X', 'M_STD', 'M_Q1', 'M_Q2', 'M_Q3', 'M_QAVG', 'M_UB', 'M_UCAL', 'M_UA', 'M_UBS', 'M_UD', 'M_URS', 'M_USTDC',
  ],
  percents: [6.1, 7.1, 18.7, ...repeat(4, 4.8), 7.2, 6.9, 6.9, 6.9, 7.2, 6.9, 6.9],
  headerRows: [
    {
      cells: cells([
        'Nominal', 'Mean lt', 'Standard', 'q1', 'q2', 'q3', 'q mean', 'u_b', 'u_cal', 'u_A', 'u_B', 'u_D', 'u_r,std', 'u_std',
      ]),
    },
    { cells: cells([MM, MM, '-', ...repeat(11, PERCENT)]) },
  ],
  columnNumberFormat: {
    M_NOM: FIXED_3,
    M_X: FIXED_5,
    ...formatFor(['M_Q1', 'M_Q2', 'M_Q3', 'M_QAVG'], FIXED_3),
    ...formatFor(['M_UB', 'M_UCAL', 'M_UA', 'M_UBS', 'M_UD', 'M_URS', 'M_USTDC'], SCIENTIFIC_3),
  },
};

/** Uncertainty Budget, page 2 of 2: the point again, the instrument's components, the result. */
export const UNC_BUDGET_TABLE_2: DataRecordTable = {
  columns: ['M_NOM', 'M_ARES', 'M_UR', 'M_UAL', 'M_UL', 'M_UQ', 'M_NU', 'M_K', 'M_UP', 'M_UUM', 'M_REPU', 'M_CPT'],
  percents: [7.8, 7.4, ...repeat(4, 8.8), 7.8, 10.4, 7.4, 6.5, 8.1, 9.4],
  headerRows: [
    {
      cells: [
        ...cells(['Nominal', 'ares', 'u_r', 'u_al', 'u_L', 'u_q', 'v_eff', 'k', 'U', 'U', 'Report U']),
        { text: 'Point class', rowSpan: 2 },
      ],
    },
    { cells: cells([MM, ...repeat(5, PERCENT), '-', 'C.F. 95.45%', PERCENT, UM, PERCENT]) },
  ],
  columnNumberFormat: {
    M_NOM: FIXED_3,
    M_ARES: SIGNIFICANT_2,
    ...formatFor(['M_UR', 'M_UAL', 'M_UL', 'M_UQ'], SCIENTIFIC_3),
    M_NU: { decimals: 0 },
    M_K: { decimals: 2 },
    M_UP: FIXED_5,
    M_UUM: { decimals: 2 },
    M_REPU: SIGNIFICANT_2,
  },
};

export const DATA_RECORD_TABLES = [RAW_DATA_TABLE, REL_ERR_TABLE, UNC_BUDGET_TABLE_1, UNC_BUDGET_TABLE_2];

// --- section 3 The recorder template -------------------------------------

type TemplateSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions' | 'recordInputs'>;
type ContentSource = Pick<RecorderTemplate, 'sections' | 'reportBlocks'>;

const describeDirections = (recorderTemplate: Pick<RecorderTemplate, 'directions'>): string => {
  const directions = recorderTemplate.directions ?? [];
  return directions.length === 0 ? 'none' : directions.map((d) => `${d.id} "${d.label}"`).join(', ');
};

/** Throws unless the recorder template's directions are exactly R1, R2, R3, in that order (copied from 88E). */
export function assertRanges(recorderTemplate: Pick<RecorderTemplate, 'name' | 'directions'>): void {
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
    columns: [...new Set(DATA_RECORD_TABLES.flatMap((table) => table.columns))].filter((key) => !columnKeys.has(key)),
  };
}

/** The eight inspection texts = the labels of INS1-INS8. Throws, naming the missing ids. */
export function inspectionTexts(recorderTemplate: Pick<RecorderTemplate, 'name' | 'recordInputs'>): string[] {
  const inputs = recorderTemplate.recordInputs ?? [];
  const missing = INSPECTION_INPUT_IDS.filter((id) => !inputs.some((input) => input.id === id));
  if (missing.length > 0) {
    throw new Error(
      `Recorder template '${recorderTemplate.name}' has no record input ${missing.join(', ')} ` +
        '(the eight preliminary-inspection boxes INS1-INS8 are needed).',
    );
  }
  return INSPECTION_INPUT_IDS.map((id) => inputs.find((input) => input.id === id)!.label);
}

// --- section 4 The template ----------------------------------------------
//
// A4 landscape = 841.89 x 595.28 pt. Left/right margin 20 pt, so every table
// is 802 pt wide. Top to bottom: the company header (y 8-34), the job-info
// rows (y 36-66), the body (y 70-580), the footer (y 582). Header, job-info
// and body texts 8 pt; tables, the grids and the texts lined up with a table
// 7 pt. A record table's data row is at least 18 pt, so each range table is
// sized for 20 points: header 18 + 18 pt + 20 x 18 pt = 396 pt.

const LEFT = 20;
const BODY_WIDTH = 802;
const RIGHT = LEFT + BODY_WIDTH;
const TEXT_SIZE = 8;
const TABLE_SIZE = 7;
/** One line at 8 pt or 7 pt (Latin); a Thai line at 8 pt is 11.6 pt. */
const LINE = 11;
/** One row of a gauge-length grid or the class table, at 7 pt. */
const GRID_ROW = 11;
/** One inspection label of one line (Thai at 8 pt: 11.6 pt), and of two lines. */
const INSPECTION_ONE_LINE = 13;
const INSPECTION_TWO_LINES = 26;
/** renderRecordTable's cell padding: a text under a column starts or ends where the cells' text does. */
const CELL_PADDING = 4;
/** A date box: "September 30, 2026" is 70.19 pt at 8 pt in Sarabun (65B Task 1e), so 72 pt holds it on one line. */
const DATE_COLUMN = 76;
/** A record table with 20 points: 396 pt, and 4 pt to spare. */
const TABLE_HEIGHT = 400;

/** The Excel's static texts. */
export const STATIC_TEXT = {
  /** ISO 9513:2012 Table 2 (copied from 88E): Class spans both header rows; the other five columns have a name and a symbol row. */
  classHeader: [
    ['Gauge-length error', 'Rel. resolution', 'Resolution', 'Rel. bias', 'Bias'],
    ['qLe (%)', 'ares (%)', `r (${MICRO}m)`, 'qrb (%)', `qb (${MICRO}m)`],
  ],
  /** Class | qLe | ares | r | qrb | qb - a space after the sign, as 64C. */
  classRows: [
    ['0.2', '0.2', '0.1', '0.2', '0.2', '0.6'],
    ['0.5', '0.5', '0.25', '0.5', '0.5', '1.5'],
    ['1', '1.0', '0.5', '1.0', '1.0', '3.0'],
    ['2', '2.0', '1.0', '2.0', '2.0', '6.0'],
  ].map(([cls, qle, ares, r, qrb, qb]) => [cls, `${PLUS_MINUS} ${qle}`, ares, r, `${PLUS_MINUS} ${qrb}`, `${PLUS_MINUS} ${qb}`]),
  /** The Raw Data gauge-length readings grid (as typed). */
  readingsHeader: ['Set', 'Le nominal (mm)', "L'e reading 1 (mm)", "L'e reading 2 (mm)", "L'e reading 3 (mm)"],
  /** The Relative Error gauge-length error grid (the Excel RelErr qLe table, ruling F1). */
  errorHeader: [
    'Set', 'Le (mm)', "Mean L'e (mm)", 'qLe 1 (%)', 'qLe 2 (%)', 'qLe 3 (%)', 'qLe mean (%)', 'Worst |qLe| (%)', 'Class qLe',
  ],
  /** Page 1 resolution rows: label, record input (as typed). */
  resolution: [
    ['Digital: l_max,obs (10 s) (mm)', 'LMAX'],
    ['l_min,obs (10 s) (mm)', 'LMIN'],
    ['Last digit (if max = min) (mm)', 'LD'],
    ['Analog: b pointer width (mm)', 'AB'],
    ['a scale spacing (mm)', 'AA'],
    [`i (${MICRO}m/div)`, 'AI'],
  ],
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

/** The 65B / 67H keys and widths; the three date boxes are 76 pt and the columns add up to 724 = 802 - the 78 pt signature. */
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

/** The left edge of each column of a grid that starts at `x0`, and its right end. */
function gridEdges(x0: number, widths: number[]): number[] {
  const edges = [x0];
  for (const w of widths) edges.push(edges[edges.length - 1] + w);
  return edges;
}

/** Raw Data readings grid: Set, Le nominal, three readings - 392 pt, to the right margin. */
const READINGS_WIDTHS = [40, 88, 88, 88, 88];
const READINGS_X = gridEdges(RIGHT - READINGS_WIDTHS.reduce((a, b) => a + b, 0), READINGS_WIDTHS);
/** Relative Error gauge-length error grid: 462 pt from the left margin. */
const ERROR_WIDTHS = [30, 50, 62, 50, 50, 50, 58, 62, 50];
const ERROR_X = gridEdges(LEFT, ERROR_WIDTHS);
/** ISO 9513 Table 2 beside the error grid: 274 pt, ending 46 pt short of the right margin. */
const CLASS_WIDTHS = [30, 66, 52, 46, 40, 40];
const CLASS_X = gridEdges(ERROR_X[ERROR_X.length - 1] + 40, CLASS_WIDTHS);

interface TextOptions {
  width: number;
  height: number;
  fontSize?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
}

/**
 * The 13-page data-record template. Elements come from the builder's own
 * factory (createPdfElement) with fixed ids `xd-p<page>-<name>`.
 */
export function buildExtensometerDataRecordPdfTemplate(recorderTemplate: TemplateSource): Omit<PdfTemplate, 'id'> {
  assertRanges(recorderTemplate);
  const inspection = inspectionTexts(recorderTemplate);
  const rangeLabel = (rangeId: string) =>
    (recorderTemplate.directions ?? []).find((d) => d.id === rangeId)?.label ?? rangeId;

  const textBase = (id: string, o: TextOptions): Partial<PdfElement> => ({
    id,
    width: o.width,
    height: o.height,
    font: FONT,
    fontSize: o.fontSize ?? TEXT_SIZE,
    bold: o.bold ?? false,
    align: o.align ?? 'left',
    ...(o.verticalAlign ? { verticalAlign: o.verticalAlign } : {}),
  });
  /** Fixed text typed into the template. */
  const fixed = (id: string, x: number, y: number, staticText: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), staticText });
  /** One value from the print context. Dates print "September 11, 2026" (owner, as 65B / 67H). */
  const value = (id: string, x: number, y: number, key: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), dataSource: { type: 'text', key }, dateFormat: 'MMMM D, YYYY' });
  /** A text block frozen on the record for one range (the 88D / 88E / 88F blocks). */
  const block = (id: string, x: number, y: number, blockId: string, rangeId: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), certificateText: { blockId, directionId: rangeId } });
  const image = (id: string, x: number, y: number, key: string, width: number, height: number): PdfElement =>
    createPdfElement('image', x, y, { id, width, height, dataSource: { type: 'image', key }, maintainAspect: true, fitMode: 'contain' });
  const line = (id: string, x1: number, y1: number, x2: number, y2: number): PdfElement =>
    createPdfElement('line', x1, y1, { id, x1, y1, x2, y2, width: 0.5, color: '#000000' });
  /** Label at the left, its value beside it, one line at 8 pt. */
  const labelled = (id: string, x: number, y: number, labelWidth: number, label: string, valueElement: (vx: number) => PdfElement) => [
    fixed(`${id}-label`, x, y, label, { width: labelWidth, height: LINE }),
    valueElement(x + labelWidth + 4),
  ];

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
  const blockIn = (id: string, columns: ColumnPositions, i: number, y: number, blockId: string, rangeId: string) => {
    const { x, o } = inColumn(columns, i, 'right');
    return block(id, x, y, blockId, rangeId, o);
  };

  /**
   * A grid of 7 pt cells, centred: a bold header row, then one row per entry of
   * `rows` (each cell makes its own element); ruled top, under the header and
   * at the bottom, and between the columns.
   */
  const grid = (
    id: string,
    edges: number[],
    top: number,
    header: readonly string[],
    rows: Array<Array<(cid: string, x: number, y: number, o: TextOptions) => PdfElement>>,
  ): PdfElement[] => {
    const cellOptions = (c: number, bold = false): TextOptions => ({
      width: edges[c + 1] - edges[c] - 2, height: GRID_ROW, fontSize: TABLE_SIZE, bold, align: 'center', verticalAlign: 'middle',
    });
    const bottom = top + GRID_ROW * (rows.length + 1);
    const left = edges[0];
    const right = edges[edges.length - 1];
    return [
      ...header.map((text, c) => fixed(`${id}-h${c}`, edges[c] + 1, top, text, cellOptions(c, true))),
      ...rows.flatMap((row, r) => row.map((make, c) => make(`${id}-r${r + 1}c${c}`, edges[c] + 1, top + GRID_ROW * (r + 1), cellOptions(c)))),
      line(`${id}-line-top`, left, top, right, top),
      line(`${id}-line-header`, left, top + GRID_ROW, right, top + GRID_ROW),
      line(`${id}-line-bottom`, left, bottom, right, bottom),
      ...edges.map((x, c) => line(`${id}-line-c${c}`, x, top, x, bottom)),
    ];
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
    // Empty on purpose (ruling F4): the owner types the Form No. here in the builder.
    const footer = fixed(`${p}-footer`, 622, 582, '', { width: 200, height: 10, align: 'right' });
    return { top, footer };
  };

  const recordTable = (id: string, y: number, rangeId: string, table: DataRecordTable): PdfElement =>
    createPdfElement('record-table', LEFT, y, {
      id,
      width: BODY_WIDTH,
      height: TABLE_HEIGHT,
      recorderTemplateId: recorderTemplate.id,
      directionId: rangeId,
      sections: ['M'],
      columns: table.columns,
      headerRows: table.headerRows,
      columnWidthMode: 'custom',
      columnWidthPercents: Object.fromEntries(table.columns.map((key, i) => [key, table.percents[i]])),
      columnNumberFormat: table.columnNumberFormat,
      // A cell that still does not fit at 6 pt wraps instead of losing its end to "...".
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

  /** The page title: bold, then the range's label from the recorder template. */
  const title = (p: string, text: string, textWidth: number, rangeId: string): PdfElement[] => [
    fixed(`${p}-title`, LEFT, 70, text, { width: textWidth, height: LINE, bold: true }),
    fixed(`${p}-range`, LEFT + textWidth + 4, 70, rangeLabel(rangeId), { width: 120, height: LINE, bold: true }),
  ];

  // -- Page 1: preliminary inspection, condition, system, resolution, standards --
  const rawDataFront = (): PdfElement[] => {
    const p = 'xd-p1';
    const frame = pageFrame(p);
    // Phase 54C1: a ticked box prints "Normal", an unticked one "Abnormal". A label
    // that one line cannot hold gets two (TWO_LINE_INSPECTION_IDS), never "...".
    let y = 72;
    const checks = inspection.flatMap((text, i) => {
      const id = INSPECTION_INPUT_IDS[i];
      const height = TWO_LINE_INSPECTION_IDS.includes(id) ? INSPECTION_TWO_LINES : INSPECTION_ONE_LINE;
      const rowY = y;
      y += height + 1;
      return [
        createPdfElement('text', 80, rowY, {
          ...textBase(`${p}-ins${i + 1}`, { width: 42, height: INSPECTION_ONE_LINE }),
          dataSource: { type: 'text', key: `record.recordInputs.${id}` },
          booleanText: { true: 'Normal', false: 'Abnormal' },
        }),
        fixed(`${p}-ins${i + 1}-text`, 126, rowY, text, { width: RIGHT - 126, height }),
      ];
    });
    const bandTop = y + 6;
    const bandValueY = (row: number) => bandTop + 12 + LINE * row;
    const range1 = RANGE_IDS[0];
    return [
      ...frame.top,
      fixed(`${p}-preliminary`, LEFT, 72, 'Preliminary', { width: 56, height: LINE, bold: true }),
      fixed(`${p}-inspection`, LEFT, 86, 'inspection', { width: 56, height: LINE, bold: true }),
      ...checks,
      // Three columns: condition | system information | resolution. COND, TYPE, IND and
      // GLMETH are the same for every range: bound to Range 1, so they print once (as 88E).
      fixed(`${p}-condition-label`, LEFT, bandTop, 'Condition of Extensometer', { width: 200, height: LINE, bold: true }),
      block(`${p}-condition`, LEFT, bandValueY(0), 'COND', range1, { width: 200, height: LINE * 2 }),
      fixed(`${p}-system-label`, 240, bandTop, 'System Information', { width: 200, height: LINE, bold: true }),
      ...labelled(`${p}-type`, 240, bandValueY(0), 84, 'Extensometer type', (vx) =>
        block(`${p}-type`, vx, bandValueY(0), 'TYPE', range1, { width: 120, height: LINE })),
      ...labelled(`${p}-indicator`, 240, bandValueY(1), 84, 'Indicator type', (vx) =>
        block(`${p}-indicator`, vx, bandValueY(1), 'IND', range1, { width: 120, height: LINE })),
      ...labelled(`${p}-method`, 240, bandValueY(2), 84, 'Gauge-length method', (vx) =>
        block(`${p}-method`, vx, bandValueY(2), 'GLMETH', range1, { width: 120, height: LINE })),
      fixed(`${p}-resolution-label`, 500, bandTop, 'Resolution (Procedure 3.8.1)', { width: 200, height: LINE, bold: true }),
      ...STATIC_TEXT.resolution.flatMap(([label, inputId], r) =>
        labelled(`${p}-${inputId.toLowerCase()}`, 500, bandValueY(r), 120, label, (vx) =>
          value(`${p}-${inputId.toLowerCase()}`, vx, bandValueY(r), `record.recordInputs.${inputId}`, { width: RIGHT - vx, height: LINE }))),
      fixed(`${p}-standards-label`, LEFT, bandValueY(6) + 6, 'Usage Standard Reference', { width: 200, height: 12, bold: true }),
      // As 67H: rows of 50 pt, a cell holds four lines at 8 pt, so no cell shrinks.
      createPdfElement('standards-table', LEFT, bandValueY(6) + 20, {
        id: `${p}-standards`, width: BODY_WIDTH, height: 580 - (bandValueY(6) + 20), fontSize: TEXT_SIZE, font: FONT,
        columnsLayout: 'dataRecord', dueDateFormat: 'MMMM D, YYYY',
      }),
      frame.footer,
    ];
  };

  // -- Pages 2-4: Raw Data, one range --
  const rawDataRange = (p: string, rangeId: string): PdfElement[] => {
    const frame = pageFrame(p);
    const columns = columnPositions(RAW_DATA_TABLE.percents);
    const liColumns = [2, 4, 6]; // UUC-Run-1, 2, 3 li
    const input = (inputId: string) => `record.directions.${rangeId}.inputs.${inputId}`;
    const info = (name: string, row: number, label: string, make: (id: string, vx: number, y: number) => PdfElement) =>
      labelled(`${p}-${name}`, LEFT, 84 + LINE * row, 124, label, (vx) => make(`${p}-${name}`, vx, 84 + LINE * row));
    const typed = (inputId: string) => (cid: string, x: number, y: number, o: TextOptions) => value(cid, x, y, input(inputId), o);
    const setNumber = (m: number) => (cid: string, x: number, y: number, o: TextOptions) => fixed(cid, x, y, String(m), o);
    const tableTop = 154;
    return [
      ...frame.top,
      ...title(p, 'Raw Data:', 40, rangeId),
      ...info('direction', 0, 'Direction:', (id, vx, y) => block(id, vx, y, 'DIRN', rangeId, { width: 260, height: LINE })),
      ...info('gl-type', 1, 'Gauge-length type:', (id, vx, y) => block(id, vx, y, 'GLT', rangeId, { width: 260, height: LINE })),
      ...info('le-used', 2, 'Le used (mm):', (id, vx, y) => value(id, vx, y, input('LEU'), { width: 260, height: LINE })),
      ...info('r-override', 3, `r override (${MICRO}m, 0 = record-head r):`, (id, vx, y) => value(id, vx, y, input('RU'), { width: 260, height: LINE })),
      ...info('r-used', 4, `r used (${MICRO}m):`, (id, vx, y) => block(id, vx, y, 'RUSED', rangeId, { width: 260, height: LINE })),
      // The gauge-length readings as typed, Set 1-3.
      ...grid(`${p}-readings`, READINGS_X, 84, STATIC_TEXT.readingsHeader,
        SETS.map((m) => [setNumber(m), typed(`LE${m}`), ...READINGS.map((x) => typed(`G${m}${x}`))])),
      // Directly above the table header: each run's start temperature over its li column.
      fixedIn(`${p}-start-temp-label`, columns, 1, tableTop - 12, `Start Temp. (${DEGREE}C)`, 'left'),
      ...RUNS.map((run, n) => blockIn(`${p}-start-temp-${run}`, columns, liColumns[n], tableTop - 12, `TS${run}`, rangeId)),
      recordTable(`${p}-table`, tableTop, rangeId, RAW_DATA_TABLE),
      // Directly under the table box: each run's end temperature under its li column.
      fixedIn(`${p}-end-temp-label`, columns, 1, tableTop + TABLE_HEIGHT + 1, `End Temp. (${DEGREE}C)`, 'left'),
      ...RUNS.map((run, n) => blockIn(`${p}-end-temp-${run}`, columns, liColumns[n], tableTop + TABLE_HEIGHT + 1, `TE${run}`, rangeId)),
      // This range's free Remark (50D3); blank = nothing, and not missing data (54C3A).
      fixed(`${p}-remark-label`, LEFT, tableTop + TABLE_HEIGHT + 13, 'Note/Remark', { width: 50, height: LINE }),
      value(`${p}-remark`, columns.x[1], tableTop + TABLE_HEIGHT + 13, `record.directions.${rangeId}.remark`, {
        width: RIGHT - columns.x[1], height: 580 - (tableTop + TABLE_HEIGHT + 13),
      }),
      frame.footer,
    ];
  };

  // -- Pages 5-7: Relative Error, one range --
  const relErrRange = (p: string, rangeId: string): PdfElement[] => {
    const frame = pageFrame(p);
    const setNumber = (m: number) => (cid: string, x: number, y: number, o: TextOptions) => fixed(cid, x, y, String(m), o);
    const blockCell = (blockId: string) => (cid: string, x: number, y: number, o: TextOptions) => block(cid, x, y, blockId, rangeId, o);
    // ISO 9513 Table 2, drawn as 88E's: Class spans both header rows, ruled on every row and column.
    const top = 84;
    const headerRows = STATIC_TEXT.classHeader.length;
    const rows = headerRows + STATIC_TEXT.classRows.length;
    const classCell = (id: string, c: number, y: number, text: string, bold = false, height = GRID_ROW): PdfElement =>
      fixed(id, CLASS_X[c], y, text, {
        width: CLASS_X[c + 1] - CLASS_X[c], height, fontSize: TABLE_SIZE, bold, align: 'center', verticalAlign: 'middle',
      });
    const lastX = CLASS_X[CLASS_X.length - 1];
    const classTable: PdfElement[] = [
      classCell(`${p}-class-h0c0`, 0, top, 'Class', true, GRID_ROW * headerRows),
      ...STATIC_TEXT.classHeader.flatMap((row, r) => row.map((text, c) => classCell(`${p}-class-h${r}c${c + 1}`, c + 1, top + GRID_ROW * r, text, true))),
      ...STATIC_TEXT.classRows.flatMap((row, r) =>
        row.map((text, c) => classCell(`${p}-class-r${r}c${c}`, c, top + GRID_ROW * (headerRows + r), text))),
      line(`${p}-class-line-top`, CLASS_X[0], top, lastX, top),
      line(`${p}-class-line-r1`, CLASS_X[1], top + GRID_ROW, lastX, top + GRID_ROW),
      ...[2, 3, 4, 5, 6].map((r) => line(`${p}-class-line-r${r}`, CLASS_X[0], top + GRID_ROW * r, lastX, top + GRID_ROW * r)),
      ...CLASS_X.map((x, c) => line(`${p}-class-line-c${c}`, x, top, x, top + GRID_ROW * rows)),
    ];
    const tableTop = top + GRID_ROW * rows + 4;
    return [
      ...frame.top,
      ...title(p, 'Relative Error:', 56, rangeId),
      // The gauge-length error of Set 1-3 (blocks GLE<m> ... GCL<m>; "-" for a set not used).
      ...grid(`${p}-gl-error`, ERROR_X, top, STATIC_TEXT.errorHeader,
        SETS.map((m) => [setNumber(m), ...gaugeLengthBlockIds(m).map(blockCell)])),
      // Under the error grid, beside the class table: this range's classification sentence.
      fixed(`${p}-classification-label`, LEFT, top + GRID_ROW * 4 + 6, 'Classification:', { width: 56, height: LINE, bold: true }),
      block(`${p}-classification`, LEFT + 60, top + GRID_ROW * 4 + 6, 'CLS', rangeId, {
        width: ERROR_X[ERROR_X.length - 1] - (LEFT + 60), height: tableTop - (top + GRID_ROW * 4 + 6),
      }),
      ...classTable,
      recordTable(`${p}-table`, tableTop, rangeId, REL_ERR_TABLE),
      frame.footer,
    ];
  };

  // -- Pages 8-13: Uncertainty Budget, one range, page `part` of 2 --
  const uncBudgetRange = (p: string, rangeId: string, part: 1 | 2): PdfElement[] => {
    const frame = pageFrame(p);
    return [
      ...frame.top,
      ...title(p, `Uncertainty Budget (${part} of 2):`, 102, rangeId),
      recordTable(`${p}-table`, 84, rangeId, part === 1 ? UNC_BUDGET_TABLE_1 : UNC_BUDGET_TABLE_2),
      frame.footer,
    ];
  };

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `xd-page-${pageNumber}`,
    pageNumber,
    pageSize: 'A4',
    orientation: 'landscape',
    elements,
    ...(directionRule ? { directionRule } : {}),
  });
  const performed = (rangeId: string): PdfDirectionRule => ({ directionId: rangeId, when: 'performed' });

  const pages: PdfPage[] = [
    page(1, rawDataFront()),
    ...RANGE_IDS.map((rangeId, i) => page(2 + i, rawDataRange(`xd-p${2 + i}`, rangeId), performed(rangeId))),
    ...RANGE_IDS.map((rangeId, i) => page(5 + i, relErrRange(`xd-p${5 + i}`, rangeId), performed(rangeId))),
    ...RANGE_IDS.flatMap((rangeId, i) =>
      ([1, 2] as const).map((part) => {
        const pageNumber = 8 + 2 * i + (part - 1);
        return page(pageNumber, uncBudgetRange(`xd-p${pageNumber}`, rangeId, part), performed(rangeId));
      })),
  ];

  return {
    name: EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME,
    description:
      `${EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME}: the Excel RawData, RelErr and UncBudget sheets, for '${recorderTemplate.name}'. ` +
      'Created by script (Phase 88F).',
    scope: 'calibrationDataRecords',
    pageSize: 'A4',
    orientation: 'landscape',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// --- section 5 The checks and the run ------------------------------------

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

export const PAGE_DESCRIPTIONS: string[] = [
  'always - Raw Data: preliminary inspection, condition, system information, resolution, usage standard reference',
  ...RANGE_IDS.map((id, i) => `only when Range ${i + 1} (${id}) was performed - Raw Data (Range ${i + 1})`),
  ...RANGE_IDS.map((id, i) => `only when Range ${i + 1} (${id}) was performed - Relative Error (Range ${i + 1}), gauge-length error, ISO 9513 Table 2`),
  ...RANGE_IDS.flatMap((id, i) => [1, 2].map((part) =>
    `only when Range ${i + 1} (${id}) was performed - Uncertainty Budget (Range ${i + 1}, ${part} of 2)`)),
];

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createExtensometerDataRecordPdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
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

  // 2. The template (throws unless R1, R2, R3, exactly, and INS1-INS8 are there).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildExtensometerDataRecordPdfTemplate(recorderTemplate);
  } catch (error: any) {
    return stop(error?.message ?? String(error));
  }

  // 3. Every text block and table column this template prints is in the recorder template.
  const missing = missingFromRecorderTemplate({ sections: data.sections, reportBlocks: data.reportBlocks });
  if (missing.blocks.length > 0 || missing.columns.length > 0) {
    return stop(
      `Recorder template '${recorderTemplate.name}' does not hold everything this data record prints:`,
      ...(missing.blocks.length > 0 ? [`  - text blocks missing: ${missing.blocks.join(', ')}`] : []),
      ...(missing.columns.length > 0 ? [`  - columns missing: ${missing.columns.join(', ')}`] : []),
      'Import the recorder template "Extensometer ISO 9513" from the 88F data-record fixture first ' +
        '(export EXTENSOMETER_DATA_RECORD_TEMPLATE).',
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'scope'])),
      'Archive or rename it in PDF Templates first.',
    );
  }

  // 5. Report, then write only with --apply.
  const document = buildPdfTemplateDocument(template);
  const pages = template.pages ?? [];
  const lines = [
    `Recorder template: ${recorderTemplate.name} (id ${recorderTemplate.id})`,
    `Ranges:            ${RANGE_IDS.join(', ')}`,
    `PDF template:      ${EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME} (scope calibrationDataRecords, A4 landscape)`,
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
    ? `APPLY mode - one new PDF template '${EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createExtensometerDataRecordPdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createExtensometerDataRecordPdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
