/**
 * Phase 99C - writes THREE PDF templates that look like today's hand-drawn
 * Equipment PDFs (src/services/equipmentExportService.ts), for the owner to
 * check and adjust in the Builder:
 *
 *   "Equipment Register"        scope equipmentRegister       A4 landscape  LAB-FM-QP-05-003
 *   "Equipment Control Record"  scope equipmentControlRecord  A4 portrait   LAB-FM-QP-05-005
 *   "Equipment Usage Log"       scope equipmentUsageLog       A4 landscape  LAB-FM-QP-05-006
 *
 * Positions are today's, in mm (docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md
 * Task 2, as corrected), converted to pt (mm x 72 / 25.4). A text box's y is
 * its first baseline minus its font size (the renderer draws a 'top' box's
 * first baseline at y + fontSize). Every text and table prints in Sarabun.
 *
 * Form name, form no., revision and effective date are typed into each
 * template as fixed text (rulings R2, C3): the run reads their CURRENT values
 * from the Document index (document_index) once, here, and never again.
 *
 * Rulings used: R3/B2 dates DD/MM/YYYY, the footer prints the date only; B1
 * Usage Log heads centred; C1 Pass green, Fail red, the other statistics
 * black; C2 every part that fits on one page prints on every page (the
 * renderer's default for static elements), only the notes run on instead;
 * C5 (Correction 2) a field value longer than its box is not cut: the rest
 * prints in the same box on the next page (paginationMode 'dynamic').
 *
 * -- WHAT IT NEVER DOES ------------------------------------------------------
 *
 *   - It never updates or deletes. If a PDF template with ANY of the three
 *     names exists, it stops and writes nothing.
 *   - It writes to `pdf_templates` only, three new documents in ONE batch (all
 *     or none), and only with --apply. It only reads `document_index`.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage (Windows PowerShell - `npm.cmd`, not `npm`: PowerShell runs `npm` as
 * npm.ps1, which drops the `--`, so npm would keep every --option for itself):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run create:equipment-templates
 *   npm.cmd run create:equipment-templates -- --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createPdfElement } from '../src/modules/pdf-template-builder/models/PdfElement';
import type {
  LabEquipmentTableSource,
  PdfElement,
  PdfTemplate,
  PdfTemplateScope,
} from '../src/modules/pdf-template-builder/types';
import { buildPdfTemplateDocument, type ScriptDocSnapshot } from './createCrossheadCertificatePdfTemplate';

const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const DOCUMENT_INDEX_COLLECTION = 'document_index';

// Every character outside ASCII is written with String.fromCharCode, so no
// editor or tool can change it silently.
const ch = (code: number) => String.fromCharCode(code);
/** Em dash: what today's forms print for a blank value. */
export const DASH = ch(0x2014);
const MIDDLE_DOT = ch(0x00b7);

/** Every text and table prints in Sarabun. */
const FONT = 'Sarabun';
const BLACK = '#000000';
const GREY = '#9ca3af';
const DARK_GREY = '#4b5563';
const ROW_LINE_GREY = '#dcdcdc';
const PASS_GREEN = '#16a34a';
const FAIL_RED = '#dc2626';
/** 0.3 mm and 0.2 mm, as drawn today. */
const LINE_03 = 0.85;
const LINE_02 = 0.57;
const DATE_FORMAT = 'DD/MM/YYYY';

/** mm -> pt, rounded to 0.01 pt. */
export const pt = (mm: number): number => Math.round((mm * 72 / 25.4) * 100) / 100;
const round2 = (n: number) => Math.round(n * 100) / 100;

export interface EquipmentFormDefinition {
  name: string;
  scope: PdfTemplateScope;
  orientation: 'portrait' | 'landscape';
  code: string;
  prefix: 'er' | 'ecr' | 'eul';
}

