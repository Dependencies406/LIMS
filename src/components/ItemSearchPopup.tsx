import React, { useMemo, useState } from 'react';
import { formatDateDMY } from '../services/customerEquipmentHistory';
import { filterPreviousCertificates, type PreviousCertificate } from '../utils/previousCertificates';

interface ItemSearchPopupProps {
  /** 1-based item number shown in the title. */
  itemNumber: number;
  /** This customer's previous certificates, newest first. */
  certificates: PreviousCertificate[];
  loading: boolean;
  error: string;
  onSelect: (certificate: PreviousCertificate) => void;
  onClose: () => void;
}

/**
 * Phase 55 — pick a previous certificate of this customer to fill a job item.
 * The box stops clicks so nothing reaches the Job form behind it.
 */
export const ItemSearchPopup: React.FC<ItemSearchPopupProps> = ({
  itemNumber,
  certificates,
  loading,
  error,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const shown = useMemo(() => filterPreviousCertificates(certificates, query), [certificates, query]);

  let message = '';
  if (loading) message = 'Loading previous certificates…';
  else if (error) message = error;
  else if (certificates.length === 0) message = 'No previous certificates for this customer.';
  else if (shown.length === 0) message = `No certificate matches “${query.trim()}”.`;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]"
      onClick={onClose}
      data-testid="item-search-backdrop"
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Find previous certificate — Item ${itemNumber}`}
      >
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          Find previous certificate — Item {itemNumber}
        </h3>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Certificate number"
          autoFocus
          autoComplete="off"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        <div className="mt-3 max-h-80 overflow-y-auto rounded-lg border border-gray-200" data-testid="item-search-list">
          {message ? (
            <p className="px-3 py-4 text-sm text-gray-500">{message}</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {shown.map((c) => (
                <li key={c.key}>
                  <button
                    type="button"
                    onClick={() => onSelect(c)}
                    className="w-full px-3 py-2 text-left hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
                  >
                    <span className="block font-mono text-sm font-bold text-gray-900">{c.certificateNumber}</span>
                    <span className="block text-sm text-gray-700">{c.item.name || '—'}</span>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-gray-500">
                      <span>S/N {c.item.serialNumber || '—'}</span>
                      <span>{formatDateDMY(c.calibrationDate)}</span>
                      <span>Job {c.jobId}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
