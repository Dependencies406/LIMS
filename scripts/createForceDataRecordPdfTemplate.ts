/**
 * Phase 54C3 — writes ONE PDF template: the Force calibration data record, the
 * backup of the Excel RawData, RelErr and UncBudget sheets
 * (docs/reference/FORCE_RECORD_FINAL.xlsm), signed by the record's Reviewer.
 *
 * The template is named exactly "Force ISO 7500-1 Data Record", module
 * "Calibration data record (Record)" (scope 'calibrationDataRecords'), A4
 * landscape, ten pages (owner ruling 2A, 2026-10-21):
 *    1. always: RawData front — Preliminary inspection, Usage Standard Reference;
 *    2. only when Tension was performed: RawData (Tension);
 *    3. only when Compression was performed: RawData (Compression);
 *    4. always: RelErr front — Tables 1 and 2 and the note under them;
 *    5. only when Tension was performed: RelErr (Tension);
 *    6. only when Compression was performed: RelErr (Compression);
 *    7. / 8. only when Tension was performed: UncBudget (Tension), columns A–S,
 *       then A, B, T–AG (the Excel's split);
 *    9. / 10. the same for Compression.
 * One direction prints 6 pages. Every page carries the company logo, address,
 * phone, website (from Company settings, live), "Page x of y", the sheet's
 * job-info rows with the Reviewer's signature image, and an empty footer text
 * the owner fills with the Form No. in the builder. Every text and table
 * prints in Sarabun.
 *
 * The direction ids are read from the recorder template in the database,
 * never typed in. The values come from the record as Rev.3 (Phase 54C2)
 * freezes it: the section M columns and the 19 data-record text blocks.
 * phase54c3ForceDataRecordPdfTemplate.test.ts prints the template with the
 * golden Excel record and compares every page with the Excel.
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
 *   npm.cmd run create:force-data-record -- --recorder-template "Force ISO 7500-1 Rev.3"
 *   npm.cmd run create:force-data-record -- --recorder-template "Force ISO 7500-1 Rev.3" --apply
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
  tensionAndCompression,
  type ScriptDb,
  type ScriptDocSnapshot,
} from './createForceCertificatePdfTemplate';

// The 50H2 script's document rule and direction check, unchanged.
export { buildPdfTemplateDocument, tensionAndCompression };
export type { ScriptDb };

export const FORCE_DATA_RECORD_TEMPLATE_NAME = 'Force ISO 7500-1 Data Record';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

// Every character outside ASCII is written with String.fromCharCode, so no
// editor or tool can change it silently. The exception is the Thai of the six
// inspection texts, typed as the recorder template types them; the test
// compares them with FORCE_RECORD_INPUTS byte for byte.
const ch = (code: number) => String.fromCharCode(code);
const PRIME = ch(0x2032); // ′ (owner ruling 2026-10-21: the Excel types an apostrophe)
const DEGREE = ch(0x00b0); // °
const EM_DASH = ch(0x2014); // —
const SUB_I = ch(0x1d62); // ᵢ (prints "i": normalizePdfText)
const MINUS = ch(0x2212); // −
const TIMES = ch(0x00d7); // ×
const DELTA = ch(0x0394); // Δ
const SQRT = ch(0x221a); // √

/** Every text element and every table prints in Sarabun (owner decision 50H2A; "→" and Thai need it). */
const FONT = 'Sarabun';

/** The 19 value blocks of "Force ISO 7500-1 Rev.3" (Phase 54C2) this template prints. */
export const REQUIRED_BLOCK_IDS = [
  'DFN', 'DUNIT', 'DRES', 'DDT',
  'DTS1', 'DTS2', 'DTS3', 'DTS4', 'DTE1', 'DTE2', 'DTE3', 'DTE4',
  'DZ1', 'DZ2', 'DZ3', 'DF0', 'DF0CLS', 'DWORST', 'DOVERALL',
] as const;

// ─── §1 Arguments ─────────────────────────────────────────────────────────

export interface ScriptOptions {
  recorderTemplateName: string;
  apply: boolean;
}

export const USAGE = 'Usage: npm.cmd run create:force-data-record -- --recorder-template "<exact name>" [--apply]';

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
// Each record table prints the Excel's columns in the Excel's order, with
// custom column widths (percent of the 802 pt table), so the texts printed
// under and over a table (temperatures, the residual row) sit exactly under
// its columns. Decimals are the Excel's (columnNumberFormat, Excel ROUND
// halves); a column without an entry prints as recorded. A header label wider
// than its column at 7 pt breaks where the Excel cell wraps ("\n"); no
// character is added or dropped.