/** The three templates, in the order they are reported and written. */
export const EQUIPMENT_FORMS: readonly EquipmentFormDefinition[] = [
  { name: 'Equipment Register', scope: 'equipmentRegister', orientation: 'landscape', code: 'LAB-FM-QP-05-003', prefix: 'er' },
  { name: 'Equipment Control Record', scope: 'equipmentControlRecord', orientation: 'portrait', code: 'LAB-FM-QP-05-005', prefix: 'ecr' },
  { name: 'Equipment Usage Log', scope: 'equipmentUsageLog', orientation: 'landscape', code: 'LAB-FM-QP-05-006', prefix: 'eul' },
];

/** The four form values typed into a template; "—" when the Document index has nothing. */
export interface FormInfo {
  formName: string;
  /** "Rev. <revisionNumber>", or "—". */
  revision: string;
  /** DD/MM/YYYY, or "—". */
  effectiveDate: string;
}

export type FormInfoByCode = Record<string, FormInfo>;

const BLANK_FORM_INFO: FormInfo = { formName: DASH, revision: DASH, effectiveDate: DASH };

// --- section 1 The elements ------------------------------------------------

interface TextOptions {
  size: number;
  bold?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Box height in pt. Absent = one line. */
  height?: number;
  lineHeight?: number;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  /** Box y in pt. Absent = baseline - font size (a 'top' box). */
  y?: number;
  dateFormat?: string;
  /**
   * paginationMode 'dynamic' (ruling C5): a value longer than its box is not
   * cut; the rest prints in the same box on the next page. A value that fits
   * still prints on every page. repeatOnOverflowPages stays at its default.
   */
  runOn?: boolean;
}

const textBase = (id: string, xMm: number, bMm: number, wMm: number, o: TextOptions): Partial<PdfElement> => ({
  id,
  width: pt(wMm),
  // One line of the font size (Thai line height 1.45): the renderer prints one line at least.
  height: o.height ?? round2(o.size * 1.45),
  font: FONT,
  fontSize: o.size,
  bold: o.bold ?? false,
  color: o.color ?? BLACK,
  align: o.align ?? 'left',
  ...(o.lineHeight ? { lineHeight: o.lineHeight } : {}),
  ...(o.verticalAlign ? { verticalAlign: o.verticalAlign } : {}),
});
const boxY = (bMm: number, o: TextOptions) => o.y ?? round2(pt(bMm) - o.size);

/** Fixed text typed into the template. x, baseline and width in mm. */
const fixed = (id: string, xMm: number, bMm: number, wMm: number, staticText: string, o: TextOptions): PdfElement =>
  createPdfElement('text', pt(xMm), boxY(bMm, o), { ...textBase(id, xMm, bMm, wMm, o), staticText });
/** One value from the print context (equipmentTemplatePrintService.buildContext). */
const value = (id: string, xMm: number, bMm: number, wMm: number, key: string, o: TextOptions): PdfElement =>
  createPdfElement('text', pt(xMm), boxY(bMm, o), {
    ...textBase(id, xMm, bMm, wMm, o),
    dataSource: { type: 'text', key },
    ...(o.dateFormat ? { dateFormat: o.dateFormat } : {}),
    ...(o.runOn ? { paginationMode: 'dynamic' as const } : {}),
  });
const line = (id: string, x1: number, y1: number, x2: number, y2: number, color: string, width: number): PdfElement =>
  createPdfElement('line', pt(x1), pt(y1), { id, x1: pt(x1), y1: pt(y1), x2: pt(x2), y2: pt(y2), color, width });
const box = (id: string, xMm: number, yMm: number, wMm: number, hMm: number): PdfElement =>
  createPdfElement('rectangle', pt(xMm), pt(yMm), { id, width: pt(wMm), height: pt(hMm), strokeColor: BLACK, strokeWidth: LINE_03 });
const image = (id: string, xMm: number, yMm: number, wMm: number, hMm: number, key: string): PdfElement =>
  createPdfElement('image', pt(xMm), pt(yMm), {
    id, width: pt(wMm), height: pt(hMm), dataSource: { type: 'image', key }, maintainAspect: true, fitMode: 'contain',
  });

