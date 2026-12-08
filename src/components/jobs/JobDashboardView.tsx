/**
 * Phase 93 — Jobs page "Overview" tab. Render only: every number comes from
 * computeJobDashboardStats (src/utils/jobDashboardStats.ts). Bars are plain
 * Tailwind divs; each count is printed as text, so no number depends on a bar.
 */

import React from 'react';
import { DASHBOARD_LABELS, type DashboardRow, type JobDashboardStats } from '../../utils/jobDashboardStats';
import type { JobTatStats } from '../../utils/jobTatStats';

interface JobDashboardViewProps {
  stats: JobDashboardStats;
  loading: boolean;
  /** Phase 94: turnaround time. When not given, no TAT section is shown. */
  tat?: JobTatStats;
}

interface BarRow extends DashboardRow {
  /** Extra text after the count (staff: open jobs). */
  note?: string;
  /** Replaces the printed count (equipment types: "<n> items · <m> instruments"); the bar still uses count. */
  countText?: string;
  /** Lines below the main rows (month: Earlier / Later / No received date). */
  muted?: boolean;
}

export const EQUIPMENT_TYPE_NOTE =
  'Items = calibrations in jobs. Instruments = unique customer + serial number (an item without a serial number ' +
  'counts as its own instrument). "(name only)" = the item\'s equipment name matches no active type in ' +
  'Certificate Number Manager.';

const percent = (count: number, max: number): number => (max > 0 ? (count / max) * 100 : 0);

