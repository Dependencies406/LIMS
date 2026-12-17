/**
 * Phase 97B Task 1 — "All calibrated" and Staff logs workbooks.
 *
 * Every workbook is written with writeBuffer() and loaded into a NEW ExcelJS.Workbook
 * before any assertion, so the checks are on what Excel would open (as in 97A).
 */
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import type { Job, JobActionLog, User } from '../../types';
import type { CalibratedInstrumentRow } from '../calibratedInstrumentsView';
import { EMPTY_CALIBRATED_FILTER } from '../calibratedInstrumentsView';
import { buildTitleLines, DATE_NUM_FMT } from '../listExport/listWorkbook';
import {
  buildCalibratedWorkbook,
  CALIBRATED_SHEET_NAME,
  calibratedFilterText,
  calibratedOrderLine,
  NO_CALIBRATION_DATE_TEXT,
  NOT_LINKED_TEXT,
  REGISTER_NOT_AVAILABLE_LINE,
} from '../listExport/calibratedWorkbook';
import {
  buildStaffLogsWorkbook,
  JOBS_NOT_AVAILABLE_LINE,
  STAFF_LOGS_SHEET_NAME,
  staffLogsFileName,
  staffLogsNotes,
  USERS_NOT_AVAILABLE_LINE,
} from '../listExport/staffLogsWorkbook';

// ── Helpers ──────────────────────────────────────────────────────────────────

const roundTrip = async (workbook: ExcelJS.Workbook): Promise<ExcelJS.Workbook> => {
  const buffer = await workbook.xlsx.writeBuffer();
  const loaded = new ExcelJS.Workbook();
  await loaded.xlsx.load(buffer as ArrayBuffer);
  return loaded;
};

const text = (v: ExcelJS.CellValue): unknown => (v === undefined ? null : v);

/** Values of one row, columns 1..n (null for an empty cell). */
const rowValues = (sheet: ExcelJS.Worksheet, row: number, n: number): unknown[] =>
  Array.from({ length: n }, (_, i) => text(sheet.getCell(row, i + 1).value));

/** An empty cell reads back as null or '' depending on how it was stored. */
const isEmptyCell = (v: unknown): boolean => v === null || v === '';

const EXPORTED_AT = new Date(2026, 11, 11, 9, 5); // local 11/12/2026 09:05
const THAI = 'บริษัท ทดสอบ จำกัด';

// ── All calibrated ───────────────────────────────────────────────────────────

const CAL_HEADERS = [
  'Customer code',
  'Customer name',
  'Calibration type',
  'Machine name',
  'Manufacturer',
  'Model',
  'Serial No.',
  'Certificate No.',
  'Calibration date',
  'Next due',
  'Contact person',
  'Contact phone',
  'Email',
  'Job',
  'Open job',
];

const calRow = (over: Partial<CalibratedInstrumentRow>): CalibratedInstrumentRow => ({
  key: 'k',
  customerCode: 'C1',
  customerName: 'Customer One',
  calibrationType: 'Force',
  machineName: 'UTM Alpha',
  manufacturer: 'Acme',
  model: 'M1',
  serialNumber: 'S1',
  certificateNumber: 'CERT-1',
  calibrationDate: '2026-01-31',
  dueDate: '2027-01-31',
  contact: 'Khun Somchai',
  phone: '081-234-5678',
  email: 'one@example.com',
  jobDocId: 'doc-1',
  jobId: 'SCS-CAL-26001',
  openJob: null,
  noDate: false,
  ...over,
});

const CAL_ROWS: CalibratedInstrumentRow[] = [
  calRow({ key: 'a', customerName: THAI }),
  calRow({
    key: 'b',
    customerCode: '',
    customerName: 'Walk-in',
    serialNumber: 'S2',
    calibrationDate: '2025-06-15',
    dueDate: '2026-06-15',
    jobId: 'SCS-CAL-25002',
    openJob: { jobDocId: 'doc-h', jobId: 'SCS-CAL-26099', status: 'Halt' },
  }),
  calRow({
    key: 'c',
    serialNumber: 'N1',
    calibrationDate: '',
    dueDate: '',
    noDate: true,
    jobId: 'SCS-CAL-26003',
  }),
];

