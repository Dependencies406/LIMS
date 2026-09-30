import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Customer } from '../types';
import { customerService } from '../services/customerService';
import { CustomerModal } from '../components/CustomerModal';
import { useJobs } from '../hooks/useJobs';
import { useToast } from '../hooks/useToast';
import {
  STATUS_LABELS,
  buildEquipmentRows,
  formatDateDMY,
  type EquipmentRowStatus,
} from '../services/customerEquipmentHistory';

const STATUS_BADGE_CLASS: Record<EquipmentRowStatus, string> = {
  overdue: 'bg-red-100 text-red-800',
  'due-soon': 'bg-amber-100 text-amber-800',
  'not-due': 'bg-green-100 text-green-800',
  recalibrated: 'bg-gray-100 text-gray-700',
  'no-date': 'bg-gray-100 text-gray-700',
};

const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';

export const CustomerDetailPage: React.FC = () => {
  const { customerCode = '' } = useParams<{ customerCode: string }>();
  const { success } = useToast();
  const { jobs, loading: jobsLoading } = useJobs();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  const loadCustomer = useCallback(async () => {
    if (!customerCode) {
      setCustomer(null);
      setCustomerLoading(false);
      return;
    }
    try {
      setCustomer(await customerService.getCustomerByCode(customerCode));
    } catch {
      setCustomer(null);
    } finally {
      setCustomerLoading(false);
    }
  }, [customerCode]);

  useEffect(() => {
    setCustomerLoading(true);
    void loadCustomer();
  }, [loadCustomer]);

  const rows = useMemo(
    () =>
      buildEquipmentRows(jobs, new Date())
        .filter((r) => r.customerCode === customerCode)
        // Newest calibration first; undated rows last.
        .sort((a, b) => b.calibrationDate.localeCompare(a.calibrationDate)),
    [jobs, customerCode]
  );

  if (customerLoading || jobsLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-64">
        <div className="text-gray-500">Loading customer...</div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-700 mb-4">Customer "{customerCode}" was not found.</p>
          <Link to="/customers" className="btn btn-primary">
            ← Customers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/customers" className="text-sm text-primary-600 hover:underline">
          ← Customers
        </Link>

        <div className="card p-6 mt-3 mb-6 flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <div className="text-sm text-gray-500">{customer.customerCode}</div>
            <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
            <div className="mt-2 text-sm text-gray-600 space-y-0.5">
              {customer.address && <div className="whitespace-pre-line">Address: {customer.address}</div>}
              {customer.contact && <div>Contact: {customer.contact}</div>}
              {customer.phone && <div>Phone: {customer.phone}</div>}
              {customer.email && <div>Email: {customer.email}</div>}
            </div>
          </div>
          <div>
            <button type="button" className="btn btn-secondary whitespace-nowrap" onClick={() => setShowEditModal(true)}>
              Edit customer
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-gray-500">No calibrated equipment recorded for this customer yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className={TH}>Equipment type</th>
                  <th className={TH}>Certificate No.</th>
                  <th className={TH}>Manufacturer / Model</th>
                  <th className={TH}>Serial No.</th>
                  <th className={TH}>Calibration date</th>
                  <th className={TH}>Due date</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Job</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {rows.map((r) => (
                  <tr key={`${r.jobDocId}-${r.serialNumber}-${r.equipmentName}-${r.calibrationDate}-${r.certificateNumber}`}>
                    <td className="px-4 py-3 text-sm text-gray-900">{r.equipmentName || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">{r.certificateNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {[r.manufacturer, r.model].filter(Boolean).join(' / ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{r.serialNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDateDMY(r.calibrationDate)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDateDMY(r.dueDate)}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE_CLASS[r.status]}`}>
                        {STATUS_LABELS[r.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      <Link to={`/jobs/${encodeURIComponent(r.jobDocId)}`} className="text-primary-600 hover:underline">
                        {r.jobId}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {showEditModal && (
          <CustomerModal
            customer={customer}
            onClose={() => setShowEditModal(false)}
            onSuccess={() => {
              setShowEditModal(false);
              success('Customer updated successfully');
              void loadCustomer();
            }}
          />
        )}
      </div>
    </div>
  );
};
