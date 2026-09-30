import React, { useMemo } from 'react';
import {
  DUE_SOON_DAYS,
  summarize,
  type CustomerEquipmentRow,
} from '../../services/customerEquipmentHistory';

interface CustomerCalibrationDashboardProps {
  rows: CustomerEquipmentRow[];
}

/**
 * "Instruments" stat card: recalibration counts across all customers. Derived
 * live from job items — nothing is stored. Does not react to the Customers page
 * search box. (The overdue / due-soon list lives on the Follow-up page.)
 */
export const CustomerCalibrationDashboard: React.FC<CustomerCalibrationDashboardProps> = ({ rows }) => {
  const summary = useMemo(() => summarize(rows), [rows]);

  return (
    <div className="card p-4">
      <div className="text-sm font-medium text-gray-700 mb-3">Instruments</div>
      <div className="flex gap-8">
        <div>
          <div className="text-xs text-gray-500">Total</div>
          <div className="text-xl font-semibold text-gray-900">{summary.total}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Overdue</div>
          <div className="text-xl font-semibold text-red-600">{summary.overdue}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Due ≤ {DUE_SOON_DAYS} days</div>
          <div className="text-xl font-semibold text-amber-600">{summary.dueSoon}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Not due</div>
          <div className="text-xl font-semibold text-green-600">{summary.notDue}</div>
        </div>
      </div>
    </div>
  );
};
