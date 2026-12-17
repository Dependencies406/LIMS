/**
 * excelRecorderImportCheck.ts
 *
 * Phase 95C Task 2: checks an Excel Recorder file (already read by
 * excelRecorderReader.ts) against the Draft, its pinned template and the Job
 * as they are NOW, and builds the exact `updateDraftRecord` content an import
 * writes (X21: the file replaces the Draft's content). 95D's Import screen
 * calls it; nothing here writes anything.
 *
 * Pure: no Firestore reads or writes, no React, no clock for a decision. Every
 * refusal is collected (C3: a bad value anywhere refuses the whole file, and
 * every bad cell is listed); `draftUpdate` is returned only when there is none.
 *
 * Grid cells follow the record page's own rule (Task 1a): the page's grid
 * (TREB) parses whatever is typed into ANY grid column with its ValueParser,
 * so numeric-looking text is stored as a JS number and other text as the
 * string typed. A text TREB would store as something else (a date, a
 * percentage, a number written with $, commas or brackets, a complex number,
 * a NaN) is refused, never guessed — see `pageGridValue`.
 */

import type {
  CalibrationRecord,
  EquipmentRecord,
  ForceUnit,
  Job,
  RecordDirectionData,
  RecordInputValue,
  RecordRow,
  RecorderTemplate,
} from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import { buildContextSnapshot, type calibrationRecordService } from '../calibrationRecordService';
import { buildEnvironmentFromDrafts, requiredRoundIndexes, type EnvironmentRoundDraft } from '../recordEnvironment';
import { isRowEmpty } from '../recorderTemplateMockup';
import { findSelectableUnitColumns, templateUsesReportUnit } from '../recordingGridDocument';
import { FORCE_UNITS } from '../forceUnits';
// Not in the prompt's import list: the 95B builder decides the direction
// Remark box with this same function (excelRecorderWorkbook.ts:691), so the
// check must use it to know whether the file should have that box.
import { textBlocksUseRemark } from '../reportBlockText';
import { draftFingerprint } from './draftFingerprint';
import {
  DATA_SHEET,
  RECORD_SHEET,
  directionSheetNames,
  type ExcelGridColumn,
  type ExcelInputTarget,
} from './excelRecorderWorkbook';
import type { ExcelFileGrid, ExcelFileInput, ExcelRecorderFile } from './excelRecorderReader';

// ── Types ────────────────────────────────────────────────────────────────────

export type ExcelImportProblemCode =
  /** R1: the record is no longer a Draft. */
  | 'RECORD_NOT_DRAFT'
  /** R2: the file's recordId / jobId / itemId / templateId is not this record's. */
  | 'WRONG_RECORD'
  /** R3: the file's template version is not the record's pinned version. */
  | 'TEMPLATE_VERSION_MISMATCH'
  /** R4 (X12): the Draft has no export, or the file is not its latest export. */
  | 'NOT_LATEST_EXPORT'
  /** R5 (X12): this export was already imported. */
  | 'ALREADY_IMPORTED'
  /** R6 (X3): the Draft was changed in LIMS since the export. */
  | 'DRAFT_CHANGED'
  /** R7: the Job, or the Job item, is not found. */
  | 'JOB_ITEM_NOT_FOUND'
  /** R8 (X11, C1, C2): the Job / Job item was changed in LIMS since the export. */
  | 'JOB_ITEM_CHANGED'
  /** R9 (C3): a number cell that is not a number. */
  | 'VALUE_NOT_NUMBER'
  /** R9 (C3, X7): a value that is not allowed now (a pick not in its list, a Yes/No that is neither). */
  | 'VALUE_NOT_ALLOWED'
  /** R9 (C3): the calibration date is not yyyy-mm-dd of a real date. */
  | 'VALUE_BAD_DATE'
  /** R9 (C3): a grid cell the record page would not store as typed (Task 1a). */
  | 'VALUE_UNCLEAR'
  /** R9: the file's cell map does not match the pinned template (file damaged). */
  | 'CELL_MAP_MISMATCH'
  /** Owner ruling 2026-12-08 (95C): the Reporting unit was blanked; updateDraftRecord cannot clear it. */
  | 'REPORT_UNIT_CLEARED'
  /** R10 (C4): Performed by is blank. */
  | 'PERFORMED_BY_BLANK'
  /** R10 (C4): Calibration date is blank. */
  | 'CALIBRATION_DATE_BLANK';