interface TableOptions {
  fontSize: number;
  headerFontSize: number;
  headerFill: string;
  borderColor: string;
  headerAlign?: 'center';
}
/** A lab-equipment-table with its source's default columns; every style is set (the factory's are not today's look). */
const table = (id: string, source: LabEquipmentTableSource, xMm: number, yMm: number, wMm: number, bottomMm: number, o: TableOptions): PdfElement =>
  createPdfElement('lab-equipment-table', pt(xMm), pt(yMm), {
    id,
    source,
    width: pt(wMm),
    height: pt(bottomMm - yMm),
    fontSize: o.fontSize,
    headerFontSize: o.headerFontSize,
    borderColor: o.borderColor,
    borderWidth: 0.5,
    dateFormat: DATE_FORMAT,
    headerStyle: {
      font: FONT, fontSize: o.headerFontSize, bold: true, color: BLACK, backgroundColor: o.headerFill,
      ...(o.headerAlign ? { align: o.headerAlign } : {}),
    },
    cellStyle: { font: FONT, fontSize: o.fontSize, bold: false, color: BLACK, backgroundColor: '#ffffff' },
  } as Partial<PdfElement>);

/** Label widths measured with the real Sarabun (pt -> mm), the gap of one space included. */
const TEL_LABEL_MM = 4.6;
const EMAIL_LABEL_MM = 7.25;
const GENERATED_LABEL_MM = 11.5;

/**
 * Task 2 a): the frame of every form - header box, divider, logo, company
 * column, form column, footer. W x H in mm.
 */
function frame(p: string, W: number, H: number, code: string, info: FormInfo): PdfElement[] {
  const divX = W * 0.55;
  const rx = divX + 4;
  const vx = rx + 24;
  const leftX = 40;
  const leftW = divX - 2 - leftX;
  const valueW = W - 14 - 1 - vx;
  const small = { size: 7, color: DARK_GREY };
  const label = { size: 7, bold: true, color: GREY };
  const formValue = { size: 7 };
  const footer = { size: 6.5, color: GREY };
  return [
    box(`${p}-header-box`, 14, 14, W - 28, 26),
    line(`${p}-header-divider`, divX, 14, divX, 40, BLACK, LINE_03),
    image(`${p}-logo`, 17, 22, 20, 10, 'company.logo'),
    value(`${p}-company-name`, leftX, 19, leftW, 'company.name', { size: 9, bold: true }),
    // Three lines, 3.2 mm apart, as today.
    value(`${p}-company-address`, leftX, 23.5, leftW, 'company.address', { ...small, lineHeight: pt(3.2), height: round2(pt(3.2) * 3 + 1) }),
    fixed(`${p}-tel-label`, leftX, 33.3, TEL_LABEL_MM, 'Tel:', small),
    value(`${p}-tel`, leftX + TEL_LABEL_MM, 33.3, leftW - TEL_LABEL_MM, 'company.phone', small),
    fixed(`${p}-email-label`, leftX, 36.7, EMAIL_LABEL_MM, 'Email:', small),
    value(`${p}-email`, leftX + EMAIL_LABEL_MM, 36.7, leftW - EMAIL_LABEL_MM, 'company.email', small),
    fixed(`${p}-form-name-label`, rx, 19, 23, 'Form Name:', label),
    fixed(`${p}-form-name`, vx, 19, valueW, info.formName, formValue),
    fixed(`${p}-form-no-label`, rx, 23.5, 23, 'Form No:', label),
    fixed(`${p}-form-no`, vx, 23.5, valueW, code, formValue),
    fixed(`${p}-revision-label`, rx, 28, 23, 'Revision:', label),
    fixed(`${p}-revision`, vx, 28, valueW, info.revision, formValue),
    fixed(`${p}-eff-date-label`, rx, 32.5, 23, 'Eff. Date:', label),
    fixed(`${p}-eff-date`, vx, 32.5, valueW, info.effectiveDate, formValue),
    value(`${p}-page-counter`, vx, 37, valueW, 'page.counter', formValue),
    line(`${p}-footer-line`, 14, H - 9, W - 14, H - 9, GREY, LINE_02),
    fixed(`${p}-generated-label`, 14, H - 5, GENERATED_LABEL_MM, 'Generated:', footer),
    value(`${p}-generated`, 14 + GENERATED_LABEL_MM, H - 5, 40, 'equipmentForm.printDate', { ...footer, dateFormat: DATE_FORMAT }),
    value(`${p}-footer-counter`, W - 14 - 40, H - 5, 40, 'page.counter', { ...footer, align: 'right' }),
  ];
}