const UNIT = '{DIR_UNIT}';
const fixedDecimals = (decimals: number): RecordTableColumnNumberFormat => ({ decimals });
const decimalsFor = (keys: string[], decimals: number) =>
  Object.fromEntries(keys.map((key) => [key, fixedDecimals(decimals)]));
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

const RUN_KEYS = ['1', '2', '3', `3${PRIME}`];

/** RawData A:N — one header row; the unit sits inside each label, as the Excel's row 14. */
export const RAW_DATA_TABLE: DataRecordTable = {
  columns: ['M_PT', 'M_STD', 'M_U1', 'M_S1', 'M_F1', 'M_U2', 'M_S2', 'M_F2', 'M_U3', 'M_S3', 'M_F3', 'M_U3R', 'M_S3R', 'M_F3R'],
  percents: [6.8, 16.4, ...repeat(12, 6.4)],
  headerRows: [{
    cells: cells([
      `Cal. Point(${UNIT})`,
      'Standard',
      ...RUN_KEYS.flatMap((run) => [`UUC-Run-${run}\n(${UNIT})`, `STD-Run-${run}\n(mV/V)`, `STD-Force-${run}\n(${UNIT})`]),
    ]),
  }],
  // mV/V as the Excel's 0.00000; STD-Force 5 decimals (owner decision; the Excel prints General).
  columnNumberFormat: decimalsFor(['M_S1', 'M_F1', 'M_S2', 'M_F2', 'M_S3', 'M_F3', 'M_S3R', 'M_F3R'], 5),
};

/** RelErr A:P — row 22 labels, row 23 units ("Point Class" has none, so it spans both). */
export const REL_ERR_TABLE: DataRecordTable = {
  columns: ['M_PT', 'M_U1', 'M_F1', 'M_Q1', 'M_U2', 'M_F2', 'M_Q2', 'M_U3', 'M_F3', 'M_Q3', 'M_QM', 'M_B', 'M_F3R', 'M_V', 'M_A', 'M_CLS'],
  percents: repeat(16, 6.25),
  headerRows: [
    {
      cells: [
        ...cells([
          'Cal. Point', 'F1 (UUC)', 'F1 (STD)', 'q1', 'F2 (UUC)', 'F2 (STD)', 'q2', 'F3 (UUC)', 'F3 (STD)', 'q3',
          'q (mean)', 'b', "F' (Rev.)", 'v', 'a',
        ]),
        { text: 'Point Class', rowSpan: 2 },
      ],
    },
    { cells: cells([UNIT, UNIT, UNIT, '%', UNIT, UNIT, '%', UNIT, UNIT, '%', '%', '%', UNIT, '%', '%']) },
  ],
  // Forces as the Excel's #,##0.00000 (no thousands comma: standing rule); q, b, v, a as 0.000.
  columnNumberFormat: {
    ...decimalsFor(['M_U1', 'M_F1', 'M_U2', 'M_F2', 'M_U3', 'M_F3', 'M_F3R'], 5),
    ...decimalsFor(['M_Q1', 'M_Q2', 'M_Q3', 'M_QM', 'M_B', 'M_V', 'M_A'], 3),
  },
};

/** UncBudget A–S (the left page): row 5 labels, row 6 units. */
export const UNC_BUDGET_LEFT_TABLE: DataRecordTable = {
  columns: [
    'M_PT', 'M_STD', 'M_Q1', 'M_Q2', 'M_Q3', 'M_QM', 'M_SQ', 'M_HREP', 'M_UREP', 'M_AZ', 'M_AF', 'M_ERES', 'M_MRES',
    'M_URES', 'M_UCERT', 'M_PCAL', 'M_UCAL', 'M_TDRIFT', 'M_STEMP',
  ],
  percents: [5.4, 16.4, ...repeat(17, 4.6)],
  headerRows: [
    {
      cells: cells([
        'Cal. Point', 'Standard Used', 'q1', 'q2', 'q3', 'q avg', 'Eval.,\ns(q)', 'Dist.\nFactor', 'u_rep\n(Type A)',
        'aZ', 'aF', 'Eval.\n(aF,aZ)', 'Dist.\nFactor', 'u_res\n(Type B)', 'Cal.\nUncert.\n(Cert.)', 'Dist.\nFactor',
        'u_cal', `Temp.\nDrift${TIMES}${DELTA}T`, 'Dist.\nFactor',
      ]),
    },
    {
      cells: cells([
        UNIT, '-', '%', '%', '%', '%', '%', `${SQRT}n`, '%', '%', '%', '%', `${SQRT}3`, '%', '%', 'k=2', '%', '%', `${SQRT}3`,
      ]),
    },
  ],
  // Every number as the Excel's 0.00000, except Cal. Uncert. (Cert.), which the Excel holds as text ("0.13").
  columnNumberFormat: decimalsFor([
    'M_Q1', 'M_Q2', 'M_Q3', 'M_QM', 'M_SQ', 'M_HREP', 'M_UREP', 'M_AZ', 'M_AF', 'M_ERES', 'M_MRES', 'M_URES',
    'M_PCAL', 'M_UCAL', 'M_TDRIFT', 'M_STEMP',
  ], 5),
};

