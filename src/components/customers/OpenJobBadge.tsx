import React from 'react';
import { Link } from 'react-router-dom';
import type { OpenJobRef } from '../../services/customerEquipmentHistory';

/**
 * Phase 96 (O9): the instrument sits in an open job (Pending, Proceeding,
 * In Progress or Halt). Renders nothing when there is none.
 */
export const OpenJobBadge: React.FC<{ openJob: OpenJobRef | null }> = ({ openJob }) => {
  if (!openJob) return null;
  return (
    <Link
      to={`/jobs/${encodeURIComponent(openJob.jobDocId)}`}
      className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 hover:underline"
    >
      Being recalibrated — {openJob.jobId} ({openJob.status})
    </Link>
  );
};
