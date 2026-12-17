/**
 * Phase 97A Task 1 — list workbooks (Customers; Jobs with Jobs / Items / Summary).
 *
 * Every workbook is written with writeBuffer() and loaded into a NEW ExcelJS.Workbook
 * before any assertion, so the checks are on what Excel would open.
 */
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import type { Customer, Equipment, Job, User } from '../../types';
import { computeJobDashboardStats } from '../../utils/jobDashboardStats';
import { computeJobTatStats } from '../../utils/jobTatStats';
import {
  buildTitleLines,
  DATE_NUM_FMT,
  exportFileName,
  HEADER_FILL_ARGB,
  toExcelDate,
} from '../listExport/listWorkbook';
import { buildCustomersWorkbook, COUNTS_NOT_AVAILABLE } from '../listExport/customersWorkbook';
import { buildJobsWorkbook, SUMMARY_SCOPE_LINE } from '../listExport/jobsWorkbook';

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

const EXPORTED_AT = new Date(2026, 11, 11, 9, 5); // local 11/12/2026 09:05
const THAI = 'บริษัท ทดสอบ จำกัด';

// ── listWorkbook helpers ─────────────────────────────────────────────────────

describe('listWorkbook helpers', () => {
  it('buildTitleLines: five lines; none when no filter; empty company name when null', () => {
    expect(
      buildTitleLines({
        companyName: null,
        listName: 'Customers',
        exportedAt: EXPORTED_AT,
        exportedBy: 'Somchai Dee',
        filterText: '',
        rowCount: 3,
      })
    ).toEqual([
      '',
      'Customers — exported 11/12/2026 09:05',
      'Exported by: Somchai Dee',
      'Filter: none',
      'Rows: 3',
    ]);
    expect(
      buildTitleLines({
        companyName: 'ACME',
        listName: 'Jobs',
        exportedAt: EXPORTED_AT,
        exportedBy: '',
        filterText: 'Search "abc" · Status Halt',
        rowCount: 0,
      })[3]
    ).toBe('Filter: Search "abc" · Status Halt');
  });

  it('exportFileName uses the local date', () => {
    expect(exportFileName('Customers', new Date(2026, 0, 5, 23, 59))).toBe('LIMS_Customers_2026-01-05.xlsx');
  });

  it('toExcelDate: yyyy-mm-dd and a Date (local day) → UTC midnight; anything else → null', () => {
    expect(toExcelDate('2026-01-31')?.getTime()).toBe(Date.UTC(2026, 0, 31));
    expect(toExcelDate(new Date(2026, 0, 31, 23, 30))?.getTime()).toBe(Date.UTC(2026, 0, 31));
    expect(toExcelDate(new Date(2026, 0, 31, 0, 10))?.getTime()).toBe(Date.UTC(2026, 0, 31));
    expect(toExcelDate('2026-02-30')).toBeNull();
    expect(toExcelDate('31/01/2026')).toBeNull();
    expect(toExcelDate('not a date')).toBeNull();
    expect(toExcelDate('')).toBeNull();
    expect(toExcelDate(new Date(NaN))).toBeNull();
  });
});

// ── Customers ────────────────────────────────────────────────────────────────

const makeCustomer = (over: Partial<Customer>): Customer =>
  ({
    id: over.customerCode ?? 'C',
    customerCode: 'C',
    name: '',
    contact: '',
    address: '',
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
    ...over,
  }) as Customer;

const CUSTOMERS: Customer[] = [
  makeCustomer({
    customerCode: 'CM-002',
    name: THAI,
    contact: 'คุณสมชาย',
    phone: '081-111-2222',
    email: 'a@example.com',
    officePhone: '02-123-4567',
    taxId: '0105555000000',
    address: '1 ถนนสุขุมวิท กรุงเทพฯ',
    isActive: true,
    createdAt: new Date(2026, 0, 31, 23, 30),
  }),
  makeCustomer({ customerCode: 'CM-001', name: 'Beta Co', isActive: false }),
  makeCustomer({ customerCode: 'CM-003', name: 'Gamma Co' }),
];

