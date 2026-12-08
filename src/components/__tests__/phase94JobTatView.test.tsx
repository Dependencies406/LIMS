/** @vitest-environment jsdom */
/**
 * Phase 94 — the "Turnaround time (completed jobs)" section of JobDashboardView
 * (render only). The TAT object is written by hand; the counting is tested in
 * src/utils/__tests__/phase94JobTatStats.test.ts.
 */

import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { JobDashboardView } from '../jobs/JobDashboardView';
import type { JobDashboardStats } from '../../utils/jobDashboardStats';
import type { JobTatStats, TatOverall } from '../../utils/jobTatStats';

afterEach(() => cleanup());

const stats: JobDashboardStats = {
  totals: { countedJobs: 3, excludedCount: 0, totalItems: 0, totalInstruments: 0 },
  byStatus: [
    { key: 'Pending', label: 'Pending', count: 1 },
    { key: 'Proceeding', label: 'Proceeding', count: 0 },
    { key: 'In Progress', label: 'In Progress', count: 0 },
    { key: 'Completed', label: 'Completed', count: 2 },
    { key: 'Halt', label: 'Halt', count: 0 },
  ],
  byStaff: [],
  byMonth: { rows: [], earlier: 0, later: 0, noReceivedDate: 3 },
  byCustomer: [],
  byEquipmentType: [],
};

const overall = (over: Partial<TatOverall> = {}): TatOverall => ({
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
  ...over,
});

const NOTE =
  'TAT = days from Received Date to Completed Date. On time = completed on or before the expected finish date. ' +
  'Jobs completed before completion dates were recorded show under No completed date.';

const section = () => screen.getByTestId('job-dashboard-tat');

describe('Phase 94 JobDashboardView — TAT section', () => {
  it('absent when `tat` is not given', () => {
    render(<JobDashboardView stats={stats} loading={false} />);
    expect(screen.queryByTestId('job-dashboard-tat')).toBeNull();
    expect(screen.queryByText('Turnaround time (completed jobs)')).toBeNull();
  });

  it('placed directly after "Jobs by status", with title and note', () => {
    const tat: JobTatStats = { overall: overall(), byStaff: [] };
    render(<JobDashboardView stats={stats} loading={false} tat={tat} />);
    const statusSection = screen.getByTestId('job-dashboard-status');
    expect(statusSection.nextElementSibling).toBe(section());
    expect(within(section()).getByRole('heading').textContent).toBe('Turnaround time (completed jobs)');
    expect(within(section()).getByText(NOTE)).toBeTruthy();
  });

  it('exact lines with values; muted lines each shown when > 0', () => {
    const tat: JobTatStats = {
      overall: overall({
        completedJobs: 60,
        tatJobs: 7,
        averageTatDays: 4.3,
        onTime: 5,
        late: 3,
        onTimePercent: 63,
        noCompletedDate: 48,
        noReceivedDate: 2,
        datesOutOfOrder: 1,
        noExpectedFinish: 4,
      }),
      byStaff: [],
    };
    render(<JobDashboardView stats={stats} loading={false} tat={tat} />);
    expect(screen.getByTestId('tat-average').textContent).toBe('Average TAT: 4.3 days (7 jobs)');
    expect(screen.getByTestId('tat-on-time').textContent).toBe('On time: 5 of 8 (63%)');
    expect(screen.getAllByTestId('tat-muted').map((p) => p.textContent)).toEqual([
      'No completed date: 48',
      'No received date: 2',
      'Completed before received date: 1',
      'No expected finish date: 4',
    ]);
  });

  it('"—" when there is nothing to average; muted lines at 0 are hidden', () => {
    const tat: JobTatStats = { overall: overall({ completedJobs: 48, noCompletedDate: 48 }), byStaff: [] };
    render(<JobDashboardView stats={stats} loading={false} tat={tat} />);
    expect(screen.getByTestId('tat-average').textContent).toBe('Average TAT: —');
    expect(screen.getByTestId('tat-on-time').textContent).toBe('On time: —');
    expect(screen.getAllByTestId('tat-muted').map((p) => p.textContent)).toEqual(['No completed date: 48']);
    expect(screen.queryByTestId('tat-staff-table')).toBeNull();
  });

  it('staff table rows: columns, values, "—" for nulls', () => {
    const tat: JobTatStats = {
      overall: overall({ completedJobs: 3, tatJobs: 2, averageTatDays: 2, onTime: 1, late: 1, onTimePercent: 50 }),
      byStaff: [
        { key: 'uid-a', label: 'Anan Dee', jobs: 2, tatJobs: 2, averageTatDays: 2, onTime: 1, late: 1, onTimePercent: 50 },
        { key: '__unassigned__', label: 'Unassigned', jobs: 1, tatJobs: 0, averageTatDays: null, onTime: 0, late: 0, onTimePercent: null },
      ],
    };
    render(<JobDashboardView stats={stats} loading={false} tat={tat} />);
    const table = screen.getByTestId('tat-staff-table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Staff',
      'Jobs',
      'Avg TAT (days)',
      'On time',
    ]);
    const rows = within(table).getAllByTestId('tat-staff-row');
    expect(rows.map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))).toEqual([
      ['Anan Dee', '2', '2', '1/2 (50%)'],
      ['Unassigned', '1', '—', '—'],
    ]);
  });
});