/** Task 2 b): Equipment Register, A4 landscape. */
function registerElements(info: FormInfo): PdfElement[] {
  return [
    ...frame('er', 297, 210, 'LAB-FM-QP-05-003', info),
    table('er-table', 'register', 14, 54, 254, 198, { fontSize: 7.5, headerFontSize: 7, headerFill: '#f0f0f0', borderColor: '#c8c8c8' }),
  ];
}

/** One field of the Control Record: [id, label, labEquipment key, is a date]. */
type Field = [string, string, string, boolean?];

/** Task 2 c): the sections of the Control Record, labels, order and fields exactly as today. */
export const CONTROL_RECORD_SECTIONS: Array<{ id: string; heading: string; b: number; rows: Array<{ top: number; left: Field; right?: Field }> }> = [
  {
    id: 's1', heading: '1. IDENTITY & CLASSIFICATION', b: 61,
    rows: [
      { top: 66, left: ['name', 'Equipment Name', 'name'], right: ['category', 'Category', 'category'] },
      { top: 73, left: ['manufacturer', 'Manufacturer', 'manufacturer'], right: ['model', 'Model', 'model'] },
      { top: 80, left: ['serial-number', 'Serial Number', 'serialNumber'], right: ['status', 'Status', 'status'] },
      { top: 87, left: ['capacity', 'Capacity', 'capacity'], right: ['usage-range', 'Usage Range', 'usageRange'] },
      { top: 94, left: ['usage-criteria', 'Usage Criteria', 'usageCriteria'] },
    ],
  },
  {
    id: 's2', heading: '2. LOCATION & CUSTODIANSHIP', b: 108,
    rows: [
      { top: 113, left: ['location', 'Location', 'location'], right: ['registration-date', 'Registration Date', 'registrationDate', true] },
      { top: 120, left: ['custodian', 'Custodian', 'custodian'], right: ['external-provider', 'External Provider', 'externalProvider'] },
      { top: 127, left: ['authorized-users', 'Authorized Users', 'authorizedUsers'] },
    ],
  },
  {
    id: 's3', heading: '3. CALIBRATION INFORMATION', b: 141,
    rows: [
      { top: 146, left: ['requires-calibration', 'Requires Cal.', 'requiresCalibration'], right: ['interval', 'Interval', 'calibrationInterval'] },
      { top: 153, left: ['procedure', 'Procedure', 'calibrationProcedure'], right: ['ext-provider', 'Ext. Provider', 'externalProvider'] },
      { top: 160, left: ['last-calibrated', 'Last Calibrated', 'lastCalibrationDate', true], right: ['next-due', 'Next Due', 'nextCalibrationDate', true] },
    ],
  },
];

/**
 * A field value box: two wrapped lines above its row line, one line on today's
 * baseline (top + 4.5 mm): verticalAlign 'middle', height 19.84 pt, y = row
 * top - 1.16 pt, line height 9.5 (prompt Task 2 c).
 *
 * Correction 2 rulings: the box stays as it is (choice A): a two-line Thai
 * value may touch the grey #dcdcdc row line over or under it, by 0.8 pt at
 * most. A value of three lines or more is not cut (C5): the value is
 * paginationMode 'dynamic', so the renderer prints floor(19.84 / 9.5) = 2
 * lines a page and the rest in the same box on the next page.
 */
