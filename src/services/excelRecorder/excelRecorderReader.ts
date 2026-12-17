/**
 * excelRecorderReader.ts
 *
 * Phase 95C Task 1b: reads an Excel Recorder file (made by
 * excelRecorderWorkbook.ts, 95B) back into plain data. It reads the cells the
 * file's own `_meta` cellMap names — it never re-derives the layout — and
 * turns every dropdown label back into the value LIMS stores through the
 * file's own "Lists" sheet. Nothing is converted to Draft types here; that is
 * the import check's job (excelRecorderImportCheck.ts).
 *
 * Pure: exceljs and types only. No Firestore, no React, no clock. It never
 * throws for a bad file: every problem is returned, all of them at once.
 */

import ExcelJS from 'exceljs';
import type { RecordContextSnapshot } from '../../types';
import {
  EXCEL_RECORDER_FORMAT,
  EXCEL_RECORDER_FORMAT_VERSION,
  LISTS_SHEET,
  META_SHEET,
  type ExcelCellMap,
  type ExcelGridColumn,
  type ExcelInputTarget,
  type ExcelListInfo,
} from './excelRecorderWorkbook';

// ── Result types ─────────────────────────────────────────────────────────────

export type ExcelReadProblemCode =
  /** The bytes are not a workbook exceljs can load. */
  | 'NOT_XLSX'
  /** No `_meta` sheet: not an Excel Recorder file. */
  | 'NO_META_SHEET'
  /** A required `_meta` key is missing, or one key is there twice. */
  | 'META_KEY_MISSING'
  | 'META_KEY_DUPLICATE'
  /** `format` is not LIMS-EXCEL-RECORDER. */
  | 'WRONG_FORMAT'
  /** `formatVersion` is not "1". */
  | 'WRONG_FORMAT_VERSION'
  /** `context`, `cellMap` or `lists` is not valid JSON or not the expected shape. */
  | 'BAD_META_JSON'
  /** A sheet the cellMap names, or "Lists", is not in the file. */
  | 'SHEET_MISSING'
  /** A cell address in the cellMap is not a valid A1 address. */
  | 'BAD_CELL_ADDRESS'
  /** A list range is not valid, or a cellMap list is not one of the `_meta` lists' label ranges. */
  | 'BAD_LIST_RANGE'
  /** A cell holds a formula, a date, a true/false, an error value or another non-text value (C3). */
  | 'CELL_VALUE'
  /** A dropdown cell holds a label that is not in its list (C3). */
  | 'LABEL_NOT_IN_LIST';

export interface ExcelReadProblem {
  code: ExcelReadProblemCode;
  /** English; names "<sheet>!<cell>" when there is one. */
  message: string;
  sheet?: string;
  cell?: string;
}

/** Every `_meta` key, as text, with `context`, `cellMap` and `lists` parsed. */
export interface ExcelRecorderMeta {
  format: string;
  formatVersion: string;
  exportId: string;
  recordId: string;
  jobId: string;
  itemId: string;
  templateId: string;
  /** As written: text, e.g. "4". */
  templateVersion: string;
  exportedAt: string;
  exportedBy: string;
  exportedByName: string;
  draftFingerprint: string;
  /** `{ job, item }` as written at export (buildContextSnapshot, no capturedAt). */
  context: { job: RecordContextSnapshot['job']; item: RecordContextSnapshot['item'] };
  cellMap: ExcelCellMap;
  lists: ExcelListInfo[];
}

/** One input cell outside a grid, read. */
export interface ExcelFileInput {
  sheet: string;
  cell: string;
  target: ExcelInputTarget;
  /** The cell's text; for a dropdown, the VALUE LIMS stores (the label already looked up). */
  text: string;
}

/** One grid body cell, read. */
export interface ExcelFileGridCell {
  cell: string;
  key: string;
  type: ExcelGridColumn['type'];
  /** The cell's text; for a dropdown (selection, standard), the VALUE LIMS stores. */
  text: string;
}

