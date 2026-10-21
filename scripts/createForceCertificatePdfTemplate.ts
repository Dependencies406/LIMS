/**
 * Phase 50H2 — writes ONE PDF template: the Force calibration certificate,
 * laid out as the Excel Report sheet (docs/reference/FORCE_RECORD_FINAL.xlsm).
 *
 * The template is named exactly "Force ISO 7500-1 Certificate", module
 * "Calibration certificate (Record)" (scope 'calibrationRecords'), A4
 * portrait, six pages (the Excel's page breaks):
 *   1. always: customer, equipment and calibration details, the two signatures;
 *   2. always: methodology, the class table, reference standards;
 *   3. only when Tension was performed: measurement results (Tension);
 *   4. only when Tension was performed: machine classification (Tension), and
 *      "- End of Certificate -" only when Compression was NOT performed;
 *   5. only when Compression was performed: measurement results (Compression);
 *   6. only when Compression was performed: machine classification
 *      (Compression) and "- End of Certificate -".
 * Every page carries the company logo, address, phone, website (from Company
 * settings, live), "Page x of y", Request No. and Certificate No., and the
 * fixed footer. Every text and table prints in Sarabun.
 *
 * The direction ids are read from the recorder template in the database,
 * never typed in. The document is the one pdfTemplateService.createTemplate
 * writes (same fields, undefined removed, Timestamps for createdAt/updatedAt);
 * phase50h2ForceCertificatePdfTemplate.test.ts proves that key for key, and
 * prints the template with the golden Excel record.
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
 *   npm.cmd run create:force-certificate -- --recorder-template "Force ISO 7500-1 Rev.2"
 *   npm.cmd run create:force-certificate -- --recorder-template "Force ISO 7500-1 Rev.2" --apply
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
  RecordTableHeaderRow,
} from '../src/modules/pdf-template-builder/types';
import type { RecorderTemplate } from '../src/types';

export const FORCE_CERTIFICATE_TEMPLATE_NAME = 'Force ISO 7500-1 Certificate';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';

// Every character outside ASCII is written with String.fromCharCode, so no
// editor or tool can change it silently.
const ch = (code: number) => String.fromCharCode(code);
const SUB_N = ch(0x2099); // ₙ (prints "n": normalizePdfText)
const SUB_I = ch(0x1d62); // ᵢ (prints "i")
const EN_DASH = ch(0x2013); // –
const PRIME = ch(0x2032); // ′
const DOWN_ARROW = ch(0x2193); // ↓
const APPROX = ch(0x2248); // ≈
const PLUS_MINUS = ch(0x00b1); // ±

/** The certificate's font, on every text element and every table (owner decision 50H2A). */
const FONT = 'Sarabun';

/** The 13 sentence blocks of "Force ISO 7500-1 Rev.2" (Phase 50H1) this template prints. */
export const REQUIRED_BLOCK_IDS = [
  'MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'FN', 'RESID', 'F0', 'REV', 'WORST', 'F0CLS', 'OVERALL', 'REM',
] as const;

/** Section M columns, in print order (50H2A): results, then classification. */
export const RESULTS_COLUMNS = ['M_PT', 'M_F1', 'M_F2', 'M_F3', 'M_F3R', 'M_K', 'M_REPU'];
export const CLASS_COLUMNS = ['M_PT', 'M_QM', 'M_B', 'M_V', 'M_A', 'M_CLS'];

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

export const USAGE = 'Usage: npm.cmd run create:force-certificate -- --recorder-template "<exact name>" [--apply]';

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

// ─── §3 The recorder template ─────────────────────────────────────────────

type DirectionSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions'>;
type ContentSource = Pick<RecorderTemplate, 'sections' | 'reportBlocks'>;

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