const CUSTOMER_HEADERS = [
  'Code',
  'Name',
  'Instruments',
  'Due ≤ 60 days',
  'Overdue',
  'Contact',
  'Contact phone',
  'Email',
  'Office phone',
  'Tax ID',
  'Address',
  'Active',
  'Created',
];

const customerTitle = () =>
  buildTitleLines({
    companyName: THAI,
    listName: 'Customers',
    exportedAt: EXPORTED_AT,
    exportedBy: 'Somchai Dee',
    filterText: 'Search "co"',
    rowCount: CUSTOMERS.length,
  });

describe('buildCustomersWorkbook', () => {
  it('one sheet, title block, headers, rows in the given order, Thai text and dates intact', async () => {
    const counts = new Map([
      ['CM-002', { total: 5, dueSoon: 2, overdue: 1 }],
      ['CM-001', { total: 1, dueSoon: 0, overdue: 0 }],
    ]);
    const wb = await roundTrip(
      buildCustomersWorkbook({ customers: CUSTOMERS, counts, dueSoonDays: 60, title: customerTitle() })
    );
    expect(wb.worksheets.map((s) => s.name)).toEqual(['Customers']);
    const sheet = wb.getWorksheet('Customers')!;

    expect(rowValues(sheet, 1, 1)).toEqual([THAI]);
    expect(sheet.getCell(1, 1).font?.bold).toBe(true);
    expect(sheet.getCell(2, 1).value).toBe('Customers — exported 11/12/2026 09:05');
    expect(sheet.getCell(3, 1).value).toBe('Exported by: Somchai Dee');
    expect(sheet.getCell(4, 1).value).toBe('Filter: Search "co"');
    expect(sheet.getCell(5, 1).value).toBe('Rows: 3');
    expect(rowValues(sheet, 6, 13).every((v) => v === null)).toBe(true); // blank row

    // Header row 7, styled; frozen there; autoFilter over it
    expect(rowValues(sheet, 7, 13)).toEqual(CUSTOMER_HEADERS);
    const h = sheet.getCell(7, 1);
    expect(h.font?.bold).toBe(true);
    expect(h.font?.color?.argb).toBe('FFFFFFFF');
    expect((h.fill as ExcelJS.FillPattern).fgColor?.argb).toBe(HEADER_FILL_ARGB);
    expect(h.border?.top?.style).toBe('thin');
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 7 });
    expect(sheet.autoFilter).toBeTruthy();

    // Data: rows 8..10, given order
    expect(sheet.rowCount).toBe(10);
    expect([8, 9, 10].map((r) => sheet.getCell(r, 1).value)).toEqual(['CM-002', 'CM-001', 'CM-003']);

    const first = rowValues(sheet, 8, 12);
    expect(first).toEqual([
      'CM-002',
      THAI,
      5,
      2,
      1,
      'คุณสมชาย',
      '081-111-2222',
      'a@example.com',
      '02-123-4567',
      '0105555000000',
      '1 ถนนสุขุมวิท กรุงเทพฯ',
      'Yes',
    ]);
    // Created: local 31/01/2026 23:30 → the calendar day 31/01/2026 in Excel
    const created = sheet.getCell(8, 13);
    expect(created.value).toBeInstanceOf(Date);
    expect((created.value as Date).getTime()).toBe(Date.UTC(2026, 0, 31));
    expect(created.numFmt).toBe(DATE_NUM_FMT);
    expect(created.border?.left?.style).toBe('thin');

    // Active No / blank; a customer missing from counts has 0 / 0 / 0 (as the list shows)
    expect(sheet.getCell(9, 12).value).toBe('No');
    expect(sheet.getCell(10, 12).value ?? '').toBe('');
    expect(rowValues(sheet, 10, 5).slice(2)).toEqual([0, 0, 0]);
  });

  it('counts undefined → the three count columns are empty and the note line is added', async () => {
    const wb = await roundTrip(
      buildCustomersWorkbook({ customers: CUSTOMERS, dueSoonDays: 60, title: customerTitle() })
    );
    const sheet = wb.getWorksheet('Customers')!;
    expect(sheet.getCell(6, 1).value).toBe(COUNTS_NOT_AVAILABLE);
    expect(rowValues(sheet, 8, 13)).toEqual(CUSTOMER_HEADERS); // header moves down one row
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 8 });
    for (const r of [9, 10, 11]) {
      expect(rowValues(sheet, r, 5).slice(2)).toEqual([null, null, null]);
    }
  });
});