/** UncBudget A, B, T–AG (the right page): row 5 labels, row 6 units. */
export const UNC_BUDGET_RIGHT_TABLE: DataRecordTable = {
  columns: [
    'M_PT', 'M_STD', 'M_UTEMP', 'M_DSTD', 'M_VDRIFT', 'M_UDRIFT', 'M_LIN', 'M_YLIN', 'M_ULIN', 'M_USTD', 'M_UC',
    'M_NU', 'M_K', 'M_U', 'M_CMC', 'M_REPU',
  ],
  percents: [6, 17, ...repeat(14, 5.5)],
  headerRows: [
    {
      cells: cells([
        // "v_eff": Sarabun has no ν (owner ruling 3A).
        'Cal. Point', 'Standard Used', 'u_temp', 'Drift of\nStd.', 'Dist.\nFactor', 'u_drift', 'Lin.\nApprox.',
        'Dist.\nFactor', 'u_lin', 'u_std\n(Type B)', 'u_c', 'v_eff', 'k', 'U', 'CMC', 'Report U',
      ]),
    },
    {
      cells: cells([
        UNIT, '-', '%', '%', `${SQRT}3`, '%', '%', `${SQRT}3`, '%', '%', '%', '-', '95.45%', '%', '%', '%',
      ]),
    },
  ],
  // 0.00000, except v_eff 0.00E+00, k and Report U 0.00; Drift of Std. and Lin. Approx. are text in the Excel.
  columnNumberFormat: {
    ...decimalsFor(['M_UTEMP', 'M_VDRIFT', 'M_UDRIFT', 'M_YLIN', 'M_ULIN', 'M_USTD', 'M_UC', 'M_U', 'M_CMC'], 5),
    M_NU: { decimals: 2, scientific: true },
    ...decimalsFor(['M_K', 'M_REPU'], 2),
  },
};

export const DATA_RECORD_TABLES = [RAW_DATA_TABLE, REL_ERR_TABLE, UNC_BUDGET_LEFT_TABLE, UNC_BUDGET_RIGHT_TABLE];

// ─── §3 The recorder template ─────────────────────────────────────────────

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
    columns: [...new Set(DATA_RECORD_TABLES.flatMap((table) => table.columns))].filter((key) => !columnKeys.has(key)),
  };
}

// ─── §4 The template ──────────────────────────────────────────────────────
//
// A4 landscape = 841.89 x 595.28 pt. Left/right margin 20 pt, so every table
// is 802 pt wide. Top to bottom: the company header (y 8-34), the job-info
// rows (y 36-66), the body (y 70-580), the footer (y 582). Header, job-info
// and body texts 8 pt; tables and the texts lined up with them 7 pt (line
// heights 10 and 9; Thai 11.6 at 8 pt). A record table's data row is at least
// 18 pt, so each direction table is sized for the Excel's 20 points.

const LEFT = 20;
const BODY_WIDTH = 802;
const TEXT_SIZE = 8;
const TABLE_SIZE = 7;
/** One line at 8 pt or 7 pt. */
const LINE = 11;
/** renderRecordTable's cell padding: a text under a column starts or ends where the cells' text does. */
const CELL_PADDING = 4;