// ─── §4 The template ──────────────────────────────────────────────────────
//
// A4 portrait = 595 x 842 pt. Left/right margin 28 pt (the Excel's 0.39 in);
// the header sits in the top 100 pt (the Excel's 0.98 in top margin plus the
// repeated rows 1-2), the footer in the bottom margin. Body text 9 pt, headings
// 10 pt bold, the title 14 pt bold, header and footer 8 pt (as the Excel).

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
  formNumber: 'LAB-FM-CP-01-002 Rev.02 Eff. 10-03-2026',
  /** D41, with SCS-CP-01 typed in (owner decision 50H2A: Force always uses SCS-CP-01). */
  method:
    'This device was calibrated using reference standards traceable to the SI unit system. ' +
    'The process follows internal procedure SCS-CP-01 and complies with ISO 7500-1:2018 requirements.',
  /** D45. */
  uncertainty:
    `The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ${APPROX} 2, ` +
    'providing a confidence level of approximately 95.45%. Calculations follow EURAMET Calibration Guide No. 4.',
  /** D50. */
  classificationBasis:
    'In accordance with ISO 7500-1:2018 (E), the machine class is assigned based on the maximum permissible limits ' +
    'as shown in the reference table below.',
  /** A104 (the A103 second sentence is removed: FN block only, owner 2026-10-18). */
  forceNote:
    `F${SUB_I} is the force indicated by the testing machine at each calibration point. F (Run 1${EN_DASH}3) are the ` +
    'reference forces measured by the standard load cell for the corresponding measurement series; ' +
    `Run 3${PRIME} ${DOWN_ARROW} is the decreasing-force series, reported where performed.`,
  /** A105. */
  uncertaintyNote:
    'U is the expanded relative uncertainty of the reference force at each calibration point, using the coverage ' +
    'factor k listed for that point (confidence level approx. 95.45%).',
  /** A106. */
  cmcNote:
    "Where the calculated expanded uncertainty was smaller than the laboratory's accredited calibration and " +
    'measurement capability (CMC), the CMC value is reported instead.',
  endOfCertificate: '- End of Certificate -',
} as const;

/** Report D53:O58, the values of RelErr A15:F18. */
const CLASS_TABLE_ROWS: string[][] = [
  ['0.5', `${PLUS_MINUS}0.5`, `${PLUS_MINUS}0.5`, `${PLUS_MINUS}0.75`, `${PLUS_MINUS}0.05`, '0.25'],
  ['1', `${PLUS_MINUS}1`, `${PLUS_MINUS}1`, `${PLUS_MINUS}1.5`, `${PLUS_MINUS}0.1`, '0.50'],
  ['2', `${PLUS_MINUS}2`, `${PLUS_MINUS}2`, `${PLUS_MINUS}3`, `${PLUS_MINUS}0.2`, '1.00'],
  ['3', `${PLUS_MINUS}3`, `${PLUS_MINUS}3`, `${PLUS_MINUS}4.5`, `${PLUS_MINUS}0.3`, '1.50'],
];

const UNIT = '{DIR_UNIT}';

/** Report rows 79-81, minus "% of Fₙ" and "Mean" (50H2A). */
export const RESULTS_HEADER_ROWS: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Machine Indication, Fi' },
      { text: 'Reference Force from Standard, F', colSpan: 4 },
      { text: 'Coverage Factor, k', rowSpan: 2 },
      { text: 'Expanded Uncertainty, U', rowSpan: 2 },
    ],
  },
  { cells: [{ text: `F${SUB_N}` }, { text: 'Run 1' }, { text: 'Run 2' }, { text: 'Run 3' }, { text: 'Run 3\n(Decreasing)' }] },
  { cells: [UNIT, UNIT, UNIT, UNIT, UNIT, 'C.F. 95.45%', '%'].map((text) => ({ text })) },
];

/**
 * Report rows 128-130, minus "% of Fₙ" (50H2A). The Excel's "(%)" after
 * Relative Error / Relative Resolution is left out: the unit row below
 * already prints "%" (owner, 2026-10-19).
 */
export const CLASS_HEADER_ROWS: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Nominal Force' },
      { text: 'Relative Error', colSpan: 3 },
      { text: 'Relative Resolution', rowSpan: 2 },
      { text: 'Class of Machine', rowSpan: 2 },
    ],
  },
  { cells: [{ text: `F${SUB_N}` }, { text: 'q (mean)' }, { text: 'b' }, { text: 'v' }] },
  { cells: [UNIT, '%', '%', '%', '%', '-'].map((text) => ({ text })) },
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
 * factory (createPdfElement) with fixed ids `fc-p<page>-<name>`.
 */
