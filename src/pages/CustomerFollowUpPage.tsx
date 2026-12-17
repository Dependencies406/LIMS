import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Customer } from '../types';
import { db, collection, onSnapshot, query, orderBy } from '../services/firebase';
import { firestoreToDate } from '../utils/dateUtils';
import { useJobs } from '../hooks/useJobs';
import { useToast } from '../hooks/useToast';
import {
  DUE_SOON_DAYS,
  buildEquipmentRows,
  describeDaysUntilDue,
  formatDateDMY,
  instrumentKeyOf,
  openJobsByInstrument,
} from '../services/customerEquipmentHistory';
import { subscribeToAllCustomerInstruments } from '../services/customerInstrumentService';
import type { CustomerInstrument } from '../services/customerInstrumentList';
import { buildCalibratedInstrumentRows } from '../services/calibratedInstrumentsView';
import { OpenJobBadge } from '../components/customers/OpenJobBadge';
import { CalibratedInstrumentsTab } from '../components/customers/CalibratedInstrumentsTab';

const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';

type FollowUpTab = 'due' | 'all';

/**
 * Two tabs (Phase 96): instruments that are overdue or due for recalibration
 * within DUE_SOON_DAYS, and every calibrated instrument. Only items of
 * Completed jobs count (O3). Derived live from jobs; nothing is stored.
 */
export const CustomerFollowUpPage: React.FC = () => {
  const { error: showError } = useToast();
  const { jobs, loading: jobsLoading, error: jobsError } = useJobs();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  // O1: the Due / overdue tab opens first, every visit.
  const [tab, setTab] = useState<FollowUpTab>('due');

  // The register gives the Machine name; if it fails, the rest still works.
  const [register, setRegister] = useState<CustomerInstrument[]>([]);
  const [registerFailed, setRegisterFailed] = useState(false);
  useEffect(
    () =>
      subscribeToAllCustomerInstruments(
        (list) => {
          setRegister(list);
          setRegisterFailed(false);
        },
        () => setRegisterFailed(true)
      ),
    []
  );

  useEffect(() => {
    const q = query(collection(db, 'customers'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setCustomers(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            customerCode: doc.id,
            ...doc.data(),
            createdAt: firestoreToDate(doc.data().createdAt),
            updatedAt: firestoreToDate(doc.data().updatedAt),
            // App fix 11: a customer in the Recycle Bin is not listed.
          })).filter((c) => !(c as { isDeleted?: boolean }).isDeleted) as Customer[]
        );
        setCustomersLoading(false);
      },
      (err) => {
        console.error('Error loading customers:', err);
        showError('Failed to load customers');
        setCustomersLoading(false);
      }
    );
    return unsubscribe;
  }, [showError]);

  const customersByCode = useMemo(() => new Map(customers.map((c) => [c.customerCode, c])), [customers]);

  const rows = useMemo(() => buildEquipmentRows(jobs, new Date(), { completedOnly: true }), [jobs]);
  const openJobs = useMemo(() => openJobsByInstrument(jobs), [jobs]);

  const followUp = useMemo(
    () =>
      rows
        .filter((r) => r.isLatest && (r.status === 'overdue' || r.status === 'due-soon'))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.customerCode.localeCompare(b.customerCode)),
    [rows]
  );

  const calibrated = useMemo(
    () => buildCalibratedInstrumentRows(rows, customers, registerFailed ? [] : register, openJobs),
    [rows, customers, register, registerFailed, openJobs]
  );

  const tabButton = (key: FollowUpTab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setTab(key)}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
        tab === key ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200/80' : 'text-gray-500 hover:text-gray-800'
      }`}
    >
      {label}
    </button>
  );

  const loading = jobsLoading || customersLoading;

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/customers" className="text-sm text-primary-600 hover:underline">
          ← Customers
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-3">Follow-up</h1>
        <p className="text-sm text-gray-600 mb-4">
          {tab === 'due'
            ? `Overdue or due within ${DUE_SOON_DAYS} days`
            : 'Every calibrated instrument: its latest calibration in a Completed job'}
        </p>

        <div role="tablist" aria-label="Follow-up" className="mb-6 inline-flex gap-1 rounded-lg bg-gray-100 p-1">
          {tabButton('due', loading || jobsError ? 'Due / overdue' : `Due / overdue (${followUp.length})`)}
          {tabButton('all', loading || jobsError ? 'All calibrated' : `All calibrated (${calibrated.length})`)}
        </div>

        {loading ? (
          <div className="card p-12 text-center text-gray-500">Loading...</div>
        ) : jobsError ? (
          <div className="card p-6 text-red-600">Follow-up unavailable: {jobsError}</div>
        ) : tab === 'all' ? (
          <CalibratedInstrumentsTab rows={calibrated} registerFailed={registerFailed} />
        ) : followUp.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">
            Nothing overdue or due in the next {DUE_SOON_DAYS} days
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className={TH}>Customer</th>
                  <th className={TH}>Contact person</th>
                  <th className={TH}>Phone</th>
                  <th className={TH}>Email</th>
                  <th className={TH}>Equipment type</th>
                  <th className={TH}>Serial No.</th>
                  <th className={TH}>Certificate No.</th>
                  <th className={TH}>Due date</th>
                  <th className={TH}>Days</th>
                  <th className={TH}>Job</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {followUp.map((r) => {
                  // Customer document first; the job's own typed value when that is empty
                  // or the job is not linked to a customer.
                  const customer = r.customerCode ? customersByCode.get(r.customerCode) : undefined;
                  const contact = (customer?.contact ?? '').trim() || r.jobCustomerContact;
                  const phone = (customer?.phone ?? '').trim() || r.jobCustomerPhone;
                  const email = (customer?.email ?? '').trim() || r.jobCustomerEmail;
                  const instrumentKey = instrumentKeyOf(r.customerCode, r.customerName, r.serialNumber, r.equipmentName);
                  const openJob = instrumentKey ? openJobs.get(instrumentKey) ?? null : null;
                  return (
                    <tr key={`${r.jobDocId}-${r.serialNumber}-${r.equipmentName}-${r.calibrationDate}-${r.certificateNumber}`}>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {r.customerCode ? (
                          <Link to={`/customers/${encodeURIComponent(r.customerCode)}`} className="text-primary-600 hover:underline">
                            {r.customerName ? `${r.customerName} (${r.customerCode})` : r.customerCode}
                          </Link>
                        ) : (
                          <>
                            <div>{r.customerName || '—'}</div>
                            <div className="text-xs text-gray-500">
                              Not linked to a customer — open the job and choose the customer
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{contact || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                        {phone ? (
                          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="text-primary-600 hover:underline">
                            {phone}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {email ? (
                          <a href={`mailto:${email}`} className="text-primary-600 hover:underline">
                            {email}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{r.equipmentName || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{r.serialNumber || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{r.certificateNumber || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDateDMY(r.dueDate)}</td>
                      <td
                        className={`px-4 py-3 text-sm whitespace-nowrap ${
                          r.status === 'overdue' ? 'font-semibold text-red-600' : 'text-amber-600'
                        }`}
                      >
                        {describeDaysUntilDue(r.daysUntilDue)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="whitespace-nowrap">
                          <Link to={`/jobs/${encodeURIComponent(r.jobDocId)}`} className="text-primary-600 hover:underline">
                            {r.jobId}
                          </Link>
                        </div>
                        <OpenJobBadge openJob={openJob} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
