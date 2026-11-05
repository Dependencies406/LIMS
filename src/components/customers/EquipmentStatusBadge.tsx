import React from 'react';
import { STATUS_LABELS, type EquipmentRowStatus } from '../../services/customerEquipmentHistory';

const STATUS_BADGE_CLASS: Record<EquipmentRowStatus, string> = {
  overdue: 'bg-red-100 text-red-800',
  'due-soon': 'bg-amber-100 text-amber-800',
  'not-due': 'bg-green-100 text-green-800',
  recalibrated: 'bg-gray-100 text-gray-700',
  'no-date': 'bg-gray-100 text-gray-700',
};

/** Recalibration status pill: Overdue / Due within 60 days / Not due / Recalibrated / No calibration date. */
export const EquipmentStatusBadge: React.FC<{ status: EquipmentRowStatus }> = ({ status }) => (
  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE_CLASS[status]}`}>
    {STATUS_LABELS[status]}
  </span>
);