export function buildForceCertificatePdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  const { tension, compression } = tensionAndCompression(recorderTemplate);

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

  /** Logo, address, phone, website and page counter (top), Request/Certificate No., footer — on every page. */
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

  // ── Page 1 (Report rows 4-34) ──
  const p1 = 'fc-p1';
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
    ...labelled(p1, 'id', 300, 'ID:', (x) => value(`${p1}-id`, x, 300, item('assetTag'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'accessories', 315, 'Accessories:', (x) => value(`${p1}-accessories`, x, 315, item('accessories'), { width: VALUE_WIDTH, height: TWO_LINES })),
    ...labelled(p1, 'mode', 341, 'Mode of Calibration:', (x) => sentence(`${p1}-mode`, x, 341, 'MODE', undefined, { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'range', 356, 'Calibration Range:', (x) => sentence(`${p1}-range`, x, 356, 'RANGE', undefined, { width: VALUE_WIDTH, height: TWO_LINES })),
    ...labelled(p1, 'condition', 382, 'Condition of Machine:', (x) => fixed(`${p1}-condition`, x, 382, 'Normal', { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'location', 397, 'Location of Machine:', (x) => value(`${p1}-location`, x, 397, item('machineLocation'), { width: VALUE_WIDTH, height: TWO_LINES })),
    heading(`${p1}-details-heading`, 429, '- Calibration Details -'),
    ...labelled(p1, 'received', 447, 'Received Date:', (x) => value(`${p1}-received`, x, 447, job('receivedDate'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'calibrated', 462, 'Calibration Date:', (x) => value(`${p1}-calibrated`, x, 462, item('calibrationDate'), { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'issued', 477, 'Issued Date:', (x) => value(`${p1}-issued`, x, 477, 'record.approvedAt', { width: VALUE_WIDTH, height: LINE })),
    ...labelled(p1, 'environment', 492, 'Environmental Condition:', (x) => sentence(`${p1}-environment`, x, 492, 'ENV', undefined, { width: VALUE_WIDTH, height: TWO_LINES })),
    ...signature('reviewer', LEFT, 'Reviewed by:'),
    ...signature('approver', 310, 'Approved by:'),
    ...footer(p1),
  ];

  // ── Page 2 (Report rows 38-72) ──
  const p2 = 'fc-p2';
  const paragraph = (id: string, y: number, text: string): PdfElement =>
    fixed(id, 50, y, text, { width: 517, height: 36 });
  // The class table (Report D53:O58): columns Class | q | b | v | f0 | a.
  const colX = [68, 138, 208, 278, 348, 418, 528];
  const top = 312;
  const rowH = 16;
  const cell = (id: string, c0: number, c1: number, y: number, h: number, text: string, bold = false): PdfElement =>
    fixed(id, colX[c0], y, text, { width: colX[c1] - colX[c0], height: h, bold, align: 'center', verticalAlign: 'middle' });
  const classTable: PdfElement[] = [
    cell(`${p2}-class-h-class`, 0, 1, top, rowH * 2, 'Class of range', true),
    cell(`${p2}-class-h-max`, 1, 5, top, rowH, 'Maximum permissible value (%)', true),
    cell(`${p2}-class-h-res`, 5, 6, top, rowH * 2, 'Relative resolution (%)', true),
    ...['q', 'b', 'v', 'f0'].map((text, i) => cell(`${p2}-class-h-${text}`, i + 1, i + 2, top + rowH, rowH, text, true)),
    ...CLASS_TABLE_ROWS.flatMap((row, r) =>
      row.map((text, c) => cell(`${p2}-class-r${r}c${c}`, c, c + 1, top + rowH * (2 + r), rowH, text)),
    ),
    // Horizontal rules: top, under "Maximum permissible value", under the header, under each row.
    line(`${p2}-class-line-top`, colX[0], top, colX[6], top),
    line(`${p2}-class-line-h1`, colX[1], top + rowH, colX[5], top + rowH),
    ...[2, 3, 4, 5, 6].map((r) => line(`${p2}-class-line-r${r}`, colX[0], top + rowH * r, colX[6], top + rowH * r)),
    // Vertical rules: the outer ones and around "a" full height; q|b|v|f0 under the spanning header.
    ...[0, 1, 5, 6].map((c) => line(`${p2}-class-line-c${c}`, colX[c], top, colX[c], top + rowH * 6)),
    ...[2, 3, 4].map((c) => line(`${p2}-class-line-c${c}`, colX[c], top + rowH, colX[c], top + rowH * 6)),
  ];
  const page2: PdfElement[] = [
    ...header(p2),
    heading(`${p2}-heading`, 116, '- Methodology Description -'),
    fixed(`${p2}-method-label`, LEFT, 138, 'Calibration Method:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-method`, 152, STATIC_TEXT.method),
    fixed(`${p2}-uncertainty-label`, LEFT, 196, 'Measurement Uncertainty:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-uncertainty`, 210, STATIC_TEXT.uncertainty),
    fixed(`${p2}-basis-label`, LEFT, 254, 'Machine Classification Basis:', { width: BODY_WIDTH, height: 12, bold: true }),
    paragraph(`${p2}-basis`, 268, STATIC_TEXT.classificationBasis),
    ...classTable,
    // Report A60:M62.
    fixed(`${p2}-where`, LEFT, 420, 'Where ', { width: 40, height: LINE }),
    fixed(`${p2}-where-q`, 70, 420, 'q: Relative indication error', { width: 240, height: LINE }),
    fixed(`${p2}-where-f0`, 320, 420, 'f0: Relative zero error', { width: 247, height: LINE }),
    fixed(`${p2}-where-b`, 70, 434, 'b: Relative repeatability error', { width: 240, height: LINE }),
    fixed(`${p2}-where-a`, 320, 434, 'a: Relative resolution', { width: 247, height: LINE }),
    fixed(`${p2}-where-v`, 70, 448, 'v: Relative reversibility error', { width: 240, height: LINE }),
    fixed(`${p2}-standards-label`, LEFT, 474, 'Reference Standards:', { width: BODY_WIDTH, height: 12, bold: true }),
    createPdfElement('standards-table', LEFT, 490, { id: `${p2}-standards`, width: BODY_WIDTH, height: 126, fontSize: 9, font: FONT }),
    ...footer(p2),
  ];

  // ── Pages 3-6: one results page and one classification page per direction ──
  const recordTable = (id: string, y: number, height: number, directionId: string, columns: string[], headerRows: RecordTableHeaderRow[]): PdfElement =>
    createPdfElement('record-table', LEFT, y, {
      id,
      width: BODY_WIDTH,
      height,
      recorderTemplateId: recorderTemplate.id,
      directionId,
      sections: ['M'],
      columns,
      headerRows,
      fontSize: 9,
      headerFontSize: 9,
      sectionHeaderFontSize: 9,
      headerStyle: { bold: true, backgroundColor: '#f3f4f6', font: FONT },
      sectionHeaderStyle: { bold: true, backgroundColor: '#e5e7eb', font: FONT },
      cellStyle: { font: FONT },
    });

  /** Report rows 74-106 (Tension) / 162-195 (Compression). */
  const resultsPage = (p: string, directionId: string, label: 'Tension' | 'Compression'): PdfElement[] => [
    ...header(p),
    heading(`${p}-heading`, 116, '- Measurement Results -'),
    sentence(`${p}-res`, LEFT, 138, 'RES', directionId, { width: 280, height: LINE }),
    fixed(`${p}-mode`, 310, 138, `Mode of Calibration:   ${label}`, { width: 257, height: LINE }),
    sentence(`${p}-llv`, LEFT, 153, 'LLV', directionId, { width: BODY_WIDTH, height: LINE }),
    // Room for 20 calibration points (the Excel's rows 82-101): the 3-row header
    // measures 68 pt and each row 19 pt, so 448 pt; the test prints 20 points.
    recordTable(`${p}-results`, 172, 462, directionId, RESULTS_COLUMNS, RESULTS_HEADER_ROWS),
    sentence(`${p}-fn`, LEFT, 640, 'FN', directionId, { width: BODY_WIDTH, height: LINE }),
    fixed(`${p}-force-note`, LEFT, 656, STATIC_TEXT.forceNote, { width: BODY_WIDTH, height: 40 }),
    fixed(`${p}-uncertainty-note`, LEFT, 700, STATIC_TEXT.uncertaintyNote, { width: BODY_WIDTH, height: 28 }),
    fixed(`${p}-cmc-note`, LEFT, 732, STATIC_TEXT.cmcNote, { width: BODY_WIDTH, height: 28 }),
    ...footer(p),
  ];

  /** Report rows 127-159 / 216-248 (the Calibration Curve, rows 108-125, is not printed). */
  const classificationPage = (p: string, directionId: string, endRule: PdfDirectionRule | undefined): PdfElement[] => [
    ...header(p),
    heading(`${p}-heading`, 116, '- Machine Classification -'),
    // Room for 20 calibration points: header 57 pt + 20 rows of 19 pt = 437 pt.
    recordTable(`${p}-classification`, 136, 450, directionId, CLASS_COLUMNS, CLASS_HEADER_ROWS),
    sentence(`${p}-resid`, LEFT, 592, 'RESID', directionId, { width: BODY_WIDTH, height: LINE }),
    sentence(`${p}-f0`, LEFT, 606, 'F0', directionId, { width: BODY_WIDTH, height: TWO_LINES }),
    sentence(`${p}-rev`, LEFT, 632, 'REV', directionId, { width: BODY_WIDTH, height: TWO_LINES }),
    sentence(`${p}-worst`, LEFT, 658, 'WORST', directionId, { width: BODY_WIDTH, height: LINE }),
    sentence(`${p}-f0cls`, LEFT, 672, 'F0CLS', directionId, { width: BODY_WIDTH, height: LINE }),
    sentence(`${p}-overall`, LEFT, 686, 'OVERALL', directionId, { width: BODY_WIDTH, height: LINE }),
    // Six lines: room for all three automatic remarks and a free remark (the test measures it).
    sentence(`${p}-rem`, LEFT, 702, 'REM', directionId, { width: BODY_WIDTH, height: 66 }),
    heading(`${p}-end`, 776, STATIC_TEXT.endOfCertificate, endRule ? { directionRule: endRule } : {}),
    ...footer(p),
  ];

  const page = (pageNumber: number, elements: PdfElement[], directionRule?: PdfDirectionRule): PdfPage => ({
    id: `fc-page-${pageNumber}`,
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
    page(3, resultsPage('fc-p3', tension, 'Tension'), performed(tension)),
    page(4, classificationPage('fc-p4', tension, { directionId: compression, when: 'notPerformed' }), performed(tension)),
    page(5, resultsPage('fc-p5', compression, 'Compression'), performed(compression)),
    page(6, classificationPage('fc-p6', compression, undefined), performed(compression)),
  ];

  return {
    name: FORCE_CERTIFICATE_TEMPLATE_NAME,
    description: `Force calibration certificate (ISO 7500-1), laid out as the Excel Report sheet, for '${recorderTemplate.name}'. Created by script (Phase 50H2).`,
    scope: 'calibrationRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// ─── §5 The document — what pdfTemplateService.createTemplate writes ──────
//
// `templateToDocument` and `removeUndefined` (pdfTemplateService.ts) are not
// exported, so their rules are restated here for the call createTemplate makes
// (metadata = { createdAt, updatedAt } of now, no author), as in the 50D1A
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

// ─── §6 The checks and the run ────────────────────────────────────────────

export type ScriptOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; document: Record<string, any> }
  | { kind: 'written'; lines: string[]; document: Record<string, any>; id: string };

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

const PAGE_DESCRIPTIONS = (tension: string, compression: string): string[] => [
  'always - customer, equipment and calibration details, Reviewed by / Approved by',
  'always - methodology, class table, reference standards',
  `only when Tension (${tension}) was performed - measurement results (Tension)`,
  `only when Tension (${tension}) was performed - machine classification (Tension), End of Certificate only when Compression (${compression}) was NOT performed`,
  `only when Compression (${compression}) was performed - measurement results (Compression)`,
  `only when Compression (${compression}) was performed - machine classification (Compression), End of Certificate`,
];

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createForceCertificatePdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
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
    template = buildForceCertificatePdfTemplate(recorderTemplate);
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
      'Use the recorder template "Force ISO 7500-1 Rev.2" (Phase 50H1).',
    );
  }

  // 4. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', FORCE_CERTIFICATE_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${FORCE_CERTIFICATE_TEMPLATE_NAME}' already exists, so nothing is created:`,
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
    `PDF template:      ${FORCE_CERTIFICATE_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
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
    ? `APPLY mode - one new PDF template '${FORCE_CERTIFICATE_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createForceCertificatePdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createForceCertificatePdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