export const FIELD_VALUE_BOX = { height: 19.84, offset: -1.16, lineHeight: 9.5 } as const;

/** Task 2 c): Equipment Control Record, A4 portrait. */
function controlRecordElements(info: FormInfo): PdfElement[] {
  const p = 'ecr';
  const W = 210;
  const centre = W / 2;
  const els: PdfElement[] = [
    ...frame(p, W, 297, 'LAB-FM-QP-05-005', info),
    fixed(`${p}-title`, 14, 44, 182, 'EQUIPMENT CONTROL RECORD', { size: 12, bold: true, align: 'center' }),
    fixed(`${p}-id-label`, 14, 49, centre - 1 - 14, 'Equipment ID:', { size: 8, color: DARK_GREY, align: 'right' }),
    value(`${p}-id`, centre + 1, 49, 196 - (centre + 1), 'labEquipment.id', { size: 8, color: DARK_GREY, runOn: true }),
    line(`${p}-title-line`, 14, 51, 196, 51, GREY, LINE_03),
  ];
  const heading = (id: string, b: number, text: string): PdfElement[] => [
    fixed(`${p}-${id}-heading`, 14, b, 182, text, { size: 8, bold: true }),
    line(`${p}-${id}-heading-line`, 14, b + 2, 196, b + 2, BLACK, LINE_03),
  ];
  const fieldLabel = (f: Field, xMm: number, top: number) =>
    fixed(`${p}-${f[0]}-label`, xMm, top + 4.5, 36, f[1], { size: 7, bold: true, color: GREY });
  const fieldValue = (f: Field, xMm: number, wMm: number, top: number) =>
    value(`${p}-${f[0]}`, xMm, top + 4.5, wMm, `labEquipment.${f[2]}`, {
      size: 8,
      y: round2(pt(top) + FIELD_VALUE_BOX.offset),
      height: FIELD_VALUE_BOX.height,
      lineHeight: FIELD_VALUE_BOX.lineHeight,
      verticalAlign: 'middle',
      runOn: true,
      ...(f[3] ? { dateFormat: DATE_FORMAT } : {}),
    });
  for (const section of CONTROL_RECORD_SECTIONS) {
    els.push(...heading(section.id, section.b, section.heading));
    section.rows.forEach((row, i) => {
      els.push(fieldLabel(row.left, 14, row.top));
      if (row.right) {
        els.push(fieldValue(row.left, 52, 51, row.top), fieldLabel(row.right, 105, row.top), fieldValue(row.right, 143, 53, row.top));
      } else {
        // No right-hand field: the value runs to x196.
        els.push(fieldValue(row.left, 52, 196 - 52, row.top));
      }
      els.push(line(`${p}-${section.id}-row${i + 1}-line`, 14, row.top + 7, 196, row.top + 7, ROW_LINE_GREY, LINE_02));
    });
  }
  els.push(
    ...heading('s4', 174, '4. CALIBRATION HISTORY'),
    table(`${p}-history`, 'calibrationHistory', 14, 179, 182, 233, { fontSize: 7.5, headerFontSize: 7.5, headerFill: '#ffffff', borderColor: GREY }),
    ...heading('s5', 240, '5. NOTES'),
    {
      // Three lines here; a longer note goes on to the next page (dynamic) and is not repeated (C2).
      ...value(`${p}-notes`, 14, 249, 178, 'labEquipment.notes', { size: 8, lineHeight: pt(5), height: round2(pt(5) * 3 + 1) }),
      paginationMode: 'dynamic',
      repeatOnOverflowPages: false,
    },
  );
  const sigW = (182 - 10) / 3;
  (['prepared', 'reviewed', 'approved'] as const).forEach((role, i) => {
    const sx = 14 + i * (sigW + 5);
    const text = { size: 7, color: GREY };
    els.push(
      fixed(`${p}-${role}-label`, sx, 268, sigW, `${role[0].toUpperCase()}${role.slice(1)} by`, text),
      line(`${p}-${role}-line`, sx, 276, sx + sigW, 276, BLACK, LINE_03),
      fixed(`${p}-${role}-name-date`, sx, 280, sigW, 'Name / Date', text),
    );
  });
  return els;
}