const calTitle = (registerFailed: boolean): string[] => [
  ...buildTitleLines({
    companyName: THAI,
    listName: 'All calibrated instruments',
    exportedAt: EXPORTED_AT,
    exportedBy: 'Somchai Dee',
    filterText: 'Type Force',
    rowCount: CAL_ROWS.length,
  }),
  calibratedOrderLine('calibrationDate', 'desc'),
  ...(registerFailed ? [REGISTER_NOT_AVAILABLE_LINE] : []),
];

describe('All calibrated workbook', () => {
  it('sheet name, title lines with the order line and register note, headers in order', async () => {
    const wb = await roundTrip(
      buildCalibratedWorkbook({ rows: CAL_ROWS, registerFailed: true, title: calTitle(true) })
    );
    expect(wb.worksheets.map((s) => s.name)).toEqual([CALIBRATED_SHEET_NAME]);
    expect(CALIBRATED_SHEET_NAME).toBe('All calibrated');
    const sheet = wb.getWorksheet(CALIBRATED_SHEET_NAME)!;
    const titleLines = Array.from({ length: 7 }, (_, i) => sheet.getCell(i + 1, 1).value);
    expect(titleLines).toEqual([
      THAI,
      'All calibrated instruments — exported 11/12/2026 09:05',
      'Exported by: Somchai Dee',
      'Filter: Type Force',
      'Rows: 3',
      'Order: Calibration date, newest first; rows with no calibration date last',
      'Machine name not available (the instrument register could not be loaded)',
    ]);
    // one blank row, then the header row (row 9)
    expect(isEmptyCell(text(sheet.getCell(8, 1).value))).toBe(true);
    expect(rowValues(sheet, 9, 15)).toEqual(CAL_HEADERS);
    expect(isEmptyCell(text(sheet.getCell(9, 16).value))).toBe(true);
  });

  it('rows in the given order, Thai unchanged, dates as dates, unlinked / no-date / open job text', async () => {
    const wb = await roundTrip(
      buildCalibratedWorkbook({ rows: CAL_ROWS, registerFailed: false, title: calTitle(false) })
    );
    const sheet = wb.getWorksheet(CALIBRATED_SHEET_NAME)!;
    // 6 title lines (no register note) + blank → header at row 8, data rows 9..11
    expect(sheet.getCell(8, 1).value).toBe('Customer code');
    expect(sheet.getCell(9, 7).value).toBe('S1');
    expect(sheet.getCell(10, 7).value).toBe('S2');
    expect(sheet.getCell(11, 7).value).toBe('N1');
    expect(isEmptyCell(text(sheet.getCell(12, 7).value))).toBe(true); // exactly 3 data rows

    // Row 1: Thai customer name unchanged; machine name; dates read back as dates
    expect(sheet.getCell(9, 1).value).toBe('C1');
    expect(sheet.getCell(9, 2).value).toBe(THAI);
    expect(sheet.getCell(9, 4).value).toBe('UTM Alpha');
    const cal = sheet.getCell(9, 9);
    const due = sheet.getCell(9, 10);
    expect((cal.value as Date).getTime()).toBe(Date.UTC(2026, 0, 31));
    expect((due.value as Date).getTime()).toBe(Date.UTC(2027, 0, 31)); // shown 31/01/2027
    expect(due.numFmt).toBe(DATE_NUM_FMT);
    expect(DATE_NUM_FMT).toBe('dd/mm/yyyy');
    expect(sheet.getCell(9, 14).value).toBe('SCS-CAL-26001');
    expect(isEmptyCell(text(sheet.getCell(9, 15).value))).toBe(true); // no open job

    // Row 2: unlinked → text; open job "<jobId> (<status>)"
    expect(sheet.getCell(10, 1).value).toBe(NOT_LINKED_TEXT);
    expect(NOT_LINKED_TEXT).toBe('Not linked to a customer');
    expect(sheet.getCell(10, 2).value).toBe('Walk-in');
    expect(sheet.getCell(10, 15).value).toBe('SCS-CAL-26099 (Halt)');

    // Row 3: no-date → text, not a date; Next due empty
    expect(sheet.getCell(11, 9).value).toBe(NO_CALIBRATION_DATE_TEXT);
    expect(NO_CALIBRATION_DATE_TEXT).toBe('No calibration date');
    expect(sheet.getCell(11, 9).numFmt).not.toBe(DATE_NUM_FMT);
    expect(isEmptyCell(text(sheet.getCell(11, 10).value))).toBe(true);
  });

  it('registerFailed → Machine name empty on every row', async () => {
    const wb = await roundTrip(
      buildCalibratedWorkbook({ rows: CAL_ROWS, registerFailed: true, title: calTitle(true) })
    );
    const sheet = wb.getWorksheet(CALIBRATED_SHEET_NAME)!;
    expect(sheet.getCell(9, 4).value).toBe('Machine name');
    for (const r of [10, 11, 12]) {
      expect(isEmptyCell(text(sheet.getCell(r, 4).value))).toBe(true);
    }
    expect(sheet.getCell(10, 2).value).toBe(THAI); // the rest of the row is still there
  });

  it('calibratedFilterText: none, and all five parts', () => {
    expect(calibratedFilterText(EMPTY_CALIBRATED_FILTER)).toBe('');
    expect(
      calibratedFilterText({ search: '   ', customerCode: '', calibrationType: '', dueFrom: '', dueTo: '' })
    ).toBe('');
    expect(
      calibratedFilterText({
        search: '  utm  ',
        customerCode: 'C1',
        calibrationType: 'Force',
        dueFrom: '2027-01',
        dueTo: '2027-06',
      })
    ).toBe('Search "utm" · Customer C1 · Type Force · Due from 2027-01 · Due to 2027-06');
    expect(
      calibratedFilterText({ ...EMPTY_CALIBRATED_FILTER, calibrationType: 'Speed', dueTo: '2027-06' })
    ).toBe('Type Speed · Due to 2027-06');
  });

  it('calibratedOrderLine: all four cases', () => {
    const tail = '; rows with no calibration date last';
    expect(calibratedOrderLine('calibrationDate', 'desc')).toBe(`Order: Calibration date, newest first${tail}`);
    expect(calibratedOrderLine('calibrationDate', 'asc')).toBe(`Order: Calibration date, oldest first${tail}`);
    expect(calibratedOrderLine('dueDate', 'asc')).toBe(`Order: Next due, soonest first${tail}`);
    expect(calibratedOrderLine('dueDate', 'desc')).toBe(`Order: Next due, latest first${tail}`);
  });
});

