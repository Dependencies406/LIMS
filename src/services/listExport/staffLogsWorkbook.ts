/**
 * Phase 97B — one staff member's logs (staffLogs/{uid}/actions) as a formatted
 * Excel workbook (one sheet, "Staff logs"), readable instead of the old .txt dump.
 *
 * Pure: no React, no Firestore, no DOM, no clock. The logs are written in the
 * order given (getStaffLogs: newest first).
 *
 * A log stores the job's Firestore DOCUMENT id (JobAssignmentModal passes job.id),
 * so the readable Job ID and the customer are looked up in `jobs`. When a job or a
 * user cannot be found (or the list could not be loaded) the stored value is
 * written instead, and no stored detail is ever dropped: any detail key other than
 * expectedFinishDate / reassignedTo goes into "Other details" as JSON.
 */

import ExcelJS from 'exceljs';
import type { Job, JobActionLog, User } from '../../types';
import { staffDisplayName } from '../../utils/jobDashboardStats';
import { addListSheet, exportFileName, type ListColumn } from './listWorkbook';

export const STAFF_LOGS_SHEET_NAME = 'Staff logs';
export const JOBS_NOT_AVAILABLE_LINE = 'Job details not available (stored job ids shown)';
export const USERS_NOT_AVAILABLE_LINE = 'Staff names not available (stored ids shown)';

export const STAFF_LOG_ACTION_LABELS: Readonly<Record<string, string>> = {
  assigned: 'Assigned',
  expected_finish_date_set: 'Expected finish date set',
  unassigned: 'Unassigned (moved to another person)',
};

/** The action in words; an action with no label is written as stored. */
export function staffLogActionLabel(action: string): string {
  return Object.prototype.hasOwnProperty.call(STAFF_LOG_ACTION_LABELS, action)
    ? STAFF_LOG_ACTION_LABELS[action]
    : action;
}

export const STAFF_LOG_COLUMNS: ListColumn[] = [
  { header: 'Date', key: 'date', width: 12, kind: 'date' },
  { header: 'Time', key: 'time', width: 8, kind: 'text' },
  { header: 'Action', key: 'action', width: 30, kind: 'text' },
  { header: 'Job ID', key: 'jobId', width: 18, kind: 'text' },
  { header: 'Customer code', key: 'customerCode', width: 16, kind: 'text' },
  { header: 'Customer name', key: 'customerName', width: 36, kind: 'text' },
  { header: 'Expected finish date', key: 'expectedFinishDate', width: 14, kind: 'date' },
  { header: 'Reassigned to', key: 'reassignedTo', width: 24, kind: 'text' },
  { header: 'Done by', key: 'doneBy', width: 24, kind: 'text' },
  { header: 'Done by email', key: 'doneByEmail', width: 28, kind: 'text' },
  { header: 'Other details', key: 'otherDetails', width: 40, kind: 'text' },
];

/** Keys that have their own column; every other detail key goes to "Other details". */
const OWN_COLUMN_DETAIL_KEYS: ReadonlySet<string> = new Set(['expectedFinishDate', 'reassignedTo']);

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));

/** 'HH:mm' in local time; '' for an invalid Date. */
function localTime(d: Date): string {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return '';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** A stored detail value as cell text: '' when absent, a string as is, anything else as JSON. */
function storedValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export interface StaffLogsWorkbookInput {
  logs: JobActionLog[];
  /** All jobs (deleted ones included); null when they could not be loaded. */
  jobs: Job[] | null;
  /** All users; null when they could not be loaded. */
  users: User[] | null;
  /** Finished title lines (buildTitleLines + order line + staffLogsNotes). */
  title: string[];
}

export function buildStaffLogsWorkbook(input: StaffLogsWorkbookInput): ExcelJS.Workbook {
  const { logs, jobs, users, title } = input;
  const workbook = new ExcelJS.Workbook();

  const jobsByDocId = new Map<string, Job>();
  for (const job of jobs ?? []) {
    if (job.id && !jobsByDocId.has(job.id)) jobsByDocId.set(job.id, job);
  }
  const usersByUid = new Map<string, User>();
  for (const user of users ?? []) {
    if (user.uid && !usersByUid.has(user.uid)) usersByUid.set(user.uid, user);
  }

  const rows = logs.map((log) => {
    const job = log.jobId ? jobsByDocId.get(log.jobId) : undefined;
    const details = log.details ?? {};

    const storedReassignedTo = storedValue(details.reassignedTo);
    const reassignedUser =
      typeof details.reassignedTo === 'string' ? usersByUid.get(details.reassignedTo) : undefined;
    const reassignedTo = (reassignedUser ? staffDisplayName(reassignedUser) : '') || storedReassignedTo;

    const rest = Object.fromEntries(
      Object.entries(details).filter(([key]) => !OWN_COLUMN_DETAIL_KEYS.has(key))
    );

    return {
      date: log.timestamp,
      time: localTime(log.timestamp),
      action: staffLogActionLabel(log.action),
      jobId: job ? job.jobId : log.jobId,
      customerCode: job ? job.customerCode ?? '' : '',
      customerName: job ? job.customerName ?? '' : '',
      expectedFinishDate: storedValue(details.expectedFinishDate),
      reassignedTo,
      doneBy: log.userName || log.performedByName || '',
      doneByEmail: log.userEmail ?? '',
      otherDetails: Object.keys(rest).length > 0 ? JSON.stringify(rest) : '',
    };
  });

  addListSheet(workbook, {
    sheetName: STAFF_LOGS_SHEET_NAME,
    titleLines: [...title],
    columns: STAFF_LOG_COLUMNS,
    rows,
  });

  return workbook;
}

/** Title lines that say which lookups could not be made. */
export function staffLogsNotes(jobs: Job[] | null, users: User[] | null): string[] {
  const notes: string[] = [];
  if (jobs === null) notes.push(JOBS_NOT_AVAILABLE_LINE);
  if (users === null) notes.push(USERS_NOT_AVAILABLE_LINE);
  return notes;
}

/**
 * `LIMS_StaffLogs_<name>_<yyyy-mm-dd>.xlsx`. In the name, every character that is
 * not a letter, a combining mark, a digit, '-' or '_' becomes '_'. Marks (\p{M})
 * are kept so Thai vowel and tone marks survive (owner ruling 2026-12-11; the
 * prompt's /[^\p{L}\p{N}_-]/gu turned them into '_'). An empty result uses the uid.
 */
export function staffLogsFileName(staffName: string, uid: string, date: Date): string {
  const safe = (staffName ?? '').replace(/[^\p{L}\p{M}\p{N}_-]/gu, '_');
  return exportFileName(`StaffLogs_${safe || uid}`, date);
}