/** Task 2 d): Equipment Usage Log, A4 landscape. */
function usageLogElements(info: FormInfo): PdfElement[] {
  const p = 'eul';
  const W = 297;
  const centre = W / 2;
  const sub = { size: 8, color: DARK_GREY };
  const els: PdfElement[] = [
    ...frame(p, W, 210, 'LAB-FM-QP-05-006', info),
    fixed(`${p}-title`, 14, 44, 269, 'EQUIPMENT USAGE LOG', { size: 12, bold: true, align: 'center' }),
    value(`${p}-id`, 14, 49, centre - 2 - 14, 'labEquipment.id', { ...sub, align: 'right', runOn: true }),
    fixed(`${p}-dot`, centre - 5, 49, 10, MIDDLE_DOT, { ...sub, align: 'center' }),
    value(`${p}-name`, centre + 2, 49, 283 - (centre + 2), 'labEquipment.name', { ...sub, runOn: true }),
    line(`${p}-title-line`, 14, 51, 283, 51, GREY, LINE_03),
  ];
  const summary: Array<[string, string, string]> = [
    ['serial-number', 'Serial No.', 'serialNumber'],
    ['category', 'Category', 'category'],
    ['location', 'Location', 'location'],
    ['custodian', 'Custodian', 'custodian'],
  ];
  summary.forEach(([id, label, key], i) => {
    const x = 14 + i * 67.25;
    els.push(
      fixed(`${p}-${id}-label`, x, 59, 65.25, label, { size: 7, bold: true, color: GREY }),
      value(`${p}-${id}`, x, 64, 65.25, `labEquipment.${key}`, { size: 8, runOn: true }),
    );
  });
  els.push(line(`${p}-summary-line`, 14, 67, 283, 67, GREY, LINE_02));
  // C1: Pass always green, Fail always red, the others black.
  const stats: Array<[string, string, string, string]> = [
    ['total', 'Total Sessions', 'usageLogs.total', BLACK],
    ['pass', 'Pass', 'usageLogs.pass', PASS_GREEN],
    ['fail', 'Fail', 'usageLogs.fail', FAIL_RED],
    ['pass-rate', 'Pass Rate', 'usageLogs.passRate', BLACK],
    ['period', 'Period', 'usageLogs.period', BLACK],
  ];
  stats.forEach(([id, label, key, color], i) => {
    const x = 14 + i * 53.8;
    els.push(
      value(`${p}-${id}`, x, 77, 53.8, key, { size: 11, bold: true, color, align: 'center' }),
      fixed(`${p}-${id}-label`, x, 82, 53.8, label, { size: 7, color: GREY, align: 'center' }),
    );
  });
  els.push(table(`${p}-table`, 'usageLogs', 14, 86, 269, 198, {
    fontSize: 7, headerFontSize: 7, headerFill: '#ffffff', borderColor: GREY, headerAlign: 'center',
  }));
  return els;
}

/** The three templates, one page each, with the four form values typed in. A code missing from `formInfo` prints "—". */
export function buildEquipmentPdfTemplates(formInfo: FormInfoByCode): Array<Omit<PdfTemplate, 'id'>> {
  const builders: Record<EquipmentFormDefinition['prefix'], (info: FormInfo) => PdfElement[]> = {
    er: registerElements,
    ecr: controlRecordElements,
    eul: usageLogElements,
  };
  return EQUIPMENT_FORMS.map((form) => {
    const elements = builders[form.prefix](formInfo[form.code] ?? BLANK_FORM_INFO);
    return {
      name: form.name,
      description: `${form.name} (${form.code}), laid out as the old ${form.name} PDF. Created by script (Phase 99C).`,
      scope: form.scope,
      pageSize: 'A4',
      orientation: form.orientation,
      // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
      elements,
      pages: [{ id: `${form.prefix}-page-1`, pageNumber: 1, pageSize: 'A4', orientation: form.orientation, elements }],
    };
  });
}

