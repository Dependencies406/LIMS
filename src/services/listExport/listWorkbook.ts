/**
 * Phase 97A — shared helpers for the list exports (Customers, Jobs).
 *
 * Pure: no React, no Firestore, no DOM and no clock (every date is passed in).
 * Styling follows documentIndexExcelExportService.ts: bold white header on
 * FF4472C4, centred and wrapped, frozen at the header row, autoFilter over the
 * header row, thin borders on the table cells.
 *
 * Sheet layout: the title lines on rows 1..n (the first one bold), one blank row,
 * the header row, then the data rows.
 */

import type ExcelJS from 'exceljs';
import { isIsoCalendarDate } from '../../utils/jobCompletion';

export type ListColumnKind = 'text' | 'number' | 'date';

export interface ListColumn {
  header: string;
  key: string;
  width: number;
  kind: ListColumnKind;
}

export interface ListSheetInput {
  sheetName: string;
  titleLines: string[];
  columns: ListColumn[];
  rows: Record<string, unknown>[];
}

export const HEADER_FILL_ARGB = 'FF4472C4';
export const HEADER_FONT_ARGB = 'FFFFFFFF';
export const DATE_NUM_FMT = 'dd/mm/yyyy';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin' },
  left: { style: 'thin' },
  bottom: { style: 'thin' },
  right: { style: 'thin' },
};

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));

/**
 * The Excel date for a value, or null when it is not a valid date.
 * - 'yyyy-mm-dd' text (a real calendar day) → that day.
 * - a Date → its LOCAL calendar day (getFullYear / getMonth / getDate).
 * The result is UTC midnight of that day, so Excel shows the same calendar day on any PC.
 */
export function toExcelDate(value: unknown): Date | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  }
  if (typeof value === 'string' && isIsoCalendarDate(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  return null;
}

/** The value written into a cell of the given kind (and whether it gets the date format). */
export function cellValueFor(kind: ListColumnKind, value: unknown): { value: ExcelJS.CellValue; isDate: boolean } {
  if (kind === 'number') {
    if (value === null || value === undefined) return { value: null, isDate: false };
    if (typeof value === 'number') return { value, isDate: false };
    return { value: String(value), isDate: false };
  }
  if (kind === 'date') {
    if (value === null || value === undefined) return { value: '', isDate: false };
    const date = toExcelDate(value);
    if (date) return { value: date, isDate: true };
    // Not a valid date: written as plain text, unchanged (never dropped, never guessed).
    return { value: typeof value === 'string' ? value : String(value), isDate: false };
  }
  if (value === null || value === undefined) return { value: '', isDate: false };
  return { value: typeof value === 'string' ? value : String(value), isDate: false };
}

/** Writes the title lines (first one bold) starting at `startRow`; returns the next free row. */
export function writeTitleLines(sheet: ExcelJS.Worksheet, titleLines: string[], startRow = 1): number {
  titleLines.forEach((line, i) => {
    const cell = sheet.getCell(startRow + i, 1);
    cell.value = line;
    if (i === 0) cell.font = { bold: true, size: 13 };
  });
  return startRow + titleLines.length;
}

/** Styles one header cell like documentIndexExcelExportService.ts. */
export function styleHeaderCell(cell: ExcelJS.Cell): void {
  cell.font = { bold: true, size: 11, color: { argb: HEADER_FONT_ARGB } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL_ARGB } };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = THIN_BORDER;
}

/** Writes one data cell of the given kind, with a thin border. */
export function writeDataCell(cell: ExcelJS.Cell, kind: ListColumnKind, value: unknown): void {
  const out = cellValueFor(kind, value);
  cell.value = out.value;
  if (out.isDate) cell.numFmt = DATE_NUM_FMT;
  cell.alignment = kind === 'text' ? { vertical: 'top', wrapText: true } : { vertical: 'top' };
  cell.border = THIN_BORDER;
}

/**
 * Adds one formatted list sheet. Returns the sheet and the header row number.
 */
export function addListSheet(
  workbook: ExcelJS.Workbook,
  input: ListSheetInput
): { sheet: ExcelJS.Worksheet; headerRow: number } {
  const { sheetName, titleLines, columns, rows } = input;
  const sheet = workbook.addWorksheet(sheetName);

  const headerRow = writeTitleLines(sheet, titleLines) + 1; // one blank row after the title block

  columns.forEach((col, i) => {
    sheet.getColumn(i + 1).width = col.width;
    const cell = sheet.getCell(headerRow, i + 1);
    cell.value = col.header;
    styleHeaderCell(cell);
  });
  sheet.getRow(headerRow).height = 22;

  rows.forEach((row, r) => {
    const rowNumber = headerRow + 1 + r;
    columns.forEach((col, c) => {
      writeDataCell(sheet.getCell(rowNumber, c + 1), col.kind, row[col.key]);
    });
  });

  sheet.views = [{ state: 'frozen', ySplit: headerRow }];
  if (columns.length > 0) {
    sheet.autoFilter = {
      from: { row: headerRow, column: 1 },
      to: { row: headerRow, column: columns.length },
    };
  }

  return { sheet, headerRow };
}

/** "dd/mm/yyyy HH:mm" in local time. */
export function formatLocalDateTime(d: Date): string {
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export interface TitleLinesInput {
  companyName: string | null | undefined;
  listName: string;
  exportedAt: Date;
  exportedBy: string;
  /** '' / undefined when nothing is applied (shown as "none"). */
  filterText?: string;
  /** Omit for a sheet that is not a list of rows (the Jobs Summary): the "Rows" line is then left out. */
  rowCount?: number;
}

/** The title block that says where the data came from. */
export function buildTitleLines(input: TitleLinesInput): string[] {
  const lines = [
    input.companyName ?? '',
    `${input.listName} — exported ${formatLocalDateTime(input.exportedAt)}`,
    `Exported by: ${input.exportedBy}`,
    `Filter: ${input.filterText ? input.filterText : 'none'}`,
  ];
  if (input.rowCount !== undefined) lines.push(`Rows: ${input.rowCount}`);
  return lines;
}

/** `LIMS_<listName>_<yyyy-mm-dd>.xlsx` (local date). */
export function exportFileName(listName: string, date: Date): string {
  return `LIMS_${listName}_${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}.xlsx`;
}