export interface ExcelImportProblem {
  code: ExcelImportProblemCode;
  /** English; names "<sheet>!<cell>" when there is one. */
  message: string;
  sheet?: string;
  cell?: string;
}

/** A Job item value the file differs from (X9/X16) — for the user to confirm in 95D, never a refusal. */
export interface JobItemDifference {
  field: 'calibrationDate' | 'uucResolution' | 'uucUnit';
  label: string;
  sheet: string;
  cell: string;
  /** Trimmed text from the file. */
  fileValue: string;
  /** Trimmed text of the Job item now. */
  jobItemValue: string;
}

type UpdateDraftFields = Parameters<typeof calibrationRecordService.updateDraftRecord>[1];

/**
 * The `updateDraftRecord` content an import writes: every one of its eight
 * fields is present (X21). `reportUnit` is the one that may hold `undefined`
 * (updateDraftRecord then leaves it as it is): it cannot be cleared, see
 * REPORT_UNIT_CLEARED.
 */
export type DraftUpdate = { [K in keyof Required<UpdateDraftFields>]: UpdateDraftFields[K] };

export interface ExcelImportCheckInput {
  /** From readExcelRecorderWorkbook, ok: true. */
  file: ExcelRecorderFile;
  /** The record as it is NOW in LIMS. */
  record: CalibrationRecord;
  /** Its PINNED version snapshot. */
  template: RecorderTemplate;
  /** The Job as it is NOW (null = not found). */
  job: Job | null;
  /** As the page builds them (RecordEntryPage.tsx:360). */
  standardOptions: StandardOption[];
  temperatureInstruments: EquipmentRecord[];
  recordStandardEquipment: EquipmentRecord[];
  /** 95D stores it on the record; absent = none yet. */
  alreadyImportedExportId?: string;
}

export interface ExcelImportCheckResult {
  refusals: ExcelImportProblem[];
  differences: JobItemDifference[];
  /** Present ONLY when `refusals` is empty. */
  draftUpdate?: DraftUpdate;
  /** As typed in the file (X10/X14: 95D stores it). '' when the file has no such cell. */
  performedBy: string;
  /** As typed in the file (template without directions; X10/X14: 95D stores it). '' otherwise. */
  recordRemark: string;
}

// ── Task 1a: the record page's grid rule ─────────────────────────────────────

export type PageGridValue = { ok: true; value: string | number | null } | { ok: false; reason: string };

/** A plain decimal number, the only number text this rule converts. */
const STRICT_DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

/** A number with an imaginary part, which TREB's parser turns into a complex value (grid.ts:5925-5946). */
const COMPLEX_LIKE = /^\(?\s*[+-]?\s*(\d+(\.\d*)?|\.\d+)?([eE][+-]?\d+)?\s*([+-]\s*(\d+(\.\d*)?|\.\d+)?([eE][+-]?\d+)?\s*)?[ij]\s*\)?$/i;

/** English month and weekday names, long and short (TREB's TestDate accepts only these words in a date). */
const DATE_WORDS = new Set([
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
  'sun', 'mon', 'tue', 'tues', 'wed', 'thu', 'thur', 'thurs', 'fri', 'sat',
]);

/**
 * TREB's TestDate (treb-format/src/value_parser.ts:83-224): a text is a date
 * when Date.parse reads it and every word left after removing digits and
 * - \ / , . and spaces is a month or weekday name. Date.parse differs between
 * browsers, so a text with a digit is treated as a possible date on the words
 * alone — refusing more, never less.
 */
function mayBeReadAsDate(text: string): boolean {
  const words = text
    .replace(/[\d\-\\/,.\s]+/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== '');
  if (!words.every((word) => DATE_WORDS.has(word))) return false;
  return /\d/.test(text) || !Number.isNaN(Date.parse(text));
}

/**
 * What the record page stores in a RecordRow for `text` typed into a grid
 * cell (Task 1a). The page's grid (TREB 38.6.2) runs every typed text through
 * `SetInferredType` (treb-grid/src/types/grid.ts:5680-6033), whatever the
 * column's type: a boolean literal becomes true/false, anything else goes
 * through `ValueParser.TryParse` (treb-format/src/value_parser.ts:235-354),
 * and `extractInputRows` (recordingGridDocument.ts:802-826) stores the
 * result as is (a boolean as 'TRUE' / 'FALSE', '' as null).
 *
 *   ''                         -> null
 *   a plain decimal (trimmed)  -> that number (Number(), as TryParse does)
 *   true / false (any case)    -> 'TRUE' / 'FALSE'
 *   any other text             -> the text as typed (a string)
 *
 * Refused — TREB would store something else, or the result depends on the
 * browser or its locale: only spaces (TREB stores 0); a leading apostrophe;
 * NaN; a number written with $, brackets, % or commas, or in hex / binary /
 * octal, or Infinity; a complex number; a text that may be read as a date.
 * The rule assumes '.' as the decimal separator (en / th locales; TREB reads
 * a ',' separator differently, value_parser.ts:278-290).
 */
