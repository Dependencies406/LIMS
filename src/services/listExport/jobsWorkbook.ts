/**
 * Phase 97A — Jobs list as a formatted Excel workbook with three sheets:
 *  - "Jobs":    one row per job, in the order given (the list on screen).
 *  - "Items":   one row per equipment item of those jobs (same job order, item order as stored).
 *  - "Summary": the Jobs page Overview numbers, written ONLY from the `dashboard` and `tat`
 *               objects passed in (computeJobDashboardStats / computeJobTatStats output);
 *               nothing is recomputed here.
 *
 * Pure: no React, no Firestore, no DOM, no clock.
 */

import ExcelJS from 'exceljs';
import type { Customer, Job, User } from '../../types';
import { matchUserFromAssignedStaffValue } from '../userService';
import { DASHBOARD_LABELS, staffDisplayName, type JobDashboardStats } from '../../utils/jobDashboardStats';
import type { JobTatStats } from '../../utils/jobTatStats';
import {
  addListSheet,
  buildTitleLines,
  styleHeaderCell,
  writeDataCell,
  writeTitleLines,
  type ListColumn,
  type ListColumnKind,
  type TitleLinesInput,
} from './listWorkbook';

export const JOBS_SHEET_NAME = 'Jobs';
export const ITEMS_SHEET_NAME = 'Items';
export const SUMMARY_SHEET_NAME = 'Summary';

export const SUMMARY_SCOPE_LINE =
  'From all jobs; ignores the search box and the status filter; Void and Superseded are not counted ' +
  '(same as the Overview tab).';

/** Section headings: the Overview section titles (JobDashboardView.tsx). "Totals" has no section title there. */
export const SUMMARY_HEADINGS = {
  totals: 'Totals',
  status: 'Jobs by status',
  staff: 'Jobs per staff member',
  tat: 'Turnaround time (completed jobs)',
  month: 'Jobs per month (received date)',
  customer: 'Jobs per customer',
  equipmentType: 'Items per equipment type',
} as const;

export type EquipmentTypeRef = { id: string; name: string; isActive: boolean };

export interface JobsWorkbookInput {
  /** The jobs on screen, in screen order (Jobs and Items sheets). */
  jobs: Job[];
  customers: Pick<Customer, 'customerCode' | 'name'>[];
  users: User[];
  equipmentTypes: EquipmentTypeRef[];
  /** Overview numbers from ALL jobs (computeJobDashboardStats). */
  dashboard: JobDashboardStats;
  /** Overview turnaround time from ALL jobs (computeJobTatStats). */
  tat: JobTatStats;
  /** Title block of the Jobs and Items sheets; each sheet adds its own "Rows" line. */
  title: Omit<TitleLinesInput, 'rowCount'>;
  /** Title block of the Summary sheet (no "Rows" line; the filter line reads "none"). */
  summaryTitle: Omit<TitleLinesInput, 'rowCount' | 'filterText'>;
}

export const JOB_COLUMNS: ListColumn[] = [
  { header: 'Job ID', key: 'jobId', width: 16, kind: 'text' },
  { header: 'Title', key: 'title', width: 32, kind: 'text' },
  { header: 'Customer code', key: 'customerCode', width: 14, kind: 'text' },
  { header: 'Customer name', key: 'customerName', width: 36, kind: 'text' },
  { header: 'Status', key: 'status', width: 12, kind: 'text' },
  { header: 'Items', key: 'items', width: 8, kind: 'number' },
  { header: 'Assigned staff', key: 'assignedStaff', width: 22, kind: 'text' },
  { header: 'PO No.', key: 'poNumber', width: 14, kind: 'text' },
  { header: 'Received date', key: 'receivedDate', width: 13, kind: 'date' },
  { header: 'Appointment date', key: 'appointmentDate', width: 13, kind: 'date' },
  { header: 'Completed date', key: 'completedDate', width: 13, kind: 'date' },
  { header: 'Created', key: 'created', width: 12, kind: 'date' },
  { header: 'Comments', key: 'comments', width: 40, kind: 'text' },
];

