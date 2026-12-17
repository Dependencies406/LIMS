/**
 * excelRecorderWorkbook.ts
 *
 * Phase 95B: the Excel Recorder file — a protected .xlsx built from a SAVED
 * Draft, for recording on site when LIMS cannot be reached. 95C reads it back
 * and checks it, 95D imports it.
 *
 * Pure: no Firestore reads or writes, no DOM. The caller (the record page)
 * loads everything first and passes it in.
 *
 * Sheets, in order:
 *   1. "Record" — header, Job, Item, operator, calibration date, UUC, record
 *      inputs, environment, record standards, units, remark.
 *   2. Grid sheets — "Data" without directions; with directions one sheet per
 *      direction, named from its label.
 *   3. "Lists" (veryHidden) — every dropdown's source: label column, then the
 *      value LIMS stores.
 *   4. "_meta" (veryHidden) — key / value rows, incl. the draft fingerprint
 *      and `cellMap`, the map 95C reads every input cell by (it never
 *      re-derives this layout).
 *
 * Every input cell is a TEXT cell (numFmt '@', B1), unlocked and filled; every
 * other cell is locked; each visible sheet is protected without a password
 * (X6: the import is the real gate). Prefilled values are written as strings
 * exactly as stored. Formula columns, summary fields and text blocks are never
 * in the file.
 */

import ExcelJS from 'exceljs';
import type {
  CalibrationRecord,
  CompanyInfo,
  EquipmentRecord,
  ExcelExportInfo,
  RecordColumn,
  RecordContextSnapshot,
  RecordRow,
  RecorderTemplate,
  TemplateDirection,
} from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import { trimTrailingEmptyRows } from '../calibrationRecordService';
import { formatCompanyAddress, formatCompanyContact } from '../companyInfoService';
import { environmentRoundName } from '../recordEnvironment';
import { findSelectableUnitColumns, templateUsesReportUnit } from '../recordingGridDocument';
import { FORCE_UNITS } from '../forceUnits';
import { textBlocksUseRemark } from '../reportBlockText';

// ── Constants ────────────────────────────────────────────────────────────────

export const EXCEL_RECORDER_FORMAT = 'LIMS-EXCEL-RECORDER';
export const EXCEL_RECORDER_FORMAT_VERSION = 1;
/** The most characters one Excel cell holds. */
export const MAX_CELL_CHARS = 32767;
/** X15/X18: blank rows added to every grid of a template that allows adding rows. */
export const SPARE_ROW_COUNT = 20;
export const RECORD_SHEET = 'Record';
export const DATA_SHEET = 'Data';
export const LISTS_SHEET = 'Lists';
export const META_SHEET = '_meta';
/**
 * The grid header is frozen only when it is at most this row: a direction
 * with many inputs above its grid would otherwise freeze most of a phone
 * screen and leave no room to scroll the readings.
 */
export const MAX_FROZEN_ROW = 12;

const INPUT_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
const HEADING_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
const GRID_HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDEDED' } };
const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  left: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  right: { style: 'thin', color: { argb: 'FFBFBFBF' } },
};
const HINT_FONT: Partial<ExcelJS.Font> = { italic: true, color: { argb: 'FF7F7F7F' }, size: 10 };

/** Grid column types an Excel Recorder file carries (never 'formula'). */
const GRID_INPUT_TYPES: ReadonlyArray<RecordColumn['type']> = ['text', 'number', 'selection', 'standard'];

// ── Types ────────────────────────────────────────────────────────────────────

export interface ExcelRecorderExportInput {
  /** The record's PINNED template snapshot. */
  template: RecorderTemplate;
  /** The saved Draft. */
  record: CalibrationRecord;
  /** From buildContextSnapshot on the Job read at export. */
  context: { job: RecordContextSnapshot['job']; item: RecordContextSnapshot['item'] };
  assignedStaffName: string;
  company: CompanyInfo | null;
  standardOptions: StandardOption[];
  temperatureInstruments: EquipmentRecord[];
  recordStandardEquipment: EquipmentRecord[];
  info: ExcelExportInfo;
}