// --- section 2 The Document index --------------------------------------------

/** A date as DD/MM/YYYY in local time: a Firestore Timestamp, a Date or a string; blank or unreadable -> null. */
export function formatEffectiveDate(value: unknown): string | null {
  let date: Date | null = null;
  if (value instanceof Date) date = value;
  else if (value && typeof (value as { toDate?: unknown }).toDate === 'function') date = (value as { toDate(): Date }).toDate();
  else if (typeof value === 'string' && value.trim() !== '') {
    const day = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value);
  }
  if (!date || isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

const nonBlank = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

/**
 * The form values of one code: the entry with the highest revisionNumber
 * (string, descending - the Document index's own order), Recycle Bin entries
 * left out. `notes` says what was not found or blank.
 */
export function pickFormInfo(code: string, docs: ScriptDocSnapshot[]): { info: FormInfo; notes: string[] } {
  const entries = docs.map((d) => d.data()).filter((d) => d.isDeleted !== true);
  if (entries.length === 0) {
    return { info: { ...BLANK_FORM_INFO }, notes: [`${code}: not found in ${DOCUMENT_INDEX_COLLECTION} - form name, revision and effective date print "${DASH}"`] };
  }
  const rev = (d: Record<string, any>) => (typeof d.revisionNumber === 'string' ? d.revisionNumber : String(d.revisionNumber ?? ''));
  const entry = [...entries].sort((a, b) => (rev(a) < rev(b) ? 1 : rev(a) > rev(b) ? -1 : 0))[0];
  const notes: string[] = [];
  const formName = nonBlank(entry.documentName);
  const revision = nonBlank(rev(entry));
  const effectiveDate = formatEffectiveDate(entry.effectiveDate);
  if (!formName) notes.push(`${code}: documentName is blank - "${DASH}"`);
  if (!revision) notes.push(`${code}: revisionNumber is blank - "${DASH}"`);
  if (!effectiveDate) notes.push(`${code}: effectiveDate is blank or unreadable - "${DASH}"`);
  return {
    info: {
      formName: formName ?? DASH,
      revision: revision ? `Rev. ${revision}` : DASH,
      effectiveDate: effectiveDate ?? DASH,
    },
    notes,
  };
}

// --- section 3 Arguments, the db and the run -----------------------------------

export const USAGE = 'Usage: npm.cmd run create:equipment-templates [-- --apply]';

export interface EquipmentScriptOptions {
  apply: boolean;
}

/** The options, or the reason they are not usable. Only --apply is known. */
export function parseArgs(argv: string[]): EquipmentScriptOptions | { error: string } {
  const unknown = argv.filter((arg) => arg !== '--apply');
  if (unknown.length > 0) {
    return { error: `Unknown argument(s): ${unknown.map((a) => `'${a}'`).join(', ')}.\n${USAGE}` };
  }
  return { apply: argv.includes('--apply') };
}

/**
 * The subset of the firebase-admin Firestore API this script uses, so the test
 * can pass a fake. Unlike the imported ScriptDb it has batch(): the three
 * documents are written all or none. `getFirestore()` satisfies it as it is.
 */
export interface EquipmentScriptDb {
  collection(name: string): {
    where(field: string, op: '==', value: unknown): { get(): Promise<{ docs: ScriptDocSnapshot[] }> };
    doc(): { id: string };
  };
  batch(): {
    set(ref: { id: string }, data: Record<string, any>): unknown;
    commit(): Promise<unknown>;
  };
}

export type EquipmentScriptOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; documents: Array<Record<string, any>> }
  | { kind: 'written'; lines: string[]; documents: Array<Record<string, any>>; ids: string[] };

