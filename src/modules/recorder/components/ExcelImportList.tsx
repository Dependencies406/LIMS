/**
 * ExcelImportList.tsx
 *
 * Phase 95D2 Task 3 (D5): every Excel import into this record, oldest first,
 * at every record status (X4). Each entry: when and by whom, the file name,
 * Performed by and the Remark from the file, the Job item values it changed,
 * the SHA-256 of the stored original, and a Download of that original (kept
 * in Storage for good, D4). Renders nothing when there is no import.
 */

import React, { useState } from 'react';
import { getDownloadURL, storage, storageRef } from '../../../services/firebase';
import type { ExcelImportInfo } from '../../../types';

export interface ExcelImportListProps {
  imports: ExcelImportInfo[] | undefined;
}

const importedAtText = (iso: string): string =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

function ImportEntry({ entry }: { entry: ExcelImportInfo }) {
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const handleDownload = async () => {
    setError(null);
    setOpening(true);
    try {
      const url = await getDownloadURL(storageRef(storage, entry.storagePath));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setOpening(false);
    }
  };

  return (
    <li className="border border-gray-200 rounded-lg p-3 text-sm text-gray-800 space-y-1" data-testid="excel-import-entry">
      <p data-testid="excel-import-when">
        Imported {importedAtText(entry.importedAt)} by {entry.importedByName}
      </p>
      <p data-testid="excel-import-file">File: {entry.fileName}</p>
      <p data-testid="excel-import-performed-by">Performed by: {entry.performedBy}</p>
      {entry.recordRemark !== '' && (
        <p className="whitespace-pre-line" data-testid="excel-import-remark">Remark: {entry.recordRemark}</p>
      )}
      {entry.jobItemChanges.length > 0 && (
        <ul className="list-disc pl-5" data-testid="excel-import-changes">
          {entry.jobItemChanges.map((change, i) => (
            <li key={`${change.field}-${i}`}>{`${change.label}: ${change.from || '(blank)'} -> ${change.to}`}</li>
          ))}
        </ul>
      )}
      <p>
        SHA-256:{' '}
        <span className="font-mono" title={entry.sha256} data-testid="excel-import-sha">
          {entry.sha256.slice(0, 12)}
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={opening}
          onClick={() => void handleDownload()}
          className="px-3 py-1 text-xs font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Download
        </button>
        {error && (
          <span className="text-xs text-red-700" data-testid="excel-import-download-error">{error}</span>
        )}
      </div>
    </li>
  );
}

export const ExcelImportList: React.FC<ExcelImportListProps> = ({ imports }) => {
  if (!imports || imports.length === 0) return null;
  return (
    <div className="space-y-2" data-testid="excel-imports">
      <p className="text-sm font-bold text-gray-900">Excel imports</p>
      <ul className="space-y-2">
        {imports.map((entry, i) => (
          <ImportEntry key={`${entry.sha256}-${entry.importedAt}-${i}`} entry={entry} />
        ))}
      </ul>
    </div>
  );
};

export default ExcelImportList;