export function pageGridValue(text: string): PageGridValue {
  if (text === '') return { ok: true, value: null };
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, reason: 'holds only spaces — clear the cell or type a value' };
  if (STRICT_DECIMAL.test(trimmed)) {
    const n = Number(trimmed);
    if (!Number.isFinite(n)) return { ok: false, reason: `"${text}" is too large a number` };
    return { ok: true, value: n };
  }
  if (/^(true|false)$/i.test(text)) return { ok: true, value: text.toUpperCase() };
  const unclear = (why: string): PageGridValue => ({
    ok: false,
    reason: `"${text}" ${why} — type a plain number (e.g. 10.5) or plain text`,
  });
  if (text.startsWith("'")) return unclear('starts with an apostrophe');
  if (trimmed === 'NaN') return unclear('is not a number LIMS can store');
  // TREB's number path (value_parser.ts:254-296): $, brackets, % and commas
  // are taken off before Number().
  let x = trimmed;
  const currency = /^[$](.*?)$/.exec(x);
  if (currency) x = currency[1];
  const parens = /^\((.*?)\)$/.exec(x);
  if (parens) x = parens[1];
  const percent = /^(.*?)%\s*$/.exec(x);
  if (percent) x = percent[1];
  x = x.replace(/,/g, '');
  if (!Number.isNaN(Number(x))) return unclear('would be read by the record page as a different number');
  if (/\d/.test(trimmed) && COMPLEX_LIKE.test(trimmed)) return unclear('would be read by the record page as a complex number');
  if (mayBeReadAsDate(text)) return unclear('may be read by the record page as a date');
  return { ok: true, value: text };
}

/** recordEnvironment.ts:46 `parseFiniteNumber` (not exported there): the same four lines. */
function parseFiniteNumber(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/** yyyy-mm-dd of a real calendar date (no clock: pure arithmetic). */
export function isIsoCalendarDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day <= daysInMonth;
}

// ── Labels ───────────────────────────────────────────────────────────────────

const JOB_FIELDS: Array<[keyof ExcelRecorderFile['meta']['context']['job'], string]> = [
  ['jobId', 'Job ID'],
  ['title', 'Job title'],
  ['customerName', 'Customer name'],
  ['customerAddress', 'Customer address'],
  ['receivedDate', 'Received date'],
];

const ITEM_FIELDS: Array<[keyof ExcelRecorderFile['meta']['context']['item'], string]> = [
  ['name', 'Item name'],
  ['manufacturer', 'Manufacturer'],
  ['model', 'Model'],
  ['serialNumber', 'Serial number'],
  ['assetTag', 'Asset tag'],
  ['accessories', 'Accessories'],
  ['machineLocation', 'Location'],
  ['resolution', 'Resolution'],
  ['unit', 'Unit'],
  ['calibrationDate', 'Calibration date'],
  ['calibrationMethods', 'Calibration methods'],
];

function targetKey(target: ExcelInputTarget): string {
  const t = target as Record<string, unknown>;
  return [t.kind, t.dir ?? '', t.id ?? '', t.key ?? '', t.roundIndex ?? ''].join('|');
}

function describeTarget(target: ExcelInputTarget): string {
  switch (target.kind) {
    case 'recordInput':
    case 'recordStandard':
      return `${target.kind} "${target.id}"`;
    case 'envTemperature':
      return `envTemperature round ${target.roundIndex}`;
    case 'columnUnit':
      return `columnUnit "${target.key}"`;
    case 'dirInput':
      return `dirInput "${target.id}" of direction "${target.dir}"`;
    case 'dirReportUnit':
    case 'dirUucResolution':
    case 'dirUucUnit':
    case 'dirRemark':
      return `${target.kind} of direction "${target.dir}"`;
    default:
      return target.kind;
  }
}

// ── The check ────────────────────────────────────────────────────────────────

interface ExpectedInput {
  sheet: string;
  target: ExcelInputTarget;
}