// ── Jobs ─────────────────────────────────────────────────────────────────────

let seq = 0;
const makeJob = (over: Partial<Job>): Job => {
  seq += 1;
  return {
    id: `job-${seq}`,
    jobId: `SCS-CAL-${26000 + seq}`,
    title: `Job ${seq}`,
    status: 'Pending',
    customerCode: 'CM-001',
    customerContact: '',
    equipment: [],
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
    createdBy: 'test',
    ...over,
  } as Job;
};

const item = (over: Partial<Equipment>): Equipment =>
  ({
    id: `item-${(seq += 1)}`,
    name: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
    calibrationPoint: '',
    calibrationMethods: '',
    accessories: '',
    machineLocation: '',
    remark: '',
    ...over,
  }) as Equipment;

const makeUser = (over: Partial<User>): User =>
  ({ uid: 'x', email: '', firstName: '', lastName: '', displayName: '', role: 'staff', ...over }) as User;

const USERS: User[] = [
  makeUser({ uid: 'u1', email: 'somchai@example.com', firstName: 'Somchai', lastName: 'Dee' }),
  makeUser({ uid: 'u2', email: 'nida@example.com', firstName: 'Nida', lastName: 'Kaew' }),
];

const TYPES = [
  { id: 'T1', name: 'Force gauge', isActive: true },
  { id: 'T2', name: 'Torque wrench', isActive: false },
];

const JOB_CUSTOMERS = [
  { customerCode: 'CM-001', name: 'Beta Co' },
  { customerCode: 'CM-002', name: THAI },
];

const TODAY = new Date(2026, 11, 11);