export interface ExcelFileGrid {
  sheet: string;
  /** The direction id, null for a template without directions. */
  dir: string | null;
  /** Body rows in order, firstRow .. firstRow + rowCount - 1; each row's cells in cellMap column order. */
  rows: ExcelFileGridCell[][];
}

export interface ExcelRecorderFile {
  meta: ExcelRecorderMeta;
  inputs: ExcelFileInput[];
  grids: ExcelFileGrid[];
}

export type ExcelRecorderReadResult =
  | { ok: true; file: ExcelRecorderFile }
  | { ok: false; problems: ExcelReadProblem[] };

// ── Constants ────────────────────────────────────────────────────────────────

/** Every key the 95B builder writes into `_meta` (excelRecorderWorkbook.ts:800-816). */
export const EXCEL_RECORDER_META_KEYS = [
  'format',
  'formatVersion',
  'exportId',
  'recordId',
  'jobId',
  'itemId',
  'templateId',
  'templateVersion',
  'exportedAt',
  'exportedBy',
  'exportedByName',
  'draftFingerprint',
  'context',
  'cellMap',
  'lists',
] as const;

const CONTEXT_JOB_KEYS = [
  'jobId', 'title', 'customerName', 'customerAddress', 'customerContact', 'customerEmail', 'customerPhone',
  'assignedStaff', 'receivedDate',
] as const;

const CONTEXT_ITEM_KEYS = [
  'name', 'manufacturer', 'model', 'serialNumber', 'assetTag', 'accessories', 'machineLocation', 'resolution', 'unit',
  'certificateNumber', 'calibrationDate', 'calibrationMethods',
] as const;

const GRID_TYPES: ReadonlyArray<ExcelGridColumn['type']> = ['text', 'number', 'selection', 'standard'];

/** Excel's last column (XFD = 16384) and row. */
const MAX_COLUMN = 16384;
const MAX_ROW = 1048576;

// ── Small helpers ────────────────────────────────────────────────────────────

function columnNumber(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

/** A plain A1 address (no $, no sheet) inside Excel's grid. */
export function isValidA1(address: unknown): address is string {
  if (typeof address !== 'string') return false;
  const m = /^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(address);
  if (!m) return false;
  return columnNumber(m[1]) <= MAX_COLUMN && Number(m[2]) <= MAX_ROW;
}

interface ParsedRange {
  sheet: string;
  col: string;
  firstRow: number;
  lastRow: number;
}

/** A one-column absolute range as the builder writes it: `'Lists'!$A$2:$A$9`. */
function parseListRange(range: unknown): ParsedRange | null {
  if (typeof range !== 'string') return null;
  const m = /^'([^']+)'!\$([A-Z]{1,3})\$([1-9]\d{0,6}):\$([A-Z]{1,3})\$([1-9]\d{0,6})$/.exec(range);
  if (!m) return null;
  const firstRow = Number(m[3]);
  const lastRow = Number(m[5]);
  if (m[2] !== m[4] || firstRow > lastRow || lastRow > MAX_ROW || columnNumber(m[2]) > MAX_COLUMN) return null;
  return { sheet: m[1], col: m[2], firstRow, lastRow };
}

type CellTextResult = { ok: true; text: string } | { ok: false; reason: string };

/**
 * A cell's content as TEXT (the file's cells are text cells): a string as is;
 * rich text joined; a number — Excel turned the text cell into a number —
 * String(n); empty ''. Anything else is not read (C3): a formula, a date, a
 * true/false, an error value, a hyperlink or any other value.
 */