const BarList: React.FC<{ rows: BarRow[] }> = ({ rows }) => {
  const max = rows.reduce((m, r) => Math.max(m, r.count), 0);
  if (max === 0) {
    return <p className="text-sm text-gray-500">No data</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li
          key={row.key}
          data-testid="job-dashboard-row"
          className={`flex items-center gap-2 text-sm ${row.muted ? 'text-gray-500' : 'text-gray-700'}`}
        >
          <span className="w-28 sm:w-44 flex-shrink-0 truncate" title={row.label}>
            {row.label}
          </span>
          <span className="flex-1 min-w-0 h-3 rounded bg-gray-100" aria-hidden="true">
            <span
              className={`block h-3 rounded ${row.muted ? 'bg-gray-400' : 'bg-primary-500'}`}
              style={{ width: `${percent(row.count, max)}%` }}
            />
          </span>
          <span className="flex-shrink-0 text-right tabular-nums">
            <span className="font-medium">{row.countText ?? row.count}</span>
            {row.note && <span className="ml-1 text-xs text-gray-500">{row.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
};

const Section: React.FC<{ title: string; testId: string; note?: string; children: React.ReactNode }> = ({
  title,
  testId,
  note,
  children,
}) => (
  <section data-testid={testId} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
    <h2 className={`text-sm font-semibold text-gray-800 ${note ? 'mb-1' : 'mb-3'}`}>{title}</h2>
    {note && <p className="text-xs text-gray-500 mb-3">{note}</p>}
    {children}
  </section>
);

export const TAT_NOTE =
  'TAT = days from Received Date to Completed Date. On time = completed on or before the expected finish date. ' +
  'Jobs completed before completion dates were recorded show under No completed date.';

const dash = '—';

const onTimeText = (onTime: number, late: number, pct: number | null): string =>
  pct === null ? dash : `${onTime}/${onTime + late} (${pct}%)`;

/** Phase 94 — turnaround time section (render only; numbers from computeJobTatStats). */
const TatSection: React.FC<{ tat: JobTatStats }> = ({ tat }) => {
  const o = tat.overall;
  const muted: { key: string; text: string; n: number }[] = [
    { key: 'no-completed', text: 'No completed date', n: o.noCompletedDate },
    { key: 'no-received', text: 'No received date', n: o.noReceivedDate },
    { key: 'out-of-order', text: 'Completed before received date', n: o.datesOutOfOrder },
    { key: 'no-expected', text: 'No expected finish date', n: o.noExpectedFinish },
  ].filter((m) => m.n > 0);
  return (
    <Section title="Turnaround time (completed jobs)" testId="job-dashboard-tat" note={TAT_NOTE}>
      <div className="space-y-1 text-sm text-gray-700">
        <p data-testid="tat-average">
          {o.averageTatDays === null
            ? `Average TAT: ${dash}`
            : `Average TAT: ${o.averageTatDays} days (${o.tatJobs} jobs)`}
        </p>
        <p data-testid="tat-on-time">
          {o.onTimePercent === null
            ? `On time: ${dash}`
            : `On time: ${o.onTime} of ${o.onTime + o.late} (${o.onTimePercent}%)`}
        </p>
        {muted.map((m) => (
          <p key={m.key} data-testid="tat-muted" className="text-xs text-gray-500">
            {`${m.text}: ${m.n}`}
          </p>
        ))}
      </div>
      {tat.byStaff.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm" data-testid="tat-staff-table">
            <thead>
              <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
                <th className="py-1 pr-2 font-medium">Staff</th>
                <th className="py-1 px-2 font-medium text-right">Jobs</th>
                <th className="py-1 px-2 font-medium text-right">Avg TAT (days)</th>
                <th className="py-1 pl-2 font-medium text-right">On time</th>
              </tr>
            </thead>
            <tbody>
              {tat.byStaff.map((r) => (
                <tr key={r.key} data-testid="tat-staff-row" className="border-b border-gray-100 text-gray-700">
                  <td className="py-1 pr-2 truncate max-w-[12rem]" title={r.label}>{r.label}</td>
                  <td className="py-1 px-2 text-right tabular-nums">{r.jobs}</td>
                  <td className="py-1 px-2 text-right tabular-nums">{r.averageTatDays === null ? dash : r.averageTatDays}</td>
                  <td className="py-1 pl-2 text-right tabular-nums">{onTimeText(r.onTime, r.late, r.onTimePercent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
};

export const JobDashboardView: React.FC<JobDashboardViewProps> = ({ stats, loading, tat }) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading jobs...</div>
      </div>
    );
  }

  const { totals, byStatus, byStaff, byMonth, byCustomer, byEquipmentType } = stats;

  const staffRows: BarRow[] = byStaff.map((r) => ({ ...r, note: `(${r.open} open)` }));

  const equipmentTypeRows: BarRow[] = byEquipmentType.map((r) => ({
    ...r,
    countText: `${r.count} items · ${r.instruments} instruments`,
  }));

  const monthRows: BarRow[] = [
    ...byMonth.rows,
    { key: '__earlier__', label: DASHBOARD_LABELS.earlier, count: byMonth.earlier, muted: true },
    ...(byMonth.later > 0
      ? [{ key: '__later__', label: DASHBOARD_LABELS.later, count: byMonth.later, muted: true }]
      : []),
    {
      key: '__no_received_date__',
      label: DASHBOARD_LABELS.noReceivedDate,
      count: byMonth.noReceivedDate,
      muted: true,
    },
  ];

  return (
    <div className="space-y-4" data-testid="job-dashboard">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: 'Jobs counted', value: totals.countedJobs, color: 'text-gray-800', bg: 'bg-white' },
          { label: 'Instrument items', value: totals.totalItems, color: 'text-gray-800', bg: 'bg-white' },
          { label: 'Unique instruments', value: totals.totalInstruments, color: 'text-gray-800', bg: 'bg-white' },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} rounded-xl border border-gray-200 p-4 shadow-sm`}>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-xs text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-500" data-testid="job-dashboard-excluded">
        Void / Superseded jobs not counted: {totals.excludedCount}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Jobs by status" testId="job-dashboard-status">
          <BarList rows={byStatus} />
        </Section>
        {tat && <TatSection tat={tat} />}
        <Section title="Jobs per staff member" testId="job-dashboard-staff">
          <BarList rows={staffRows} />
        </Section>
        <Section title="Jobs per month (received date)" testId="job-dashboard-month">
          <BarList rows={monthRows} />
        </Section>
        <Section title="Jobs per customer" testId="job-dashboard-customer">
          <BarList rows={byCustomer} />
        </Section>
        <Section title="Items per equipment type" testId="job-dashboard-equipment-type" note={EQUIPMENT_TYPE_NOTE}>
          <BarList rows={equipmentTypeRows} />
        </Section>
      </div>
    </div>
  );
};