const JOBS: Job[] = [
  makeJob({
    jobId: 'SCS-CAL-26010',
    title: 'งานสอบเทียบ',
    status: 'Completed',
    customerCode: 'CM-002',
    customerName: '',
    assignedStaff: 'u1',
    poNumber: 'PO-0012',
    startDate: '2026-01-31',
    appointmentDate: 'not a date',
    expectedFinishDate: '2026-02-10',
    completedDate: '2026-02-05',
    comments: 'หมายเหตุ',
    createdAt: new Date(2026, 0, 31, 23, 30),
    equipment: [
      item({
        no: 1,
        equipmentTypeId: 'T1',
        name: 'Force gauge',
        manufacturer: 'Mfr',
        model: 'M1',
        serialNumber: 'S-1',
        assetTag: 'A-1',
        calibrationPoint: '0-100 N',
        calibrationMethods: 'ISO 7500-1',
        calibrationDate: '2026-02-03',
        certificateNumber: 'CERT-1',
        resolution: '0.1',
        unit: 'N',
        machineLocation: 'Lab 1',
        remark: 'ok',
      }),
      item({ equipmentTypeId: 'T9', name: 'Mystery', serialNumber: 'S-2' }),
      item({ name: 'Force gauge', serialNumber: 'S-3' }),
      item({ name: '', serialNumber: '' }),
    ],
  }),
  makeJob({
    jobId: 'SCS-CAL-26009',
    status: 'Halt',
    customerCode: 'CM-001',
    customerName: 'Beta Co (typed)',
    assignedStaff: '  Legacy Person  ',
    startDate: '2026-11-02',
    equipment: [item({ equipmentTypeId: 'T2', name: 'Torque wrench', serialNumber: 'TW-1' })],
  }),
  makeJob({
    jobId: 'SCS-CAL-26008',
    status: 'Completed',
    customerCode: 'CM-001',
    assignedStaff: 'nida@example.com',
    startDate: '2026-03-01',
    expectedFinishDate: '2026-03-05',
    completedDate: '2026-03-09',
    equipment: [item({ equipmentTypeId: 'T1', name: 'Force gauge', serialNumber: 'S-9' })],
  }),
  makeJob({
    jobId: 'SCS-CAL-26007',
    status: 'Completed',
    customerCode: 'CM-003',
    assignedStaff: 'Somchai Dee',
    completedDate: '2026-04-01',
  }),
  makeJob({ jobId: 'SCS-CAL-26006', status: 'Void', customerCode: 'CM-001', assignedStaff: 'u1' }),
  makeJob({ jobId: 'SCS-CAL-26005', status: 'Superseded', customerCode: 'CM-002', startDate: '2026-05-05' }),
  makeJob({ jobId: 'SCS-CAL-26004', status: 'In Progress', customerCode: 'CM-002', startDate: '2024-12-01' }),
  makeJob({ jobId: 'SCS-CAL-26003', status: 'Pending', customerCode: 'CM-001', assignedStaff: '' }),
  // Completed, own staff row with no TAT and no on-time figure (null average / percent)
  makeJob({
    jobId: 'SCS-CAL-26002',
    status: 'Completed',
    customerCode: 'CM-002',
    assignedStaff: 'Visitor Tech',
    completedDate: '2026-06-01',
  }),
];

const buildDashboard = () =>
  computeJobDashboardStats({
    jobs: JOBS,
    customers: JOB_CUSTOMERS,
    users: USERS,
    equipmentTypes: TYPES,
    today: TODAY,
  });
const buildTat = () => computeJobTatStats({ jobs: JOBS, users: USERS });

const buildJobs = (jobs: Job[]) =>
  buildJobsWorkbook({
    jobs,
    customers: JOB_CUSTOMERS,
    users: USERS,
    equipmentTypes: TYPES,
    dashboard: buildDashboard(),
    tat: buildTat(),
    title: {
      companyName: THAI,
      listName: 'Jobs',
      exportedAt: EXPORTED_AT,
      exportedBy: 'Somchai Dee',
      filterText: 'Search "scs"',
    },
    summaryTitle: {
      companyName: THAI,
      listName: 'Jobs summary',
      exportedAt: EXPORTED_AT,
      exportedBy: 'Somchai Dee',
    },
  });

const JOB_HEADERS = [
  'Job ID',
  'Title',
  'Customer code',
  'Customer name',
  'Status',
  'Items',
  'Assigned staff',
  'PO No.',
  'Received date',
  'Appointment date',
  'Completed date',
  'Created',
  'Comments',
];

const ITEM_HEADERS = [
  'Job ID',
  'Customer code',
  'Job status',
  'No.',
  'Equipment type',
  'Name',
  'Manufacturer',
  'Model',
  'Serial No.',
  'Asset tag',
  'Calibration point',
  'Calibration method',
  'Calibration date',
  'Certificate No.',
  'Resolution',
  'Unit',
  'Location',
  'Remark',
];