export function readCellText(cell: ExcelJS.Cell): CellTextResult {
  const value = cell.value as unknown;
  if (value === null || value === undefined) return { ok: true, text: '' };
  if (typeof value === 'string') return { ok: true, text: value };
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { ok: true, text: String(value) } : { ok: false, reason: 'holds a number that is not finite' };
  }
  if (typeof value === 'boolean') return { ok: false, reason: 'holds a TRUE/FALSE value, not text' };
  if (value instanceof Date) return { ok: false, reason: 'holds a date value, not text — type the value as text' };
  if (typeof value === 'object') {
    const v = value as Record<string, unknown>;
    if ('formula' in v || 'sharedFormula' in v) return { ok: false, reason: 'holds a formula — type the value itself' };
    if ('error' in v) return { ok: false, reason: `holds an error value (${String(v.error)})` };
    if (Array.isArray(v.richText)) {
      const parts = v.richText as Array<{ text?: unknown }>;
      if (parts.every((part) => typeof part?.text === 'string')) {
        return { ok: true, text: parts.map((part) => part.text as string).join('') };
      }
      return { ok: false, reason: 'holds rich text that cannot be read' };
    }
    if ('hyperlink' in v) return { ok: false, reason: 'holds a hyperlink, not text' };
  }
  return { ok: false, reason: 'holds a value that is not text' };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** True when `target` is one of the 16 ExcelInputTarget shapes, with every field it needs. */
function isInputTarget(target: unknown): target is ExcelInputTarget {
  if (!isRecord(target) || !isString(target.kind)) return false;
  switch (target.kind) {
    case 'performedBy':
    case 'calibrationDate':
    case 'uucResolution':
    case 'uucUnit':
    case 'remark':
    case 'envInstrument':
    case 'reportUnit':
      return true;
    case 'recordInput':
    case 'recordStandard':
      return isString(target.id) && target.id !== '';
    case 'envTemperature':
      return typeof target.roundIndex === 'number' && Number.isInteger(target.roundIndex) && target.roundIndex >= 1;
    case 'columnUnit':
      return isString(target.key) && target.key !== '';
    case 'dirReportUnit':
    case 'dirUucResolution':
    case 'dirUucUnit':
    case 'dirRemark':
      return isString(target.dir) && target.dir !== '';
    case 'dirInput':
      return isString(target.dir) && target.dir !== '' && isString(target.id) && target.id !== '';
    default:
      return false;
  }
}

function shapeOfContext(value: unknown): ExcelRecorderMeta['context'] | null {
  if (!isRecord(value) || !isRecord(value.job) || !isRecord(value.item)) return null;
  const job = value.job;
  const item = value.item;
  if (!CONTEXT_JOB_KEYS.every((key) => isString(job[key]))) return null;
  if (!CONTEXT_ITEM_KEYS.every((key) => isString(item[key]))) return null;
  const pick = <K extends string>(source: Record<string, unknown>, keys: readonly K[]) =>
    Object.fromEntries(keys.map((key) => [key, source[key] as string])) as Record<K, string>;
  return {
    job: pick(job, CONTEXT_JOB_KEYS) as ExcelRecorderMeta['context']['job'],
    item: pick(item, CONTEXT_ITEM_KEYS) as ExcelRecorderMeta['context']['item'],
  };
}

function shapeOfCellMap(value: unknown): ExcelCellMap | null {
  if (!isRecord(value) || !Array.isArray(value.inputs) || !Array.isArray(value.grids)) return null;
  for (const input of value.inputs) {
    if (!isRecord(input) || !isString(input.sheet) || !isString(input.cell) || !isInputTarget(input.target)) return null;
    if (input.list !== undefined && !isString(input.list)) return null;
  }
  for (const grid of value.grids) {
    if (!isRecord(grid) || !isString(grid.sheet) || !(grid.dir === null || isString(grid.dir))) return null;
    if (!isNonNegativeInteger(grid.firstRow) || grid.firstRow < 1 || !isNonNegativeInteger(grid.rowCount)) return null;
    if (!Array.isArray(grid.columns)) return null;
    for (const column of grid.columns) {
      if (!isRecord(column) || !isString(column.key) || !isString(column.col)) return null;
      if (!GRID_TYPES.includes(column.type as ExcelGridColumn['type'])) return null;
      if (column.list !== undefined && !isString(column.list)) return null;
    }
  }
  return value as unknown as ExcelCellMap;
}