export const ITEM_COLUMNS: ListColumn[] = [
  { header: 'Job ID', key: 'jobId', width: 16, kind: 'text' },
  { header: 'Customer code', key: 'customerCode', width: 14, kind: 'text' },
  { header: 'Job status', key: 'jobStatus', width: 12, kind: 'text' },
  { header: 'No.', key: 'no', width: 6, kind: 'number' },
  { header: 'Equipment type', key: 'equipmentType', width: 24, kind: 'text' },
  { header: 'Name', key: 'name', width: 28, kind: 'text' },
  { header: 'Manufacturer', key: 'manufacturer', width: 18, kind: 'text' },
  { header: 'Model', key: 'model', width: 16, kind: 'text' },
  { header: 'Serial No.', key: 'serialNumber', width: 16, kind: 'text' },
  { header: 'Asset tag', key: 'assetTag', width: 14, kind: 'text' },
  { header: 'Calibration point', key: 'calibrationPoint', width: 22, kind: 'text' },
  { header: 'Calibration method', key: 'calibrationMethods', width: 22, kind: 'text' },
  { header: 'Calibration date', key: 'calibrationDate', width: 13, kind: 'date' },
  { header: 'Certificate No.', key: 'certificateNumber', width: 18, kind: 'text' },
  { header: 'Resolution', key: 'resolution', width: 12, kind: 'text' },
  { header: 'Unit', key: 'unit', width: 8, kind: 'text' },
  { header: 'Location', key: 'machineLocation', width: 18, kind: 'text' },
  { header: 'Remark', key: 'remark', width: 30, kind: 'text' },
];

/** Assigned staff as the Overview resolves it (jobDashboardStats.ts byStaff); '' when blank. */
export function resolveAssignedStaff(value: unknown, users: User[]): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  const user = matchUserFromAssignedStaffValue(raw, users);
  return (user && staffDisplayName(user)) || raw;
}

/** Equipment type label of an item: by equipmentTypeId only. */
export function equipmentTypeLabel(equipmentTypeId: unknown, equipmentTypes: EquipmentTypeRef[]): string {
  const id = typeof equipmentTypeId === 'string' ? equipmentTypeId.trim() : '';
  if (!id) return DASHBOARD_LABELS.typeNotSet;
  const found = equipmentTypes.find((t) => t && t.id === id);
  return found ? found.name : DASHBOARD_LABELS.unknownType(id);
}

// ── Summary blocks (data only; written by writeSummarySheet) ────────────────

export type SummaryValue = string | number | null;

export interface SummaryTable {
  headers: string[];
  kinds: ListColumnKind[];
  rows: SummaryValue[][];
}

export interface SummaryBlock {
  heading: string;
  tables: SummaryTable[];
}

/** The Summary sheet content, taken field by field from `dashboard` and `tat`. */
export function summaryBlocks(dashboard: JobDashboardStats, tat: JobTatStats): SummaryBlock[] {
  const t = dashboard.totals;
  const o = tat.overall;
  return [
    {
      heading: SUMMARY_HEADINGS.totals,
      tables: [
        {
          headers: ['Figure', 'Count'],
          kinds: ['text', 'number'],
          rows: [
            ['Jobs counted', t.countedJobs],
            ['Void / Superseded jobs not counted', t.excludedCount],
            ['Instrument items', t.totalItems],
            ['Unique instruments', t.totalInstruments],
          ],
        },
      ],
    },
    {
      heading: SUMMARY_HEADINGS.status,
      tables: [
        {
          headers: ['Status', 'Jobs'],
          kinds: ['text', 'number'],
          rows: dashboard.byStatus.map((r) => [r.label, r.count]),
        },
      ],
    },
    {
      heading: SUMMARY_HEADINGS.staff,
      tables: [
        {
          headers: ['Staff', 'Jobs', 'Open'],
          kinds: ['text', 'number', 'number'],
          rows: dashboard.byStaff.map((r) => [r.label, r.count, r.open]),
        },
      ],
    },
    {
      heading: SUMMARY_HEADINGS.tat,
      tables: [
        {
          headers: ['Figure', 'Value'],
          kinds: ['text', 'number'],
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
          headers: ['Staff', 'Jobs', 'Avg TAT (days)', 'On time', 'Late', 'On-time %'],
          kinds: ['text', 'number', 'number', 'number', 'number', 'number'],
          rows: tat.byStaff.map((r) => [r.label, r.jobs, r.averageTatDays, r.onTime, r.late, r.onTimePercent]),
        },
      ],
    },
    {
      heading: SUMMARY_HEADINGS.month,
      tables: [
        {
          headers: ['Month', 'Jobs'],
          kinds: ['text', 'number'],
          rows: [
            ...dashboard.byMonth.rows.map((r): SummaryValue[] => [r.label, r.count]),
            [DASHBOARD_LABELS.earlier, dashboard.byMonth.earlier],
            [DASHBOARD_LABELS.later, dashboard.byMonth.later],
            [DASHBOARD_LABELS.noReceivedDate, dashboard.byMonth.noReceivedDate],
          ],
        },
      ],
    },
    {
      heading: SUMMARY_HEADINGS.customer,
      tables: [
        {
          headers: ['Customer', 'Jobs'],
          kinds: ['text', 'number'],
          rows: dashboard.byCustomer.map((r) => [r.label, r.count]),
        },
      ],
    },
    {
      heading: SUMMARY_HEADINGS.equipmentType,
      tables: [
        {
          headers: ['Equipment type', 'Items', 'Instruments'],
          kinds: ['text', 'number', 'number'],
          rows: dashboard.byEquipmentType.map((r) => [r.label, r.count, r.instruments]),
        },
      ],
    },
  ];
}