/** What one input cell outside a grid maps to. */
export type ExcelInputTarget =
  | { kind: 'performedBy' }
  | { kind: 'calibrationDate' }
  | { kind: 'uucResolution' }
  | { kind: 'uucUnit' }
  | { kind: 'remark' }
  | { kind: 'recordInput'; id: string }
  | { kind: 'envTemperature'; roundIndex: number }
  | { kind: 'envInstrument' }
  | { kind: 'recordStandard'; id: string }
  | { kind: 'reportUnit' }
  | { kind: 'columnUnit'; key: string }
  | { kind: 'dirReportUnit'; dir: string }
  | { kind: 'dirUucResolution'; dir: string }
  | { kind: 'dirUucUnit'; dir: string }
  | { kind: 'dirInput'; dir: string; id: string }
  | { kind: 'dirRemark'; dir: string };

export interface ExcelInputCell {
  sheet: string;
  /** A1 address. */
  cell: string;
  target: ExcelInputTarget;
  /** The label range on "Lists" when the cell is a dropdown (its values are the next column). */
  list?: string;
}

export interface ExcelGridColumn {
  /** `${sectionId}_${columnId}` */
  key: string;
  /** Column letter. */
  col: string;
  type: 'text' | 'number' | 'selection' | 'standard';
  /** The label range on "Lists" when the cell is a dropdown (its values are the next column). */
  list?: string;
}

export interface ExcelGridMap {
  sheet: string;
  /** The direction id, null for a template without directions. */
  dir: string | null;
  /** The first body row (1-based). */
  firstRow: number;
  /** Body rows: the Draft's rows plus the spare rows. */
  rowCount: number;
  columns: ExcelGridColumn[];
}

export interface ExcelCellMap {
  inputs: ExcelInputCell[];
  grids: ExcelGridMap[];
}

/** One dropdown source on "Lists". */
export interface ExcelListInfo {
  name: string;
  /** Range of the labels shown (absolute, sheet name quoted). */
  labels: string;
  /** Range of the values LIMS stores, row for row with `labels`. */
  values: string;
}

interface ListEntry {
  label: string;
  value: string;
}

interface BuiltList extends ExcelListInfo {
  labelOf: (value: string) => string;
}

// ── Small helpers ────────────────────────────────────────────────────────────