/** The Excel's static texts, unchanged except where the owner ruled. */
export const STATIC_TEXT = {
  /** RawData C4:C9 = FORCE_RECORD_INPUTS[0..5].label (English / Thai). */
  inspection: [
    'No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน',
    'Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง',
    'Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา',
    'Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง',
    'Legible display, stable zero, responds to force. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อแรงกด',
    'Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง',
  ],
  /** RelErr A4. */
  table1Title: `Table 1 ${EM_DASH} Symbols and Classification Reference (ISO 7500-1:2018)`,
  /** RelErr A6:D11 (name, unit, meaning); D9, D10 and D11 as the owner corrected them. */
  table1Rows: [
    ['Relative indication error (per run)', '%', `q${SUB_I} = (F${SUB_I} ${MINUS} F) / F ${TIMES} 100, for each of the 3 increasing-force runs`],
    ['Mean relative indication error', '%', 'q = (q1 + q2 + q3) / 3'],
    ['Relative repeatability error', '%', `b = qmax ${MINUS} qmin (across the 3 runs)`],
    [
      'Relative reversibility error', '%',
      `v = (F ${MINUS} F') / F ${TIMES} 100. Shown as "-" if no backward (reverse) reading was recorded. ` +
        'When the reverse run was recorded, v is included in the point class.',
    ],
    [
      'Relative zero error', '%',
      `f0 = F0 / FN ${TIMES} 100. F0 = residual reading after force removal. ` +
        'FN = highest calibration point tested in that direction/range.',
    ],
    ['Relative resolution', '%', `a = r / Fi ${TIMES} 100. r = resolution of the force indicator.`],
  ],
  /** RelErr A13. */
  table2Title: `Table 2 ${EM_DASH} Maximum Permissible Values (ISO 7500-1:2018, Table 2)`,
  /** RelErr A14:F14. */
  table2Header: ['Class', 'q (indication)', 'b (repeatability)', 'v (reversibility)', 'f0 (zero)', 'a (resolution)'],
  /** RelErr A15:F18, as the Excel shows them (number format 0.00). */
  table2Rows: [
    ['0.50', '0.50', '0.50', '0.75', '0.05', '0.25'],
    ['1.00', '1.00', '1.00', '1.50', '0.10', '0.50'],
    ['2.00', '2.00', '2.00', '3.00', '0.20', '1.00'],
    ['3.00', '3.00', '3.00', '4.50', '0.30', '1.50'],
  ],
  /** RelErr A19, its first sentence only (owner decision). */
  note: 'All values are maximum permissible (absolute value of the metric must not exceed these).',
} as const;

/** The sheets' job-info rows (Excel row 1 labels, row 2 values). RelErr and UncBudget have no "Cal. Date". */
interface JobInfoColumn {
  name: string;
  label: string;
  key: string;
  width: number;
  /** The width on a page without "Cal. Date". */
  widthWithoutCalDate?: number;
}

const item = (key: string) => `record.contextSnapshot.item.${key}`;
const job = (key: string) => `record.contextSnapshot.job.${key}`;

