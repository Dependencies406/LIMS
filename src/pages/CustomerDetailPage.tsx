import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Customer } from '../types';
import { customerService } from '../services/customerService';
import { CustomerModal } from '../components/CustomerModal';
import { EquipmentStatusBadge } from '../components/customers/EquipmentStatusBadge';
import { RegisterInstrumentModal } from '../components/customers/RegisterInstrumentModal';
import { useJobs } from '../hooks/useJobs';
import { useToast } from '../hooks/useToast';
import { usePermission } from '../hooks/usePermission';
import { buildEquipmentRows, formatDateDMY } from '../services/customerEquipmentHistory';
import { buildInstrumentList, type CustomerInstrument } from '../services/customerInstrumentList';
import { subscribeToCustomerInstruments } from '../services/customerInstrumentService';
import { issuePortalCode, removePortalCode } from '../services/customerPortalService';
import { formatPortalCode } from '../utils/portalCode';

const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';

export const CustomerDetailPage: React.FC = () => {
  const { customerCode = '' } = useParams<{ customerCode: string }>();
  const navigate = useNavigate();
  const { success } = useToast();
  const { jobs, loading: jobsLoading } = useJobs();
  const [instruments, setInstruments] = useState<CustomerInstrument[]>([]);
  const [instrumentsLoading, setInstrumentsLoading] = useState(true);
  // Phase 68E: why "+ Register instrument" is off ('' = on). Its Serial No.
  // check needs the stored list, so it stays off until the list has come in.
  const [registerBlockedReason, setRegisterBlockedReason] = useState('Instrument list is still loading');
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  const { hasPermission: canEditCustomer } = usePermission('customers.edit');

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  // Portal code card. Feedback is inline: this page's useToast() state is
  // never rendered (App.tsx renders its own instance), so a toast would not show.
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalMessage, setPortalMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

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

  const handleCopyPortalCode = async () => {
    if (!customer?.portalCode) return;
    try {
      await navigator.clipboard.writeText(formatPortalCode(customer.portalCode));
      setPortalMessage({ kind: 'ok', text: 'Code copied.' });
    } catch {
      setPortalMessage({ kind: 'error', text: 'Could not copy. Select the code and copy it manually.' });
    }
  };

  const handleIssuePortalCode = async () => {
    if (!customer) return;
    if (
      customer.portalCode &&
      !window.confirm('The current code will stop working immediately. Continue?')
    ) {
      return;
    }
    setPortalBusy(true);
    setPortalMessage(null);
    try {
      await issuePortalCode(customer.id);
      setPortalMessage({ kind: 'ok', text: 'New code issued.' });
    } catch (err) {
      console.error('Error issuing portal code:', err);
      setPortalMessage({ kind: 'error', text: 'Could not issue a code. Please try again.' });
    } finally {
      await loadCustomer();
      setPortalBusy(false);
    }
  };

  const handleRemovePortalCode = async () => {
    if (!customer?.portalCode) return;
    if (!window.confirm('The current code will stop working immediately. Remove it?')) return;
    setPortalBusy(true);
    setPortalMessage(null);
    try {
      await removePortalCode(customer.id);
      setPortalMessage({ kind: 'ok', text: 'Code removed.' });
    } catch (err) {
      console.error('Error removing portal code:', err);
      setPortalMessage({ kind: 'error', text: 'Could not remove the code. Please try again.' });
    } finally {
      await loadCustomer();
      setPortalBusy(false);
    }
  };

  const rows = useMemo(
    () =>
      buildEquipmentRows(jobs, new Date(), { completedOnly: true })
        .filter((r) => r.customerCode === customerCode)
        // Newest calibration first; undated rows last.
        .sort((a, b) => b.calibrationDate.localeCompare(a.calibrationDate)),
    [jobs, customerCode]
  );

  // Instrument register (Phase 68): one row per Serial No., stored data over job data.
  useEffect(() => {
    setInstrumentsLoading(true);
    setRegisterBlockedReason('Instrument list is still loading');
    return subscribeToCustomerInstruments(
      customerCode,
      (list) => {
        setInstruments(list);
        setInstrumentsLoading(false);
        setRegisterBlockedReason('');
      },
      () => {
        setInstrumentsLoading(false);
        setRegisterBlockedReason('Instrument list could not be loaded');
      }
    );
  }, [customerCode]);

  const { items: instrumentItems, noSerialRows } = useMemo(
    () => buildInstrumentList(customerCode, rows, instruments),
    [customerCode, rows, instruments]
  );

  if (customerLoading || jobsLoading || instrumentsLoading) {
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
              {customer.phone && <div>Contact Phone: {customer.phone}</div>}
              {customer.officePhone && <div>Office Phone: {customer.officePhone}</div>}
              {customer.taxId && <div>Tax ID: {customer.taxId}</div>}
              {customer.email && <div>Email: {customer.email}</div>}
            </div>
          </div>
          {canEditCustomer && (
            <div>
              <button type="button" className="btn btn-secondary whitespace-nowrap" onClick={() => setShowEditModal(true)}>
                Edit customer
              </button>
            </div>
          )}
        </div>

        <div className="card p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-medium text-gray-900">Customer portal code</h2>
              {customer.portalCode ? (
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <span className="font-mono text-lg tracking-wider text-gray-900">
                    {formatPortalCode(customer.portalCode)}
                  </span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleCopyPortalCode()}>
                    Copy
                  </button>
                </div>
              ) : (
                <div className="mt-1 text-sm text-gray-500">No code issued</div>
              )}
            </div>
            {canEditCustomer && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-secondary whitespace-nowrap"
                  disabled={portalBusy}
                  onClick={() => void handleIssuePortalCode()}
                >
                  Issue new code
                </button>
                {customer.portalCode && (
                  <button
                    type="button"
                    className="btn btn-ghost whitespace-nowrap"
                    disabled={portalBusy}
                    onClick={() => void handleRemovePortalCode()}
                  >
                    Remove code
                  </button>
                )}
              </div>
            )}
          </div>
          {portalMessage && (
            <p className={`mt-3 text-sm ${portalMessage.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>
              {portalMessage.text}
            </p>
          )}
        </div>

        <div className="flex justify-end mb-3">
          <button
            type="button"
            className="btn btn-primary whitespace-nowrap"
            disabled={registerBlockedReason !== ''}
            title={registerBlockedReason || undefined}
            onClick={() => setShowRegisterModal(true)}
          >
            + Register instrument
          </button>
        </div>

        {instrumentItems.length === 0 && noSerialRows.length === 0 && (
          <div className="card p-12 text-center">
            <p className="text-gray-500">No calibrated equipment recorded for this customer yet.</p>
          </div>
        )}

        {instrumentItems.length > 0 && (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className={TH}>Machine/Equipment Name</th>
                  <th className={TH}>Dossier No.</th>
                  <th className={TH}>Serial No.</th>
                  <th className={TH}>Manufacturer / Model</th>
                  <th className={TH}>Location</th>
                  <th className={TH}>Calibrations</th>
                  <th className={TH}>Next due</th>
                  <th className={TH}>Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {instrumentItems.map((item) => {
                  const instrumentLink = `/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(item.serialKey)}`;
                  return (
                    <tr
                      key={item.serialKey}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => navigate(instrumentLink)}
                    >
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {item.display.name || '—'}
                        {item.missing.length > 0 && (
                          <span
                            className="ml-2 inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800"
                            title={`Missing: ${item.missing.join(', ')}`}
                          >
                            Incomplete
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{item.display.dossierNo || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{item.display.serialNumber || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {[item.display.manufacturer, item.display.model].filter(Boolean).join(' / ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.display.location || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.calibrationTypes.join(', ') || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDateDMY(item.nextDueDate)}</td>
                      <td className="px-4 py-3 text-sm whitespace-nowrap">
                        <EquipmentStatusBadge status={item.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {noSerialRows.length > 0 && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Equipment without Serial No.</h2>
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
                  {noSerialRows.map((r) => (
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
                        <EquipmentStatusBadge status={r.status} />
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
          </div>
        )}

        {showRegisterModal && (
          <RegisterInstrumentModal
            customerCode={customerCode}
            customerName={customer.name}
            items={instrumentItems}
            onClose={() => setShowRegisterModal(false)}
          />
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
