import React from 'react';
import type { Customer } from '../../types';
import { Card } from '../common/Card';
import { DUE_SOON_DAYS, type CustomerEquipmentSummary } from '../../services/customerEquipmentHistory';

interface CustomerGridViewProps {
  customers: Customer[];
  onCustomerClick: (customer: Customer) => void;
  onEdit?: (customer: Customer) => void;
  /** Per-customer calibration counts; a customer with no entry shows 0 / 0 / 0. Omit to hide the line. */
  calibrationCounts?: Map<string, CustomerEquipmentSummary>;
  /** Show '…' instead of numbers while jobs are still loading. */
  calibrationLoading?: boolean;
}

/**
 * Grid view for customers - Compact grid display
 */
export const CustomerGridView: React.FC<CustomerGridViewProps> = ({
  customers,
  onCustomerClick,
  onEdit: _onEdit,
  calibrationCounts,
  calibrationLoading = false,
}) => {
  const showCounts = calibrationLoading || calibrationCounts !== undefined;
  const count = (value: number | undefined, tone: 'red' | 'amber' | 'none') => {
    if (calibrationLoading) return '…';
    const n = value ?? 0;
    const cls =
      n > 0 && tone === 'red' ? 'font-semibold text-red-600'
      : n > 0 && tone === 'amber' ? 'font-semibold text-amber-600'
      : 'text-gray-500';
    return <span className={cls}>{n}</span>;
  };

  if (customers.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg">
        <p className="text-gray-600">No customers found</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {customers.map((customer) => (
        <Card key={customer.id} onClick={() => onCustomerClick(customer)} hoverable className="p-4">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-900 truncate">
              {customer.customerCode}
            </h3>
            <p className="text-sm text-gray-700 font-medium truncate">{customer.name}</p>
            {customer.contact && (
              <p className="text-xs text-gray-600 truncate">{customer.contact}</p>
            )}
            {customer.email && (
              <p className="text-xs text-gray-500 truncate">{customer.email}</p>
            )}
            {showCounts && (
              <p className="text-xs text-gray-600 pt-1 border-t border-gray-100">
                Instruments {count(calibrationCounts?.get(customer.customerCode)?.total, 'none')} · Due in{' '}
                {DUE_SOON_DAYS} days {count(calibrationCounts?.get(customer.customerCode)?.dueSoon, 'amber')} ·
                Overdue {count(calibrationCounts?.get(customer.customerCode)?.overdue, 'red')}
              </p>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
};