describe('buildJobsWorkbook — Jobs and Items sheets', () => {
  // The first three fixture jobs, in a "screen" order (not the fixture order).
  const onScreen = [JOBS[2], JOBS[0], JOBS[1]];

  it('three sheets in order: Jobs, Items, Summary', async () => {
    const wb = await roundTrip(buildJobs(onScreen));
    expect(wb.worksheets.map((s) => s.name)).toEqual(['Jobs', 'Items', 'Summary']);
  });

  it('Jobs: title block, headers, one row per job in the given order, values', async () => {
    const wb = await roundTrip(buildJobs(onScreen));
    const sheet = wb.getWorksheet('Jobs')!;
    expect(sheet.getCell(1, 1).value).toBe(THAI);
    expect(sheet.getCell(2, 1).value).toBe('Jobs — exported 11/12/2026 09:05');
    expect(sheet.getCell(4, 1).value).toBe('Filter: Search "scs"');
    expect(sheet.getCell(5, 1).value).toBe('Rows: 3');
    expect(rowValues(sheet, 7, 13)).toEqual(JOB_HEADERS);
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 7 });
    expect(sheet.rowCount).toBe(10);
    expect([8, 9, 10].map((r) => sheet.getCell(r, 1).value)).toEqual([
      'SCS-CAL-26008',
      'SCS-CAL-26010',
      'SCS-CAL-26009',
    ]);

    // Row 9 = SCS-CAL-26010
    expect(rowValues(sheet, 9, 8)).toEqual([
      'SCS-CAL-26010',
      'งานสอบเทียบ',
      'CM-002',
      THAI, // customerName '' → the name from customers
      'Completed',
      4,
      'Somchai Dee', // uid → display name
      'PO-0012',
    ]);
    const received = sheet.getCell(9, 9);
    expect((received.value as Date).getTime()).toBe(Date.UTC(2026, 0, 31)); // 31/01/2026
    expect(received.numFmt).toBe(DATE_NUM_FMT);
    expect(sheet.getCell(9, 10).value).toBe('not a date'); // kept as text
    expect(sheet.getCell(9, 10).numFmt).not.toBe(DATE_NUM_FMT);
    expect((sheet.getCell(9, 11).value as Date).getTime()).toBe(Date.UTC(2026, 1, 5));
    expect((sheet.getCell(9, 12).value as Date).getTime()).toBe(Date.UTC(2026, 0, 31)); // createdAt local day
    expect(sheet.getCell(9, 13).value).toBe('หมายเหตุ');

    // Staff: email → display name; unmatched → the raw value (trimmed, as the Overview)
    expect(sheet.getCell(8, 7).value).toBe('Nida Kaew');
    expect(sheet.getCell(10, 7).value).toBe('Legacy Person');
    // job.customerName wins over the customers list
    expect(sheet.getCell(10, 4).value).toBe('Beta Co (typed)');
  });

  it('assigned staff blank → empty; unknown customer with no name → empty', async () => {
    const wb = await roundTrip(buildJobs([JOBS[7], JOBS[3]]));
    const sheet = wb.getWorksheet('Jobs')!;
    expect(sheet.getCell(8, 7).value ?? '').toBe(''); // assignedStaff ''
    expect(sheet.getCell(9, 4).value ?? '').toBe(''); // CM-003 not in customers, no customerName
    expect(sheet.getCell(9, 7).value).toBe('Somchai Dee'); // full name match
  });

  it('Items: one row per item, job order then stored item order; type labels; No. fallback', async () => {
    const wb = await roundTrip(buildJobs(onScreen));
    const sheet = wb.getWorksheet('Items')!;
    expect(sheet.getCell(5, 1).value).toBe('Rows: 6');
    expect(rowValues(sheet, 7, 18)).toEqual(ITEM_HEADERS);
    expect(sheet.rowCount).toBe(7 + 6);

    const col = (c: number) => Array.from({ length: 6 }, (_, i) => text(sheet.getCell(8 + i, c).value));
    expect(col(1)).toEqual([
      'SCS-CAL-26008',
      'SCS-CAL-26010',
      'SCS-CAL-26010',
      'SCS-CAL-26010',
      'SCS-CAL-26010',
      'SCS-CAL-26009',
    ]);
    expect(col(3)).toEqual(['Completed', 'Completed', 'Completed', 'Completed', 'Completed', 'Halt']);
    // No.: stored no, else the 1-based position in its job
    expect(col(4)).toEqual([1, 1, 2, 3, 4, 1]);
    // Equipment type by equipmentTypeId: known (active or not) → name; unknown → Unknown type; unset → Type not set
    expect(col(5)).toEqual([
      'Force gauge',
      'Force gauge',
      'Unknown type (T9)',
      'Type not set', // no id (its name matches an active type, but the Items sheet goes by id only)
      'Type not set',
      'Torque wrench',
    ]);

    // Full first item of SCS-CAL-26010 (row 9)
    const r = rowValues(sheet, 9, 18);
    expect(r.slice(0, 12)).toEqual([
      'SCS-CAL-26010',
      'CM-002',
      'Completed',
      1,
      'Force gauge',
      'Force gauge',
      'Mfr',
      'M1',
      'S-1',
      'A-1',
      '0-100 N',
      'ISO 7500-1',
    ]);
    expect((r[12] as Date).getTime()).toBe(Date.UTC(2026, 1, 3));
    expect(sheet.getCell(9, 13).numFmt).toBe(DATE_NUM_FMT);
    expect(r.slice(13)).toEqual(['CERT-1', '0.1', 'N', 'Lab 1', 'ok']);
  });
});

