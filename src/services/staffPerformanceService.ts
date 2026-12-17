import { jobService } from './jobService';
import { userService, matchUserFromAssignedStaffValue } from './userService';
import type { Job, StaffPerformanceMetrics, User } from '../types';
import { parseDateStringAsLocal } from '../utils/dateUtils';

const formatName = (user?: User): string => {
  if (!user) return '';
  return (
    user.displayName?.trim() ||
    `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
    user.email ||
    ''
  );
};

const toDateOnly = (value?: string): Date | null => {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
    ? parseDateStringAsLocal(value)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

export const staffPerformanceService = {
  async getAllStaffPerformance(): Promise<StaffPerformanceMetrics[]> {
    const [jobs, users] = await Promise.all([
      jobService.getAllJobs(),
      userService.getAllUsers(),
    ]);

    /** Merge jobs where the same person was saved as uid vs legacy display name. */
    const canonicalKeyForJob = (job: Job): string | null => {
      const raw = job.assignedStaff?.trim();
      if (!raw) return null;
      const user = matchUserFromAssignedStaffValue(raw, users);
      return user ? user.uid : raw;
    };

    const buckets = new Map<string, Job[]>();
    for (const job of jobs) {
      // App fix 31 (2026-12-16): counted the same way as Jobs > Overview —
      // Void, Superseded and deleted jobs are left out.
      if (job.isDeleted || job.status === 'Void' || job.status === 'Superseded') continue;
      const key = canonicalKeyForJob(job);
      if (!key) continue;
      const list = buckets.get(key);
      if (list) list.push(job);
      else buckets.set(key, [job]);
    }

    const metrics: StaffPerformanceMetrics[] = [];

    buckets.forEach((staffJobs, canonicalStaffId) => {
      const completedJobs = staffJobs.filter(job => job.status === 'Completed');

      const completedOnTime = completedJobs.filter(job => {
        const expected = toDateOnly(job.expectedFinishDate);
        const completed = toDateOnly(job.completedDate);
        if (!expected || !completed) return false;
        return completed <= expected;
      });

      const completedOverdue = completedJobs.filter(job => {
        const expected = toDateOnly(job.expectedFinishDate);
        const completed = toDateOnly(job.completedDate);
        if (!expected || !completed) return false;
        return completed > expected;
      });

      const totalJobsAssigned = staffJobs.length;
      // App fix 31: On-Time % = on time / (on time + late), as Jobs > Overview (it was
      // divided by every assigned job, open ones included).
      const judged = completedOnTime.length + completedOverdue.length;
      const onTimePercentage = judged > 0 ? (completedOnTime.length / judged) * 100 : 0;
      const overduePercentage = judged > 0 ? (completedOverdue.length / judged) * 100 : 0;

      // App fix 31: Avg Days = TAT, calendar days from the Received Date (startDate) to the
      // Completed Date (same day = 0), as Jobs > Overview (it used the Appointment Date).
      let averageCompletionDays: number | undefined;
      const completionDurations = completedJobs
        .map(job => {
          const start = toDateOnly(job.startDate);
          const completed = toDateOnly(job.completedDate);
          if (!start || !completed) return null;
          const days = Math.round(
            (Date.UTC(completed.getFullYear(), completed.getMonth(), completed.getDate()) -
              Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86_400_000
          );
          return days >= 0 ? days : null;
        })
        .filter((days): days is number => days !== null);

      if (completionDurations.length > 0) {
        const totalDays = completionDurations.reduce((sum, days) => sum + days, 0);
        averageCompletionDays = Math.round((totalDays / completionDurations.length) * 10) / 10;
      }

      const staffUser = matchUserFromAssignedStaffValue(canonicalStaffId, users);
      const resolvedName = formatName(staffUser);
      // App fix 33: a user id with no user behind it (deleted profile) is not shown raw.
      const rawKey = canonicalStaffId.trim();
      const staffName =
        resolvedName ||
        (/^[A-Za-z0-9]{20,}$/.test(rawKey) ? `Deleted user (${rawKey.slice(0, 6)}…)` : rawKey || 'Unknown');

      metrics.push({
        // New field names used by pages
        staffId: canonicalStaffId,
        staffName,
        totalJobsAssigned,
        jobsCompletedOnTime: completedOnTime.length,
        jobsCompletedOverdue: completedOverdue.length,
        jobsPending: staffJobs.filter(job => job.status === 'Pending').length,
        jobsInProgress: staffJobs.filter(job => job.status === 'Proceeding' || job.status === 'In Progress').length,
        onTimePercentage: Math.round(onTimePercentage * 100) / 100,
        overduePercentage: Math.round(overduePercentage * 100) / 100,
        averageCompletionDays,
        lastUpdated: new Date(),
        // Legacy field aliases required by StaffPerformanceMetrics
        userId: canonicalStaffId,
        userName: staffName,
        totalAssigned: totalJobsAssigned,
        completed: completedOnTime.length + completedOverdue.length,
        inProgress: staffJobs.filter(job => job.status === 'Proceeding' || job.status === 'In Progress').length,
        overdue: completedOverdue.length,
        onTimeCompletionRate: Math.round(onTimePercentage * 100) / 100,
      });
    });

    return metrics.sort((a, b) => (b.totalJobsAssigned ?? 0) - (a.totalJobsAssigned ?? 0));
  },

  async getStaffPerformance(staffId: string): Promise<StaffPerformanceMetrics | null> {
    const metrics = await this.getAllStaffPerformance();
    return metrics.find(item => item.staffId === staffId) || null;
  },
};