const JOB_INFO_COLUMNS: JobInfoColumn[] = [
  { name: 'request', label: 'Request No.', key: job('jobId'), width: 60 },
  { name: 'cal-date', label: 'Cal. Date', key: item('calibrationDate'), width: 56 },
  { name: 'uuc-name', label: 'UUC Name', key: item('name'), width: 80, widthWithoutCalDate: 108 },
  { name: 'manufacturer', label: 'Manufact.', key: item('manufacturer'), width: 50 },
  { name: 'model', label: 'Model', key: item('model'), width: 34 },
  { name: 'serial', label: 'S/N', key: item('serialNumber'), width: 42 },
  { name: 'id', label: 'ID', key: item('assetTag'), width: 20 },
  { name: 'accessory', label: 'Accessory', key: item('accessories'), width: 120, widthWithoutCalDate: 148 },
  // Phase 54A: Recorded by = the Job's Staff, frozen at commit.
  { name: 'recorded-by', label: 'Recorded by', key: job('assignedStaffName'), width: 66 },
  // Recorded Date = the Job item's calibration date (the Excel leaves it blank).
  { name: 'recorded-date', label: 'Recorded Date', key: item('calibrationDate'), width: 58 },
  { name: 'reviewed-by', label: 'Reviewed By', key: 'record.reviewerSignature.signerName', width: 80 },
  { name: 'reviewed-date', label: 'Reviewed Date', key: 'record.reviewerSignature.signedDate', width: 58 },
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
 * The 10-page data-record template. Elements come from the builder's own
 * factory (createPdfElement) with fixed ids `dr-p<page>-<name>`.
 */
export function buildForceDataRecordPdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  const { tension, compression } = tensionAndCompression(recorderTemplate);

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
  /** One value from the print context. Dates print DD/MM/YYYY. */
  const value = (id: string, x: number, y: number, key: string, o: TextOptions): PdfElement =>
    createPdfElement('text', x, y, { ...textBase(id, o), dataSource: { type: 'text', key }, dateFormat: 'DD/MM/YYYY' });
  /** A value block frozen on the record for one direction (Rev.3's data-record blocks). */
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
  const pageFrame = (p: string, withCalDate: boolean): { top: PdfElement[]; footer: PdfElement } => {
    const top: PdfElement[] = [
      image(`${p}-logo`, LEFT, 8, 'company.logo', 80, 26),
      value(`${p}-address`, 110, 10, 'company.address', { width: 560, height: 10 }),
      fixed(`${p}-tel-label`, 110, 22, 'Tel.:', { width: 18, height: 10 }),
      value(`${p}-phone`, 128, 22, 'company.phone', { width: 110, height: 10 }),
      value(`${p}-website`, 242, 22, 'company.website', { width: 180, height: 10 }),
      value(`${p}-counter`, 672, 22, 'page.counter', { width: 150, height: 10, align: 'right' }),
    ];
    const columns = JOB_INFO_COLUMNS
      .filter((column) => withCalDate || column.name !== 'cal-date')
      .map((column) => ({ ...column, width: withCalDate ? column.width : column.widthWithoutCalDate ?? column.width }));
    let x = LEFT;
    const labels: PdfElement[] = [];
    const values: PdfElement[] = [];
    for (const column of columns) {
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

  // ── Page 1: RawData rows 4-11, printed once ──
  const rawDataFront = (): PdfElement[] => {
    const p = 'dr-p1';
    const frame = pageFrame(p, true);
    // B4:C9. Phase 54C1: a ticked box prints "Normal", an unticked one "Abnormal".
    const inspection = STATIC_TEXT.inspection.flatMap((text, i) => {
      const y = 72 + 14 * i;
      return [
        createPdfElement('text', 80, y, {
          ...textBase(`${p}-ins${i + 1}`, { width: 42, height: 13 }),
          dataSource: { type: 'text', key: `record.recordInputs.INS${i + 1}` },
          booleanText: { true: 'Normal', false: 'Abnormal' },
        }),
        fixed(`${p}-ins${i + 1}-text`, 126, y, text, { width: 420, height: 13 }),
      ];
    });
    return [
      ...frame.top,
      // A4 and A5: "Preliminary" over "inspection".
      fixed(`${p}-preliminary`, LEFT, 72, 'Preliminary', { width: 56, height: LINE, bold: true }),
      fixed(`${p}-inspection`, LEFT, 86, 'inspection', { width: 56, height: LINE, bold: true }),
      ...inspection,
      // A11 / C11; "Note (if any)" (A10) is not printed (owner decision).
      fixed(`${p}-condition-label`, LEFT, 158, 'Condition of Machine', { width: 100, height: LINE, bold: true }),
      fixed(`${p}-condition`, 126, 158, 'Normal', { width: 60, height: LINE }),
      fixed(`${p}-standards-label`, LEFT, 178, 'Usage Standard Reference', { width: 200, height: 12, bold: true }),
      // Seven rows of 50 pt: a cell holds four lines at 8 pt, so the golden cells never shrink.
      createPdfElement('standards-table', LEFT, 192, {
        id: `${p}-standards`, width: BODY_WIDTH, height: 350, fontSize: TEXT_SIZE, font: FONT, columnsLayout: 'dataRecord',
      }),
      frame.footer,
    ];
  };

  // ── Pages 2-3: RawData rows 13-37 (Tension) / 39-64 (Compression) ──
  const rawDataDirection = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p, true);
    const columns = columnPositions(RAW_DATA_TABLE.percents);
    const runColumns = [2, 5, 8, 11]; // UUC-Run-1, -2, -3, -3′
    const residualRow = 496;
    const residualZeros: Record<number, string> = { 2: 'DZ1', 5: 'DZ2', 8: 'DZ3' };
    return [
      ...frame.top,
      // Row 13: the direction (in place of "1st Direction"), its units and r.
      fixed(`${p}-direction`, LEFT, 72, label, { width: 120, height: LINE, bold: true }),
      fixed(`${p}-uuc-unit-label`, 186, 72, 'UUC-Unit (Input)', { width: 64, height: LINE }),
      block(`${p}-uuc-unit`, 252, 72, 'DUNIT', directionId, { width: 40, height: LINE }),
      fixed(`${p}-std-unit-label`, 300, 72, 'STD-Unit (Output)', { width: 68, height: LINE }),
      block(`${p}-std-unit`, 370, 72, 'DUNIT', directionId, { width: 40, height: LINE }),
      fixed(`${p}-resolution-label`, 418, 72, 'Resolution, r', { width: 52, height: LINE }),
      block(`${p}-resolution`, 472, 72, 'DRES', directionId, { width: 90, height: LINE }),
      // Row 15, directly above the table header (owner ruling 6).
      fixedIn(`${p}-start-temp-label`, columns, 1, 86, `Start Temp. (${DEGREE}C)`, 'left'),
      ...runColumns.map((i, run) => blockIn(`${p}-start-temp-${run + 1}`, columns, i, 86, `DTS${run + 1}`, directionId)),
      // Rows 14-35: header 26 pt + 20 points x 18 pt = 386 pt.
      recordTable(`${p}-table`, 100, 392, directionId, RAW_DATA_TABLE),
      // Row 36, the residual zeros: the Standard cell (ruling 1A), the standard side
      // and the whole Run 3′ group print "-" (owner ruling 2026-10-21 for L36).
      fixedIn(`${p}-residual-point`, columns, 0, residualRow, '0'),
      fixedIn(`${p}-residual-standard`, columns, 1, residualRow, '-', 'left'),
      ...RAW_DATA_TABLE.columns.slice(2).map((_, n) => {
        const i = n + 2;
        return residualZeros[i]
          ? blockIn(`${p}-residual-${residualZeros[i].toLowerCase()}`, columns, i, residualRow, residualZeros[i], directionId)
          : fixedIn(`${p}-residual-dash-${i}`, columns, i, residualRow, '-');
      }),
      // Row 37.
      fixedIn(`${p}-end-temp-label`, columns, 1, 510, `End Temp. (${DEGREE}C)`, 'left'),
      ...runColumns.map((i, run) => blockIn(`${p}-end-temp-${run + 1}`, columns, i, 510, `DTE${run + 1}`, directionId)),
      // A64: this direction's free Remark (50D3); blank = nothing, and not missing data (54C3A).
      fixed(`${p}-remark-label`, LEFT, 526, 'Note/Remark', { width: 50, height: LINE }),
      value(`${p}-remark`, columns.x[1], 526, `record.directions.${directionId}.remark`, {
        width: LEFT + BODY_WIDTH - columns.x[1], height: 40,
      }),
      frame.footer,
    ];
  };

  // ── Page 4: RelErr rows 4-19, printed once ──
  const relErrFront = (): PdfElement[] => {
    const p = 'dr-p4';
    const frame = pageFrame(p, false);
    const right = LEFT + BODY_WIDTH;
    const table1 = STATIC_TEXT.table1Rows.flatMap(([name, unit, meaning], i) => {
      const y = 98 + 12 * i;
      return [
        fixed(`${p}-t1-r${i}-name`, LEFT, y, name, { width: 166, height: 12 }),
        fixed(`${p}-t1-r${i}-unit`, 190, y, unit, { width: 26, height: 12 }),
        fixed(`${p}-t1-r${i}-meaning`, 220, y, meaning, { width: 602, height: 12 }),
      ];
    });
    const t2x = (c: number) => LEFT + 96 * c;
    const t2Right = t2x(STATIC_TEXT.table2Header.length);
    const table2Cell = (id: string, c: number, y: number, text: string, bold = false) =>
      fixed(id, t2x(c), y, text, { width: 92, height: 12, bold, align: 'center' });
    return [
      ...frame.top,
      fixed(`${p}-t1-title`, LEFT, 72, STATIC_TEXT.table1Title, { width: 400, height: 12, bold: true }),
      fixed(`${p}-t1-name`, LEFT, 86, 'Name', { width: 166, height: 12, bold: true }),
      fixed(`${p}-t1-unit`, 190, 86, 'Unit', { width: 26, height: 12, bold: true }),
      fixed(`${p}-t1-meaning`, 220, 86, 'Meaning', { width: 602, height: 12, bold: true }),
      ...table1,
      line(`${p}-t1-line-top`, LEFT, 85, right, 85),
      line(`${p}-t1-line-header`, LEFT, 97, right, 97),
      line(`${p}-t1-line-bottom`, LEFT, 171, right, 171),
      fixed(`${p}-t2-title`, LEFT, 182, STATIC_TEXT.table2Title, { width: 400, height: 12, bold: true }),
      ...STATIC_TEXT.table2Header.map((text, c) => table2Cell(`${p}-t2-h${c}`, c, 196, text, true)),
      ...STATIC_TEXT.table2Rows.flatMap((row, r) => row.map((text, c) => table2Cell(`${p}-t2-r${r}c${c}`, c, 208 + 12 * r, text))),
      line(`${p}-t2-line-top`, LEFT, 195, t2Right, 195),
      line(`${p}-t2-line-header`, LEFT, 207, t2Right, 207),
      line(`${p}-t2-line-bottom`, LEFT, 257, t2Right, 257),
      fixed(`${p}-note`, LEFT, 262, STATIC_TEXT.note, { width: BODY_WIDTH, height: 12 }),
      frame.footer,
    ];
  };

  // ── Pages 5-6: RelErr rows 21-51 (Tension) / 53-83 (Compression) ──
  const relErrDirection = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p, false);
    const columns = columnPositions(REL_ERR_TABLE.percents);
    const residualRow = 486;
    const residualBlocks: Record<number, string> = { 1: 'DZ1', 4: 'DZ2', 7: 'DZ3', 10: 'DF0', 15: 'DF0CLS' };
    const summaryRow = (name: string, y: number, text: string, blockId: string) => [
      fixed(`${p}-${name}-label`, LEFT, y, text, { width: 150, height: LINE }),
      block(`${p}-${name}`, 172, y, blockId, directionId, { width: 40, height: LINE }),
    ];
    return [
      ...frame.top,
      fixed(`${p}-direction`, LEFT, 70, label, { width: 200, height: LINE, bold: true }),
      // Rows 22-43: header 2 x 18 pt + 20 points x 18 pt = 396 pt.
      recordTable(`${p}-table`, 84, 400, directionId, REL_ERR_TABLE),
      // Row 44: the residual zeros, f0 and its class; the standard side prints "-".
      fixedIn(`${p}-residual-point`, columns, 0, residualRow, '0 (residual)', 'left'),
      ...REL_ERR_TABLE.columns.slice(1).map((_, n) => {
        const i = n + 1;
        return residualBlocks[i]
          ? blockIn(`${p}-residual-${residualBlocks[i].toLowerCase()}`, columns, i, residualRow, residualBlocks[i], directionId)
          : fixedIn(`${p}-residual-dash-${i}`, columns, i, residualRow, '-');
      }),
      // Rows 45-46.
      fixed(`${p}-zero-check`, LEFT, 500, 'Zero Error Check (after force removal)', { width: 300, height: LINE, bold: true }),
      fixed(`${p}-f0-residual-label`, LEFT, 512, 'F0 (residual)', { width: 60, height: LINE }),
      fixed(`${p}-fn-label`, 84, 512, 'FN (max range)', { width: 60, height: LINE }),
      block(`${p}-fn`, 146, 512, 'DFN', directionId, { width: 40, height: LINE }),
      fixed(`${p}-f0-label`, 190, 512, 'f0', { width: 12, height: LINE }),
      block(`${p}-f0`, 204, 512, 'DF0', directionId, { width: 40, height: LINE }),
      fixed(`${p}-f0-class-label`, 248, 512, 'Class (f0)', { width: 40, height: LINE }),
      block(`${p}-f0-class`, 290, 512, 'DF0CLS', directionId, { width: 30, height: LINE }),
      // Rows 48-51, with the direction's name (in place of "1st Direction (Tension)").
      fixed(`${p}-range-summary`, LEFT, 526, `Range Summary ${EM_DASH} ${label}`, { width: 300, height: LINE, bold: true }),
      ...summaryRow('worst', 538, 'Worst-case point class (q,b,v,a)', 'DWORST'),
      ...summaryRow('zero-class', 550, 'Zero error class (f0)', 'DF0CLS'),
      ...summaryRow('overall', 562, `Overall Class ${EM_DASH} ${label}`, 'DOVERALL'),
      frame.footer,
    ];
  };

  // ── Pages 7-10: UncBudget rows 4-27 (Tension) / 29-52 (Compression), two pages each ──
  const uncBudgetLeft = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p, false);
    return [
      ...frame.top,
      // Row 4: the direction (in place of "1st Direction (Tension)"), F_N, its unit, r, ΔT_max.
      fixed(`${p}-direction`, LEFT, 70, label, { width: 120, height: LINE, bold: true }),
      fixed(`${p}-fn-label`, 146, 70, 'F_N', { width: 16, height: LINE }),
      block(`${p}-fn`, 164, 70, 'DFN', directionId, { width: 36, height: LINE }),
      block(`${p}-unit`, 202, 70, 'DUNIT', directionId, { width: 30, height: LINE }),
      fixed(`${p}-resolution-label`, 236, 70, 'Resolution, r', { width: 52, height: LINE }),
      block(`${p}-resolution`, 290, 70, 'DRES', directionId, { width: 60, height: LINE }),
      fixed(`${p}-dt-label`, 356, 70, `${DELTA}T_max`, { width: 34, height: LINE }),
      block(`${p}-dt`, 392, 70, 'DDT', directionId, { width: 30, height: LINE }),
      // Rows 5-26: header 35 + 18 pt + 20 points x 18 pt = 413 pt.
      recordTable(`${p}-table`, 84, 420, directionId, UNC_BUDGET_LEFT_TABLE),
      frame.footer,
    ];
  };
  const uncBudgetRight = (p: string, directionId: string, label: string): PdfElement[] => {
    const frame = pageFrame(p, false);
    return [
      ...frame.top,
      // The Excel repeats only column A here.
      fixed(`${p}-direction`, LEFT, 70, label, { width: 120, height: LINE, bold: true }),
      // Rows 5-26: header 26 + 18 pt + 20 points x 18 pt = 404 pt.
      recordTable(`${p}-table`, 84, 410, directionId, UNC_BUDGET_RIGHT_TABLE),
      frame.footer,
    ];
  };

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `dr-page-${pageNumber}`,
    pageNumber,
    pageSize: 'A4',
    orientation: 'landscape',
    elements,
    ...(directionRule ? { directionRule } : {}),
  });
  const performed = (directionId: string): PdfDirectionRule => ({ directionId, when: 'performed' });

  const pages: PdfPage[] = [
    page(1, rawDataFront()),
    page(2, rawDataDirection('dr-p2', tension, 'Tension'), performed(tension)),
    page(3, rawDataDirection('dr-p3', compression, 'Compression'), performed(compression)),
    page(4, relErrFront()),
    page(5, relErrDirection('dr-p5', tension, 'Tension'), performed(tension)),
    page(6, relErrDirection('dr-p6', compression, 'Compression'), performed(compression)),
    page(7, uncBudgetLeft('dr-p7', tension, 'Tension'), performed(tension)),
    page(8, uncBudgetRight('dr-p8', tension, 'Tension'), performed(tension)),
    page(9, uncBudgetLeft('dr-p9', compression, 'Compression'), performed(compression)),
    page(10, uncBudgetRight('dr-p10', compression, 'Compression'), performed(compression)),
  ];

  return {
    name: FORCE_DATA_RECORD_TEMPLATE_NAME,
    description:
      `Force calibration data record (ISO 7500-1), laid out as the Excel RawData, RelErr and UncBudget sheets, for '${recorderTemplate.name}'. ` +
      'Created by script (Phase 54C3).',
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

const PAGE_DESCRIPTIONS = (tension: string, compression: string): string[] => {
  const when = (name: string, id: string) => `only when ${name} (${id}) was performed`;
  return [
    'always - RawData: preliminary inspection, usage standard reference',
    `${when('Tension', tension)} - RawData (Tension)`,
    `${when('Compression', compression)} - RawData (Compression)`,
    'always - RelErr: Tables 1 and 2, note',
    `${when('Tension', tension)} - RelErr (Tension)`,
    `${when('Compression', compression)} - RelErr (Compression)`,
    `${when('Tension', tension)} - UncBudget (Tension), columns A-S`,
    `${when('Tension', tension)} - UncBudget (Tension), columns A, B, T-AG`,
    `${when('Compression', compression)} - UncBudget (Compression), columns A-S`,
    `${when('Compression', compression)} - UncBudget (Compression), columns A, B, T-AG`,
  ];
};

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createForceDataRecordPdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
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
  const data = recorderDoc.data();
  const recorderTemplate: DirectionSource = { id: recorderDoc.id, name: data.name, directions: data.directions };

  // 2. The template (throws unless Tension and Compression, exactly).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildForceDataRecordPdfTemplate(recorderTemplate);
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
      'Use the recorder template "Force ISO 7500-1 Rev.3" (Phase 54C2).',
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', FORCE_DATA_RECORD_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${FORCE_DATA_RECORD_TEMPLATE_NAME}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'scope'])),
      'Archive or rename it in PDF Templates first.',
    );
  }

  // 5. Report, then write only with --apply.
  const { tension, compression } = tensionAndCompression(recorderTemplate);
  const document = buildPdfTemplateDocument(template);
  const pages = template.pages ?? [];
  const descriptions = PAGE_DESCRIPTIONS(tension, compression);
  const lines = [
    `Recorder template: ${recorderTemplate.name} (id ${recorderTemplate.id})`,
    `Tension:           id ${tension}`,
    `Compression:       id ${compression}`,
    `PDF template:      ${FORCE_DATA_RECORD_TEMPLATE_NAME} (scope calibrationDataRecords, A4 landscape)`,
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
    ? `APPLY mode - one new PDF template '${FORCE_DATA_RECORD_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createForceDataRecordPdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createForceDataRecordPdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
