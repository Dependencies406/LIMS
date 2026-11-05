import React, { useMemo } from 'react';
import {
  DUE_SOON_DAYS,
  type CustomerEquipmentRow,
} from '../../services/customerEquipmentHistory';
import { summarizeInstruments, type CustomerInstrument } from '../../services/customerInstrumentList';

interface CustomerCalibrationDashboardProps {
  rows: CustomerEquipmentRow[];
  /** Every customer's stored instruments ([] when they could not be loaded). */
  instruments: CustomerInstrument[];
}

/**
 * "Instruments" stat card: recalibration counts across all customers. Derived
 * live from job items; Total also counts stored instruments with no calibration
 * yet (Phase 68E). Does not react to the Customers page search box. (The
 * overdue / due-soon list lives on the Follow-up page.)
 */
export const CustomerCalibrationDashboard: React.FC<CustomerCalibrationDashboardProps> = ({ rows, instruments }) => {
  const summary = useMemo(() => summarizeInstruments(rows, instruments), [rows, instruments]);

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
