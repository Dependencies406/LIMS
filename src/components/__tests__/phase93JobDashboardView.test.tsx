/** @vitest-environment jsdom */
/**
 * Phase 93 — JobDashboardView renders the numbers it is given (render only).
 * The stats object is written by hand; the counting itself is tested in
 * src/utils/__tests__/phase93JobDashboardStats.test.ts.
 */

import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { JobDashboardView } from '../jobs/JobDashboardView';
import type { JobDashboardStats } from '../../utils/jobDashboardStats';

afterEach(() => cleanup());

const months = [
  '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-07',
  '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01',
];
const monthNames = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'];

const makeStats = (over: Partial<JobDashboardStats> = {}): JobDashboardStats => ({
  totals: { countedJobs: 7, excludedCount: 3, totalItems: 12, totalInstruments: 9 },
  byStatus: [
    { key: 'Pending', label: 'Pending', count: 2 },
    { key: 'Proceeding', label: 'Proceeding', count: 0 },
    { key: 'In Progress', label: 'In Progress', count: 1 },
    { key: 'Completed', label: 'Completed', count: 4 },
    { key: 'Halt', label: 'Halt', count: 0 },
  ],
  byStaff: [
    { key: 'uid-1', label: 'Somchai Jaidee', count: 5, open: 2 },
    { key: '__unassigned__', label: 'Unassigned', count: 2, open: 1 },
  ],
  byMonth: {
    rows: months.map((k, i) => ({
      key: k,
      label: `${monthNames[i]} ${k.slice(0, 4)}`,
      count: k === '2026-01' ? 4 : 0,
    })),
    earlier: 1,
    later: 0,
    noReceivedDate: 2,
  },
  byCustomer: [{ key: 'C01', label: 'Alpha Co', count: 7 }],
  byEquipmentType: [],
  ...over,
});

const rowText = (section: HTMLElement, label: string): string => {
  const row = within(section).getByText(label).closest('[data-testid="job-dashboard-row"]');
  expect(row).not.toBeNull();
  return (row as HTMLElement).textContent ?? '';
};

describe('Phase 93 JobDashboardView', () => {
  it('shows the totals, the excluded note and the five section headings', () => {
    render(<JobDashboardView stats={makeStats()} loading={false} />);
    expect(screen.getByText('Jobs counted').previousSibling?.textContent).toBe('7');
    expect(screen.getByText('Instrument items').previousSibling?.textContent).toBe('12');
    expect(screen.getByTestId('job-dashboard-excluded').textContent).toBe('Void / Superseded jobs not counted: 3');
    expect(within(screen.getByTestId('job-dashboard-status')).getByText('Jobs by status')).toBeTruthy();
    expect(within(screen.getByTestId('job-dashboard-staff')).getByText('Jobs per staff member')).toBeTruthy();
    expect(within(screen.getByTestId('job-dashboard-month')).getByText('Jobs per month (received date)')).toBeTruthy();
    expect(within(screen.getByTestId('job-dashboard-customer')).getByText('Jobs per customer')).toBeTruthy();
    expect(within(screen.getByTestId('job-dashboard-equipment-type')).getByText('Items per equipment type')).toBeTruthy();
  });

  it('prints labels with their counts (staff with open jobs, month extra lines)', () => {
    render(<JobDashboardView stats={makeStats()} loading={false} />);
    const status = screen.getByTestId('job-dashboard-status');
    expect(rowText(status, 'Completed')).toBe('Completed4');
    expect(rowText(status, 'Halt')).toBe('Halt0');

    const staff = screen.getByTestId('job-dashboard-staff');
    expect(rowText(staff, 'Somchai Jaidee')).toBe('Somchai Jaidee5(2 open)');
    expect(rowText(staff, 'Unassigned')).toBe('Unassigned2(1 open)');

    const month = screen.getByTestId('job-dashboard-month');
    expect(within(month).getAllByTestId('job-dashboard-row')).toHaveLength(14); // 12 months + Earlier + No received date
    expect(rowText(month, 'Jan 2026')).toBe('Jan 20264');
    expect(rowText(month, 'Earlier')).toBe('Earlier1');
    expect(rowText(month, 'No received date')).toBe('No received date2');
    expect(within(month).queryByText('Later')).toBeNull(); // only shown when > 0

    expect(rowText(screen.getByTestId('job-dashboard-customer'), 'Alpha Co')).toBe('Alpha Co7');
  });

  it('shows the Later line when it is above zero', () => {
    const base = makeStats();
    render(<JobDashboardView stats={{ ...base, byMonth: { ...base.byMonth, later: 3 } }} loading={false} />);
    expect(rowText(screen.getByTestId('job-dashboard-month'), 'Later')).toBe('Later3');
  });

  it('bar width is count / max in that section', () => {
    render(<JobDashboardView stats={makeStats()} loading={false} />);
    const status = screen.getByTestId('job-dashboard-status');
    const row = within(status).getByText('Pending').closest('[data-testid="job-dashboard-row"]') as HTMLElement;
    const bar = row.querySelector('[aria-hidden="true"] > span') as HTMLElement;
    expect(bar.style.width).toBe('50%'); // 2 / 4
  });

  it('an empty section shows "No data"', () => {
    render(<JobDashboardView stats={makeStats()} loading={false} />);
    const types = screen.getByTestId('job-dashboard-equipment-type');
    expect(within(types).getByText('No data')).toBeTruthy();
    expect(within(types).queryAllByTestId('job-dashboard-row')).toHaveLength(0);
    // the other sections have data
    expect(within(screen.getByTestId('job-dashboard-customer')).queryByText('No data')).toBeNull();
  });

  it('correction: Unique instruments card, "<n> items · <m> instruments" rows, a (name only) row, the note', () => {
    const stats = makeStats({
      byEquipmentType: [
        { key: 't-utm', label: 'Universal Testing Machine', count: 8, instruments: 5 },
        { key: 'name:UTM Machine', label: 'UTM Machine (name only)', count: 2, instruments: 2 },
        { key: '__type_not_set__', label: 'Type not set', count: 2, instruments: 1 },
      ],
    });
    render(<JobDashboardView stats={stats} loading={false} />);
    expect(screen.getByText('Unique instruments').previousSibling?.textContent).toBe('9');

    const types = screen.getByTestId('job-dashboard-equipment-type');
    expect(rowText(types, 'Universal Testing Machine')).toBe('Universal Testing Machine8 items · 5 instruments');
    expect(rowText(types, 'UTM Machine (name only)')).toBe('UTM Machine (name only)2 items · 2 instruments');
    expect(rowText(types, 'Type not set')).toBe('Type not set2 items · 1 instruments');
    expect(
      within(types).getByText(
        'Items = calibrations in jobs. Instruments = unique customer + serial number (an item without a serial number counts as its own instrument). "(name only)" = the item\'s equipment name matches no active type in Certificate Number Manager.',
      ),
    ).toBeTruthy();
    // bar width still from items: 2 / 8
    const row = within(types).getByText('Type not set').closest('[data-testid="job-dashboard-row"]') as HTMLElement;
    expect((row.querySelector('[aria-hidden="true"] > span') as HTMLElement).style.width).toBe('25%');
  });

  it('loading shows the loading line and no sections', () => {
    render(<JobDashboardView stats={makeStats()} loading={true} />);
    expect(screen.getByText('Loading jobs...')).toBeTruthy();
    expect(screen.queryByTestId('job-dashboard-status')).toBeNull();
  });
});
