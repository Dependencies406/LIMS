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
} from '../services/customerEquipmentHistory';

const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';

/**
 * Instruments that are overdue or due for recalibration within DUE_SOON_DAYS,
 * across all customers. Derived live from jobs; nothing is stored.
 */
export const CustomerFollowUpPage: React.FC = () => {
  const { error: showError } = useToast();
  const { jobs, loading: jobsLoading, error: jobsError } = useJobs();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);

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
          })) as Customer[]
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

  const followUp = useMemo(
    () =>
      buildEquipmentRows(jobs, new Date())
        .filter((r) => r.isLatest && (r.status === 'overdue' || r.status === 'due-soon'))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.customerCode.localeCompare(b.customerCode)),
    [jobs]
  );

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/customers" className="text-sm text-primary-600 hover:underline">
          ← Customers
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-3">Follow-up</h1>
        <p className="text-sm text-gray-600 mb-6">Overdue or due within {DUE_SOON_DAYS} days</p>

        {jobsLoading || customersLoading ? (
          <div className="card p-12 text-center text-gray-500">Loading...</div>
        ) : jobsError ? (
          <div className="card p-6 text-red-600">Follow-up unavailable: {jobsError}</div>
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
                      <td className="px-4 py-3 text-sm whitespace-nowrap">
                        <Link to={`/jobs/${encodeURIComponent(r.jobDocId)}`} className="text-primary-600 hover:underline">
                          {r.jobId}
                        </Link>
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