function shapeOfLists(value: unknown): ExcelListInfo[] | null {
  if (!Array.isArray(value)) return null;
  for (const entry of value) {
    if (!isRecord(entry) || !isString(entry.name) || !isString(entry.labels) || !isString(entry.values)) return null;
  }
  return value as ExcelListInfo[];
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

// ── The reader ───────────────────────────────────────────────────────────────

/**
 * Reads an Excel Recorder file. `{ ok: false, problems }` lists every format
 * problem (stops after the format checks when the file cannot be mapped) or,
 * once the file is mapped, every cell that cannot be read (C3).
 */
export async function readExcelRecorderWorkbook(data: ArrayBuffer | Uint8Array): Promise<ExcelRecorderReadResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(data as ArrayBuffer);
  } catch {
    return { ok: false, problems: [{ code: 'NOT_XLSX', message: 'The file is not an Excel workbook (.xlsx) that can be opened.' }] };
  }

  // ── _meta ──────────────────────────────────────────────────────────────────
  const metaSheet = workbook.getWorksheet(META_SHEET);
  if (!metaSheet) {
    return {
      ok: false,
      problems: [{ code: 'NO_META_SHEET', message: `The file has no "${META_SHEET}" sheet: it is not an Excel Recorder file made by LIMS.` }],
    };
  }

  const problems: ExcelReadProblem[] = [];
  const rawMeta = new Map<string, string>();
  const duplicateKeys = new Set<string>();
  metaSheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const keyCell = row.getCell(1);
    const valueCell = row.getCell(2);
    const key = readCellText(keyCell);
    const value = readCellText(valueCell);
    if (!key.ok || !value.ok) {
      problems.push({
        code: 'CELL_VALUE',
        message: `${META_SHEET}!${!key.ok ? `A${rowNumber}` : `B${rowNumber}`}: ${!key.ok ? key.reason : (value as { reason: string }).reason}.`,
        sheet: META_SHEET,
        cell: !key.ok ? `A${rowNumber}` : `B${rowNumber}`,
      });
      return;
    }
    if (key.text === '') return;
    if (rawMeta.has(key.text)) duplicateKeys.add(key.text);
    else rawMeta.set(key.text, value.text);
  });
  if (problems.length > 0) return { ok: false, problems };

  for (const key of EXCEL_RECORDER_META_KEYS) {
    if (!rawMeta.has(key)) {
      problems.push({ code: 'META_KEY_MISSING', message: `The file's "${META_SHEET}" sheet has no "${key}" entry: the file is damaged.` });
    } else if (duplicateKeys.has(key)) {
      problems.push({ code: 'META_KEY_DUPLICATE', message: `The file's "${META_SHEET}" sheet has "${key}" twice: the file is damaged.` });
    }
  }
  if (problems.length > 0) return { ok: false, problems };

  const metaText = (key: (typeof EXCEL_RECORDER_META_KEYS)[number]) => rawMeta.get(key) as string;
  if (metaText('format') !== EXCEL_RECORDER_FORMAT) {
    problems.push({
      code: 'WRONG_FORMAT',
      message: `The file's format is "${metaText('format')}", not "${EXCEL_RECORDER_FORMAT}": it is not an Excel Recorder file made by LIMS.`,
    });
  }
  if (metaText('formatVersion') !== String(EXCEL_RECORDER_FORMAT_VERSION)) {
    problems.push({
      code: 'WRONG_FORMAT_VERSION',
      message: `The file's format version is "${metaText('formatVersion')}"; this LIMS reads version ${EXCEL_RECORDER_FORMAT_VERSION} only.`,
    });
  }

  const parsed: { context?: ExcelRecorderMeta['context']; cellMap?: ExcelCellMap; lists?: ExcelListInfo[] } = {};
  const jsonChecks: Array<['context' | 'cellMap' | 'lists', (value: unknown) => unknown]> = [
    ['context', shapeOfContext],
    ['cellMap', shapeOfCellMap],
    ['lists', shapeOfLists],
  ];
  for (const [key, shape] of jsonChecks) {
    const json = parseJson(metaText(key));
    const value = json.ok ? shape(json.value) : null;
    if (!json.ok || value === null) {
      problems.push({
        code: 'BAD_META_JSON',
        message: `The file's "${key}" entry is ${json.ok ? 'not the expected shape' : 'not valid JSON'}: the file is damaged.`,
      });
    } else {
      (parsed as Record<string, unknown>)[key] = value;
    }
  }
  if (problems.length > 0) return { ok: false, problems };

  const context = parsed.context as ExcelRecorderMeta['context'];
  const cellMap = parsed.cellMap as ExcelCellMap;
  const lists = parsed.lists as ExcelListInfo[];

  // ── Sheets, addresses, list ranges ─────────────────────────────────────────
  const listsSheet = workbook.getWorksheet(LISTS_SHEET);
  if (!listsSheet) {
    problems.push({ code: 'SHEET_MISSING', message: `The file has no "${LISTS_SHEET}" sheet: the file is damaged.` });
  }
  const sheetNames = new Set([...cellMap.inputs.map((input) => input.sheet), ...cellMap.grids.map((grid) => grid.sheet)]);
  for (const name of sheetNames) {
    if (!workbook.getWorksheet(name)) {
      problems.push({ code: 'SHEET_MISSING', message: `The file has no "${name}" sheet: the file is damaged.` });
    }
  }
  for (const input of cellMap.inputs) {
    if (!isValidA1(input.cell)) {
      problems.push({
        code: 'BAD_CELL_ADDRESS',
        message: `The file's cell map names "${String(input.cell)}" on sheet "${input.sheet}", which is not a cell address: the file is damaged.`,
        sheet: input.sheet,
      });
    }
  }
  for (const grid of cellMap.grids) {
    for (const column of grid.columns) {
      const lastRow = grid.firstRow + Math.max(grid.rowCount, 1) - 1;
      if (!isValidA1(`${column.col}${grid.firstRow}`) || !isValidA1(`${column.col}${lastRow}`)) {
        problems.push({
          code: 'BAD_CELL_ADDRESS',
          message: `The file's cell map names column "${column.col}" rows ${grid.firstRow}-${lastRow} on sheet "${grid.sheet}", which are not cell addresses: the file is damaged.`,
          sheet: grid.sheet,
        });
      }
    }
  }

  // Lists: each entry's ranges must be one column on "Lists", row for row.
  const listByLabels = new Map<string, Map<string, string>>();
  for (const list of lists) {
    const labels = parseListRange(list.labels);
    const values = parseListRange(list.values);
    if (
      !labels || !values || labels.sheet !== LISTS_SHEET || values.sheet !== LISTS_SHEET ||
      labels.firstRow !== values.firstRow || labels.lastRow !== values.lastRow || labels.col === values.col
    ) {
      problems.push({ code: 'BAD_LIST_RANGE', message: `The file's list "${list.name}" has a range that is not valid: the file is damaged.` });
      continue;
    }
    if (!listsSheet) continue;
    const map = new Map<string, string>();
    let damaged = false;
    for (let r = labels.firstRow; r <= labels.lastRow; r++) {
      const label = readCellText(listsSheet.getCell(`${labels.col}${r}`));
      const value = readCellText(listsSheet.getCell(`${values.col}${r}`));
      if (!label.ok || !value.ok) {
        damaged = true;
        break;
      }
      const key = label.text.trim();
      if (key === '') continue; // the one-cell range of an empty list
      if (map.has(key) && map.get(key) !== value.text) {
        damaged = true;
        break;
      }
      if (!map.has(key)) map.set(key, value.text);
    }
    if (damaged) {
      problems.push({ code: 'BAD_LIST_RANGE', message: `The file's list "${list.name}" cannot be read: the file is damaged.` });
      continue;
    }
    listByLabels.set(list.labels, map);
  }
  const knownListRanges = new Set(lists.map((list) => list.labels));
  const checkListRef = (list: string | undefined, sheet: string, where: string) => {
    if (list === undefined) return;
    if (!knownListRanges.has(list)) {
      problems.push({
        code: 'BAD_LIST_RANGE',
        message: `${where}: its dropdown list "${list}" is not one of the file's lists: the file is damaged.`,
        sheet,
      });
    }
  };
  for (const input of cellMap.inputs) checkListRef(input.list, input.sheet, `${input.sheet}!${input.cell}`);
  for (const grid of cellMap.grids) {
    for (const column of grid.columns) checkListRef(column.list, grid.sheet, `${grid.sheet} column ${column.col}`);
  }
  if (problems.length > 0) return { ok: false, problems };

  // ── Cells (C3: every bad cell is listed) ───────────────────────────────────
  const readOne = (sheetName: string, address: string, list: string | undefined): string | null => {
    const sheet = workbook.getWorksheet(sheetName) as ExcelJS.Worksheet;
    const result = readCellText(sheet.getCell(address));
    if (!result.ok) {
      problems.push({ code: 'CELL_VALUE', message: `${sheetName}!${address}: ${result.reason}.`, sheet: sheetName, cell: address });
      return null;
    }
    if (list === undefined || result.text === '') return result.text;
    const label = result.text.trim();
    if (label === '') return '';
    const stored = (listByLabels.get(list) as Map<string, string>).get(label);
    if (stored === undefined) {
      problems.push({
        code: 'LABEL_NOT_IN_LIST',
        message: `${sheetName}!${address}: "${result.text}" is not in the cell's dropdown list — pick a value from the list.`,
        sheet: sheetName,
        cell: address,
      });
      return null;
    }
    return stored;
  };

  const inputs: ExcelFileInput[] = [];
  for (const input of cellMap.inputs) {
    const text = readOne(input.sheet, input.cell, input.list);
    if (text !== null) inputs.push({ sheet: input.sheet, cell: input.cell, target: input.target, text });
  }

  const grids: ExcelFileGrid[] = [];
  for (const grid of cellMap.grids) {
    const rows: ExcelFileGridCell[][] = [];
    for (let i = 0; i < grid.rowCount; i++) {
      const rowNumber = grid.firstRow + i;
      const row: ExcelFileGridCell[] = [];
      for (const column of grid.columns) {
        const cell = `${column.col}${rowNumber}`;
        const text = readOne(grid.sheet, cell, column.list);
        if (text !== null) row.push({ cell, key: column.key, type: column.type, text });
      }
      rows.push(row);
    }
    grids.push({ sheet: grid.sheet, dir: grid.dir, rows });
  }
  if (problems.length > 0) return { ok: false, problems };

  return {
    ok: true,
    file: {
      meta: {
        format: metaText('format'),
        formatVersion: metaText('formatVersion'),
        exportId: metaText('exportId'),
        recordId: metaText('recordId'),
        jobId: metaText('jobId'),
        itemId: metaText('itemId'),
        templateId: metaText('templateId'),
        templateVersion: metaText('templateVersion'),
        exportedAt: metaText('exportedAt'),
        exportedBy: metaText('exportedBy'),
        exportedByName: metaText('exportedByName'),
        draftFingerprint: metaText('draftFingerprint'),
        context,
        cellMap,
        lists,
      },
      inputs,
      grids,
    },
  };
}