// ── Staff logs ───────────────────────────────────────────────────────────────

const LOG_HEADERS = [
  'Date',
  'Time',
  'Action',
  'Job ID',
  'Customer code',
  'Customer name',
  'Expected finish date',
  'Reassigned to',
  'Done by',
  'Done by email',
  'Other details',
];

const makeJob = (over: Partial<Job>): Job => ({
  id: 'doc-1',
  jobId: 'SCS-CAL-26001',
  title: 't',
  status: 'In Progress',
  customerCode: 'C1',
  customerName: THAI,
  customerContact: '',
  equipment: [],
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 0, 1),
  createdBy: 'u',
  ...over,
});

const makeUser = (over: Partial<User>): User =>
  ({
    uid: 'u-2',
    email: 'wilai@example.com',
    displayName: 'Wilai',
    firstName: 'Wilai',
    lastName: 'Suk',
    position: '',
    role: 'staff',
    isActive: true,
    ...over,
  }) as User;

const makeLog = (over: Partial<JobActionLog>): JobActionLog => ({
  id: 'l',
  jobId: 'doc-1',
  action: 'assigned',
  performedBy: 'u-admin',
  performedByName: 'Admin Name',
  userName: 'Admin Name',
  userEmail: 'admin@example.com',
  timestamp: new Date(2026, 11, 11, 9, 5),
  ...over,
});

const LOGS: JobActionLog[] = [
  makeLog({ id: 'l1', action: 'assigned', details: { expectedFinishDate: '2027-01-31' } }),
  makeLog({ id: 'l2', action: 'expected_finish_date_set', details: { expectedFinishDate: '2027-01-31' } }),
  makeLog({ id: 'l3', action: 'unassigned', details: { reassignedTo: 'u-2' } }),
  makeLog({
    id: 'l4',
    action: 'custom_note',
    jobId: 'doc-missing',
    details: { reassignedTo: 'u-unknown', note: 'ด่วน', count: 2 },
    userName: '',
    performedByName: 'Fallback Name',
    userEmail: undefined,
  }),
];