// ── Summary ──────────────────────────────────────────────────────────────────

interface ReadTable {
  heading: string | null;
  headers: unknown[];
  rows: unknown[][];
}

/** Reads the Summary sheet below its title block into tables (groups of non-blank rows). */
const readSummary = (sheet: ExcelJS.Worksheet, firstRow: number): ReadTable[] => {
  const width = 6;
  const groups: unknown[][][] = [];
  let current: unknown[][] | null = null;
  // Fixed before the loop: getCell() on a row past the end adds that row.
  const lastRow = sheet.rowCount + 1;
  for (let r = firstRow; r <= lastRow; r++) {
    const values = rowValues(sheet, r, width);
    const blank = values.every((v) => v === null || v === '');
    if (blank) {
      if (current) groups.push(current);
      current = null;
      continue;
    }
    (current ??= []).push(values);
  }
  return groups.map((g) => {
    // A heading row has text in column A only and is followed directly by its header row
    // (every header row has at least two columns).
    const isHeading = g.length > 1 && g[0].slice(1).every((v) => v === null);
    return isHeading
      ? { heading: String(g[0][0]), headers: trimNulls(g[1]), rows: g.slice(2) }
      : { heading: null, headers: trimNulls(g[0]), rows: g.slice(1) };
  });
};

const trimNulls = (row: unknown[]): unknown[] => {
  const out = [...row];
  while (out.length && (out[out.length - 1] === null || out[out.length - 1] === undefined)) out.pop();
  return out;
};

