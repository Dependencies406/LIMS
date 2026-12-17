import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDateDMY } from '../../services/customerEquipmentHistory';
import {
  EMPTY_CALIBRATED_FILTER,
  calibratedCustomerOptions,
  calibratedTypeOptions,
  filterCalibratedRows,
  sortCalibratedRows,
  type CalibratedFilter,
  type CalibratedInstrumentRow,
  type CalibratedSortKey,
  type SortDirection,
} from '../../services/calibratedInstrumentsView';
import { OpenJobBadge } from './OpenJobBadge';
import { useToast } from '../../hooks/useToast';
import { auth } from '../../services/firebase';
import { userService } from '../../services/userService';
import { getCompanyInfo } from '../../services/companyInfoService';
import { staffDisplayName } from '../../utils/jobDashboardStats';
import { buildTitleLines, exportFileName } from '../../services/listExport/listWorkbook';
import {
  CALIBRATED_LIST_NAME,
  REGISTER_NOT_AVAILABLE_LINE,
  buildCalibratedWorkbook,
  calibratedFilterText,
  calibratedOrderLine,
} from '../../services/listExport/calibratedWorkbook';
import { downloadWorkbook } from '../../services/listExport/downloadWorkbook';

const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap';
const TD = 'px-4 py-3 text-sm text-gray-600 whitespace-nowrap';
const INPUT = 'rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none';

/** The first click on a header: newest calibration first; soonest due first. */
const FIRST_DIRECTION: Record<CalibratedSortKey, SortDirection> = {
  calibrationDate: 'desc',
  dueDate: 'asc',
};

/**
 * Phase 97B: the signed-in user's name, looked up at click time. This tab does
 * not call useAuth (it is also rendered outside an AuthProvider in tests). The
 * app's current user is the users/{uid} document of the Firebase auth uid
 * (AuthContext: ensureUserDocument(firebaseUser.uid)). Any failure → ''.
 */
async function signedInUserName(): Promise<string> {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) return '';
    return staffDisplayName(await userService.getUserById(uid));
  } catch {
    return '';
  }
}

/** The company name for the title; a failure → '' and the export goes ahead. */
async function companyNameForTitle(): Promise<string> {
  try {
    return (await getCompanyInfo())?.companyName ?? '';
  } catch {
    return '';
  }
}

interface Props {
  rows: CalibratedInstrumentRow[];
  /** The instrument register failed to load: Machine name shows "—". */
  registerFailed: boolean;
}

/**
 * Phase 96 — "All calibrated": every instrument's latest Completed calibration
 * with its next due date (O2, O5-O7, O9-O11). Phase 97B: "Export Excel" writes
 * the rows on screen (current filters and order).
 */