const SUMMARY_WIDTHS = [36, 12, 16, 12, 12, 12];

function writeSummarySheet(workbook: ExcelJS.Workbook, titleLines: string[], blocks: SummaryBlock[]): void {
  const sheet = workbook.addWorksheet(SUMMARY_SHEET_NAME);
  SUMMARY_WIDTHS.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });

  let row = writeTitleLines(sheet, titleLines) + 1; // one blank row after the title block
  for (const block of blocks) {
    const heading = sheet.getCell(row, 1);
    heading.value = block.heading;
    heading.font = { bold: true, size: 12 };
    row += 1;
    for (const table of block.tables) {
      table.headers.forEach((h, c) => {
        const cell = sheet.getCell(row, c + 1);
        cell.value = h;
        styleHeaderCell(cell);
      });
      row += 1;
      for (const values of table.rows) {
        values.forEach((v, c) => writeDataCell(sheet.getCell(row, c + 1), table.kinds[c], v));
        row += 1;
      }
      row += 1; // blank row after each table
    }
  }
}

export function buildJobsWorkbook(input: JobsWorkbookInput): ExcelJS.Workbook {
  const { jobs, customers, users, equipmentTypes, dashboard, tat, title, summaryTitle } = input;
  const workbook = new ExcelJS.Workbook();

  const customerName = new Map<string, string>();
  for (const c of customers) {
    if (c && typeof c.customerCode === 'string' && c.name) customerName.set(c.customerCode, c.name);
  }

  const jobRows = jobs.map((job) => ({
    jobId: job.jobId,
    title: job.title,
    customerCode: job.customerCode,
    customerName: job.customerName || customerName.get(job.customerCode) || '',
    status: job.status,
    items: Array.isArray(job.equipment) ? job.equipment.length : 0,
    assignedStaff: resolveAssignedStaff(job.assignedStaff, users),
    poNumber: job.poNumber,
    receivedDate: job.startDate,
    appointmentDate: job.appointmentDate,
    completedDate: job.completedDate,
    created: job.createdAt,
    comments: job.comments,
  }));

  const itemRows: Record<string, unknown>[] = [];
  for (const job of jobs) {
    if (!Array.isArray(job.equipment)) continue;
    job.equipment.forEach((item, i) => {
      const it = (item && typeof item === 'object' ? item : {}) as Partial<Job['equipment'][number]>;
      itemRows.push({
        jobId: job.jobId,
        customerCode: job.customerCode,
        jobStatus: job.status,
        no: it.no !== undefined && it.no !== null && (it.no as unknown) !== '' ? it.no : i + 1,
        equipmentType: equipmentTypeLabel(it.equipmentTypeId, equipmentTypes),
        name: it.name,
        manufacturer: it.manufacturer,
        model: it.model,
        serialNumber: it.serialNumber,
        assetTag: it.assetTag,
        calibrationPoint: it.calibrationPoint,
        calibrationMethods: it.calibrationMethods,
        calibrationDate: it.calibrationDate,
        certificateNumber: it.certificateNumber,
        resolution: it.resolution,
        unit: it.unit,
        machineLocation: it.machineLocation,
        remark: it.remark,
      });
    });
  }

  addListSheet(workbook, {
    sheetName: JOBS_SHEET_NAME,
    titleLines: buildTitleLines({ ...title, rowCount: jobRows.length }),
    columns: JOB_COLUMNS,
    rows: jobRows,
  });

  addListSheet(workbook, {
    sheetName: ITEMS_SHEET_NAME,
    titleLines: buildTitleLines({ ...title, rowCount: itemRows.length }),
    columns: ITEM_COLUMNS,
    rows: itemRows,
  });

  writeSummarySheet(
    workbook,
    [...buildTitleLines({ ...summaryTitle, filterText: '' }), SUMMARY_SCOPE_LINE],
    summaryBlocks(dashboard, tat)
  );

  return workbook;
}
