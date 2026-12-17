/**
 * Phase 97B — the Follow-up page's "All calibrated" tab as a formatted Excel
 * workbook (one sheet, "All calibrated").
 *
 * Pure: no React, no Firestore, no DOM, no clock. Rows are written in the order
 * given (the caller passes exactly the rows the table shows, filtered and sorted).
 * Where the screen shows '—' the cell is empty.
 */

import ExcelJS from 'exceljs';
import type {
  CalibratedFilter,
  CalibratedInstrumentRow,
  CalibratedSortKey,
  SortDirection,
} from '../calibratedInstrumentsView';
import { addListSheet, type ListColumn } from './listWorkbook';

export const CALIBRATED_SHEET_NAME = 'All calibrated';
export const CALIBRATED_LIST_NAME = 'All calibrated instruments';
export const NOT_LINKED_TEXT = 'Not linked to a customer';
export const NO_CALIBRATION_DATE_TEXT = 'No calibration date';
export const REGISTER_NOT_AVAILABLE_LINE =
  'Machine name not available (the instrument register could not be loaded)';

/** The 14 on-screen columns, in screen order, plus "Open job" (R1). */
export const CALIBRATED_COLUMNS: ListColumn[] = [
  { header: 'Customer code', key: 'customerCode', width: 16, kind: 'text' },
  { header: 'Customer name', key: 'customerName', width: 36, kind: 'text' },
  { header: 'Calibration type', key: 'calibrationType', width: 18, kind: 'text' },
  { header: 'Machine name', key: 'machineName', width: 24, kind: 'text' },
  { header: 'Manufacturer', key: 'manufacturer', width: 18, kind: 'text' },
  { header: 'Model', key: 'model', width: 16, kind: 'text' },
  { header: 'Serial No.', key: 'serialNumber', width: 16, kind: 'text' },
  { header: 'Certificate No.', key: 'certificateNumber', width: 18, kind: 'text' },
  { header: 'Calibration date', key: 'calibrationDate', width: 14, kind: 'date' },
  { header: 'Next due', key: 'dueDate', width: 12, kind: 'date' },
  { header: 'Contact person', key: 'contact', width: 22, kind: 'text' },
  { header: 'Contact phone', key: 'phone', width: 16, kind: 'text' },
  { header: 'Email', key: 'email', width: 26, kind: 'text' },
  { header: 'Job', key: 'jobId', width: 16, kind: 'text' },
  { header: 'Open job', key: 'openJob', width: 22, kind: 'text' },
];

const MONTH = /^\d{4}-\d{2}$/;

/**
 * The filters in force, joined with ' · '; '' when none. Each part is written
 * only when filterCalibratedRows would apply it (trimmed text; a month only
 * when it is 'YYYY-MM').
 */
export function calibratedFilterText(filter: CalibratedFilter): string {
  const parts: string[] = [];
  const search = filter.search.trim();
  const customerCode = filter.customerCode.trim();
  const calibrationType = filter.calibrationType.trim();
  const dueFrom = filter.dueFrom.trim();
  const dueTo = filter.dueTo.trim();
  if (search) parts.push(`Search "${search}"`);
  if (customerCode) parts.push(`Customer ${customerCode}`);
  if (calibrationType) parts.push(`Type ${calibrationType}`);
  if (MONTH.test(dueFrom)) parts.push(`Due from ${dueFrom}`);
  if (MONTH.test(dueTo)) parts.push(`Due to ${dueTo}`);
  return parts.join(' · ');
}

/** The table's order in words (sortCalibratedRows keeps no-date rows last in both directions). */
export function calibratedOrderLine(sortKey: CalibratedSortKey, direction: SortDirection): string {
  const order =
    sortKey === 'calibrationDate'
      ? `Calibration date, ${direction === 'desc' ? 'newest' : 'oldest'} first`
      : `Next due, ${direction === 'asc' ? 'soonest' : 'latest'} first`;
  return `Order: ${order}; rows with no calibration date last`;
}

export interface CalibratedWorkbookInput {
  /** The rows exactly as the table shows them (filtered, sorted). */
  rows: CalibratedInstrumentRow[];
  /** The instrument register failed to load: Machine name is left empty. */
  registerFailed: boolean;
  /**
   * Finished title lines: buildTitleLines(...) + [calibratedOrderLine(...)]
   * + (registerFailed ? [REGISTER_NOT_AVAILABLE_LINE] : []).
   */
  title: string[];
}

export function buildCalibratedWorkbook(input: CalibratedWorkbookInput): ExcelJS.Workbook {
  const { rows, registerFailed, title } = input;
  const workbook = new ExcelJS.Workbook();

  const sheetRows = rows.map((r) => ({
    customerCode: r.customerCode || NOT_LINKED_TEXT,
    customerName: r.customerName,
    calibrationType: r.calibrationType,
    machineName: registerFailed ? '' : r.machineName,
    manufacturer: r.manufacturer,
    model: r.model,
    serialNumber: r.serialNumber,
    certificateNumber: r.certificateNumber,
    // A 'date' cell writes text that is not a date unchanged.
    calibrationDate: r.noDate ? NO_CALIBRATION_DATE_TEXT : r.calibrationDate,
    dueDate: r.dueDate,
    contact: r.contact,
    phone: r.phone,
    email: r.email,
    jobId: r.jobId,
    openJob: r.openJob ? `${r.openJob.jobId} (${r.openJob.status})` : '',
  }));

  addListSheet(workbook, {
    sheetName: CALIBRATED_SHEET_NAME,
    titleLines: [...title],
    columns: CALIBRATED_COLUMNS,
    rows: sheetRows,
  });

  return workbook;
}