/** The input cells the 95B builder writes for this template (excelRecorderWorkbook.ts:590-740), in its order. */
function expectedInputs(template: RecorderTemplate): ExpectedInput[] {
  const directions = template.directions ?? [];
  const hasDirections = directions.length > 0;
  const usesReportUnit = templateUsesReportUnit(template);
  const sheetNames = directionSheetNames(directions);
  const out: ExpectedInput[] = [];
  const onRecord = (target: ExcelInputTarget) => out.push({ sheet: RECORD_SHEET, target });
  onRecord({ kind: 'performedBy' });
  onRecord({ kind: 'calibrationDate' });
  if (!hasDirections) {
    onRecord({ kind: 'uucResolution' });
    onRecord({ kind: 'uucUnit' });
  }
  for (const field of template.recordInputs ?? []) onRecord({ kind: 'recordInput', id: field.id });
  if (template.roundCount > 0) {
    for (let roundIndex = 1; roundIndex <= template.roundCount; roundIndex++) onRecord({ kind: 'envTemperature', roundIndex });
    onRecord({ kind: 'envInstrument' });
  }
  for (const entry of template.recordStandards ?? []) onRecord({ kind: 'recordStandard', id: entry.id });
  if (!hasDirections && usesReportUnit) onRecord({ kind: 'reportUnit' });
  for (const { key } of findSelectableUnitColumns(template)) onRecord({ kind: 'columnUnit', key });
  if (!hasDirections) onRecord({ kind: 'remark' });
  const showDirectionRemark = textBlocksUseRemark(template.reportBlocks);
  for (const direction of directions) {
    const sheet = sheetNames.get(direction.id) as string;
    if (usesReportUnit) out.push({ sheet, target: { kind: 'dirReportUnit', dir: direction.id } });
    if (template.hideDirectionUucBoxes !== true) {
      out.push({ sheet, target: { kind: 'dirUucResolution', dir: direction.id } });
      out.push({ sheet, target: { kind: 'dirUucUnit', dir: direction.id } });
    }
    for (const field of template.directionInputs ?? []) out.push({ sheet, target: { kind: 'dirInput', dir: direction.id, id: field.id } });
    if (showDirectionRemark) out.push({ sheet, target: { kind: 'dirRemark', dir: direction.id } });
  }
  return out;
}

interface ExpectedGridColumn {
  key: string;
  type: ExcelGridColumn['type'];
  column: RecorderTemplate['sections'][number]['columns'][number];
}

/** The grid's input columns in template array order, as the builder writes them (excelRecorderWorkbook.ts:349-362). */
function expectedGridColumns(template: RecorderTemplate): ExpectedGridColumn[] {
  return template.sections.flatMap((section) =>
    section.columns
      .filter((column) => column.type === 'text' || column.type === 'number' || column.type === 'selection' || column.type === 'standard')
      .map((column) => ({ key: `${section.id}_${column.id}`, type: column.type as ExcelGridColumn['type'], column })),
  );
}