describe('buildJobsWorkbook — Summary sheet', () => {
  it('the fixture covers Void, Superseded and Halt jobs', () => {
    const d = buildDashboard();
    expect(d.totals.excludedCount).toBe(2);
    expect(d.totals.countedJobs).toBe(7);
    expect(d.byStatus.find((r) => r.key === 'Halt')?.count).toBe(1);
  });

  it('title block and the scope line', async () => {
    const wb = await roundTrip(buildJobs([JOBS[0]]));
    const sheet = wb.getWorksheet('Summary')!;
    expect(rowValues(sheet, 1, 1)).toEqual([THAI]);
    expect(sheet.getCell(2, 1).value).toBe('Jobs summary — exported 11/12/2026 09:05');
    expect(sheet.getCell(3, 1).value).toBe('Exported by: Somchai Dee');
    expect(sheet.getCell(4, 1).value).toBe('Filter: none');
    expect(sheet.getCell(5, 1).value).toBe(SUMMARY_SCOPE_LINE);
    expect(SUMMARY_SCOPE_LINE).toBe(
      'From all jobs; ignores the search box and the status filter; Void and Superseded are not counted ' +
        '(same as the Overview tab).'
    );
    expect(sheet.getCell(7, 1).value).toBe('Totals');
    expect(sheet.getCell(7, 1).font?.bold).toBe(true);
  });

  it('every number equals the matching field of computeJobDashboardStats / computeJobTatStats', async () => {
    const d = buildDashboard();
    const t = buildTat();
    // The Summary does not depend on which jobs are on screen: pass only one.
    const wb = await roundTrip(buildJobs([JOBS[1]]));
    const sheet = wb.getWorksheet('Summary')!;
    const tables = readSummary(sheet, 7);

    const o = t.overall;
    const expected: ReadTable[] = [
      {
        heading: 'Totals',
        headers: ['Figure', 'Count'],
        rows: [
          ['Jobs counted', d.totals.countedJobs],
          ['Void / Superseded jobs not counted', d.totals.excludedCount],
          ['Instrument items', d.totals.totalItems],
          ['Unique instruments', d.totals.totalInstruments],
        ],
      },
      { heading: 'Jobs by status', headers: ['Status', 'Jobs'], rows: d.byStatus.map((r) => [r.label, r.count]) },
      {
        heading: 'Jobs per staff member',
        headers: ['Staff', 'Jobs', 'Open'],
        rows: d.byStaff.map((r) => [r.label, r.count, r.open]),
      },
      {
        heading: 'Turnaround time (completed jobs)',
        headers: ['Figure', 'Value'],
        rows: [
          ['Completed jobs', o.completedJobs],
          ['Jobs with a TAT', o.tatJobs],
          ['Average TAT (days)', o.averageTatDays],
          ['On time', o.onTime],
          ['Late', o.late],
          ['On-time %', o.onTimePercent],
          ['No completed date', o.noCompletedDate],
          ['No received date', o.noReceivedDate],
          ['Completed before received date', o.datesOutOfOrder],
          ['No expected finish date', o.noExpectedFinish],
        ],
      },
      {
        heading: null,
        headers: ['Staff', 'Jobs', 'Avg TAT (days)', 'On time', 'Late', 'On-time %'],
        rows: t.byStaff.map((r) => [r.label, r.jobs, r.averageTatDays, r.onTime, r.late, r.onTimePercent]),
      },
      {
        heading: 'Jobs per month (received date)',
        headers: ['Month', 'Jobs'],
        rows: [
          ...d.byMonth.rows.map((r) => [r.label, r.count]),
          ['Earlier', d.byMonth.earlier],
          ['Later', d.byMonth.later],
          ['No received date', d.byMonth.noReceivedDate],
        ],
      },
      { heading: 'Jobs per customer', headers: ['Customer', 'Jobs'], rows: d.byCustomer.map((r) => [r.label, r.count]) },
      {
        heading: 'Items per equipment type',
        headers: ['Equipment type', 'Items', 'Instruments'],
        rows: d.byEquipmentType.map((r) => [r.label, r.count, r.instruments]),
      },
    ];

    expect(tables.map((x) => x.heading)).toEqual(expected.map((x) => x.heading));
    expect(tables.map((x) => x.headers)).toEqual(expected.map((x) => x.headers));
    tables.forEach((table, i) => {
      const width = expected[i].headers.length;
      expect(table.rows.map((r) => r.slice(0, width)), String(expected[i].heading)).toEqual(expected[i].rows);
    });
    expect(d.byMonth.rows).toHaveLength(12);

    // null average / percent → an empty cell, never 0 (fixture: staff with no TAT and no on-time figure)
    const nullStaff = t.byStaff.filter((r) => r.averageTatDays === null && r.onTimePercent === null);
    expect(nullStaff.length).toBeGreaterThan(0);

    // Nothing else in the sheet is a number: count every numeric cell.
    const expectedNumbers = expected.flatMap((x) => x.rows.flat()).filter((v) => typeof v === 'number').length;
    let numericCells = 0;
    sheet.eachRow((row) => {
      row.eachCell((cell) => {
        if (typeof cell.value === 'number') numericCells += 1;
      });
    });
    expect(numericCells).toBe(expectedNumbers);
  });
});