const JOBS: Job[] = [makeJob({}), makeJob({ id: 'doc-2', jobId: 'SCS-CAL-26002', customerName: undefined })];
const USERS: User[] = [makeUser({})];

const logsTitle = (jobs: Job[] | null, users: User[] | null): string[] => [
  ...buildTitleLines({
    companyName: THAI,
    listName: 'Staff logs — Somchai Dee',
    exportedAt: EXPORTED_AT,
    exportedBy: 'Admin Name',
    filterText: '',
    rowCount: LOGS.length,
  }),
  'Order: newest first',
  ...staffLogsNotes(jobs, users),
];

describe('Staff logs workbook', () => {
  it('sheet name, title lines, headers, rows in the given order', async () => {
    const wb = await roundTrip(
      buildStaffLogsWorkbook({ logs: LOGS, jobs: JOBS, users: USERS, title: logsTitle(JOBS, USERS) })
    );
    expect(wb.worksheets.map((s) => s.name)).toEqual([STAFF_LOGS_SHEET_NAME]);
    expect(STAFF_LOGS_SHEET_NAME).toBe('Staff logs');
    const sheet = wb.getWorksheet(STAFF_LOGS_SHEET_NAME)!;
    expect(Array.from({ length: 6 }, (_, i) => sheet.getCell(i + 1, 1).value)).toEqual([
      THAI,
      'Staff logs — Somchai Dee — exported 11/12/2026 09:05',
      'Exported by: Admin Name',
      'Filter: none',
      'Rows: 4',
      'Order: newest first',
    ]);
    // no notes when both lists loaded → blank row 7, header row 8, data rows 9..12
    expect(isEmptyCell(text(sheet.getCell(7, 1).value))).toBe(true);
    expect(rowValues(sheet, 8, 11)).toEqual(LOG_HEADERS);
    expect([9, 10, 11, 12].map((r) => sheet.getCell(r, 3).value)).toEqual([
      'Assigned',
      'Expected finish date set',
      'Unassigned (moved to another person)',
      'custom_note', // unknown action: stored text unchanged
    ]);
    expect(isEmptyCell(text(sheet.getCell(13, 3).value))).toBe(true);
  });

  it('Date / Time from local components; Job ID and customer from the job doc id; expected finish date as a date', async () => {
    const wb = await roundTrip(
      buildStaffLogsWorkbook({ logs: LOGS, jobs: JOBS, users: USERS, title: logsTitle(JOBS, USERS) })
    );
    const sheet = wb.getWorksheet(STAFF_LOGS_SHEET_NAME)!;
    const date = sheet.getCell(9, 1);
    expect((date.value as Date).getTime()).toBe(Date.UTC(2026, 11, 11)); // shown 11/12/2026
    expect(date.numFmt).toBe(DATE_NUM_FMT);
    expect(sheet.getCell(9, 2).value).toBe('09:05');
    expect(sheet.getCell(9, 4).value).toBe('SCS-CAL-26001');
    expect(sheet.getCell(9, 5).value).toBe('C1');
    expect(sheet.getCell(9, 6).value).toBe(THAI);
    const efd = sheet.getCell(9, 7);
    expect((efd.value as Date).getTime()).toBe(Date.UTC(2027, 0, 31)); // shown 31/01/2027
    expect(efd.numFmt).toBe(DATE_NUM_FMT);
    expect(isEmptyCell(text(sheet.getCell(9, 8).value))).toBe(true); // no reassignedTo
    expect(sheet.getCell(9, 9).value).toBe('Admin Name');
    expect(sheet.getCell(9, 10).value).toBe('admin@example.com');
    // Other details: '' when only the known keys were stored
    expect(isEmptyCell(text(sheet.getCell(9, 11).value))).toBe(true);
    expect(isEmptyCell(text(sheet.getCell(10, 11).value))).toBe(true);
    expect(isEmptyCell(text(sheet.getCell(11, 11).value))).toBe(true);
  });

  it('reassignedTo resolved to a name; unknown job / user left raw; other details kept; done-by fallbacks', async () => {
    const wb = await roundTrip(
      buildStaffLogsWorkbook({ logs: LOGS, jobs: JOBS, users: USERS, title: logsTitle(JOBS, USERS) })
    );
    const sheet = wb.getWorksheet(STAFF_LOGS_SHEET_NAME)!;
    // l3: unassigned → reassigned-to name (staffDisplayName: first + last)
    expect(sheet.getCell(11, 8).value).toBe('Wilai Suk');
    expect(isEmptyCell(text(sheet.getCell(11, 7).value))).toBe(true); // no expected finish date
    // l4: job doc id not found → stored id, no customer; user not found → stored uid
    expect(sheet.getCell(12, 4).value).toBe('doc-missing');
    expect(isEmptyCell(text(sheet.getCell(12, 5).value))).toBe(true);
    expect(isEmptyCell(text(sheet.getCell(12, 6).value))).toBe(true);
    expect(sheet.getCell(12, 8).value).toBe('u-unknown');
    expect(sheet.getCell(12, 11).value).toBe('{"note":"ด่วน","count":2}');
    expect(sheet.getCell(12, 9).value).toBe('Fallback Name'); // userName '' → performedByName
    expect(isEmptyCell(text(sheet.getCell(12, 10).value))).toBe(true); // userEmail absent
  });

  it('a found job with no customerName → empty Customer name', async () => {
    const wb = await roundTrip(
      buildStaffLogsWorkbook({
        logs: [makeLog({ jobId: 'doc-2' })],
        jobs: JOBS,
        users: USERS,
        title: ['t'],
      })
    );
    const sheet = wb.getWorksheet(STAFF_LOGS_SHEET_NAME)!;
    // title 1 line + blank → header row 3, data row 4
    expect(sheet.getCell(4, 4).value).toBe('SCS-CAL-26002');
    expect(sheet.getCell(4, 5).value).toBe('C1');
    expect(isEmptyCell(text(sheet.getCell(4, 6).value))).toBe(true);
  });

  it('jobs = null and users = null → stored values and both note lines', async () => {
    const title = logsTitle(null, null);
    expect(title.slice(-2)).toEqual([JOBS_NOT_AVAILABLE_LINE, USERS_NOT_AVAILABLE_LINE]);
    expect(JOBS_NOT_AVAILABLE_LINE).toBe('Job details not available (stored job ids shown)');
    expect(USERS_NOT_AVAILABLE_LINE).toBe('Staff names not available (stored ids shown)');
    const wb = await roundTrip(buildStaffLogsWorkbook({ logs: LOGS, jobs: null, users: null, title }));
    const sheet = wb.getWorksheet(STAFF_LOGS_SHEET_NAME)!;
    expect(sheet.getCell(7, 1).value).toBe(JOBS_NOT_AVAILABLE_LINE);
    expect(sheet.getCell(8, 1).value).toBe(USERS_NOT_AVAILABLE_LINE);
    // blank row 9, header row 10, data rows 11..14
    expect(sheet.getCell(10, 1).value).toBe('Date');
    expect(sheet.getCell(11, 4).value).toBe('doc-1'); // raw job doc id
    expect(isEmptyCell(text(sheet.getCell(11, 5).value))).toBe(true);
    expect(isEmptyCell(text(sheet.getCell(11, 6).value))).toBe(true);
    expect(sheet.getCell(13, 8).value).toBe('u-2'); // raw uid
  });

  it('staffLogsNotes: only the missing lists', () => {
    expect(staffLogsNotes([], [])).toEqual([]);
    expect(staffLogsNotes(null, [])).toEqual([JOBS_NOT_AVAILABLE_LINE]);
    expect(staffLogsNotes([], null)).toEqual([USERS_NOT_AVAILABLE_LINE]);
  });

  it('staffLogsFileName: Thai name (marks kept), "/" replaced, empty name → uid', () => {
    const d = new Date(2026, 11, 11, 23, 59);
    expect(staffLogsFileName('สมศักดิ์ ใจดี', 'uid-1', d)).toBe('LIMS_StaffLogs_สมศักดิ์_ใจดี_2026-12-11.xlsx');
    expect(staffLogsFileName('วิไล', 'uid-1', d)).toBe('LIMS_StaffLogs_วิไล_2026-12-11.xlsx');
    expect(staffLogsFileName('A/B Lab-1_x', 'uid-1', d)).toBe('LIMS_StaffLogs_A_B_Lab-1_x_2026-12-11.xlsx');
    expect(staffLogsFileName('', 'uid-1', d)).toBe('LIMS_StaffLogs_uid-1_2026-12-11.xlsx');
  });
});