export const CalibratedInstrumentsTab: React.FC<Props> = ({ rows, registerFailed }) => {
  const { success, error: showError } = useToast();
  const [exporting, setExporting] = useState(false);
  const [filter, setFilter] = useState<CalibratedFilter>(EMPTY_CALIBRATED_FILTER);
  const [sortKey, setSortKey] = useState<CalibratedSortKey>('calibrationDate');
  const [direction, setDirection] = useState<SortDirection>('desc');

  const customerOptions = useMemo(() => calibratedCustomerOptions(rows), [rows]);
  const typeOptions = useMemo(() => calibratedTypeOptions(rows), [rows]);
  const visible = useMemo(
    () => sortCalibratedRows(filterCalibratedRows(rows, filter), sortKey, direction),
    [rows, filter, sortKey, direction]
  );

  const set = (patch: Partial<CalibratedFilter>) => setFilter((f) => ({ ...f, ...patch }));

  // Phase 97B (R1): exactly the rows the table shows, in its order.
  const handleExport = async () => {
    if (exporting || visible.length === 0) return;
    setExporting(true);
    try {
      const [exportedBy, companyName] = await Promise.all([signedInUserName(), companyNameForTitle()]);
      const exportedAt = new Date();
      const workbook = buildCalibratedWorkbook({
        rows: visible,
        registerFailed,
        title: [
          ...buildTitleLines({
            companyName,
            listName: CALIBRATED_LIST_NAME,
            exportedAt,
            exportedBy,
            filterText: calibratedFilterText(filter),
            rowCount: visible.length,
          }),
          calibratedOrderLine(sortKey, direction),
          ...(registerFailed ? [REGISTER_NOT_AVAILABLE_LINE] : []),
        ],
      });
      await downloadWorkbook(workbook, exportFileName('AllCalibrated', exportedAt));
      success('All calibrated exported to Excel');
    } catch (err) {
      console.error('Error exporting All calibrated:', err);
      showError('Failed to export');
    } finally {
      setExporting(false);
    }
  };

  const onSort = (key: CalibratedSortKey) => {
    if (key === sortKey) {
      setDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setDirection(FIRST_DIRECTION[key]);
    }
  };

  const sortHeader = (key: CalibratedSortKey, label: string) => {
    const active = key === sortKey;
    return (
      <th
        className={TH}
        aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        <button
          type="button"
          onClick={() => onSort(key)}
          className={`inline-flex items-center gap-1 uppercase tracking-wider hover:text-gray-900 ${
            active ? 'text-gray-900' : ''
          }`}
        >
          {label}
          <span aria-hidden="true">{active ? (direction === 'asc' ? '▲' : '▼') : '↕'}</span>
        </button>
      </th>
    );
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <input
          type="search"
          aria-label="Search"
          placeholder="Search customer, machine, type, model, serial, certificate…"
          value={filter.search}
          onChange={(e) => set({ search: e.target.value })}
          className={`${INPUT} w-full sm:w-80`}
        />
        <select
          aria-label="Customer"
          value={filter.customerCode}
          onChange={(e) => set({ customerCode: e.target.value })}
          className={INPUT}
        >
          <option value="">All customers</option>
          {customerOptions.map((c) => (
            <option key={c.customerCode} value={c.customerCode}>
              {c.customerName ? `${c.customerCode} — ${c.customerName}` : c.customerCode}
            </option>
          ))}
        </select>
        <select
          aria-label="Calibration type"
          value={filter.calibrationType}
          onChange={(e) => set({ calibrationType: e.target.value })}
          className={INPUT}
        >
          <option value="">All calibration types</option>
          {typeOptions.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <label className="flex flex-col text-xs text-gray-500">
          Due from
          <input
            type="month"
            aria-label="Due from"
            value={filter.dueFrom}
            onChange={(e) => set({ dueFrom: e.target.value })}
            className={INPUT}
          />
        </label>
        <label className="flex flex-col text-xs text-gray-500">
          Due to
          <input
            type="month"
            aria-label="Due to"
            value={filter.dueTo}
            onChange={(e) => set({ dueTo: e.target.value })}
            className={INPUT}
          />
        </label>
        <button type="button" onClick={() => setFilter(EMPTY_CALIBRATED_FILTER)} className="btn btn-secondary">
          Clear
        </button>
        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={exporting || visible.length === 0}
          className="btn btn-secondary whitespace-nowrap disabled:opacity-50"
        >
          {exporting ? 'Exporting…' : '📥 Export Excel'}
        </button>
      </div>

      {registerFailed && (
        <p className="mb-3 text-sm text-amber-700">
          The instrument register could not be loaded, so Machine name is not shown.
        </p>
      )}

      <p className="mb-2 text-xs text-gray-500">
        Showing {visible.length} of {rows.length}
      </p>

      {visible.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">No instruments match the filters</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className={TH}>Customer code</th>
                <th className={TH}>Customer name</th>
                <th className={TH}>Calibration type</th>
                <th className={TH}>Machine name</th>
                <th className={TH}>Manufacturer</th>
                <th className={TH}>Model</th>
                <th className={TH}>Serial No.</th>
                <th className={TH}>Certificate No.</th>
                {sortHeader('calibrationDate', 'Calibration date')}
                {sortHeader('dueDate', 'Next due')}
                <th className={TH}>Contact person</th>
                <th className={TH}>Contact phone</th>
                <th className={TH}>Email</th>
                <th className={TH}>Job</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {visible.map((r) => (
                <tr key={r.key} data-testid="calibrated-row" className={r.noDate ? 'bg-amber-50' : undefined}>
                  <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
                    {r.customerCode ? (
                      <Link
                        to={`/customers/${encodeURIComponent(r.customerCode)}`}
                        className="text-primary-600 hover:underline"
                      >
                        {r.customerCode}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    <div>{r.customerName || '—'}</div>
                    {!r.customerCode && (
                      <div className="text-xs text-gray-500">
                        Not linked to a customer — open the job and choose the customer
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">{r.calibrationType || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{registerFailed ? '—' : r.machineName || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{r.manufacturer || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{r.model || '—'}</td>
                  <td className={TD}>{r.serialNumber || '—'}</td>
                  <td className={TD}>{r.certificateNumber || '—'}</td>
                  <td className={r.noDate ? 'px-4 py-3 text-sm font-medium text-amber-700' : TD}>
                    {r.noDate ? 'No calibration date — open the job to fix it' : formatDateDMY(r.calibrationDate)}
                  </td>
                  <td className={TD}>{formatDateDMY(r.dueDate)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{r.contact || '—'}</td>
                  <td className={TD}>
                    {r.phone ? (
                      <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="text-primary-600 hover:underline">
                        {r.phone}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {r.email ? (
                      <a href={`mailto:${r.email}`} className="text-primary-600 hover:underline">
                        {r.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="whitespace-nowrap">
                      <Link to={`/jobs/${encodeURIComponent(r.jobDocId)}`} className="text-primary-600 hover:underline">
                        {r.jobId}
                      </Link>
                    </div>
                    <OpenJobBadge openJob={r.openJob} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