const elementCount = (t: Omit<PdfTemplate, 'id'>) => (t.pages ?? []).reduce((sum, page) => sum + page.elements.length, 0);

/** Stops at the first failed check and writes nothing. With `apply`, writes the three documents in ONE batch. */
export async function createEquipmentPdfTemplates(db: EquipmentScriptDb, options: EquipmentScriptOptions): Promise<EquipmentScriptOutcome> {
  // 1. Never update or overwrite: no template may already have one of the three names.
  const existing: string[] = [];
  for (const form of EQUIPMENT_FORMS) {
    const docs = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', form.name).get()).docs;
    for (const doc of docs) existing.push(`  - '${form.name}': ${doc.id} (scope ${JSON.stringify(doc.data().scope ?? null)})`);
  }
  if (existing.length > 0) {
    return {
      kind: 'stopped',
      lines: [
        'A PDF template with one of the three names already exists, so none of the three is created:',
        ...existing,
        'Archive or rename it in PDF Templates first.',
        'STOPPED - nothing written.',
      ],
    };
  }

  // 2. The four form values of each code, from the Document index (C3: once, now).
  const formInfo: FormInfoByCode = {};
  const notes: string[] = [];
  for (const form of EQUIPMENT_FORMS) {
    const docs = (await db.collection(DOCUMENT_INDEX_COLLECTION).where('documentCode', '==', form.code).get()).docs;
    const picked = pickFormInfo(form.code, docs);
    formInfo[form.code] = picked.info;
    notes.push(...picked.notes);
  }

  // 3. Report, then write only with --apply.
  const templates = buildEquipmentPdfTemplates(formInfo);
  const documents = templates.map((t) => buildPdfTemplateDocument(t));
  const lines: string[] = [];
  templates.forEach((t, i) => {
    const form = EQUIPMENT_FORMS[i];
    const info = formInfo[form.code];
    lines.push(
      `PDF template:  ${t.name}`,
      `  scope:       ${t.scope}`,
      `  page:        1 page, A4 ${t.orientation}`,
      `  elements:    ${elementCount(t)}`,
      `  Form Name:   ${info.formName}`,
      `  Form No:     ${form.code}`,
      `  Revision:    ${info.revision}`,
      `  Eff. Date:   ${info.effectiveDate}`,
    );
  });
  lines.push(...(notes.length > 0 ? ['Document index:', ...notes.map((n) => `  - ${n}`)] : ['Document index: all three codes found.']));
  if (!options.apply) {
    return { kind: 'report', documents, lines: [...lines, 'Report only - nothing written. Add --apply to write.'] };
  }
  const batch = db.batch();
  const refs = documents.map((document) => {
    const ref = db.collection(PDF_TEMPLATES_COLLECTION).doc();
    batch.set(ref, document);
    return ref;
  });
  await batch.commit();
  return {
    kind: 'written',
    documents,
    ids: refs.map((r) => r.id),
    lines: [...lines, ...refs.map((r) => `Written: ${PDF_TEMPLATES_COLLECTION}/${r.id}`)],
  };
}

async function main(): Promise<number> {
  const options = parseArgs(process.argv.slice(2));
  if ('error' in options) {
    console.error(options.error);
    console.error('STOPPED - nothing written.');
    return 1;
  }
  console.log(`--apply  ${options.apply ? 'yes' : 'no'}`);
  console.log('');

  // Checked before connecting, so a missing key never falls back to some other
  // credential on this computer.
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('GOOGLE_APPLICATION_CREDENTIALS is not set. Point it at the service-account key file first.');
    console.error('STOPPED - nothing written.');
    return 1;
  }

  console.log(options.apply
    ? 'APPLY mode - three new PDF templates WILL be written (one batch) if every check passes.'
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createEquipmentPdfTemplates(getFirestore(), options);
  for (const l of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(l);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createEquipmentPdfTemplates.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
