/**
 * Phase 94 — computeJobTatStats (Jobs page Overview, turnaround time).
 *
 * Every expected number below is counted by hand from the fixture next to it,
 * not computed by the code under test.
 */

import { describe, it, expect } from 'vitest';
import type { Job, User } from '../../types';
import { computeJobTatStats } from '../jobTatStats';

let seq = 0;
const makeJob = (over: Partial<Job> = {}): Job => {
  seq += 1;
  return {
    id: `job-${seq}`,
    jobId: `SCS-CAL-${String(26000 + seq)}`,
    title: `Job ${seq}`,
    status: 'Completed',
    customerCode: 'C01',
    customerContact: '',
    equipment: [],
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
    createdBy: 'test',
    ...over,
  } as Job;
};

const makeUser = (over: Partial<User>): User =>
  ({ uid: 'x', email: '', firstName: '', lastName: '', displayName: '', role: 'staff', ...over }) as User;

const done = (over: Partial<Job> = {}): Job => makeJob({ status: 'Completed', ...over });

describe('Phase 94 computeJobTatStats — overall', () => {
  it('empty input: zeros and nulls', () => {
    const s = computeJobTatStats({ jobs: [], users: [] });
    expect(s).toEqual({
      overall: {
        completedJobs: 0,
        tatJobs: 0,
        averageTatDays: null,
        onTime: 0,
        late: 0,
        onTimePercent: null,
        noCompletedDate: 0,
        noReceivedDate: 0,
        datesOutOfOrder: 0,
        noExpectedFinish: 0,
      },
      byStaff: [],
    });
  });

  it('only Completed jobs count; Void and Superseded excluded', () => {
    const jobs = [
      makeJob({ status: 'Pending', startDate: '2026-01-01', completedDate: '2026-01-05' }),
      makeJob({ status: 'In Progress', startDate: '2026-01-01', completedDate: '2026-01-05' }),
      makeJob({ status: 'Void', startDate: '2026-01-01', completedDate: '2026-01-05' }),
      makeJob({ status: 'Superseded', startDate: '2026-01-01', completedDate: '2026-01-05' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-05' }),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall.completedJobs).toBe(1);
    expect(s.overall.tatJobs).toBe(1);
    expect(s.overall.averageTatDays).toBe(4);
  });

  it('no completed date (missing, blank, invalid): counted there and nowhere else', () => {
    const jobs = [
      done({ startDate: '2026-01-01', expectedFinishDate: '2026-01-10' }),
      done({ startDate: '2026-01-01', completedDate: '   ', expectedFinishDate: '2026-01-10' }),
      done({ startDate: '2026-01-01', completedDate: '2026-02-30', expectedFinishDate: '2026-01-10' }),
      done({ startDate: '2026-01-01', completedDate: '05/01/2026', expectedFinishDate: '2026-01-10' }),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall).toEqual({
      completedJobs: 4,
      tatJobs: 0,
      averageTatDays: null,
      onTime: 0,
      late: 0,
      onTimePercent: null,
      noCompletedDate: 4,
      noReceivedDate: 0,
      datesOutOfOrder: 0,
      noExpectedFinish: 0,
    });
    expect(s.byStaff).toEqual([]);
  });

  it('same-day TAT = 0; completed date is trimmed', () => {
    const s = computeJobTatStats({
      jobs: [done({ startDate: '2026-03-10', completedDate: ' 2026-03-10 ' })],
      users: [],
    });
    expect(s.overall.tatJobs).toBe(1);
    expect(s.overall.averageTatDays).toBe(0);
  });

  it('TAT counts calendar days across months and a leap day', () => {
    // 2028-02-27 -> 2028-03-01 = 3 days (27->28->29->1)
    const s = computeJobTatStats({
      jobs: [done({ startDate: '2028-02-27', completedDate: '2028-03-01' })],
      users: [],
    });
    expect(s.overall.averageTatDays).toBe(3);
  });

  it('average rounded to 1 decimal: 1, 2, 2 -> 1.7', () => {
    const jobs = [
      done({ startDate: '2026-01-01', completedDate: '2026-01-02' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-03' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-03' }),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall.tatJobs).toBe(3);
    expect(s.overall.averageTatDays).toBe(1.7);
  });

  it('dates out of order: not in TAT, counted; on time still judged', () => {
    const jobs = [
      done({ startDate: '2026-01-10', completedDate: '2026-01-05', expectedFinishDate: '2026-01-06' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-11' }),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall.datesOutOfOrder).toBe(1);
    expect(s.overall.tatJobs).toBe(1);
    expect(s.overall.averageTatDays).toBe(10);
    expect(s.overall.onTime).toBe(1);
    expect(s.overall.noExpectedFinish).toBe(1);
  });

  it('no received date (missing or invalid): counted; on time is independent', () => {
    const jobs = [
      done({ completedDate: '2026-01-05', expectedFinishDate: '2026-01-05' }),
      done({ startDate: 'n/a', completedDate: '2026-01-05', expectedFinishDate: '2026-01-04' }),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall.noReceivedDate).toBe(2);
    expect(s.overall.tatJobs).toBe(0);
    expect(s.overall.averageTatDays).toBeNull();
    expect(s.overall.onTime).toBe(1);
    expect(s.overall.late).toBe(1);
    expect(s.overall.onTimePercent).toBe(50);
  });

  it('on time: equal is on time, after is late, missing/invalid expected is counted apart', () => {
    const jobs = [
      done({ startDate: '2026-01-01', completedDate: '2026-01-05', expectedFinishDate: '2026-01-05' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-05', expectedFinishDate: '2026-01-09' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-06', expectedFinishDate: '2026-01-05' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-06' }),
      done({ startDate: '2026-01-01', completedDate: '2026-01-06', expectedFinishDate: 'next week' }),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall.onTime).toBe(2);
    expect(s.overall.late).toBe(1);
    expect(s.overall.onTimePercent).toBe(67); // 2/3 = 66.67 -> 67
    expect(s.overall.noExpectedFinish).toBe(2);
    expect(s.overall.tatJobs).toBe(5);
  });

  it('on-time percent rounds to a whole number: 1/8 = 12.5 -> 13', () => {
    const jobs = [
      done({ completedDate: '2026-01-05', expectedFinishDate: '2026-01-05' }),
      ...Array.from({ length: 7 }, () => done({ completedDate: '2026-01-06', expectedFinishDate: '2026-01-05' })),
    ];
    const s = computeJobTatStats({ jobs, users: [] });
    expect(s.overall.onTime).toBe(1);
    expect(s.overall.late).toBe(7);
    expect(s.overall.onTimePercent).toBe(13);
  });
});

describe('Phase 94 computeJobTatStats — byStaff', () => {
  it('uid and legacy name of the same user merge; label from the user; Unassigned last', () => {
    const users = [
      makeUser({ uid: 'uid-a', firstName: 'Anan', lastName: 'Dee' }),
      makeUser({ uid: 'uid-b', firstName: 'Boon', lastName: 'Kit' }),
    ];
    const jobs = [
      // Unassigned: 1 job, TAT 2, on time
      done({ startDate: '2026-01-01', completedDate: '2026-01-03', expectedFinishDate: '2026-01-03' }),
      // Anan: by uid and by legacy name -> one row, 2 jobs
      done({ assignedStaff: 'uid-a', startDate: '2026-01-01', completedDate: '2026-01-02', expectedFinishDate: '2026-01-01' }),
      done({ assignedStaff: 'Anan Dee', startDate: '2026-01-01', completedDate: '2026-01-04', expectedFinishDate: '2026-01-05' }),
      // Boon: 2 jobs, one without received date, none with expected finish
      done({ assignedStaff: 'uid-b', startDate: '2026-01-01', completedDate: '2026-01-01' }),
      done({ assignedStaff: 'uid-b', completedDate: '2026-01-01' }),
      // Unknown legacy name: its own row, label = raw value
      done({ assignedStaff: 'Old Tech', startDate: '2026-01-01', completedDate: '2026-01-11', expectedFinishDate: '2026-01-11' }),
      // No completed date: not in any staff row
      done({ assignedStaff: 'uid-a', startDate: '2026-01-01' }),
      // Not completed: not in any staff row
      makeJob({ status: 'In Progress', assignedStaff: 'uid-b', completedDate: '2026-01-02' }),
    ];
    const s = computeJobTatStats({ jobs, users });
    expect(s.byStaff).toEqual([
      { key: 'uid-a', label: 'Anan Dee', jobs: 2, tatJobs: 2, averageTatDays: 2, onTime: 1, late: 1, onTimePercent: 50 },
      { key: 'uid-b', label: 'Boon Kit', jobs: 2, tatJobs: 1, averageTatDays: 0, onTime: 0, late: 0, onTimePercent: null },
      { key: 'Old Tech', label: 'Old Tech', jobs: 1, tatJobs: 1, averageTatDays: 10, onTime: 1, late: 0, onTimePercent: 100 },
      { key: '__unassigned__', label: 'Unassigned', jobs: 1, tatJobs: 1, averageTatDays: 2, onTime: 1, late: 0, onTimePercent: 100 },
    ]);
    expect(s.overall.completedJobs).toBe(7);
    expect(s.overall.noCompletedDate).toBe(1);
  });

  it('Unassigned stays last even with the most jobs; ties sort by label', () => {
    const users = [
      makeUser({ uid: 'uid-z', firstName: 'Zed', lastName: '' }),
      makeUser({ uid: 'uid-c', firstName: 'Chai', lastName: '' }),
    ];
    const jobs = [
      done({ completedDate: '2026-01-01' }),
      done({ completedDate: '2026-01-01' }),
      done({ completedDate: '2026-01-01' }),
      done({ assignedStaff: 'uid-z', completedDate: '2026-01-01' }),
      done({ assignedStaff: 'uid-c', completedDate: '2026-01-01' }),
    ];
    const s = computeJobTatStats({ jobs, users });
    expect(s.byStaff.map((r) => [r.label, r.jobs])).toEqual([
      ['Chai', 1],
      ['Zed', 1],
      ['Unassigned', 3],
    ]);
  });

  it('staff rows exclude Void and Superseded', () => {
    const users = [makeUser({ uid: 'uid-a', firstName: 'Anan', lastName: 'Dee' })];
    const jobs = [
      makeJob({ status: 'Void', assignedStaff: 'uid-a', completedDate: '2026-01-01' }),
      makeJob({ status: 'Superseded', assignedStaff: 'uid-a', completedDate: '2026-01-01' }),
    ];
    const s = computeJobTatStats({ jobs, users });
    expect(s.byStaff).toEqual([]);
    expect(s.overall.completedJobs).toBe(0);
  });
});