export async function checkExcelRecorderImport(input: ExcelImportCheckInput): Promise<ExcelImportCheckResult> {
  const { file, record, template, job } = input;
  const { meta } = file;
  const refusals: ExcelImportProblem[] = [];
  const differences: JobItemDifference[] = [];
  const refuse = (code: ExcelImportProblemCode, message: string, at?: { sheet: string; cell: string }) =>
    refusals.push({ code, message, ...(at ? { sheet: at.sheet, cell: at.cell } : {}) });
  const cellRef = (at: { sheet: string; cell: string }) => `${at.sheet}!${at.cell}`;

  // ── R1-R6: is this the file for this Draft, now? ───────────────────────────
  if (record.status !== 'draft') {
    refuse('RECORD_NOT_DRAFT', `The record is "${record.status}", no longer a Draft: an Excel file can only be imported into a Draft.`);
  }
  const ids: Array<[string, string, string]> = [
    ['record', meta.recordId, record.id],
    ['Job', meta.jobId, record.jobId],
    ['Job item', meta.itemId, record.itemId],
    ['template', meta.templateId, record.templateId],
  ];
  for (const [what, inFile, now] of ids) {
    if (inFile !== now) {
      refuse('WRONG_RECORD', `This file was made for another ${what} ("${inFile}"; this record's is "${now}"): it does not belong to this Draft.`);
    }
  }
  if (meta.templateVersion !== String(record.templateVersion)) {
    refuse(
      'TEMPLATE_VERSION_MISMATCH',
      `This file was made for template version ${meta.templateVersion}; this Draft uses version ${record.templateVersion}: the template version is not compatible.`,
    );
  }
  if (!record.excelExport) {
    refuse('NOT_LATEST_EXPORT', 'This Draft has no Excel export on record: export again and use the new file.');
  } else if (meta.exportId !== record.excelExport.exportId) {
    refuse('NOT_LATEST_EXPORT', 'This file is not the latest Excel export of this Draft: use the latest file, or export again.');
  }
  if (input.alreadyImportedExportId !== undefined && meta.exportId === input.alreadyImportedExportId) {
    refuse('ALREADY_IMPORTED', 'This file was already imported into this Draft: export again to record more.');
  }
  const fingerprintNow = await draftFingerprint(template, record);
  if (fingerprintNow !== meta.draftFingerprint) {
    refuse('DRAFT_CHANGED', 'The Draft was changed in LIMS after this file was made: export again and record in the new file.');
  }

  // ── R7-R8: the Job item now ────────────────────────────────────────────────
  const item = job?.equipment?.find((equipment) => equipment.id === record.itemId);
  if (!job) {
    refuse('JOB_ITEM_NOT_FOUND', `The Job of this record ("${record.jobId}") is not found.`);
  } else if (!item) {
    refuse('JOB_ITEM_NOT_FOUND', `The Job item of this record ("${record.itemId}") is not in the Job any more.`);
  } else {
    const now = buildContextSnapshot(job, item);
    const changed: string[] = [];
    for (const [field, label] of JOB_FIELDS) {
      if (meta.context.job[field] !== now.job[field]) changed.push(`${label}: file "${meta.context.job[field]}", now "${now.job[field]}"`);
    }
    for (const [field, label] of ITEM_FIELDS) {
      if (meta.context.item[field] !== now.item[field]) changed.push(`${label}: file "${meta.context.item[field]}", now "${now.item[field]}"`);
    }
    if (changed.length > 0) {
      refuse('JOB_ITEM_CHANGED', `The Job or Job item was changed in LIMS after this file was made (export again): ${changed.join('; ')}.`);
    }
  }

  // ── R9 (cell map): the file's cells must be the template's ────────────────
  const directions = template.directions ?? [];
  const hasDirections = directions.length > 0;
  const sheetNames = directionSheetNames(directions);
  const expected = expectedInputs(template);
  const expectedByKey = new Map(expected.map((entry) => [targetKey(entry.target), entry]));
  const byKey = new Map<string, ExcelFileInput>();
  for (const cell of file.inputs) {
    const key = targetKey(cell.target);
    const want = expectedByKey.get(key);
    if (byKey.has(key)) {
      refuse('CELL_MAP_MISMATCH', `${cellRef(cell)}: the file has ${describeTarget(cell.target)} twice: the file is damaged.`, cell);
      continue;
    }
    if (!want) {
      refuse('CELL_MAP_MISMATCH', `${cellRef(cell)}: the pinned template has no ${describeTarget(cell.target)}: the file is damaged.`, cell);
      continue;
    }
    if (want.sheet !== cell.sheet) {
      refuse('CELL_MAP_MISMATCH', `${cellRef(cell)}: ${describeTarget(cell.target)} belongs on sheet "${want.sheet}": the file is damaged.`, cell);
      continue;
    }
    byKey.set(key, cell);
  }
  for (const entry of expected) {
    if (!byKey.has(targetKey(entry.target)) && !file.inputs.some((cell) => targetKey(cell.target) === targetKey(entry.target))) {
      refuse('CELL_MAP_MISMATCH', `The file has no cell for ${describeTarget(entry.target)}: the file is damaged.`);
    }
  }
  const cellFor = (target: ExcelInputTarget): ExcelFileInput | undefined => byKey.get(targetKey(target));

  const wantColumns = expectedGridColumns(template);
  const gridByDir = new Map<string | null, ExcelFileGrid>();
  const wantDirs: Array<string | null> = hasDirections ? directions.map((direction) => direction.id) : [null];
  for (const grid of file.grids) {
    const where = `Sheet "${grid.sheet}"`;
    if (!wantDirs.includes(grid.dir)) {
      refuse('CELL_MAP_MISMATCH', `${where}: the pinned template has no ${grid.dir === null ? 'grid without directions' : `direction "${grid.dir}"`}: the file is damaged.`);
      continue;
    }
    if (gridByDir.has(grid.dir)) {
      refuse('CELL_MAP_MISMATCH', `${where}: the file has the grid of ${grid.dir === null ? 'the record' : `direction "${grid.dir}"`} twice: the file is damaged.`);
      continue;
    }
    const wantSheet = grid.dir === null ? DATA_SHEET : (sheetNames.get(grid.dir) as string);
    const mapColumns = file.meta.cellMap.grids.find((g) => g.sheet === grid.sheet && g.dir === grid.dir)?.columns ?? [];
    const columnsMatch =
      mapColumns.length === wantColumns.length &&
      mapColumns.every((column, i) => column.key === wantColumns[i].key && column.type === wantColumns[i].type);
    if (grid.sheet !== wantSheet || !columnsMatch) {
      refuse('CELL_MAP_MISMATCH', `${where}: its grid columns do not match the pinned template's: the file is damaged.`);
      continue;
    }
    gridByDir.set(grid.dir, grid);
  }
  for (const dir of wantDirs) {
    if (!file.grids.some((grid) => grid.dir === dir)) {
      refuse('CELL_MAP_MISMATCH', `The file has no grid for ${dir === null ? 'the record' : `direction "${dir}"`}: the file is damaged.`);
    }
  }

  // ── R9 (values), R10, differences; building the content as we go ─────────
  const notNumber = (cell: ExcelFileInput, what: string) =>
    refuse('VALUE_NOT_NUMBER', `${cellRef(cell)}: ${what} "${cell.text}" is not a number.`, cell);
  const notAllowed = (cell: ExcelFileInput, message: string) => refuse('VALUE_NOT_ALLOWED', `${cellRef(cell)}: ${message}`, cell);
  const isBlank = (text: string) => text.trim() === '';

  // Performed by, calibration date, UUC (C4, X9, X16).
  const performedByCell = cellFor({ kind: 'performedBy' });
  const performedBy = performedByCell?.text ?? '';
  if (performedByCell && isBlank(performedByCell.text)) {
    refuse('PERFORMED_BY_BLANK', `${cellRef(performedByCell)}: Performed by is blank — type the name of the person who calibrated.`, performedByCell);
  }
  const dateCell = cellFor({ kind: 'calibrationDate' });
  if (dateCell) {
    const date = dateCell.text.trim();
    if (date === '') {
      refuse('CALIBRATION_DATE_BLANK', `${cellRef(dateCell)}: Calibration date is blank — type it as yyyy-mm-dd.`, dateCell);
    } else if (!isIsoCalendarDate(date)) {
      refuse('VALUE_BAD_DATE', `${cellRef(dateCell)}: Calibration date "${dateCell.text}" is not a real date written as yyyy-mm-dd (e.g. 2026-12-08).`, dateCell);
    }
  }
  const remarkCell = cellFor({ kind: 'remark' });
  const recordRemark = remarkCell?.text ?? '';

  if (item) {
    const compare = (field: JobItemDifference['field'], label: string, cell: ExcelFileInput | undefined, jobValue: string | undefined) => {
      if (!cell) return;
      const fileValue = cell.text.trim();
      const jobItemValue = (jobValue ?? '').trim();
      if (fileValue !== jobItemValue) differences.push({ field, label, sheet: cell.sheet, cell: cell.cell, fileValue, jobItemValue });
    };
    compare('calibrationDate', 'Calibration date', dateCell, item.calibrationDate);
    if (!hasDirections) {
      compare('uucResolution', 'UUC resolution', cellFor({ kind: 'uucResolution' }), item.resolution);
      compare('uucUnit', 'UUC unit', cellFor({ kind: 'uucUnit' }), item.unit);
    }
  }

  // Record inputs: the page keeps keys the template does not list (it spreads
  // the stored map, RecordEntryPage.tsx:866); every template field is replaced.
  const recordInputs: Record<string, RecordInputValue> = { ...(record.recordInputs ?? {}) };
  for (const field of template.recordInputs ?? []) {
    const cell = cellFor({ kind: 'recordInput', id: field.id });
    if (!cell) continue;
    const label = field.label?.trim() || field.id;
    if (field.type === 'checkbox') {
      if (cell.text === 'true') recordInputs[field.id] = true;
      else if (cell.text === 'false') recordInputs[field.id] = false;
      else notAllowed(cell, `"${label}" must be Yes or No.`);
    } else if (isBlank(cell.text)) {
      delete recordInputs[field.id];
    } else {
      if (field.type === 'number' && parseFiniteNumber(cell.text) === null) notNumber(cell, `"${label}"`);
      // Text and number fields hold the text as typed while Draft (types/index.ts:1110-1115).
      recordInputs[field.id] = cell.text;
    }
  }

  // Environment: rounds as typed, then the page's own rule drops a round that
  // is not required (RecordEntryPage.tsx:868 keepRequiredRounds; here the same
  // requiredRounds argument of buildEnvironmentFromDrafts).
  const drafts: EnvironmentRoundDraft[] = [];
  for (let roundIndex = 1; roundIndex <= template.roundCount; roundIndex++) {
    const cell = cellFor({ kind: 'envTemperature', roundIndex });
    const text = cell?.text ?? '';
    if (cell && !isBlank(text) && parseFiniteNumber(text) === null) notNumber(cell, `The temperature`);
    drafts.push({ roundIndex, temperatureC: text });
  }
  const environment = buildEnvironmentFromDrafts(drafts, requiredRoundIndexes(template, recordInputs));

  // Temperature instrument: "" clears the pick (RecordEntryPage.tsx:899-905).
  let environmentInstrumentId = record.environmentInstrumentId ?? '';
  const instrumentCell = cellFor({ kind: 'envInstrument' });
  if (instrumentCell) {
    environmentInstrumentId = instrumentCell.text;
    if (instrumentCell.text !== '' && !input.temperatureInstruments.some((eq) => eq.id === instrumentCell.text)) {
      notAllowed(instrumentCell, `the temperature instrument "${instrumentCell.text}" is not in the temperature instrument list now — pick one from the list.`);
    }
  }

  // Record standards: the whole map, "" clears one pick (RecordEntryPage.tsx:915-921).
  const recordStandardIds: Record<string, string> = { ...(record.recordStandardIds ?? {}) };
  for (const entry of template.recordStandards ?? []) {
    const cell = cellFor({ kind: 'recordStandard', id: entry.id });
    if (!cell) continue;
    recordStandardIds[entry.id] = cell.text;
    if (cell.text === '') continue;
    const allowed = new Set(entry.categories);
    const equipment = input.recordStandardEquipment.find((eq) => eq.id === cell.text);
    if (!equipment || !allowed.has(equipment.category)) {
      notAllowed(cell, `the standard "${cell.text}" is not in the ${entry.label} list now (X7) — pick one from the list.`);
    }
  }

  // Record reporting unit: only a template without directions has its box.
  // A blank box cannot be written: updateDraftRecord skips undefined and does
  // not take "" (owner ruling 2026-12-08: refuse).
  let reportUnit: ForceUnit | undefined = record.reportUnit;
  const reportUnitCell = cellFor({ kind: 'reportUnit' });
  if (reportUnitCell) {
    if (reportUnitCell.text === '') {
      if ((record.reportUnit ?? '') !== '') {
        refuse(
          'REPORT_UNIT_CLEARED',
          `${cellRef(reportUnitCell)}: the Reporting unit was cleared, and LIMS cannot clear a saved reporting unit — pick a unit, or export again.`,
          reportUnitCell,
        );
      }
    } else if (!(FORCE_UNITS as readonly string[]).includes(reportUnitCell.text)) {
      notAllowed(reportUnitCell, `the reporting unit "${reportUnitCell.text}" is not one LIMS knows — pick one from the list.`);
    } else {
      reportUnit = reportUnitCell.text as ForceUnit;
    }
  }

  // Column units: the whole map, a cleared unit's key deleted (RecordEntryPage.tsx:946-964).
  const columnUnits: Record<string, string> = { ...(record.columnUnits ?? {}) };
  for (const { key, column } of findSelectableUnitColumns(template)) {
    const cell = cellFor({ kind: 'columnUnit', key });
    if (!cell) continue;
    if (cell.text === '') {
      delete columnUnits[key];
    } else if (!(column.unitChoices ?? []).includes(cell.text)) {
      notAllowed(cell, `the unit "${cell.text}" is not a choice of column "${column.label || column.id}" — pick one from the list.`);
    } else {
      columnUnits[key] = cell.text;
    }
  }

  // Grid rows (Task 1a rule), every empty row dropped wherever it is (X15).
  const standardKeys = new Set(input.standardOptions.map((option) => option.key));
  const columnByKey = new Map(wantColumns.map((column) => [column.key, column]));
  const gridRows = (grid: ExcelFileGrid): RecordRow[] => {
    const rows: RecordRow[] = [];
    for (const cells of grid.rows) {
      const row: RecordRow = {};
      for (const cell of cells) {
        const at = { sheet: grid.sheet, cell: cell.cell };
        const spec = columnByKey.get(cell.key) as ExpectedGridColumn;
        const label = spec.column.label || spec.column.id;
        if (cell.text === '') {
          row[cell.key] = null;
          continue;
        }
        if (spec.type === 'standard') {
          // The page stores the composite key of a known option, else null (recordingGridDocument.ts:812-815).
          if (!standardKeys.has(cell.text)) {
            refuse('VALUE_NOT_ALLOWED', `${cellRef(at)}: the standard "${cell.text}" is not in the standard list now — pick one from the list.`, at);
          }
          row[cell.key] = cell.text;
          continue;
        }
        if (spec.type === 'selection' && !(spec.column.choices ?? []).includes(cell.text)) {
          refuse('VALUE_NOT_ALLOWED', `${cellRef(at)}: "${cell.text}" is not a choice of column "${label}" — pick one from the list.`, at);
          continue;
        }
        if (spec.type === 'number' && parseFiniteNumber(cell.text) === null && !isBlank(cell.text)) {
          refuse('VALUE_NOT_NUMBER', `${cellRef(at)}: "${cell.text}" in column "${label}" is not a number.`, at);
          continue;
        }
        const value = pageGridValue(cell.text);
        if (!value.ok) {
          refuse('VALUE_UNCLEAR', `${cellRef(at)}: ${value.reason}.`, at);
          continue;
        }
        row[cell.key] = value.value;
      }
      rows.push(row);
    }
    return rows.filter((row) => !isRowEmpty(template, row));
  };

  // Directions: the page keeps every direction's data in the map, ticked or
  // not (F4, RecordEntryPage.tsx:871-879), and keys the template does not list
  // (latestDirections spreads the map, :826-832). A box the file does not have
  // (the template hides it) keeps the Draft's value; a cleared box is left out
  // (handleDirectionPatch, :841-846).
  let rows: RecordRow[] = record.rows ?? [];
  let directionsUpdate: Record<string, RecordDirectionData> | undefined = record.directions;
  if (!hasDirections) {
    const grid = gridByDir.get(null);
    if (grid) rows = gridRows(grid);
  } else {
    const next: Record<string, RecordDirectionData> = { ...(record.directions ?? {}) };
    for (const direction of directions) {
      const data: RecordDirectionData = { ...(record.directions?.[direction.id] ?? { rows: [] }) };
      const grid = gridByDir.get(direction.id);
      data.rows = grid ? gridRows(grid) : (data.rows ?? []);
      const unitCell = cellFor({ kind: 'dirReportUnit', dir: direction.id });
      if (unitCell) {
        if (unitCell.text === '') delete data.reportUnit;
        else if (!(FORCE_UNITS as readonly string[]).includes(unitCell.text)) {
          notAllowed(unitCell, `the reporting unit "${unitCell.text}" is not one LIMS knows — pick one from the list.`);
        } else data.reportUnit = unitCell.text as ForceUnit;
      }
      const textBox = (target: ExcelInputTarget, field: 'uucResolution' | 'uucUnit' | 'remark') => {
        const cell = cellFor(target);
        if (!cell) return;
        if (isBlank(cell.text)) delete data[field];
        else data[field] = cell.text;
      };
      textBox({ kind: 'dirUucResolution', dir: direction.id }, 'uucResolution');
      textBox({ kind: 'dirUucUnit', dir: direction.id }, 'uucUnit');
      textBox({ kind: 'dirRemark', dir: direction.id }, 'remark');
      const directionInputs = template.directionInputs ?? [];
      if (directionInputs.length > 0) {
        const inputs: Record<string, string> = { ...(data.inputs ?? {}) };
        for (const field of directionInputs) {
          const cell = cellFor({ kind: 'dirInput', dir: direction.id, id: field.id });
          if (!cell) continue;
          if (isBlank(cell.text)) {
            delete inputs[field.id];
          } else {
            if (parseFiniteNumber(cell.text) === null) notNumber(cell, `"${field.label?.trim() || field.id}"`);
            inputs[field.id] = cell.text; // kept as typed (types/index.ts:1390-1396)
          }
        }
        if (Object.keys(inputs).length > 0) data.inputs = inputs;
        else delete data.inputs;
      }
      next[direction.id] = data;
    }
    directionsUpdate = next;
  }

  const result: ExcelImportCheckResult = { refusals, differences, performedBy, recordRemark };
  if (refusals.length === 0) {
    result.draftUpdate = {
      environment,
      rows,
      reportUnit,
      columnUnits,
      recordInputs,
      directions: directionsUpdate,
      environmentInstrumentId,
      recordStandardIds,
    };
  }
  return result;
}
