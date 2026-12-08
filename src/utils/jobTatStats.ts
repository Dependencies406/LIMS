/**
 * Phase 94 — turnaround time (TAT) for the Jobs page Overview tab.
 *
 * Pure: no Firebase, no React, no `new Date()`. Dates are yyyy-mm-dd text; a day
 * count uses Date.UTC on the digits, so no time zone can move a date.
 *
 * Rules (Phase 94 prompt, Task 1c; owner ruling R5):
 *  - Counted jobs: the same as computeJobDashboardStats — Void and Superseded left out.
 *  - Completed jobs: counted jobs with status 'Completed'. For each:
 *      completedDate not a valid yyyy-mm-dd → noCompletedDate, nothing else for that job;
 *      TAT = calendar days from startDate (Received Date) to completedDate (same day = 0):
 *        startDate valid → TAT, or datesOutOfOrder when negative (not in TAT);
 *        startDate missing / invalid → noReceivedDate;
 *      On time = completedDate <= expectedFinishDate (both valid), else late;
 *        expectedFinishDate missing / invalid → noExpectedFinish. Independent of startDate.
 *  - byStaff: completed jobs WITH a valid completedDate, keyed and labelled as
 *    jobDashboardStats' byStaff (uid / legacy name of the same user merge; "Unassigned" last).
 */

import type { Job, User } from '../types';
import { matchUserFromAssignedStaffValue } from '../services/userService';
import { DASHBOARD_LABELS, UNASSIGNED_KEY, staffDisplayName } from './jobDashboardStats';
import { isIsoCalendarDate } from './jobCompletion';

export interface TatFigures {
  /** Completed jobs with a TAT (valid received date, not after the completed date). */
  tatJobs: number;
  /** Average TAT in days, 1 decimal; null when tatJobs = 0. */
  averageTatDays: number | null;
  onTime: number;
  late: number;
  /** onTime / (onTime + late) as a whole percent; null when onTime + late = 0. */
  onTimePercent: number | null;
}

export interface TatOverall extends TatFigures {
  /** Counted jobs with status 'Completed'. */
  completedJobs: number;
  noCompletedDate: number;
  noReceivedDate: number;
  /** Completed date before the received date (left out of TAT). */
  datesOutOfOrder: number;
  noExpectedFinish: number;
}

export interface TatStaffRow extends TatFigures {
  key: string;
  label: string;
  /** Completed jobs with a valid completed date. */
  jobs: number;
}

export interface JobTatStats {
  overall: TatOverall;
  byStaff: TatStaffRow[];
}

export interface JobTatInput {
  jobs: Job[];
  users: User[];
}

/** Same as computeJobDashboardStats' exclusion (jobDashboardStats.ts). */
const EXCLUDED_STATUSES = new Set<string>(['Void', 'Superseded']);

const MS_PER_DAY = 86_400_000;

const utcDay = (iso: string): number => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** The same order as jobDashboardStats' compareLabels. */
const compareLabels = (a: string, b: string): number => {
  const byLocale = a.localeCompare(b, 'en', { sensitivity: 'base' });
  if (byLocale !== 0) return byLocale;
  return a < b ? -1 : a > b ? 1 : 0;
};

const dateOf = (value: unknown): string | null => {
  const v = typeof value === 'string' ? value.trim() : '';
  return isIsoCalendarDate(v) ? v : null;
};

interface Accumulator {
  tatJobs: number;
  tatSum: number;
  onTime: number;
  late: number;
}

const emptyAccumulator = (): Accumulator => ({ tatJobs: 0, tatSum: 0, onTime: 0, late: 0 });

const figuresOf = (a: Accumulator): TatFigures => ({
  tatJobs: a.tatJobs,
  averageTatDays: a.tatJobs > 0 ? Math.round((a.tatSum / a.tatJobs) * 10) / 10 : null,
  onTime: a.onTime,
  late: a.late,
  onTimePercent: a.onTime + a.late > 0 ? Math.round((a.onTime / (a.onTime + a.late)) * 100) : null,
});

export function computeJobTatStats(input: JobTatInput): JobTatStats {
  const { jobs, users } = input;

  const all = emptyAccumulator();
  let completedJobs = 0;
  let noCompletedDate = 0;
  let noReceivedDate = 0;
  let datesOutOfOrder = 0;
  let noExpectedFinish = 0;

  const staff = new Map<string, { key: string; label: string; jobs: number; acc: Accumulator }>();
  let unassigned: { key: string; label: string; jobs: number; acc: Accumulator } | null = null;

  for (const job of jobs) {
    if (EXCLUDED_STATUSES.has(job.status as string)) continue;
    if (job.status !== 'Completed') continue;
    completedJobs += 1;

    const completed = dateOf(job.completedDate);
    if (!completed) {
      noCompletedDate += 1;
      continue;
    }

    // Staff row: same key and label rule as jobDashboardStats' byStaff.
    const raw = typeof job.assignedStaff === 'string' ? job.assignedStaff.trim() : '';
    let row: { key: string; label: string; jobs: number; acc: Accumulator };
    if (!raw) {
      if (!unassigned) {
        unassigned = { key: UNASSIGNED_KEY, label: DASHBOARD_LABELS.unassigned, jobs: 0, acc: emptyAccumulator() };
      }
      row = unassigned;
    } else {
      const user = matchUserFromAssignedStaffValue(raw, users);
      const key = user ? user.uid : raw;
      let found = staff.get(key);
      if (!found) {
        const label = (user && staffDisplayName(user)) || raw;
        found = { key, label, jobs: 0, acc: emptyAccumulator() };
        staff.set(key, found);
      }
      row = found;
    }
    row.jobs += 1;

    // TAT
    const received = dateOf(job.startDate);
    if (!received) {
      noReceivedDate += 1;
    } else {
      const days = (utcDay(completed) - utcDay(received)) / MS_PER_DAY;
      if (days < 0) {
        datesOutOfOrder += 1;
      } else {
        all.tatJobs += 1;
        all.tatSum += days;
        row.acc.tatJobs += 1;
        row.acc.tatSum += days;
      }
    }

    // On time
    const expected = dateOf(job.expectedFinishDate);
    if (!expected) {
      noExpectedFinish += 1;
    } else if (completed <= expected) {
      all.onTime += 1;
      row.acc.onTime += 1;
    } else {
      all.late += 1;
      row.acc.late += 1;
    }
  }

  const toRow = (r: { key: string; label: string; jobs: number; acc: Accumulator }): TatStaffRow => ({
    key: r.key,
    label: r.label,
    jobs: r.jobs,
    ...figuresOf(r.acc),
  });

  const byStaff = [...staff.values()]
    .map(toRow)
    .sort((a, b) => b.jobs - a.jobs || compareLabels(a.label, b.label));
  if (unassigned) byStaff.push(toRow(unassigned));

  return {
    overall: {
      completedJobs,
      ...figuresOf(all),
      noCompletedDate,
      noReceivedDate,
      datesOutOfOrder,
      noExpectedFinish,
    },
    byStaff,
  };
}
