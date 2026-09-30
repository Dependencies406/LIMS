import React from 'react';
import type { Customer } from '../../types';
import { DUE_SOON_DAYS, type CustomerEquipmentSummary } from '../../services/customerEquipmentHistory';

interface CustomerListViewProps {
  customers: Customer[];
  onCustomerClick: (customer: Customer) => void;
  onEdit?: (customer: Customer) => void;
  /** Per-customer calibration counts; a customer with no entry shows 0 / 0 / 0. Omit to hide the columns. */
  calibrationCounts?: Map<string, CustomerEquipmentSummary>;
  /** Show '…' instead of numbers while jobs are still loading. */
  calibrationLoading?: boolean;
}

/**
 * List view for customers - Compact table-like display
 */
export const CustomerListView: React.FC<CustomerListViewProps> = ({
  customers,
  onCustomerClick,
  onEdit: _onEdit,
  calibrationCounts,
  calibrationLoading = false,
}) => {
  const showCounts = calibrationLoading || calibrationCounts !== undefined;
  const countCell = (value: number | undefined, tone: 'red' | 'amber' | 'none') => {
    if (calibrationLoading) return '…';
    const n = value ?? 0;
    if (n === 0) return <span className="text-gray-300">—</span>;
    const cls =
      tone === 'red' ? 'font-semibold text-red-600'
      : tone === 'amber' ? 'font-semibold text-amber-600'
      : 'text-gray-500';
    return <span className={cls}>{n}</span>;
  };
  const contactDetails = (customer: Customer) =>
    [customer.phone, customer.email].filter(Boolean).join(' · ');

  if (customers.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg">
        <p className="text-gray-600">No customers found</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Code
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Name
            </th>
            {showCounts && (
              <>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Instruments
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Due ≤ {DUE_SOON_DAYS} days
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Overdue
                </th>
              </>
            )}
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Contact
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Created
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {customers.map((customer) => (
            <tr
              key={customer.id}
              onClick={() => onCustomerClick(customer)}
              className="hover:bg-gray-50 cursor-pointer transition-colors"
            >
              <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                {customer.customerCode}
              </td>
              <td className="px-4 py-3 min-w-[14rem] text-sm text-gray-900">{customer.name}</td>
              {showCounts && (
                <>
                  <td className="px-4 py-3 whitespace-nowrap text-center text-sm text-gray-900">
                    {countCell(calibrationCounts?.get(customer.customerCode)?.total, 'none')}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-center text-sm">
                    {countCell(calibrationCounts?.get(customer.customerCode)?.dueSoon, 'amber')}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-center text-sm">
                    {countCell(calibrationCounts?.get(customer.customerCode)?.overdue, 'red')}
                  </td>
                </>
              )}
              <td className="px-4 py-3">
                {customer.contact || contactDetails(customer) ? (
                  <>
                    {customer.contact && <div className="text-sm text-gray-900">{customer.contact}</div>}
                    {contactDetails(customer) && (
                      <div className="text-xs text-gray-500">{contactDetails(customer)}</div>
                    )}
                  </>
                ) : (
                  <span className="text-sm text-gray-500">—</span>
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                {new Date(customer.createdAt).toLocaleDateString('en-GB')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