function columnLetter(index: number): string {
  let n = index;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

/** A Draft value as the text written into a cell: '' for null / undefined, else String(value). */
function storedText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

function assertCellLength(text: string, where: string): void {
  if (text.length > MAX_CELL_CHARS) {
    throw new Error(
      `Excel Recorder: ${where} is ${text.length} characters long; an Excel cell holds at most ${MAX_CELL_CHARS}. The file was not made.`,
    );
  }
}

/** Writes text (or nothing for ''), refusing a value Excel cannot hold. */
function writeText(sheet: ExcelJS.Worksheet, address: string, text: string): ExcelJS.Cell {
  assertCellLength(text, `the value for ${sheet.name}!${address}`);
  const cell = sheet.getCell(address);
  cell.value = text === '' ? null : text;
  return cell;
}

function styleInput(cell: ExcelJS.Cell): void {
  cell.numFmt = '@';
  cell.protection = { locked: false };
  cell.fill = INPUT_FILL;
  cell.border = THIN_BORDER;
  cell.alignment = { vertical: 'middle', wrapText: true };
}

function setListValidation(cell: ExcelJS.Cell, list: BuiltList): void {
  cell.dataValidation = {
    type: 'list',
    allowBlank: true,
    formulae: [list.labels],
    showErrorMessage: true,
    errorStyle: 'stop',
    errorTitle: 'Pick from the list',
    error: 'เลือกจากรายการเท่านั้น (Pick a value from the list)',
  };
}

function protectSheet(sheet: ExcelJS.Worksheet): void {
  // No password (X6). exceljs sets sheetProtection inside the Promise
  // executor, which runs synchronously, so the sheet is protected on return.
  void sheet.protect('', { selectLockedCells: true, selectUnlockedCells: true });
}

/**
 * The download name: `ExcelRecorder_<jobId>_<serial or item name>_<YYYYMMDD-HHmm>.xlsx`
 * (local time), every character outside [A-Za-z0-9._-] replaced by '_'.
 */
export function excelRecorderFileName(jobId: string, itemLabel: string, at: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${at.getFullYear()}${pad(at.getMonth() + 1)}${pad(at.getDate())}-${pad(at.getHours())}${pad(at.getMinutes())}`;
  return `ExcelRecorder_${jobId}_${itemLabel}_${stamp}.xlsx`.replace(/[^A-Za-z0-9._-]/g, '_');
}

/**
 * Sheet names for the directions: the label without []:*?/\ (and outer
 * apostrophes), cut to 31 characters, unique (case-insensitive, as Excel
 * compares), never "Record", "Lists" or "_meta".
 */
export function directionSheetNames(directions: readonly TemplateDirection[]): Map<string, string> {
  const used = new Set([RECORD_SHEET, LISTS_SHEET, META_SHEET].map((name) => name.toLowerCase()));
  const names = new Map<string, string>();
  for (const direction of directions) {
    const cleaned = (direction.label || direction.id)
      .replace(/[[\]:*?/\\]/g, '')
      .replace(/^'+|'+$/g, '')
      .trim()
      .slice(0, 31)
      .trim();
    const base = cleaned || direction.id.slice(0, 31);
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) {
      const suffix = ` (${n})`;
      name = `${base.slice(0, 31 - suffix.length).trimEnd()}${suffix}`;
    }
    used.add(name.toLowerCase());
    names.set(direction.id, name);
  }
  return names;
}

/**
 * The entries of one list: one per stored value (the first wins), labels made
 * unique by appending " [" + value + "]" to each label that would otherwise
 * appear twice.
 */
function uniqueEntries(entries: ListEntry[], listName: string): ListEntry[] {
  const seenValues = new Set<string>();
  const byValue = entries.filter((entry) => {
    if (seenValues.has(entry.value)) return false;
    seenValues.add(entry.value);
    return true;
  });
  const counts = new Map<string, number>();
  for (const entry of byValue) counts.set(entry.label, (counts.get(entry.label) ?? 0) + 1);
  const result = byValue.map((entry) =>
    (counts.get(entry.label) ?? 0) > 1 ? { label: `${entry.label} [${entry.value}]`, value: entry.value } : entry,
  );
  if (new Set(result.map((entry) => entry.label)).size !== result.length) {
    throw new Error(`Excel Recorder: the list "${listName}" still has two equal labels after making them unique.`);
  }
  return result;
}

// ── The Lists sheet ──────────────────────────────────────────────────────────

class ListsWriter {
  private nextColumn = 1;
  readonly lists: ExcelListInfo[] = [];
  private readonly sheet: ExcelJS.Worksheet;

  constructor(sheet: ExcelJS.Worksheet) {
    this.sheet = sheet;
  }

  add(name: string, rawEntries: ListEntry[]): BuiltList {
    const entries = uniqueEntries(rawEntries, name);
    const labelCol = columnLetter(this.nextColumn);
    const valueCol = columnLetter(this.nextColumn + 1);
    this.nextColumn += 2;
    writeText(this.sheet, `${labelCol}1`, name);
    writeText(this.sheet, `${valueCol}1`, `${name} (value)`);
    entries.forEach((entry, i) => {
      writeText(this.sheet, `${labelCol}${i + 2}`, entry.label);
      writeText(this.sheet, `${valueCol}${i + 2}`, entry.value);
    });
    // An empty list still gets a one-cell range, so its validation stays valid.
    const lastRow = Math.max(2, entries.length + 1);
    const info: ExcelListInfo = {
      name,
      labels: `'${LISTS_SHEET}'!$${labelCol}$2:$${labelCol}$${lastRow}`,
      values: `'${LISTS_SHEET}'!$${valueCol}$2:$${valueCol}$${lastRow}`,
    };
    this.lists.push(info);
    const labels = new Map(entries.map((entry) => [entry.value, entry.label]));
    return { ...info, labelOf: (value: string) => (value === '' ? '' : (labels.get(value) ?? value)) };
  }
}

/** Adds an entry for each stored value that is not in the list, so a stored value is never silently dropped. */
function withStoredValues(entries: ListEntry[], stored: Iterable<string>, labelFor: (value: string) => string): ListEntry[] {
  const known = new Set(entries.map((entry) => entry.value));
  const extra: ListEntry[] = [];
  for (const value of stored) {
    if (value === '' || known.has(value)) continue;
    known.add(value);
    extra.push({ label: labelFor(value), value });
  }
  return [...entries, ...extra];
}

// ── The builder ──────────────────────────────────────────────────────────────

interface GridColumnSpec {
  sectionId: string;
  sectionLabel: string;
  key: string;
  column: RecordColumn;
  type: ExcelGridColumn['type'];
}

function gridColumnSpecs(template: RecorderTemplate): GridColumnSpec[] {
  // Template (array) order, the order the record page's grid shows (buildGridLayout).
  return template.sections.flatMap((section) =>
    section.columns
      .filter((column) => GRID_INPUT_TYPES.includes(column.type))
      .map((column) => ({
        sectionId: section.id,
        sectionLabel: section.label || section.id,
        key: `${section.id}_${column.id}`,
        column,
        type: column.type as ExcelGridColumn['type'],
      })),
  );
}

function checkboxLabel(template: RecorderTemplate, id: string): string {
  return (template.recordInputs ?? []).find((field) => field.id === id)?.label?.trim() || id;
}

export function buildExcelRecorderWorkbook(input: ExcelRecorderExportInput): ExcelJS.Workbook {
  const { template, record, context, info } = input;
  const directions = template.directions ?? [];
  const hasDirections = directions.length > 0;
  const usesReportUnit = templateUsesReportUnit(template);
  const sheetNames = directionSheetNames(directions);
  const gridColumns = gridColumnSpecs(template);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'LIMS';
  workbook.created = new Date(info.exportedAt);

  // Every sheet first, so the order is fixed: Record, grids, Lists, _meta.
  const recordSheet = workbook.addWorksheet(RECORD_SHEET);
  const gridSheets: Array<{ sheet: ExcelJS.Worksheet; direction: TemplateDirection | null; rows: RecordRow[] }> = hasDirections
    ? directions.map((direction) => ({
        sheet: workbook.addWorksheet(sheetNames.get(direction.id) as string),
        direction,
        rows: record.directions?.[direction.id]?.rows ?? [],
      }))
    : [{ sheet: workbook.addWorksheet(DATA_SHEET), direction: null, rows: record.rows ?? [] }];
  const listsSheet = workbook.addWorksheet(LISTS_SHEET, { state: 'veryHidden' });
  const metaSheet = workbook.addWorksheet(META_SHEET, { state: 'veryHidden' });

  const trimmedRows = gridSheets.map(({ rows }) => trimTrailingEmptyRows(template, rows));
  const cellMap: ExcelCellMap = { inputs: [], grids: [] };
  const lists = new ListsWriter(listsSheet);

  // ── Lists ──────────────────────────────────────────────────────────────────
  const yesNo = lists.add('Yes / No', [
    { label: 'Yes', value: 'true' },
    { label: 'No', value: 'false' },
  ]);

  const temperatureList =
    template.roundCount > 0
      ? lists.add(
          'Temperature instrument',
          withStoredValues(
            input.temperatureInstruments.map((eq) => ({ label: `${eq.id} — ${eq.name}`, value: eq.id })),
            [record.environmentInstrumentId ?? ''],
            (id) => `${id} — not in the temperature instrument list`,
          ),
        )
      : null;

  const recordStandardLists = new Map<string, BuiltList>();
  for (const entry of template.recordStandards ?? []) {
    const allowed = new Set(entry.categories);
    recordStandardLists.set(
      entry.id,
      lists.add(
        `Standard: ${entry.label}`,
        withStoredValues(
          input.recordStandardEquipment
            .filter((eq) => allowed.has(eq.category))
            .map((eq) => ({ label: `${eq.id} — ${eq.name}`, value: eq.id })),
          [record.recordStandardIds?.[entry.id] ?? ''],
          (id) => `${id} — not in the ${entry.label} list`,
        ),
      ),
    );
  }

  const storedReportUnits = [
    storedText(record.reportUnit),
    ...directions.map((direction) => storedText(record.directions?.[direction.id]?.reportUnit)),
  ];
  const forceUnitList = usesReportUnit
    ? lists.add(
        'Reporting unit',
        withStoredValues(FORCE_UNITS.map((unit) => ({ label: unit, value: unit })), storedReportUnits, (u) => u),
      )
    : null;

  const selectableUnitColumns = findSelectableUnitColumns(template);
  const columnUnitLists = new Map<string, BuiltList>();
  for (const { key, column } of selectableUnitColumns) {
    columnUnitLists.set(
      key,
      lists.add(
        `Unit: ${column.label || column.id}`,
        withStoredValues(
          (column.unitChoices ?? []).map((unit) => ({ label: unit, value: unit })),
          [storedText(record.columnUnits?.[key])],
          (u) => u,
        ),
      ),
    );
  }

  const storedGridValues = (key: string): string[] =>
    trimmedRows.flatMap((rows) => rows.map((row) => storedText(row[key])));

  const selectionLists = new Map<string, BuiltList>();
  for (const spec of gridColumns.filter((c) => c.type === 'selection')) {
    selectionLists.set(
      spec.key,
      lists.add(
        `Choice: ${spec.column.label || spec.column.id}`,
        withStoredValues(
          (spec.column.choices ?? []).map((choice) => ({ label: choice, value: choice })),
          storedGridValues(spec.key),
          (v) => v,
        ),
      ),
    );
  }

  const standardColumns = gridColumns.filter((c) => c.type === 'standard');
  const standardList =
    standardColumns.length > 0
      ? lists.add(
          'Reference standard',
          withStoredValues(
            input.standardOptions.map((option) => ({ label: option.label, value: option.key })),
            standardColumns.flatMap((spec) => storedGridValues(spec.key)),
            (key) => `${key} — not in the standard list`,
          ),
        )
      : null;

  // ── Record sheet ───────────────────────────────────────────────────────────
  recordSheet.columns = [{ width: 32 }, { width: 36 }, { width: 46 }];
  let row = 1;

  // A hint beside a label wraps in its own column; a note on a row of its own
  // (wrap false) runs on across the empty cells to its right.
  const writeHint = (sheet: ExcelJS.Worksheet, address: string, hint: string | undefined, wrap = true) => {
    if (!hint) return;
    const cell = writeText(sheet, address, hint);
    cell.font = HINT_FONT;
    cell.alignment = { vertical: 'middle', wrapText: wrap };
  };
  const heading = (text: string) => {
    const cell = writeText(recordSheet, `A${row}`, text);
    cell.font = { bold: true, size: 12 };
    for (const col of ['A', 'B', 'C']) recordSheet.getCell(`${col}${row}`).fill = HEADING_FILL;
    row++;
  };
  const printed = (label: string, value: string, hint?: string) => {
    const labelCell = writeText(recordSheet, `A${row}`, label);
    labelCell.font = { bold: true };
    const valueCell = writeText(recordSheet, `B${row}`, value);
    valueCell.alignment = { vertical: 'middle', wrapText: true };
    writeHint(recordSheet, `C${row}`, hint);
    row++;
  };
  const inputRow = (
    sheet: ExcelJS.Worksheet,
    at: number,
    label: string,
    storedValue: string,
    target: ExcelInputTarget,
    options: { list?: BuiltList | null; hint?: string } = {},
  ) => {
    const labelCell = writeText(sheet, `A${at}`, label);
    labelCell.font = { bold: true };
    labelCell.alignment = { vertical: 'middle', wrapText: true };
    const shown = options.list ? options.list.labelOf(storedValue) : storedValue;
    const cell = writeText(sheet, `B${at}`, shown);
    styleInput(cell);
    if (options.list) setListValidation(cell, options.list);
    writeHint(sheet, `C${at}`, options.hint);
    cellMap.inputs.push({
      sheet: sheet.name,
      cell: `B${at}`,
      target,
      ...(options.list ? { list: options.list.labels } : {}),
    });
  };
  const recordInput = (label: string, storedValue: string, target: ExcelInputTarget, options?: { list?: BuiltList | null; hint?: string }) => {
    inputRow(recordSheet, row, label, storedValue, target, options);
    row++;
  };

  // Header (X13, B3, B6).
  const companyCell = writeText(recordSheet, `A${row}`, input.company?.companyName ?? '');
  companyCell.font = { bold: true, size: 14 };
  row++;
  writeText(recordSheet, `A${row}`, input.company ? formatCompanyAddress(input.company.address) : '');
  row++;
  writeText(recordSheet, `A${row}`, input.company ? formatCompanyContact(input.company.contactInfo) : '');
  row++;
  row++;
  printed('Form code', template.formCode ?? '');
  printed('Revision', template.formRevision ?? '');
  printed('Template', template.name);
  printed('Template version', `Version ${info.templateVersion}`);
  printed('Export ID', info.exportId);
  printed('Exported at', info.exportedAt);
  printed('Exported by', info.exportedByName);
  writeHint(
    recordSheet,
    `A${row}`,
    'กรอกเฉพาะช่องสีเหลือง ช่องอื่นแก้ไขไม่ได้ ไฟล์นี้ใช้กับ Draft นี้เท่านั้น',
    false,
  );
  row++;
  row++;

  heading('Job');
  printed('Job ID', context.job.jobId);
  printed('Title', context.job.title);
  printed('Customer name', context.job.customerName);
  printed('Customer address', context.job.customerAddress);
  printed('Customer contact', context.job.customerContact);
  printed('Received date', context.job.receivedDate);
  row++;

  heading('Item');
  printed('Name', context.item.name);
  printed('Manufacturer', context.item.manufacturer);
  printed('Model', context.item.model);
  printed('Serial number', context.item.serialNumber);
  printed('Asset tag', context.item.assetTag);
  printed('Location', context.item.machineLocation);
  printed('Certificate number', context.item.certificateNumber);
  row++;

  heading('Operator');
  printed('Assigned staff', input.assignedStaffName);
  recordInput('Performed by', '', { kind: 'performedBy' }, { hint: 'พิมพ์ชื่อผู้ทำการสอบเทียบ' });
  row++;

  heading('Calibration');
  recordInput('Calibration date', context.item.calibrationDate, { kind: 'calibrationDate' }, {
    hint: 'รูปแบบ ปปปป-ดด-วว (ปี ค.ศ.) เช่น 2026-12-08',
  });
  if (!hasDirections) {
    recordInput('UUC resolution', context.item.resolution, { kind: 'uucResolution' }, {
      hint: 'ความละเอียดของเครื่องที่สอบเทียบ (UUC) เช่น 0.01',
    });
    recordInput('UUC unit', context.item.unit, { kind: 'uucUnit' }, { hint: 'หน่วยของเครื่องที่สอบเทียบ เช่น N' });
  } else {
    printed('UUC resolution (Job item)', context.item.resolution, 'ค่าจาก Job item — แก้ได้ในชีตของแต่ละทิศทาง');
    printed('UUC unit (Job item)', context.item.unit, 'ค่าจาก Job item — แก้ได้ในชีตของแต่ละทิศทาง');
  }
  row++;

  const recordInputFields = template.recordInputs ?? [];
  if (recordInputFields.length > 0) {
    heading('Record inputs');
    for (const field of recordInputFields) {
      const label = field.label?.trim() || field.id;
      const value = record.recordInputs?.[field.id];
      if (field.type === 'checkbox') {
        const hints = ['เลือก Yes หรือ No'];
        if (field.mustBeTicked) hints.push('ต้องเป็น Yes จึงจะ Commit ได้ (No = เครื่องผิดปกติ)');
        for (const direction of directions.filter((d) => d.enabledBy === field.id)) {
          hints.push(`เลือก Yes เพื่อบันทึกทิศทาง ${direction.label || direction.id} (ชีต "${sheetNames.get(direction.id)}")`);
        }
        recordInput(label, value === true ? 'true' : 'false', { kind: 'recordInput', id: field.id }, {
          list: yesNo,
          hint: hints.join(' — '),
        });
      } else {
        recordInput(label, storedText(value), { kind: 'recordInput', id: field.id }, {
          hint: field.type === 'number' ? 'พิมพ์ตัวเลข' : 'พิมพ์ข้อความ',
        });
      }
    }
    row++;
  }

  if (template.roundCount > 0) {
    heading('Environment');
    for (let roundIndex = 1; roundIndex <= template.roundCount; roundIndex++) {
      const requiredWhen = template.environmentRounds?.[roundIndex - 1]?.requiredWhen ?? [];
      const hint =
        requiredWhen.length > 0
          ? `อุณหภูมิ (°C) — กรอกเฉพาะเมื่อ ${requiredWhen.map((id) => `"${checkboxLabel(template, id)}"`).join(' และ ')} เป็น Yes`
          : 'อุณหภูมิ (°C) พิมพ์ตัวเลข';
      const round = record.environment.find((r) => r.roundIndex === roundIndex);
      recordInput(
        `${environmentRoundName(template, roundIndex)} temperature (°C)`,
        round ? storedText(round.temperatureC) : '',
        { kind: 'envTemperature', roundIndex },
        { hint },
      );
    }
    recordInput('Temperature instrument', record.environmentInstrumentId ?? '', { kind: 'envInstrument' }, {
      list: temperatureList,
      hint: 'เลือกเครื่องวัดอุณหภูมิจากรายการ',
    });
    row++;
  }

  if ((template.recordStandards ?? []).length > 0) {
    heading('Standards');
    for (const entry of template.recordStandards ?? []) {
      recordInput(entry.label, record.recordStandardIds?.[entry.id] ?? '', { kind: 'recordStandard', id: entry.id }, {
        list: recordStandardLists.get(entry.id),
        hint: 'เลือกจากรายการ',
      });
    }
    row++;
  }

  const showRecordReportUnit = !hasDirections && usesReportUnit;
  if (showRecordReportUnit || selectableUnitColumns.length > 0) {
    heading('Units');
    if (showRecordReportUnit) {
      recordInput('Reporting unit', storedText(record.reportUnit), { kind: 'reportUnit' }, {
        list: forceUnitList,
        hint: 'เลือกหน่วยที่ใช้รายงานผล',
      });
    }
    for (const { key, column } of selectableUnitColumns) {
      recordInput(`${column.label || column.id} unit`, storedText(record.columnUnits?.[key]), { kind: 'columnUnit', key }, {
        list: columnUnitLists.get(key),
        hint: 'เลือกหน่วยของคอลัมน์นี้',
      });
    }
    row++;
  }

  if (!hasDirections) {
    heading('Remark');
    recordInput('Remark', '', { kind: 'remark' }, { hint: 'หมายเหตุ (ถ้ามี)' });
  }

  // ── Grid sheets ────────────────────────────────────────────────────────────
  const showDirectionRemark = textBlocksUseRemark(template.reportBlocks);
  gridSheets.forEach(({ sheet, direction }, sheetIndex) => {
    sheet.columns = [
      { width: 30 },
      { width: 20 },
      ...Array.from({ length: Math.max(0, gridColumns.length - 2) }, () => ({ width: 16 })),
    ];
    if (gridColumns.length < 3) sheet.getColumn(3).width = 40;
    let at = 1;
    const title = writeText(sheet, `A${at}`, direction ? direction.label || direction.id : 'Data');
    title.font = { bold: true, size: 12 };
    at++;

    if (direction) {
      const data = record.directions?.[direction.id];
      writeHint(sheet, `A${at}`, `ใช้ชีตนี้เฉพาะเมื่อ "${checkboxLabel(template, direction.enabledBy)}" เป็น Yes ในชีต Record`, false);
      at++;
      if (usesReportUnit) {
        inputRow(sheet, at, 'Reporting unit', storedText(data?.reportUnit), { kind: 'dirReportUnit', dir: direction.id }, {
          list: forceUnitList,
          hint: 'เลือกหน่วยที่ใช้รายงานผลของทิศทางนี้',
        });
        at++;
      }
      if (template.hideDirectionUucBoxes !== true) {
        inputRow(sheet, at, 'UUC resolution', storedText(data?.uucResolution), { kind: 'dirUucResolution', dir: direction.id }, {
          hint: `เว้นว่าง = ใช้ค่าของ Job item (${context.item.resolution || '—'})`,
        });
        at++;
        inputRow(sheet, at, 'UUC unit', storedText(data?.uucUnit), { kind: 'dirUucUnit', dir: direction.id }, {
          hint: `เว้นว่าง = ใช้ค่าของ Job item (${context.item.unit || '—'})`,
        });
        at++;
      }
      for (const field of template.directionInputs ?? []) {
        inputRow(sheet, at, field.label?.trim() || field.id, storedText(data?.inputs?.[field.id]), {
          kind: 'dirInput',
          dir: direction.id,
          id: field.id,
        }, { hint: 'พิมพ์ตัวเลข' });
        at++;
      }
      // Matches DirectionPanel: the remark box only when a text block prints REMARK.
      if (showDirectionRemark) {
        inputRow(sheet, at, 'Remark', storedText(data?.remark), { kind: 'dirRemark', dir: direction.id }, {
          hint: 'หมายเหตุของทิศทางนี้ (พิมพ์บนใบรับรอง)',
        });
        at++;
      }
    }
    writeHint(sheet, `A${at}`, 'พิมพ์ค่าในช่องสีเหลือง หนึ่งแถว = หนึ่งจุดสอบเทียบ', false);
    at++;
    at++;

    // Section header row, then column header row.
    const sectionRow = at;
    const headerRow = at + 1;
    const columnsMap: ExcelGridColumn[] = [];
    let sectionStart = 1;
    gridColumns.forEach((spec, i) => {
      const colIndex = i + 1;
      const letter = columnLetter(colIndex);
      const isLastOfSection = i === gridColumns.length - 1 || gridColumns[i + 1].sectionId !== spec.sectionId;
      if (i === 0 || gridColumns[i - 1].sectionId !== spec.sectionId) {
        sectionStart = colIndex;
        writeText(sheet, `${letter}${sectionRow}`, spec.sectionLabel);
      }
      if (isLastOfSection && colIndex > sectionStart) {
        sheet.mergeCells(sectionRow, sectionStart, sectionRow, colIndex);
      }
      const unitSuffix = spec.column.unitMode === 'fixed' && spec.column.unit ? ` (${spec.column.unit})` : '';
      writeText(sheet, `${letter}${headerRow}`, `${spec.column.label || spec.column.id}${unitSuffix}`);
      const list =
        spec.type === 'selection' ? selectionLists.get(spec.key) : spec.type === 'standard' ? standardList : undefined;
      columnsMap.push({ key: spec.key, col: letter, type: spec.type, ...(list ? { list: list.labels } : {}) });
    });
    for (let colIndex = 1; colIndex <= gridColumns.length; colIndex++) {
      for (const r of [sectionRow, headerRow]) {
        const cell = sheet.getCell(r, colIndex);
        cell.font = { bold: true };
        cell.fill = GRID_HEADER_FILL;
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      }
    }

    // Body: the Draft's rows (trailing blank rows trimmed), plus spare rows.
    const body = trimmedRows[sheetIndex];
    const firstRow = headerRow + 1;
    const rowCount = body.length + (template.allowRowAdd ? SPARE_ROW_COUNT : 0);
    for (let i = 0; i < rowCount; i++) {
      const source = i < body.length ? body[i] : undefined;
      gridColumns.forEach((spec, c) => {
        const letter = columnsMap[c].col;
        const stored = storedText(source?.[spec.key]);
        const list =
          spec.type === 'selection' ? selectionLists.get(spec.key) : spec.type === 'standard' ? standardList : undefined;
        const cell = writeText(sheet, `${letter}${firstRow + i}`, list ? list.labelOf(stored) : stored);
        styleInput(cell);
        if (list) setListValidation(cell, list);
      });
    }

    cellMap.grids.push({ sheet: sheet.name, dir: direction ? direction.id : null, firstRow, rowCount, columns: columnsMap });
    if (headerRow <= MAX_FROZEN_ROW) sheet.views = [{ state: 'frozen', ySplit: headerRow }];
  });

  // ── _meta ──────────────────────────────────────────────────────────────────
  metaSheet.columns = [{ width: 20 }, { width: 80 }];
  const meta: Array<[string, string]> = [
    ['format', EXCEL_RECORDER_FORMAT],
    ['formatVersion', String(EXCEL_RECORDER_FORMAT_VERSION)],
    ['exportId', info.exportId],
    ['recordId', record.id],
    ['jobId', record.jobId],
    ['itemId', record.itemId],
    ['templateId', record.templateId],
    ['templateVersion', String(info.templateVersion)],
    ['exportedAt', info.exportedAt],
    ['exportedBy', info.exportedBy],
    ['exportedByName', info.exportedByName],
    ['draftFingerprint', info.draftFingerprint],
    ['context', JSON.stringify({ job: context.job, item: context.item })],
    ['cellMap', JSON.stringify(cellMap)],
    ['lists', JSON.stringify(lists.lists)],
  ];
  meta.forEach(([key, value], i) => {
    writeText(metaSheet, `A${i + 1}`, key);
    writeText(metaSheet, `B${i + 1}`, value);
  });

  protectSheet(recordSheet);
  for (const { sheet } of gridSheets) protectSheet(sheet);

  return workbook;
}
